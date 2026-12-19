import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  demarrerRadarBluetooth,
  type AppareilBluetooth,
} from "../../utilitaires/bluetooth";

export default function BluetoothScreen() {
  const [appareils, setAppareils] = useState<AppareilBluetooth[]>([]);
  const [message, setMessage] = useState("");
  const [scanEnCours, setScanEnCours] = useState(false);
  const [tentative, setTentative] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let actif = true;
      let arreter: (() => void) | null = null;
      setAppareils([]);
      setMessage(
        tentative === 0
          ? "Le scan dure 10 secondes. Autorisez Bluetooth."
          : "Nouveau scan : autorisez Bluetooth si le système le demande.",
      );
      setScanEnCours(true);

      void demarrerRadarBluetooth(
        (appareil) => {
          if (actif) {
            setAppareils((liste) => {
              const existant = liste.findIndex((item) => item.id === appareil.id);
              if (existant === -1) {
                return [...liste, appareil];
              }
              return liste.map((item, index) =>
                index === existant ? appareil : item,
              );
            });
          }
        },
        (erreur) => {
          if (actif) {
            setMessage(erreur.message);
            setScanEnCours(false);
          }
        },
        () => {
          if (actif) {
            setScanEnCours(false);
            setMessage("Scan terminé.");
          }
        },
      )
        .then((arreterScan) => {
          if (actif) {
            arreter = arreterScan;
          } else {
            arreterScan();
          }
        })
        .catch((erreur: unknown) => {
          if (actif) {
            setMessage(
              erreur instanceof Error
                ? erreur.message
                : "Impossible de démarrer le radar Bluetooth.",
            );
            setScanEnCours(false);
          }
        });

      return () => {
        actif = false;
        arreter?.();
      };
    }, [tentative]),
  );

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.titre}>Radar Bluetooth</Text>
      <Text style={styles.info}>
        Le radar détecte les appareils Bluetooth visibles pendant 10 secondes.
        Il nécessite un vrai téléphone et un development build : Expo Go ne
        contient pas la bibliothèque Bluetooth.
      </Text>
      <Text style={styles.message}>{message}</Text>
      {appareils.length === 0 && !scanEnCours ? (
        <Text style={styles.info}>Aucun appareil Bluetooth nommé détecté.</Text>
      ) : null}
      {appareils.map((appareil) => (
        <View key={appareil.id} style={styles.carte}>
          <Text style={styles.nom}>{appareil.nom}</Text>
          <Text style={styles.info}>
            Signal : {appareil.signal === null ? "inconnu" : `${appareil.signal} dBm`}
          </Text>
        </View>
      ))}
      <Pressable
        accessibilityRole="button"
        onPress={() => setTentative((valeur) => valeur + 1)}
        style={[styles.bouton, scanEnCours && styles.boutonDesactive]}
        disabled={scanEnCours}
      >
        <Text style={styles.texteBouton}>
          {scanEnCours ? "Scan en cours…" : "Relancer le scan"}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 20,
    gap: 12,
    backgroundColor: "#F3F6FA",
  },
  titre: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#172B4D",
  },
  info: {
    color: "#526071",
    lineHeight: 21,
  },
  message: {
    color: "#172B4D",
    fontWeight: "600",
  },
  carte: {
    backgroundColor: "white",
    borderRadius: 8,
    padding: 12,
  },
  nom: {
    fontWeight: "bold",
    color: "#172B4D",
  },
  bouton: {
    padding: 14,
    backgroundColor: "#1D4ED8",
    borderRadius: 8,
    alignItems: "center",
  },
  boutonDesactive: {
    opacity: 0.6,
  },
  texteBouton: {
    color: "white",
    fontWeight: "bold",
  },
});
