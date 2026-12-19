import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";

export default function NoteVocale() {
  const enregistreur = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const etat = useAudioRecorderState(enregistreur);
  const enregistrementActif = useRef(false);
  const [fichier, setFichier] = useState<string | null>(null);
  const lecteur = useAudioPlayer(fichier);
  const [message, setMessage] = useState("");

  useEffect(
    () => () => {
      if (enregistrementActif.current) {
        void enregistreur
          .stop()
          .then(() => setAudioModeAsync({ allowsRecording: false }))
          .catch((error: unknown) =>
            console.warn("Impossible d'arrêter la note vocale.", error),
          );
      }
    },
    [enregistreur],
  );

  async function demarrer() {
    setMessage("");
    try {
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) {
        setMessage("Micro refusé : autorisez-le dans les réglages.");
        return;
      }

      await setAudioModeAsync({
        playsInSilentMode: true,
        allowsRecording: true,
      });
      await enregistreur.prepareToRecordAsync();
      enregistreur.record();
      enregistrementActif.current = true;
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Impossible de démarrer l'enregistrement.",
      );
    }
  }

  async function arreter() {
    try {
      await enregistreur.stop();
      enregistrementActif.current = false;
      await setAudioModeAsync({ allowsRecording: false });
      if (enregistreur.uri) {
        setFichier(enregistreur.uri);
      } else {
        setMessage("L'enregistrement ne contient aucun fichier audio.");
      }
    } catch (error) {
      enregistrementActif.current = false;
      setMessage(
        error instanceof Error
          ? error.message
          : "Impossible d'arrêter l'enregistrement.",
      );
    }
  }

  async function ecouter() {
    try {
      await lecteur.seekTo(0);
      lecteur.play();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Impossible de lire la note vocale.",
      );
    }
  }

  const secondes = Math.floor(etat.durationMillis / 1000);

  return (
    <View style={styles.carte}>
      <Text style={styles.titre}>Note vocale pour le livreur</Text>
      {etat.isRecording ? (
        <Pressable
          accessibilityRole="button"
          style={[styles.bouton, styles.rouge]}
          onPress={arreter}
        >
          <Text style={styles.texteBouton}>Arrêter ({secondes} s)</Text>
        </Pressable>
      ) : (
        <Pressable
          accessibilityRole="button"
          style={styles.bouton}
          onPress={demarrer}
        >
          <Text style={styles.texteBouton}>
            {fichier ? "Réenregistrer" : "Enregistrer"}
          </Text>
        </Pressable>
      )}
      {fichier && !etat.isRecording ? (
        <Pressable
          accessibilityRole="button"
          style={[styles.bouton, styles.vert]}
          onPress={ecouter}
        >
          <Text style={styles.texteBouton}>Écouter ma note</Text>
        </Pressable>
      ) : null}
      {message !== "" ? <Text style={styles.erreur}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  carte: {
    backgroundColor: "white",
    padding: 12,
    borderRadius: 8,
    gap: 8,
    marginBottom: 10,
  },
  titre: {
    fontWeight: "bold",
    color: "#172B4D",
  },
  bouton: {
    backgroundColor: "#1D4ED8",
    padding: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  rouge: {
    backgroundColor: "#DC2626",
  },
  vert: {
    backgroundColor: "#16A34A",
  },
  texteBouton: {
    color: "white",
    fontWeight: "bold",
  },
  erreur: {
    color: "#DC2626",
  },
});
