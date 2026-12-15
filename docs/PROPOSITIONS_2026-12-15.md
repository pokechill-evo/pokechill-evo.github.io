# Propositions à valider (15/12/2026)

Rien de ce qui suit n'est codé. Chaque point attend ta réponse (oui, non ou à modifier).

## 1. Mode « Expédition sauvage » (façon PokéRogue)

**But :** un mini-jeu rejouable, rattaché à Pokechill Evo, pas un deuxième jeu.

**Une partie**
- Tu pars avec 1 Pokémon tiré au sort parmi 3 (par exemple Évoli, Goupix, Riolu), niveau 20, avec sa carte de base.
- Ensuite viennent 30 vagues de combats automatiques, comme dans Pokechill.
- Après chaque vague, tu choisis 1 bonus parmi 3 : soin, +5 niveaux, une attaque, un objet tenu pour la partie, ou capturer le Pokémon vaincu pour l'ajouter à l'équipe de la partie (6 au maximum).
- Toutes les 10 vagues arrive un boss à 2 barres.
- Si toute l'équipe est KO, la partie s'arrête.

**Ce qui reste dans le vrai jeu**
- Des cristaux selon la vague atteinte (environ 5 par vague).
- Des Capsules d'Argent.
- Le Pokémon de départ, la première fois que tu atteins la vague 10.
- Rien d'autre ne sort de la partie : les niveaux et les objets restent dedans.

**Limite :** une partie par jour comptée pour les récompenses ; on peut rejouer pour le plaisir.

**Pourquoi c'est rattaché :** les récompenses nourrissent le Draft et les cartes. Les Pokémon de départ changent avec l'événement (types de l'événement).

**À trancher :**
- le nombre de vagues ;
- la liste des Pokémon de départ ;
- est-ce qu'on autorise ses propres cartes (non recommandé : ça casserait l'égalité).

## 2. Carte d'événement à thème

- Chaque événement a son cadre de carte : couleur, motif et nom d'édition. Exemple : Festival Givré en bleu glacé, avec des flocons dessinés en SVG à la main.
- On le crée en même temps que l'événement, dans `data/events.json`.
- Aucune image générée.

**À trancher :** un cadre par événement, ou un cadre par saison.

## 3. Pierres des 22 Mégas de Légendes Z-A

- Le jeu n'a aucune image pour ces pierres.
- **Proposition :** une icône commune, la Méga-Gemme existante du jeu recolorée en CSS selon le type du Pokémon, avec le nom de la pierre.
- Ensuite, la faille ★★ donnerait la pierre et la forme normale, comme pour les autres Mégas.

**À trancher :** icône commune, ou on attend de vraies images.

## 4. Rythme des styles de jeu dans les Drafts

Noté : pas de violet tout de suite.

**Proposition :**
| Événements | Réserve A | Réserve B |
|---|---|---|
| 2 prochains | argent et or | argent |
| Suivants | un premier violet au plus | — |

Les boss sans style de jeu jusqu'au premier violet en Draft.

## 5. Idées reprises de FC Mobile pour plus tard

- **Échange d'événement :** 5 cartes en double d'une même Réserve deviennent 1 carte de la Réserve au-dessus (B vers A, avec un plafond).
- **Série de connexion :** jour 1 à 7, petites récompenses, la 7e plus grosse. La série ne se perd pas, elle se met en pause.
- **Chapitres d'événement :** l'événement se débloque par étapes (semaine 1 puis semaine 2), avec une histoire courte.

## Déjà fait sans attendre (tu m'avais donné le feu vert)

**Paliers de l'événement :** des points pour tout ce que tu fais pendant l'événement, et 12 paliers de récompenses gratuites (inspirés des « milestones » de FC Mobile).
