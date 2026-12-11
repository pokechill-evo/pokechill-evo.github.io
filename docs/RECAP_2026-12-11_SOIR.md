# Ce qui a été fait le soir du 11/12 (pendant ton absence)

## En ligne
| Version | Contenu | Statut |
|---|---|---|
| 7.5.0-evo | Lots 4 et 5 : progression des cartes, Marché, correctif des cristaux | en ligne, vérifiée |
| 7.6.0-evo | Lot 6 : Amis, combats amicaux, Ligue IA | en ligne, vérifiée |
| 7.6.1-evo | Code ami court, changements limités | poussée sur `main` ; publication bloquée par une erreur GitHub Pages, à relancer |

## Lot 4 : une seule progression par carte (commit d336be1)
- Niveaux 0 à 30 par carte, 6 paliers (gemmes). Chaque niveau coûte des Pièces Chill et des fragments.
- Les fragments sont partagés par famille : les fragments de Salamèche servent à Dracaufeu.
- À chaque palier, on choisit un groupe : Puissance, Résistance, Vitalité ou Vitesse (+1 IV).
- Les anciens rangs sont convertis sans perte (anciennes sauvegardes testées). Les bonbons ne servent plus aux cartes.
- Bugs corrigés pendant le test : écran de détail qui plantait, groupe perdu en passant un palier.

## Lot 5 : Marché (commit 5f2718d)
- Vendre des cartes de Draft contre des éclats, acheter la carte de son choix dans les Drafts passés et actuels.
- Prix : réserve A 3 000 / 600, B 300 / 60, C 30 / 6 (achat / vente). **À valider.**
- Journal des 100 dernières opérations.
- **Bug corrigé en ligne** : les boss payaient les cristaux deux fois.

## Draft
- Jugé terminé : rotation automatique, garanties, historique. Rien d'ajouté.

## Lot 6 : Amis et Ligue (commits 7afd7a0, f45c4c1, 226a3d8)
- **Amis** : profil, code ami court `PK-XXXXX-…` (11 à 29 caractères), pseudo de l'ami tapé à l'ajout, 50 amis au maximum.
- **Combat amical** : contre l'équipe de l'ami, avec le moteur des dresseurs du jeu, sans récompense ; victoires et défaites comptées. Testé dans le vrai jeu.
- **Changements de Pokémon** : un toutes les 15 s en combat amical et en Ligue ; remplacer un K.O. reste libre.
- **Ligue IA** : 6 divisions (Débutant à Légende), +25 / −15 points, pas de relégation hors d'une division atteinte, saison mensuelle, titres. Adversaires toujours marqués « IA ». Testé en vrais combats (victoires et défaites).
- Sans serveur : pas de demandes d'ami, de statut en ligne ni de classement contre d'autres joueurs (expliqué dans le jeu et dans `docs/SOCIAL_LIGUE.md`).

## Tests
- 44 tests automatiques, tous verts ; vérifications dans le navigateur en FR, en EN et sur mobile.

## Pas vérifié
- Sur un vrai téléphone.
- L'effet réel des +1 IV en combat.
- Les valeurs de la Ligue et du Marché, qui sont des propositions.

## Reste à faire
- Relancer la publication de 7.6.1.
- Le wiki (en cours).
- Le message pour un joueur.
- Le code admin.
- Les bugs graphiques, à voir ensemble.
