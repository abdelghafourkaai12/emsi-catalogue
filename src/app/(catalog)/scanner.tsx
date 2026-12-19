import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { getJSON } from "../../api";
import { usePanier } from "../../store/panierStore";

type ProduitScanne = {
  id: string;
  nom: string;
  prix: number;
};

const prefixeProduit = "EMSI-PRODUIT:";

export default function ScannerScreen() {
  const [permission, demanderPermission] = useCameraPermissions();
  const [enPause, setEnPause] = useState(false);
  const [lampe, setLampe] = useState(false);
  const [produitAjoute, setProduitAjoute] = useState(false);
  const [message, setMessage] = useState("Visez le QR code d'un produit");
  const ajouter = usePanier((state) => state.ajouter);
  const temporisateur = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (temporisateur.current) {
        clearTimeout(temporisateur.current);
      }
    },
    [],
  );

  async function quandScanne({ data }: { data: string }) {
    setEnPause(true);
    setProduitAjoute(false);
    try {
      if (!data.startsWith(prefixeProduit)) {
        throw new Error("Ce QR code n'est pas un produit EMSI.");
      }

      const id = data.slice(prefixeProduit.length).trim();
      if (!/^ART\d{3}$/.test(id)) {
        throw new Error("Ce QR code contient un identifiant produit invalide.");
      }

      const produit = await getJSON<ProduitScanne>(
        `/api/produits/${encodeURIComponent(id)}`,
      );
      if (
        produit.id !== id ||
        typeof produit.nom !== "string" ||
        typeof produit.prix !== "number" ||
        !Number.isFinite(produit.prix)
      ) {
        throw new Error("Le serveur a renvoyé un produit invalide.");
      }

      ajouter(produit);
      setProduitAjoute(true);
      setMessage(`${produit.nom} ajouté au panier`);
      void Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success,
      ).catch((error) =>
        console.warn("Vibration de succès indisponible.", error),
      );
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Impossible de lire ce QR code.",
      );
      void Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Error,
      ).catch((hapticsError) =>
        console.warn("Vibration d'erreur indisponible.", hapticsError),
      );
    } finally {
      temporisateur.current = setTimeout(() => setEnPause(false), 1500);
    }
  }

  if (!permission) {
    return (
      <View style={styles.centre}>
        <ActivityIndicator />
        <Text style={styles.texte}>Vérification de la permission caméra…</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.centre}>
        <Text style={styles.texte}>
          L&apos;application a besoin de la caméra pour scanner les produits.
        </Text>
        <Pressable
          accessibilityRole="button"
          style={styles.bouton}
          onPress={demanderPermission}
        >
          <Text style={styles.texteBouton}>Autoriser la caméra</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={styles.camera}
        facing="back"
        enableTorch={lampe}
        barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
        onBarcodeScanned={enPause ? undefined : quandScanne}
        onMountError={({ message: detail }) =>
          setMessage(
            `Caméra inaccessible : ${detail}. Sur le web, utilisez localhost ou HTTPS et autorisez l'accès à la caméra.`,
          )
        }
      />
      <View style={styles.bas}>
        <Text style={styles.message}>{message}</Text>
        <Text style={styles.explication}>
          Le scan ajoute l&apos;article au panier. Pour l&apos;enregistrer dans
          Commandes, allez au panier et validez la commande.
        </Text>
        {produitAjoute ? (
          <Pressable
            accessibilityRole="button"
            style={styles.boutonPanier}
            onPress={() => router.push("/(catalog)/(tabs)/panier")}
          >
            <Text style={styles.texteBouton}>Aller au panier pour commander</Text>
          </Pressable>
        ) : null}
        <Pressable
          accessibilityRole="button"
          style={styles.bouton}
          onPress={() => setLampe((allumee) => !allumee)}
        >
          <Text style={styles.texteBouton}>
            {lampe ? "Éteindre la lampe" : "Allumer la lampe"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  centre: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 25,
    gap: 15,
    backgroundColor: "#F3F6FA",
  },
  texte: {
    textAlign: "center",
    fontSize: 16,
    color: "#172B4D",
  },
  bas: {
    padding: 15,
    gap: 10,
    backgroundColor: "#172B4D",
  },
  message: {
    color: "white",
    textAlign: "center",
    fontSize: 16,
  },
  explication: {
    color: "#DBEAFE",
    textAlign: "center",
    lineHeight: 20,
  },
  boutonPanier: {
    backgroundColor: "#16A34A",
    padding: 14,
    borderRadius: 8,
    alignItems: "center",
  },
  bouton: {
    backgroundColor: "#1D4ED8",
    padding: 14,
    borderRadius: 8,
    alignItems: "center",
  },
  texteBouton: {
    color: "white",
    fontWeight: "bold",
  },
});
