# Pokechill — Game design v8 (proposition à valider)

> Statut : **proposition**. Aucun code n'est modifié tant que ce document n'est pas validé.
> Sources : brief du 10/12 (`BRIEF_REFONTE_V8.md`), correction du 10/12, code actuel (`scripts/evo/`), moteur (`scripts/explore.js`).
> Maquettes visuelles : `docs/design/maquettes.html`.
> Direction visuelle (modèle de carte unique, Winter Festival, Drafts, animations) : `docs/design/direction-visuelle.html`.
> Catalogues : [`PLAYSTYLES_CATALOG.md`](PLAYSTYLES_CATALOG.md) et [`TRAITS_CATALOG.md`](TRAITS_CATALOG.md). En cas d'écart sur les Playstyles ou les caractéristiques, **les catalogues font foi** sur les sections 5 et 6 ci-dessous.

> **Décisions du 11 décembre 2026** (elles priment sur les sections ci-dessous ; maquette : `docs/design/cartes-v2.html`)
> - Direction artistique : Acier & cristal. Forme : arche ou très arrondie, à trancher.
> - Playstyles propres à la carte, jamais modifiés (ni par l'entraînement ni par le rang). Badge de forme unique ; la couleur indique seulement le niveau (argent, or, niveau 3 animé).
> - Rang : une gemme différente et plus prestigieuse à chaque rang ; à chaque montée de rang, le joueur choisit un groupe de statistiques et la note générale (GEN) augmente.
> - Un seul système de tirage, le Draft : **le Recrutement (§8) est supprimé**. Tickets achetés avec une monnaie. Un Draft par semaine pendant l'événement (A puis B) : Réserves A et B exclusives à leur semaine, Réserve C commune.
> - Design de carte exclusif pour les cartes du Draft de l'événement (édition Hiver Festif).
> - En attente de réponse : niveaux de Playstyle fixés à l'obtention ?, Playstyles des cartes standard et des sauvegardes existantes, Draft Découverte/Élite, monnaie, édition de la Réserve C, garantie entre les semaines, usage des doublons, Draft hors événement, groupes de stats, fusion entraînement/progression.
>
> **Réponses du 11 décembre 2026, suite** (maquette : `docs/design/cartes-v3.html` ; formule : `tools/gen-model.js`)
> - Forme **arche**. Niveau de Playstyle fixé à l'obtention. Cartes capturées et cartes actuelles : **aucun Playstyle**.
> - Une espèce dans deux éditions = deux cartes distinctes (IV, Playstyles, GEN propres). La GEN est **calculée** à partir des stats de combat (étoiles × IV), plus de valeurs fixes.
> - Un Draft par événement (plusieurs si des événements se chevauchent), toujours au moins un en rotation ; Réserve C aussi en édition Hiver Festif ; garantie conservée de A à B, remise à zéro à l'obtention d'une vedette.
> - Doublons : progression ou vente. **Marché** : vente de cartes de Draft contre une monnaie dédiée, achat de la carte de son choix. Nouvelle monnaie de Draft, gagnée notamment sur les boss.
> - Groupes de stats validés : Puissance, Résistance, Vitalité, Vitesse.
> - En attente : forme du badge, repère de rang (gemmes rejetées), fusion entraînement/progression, cartes d'événements passés au Marché, noms et sources des monnaies.
>
> **Réponses du 11 décembre 2026, fin** (maquette : `docs/design/cartes-v4.html`)
> - **Entraînement fusionné** dans une progression unique 0 à 5 (30 niveaux, un palier tous les 6). Chaque palier doit être un vrai saut de prestige : c'est le cadre entier qui évolue (acier puis cristal), pas une petite icône.
> - Les 3 vedettes d'un Draft ont des GEN échelonnées (ex. 72 / 71 / 70).
> - Les cartes des événements passés restent en vente au Marché. Noms « cristaux » (tickets) et « éclats » (Marché) validés, ainsi que leurs sources.
> - Doublons : seules les copies neuves s'empilent ; une copie qui progresse sort de la pile.
> - En attente : badge hexagone ou losange agrandi, écart fixe entre vedettes, prix des cartes passées au Marché.
>
> **Réponses du 11 décembre 2026, v5** (maquette : `docs/design/cartes-v5.html`)
> - Badge **hexagone**, rangé dans un rail comme chez FC. Écart de **1 point** entre vedettes. Marché : **prix fixe par réserve**, toutes les cartes de tous les Drafts.
> - Progression : une **gemme sertie** au bas de la carte change de couleur à chaque palier (émeraude, saphir, rubis, diamant, prisme) ; seul le palier 5 change aussi le cadre (cristal).
> - Face de la carte (proposé) : GEN + **profil** (ATT, SPÉ, TANK, VIT, POLY) ; les 6 stats dans la fiche détaillée.
> - Effets des Playstyles : tous chiffrés et vérifiables en combat (règle confirmée).
> - v6 (`docs/design/cartes-v6.html`) : profil validé, affiché en plaque d'acier sous la GEN ; ordre des pierres validé ; badges et gemmes en métal éclairé (argent, or) ; symboles toujours jugés « trop IA », à remplacer par des symboles dessinés à la main (voir note).
> - v7–v8 : diamant bleu glacé validé ; badge **hexagone seul** (losange et médaille abandonnés) ; Prédateur en griffures validé ; Stratège et Amplificateur : choix validé : **cavalier** pour Stratège, **anneaux liés** pour Amplificateur.
>
> **Lot 1 en ligne (7.1.0-evo, 11/12)** et décisions pour le lot 2 :
> - Une carte de Draft équipée combat avec **ses propres IV** (le Pokémon garde les siens quand une autre carte est équipée).
> - Tirer une espèce jamais capturée : **même résultat que pour une espèce possédée** ; le Draft peut proposer des Pokémon introuvables ailleurs. L'espèce est ajoutée comme une capture.
> - **Simulation d'abord** : les gains réels (combats par heure, pièces, boss) sont mesurés et l'économie simulée **avant** d'intégrer le Draft ; aucun chiffre provisoire en jeu.
> - Le **Recrutement** et l'**ancien Draft en combat** seront retirés dans le lot 2 (Draft en cours clôturé proprement, pièces et fragments conservés).

Règle directrice : **le combat reste le cœur**. Tout ce qui suit sert la boucle
COMBATS → RÉCOMPENSES → DÉVELOPPEMENT → ÉQUIPE → STRATÉGIES → COMBATS.

---

## 1. Audit de l'existant

### 1.1 Ce que le moteur permet vraiment

Le combat de Pokechill est automatique. Seul le Pokémon actif agit ; il enchaîne ses capacités selon un minuteur. Ce qui existe et peut servir de levier :

| Levier | Existe | Remarque |
|---|---|---|
| Puissance, type, STAB, efficacité | oui | point d'entrée des multiplicateurs (`ceBondMult`) |
| Minuteur d'attaque par capacité (`timer`) | oui | levier « vitesse » réel |
| Effets secondaires (`hitEffect`) : brûlure, poison, paralysie, sommeil, gel, confusion, hausses/baisses | oui | on peut lire les statuts de la cible |
| Capacités multi-coups, accumulation (`buildup`) | oui | |
| Météo et effets de terrain | oui | |
| Changement de Pokémon (K.O., capacités de relais) | oui | |
| Fatigue d'équipe | oui | |
| **Coups critiques** | **non** | |
| **Précision / esquive** | **non** | |
| **Priorité** | **non** | |
| Soins pendant le combat | partiel | à vérifier capacité par capacité |

**Conséquence :** « Expert des critiques », « Précision chirurgicale » et « Attaque fulgurante » ne peuvent pas fonctionner tels quels. Je les remplace (section 6) au lieu d'ajouter trois mécaniques au moteur.

### 1.2 Ce qui est implémenté aujourd'hui (Pokechill Evo, en ligne)

| Élément | État | Verdict |
|---|---|---|
| Carte par espèce, éditions, carte équipée utilisée en combat | fait, testé | **modèle de données à garder** ; affichage à refaire |
| Rangs 1-6 (pièces + fragments), +4 % par stat choisie | fait | à remplacer par des **points de spécialisation** (section 4) |
| Entraînement 1-30 (Super Bonbons) | fait | à garder, à mieux afficher |
| 7 Playstyles, qualités Argent / Or / Élite / Multicolore | fait | effets en partie « bonus de stat déguisé » ; à refaire (section 5) |
| Caractéristiques | **absent** | à créer |
| Note globale | **absente** | à créer |
| Réserves A, B, C | **absentes** | un recrutement aléatoire unique existe : il sera remplacé par les Drafts |
| Draft (6 Pokémon temporaires + 5 combats) | fait | **mauvaise interprétation** : à retirer |
| Événement de données (`data/events.json`) + semaine de type auto | fait | moteur à garder ; page à refaire |
| Fragments par espèce, transfert, verrouillage, comparaison | fait | à garder ; ajouter un historique |
| Rôles Gardien / Tacticien, Alphas, épidémies, Carnet | fait | garder ; Gardien et Tacticien fusionnent avec Protecteur et Stratège |
| FR / EN, sauvegardes compatibles | fait | garder |

### 1.3 Problèmes de l'interface actuelle

1. **Un seul panneau fourre-tout** : cinq onglets (Cartes, Recrutement, Événement, Draft, Carnet) qui n'ont rien à voir entre eux. Leurs noms n'expliquent rien.
2. **Cartes sans identité** : une vignette, un nom et des étiquettes. Il n'y a ni note, ni hiérarchie, ni effet.
3. **Playstyles illisibles** : de petites pastilles de texte grises ou dorées, sans icône ni famille.
4. **Rang et entraînement confondus** : deux petites jauges voisines.
5. **Recrutement opaque** : un tirage aléatoire sans sélection visible.
6. **Événement réduit à une liste d'objectifs** : pas de thème, pas de calendrier, pas de missions.
7. **Le « Carnet » est un nom ambigu** : il s'agit d'objectifs guidés.

---

## 2. Navigation

Le panneau à onglets disparaît. Chaque fonction a **sa propre entrée de menu** et sa propre page plein écran.

| Entrée de menu | Contenu | Déblocage |
|---|---|---|
| **Collection** | toutes les cartes, filtres, fiche détaillée, progression (entraînement, rang, points), gestion des doublons | dès le début |
| **Recrutement** | échange à prix fixe, sans hasard (voir 8) — si conservé | 15 espèces capturées |
| **Drafts** | tirages : Draft Découverte, Draft Élite, Draft d'événement ; réserves A/B/C, probabilités, garanties, historique | Draft 1 : 25 espèces ; Draft 2 : voir 7.3 |
| **Événements** | page de l'événement en cours, calendrier, missions, récompenses | 10 espèces |
| **Objectifs** (ancien « Carnet ») | missions guidées par chapitre | dès le début |

Les combats, l'équipe et les voyages restent en tête du menu. Les nouvelles entrées viennent ensuite, groupées sous un séparateur « Progression ». Une entrée verrouillée affiche sa condition de déblocage au survol.

---

## 3. La carte

### 3.1 Informations et hiérarchie

| Priorité | Information | Position | Forme |
|---|---|---|---|
| 1 | Pokémon | centre, grand | sprite agrandi sur un halo de la couleur de son type |
| 1 | **Note globale** | haut gauche | grand chiffre, sur un écusson |
| 2 | **Playstyles** (1 ou 2) | colonne gauche, sous la note | emblèmes à icône, couleur de famille, bord selon le niveau |
| 2 | **Rang** | bas, au centre | gemme dont la taille et la forme changent avec le rang |
| 3 | **Entraînement** | bas droite | anneau de progression autour du chiffre (1-30) |
| 3 | Caractéristiques | haut droite | petits hexagones monochromes |
| 3 | Types | sous le nom | icônes de type |
| 3 | Édition | cadre + bandeau | couleur, motif et animation propres |

Rang et entraînement ne se ressemblent jamais : le rang est une **gemme**, l'entraînement un **anneau chiffré**.

### 3.2 Forme proposée : la « carte prisme »

Une carte verticale aux coins supérieurs coupés en biseau, qui rappelle une facette. Elle a trois couches :

1. **Fond** : dégradé de l'édition, avec un motif propre (flocons pour l'hiver, rayons pour le prestige…).
2. **Halo** : lumière radiale de la couleur du type principal, derrière le sprite.
3. **Cadre** : liseré lumineux de l'édition, avec un reflet qui traverse la carte (éditions Prestige et Limitée uniquement).

