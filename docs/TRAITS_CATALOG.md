# Pokechill — Catalogue des caractéristiques (proposition à valider)

> Statut : **proposition**. Rien n'est codé avant validation. Les accroches moteur (codes D, S, V, F, K, P, E, A, R, T, M, H, X) sont définies dans [`PLAYSTYLES_CATALOG.md`](PLAYSTYLES_CATALOG.md) §1.

## 1. Caractéristique ou Playstyle ?

| | **Playstyle** | **Caractéristique** |
|---|---|---|
| Ce que c'est | une **manière de combattre** (quand le Pokémon est fort) | une **aptitude technique** précise (avec quoi il est fort) |
| Déclencheur | une **situation de combat** : PV, banc, entrée, K.O., statut adverse | une **propriété de la capacité ou de l'action** : type, puissance, multi-coups, efficacité, statut infligé |
| Niveaux | **Argent / Or / Élite** | **aucun** : une seule valeur, fixe |
| Nombre par carte | 2 au maximum | **1 au maximum** (0 pour les cartes Prestige) |
| Visuel | emblème coloré par famille, avec un traitement métallique | **hexagone blanc sur fond sombre**, sans couleur ni métal |
| Effet typique | +8 à +40 % selon le niveau | +10 à +15 %, ou un petit changement de règle |

Exemple sur une même carte :
- le Playstyle **Prédateur** dit « Carchacrok achève les cibles affaiblies » ;
- la caractéristique **Chasseur de faiblesses** dit « ses capacités super efficaces frappent plus fort ».

L'un décrit *quand*, l'autre *comment*.

## 2. Tri des 16 concepts proposés

| Concept | Décision | Raison |
|---|---|---|
| Précision chirurgicale | ⛔ **retirée** | le moteur n'a **pas de précision** : toutes les capacités touchent |
| Expert des critiques | ⛔ **retirée** | le moteur n'a **pas de coups critiques** |
| Attaque fulgurante | **adaptée → Frappe rapide** | pas de priorité dans le moteur. L'idée « vitesse d'exécution » passe par le minuteur des capacités, qui existe |
| Brise-garde | **gardée, redéfinie** | sous sa forme physique, elle doublonnait Percuteur. Elle devient sa **version spéciale** (Déf. Spé.) |
| Percée élémentaire | **fusionnée dans Chasseur de faiblesses** | même effet (bonus super efficace) |
| Instinct protecteur | **retirée** | doublon de Protecteur |
| Meneur de jeu | **retirée** | doublon d'Amplificateur |
| Récupération | **adaptée** | le soin n'existe pas en combat (mécanique H). Elle agit sur la **fatigue**, qui existe |
| Maîtrise tactique | **renommée Maîtrise du terrain** | « tactique » était vague. L'effet porte sur la météo et le terrain, réels |
| Puissance élémentaire, Contre-attaque, Maître des altérations, Enchaînement, Dernier souffle, Chasseur de faiblesses, Volonté inébranlable | **gardées** | effets précis, branchés sur des mécaniques réelles |

**Résultat : 11 caractéristiques.**

## 3. Catalogue

### Puissance élémentaire
- **Effet** : capacités du **même type que le Pokémon** (bonus STAB) **+10 %**. Accroche D ✅.
- **Différence avec un Playstyle** : elle ne dépend d'aucune situation de combat, seulement du choix de capacités.
- **Attribution** : tous types. Plutôt pour les Pokémon à un seul type et à capacités de leur type.
- **Équilibrage** : **non cumulable avec le talent Adaptabilité** (on garde le plus fort).

### Chasseur de faiblesses *(absorbe Percée élémentaire)*
- **Effet** : capacités **super efficaces +12 %**. Accroche D ✅. Rappel : « super efficace » vaut ×1,5 dans ce moteur.
- **Attribution** : Pokémon à couverture de types large (Mew, Lucario, Lokhlass).
- **Équilibrage** : ×1,5 × 1,12 = ×1,68 contre une faiblesse simple, ce qui reste raisonnable. Le plafond global ×1,5 des effets Evo s'applique.

### Brise-garde *(redéfinie)*
- **Effet** : capacités **spéciales** : ignorent **1 niveau de hausse de Déf. Spé.** adverse. Accroche D ✅ (compensation de `wildBuffs.sdefup*`).
- **Différence avec Percuteur** : Percuteur est un Playstyle physique, avec niveaux et bonus de dégâts. Brise-garde est l'équivalent spécial, sans bonus de dégâts.
- **Attribution** : attaquants spéciaux (Alakazam, Ectoplasma, Gardevoir).
- **Équilibrage** : sans effet si l'adversaire ne se renforce pas. **Risque nul.**

