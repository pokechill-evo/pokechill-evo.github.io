# Pokechill — Game design v8 (proposition à valider)

> Statut : **proposition**. Aucun code n'est modifié tant que ce document n'est pas validé.
> Sources : brief du 10/12 (`BRIEF_REFONTE_V8.md`), correction du 10/12, code actuel (`scripts/evo/`), moteur (`scripts/explore.js`).
> Maquettes visuelles : `docs/design/maquettes.html`.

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
| Réserves A et B | **absentes** | un recrutement aléatoire unique existe : à remplacer |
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
| **Recrutement** | Réserve A (3 vedettes), Réserve B, explication du fonctionnement | 15 espèces capturées |
| **Drafts** | Draft 1, Draft 2, Draft d'événement | Draft 1 : 25 espèces ; Draft 2 : voir 7.2 |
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

- **Base d'espèce** : 40 + 1,2 × (somme des étoiles des 6 stats), arrondi. Pour un total de 6 à 36 étoiles, la base va de 47 à 83.
- **Bonus de progression** : +1 par point de spécialisation investi (15 au maximum) et +1 tous les 3 niveaux d'entraînement (10 au maximum).
- Plafond : 99.

La note est un **résumé**. Le combat utilise les étoiles, les points, les Playstyles et les caractéristiques, jamais la note elle-même. Une carte notée 70 avec le bon Playstyle peut battre une carte notée 80 mal adaptée.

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

## 7. Drafts : mécanique d'acquisition de cartes

Un Draft **n'est pas un combat**. C'est une suite de choix entre plusieurs cartes ; les cartes choisies, ou certaines d'entre elles, sont **obtenues**.

### 7.1 Draft 1 — « Premiers choix »

- **Déblocage** : 25 espèces capturées.
- **Accès** : un *Ticket de Draft*.
  - On en gagne : 1 par jour au premier combat gagné, plus un en récompense de certains Objectifs.
  - On peut aussi acheter l'accès 800 pièces, une fois par jour.
- **Déroulé** :
  - 5 tours de 3 cartes ; on en choisit 1 par tour.
  - Les cartes proposées viennent des **rencontres classiques**, en édition Standard ou Régionale, avec une note de 50 à 68.
  - **Au moins 1 carte par tour** est une espèce que vous ne possédez pas.
