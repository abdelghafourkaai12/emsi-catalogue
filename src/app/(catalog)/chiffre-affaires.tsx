import { Redirect } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { useAuth } from "../../context/AuthContext";

export default function ChiffreAffairesScreen() {
  const { user } = useAuth();

  if (user?.role !== "admin") {
    return <Redirect href="/articles" />;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Chiffre d&apos;Affaires</Text>
      <View style={styles.card}>
        <Text style={styles.message}>
          Aucune donnée de vente n&apos;est disponible pour calculer le chiffre
          d&apos;affaires.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F3F6FA",
    padding: 15,
  },
  title: {
    fontSize: 25,
    fontWeight: "bold",
    marginBottom: 20,
  },
  card: {
    backgroundColor: "white",
    padding: 15,
    marginBottom: 12,
    borderRadius: 10,
  },
  message: {
    color: "#475569",
  },
});
