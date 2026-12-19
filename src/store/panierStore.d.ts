export type ProduitPanier = {
  id: string | number;
  nom: string;
  prix: number;
};

export type ArticlePanier = ProduitPanier & {
  quantite: number;
};

type PanierState = {
  articles: ArticlePanier[];
  ajouter: (produit: ProduitPanier) => void;
  diminuer: (id: ProduitPanier["id"]) => void;
  retirer: (id: ProduitPanier["id"]) => void;
  vider: () => void;
};

export declare const usePanier: {
  <T>(selector: (state: PanierState) => T): T;
  getState: () => PanierState;
};
