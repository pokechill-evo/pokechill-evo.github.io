# Pokechill — Catalogue des Playstyles

> Statut : **codé au lot 3** (`scripts/evo/playstyles.js`, branche `evo/lot3-playstyles`), valeurs de ce catalogue telles quelles. Mesure en combat réel : section 7.
> Décisions du 11/12 : seules les cartes de Draft des Réserves A et B ont un Playstyle (cartes capturées, anciennes cartes et Réserve C : aucun) ; le niveau est fixé sur la carte (ni le rang ni l'entraînement ne le changent) ; **les rôles Gardien et Tacticien sont retirés** (Protecteur et Amplificateur les remplacent).
> Les caractéristiques ont leur propre catalogue : [`TRAITS_CATALOG.md`](TRAITS_CATALOG.md).

**Un Playstyle est une manière de combattre.** Il dit *quand* un Pokémon est dangereux ou solide : au début d'une rencontre, contre une cible affaiblie, depuis le banc, après la chute d'un allié… Il change les décisions du joueur : qui mettre en tête, qui garder sur le banc, contre quelle zone l'emmener.

---

## 1. Ce que le moteur permet réellement

Le combat de Pokechill est **automatique et en temps réel**. Le Pokémon actif remplit une barre d'attaque, dont la durée dépend de la capacité et de la vitesse, puis frappe. L'adversaire fait de même.

J'ai lu le moteur (`scripts/explore.js`, `scripts/teams.js`, `scripts/moveDictionary.js`). Voici les accroches disponibles, avec leur état :

| Code | Accroche | État | Où |
|---|---|---|---|
| D | **Multiplicateur de dégâts infligés**, selon la capacité (catégorie physique/spéciale, type, puissance, effet secondaire, multi-coups) et la cible (PV restants, statuts, types) | ✅ existe | `ceBondMult("damageDealt")`, `explore.js:3028` |
| S | **Multiplicateur de dégâts subis**, selon la capacité adverse | ✅ existe | `ceBondMult("damageTaken")`, `explore.js:3495` et `:3913` |
| V | **Vitesse de la barre d'attaque** | ✅ existe | `ceBondMult("speed")`, `explore.js:2416` |
| F | **Fatigue** (dégâts réguliers au Pokémon actif) | ✅ existe | `ceBondMult("fatigue")`, `explore.js:3131` |
| K | **Adversaire vaincu** | ✅ existe | `evoOnWildFaint` |
| P | **Seuil de 50 % de PV** du Pokémon actif | ✅ existe | `below50hp`, `explore.js:2755` |
| E | **Entrée en combat** après un changement (manuel, par K.O. ou par Demi-Tour / Change Éclair / Relais) | 🔧 la fonction existe (`switchMember`, `teams.js:611`), il faut **une ligne d'appel** | |
| A | **Allié mis K.O.** | 🔧 petite modification : détecter le K.O. du joueur | |
| R | **Relancer un effet secondaire** (comme le talent Sérénité) | 🔧 petite modification dans le bloc des effets, `explore.js:3091` | |
| T | **Durée des statuts** (nombre de tours dans `moveBuff`) | 🔧 petite modification, `explore.js:7945` | |
| M | **Nombre de coups** des capacités multi-coups | 🔧 petite modification, `explore.js:2490` | |
| H | **Soigner, ou survivre à 1 PV** | ⛔ **n'existe pas** : aucune capacité ne soigne en combat | à créer |
| X | **Achever** une cible (K.O. direct) | ⛔ **n'existe pas** | à créer |
| — | Coups critiques, précision, esquive, priorité | ⛔ **n'existent pas** | |

**Règle de ce catalogue** : chaque effet utilise ✅ ou 🔧, sans inventer de statistique. Les effets ⛔ sont signalés et évités.

**Valeurs du moteur à connaître** :
- « super efficace » vaut **×1,5** (×2,25 en double), et non ×2 ;
- le talent **Technicien** du jeu vaut déjà ×1,5 sur les capacités de puissance 60 ou moins ;
- **Impitoyable** (*Merciless*) renforce déjà les dégâts contre une cible sous statut ;
- **Multiécaille** divise déjà par deux les dégâts subis au-dessus de 50 % de PV.

Ces talents servent de repère pour éviter les cumuls (section 4).

---

## 2. Tri des 14 concepts proposés

| Concept | Décision | Raison |
|---|---|---|
| Éclair | **gardé** | accroche V, rôle clair (tempo) |
| Prédateur | **gardé, absorbe Finisseur** | même déclencheur (cible affaiblie) |
| Finisseur | **fusionné dans Prédateur** | doublon. Son « achèvement » demanderait la mécanique X : l'Élite de Prédateur obtient à la place un bonus plus fort sous 25 % |
| Percuteur | **gardé** | dégâts physiques et capacité à percer les hausses de Défense adverses |
| Rempart | **gardé** | il encaisse pour lui-même, quand il est actif |
| Protecteur | **gardé** | il protège l'équipe **depuis le banc** (remplace l'actuel rôle Gardien) |
| Endurant | **gardé, redéfini** | « combat prolongé » était vague. Il agit désormais sur la fatigue et les dégâts de météo, des mécaniques réelles |
| Stratège | **gardé, recentré** | il exploite **l'entrée en combat**. Sa partie « bonus depuis le banc » faisait doublon avec Amplificateur : elle est retirée |
| Opportuniste | **gardé** | il **exploite** les statuts de la cible |
| Contrôleur | **gardé** | il **applique** les statuts plus souvent (Opportuniste les exploite) |
| Adaptable | **gardé, précisé** | « s'adapte » était vague. Il **résiste au type de l'adversaire** à son entrée |
| Vengeur | **gardé** | déclencheur original (allié K.O.), qui change l'ordre d'équipe |
| Amplificateur | **gardé** | soutien **depuis le banc**, aux coéquipiers qui partagent un type |
| Technicien | **gardé, avec une règle de non-cumul** | très lisible, mais doublon partiel avec le talent Technicien (section 4) |

