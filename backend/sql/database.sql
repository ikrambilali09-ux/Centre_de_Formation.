CREATE DATABASE IF NOT EXISTS centre_formation CHARACTER SET utf8mb4;
USE centre_formation;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(80) NOT NULL, prenom VARCHAR(80) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE, telephone VARCHAR(20),
  mot_de_passe VARCHAR(255) NOT NULL,
  role ENUM('admin','formateur','apprenant') NOT NULL DEFAULT 'apprenant'
);
CREATE TABLE formateurs (
  user_id INT PRIMARY KEY, photo VARCHAR(255),
  qualifications TEXT, experiences TEXT,
  statut ENUM('en_attente','valide','refuse') DEFAULT 'en_attente',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE domaines (
  id INT AUTO_INCREMENT PRIMARY KEY, nom VARCHAR(100) NOT NULL,
  parent_id INT NULL,
  FOREIGN KEY (parent_id) REFERENCES domaines(id) ON DELETE CASCADE
);
CREATE TABLE formateur_domaines (
  formateur_id INT, domaine_id INT, PRIMARY KEY (formateur_id, domaine_id),
  FOREIGN KEY (formateur_id) REFERENCES formateurs(user_id) ON DELETE CASCADE,
  FOREIGN KEY (domaine_id) REFERENCES domaines(id) ON DELETE CASCADE
);
CREATE TABLE modules (
  id INT AUTO_INCREMENT PRIMARY KEY, formateur_id INT NOT NULL, domaine_id INT NOT NULL,
  titre VARCHAR(150) NOT NULL, description TEXT,
  statut ENUM('en_attente','valide','refuse') DEFAULT 'en_attente', motif_refus TEXT,
  FOREIGN KEY (formateur_id) REFERENCES formateurs(user_id) ON DELETE CASCADE,
  FOREIGN KEY (domaine_id) REFERENCES domaines(id)
);
CREATE TABLE chapitres (
  id INT AUTO_INCREMENT PRIMARY KEY, module_id INT NOT NULL, titre VARCHAR(150) NOT NULL,
  FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE CASCADE
);
CREATE TABLE elements (
  id INT AUTO_INCREMENT PRIMARY KEY, chapitre_id INT NOT NULL,
  titre VARCHAR(150) NOT NULL, duree_minutes INT NOT NULL,
  FOREIGN KEY (chapitre_id) REFERENCES chapitres(id) ON DELETE CASCADE
);
CREATE TABLE seances (
  id INT AUTO_INCREMENT PRIMARY KEY, module_id INT NOT NULL,
  date_seance DATE NOT NULL, heure_debut TIME NOT NULL, heure_fin TIME NOT NULL,
  tarif DECIMAL(8,2) NOT NULL, mode ENUM('presentiel','distance','les_deux') NOT NULL,
  places INT NOT NULL,
  FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE CASCADE
);
CREATE TABLE seance_elements (
  seance_id INT, element_id INT, PRIMARY KEY (seance_id, element_id),
  FOREIGN KEY (seance_id) REFERENCES seances(id) ON DELETE CASCADE,
  FOREIGN KEY (element_id) REFERENCES elements(id) ON DELETE CASCADE
);
CREATE TABLE inscriptions (
  id INT AUTO_INCREMENT PRIMARY KEY, seance_id INT NOT NULL, apprenant_id INT NOT NULL,
  mode ENUM('presentiel','distance') NOT NULL,
  date_inscription TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (seance_id, apprenant_id),
  FOREIGN KEY (seance_id) REFERENCES seances(id) ON DELETE CASCADE,
  FOREIGN KEY (apprenant_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE questions (
  id INT AUTO_INCREMENT PRIMARY KEY, seance_id INT NOT NULL,
  enonce TEXT NOT NULL, points INT NOT NULL DEFAULT 1,
  FOREIGN KEY (seance_id) REFERENCES seances(id) ON DELETE CASCADE
);
CREATE TABLE propositions (
  id INT AUTO_INCREMENT PRIMARY KEY, question_id INT NOT NULL,
  texte VARCHAR(255) NOT NULL, correcte BOOLEAN DEFAULT FALSE,
  FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
);
CREATE TABLE resultats (
  seance_id INT, apprenant_id INT, score INT NOT NULL,
  PRIMARY KEY (seance_id, apprenant_id),
  FOREIGN KEY (seance_id) REFERENCES seances(id) ON DELETE CASCADE,
  FOREIGN KEY (apprenant_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE evaluations (
  seance_id INT, apprenant_id INT,
  note TINYINT NOT NULL CHECK (note BETWEEN 1 AND 5), commentaire TEXT,
  PRIMARY KEY (seance_id, apprenant_id),
  FOREIGN KEY (seance_id) REFERENCES seances(id) ON DELETE CASCADE,
  FOREIGN KEY (apprenant_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE verifications (
  id INT AUTO_INCREMENT PRIMARY KEY, seance_id INT NOT NULL,
  lancee_le DATETIME DEFAULT CURRENT_TIMESTAMP, delai_secondes INT DEFAULT 30,
  FOREIGN KEY (seance_id) REFERENCES seances(id) ON DELETE CASCADE
);
CREATE TABLE presences (
  verification_id INT, apprenant_id INT, confirmee_le DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (verification_id, apprenant_id),
  FOREIGN KEY (verification_id) REFERENCES verifications(id) ON DELETE CASCADE,
  FOREIGN KEY (apprenant_id) REFERENCES users(id) ON DELETE CASCADE
);
