# Tâches : mondes et modes

- [ ] 1. Moteur paramétrable
  - [ ] 1.1 `GenerationConfig` pour le générateur d'obstacles et de terrain
    - Le mode infini actuel doit donner le même résultat qu'avant pour une même graine (test de non-régression).
    - _Exigences : 1.3, 1.4_
  - [ ] 1.2 Longueur de niveau, ligne d'arrivée, événement `finished`
    - _Exigences : 1.1, 1.5_

- [ ] 2. Contenu
  - [ ] 2.1 Types `WorldDef`, `LevelDef` et les 4 mondes de 6 niveaux (`game/levels.ts`)
    - _Exigences : 1.2, 1.3, 2.1, 2.2_
  - [ ] 2.2 Tests de validation des 24 niveaux
    - _Exigences : 1.2, 1.4, 2.2_
  - [ ] 2.3 `endlessConfig(distance)` et ses tests
    - _Exigences : 6.1, 6.2_

- [ ] 3. Présentation des obstacles
  - [ ] 3.1 Marquage `firstOfKind` dans le générateur
    - _Exigences : 3.1_
  - [ ] 3.2 Ralenti et indication à la première rencontre, mise à jour de `seenObstacles`
    - _Exigences : 3.1, 3.2, 3.3_

- [ ] 4. Résultats et sauvegarde
  - [ ] 4.1 `computeStars` et ses tests
    - _Exigences : 4.1_
  - [ ] 4.2 Nouvelle version de `SaveData`, migration, déblocages, et leurs tests
    - _Exigences : 4.2, 5.1 à 5.5, 6.4, 8.2_

- [ ] 5. Écrans
  - [ ] 5.1 Navigation par état `screen`, scène 3D gardée montée
    - _Exigences : 7.4_
  - [ ] 5.2 Menu principal (Campagne, Infini, Cartes, Réglages)
    - _Exigences : 7.1_
  - [ ] 5.3 Écran de campagne (mondes, niveaux, étoiles, verrous)
    - _Exigences : 7.2_
  - [ ] 5.4 Écran de victoire et recommencer après une mort en niveau
    - _Exigences : 1.6, 4.3, 7.3_
  - [ ] 5.5 Écran Réglages (indications, réinitialisation avec confirmation)
    - _Exigences : 3.4, 8.1, 8.2_
  - [ ] 5.6 Mode infini : défilement des ambiances tous les 1 000 m, record
    - _Exigences : 2.3, 6.3, 6.4_

- [ ] 6. Point d'étape avec l'utilisateur
  - Faire jouer les 6 niveaux du monde 1, ajuster la difficulté dans `game/levels.ts`.
  - _Exigences : toutes_
