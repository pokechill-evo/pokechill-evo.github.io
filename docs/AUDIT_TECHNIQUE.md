# Audit technique — Pokechill 5.0 (base de la Community Edition)

Base auditée : `play-pokechill/play-pokechill.github.io`, commit `31fa1c9` (19/03/2026, « zcrystal team restriction »).
Méthode : lecture du code et exécution réelle du jeu (navigateur + chargement headless avec jsdom, `tools/harness.js`).
Chaque constat ci-dessous est marqué **[code]** (lu dans le code), **[testé]** (reproduit ou vérifié par exécution) ou **[à confirmer]**.

## 1. Architecture

| Élément | Taille | Rôle |
|---|---|---|
| `index.html` | 1 738 lignes | Tout le squelette UI (menus, tooltips, réglages) + ordre de chargement des scripts |
| `styles.css` | 6 866 lignes | Style unique, thèmes (`default`, `dark`, `verdant`…) |
| `scripts/moveDictionary.js` | 5 465 l. | `ability` (195) et `move` (416) |
| `scripts/itemDictionary.js` | 2 202 l. | `item` (503) |
| `scripts/pkmnDictionary.js` | 20 245 l. | `pkmn` (1 376 espèces/formes) |
| `scripts/areasDictionary.js` | 6 424 l. | `field` (42 effets de terrain), `areas` (311 zones) |
| `scripts/explore.js` | 10 590 l. | Moteur : combat, boucle de jeu, rotations, Pokédex, génétique, entraînement, frontière, événements, init |
| `scripts/teams.js`, `shop.js`, `tooltip.js`, `dictionarySearch.js`, `decor.js` | 1–2 k l. chacun | Équipes, boutique/curry, infobulles, recherche (Fuse.js), décorations |
| `scripts/save.js` | 335 l. | Sauvegarde `localStorage`, import/export |
| `scripts/PR/*` | — | Contributions communautaires fusionnées (auto-team, moveset, duplication d'équipe, update check). `challenges*.js` est présent mais **désactivé** dans `index.html` |
| `HackTimer.js` (MIT), `fuse.js` (Apache-2.0) | — | Seules dépendances tierces, embarquées |

**Aucun build, aucun framework, aucun module** : scripts classiques partageant le scope global, chargés dans un ordre strict (dictionnaires → PR → script → teams → explore → … → save). Les dictionnaires se référencent entre eux à l'évaluation (`pkmn.x.signature = move.y`), donc **l'ordre de chargement est une dépendance forte**.

## 2. Systèmes principaux (implémentation réelle)

- **Boucle de jeu** [code] : deux boucles `requestAnimationFrame`. `gameLoop` (pas fixe 1/60 s, accumulateur plafonné à 250 ms) exécute `exploreCombatPlayer()`/`exploreCombatWild()`. `loop` mesure le temps réel écoulé via `saved.lastFrameRecorded` et l'ajoute à `afkSeconds` quand l'écart dépasse 0,1 s.
- **Progression hors-ligne** [code+testé] : comme `saved.lastFrameRecorded` est sauvegardé, au rechargement l'écart depuis la dernière sauvegarde devient `afkSeconds`, que `gameLoop` « rattrape » en simulant jusqu'à 5 000 pas par frame. C'est le mécanisme « chill » central : **à préserver**.
- **Combat** [code] : temps réel par barres de progression ; dégâts × efficacité de type (`typeEffectiveness`, ×1,5 / ×0,5 / 0, immunités → 0,5 dans la Tour/entraînement ou champ *No Mercy*, champ *Reverse*), talents via `testAbility`, objets tenus via `team[slot].item`, météo, statuts (brûlure/poison = dégâts sur la durée).
- **Rotations** [code] : `getSeed()` dérive tout de l'horloge UTC — zones sauvages et donjons toutes les 12 h, événements/frontière/dimensions toutes les 72 h. Aucune donnée serveur.
- **Données joueur** [code] : l'état vit **dans les objets dictionnaires eux-mêmes** (`pkmn.x.caught`, `item.y.got`, `areas.z.defeated`), plus l'objet global `saved` et `team`.
- **Migrations gameplay existantes** [code] : `updateGameVersion()` (script.js) applique des étapes `if (saved.version < X)` jusqu'à 5.0. Convention reprise telle quelle par la CE.

## 3. Sauvegarde (analyse détaillée)

Format [testé] : une seule clé `localStorage["gameData"]`, objet JSON **plat** où se mélangent `saved`, `team` et une entrée par id d'objet, de boutique, de zone et de Pokémon (≈2 400 clés, ≈285 Ko pour une partie neuve).

Problèmes constatés dans 5.0 :
1. **Pas de version de format** : impossible de distinguer une ancienne structure. [code]
2. **Import sans validation** : n'importe quel JSON valide (`[]`, `{}`) remplace la sauvegarde, sans copie de sécurité → perte de partie. [testé]
3. **Sauvegarde corrompue = jeu bloqué** : `JSON.parse` non protégé dans `loadGame`. [code]
4. **Échec d'écriture silencieux** : `setItem` qui lève (stockage plein) dans un `setInterval` → progression perdue sans avertissement. [code]
5. **« Delete data » = `localStorage.clear()`** sans retour possible. [code]
6. **Données inconnues effacées** : une entrée absente des dictionnaires (Pokémon retiré/renommé, version plus récente) est ignorée au chargement puis disparaît à la sauvegarde suivante. [code]
7. **Champ `newmoves` sauvegardé alors que le jeu utilise `newMoves`** : toujours `undefined`. [code]
8. **Espace de noms partagé** : items, boutique, zones et Pokémon partagent les mêmes clés ; une collision écraserait des données. Aucune collision aujourd'hui [testé], désormais vérifié par un test.
9. Pas de sauvegarde à la fermeture : jusqu'à 60 s de progression perdues. [code]

→ Tous corrigés dans la CE, voir §9 et `CHANGELOG.md`.

## 4. Points forts

- Zéro build, zéro serveur : hébergeable gratuitement partout, se lance avec un simple serveur statique.
- Données très riches et cohérentes (1 376 formes, 416 attaques, 195 talents, 503 objets, 311 zones).
- Système de migrations gameplay déjà en place.
- Mécanique hors-ligne élégante et déterministe (rotations dérivées de l'horloge, pas de backend).
- Identité visuelle forte et homogène (pixel art, polices Megrim / Winky Sans, palette sable/brun).

## 5. Dette technique

- `explore.js` (10 590 lignes) mélange moteur, UI et contenu ; beaucoup de HTML/SVG inline dans le JS.
- Fonctions définies deux fois, la seconde écrasant la première : `learnPkmnMove` (script.js), `createFrontierTrainers` (explore.js), `updatePreviewTeam` (teams.js). [code]
- Doublons de données : `pkmn.pikachuWorld` (identique ×2), `item.avalancheTm`, `blueBarrette`, `quickAttackTm`, `silverTiara`. [code]
- Valeurs booléennes stockées en chaînes (`saved.hideGotPkmn == "true"`). [code]
- Fins de ligne mixtes (CRLF/LF) selon les fichiers.
- Comparaisons d'état basées sur `style.display` du DOM (`shouldCombatStop`) : le moteur dépend de l'UI.

## 6. Bugs identifiés (et statut CE)

| # | Bug | Preuve | Statut CE 6.0 |
|---|---|---|---|
| T1 | Mise K.O. sauvage traitée plusieurs fois dans la même frame (brûlure + poison, ou coup tardif) → vagues d'entraînement décomptées deux fois, double relance de talent (issue #40) | [code] chemins multiples vers `updateWildPkmn()` | **Corrigé** (garde `wildFaintHandled`) + test |
| T2 | Repli de l'entraînement : `typeWeak(type, 1)` passe le rang comme second type | [code] | **Corrigé** + test |
| T3 | Menu déco : lit `pkmn.piloswine.shinyDisabled` au lieu du Pokémon édité | [code] | **Corrigé** + test |
| T4 | Infobulle du Vieux Gâteau (`oldGateau`) plante hors saison | [testé] | **Corrigé** + test |
| T5 | Effet de terrain *Moody Aura* affiche « Simple » | [code] | **Corrigé** + test |
| T6 | 13 sprites en double ne différant que par la casse (`HisuianX.png`/`hisuianX.png`, `woChien`/`wochien`) : clone cassé sous Windows/macOS | [testé] | **Corrigé** (doublons identiques retirés) |
| T7 | 33 formes sans sprite shiny (Méga récentes, `spikyPichu`, `gastrodonEast`, `okidogi`…) → image cassée | [testé] | **Contourné** : repli sur le sprite normal. Art à produire par la communauté |
| T8 | Carnivine : `signature: move.reckless` — `reckless` est un talent, pas une attaque → signature vide | [testé] | **Documenté**, non modifié : l'intention (talent caché ?) est un choix d'équilibrage |
| T9 | Zone dont la rotation est terminée rejouable via « Fight Again » / auto-refight (issue #34) | [code] | **Corrigé** : `isAreaRotationOver()` |
| T10 | Vérificateur de mise à jour lié à l'API GitHub du dépôt original (60 req/h/IP, inutilisable sur un fork) | [code] | **Remplacé** par `version.json` servi par le site |
| T11 | Hors combat, si `afkSeconds > 0` (onglet revenu au premier plan dans un menu), `gameLoop` boucle 5 000 fois par frame sans jamais décrémenter `afkSeconds` (la décrémentation exige un combat actif) | [testé] en headless (`afkSeconds` reste à ~356 s hors zone) | **À confirmer** dans le navigateur (coût CPU réel), correctif proposé dans la roadmap |
| T12 | Sauvegarde : 9 problèmes du §3 | voir §3 | **Corrigés** |

## 7. Risques de régression

- **Ordre des scripts** : tout nouveau fichier doit être inséré au bon endroit dans `index.html`.
- **Clés de sauvegarde = ids de dictionnaire** : renommer un id (`pkmn.x`) orpheline la donnée du joueur. La CE conserve désormais les entrées orphelines, mais un renommage doit passer par une migration.
- **Moteur couplé au DOM** : modifier un `id` HTML peut casser la logique de combat.
- **Progression hors-ligne** : toute modification de `loop`/`gameLoop`/`afkSeconds` touche le cœur « chill » du jeu.

## 8. Systèmes fragiles

1. Sauvegarde (désormais protégée et testée).
2. `gameLoop` + `afkSeconds` (rattrapage hors-ligne).
3. Entraînement / génétique (gros blocs conditionnels, appels imbriqués).
4. Frontière et zones générées (équipes stockées dans la sauvegarde, régénérées selon des `undefined`).

## 9. Recommandations techniques

Faites dans la CE 6.0 :
- Couche de sûreté des sauvegardes (format versionné, migrations, validation, sauvegardes de sécurité, messages clairs, conservation des données inconnues, sauvegarde à la fermeture).
- Harnais headless (`tools/harness.js`) qui charge le **vrai** jeu, scanner d'intégrité (`tools/data-audit.js`), tests de non-régression (`tests/`), sauvegardes de référence générées par le jeu original (`tests/fixtures/`).
- CI GitHub Actions (tests + audit + publication du jeu et du wiki).

À faire ensuite (par ordre) :
1. Corriger T11 (ne pas boucler hors combat) après mesure dans le navigateur.
2. Supprimer les définitions de fonctions écrasées (T5 dette) après vérification qu'aucun appel ne dépend de la première.
3. Découper `explore.js` par système **sans changer le comportement**, un fichier à la fois, test à l'appui.
4. Format de sauvegarde 3 : ne plus stocker les Pokémon jamais rencontrés (≈80 % du poids), via migration.