Deux variantes alternatives sont présentées dans les maquettes : hexagonale et asymétrique.

### 3.3 Éditions

| Édition | Identité visuelle | Intérêt de jeu (jamais « plus forte ») |
|---|---|---|
| Standard | argent mat, sobre | Playstyle naturel de l'espèce |
| Régionale | vert, motif de carte topographique | Playstyle offensif alternatif |
| Événement | couleur du thème, bandeau daté | caractéristique liée au thème de l'événement |
| Saisonnière (Hiver…) | motif saisonnier animé (flocons) | Playstyle défensif ou d'endurance |
| Alpha | rouge sombre, griffures | Playstyle Prédateur ou Rempart |
| Prestige | or, reflet animé | 2 Playstyles, mais aucune caractéristique |
| Limitée | contour irisé animé | 1 Playstyle Élite, note de référence identique |

L'équilibre tient à une règle : **chaque édition échange quelque chose**. Prestige gagne un Playstyle mais perd la caractéristique. Limitée gagne un niveau de Playstyle mais pas de second Playstyle.

### 3.4 États visuels à prévoir

normale · survolée · sélectionnée · verrouillée (cadenas) · équipée (pastille « en équipe ») · nouvelle (éclat) · non possédée (silhouette, dans les Drafts et les Réserves).

