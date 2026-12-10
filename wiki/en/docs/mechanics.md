# Battle mechanics

!!! success "Confirmed — read in `scripts/explore.js`"

- **Stat stars**: each base stat becomes 1 to 6 stars.
- **Damage**: `(power + max(0, atkStars × 30 × 1.1^IV − defStars × 30)) × (1 + 0.1 × level)`, then type, ability, item, team bond and equipped card multipliers.
- **Speed**: the delay between attacks is multiplied by `0.9^speStars`.
- **Abilities**: only the active Pokémon applies its "active" abilities.
- **Fatigue**: in wild areas the team wears down over time.
- **Rotations**: wild areas and dungeons change every 12 h, events every 72 h (UTC).

!!! warning "Unconfirmed"
    The combined effect of several held items has not been checked exhaustively.
