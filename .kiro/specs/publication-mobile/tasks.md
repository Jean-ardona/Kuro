# Tâches : publication mobile

- [ ] 1. Préparation
  - [ ] 1.1 Faire valider par l'utilisateur la liste des dépendances Capacitor, le nom du jeu et l'`appId`
    - _Exigences : 5.2_
  - [ ] 1.2 Vérifier l'installation d'Android Studio et du SDK Android, guider l'utilisateur si besoin
    - _Exigences : 1.1_

- [ ] 2. Projet Android
  - [ ] 2.1 Installer Capacitor, créer `capacitor.config.ts` et le projet `android/`
    - Mettre à jour `.gitignore` (fichiers de build, `keystore.properties`).
    - _Exigences : 1.1, 1.3_
  - [ ] 2.2 Script `npm run android` (build + sync), documenté
    - _Exigences : 1.2_
  - [ ] 2.3 Première installation sur un vrai téléphone
    - _Exigences : 1.1, 1.4_

- [ ] 3. Couche plateforme
  - [ ] 3.1 `platform/index.ts` avec implémentations web et native
    - _Exigences : 4.1, 4.3_
  - [ ] 3.2 Migration du stockage `localStorage` vers Preferences, avec tests
    - _Exigences : 4.2_
  - [ ] 3.3 Pause, reprise avec compte à rebours, bouton retour, avec tests
    - _Exigences : 3.1, 3.2, 3.3, 3.4_
  - [ ] 3.4 Portrait, plein écran, zones de sécurité, écran toujours allumé en partie
    - _Exigences : 2.1, 2.2, 2.3, 2.4_

- [ ] 4. Identité
  - [ ] 4.1 Icône et écran de démarrage générés depuis `resources/`
    - _Exigences : 5.1_

- [ ] 5. Publication
  - [ ] 5.1 Clé de signature hors du dépôt, configuration Gradle, build `.aab`
    - _Exigences : 6.1, 6.2_
  - [ ] 5.2 Script de version (`versionName`, `versionCode`)
    - _Exigences : 6.3_
  - [ ] 5.3 `docs/publication.md` : procédure pas à pas et liste de vérification
    - _Exigences : 6.4, 8.2_
  - [ ] 5.4 Fiche Play Store : textes, captures, image de présentation, politique de confidentialité
    - _Exigences : 7.1, 7.2, 7.3_
  - [ ] 5.5 Vérification finale sur un vrai téléphone avec l'utilisateur
    - _Exigences : 8.1, 8.2_
