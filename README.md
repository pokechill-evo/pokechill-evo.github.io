# Pokechill — Community Edition 6.0 (non officielle)

> **Continuation communautaire non officielle** de [Pokechill](https://github.com/play-pokechill/play-pokechill.github.io),
> un jeu idle créé par son auteur original. Ce dépôt **n'est pas** la version officielle et ses contributeurs
> **ne sont pas** les créateurs du jeu. Tout le mérite du jeu de base revient à l'auteur original.
>
> ⚠️ **Statut juridique :** le dépôt original ne contient **aucune licence**. Tant que l'auteur n'a pas accordé
> de licence ou d'autorisation écrite, ce travail doit rester **privé / non publié**. Voir [LEGAL.md](LEGAL.md).

## Jouer en local

Aucune compilation : ouvrez le dossier avec n'importe quel serveur statique.

```powershell
python -m http.server 8765
```

puis ouvrez http://localhost:8765. Votre sauvegarde 5.0 est lue telle quelle (une copie de sécurité est faite avant toute migration).

## Nouveautés 6.0 CE

- **Expéditions** — envoyez une escouade explorer une zone du jour pendant que vous jouez ailleurs.
- **Liens d'équipe** — bonus discrets quand la composition d'équipe a une identité (Rempart, Couverture).
- **Nouvelle attaque** — *Last Respects*.
- **Sauvegardes sûres** — format versionné, validation, copie de sécurité, restauration, sauvegardes corrompues conservées.
- Corrections de bugs de gameplay V5 (voir [CHANGELOG.md](CHANGELOG.md)).

Détails de design : [docs/VISION_V6.md](docs/VISION_V6.md), [docs/META_V6.md](docs/META_V6.md), [docs/ROADMAP_V6.md](docs/ROADMAP_V6.md).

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
