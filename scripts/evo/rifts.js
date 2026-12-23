// ---- Pokechill Evo: Mega-dimension rifts (15/12) ----
// Five tiers of rifts, plus an event rift. Each day every tier opens on one Pokemon (the same for everyone);
// you fight it alone, at a high level. The first win over a Pokemon gives it to you (for a Mega with a stone
// in the game: the stone and the base Pokemon); a tier opens after a win in the tier below.
// 1: Legends Z-A Megas · 2: cover legendaries (swapped on 19/12, the legendaries are stronger). Megas (not Zygarde, Zeraora, Heatran, Magearna nor the Z Megas:
//    mythicals and legendaries stay out of this tier, 16/12)
// 3: Gigantamax forms (not Urshifu, Melmetal), each first win also gives a Max Mushroom; 3 mushrooms = a
//    Gigantamax of your choice · 4: fusions (Necrozma, Kyurem, Calyrex: the fused Pokemon itself; 22/12: each
//    drops its own item, Rusted Sword..., see EVO_RIFT_HELD) · 5: Mega Rayquaza, Mega Zygarde, Ultra Necrozma, Eternamax Eternatus (22/12)
// Event rift: one mythical Pokemon per week. After a Pokemon is yours, the tier's first win of the day pays cristaux.

const EVO_RIFTS = [
  { lvl: 100, bars: 2, hp: 139300, cr: 5, pool: ["megaClefable", "megaVictreebel", "megaStarmie", "megaDragonite", "megaMeganium", "megaFeraligatr", "megaSkarmory", "megaFroslass", "megaEmboar", "megaExcadrill", "megaEelektross", "megaChandelure", "megaChesnaught", "megaDelphox", "megaGreninja", "megaPyroar", "megaFloette", "megaMalamar", "megaBarbaracle", "megaDragalge", "megaHawlucha", "megaDrampa", "megaFalinks", "megaChimecho", "megaStaraptor", "megaGolurk", "megaMeowstic", "megaCrabominable", "megaGolisopod", "megaScovillain", "megaGlimmora", "megaBaxcalibur", "megaTatsugiri", "megaSamurott", "megaRaichuX", "megaRaichuY", "megaScolipede", "megaScrafty"] },
  { lvl: 100, bars: 4, hp: 398000, cr: 10, pool: ["mewtwo", "lugia", "hooh", "groudon", "kyogre", "rayquaza", "dialga", "palkia", "giratina", "reshiram", "zekrom", "kyurem", "xerneas", "yveltal", "zygarde50", "solgaleo", "lunala", "necrozma", "zacian", "zamazenta", "eternatus", "koraidon", "miraidon", "terapagos"] },   { lvl: 100, bars: 4, hp: 550000, cr: 15, mush: true, pool: ["venusaurGmax", "charizardGmax", "blastoiseGmax", "butterfreeGmax", "pikachuGmax", "meowthGmax", "machampGmax", "gengarGmax", "kinglerGmax", "laprasGmax", "eeveeGmax", "snorlaxGmax", "garbodorGmax", "rillaboomGmax", "cinderaceGmax", "inteleonGmax", "corviknightGmax", "orbeetleGmax", "drednawGmax", "coalossalGmax", "appletunGmax", "sandacondaGmax", "toxtricityGmax", "centiskorchGmax", "hattereneGmax", "grimmsnarlGmax", "alcremieGmax", "copperajahGmax", "duraludonGmax"] },
  // 17/12 (tester's list): forms that are in the game's data but could be obtained nowhere join tiers 4 and 5.
  { lvl: 100, bars: 5, hp: 800000, cr: 20, pool: ["necrozmaDuskMane", "necrozmaDawnWings", "kyuremBlack", "kyuremWhite", "calyrexIce", "calyrexShadow", "dialgaOrigin", "palkiaOrigin", "giratinaOrigin", "megaLatios", "megaLatias", "megaHeatran", "urshifuSingleGmax", "urshifuRapidGmax", "zacianCrowned", "zamazentaCrowned"] },
  { lvl: 100, bars: 5, hp: 1000000, pow: 1.15, cr: 25, pool: ["megaRayquaza", "megaZygarde", "ultraNecrozma", "groudonPrimal", "kyogrePrimal", "megaMewtwoX", "megaMewtwoY", "terapagosStellar", "eternatusEternamax"] },
]
// 22/12 (tester): health bars raised, 4 for tiers 2-3 and the event, 5 for tiers 4-5 (Mega Gyarados beat them all).
// Daily cristaux halved on 15/12 (tools/economy-sim-1215.js: the rifts were the biggest source, 180 a day).
const EVO_RIFT_EVENT = { lvl: 100, bars: 4, hp: 800000, cr: 15, pool: ["mew", "celebi", "jirachi", "deoxys", "manaphy", "darkrai", "shaymin", "arceus", "victini", "keldeo", "meloetta", "genesect", "diancie", "hoopa", "volcanion", "magearna", "marshadow", "zeraora", "meltan", "zarude"] }
// 17/12: each 5-star raid has its own permanent battle condition (the game's field effects), shown before the fight.
const EVO_RIFT_FIELD = { megaRayquaza: "deltaStream", megaZygarde: "coarseSandstorm", ultraNecrozma: "ironBody", groudonPrimal: "harshSun", kyogrePrimal: "heavyRain", megaMewtwoX: "reverseField", megaMewtwoY: "wonderWard", terapagosStellar: "neutralisingGas", eternatusEternamax: "noMercy" }
function evoRiftField(sp) { const f = EVO_RIFT_FIELD[sp]; return f && field[f] ? f : null }
const EVO_MUSH_FOR_GMAX = 3
const EVO_MUSH_ICO = `<img class="evo-ico" src="img/items/mixedMushrooms.png" alt="">`

