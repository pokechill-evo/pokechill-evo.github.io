// ---- Pokechill Evo: event Draft and cristaux (lot 2, docs/GAME_DESIGN_V8.md section 7) ----
// ONE ticket -> ONE random draw: first a Reserve (A, B or C, displayed odds, guarantees), then a card of
// that Reserve, all cards equally likely. The player never chooses between cards.
// A draw costs cristaux. Cristaux come from zones (capped per day: offline time counts as combat),
// event bosses (they already cost a Pokeflute), the Weekly Trial and event objectives.
// Values were simulated before being used (tools/economy-sim.js, decision of 11/12: ~0.8 featured
// card per event for a regular player). tests/evo.test.js checks they match the simulation.

const EVO_ED = {
  ticket: 100,
  odds: { A: 0.03, B: 0.22, C: 0.75 },
  pity: { A: 40, B: 5 },
  realRates: { A: 4.9, B: 28.2, C: 66.9 }, // measured by tools/draft-sim.js with these odds and guarantees
  zoneWinsPerCristal: 20, zoneCapPerDay: 20,
  bossFirstWin: 25, bossRepeat: 5,
  weekly: [50, 50, 50], // Weekly Trial tiers: 150 per week
  dupFrags: { A: 40, B: 15, C: 5 }, // section 7.5: same species and edition already owned
  logMax: 100,
}
const EVO_ED_IV = { B: [4, 4, 4, 4, 4, 4], C: [3, 3, 3, 3, 3, 3] }
const EVO_ED_STATS = ["hp", "atk", "def", "satk", "sdef", "spe"]
// Reserve B cards get one Playstyle that fits their profile (lot 1 profile); Reserve C cards have none.
// 22/12: the same few Playstyles came back on every card: wider lists, and the edition changes the pick.
const EVO_ED_PS = { atk: ["percuteur", "predateur", "vengeur", "eclair"], satk: ["technicien", "opportuniste", "amplificateur", "controleur"], tank: ["rempart", "protecteur", "endurant", "vengeur"], spe: ["eclair", "predateur", "opportuniste", "stratege"], flex: ["adaptable", "stratege", "controleur", "amplificateur"] }

function evoEd() {
  const s = evoState()
  s.cristaux ||= 0
  s.tickets ||= 0
  return (s.ed ||= { counters: { A: 0, B: 0 }, log: [], pending: null, day: -1, zoneWins: 0, zoneGot: 0, boss: {} })
}
function evoEdDay() { return Math.floor(Date.now() / 86400000) }
function evoEdDaily() { const d = evoEd(); if (d.day !== evoEdDay()) Object.assign(d, { day: evoEdDay(), zoneWins: 0, zoneGot: 0, boss: {} }); return d }
function evoCristauxGain(n, why) { if (n > 0) { evoEd(); evoState().cristaux += n } return n }

// ---- cristaux sources ----
function evoCristauxZoneWin() {
  const d = evoEdDaily()
  if (d.zoneGot >= EVO_ED.zoneCapPerDay) return 0
  if (++d.zoneWins % EVO_ED.zoneWinsPerCristal) return 0
  d.zoneGot++
  return evoCristauxGain(1, "zone")
}
function evoCristauxBossWin(areaId) {
  const d = evoEdDaily()
  const n = d.boss[areaId] ? EVO_ED.bossRepeat : EVO_ED.bossFirstWin
  d.boss[areaId] = (d.boss[areaId] || 0) + 1
  evoToast(`<span>${t("cristaux.boss", { n })}</span>`, "gold")
  return evoCristauxGain(n, "boss")
}
function evoIsBoss(a) { return !!a && a.type === "event" && !!a.trainer }

// ---- Draft content ----
function evoEdHash(str) { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }
function evoEdIvs(arr) { return Object.fromEntries(EVO_ED_STATS.map((s, i) => [s, arr[i]])) }
function evoEdAutoPs(sp, q, ed = "") { const l = EVO_ED_PS[evoProfileOf(sp, null)] || EVO_ED_PS.flex; return [[l[evoEdHash(sp + ed) % l.length], q]] }
// A card template: what a draw gives. Same species in another edition = another card.
function evoEdTemplate(sp, ed, pool, iv, ps) { return { sp, ed, pool, ivs: evoEdIvs(iv), ps: ps || evoEdAutoPs(sp, "silver", ed) } }

// Featured cards of an automatic Draft get IVs tuned so their GENs follow each other by 1 point.
function evoEdTuneIvs(sp, target) {
  const iv = [5, 5, 4, 4, 4, 5]
  const genOf = () => evoGenOf(sp, evoEdIvs(iv)).gen
  for (let i = 0; i < 40 && genOf() !== target; i++) {
    const up = genOf() < target
    const order = up ? [5, 1, 3, 0, 2, 4] : [4, 2, 0, 3, 1, 5]
    const k = order.find((j) => (up ? iv[j] < 6 : iv[j] > 0))
    if (k === undefined) break
    iv[k] += up ? 1 : -1
  }
  return iv
}

