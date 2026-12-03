<#
.SYNOPSIS
    Réinitialise le mot de passe du compte root de MySQL sur Windows.

.DESCRIPTION
    Arrête le service MySQL, démarre temporairement mysqld avec un fichier
    d'initialisation qui change le mot de passe root, redémarre le service,
    puis vérifie la connexion. Propose ensuite d'initialiser la base ShopSmart.

    Le script demande les droits administrateur (invite UAC).

.PARAMETER ServiceName
    Nom du service Windows MySQL. MySQL80 par défaut.

.PARAMETER MysqlHome
    Dossier d'installation de MySQL Server 8.0.

.PARAMETER MyIni
    Fichier de configuration my.ini utilisé par le service.

.PARAMETER NewPassword
    Nouveau mot de passe. Si omis, une saisie masquée est demandée.

.EXAMPLE
    .\reset-mysql-root.ps1
#>
[CmdletBinding()]
param(
    [string]$ServiceName = 'MySQL80',
    [string]$MysqlHome = 'C:\Program Files\MySQL\MySQL Server 8.0',
    [string]$MyIni = 'C:\ProgramData\MySQL\MySQL Server 8.0\my.ini',
    [string]$NewPassword
)

$ErrorActionPreference = 'Stop'

# ---------- Élévation des privilèges ----------
$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = New-Object Security.Principal.WindowsPrincipal($identity)
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Host "Droits administrateur requis : une fenetre UAC va s'ouvrir..." -ForegroundColor Yellow
    $hostExe = (Get-Process -Id $PID).Path
    $arguments = "-NoExit -NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`""
    Start-Process -FilePath $hostExe -Verb RunAs -ArgumentList $arguments
    exit
}

function ConvertTo-PlainText {
    param([Security.SecureString]$Secure)
    $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($Secure)
    try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
}

# ---------- Saisie du nouveau mot de passe ----------
if (-not $PSBoundParameters.ContainsKey('NewPassword')) {
    $first = Read-Host 'Nouveau mot de passe root MySQL' -AsSecureString
    $second = Read-Host 'Confirmer le mot de passe' -AsSecureString
    $NewPassword = ConvertTo-PlainText $first
    $confirmation = ConvertTo-PlainText $second

    if ($NewPassword -ne $confirmation) {
        throw 'Les deux mots de passe ne correspondent pas.'
    }
}

if ([string]::IsNullOrWhiteSpace($NewPassword)) {
    throw 'Le mot de passe ne peut pas etre vide.'
}

