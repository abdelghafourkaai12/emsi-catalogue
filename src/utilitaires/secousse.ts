import { useCallback } from "react";
import { useFocusEffect } from "expo-router";
import { Accelerometer } from "expo-sensors";

export function useSecousse(quandSecoue: () => void): void {
  useFocusEffect(
    useCallback(() => {
      let actif = true;
      let dernierDeclenchement = 0;
      let abonnement: ReturnType<typeof Accelerometer.addListener> | null =
        null;

      void Accelerometer.isAvailableAsync()
        .then((disponible) => {
          if (!disponible) {
            console.warn("L'accéléromètre n'est pas disponible sur cet appareil.");
            return;
          }
          if (!actif) {
            return;
          }

          Accelerometer.setUpdateInterval(200);
          abonnement = Accelerometer.addListener(({ x, y, z }) => {
            const force = Math.sqrt(x * x + y * y + z * z);
            const maintenant = Date.now();
            if (force > 2.2 && maintenant - dernierDeclenchement > 1500) {
              dernierDeclenchement = maintenant;
              quandSecoue();
            }
          });
        })
        .catch((error: unknown) => {
          console.warn("Impossible de démarrer l'accéléromètre.", error);
        });

      return () => {
        actif = false;
        abonnement?.remove();
      };
    }, [quandSecoue]),
  );
}
