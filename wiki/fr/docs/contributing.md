# Contribuer

Jeu en JavaScript sans compilation. Voir aussi `CONTRIBUTING.md` dans le dépôt.

## Lancer et tester
```
npm ci
npm test              # tests headless (jsdom)
npm run audit:data    # contrôle des données
python -m http.server 8765
```

## Ajouter un événement
Éditez `data/events.json` : `id`, `start`/`end` (dates ISO), `types`, `edition`, `rule`, `draft`, `objectives` (`kind` parmi `killsType`, `alphas`, `draftWins`, `expeditions`, `kills`) avec `goal` et `reward`. Noms en `name.fr` / `name.en`. Aucun code à modifier ; `npm test` vérifie le fichier.

## Traductions
- Textes Evo : `scripts/evo/lang/strings.js` (clé → texte, `en` et `fr`, mêmes clés obligatoires).
- Noms officiels : `scripts/evo/lang/fr-names.js`, généré depuis PokéAPI (`tools/build-fr-names.js`).
- Textes du jeu original : `tools/i18n/*.json` (anglais → français, nombres remplacés par `{0}`, balises par `⟨a⟩`), puis `node tools/build-fr-text.js`. Les fichiers `fr-manual-*.json` sont écrits à la main et priment sur `fr.json` (brouillon relu).
- Nouvelle langue : un fichier de noms, un fichier de textes, une entrée dans `EVO_LANGS` (`scripts/evo/i18n.js`).
