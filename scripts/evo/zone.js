// ---- Battle Frontier v2 (22/12, design validated by the owner): seven floors a week, the whole collection counts ----
// Everyone climbs the same seven floors, seeded by the week. A Pokémon taken to a floor is spent until next week, win
// or lose. Wins fill a pot: cash it in, or climb on (+25 % on what is already there). A defeat halves the pot; the
// same floor can be tried again with other Pokémon. Nothing the player had before a fight is ever lost.
// Floor 3 lends a team: the lent species get temporary data, saved in st.snap first and given back right after
// (same method as the Wild Expedition). The infinite Battle Tower stays below, with its own rules and records.
const EVO_ZONE = [
  { k: "duel", bg: "gym", sprite: "youngster", n: 3, foes: 3, lvl: 85, diff: 5, div: ["C", "B"], caps: 30, cr: 5, pk: 1, item: "abilityPatch" },
  { k: "duel", bg: "forest", sprite: "battlegirl", n: 3, foes: 3, lvl: 100, diff: 7, div: ["B"], caps: 40, cr: 5, pk: 1, item: "timeCandy" },
  { k: "loan", bg: "lab", sprite: "scientist", n: 3, foes: 3, lvl: 100, diff: 6, div: ["B", "A"], caps: 60, cr: 10, pk: 2, item: "destinyKnot" },
  { k: "climate", bg: "mountain", sprite: "aromaLady", n: 4, foes: 4, lvl: 115, diff: 9, div: ["B", "A"], caps: 80, cr: 10, pk: 2, item: "abilityCapsule" },
  { k: "arena", bg: "desert", sprite: "blackBelt", n: 4, foes: 4, lvl: 120, diff: 10, div: ["A"], caps: 100, cr: 15, pk: 2, item: "timeCandyXL" },
  { k: "gauntlet", bg: "cave", sprite: "veteran", n: 5, foes: 3, waves: 3, lvl: 125, diff: 7, div: ["A"], caps: 140, cr: 20, pk: 2, item: "autoRefightTicket", bonus: "revivalHerb" },
  { k: "leader", bg: "tower", n: 6, foes: 6, lvl: 140, diff: 12, caps: 250, cr: 35, pk: 3, item: "stableSerum" },
]
const EVO_ZONE_STEP = 1.25
const EVO_ZONE_ARENA = [{ lvl: 0, mult: 1 }, { lvl: 15, mult: 1.5 }, { lvl: 30, mult: 2 }]
const EVO_ZONE_WEATHER = ["harshSun", "heavyRain", "coarseSandstorm", "fierceHail", "electricField", "grassyField", "mistyField"]
const EVO_ZONE_FIELDS = [["averageTime", "stealthRocks", "fatiguingCurse", "weakeningCurse"], ["ironBody", "reverseField", "trickField"], ["wonderWard", "neutralisingGas"]]
const EVO_ZONE_LEADERS = [ // sprite id = name key
  { id: "steven", team: ["skarmory", "claydol", "aggron", "cradily", "armaldo", "metagross"] },
  { id: "wallace", team: ["wailord", "tentacruel", "ludicolo", "whiscash", "gyarados", "milotic"] },
  { id: "cynthia", team: ["spiritomb", "roserade", "gastrodon", "lucario", "milotic", "garchomp"] },
  { id: "alder", team: ["accelgor", "bouffalant", "druddigon", "vanilluxe", "escavalier", "volcarona"] },
  { id: "iris", team: ["hydreigon", "druddigon", "aggron", "archeops", "lapras", "haxorus"] },
  { id: "diantha", team: ["hawlucha", "tyrantrum", "aurorus", "gourgeist", "goodra", "gardevoir"] },
  { id: "leon", team: ["aegislash", "dragapult", "haxorus", "rhyperior", "mrRime", "charizard"] },
]
item.stableSerum = { id: "stableSerum", evo: true, genetics: true, got: 0, newItem: 0, info: () => t("gx.i.stableSerum") }
if (typeof EVO_FR_NAMES === "object") EVO_FR_NAMES.item.stableSerum ||= "Sérum stable"
// 23/12 (tester): wakes a Pokémon resting 24 h (strains.js evoWake). Rare on purpose, or Genetics has no risk left:
// one a week near the summit, last in the pot (the first thing a defeat takes), two at most in the bag.
item.revivalHerb = { id: "revivalHerb", sort: "evo", usable: true, max: 2, got: 0, newItem: 0, info: () => t("wk.info"), effect: () => evoWakeList() }
if (typeof EVO_FR_NAMES === "object") EVO_FR_NAMES.item.revivalHerb ||= "Herbe Rappel"

