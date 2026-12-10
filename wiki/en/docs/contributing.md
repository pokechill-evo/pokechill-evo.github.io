# Contributing

Plain JavaScript, no build step. See also `CONTRIBUTING.md` in the repository.

## Run and test
```
npm ci
npm test              # headless tests (jsdom)
npm run audit:data    # data checks
python -m http.server 8765
```

## Add an event
Edit `data/events.json`: `id`, `start`/`end` (ISO dates), `types`, `edition`, `rule`, `draft`, `objectives` (`kind` among `killsType`, `alphas`, `draftWins`, `expeditions`, `kills`) with `goal` and `reward`. Names in `name.fr` / `name.en`. No code change; `npm test` checks the file.

## Translations
- Evo texts: `scripts/evo/lang/strings.js` (key → text, `en` and `fr`, same keys required).
- Official names: `scripts/evo/lang/fr-names.js`, generated from PokéAPI (`tools/build-fr-names.js`).
- Original game texts: `tools/i18n/*.json` (English → French, numbers as `{0}`, tags as `⟨a⟩`), then `node tools/build-fr-text.js`. `fr-manual-*.json` files are hand-written and override `fr.json` (reviewed draft).
- New language: one names file, one texts file, one entry in `EVO_LANGS` (`scripts/evo/i18n.js`).
