<#
.SYNOPSIS
    Initialise la base MySQL de ShopSmart (schéma + données de démonstration).

.DESCRIPTION
    Exécute shopsmart-api/shopsmart.sql avec le compte administrateur MySQL,
    puis vérifie que l'utilisateur applicatif shopsmart peut se connecter.

.PARAMETER DbHost
    Hôte MySQL. 127.0.0.1 par défaut.

.PARAMETER Port
    Port MySQL. 3306 par défaut.

.PARAMETER RootUser
    Compte administrateur MySQL. root par défaut.

.PARAMETER RootPassword
    Mot de passe du compte administrateur. Si ce paramètre est omis, une saisie
    masquée est demandée (laisser vide si le compte root n'a pas de mot de passe).

.EXAMPLE
    .\setup-mysql.ps1

.EXAMPLE
    .\setup-mysql.ps1 -Port 3307 -RootPassword ''
#>
[CmdletBinding()]
param(
    [string]$DbHost = '127.0.0.1',
    [int]$Port = 3306,
    [string]$RootUser = 'root',
    [string]$RootPassword
)

$ErrorActionPreference = 'Stop'

function Find-MysqlExe {
    param([string]$Name)

    $candidates = @(
        "C:\Program Files\MySQL\MySQL Server 8.0\bin\$Name.exe",
        "C:\Program Files\MySQL\MySQL Server 8.4\bin\$Name.exe",
        "C:\Program Files\MySQL\MySQL Server 9.0\bin\$Name.exe"
    )
    foreach ($candidate in $candidates) {
        if (Test-Path $candidate) { return $candidate }
    }

    $command = Get-Command "$Name.exe" -ErrorAction SilentlyContinue
    if ($command) { return $command.Source }

    throw "$Name.exe est introuvable. Installez MySQL 8.x ou ajoutez son dossier bin au PATH."
}

$mysql = Find-MysqlExe -Name 'mysql'
$sqlPath = (Resolve-Path (Join-Path $PSScriptRoot 'shopsmart-api\shopsmart.sql')).Path

if (-not $PSBoundParameters.ContainsKey('RootPassword')) {
    $secure = Read-Host "Mot de passe MySQL pour '$RootUser' (laisser vide si aucun)" -AsSecureString
    $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try {
        $RootPassword = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
    }
    finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
    }
}

Write-Host "Cible        : $DbHost`:$Port (compte $RootUser)"
Write-Host "Script SQL   : $sqlPath"

# MYSQL_PWD évite le mot de passe en clair sur la ligne de commande.
$previousPassword = $env:MYSQL_PWD
$env:MYSQL_PWD = $RootPassword
try {
    # Redirection du fichier en entrée standard : les octets UTF-8 sont transmis
    # tels quels, sans dépendre de l'encodage de la console PowerShell.
    $mysqlArguments = @(
        '--no-defaults', '--default-character-set=utf8mb4', '--protocol=TCP',
        '-h', $DbHost, '-P', "$Port", '-u', $RootUser
    )
    $process = Start-Process -FilePath $mysql -ArgumentList $mysqlArguments `
        -RedirectStandardInput $sqlPath -NoNewWindow -Wait -PassThru

    if ($process.ExitCode -ne 0) {
        throw "L'exécution de shopsmart.sql a échoué (code $($process.ExitCode)). Vérifiez le mot de passe de '$RootUser' et que MySQL écoute sur le port $Port."
    }
}
finally {
    if ($null -eq $previousPassword) {
        Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue
    }
    else {
        $env:MYSQL_PWD = $previousPassword
    }
}

Write-Host 'Vérification avec le compte applicatif shopsmart...' -ForegroundColor Cyan

$previousPassword = $env:MYSQL_PWD
$env:MYSQL_PWD = 'shopsmart'
try {
    $clientCount = & $mysql --no-defaults --default-character-set=utf8mb4 --protocol=TCP `
        -h $DbHost -P $Port -u shopsmart -N -B `
        -e "SELECT COUNT(*) FROM shopsmart.clients;"

    if ($LASTEXITCODE -ne 0) {
        throw "La base existe mais l'utilisateur 'shopsmart' ne peut pas s'y connecter."
    }
}
finally {
    if ($null -eq $previousPassword) {
        Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue
    }
    else {
        $env:MYSQL_PWD = $previousPassword
    }
}

Write-Host "OK : base shopsmart prete ($($clientCount.Trim()) clients)." -ForegroundColor Green
