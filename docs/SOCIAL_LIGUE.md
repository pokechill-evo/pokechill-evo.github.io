# Pokechill Evo — Amis, combats amicaux et Ligue (lot 6)

> Statut : **codé le 11/12** (`scripts/evo/social.js`), version 7.6.0-evo. Brief : `BRIEF_REFONTE_V8.md` §12 à §16.
> Les chiffres de la Ligue (points, niveaux, saisons) sont des **valeurs de départ à valider**.

## 1. La contrainte : pas de serveur

Pokechill Evo est une page statique (GitHub Pages) et le projet n'utilise aucun service payant. Sans serveur :

| Demandé dans le brief | Possible sans serveur ? | Ce qui est fait |
|---|---|---|
| Profil (pseudo, avatar, équipe, statistiques, titres) | oui | profil local, identifiant unique, titres de Ligue |
| Ajouter un ami, consulter son équipe | oui, par **code ami** court | coller le code d'un ami l'ajoute ; renvoyer un code met son équipe à jour |
| Demandes d'amitié, accepter / refuser, statut en ligne | **non** | dit clairement à l'écran ; prévu avec un serveur (§4) |
| Défier un ami, sans conséquence sur le classement | oui | combat amical contre son équipe, moteur du jeu, sans récompense |
| Combats classés contre des joueurs, matchmaking | **non** (il faut valider les résultats côté serveur, brief §13) | — |
| Adversaires IA, transparents | oui | **Ligue IA** : tous les adversaires sont marqués « IA » |
| Divisions, paliers, saisons, récompenses | oui (en solo) | 6 divisions, saisons mensuelles, titres |

## 2. Code ami et combat amical

- Le **code ami** est court (décision du 11/12) : `PK-XXXXX-XXXXX-…`, de 11 caractères (1 Pokémon) à 29 (6 Pokémon), avec 32 symboles sans ambiguïté (pas de 0/O ni 1/I). Il contient : une clé du joueur (4 caractères), le niveau de l'équipe, les espèces, une somme de contrôle. Le pseudo de l'ami se tape à l'ajout ; les attaques sont choisies par le jeu, comme pour tout dresseur.
- Un code de 5 caractères (type « YGh5K ») demanderait un serveur qui garde l'équipe (§4).
- Chaque espèce a un numéro tiré d'un hachage avec une graine choisie pour qu'aucune des 1 376 espèces actuelles n'en partage un ; ajouter des espèces ne change pas les numéros existants. Limite connue : une future espèce peut tomber sur le numéro d'une autre (environ 0,5 % par espèce ajoutée) ; un tel code est alors refusé (« Pokémon inconnu ») et il faudra changer la graine.
- Un code collé est une **donnée non fiable** : longueur, symboles, somme de contrôle, niveau 1-100, espèces connues ; sinon il est refusé avec un message clair. 50 amis au maximum. Recoller le code d'un ami met son équipe à jour et garde son pseudo.
- **Combat amical** : la même voie que cliquer sur un dresseur du jeu (choix de l'équipe, puis combat). L'équipe de l'ami combat **comme un dresseur du jeu** : ses espèces et **un niveau unique** (le plus haut de son équipe), parce que le moteur donne un seul niveau à un dresseur. Aucune récompense, aucun classement ; victoires et défaites sont comptées par ami.
- **Changements limités** (décision du 11/12) : en combat amical et en Ligue, un changement volontaire de Pokémon toutes les 15 secondes ; remplacer un Pokémon K.O. reste toujours possible.
- Pas de « rejouer » automatique ni de ticket de combat automatique dépensé.

## 3. Ligue IA

| Division | Paliers | Niveau de l'IA | Pokémon | Rangs d'espèces |
|---|---|---|---|---|
| Débutant | III, II, I | 15 / 20 / 25 | 3 | D, C |
| Combattant | III, II, I | 30 / 35 / 40 | 4 | C, B |
| Expert | III, II, I | 48 / 54 / 60 | 5 | B |
| Maître | III, II, I | 66 / 72 / 78 | 6 | B, A |
| Champion | III, II, I | 84 / 90 / 96 | 6 | A |
| Légende | — | 115 | 6 | A, S |

- **Points** : 100 par palier ; victoire +25, défaite ou abandon −15. Un joueur à 50 % de victoires monte quand même, lentement (pas de blocage sans fin) ; il faut au moins 4 victoires par palier (pas de montée trop facile).
- **Jamais de relégation** hors d'une division atteinte dans la saison.
- **Saisons** : une par mois. Au changement, on repart au début de la division du dessous.
- **Adversaire** : équipe tirée d'après la saison et le numéro du match ; perdre et recommencer fait affronter le même dresseur, gagner ou perdre fait passer au suivant.
- **Récompenses** : pour l'instant des **titres** seulement (un par nouvelle division atteinte). Proposition à valider : quelques cristaux à la première montée de chaque division par saison, sans avantage compétitif.
- **Mesuré dans le vrai moteur (11/12)** : l'équipe de test niveau 93-100 bat la Légende au niveau 100 ; la Légende a donc été montée au niveau 115, où cette équipe perd. Une équipe de début de partie perd en Combattant.
- Les IA n'ont pas de « niveau de décision » (Débutant à Champion du brief §15.2) : dans Pokechill le combat est automatique, la difficulté vient du niveau et de la force des espèces.

## 4. Pour aller plus loin : un serveur (à décider)

Les demandes d'amitié, le statut en ligne et un vrai classement contre des joueurs demandent un serveur qui garde les comptes et **valide les résultats** (sinon n'importe qui peut modifier sa sauvegarde et tricher). Options gratuites à étudier, **chacune demande de créer un compte : rien n'est fait sans votre accord** :

- une base gratuite (Supabase ou Firebase, offre gratuite) pour comptes, amis et classement ;
- validation : le serveur rejoue le combat à partir de la graine et des deux équipes, ce qui demande d'abord un combat déterministe (graine) dans le moteur.

Les combats synchrones (deux joueurs en même temps) ne conviennent pas au moteur de Pokechill (combat automatique en temps réel) : la bonne approche est **asynchrone** (combat contre l'équipe enregistrée d'un joueur, comme ici), validée par le serveur.