// 22/12: ★ and ★★ were swapped by mistake for a few hours (they had been swapped on 19/12 already): put back.
// Only a save that went through the swap (sw1222) is swapped back. What it had opened stays open.
function evoRiftSwap1222(r) {
  if (r.sw1222b) return
  r.sw1222b = 1
  if (!r.sw1222) return
  for (const o of [r.tiers, r.paid]) if (o) [o[0], o[1]] = [o[1], o[0]]
  if (r.tiers[1]) r.tiers[0] = true
}
// 22/12 (tester's list): these are listed but have no sprite (img/pkmn/sprite) yet, most no data either: never drawn.
const EVO_RIFT_NEEDS_SPRITE = ["megaTatsugiri", "megaMeowstic", "megaSamurott", "megaGolisopod"]
function evoRiftPool(r) { return r.pool.filter((id) => pkmn[id]?.bst && !EVO_RIFT_NEEDS_SPRITE.includes(id)) }
function evoRiftState() { const s = evoState(); s.rifts ||= { won: {}, tiers: {}, day: -1, paid: {}, mush: 0 }; const r = s.rifts; if (r.day !== evoEdDay()) Object.assign(r, { day: evoEdDay(), paid: {} }); evoRiftSwap1222(r); return r }
// Today's Pokemon of a tier (event rift: this week's), the same for everyone.
// 15/12: the event rift holds the mythical its event names (data/events.json "riftMythic": Manaphy for
// winter...); an event without one has no event rift.
function evoRiftMythic() { try { const sp = evoCurrentEvent()?.riftMythic; return pkmn[sp] ? sp : null } catch (e) { return null } }
function evoRiftToday(i) {
  if (i === "ev") return evoRiftMythic()
  const r = EVO_RIFTS[i], pool = evoRiftPool(r)
  return pool[evoHash(i === "ev" ? `ev:${evoWeekIndex()}` : `${i}:${evoEdDay()}`) % pool.length]
}
// Feedback 15/12 ("too easy, and no requirement"): the rifts open with the game's Mega-Dimension (Brendan beaten),
// and are fought like the game's own Mega-Showdowns: level 100, 2 to 4 health bars (the game's tier2-4 difficulty).
const EVO_RIFT_DIFF = { 2: typeof tier2difficulty !== "undefined" ? tier2difficulty : 70, 3: typeof tier3difficulty !== "undefined" ? tier3difficulty : 200, 4: typeof tier4difficulty !== "undefined" ? tier4difficulty : 600, 5: typeof tier5difficulty !== "undefined" ? tier5difficulty : 1200 }
function evoRiftsUnlocked() { return !!areas.vsLegendTrainerBrendan?.defeated || !!evoState().admin }
function evoRiftOpen(i, st = evoRiftState()) { if (i === "ev") return !!evoRiftMythic() /* open to all, in the Event panel (decision 15/12) */; return evoRiftsUnlocked() && (i === 0 || (i === "ev" ? !!st.tiers[0] : !!st.tiers[i - 1])) }
// The Mega stone of a Mega, when the game has one (it then evolves the base Pokemon).
function evoMegaBase(mega) { if (!/^mega/.test(mega)) return null; const b = mega.replace(/^mega/, "").replace(/[XY]$/, ""), id = b[0].toLowerCase() + b.slice(1); return pkmn[id] ? id : null }
function evoMegaStone(mega) { return Object.keys(item).find((k) => { try { return item[k].evo && item[k].heldBonusPkmn?.() === mega } catch (e) { return false } }) }

