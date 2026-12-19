import { PermissionsAndroid, Platform } from "react-native";
import type { Device } from "react-native-ble-plx";

export type AppareilBluetooth = {
  id: string;
  nom: string;
  signal: number | null;
};

async function demanderPermissionsBluetooth(): Promise<void> {
  if (Platform.OS !== "android" || Number(Platform.Version) < 23) {
    return;
  }

  const permissions =
    Number(Platform.Version) >= 31
      ? [
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
        ]
      : [PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION];
  const resultats = await PermissionsAndroid.requestMultiple(permissions);
  if (
    permissions.some(
      (permission) =>
        resultats[permission] !== PermissionsAndroid.RESULTS.GRANTED,
    )
  ) {
    throw new Error("Autorisez les permissions Bluetooth pour lancer le radar.");
  }
}

export async function demarrerRadarBluetooth(
  quandTrouve: (appareil: AppareilBluetooth) => void,
  quandErreur: (erreur: Error) => void,
  quandTermine: () => void,
): Promise<() => void> {
  if (Platform.OS === "web") {
    throw new Error("Le radar Bluetooth fonctionne uniquement sur un téléphone.");
  }

  await demanderPermissionsBluetooth();
  const { BleManager } = await import("react-native-ble-plx");
  const manager = new BleManager();
  let arrete = false;
  let temporisateur: ReturnType<typeof setTimeout>;

  const arreter = () => {
    if (arrete) {
      return;
    }
    arrete = true;
    clearTimeout(temporisateur);
    void manager
      .stopDeviceScan()
      .catch((error: unknown) =>
        console.warn("Impossible d'arrêter le scan Bluetooth.", error),
      )
      .finally(() => manager.destroy());
  };

  manager.startDeviceScan(null, null, (erreur, appareil) => {
    if (erreur) {
      quandErreur(erreur);
      arreter();
      quandTermine();
      return;
    }
    if (appareil?.name) {
      quandTrouve(convertirAppareil(appareil));
    }
  });

  temporisateur = setTimeout(() => {
    arreter();
    quandTermine();
  }, 10_000);

  return arreter;
}

function convertirAppareil(appareil: Device): AppareilBluetooth {
  return {
    id: appareil.id,
    nom: appareil.name ?? "Appareil Bluetooth",
    signal: appareil.rssi,
  };
}