- **Ce qu'on obtient** : **toutes les cartes choisies** (5). Une espèce déjà possédée donne un doublon, transférable en fragments.
- **Aide au choix** : chaque tour affiche la sélection en cours, avec une couverture de types et de familles de Playstyles. L'idée : apprendre à construire une équipe équilibrée.
- **Bonus de fin** : si les 5 cartes couvrent 4 familles de Playstyles ou 5 types différents, +1 ticket de Draft 1.
- **Relance** : 1 relance gratuite par Draft (remplace les 3 cartes d'un tour).

### 7.2 Draft 2 — « Épreuve des affinités »

- **Déblocage** : 10 Drafts 1 terminés et 100 espèces capturées.
- **Accès** : un *Ticket d'affinité*.
  - On en gagne : 1 par semaine (dans les missions d'événement), plus les paliers d'Objectifs avancés.
  - Prix alternatif : 50 fragments d'**une** espèce au choix. Les doublons deviennent utiles sans forcer à sacrifier un Pokémon apprécié.
- **Déroulé** :
  - 6 tours de 4 cartes. Les cartes viennent de la **Réserve B** et des éditions Saisonnière ou Alpha, avec une note de 62 à 76.
  - **Règle d'affinité** : chaque choix doit partager **un type OU une famille de Playstyle** avec le choix précédent. Les cartes incompatibles restent visibles, mais grisées.
  - Une **règle du jour** varie, par exemple « deux Playstyles Défensifs obligatoires », « aucun type en double » ou « note totale maximale 420 ».
- **Ce qu'on obtient** : on **garde 2 cartes** parmi les 6 choisies, au choix à la fin. Les 4 autres sont converties en fragments de leur espèce (5 chacune).
- **Bonus d'affinité** : si la chaîne est complète et la règle du jour respectée, un **7ᵉ tour** propose 3 cartes de niveau **Réserve A**, et on en garde 1.
- **Relance** : 1 par Draft.

### 7.3 Draft d'événement

Même mécanique que le Draft 2. Le réservoir de cartes, la règle et le ticket sont définis dans `data/events.json` (voir 9).

### 7.4 Le Draft actuel (combat)

Il sera **retiré**. Les sauvegardes qui ont un Draft en cours le clôturent proprement : les Pokémon draftés reprennent leurs vraies données, rien n'est perdu.

---

## 8. Réserves et recrutement

Le recrutement devient **déterministe** : des cartes visibles, avec un prix affiché. Il n'y a plus de tirage aléatoire payant. Le hasard ne reste que dans les Drafts, et il y est gratuit et visible.

### 8.1 Réserve A — « Vedettes »

- **3 cartes**, édition Prestige, Limitée ou Événement, avec une **note de référence** affichée.
- **Note de référence** : 70 à la première sélection, +1 par sélection, plafonnée à 85 pour cette version.
  - Les cartes déjà obtenues **gardent leur note**.
  - Ce qui progresse, c'est la référence des **nouvelles** sélections.
- **Rotation : hebdomadaire** (le lundi, avec l'événement), et non quotidienne.
  - Une rotation quotidienne ferait monter la référence de 30 points par mois. L'écart avec les cartes capturées deviendrait vite trop grand, et le joueur serait poussé à recruter plutôt qu'à combattre.
  - Une rotation hebdomadaire donne 4 sélections par mois et une progression lente.
- **Prix** : 15 000 pièces pour la vedette principale, 10 000 pour les deux autres. Ce sont des hypothèses, à valider par simulation : l'objectif est environ une vedette par semaine pour un joueur régulier.
- **Limite** : chaque vedette n'est obtenable qu'**une fois** par sélection.

### 8.2 Réserve B — « Sélection »

- **8 cartes**, renouvelées deux fois par semaine (lundi et jeudi), avec une note de 60 à 72.
- Éditions Régionale, Saisonnière ou Alpha, chacune avec un rôle lisible : un filtre par famille de Playstyle est affiché.
- **Prix** : 2 000 à 5 000 pièces selon la note, **ou** 40 fragments de la même espèce.

### 8.3 Rencontres classiques

Captures, Alphas, épidémies et récompenses de dresseurs **restent la base**. Une capture donne la carte Standard ; les recaptures donnent des fragments. Avec l'entraînement, le rang et les points, une carte Standard bien développée atteint une note de 75 à 90 et ne devient jamais obsolète.

### 8.4 Page Recrutement

Elle comprend :
- un en-tête qui explique le fonctionnement en 2 lignes ;
- les 3 vedettes en grand, avec la date de la prochaine sélection ;
- la Réserve B en grille ;
- un lien « Pourquoi recruter ? » vers l'aide.

---

## 9. Économie

| Ressource | Rôle unique | Gains principaux |
|---|---|---|
| **Pièces Chill** | rangs, recrutement, réinitialisation, accès au Draft 1 | combats sauvages, dresseurs, missions |
| **Fragments d'espèce** | rangs de cette espèce, Réserve B, accès au Draft 2 | recaptures, doublons, Drafts |
| **Tickets de Draft** (2 sortes) | entrée dans les Drafts | combats quotidiens, Objectifs, événements |
| **Super Bonbons** (existant) | accélérer l'entraînement | existant |

Pas d'autre monnaie. Il n'y a pas de fragment universel : il diluerait le lien entre un joueur et ses Pokémon. Les doublons ont trois usages : rangs, accès au Draft 2 et Réserve B.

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
- vedette de Réserve A liée.

**Configuration** : `data/events.json` est étendu avec `theme` (couleurs, motif), `missions.daily`, `missions.weekly`, `track` (paliers), `draft` (réservoir, règle, ticket) et `featured`. Ajouter un événement ne demande aucun code. Le fichier est vérifié par les tests.

---

## 11. Animations

| Moment | Étapes | Durée | Peut être passée |
|---|---|---|---|
| Révélation (Draft, Réserve) | carte de dos → retournement → halo → note → Playstyles qui apparaissent un par un | 1,6 s | oui (clic) |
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
3. **Draft 1** (25 espèces) : un ticket offert → 5 choix → révélation des 5 cartes.
4. **Événements** (10 espèces) : missions quotidiennes → points → paliers.
5. **Recrutement** (15 espèces) : on explique les Réserves, puis on présente la première vedette.
6. **Milieu de jeu** : rangs 3-4, Playstyles Or à l'entraînement 20, Draft 2.
7. **Fin de jeu** : rangs 5-6, Élite, Drafts d'affinité, chasse aux vedettes et optimisation des points.

**Écrans à produire** :
- Collection (grille, filtres) ;
- Fiche carte (onglets *Aperçu*, *Progression*, *Playstyles et caractéristiques*, *Exemplaires*) ;
- Recrutement ;
- Drafts (accueil, tour de choix, fin, révélation) ;
- Événement ;
- Objectifs ;
- éléments communs : révélation, montée de rang.

---

## 13. Ordre d'implémentation proposé (après validation)

1. Nouvelle carte (affichage seul, données existantes) et navigation par pages.
2. Note globale, points de spécialisation, entraînement lié au mode Entraînement. Migration : les rangs existants sont convertis en points, rien n'est perdu.
3. Playstyles v2 et caractéristiques (moteur + affichage + tests d'équilibre).
4. Retrait du Draft de combat ; Draft 1, puis Draft 2.
5. Réserves A et B ; retrait du recrutement aléatoire.
6. Page Événements v2 ; historique des opérations ; animations.

Je m'arrête à la fin de l'étape 4 (Drafts) pour vous demander si je continue. Je ferai un commit avant toute partie amis ou compétition.

---

## 14. Décisions à valider

1. Forme de carte : prisme, hexagonale ou asymétrique (maquettes).
2. Style des emblèmes de Playstyle : A, B ou C (maquettes).
3. 13 Playstyles et 10 caractéristiques tels que proposés (fusions et retraits).
4. Recrutement déterministe, sans tirage payant.
5. Réserve A hebdomadaire, référence 70 puis +1 par sélection.
6. Règles des Drafts 1 et 2, en particulier « on garde tout » pour le Draft 1 et « on garde 2 sur 6 » pour le Draft 2.
7. Retrait du Draft de combat actuel.
