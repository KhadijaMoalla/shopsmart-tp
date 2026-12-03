-- ============================================================
-- ShopSmart : création de la base, de l'utilisateur et des tables
-- À exécuter dans MySQL Workbench avec le compte root
-- ============================================================
DROP DATABASE IF EXISTS shopsmart;
CREATE DATABASE shopsmart CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'shopsmart'@'localhost' IDENTIFIED BY 'shopsmart';
CREATE USER IF NOT EXISTS 'shopsmart'@'127.0.0.1' IDENTIFIED BY 'shopsmart';
GRANT ALL PRIVILEGES ON shopsmart.* TO 'shopsmart'@'localhost';
GRANT ALL PRIVILEGES ON shopsmart.* TO 'shopsmart'@'127.0.0.1';
FLUSH PRIVILEGES;




USE shopsmart;

-- ---------- Tables ----------
CREATE TABLE clients (
    id BIGINT NOT NULL AUTO_INCREMENT,
    nom VARCHAR(100) NOT NULL,
    prenom VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL,
    telephone VARCHAR(20),
    PRIMARY KEY (id),
    CONSTRAINT uk_clients_email UNIQUE (email)
) ENGINE=InnoDB;

CREATE TABLE produits (
    id BIGINT NOT NULL AUTO_INCREMENT,
    reference VARCHAR(30) NOT NULL,
    nom VARCHAR(150) NOT NULL,
    description VARCHAR(500),
    prix DECIMAL(10,2) NOT NULL,
    stock INT NOT NULL,
    categorie VARCHAR(50),
    PRIMARY KEY (id),
    CONSTRAINT uk_produits_reference UNIQUE (reference)
) ENGINE=InnoDB;

CREATE TABLE commandes (
    id BIGINT NOT NULL AUTO_INCREMENT,
    date_commande DATETIME(6) NOT NULL,
    statut VARCHAR(20) NOT NULL,
    client_id BIGINT NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_commandes_client FOREIGN KEY (client_id) REFERENCES clients (id)
) ENGINE=InnoDB;

CREATE TABLE lignes_commande (
    id BIGINT NOT NULL AUTO_INCREMENT,
    commande_id BIGINT NOT NULL,
    produit_id BIGINT NOT NULL,
    quantite INT NOT NULL,
    prix_unitaire DECIMAL(10,2) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_lignes_commande FOREIGN KEY (commande_id) REFERENCES commandes (id),
    CONSTRAINT fk_lignes_produit FOREIGN KEY (produit_id) REFERENCES produits (id)
) ENGINE=InnoDB;

-- ---------- Données de démonstration ----------
INSERT INTO clients (nom, prenom, email, telephone) VALUES
('Ben Salah', 'Amine', 'amine.bensalah@mail.com', '20111222'),
('Trabelsi', 'Sarra', 'sarra.trabelsi@mail.com', '21333444'),
('Gharbi', 'Youssef','youssef.gharbi@mail.com', '22555666'),
('Mansouri', 'Ines', 'ines.mansouri@mail.com', '23777888'),
('Jebali', 'Karim', 'karim.jebali@mail.com', NULL),
('Hamdi', 'Lina', 'lina.hamdi@mail.com', '25999000');

INSERT INTO produits (reference, nom, description, prix, stock, categorie) VALUES
('LIV-001', 'Architecture logicielle', 'Manuel de référence', 45.00, 30, 'Livre'),
('LIV-002', 'Java en pratique', 'Guide pour développeurs', 38.50, 25, 'Livre'),
('SPO-001', 'Ballon de football', 'Taille 5, usage loisir', 29.90, 40, 'Sport'),
('SPO-002', 'Tapis de yoga', 'Antidérapant, 6 mm', 24.00, 15, 'Sport'),
('ELE-001', 'Clavier mécanique', 'Disposition AZERTY', 120.00, 12, 'Électronique'),
('ELE-002', 'Souris sans fil', 'Batterie 12 mois', 35.00, 50, 'Électronique'),
('MAI-001', 'Lampe de bureau', 'LED, intensité réglable', 42.00, 18, 'Maison'),
('MAI-002', 'Tasse isotherme', '350 ml, inox', 19.90, 60, 'Maison');

INSERT INTO commandes (date_commande, statut, client_id) VALUES
('2026-09-15 10:30:00', 'LIVREE', 1),
('2026-10-02 14:05:00', 'EN_ATTENTE', 2);

INSERT INTO lignes_commande (commande_id, produit_id, quantite, prix_unitaire) VALUES
(1, 1, 1, 45.00),
(1, 6, 2, 35.00),
(2, 3, 1, 29.90);
