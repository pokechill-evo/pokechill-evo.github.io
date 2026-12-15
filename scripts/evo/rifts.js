// ---- Pokechill Evo: Mega-dimension rifts (player feedback, 15/12) ----
// Five tiers of rifts, plus an event rift. Each day every tier opens on one Pokemon (the same for everyone);
// you fight it alone, at a high level. The first win over a Pokemon gives it to you (for a Mega with a stone
// in the game: the stone and the base Pokemon); a tier opens after a win in the tier below.
// 1: cover legendaries · 2: Legends Z-A Megas (not Zygarde, Zeraora, Heatran nor the Z Megas)
// 3: Gigantamax forms (not Urshifu, Melmetal), each first win also gives a Max Mushroom; 3 mushrooms = a
//    Gigantamax of your choice · 4: fusions (Necrozma, Kyurem, Calyrex: the game has no fusion items, so the
//    fused Pokemon itself) · 5: Mega Rayquaza, Mega Zygarde, Ultra Necrozma (Eternamax is not in the game)
// Event rift: one mythical Pokemon per week. After a Pokemon is yours, the tier's first win of the day pays cristaux.

const EVO_RIFTS = [
  { lvl: 100, cr: 10, pool: ["mewtwo", "lugia", "hoOh", "groudon", "kyogre", "rayquaza", "dialga", "palkia", "giratina", "reshiram", "zekrom", "kyurem", "xerneas", "yveltal", "zygarde50", "solgaleo", "lunala", "necrozma", "zacian", "zamazenta", "eternatus", "calyrex", "koraidon", "miraidon", "terapagos"] },
  { lvl: 110, cr: 20, pool: ["megaClefable", "megaVictreebel", "megaStarmie", "megaDragonite", "megaMeganium", "megaFeraligatr", "megaSkarmory", "megaFroslass", "megaEmboar", "megaExcadrill", "megaEelektross", "megaChandelure", "megaChesnaught", "megaDelphox", "megaGreninja", "megaPyroar", "megaFloette", "megaMalamar", "megaBarbaracle", "megaDragalge", "megaHawlucha", "megaDrampa", "megaFalinks", "megaChimecho", "megaStaraptor", "megaGolurk", "megaMeowstic", "megaCrabominable", "megaGolisopod", "megaScovillain", "megaGlimmora", "megaBaxcalibur", "megaRaichuX", "megaRaichuY"] }, // no mythicals here (Mega Darkrai, Mega Magearna): they belong to the event rift
  { lvl: 120, cr: 30, mush: true, pool: ["venusaurGmax", "charizardGmax", "blastoiseGmax", "butterfreeGmax", "pikachuGmax", "meowthGmax", "machampGmax", "gengarGmax", "kinglerGmax", "laprasGmax", "eeveeGmax", "snorlaxGmax", "garbodorGmax", "rillaboomGmax", "cinderaceGmax", "inteleonGmax", "corviknightGmax", "orbeetleGmax", "drednawGmax", "coalossalGmax", "appletunGmax", "sandacondaGmax", "toxtricityGmax", "centiskorchGmax", "hattereneGmax", "grimmsnarlGmax", "alcremieGmax", "copperajahGmax", "duraludonGmax"] },
  { lvl: 130, cr: 40, pool: ["necrozmaDuskMane", "necrozmaDawnWings", "kyuremBlack", "kyuremWhite", "calyrexIce", "calyrexShadow"] },
  { lvl: 140, cr: 50, pool: ["megaRayquaza", "megaZygarde", "ultraNecrozma"] },
]
const EVO_RIFT_EVENT = { lvl: 120, cr: 30, pool: ["mew", "celebi", "jirachi", "deoxys", "manaphy", "darkrai", "shaymin", "arceus", "victini", "keldeo", "meloetta", "genesect", "diancie", "hoopa", "volcanion", "magearna", "marshadow", "zeraora", "meltan", "zarude"] }
const EVO_MUSH_FOR_GMAX = 3
const EVO_MUSH_ICO = `<img class="evo-ico" src="img/items/mixedMushrooms.png" alt="">`