# Échappement pour une chaîne SQL MySQL.
$sqlPassword = $NewPassword.Replace('\', '\\').Replace("'", "''")

$mysqld = Join-Path $MysqlHome 'bin\mysqld.exe'
$mysql = Join-Path $MysqlHome 'bin\mysql.exe'
$mysqladmin = Join-Path $MysqlHome 'bin\mysqladmin.exe'
$initFile = Join-Path $env:TEMP "shopsmart-reset-root-$PID.sql"

foreach ($path in @($mysqld, $mysql, $mysqladmin, $MyIni)) {
    if (-not (Test-Path $path)) {
        throw "Fichier introuvable : $path. Verifiez -MysqlHome et -MyIni."
    }
}

$serviceWasStopped = $false
$mysqldProcess = $null

try {
    Write-Host "Arret du service $ServiceName..." -ForegroundColor Cyan
    Stop-Service -Name $ServiceName -Force
    (Get-Service -Name $ServiceName).WaitForStatus('Stopped', '00:01:00')
    $serviceWasStopped = $true

    # Attendre que le port 3306 soit réellement libéré.
    $freeDeadline = (Get-Date).AddSeconds(20)
    while ((Get-Date) -lt $freeDeadline -and
           (Get-NetTCPConnection -LocalPort 3306 -State Listen -ErrorAction SilentlyContinue)) {
        Start-Sleep -Milliseconds 500
    }

    # Fichier execute par le serveur au demarrage : il change le mot de passe.
    $sql = "ALTER USER 'root'@'localhost' IDENTIFIED BY '$sqlPassword';" + [Environment]::NewLine
    [System.IO.File]::WriteAllText($initFile, $sql, (New-Object System.Text.UTF8Encoding($false)))

    Write-Host 'Demarrage temporaire de MySQL...' -ForegroundColor Cyan
    $serverOut = Join-Path $env:TEMP 'shopsmart-reset-mysql.out.log'
    $serverErr = Join-Path $env:TEMP 'shopsmart-reset-mysql.err.log'
    Remove-Item $serverOut, $serverErr -Force -ErrorAction SilentlyContinue

    # Les chemins contiennent des espaces : ils doivent être entre guillemets,
    # sinon mysqld reçoit des arguments découpés et quitte immédiatement.
    $mysqldArguments = "--defaults-file=`"$MyIni`" --init-file=`"$initFile`" --console"

    $mysqldProcess = Start-Process -FilePath $mysqld `
        -ArgumentList $mysqldArguments `
        -PassThru -WindowStyle Hidden `
        -RedirectStandardOutput $serverOut -RedirectStandardError $serverErr

    $deadline = (Get-Date).AddSeconds(30)
    $ready = $false
    while ((Get-Date) -lt $deadline) {
        Start-Sleep -Milliseconds 500
        if ($mysqldProcess.HasExited) { break }
        if (Get-NetTCPConnection -LocalPort 3306 -State Listen -ErrorAction SilentlyContinue) {
            $ready = $true
            break
        }
    }

    if (-not $ready) {
        $details = ''
        foreach ($logFile in @($serverErr, $serverOut)) {
            if (Test-Path $logFile) {
                $tail = Get-Content $logFile -Tail 30 -ErrorAction SilentlyContinue | Out-String
                if ($tail.Trim()) {
                    $details += "`n--- $logFile ---`n$tail"
                }
            }
        }
        $exitInfo = if ($mysqldProcess.HasExited) { "code de sortie $($mysqldProcess.ExitCode)" } else { 'processus toujours actif mais port 3306 non detecte' }
        throw "MySQL n'a pas demarre ($exitInfo).$details"
    }

    Start-Sleep -Seconds 2
    Write-Host 'Arret propre du MySQL temporaire...' -ForegroundColor Cyan
    $env:MYSQL_PWD = $NewPassword
    & $mysqladmin --no-defaults -h 127.0.0.1 -P 3306 -u root shutdown 2>&1 | Out-Null
    Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue

    if (-not $mysqldProcess.HasExited) {
        $mysqldProcess.WaitForExit(15000) | Out-Null
    }
    if (-not $mysqldProcess.HasExited) {
        Stop-Process -Id $mysqldProcess.Id -Force
    }
}
finally {
    Remove-Item $initFile -Force -ErrorAction SilentlyContinue

    if ($serviceWasStopped) {
        $service = Get-Service -Name $ServiceName -ErrorAction SilentlyContinue
        if ($service -and $service.Status -ne 'Running') {
            Write-Host "Redemarrage du service $ServiceName..." -ForegroundColor Cyan
            Start-Service -Name $ServiceName
            $service.WaitForStatus('Running', '00:01:00')
        }
    }
}

# ---------- Vérification ----------
Write-Host 'Verification de la connexion root...' -ForegroundColor Cyan
$env:MYSQL_PWD = $NewPassword
try {
    $version = & $mysql --no-defaults -h 127.0.0.1 -P 3306 -u root -N -B -e "SELECT VERSION();"
    if ($LASTEXITCODE -ne 0) {
        throw 'La connexion avec le nouveau mot de passe a echoue.'
    }
}
finally {
    Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue
}

Write-Host "OK : mot de passe root modifie (MySQL $($version.Trim()))." -ForegroundColor Green

# ---------- Initialisation de ShopSmart ----------
$answer = Read-Host 'Initialiser maintenant la base ShopSmart ? (O/n)'
if ($answer -notmatch '^[nN]') {
    & (Join-Path $PSScriptRoot 'setup-mysql.ps1') -RootPassword $NewPassword
}

Write-Host ''
Write-Host 'Termine. Notez bien le nouveau mot de passe root.' -ForegroundColor Green
Read-Host 'Appuyez sur Entree pour fermer'
