# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **example** directory and create a blank **src/app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.

## Différence entre Redux et SQLite

Redux garde l'état temporaire de l'application en mémoire pour faire fonctionner les écrans rapidement et partager les données entre les composants. Cet état est perdu lors du redémarrage de l'application. SQLite garde les données durablement sur le téléphone dans une base locale; elle convient aux commandes, aux historiques et aux données que l'utilisateur doit retrouver après avoir fermé puis relancé l'application.

AsyncStorage est préférable pour de petites données simples ou peu structurées, comme un thème, une préférence ou un jeton. Pour des données nombreuses ou reliées, avec recherche, tri et suppression, SQLite est plus adapté.

La base SQLite locale est configurée dans `src/database/database.js` et enregistrée sous `emsi-catalogue.db` sur l'appareil. Les commandes y sont conservées dans la table `commandes`, avec les coordonnées X (longitude), Y (latitude) et la ville relevées au moment de leur enregistrement.

## Utilitaires du téléphone (TP)

Le TP utilise le backend Express et sa base SQLite dans `backend/`. Pour le démarrer :

```bash
cd backend
npm install
npm start
```

Le backend écoute sur le port `3000` :

- `/carte` affiche les commandes géolocalisées.
- `/etiquettes` génère les QR codes imprimables des produits.
- `/api/produits/:id` renvoie les informations du produit scanné, avec son prix venant du serveur.
- `/api/commandes` enregistre les commandes et leur position éventuelle.

Sur un téléphone physique, configurez `EXPO_PUBLIC_API_URL` avec l'adresse IP locale de l'ordinateur (par exemple `http://192.168.1.10:3000`) et gardez les deux appareils sur le même réseau Wi-Fi. Si la localisation est refusée ou indisponible, la commande peut partir sans coordonnées.

Depuis l'application, ouvrez **Articles → Scanner un QR code**. Le scanner n'ajoute qu'un produit EMSI valide et utilise la lampe torche si nécessaire. Chaque ajout et chaque commande confirmée déclenchent un retour haptique. Sur **Panier**, secouer le téléphone demande confirmation avant de vider le panier; l'abonnement à l'accéléromètre s'arrête dès qu'on quitte cet écran. Une commande demande une authentification biométrique lorsqu'un capteur est configuré, puis lit sa confirmation à voix haute. Le panier n'est vidé qu'après confirmation du serveur.

Une note vocale de livraison peut être enregistrée et réécoutée dans le panier; elle reste dans le cache de l'application et n'est pas envoyée au serveur.

### Bluetooth (bonus)

Le radar Bluetooth apparaît dans le menu latéral. Il demande les permissions nécessaires, affiche les appareils nommés et leur RSSI, puis arrête automatiquement le scan après 10 secondes. **Il faut un vrai téléphone et un development build; Expo Go ne contient pas `react-native-ble-plx`.** Après installation d'Android Studio :

```bash
npx expo run:android
npx expo start --dev-client
```

Sinon, construisez un development build Android avec EAS, installez-le sur le téléphone, puis démarrez le serveur Expo avec `npx expo start --dev-client`. Après toute modification des plugins natifs dans `app.json`, reconstruisez le development build. Pour le TP principal, `npx expo start -c` avec Expo Go suffit pour GPS, caméra, vibrations, accéléromètre, micro, synthèse vocale et biométrie prise en charge.
