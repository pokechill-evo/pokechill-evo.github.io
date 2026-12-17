# <img class="px" src="/img/items/ticket.png" alt="" style="height:1.4em;vertical-align:middle"> Draft

!!! success "Confirmed — `scripts/evo/edraft.js`, simulation `tools/draft-sim.js`"

**1 draw = 1 random card.** A draw costs **1 Draft ticket** (100 cristaux) <img class="ico" src="/img/items/iceGem.png" alt="">. Cristaux are earned by playing, never with real money.

![Draft screen](img/draft.jpg){ .shot }

## The three reserves

| Reserve | Content | Base chance | Real rate with guarantees | Playstyles |
|---|---|---|---|---|
| <span class="tag a">A</span> Featured | 3 featured cards, the best GEN | 3% | ≈ 4.9% | yes |
| <span class="tag b">B</span> | about a dozen strong cards | 22% | ≈ 28.2% | yes |
| <span class="tag c">C</span> | the rest of the Draft | 75% | ≈ 66.9% | no |

Each Draft card has **its own IVs** (better in reserve B than in C), used in battle when it is equipped. A species you never caught is added to your collection.

## Guarantees

- **Reserve A guaranteed** by the 40th draw without a featured card (one of the 3).
- **Inside a Reserve**, the strongest card (GEN) is **2 times rarer** than the weakest; the others are in between.
- **Reserve B or better** by the 5th draw.
- Counters are shown and **kept from one Draft to the next**.

## Earning cristaux

| Source | Cristaux |
|---|---|
| Wild areas | 1 every 20 wins, 20 a day at most (offline time counts) |
| Event boss | 25 for the first win of the day, 5 after |
| Weekly Trial | 50 per fight won (Bronze, Silver, Gold): 150 a week |
| Event objectives | depends on the event |

## Duplicates

A card of the same species and edition you already own turns into **fragments**: 40 (A), 15 (B) or 5 (C).

## Event exchange

5 Reserve B cards of the event drawn in the Draft (not locked, not bought at the Market) can be exchanged for 1 Reserve A card of the open week, drawn as in the Draft. Unequipped cards go first, then the weakest, after you confirm; an equipped card taken leaves the base card in its place. 2 exchanges per event. A Reserve A card takes ~20 draws, 5 Reserve B cards ~18: a fair trade that never beats the Draft.

## Technical guarantees

- A draw is **saved before the reveal**: closing the game at the wrong time loses nothing, the reveal comes back on load.
- A double click never draws twice.
- **History** of the last 100 draws, **odds** shown card by card.

!!! tip "New in 7.13"
    An event's Drafts stay open side by side (Week 1, Week 2 tabs); since 7.17, week 1 closes 2 days before the event ends. A draw takes a **Draft ticket** (100 cristaux, bought by 1 or 10); without one it buys it on the spot. Odds and earnings are behind the small "i".
