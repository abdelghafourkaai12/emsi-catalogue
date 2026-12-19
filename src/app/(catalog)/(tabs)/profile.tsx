import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSelector } from "react-redux";
import { useAuth } from "../../../context/AuthContext";
import type { RootState } from "../../../store/store";

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const commandes = useSelector(
    (state: RootState) => state.commandes.items,
  );
  const chargement = useSelector(
    (state: RootState) => state.commandes.chargement,
  );
  const nombreCommandes = commandes.filter(
    (commande) => commande.utilisateurId === user?.id,
  ).length;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Profil</Text>
      <Text style={styles.label}>Connecté en tant que : {user?.login}</Text>
      <Text>Nom : {user?.nom}</Text>
      <Text>Fonction : {user?.fonction}</Text>
      <Text>
        Commandes enregistrées :{" "}
        {chargement === "termine" ? nombreCommandes : "…"}
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={logout}
        style={styles.button}
      >
        <Text style={styles.buttonText}>Se déconnecter</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#F3F6FA",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 12,
  },
  label: {
    fontWeight: "bold",
    marginBottom: 8,
  },
  button: {
    alignItems: "center",
    backgroundColor: "#DC2626",
    borderRadius: 8,
    marginTop: 16,
    padding: 12,
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
});
