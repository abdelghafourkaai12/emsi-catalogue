import * as SQLite from "expo-sqlite";

let databasePromise;

async function ajouterColonneSiAbsente(database, colonne, type) {
  const colonnes = await database.getAllAsync(
    "PRAGMA table_info(commandes)",
  );
  if (colonnes.some((column) => column.name === colonne)) {
    return;
  }

  try {
    await database.execAsync(
      `ALTER TABLE commandes ADD COLUMN ${colonne} ${type}`,
    );
  } catch (error) {
    const colonnesActualisees = await database.getAllAsync(
      "PRAGMA table_info(commandes)",
    );
    if (!colonnesActualisees.some((column) => column.name === colonne)) {
      throw error;
    }
  }
}

async function getDatabase() {
  if (!databasePromise) {
    databasePromise = SQLite.openDatabaseAsync("emsi-catalogue.db")
      .then(async (database) => {
        await database.execAsync(`
          PRAGMA journal_mode = WAL;
          CREATE TABLE IF NOT EXISTS commandes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            date TEXT NOT NULL,
            contenu TEXT NOT NULL,
            total REAL NOT NULL,
            latitude REAL,
            longitude REAL,
            ville TEXT
          );
        `);

        const columns = await database.getAllAsync(
          "PRAGMA table_info(commandes)",
        );
        const oldColumns = new Set(columns.map((column) => column.name));
        const hasBaseSchema =
          columns.some((column) => column.name === "id") &&
          columns.some((column) => column.name === "date") &&
          columns.some((column) => column.name === "contenu") &&
          columns.some((column) => column.name === "total");
        const hasExactSchema =
          hasBaseSchema &&
          (columns.length === 4 ||
            (columns.length === 6 &&
              oldColumns.has("latitude") &&
              oldColumns.has("longitude")) ||
            (columns.length === 7 &&
              oldColumns.has("latitude") &&
              oldColumns.has("longitude") &&
              oldColumns.has("ville")));
        let schemaMigrated = false;

        if (!hasExactSchema) {
          await database.execAsync(`
            DROP TABLE IF EXISTS commandes_migration;
            CREATE TABLE commandes_migration (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              date TEXT NOT NULL,
              contenu TEXT NOT NULL,
              total REAL NOT NULL,
              latitude REAL,
              longitude REAL,
              ville TEXT
            );
          `);
          if (oldColumns.has("contenu") || oldColumns.has("articles")) {
            const contenu = oldColumns.has("contenu")
              ? oldColumns.has("articles")
                ? "COALESCE(contenu, articles)"
                : "contenu"
              : "articles";
            const latitude = oldColumns.has("latitude") ? "latitude" : "NULL";
            const longitude = oldColumns.has("longitude")
              ? "longitude"
              : "NULL";
            const ville = oldColumns.has("ville") ? "ville" : "NULL";
            await database.execAsync(`
              INSERT INTO commandes_migration
                (date, contenu, total, latitude, longitude, ville)
              SELECT date, ${contenu}, total, ${latitude}, ${longitude}, ${ville}
              FROM commandes;
            `);
          }
          await database.execAsync(`
            DROP TABLE commandes;
            ALTER TABLE commandes_migration RENAME TO commandes;
          `);
          schemaMigrated = true;
        }

        if (!schemaMigrated) {
          await ajouterColonneSiAbsente(database, "latitude", "REAL");
          await ajouterColonneSiAbsente(database, "longitude", "REAL");
          await ajouterColonneSiAbsente(database, "ville", "TEXT");
        }

        return database;
      })
      .catch((error) => {
        databasePromise = undefined;
        throw error;
      });
  }

  return databasePromise;
}

function isArticlePanier(value) {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  return (
    (typeof value.id === "string" || typeof value.id === "number") &&
    typeof value.nom === "string" &&
    typeof value.prix === "number" &&
    typeof value.quantite === "number" &&
    Number.isInteger(value.quantite) &&
    value.quantite > 0
  );
}

function parseArticles(json) {
  const articles = JSON.parse(json);
  if (!Array.isArray(articles) || !articles.every(isArticlePanier)) {
    throw new Error("Les articles enregistrés d'une commande sont invalides.");
  }
  return articles;
}

export async function initDB() {
  await getDatabase();
}

export async function listerCommandes() {
  const database = await getDatabase();
  const rows = await database.getAllAsync(
    `SELECT id, date, contenu, total, latitude, longitude, ville
     FROM commandes
     ORDER BY date DESC`,
  );

  return rows.map((row) => ({
    id: String(row.id),
    utilisateurId: 0,
    utilisateurNom: "",
    date: row.date,
    articles: parseArticles(row.contenu),
    total: row.total,
    latitude: row.latitude,
    longitude: row.longitude,
    ville: row.ville,
  }));
}

export async function enregistrerCommande(commande) {
  const database = await getDatabase();
  const contenu = JSON.stringify(commande.articles);
  await database.runAsync(
    `INSERT INTO commandes
      (date, contenu, total, latitude, longitude, ville)
     VALUES (?, ?, ?, ?, ?, ?)`,
    commande.date,
    contenu,
    commande.total,
    commande.latitude,
    commande.longitude,
    commande.ville,
  );
}

export async function sauvegarderCommande(items, total) {
  const database = await getDatabase();
  const contenu = JSON.stringify(items);
  await database.runAsync(
    `INSERT INTO commandes
      (date, contenu, total, latitude, longitude, ville)
     VALUES (?, ?, ?, ?, ?, ?)`,
    new Date().toISOString(),
    contenu,
    total,
    null,
    null,
    null,
  );
}

export async function getCommandes() {
  const database = await getDatabase();
  const rows = await database.getAllAsync(
    `SELECT id, date, contenu, total, latitude, longitude, ville
     FROM commandes
     ORDER BY date DESC`,
  );

  return rows.map((row) => ({
    id: String(row.id),
    date: row.date,
    total: row.total,
    contenu: parseArticles(row.contenu),
    latitude: row.latitude,
    longitude: row.longitude,
    ville: row.ville,
  }));
}

export async function supprimerCommande(id) {
  const database = await getDatabase();
  await database.runAsync(
    "DELETE FROM commandes WHERE CAST(id AS TEXT) = ?",
    id,
  );
}

export async function supprimerToutesLesCommandes() {
  const database = await getDatabase();
  await database.runAsync("DELETE FROM commandes");
}

export async function supprimerCommandeEnregistree(id, _utilisateurId) {
  const database = await getDatabase();
  await database.runAsync("DELETE FROM commandes WHERE CAST(id AS TEXT) = ?", id);
}

export async function supprimerCommandesEnregistrees(_utilisateurId) {
  const database = await getDatabase();
  await database.runAsync("DELETE FROM commandes");
}