// 19/12 (tester): every win over the stronger version gives a stone, up to the game's maximum (20 stones = full held bonus).
// 22/12 (tester): what a rift Pokemon drops: a Mega its stone, a 4-star Pokemon its own item (Rusted Sword...).
function evoRiftDrop(sp) { if (/^mega/.test(sp)) return evoMegaStone(sp) || null; const h = EVO_RIFT_HELD[sp]; return h && item[h]?.heldBonusPkmn ? h : null }
function evoRiftStoneDue(sp, st = evoRiftState()) { const stone = evoRiftDrop(sp); return !!stone && !evoItemFull(stone) }
function evoRiftHard(sp, st = evoRiftState()) { return !!st.won[sp] && evoRiftStoneDue(sp, st) }
// 23/12: HP per star, no longer per bar count (★ to ★★ was a wall: 139 300 then 800 000). The stronger ★ keeps its 3-bar HP.
const evoRiftHp = (r, hard) => hard && r.bars < 4 ? 398000 : r.hp
const evoRiftBars = (r, hard) => hard ? Math.min(5, Math.max(3, r.bars + 1)) : r.bars // health bars of the fight (card and battle)
// 19/12 (tester: "I bring one Ghost type and the fight is over"): the moves were drawn at random. They are now chosen:
// the strongest move first, then each time the one that most improves the damage against every possible typing.
// The same set for everyone. Moves that weaken their user are left out.
const EVO_RIFT_MOVES = {}
function evoRiftMoves(sp, split = "") {
  if (EVO_RIFT_MOVES[sp + split]) return EVO_RIFT_MOVES[sp + split]
  const p = pkmn[sp], hits = (m) => m.multihit ? (m.multihit[0] + m.multihit[1]) / 2 : 1
  const ids = Object.keys(move).filter((k) => { const m = move[k]; return m.power > 0 && (!split || m.split === split) && (m === p.signature || m.moveset?.includes("all") || p.type.some((tp) => m.moveset?.includes(tp))) && !/(down\d|confused|burn)['"`]\s*,\s*['"`](self|team)/.test(String(m.hitEffect || "")) })
  const val = (m, type) => (m.power * hits(m) + Math.max(0, (m.split === "physical" ? p.bst.atk : p.bst.satk) * 30 - 90)) * (p.type.includes(m.type) ? 1.5 : 1) * typeEffectiveness(m.type, type) * 2000 / (m.timer || 2000)
  const foes = EVO_TYPES.flatMap((a, i) => EVO_TYPES.slice(i).map((b) => a === b ? [a] : [a, b]))
  const best = foes.map(() => 0), out = []
  while (out.length < 4) {
    // the square root makes covering a typing that walls the set worth more than hitting a weak one harder
    const gain = (k) => foes.reduce((n, f, i) => n + Math.sqrt(Math.max(best[i], val(move[k], f))), 0) + foes.reduce((n, f) => n + val(move[k], f), 0) / 1000
    const left = ids.filter((k) => !out.includes(k) && !out.some((o) => move[o].type === move[k].type))
    if (!left.length) break
    const k = left.map((x) => [gain(x), x]).sort((a, b) => b[0] - a[0] || (a[1] < b[1] ? -1 : 1))[0][1]
    out.push(k); foes.forEach((f, i) => { best[i] = Math.max(best[i], val(move[k], f)) })
  }
  return (EVO_RIFT_MOVES[sp + split] = out)
}
// 23/12 (tester): the rift bosses open with a setup move that fits their best attacking stat and type (the game's
// moves), then their 3 best attacks. The wild side plays its moves in order, so the boost comes first.
// 22/12 (tester: Necrozma hit too weakly): with equal attacking stats the boost was Attack and the attacks special.
// The boss now only uses attacks of the split its setup move boosts.
function evoRiftSplit(sp) { const b = pkmn[sp].bst; return b.atk > b.satk || (b.atk === b.satk && pkmn[sp].type.includes("dragon")) ? "physical" : b.atk < b.satk ? "special" : move[evoRiftMoves(sp)[0]].split }
function evoRiftSetup(sp) {
  const p = pkmn[sp], phys = evoRiftSplit(sp) === "physical", has = (tp) => p.type.includes(tp)
  const id = phys ? (has("dragon") ? "dragonDance" : has("fighting") ? "bulkUp" : "swordsDance") : (has("bug") ? "quiverDance" : has("psychic") || has("fairy") ? "calmMind" : "nastyPlot")
  return move[id] ? id : null
}
function evoRiftBossMoves(sp) { const s = evoRiftSetup(sp), mv = evoRiftMoves(sp); return s ? [s, ...[...new Set([...evoRiftMoves(sp, evoRiftSplit(sp)), ...mv])].slice(0, 3)] : mv }
let evoRiftFrom = null
function evoRiftBattle(i) {
  if (!evoRiftOpen(i)) return false
  const r = i === "ev" ? EVO_RIFT_EVENT : EVO_RIFTS[i], sp = evoRiftToday(i)
  if (!sp) return false
  const area = evoSocArea("evoRift", t("rift.name", { name: format(sp) }), "shadow")
  evoSocFill(area, [{ sp, lvl: r.lvl, mv: evoRiftBossMoves(sp) }])
  area.background = "dimension1"
  const f = evoRiftField(sp)
  area.fieldEffect = f ? [field[f].id] : undefined // the area is reused: always reset
  const hard = evoRiftHard(sp) // 16/12: the stone is won against a stronger version, one more health bar (3 at least)
  area.difficulty = EVO_RIFT_DIFF[evoRiftBars(r, hard)] // the number of bars shown
  area.evoHp = evoRiftHp(r, hard) // lower than the game's raids at 4-5 bars
  area.evoPow = r.pow // the area is reused: always reset
  evoRiftFrom = i
  evoSocStart("evoRift", { kind: "rift", i, sp, day: evoEdDay(), hard })
  return true
}
function evoRiftWin(run) {
  const st = evoRiftState(), r = run.i === "ev" ? EVO_RIFT_EVENT : EVO_RIFTS[run.i], sp = run.sp
  st.tiers[run.i] = true
  const got = [], first = !st.won[sp], drop = evoRiftDrop(sp)
  let gave = false
  // 23/12: the end screen gives a newPokemon (caught, moves, "New!"), as for the game's trainer rewards; givePkmn too counted it twice ("IVs up!")
  if (first) {
    st.won[sp] = Date.now()
    const stone = /^mega/.test(sp) && drop, baseId = stone && evoMegaBase(sp)
    if (stone) { // a Mega with a stone: its base Pokemon (the stone makes it Mega)
      if (baseId && !(pkmn[baseId].caught > 0)) { pkmn[baseId].newPokemon = true; got.push(format(baseId)) }
    } else if (run.i === 0 && evoMegaBase(sp)) { // 15/12: a Z-A Mega with no stone in the game gives its normal form only
      const b = evoMegaBase(sp)
      if (!(pkmn[b].caught > 0)) { pkmn[b].newPokemon = true }
      got.push(format(b))
    } else if (r.mush && /Gmax$/.test(sp) && pkmn[sp.replace(/Gmax$/, "")]) { // 15/12: the base form, the Gigantamax form comes from Max Mushrooms
      const b = sp.replace(/Gmax$/, "")
      if (!(pkmn[b].caught > 0)) { pkmn[b].newPokemon = true }
      got.push(format(b))
    } else { pkmn[sp].newPokemon = true; got.push(format(sp)) }
    if (r.mush) { st.mush++; got.push(t("rift.mush1")) }
  }
  // 22/12 (tester): the first win gives the stone (or the 4-star item) too, then each win over the stronger version
  if ((first || run.hard) && evoRiftStoneDue(sp, st)) { evoGive(drop, 1); gave = true; got.push(`${format(drop)} (${Math.min(20, item[drop].got)}/20)`) }
  if (first || !st.paid[run.i]) { evoGive("whiteApricorn", 1); got.push(format("whiteApricorn")) } // 22/12: they came from the old Mega-Showdowns
  if (!first && !st.paid[run.i]) { st.paid[run.i] = true; got.push(`${evoCristauxGain(r.cr)} ${t("evb.cristaux")}`) }
  const held = evoRiftHeld(sp) // its held item, once (also for a Pokemon beaten before 18/12)
  if (held && !st.held?.[sp]) { (st.held ||= {})[sp] = true; if (!(gave && held === drop)) { evoGive(held, 1); got.push(format(held)) } }
  evoToast(`${evoSprite(sp)}<span>${t("rift.won")}${got.length ? " +" + got.join(", +") : ""}</span>`, "gold", true)
}
// 3 Max Mushrooms: a Gigantamax form the player does not have yet.
function evoMushTrade(sp) {
  const st = evoRiftState()
  if (st.mush < EVO_MUSH_FOR_GMAX || !evoRiftPool(EVO_RIFTS[2]).includes(sp) || pkmn[sp].caught > 0) return false
  st.mush -= EVO_MUSH_FOR_GMAX
  givePkmn(pkmn[sp], 1)
  st.won[sp] ||= Date.now()
  saveGame()
  evoToast(`${evoSprite(sp)}<span>${t("rift.gmaxGot", { name: format(sp) })}</span>`, "gold", true)
  return true
}
// 18/12 (tester's idea, validated): the Max Soup. 3 Max Mushrooms cook one; it is an evolution item like a Mega
// stone: used from the bag on a Pokemon you have, it unlocks that Pokemon's Gigantamax form (the game's own flow).
// It replaces "3 mushrooms = a Gigantamax of your choice" (evoMushTrade, kept for old calls).
item.maxSoup = { id: "maxSoup", evo: true, got: 0, newItem: 0, info: () => t("soup.info", { lvl: wildAreaLevel2 }) }
if (typeof EVO_FR_NAMES === "object") EVO_FR_NAMES.item.maxSoup ||= "Maxi Soupe"
// 18/12 (tester's idea, validated): each 4-star rift Pokemon holds one of the game's held items, shown before the
// fight. The engine has no enemy held items, so the item's effect is the game's own enemy stat boost (x1.5), kept on
// for the whole fight. The first win against it (or the next one, for a Pokemon already beaten) gives that item.
// 22/12 (tester): the tester's Pokemon hold their own item instead (the 3 Megas: their stone). Each boosts its
// Pokemon's damage when held, like a Mega stone (explore.js heldBonusPkmn / heldBonusAlso for the 2 forms).
const EVO_RIFT_HELD = { urshifuSingleGmax: "maxHoney", urshifuRapidGmax: "maxHoney", necrozmaDuskMane: "nSolarizer", necrozmaDawnWings: "nLunarizer", kyuremBlack: "dnaSplicer", kyuremWhite: "dnaSplicer", calyrexIce: "reinsOfUnity", calyrexShadow: "reinsOfUnity", dialgaOrigin: "assaultVest", palkiaOrigin: "choiceSpecs", giratinaOrigin: "lifeOrb", megaLatios: "latiosite", megaLatias: "latiasite", megaHeatran: "heatranite", zacianCrowned: "rustedSword", zamazentaCrowned: "rustedShield" }
// the enemy's boost in the fight (the engine has no enemy held items), and the text it shares with a generic item
const EVO_HELD_LIKE = { maxHoney: "lifeOrb", nSolarizer: "choiceBand", nLunarizer: "choiceSpecs", dnaSplicer: "lifeOrb", reinsOfUnity: "lifeOrb", latiosite: "choiceSpecs", latiasite: "assaultVest", heatranite: "choiceSpecs", rustedSword: "choiceBand", rustedShield: "assaultVest" }
const EVO_HELD_BUFFS = { choiceBand: ["atkup1"], choiceSpecs: ["satkup1"], assaultVest: ["sdefup1"], lifeOrb: ["atkup1", "satkup1"] }
for (const k in EVO_HELD_LIKE) EVO_HELD_BUFFS[k] = EVO_HELD_BUFFS[EVO_HELD_LIKE[k]]
const EVO_SIG_ITEMS = { rustedSword: ["zacianCrowned"], rustedShield: ["zamazentaCrowned"], maxHoney: ["urshifuSingleGmax", "urshifuRapidGmax"], dnaSplicer: ["kyuremBlack", "kyuremWhite"],
  nSolarizer: ["necrozmaDuskMane"], nLunarizer: ["necrozmaDawnWings"], reinsOfUnity: ["calyrexIce", "calyrexShadow"] }
const EVO_SIG_NAMES = { rustedSword: ["Rusted Sword", "Épée Rouillée"], rustedShield: ["Rusted Shield", "Bouclier Rouillé"], maxHoney: ["Max Honey", "Maxi Miel"], dnaSplicer: ["DNA Splicers", "Pointeau ADN"],
  nSolarizer: ["N-Solarizer", "Nécrosol"], nLunarizer: ["N-Lunarizer", "Nécroluna"], reinsOfUnity: ["Reins of Unity", "Rênes de l'Unité"] }
for (const id in EVO_SIG_ITEMS) {
  const [main, ...also] = EVO_SIG_ITEMS[id]
  if (item[id] || !pkmn[main]) continue // never override the game
  item[id] = { id, got: 0, newItem: 0, sort: "held", rename: EVO_SIG_NAMES[id][0], heldBonusAlso: also,
    info: function () { return t("rift.sigInfo", { name: EVO_SIG_ITEMS[id].map(format).join(" / "), x: this.heldBonusPower().toFixed(2) }) },
    heldBonusPower: function () { return 1.15 + (0.1 * returnItemLevel(this.id)) },
    heldBonusPkmn: function () { return pkmn[main].id } }
  if (typeof EVO_FR_NAMES === "object") EVO_FR_NAMES.item[id] ||= EVO_SIG_NAMES[id][1]
}
function evoRiftHeld(sp) { const h = EVO_RIFT_HELD[sp]; return h && item[h] ? h : null }
setInterval(() => {
  try {
    const run = evoState().socRun, h = run?.kind === "rift" && saved.currentArea === "evoRift" && evoRiftHeld(run.sp)
    if (!h) return
    let changed = false
    for (const b of EVO_HELD_BUFFS[h]) if (!(wildBuffs[b] > 1)) { wildBuffs[b] = 99; changed = true }
    if (changed) updateWildBuffs()
  } catch (e) {}
}, 400)
function evoSoupCook() {
  const st = evoRiftState()
  if (st.mush < EVO_MUSH_FOR_GMAX) return false
  st.mush -= EVO_MUSH_FOR_GMAX
  evoGive("maxSoup", 1)
  saveGame()
  evoToast(`<img src="img/items/maxSoup.png" style="height:1.8rem"><span>${t("soup.got")}</span>`, "gold", true)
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
// 22/12 (tester): after a rift fight, back to the Mega Dimension and its rifts, not to the expeditions
// 23/12 (tester: "after White Kyurem / Mega Rayquaza, back to the old Mega Dimension"): the menu was drawn before it
// was shown, and evoDimRifts skips a hidden menu, so the game's old portals stayed. Shown first, then drawn.
{
  const base = exitCombat
  exitCombat = function () {
    const last = saved.lastAreaJoined
    const dim = (last === "evoRift" && evoRiftFrom !== null && evoRiftFrom !== "ev") || areas[last]?.type === "dimension"
    const r = base.apply(this, arguments)
    if (dim && typeof updateMegaDimension === "function") { const m = document.getElementById("dimension-menu"); m.style.display = "flex"; m.style.zIndex = "40"; updateMegaDimension() }
    return r
  }
}
// 23/12 (tester): a rift can be fought again from the end screen. The game's rejoin would skip the rift setup
// (run, bars, held item), so it goes back through evoRiftBattle: team choice, then the same rift.
{
  const leave = leaveCombat
  leaveCombat = function () {
    const rift = saved.currentArea === "evoRift"
    const r = leave.apply(this, arguments)
    if (rift && evoRiftFrom !== null && evoRiftOpen(evoRiftFrom) && evoRiftToday(evoRiftFrom)) document.getElementById("area-rejoin").style.display = "flex"
    return r
  }
  const rejoin = rejoinArea
  rejoinArea = function () {
    if (saved.lastAreaJoined === "evoRift" && saved.currentArea === undefined) { const i = evoRiftFrom; exitCombat(); return evoRiftBattle(i) }
    return rejoin.apply(this, arguments)
  }
}
window.addEventListener("load", () => { if (saved?.lastAreaJoined === "evoRift") saved.lastAreaJoined = undefined })

let evoRiftView = { gmax: false }
function evoRiftsTab(only) {
  const st = evoRiftState()
  const row = (i) => {
    const r = i === "ev" ? EVO_RIFT_EVENT : EVO_RIFTS[i], sp = evoRiftToday(i), open = evoRiftOpen(i, st), mine = !!st.won[sp]
    const pool = evoRiftPool(r), have = pool.filter((p) => st.won[p]).length
    const stone = evoRiftDrop(sp), base = stone && (/^mega/.test(sp) ? evoMegaBase(sp) : sp)
    const reward = evoRiftStoneDue(sp, st) ? (!mine && base && !(pkmn[base].caught > 0) ? t("rift.rewardSplit", { name: format(base), stone: format(stone), bars: evoRiftBars(r, true) }) : t(mine ? "rift.rewardStoneNow" : "rift.rewardStone", { name: format(stone), n: Math.min(20, item[stone].got || 0), bars: evoRiftBars(r, true) }))
      : !mine ? t("rift.rewardPkmn", { name: format(/Gmax$/.test(sp) && pkmn[sp.replace(/Gmax$/, "")] ? sp.replace(/Gmax$/, "") : i === 0 && evoMegaBase(sp) ? evoMegaBase(sp) : sp) }) + (r.mush ? ` + ${EVO_MUSH_ICO}` : "")
      : st.paid[i] ? t("rift.paid") : t("rift.daily", { n: r.cr })
    return `<div class="evo-rift ${open ? "" : "locked"}" data-i="${i}">
      <div class="evo-rift-stars">${i === "ev" ? t("rift.event") : "★".repeat(i + 1)}</div>
      <div class="evo-rift-sp">${evoSprite(sp, 4)}</div>
      <div class="evo-rift-info"><b>${format(sp)}</b> <small>${t("evb.lvl", { lvl: r.lvl })}</small> ${evoGenChip(evoGenReco(r.lvl, evoRiftHp(r, evoRiftHard(sp, st)))) /* 22/12: from the fight's real HP */}${evoRiftHard(sp, st) ? ` <span class="evo-rift-hard">${t("rift.hard", { bars: evoRiftBars(r, true) })}</span>` : ""}
        <div class="evo-hint">${t("rift.tier." + i)}${i === "ev" ? "" : ` · ${t("rift.have", { n: have, total: pool.length })}`}</div>
        ${evoRiftHeld(sp) ? `<div class="evo-hint evo-rift-field">${t("rift.held")} <img class="evo-ico" src="img/items/${evoRiftHeld(sp)}.png" alt=""> <b>${format(evoRiftHeld(sp))}</b> (${t("rift.held." + (EVO_HELD_LIKE[evoRiftHeld(sp)] || evoRiftHeld(sp)))})${st.held?.[sp] ? "" : " · " + t("rift.heldWin")}</div>` : ""}
        ${evoRiftField(sp) ? `<div class="evo-hint evo-rift-field">${t("boss.field")} <b>${t("boss.f." + evoRiftField(sp))}</b></div>` : ""}
        <div class="evo-hint">${reward}</div></div>
      ${open ? `<div class="evo-btn" onclick="evoRiftBattle(${i === "ev" ? "'ev'" : i})">${t("rift.enter")}</div>` : `<span class="evo-hint">${t("rift.locked")}</span>`}</div>`
  }
  if (only === "ev") return evoRiftMythic() ? row("ev") : ""
  if (!evoRiftsUnlocked()) return `<div class="evo-rift-lock"><img src="img/items/dimensionalStatue.png" alt=""><h3>${t("tab.rifts")}</h3><p>${t("rift.needDim")}</p></div>`
  return `<div class="evo-hint">${t("rift.intro")}</div>
    ${[0, 1, 2, 3, 4].map(row).join("")}
    <div class="evo-rift-mush">${EVO_MUSH_ICO} ${t("rift.mush", { n: st.mush, need: EVO_MUSH_FOR_GMAX })}
      ${st.mush >= EVO_MUSH_FOR_GMAX ? `<div class="evo-btn" onclick="evoSoupCook(); evoRenderPanel()">${t("soup.cook")}</div>` : ""}</div>`
}

// ---- Guests in the zones (17/12): the zones keep the game's own spawns. The 27 starters and the 13 regional forms
// the shop sold take turns instead: each wild rotation (12 h, the game's own), EVO_GUESTS.n of them, the same for
// everyone, join the rare spawns of the easiest open zone of their type. (Until 17/12 all 40 were there at once.)
const EVO_STARTERS = ["bulbasaur", "charmander", "squirtle", "chikorita", "cyndaquil", "totodile", "treecko", "torchic", "mudkip", "turtwig", "chimchar", "piplup", "snivy", "tepig", "oshawott", "chespin", "fennekin", "froakie", "rowlet", "litten", "popplio", "grookey", "scorbunny", "sobble", "sprigatito", "fuecoco", "quaxly"]
const EVO_SHOP_PKMN = typeof shop === "object" ? Object.keys(shop).filter((k) => shop[k].pkmn && shop[k].category === "pokemon") : []
for (const k of EVO_SHOP_PKMN) shop[k].condition = () => false
const EVO_GUESTS = { n: 4, key: null, placed: {} }
function evoGuestList() { return [...new Set([...EVO_STARTERS, ...EVO_SHOP_PKMN.map((k) => shop[k].pkmn)])].filter((sp) => pkmn[sp]) }
function evoWildRotationNow() {
  let cur = rotationWildCurrent
  if (saved.alternateWildRotation == "true") { cur = rotationWildCurrent - 1; if (cur <= 0) cur = rotationWildMax }
  return cur
}
// Today's guests and their zone: { species: areaId }. Same half-day + rotation -> same answer for everyone.
function evoGuestsPlan(now = Date.now(), rot = evoWildRotationNow()) {
  const open = Object.keys(areas).filter((a) => areas[a].type === "wild" && !areas[a].evoZone && areas[a].spawns && areas[a].rotation == rot)
  const r = mulberry32(Math.floor(now / 43200000) * 7333 + 11), list = evoGuestList(), out = {}
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [list[i], list[j]] = [list[j], list[i]] }
  for (const sp of list) {
    if (Object.keys(out).length >= EVO_GUESTS.n) break
    const tp = pkmn[sp].type.find((x) => open.some((a) => expeditionAreaType(a) === x)) // no Flying zone: 2nd type
    const home = open.filter((a) => expeditionAreaType(a) === tp).sort((a, b) => areas[a].level - areas[b].level || (a < b ? -1 : 1))[0]
    if (home) out[sp] = home
  }
  return out
}
function evoGuestsApply(now = Date.now()) {
  const rot = evoWildRotationNow(), key = Math.floor(now / 43200000) + ":" + rot
  if (EVO_GUESTS.key === key) return EVO_GUESTS.placed
  for (const [sp, a] of Object.entries(EVO_GUESTS.placed)) { const sp_ = areas[a].spawns; sp_.rare = [].concat(sp_.rare || []).filter((p) => p !== pkmn[sp]) }
  const plan = evoGuestsPlan(now, rot), placed = {}
  for (const [sp, a] of Object.entries(plan)) {
    const sp_ = areas[a].spawns
    sp_.rare = [].concat(sp_.rare || [])
    if (sp_.rare.includes(pkmn[sp])) continue // already a native spawn there: never removed later
    sp_.rare.push(pkmn[sp]); placed[sp] = a
  }
  Object.assign(EVO_GUESTS, { key, placed })
  return placed
}
evoGuestsApply()
setInterval(() => { try { evoGuestsApply() } catch (e) {} }, 60000)
{ const base = setWildAreas; setWildAreas = function () { try { evoGuestsApply() } catch (e) {} return base.apply(this, arguments) } }
// ... so the shop's Pokemon category is empty: gone (feedback 16/12).
document.querySelector(`#shop-categories > div[onclick*="'pokemon'"]`)?.remove()

// ---- Rifts inside the game's Mega-Dimension (decision 15/12): one place instead of two ----
// The Mega-Dimension menu (locked until Brendan, like the rifts) shows the game's portals, then the rifts. The
// game's "Dimensional Rift" areas that only hold Magikarp (never filled in) are hidden. The Rifts menu tile is gone.
// The game's own 4 portals (unfinished: two gave a Magikarp) are replaced by the rifts, drawn the same way
// (decision 15/12): one portal per rift, the chosen one detailed below.
const EVO_PORTAL_HUE = { 0: 100, 1: 0, 2: 200, 3: 300, 4: 250, ev: 50 }
function evoDimRifts() {
  const list = document.getElementById("dimension-listing")
  if (!list || document.getElementById("dimension-menu")?.style.display === "none") return
  const st = evoRiftState(), tiers = [0, 1, 2, 3, 4]
  if (!tiers.includes(evoRiftView.sel)) evoRiftView.sel = 0
  const sel = evoRiftView.sel, wrap = document.getElementById("dimension-portal-wrapper")
  if (wrap) wrap.innerHTML = !evoRiftsUnlocked() ? "" : tiers.map((i) => `<div class="dimension-pokemon evo-portal ${i === sel ? "on" : ""} ${evoRiftOpen(i, st) ? "" : "locked"}" onclick="evoRiftView.sel=${i === "ev" ? "'ev'" : i}; evoDimRifts()">
      <div id="dimension-indicator" style="filter:hue-rotate(${EVO_PORTAL_HUE[i]}deg)">${i === "ev" ? t("rift.event") : "★".repeat(i + 1)}</div>
      <img class="dimension-bhole" style="animation: rotate 20s infinite linear reverse; scale: 1.3;" src="img/icons/bhole.png"><img class="dimension-bhole" src="img/icons/bhole.png">
      <img class="dimension-sprite sprite-trim" src="img/pkmn/sprite/${evoRiftToday(i)}.png" alt=""></div>`).join("")
  let box = document.getElementById("evo-dim-rifts")
  if (!box) { box = document.createElement("div"); box.id = "evo-dim-rifts"; list.appendChild(box) }
  box.innerHTML = `<style>#evo-dim-rifts .evo-rift:not([data-i="${sel}"]) { display: none }</style>${evoRiftsTab()}`
}
if (typeof updateMegaDimension === "function") {
  const base = updateMegaDimension
  updateMegaDimension = function (tier) {
    const r = base.apply(this, arguments)
    try {
      for (const el of document.querySelectorAll("#dimension-listing [data-area]")) { const a = areas[el.dataset.area]; if (a?.spawns?.common?.every?.((p) => p === pkmn.magikarp)) el.remove() }
      if (tier === undefined) { evoDimRifts(); if (typeof evoTutoShow === "function") evoTutoShow("rifts") }
    } catch (e) {}
    return r
  }
}
{ // 18/12 "the button looks broken": locked, it names the trainer in the player's language; during a fight it says why nothing opens
  const base = switchMenu
  switchMenu = function (id) {
    const r = base.apply(this, arguments)
    if (id !== "dimension") return r
    if (!evoRiftsUnlocked()) {
      const vs = Object.keys(areas).filter((a) => areas[a].type === "vs"), n = vs.indexOf("vsLegendTrainerBrendan") + 1
      document.getElementById("tooltipMid").innerHTML = t("dim.locked", { n, all: vs.length, left: vs.slice(0, n).filter((a) => !areas[a].defeated).length })
    } else if (saved.currentArea !== undefined) evoToast(`<span>${t("dim.busy")}</span>`, "", true)
    return r
  }
}
{ // the rift buttons re-render through evoRenderPanel: refresh the section too; old links to the Rifts panel open the dimension
  const base = evoRenderPanel
  evoRenderPanel = function () { if (document.getElementById("evo-dim-rifts")) evoDimRifts(); return base.apply(this, arguments) }
  const open = evoOpenPanel
  evoOpenPanel = function (tab) { if (tab === "rifts") { evoClosePanel(); if (typeof switchMenu === "function") switchMenu("dimension"); return } return open.apply(this, arguments) }
}

// 22/12 (tester): the Z-A Megas are all rank S, the ★★★★ forms all rank SS (stats moved one rating at a time).
function evoRiftRank(pool, target) {
  for (const sp of pool) {
    const b = pkmn[sp]?.bst
    if (!b) continue
    let sum = Object.values(b).reduce((a, x) => a + x, 0)
    while (sum > target) { const k = Object.keys(b).reduce((m, x) => (b[x] > b[m] ? x : m)); b[k]--; sum-- }
    while (sum < target) { const k = Object.keys(b).filter((x) => b[x] < 6).reduce((m, x) => (m === null || b[x] < b[m] ? x : m), null); if (!k) break; b[k]++; sum++ }
  }
}
evoRiftRank(EVO_RIFTS[0].pool, 20)
evoRiftRank(EVO_RIFTS[3].pool, 23)

// 15/12: Gigantamax forms are rank SS at most (SSS made them too strong): the highest stat goes down a tier
// at a time until the total is 23 (SS). Applied once at load, like the game's own data.
for (const sp of EVO_RIFTS[2].pool) {
  const b = pkmn[sp]?.bst
  if (!b) continue
  let sum = Object.values(b).reduce((a, x) => a + x, 0)
  while (sum > 23) { const k = Object.keys(b).reduce((m, x) => (b[x] > b[m] ? x : m)); b[k]--; sum-- }
}

// ---- Mega-Showdowns of the event rotations (17/12, tester's list) ----
// 4 of the game's Mega-Showdowns fought a Mega that the rifts now give (Mega Raichu X/Y, Mega Dragonite, Mega
// Baxcalibur): they now fight a Mega that could be obtained nowhere (its stone was in no reward). The other Megas
// in the same case get a Mega-Showdown of their own, spread over the 6 rotations, built like the game's own
// (same entry cost and difficulty as the rotation's other Mega-Showdowns; reward: the stone and the family's first form).
const EVO_SHOWDOWN_SWAP = { eventMegaRaichuX: "megaSableye", eventMegaRaichuY: "megaAbsol", eventMegaDragonite: "megaSalamence", eventMegaBaxcalibur: "megaGardevoir" }
const EVO_SHOWDOWN_NEW = ["megaSlowbro", "megaKangaskhan", "megaAmpharos", "megaHoundoom", "megaMedicham", "megaSharpedo", "megaAltaria", "megaBanette", "megaLopunny", "megaAudino", "megaDiancie"]
function evoShowdownSet(a, mega) {
  const base = evoMegaBase(mega), stone = evoMegaStone(mega)
  if (!a || !pkmn[mega]?.bst || !pkmn[base] || !item[stone]) return false
  evoFamily(base)
  const root = /^missingno/i.test(evoFamilyRoot[base] || "") || !pkmn[evoFamilyRoot[base]] ? base : evoFamilyRoot[base] // missingno "evolves" into anything
  // the 4 strongest moves it can learn, its own types first (the game's Mega-Showdowns use hand-picked strong moves)
  const pool = new Set()
  for (let k = 0; k < 40; k++) { const x = learnPkmnMove(mega, 110, "wild"); if (move[x]) pool.add(x) }
  const score = (x) => (move[x].power || 0) * (pkmn[mega].type.includes(move[x].type) ? 1.5 : 1)
  const mv = [...pool].sort((x, y) => score(y) - score(x) || x.localeCompare(y)).slice(0, 4)
  Object.assign(a, { name: `${format(base).replace(/^./, (c) => c.toUpperCase())} Mega-Showdown`, icon: pkmn[mega], team: { slot1: pkmn[mega], slot1Moves: mv.length ? mv : [move.tackle.id] }, reward: [item[stone], pkmn[root]] })
  return true
}
{
  for (const id in EVO_SHOWDOWN_SWAP) evoShowdownSet(areas[id], EVO_SHOWDOWN_SWAP[id])
  const tpl = {}
  for (const k in areas) { const a = areas[k]; if (a.type === "event" && typeof a.rotation === "number" && / Mega-Showdown/.test(a.name || "") && a.unlockRequirement && !tpl[a.rotation]) tpl[a.rotation] = a }
  const rots = Object.keys(tpl).map(Number).sort((x, y) => x - y)
  EVO_SHOWDOWN_NEW.forEach((mega, i) => {
    const rot = rots[i % rots.length], t0 = tpl[rot], id = "evoShowdown" + mega[0].toUpperCase() + mega.slice(1)
    if (!t0 || areas[id]) return
    areas[id] = { id, rotation: rot, type: "event", background: t0.background, trainer: true, encounter: true, difficulty: t0.difficulty, encounterEffect: t0.encounterEffect, unlockDescription: t0.unlockDescription, unlockRequirement: t0.unlockRequirement, level: t0.level, category: t0.category }
    if (!evoShowdownSet(areas[id], mega)) delete areas[id]
  })
}

// ---- Where to get a Pokemon's Mega / Gigantamax / special forms, on its sheet (17/12, tester's list) ----
// The game's sheet tells how to evolve with an item, never where the Evo forms come from: rifts and Mega-Showdowns.
function evoFormBase(form) {
  if (/^mega/.test(form)) return evoMegaBase(form)
  let best = null
  for (let n = form.length - 1; n >= 3; n--) { const id = form.slice(0, n); if (pkmn[id]?.bst) { best = id; break } }
  return best
}
let evoFormWhereMap = null
function evoFormWhere(id) {
  if (!evoFormWhereMap) {
    evoFormWhereMap = {}
    const add = (form, where) => { const b = evoFormBase(form); if (b && b !== form) (evoFormWhereMap[b] ||= []).push({ form, where }) }
    EVO_RIFTS.forEach((r, i) => evoRiftPool(r).forEach((sp) => add(sp, { k: "rift", n: i + 1, mush: !!r.mush })))
    for (const k in areas) { const a = areas[k], m = a.team?.slot1?.id; if (a.type === "event" && a.rotation && /^mega/.test(m || "") && / Mega-Showdown/.test(a.name || "")) add(m, { k: "show", n: a.rotation }) }
  }
  return evoFormWhereMap[id] || []
}
function evoFormWhereHtml(id) {
  const list = evoFormWhere(id)
  if (!list.length) return ""
  return list.map(({ form, where }) => `<span>${t("form.where", { form: format(form), where: where.k === "rift" ? t(where.mush ? "form.riftMush" : "form.rift", { n: where.n, need: EVO_MUSH_FOR_GMAX }) : t("form.show", { n: where.n }) })} ${pkmn[form]?.caught > 0 ? "✔️" : "❌"}</span>`).join("")
}
{
  const base = tooltipData
  tooltipData = function (category, data) {
    const r = base.apply(this, arguments)
    try { if (category === "pkmnEditor") { const el = document.getElementById("pkmn-editor-extra-info"), h = evoFormWhereHtml(data); if (el && h && !el.querySelector(".evo-form-where")) el.insertAdjacentHTML("beforeend", `<div class="evo-form-where">${h}</div>`) } } catch (e) {}
    return r
  }
}

// ---- Lot 59 (17/12, tester's list) ----
// Ursaring -> Ursaluna and Duraludon -> Archaludon with the game's Odd Rock ("roche bizarre"), like Dusclops or
// Primeape: both were in the data with no way to evolve. Never overrides an evolution the game defines.
for (const [from, to] of [["ursaring", "ursaluna"], ["duraludon", "archaludon"]]) if (pkmn[from] && pkmn[to] && !pkmn[from].evolve) pkmn[from].evolve = function () { return { 1: { pkmn: pkmn[to], item: item.oddRock } } }
// Pokemon in the game's data that could be caught nowhere (no zone, reward, shop, rift or evolution: measured
// 17/12 with the harness) join the game's Wildlife Park pools: first forms in the common pool, single forms in the
// uncommon one. Their evolutions follow through the game's own evolutions. Special forms stay out.
const EVO_WILD_MISSING = ["galarianMeowth", "alolanGeodude", "galarianSlowpoke", "farfetchd", "galarianFarfetchd", "lickitung", "porygon", "natu", "pineco", "shuckle", "teddiursa", "galarianCorsola", "stantler", "smeargle", "nosepass", "gulpin", "spoink", "zangoose", "anorith", "clamperl", "relicanth", "stunky", "skorupi", "carnivine", "finneon", "munna", "basculinWhite", "galarianDarumaka", "galarianYamask", "hisuianZorua", "minccino", "galarianStunfisk", "heatmor", "durant", "klefki", "grubbin", "comfey", "nickit", "falinks", "pincurchin", "stonjourner", "morpeko", "squawkabilly", "wattrel", "toedscool", "rellor", "flamigo", "poltchageist", "kleavor", "wyrdeer", "dudunsparce", "hisuianTyphlosion", "hisuianDecidueye", "hisuianAvalugg", "hisuianSliggoo", "alolanMarowak", "alolanExeggutor", "galarianWeezing", "galarianMrmime", "dipplin"]
{
  const pools = [wildlifePoolCommon, wildlifePoolUncommon, wildlifePoolRare], inPool = new Set(pools.flat())
  for (const sp of EVO_WILD_MISSING) {
    if (!pkmn[sp]?.bst || inPool.has(sp)) continue
    let ev; try { ev = pkmn[sp].evolve?.() } catch { ev = null }
    ;(ev && Object.keys(ev).length ? wildlifePoolCommon : wildlifePoolUncommon).push(sp)
  }
}

// The Max Soup evolutions (see item.maxSoup), added last so they come after every other evolution
// (Duraludon: Archaludon first, then its Gigantamax form).
for (const g of evoRiftPool(EVO_RIFTS[2])) {
  const b = pkmn[g.replace(/Gmax$/, "")]
  if (!b || b === pkmn[g]) continue
  const orig = b.evolve
  b.evolve = function () { const e = { ...(orig?.() || {}) }; e[Object.keys(e).length + 1] = { pkmn: pkmn[g], item: item.maxSoup }; return e }
}