**Résultat : 13 Playstyles.** Je n'en ajoute pas de nouveau. Les déclencheurs réels du moteur (tempo, PV, statut, banc, entrée, K.O., type, fatigue) sont tous couverts. Un 14ᵉ serait un bonus de statistique déguisé.

---

## 3. Familles, niveaux et présentation

| Famille | Couleur | Playstyles |
|---|---|---|
| **Offensif** | rouge `#e5533d` | Éclair, Prédateur, Percuteur |
| **Défensif** | bleu `#3f8fe0` | Rempart, Protecteur, Endurant |
| **Tactique** | violet `#9b59d9` | Stratège, Opportuniste, Contrôleur, Adaptable |
| **Soutien** | vert `#3fbf7f` | Vengeur, Amplificateur, Technicien |

- **Niveaux** : **Argent** (niveau 1, effet de base), **Or** (niveau 2), **Élite** (niveau 3).
- **Rareté** : le niveau est une **propriété de la carte**, distincte de la note, du rang et de l'entraînement. Toutes les cartes n'ont pas un Playstyle argent, or ou élite (voir la question 1 de la section 6).
- **Emblème** : chaque Playstyle a un symbole original, un nom lisible et un traitement métallique selon son niveau. Voir les maquettes `docs/design/direction-visuelle.html`.

---

## 4. Règles d'équilibre communes

1. **Deux Playstyles au maximum** par carte, et jamais deux de la même famille.
2. **Plafond de cumul** : le produit de tous les bonus de Playstyles **et** de caractéristiques est limité à **×1,5 en dégâts infligés** par attaque, et à **×0,7 en dégâts subis** (30 % de réduction au plus).
3. **Non-cumul avec les talents équivalents** : on garde le plus fort des deux, jamais le produit.

   | Playstyle | Talent équivalent |
   |---|---|
   | Technicien | Technicien (×1,5) |
   | Opportuniste | Impitoyable |
   | Rempart | Multiécaille (au-dessus de 50 % de PV) |
