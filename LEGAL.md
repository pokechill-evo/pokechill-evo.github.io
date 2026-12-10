# Note juridique — Pokechill Evo

*Ceci n'est pas un avis juridique ; c'est un état des lieux factuel.*

## 0. Autorisation de publication (état au 10/12/2026)

- **Source :** le porteur du projet a déclaré, le 10/12/2026, avoir obtenu l'autorisation de l'ancien mainteneur de Pokechill pour publier une continuation communautaire (nouveau dépôt public, GitHub Pages, wiki).
- **Ce qui est vérifié :** rien de plus que cette déclaration. Le texte exact de l'autorisation n'est pas archivé dans ce dépôt. **À faire :** joindre ici un lien ou une copie du message d'autorisation (date, auteur, périmètre).
- **Périmètre retenu, par prudence :** publication gratuite et non commerciale du jeu modifié et du wiki, crédits conservés, aucune présentation comme version officielle, **aucune modification du dépôt original**. Toute extension (monétisation, nouveau nom sans « Pokechill », licence du code) demande un nouvel accord explicite.
- **Licence :** l'autorisation de publier n'est pas une licence. Le code reste sans licence (`UNLICENSED`) : seul l'auteur original peut en accorder une.
- Si l'auteur original retire son accord, le dépôt et le site doivent être retirés.

Les sections suivantes décrivent la situation sans autorisation ; elles restent valables pour tout ce qui sort du périmètre ci-dessus.


## 1. Le code du jeu original : aucune licence

Le dépôt `play-pokechill/play-pokechill.github.io` ne contient **aucun fichier LICENSE** ni mention de licence
(vérifié dans le clone, toutes branches). Par défaut (Convention de Berne, droit d'auteur français et américain),
**tous les droits sont réservés** à l'auteur. Les conditions de GitHub autorisent seulement à *voir* et *forker*
sur GitHub ; elles n'autorisent **ni la redistribution, ni l'hébergement d'une version modifiée, ni la publication sous une autre licence**.

**Conséquence :** ce dépôt CE doit rester privé tant que l'une de ces conditions n'est pas remplie :

1. l'auteur ajoute une licence au dépôt original (idéalement MIT/Apache/GPL pour le code) ; **ou**
2. l'auteur donne une autorisation écrite explicite (issue GitHub, message public) pour une continuation communautaire ; **ou**
3. les modifications sont proposées **à l'auteur** sous forme de pull requests sur le dépôt original.

Le fichier `package.json` est marqué `UNLICENSED` / `private` pour cette raison. **Aucune licence n'a été ajoutée
à ce dépôt** : seul l'auteur original peut licencier son code.

Proposition de message à l'auteur : voir la section 6.

## 2. Code tiers inclus (licences vérifiées dans les fichiers)

| Composant | Licence | Fichier |
|---|---|---|
| Fuse.js | Apache-2.0 | `scripts/Fuse.js License.txt` |
| HackTimer | MIT | `scripts/Hacktimer License.txt` |
| Police Megrim | SIL OFL 1.1 (métadonnées du .ttf) | `font/Megrim.ttf` |
| Police Winky Sans | SIL OFL 1.1 (métadonnées du .ttf) | `font/WinkySans.ttf` |

Ces licences permettent la redistribution à condition de conserver les avis — ce qui est fait.

## 3. Propriété intellectuelle Pokémon

Les noms, sprites, attaques et talents Pokémon appartiennent à Nintendo / Creatures / GAME FREAK / The Pokémon Company.
Les sprites du dossier `img/pkmn/` proviennent de ressources de fans dont l'origine exacte n'est pas documentée dans le dépôt
(**à vérifier** avec l'auteur). The Pokémon Company a déjà fait retirer des jeux de fans ; le risque existe pour tout projet de ce type.
Mesures appliquées dans CE :

- aucune monétisation, aucun don, aucune publicité ;
- aucun nouvel asset image ajouté, aucun art généré par IA (drapeaux et icônes Evo : SVG simples écrits dans le code) ;
- noms officiels français issus des données PokéAPI (licence BSD-3-Clause), uniquement des noms, pas d'images ;
- le wiki ne réembarque pas les sprites ;
- mention claire « projet de fan non affilié ».

## 4. Crédits et identité

- CE ne se présente jamais comme version officielle ni comme œuvre de ses contributeurs.
- Le nom « Pokechill » est celui de l'auteur ; son usage pour une édition publique nécessite son accord.

## 5. Ce qui nécessite une décision humaine

- [x] Autorisation de publication obtenue par le porteur du projet (section 0) — copie à archiver.
- [ ] Obtenir une licence explicite du code (facultatif, mais clarifierait les contributions).
- [ ] Confirmer la provenance des sprites.

## 6. Modèle de message à l'auteur (à envoyer par vous, via une issue ou le Discord du jeu)

> Bonjour ! J'adore Pokechill. Avec quelques joueurs nous avons préparé des correctifs (sauvegardes plus sûres,
> bugs #34 #40…) et quelques idées de contenu, avec des tests automatisés. Le dépôt n'ayant pas de licence, nous ne
> voulons rien publier sans votre accord. Préférez-vous (a) recevoir ces changements en pull requests,
> (b) nous autoriser une « Community Edition » clairement non officielle, ou (c) que nous n'en fassions rien ?
> Si vous acceptez, pourriez-vous ajouter une licence au dépôt ? Merci pour le jeu !