function evoZoneUnlocked() { return areas.vsTeamLeaderGiovanni.defeated == true }
function evoZoneEmptyPot() { return { caps: 0, cr: 0, items: [], pk: [] } }
function evoZoneState() {
  const s = evoState(), week = evoWeekIndex()
  s.zone ||= { week, floor: 0, used: {}, pot: evoZoneEmptyPot(), streak: 0, symbols: {}, best: 0, snap: {} }
  const z = s.zone
  if (z.week !== week && saved.currentArea !== "evoZone") { // new week: what was still in the pot is paid
    evoZoneBank(z)
    Object.assign(z, { week, floor: 0, used: {}, streak: 0, arena: null })
  }
  return z
}
function evoZoneRnd(key) { let h = evoHash(key); return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0, h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0) / 4294967296) }
function evoZonePool(div) { return Object.keys(pkmn).filter((id) => { const p = pkmn[id]; return p.bst && !p.hidden && !/mega|gmax|totem|cap|cosplay|clone|primal|origin|unown|eternamax/i.test(id) && id !== "ditto" && div.includes(returnPkmnDivision(p)) }).sort() }
function evoZoneDraw(pool, n, rnd) { const l = [...pool], out = []; while (out.length < n && l.length) out.push(l.splice(Math.floor(rnd() * l.length), 1)[0]); return out }
// Same four moves for everyone: one status move at most, nothing the team rules refuse.
function evoZoneMoves(sp, seed) {
  const out = []
  for (let k = 0; k < 40 && out.length < 4; k++) {
    const m = learnPkmnMoveSeeded(sp, 100, "wild", seed + k * 101, out), d = move[m]
    if (!d || out.includes(m) || d.restricted || d.notUsableByEnemy || d.moveset === undefined || m === "batonPass") continue
    if (!(d.power > 0) && out.some((x) => !(move[x].power > 0))) continue
    out.push(m)
  }
  return out.length ? out : ["tackle"]
}
function evoZoneLeader(week = evoWeekIndex()) { return EVO_ZONE_LEADERS[week % EVO_ZONE_LEADERS.length] }
function evoZoneFoes(i, wave = 0, week = evoWeekIndex()) {
  const f = EVO_ZONE[i], lead = f.k === "leader" && evoZoneLeader(week)
  const list = lead ? lead.team.filter((sp) => pkmn[sp]) : evoZoneDraw(evoZonePool(f.div), f.foes, evoZoneRnd(`zone:${week}:${i}:${wave}`))
  return list.map((sp) => ({ sp, mv: evoZoneMoves(sp, evoHash(`zm:${week}:${i}:${sp}`) % 1e6) }))
}
function evoZoneFields(i, opt = 0, week = evoWeekIndex()) {
  const f = EVO_ZONE[i], rnd = evoZoneRnd(`zf:${week}:${i}`)
  if (f.k === "climate") return evoZoneDraw(EVO_ZONE_WEATHER, 1, rnd)
  if (f.k === "arena") return EVO_ZONE_FIELDS.map((l) => evoZoneDraw(l, 1, rnd)[0]).slice(0, opt + 1)
  return []
}
function evoZoneRentals(week = evoWeekIndex()) {
  const away = expeditionStillAway()
  return evoZoneDraw(evoZonePool(["A"]), 14, evoZoneRnd(`zl:${week}`)).filter((sp) => !away[sp]).slice(0, 6)
}
function evoZoneSprite(i) { return EVO_ZONE[i].sprite || evoZoneLeader().id }
function evoZoneName(i) { return EVO_ZONE[i].k === "leader" ? t("zone.l." + evoZoneLeader().id) : t("zone.k." + EVO_ZONE[i].k) }