4. **Combats spéciaux** : dans la Battle Factory, les Playstyles sont désactivés, comme les autres effets Evo aujourd'hui.
5. **Combinaisons à surveiller** : Prédateur + Opportuniste, Éclair + Technicien, Rempart + Protecteur (section 6, question 3).
6. **Garde-fou automatique** (test existant, à étendre) : aucune carte développée au maximum ne dépasse **×2** de dégâts par rapport à une carte neuve.

---

## 5. Catalogue

Notation : **Argent → Or → Élite**. « Accroche » renvoie aux codes de la section 1.

### Éclair — *frapper avant que l'adversaire ne s'installe*

| | |
|---|---|
| Emblème | éclair stylisé, rouge (Offensif) |
| Rôle | Offensif · tempo |
| Effet | sa barre d'attaque se remplit plus vite tant qu'il est en forme |
| Condition | Pokémon actif à **plus de 50 % de PV** (accroche P + V) |
| Argent | barre **−6 %** de durée |
| Or | barre **−9 %** |
| Élite | barre **−12 %**, et à l'entrée en combat la **première barre part à moitié remplie** (accroche E) |
| Compatibilité | Pokémon à forte Vitesse et à capacités rapides : Électrik, Vol, Pokémon fragiles (Alakazam, Élekable, Arcanin) |
| Équilibrage | tout se perd sous 50 % de PV : Éclair ouvre le combat mais ne le tient pas. **Risque** : avec des capacités à minuteur court et Technicien, la cadence devient très élevée. Le plafond ×1,5 ne limite pas la vitesse, donc **plafond propre : −20 % de durée de barre toutes sources Evo confondues** |

### Prédateur — *achever ce qui est affaibli* (absorbe Finisseur)

| | |
|---|---|
| Emblème | trois griffes, rouge |
| Rôle | Offensif · fin de combat |
| Effet | inflige plus de dégâts à une cible affaiblie |
| Condition | **PV adverses sous 50 %** (accroche D) |
| Argent | **+8 %** de dégâts |
| Or | **+12 %** |
| Élite | **+16 %**, porté à **+24 % sous 25 %** de PV adverses (l'idée de « Finisseur », sans mécanique d'achèvement) |
| Compatibilité | attaquants puissants à capacités lentes : Dragon, Combat, Ténèbres (Carchacrok, Tyranocif, Dracolosse) |
| Équilibrage | inutile tant que la cible est au-dessus de 50 % : il faut un autre Pokémon pour « ouvrir ». **Risque** : avec Opportuniste, contre une cible affaiblie et sous statut, le cumul monte vite. Le plafond ×1,5 s'applique, et le duo Élite + Élite est **interdit** sur une même carte |

### Percuteur — *forcer les défenses*

| | |
|---|---|
| Emblème | impact étoilé, rouge |
| Rôle | Offensif · anti-défense |
| Effet | capacités physiques plus fortes, et il perce les hausses de Défense adverses |
| Condition | capacité **physique** (accroche D) |
| Argent | **+7 %**, ignore **1** niveau de hausse de Défense |
| Or | **+10 %**, ignore 1 niveau |
| Élite | **+14 %**, ignore **tous** les niveaux de hausse de Défense |
| Compatibilité | attaquants physiques : Combat, Roche, Acier (Mackogneur, Lucario, Cizayox) |
| Équilibrage | sans effet sur les capacités spéciales. Ignorer les hausses se fait en compensant le multiplicateur de `wildBuffs.defup*` : aucune nouvelle mécanique. **Risque faible** : l'effet est utile surtout contre les dresseurs qui se renforcent |

### Rempart — *tenir la ligne*

