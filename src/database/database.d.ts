import type { ArticlePanier } from "../store/panierStore";
import type { Commande } from "../store/commandesSlice";

export type CommandeEnregistree = {
  id: string;
  date: string;
  total: number;
  contenu: ArticlePanier[];
  latitude: number | null;
  longitude: number | null;
  ville: string | null;
};

export function initDB(): Promise<void>;
export function listerCommandes(): Promise<Commande[]>;
export function enregistrerCommande(commande: Commande): Promise<void>;
export function sauvegarderCommande(
  items: ArticlePanier[],
  total: number,
): Promise<void>;
export function getCommandes(): Promise<CommandeEnregistree[]>;
export function supprimerCommande(id: string): Promise<void>;
export function supprimerToutesLesCommandes(): Promise<void>;
export function supprimerCommandeEnregistree(
  id: string,
  utilisateurId: number,
): Promise<void>;
export function supprimerCommandesEnregistrees(
  utilisateurId: number,
): Promise<void>;