---

## 4. Progression d'une carte

### 4.1 Note globale

`Note = base d'espèce + bonus de progression`

- **Base d'espèce** : 40 + 1,2 × (somme des étoiles des 6 stats), arrondi. Les espèces du jeu vont de 6 à 27 étoiles (mesuré), donc la base va de 47 à 72 (détail en 7.1).
- **Bonus de progression** : +1 par point de spécialisation investi (15 au maximum) et +1 tous les 3 niveaux d'entraînement (10 au maximum).
- Plafond : 99.

La note est un **résumé**. Le combat utilise les étoiles, les points, les Playstyles et les caractéristiques, jamais la note elle-même. Une carte notée 70 avec le bon Playstyle peut battre une carte notée 80 mal adaptée.

> **Codé au lot 4 (11/12), remplace 4.2 et 4.3 ci-dessous** : progression unique 0 à 30, palier tous les 6 niveaux, +1 IV dans un groupe (Puissance, Résistance, Vitalité, Vitesse) à chaque palier, +0,5 % / −0,5 % par niveau. Coût par niveau en pièces et fragments **de la famille d'évolution** (pas de Super Bonbons, décision du 11/12) : 100/2, 250/4, 700/8, 1 700/17, 4 200/34 selon le palier, soit 41 700 pièces et 390 fragments pour le palier 5 (environ une semaine de jeu régulier, mesuré : 1 800 à 2 500 pièces par heure en milieu de partie, environ 30 captures par heure d'une espèce de la zone). Les anciens rangs et entraînements sont convertis sans perte.

### 4.2 Rangs et points de spécialisation