| | |
|---|---|
| Emblème | bouclier crénelé, bleu (Défensif) |
| Rôle | Défensif · encaisseur actif |
| Effet | subit moins de dégâts quand il est en combat |
| Condition | toujours, **quand il est actif** (accroche S) |
| Argent | **−6 %** de dégâts subis |
| Or | **−9 %** |
| Élite | **−12 %**, porté à **−18 % au-dessus de 75 %** de PV |
| Compatibilité | Pokémon à forte Défense ou Déf. Spé. : Acier, Roche, Normal massifs (Ronflex, Métalosse, Lokhlass) |
| Équilibrage | l'ancienne version Élite (« ne peut pas être mis K.O. en un coup ») demandait la mécanique H : elle est remplacée. **Non cumulable avec Multiécaille** (on garde le plus fort). Plafond global de réduction : 30 % |

### Protecteur — *veiller sur l'équipe depuis le banc*

| | |
|---|---|
| Emblème | bouclier et silhouette, bleu |
| Rôle | Défensif · soutien de banc |
| Effet | le Pokémon actif de l'équipe subit moins de dégâts |
| Condition | le Protecteur est **sur le banc**, en vie (accroche S). Il remplace l'actuel rôle Gardien |
| Argent | **−5 %** de dégâts subis par l'actif |
| Or | **−8 %** |
| Élite | **−11 %**, et **−15 %** si l'actif partage un type avec lui |
| Compatibilité | Pokémon défensifs qu'on ne veut pas forcément exposer : Fée, Psy, Normal (Leveinard, Togekiss, Gardevoir) |
| Équilibrage | **un seul Protecteur compte** par équipe (le meilleur). Sinon, empiler 5 Protecteurs rendrait l'actif presque intouchable. Avec Rempart sur l'actif, le plafond de 30 % s'applique |

### Endurant — *durer dans les longs combats*

| | |
|---|---|
| Emblème | sablier, bleu |
| Rôle | Défensif · usure |
| Effet | souffre moins de la fatigue et des dégâts de météo |
| Condition | Pokémon actif (accroche F). Pour la météo, petite modification 🔧 des lignes `explore.js:2981-2986` |
| Argent | fatigue **−10 %** |
| Or | fatigue **−15 %**, dégâts de météo **−25 %** |
| Élite | fatigue **−20 %**, dégâts de météo **−50 %** |
| Compatibilité | Pokémon à beaucoup de PV ou sans grosse attaque : Eau, Plante, Normal (Ronflex, Lokhlass, Mammochon) |
| Équilibrage | il ne donne **aucun dégât**. Sa valeur se voit dans les donjons longs et sous les météos hostiles. **Non cumulable avec Endurance** (*Stamina*, qui divise déjà la fatigue par 2 : on garde le plus fort). **Risque faible** |

### Stratège — *bien entrer en combat*

| | |
|---|---|
| Emblème | cavalier d'échecs, violet (Tactique) |
| Rôle | Tactique · entrée |
| Effet | frappe plus fort juste après être entré en combat |
| Condition | **entrée en combat** par changement manuel, K.O. d'un allié ou capacité de relais (accroche E 🔧) |
| Argent | ses **2** premières attaques font **+15 %** |
| Or | ses **2** premières attaques font **+22 %** |
| Élite | ses **3** premières attaques font **+30 %** |
| Compatibilité | Pokémon à capacités de relais ou qu'on fait tourner : Insecte, Électrik, Vol (Cizayox avec Demi-Tour, Élekable avec Change Éclair) |
| Équilibrage | le premier Pokémon d'une rencontre n'est pas « entré par changement » : le bonus ne s'applique pas au début du combat. **Risque** : des changements manuels incessants. **Délai de 10 s** entre deux activations |

### Opportuniste — *exploiter la faiblesse*

