# <img class="px" src="/img/pkmn/sprite/incineroar.png" alt="" style="height:1.6em;vertical-align:middle"> Cartes et progression

!!! success "Confirmé — `scripts/evo/cards.js`, `scripts/evo/card-face.js`, tests `tests/evo.test.js`"

Chaque Pokémon possédé a une **carte de base** gratuite. Depuis la 7.9, le **Pokédex** et l'**équipe** montrent chaque Pokémon sous forme de carte ; un appui ouvre sa fiche habituelle (attaques, stats, talent), avec en plus sa carte et sa progression. Il n'y a plus de menu Cartes séparé. D'autres exemplaires viennent du [Draft](draft.md) et du [Marché](marche.md). Un Pokémon combat toujours avec sa carte **équipée**.

![Écran Cartes](img/cards.jpg){ .shot }

## Lire une carte

| Élément | Signification |
|---|---|
| **GEN** (en haut à gauche) | force actuelle du Pokémon : les étoiles de l'espèce, ses IV et son **niveau**. Elle vaut la moitié de sa valeur du niveau 100 au niveau 1, toute au niveau 100 : chaque niveau fait monter la carte. Les cartes du Draft, du marché et de la Galerie affichent leur GEN au niveau 100 (**N.100**). Au niveau 100, la GEN monte encore avec les IV (Génétique) : la fiche indique le max avec des IV parfaits |
| **GEN conseillée** | sur les boss et les failles : la GEN d'équipe à viser. Vert = prêt, orange = presque, rouge = trop faible pour l'instant. La GEN d'équipe (moyenne des 6) s'affiche dans l'écran Équipe |
| **Profil** (ATT, SPÉ, TANK, VIT, POLY) | le rôle que suggèrent ses stats |
| **Édition** (Classique, Hivernale…) | d'où vient la carte ; elle ne la rend pas « plus forte » |
| **Rail de Playstyles** | uniquement sur les cartes de Draft des réserves A et B |
| **Gemme** (en bas) | son palier de progression |

