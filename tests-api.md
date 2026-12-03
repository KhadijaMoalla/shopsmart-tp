# Tests de l'API ShopSmart

Backend démarré sur `http://localhost:8082`. Sous Windows, utiliser `curl.exe` (PowerShell)
ou Git Bash.

## Variables

PowerShell :

```powershell
$BASE = "http://localhost:8082/api"
```

Git Bash :

```bash
BASE=http://localhost:8082/api
```

## Clients

```powershell
curl.exe -s "$BASE/clients"
curl.exe -s "$BASE/clients/1"
curl.exe -s -i -X POST "$BASE/clients" -H "Content-Type: application/json" -d '{"nom":"Khelifi","prenom":"Rania","email":"rania.khelifi@mail.com","telephone":"26111222"}'
curl.exe -s -X PUT "$BASE/clients/7" -H "Content-Type: application/json" -d '{"nom":"Khelifi","prenom":"Rania","email":"rania.k@mail.com","telephone":"26111222"}'
curl.exe -s -i -X DELETE "$BASE/clients/7"
```

> Dans PowerShell comme dans Git Bash, le JSON est placé entre guillemets simples :
> les guillemets doubles internes sont conservés tels quels.

## Produits

```powershell
curl.exe -s "$BASE/produits"
curl.exe -s "$BASE/produits?categorie=Sport"
curl.exe -s -i -X POST "$BASE/produits" -H "Content-Type: application/json" -d '{"reference":"SPO-003","nom":"Corde à sauter","description":"Câble acier","prix":12.5,"stock":20,"categorie":"Sport"}'
```

## Commandes

```powershell
curl.exe -s "$BASE/commandes"
curl.exe -s -i -X POST "$BASE/commandes" -H "Content-Type: application/json" -d '{"clientId":1,"lignes":[{"produitId":3,"quantite":2}]}'
curl.exe -s -X PATCH "$BASE/commandes/3/statut" -H "Content-Type: application/json" -d '{"statut":"VALIDEE"}'
curl.exe -s -X PATCH "$BASE/commandes/3/statut" -H "Content-Type: application/json" -d '{"statut":"ANNULEE"}'
```

Vérifier ensuite que le stock du produit 3 est revenu à sa valeur initiale :

```powershell
curl.exe -s "$BASE/produits/3"
```

## Erreurs attendues (étape 7)

```powershell
# 400 : validation du DTO (nom vide, email invalide)
curl.exe -s -X POST "$BASE/clients" -H "Content-Type: application/json" -d '{"nom":"","prenom":"X","email":"x"}'

# 404 : identifiant inexistant
curl.exe -s "$BASE/clients/999"

# 409 : email déjà utilisé
curl.exe -s -X POST "$BASE/clients" -H "Content-Type: application/json" -d '{"nom":"A","prenom":"B","email":"amine.bensalah@mail.com"}'

# 422 : quantité supérieure au stock
curl.exe -s -X POST "$BASE/commandes" -H "Content-Type: application/json" -d '{"clientId":1,"lignes":[{"produitId":3,"quantite":5000}]}'

# 409 : transition interdite (commande 1 déjà LIVREE)
curl.exe -s -X PATCH "$BASE/commandes/1/statut" -H "Content-Type: application/json" -d '{"statut":"VALIDEE"}'

# 409 : suppression d'un client qui a des commandes
curl.exe -s -X DELETE "$BASE/clients/1"

# 409 : suppression d'un produit déjà commandé
curl.exe -s -X DELETE "$BASE/produits/1"
```

## Swagger

```powershell
curl.exe -s http://localhost:8082/v3/api-docs
```

Puis ouvrir <http://localhost:8082/swagger-ui.html>.