| | |
|---|---|
| Emblème | œil, violet |
| Rôle | Tactique · exploitation |
| Effet | plus de dégâts contre une cible sous statut |
| Condition | la cible a un **statut** : brûlure, poison, paralysie, sommeil, gel ou confusion (accroche D, lecture de `wildBuffs`) |
| Argent | **+8 %** |
| Or | **+12 %** |
| Élite | **+16 %**, et **+20 %** si la cible a **deux** statuts |
| Compatibilité | Pokémon dont l'équipe ou les capacités infligent des statuts : Poison, Spectre, Ténèbres (Ectoplasma, Dimoret) |
| Équilibrage | il dépend d'un coéquipier ou d'une capacité à effet. **Non cumulable avec Impitoyable**. Le duo Élite avec Prédateur Élite est interdit |

### Contrôleur — *imposer les statuts*

| | |
|---|---|
| Emblème | spirale, violet |
| Rôle | Tactique · application |
| Effet | ses effets secondaires aléatoires se déclenchent plus souvent |
| Condition | capacité à effet **aléatoire**. Repérées automatiquement : 88 des 241 capacités à effet du jeu ont un tirage `rng(…)`. Les effets garantis ne sont **pas** concernés (accroche R 🔧) |
| Argent | si l'effet ne s'est pas déclenché, **nouvelle chance de 15 %** |
| Or | nouvelle chance de **25 %** |
| Élite | nouvelle chance de **35 %** |
| Compatibilité | Poison, Spectre, Électrik, Glace (Ectoplasma, Raichu, Lokhlass) |
| Équilibrage | même principe que le talent Sérénité : on relance la fonction d'effet. **Restriction indispensable** aux effets aléatoires, sinon les baisses de stats garanties s'appliqueraient deux fois. **Non cumulable avec Sérénité** |

### Adaptable — *résister à l'adversaire du moment*

| | |
|---|---|
| Emblème | flèches circulaires, violet |
| Rôle | Tactique · défense ciblée |
| Effet | à son entrée, il réduit les dégâts des capacités du **type principal** de l'adversaire |
| Condition | **entrée en combat** ou nouvel adversaire (accroches E + S) |
| Argent | **−10 %** contre ce type |
| Or | **−15 %** |
| Élite | **−20 %**, et l'effet couvre aussi le **second type** adverse |
| Compatibilité | Pokémon polyvalents, sans faiblesse marquée : Normal, Eau, Dragon (Évoli, Lokhlass, Dracolosse) |
| Équilibrage | très bon contre les adversaires à un seul type d'attaque, moins contre les attaquants variés. Plafond de réduction de 30 % |

### Vengeur — *répondre à la chute d'un allié*

| | |
|---|---|
| Emblème | flamme, vert (Soutien) |
| Rôle | Soutien · retour |
| Effet | chaque allié mis K.O. dans la rencontre renforce ses dégâts |
| Condition | **allié K.O.** (accroche A 🔧). Le bonus vaut pour le reste de la rencontre |
| Argent | **+10 %** par allié K.O., **2 fois** au maximum |
| Or | **+15 %** par allié, 2 fois |
| Élite | **+20 %** par allié, 2 fois |
| Compatibilité | Pokémon placés en fin d'équipe : Combat, Ténèbres, Feu (Mackogneur, Arcanin, Dimoret) |
| Équilibrage | il récompense une équipe qui perd des membres : utile en donjon et contre les dresseurs, nul en zone sauvage facile. Le plafond ×1,5 limite le cumul à 2. **Risque faible** |

### Amplificateur — *renforcer depuis le banc*

| | |
|---|---|
| Emblème | deux anneaux liés (même type), vert |
| Rôle | Soutien · banc offensif |
| Effet | le Pokémon actif inflige plus de dégâts s'il partage un type avec l'Amplificateur |
| Condition | l'Amplificateur est **sur le banc** (accroche D) |
| Argent | **+4 %** |
| Or | **+6 %** |
| Élite | **+8 %**, et **+4 %** à tout actif, même sans type commun |
| Compatibilité | Pokémon de soutien d'équipes monotypes : tous les types |
| Équilibrage | **un seul Amplificateur compte** (le meilleur), comme Protecteur. Il encourage les équipes construites autour d'un type, ce qui est déjà le cœur du système Liens d'équipe de la CE |

