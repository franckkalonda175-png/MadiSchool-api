require("dotenv").config();
const mysql = require("mysql2/promise");

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: process.env.DB_SSL === "true" ? {} : undefined,
  waitForConnections: true,
  connectionLimit: 5,
});

// Vérifie la connexion au démarrage : le résultat apparaît dans les logs de Render
pool
  .getConnection()
  .then((c) => {
    console.log("Base de données connectée");
    c.release();
  })
  .catch((err) => console.error("Connexion à la base impossible :", err.message));

module.exports = pool;
