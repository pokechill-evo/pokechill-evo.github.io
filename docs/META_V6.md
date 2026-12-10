# Méta et stratégies — analyse pour Pokechill 6.0

Chiffres produits par `tools/meta-analysis.js`, qui charge le vrai jeu et applique **les formules réelles** de `explore.js`. Relancer l'outil après chaque changement d'équilibrage.

## Comment le combat fonctionne vraiment

- **Stats en étoiles.** Chaque stat de base est convertie en 1 à 6 étoiles (`statToRating` : `1 + (stat − 20) × 5/180`, arrondi). 56 → 2★, 92 → 3★, 128 → 4★, 164 → 5★.
- **Dégâts infligés** : `(puissance + max(0, atq★×30×1,1^IV − déf★×30)) × (1 + 0,1 × niveau)` × type (×1,5 / ×0,5) × STAB × talents × objets × buffs.
- **Cadence** : délai d'attaque × 0,9^vitesse★ × 0,95^IV vitesse. La vitesse est donc un multiplicateur de DPS.
- **Endurance** : PV = `(100 + PV★×30×1,1^IV) × …`. Dans les zones sauvages, chaque attaque coûte une « fatigue » inversement proportionnelle aux PV et défenses.
- **Un seul combattant.** Les 198 tests de talents du moteur visent le Pokémon **actif**. Les 5 autres membres de l'équipe n'ont aucun effet tant qu'ils ne sont pas entrés.

## Constats

1. **Stats écrasées.** Sur 880 formes finales, 520 ont un total entre 15 et 19 étoiles. Deux Pokémon de même type et de même talent sont souvent interchangeables : l'identité vient du type, du talent, de l'attaque signature et des objets.
2. **Méta = course aux dégâts.** En tête de l'analyse : Méga-Absol Z, Deoxys Attaque, Ultra-Necrozma, Méga-Lucario Z, les Gigamax de combat. Les murs défensifs (Toxapex, Ferrothorn, Shuckle, Registeel, Aegislash, Bastiodon, Pyukumuku) sont tout en bas : leurs défenses ne leur donnent **aucune condition de victoire**. Ils ne servent qu'à encaisser pendant que *eux* attaquent.
3. **Inégalités entre types.** Meilleures attaques apprenables par type : Feu 270, Fée 300, Plante/Vol 210, Glace/Normal 200 et plus… mais **Spectre 120** (Phantom Force, lente) et 80 en spécial (Shadow Ball). Spectre, Ténèbres, Roche, Insecte, Psy et Poison plafonnent à 150 ou moins.
4. **Le Pokédex ne sert qu'à être rempli.** Hors des 6 membres de l'équipe, aucun Pokémon n'a d'usage. Élever un 7e Pokémon n'apporte rien.
5. **Objets rares rationnés par la rotation.** Les objets tenus de type montent de niveau avec le nombre possédé (5/10/15/20), mais ne tombent qu'à 3 %, et seulement dans les zones de la rotation du jour.
6. **647 formes finales sur 880 n'ont pas d'attaque signature.**

## Ce qui existe déjà et ne doit pas être dupliqué

- **Frontière** : ligues plafonnées par division (C, B, A, S) avec effets de terrain. C'est déjà le mode « contraintes d'équipe ».
- **Arène** : cartes d'effets de terrain cumulés.
- **Tour Spirale** (endurance), **Usine de combat** (location), **Dimensions** (Méga), **Entraînement** (IV, natures, talents), **Génétique**.

## Réponses apportées dans la 6.0

| Problème | Réponse 6.0 | Pourquoi ce n'est pas de l'inflation |
|---|---|---|
| Murs sans utilité | Lien **Bulwark** : un Pokémon Déf+DéfSpé ≥ 9★ (≈3 % des espèces) réduit de 15 % les dégâts subis et la fatigue de toute l'équipe | Coûte une place d'attaquant |
| Équipes mono-type sans contrepartie | Lien **Coverage** : 6 membres couvrant au moins 10 types → +10 % de dégâts | Récompense la diversité ; pénalise implicitement l'empilement |
| Spectre sans attaque forte | **Last Respects** (rang 3, Spectre) : 60 × (1 + alliés K.O.) | Faible en début de combat ; crée une stratégie d'ordre de passage (le Spectre en dernier) |
| Boîte inutile, objets rares rationnés | **Expéditions** : 3 destinations par jour, escouades de 3 Pokémon hors équipe, retour en temps réel avec les objets rares de la zone | Au plus ≈26 objets/jour, soit ≈1 à 2 h de farm actif, mais pour des types hors rotation |

## Pistes d'équilibrage proposées (non appliquées : décision collective)

- Rendre Shadow Ball (80) moins isolé : un 2e sort spécial Spectre de rang 3.
- Une 3e « Liaison » pour les Pokémon de soutien (attaques de statut), à concevoir avec la communauté.
- Carnivine : l'attaque signature `move.reckless` n'existe pas (c'est un talent). Talent caché Reckless, ou vraie signature ?
- Les natures (±1★) sont le seul levier de spécialisation fine ; étudier une nature « défensive » qui ne pénalise pas l'attaque.
