import { useCallback, useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router } from "expo-router";
import { useDispatch, useSelector } from "react-redux";
import { useAuth } from "../../../context/AuthContext";
import { usePanier } from "../../../store/panierStore";
import { ajouterCommande } from "../../../store/commandesSlice";
import type { AppDispatch, RootState } from "../../../store/store";
import { postJSON } from "../../../api";
import { lirePosition } from "../../../utilitaires/position";
import { confirmerIdentite } from "../../../utilitaires/biometrie";
import { useSecousse } from "../../../utilitaires/secousse";
import NoteVocale from "../../../components/NoteVocale";
import * as Haptics from "expo-haptics";
import * as Speech from "expo-speech";

export default function PanierScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const articles = usePanier((state) => state.articles);
  const ajouter = usePanier((state) => state.ajouter);
  const diminuer = usePanier((state) => state.diminuer);
  const retirer = usePanier((state) => state.retirer);
  const vider = usePanier((state) => state.vider);
  const { user } = useAuth();
  const [message, setMessage] = useState("");
  const [erreur, setErreur] = useState(false);
  const [sauvegardeEnCours, setSauvegardeEnCours] = useState(false);
  const [demandeVider, setDemandeVider] = useState(false);
  const enregistrement = useSelector(
    (state: RootState) => state.commandes.enregistrement,
  );
  const total = articles.reduce(
    (somme, article) => somme + article.prix * article.quantite,
    0,
  );

  const demanderVidage = useCallback(() => {
    if (articles.length > 0) {
      setDemandeVider(true);
    }
  }, [articles.length]);
  useSecousse(demanderVidage);

  async function commander() {
    if (!user) {
      return;
    }
    if (articles.length === 0) {
      Alert.alert("Panier vide", "Ajoutez au moins un article avant d'enregistrer.");
      return;
    }

    setMessage("");
    setErreur(false);
    let commandeLocaleEnregistree = false;
    try {
      setSauvegardeEnCours(true);
      if (!(await confirmerIdentite())) {
        setMessage("Commande annulée.");
        return;
      }

      const position = await lirePosition();
      const articlesCommande = articles.map((article) => ({ ...article }));

      await dispatch(
        ajouterCommande({
          utilisateurId: user.id,
          utilisateurNom: user.nom,
          articles: articlesCommande,
          total,
          latitude: position?.latitude ?? null,
          longitude: position?.longitude ?? null,
          ville: position?.ville ?? null,
        }),
      ).unwrap();
      commandeLocaleEnregistree = true;

      const commande = await postJSON<{ id: number; total: number }>(
        "/api/commandes",
        {
          login: user.login,
          articles: articlesCommande,
          ...(position ?? {}),
        },
      );
      if (!Number.isInteger(commande.id) || !Number.isFinite(commande.total)) {
        throw new Error("Le serveur a renvoyé une confirmation invalide.");
      }

      void Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success,
      ).catch((error) =>
        console.warn("Vibration de succès indisponible.", error),
      );
      try {
        Speech.speak(
          `Commande numéro ${commande.id} enregistrée. Total : ${commande.total} dirhams.`,
          { language: "fr-FR" },
        );
      } catch (error) {
        console.warn("Annonce vocale indisponible.", error);
      }

      setMessage(
        `Commande n°${commande.id} enregistrée${position?.ville ? ` à ${position.ville}` : ""}.`,
      );
      Alert.alert(
        "Commande enregistrée",
        `Votre commande de ${commande.total} DH a été sauvegardée.`,
        [
          {
            text: "Voir les commandes",
            onPress: () => router.push("/(catalog)/commandes"),
          },
        ],
      );
      vider();
      setDemandeVider(false);
    } catch (error) {
      setErreur(true);
      if (commandeLocaleEnregistree) {
        const detail =
          error instanceof Error
            ? error.message
            : "Erreur réseau inconnue.";
        setMessage(
          `Commande enregistrée sur cet appareil, mais la synchronisation a échoué : ${detail}. Le panier est conservé.`,
        );
        Alert.alert(
          "Synchronisation impossible",
          `${detail}\n\nVérifiez que le backend tourne et répond sur http://localhost:3000/api/health. Sur un téléphone, configurez EXPO_PUBLIC_API_URL avec l'adresse IP du PC et gardez les deux appareils sur le même Wi-Fi. Le panier reste conservé.`,
        );
      } else {
        const detail =
          error instanceof Error
            ? error.message
            : "Impossible d'enregistrer la commande.";
        setMessage(detail);
        Alert.alert("Erreur", detail);
      }
    } finally {
      setSauvegardeEnCours(false);
    }
  }

  if (articles.length === 0) {
    return (
      <View style={styles.vide}>
        <Text style={styles.titre}>Votre panier est vide</Text>
        {message !== "" ? (
          <Text style={erreur ? styles.erreur : styles.succes}>{message}</Text>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {demandeVider ? (
        <View style={styles.bandeau}>
          <Text style={styles.texteBandeau}>
            Vous avez secoué le téléphone. Vider le panier ?
          </Text>
          <View style={styles.actionsBandeau}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                vider();
                setDemandeVider(false);
              }}
            >
              <Text style={styles.oui}>Oui, vider</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => setDemandeVider(false)}
            >
              <Text style={styles.non}>Non</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
      <FlatList
        data={articles}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <View style={styles.ligne}>
            <View style={styles.details}>
              <Text style={styles.nom}>{item.nom}</Text>
              <Text>
                {item.prix} DH × {item.quantite} ={" "}
                {item.prix * item.quantite} DH
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => diminuer(item.id)}
              style={styles.petitBouton}
            >
              <Text style={styles.texteBouton}>-</Text>
            </Pressable>
            <Text style={styles.quantite}>{item.quantite}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => ajouter(item)}
              style={styles.petitBouton}
            >
              <Text style={styles.texteBouton}>+</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => retirer(item.id)}
            >
              <Text style={styles.supprimer}>Supprimer</Text>
            </Pressable>
          </View>
        )}
        ListFooterComponent={
          <View style={styles.piedListe}>
            <NoteVocale />
            <Text style={styles.total}>Total : {total} DH</Text>
            <Pressable
              accessibilityRole="button"
              onPress={commander}
              disabled={enregistrement || sauvegardeEnCours}
              style={styles.bouton}
            >
              <Text style={styles.texteBouton}>
                {sauvegardeEnCours
                  ? "Validation de la commande…"
                  : "Enregistrer la commande"}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                vider();
                setDemandeVider(false);
              }}
              style={[styles.bouton, styles.boutonVider]}
            >
              <Text style={styles.texteBouton}>Vider le panier</Text>
            </Pressable>
            {message !== "" ? (
              <Text style={erreur ? styles.erreur : styles.succes}>
                {message}
              </Text>
            ) : null}
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 15,
    backgroundColor: "#F3F6FA",
    gap: 10,
  },
  vide: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 25,
    backgroundColor: "#F3F6FA",
  },
  titre: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#172B4D",
  },
  succes: {
    color: "#16A34A",
    marginTop: 15,
    textAlign: "center",
  },
  erreur: {
    color: "#DC2626",
    marginTop: 15,
    textAlign: "center",
  },
  ligne: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
    gap: 8,
  },
  details: {
    flex: 1,
  },
  nom: {
    fontWeight: "bold",
    fontSize: 16,
    color: "#172B4D",
  },
  petitBouton: {
    backgroundColor: "#1D4ED8",
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  quantite: {
    fontSize: 16,
    fontWeight: "bold",
    minWidth: 20,
    textAlign: "center",
  },
  supprimer: {
    color: "#DC2626",
    marginLeft: 6,
  },
  total: {
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "right",
    marginVertical: 15,
    color: "#172B4D",
  },
  bouton: {
    backgroundColor: "#1D4ED8",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
  },
  boutonVider: {
    backgroundColor: "#DC2626",
    marginTop: 10,
  },
  bandeau: {
    backgroundColor: "#FEF3C7",
    borderRadius: 8,
    padding: 12,
    gap: 10,
  },
  texteBandeau: {
    color: "#78350F",
    fontWeight: "600",
  },
  actionsBandeau: {
    flexDirection: "row",
    gap: 20,
  },
  oui: {
    color: "#B91C1C",
    fontWeight: "bold",
  },
  non: {
    color: "#1D4ED8",
    fontWeight: "bold",
  },
  piedListe: {
    paddingTop: 12,
    paddingBottom: 8,
    gap: 10,
  },
  texteBouton: {
    color: "white",
    fontWeight: "bold",
    fontSize: 16,
  },
});
