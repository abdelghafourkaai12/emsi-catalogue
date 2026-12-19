import * as Location from "expo-location";

export type PositionCommande = {
  latitude: number;
  longitude: number;
  ville: string | null;
};

export async function lirePosition(): Promise<PositionCommande | null> {
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (permission.status !== "granted") {
      return null;
    }

    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    const { latitude, longitude } = position.coords;

    let ville: string | null = null;
    try {
      const [adresse] = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });
      ville = adresse?.city ?? adresse?.region ?? null;
    } catch {
      // Garder les coordonnées même si le géocodage inverse échoue.
    }

    return { latitude, longitude, ville };
  } catch {
    return null;
  }
}
