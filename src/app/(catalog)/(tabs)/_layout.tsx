import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../../context/AuthContext";
import { usePanier } from "../../../store/panierStore";

export default function TabsLayout() {
  const { user } = useAuth();
  const nombre = usePanier((state) =>
    state.articles.reduce((somme, article) => somme + article.quantite, 0),
  );

  return (
    <Tabs screenOptions={{ tabBarPosition: "bottom", headerShown: false }}>
      <Tabs.Screen name="articles" options={{ title: "Articles" }} />
      <Tabs.Screen
        name="panier"
        options={{
          title: "Panier",
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="cart-outline"
              size={size}
              color={color == null ? undefined : String(color)}
            />
          ),
          tabBarBadge: nombre > 0 ? nombre : undefined,
        }}
      />
      <Tabs.Screen
        name="clients"
        options={{
          title: "Clients",
          href: user?.role === "admin" ? undefined : null,
        }}
      />
      <Tabs.Screen name="profile" options={{ title: "Profil" }} />
    </Tabs>
  );
}
