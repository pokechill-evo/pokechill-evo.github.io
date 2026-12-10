# Evo systems

!!! success "Confirmed — code in `scripts/evo/`, tests in `tests/evo.test.js`"

The loop: **fight → rewards → develop → experiment → challenges → fight**. Nothing replaces the existing combat: everything plugs into it.

## Resources
- **Chill Coins**: the only new currency. Earned by defeating wild Pokémon (1 + level/25), in the Draft and in events.
- **Fragments**: per species. Each catch of a Pokémon you already own gives one; transferring a copy gives more.
- **Rare Candies**: existing item, used to train cards.

## Cards and editions
Every owned Pokémon has a free **base card**. More copies come from Alphas, recruitment, the Draft and events. Each Pokémon fights with its **equipped** card.

| Edition | Speciality |
|---|---|
| Classic | balanced, Silver playstyle |
| Regional | attack-minded Gold playstyle (Striker, Predator, Stamina) |
| Alpha | from Alphas, offensive or defensive Gold playstyle |
| Winter | winter event, leans to Sp. Def and stamina |
| Event | tied to the current event |
| Prestige | two Gold playstyles |
| Limited | Elite playstyle (perfect Draft reward) |

An edition is not "stronger": it leans towards a role. Each copy also leans slightly towards one stat (and a little away from another).

## Ranks
Six ranks, gems **grey → green → blue → purple → gold → multicolour**. Each rank costs Chill Coins and fragments (500/10, 1,500/25, 4,000/50, 10,000/100, 25,000/200) and **specialises one stat of your choice** (+4 %, 3 times at most per stat). At rank 6 playstyles go up one quality tier.

## Training (1 to 30)
Separate from level and from the existing Training mode. Each level costs 1 to 5 Rare Candies and needs the Pokémon at level `(step + 1) × 3` or more. +0.5 % damage dealt and −0.5 % damage taken per level.

## Playstyles
Shown on every card, quality **Silver / Gold / Elite / Prismatic** (×1 / ×1.5 / ×2 / ×2.5).

| Playstyle | Effect (Silver) |
|---|---|
| Lightning | attacks 5 % faster above 50 % HP |
| Predator | +8 % damage to targets below 50 % HP |
| Bulwark | −6 % damage taken; strengthens the Guardian |
| Opportunist | +8 % damage to targets with a status |
| Striker | +7 % to physical moves |
| Strategist | strengthens the Tactician's coaching (+6 %) |
| Stamina | −8 % team fatigue |

Tested guard rail: a card maxed in every way stays under ×2 damage compared with a fresh card.

## Team roles
In the Team menu: a **Guardian** (cuts the team's damage taken from its Def + Sp. Def stars, 30 % at most) and a **Tactician** (+20 % to moves of its type). A role does not apply while its holder is the one fighting.

## Draft
Six picks out of three offers, mostly Pokémon you do not own, each with a playstyle. Then five trainers in a row, everyone at level 50; one loss ends the run. Free once a day, then 500 coins. Rewards: 300 × wins, a bonus at 3 wins, a Limited card (and the Pokémon) at 5. Variants: classic, event type, underdogs. Your owned Pokémon get their real data back after every battle.

## Weekly events
Defined in `data/events.json` (dates, types, edition, rule, objectives, rewards). When none is scheduled, an automatic **type week** runs. The weekly trial (Bronze, Silver, Gold) applies a team-building rule.

## Recruitment
Chill Coins only, 10 a day, odds shown. Classic: 85 % Classic, 10 % Regional, 4 % Prestige, 1 % Limited. Event: 75 % Event, 20 % Prestige, 5 % Limited. No real-money purchase.

## Copies
Cards panel → *Manage copies*: multi-select, lock, compare, transfer. Equipped, locked and base cards are never offered for transfer, and transfers ask for confirmation.

## Encounters
**Alphas** (1 in 40): HP ×4, guaranteed rare item, they join you, 1 in 4 chance of an Alpha card. **Outbreaks**: one uncommon species dominates an area for 12 h.
