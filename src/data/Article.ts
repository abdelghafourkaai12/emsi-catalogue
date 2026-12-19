import catalogue from "./articles.json";

export interface Article {
  code: string;
  nom: string;
  famille: string;
  gamme: string;
  marque: string;
  prixHT: number;
  tva: number;
  stock: number;
  seuilAlerte: number;
  unite: string;
  description: string;
  actif: boolean;
}

export const articles: Article[] = catalogue;

// Calcul du prix TTC
export const calculerTTC = (article: Article): number => {
  return Number(
    (article.prixHT * (1 + article.tva / 100)).toFixed(2)
  );
};

// Déterminer l'état du stock
export const getEtatStock = (article: Article): "Rupture" | "Stock faible" | "Disponible" => {
  if (article.stock === 0) return "Rupture";
  if (article.stock <= article.seuilAlerte) return "Stock faible";
  return "Disponible";
};