function evoEdSpeciesOfTypes(types, divs) {
  return Object.keys(pkmn).filter((id) => { const p = pkmn[id]; return p.bst && !p.hidden && !p.evolve && !/unown|mega|gmax|clone|totem|cap|cosplay|starter|primal|origin/i.test(id) && p.type.some((tp) => types.includes(tp)) && divs.includes(returnPkmnDivision(p)) })
    .sort((a, b) => evoEdHash(a) - evoEdHash(b))
}

// The Draft of an event: data/events.json "draft" block, or generated from the event types.
function evoEdDraftOf(ev = evoCurrentEvent()) {
  if (ev.__ed) return ev.__ed
  const ed = ev.edition || "event"
  let weeks, C
  if (ev.draft?.weeks) {
    // Playstyle pacing (decision 15/12): no purple (elite) Playstyle in a Draft unless the event sets "elitePs": true.
    const pace = (ps) => ps && !ev.elitePs ? ps.map(([k, q]) => [k, q === "elite" || q === "prism" ? "gold" : q]) : ps
    weeks = ev.draft.weeks.map((w) => ({ start: Date.parse(w.start), end: w.end && Date.parse(w.end), A: w.A.map((c) => evoEdTemplate(c.sp, ed, "A", c.iv, pace(c.ps))), B: w.B.map((sp) => evoEdTemplate(sp, ed, "B", EVO_ED_IV.B)) }))
    C = ev.draft.C.map((sp) => evoEdTemplate(sp, ed, "C", EVO_ED_IV.C, []))
  } else {
    const strong = evoEdSpeciesOfTypes(ev.types, ["A", "S"]).sort((a, b) => evoGenOf(b, evoEdIvs([5, 5, 4, 4, 4, 5])).gen - evoGenOf(a, evoEdIvs([5, 5, 4, 4, 4, 5])).gen)
    const top = strong.slice(0, 3)
    const g0 = top.length ? evoGenOf(top[0], evoEdIvs([5, 5, 4, 4, 4, 5])).gen : 70
    const A = top.map((sp, i) => evoEdTemplate(sp, ed, "A", evoEdTuneIvs(sp, g0 - i), evoEdAutoPs(sp, "gold")))
    const B = strong.slice(3, 15).map((sp) => evoEdTemplate(sp, ed, "B", EVO_ED_IV.B))
    weeks = [{ start: Date.parse(ev.start) || ev.start, A, B }]
    C = evoEdSpeciesOfTypes(ev.types, ["B", "C"]).slice(0, 30).map((sp) => evoEdTemplate(sp, ed, "C", EVO_ED_IV.C, []))
  }
  const out = { id: ev.id, weeks, C }
  Object.defineProperty(ev, "__ed", { value: out, enumerable: false })
  return out
}
// Every week already started stays open until the event ends (feedback 15/12: Drafts run side by side, as in FC).
// Decision 15/12: an older week closes 2 days before the next one (week 1 of 2: 5 days left when week 2 opens
// with 7); the last week runs to the end of the event. A week can set its own "end" in data/events.json.
function evoEdWeekEnd(ev, k) { const d = evoEdDraftOf(ev); return d.weeks[k].end || Number(new Date(ev.end)) - 2 * 86400000 * (d.weeks.length - 1 - k) }
function evoEdOpenWeeks(ev = evoCurrentEvent(), now = Date.now()) { const d = evoEdDraftOf(ev); return d.weeks.map((w, k) => k).filter((k) => (k === 0 || d.weeks[k].start <= now) && (k === d.weeks.length - 1 || now < evoEdWeekEnd(ev, k))) }
function evoEdWeek(ev = evoCurrentEvent(), now = Date.now(), sel = typeof evoEdView === "object" ? evoEdView.sel : undefined) {
  const d = evoEdDraftOf(ev)
  let i = 0
  d.weeks.forEach((w, k) => { if (w.start <= now) i = k })
  if (sel !== undefined && sel !== null && evoEdOpenWeeks(ev, now).includes(sel)) i = sel
  return { index: i, week: d.weeks[i], next: d.weeks[i + 1], pools: { A: d.weeks[i].A, B: d.weeks[i].B, C: d.C } }
}

// Inside a Reserve the strongest card (by GEN) is 2× rarer than the weakest, the others in between (decision 15/12).
function evoEdGenTpl(tpl) { try { return evoGenOf(tpl.sp, evoCardIvs({ sp: tpl.sp, ivs: tpl.ivs, train: 0, ups: [] }), { sp: tpl.sp, ivs: tpl.ivs, train: 0, ups: [] }).gen } catch (e) { return 0 } }
function evoEdWeights(list) {
  const g = list.map(evoEdGenTpl), order = [...g.keys()].sort((a, b) => g[a] - g[b] || a - b), w = []
  order.forEach((k, r) => { w[k] = list.length > 1 ? 1 - 0.5 * r / (list.length - 1) : 1 })
  return w
}
function evoEdPickTpl(list, rnd = Math.random) {
  const w = evoEdWeights(list), tot = w.reduce((a, b) => a + b, 0)
  let x = rnd() * tot
  for (let i = 0; i < list.length; i++) { x -= w[i]; if (x < 0) return list[i] }
  return list[list.length - 1]
}

