import * as SQLite from "expo-sqlite";
import type { ArticlePanier } from "./panierStore";
import type { Commande } from "./commandesSlice";

type CommandeRow = {
  id: number;
  date: string;
  contenu: string;
  total: number;
};

let databasePromise: Promise<SQLite.SQLiteDatabase> | undefined;

async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = SQLite.openDatabaseAsync("emsi-catalogue.db")
      .then(async (database) => {
        await database.execAsync(`
          PRAGMA journal_mode = WAL;
          CREATE TABLE IF NOT EXISTS commandes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            date TEXT NOT NULL,
            contenu TEXT NOT NULL,
            total REAL NOT NULL
          );
        `);
        const columns = await database.getAllAsync<{ name: string }>(
          "PRAGMA table_info(commandes)",
        );
        const hasExactSchema =
          columns.length === 4 &&
          columns.some((column) => column.name === "id") &&
          columns.some((column) => column.name === "date") &&
          columns.some((column) => column.name === "contenu") &&
          columns.some((column) => column.name === "total");

        if (!hasExactSchema) {
          await database.execAsync(`
            DROP TABLE IF EXISTS commandes_migration;
            CREATE TABLE commandes_migration (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              date TEXT NOT NULL,
              contenu TEXT NOT NULL,
              total REAL NOT NULL
            );
          `);
          const oldColumns = new Set(columns.map((column) => column.name));
          if (oldColumns.has("contenu")) {
            await database.execAsync(`
              INSERT INTO commandes_migration (date, contenu, total)
              SELECT date,
                     CASE WHEN contenu IS NOT NULL THEN contenu ELSE articles END,
                     total
              FROM commandes;
            `);
          } else if (oldColumns.has("articles")) {
            await database.execAsync(`
              INSERT INTO commandes_migration (date, contenu, total)
              SELECT date, articles, total
              FROM commandes;
            `);
          }
          await database.execAsync(`
            DROP TABLE commandes;
            ALTER TABLE commandes_migration RENAME TO commandes;
          `);
        }
        return database;
      })
      .catch((error: unknown) => {
        databasePromise = undefined;
        throw error;
      });
  }

  return databasePromise;
}

function isArticlePanier(value: unknown): value is ArticlePanier {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const article = value as Record<string, unknown>;
  return (
    (typeof article.id === "string" || typeof article.id === "number") &&
    typeof article.nom === "string" &&
    typeof article.prix === "number" &&
    typeof article.quantite === "number" &&
    Number.isInteger(article.quantite) &&
    article.quantite > 0
  );
}

function parseArticles(json: string): ArticlePanier[] {
  const articles: unknown = JSON.parse(json);
  if (!Array.isArray(articles) || !articles.every(isArticlePanier)) {
    throw new Error("Les articles enregistrés d'une commande sont invalides.");
  }
  return articles;
}

export async function initDB(): Promise<void> {
  await getDatabase();
}

export async function listerCommandes(): Promise<Commande[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<CommandeRow>(
    `SELECT id, date, contenu, total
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
  }));
}

export async function enregistrerCommande(commande: Commande): Promise<void> {
  const database = await getDatabase();
  const contenu = JSON.stringify(commande.articles);
  await database.runAsync(
    `INSERT INTO commandes
      (date, contenu, total)
     VALUES (?, ?, ?)`,
    commande.date,
    contenu,
    commande.total,
  );
}

export async function sauvegarderCommande(
  items: ArticlePanier[],
  total: number,
): Promise<void> {
  const database = await getDatabase();
  const contenu = JSON.stringify(items);
  await database.runAsync(
    `INSERT INTO commandes
      (date, contenu, total)
     VALUES (?, ?, ?)`,
    new Date().toISOString(),
    contenu,
    total,
  );
}

export async function getCommandes(): Promise<
  { id: string; date: string; total: number; contenu: ArticlePanier[] }[]
> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<CommandeRow>(
    `SELECT id, date, contenu, total
     FROM commandes
     ORDER BY date DESC`,
  );

  return rows.map((row) => ({
    id: String(row.id),
    date: row.date,
    total: row.total,
    contenu: parseArticles(row.contenu),
  }));
}

export async function supprimerCommande(id: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync(
    "DELETE FROM commandes WHERE CAST(id AS TEXT) = ?",
    id,
  );
}

export async function supprimerToutesLesCommandes(): Promise<void> {
  const database = await getDatabase();
  await database.runAsync("DELETE FROM commandes");
}

export async function supprimerCommandeEnregistree(
  id: string,
  _utilisateurId: number,
): Promise<void> {
  const database = await getDatabase();
  await database.runAsync("DELETE FROM commandes WHERE CAST(id AS TEXT) = ?", id);
}

export async function supprimerCommandesEnregistrees(
  _utilisateurId: number,
): Promise<void> {
  const database = await getDatabase();
  await database.runAsync("DELETE FROM commandes");
}