### Frappe rapide *(adaptée d'Attaque fulgurante)*
- **Effet** : capacités **plus rapides que la normale** (minuteur inférieur aux 2 s par défaut : 18 capacités du jeu) **+15 %**. Accroche D ✅.
- **Attribution** : Pokémon qui apprennent ces capacités rapides (Insecte, Électrik, Combat).
- **Équilibrage** : **étroite**, car elle ne concerne que 18 capacités. Elle se combine naturellement avec Éclair, dont le plafond de vitesse de −20 % s'applique. À surveiller avec Technicien : beaucoup de capacités rapides sont aussi faibles.

### Contre-attaque
- **Effet** : après avoir **subi un coup super efficace**, sa **prochaine attaque +25 %**. Accroches S + D 🔧 (mémoriser l'événement entre les deux calculs).
- **Attribution** : Pokémon robustes à faiblesses connues (Tyranocif, Dracolosse).
- **Équilibrage** : une seule charge à la fois, sans cumul.

### Maître des altérations
- **Effet** : les statuts qu'il inflige durent **+1 tour**. Accroche T 🔧 (`moveBuff`, `affectedTurns`).
- **Différence avec Contrôleur** : Contrôleur fait réussir les statuts **plus souvent**, Maître des altérations les fait **durer plus longtemps**.
- **Attribution** : Poison, Spectre, Psy.
- **Équilibrage** : sur la paralysie et le sommeil, +1 tour pèse lourd. **Plafond** : la durée ne dépasse jamais 4 tours.

### Récupération *(adaptée)*
- **Effet** : après avoir **vaincu un adversaire**, la **fatigue est suspendue** pendant ses **3 prochaines attaques**. Accroches K + F ✅.
- **Pourquoi pas un soin** : le moteur ne soigne pas en combat. Créer un soin serait une mécanique nouvelle, à décider à part (Playstyles, §6 question 4).
- **Attribution** : Pokémon qui enchaînent les K.O. en zone sauvage.
- **Équilibrage** : utile surtout en exploration longue.

### Enchaînement
- **Effet** : capacités **multi-coups** : **25 %** de chance de faire **un coup de plus**. Accroche M 🔧 (`explore.js:2490`).
- **Attribution** : Pokémon à capacités multi-coups (Cizayox, Lokhlass, Mackogneur).
- **Équilibrage** : **non cumulable avec Multi-Coups** (*Skill Link*, qui donne déjà le maximum de coups) : la caractéristique ne s'applique pas.

### Maîtrise du terrain *(anciennement Maîtrise tactique)*
- **Effet** : **+10 %** de dégâts quand la **météo ou le terrain actifs** correspondent à son type (pluie pour Eau, soleil pour Feu, grêle pour Glace, tempête de sable pour Roche et Sol, etc.). Il est aussi **immunisé** contre les dégâts de cette météo. Accroche D ✅ et lignes météo 🔧.
- **Attribution** : Pokémon d'équipes « météo ».
- **Équilibrage** : se recoupe avec les talents Glissade, Force Soleil, etc. **Non cumulable** avec un talent qui donne déjà un bonus pour la même météo.

### Dernier souffle
- **Effet** : sous **25 % de PV**, **+15 %** de dégâts. Accroche P ✅ (même lecture des PV que le seuil de 50 %).
- **Différence avec Prédateur** : Prédateur regarde **les PV de la cible**, Dernier souffle **ses propres PV**.
- **Attribution** : attaquants fragiles.
- **Équilibrage** : fenêtre courte, **risque faible**.

### Volonté inébranlable
- **Effet** : les statuts **subis** durent **−1 tour** (minimum 1). Accroche T 🔧.
- **Attribution** : Pokémon défensifs, Combat, Normal.
- **Équilibrage** : **non cumulable avec l'Herbe Mental** ni avec l'Amulette Pure portées, qui réduisent déjà ces durées (on garde le plus fort).

## 4. Règles communes

- **Une caractéristique au maximum** par carte. Les cartes Prestige n'en ont pas, en contrepartie de leurs deux Playstyles.
- **Plafond commun avec les Playstyles** : ×1,5 en dégâts infligés et 30 % de réduction des dégâts subis, toutes sources Evo confondues.
- **Attribution par espèce** : une carte ne tire sa caractéristique que dans une liste compatible avec son espèce. Par exemple, pas d'Enchaînement sans capacité multi-coups dans son jeu de capacités.
- **Ce qui demande de modifier le moteur** (🔧) : Contre-attaque, Maître des altérations, Enchaînement, Volonté inébranlable et la partie météo de Maîtrise du terrain. Ce sont de petites modifications localisées, chacune avec son test.
