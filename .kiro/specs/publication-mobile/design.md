# Design : publication mobile

## Vue d'ensemble

Capacitor emballe le build de production (`dist/`) dans une application Android native qui l'affiche dans une WebView. Le code du jeu ne change presque pas : seuls les modules de `src/platform/` savent s'ils tournent dans un navigateur ou dans l'application.

```
npm run build ──► dist/ ──► npx cap sync android ──► android/ (projet Android Studio)
                                                       │
                                        Android Studio ou Gradle ──► .apk (test) / .aab (Play Store)
```

## Dépendances ajoutées

À valider avec l'utilisateur au début de la spec :
- `@capacitor/core`, `@capacitor/cli`, `@capacitor/android` : le socle.
- `@capacitor/app` : bouton retour, passage en arrière-plan.
- `@capacitor/preferences` : sauvegarde native.
- `@capacitor/haptics` : vibrations.
- `@capacitor/status-bar` et `@capacitor/splash-screen` : plein écran et écran de démarrage.
- `@capacitor-community/keep-awake` : empêche la veille pendant une partie.
- `@capacitor/assets` (outil de développement) : génère icônes et écrans de démarrage à partir d'une image source.

## Couche plateforme

```ts
// platform/index.ts
export const isNative: boolean;           // Capacitor.isNativePlatform()
export const storage: Storage;            // Preferences ou localStorage
export const haptics: Haptics;            // plugin Haptics ou navigator.vibrate
export const lifecycle: Lifecycle;        // onPause, onResume, onBack
export const screen: ScreenControl;       // keepAwake, fullscreen
```

Chaque module a une implémentation web et une implémentation native, choisies au démarrage. Le reste du code n'importe que `platform/index.ts`.

### Migration du stockage

Au premier lancement natif, si Preferences est vide et que `localStorage` contient une sauvegarde, on la copie dans Preferences puis on la garde dans `localStorage` comme sécurité.

### Cycle de vie

- `App.addListener('pause')` : pause de la partie, coupure de l'`AudioContext` (`suspend`).
- `App.addListener('resume')` : écran de pause, `AudioContext.resume()` au prochain geste.
- `App.addListener('backButton')` : selon l'écran actif (pause, retour, ou `App.exitApp()` au menu principal).

## Configuration Android

- `capacitor.config.ts` : `appId` (ex. `com.<nom>.jeu`, à choisir avec l'utilisateur), `appName`, `webDir: 'dist'`.
- `AndroidManifest.xml` : `android:screenOrientation="portrait"`.
- Thème plein écran et barres système masquées via `StatusBar` et le mode immersif.
- `minSdkVersion` : celle par défaut de la version de Capacitor installée.

## Signature et versions

- Clé créée avec `keytool`, stockée hors du dépôt (par exemple `C:\Users\<nom>\keys\jeu.jks`).
- `android/keystore.properties` (ignoré par Git) contient le chemin et les mots de passe ; `build.gradle` le lit s'il existe.
- `versionName` = version de `package.json` ; `versionCode` augmenté à chaque publication. Un petit script `scripts/bump-version.mjs` met à jour les deux.

## Fichiers produits

```
android/                    Projet natif (commité, sauf les fichiers de build et keystore.properties)
capacitor.config.ts
resources/icon.png          Image source de l'icône (1024×1024)
resources/splash.png        Image source de l'écran de démarrage
store/                      Textes de la fiche, captures, image de présentation
docs/publication.md         Procédure pas à pas
docs/confidentialite.md     Politique de confidentialité
```

## Stratégie de test

- Tests Vitest de la couche plateforme avec des faux plugins : choix de l'implémentation, migration du stockage, routage du bouton retour selon l'écran.
- Liste de vérification manuelle sur un vrai téléphone (exigence 8), dans `docs/publication.md`.
