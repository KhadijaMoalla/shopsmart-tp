# ShopSmart — TP Architecture Logicielle

Implémentation complète du TP **« Construire l'API REST de ShopSmart avec Spring Boot »**.

Le dépôt contient :

```
.
├── shopsmart-api/                  Backend Spring Boot 3.5.16 / Java 21 / Maven
│   ├── shopsmart.sql               Script de création de la base et des données
│   ├── pom.xml
│   └── src/main/java/com/shopsmart/
│       ├── controller/             Couche Présentation (REST)
│       ├── service/                Couche Métier (règles, transactions)
│       ├── repository/             Couche Accès aux données (Spring Data JPA)
│       ├── entity/                 Domaine persisté
│       ├── dto/                    Contrat d'échange (records + validation)
│       ├── mapper/                 Entity ↔ DTO
│       ├── exception/              Exceptions métier + gestionnaire HTTP global
│       └── config/                 OpenAPI/Swagger et CORS
├── 03-frontend/                   Frontend React + Vite (étape 9)
├── tests-api.md                    Commandes curl de recette
├── ANALYSE-ETAPE-10.md             Réponses argumentées de l'étape 10
└── README.md
```

## Prérequis

- JDK 21
- MySQL 8.x (Workbench conseillé)
- Node.js 22+ (frontend)
- Maven n'est pas nécessaire : le wrapper `mvnw` est fourni.

## 1. Base de données (étape 2)

Dans MySQL Workbench, avec le compte `root` :

```sql
SOURCE C:/chemin/vers/shopsmart-api/shopsmart.sql;
```

Ou en une commande PowerShell (le mot de passe `root` sera demandé) :

```powershell
.\setup-mysql.ps1
```

Le script :

- crée la base `shopsmart` en `utf8mb4` ;
- crée l'utilisateur `shopsmart` / `shopsmart` ;
- crée les tables `clients`, `produits`, `commandes`, `lignes_commande` ;
- insère 6 clients, 8 produits, 2 commandes et 3 lignes.

Contrôle :

```sql
USE shopsmart;
SHOW TABLES;
SELECT COUNT(*) FROM clients; -- 6
```

## 2. Lancer le backend

```powershell
cd shopsmart-api
.\mvnw.cmd spring-boot:run
```

Ou avec le JAR :

```powershell
.\mvnw.cmd -DskipTests package
java -jar target/shopsmart-api-0.0.1-SNAPSHOT.jar
```

Configuration : `src/main/resources/application.properties` (port 8082, MySQL local 3306,
`ddl-auto=update`, `open-in-view=false`).

Vérification des logs : `HikariPool ... Start completed`, `Tomcat started on port 8082`,
`Started ShopSmartApplication`.

## 3. API REST

Base : `http://localhost:8082/api`

| Ressource | Endpoints |
|---|---|
| Clients | `GET /clients`, `GET /clients/{id}`, `POST /clients`, `PUT /clients/{id}`, `DELETE /clients/{id}` |
| Produits | `GET /produits[?categorie=Sport]`, `GET /produits/{id}`, `POST /produits`, `PUT /produits/{id}`, `DELETE /produits/{id}` |
| Commandes | `GET /commandes`, `GET /commandes/{id}`, `POST /commandes`, `PATCH /commandes/{id}/statut` |

Règles de gestion portées par les Services :

- email client unique (insensible à la casse) ;
- référence produit unique (insensible à la casse) ;
- `prix > 0` et `stock >= 0` ;
- stock décrémenté à la création d'une commande, prix unitaire figé à la création ;
- stock restitué si la commande passe à `ANNULEE` ;
- transitions autorisées : `EN_ATTENTE → VALIDEE|ANNULEE`, `VALIDEE → EXPEDIEE|ANNULEE`,
  `EXPEDIEE → LIVREE`, `LIVREE` et `ANNULEE` terminales ;
- suppression d'un client ayant des commandes refusée ;
- suppression d'un produit déjà commandé refusée.

### Erreurs uniformes

Format `ErrorResponse` :

