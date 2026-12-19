// ---- Pokechill Evo: event Gallery and its shards (decision of 15/12, like FC Mobile's event shards) ----
// The anti-luck of an event: shards won by playing the event complete the puzzle of the card you choose, no draw. The Gallery holds
// 4 Pokemon of the event's types that are NOT in its Draft, the best one at the GEN of the 3rd featured card
// (never the top featured card). Shards belong to one event: what is left at its end becomes Bottle Caps.
// ESTIMATE 15/12: a whole event played (objectives, 3 boss levels, the daily boss, a few duplicates) gives about
// 400 shards, so the best card takes most of the event, the smallest one about a week.
const EVO_GAL = { obj: 30, evb: [20, 40, 60], evbDaily: 5, dup: { A: 30, B: 8, C: 2 }, prices: [400, 300, 220, 160], legend: 500, capsPer: 5 }

const EVO_GAL_LEGENDS = ["articuno", "zapdos", "moltres", "galarianArticuno", "galarianZapdos", "galarianMoltres", "raikou", "entei", "suicune", "regirock", "regice", "registeel", "regieleki", "regidrago", "latias", "latios", "uxie", "mesprit", "azelf", "heatran", "cresselia", "cobalion", "terrakion", "virizion", "tornadus", "thundurus", "landorus", "enamorus", "tapuKoko", "tapuLele", "tapuBulu", "tapuFini", "silvally", "glastrier", "spectrier", "okidogi", "munkidori", "fezandipiti", "woChien", "chienPao", "tingLu", "chiYu", "walkingWake", "ironLeaves", "gougingFire", "ragingBolt", "ironBoulder", "ironCrown"]
function evoGalName(ev = evoCurrentEvent()) { return ev.shard?.name?.[evoLang()] || ev.shard?.name?.en || t("gal.shards") }
function evoGalIcon(ev = evoCurrentEvent()) { return `<img class="evo-ico" src="${ev.shard?.icon || `img/items/${ev.types[0]}Gem.png`}" alt="">` }
function evoGalState(ev = evoCurrentEvent()) { const s = evoState(); s.gal ||= {}; const st = (s.gal[ev.id] ||= { n: 0, got: {} }); st.end = Date.parse(ev.end) || st.end || 0; /* follows an event made longer or shorter */ return st }

// No legendary, mythical, Ultra Beast, Paradox or special form in the Gallery (feedback 15/12: never a top card).
// The game keeps no legendary flag (base stats are tiers 1-6 at runtime), hence the list, plus the rift lists.
const EVO_GAL_SPECIAL = /^(galarian)?(articuno|zapdos|moltres)|raikou|entei|suicune|^regi|latia|latio|uxie|mesprit|azelf|heatran|cresselia|phione|cobalion|terrakion|virizion|tornadus|thundurus|landorus|enamorus|^tapu|typeNull|silvally|cosmo|nihilego|buzzwole|pheromosa|xurkitree|celesteela|kartana|guzzlord|poipole|naganadel|stakataka|blacephalon|kubfu|urshifu|glastrier|spectrier|wochien|chienpao|tinglu|chiyu|okidogi|munkidori|fezandipiti|ogerpon|pecharunt|melmetal|^iron[A-Z]|greatTusk|screamTail|bruteBonnet|flutterMane|slitherWing|sandyShocks|roaringMoon|walkingWake|gougingFire|ragingBolt|Ash$/
function evoGalSpecial(sp) { return EVO_GAL_SPECIAL.test(sp) || EVO_RIFTS[1].pool.includes(sp) || EVO_RIFT_EVENT.pool.includes(sp) }
function evoGalCards(ev = evoCurrentEvent()) {
  if (ev.__gal) return ev.__gal
  const d = evoEdDraftOf(ev), ed = ev.edition || "event"
  // 17/12 (feedback: "the puzzle Pokemon must make you want them"): the strongest species of the event's types
  // that are not featured (A) cards, Draft B species included, at the GEN of the 2nd featured card (was the 3rd,
  // among weaker species only, so the puzzle gave Pokemon nobody would put in a team).
  const inDraft = new Set(d.weeks.flatMap((w) => w.A).map((x) => x.sp))
  const g = (sp) => evoGenOf(sp, evoEdIvs([5, 5, 4, 4, 4, 5])).gen
  const gens = d.weeks[d.weeks.length - 1].A.map((x) => evoGenOf(x.sp, x.ivs).gen).sort((a, b) => b - a)
  const top = gens[1] ?? gens[gens.length - 1] ?? 60 // the 2nd featured card, never the 1st
  const picks = evoEdSpeciesOfTypes(ev.types, ["A", "S", "B"]).filter((sp) => !inDraft.has(sp) && !evoGalSpecial(sp)).sort((a, b) => g(b) - g(a)).slice(0, 4)
  const out = picks.map((sp, i) => ({ ...evoEdTemplate(sp, ed, "G", evoEdTuneIvs(sp, top - i), evoEdAutoPs(sp, i > 1 ? "silver" : "gold")), price: EVO_GAL.prices[i] }))
  // 17/12 (tester's idea): a 5th, bigger Pokemon, last in the queue: a minor legendary or a Paradox legendary of the
  // event's types, never a featured card. It is meant for players who play the whole event (and more).
  const legend = EVO_GAL_LEGENDS.filter((sp) => pkmn[sp]?.bst && pkmn[sp].type?.some((tp) => ev.types.includes(tp)) && !inDraft.has(sp)).sort((a, b) => g(b) - g(a) || a.localeCompare(b))[0]
  if (legend) out.unshift({ ...evoEdTemplate(legend, ed, "G", evoEdTuneIvs(legend, top), evoEdAutoPs(legend, "gold")), price: EVO_GAL.legend })
  Object.defineProperty(ev, "__gal", { value: out, enumerable: false })
  return out
}