function evoZonePrep(id, i, opt = 0, wave = 0) {
  const f = EVO_ZONE[i], lvl = f.lvl + (f.k === "arena" ? EVO_ZONE_ARENA[opt].lvl : 0), fx = evoZoneFields(i, opt)
  const area = evoSocArea(id, evoZoneName(i), evoZoneSprite(i))
  evoSocFill(area, evoZoneFoes(i, wave).map((m) => ({ ...m, lvl })))
  Object.assign(area, { background: f.bg, difficulty: f.diff, fieldEffect: fx.length ? fx : undefined })
  return area
}
// ---- fights ----
function evoZoneSpent(sp) { return !!evoZoneState().used[sp] }
function evoZoneTap(i) {
  const z = evoZoneState()
  if (i !== z.floor) return
  const k = EVO_ZONE[i].k
  if (k === "loan") return evoZoneLoanPopup()
  if (k === "arena") return evoZoneArenaPopup()
  if (k === "gauntlet") return evoZoneWavesPopup()
  evoZoneBattle(i)
}
function evoZoneTeamOut(z) { // our own team slot, so the player's teams are never edited
  if (saved.currentPreviewTeam !== "evoZone") z.prevTeam = saved.currentPreviewTeam
  saved.currentPreviewTeam = "evoZone"
}
function evoZoneTeamBack() {
  if (saved.currentPreviewTeam !== "evoZone") return
  const p = evoState().zone?.prevTeam
  saved.currentPreviewTeam = saved.previewTeams[p] ? p : "preview1"
}
function evoZoneBattle(i, opt = 0) {
  const z = evoZoneState()
  if (!evoZoneUnlocked() || i !== z.floor || !EVO_ZONE[i] || EVO_ZONE[i].k === "loan") return false
  evoZonePrep("evoZone", i, opt)
  evoZoneTeamOut(z)
  const kept = Object.values(saved.previewTeams.evoZone || {}).filter((s) => s?.pkmn && pkmn[s.pkmn]?.caught > 0 && !z.used[s.pkmn]).slice(0, EVO_ZONE[i].n)
  saved.previewTeams.evoZone = Object.fromEntries([1, 2, 3, 4, 5, 6].map((k) => ["slot" + k, kept[k - 1] || {}]))
  evoSocStart("evoZone", { kind: "zone", i, opt, wave: 0 })
  return true
}
function evoZoneLoanFight(list) {
  const z = evoZoneState(), i = z.floor, offer = evoZoneRentals()
  if (!evoZoneUnlocked() || EVO_ZONE[i]?.k !== "loan" || list.length !== EVO_ZONE[i].n || !list.every((sp) => offer.includes(sp))) return false
  evoZonePrep("evoZone", i)
  z.snap = {}
  for (const sp of list) {
    const p = pkmn[sp], mv = evoZoneMoves(sp, evoHash(`zl:${z.week}:${sp}`) % 1e6)
    z.snap[sp] = JSON.parse(JSON.stringify({ level: p.level, exp: p.exp, moves: p.moves, movepool: p.movepool, ability: p.ability ?? null, ivs: p.ivs, caught: p.caught || 0, nature: p.nature ?? null }))
    Object.assign(p, { level: 100, exp: 1, moves: Object.fromEntries([0, 1, 2, 3].map((k) => ["slot" + (k + 1), mv[k] ?? null])), movepool: [...mv], ability: p.hiddenAbility?.id || p.ability, nature: undefined, caught: Math.max(1, p.caught || 0) })
    p.ivs = Object.fromEntries(Object.keys(p.bst).map((s) => [s, 3]))
  }
  evoState().socRun = { kind: "zone", i, opt: 0, wave: 0, loan: true }
  evoZoneTeamOut(z)
  z.keep = saved.previewTeams.evoZone
  saved.previewTeams.evoZone = Object.fromEntries([1, 2, 3, 4, 5, 6].map((k) => ["slot" + k, { pkmn: list[k - 1] }]))
  saved.currentAreaBuffer = "evoZone"
  saved.autoRefight = false
  injectPreviewTeam()
  if (saved.currentArea !== "evoZone") { evoZoneLoanBack(); evoState().socRun = null; return false } // refused by a team rule
  return true
}
function evoZoneLoanBack() {
  const z = evoState().zone
  if (!z || !Object.keys(z.snap || {}).length) return
  for (const sp in z.snap) if (pkmn[sp]) Object.assign(pkmn[sp], z.snap[sp], { ability: z.snap[sp].ability ?? undefined, nature: z.snap[sp].nature ?? undefined })
  z.snap = {}
  if (z.keep) saved.previewTeams.evoZone = z.keep; else delete saved.previewTeams.evoZone
  z.keep = null
  evoZoneTeamBack()
}
{
  const base = injectPreviewTeam
  injectPreviewTeam = function () {
    const run = evoState().socRun
    if (saved.currentAreaBuffer !== "evoZone" || run?.kind !== "zone") return base.apply(this, arguments)
    const z = evoZoneState(), cur = saved.previewTeams[saved.currentPreviewTeam], ids = Object.values(cur).map((s) => s?.pkmn).filter(Boolean), size = EVO_ZONE[run.i].n
    if (!run.loan) {
      const tired = ids.filter((sp) => z.used[sp]), no = ids.length > size ? t("zone.tooMany", { n: size }) : tired.length ? t("zone.tired", { names: tired.map((x) => format(x)).join(", ") }) : !cur.slot1?.pkmn ? t("zone.first") : null
      if (no) return evoPopup(`<h3>${t("zone.k." + EVO_ZONE[run.i].k)}</h3><p>${no}</p>`)
    }
    const r = base.apply(this, arguments)
    if (saved.currentArea === "evoZone" && !run.loan) for (const sp of ids) z.used[sp] = 1 // spent from the first second, win or lose
    // shortcut: closing the game mid-fight spends the team but does not halve the pot (phones close pages by themselves)
    if (saved.currentArea === "evoZone") saveGame()
    return r
  }
  const next = evoBossNextPhase
  evoBossNextPhase = function (area) { // floor 6: the next trainer steps in, nobody is healed
    const run = evoState().socRun
    if (area?.id !== "evoZone" || run?.kind !== "zone" || run.wave + 1 >= (EVO_ZONE[run.i].waves || 1)) return next.apply(this, arguments)
    run.wave++
    evoZonePrep("evoZone", run.i, run.opt, run.wave)
    evoToast(`<span>${t("zone.wave", { n: run.wave + 1, of: EVO_ZONE[run.i].waves })}</span>`, "gold", true)
    return true
  }
  const result = evoSocResult
  evoSocResult = function (area, won) {
    const run = evoState().socRun
    if (area?.id !== "evoZone" || run?.kind !== "zone") return result(area, won)
    evoState().socRun = null
    evoZoneLoanBack(); evoZoneTeamBack()
    if (won) evoZoneWin(run); else evoZoneLose()
    saveGame()
  }
  const equipped = window.evoEquippedCard
  window.evoEquippedCard = function (sp) { // lent Pokémon fight without the player's card
    if (saved.currentArea === "evoZone" && evoState().zone?.snap?.[sp]) return { uid: "zone:" + sp, sp, ed: "classic", train: 0, ups: [], ps: [], tilt: null, base: true }
    return equipped(sp)
  }
  const exit = exitCombat
  exitCombat = function () {
    const mine = saved.lastAreaJoined === "evoZone", r = exit.apply(this, arguments)
    if (mine) { evoClosePanel(); switchMenu("vs"); updateFrontier(); if (document.getElementById("menu-button")?.classList.contains("menu-button-open")) openMenu() }
    return r
  }
  const back = exitPkmnTeam
  exitPkmnTeam = function () { // left the team screen without fighting
    const mine = saved.currentAreaBuffer === "evoZone" && saved.currentArea === undefined, r = back.apply(this, arguments)
    if (mine) { evoZoneTeamBack(); saved.currentAreaBuffer = undefined; evoState().socRun = null; switchMenu("vs"); updateFrontier() }
    return r
  }
}
window.addEventListener("load", () => {
  if (saved?.lastAreaJoined === "evoZone") saved.lastAreaJoined = undefined
  if (evoState().socRun?.kind === "zone") evoState().socRun = null
  evoZoneLoanBack(); evoZoneTeamBack()
})

