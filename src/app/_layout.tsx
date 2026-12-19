import { useEffect } from "react";
import { Stack } from "expo-router";
import { Provider, useDispatch } from "react-redux";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { chargerCommandes } from "../store/commandesSlice";
import type { AppDispatch } from "../store/store";
import { store } from "../store/store";
import { initDB } from "../store/commandesRepository";

function RootNavigator() {
  const { user } = useAuth();
  const dispatch = useDispatch<AppDispatch>();

  useEffect(() => {
    void initDB();
    void dispatch(chargerCommandes());
  }, [dispatch]);

  return (
    <Stack>
      <Stack.Protected guard={user !== null}>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(catalog)" options={{ headerShown: false }} />
        <Stack.Screen name="explore" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={user === null}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <Provider store={store}>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </Provider>
  );
}