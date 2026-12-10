# Changelog — Pokechill Community Edition

Format : [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/).

## [6.0.0-ce] — non publiée

### Ajouté
- **Expéditions** (onglet dans la sélection de zones, débloqué à 25 espèces) : 3 emplacements (1 h / 4 h / 9 h), destinations du jour, bonus de diversité de types. Les Pokémon en expédition ne peuvent pas être utilisés en équipe.
- **Liens d'équipe** : *Rempart* (dégâts subis et fatigue −15 %) et *Couverture* (+10 % de dégâts), affichés sous l'équipe. Inactifs en entraînement et Battle Factory.
- Attaque **Last Respects** (Spectre, physique).
- Sauvegarde : format versionné (`__meta`), validation au chargement et à l'import, copie de sécurité avant migration/import/effacement, **Restore Backup** dans les réglages, sauvegarde corrompue conservée au lieu d'être perdue, sauvegarde à la fermeture de l'onglet.
- Outils : harnais de test headless, audit des données, analyse de méta ; 23 tests automatisés.

### Corrigé
- #40 : un Pokémon sauvage pouvait être mis K.O. plusieurs fois (butin/EXP en double).
- #34 : « Rejoin »/auto-refight restaient possibles après la fin de rotation d'une zone.
- Shiny sans sprite : repli sur le sprite normal au lieu d'une image cassée.
- Décor : l'option shiny désactivée visait toujours Piloswine.
- Infobulle Moody Aura, infobulle Old Gâteau hors saison, faiblesse de type avec un seul type, clé `newMoves` mal orthographiée.
- Doublons de sprites ne différant que par la casse (cassaient le clonage sous Windows/macOS).
- Vérification de mise à jour via `version.json` (plus de limite d'API GitHub).
