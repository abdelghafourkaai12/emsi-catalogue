const express = require("express");
const QRCode = require("qrcode");
const db = require("./db");

const app = express();
const port = Number(process.env.PORT ?? 3000);

app.use((req, res, next) => {
  res.set("Access-Control-Allow-Origin", "*");
  res.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.set("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }
  next();
});
app.use(express.json({ limit: "1mb" }));

function nombreOuNull(value, minimum, maximum) {
  return typeof value === "number" &&
    Number.isFinite(value) &&
    value >= minimum &&
    value <= maximum
    ? value
    : null;
}

function normaliserArticles(articles) {
  if (!Array.isArray(articles) || articles.length === 0) {
    return null;
  }

  const normalises = articles.map((article) => {
    if (
      typeof article !== "object" ||
      article === null ||
      (typeof article.id !== "string" && typeof article.id !== "number") ||
      !Number.isInteger(article.quantite) ||
      article.quantite < 1
    ) {
      return null;
    }

    const produit = db
      .prepare("SELECT id, nom, prix FROM produits WHERE id = ?")
      .get(String(article.id));
    if (!produit) {
      return null;
    }

    return {
      id: produit.id,
      nom: produit.nom,
      prix: produit.prix,
      quantite: article.quantite,
    };
  });

  return normalises.every(Boolean) ? normalises : null;
}

function echapperHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

app.get("/", (_req, res) => {
  res.type("html").send(
    '<!doctype html><html lang="fr"><meta charset="utf-8"><title>EMSI Catalogue API</title><body><h1>EMSI Catalogue API</h1><p>Le serveur est actif.</p><p><a href="/carte">Ouvrir la carte des commandes</a></p><p><a href="/etiquettes">Imprimer les étiquettes QR des produits</a></p></body></html>',
  );
});

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/produits/:id", (req, res) => {
  const produit = db
    .prepare("SELECT id, nom, marque, prix FROM produits WHERE id = ?")
    .get(req.params.id);
  if (!produit) {
    return res.status(404).json({ error: "Produit introuvable." });
  }
  return res.json(produit);
});

app.post("/api/commandes", (req, res, next) => {
  try {
    const body = req.body ?? {};
    const login = typeof body.login === "string" ? body.login.trim() : "";
    const articles = normaliserArticles(body.articles);
    if (!login || !articles) {
      return res.status(400).json({
        error: "Le login et une liste valide d'articles sont obligatoires.",
      });
    }

    const total = articles.reduce(
      (sum, article) => sum + article.prix * article.quantite,
      0,
    );
    const date = new Date().toISOString();
    const latitude = nombreOuNull(body.latitude, -90, 90);
    const longitude = nombreOuNull(body.longitude, -180, 180);
    const ville =
      typeof body.ville === "string" && body.ville.trim()
        ? body.ville.trim().slice(0, 120)
        : null;
    const result = db
      .prepare(
        `INSERT INTO commandes
          (login, date, total, articles, latitude, longitude, ville)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        login,
        date,
        total,
        JSON.stringify(articles),
        latitude,
        longitude,
        ville,
      );

    return res.status(201).json({
      id: Number(result.lastInsertRowid),
      login,
      date,
      total,
      latitude,
      longitude,
      ville,
    });
  } catch (error) {
    return next(error);
  }
});

app.get("/etiquettes", async (_req, res, next) => {
  try {
    const produits = db
      .prepare("SELECT id, nom, prix FROM produits ORDER BY id")
      .all();
    const etiquettes = await Promise.all(
      produits.map(async (produit) => {
        const image = await QRCode.toDataURL(`EMSI-PRODUIT:${produit.id}`, {
          width: 220,
          margin: 1,
        });
        return `<div class="etiquette">
          <img src="${image}" alt="QR code ${echapperHTML(produit.nom)}">
          <b>${echapperHTML(produit.nom)}</b>
          <span>${produit.prix} DH</span>
          <small>${echapperHTML(produit.id)}</small>
        </div>`;
      }),
    );

    return res.type("html").send(`<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Étiquettes – EMSI Catalogue</title>
  <style>
    body { font-family: system-ui, sans-serif; margin: 24px; color: #172B4D; }
    .grille { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 16px; }
    .etiquette { border: 2px dashed #94A3B8; border-radius: 10px; padding: 12px; display: flex; flex-direction: column; align-items: center; gap: 6px; break-inside: avoid; }
    .etiquette img { width: 180px; height: 180px; }
    button { margin-bottom: 16px; padding: 10px 16px; }
    @media print { button { display: none; } body { margin: 8px; } }
  </style>
</head>
<body>
  <button onclick="window.print()">Imprimer les étiquettes</button>
  <div class="grille">${etiquettes.join("")}</div>
</body>
</html>`);
  } catch (error) {
    return next(error);
  }
});

app.get("/carte", (_req, res, next) => {
  try {
    const commandes = db
      .prepare(
        `SELECT id, login, date, total, latitude, longitude, ville
         FROM commandes
         WHERE latitude IS NOT NULL AND longitude IS NOT NULL
         ORDER BY date DESC`,
      )
      .all();
    const donnees = JSON.stringify(commandes).replaceAll("<", "\\u003c");

    return res.type("html").send(`<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Carte des commandes – EMSI Catalogue</title>
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    body { margin: 0; font-family: system-ui, sans-serif; }
    header { padding: 12px 20px; background: #172B4D; color: white; }
    header a { color: #93C5FD; }
    #carte { height: calc(100vh - 50px); }
  </style>
</head>
<body>
  <header>Carte des commandes (${commandes.length}) · <a href="/">retour à la base</a></header>
  <div id="carte"></div>
  <script>
    const commandes = ${donnees};
    const carte = L.map("carte").setView([31.8, -7.1], 6);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap"
    }).addTo(carte);
    for (const commande of commandes) {
      const texte = document.createElement("div");
      texte.textContent =
        "Commande n°" + commande.id + " – " + commande.login + " – " +
        commande.total + " DH – " + (commande.ville ?? "") + " – " +
        commande.date;
      L.marker([commande.latitude, commande.longitude])
        .addTo(carte)
        .bindPopup(texte);
    }
    if (commandes.length > 0) {
      carte.fitBounds(
        commandes.map((commande) => [commande.latitude, commande.longitude]),
        { padding: [40, 40], maxZoom: 15 }
      );
    }
  </script>
</body>
</html>`);
  } catch (error) {
    return next(error);
  }
});

app.use((error, _req, res, _next) => {
  console.error(error);
  const status = error.status === 400 ? 400 : 500;
  return res.status(status).json({
    error: status === 400 ? "La requête est invalide." : "Erreur interne du serveur.",
  });
});

app.listen(port, "0.0.0.0", () => {
  console.log(`EMSI Catalogue backend prêt sur http://localhost:${port}`);
});