| Rang | Gemme | Coût (pièces / fragments d'espèce) | Points gagnés | Total |
|---|---|---|---|---|
| 1 | pierre brute grise | — | 1 | 1 |
| 2 | taille verte | 500 / 10 | 2 | 3 |
| 3 | taille bleue | 1 500 / 25 | 2 | 5 |
| 4 | taille violette | 4 000 / 50 | 3 | 8 |
| 5 | taille or | 10 000 / 100 | 3 | 11 |
| 6 | prisme multicolore | 25 000 / 200 | 4 | 15 |

**Branches :** Attaque, Défense, Atq. Spé., Déf. Spé., Vitesse, et **Technique**.

- Chaque branche a 5 niveaux, qui coûtent 1, 1, 2, 2 et 3 points. Monter une branche au maximum coûte donc 9 points.
- Avec 15 points, on peut maximiser une branche et monter une autre au niveau 4. Deux cartes de la même espèce n'ont donc presque jamais le même profil.
- **Effet par niveau** : +4 % sur la stat de la branche, appliqué au calcul de dégâts existant.
- **Technique** : +6 % de chance de déclencher les effets secondaires (`hitEffect`) par niveau.
- **Paliers de comportement**, pour que ce ne soit pas que des pourcentages :
  - niveau 3 : un petit effet propre à la branche (par exemple, Vitesse niveau 3 : la première attaque de chaque rencontre part sans délai) ;
  - niveau 5 : un effet plus fort (Défense niveau 5 : le premier coup subi dans chaque rencontre est réduit de moitié).
- **Réinitialisation** : gratuite la première fois, puis 1 000 pièces × rang actuel.

### 4.3 Entraînement (1 → 30)

Le jeu a déjà un mode **Entraînement** : des combats en vagues qui donnent niveaux, IV, talents et capacités. On le **garde**. L'entraînement de carte en est le prolongement :

- Chaque vague terminée du mode Entraînement donne de l'**expérience de carte** au Pokémon. On peut aussi dépenser des Super Bonbons pour accélérer.
- Niveau requis du Pokémon : (palier d'entraînement + 1) × 3. Un Pokémon de niveau 90 ou plus peut donc atteindre l'entraînement 30.
- Effet : +0,5 % de dégâts infligés et −0,5 % de dégâts subis par niveau.
- Aux niveaux 10, 20 et 30, la carte gagne un **niveau de Playstyle** : Argent, puis Or, puis Élite. L'Élite ne s'obtient donc pas seulement par le hasard des éditions.

---

## 5. Playstyles

### 5.1 Analyse de la liste proposée (14)

- **Prédateur et Finisseur** se recouvrent (tous deux contre une cible affaiblie) → **fusion** en *Prédateur* ; son niveau Élite reprend l'effet d'exécution de Finisseur.
- **Stratège, Amplificateur et Adaptable** se recouvrent partiellement. Je garde les trois en les séparant nettement :
  - *Stratège* exploite les **changements** de Pokémon ;
  - *Amplificateur* renforce les **coéquipiers depuis le banc** ;
  - *Adaptable* **réagit au type adverse**.
- **Opportuniste et Contrôleur** sont complémentaires : le Contrôleur **applique** les statuts, l'Opportuniste les **exploite**. Je garde les deux.
- **Rempart et Protecteur** : Rempart **encaisse** pour lui-même, Protecteur **protège l'équipe** depuis le banc. Je garde les deux. Le Protecteur remplace le rôle actuel de Gardien, et le Stratège celui de Tacticien.

On passe donc de 14 à **13 Playstyles, en 4 familles**, chacune avec sa couleur.

### 5.2 Liste définitive proposée

Les valeurs sont données pour Argent / Or / Élite. Chaque effet agit sur une mécanique précise du moteur.

**Offensifs (rouge)**

| Playstyle | Déclencheur | Effet |
|---|---|---|
| Éclair | Pokémon actif à plus de 50 % de PV | minuteur d'attaque −6 / −9 / −12 % ; Élite : la première attaque de chaque rencontre part sans délai |
| Prédateur | cible sous 50 % de PV | +8 / +12 / +16 % de dégâts ; Élite : sous 15 %, la cible est mise K.O. |
| Percuteur | capacité physique | +7 / +10 / +14 % ; ignore 1 / 1 / 2 niveaux de hausse de Défense adverse |

**Défensifs (bleu)**

| Playstyle | Déclencheur | Effet |
|---|---|---|
| Rempart | toujours, quand il est actif | −6 / −9 / −12 % de dégâts subis ; Élite : ne peut pas être mis K.O. en un coup depuis plus de 50 % de PV |
| Protecteur | sur le banc | l'équipe active subit −5 / −8 / −11 % de dégâts (remplace le Gardien) |
| Endurant | combat prolongé | fatigue −8 / −12 / −16 % ; +1 % de dégâts par tranche de 20 s de combat (plafonné à +10 %) |

**Tactiques (violet)**

| Playstyle | Déclencheur | Effet |
|---|---|---|
| Stratège | entrée en combat après un changement | +15 / +22 / +30 % sur ses 2 premières attaques ; depuis le banc, +6 % aux capacités de son type (remplace le Tacticien) |
| Opportuniste | cible sous statut | +8 / +12 / +16 % de dégâts |
| Contrôleur | capacité avec effet secondaire | chance de déclenchement ×1,2 / ×1,35 / ×1,5 |
| Adaptable | entrée en combat | gagne −10 / −15 / −20 % de dégâts subis contre le type principal adverse |

**Soutien et technique (vert)**

| Playstyle | Déclencheur | Effet |
|---|---|---|
| Vengeur | un allié est mis K.O. dans le combat | +10 / +15 / +20 % de dégâts, cumulable 2 fois |
| Amplificateur | sur le banc | +4 / +6 / +8 % de dégâts à l'actif s'il partage un type avec lui |
| Technicien | capacité de puissance 60 ou moins | +20 / +30 / +40 % |

### 5.3 Règles d'équilibre

- **Deux Playstyles au maximum.** Une carte qui en a deux ne peut pas en avoir deux de la même famille.
- Les effets **multiplicatifs** des Playstyles et caractéristiques sont plafonnés à **×1,5 au total** par attaque.
- **Combinaisons interdites** : Prédateur avec Opportuniste au niveau Élite (contre des cibles affaiblies sous statut, le cumul devient abusif). Si une édition tire ce duo, l'Opportuniste est plafonné à Or.
- Un test automatique vérifie qu'aucune combinaison ne dépasse ×2 en dégâts par rapport à une carte neuve. Ce garde-fou existe déjà et sera étendu.

### 5.4 Présentation visuelle

- **Icône** : un pictogramme original par Playstyle.
- **Famille** : couleur du fond de l'emblème (rouge, bleu, violet, vert).
- **Niveau**, reconnaissable sans lire :
  - Argent : bord argent mat ;
  - Or : bord or et léger éclat ;
  - Élite : bord sombre et irisé animé, avec une pulsation lente.
- Une ou deux icônes s'empilent dans la colonne gauche de la carte. Avec deux, chaque emblème est légèrement réduit.
- **Fiche détaillée** : grand emblème, nom, famille, niveau, déclencheur, effet chiffré pour les 3 niveaux (le niveau actuel en surbrillance), et une ligne « utile contre… » / « s'associe bien avec… ».
- **En combat** : quand un Playstyle se déclenche, son icône apparaît brièvement au-dessus du sprite. Au plus une fois par seconde, pour ne pas surcharger.
- Trois styles d'emblème sont proposés dans les maquettes ; **le choix vous revient**.

---

## 6. Caractéristiques

Une caractéristique est une **aptitude étroite et passive** ; le Playstyle, lui, est une **manière de combattre**. Visuellement : hexagone monochrome blanc sur fond sombre, sans couleur de famille ni niveau.

### 6.1 Analyse de la liste proposée (16)

- **Sans support moteur** : Précision chirurgicale (pas de précision), Expert des critiques (pas de critiques), Attaque fulgurante (pas de priorité). Je les retire ou les adapte.
- **Doublons** :
  - Percée élémentaire et Chasseur de faiblesses → fusion ;
  - Brise-garde fait doublon avec Percuteur → retrait ;
  - Meneur de jeu fait doublon avec Amplificateur → retrait ;
  - Instinct protecteur fait doublon avec Protecteur → retrait ;
  - Maître des altérations fait doublon avec Contrôleur → transformé en effet de **durée** plutôt que de chance.

### 6.2 Liste proposée (10)

| Caractéristique | Effet |
|---|---|
| Puissance élémentaire | capacités du même type que le Pokémon (STAB) +10 % |
| Chasseur de faiblesses | capacités super efficaces +12 % |
| Frappe rapide *(remplace Attaque fulgurante)* | capacités à minuteur court (`timer` < 1) +12 % |
| Enchaînement | capacités multi-coups : +1 coup avec 25 % de chance |
| Maître des altérations | statuts infligés : durée +30 % |
| Contre-attaque | après avoir subi un coup super efficace, l'attaque suivante +25 % |
| Récupération | regagne 6 % de ses PV en mettant un adversaire K.O. |
| Dernier souffle | sous 25 % de PV : +15 % de dégâts |
| Volonté inébranlable | durée des statuts subis −40 % |
| Maîtrise du terrain *(ancienne Maîtrise tactique)* | +10 % sous la météo ou le terrain favorable à son type |

**Attribution :**
- Une carte Standard a 0 ou 1 caractéristique, tirée dans une liste propre à l'espèce (par exemple pas de Frappe rapide pour un Pokémon lent).
- Une carte Événement a la caractéristique du thème.
- Une carte Prestige n'en a aucune (contrepartie de ses 2 Playstyles).

---

## 7. Drafts : tirage aléatoire dans trois réserves

> Version 2 (10/12) : elle remplace la version « choix parmi plusieurs cartes », qui était un *Player Pick*. Ce n'est pas ce qui est demandé.

**Principe : UN COUPON → UN TIRAGE ALÉATOIRE → UNE CARTE OBTENUE.**

1. Le joueur dépense le coût du Draft en coupons.
2. Le jeu tire une **réserve** (A, B ou C) selon les probabilités affichées de ce Draft, en tenant compte des garanties.
3. Le jeu tire **une carte au hasard dans cette réserve**. Toutes les cartes d'une même réserve ont la même chance.
4. La carte est révélée, puis ajoutée à la collection. Le joueur ne choisit jamais entre plusieurs cartes, et le Draft n'est ni un combat ni une composition d'équipe.

> Les chiffres qui suivent sont une **proposition calibrée** sur les données réelles du jeu (voir 7.1). Ce ne sont pas encore des valeurs de production : ils seront revus avec une simulation de l'économie (voir 7.8) avant d'être figés.

### 7.1 Calibrage des notes sur les vraies données

Mesuré sur les 1 376 espèces et formes du jeu, en total d'étoiles (6 à 27) :
- **toutes formes** : médiane 15, 75 % sous 18, 90 % sous 21, maximum 27 ;
- **formes finales** : médiane 17, 90 % sous 22.

Avec la formule de la section 4.1 (`note de base = 40 + 1,2 × étoiles`), cela donne :

| Profil | Étoiles | Note de base |
|---|---|---|
| Pokémon de base courant | 11-14 | 53-57 |
| Forme finale moyenne | 17 | 60 |
| Forme finale forte | 21-22 | 65-66 |
| Pseudo-légendaires / légendaires | 24-27 | 69-72 |

La progression ajoute au maximum **+25** (15 par les points, 10 par l'entraînement). Une forme finale moyenne capturée et développée atteint donc **85**, une forte **90** ou plus.

**Comment une carte de Draft est notée.** Elle arrive avec une **progression de départ** : un rang et un entraînement déjà acquis. Sa note de référence vaut donc *note de base + bonus de départ*. Elle **ne peut pas dépasser** le plafond qu'atteint la même espèce capturée et développée. Son avantage réel tient à trois choses : l'avance de progression, l'édition (Playstyle ou caractéristique propres) et la rareté de l'espèce. **Une carte classique bien développée n'est jamais obsolète.**

### 7.2 Draft 1 — « Draft Découverte »

| Paramètre | Valeur proposée |
|---|---|
| Déblocage | 25 espèces capturées (le premier tirage est offert) |
| Coût | **1 coupon** par tirage |
| Rotation | toutes les **2 semaines** : nouvelles vedettes, nouvelles réserves B et C |
| Réserve A | **3 vedettes**, formes finales fortes (19-20 étoiles), arrivent **rang 2, entraînement 6** (+5) ; notes **vérifiées une par une** en 7.12 (65 à 68 pour la rotation 1) ; +1 de référence par rotation, plafond 75 |
| Réserve B | **12 cartes** (15-19 étoiles), éditions Régionale ou Saisonnière, arrivent **rang 1, entraînement 3** → notes 58-64 |
| Réserve C | **30 cartes** (10-16 étoiles), édition Standard, **rang 1, entraînement 1** → notes 52-60 |
| Probabilités | **A 3 % · B 22 % · C 75 %** ; par carte : A 1 % chacune, B ≈ 1,83 %, C 2,5 % |
| Garanties | **B ou mieux au plus tard au 5ᵉ tirage** ; **A au plus tard au 40ᵉ tirage** |
| Coût moyen d'une vedette | ≈ **20,7 tirages** (mesuré sur 100 000 tirages simulés, garanties comprises ; la garantie B peut aussi donner une A) |

**Rôle de la Réserve C.** Elle contient surtout des espèces **non encore capturées par le joueur**, du même niveau que sa progression. Un tirage C sert donc la collection et la construction d'équipe : ce n'est pas un lot de consolation.

### 7.3 Draft 2 — « Draft Élite »

| Paramètre | Valeur proposée |
|---|---|
| Déblocage | 100 espèces capturées **et** 30 tirages effectués dans le Draft 1 |
| Coût | **3 coupons** par tirage (même coupon que le Draft 1 : pas de nouvelle monnaie) |
| Rotation | **mensuelle** |
| Réserve A | **3 vedettes** : pseudo-légendaires ou légendaires (20-21 étoiles ; *la version précédente indiquait 23-27, ce qui ne correspond à aucune de ces espèces dans les données*), édition Prestige ou Limitée, arrivent **rang 3, entraînement 12** (+9) ; notes vérifiées en 7.12 (73 à 74) ; +1 de référence par rotation, plafond 85 |
| Réserve B | **10 cartes** (20-23 étoiles), éditions Alpha ou Saisonnière, **rang 2, entraînement 6** → notes 67-72 |
| Réserve C | **20 cartes** (16-20 étoiles), **rang 1, entraînement 3** → notes 60-66. Elle vaut la Réserve B du Draft 1 : aucun résultat n'est « faible » |
| Probabilités | **A 5 % · B 30 % · C 65 %** ; par carte : A ≈ 1,67 % chacune, B 3 %, C 3,25 % |
| Garanties | **A au plus tard au 25ᵉ tirage** ; pas de garantie B (le C est déjà intermédiaire) |
| Coût moyen d'une vedette | ≈ **14,6 tirages** (simulé), soit ≈ 44 coupons |
| Règle propre | **Pas de doublon de vedette** pendant une rotation (règle complète en 7.5) |

Différences avec le Draft 1 :
- **fonction** : finir une équipe de fin de jeu, contre découvrir des espèces ;
- **coût** : ×3 par tirage ;
- **contenu** : rien de commun, la Réserve C vaut la B du Draft 1 ;
- **garantie** : uniquement sur A, plus courte en nombre de tirages ;
- **règle** : pas de doublon de vedette.

### 7.4 Garanties : règles exactes

Vérifiées par le modèle de référence `tools/draft-sim.js` (`node tools/draft-sim.js` : contrôles automatiques et 100 000 tirages simulés).

| Résultat du tirage | Compteur A | Compteur B (« B ou mieux ») |
|---|---|---|
| **A** | revient à 0 | revient à 0 |
| **B** | **continue** (la progression vers A est conservée) | revient à 0 |
| **C** | continue | continue |

- Chaque tirage fait avancer **les deux** compteurs de 1, puis la règle ci-dessus s'applique selon le résultat.
- **Ordre d'application** :
  1. si le compteur A atteint son seuil, le tirage est forcé en A ;
  2. sinon, si le compteur B atteint le sien, le tirage se fait entre A et B, avec leurs poids relatifs (3 contre 22) ;
  3. sinon, tirage normal.
- Chaque Draft a **ses propres compteurs**. Ils sont **sauvegardés avec la partie** et **conservés d'une rotation à l'autre**. Le modèle vérifie qu'ils survivent à une sauvegarde puis un rechargement.
- L'écran affiche « Vedette garantie dans N tirages » et « B ou mieux garanti dans N tirages ».

**Transparence : taux de base et taux réels.** Les garanties augmentent les taux réels. Mesuré sur 100 000 tirages :

| Draft | Taux de base A / B / C | Taux réels moyens A / B / C |
|---|---|---|
| Découverte | 3 / 22 / 75 % | **4,8 / 28,4 / 66,7 %** |
| Élite | 5 / 30 / 65 % | **6,9 / 29,4 / 63,7 %** |

Le panneau « Récompenses et probabilités » affiche **les deux** colonnes. N'afficher que les taux de base sous-estimerait les chances réelles.

### 7.5 Doublons et anti-doublons

**Règle générale** (les deux Drafts). Une carte de **même espèce et même édition** que l'une des vôtres est convertie en **fragments de cette espèce** :
- Réserve C : 5 ;
- Réserve B : 15 ;
- Réserve A : 40.

La révélation l'affiche : « Doublon → +15 fragments ». Une autre édition de la même espèce est une nouvelle carte.

**Réserve A du Draft Découverte : doublons autorisés.** Une vedette déjà possédée, obtenue pendant la rotation ou avant, donne 40 fragments.

**Réserve A du Draft Élite : pas de doublon.** On compte comme « possédée » toute vedette dont vous avez déjà la carte exacte (même espèce, même édition), d'où qu'elle vienne.
- **1 ou 2 vedettes possédées** : elles sortent de la Réserve A. Les 5 % de la réserve se répartissent entre les vedettes restantes (2,5 % chacune, puis 5 %). La garantie A donne forcément une vedette manquante.
- **Les 3 vedettes possédées** : la Réserve A est marquée **« complétée »** sur l'écran. Ses chances et sa garantie restent les mêmes, mais un résultat A donne alors **40 fragments d'une des 3 vedettes**, tirée au hasard. Le système ne tombe jamais dans un état impossible : il n'y a pas de réserve vide, pas de garantie bloquée, et aucun coupon n'est perdu. Vérifié par le modèle de référence.
- **Nouvelle rotation** : 3 nouvelles vedettes, et la règle repart de zéro.

### 7.6 Coupons : sources

Un seul coupon, le **Coupon de Draft**, valable dans les deux Drafts permanents. Un coupon d'événement n'existe que si un événement a son propre Draft ; il expire avec l'événement et la page l'indique.

| Source | Quantité |
|---|---|
| Première victoire du jour | 1 |
| Missions quotidiennes d'événement | 2 par jour (au total) |
| Missions hebdomadaires | 5 par semaine |
| Objectifs (chapitres) | 3 à 10 par chapitre |
| Échange en boutique | 400 pièces le coupon, **3 par jour au maximum** |

Pour un joueur régulier : environ **35 à 45 coupons par semaine**, soit environ 2 vedettes du Draft 1 ou 0,9 du Draft 2 par semaine (taux réels simulés ; le nombre de coupons gagnés reste à mesurer, voir 7.8 bis). **Il n'existe aucun achat en argent réel.** La limite quotidienne d'échange empêche de transformer une réserve de pièces en vedettes illimitées.

### 7.7 Fiabilité du tirage

- **Transaction unique.** Le jeu vérifie les coupons, les débite, tire le résultat, met à jour les compteurs, ajoute la carte et l'historique, **puis sauvegarde immédiatement**. Toutes ces étapes se font **avant** l'animation.
- **L'animation ne fait qu'afficher** un résultat déjà enregistré. Après un rafraîchissement, une révélation non vue est rejouée. Il n'y a ni nouveau tirage, ni coupon perdu.
- **Bouton verrouillé** pendant le tirage : un double clic n'a pas d'effet.
- **Historique** des 100 derniers tirages : date, Draft, réserve, carte, doublon ou non. Il est consultable depuis la page.
- **Tests automatiques** :
  - les probabilités affichées sont égales à celles du code ;
  - 100 000 tirages simulés retombent sur les fréquences attendues ;
  - les garanties tombent exactement au seuil ;
  - aucun tirage n'est possible sans coupons.

### 7.8 Ce qui reste à valider par simulation

Une fois les sources de pièces mesurées en jeu réel (combats par heure, pièces par combat), un script simulera 4 semaines pour 3 profils de joueur : occasionnel, régulier, intensif. Objectif : vérifier qu'une vedette demande **plusieurs jours** de jeu sans être hors d'atteinte. Les probabilités, seuils et prix ci-dessus seront ajustés **avant** d'être affichés aux joueurs.

### 7.8 bis Économie : ce qui est vérifié et ce qui ne l'est pas

- **Vérifié** : les règles de tirage, de garanties et de doublons (modèle de référence), ainsi que les taux réels.
- **Pas encore mesuré** : les gains réels de pièces et de fragments par heure de jeu.
  - La formule est connue d'après le code : 1 + niveau/25 pièces par Pokémon sauvage vaincu, et 1 fragment par recapture d'une espèce.
  - Il manque le **rythme des combats**. Ma première tentative de mesure en temps réel dans le banc d'essai n'a lancé aucun combat ; il faut l'outiller correctement.
- **Tant que cette mesure n'est pas faite**, les prix en pièces et en fragments restent des hypothèses. Aucun chiffre n'est figé.

### 7.8 ter Mesures réelles et simulation (11/12)

**Rythme de combat mesuré** avec le vrai code du jeu (`node tools/measure-gains.js`, une heure de jeu simulée par zone, relances après K.O. comprises) :

| Équipe | Zones | Victoires par heure | Pièces par heure |
|---|---|---|---|
| Début de partie (un Pokémon niveau 10) | niveaux 2 à 8 | 290 à 410 | 290 à 410 |
| Fin de partie (niveaux 93 à 100) | niveaux 47 à 65 | 740 à 950 | 1 750 à 3 100 |

Le temps hors ligne compte comme du combat (`afkSeconds`) : sans plafond, les zones donneraient des cristaux sans limite. Les boss d'événement coûtent déjà une Poké Flûte par tentative.

**Simulation** (`node tools/economy-sim.js`, 20 000 joueurs × 4 événements de 14 jours, garantie conservée d'un événement à l'autre). Valeurs proposées : ticket 100 cristaux ; zones 1 cristal pour 50 victoires, plafond 20 par jour ; boss 25 à la 1re victoire du jour, 5 ensuite ; objectifs hebdomadaires 150 ; objectifs d'événement 300.

| Profil | Cristaux par événement | Tirages | Vedettes par événement | Événements sans vedette |
|---|---|---|---|---|
| Occasionnel (1 jour sur 2) | 615 | 6 | 0,23 | 79 % |
| Régulier | 1 849 | 18 | 0,81 | 41 % |
| Intensif | 3 050 | 30 | 1,39 | 16 % |

**Décidé le 11/12** : environ **0,8 vedette par événement pour un joueur régulier**, donc les valeurs simulées ci-dessus sont gardées telles quelles. Elles se règlent en un seul endroit (`P` dans `tools/economy-sim.js`) ; le jeu les reprend dans `EVO_ED` (`scripts/evo/edraft.js`) et un test vérifie qu'elles restent identiques.

### 7.9 Draft d'événement

Même mécanique, avec des réserves et un coupon d'événement définis dans `data/events.json`. Il dure le temps de l'événement.

### 7.10 Le Draft actuel (combat)

Il sera **retiré**. Un Draft en cours dans une sauvegarde est clôturé proprement : les Pokémon reprennent leurs vraies données.

---

### 7.11 Présentation des réserves à l'écran

- **Réserve A** : les 3 vedettes **en grand**, mises en valeur.
- **Réserve B** : une **bande compacte** (vignettes et nombre de cartes) avec un bouton « Voir les 12 cartes » qui la déplie.
- **Réserve C** : **masquée**, accessible par « Toutes les récompenses ».
- **Probabilités** : toujours à **un clic**, grâce au bouton « Récompenses et probabilités » visible en permanence. Les chances par réserve figurent aussi en petit sur chaque bloc.

### 7.12 Notes des vedettes vérifiées une par une

Calcul : note = note de base (40 + 1,2 × étoiles réelles du jeu) + progression de départ. Plafond = ce que la même espèce **capturée** atteint, développée au maximum (base + 25).

| Draft | Vedette (exemple) | Étoiles | Base | Départ | **Note** | Plafond capturé | Dépasse ? |
|---|---|---|---|---|---|---|---|
| Découverte | Dracolosse | 19 | 63 | +5 | **68** | 88 | non |
| Découverte | Arcanin | 19 | 63 | +5 | **68** | 88 | non |
| Découverte | Cizayox | 17 | 60 | +5 | **65** | 85 | non |
| Élite | Kyurem | 21 | 65 | +9 | **74** | 90 | non |
| Élite | Lanssorien | 20 | 64 | +9 | **73** | 89 | non |
| Élite | Drattak | 20 | 64 | +9 | **73** | 89 | non |

- **Corrections par rapport à la version précédente** :
  - les maquettes affichaient Arcanin à 67 et Cizayox à 66 : les vraies valeurs sont 68 et 65 ;
  - les « notes de référence » 66 et 74 étaient fixées à la main. Elles sont désormais **calculées** et vérifiées par espèce.
- **Aucune carte de Draft ne peut dépasser son plafond**, par construction. La progression de départ (+5 ou +9) est une **avance**, prise sur les 25 points qu'atteint aussi une carte capturée. L'édition n'ajoute **aucun bonus de statistique caché**.
- **La hausse de +1 par rotation** s'obtient en choisissant des espèces ou des progressions de départ un peu plus élevées. Elle reste soumise à la même vérification, qui sera automatisée en test.


### 7.13 Marché (codé au lot 5, 11/12)

- **Vente** : une carte de Draft (non équipée, non verrouillée) contre des éclats, prix fixe par réserve : A 600, B 60, C 6. Sa progression est perdue (le jeu le dit avant de confirmer). Les Pokémon capturés ne se vendent jamais.
- **Achat** : toutes les cartes de tous les Drafts déjà ouverts, événements passés compris, prix fixe : A 3 000, B 300, C 30. Une carte déjà possédée (même espèce, même édition) ne s'achète pas deux fois. Acheter une espèce jamais capturée l'ajoute comme une capture.
- **Calibrage** : tout revendre rapporte environ 50 éclats par tirage (4,9 % A × 600 + 28,2 % B × 60 + 66,9 % C × 6). Une vedette précise coûte donc environ 60 tirages de ventes, la chance moyenne qu'il faut pour tirer *cette* vedette (1 sur 3 parmi 4,9 %). Le Marché rattrape la malchance sans jamais battre le Draft. Prix de la maquette (A 4 200) jugés trop chers : 84 tirages.
- Les 100 dernières opérations (achats, ventes) sont gardées dans la sauvegarde (`evo.mkLog`).

## 8. Recrutement et rencontres classiques

Les Réserves A, B et C font **partie des Drafts**. Le recrutement aléatoire actuel ferait doublon avec eux : je propose de le **retirer**.

**Séparation retenue :**
- **Draft** : obtention aléatoire avec des coupons, dans des réserves.
- **Recrutement** : obtention **déterministe** d'une carte **précise**, contre des fragments ou des pièces.
- **Rencontres classiques** : la capture habituelle.

Le **hasard de l'ancien recrutement est retiré**, puisqu'il ferait doublon avec les Drafts. La page Recrutement est **conservée** et propose trois échanges à prix fixe :

| Échange | Prix (base de simulation) | Condition |
|---|---|---|
| Carte Standard d'une espèce **rencontrée mais pas capturée** | 300 + 40 × étoiles pièces | avoir vu l'espèce |
| Carte d'une **Réserve B des Drafts en cours** | 60 fragments de cette espèce | rotation en cours |
| Carte **vedette d'une rotation terminée** | 200 fragments de cette espèce | la rotation est finie : rien de ce qui est en jeu dans un Draft en cours n'est achetable directement |

Ces prix sont des bases de simulation, comme ceux des Drafts.

**Rencontres classiques.** Captures, Alphas, épidémies et dresseurs **restent la base** :
- une capture donne la carte Standard ;
- une recapture donne des fragments.

---

## 9. Économie

| Ressource | Rôle unique | Gains principaux |
|---|---|---|
| **Pièces Chill** | rangs, recrutement, réinitialisation, échange de coupons (3 par jour) | combats sauvages, dresseurs, missions |
| **Fragments d'espèce** | rangs de cette espèce, recrutement de cartes B | recaptures, doublons de Draft |
| **Coupon de Draft** (+ coupon d'événement temporaire) | tirages dans les Drafts | voir 7.6 |
| **Super Bonbons** (existant) | accélérer l'entraînement | existant |

Pas d'autre monnaie. Il n'y a pas de fragment universel : il diluerait le lien entre un joueur et ses Pokémon. Les doublons deviennent des fragments, qui servent aux rangs et au recrutement.

**Collection :**
- verrouillage ;
- transfert en lot avec confirmation (existe) ;
- protection automatique des cartes équipées, verrouillées, de base, Prestige et Limitées (existe en partie) ;
- **historique** des 100 dernières opérations irréversibles (à créer).

---

## 10. Événements

**Page dédiée** :
- bannière au thème (couleurs, motif, Pokémon vedette) ;
- dates et compte à rebours ;
- **missions quotidiennes** (3) et **hebdomadaires** (5) ;
- **piste de récompenses** à points d'événement ;
- Draft d'événement ;
- réserves propres au Draft d'événement.

**Configuration** : `data/events.json` est étendu avec `theme` (couleurs, motif), `missions.daily`, `missions.weekly`, `track` (paliers), `draft` (réserves A/B/C, probabilités, garanties, coupon) et `featured`. Ajouter un événement ne demande aucun code. Le fichier est vérifié par les tests.

---

## 11. Animations

| Moment | Étapes | Durée | Peut être passée |
|---|---|---|---|
| Révélation (Draft) | carte de dos → retournement → halo → note → Playstyles qui apparaissent un par un | 1,6 s | oui (clic) |
| Montée de rang | la gemme se fissure → éclat → nouvelle gemme → +points affichés | 1,2 s | oui |
| Niveau de Playstyle (10/20/30) | bord de l'emblème qui change de métal + éclat | 0,8 s | oui |
| Déclenchement en combat | icône qui apparaît au-dessus du sprite | 0,6 s | — |

Avec « réduire les animations » (système), tout devient instantané.

---

## 12. Parcours utilisateur

1. **Découverte (début de jeu)**
   - Première capture → toast « Nouvelle carte » → Collection mise en avant.
   - Objectif guidé : « Entraînez votre carte au niveau 3 ».
2. **Premier rang** : la fiche détaillée montre le coût et les points gagnés ; on choisit une branche, et la note augmente sous les yeux du joueur.
3. **Draft 1** (25 espèces) : un tirage offert → révélation → on explique les réserves, les probabilités et la garantie.
4. **Événements** (10 espèces) : missions quotidiennes → points → paliers.
5. **Recrutement** (15 espèces, si conservé) : échange à prix fixe d'espèces déjà rencontrées.
6. **Milieu de jeu** : rangs 3-4, Playstyles Or à l'entraînement 20, Draft 2.
7. **Fin de jeu** : rangs 5-6, Élite, Draft Élite, chasse aux vedettes et optimisation des points.

**Écrans à produire** :
- Collection (grille, filtres) ;
- Fiche carte (onglets *Aperçu*, *Progression*, *Playstyles et caractéristiques*, *Exemplaires*) ;
- Recrutement ;
- Drafts (page du Draft, panneau « Récompenses et probabilités », révélation, historique) ;
- Événement ;
- Objectifs ;
- éléments communs : révélation, montée de rang.

---

## 13. Ordre d'implémentation proposé (après validation)

1. Nouvelle carte (affichage seul, données existantes) et navigation par pages.
2. Note globale, points de spécialisation, entraînement lié au mode Entraînement. Migration : les rangs existants sont convertis en points, rien n'est perdu.
3. Playstyles v2 et caractéristiques (moteur + affichage + tests d'équilibre).
4. Retrait du Draft de combat ; moteur de tirage (réserves, probabilités, garanties, transaction sauvegardée) ; Draft 1, puis Draft 2.
5. Retrait du recrutement aléatoire ; page Recrutement à prix fixe (si conservée).
6. Page Événements v2 ; historique des opérations ; animations.

Je m'arrête à la fin de l'étape 4 (Drafts) pour vous demander si je continue. Je ferai un commit avant toute partie amis ou compétition.

---

## 14. Décisions à valider

1. Forme de carte : prisme, hexagonale ou asymétrique (maquettes).
2. Style des emblèmes de Playstyle : A, B ou C (maquettes).
3. 13 Playstyles et 10 caractéristiques tels que proposés (fusions et retraits).
4. Retrait du recrutement aléatoire ; garder ou non une page Recrutement à prix fixe.
5. Réserve A : 3 vedettes avec progression de départ ; référence 66 (Draft 1) et 74 (Draft 2), +1 par rotation.
6. Drafts par tirage : probabilités (A 3/22/75 et 5/30/65), garanties (5 et 40 ; 25), coûts (1 et 3 coupons), doublons → fragments. Ce sont des valeurs de départ, à ajuster par simulation.
7. Retrait du Draft de combat actuel.
