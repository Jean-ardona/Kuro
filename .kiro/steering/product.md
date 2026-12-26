---
inclusion: always
---

# Produit

Jeu mobile 3D de course (KURO). Une balle dévale une piste unique à 3 voies qui monte et descend sur des collines. Le joueur change la matière de la balle (Pierre, Bois, Métal) pour franchir les obstacles.

Le design complet est dans #[[file:GDD.md]]. C'est la source de vérité pour les règles du jeu. Si une décision change une règle, mets à jour le GDD dans la même tâche.

## Piliers

Toute décision doit respecter ces piliers, dans cet ordre de priorité :
1. **Juste** : aucune mort injuste. Tout obstacle est visible assez tôt et a au moins une solution.
2. **Fluide** : 60 fps visés sur un Android milieu de gamme.
3. **Lisible** : un obstacle se comprend en 0,5 seconde.
4. **Nerveux** : vitesse élevée, réponse immédiate.
5. **Parties courtes** : moins de 2 minutes, rejouer en un tap.

## Règles qui ne changent pas sans accord explicite

- Un seul chemin, jamais d'embranchement.
- 3 matières seulement. Seuls les portails en changent (tous les 300 m, au hasard, départ en Métal), voir le GDD.
- Contrôles : glisser gauche/droite = voie, glisser haut = saut, glisser bas = carte.
- Le tableau des obstacles du GDD (qui passe quoi).

## Ordre de travail

Les specs se suivent dans cet ordre. Ne commence pas une spec avant que la précédente soit terminée, sauf si l'utilisateur le demande :
1. `.kiro/specs/coeur-du-jeu`
2. `.kiro/specs/cartes-et-progression`
3. `.kiro/specs/mondes-et-modes`
4. `.kiro/specs/ambiance-visuelle-et-sonore`
5. `.kiro/specs/publication-mobile`

## Langue

- Textes affichés au joueur, documents et commentaires : français.
- Code (noms de variables, fonctions, fichiers) : anglais.
