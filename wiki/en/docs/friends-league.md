# <img class="px" src="/pokechill-evo/img/items/heartScale.png" alt="" style="height:1.4em;vertical-align:middle"> Friends and League

!!! warning "Paused since 7.9"
    The Friends and League tabs are out of the game for now: fighting a friend's team is not really playing together, and the League needs real players. Codes and results already recorded stay in the save.

!!! success "Confirmed — `scripts/evo/social.js`, battles tested in the real engine"

## Friends

![Friends screen](img/friends.jpg){ .shot }

<ol class="evo-steps">
<li>Open <b>Friends</b> and copy <b>your friend code</b>, for example <code>PK-PV953-HDK6K-KWYET-TZH9A-9AHWS-K9FR</code>.</li>
<li>Send it to a friend (Discord, message...).</li>
<li>They paste it in <b>Add a friend</b>, with your name if they like.</li>
<li>They can then start a <b>friendly battle</b> against your team.</li>
</ol>

- The code holds **your current team and its level**: from 11 characters (1 Pokémon) to 29 (6 Pokémon). Send it again when your team changes: pasting a code again updates the team and keeps the name.
- 50 friends at most. A damaged or unknown code is refused with a clear message.

### Friendly battle

- Your friend fights your team **like any trainer of the game**: same species, one level for the whole team (the highest), moves chosen by the game.
- **No reward, no ranking**; wins and losses are counted per friend.
- **One voluntary switch every 15 seconds.** Replacing a fainted Pokémon is always allowed.

!!! info "No server"
    Pokechill Evo is a web page with no server: **friend requests**, **online status** and a **ranking between players** are not possible yet.

## <img class="px" src="/pokechill-evo/img/items/dimensionalCrown.png" alt="" style="height:1.3em;vertical-align:middle"> AI League

![League screen](img/league.jpg){ .shot }

Every opponent is an **AI trainer**, always marked <span class="tag ai">AI</span>. It is a solo ranking.

| Division | Tiers | Opponent level | Opponent Pokémon |
|---|---|---|---|
| Beginner | III · II · I | 15 / 20 / 25 | 3 |
| Fighter | III · II · I | 30 / 35 / 40 | 4 |
| Expert | III · II · I | 48 / 54 / 60 | 5 |
| Master | III · II · I | 66 / 72 / 78 | 6 |
| Champion | III · II · I | 84 / 90 / 96 | 6 |
| Legend | — | 115 | 6 |

- **Win: +25 points. Defeat or retreat: −15.** 100 points per tier.
- You **never drop below a division you reached** during the season.
- **One season a month**: each new season starts at the beginning of the division below.
- Losing and retrying meets **the same trainer**; a win moves on to the next.
- Current reward: a **title** for each new division reached.
- Same switch rule as friendly battles: one voluntary switch every 15 s.

!!! warning "Values to be confirmed"
    League points, levels and rewards are starting values.