// ---- draws: a draw takes a Draft ticket; without one it buys it on the spot for EVO_ED.ticket cristaux ----
// One transaction: check, pay, draw, update guarantees, add the card, log, save. The reveal only shows it.
function evoEdDraw(rnd = Math.random) {
  const s = evoState(), d = evoEd()
  if (d.pending) return null // the previous card has not been revealed yet
  s.tickets ||= 0
  if (s.tickets < 1 && s.cristaux < EVO_ED.ticket) return null // a draw takes a ticket, or buys one with cristaux
  const ev = evoCurrentEvent(), { pools, index } = evoEdWeek(ev)
  const c = d.counters
  c.A++; c.B++
  let pool
  if (c.A >= EVO_ED.pity.A) pool = "A"
  else if (c.B >= EVO_ED.pity.B) pool = rnd() < EVO_ED.odds.A / (EVO_ED.odds.A + EVO_ED.odds.B) ? "A" : "B"
  else { const r = rnd(); pool = r < EVO_ED.odds.A ? "A" : r < EVO_ED.odds.A + EVO_ED.odds.B ? "B" : "C" }
  if (pool === "A") { c.A = 0; c.B = 0 }
  if (pool === "B") c.B = 0
  const list = pools[pool]
  const tpl = evoEdPickTpl(list, rnd)
  if (s.tickets >= 1) s.tickets--; else s.cristaux -= EVO_ED.ticket
  const isNew = !(pkmn[tpl.sp].caught > 0)
  if (isNew) givePkmn(pkmn[tpl.sp], 1) // same as a capture: the Draft can hold Pokemon found nowhere else
  const dup = Object.values(evoCards().cards).some((c) => c.sp === tpl.sp && c.ed === tpl.ed)
  let uid = null, frags = 0
  if (dup) { frags = EVO_ED.dupFrags[pool]; s.frags ||= {}; s.frags[tpl.sp] = (s.frags[tpl.sp] || 0) + frags }
  else { const card = evoAddCard({ uid: Date.now().toString(36) + Math.floor(rnd() * 1e9).toString(36), sp: tpl.sp, ed: tpl.ed, train: 0, ups: [], ps: tpl.ps.map((p) => [...p]), tilt: null, ivs: { ...tpl.ivs }, src: `${ev.id}:${index}:${pool}`, at: Date.now() }); uid = card.uid; evoAutoEquip(card) }
  const entry = { at: Date.now(), ev: ev.id, pool, sp: tpl.sp, uid, isNew, frags }
  d.log.unshift(entry); d.log.length = Math.min(d.log.length, EVO_ED.logMax)
  d.pending = entry
  evoEventProgress("draftDraws", 1)
  saveGame()
  return entry
}

// ---- retirement of the old combat Draft and Recruitment (decision of 11/12) ----
// A combat Draft left running in a save gives its Pokemon their real data back; coins and fragments stay.
function evoEdRetireOldDraft() {
  const old = evoState().draft
  if (!old) return
  for (const sp in old.snapshot || {}) if (pkmn[sp]) Object.assign(pkmn[sp], old.snapshot[sp])
  if (saved.previewTeams?.evoDraft) { if (saved.currentPreviewTeam === "evoDraft") saved.currentPreviewTeam = old.prevTeam || "preview1"; delete saved.previewTeams.evoDraft }
  delete evoState().draft
}

// ---- hooks ----
// Called by the engine on a real trainer victory (scripts/explore.js), never on a retreat.
function evoOnTrainerWin(area) { if (evoIsBoss(area)) evoCristauxBossWin(area.id); if (typeof evoSocWin === "function") evoSocWin(area) }

// A combat Draft left running in an old save is closed once the save is loaded.
window.addEventListener("load", () => setTimeout(() => { if (saved?.evo) evoEdRetireOldDraft() }, 1500))

// Draft tickets are back (feedback 15/12): bought with cristaux, 100 each, or won in event objectives.
function evoEdBuy(n = 1) { const s = evoState(); if (s.cristaux < n * EVO_ED.ticket) return false; s.cristaux -= n * EVO_ED.ticket; s.tickets = (s.tickets || 0) + n; saveGame(); return true }
function evoEdLeft(ms) { return ms >= 3 * 86400000 ? t("ed.daysLeft", { n: Math.floor(ms / 86400000) }) : t("ed.hoursLeft", { n: Math.max(1, Math.ceil(ms / 3600000)) }) }
