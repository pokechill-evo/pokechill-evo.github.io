# Pokechill Evo

> **Continuation communautaire non officielle** de [Pokechill](https://github.com/play-pokechill/play-pokechill.github.io),
> le jeu idle Pokémon créé par son auteur original. Tout le mérite du jeu de base lui revient.
> Publiée avec l'autorisation déclarée de l'ancien mainteneur ([LEGAL.md](LEGAL.md)). Pas la version officielle, aucun but lucratif.
>
> *Unofficial community continuation of Pokechill. All credit for the base game goes to its original author. Free, non-commercial, French and English.*

**▶ Jouer / Play :** https://janep888.github.io/pokechill-evo/ · **Wiki :** [Français](https://janep888.github.io/pokechill-evo/wiki/fr/) · [English](https://janep888.github.io/pokechill-evo/wiki/en/)

## Ce qu'apporte Evo

Le combat reste le cœur du jeu ; tout s'y branche.

- **Cartes et éditions** (Classique, Régionale, Alpha, Hivernale, Événement, Prestige, Limitée) : chaque Pokémon combat avec sa carte équipée.
- **Rangs** (gemmes grises → multicolores) avec spécialisation d'une statistique par rang, **entraînement 1 → 30**, **Playstyles** (Éclair, Prédateur, Rempart, Opportuniste, Percuteur, Stratège, Endurant) en qualité Argent, Or, Élite, Multicolore.
- **Draft** : équipe temporaire de Pokémon que vous ne possédez pas, cinq combats au niveau 50.
- **Événements hebdomadaires** pilotés par `data/events.json`, défi hebdomadaire, **recrutement** en Pièces Chill avec probabilités affichées (aucun achat réel).
- **Alphas, épidémies, rôles d'équipe** (Gardien, Tacticien), **Carnet** de missions, événements d'expédition.
- **Français / English** : choix par drapeau au premier lancement, modifiable dans *Paramètres → Language / Langue* ; noms officiels français.
- Hérité de la CE 6.0 : expéditions, liens d'équipe, sauvegardes sûres (vos sauvegardes 5.0 se chargent telles quelles).

Détails : le wiki (Cartes, Draft, Marché, Amis et Ligue) et [CHANGELOG.md](CHANGELOG.md).

## Jouer en local

Aucune compilation : servez le dossier avec n'importe quel serveur statique.

```powershell
python -m http.server 8765
```

puis ouvrez http://localhost:8765.

## Développement

```powershell
npm install
```

```powershell
npm test
```

```powershell
npm run audit:data
```

Les tests démarrent le vrai jeu dans jsdom (`tools/harness.js`) — voir [CONTRIBUTING.md](CONTRIBUTING.md).

## Crédits

- Jeu original, code, design et direction artistique : l'auteur de Pokechill (play-pokechill).
- Pokémon et noms associés © Nintendo / Creatures Inc. / GAME FREAK inc. / The Pokémon Company. Projet de fan, sans but lucratif, non affilié.
- Fuse.js (Apache-2.0), HackTimer (MIT), polices Megrim et Winky Sans (SIL OFL 1.1).
- Noms officiels français : données [PokéAPI](https://github.com/PokeAPI/pokeapi) (BSD-3-Clause).
