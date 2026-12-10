# Mécaniques de combat

!!! success "Confirmé — lu dans `scripts/explore.js`"

- **Étoiles de stats** : chaque stat de base est convertie en 1 à 6 étoiles.
- **Dégâts** : `(puissance + max(0, étoilesAtq × 30 × 1,1^IV − étoilesDéf × 30)) × (1 + 0,1 × niveau)`, puis multiplicateurs de type, talents, objets, liens d'équipe et carte équipée.
- **Vitesse** : le délai entre deux attaques est multiplié par `0,9^étoilesVit`.
- **Talents** : seul le Pokémon actif applique ses talents « actifs ».
- **Fatigue** : dans les zones sauvages, l'équipe s'use progressivement.
- **Rotations** : zones sauvages et donjons changent toutes les 12 h, événements toutes les 72 h (UTC).

!!! warning "Non confirmé"
    L'effet combiné de plusieurs objets tenus n'a pas été vérifié de façon exhaustive.