// ---- the pot ----
function evoZoneWin(run) {
  const z = evoZoneState(), f = EVO_ZONE[run.i], p = z.pot, mult = f.k === "arena" ? EVO_ZONE_ARENA[run.opt].mult : 1
  if (run.i !== z.floor) return
  if (z.streak) { p.caps = Math.round(p.caps * EVO_ZONE_STEP); p.cr = Math.round(p.cr * EVO_ZONE_STEP) }
  p.caps += Math.round(f.caps * mult); p.cr += Math.round(f.cr * mult); p.items.push(f.item)
  if (f.bonus) p.items.push(f.bonus)
  if (item.battlePass.got > 0) p.caps += 30 // the shop upgrade "+30 caps in the Frontier" keeps its use
  const fresh = exclusiveFrontierPkmn.map((x) => x.id).filter((id) => !(pkmn[id].caught > 0) && !p.pk.includes(id))
  for (let k = 0; k < f.pk; k++) { if (fresh.length) p.pk.push(fresh.splice(Math.floor(Math.random() * fresh.length), 1)[0]); else p.caps += 15 }
  z.streak++; z.floor++
  z.best = Math.max(z.best, z.floor)
  if (z.floor === EVO_ZONE.length) { const l = evoZoneLeader(z.week).id; z.symbols[l] = (z.symbols[l] || 0) + 1; evoZoneBank(z) }
  else evoToast(`<span>${t("zone.won", { n: z.floor })}</span>`, "gold", true)
}
function evoZoneLose() {
  const z = evoZoneState(), p = z.pot, half = (l) => l.slice(0, Math.ceil(l.length / 2)), had = evoZonePotSize(p)
  Object.assign(p, { caps: Math.floor(p.caps / 2), cr: Math.floor(p.cr / 2), items: half(p.items), pk: half(p.pk) })
  evoToast(`<span>${t(had ? "zone.lostPot" : "zone.lost")}</span>`, "", true)
}
function evoZonePotSize(p) { return p.caps + p.cr + p.items.length + p.pk.length }
function evoZonePotHtml(p) {
  return `${p.caps ? `<span><img src="img/items/bottleCap.png" alt="">${p.caps}</span>` : ""}${p.cr ? `<span>${EVO_CRISTAL}${p.cr}</span>` : ""}${p.items.map((i) => `<span data-item="${i}"><img src="${itemImg(i)}" alt="${format(i)}"></span>`).join("")}${p.pk.map((sp) => `<span data-pkmn="${sp}">${evoSprite(sp, 1.8)}</span>`).join("")}`
}
function evoZoneBank(z = evoZoneState()) {
  const p = z.pot
  if (!evoZonePotSize(p)) return false
  const html = evoZonePotHtml(p)
  z.pot = evoZoneEmptyPot(); z.streak = 0
  if (p.caps) evoGive("bottleCap", p.caps)
  evoCristauxGain(p.cr)
  for (const i of p.items) if (item[i]) evoGive(i, 1)
  for (const sp of p.pk) if (pkmn[sp]) givePkmn(pkmn[sp], 1) // no newPokemon here: the next end screen would count it a second time
  evoPopup(`<h3>${t("zone.banked")}</h3><div class="evo-zone-pot">${html}</div>`)
  saveGame()
  return true
}
function evoZoneBankTap() { if (evoZoneBank()) updateFrontier() }