```json
{
  "timestamp": "2026-12-03T14:39:36.410",
  "status": 404,
  "error": "Not Found",
  "message": "Client introuvable avec l'id 999",
  "path": "/api/clients/999",
  "details": []
}
```

| Exception | HTTP |
|---|---|
| `ResourceNotFoundException` | 404 |
| `BusinessException` | 409 |
| `StockInsuffisantException` | 422 |
| `MethodArgumentNotValidException` | 400 + `details` par champ |
| `HttpMessageNotReadableException` | 400 |
| `Exception` | 500, message générique |

## 4. Swagger / OpenAPI (étape 8)

- UI : <http://localhost:8082/swagger-ui.html>
- Contrat brut : <http://localhost:8082/v3/api-docs>
- Groupes : `Clients`, `Produits`, `Commandes`.

## 5. Frontend React (étape 9)

```powershell
cd 03-frontend
npm install
npm run dev
```

Ouvrir <http://localhost:5173>. Le fichier `.env` contient :

```
VITE_API_URL=http://localhost:8082/api
```

Le frontend permet :

- l'ajout, la modification et la suppression de clients ;
- l'ajout, la modification, la suppression et le filtrage des produits ;
- la création de commandes multi-lignes, avec contrôle visuel du stock ;
- le suivi du cycle de vie et l'annulation d'une commande ;
- un badge « API : ok » qui vérifie la disponibilité du backend.

CORS est autorisé pour `http://localhost:5173` sur `/api/**` dans
`config/CorsConfig.java`.

## 6. Recette

Les commandes de test sont dans [`tests-api.md`](tests-api.md).

## Dépannage

- **`Port 8082 was already in use`** : modifier `server.port` dans
  `src/main/resources/application.properties`, puis `VITE_API_URL` dans
  `03-frontend/.env`, et redémarrer les deux applications.

  Sur ce poste, le port 8080 est occupé par Oracle (`TNSLSNR.EXE`), c'est pourquoi le
  projet est configuré sur **8082**.

- **`Access denied for user 'shopsmart'`** : la base n'a pas encore été initialisée.
  Exécuter une fois `.\setup-mysql.ps1` (mot de passe `root` demandé).

- **Mot de passe `root` oublié** : lancer le script de réinitialisation. Il demande les
  droits administrateur (invite UAC), saisit un nouveau mot de passe, redémarre MySQL et
  propose d'initialiser ShopSmart :

  ```powershell
  .\reset-mysql-root.ps1
  ```

  Le mot de passe `root` change : mettre à jour les autres outils (MySQL Workbench, etc.)
  qui l'utilisaient.

- **`npm error Missing script: "dev"`** : `npm` a été lancé depuis un dossier parent.
  Se placer dans `03-frontend` (le dossier qui contient `package.json`) :

  ```powershell
  cd 03-frontend
  npm install
  npm run dev
  ```

- **`Communications link failure`** : le service MySQL n'est pas démarré ou le port n'est pas 3306.
- **`blocked by CORS policy`** : vérifier `config/CorsConfig.java` puis redémarrer le backend.

## 7. Analyse architecturale (étape 10)

Les cinq questions sont traitées dans [`ANALYSE-ETAPE-10.md`](ANALYSE-ETAPE-10.md).

## Organisation en couches

| Package | Responsabilité | Dépend de |
|---|---|---|
| `controller` | HTTP ↔ Java, codes 200/201/204 | `service`, `dto` |
| `service` | Règles de gestion, transactions | `repository`, `entity`, `dto`, `mapper`, `exception` |
| `mapper` | Entity ↔ DTO | `entity`, `dto` |
| `repository` | Lecture/écriture en base | `entity` |
| `entity` | Objets du domaine persistés | — |
| `dto` | Contrat d'API, validation | — |
| `exception` | Erreurs métier → HTTP | `dto` (format d'erreur) |
| `config` | OpenAPI, CORS | — |

Aucune entité JPA n'apparaît dans une signature de Controller. Aucun `Repository` n'est
importé par un Controller.
