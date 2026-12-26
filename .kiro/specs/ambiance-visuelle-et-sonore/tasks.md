# Tâches : ambiance visuelle et sonore

- [ ] 1. Événements de la simulation
  - [ ] 1.1 Liste d'événements réutilisée, remplie à chaque pas, avec tests
    - _Exigences : 3.1 à 3.6, 4.2_

- [ ] 2. Thèmes et matières
  - [ ] 2.1 Thèmes des 4 mondes et mélange avec la teinte de la matière, avec tests
    - _Exigences : 2.1, 2.2_
  - [ ] 2.2 Appliquer les couleurs au ciel, au brouillard, au sol, à la piste et à la lumière
    - _Exigences : 2.1_

- [ ] 3. Décor miniature
  - [ ] 3.1 Choisir ou créer les modèles low-poly de chaque monde, noter les sources dans `CREDITS.md`
    - Valider le style avec l'utilisateur avant d'en ajouter d'autres.
    - _Exigences : 1.1, 1.2_
  - [ ] 3.2 Chargement glTF et décor instancié qui suit la piste
    - _Exigences : 1.3, 1.4_

- [ ] 4. Effets
  - [ ] 4.1 Système de particules instancié et ses tests
    - _Exigences : 2.3, 2.4_
  - [ ] 4.2 Émetteurs : roulement par matière, atterrissage, vitre, pièce
    - _Exigences : 2.3, 3.2, 3.3, 3.6_
  - [ ] 4.3 Écrasement de la balle, secousse de caméra, lignes de vitesse
    - _Exigences : 3.1, 3.2, 3.3, 3.4_
  - [ ] 4.4 Effets de mort par cause et ralenti avant l'écran de mort
    - _Exigences : 3.5_
  - [ ] 4.5 Tilt-shift maison
    - _Exigences : 1.5_

- [ ] 5. Audio
  - [ ] 5.1 Moteur Web Audio, bus effets et musique, démarrage au premier geste
    - _Exigences : 7.4_
  - [ ] 5.2 Choisir les sons et la musique, noter les licences dans `CREDITS.md`
    - Valider avec l'utilisateur.
    - _Exigences : 4.5, 5.4, 8.2_
  - [ ] 5.3 Roulement par matière, sons d'événements, montée des pièces
    - _Exigences : 4.1, 4.2, 4.3, 4.4_
  - [ ] 5.4 Musique en 3 couches synchronisées, musique du menu
    - _Exigences : 5.1, 5.2, 5.3_

- [ ] 6. Vibrations et réglages
  - [ ] 6.1 `platform/haptics.ts` et vibrations sur les événements
    - _Exigences : 6.1, 6.2, 6.3_
  - [ ] 6.2 Réglages son, musique, vibrations, qualité
    - _Exigences : 7.1, 7.3_
  - [ ] 6.3 Moniteur de qualité automatique et ses tests
    - _Exigences : 7.2_

- [ ] 7. Performance et point d'étape
  - Vérifier le budget sur téléphone avec `npm run preview` et `?debug`, en qualité haute et basse.
  - Faire jouer l'utilisateur et ajuster.
  - _Exigences : 8.1, 8.2_
