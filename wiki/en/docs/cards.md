# <img class="px" src="/img/pkmn/sprite/incineroar.png" alt="" style="height:1.6em;vertical-align:middle"> Cards and progression

!!! success "Confirmed — `scripts/evo/cards.js`, `scripts/evo/card-face.js`, tests `tests/evo.test.js`"

Every Pokémon you own has a free **base card**. More copies come from the [Draft](draft.md) and the [Market](market.md). A Pokémon always fights with its **equipped** card. Since 7.9 the **Pokédex** and the **team** show every Pokémon as its card; a tap opens its usual sheet (moves, stats, ability) with its card and progression added. There is no separate Cards menu any more.

![Cards screen](img/cards.jpg){ .shot }

## Reading a card

| Part | Meaning |
|---|---|
| **GEN** (top left) | the Pokémon's strength now: species stars, its IVs and its **level**. Half of its level-100 value at level 1, all of it at level 100: every level raises the card. Draft, market and Gallery cards show their GEN at level 100 (**LV.100**). At level 100, GEN still rises with IVs (Genetics): the card sheet shows the max with perfect IVs |
| **Recommended GEN** | on bosses and rifts: the team GEN to aim for. Green = ready, orange = close, red = too weak for now. Team GEN (average of the 6) shows on the Team screen |
| **Profile** (PHY, SPC, TANK, SPD, FLEX) | the role its stats suggest |
| **Edition** (Classic, Winter…) | where the card comes from; it does not make it "stronger" |
| **Playstyle rail** | only on Draft cards from reserves A and B |
| **Gem** (bottom) | its progression tier |

![Card sheet](img/card-detail.jpg){ .shot }

## Levels and tiers

A card goes from **level 0 to level 30**. Every 6 levels it reaches a new **tier** and its gem changes:

| Tier | Gem | Cost of one level in this tier |
|---|---|---|
| 0 | <span class="gem g0"></span>empty setting | 1 Bottle Cap + 1 fragment |
| 1 | <span class="gem g1"></span>Emerald | 3 caps + 2 fragments |
| 2 | <span class="gem g2"></span>Sapphire | 7 caps + 4 fragments |
| 3 | <span class="gem g3"></span>Ruby | 17 caps + 8 fragments |
| 4 | <span class="gem g4"></span>Diamond | 42 caps + 17 fragments |
| 5 | <span class="gem g5"></span>Prism | maximum level (30) |

From level 0 to level 30: **420 Bottle Caps and 192 fragments**. A missing fragment can be paid **5 caps**: a legendary caught only once can still reach level 30, slowly.

- **Each level**: +0.5% to **every stat** of the card (HP, Attack, Defense, Sp. Atk, Sp. Def, Speed). Level 30 = +15% everywhere.
- **Each tier**: you get a **stat point** to put in a **group**, which gets +3% (no cap; IVs are trained in Training):

| Group | Effect |
|---|---|
| Power | +3% in Attack and Sp. Atk |
| Resistance | +3% in Defense and Sp. Def |
| Vitality | +3% in HP |
| Speed | +3% in Speed |

## Fragments

Every catch of a Pokémon you already own gives a **fragment**. Fragments are **shared across the evolution family**: catching Charmander again levels up a Charizard card.

**In battle**: a Pokémon fighting for you sometimes (about 1 win in 40) earns a fragment of its family, **5 a day at most** in total.

<img class="px" src="/img/pkmn/sprite/charmander.png" alt="" style="height:3rem"> → <img class="px" src="/img/pkmn/sprite/charizard.png" alt="" style="height:3.4rem">

## Training transfer

On a card's sheet (Cards → card), **Transfer training to this card** lists the cards already trained, of any Pokémon.

- The source card **goes back to level 0**.
- The receiving card gets the value of **80% of the levels** moved, paid at its own prices. A level 0 card gets 80% of the levels (30 → 24); a card already trained gets fewer, since its levels cost more. A transfer never beats training the card directly.
- Cost: **3 Bottle Caps per level gained**.
- **Stat choices are reset**: the card shows its points to assign, to put in the stat groups you want.
- The card can't go past what its Pokémon's level allows (3 Pokémon levels per card level).

## Evolving a card

A card can follow its Pokemon to an **evolution or Mega you already own**: for example a Draft Scizor card becomes a Mega Scizor card. **Evolve this card** button on the card's sheet, **100 Bottle Caps**.

It is **the same card** in a new form: it keeps its IVs, level, points and Playstyles, and it is equipped on the new form. It is moved, never copied, and cannot go back. The old form keeps its base card. GEN is computed again with the new form's stats.

## Playstyles

Draft cards from reserves A and B carry one or two **Playstyles**, at **Silver / Gold / Elite** level. Values below are in that order.

| Playstyle | Effect |
|---|---|
| Lightning | attack bar 6 / 9 / 12% faster above half HP; Elite: the first bar starts half full |
| Predator | +8 / 12 / 16% damage to a foe below half HP; Elite: +24% below a quarter |
| Striker | physical moves +7 / 10 / 14%, ignore 1 Defense boost level (Elite: all) |
| Bulwark | −6 / 9 / 12% damage taken; Elite: −18% above three quarters HP |
| Protector | from the bench, the active Pokémon takes −5 / 8 / 11%; Elite: −15% if it shares a type |
| Enduring | fatigue −10 / 15 / 20%; Gold and Elite: heavy weather −25 / 50% |
| Strategist | after entering by a switch, 2 / 2 / 3 attacks at +15 / 22 / 30% |
| Opportunist | +8 / 12 / 16% against a foe with a status; Elite: +20% with two |
| Controller | a random move effect that missed gets a new 15 / 25 / 35% chance |
| Adaptable | −10 / 15 / 20% damage from the foe's main type; Elite: both its types |
| Avenger | +10 / 15 / 20% per fainted ally, twice at most |
| Amplifier | from the bench, the active Pokémon deals +4 / 6 / 8% if it shares a type; Elite: +4% to any active |
| Technician | moves of power 60 or less +20 / 30 / 40% |

!!! note "Balance rules"
    Capped bonuses (×1.5 damage dealt, −30% damage taken). When an ability does the same thing (Technician, Merciless, Multiscale, Stamina, Serene Grace), the ability wins instead of stacking. Only one Protector and one Amplifier count. Nothing applies in the Battle Factory.

## Managing copies

Pokédex → *Manage copies*: multi-select, lock, compare, transfer. Equipped, locked and base cards are never transferred, and a transfer asks for confirmation.

## Accessories (wardrobe)

The game's accessories (hats, glasses, balloons, scarves…) show in battle, on the Pokémon wearing them (not on cards, to keep them readable).

- An accessory you get goes to the **wardrobe**: all your Pokémon can wear it.
- To dress a Pokémon: open its sheet, **Accessory** slot under the card, pick one. It is worn at once, centred on the Pokémon; drag it to move it.
- Where to find them: the shop (6 accessories that change with each event rotation; the ones you own are no longer offered), event rewards and the gift calendar.
- The **Wardrobe** panel (shop, Decor category, or the accessory editor) shows the collection: gold edge = rare, purple = special.