function evoRiftPool(r) { return r.pool.filter((id) => pkmn[id]?.bst) }
function evoRiftState() { const s = evoState(); s.rifts ||= { won: {}, tiers: {}, day: -1, paid: {}, mush: 0 }; const r = s.rifts; if (r.day !== evoEdDay()) Object.assign(r, { day: evoEdDay(), paid: {} }); return r }
// Today's Pokemon of a tier (event rift: this week's), the same for everyone.
function evoRiftToday(i) {
  const r = i === "ev" ? EVO_RIFT_EVENT : EVO_RIFTS[i], pool = evoRiftPool(r)
  return pool[evoHash(i === "ev" ? `ev:${evoWeekIndex()}` : `${i}:${evoEdDay()}`) % pool.length]
}
// Feedback 15/12 ("too easy, and no requirement"): the rifts open with the game's Mega-Dimension (Brendan beaten),
// levels went up by 20 and the rift Pokemon gets back up once at full health (two lives).
function evoRiftsUnlocked() { return !!areas.vsLegendTrainerBrendan?.defeated || !!evoState().admin }
function evoRiftOpen(i, st = evoRiftState()) { return evoRiftsUnlocked() && (i === 0 || (i === "ev" ? !!st.tiers[0] : !!st.tiers[i - 1])) }
// The Mega stone of a Mega, when the game has one (it then evolves the base Pokemon).
function evoMegaStone(mega) { return Object.keys(item).find((k) => { try { return item[k].evo && item[k].heldBonusPkmn?.() === mega } catch (e) { return false } }) }

function evoRiftBattle(i) {
  if (!evoRiftOpen(i)) return false
  const r = i === "ev" ? EVO_RIFT_EVENT : EVO_RIFTS[i], sp = evoRiftToday(i)
  const area = evoSocArea("evoRift", t("rift.name", { name: format(sp) }), "shadow")
  evoSocFill(area, [{ sp, lvl: r.lvl, mv: [] }])
  area.background = "dimension1"
  area.evoLives = { sp, lvl: r.lvl, n: 1 }
  evoSocStart("evoRift", { kind: "rift", i, sp, day: evoEdDay() })
  return true
}
function evoRiftWin(run) {
  const st = evoRiftState(), r = run.i === "ev" ? EVO_RIFT_EVENT : EVO_RIFTS[run.i], sp = run.sp
  st.tiers[run.i] = true
  const got = []
  if (!st.won[sp]) {
    st.won[sp] = Date.now()
    const stone = /^mega/.test(sp) && evoMegaStone(sp)
    if (stone) {
      const base = sp.replace(/^mega/, "").replace(/[XY]$/, ""), baseId = base[0].toLowerCase() + base.slice(1)
      evoGive(stone, 1); got.push(format(stone))
      if (pkmn[baseId] && !(pkmn[baseId].caught > 0)) { givePkmn(pkmn[baseId], 1); got.push(format(baseId)) }
    } else { givePkmn(pkmn[sp], 1); pkmn[sp].newPokemon = true; got.push(format(sp)) }
    if (r.mush) { st.mush++; got.push(t("rift.mush1")) }
  } else if (!st.paid[run.i]) { st.paid[run.i] = true; got.push(`${evoCristauxGain(r.cr)} ${t("evb.cristaux")}`) }
  evoToast(`${evoSprite(sp)}<span>${t("rift.won")}${got.length ? " +" + got.join(", +") : ""}</span>`, "gold", true)
}
// 3 Max Mushrooms: a Gigantamax form the player does not have yet.
function evoMushTrade(sp) {
  const st = evoRiftState()
  if (st.mush < EVO_MUSH_FOR_GMAX || !evoRiftPool(EVO_RIFTS[2]).includes(sp) || pkmn[sp].caught > 0) return false
  st.mush -= EVO_MUSH_FOR_GMAX
  givePkmn(pkmn[sp], 1); pkmn[sp].newPokemon = true
  st.won[sp] ||= Date.now()
  saveGame()
  evoToast(`${evoSprite(sp)}<span>${t("rift.gmaxGot", { name: format(sp) })}</span>`, "gold", true)
  return true
}
{
  const base = evoSocResult
  evoSocResult = function (area, won) {
    const run = evoState().socRun
    if (area?.id === "evoRift" && run?.kind === "rift") { evoState().socRun = null; if (won) evoRiftWin(run); saveGame(); return }
    return base(area, won)
  }
}
window.addEventListener("load", () => { if (saved?.lastAreaJoined === "evoRift") saved.lastAreaJoined = undefined })