function evoGalGain(n, why) {
  if (!(n > 0)) return 0
  const ev = evoCurrentEvent(), st = evoGalState(ev)
  st.n += n
  if (why) evoToast(`${evoGalIcon(ev)}<span>+${n} ${evoEsc(evoGalName(ev))} · ${why}</span>`, "gold")
  return n
}
// A puzzle of 9 pieces per card (feedback 15/12): each piece costs a ninth of the card's price and uncovers a part
// of the Pokemon; the 9th piece gives the card. Pieces are placed in a fixed shuffled order per species.
const EVO_GAL_PIECES = 9
// Each piece costs more than the last (feedback 15/12), always an even number: piece k weighs k + 5, so the
// last piece costs about 2.6× the first and the 9 add up to about the card's price.
function evoGalPieceCost(tpl, k = 0) { return Math.max(2, 2 * Math.round((tpl.price * (k + 5)) / 81 / 2)) }
function evoGalLeft(tpl, k) { let n = 0; for (let i = k; i < EVO_GAL_PIECES; i++) n += evoGalPieceCost(tpl, i); return n }
function evoGalOrder(sp) { return [...Array(EVO_GAL_PIECES).keys()].sort((a, b) => evoEdHash(sp + a) - evoEdHash(sp + b)) }
// Fixed order (decision 15/12): the Pokemon come one after another, the best one last. A puzzle already started
// (older saves) is finished first.
function evoGalQueue(ev) { return evoGalCards(ev).slice().reverse() }
function evoGalNext(ev = evoCurrentEvent(), st = evoGalState(ev)) {
  const q = evoGalQueue(ev).filter((c) => !st.got[c.sp])
  return q.find((c) => (st.pieces || {})[c.sp] > 0) || q[0] || null
}
function evoGalPiece(sp) {
  const ev = evoCurrentEvent(), st = evoGalState(ev), tpl = evoGalCards(ev).find((x) => x.sp === sp)
  st.pieces ||= {}
  if (evoGalNext(ev, st)?.sp !== sp) return null
  const cost = tpl && evoGalPieceCost(tpl, st.pieces[sp] || 0)
  if (!tpl || st.got[sp] || st.n < cost) return null
  st.n -= cost
  const k = (st.pieces[sp] = (st.pieces[sp] || 0) + 1)
  let card = null
  if (k >= EVO_GAL_PIECES) {
    st.got[sp] = Date.now()
    if (!(pkmn[sp].caught > 0)) givePkmn(pkmn[sp], 1)
    card = evoAddCard({ uid: Date.now().toString(36) + Math.floor(Math.random() * 1e9).toString(36), sp, ed: tpl.ed, train: 0, ups: [], ps: tpl.ps.map((p) => [...p]), tilt: null, ivs: { ...tpl.ivs }, src: `${ev.id}:gal`, at: Date.now() })
    evoAutoEquip(card)
  }
  saveGame()
  return { k, card }
}
// Shards of an event that is over become Bottle Caps (5 for 1), once.
function evoGalSettle() {
  const s = evoState(), cur = evoCurrentEvent().id
  let caps = 0
  for (const [id, st] of Object.entries(s.gal || {})) if (id !== cur && !st.done && (Date.parse(evoEventData.find((e) => e.id === id)?.end) || st.end || Infinity) < Date.now()) { caps += Math.floor(st.n / EVO_GAL.capsPer); st.n = 0; st.done = true }
  if (caps) { evoGive("bottleCap", caps); evoToast(`<span>${t("gal.settled", { n: caps })}</span>`, "gold") }
  return caps
}