// ---- the screen: VS cards, inside the Battle Frontier tab ----
function evoZoneHtml() {
  const z = evoZoneState(), used = Object.keys(z.used), top = z.floor >= EVO_ZONE.length
  const bg = (f) => `style="background-image:linear-gradient(90deg, #10192cee 25%, #10192c55 75%), url(img/bg/${f.bg}.png)"`
  const card = (f, i) => {
    const open = i === z.floor, fx = open && f.k === "climate" ? evoZoneFields(i) : []
    return `<div class="vs-card evo-zone-card ${open ? "" : "locked"}" ${open ? `data-zone="${i}" onclick="evoZoneTap(${i})"` : ""}><div class="vs-card-bg" ${bg(f)}></div>
      <span class="explore-ticket-left"><span class="evo-zone-name"><i>${i + 1}</i>${open ? evoZoneName(i) : "???"}</span><span><strong>${t("evb.lvl", { lvl: f.lvl })}</strong><strong class="sig">${t(f.k === "loan" ? "zone.lent" : "zone.size", { n: f.n })}</strong>${fx.map((x) => `<strong class="sig">${format(x)}</strong>`).join("")}</span></span>
      <div class="vs-card-left"><img class="sprite-trim" src="img/trainers/${evoZoneSprite(i)}.png" alt=""></div></div>`
  }
  const pot = evoZonePotSize(z.pot)
  return `<div class="evo-zone-top"><div class="evo-zone-steps">${EVO_ZONE.map((_, i) => `<i class="${i < z.floor ? "done" : i === z.floor ? "on" : ""}">${i + 1}</i>`).join("")}</div>
      ${pot ? `<div class="evo-zone-bank"><div class="evo-zone-pot">${evoZonePotHtml(z.pot)}</div><b class="evo-btn" onclick="evoZoneBankTap()">${t("zone.bank")}</b></div><small>${t("zone.risk")}</small>` : ""}
      ${used.length ? `<div class="evo-zone-tired" onclick="evoZoneTiredPopup()">${t("zone.spent", { n: used.length })} ›</div>` : ""}</div>
    ${top ? `<div class="evo-zone-end"><img src="img/trainers/${evoZoneLeader(z.week).id}.png" alt=""><b>${t("zone.top")}</b></div>` : EVO_ZONE.map((f, i) => (i >= z.floor ? card(f, i) : "")).join("")}
    ${Object.keys(z.symbols).length ? `<div class="evo-zone-symbols"><b>${t("zone.symbols")} <small>${Object.keys(z.symbols).length}/${EVO_ZONE_LEADERS.length}</small></b><div>${EVO_ZONE_LEADERS.map((l) => `<div class="evo-frac-emblem ${z.symbols[l.id] ? "gold" : "none"}" title="${z.symbols[l.id] ? t("zone.l." + l.id) : "???"}"><img src="img/trainers/${l.id}.png" alt=""></div>`).join("")}</div></div>` : ""}`
}
function evoZoneTiredPopup() {
  evoPopup(`<h3>${t("zone.spentT")}</h3><div class="evo-gene-res"><div>${Object.keys(evoZoneState().used).filter((sp) => pkmn[sp]).map((sp) => `<div class="dim" data-pkmn="${sp}">${evoSprite(sp, 2.6)}<b>${format(sp)}</b></div>`).join("")}</div></div>`)
}
let evoZoneLent = []
function evoZoneLoanPopup() {
  const n = EVO_ZONE[evoZoneState().floor].n, offer = evoZoneRentals(), week = evoWeekIndex()
  evoZoneLent = evoZoneLent.filter((sp) => offer.includes(sp))
  evoPopup(`<h3>${t("zone.k.loan")}</h3><p>${t("zone.lentTxt", { n })}</p><div class="evo-zone-lent">${offer.map((sp) => `<div class="${evoZoneLent.includes(sp) ? "on" : ""}" onclick="evoZoneLend('${sp}')">${evoSprite(sp, 3)}<span><b>${format(sp)}</b><small>${evoZoneMoves(sp, evoHash(`zl:${week}:${sp}`) % 1e6).map((m) => format(m)).join(" · ")}</small></span></div>`).join("")}</div>`)
  document.querySelector("#evo-pop .evo-tuto-foot").innerHTML = `<a class="evo-tuto-skip" onclick="evoPopClose()">${t("close")}</a><b class="evo-btn ${evoZoneLent.length === n ? "" : "off"}" onclick="evoPopClose(); evoZoneLoanFight(evoZoneLent)">${t("boss.fight")}</b>`
}
function evoZoneLend(sp) {
  const n = EVO_ZONE[evoZoneState().floor].n
  evoZoneLent = evoZoneLent.includes(sp) ? evoZoneLent.filter((x) => x !== sp) : evoZoneLent.length < n ? [...evoZoneLent, sp] : evoZoneLent
  evoZoneLoanPopup()
}
function evoZoneArenaPopup() {
  const i = evoZoneState().floor, f = EVO_ZONE[i]
  evoPopup(`<h3>${t("zone.k.arena")}</h3><p>${t("zone.arenaTxt")}</p><div class="evo-zone-arena">${EVO_ZONE_ARENA.map((a, k) => `<div onclick="evoPopClose(); evoZoneBattle(${i}, ${k})"><b>${t("evb.lvl", { lvl: f.lvl + a.lvl })}</b><span>${evoZoneFields(i, k).map((x) => `<em title="${t("boss.f." + x)}">${format(x)}</em>`).join("")}</span><strong><img src="img/items/bottleCap.png" alt="">${Math.round(f.caps * a.mult)} ${EVO_CRISTAL}${Math.round(f.cr * a.mult)}</strong></div>`).join("")}</div>`)
  document.querySelector("#evo-pop .evo-tuto-foot .evo-btn").textContent = t("close")
}
// 23/12 (tester): the three trainers in a row are shown before the fight, not only the first one. Hold a Pokémon: its sheet.
function evoZoneWavesPopup() {
  const i = evoZoneState().floor, f = EVO_ZONE[i]
  evoPopup(`<h3>${evoZoneName(i)}</h3><p>${t("zone.wavesTxt", { n: f.n })}</p><div class="evo-zone-waves">${Array.from({ length: f.waves }, (_, w) => `<div><b>${t("zone.wave", { n: w + 1, of: f.waves })}</b><span>${evoZoneFoes(i, w).map((m) => `<i data-pkmn="${m.sp}" title="${format(m.sp)}">${evoSprite(m.sp, 3)}</i>`).join("")}</span></div>`).join("")}</div>`)
  document.querySelector("#evo-pop .evo-tuto-foot").innerHTML = `<a class="evo-tuto-skip" onclick="evoPopClose()">${t("close")}</a><b class="evo-btn" onclick="evoPopClose(); evoZoneBattle(${i})">${t("boss.fight")}</b>`
}
function evoZoneHelp() {
  const line = (src, k) => `<p><img src="img/${src}.png" alt=""><span>${t(k)}</span></p>`
  evoPopup(`<h3>${evoTr("Battle Frontier")}</h3><div class="evo-frac-help">${line("items/vs", "zone.h1")}${line("trainers/scientist", "zone.h2")}${line("items/bottleCap", "zone.h3")}${line("items/revivalHerb", "zone.h5")}${line("items/stableSerum", "zone.h4")}</div>`)
  document.querySelector("#evo-pop .evo-tuto-foot .evo-btn").textContent = t("close")
}
document.addEventListener("contextmenu", (e) => { // hold = the VS preview
  const el = e.target.closest?.("[data-zone]")
  if (!el || e.target.closest("[data-pkmn]")) return
  const i = Number(el.dataset.zone)
  if (EVO_ZONE[i].waves) return evoZoneWavesPopup() // the game's preview only knows one team
  evoZonePrep("evoZonePreview", i).reward = [EVO_ZONE[i].item, EVO_ZONE[i].bonus].filter(Boolean).map((k) => item[k])
  tooltipData("trainer", "evoZonePreview")
})
{
  const base = updateFrontier
  updateFrontier = function () {
    const r = base.apply(this, arguments)
    if (!evoZoneUnlocked()) return r
    const list = document.getElementById("frontier-listing"), league = list.querySelector(".frontier-league"), tower = list.querySelector(".frontier-ticket")
    list.innerHTML = evoZoneHtml()
    const box = document.createElement("div")
    box.className = "evo-zone-tower"
    box.innerHTML = `<b>${t("zone.tower")}</b>`
    box.append(tower, league)
    list.append(box)
    const head = document.getElementById("vs-menu-header"), help = head.querySelector(".header-help"), timers = head.querySelectorAll(".rotation-timer")
    if (help) { delete help.dataset.help; help.setAttribute("onclick", "evoZoneHelp()"); help.style.cursor = "pointer" }
    timers[1]?.remove()
    if (timers[0]) timers[0].innerHTML = `<strong>${t("zone.ends")}</strong> ${evoEdLeft((evoWeekIndex() + 1) * EVO_WEEK_MS + EVO_WEEK_OFFSET - Date.now())}`
    return r
  }
  const team0 = updatePreviewTeam
  updatePreviewTeam = function () { // spent Pokémon are greyed, slots over the floor's size too
    const r = team0.apply(this, arguments), run = evoState().socRun
    if (saved.currentAreaBuffer !== "evoZone" || run?.kind !== "zone") return r
    let n = 0
    for (const [slot, s] of Object.entries(saved.previewTeams[saved.currentPreviewTeam])) {
      const el = document.getElementById(`explore-${slot}-member`); if (!el) continue
      if (s?.pkmn ? ++n > EVO_ZONE[run.i].n || evoZoneSpent(s.pkmn) : Number(slot.slice(4)) > EVO_ZONE[run.i].n) el.classList.add("evo-zone-off")
    }
    return r
  }
}
