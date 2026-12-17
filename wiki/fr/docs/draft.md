# <img class="px" src="/img/items/ticket.png" alt="" style="height:1.4em;vertical-align:middle"> Draft

!!! success "Confirmé — `scripts/evo/edraft.js`, simulation `tools/draft-sim.js`"

**1 tirage = 1 carte au hasard.** Un tirage coûte **1 ticket de Draft** (100 cristaux) <img class="ico" src="/img/items/iceGem.png" alt="">. Les cristaux se gagnent en jouant, jamais avec de l'argent réel.

![Écran Draft](img/draft.jpg){ .shot }

## Les trois réserves

| Réserve | Contenu | Chance de base | Taux réel avec garanties | Playstyles |
|---|---|---|---|---|
| <span class="tag a">A</span> Vedettes | 3 vedettes, les meilleures GEN | 3 % | ≈ 4,9 % | oui |
| <span class="tag b">B</span> | une douzaine de cartes solides | 22 % | ≈ 28,2 % | oui |
| <span class="tag c">C</span> | le reste du Draft | 75 % | ≈ 66,9 % | non |

Chaque carte de Draft a **ses propres IV** (meilleurs en réserve B qu'en C), utilisés en combat quand elle est équipée. Une espèce jamais capturée est ajoutée à votre collection.

## Garanties

- **Réserve A garantie** au plus tard au 40e tirage sans vedette (l'une des 3).
- **Dans une Réserve**, la carte la plus forte (GEN) est **2 fois plus rare** que la plus faible ; les autres sont entre les deux.
- **Réserve B ou mieux** au plus tard au 5e tirage.
- Les compteurs sont visibles et **gardés d'un Draft à l'autre**.

## Gagner des cristaux

| Source | Cristaux |
|---|---|
| Zones sauvages | 1 toutes les 20 victoires, 20 par jour au plus (le temps hors ligne compte) |
| Boss d'événement | 25 à la première victoire du jour, 5 ensuite |
| Épreuve de la semaine | 50 par combat gagné (Bronze, Argent, Or) : 150 par semaine |
| Objectifs d'événement | selon l'événement |

## Doublons

Une carte de même espèce et même édition déjà possédée devient des **fragments** : 40 (A), 15 (B) ou 5 (C).

## Échange d'événement

5 cartes de Réserve B de l'événement tirées au Draft (pas verrouillées, pas achetées au Marché) s'échangent contre 1 carte de Réserve A de la semaine ouverte, tirée comme au Draft. Les cartes non équipées partent en premier, puis les plus faibles, après confirmation ; une carte équipée prise laisse la carte de base à sa place. 2 échanges par événement. Une carte A s'obtient en ~20 tirages, 5 cartes B en ~18 : l'échange est équitable, sans dépasser le Draft.

## Ce qui est garanti techniquement

- Le tirage est **enregistré avant la révélation** : fermer le jeu au mauvais moment ne fait rien perdre, la révélation revient au chargement.
- Un double clic ne tire pas deux fois.
- **Historique** des 100 derniers tirages, **probabilités** affichées carte par carte.

!!! tip "Nouveau en 7.13"
    Les Drafts d'un même événement restent ouverts en même temps (onglets Semaine 1, Semaine 2) ; depuis la 7.17, la semaine 1 ferme 2 jours avant la fin de l'événement. Un tirage prend un **ticket de Draft** (100 cristaux, achat par 1 ou 10) ; sans ticket, il l'achète directement. Les probabilités et les gains sont derrière le petit « i ».