// ---- sources ----
{ // objectives of the event
  const base = evoEventProgress
  evoEventProgress = function () {
    const st = evoEventState(evoCurrentEvent()), before = Object.keys(st.claimed).length
    const r = base.apply(this, arguments)
    const k = Object.keys(evoEventState(evoCurrentEvent()).claimed).length - before
    if (k > 0) evoGalGain(k * EVO_GAL.obj, t("gal.fromObj"))
    return r
  }
}
{ // event boss: each level's first win, then once a day
  const base = evoEvbWin
  evoEvbWin = function (run) {
    const ev = evoCurrentEvent(), st = evoEvbState(ev), d = EVO_EVB[run?.i]
    const first = d && !st.won[d.k], day = st.day
    const r = base.apply(this, arguments)
    if (d && run.ev === ev.id) { if (first && st.won[d.k]) evoGalGain(EVO_GAL.evb[run.i], t("gal.fromBoss")); else if (st.day !== day) evoGalGain(EVO_GAL.evbDaily, t("gal.fromBoss")) }
    return r
  }
}
{ // duplicates of the event's Draft (shown in the reveal, no toast)
  const base = evoEdDraw
  evoEdDraw = function () {
    const e = base.apply(this, arguments)
    if (e && e.frags && e.ev === evoCurrentEvent().id) e.shards = evoGalGain(EVO_GAL.dup[e.pool])
    return e
  }
}

// ---- screen (Event tab): the puzzle ----
const evoGalView = { sel: null, last: -1 }
function evoGalHtml() {
  evoGalSettle()
  const ev = evoCurrentEvent(), st = evoGalState(ev), cards = evoGalCards(ev)
  if (!cards.length) return ""
  st.pieces ||= {}
  const next = evoGalNext(ev, st), queue = evoGalQueue(ev)
  const cur = queue.find((c) => c.sp === evoGalView.sel && st.got[c.sp]) || next || queue[queue.length - 1]
  const k = st.got[cur.sp] ? EVO_GAL_PIECES : st.pieces[cur.sp] || 0, order = evoGalOrder(cur.sp), shown = new Set(order.slice(0, k))
  const cost = evoGalPieceCost(cur, k), can = !st.got[cur.sp] && st.n >= cost, fresh = evoGalView.last
  evoGalView.last = -1
  const tiles = [...Array(EVO_GAL_PIECES).keys()].map((i) => `<div class="evo-gal-tile ${shown.has(i) ? "on" : ""} ${i === fresh ? "pop" : ""}"><span>?</span></div>`).join("")
  const picks = queue.map((c) => { const n = st.got[c.sp] ? EVO_GAL_PIECES : st.pieces[c.sp] || 0, open = st.got[c.sp] || c === next
    return `<div class="evo-gal-pick ${c === cur ? "on" : ""} ${st.got[c.sp] ? "got" : ""} ${open ? "" : "locked"}" ${open ? `onclick="evoGalView.sel='${c.sp}'; evoRenderPanel()"` : ""} title="${st.got[c.sp] ? format(c.sp) : "???"}">
      <img class="${st.got[c.sp] ? "" : "shadow"}" src="img/pkmn/sprite/${c.sp}.png" alt=""><small>${open ? `${n}/${EVO_GAL_PIECES}` : "🔒"}</small></div>` }).join("")
  return `<div class="evo-gal ed-${ev.edition || "event"}">
    <div class="evo-gal-head"><div><h3>${t("gal.title")}</h3><div class="evo-hint">${t("gal.rule")}</div></div>
      <div class="evo-gal-wallet">${evoGalIcon(ev)}<b>${st.n}</b><small>${evoEsc(evoGalName(ev))}</small></div></div>
    <div class="evo-gal-body">
      <div class="evo-gal-puzzle ${st.got[cur.sp] ? "done" : ""}"><div class="evo-gal-face">${evoCardHtml(evoEdCardOf(cur), { noShiny: true })}</div><div class="evo-gal-grid">${tiles}</div></div>
      <div class="evo-gal-side">
        <div class="evo-gal-count"><b>${k}/${EVO_GAL_PIECES}</b> ${t("gal.pieces")}</div>
        <span class="evo-bar"><span style="width:${(k / EVO_GAL_PIECES) * 100}%"></span></span>
        ${st.got[cur.sp] ? `<div class="evo-gal-won">${t("gal.won", { name: format(cur.sp) })}</div>`
          : `<div class="evo-btn big ${can ? "" : "off"}" onclick="evoGalDoPiece('${cur.sp}')">${t("gal.place")} · ${cost} ${evoGalIcon(ev)}</div>
             <small class="evo-hint">${t("gal.left", { n: evoGalLeft(cur, k) })}</small>`}
        <div class="evo-gal-picks">${picks}</div>
      </div>
    </div>
    <div class="evo-hint evo-gal-how">${t("gal.how", { name: evoEsc(evoGalName(ev)) })}</div>
  </div>`
}
function evoGalDoPiece(sp) {
  const st = evoGalState(), before = new Set(evoGalOrder(sp).slice(0, (st.pieces || {})[sp] || 0))
  const r = evoGalPiece(sp)
  if (!r) return
  evoGalView.sel = sp
  evoGalView.last = evoGalOrder(sp).find((i) => !before.has(i))
  if (r.card) { evoPulse?.(); evoToast(`${evoSprite(sp)}<span>${t("gal.won", { name: format(sp) })}</span>`, "card", true) }
  evoRenderPanel()
}
window.addEventListener("load", () => { try { evoGalSettle() } catch (e) {} })
