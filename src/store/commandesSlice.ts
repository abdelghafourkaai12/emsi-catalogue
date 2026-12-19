import {
  createAsyncThunk,
  createSlice,
  nanoid,
} from "@reduxjs/toolkit";
import type { ArticlePanier } from "./panierStore";
import {
  enregistrerCommande as enregistrerCommandeEnBase,
  listerCommandes,
  supprimerCommandeEnregistree,
  supprimerCommandesEnregistrees,
} from "./commandesRepository";

export type Commande = {
  id: string;
  utilisateurId: number;
  utilisateurNom: string;
  date: string;
  articles: ArticlePanier[];
  total: number;
  latitude: number | null;
  longitude: number | null;
  ville: string | null;
};

type NouvelleCommande = Omit<Commande, "id" | "date">;

type CommandesState = {
  items: Commande[];
  chargement: "enCours" | "termine" | "erreur";
  enregistrement: boolean;
  erreurChargement: string | null;
};

const initialState: CommandesState = {
  items: [],
  chargement: "enCours",
  enregistrement: false,
  erreurChargement: null,
};

export const chargerCommandes = createAsyncThunk(
  "commandes/charger",
  () => listerCommandes(),
);

export const ajouterCommande = createAsyncThunk(
  "commandes/ajouter",
  async (nouvelleCommande: NouvelleCommande) => {
    const commande: Commande = {
      ...nouvelleCommande,
      id: nanoid(),
      date: new Date().toISOString(),
    };
    await enregistrerCommandeEnBase(commande);
    return commande;
  },
);

export const supprimerCommande = createAsyncThunk(
  "commandes/supprimer",
  async ({ id, utilisateurId }: { id: string; utilisateurId: number }) => {
    await supprimerCommandeEnregistree(id, utilisateurId);
    return id;
  },
);

export const supprimerCommandesUtilisateur = createAsyncThunk(
  "commandes/supprimerUtilisateur",
  async (utilisateurId: number) => {
    await supprimerCommandesEnregistrees(utilisateurId);
    return utilisateurId;
  },
);

const commandesSlice = createSlice({
  name: "commandes",
  initialState,
  reducers: {},
  extraReducers(builder) {
    builder
      .addCase(chargerCommandes.pending, (state) => {
        state.chargement = "enCours";
        state.erreurChargement = null;
      })
      .addCase(chargerCommandes.fulfilled, (state, action) => {
        state.items = action.payload;
        state.chargement = "termine";
      })
      .addCase(chargerCommandes.rejected, (state, action) => {
        state.chargement = "erreur";
        state.erreurChargement =
          action.error.message ?? "Impossible de charger les commandes.";
      })
      .addCase(ajouterCommande.pending, (state) => {
        state.enregistrement = true;
      })
      .addCase(ajouterCommande.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
        state.enregistrement = false;
      })
      .addCase(ajouterCommande.rejected, (state) => {
        state.enregistrement = false;
      })
      .addCase(supprimerCommande.fulfilled, (state, action) => {
        state.items = state.items.filter(
          (commande) => commande.id !== action.payload,
        );
      })
      .addCase(supprimerCommandesUtilisateur.fulfilled, (state, action) => {
        state.items = state.items.filter(
          (commande) => commande.utilisateurId !== action.payload,
        );
      });
  },
});

export default commandesSlice.reducer;
