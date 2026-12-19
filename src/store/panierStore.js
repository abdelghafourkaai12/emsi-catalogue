import { create } from "zustand";

export const usePanier = create((set) => ({
  articles: [],
  ajouter: (produit) =>
    set((state) => {
      const existe = state.articles.find((article) => article.id === produit.id);
      if (existe) {
        return {
          articles: state.articles.map((article) =>
            article.id === produit.id
              ? { ...article, quantite: article.quantite + 1 }
              : article,
          ),
        };
      }

      return {
        articles: [
          ...state.articles,
          {
            id: produit.id,
            nom: produit.nom,
            prix: produit.prix,
            quantite: 1,
          },
        ],
      };
    }),
  diminuer: (id) =>
    set((state) => ({
      articles: state.articles
        .map((article) =>
          article.id === id
            ? { ...article, quantite: article.quantite - 1 }
            : article,
        )
        .filter((article) => article.quantite > 0),
    })),
  retirer: (id) =>
    set((state) => ({
      articles: state.articles.filter((article) => article.id !== id),
    })),
  vider: () => set({ articles: [] }),
}));
