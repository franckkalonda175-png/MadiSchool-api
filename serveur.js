require("dotenv").config();
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("./db");

const app = express();
app.use(cors());
app.use(express.json());

// Une erreur renvoie un message propre au lieu de faire tomber le serveur
const route = (fn) => (req, res) =>
  fn(req, res).catch((err) => {
    console.error(err);
    res.status(500).json({ erreur: "Erreur du serveur" });
  });

// Vérifie le jeton envoyé par l'application
function authentifier(req, res, next) {
  const entete = req.headers.authorization || "";
  const jeton = entete.startsWith("Bearer ") ? entete.slice(7) : null;
  if (!jeton) return res.status(401).json({ erreur: "Non connecté" });
  try {
    req.utilisateur = jwt.verify(jeton, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ erreur: "Session expirée, reconnecte-toi" });
  }
}

// Année scolaire : la rentrée est en septembre (à confirmer)
function anneeScolaireActuelle() {
  const maintenant = new Date();
  const debut = maintenant.getMonth() >= 8 ? maintenant.getFullYear() : maintenant.getFullYear() - 1;
  return `${debut}-${debut + 1}`;
}

// Page d'accueil de l'API : confirme que le serveur est en ligne
app.get("/", (req, res) => {
  res.send("API Madi School en ligne");
});

// Listes pour le formulaire d'inscription
app.get("/api/classes", route(async (req, res) => {
  const [lignes] = await db.query("SELECT id, nom, ordre FROM classes ORDER BY ordre");
  res.json(lignes);
}));

app.get("/api/options", route(async (req, res) => {
  const [lignes] = await db.query("SELECT id, nom FROM options_scolaires ORDER BY nom");
  res.json(lignes);
}));

// Inscription
app.post("/api/inscription", route(async (req, res) => {
  const { nom, postnom, classe_id, option_id, email, mot_de_passe } = req.body;
  if (!nom || !postnom || !classe_id || !option_id || !email || !mot_de_passe) {
    return res.status(400).json({ erreur: "Tous les champs sont obligatoires" });
  }
  if (mot_de_passe.length < 6) {
    return res.status(400).json({ erreur: "Le mot de passe doit contenir au moins 6 caractères" });
  }
  const hash = await bcrypt.hash(mot_de_passe, 10);
  try {
    await db.query(
      "INSERT INTO utilisateurs (nom, postnom, email, mot_de_passe, classe_id, option_id) VALUES (?, ?, ?, ?, ?, ?)",
      [nom.trim(), postnom.trim(), email.trim().toLowerCase(), hash, classe_id, option_id]
    );
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ erreur: "Cette adresse email est déjà utilisée" });
    }
    throw err;
  }
  res.status(201).json({ message: "Compte créé" });
}));

// Connexion : renvoie un jeton qui garde la session sur le téléphone
app.post("/api/connexion", route(async (req, res) => {
  const { email, mot_de_passe } = req.body;
  const [lignes] = await db.query(
    "SELECT * FROM utilisateurs WHERE email = ?",
    [(email || "").trim().toLowerCase()]
  );
  const utilisateur = lignes[0];
  const motDePasseOk = utilisateur && (await bcrypt.compare(mot_de_passe || "", utilisateur.mot_de_passe));
  if (!motDePasseOk) {
    return res.status(401).json({ erreur: "Email ou mot de passe incorrect" });
  }
  const jeton = jwt.sign({ id: utilisateur.id }, process.env.JWT_SECRET, { expiresIn: "30d" });
  res.json({ jeton });
}));

// Infos de l'élève connecté
app.get("/api/moi", authentifier, route(async (req, res) => {
  const [lignes] = await db.query(
    `SELECT u.id, u.nom, u.postnom, u.email, u.role,
            c.nom AS classe, c.ordre AS classe_ordre,
            o.nom AS option_nom
     FROM utilisateurs u
     JOIN classes c ON c.id = u.classe_id
     JOIN options_scolaires o ON o.id = u.option_id
     WHERE u.id = ?`,
    [req.utilisateur.id]
  );
  if (!lignes[0]) return res.status(404).json({ erreur: "Compte introuvable" });
  res.json({ ...lignes[0], annee_scolaire: anneeScolaireActuelle() });
}));

app.listen(process.env.PORT || 3000, () => {
  console.log("Madi School API lancée");
});