### Technicien — *rendre redoutables les petites capacités*

| | |
|---|---|
| Emblème | engrenage, vert |
| Rôle | Soutien · technique |
| Effet | capacités de faible puissance renforcées |
| Condition | capacité de **puissance 60 ou moins** (accroche D) |
| Argent | **+20 %** |
| Or | **+30 %** |
| Élite | **+40 %** |
| Compatibilité | Pokémon dont les capacités sont surtout faibles ou multi-coups : Insecte, Normal (Cizayox, Évoli) |
| Équilibrage | **non cumulable avec le talent Technicien** (×1,5 : on garde le plus fort). Sinon ×1,5 × 1,4 = ×2,1. Un Pokémon qui a déjà ce talent tire donc peu de profit de ce Playstyle : il ne lui sera pas attribué naturellement |

---

## 6. Questions à trancher

1. **Que veut dire « aucun niveau spécial » ?**
   - Lecture A : la plupart des cartes (Standard) **n'ont pas de Playstyle**. Les Playstyles sont rares.
   - Lecture B : chaque espèce garde un **Playstyle naturel sans niveau**, avec un emblème mat et l'effet Argent réduit d'un tiers. Les niveaux Argent, Or et Élite sont rares.

   Les maquettes montrent la lecture B. C'est celle qui garde une identité à chaque Pokémon.
2. **Conflit avec la progression définie.** Le document v8 (§4.3) dit que l'entraînement 10, 20 et 30 fait monter le niveau du Playstyle. Vous demandez maintenant que le niveau soit **distinct de l'entraînement**. Je n'ai **pas** modifié la règle 4.3, car vous avez demandé de ne pas toucher à la progression. Faut-il :
   - retirer ce lien, le niveau ne venant alors que de l'édition de la carte ;
   - ou le garder ?
3. **Combinaisons à surveiller**, à valider ou interdire :
   - Prédateur + Opportuniste au niveau Élite (proposé : interdit) ;
   - Éclair + Technicien (proposé : plafond de vitesse de −20 %) ;
   - Rempart actif + Protecteur sur le banc (proposé : plafond de réduction de 30 %).
4. **Mécaniques absentes du moteur** (soin, achèvement, critiques, précision, priorité) : je ne les utilise pas. Si vous en voulez une, il faut l'ajouter au moteur en tant que tel, avec ses tests. Ce serait un chantier séparé.

---

## 7. Mesure en combat réel (11/12, lot 3)

Outil : `SEED=n PS=nom:niveau,... node tools/measure-gains.js 20 activeVolcano` (vrai moteur, 20 minutes de jeu, équipe de la sauvegarde de test niveau 93-100, **les 6 Pokémon équipés** de la même carte : c'est le pire cas). Victoires par heure, 3 tirages du hasard :

| Équipe | Tirage 1 | Tirage 2 | Tirage 3 | Moyenne | Écart |
|---|---|---|---|---|---|
| Sans Playstyle | 826 | 941 | 589 | 785 | — |
| Prédateur Élite + Technicien Élite | 1021 | 1007 | 851 | 960 | +22 % |
| Éclair Élite + Vengeur Élite | 1144 | 1208 | 875 | 1076 | +37 % |
| Rempart Élite + Adaptable Élite | 781 | 732 | 723 | 745 | −5 % |

Lecture :
- Le hasard d'une partie pèse lourd (589 à 941 sans Playstyle) : ces chiffres donnent un ordre de grandeur, pas une précision au pour cent.
- Le maximum offensif (6 cartes Élite) reste sous le garde-fou de la section 4 (×2), mais **Éclair + Vengeur est le duo le plus fort**, comme le catalogue l'annonçait.
- Les Playstyles défensifs n'accélèrent pas une zone que l'équipe domine déjà : ils servent dans les combats où elle tombe (donjons, boss). L'écart de −5 % est dans le bruit de mesure.
- Pas encore mesuré : donjons, boss d'événement, équipes de début de partie.
