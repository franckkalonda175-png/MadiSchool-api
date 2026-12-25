-- La base est déjà créée par Raff : pas de CREATE DATABASE ici
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS classes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(20) NOT NULL,
  ordre TINYINT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS options_scolaires (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS utilisateurs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(80) NOT NULL,
  postnom VARCHAR(80) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  mot_de_passe VARCHAR(255) NOT NULL,
  classe_id INT NOT NULL,
  option_id INT NOT NULL,
  role ENUM('eleve', 'admin') NOT NULL DEFAULT 'eleve',
  cree_le TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (classe_id) REFERENCES classes(id),
  FOREIGN KEY (option_id) REFERENCES options_scolaires(id)
);

INSERT IGNORE INTO classes (nom, ordre) VALUES
('1ère', 1), ('2ème', 2), ('3ème', 3), ('4ème', 4);

INSERT IGNORE INTO options_scolaires (nom) VALUES
('Commercial et gestion'),
('Construction cycle long'),
('Électronique'),
('Scientifique');
