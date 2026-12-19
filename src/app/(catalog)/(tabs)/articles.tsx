import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { articles, calculerTTC, getEtatStock } from "../../../data/Article";
import { usePanier } from "../../../store/panierStore";

export default function ArticlesScreen() {
  const ajouter = usePanier((state) => state.ajouter);
  const articlesCatalogue = articles.map((article) => ({
    ...article,
    id: article.code,
    prix: calculerTTC(article),
  }));

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.titre}>Articles</Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push("/(catalog)/scanner")}
        style={styles.boutonScanner}
      >
        <Text style={styles.texteBouton}>Scanner un QR code</Text>
      </Pressable>
      {articlesCatalogue.map((item) => (
        <View key={item.code} style={styles.carte}>
          <Pressable
            onPress={() =>
              router.push({
                pathname: "/details",
                params: { code: item.code },
              })
            }
          >
            <Text>
              <Text style={{ fontWeight: "bold" }}>{item.nom}</Text>
              {"\n"}{item.marque} — {getEtatStock(item)}
              {"\n"}Prix TTC : {item.prix} DH
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => ajouter(item)}
            style={styles.boutonAjouter}
          >
            <Text style={styles.texteBouton}>Ajouter au panier</Text>
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F3F6FA",
    padding: 15,
  },
  titre: {
    fontSize: 25,
    fontWeight: "bold",
    marginBottom: 20,
  },
  carte: {
    backgroundColor: "white",
    padding: 15,
    marginBottom: 12,
    borderRadius: 10,
  },
  boutonAjouter: {
    backgroundColor: "#1D4ED8",
    padding: 10,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 8,
  },
  boutonScanner: {
    backgroundColor: "#172B4D",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 16,
  },
  texteBouton: {
    color: "white",
    fontWeight: "bold",
  },
});