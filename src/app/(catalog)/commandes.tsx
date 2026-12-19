
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useEffect, useState } from "react";

import {
  getCommandes,
  supprimerCommande,
  supprimerToutesLesCommandes,
} from "../../store/commandesRepository";

import type { ArticlePanier } from "../../store/panierStore";

type CommandeSauvegardee = {
  id: string;
  date: string;
  total: number;
  contenu: ArticlePanier[];
  latitude: number | null;
  longitude: number | null;
  ville: string | null;
};

export default function CommandesScreen() {
  const [commandes, setCommandes] = useState<CommandeSauvegardee[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreurChargement, setErreurChargement] = useState<string | null>(
    null,
  );

  async function chargerDepuisSQLite() {
    setChargement(true);
    setErreurChargement(null);

    try {
      const donnees = await getCommandes();
      setCommandes(donnees);
    } catch {
      setErreurChargement(
        "Impossible de charger les commandes sauvegardées.",
      );
    } finally {
      setChargement(false);
    }
  }

  // Chargement initial des commandes depuis SQLite
  useEffect(() => {
    void chargerDepuisSQLite();
  }, []);

  async function viderHistorique() {
    try {
      await supprimerToutesLesCommandes();
      await chargerDepuisSQLite();
    } catch {
      Alert.alert("Erreur", "Impossible de vider l'historique.");
    }
  }

  async function supprimerUneCommande(id: string) {
    try {
      await supprimerCommande(id);
      await chargerDepuisSQLite();
    } catch {
      Alert.alert("Erreur", "Impossible de supprimer cette commande.");
    }
  }

  function confirmerVidageHistorique() {
    Alert.alert(
      "Vider l'historique",
      "Voulez-vous supprimer toutes vos commandes ?",
      [
        {
          text: "Annuler",
          style: "cancel",
        },
        {
          text: "Vider",
          style: "destructive",
          onPress: viderHistorique,
        },
      ],
    );
  }

  function rechargerCommandes() {
    void chargerDepuisSQLite();
  }

  const messageVide = chargement ? (
    <Text style={styles.vide}>
      Chargement des commandes…
    </Text>
  ) : erreurChargement ? (
    <View style={styles.contenuVide}>
      <Text style={styles.erreur}>
        {erreurChargement}
      </Text>

      <Pressable
        accessibilityRole="button"
        onPress={rechargerCommandes}
        style={styles.boutonVider}
      >
        <Text style={styles.texteBouton}>
          Réessayer
        </Text>
      </Pressable>
    </View>
  ) : (
    <Text style={styles.vide}>
      Aucune commande enregistrée.
    </Text>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.titre}>
        Commandes enregistrées
      </Text>

      <View style={styles.actions}>
        {!chargement &&
        !erreurChargement &&
        commandes.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            onPress={confirmerVidageHistorique}
            style={styles.boutonVider}
          >
            <Text style={styles.texteBouton}>
              Vider mon historique
            </Text>
          </Pressable>
        ) : null}
      </View>

      <FlatList
        data={
          !chargement && !erreurChargement
            ? commandes
            : []
        }
        keyExtractor={(commande) => commande.id}
        ListEmptyComponent={messageVide}
        contentContainerStyle={
          chargement ||
          erreurChargement ||
          commandes.length === 0
            ? styles.contenuVide
            : undefined
        }
        renderItem={({ item }) => (
          <View style={styles.carte}>
            <View style={styles.entete}>
              <View>
                <Text style={styles.nomCommande}>
                  Commande {item.id.slice(0, 8)}
                </Text>

                <Text style={styles.date}>
                  {new Date(item.date).toLocaleString("fr-FR")}
                </Text>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Supprimer cette commande"
                onPress={() => supprimerUneCommande(item.id)}
              >
                <Text style={styles.supprimer}>
                  Supprimer
                </Text>
              </Pressable>
            </View>

            {item.contenu.map((article) => (
              <Text
                key={article.id}
                style={styles.article}
              >
                {article.nom} — {article.quantite} ×{" "}
                {article.prix} DH
              </Text>
            ))}

            <Text style={styles.total}>
              Total : {item.total} DH
            </Text>
            {item.latitude !== null && item.longitude !== null ? (
              <Text style={styles.coordonnees}>
                X (longitude) : {item.longitude.toFixed(6)} — Y (latitude) :{" "}
                {item.latitude.toFixed(6)}
                {item.ville ? ` — ${item.ville}` : ""}
              </Text>
            ) : null}
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: "#F3F6FA",
  },

  titre: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#172B4D",
    marginBottom: 14,
  },

  actions: {
    gap: 10,
  },

  boutonVider: {
    backgroundColor: "#DC2626",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 14,
  },

  texteBouton: {
    color: "white",
    fontWeight: "bold",
  },

  contenuVide: {
    flexGrow: 1,
    justifyContent: "center",
  },

  vide: {
    textAlign: "center",
    color: "#526071",
  },

  erreur: {
    textAlign: "center",
    color: "#DC2626",
    marginBottom: 12,
  },

  carte: {
    backgroundColor: "white",
    padding: 14,
    borderRadius: 10,
    marginBottom: 12,
  },

  entete: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 10,
  },

  nomCommande: {
    color: "#172B4D",
    fontWeight: "bold",
    fontSize: 16,
  },

  date: {
    color: "#526071",
    marginTop: 4,
  },

  article: {
    marginTop: 5,
    color: "#334155",
  },

  total: {
    color: "#172B4D",
    fontWeight: "bold",
    textAlign: "right",
    marginTop: 10,
  },

  coordonnees: {
    color: "#526071",
    marginTop: 8,
  },

  supprimer: {
    color: "#DC2626",
    fontWeight: "bold",
  },
});
