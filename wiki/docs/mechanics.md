# Mécaniques de combat

!!! success "Confirmé — lu dans `scripts/explore.js`"
    Formules relevées dans le code de la CE 6.0 (identiques à la 5.0).

- **Étoiles de stats** : chaque stat de base est convertie en 1 à 6 étoiles.
- **Dégâts** : `(puissance + max(0, étoilesAtq × 30 × 1,1^IV − étoilesDéf × 30)) × (1 + 0,1 × niveau)`, puis multiplicateurs de type, talents, objets.
- **Vitesse** : le délai entre deux attaques est multiplié par `0,9^étoilesVit`.
- **Talents** : seul le Pokémon actif applique ses talents « actifs ».
- **Fatigue** : dans les zones sauvages, l'équipe subit une usure progressive.
- **Rotations** : zones sauvages et donjons changent toutes les 12 h, événements toutes les 72 h (horloge UTC).

!!! warning "Non confirmé"
    L'impact exact des objets tenus combinés entre eux n'a pas été vérifié de façon exhaustive.

Analyse détaillée du méta : `docs/META_V6.md` dans le dépôt.
