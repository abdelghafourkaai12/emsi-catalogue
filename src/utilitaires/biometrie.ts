import { Platform } from "react-native";
import * as LocalAuthentication from "expo-local-authentication";

export async function confirmerIdentite(): Promise<boolean> {
  if (Platform.OS === "web") {
    return true;
  }

  const aUnCapteur = await LocalAuthentication.hasHardwareAsync();
  const estConfigure = await LocalAuthentication.isEnrolledAsync();
  if (!aUnCapteur || !estConfigure) {
    return true;
  }

  const resultat = await LocalAuthentication.authenticateAsync({
    promptMessage: "Confirmer la commande",
    cancelLabel: "Annuler",
  });
  return resultat.success;
}
