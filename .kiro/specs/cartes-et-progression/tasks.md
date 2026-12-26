# Tâches : cartes et progression

- [ ] 1. Données des cartes
  - [ ] 1.1 Définitions des 6 cartes avec leurs 3 niveaux et prix (`game/cards.ts`), et tests
    - _Exigences : 4.1 à 4.6, 7.1, 7.2, 7.3_

- [ ] 2. Cartes dans la simulation
  - [ ] 2.1 Emplacements de carte dans le générateur, tirage depuis le deck
    - _Exigences : 1.1, 1.2, 1.3, 1.5_
  - [ ] 2.2 Ramassage, main de 2, conversion en pièces si la main est pleine
    - _Exigences : 2.1, 2.2, 2.3, 2.5_
  - [ ] 2.3 Utilisation de la carte la plus ancienne, minuteries, durée remise au maximum
    - _Exigences : 3.1, 3.3, 3.4, 3.5_
  - [ ] 2.4 Contexte de règles (`RuleContext`) et effets Bouclier, Prisme, Bélier
    - _Exigences : 4.1, 4.2, 4.6_
  - [ ] 2.5 Ralenti et Aimant
    - _Exigences : 4.3, 4.4_
  - [ ] 2.6 Points de reprise et Seconde chance
    - _Exigences : 4.5_
  - [ ] 2.7 Tests de tous les effets et des cas limites
    - _Exigences : 2.1 à 2.5, 3.1 à 3.5, 4.1 à 4.6_

- [ ] 3. Progression
  - [ ] 3.1 `SaveData`, valeurs par défaut, `platform/storage.ts`
    - _Exigences : 6.1, 8.1, 8.4_
  - [ ] 3.2 Migrations et gestion d'une sauvegarde illisible, avec tests
    - _Exigences : 8.2, 8.3_
  - [ ] 3.3 Fonctions d'achat, d'amélioration et de deck, avec tests
    - _Exigences : 6.2, 6.3, 6.4, 6.5, 7.3, 7.4_
  - [ ] 3.4 Ajout des pièces au total en fin de partie
    - _Exigences : 5.1_

- [ ] 4. Rendu et interface
  - [ ] 4.1 Cartes instanciées sur la piste, avec icônes
    - _Exigences : 1.4_
  - [ ] 4.2 HUD : main de 2 cartes, jauges des effets actifs
    - _Exigences : 2.4, 3.2_
  - [ ] 4.3 Signes visuels des effets sur la balle
    - _Exigences : 4.7_
  - [ ] 4.4 Écran « Cartes » (collection, deck, achats, améliorations)
    - _Exigences : 6.2, 6.3, 7.4, 9.1 à 9.4_
  - [ ] 4.5 Écran de fin et menu : pièces gagnées et total
    - _Exigences : 5.2, 5.3_

- [ ] 5. Point d'étape avec l'utilisateur
  - Faire jouer, ajuster durées, prix et fréquence d'apparition dans `game/cards.ts`.
  - Mettre à jour le GDD si une règle change.
  - _Exigences : toutes_
