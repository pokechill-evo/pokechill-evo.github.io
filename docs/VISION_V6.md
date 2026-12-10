# Vision — Pokechill Community Edition 6.0

## L'esprit à préserver

Pokechill est un jeu de collection **détendu** : on compose une équipe, elle se bat seule, la progression continue hors-ligne, et le jeu **cache volontairement les chiffres** pour rester simple (décision du créateur, PR #24). La 6.0 garde tout cela, ainsi que la direction artistique : pixel art, cartes de zone couleur sable, polices Megrim et Winky Sans, infobulles en trois blocs.

Décisions du créateur que la 6.0 **ne remet pas en cause** : pas d'affichage chiffré imposé (#24), pas d'arrêt automatique sur shiny (#19), pas d'anti-triche sur les sauvegardes (#22).

## Le problème à résoudre

En 5.0, Pokechill a énormément de contenu (1 376 formes, 311 zones, une dizaine de modes), mais la stratégie se résume à « mettre les 6 meilleurs attaquants » et la collection ne sert qu'à remplir le Pokédex (voir `META_V6.md`). La 6.0 vise **plus de raisons d'expérimenter** et **plus d'usages pour sa collection**, sans gonfler les statistiques.

## Les piliers de la 6.0

1. **Chaque Pokémon peut avoir un rôle** : les Liens d'équipe donnent un rôle aux murs et à la diversité. Last Respects ouvre une stratégie d'ordre de passage.
2. **La collection travaille** : les Expéditions emploient les Pokémon de la boîte, exigent des types et des niveaux variés, et récompensent les escouades diversifiées.
3. **Revenir chaque jour a du sens** : trois destinations par jour, identiques pour tous les joueurs, qui donnent accès aux objets des zones hors rotation.
4. **La progression ne se perd jamais** : sauvegardes versionnées, migrées, validées et sauvegardées en sécurité (voir `CHANGELOG.md`).

## Fonctionnalités 6.0 (livrées)

| Fonctionnalité | Problème | Intérêt joueur | Équilibrage | Cohérence |
|---|---|---|---|---|
| **Expéditions** | Boîte inutile ; objets rares limités à la rotation du jour | Utiliser et élever plus de Pokémon ; objectif quotidien | ≤ 3 sorties/jour, ≈26 objets max, équipe verrouillée pendant la sortie | Temps réel comme le curry ; destinations déterministes comme les rotations ; aucune nouvelle image |
| **Liens d'équipe** | Murs inutiles ; empilement mono-type sans contrepartie | Nouvelles compositions viables | Bonus modestes (15 % / 10 %) qui coûtent une place ou une contrainte | Effets décrits en mots, sans chiffres (règle #24) ; hors entraînement et Usine |
| **Last Respects** | Spectre sans attaque de haut rang | Stratégie « dernier debout » | Faible si personne n'est K.O. | Même format que les autres attaques à `powerMod` |
| **Sauvegardes sûres** | Pertes de partie possibles en 5.0 | Tranquillité | — | Compatible dans les deux sens avec 5.0 |

## Ce que la 6.0 ne fera pas

- Pas d'art généré par IA. Les sprites manquants (33 shiny) utilisent le sprite normal en attendant un pixel art communautaire.
- Pas de monétisation, pas de serveur, pas de compte.
- Pas de réactivation d'un système désactivé par le créateur (les Défis, `scripts/PR/challenges.js`) sans discussion communautaire.