let evoRiftView = { gmax: false }
function evoRiftsTab() {
  const st = evoRiftState()
  const row = (i) => {
    const r = i === "ev" ? EVO_RIFT_EVENT : EVO_RIFTS[i], sp = evoRiftToday(i), open = evoRiftOpen(i, st), mine = !!st.won[sp]
    const pool = evoRiftPool(r), have = pool.filter((p) => st.won[p]).length
    const reward = !mine ? t(/^mega/.test(sp) && evoMegaStone(sp) ? "rift.rewardStone" : "rift.rewardPkmn", { name: format(/^mega/.test(sp) && evoMegaStone(sp) ? evoMegaStone(sp) : sp) }) + (r.mush ? ` + ${EVO_MUSH_ICO}` : "")
      : st.paid[i] ? t("rift.paid") : t("rift.daily", { n: r.cr })
    return `<div class="evo-rift ${open ? "" : "locked"}">
      <div class="evo-rift-stars">${i === "ev" ? t("rift.event") : "★".repeat(i + 1)}</div>
      <div class="evo-rift-sp">${evoSprite(sp, 4)}</div>
      <div class="evo-rift-info"><b>${format(sp)}</b> <small>${t("evb.lvl", { lvl: r.lvl })}</small>
        <div class="evo-hint">${t("rift.tier." + i)} · ${t("rift.have", { n: have, total: pool.length })}</div>
        <div class="evo-hint">${reward}</div></div>
      ${open ? `<div class="evo-btn" onclick="evoRiftBattle(${i === "ev" ? "'ev'" : i})">${t("rift.enter")}</div>` : `<span class="evo-hint">${t("rift.locked")}</span>`}</div>`
  }
  const gmaxList = evoRiftPool(EVO_RIFTS[2]).filter((sp) => !(pkmn[sp].caught > 0))
  const gmax = evoRiftView.gmax && st.mush >= EVO_MUSH_FOR_GMAX ? `<div class="evo-rift-gmax">${gmaxList.map((sp) => `<div class="evo-rift-pick" onclick="evoMushTrade('${sp}'); evoRiftView.gmax = false; evoRenderPanel()">${evoSprite(sp, 3)}<small>${format(sp)}</small></div>`).join("")}</div>` : ""
  if (!evoRiftsUnlocked()) return `<div class="evo-rift-lock"><img src="img/items/dimensionalStatue.png" alt=""><h3>${t("tab.rifts")}</h3><p>${t("rift.needDim")}</p></div>`
  return `<div class="evo-hint">${t("rift.intro")}</div>
    ${[0, 1, 2, 3, 4].map(row).join("")}${row("ev")}
    <div class="evo-rift-mush">${EVO_MUSH_ICO} ${t("rift.mush", { n: st.mush, need: EVO_MUSH_FOR_GMAX })}
      ${st.mush >= EVO_MUSH_FOR_GMAX && gmaxList.length ? `<div class="evo-btn" onclick="evoRiftView.gmax = !evoRiftView.gmax; evoRenderPanel()">${t("rift.choose")}</div>` : ""}</div>${gmax}`
}

// ---- starters in the zones: each starter joins the rare spawns of one of the 3 easiest wild areas of its type ----
const EVO_STARTERS = ["bulbasaur", "charmander", "squirtle", "chikorita", "cyndaquil", "totodile", "treecko", "torchic", "mudkip", "turtwig", "chimchar", "piplup", "snivy", "tepig", "oshawott", "chespin", "fennekin", "froakie", "rowlet", "litten", "popplio", "grookey", "scorbunny", "sobble", "sprigatito", "fuecoco", "quaxly"]
function evoStarterZones() {
  const wild = Object.keys(areas).filter((a) => areas[a].type === "wild" && !areas[a].evoZone && areas[a].spawns && areas[a].rotation !== undefined)
  const out = {}, seen = {}
  for (const sp of EVO_STARTERS) {
    if (!pkmn[sp]) continue
    const homes = wild.filter((a) => expeditionAreaType(a) === pkmn[sp].type[0]).sort((a, b) => areas[a].level - areas[b].level || (a < b ? -1 : 1))
    const n = (seen[pkmn[sp].type[0]] = (seen[pkmn[sp].type[0]] || 0) + 1) - 1
    const home = homes[n % Math.max(1, Math.min(3, homes.length))] // spread over the 3 easiest zones of the type
    if (!home) continue
    const sp_ = areas[home].spawns
    sp_.rare = [].concat(sp_.rare || [])
    if (!sp_.rare.includes(pkmn[sp])) sp_.rare.push(pkmn[sp])
    out[sp] = home
  }
  return out
}
evoStarterZones()

{ // second life: when the rift Pokemon falls, it comes back once at full health (same hook as the bosses' 7th)
  const base = evoBossNextPhase
  evoBossNextPhase = function (area) {
    if (area?.id === "evoRift" && area.evoLives?.n > 0) {
      const l = area.evoLives
      l.n--
      evoSocFill(area, [{ sp: l.sp, lvl: l.lvl, mv: [] }])
      evoBossBanner(format(l.sp), t("rift.again"), l.sp)
      return true
    }
    return base.apply(this, arguments)
  }
}
{ // the menu tile looks locked until the rifts open, like the game's own locked menus
  const base = openMenu
  openMenu = function () { const r = base.apply(this, arguments); document.getElementById("menu-item-rifts")?.classList.toggle("menu-item-locked", !evoRiftsUnlocked()); return r }
}
