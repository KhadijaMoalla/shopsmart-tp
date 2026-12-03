# Étape 10 — Analyse de la transformation architecturale

Cette étape ne demande pas de code : il s'agit d'argumenter à partir des responsabilités,
des dépendances, du couplage, de la testabilité et du déploiement.

## 1. Quels packages du backend n'ont pas changé en ajoutant le frontend ? Pourquoi ?

Les packages **`entity`, `repository`, `service`, `mapper`, `dto`, `exception`** n'ont pas
changé. Les contrôleurs non plus dans leur logique : ils exposent déjà le contrat REST.

La seule addition côté backend est `config/CorsConfig.java`, qui autorise l'origine
`http://localhost:5173`. C'est une préoccupation de **transport HTTP**, pas de domaine.

Pourquoi ? Le frontend est un **client parmi d'autres** du contrat REST. Il ne connaît que
les URL, les DTO JSON et les codes HTTP. Le backend ne dépend pas du frontend : la flèche de
dépendance va du client vers le serveur, jamais l'inverse. Un backend qui devrait changer à
chaque changement d'interface serait couplé à sa présentation.

## 2. Quel fichier ou quel outil définit le contrat entre frontend et backend ?

Le contrat est défini par **la combinaison des contrôleurs, des DTO et de la documentation
OpenAPI** :

- `controller/ClientController.java`, `ProduitController.java`, `CommandeController.java` :
  chemins, verbes HTTP, paramètres, codes de retour ;
- `dto/*RequestDTO.java` et `*ResponseDTO.java` : structure exacte des corps JSON et
  contraintes de validation ;
- `config/OpenApiConfig.java` + Springdoc : contrat formel généré sur `/v3/api-docs` et
  explorable sur `/swagger-ui.html` ;
- côté frontend, `03-frontend/src/api.js` et `.env`
  (`VITE_API_URL=http://localhost:8082/api`) matérialisent la consommation de ce contrat.

OpenAPI est la **description formelle** ; Swagger UI est l'**interface** qui permet de
l'explorer et de le tester. Le fichier `api.js` est le point unique côté React où les URL et
les formats sont connus.

## 3. Que faudrait-il modifier pour remplacer React par une application mobile ?

En principe **aucun code métier du backend**. Une application mobile est un nouveau client
du même contrat :

1. créer le client mobile (Flutter, React Native, Kotlin/Swift…) et consommer les mêmes
   endpoints `/api/...` ;
2. si l'application est native, CORS ne s'applique pas (CORS est une règle de navigateur) ;
   sinon ajouter l'origine du client web mobile dans `CorsConfig` ;
3. si le mobile a des besoins spécifiques (pagination, payload allégé, version d'API),
   ajouter des DTO ou des endpoints **versionnés** plutôt que modifier les entités ;
4. conserver les Services comme unique lieu des règles de gestion.

Les couches `service`, `repository`, `entity` et `mapper` restent intactes : c'est la
démonstration du découplage entre le domaine et les interfaces.

## 4. Quelles règles métier ne doivent surtout pas se retrouver dans le frontend ?

Toutes les règles qui protègent l'intégrité des données, car le frontend est contournable
(DevTools, Postman, requête forgée) :

- unicité de l'email client et de la référence produit
  (`ClientService`, `ProduitService`) ;
- `prix > 0` et `stock >= 0` (`ProduitService.validate`) ;
- décrément du stock et refus si stock insuffisant (`CommandeService.create`) ;
- prix unitaire figé à la date de commande (`CommandeService.create`) ;
- transitions de statut autorisées (`StatutCommande.peutPasserA`, `CommandeService`) ;
- restitution du stock à l'annulation (`CommandeService.changerStatut`) ;
- refus de supprimer un client ayant des commandes ou un produit déjà commandé
  (`ClientService.delete`, `ProduitService.delete`).

Le frontend peut **prévenir** l'utilisateur (stock affiché, bouton désactivé, contrôle de
saisie), mais il ne doit jamais être **l'autorité**. Les contrôles React sont du confort
d'usage ; les contrôles Spring sont la sécurité et la cohérence.

## 5. Que faudrait-il faire pour extraire un « Product Service » ? Quelles dépendances casser ?

Il faudrait :

1. déplacer `Produit`, `ProduitRepository`, `ProduitService`, `ProduitController`,
   `ProduitMapper`, `ProduitRequestDTO`/`ProduitResponseDTO` dans un service autonome ;
2. lui donner sa propre base (ou au minimum son propre schéma) et son propre déploiement ;
3. exposer une API produit (REST ou messaging) et faire appeler cette API par le service
   commandes ;
4. remplacer les appels JPA directs par un **port** (interface) et un adaptateur HTTP, avec
   gestion des pannes, timeouts et retries ;
5. revoir les transactions : la création d'une commande et la décrémentation du stock ne
   peuvent plus être une seule transaction locale. Il faut une saga, une compensation, ou
   une réservation de stock avec idempotence.

Dépendances à casser :

- `CommandeService` importe aujourd'hui `ProduitRepository` : il devra passer par le
  Product Service ;
- `LigneCommande` porte une clé étrangère `produit_id` vers `produits` : la contrainte FK
  inter-base disparaît, il faut conserver un identifiant de produit et gérer la cohérence
  applicative ;
- `ProduitService` importe `LigneCommandeRepository` pour refuser la suppression d'un
  produit commandé : cette règle devra être déplacée côté commandes ou vérifiée via l'API ;
- `CommandeMapper` lit `ligne.getProduit().getNom()` : il faudra un DTO de produit ou un
  appel de lecture au Product Service ;
- les tests d'intégration et le schéma SQL unique sont à découper.

## Conclusion : frontend séparé, monolithe modulaire ou microservices ?

- **Frontend séparé** : oui. React et Spring sont deux applications, deux origines, un seul
  contrat HTTP. C'est déjà le cas dans ce TP.
- **Monolithe modulaire** : oui. Un seul déploiement backend, mais des packages par rôle et
  des dépendances orientées `controller → service → repository`. C'est le choix de
  ShopSmart.
- **Microservices** : non, pas à ce stade. Le découpage introduirait des transactions
  distribuées, du réseau, de l'observabilité et des déploiements multiples pour une équipe
  réduite (C8) et un budget maîtrisé (C7).

Le monolithe en couches est le bon compromis : il reste simple à déployer et à tester, tout
en gardant des frontières nettes (`dto`, `service`, `repository`) qui rendraient une
extraction ultérieure possible. La complexité doit suivre le besoin, pas le précéder.
