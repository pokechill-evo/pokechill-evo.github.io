# Audit communautaire — Pokechill

**Sources réellement consultées** (via l'API publique GitHub, le 10/12/2026) : les 52 issues et pull requests du dépôt original (23 ouvertes, 29 fermées) avec tous leurs commentaires.
**Non consulté** : le serveur Discord officiel (mentionné dans la PR #33), qui n'est pas accessible sans compte. Aucune conclusion de ce document ne s'appuie sur Discord.

**Limite importante** : 52 éléments en 4 mois, souvent sans réaction d'autres joueurs. La fréquence d'un problème ne peut donc presque jamais être mesurée. Une demande isolée est traitée comme une demande isolée.

## Principes de design exprimés par le créateur (à respecter)

| Source | Décision du créateur | Conséquence pour la CE |
|---|---|---|
| PR #24 (afficher XP/PV en chiffres) | « le jeu cache volontairement les valeurs partout pour rester simple » | Pas d'affichage chiffré imposé. Les chiffres vont dans le **wiki**, pas dans le jeu |
| PR #19 (arrêter l'auto-refight sur un shiny) | « trop pratique, probablement pas » | Ne pas ajouter d'automatisation de confort de ce type |
| Issue #22 (anti-triche sur l'export) | « non » | Les sauvegardes restent du JSON lisible ; la CE valide la structure, sans chiffrement |
| PR #12 (regex) | « regex = mauvais » | Préférer du code explicite |
| Issue #5, PR #18 (traductions) | « très probable (pas maintenant) », PR mise en *wontfix* faute de temps | Traduction souhaitée mais reportée : candidate pour la CE |

## A. Bugs confirmés

| Problème | Source | Fréquence | Impact | Correction | Risque |
|---|---|---|---|---|---|
| Relances multiples du talent en entraînement à vitesse élevée | #40 (analyse détaillée du joueur) | 1 rapport, cause confirmée dans le code | Moyen : perte de la récompense voulue | **Faite** : un seul K.O. traité par apparition | Faible ; couvert par un test |
| « Fight Again » relance une zone dont la rotation est terminée | #34 | 1 rapport | Faible à moyen : farm involontaire / exploit | **Faite** : bouton masqué et auto-refight coupé hors rotation | Faible ; les combats en cours se terminent normalement |
| Bannière de mise à jour : recouvre l'UI ; recharger relance le combat et contourne l'expiration d'un événement | #30 (5 commentaires) | Plusieurs joueurs concernés | Moyen | Recouvrement : déjà traité par le créateur (animation qui escamote la bannière). Source de la vérification remplacée par `version.json` (fonctionne sur tout fork). L'exploit « recharger la page » reste ouvert (voir H) | Faible |
| Sprites Régidrago / Gholdengo shiny incorrects | PR #43 | — | Faible | À reprendre depuis la PR (droits sur les images à vérifier) | Nul |
| Shiny Lycanroc | PR #10 | — | — | Déjà corrigé dans 5.0 | — |

## B. Bugs probables à reproduire

| Problème | Source | Analyse | Proposition |
|---|---|---|---|
| Régidrago « traité comme un type Eau » en entraînement | #49 | **Probablement pas un bug** : l'entraînement choisit des adversaires *sûrs* (que le Pokémon touche bien et qui ne le touchent pas en retour). Pour un Dragon pur, seul le Dragon est faible au Dragon, et il frappe fort en retour : l'algorithme se rabat donc sur des types que le Dragon résiste (Feu en tête), ce qui donne l'impression d'un « Eau » | À expliquer dans le wiki ; ne changer que si la communauté le demande |
| « Soustraire 1 à la rotation sauvage » ne s'applique pas à la première zone | #46 | La première carte est le **Parc Animalier**, dont les Pokémon sont tirés au hasard à chaque rotation et ne sont pas mémorisés pour la rotation précédente. Corriger exigerait de stocker l'historique | Documenter ; correctif possible en format de sauvegarde 3 |
| Pokémon marqués « !unobtainable » mais en réalité obtenables (ou l'inverse : Mr. Mime de Galar, Flagadoss Méga…) | #44, PR #45 (vide) | Faussent le total du Pokédex | Générer automatiquement la liste « obtenable » depuis les zones/œufs (le wiki la calcule déjà en partie) |
| `hideGotPkmn` traité comme booléen | PR #41 | Le code 5.0 compare déjà avec `"true"` (chaîne) : semble corrigé en amont | Vérifier dans le navigateur |

## C. Équilibrage

| Sujet | Source | Remarque |
|---|---|---|
| Nerfs successifs (BP, Sulfura, Weird Room) | Historique des commits | Le créateur ajustait souvent ; aucun retour joueur public à exploiter |
| Signature de Carnivine vide | Audit technique (T8) | Choix d'équilibrage → à décider collectivement, pas de modification unilatérale |

## D. Fonctionnalités demandées

| Demande | Source | Popularité visible | Avis |
|---|---|---|---|
| Traduction (FR en tête) | #5, PR #18, PR #52 | **La plus soutenue** : plusieurs joueurs, un fork FR existe | Prioritaire pour la CE, à faire via un système qui ne casse pas les ids |
| Guide « comment équiper un objet » | #47, PR #48 | 1 + PR prête | Facile, utile aux nouveaux : wiki + tutoriel |
| Navigation par flèches entre Pokémon inspectés | #27 (+1 commentaire, swipe mobile) | 2 personnes | Confort cohérent avec le jeu |
| Filtre / tri par total d'IV, par niveau | PR #37, PR #29 | — | Cohérent ; PR #29 reformate tout le projet (Prettier) → à refuser sous cette forme |
| Défis (principaux + personnalisés) | PR #17 | — | Code présent mais **désactivé** dans 5.0 : le créateur ne l'a pas activé. À réévaluer, pas à activer d'office |
| Battle Frontier de Hoenn (7 installations) | PR #51 | — | Énorme ajout ; à évaluer comme module optionnel |
| Variantes dans la même famille (shiny via festivals Magicarpe) | PR #50 | — | Discussion ouverte sur le périmètre des « familles » |
| Import de sauvegarde depuis un Gist | PR #32 | 2 personnes | Implique des jetons GitHub côté client → risque de sécurité. Non prioritaire |
| PWA / hors-ligne | PR #35 (fermée par son auteur, « inutile ») | — | Non prioritaire |

## E. Ergonomie

- Équipement des objets tenus difficile à découvrir (#47).
- Bannière de mise à jour gênante (#30) — traité.
- Distinguer étoiles d'IV et étoiles de statistiques de base (#42 : un joueur a cru l'entraînement cassé) → à expliquer dans le guide du débutant.

## F. Performances

Aucun rapport public. L'audit a trouvé une boucle qui tourne à vide hors combat (T11, à confirmer en navigateur).

## G. Progression

Aucun rapport public structuré. Signal indirect : #42 et #47 montrent que les systèmes avancés (IV, objets tenus) ne sont pas assez expliqués.

## H. Suggestions controversées ou minoritaires

- Afficher les valeurs chiffrées en jeu (#24) — **refusé par le créateur**.
- Arrêt automatique sur shiny (#19) — **refusé par le créateur**.
- Anti-triche sur les exports (#22) — **refusé par le créateur**.
- Reformatage complet du code (PR #29) — rendrait toutes les PR en cours impossibles à fusionner.
- Corriger l'exploit « recharger la page » (#30) : demande légitime, mais toucher à la reprise de combat au chargement modifie la progression hors-ligne ; à concevoir avec soin, pas en correctif rapide.
