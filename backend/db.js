const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const articles = require("../src/data/articles.json");

const db = new DatabaseSync(
  process.env.EMSI_CATALOGUE_DB_PATH ??
    path.join(__dirname, "emsi-catalogue.db"),
);
db.exec("PRAGMA journal_mode = WAL");
db.exec(`
  CREATE TABLE IF NOT EXISTS commandes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    login TEXT NOT NULL,
    date TEXT NOT NULL,
    total REAL NOT NULL,
    articles TEXT NOT NULL,
    latitude REAL,
    longitude REAL,
    ville TEXT
  );
  CREATE TABLE IF NOT EXISTS produits (
    id TEXT PRIMARY KEY,
    nom TEXT NOT NULL,
    marque TEXT NOT NULL,
    prix REAL NOT NULL
  );
`);

const columns = new Set(
  db.prepare("PRAGMA table_info(commandes)").all().map((column) => column.name),
);
if (!columns.has("latitude")) {
  db.exec("ALTER TABLE commandes ADD COLUMN latitude REAL");
}
if (!columns.has("longitude")) {
  db.exec("ALTER TABLE commandes ADD COLUMN longitude REAL");
}
if (!columns.has("ville")) {
  db.exec("ALTER TABLE commandes ADD COLUMN ville TEXT");
}

const enregistrerProduit = db.prepare(`
  INSERT INTO produits (id, nom, marque, prix)
  VALUES (?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET
    nom = excluded.nom,
    marque = excluded.marque,
    prix = excluded.prix
`);
for (const article of articles) {
  if (!article.actif) {
    continue;
  }
  const prix = Number((article.prixHT * (1 + article.tva / 100)).toFixed(2));
  enregistrerProduit.run(article.code, article.nom, article.marque, prix);
}

module.exports = db;
