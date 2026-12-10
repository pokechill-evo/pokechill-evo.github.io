# Contribuer

## Règles de design
1. **Pokechill doit rester Pokechill** : même direction artistique, rythme idle, pas de chiffres affichés (décision de l'auteur, #24), pas d'arrêt auto sur shiny (#19), pas d'anti-triche (#22).
2. Une mécanique = une fiche : problème → fonctionnalité → intérêt → équilibrage → cohérence → test. Voir `docs/VISION_V6.md`.
3. Pas d'asset généré par IA ni de ressource aux droits incertains.

## Code
- JS vanilla, scope global, pas de build. Nouveau code CE dans `scripts/ce/`, chargé avant `scripts/save.js`.
- Toute nouvelle donnée de sauvegarde vit sous `saved.ce*` et doit avoir une valeur par défaut (les vieilles sauvegardes ne l'ont pas).
- Modifier un format de sauvegarde = ajouter une migration dans `saveFormatMigrations` + un test.

## Tests
```powershell
npm test
```
Les tests démarrent le vrai jeu dans jsdom (`tools/harness.js`). Un test qui échoue à cause du harnais n'est pas un bug du jeu : corrigez le harnais.
`POKECHILL_ORIGINAL=<chemin du clone original>` active le test de compatibilité avec la 5.0.