![Fiche d'une carte](img/card-detail.jpg){ .shot }

## Niveaux et paliers

Une carte monte du **niveau 0 au niveau 30**. Tous les 6 niveaux, elle passe un **palier** et sa gemme change :

| Palier | Gemme | Coût d'un niveau dans ce palier |
|---|---|---|
| 0 | <span class="gem g0"></span>sertissure vide | 1 Capsule d'Argent + 1 fragment |
| 1 | <span class="gem g1"></span>Émeraude | 3 capsules + 2 fragments |
| 2 | <span class="gem g2"></span>Saphir | 7 capsules + 4 fragments |
| 3 | <span class="gem g3"></span>Rubis | 17 capsules + 8 fragments |
| 4 | <span class="gem g4"></span>Diamant | 42 capsules + 17 fragments |
| 5 | <span class="gem g5"></span>Prisme | niveau maximum (30) |

Total du niveau 0 au niveau 30 : **420 Capsules d'Argent et 192 fragments**. Un fragment qui manque peut être payé **5 capsules** : un légendaire attrapé une seule fois peut donc quand même aller au niveau 30, mais c'est long.

- **Chaque niveau** : +0,5 % à **toutes les stats** de la carte (PV, Attaque, Défense, Atq. Spé., Déf. Spé., Vitesse). Niveau 30 = +15 % partout.
- **Chaque palier** : vous gagnez un **point de stats** à placer dans un **groupe**, qui gagne +3 % (sans plafond ; les IV, eux, s'entraînent dans Entraînement) :

| Groupe | Effet |
|---|---|
| Puissance | +3 % en Attaque et Atq. Spé. |
| Résistance | +3 % en Défense et Déf. Spé. |
| Vitalité | +3 % en PV |
| Vitesse | +3 % en Vitesse |

## Fragments

Chaque capture d'un Pokémon déjà possédé donne un **fragment**. Les fragments sont **partagés par famille d'évolution** : recapturer des Salamèche fait monter une carte Dracaufeu.

**En combat** : quand un Pokémon combat avec vous, il gagne parfois (environ 1 victoire sur 40) un fragment de sa famille, **5 maximum par jour** au total.

<img class="px" src="/img/pkmn/sprite/charmander.png" alt="" style="height:3rem"> → <img class="px" src="/img/pkmn/sprite/charizard.png" alt="" style="height:3.4rem">

## Transfert d'entraînement

Sur la fiche d'une carte (Cartes → carte), **Transférer un entraînement sur cette carte** liste les cartes déjà entraînées, de n'importe quel Pokémon.

- La carte d'origine **retombe au niveau 0**.
- La carte qui reçoit obtient la valeur de **80 % des niveaux** transférés, payée à ses propres prix. Une carte au niveau 0 reçoit donc 80 % des niveaux (30 → 24) ; une carte déjà entraînée en reçoit moins, car ses niveaux coûtent plus cher. Un transfert ne rapporte jamais plus que d'entraîner la carte directement.
- Coût : **3 Capsules d'Argent par niveau gagné**.
- Les **choix de stats sont réinitialisés** : la carte affiche ses points à répartir, à placer dans les groupes de stats de ton choix.
- La carte ne peut pas dépasser ce que le niveau de son Pokémon permet (niveau 3 par niveau de carte).

## Faire évoluer une carte

Une carte peut suivre son Pokémon vers une **évolution ou une Méga que tu possèdes déjà** : par exemple une carte Cizayox du Draft devient une carte Méga-Cizayox. Bouton **Faire évoluer la carte** sur la fiche de la carte, **100 capsules**.

C'est **la même carte** qui change de forme : elle garde ses IV, son niveau, ses points et ses Playstyles, et elle est équipée sur la nouvelle forme. Elle est déplacée, jamais copiée, et elle ne peut pas revenir en arrière. L'ancienne forme garde sa carte de base. La GEN est recalculée avec les stats de la nouvelle forme.

## Playstyles

Les cartes de Draft des réserves A et B portent un ou deux **Playstyles**, de niveau **Argent / Or / Élite**. Les valeurs ci-dessous sont dans cet ordre.

| Playstyle | Effet |
|---|---|
| Éclair | barre d'attaque 6 / 9 / 12 % plus rapide au-dessus de la moitié des PV ; Élite : la première barre part à moitié remplie |
| Prédateur | +8 / 12 / 16 % de dégâts contre un adversaire sous la moitié de ses PV ; Élite : +24 % sous le quart |
| Percuteur | capacités physiques +7 / 10 / 14 %, ignore 1 niveau de hausse de Défense (Élite : tous) |
| Rempart | −6 / 9 / 12 % de dégâts subis ; Élite : −18 % au-dessus des trois quarts des PV |
| Protecteur | depuis le banc, l'actif subit −5 / 8 / 11 % ; Élite : −15 % s'il partage un type |
| Endurant | fatigue −10 / 15 / 20 % ; Or et Élite : météo extrême −25 / 50 % |
| Stratège | après une entrée par changement, 2 / 2 / 3 attaques à +15 / 22 / 30 % |
| Opportuniste | +8 / 12 / 16 % contre un adversaire sous statut ; Élite : +20 % avec deux |
| Contrôleur | un effet aléatoire raté a une nouvelle chance de 15 / 25 / 35 % |
| Adaptable | −10 / 15 / 20 % de dégâts du type principal adverse ; Élite : ses deux types |
| Vengeur | +10 / 15 / 20 % par allié K.O., deux fois au plus |
| Amplificateur | depuis le banc, l'actif fait +4 / 6 / 8 % s'il partage un type ; Élite : +4 % à tout actif |
| Technicien | capacités de puissance 60 ou moins +20 / 30 / 40 % |

!!! note "Règles d'équilibre"
    Bonus plafonnés (×1,5 en dégâts infligés, −30 % en dégâts subis). Quand un talent fait la même chose (Technicien, Impitoyable, Multiécaille, Endurance, Sérénité), le talent l'emporte au lieu de s'additionner. Un seul Protecteur et un seul Amplificateur comptent. Rien dans l'Usine de Combat.

## Gérer les exemplaires

Pokédex → *Gérer les exemplaires* : sélection multiple, verrouillage, comparaison, transfert. Les cartes équipées, verrouillées et de base ne sont jamais transférées, et le transfert demande confirmation.

## Accessoires (garde-robe)

Les accessoires du jeu (chapeaux, lunettes, ballons, foulards…) se voient en combat, sur le Pokémon qui les porte (pas sur les cartes, pour ne pas les surcharger).

- Un accessoire obtenu va dans la **garde-robe** : tous vos Pokémon peuvent le porter.
- Pour habiller un Pokémon : ouvrez sa fiche, emplacement **Accessoire** sous la carte, choisissez-en un. Il est porté tout de suite, centré sur le Pokémon ; glissez-le pour le placer ailleurs.
- Où les trouver : la boutique (6 accessoires qui changent à chaque rotation d'événement, ceux déjà possédés n'y sont plus), les récompenses d'événement et le calendrier des cadeaux.
- Le panneau **Garde-robe** (boutique, catégorie Déco, ou éditeur d'accessoires) montre la collection : bord doré = rare, violet = spécial.
