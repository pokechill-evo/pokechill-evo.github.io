// ---- Pokechill Evo: Card Market and éclats (lot 5, docs/GAME_DESIGN_V8.md decisions of 11/12) ----
// So that not everything rests on luck: a Draft card can be sold for cristaux, and cristaux buy the card of
// your choice. Every card of every Draft is on sale, past and automatic events included, at a price set by its
// Reserve and its value (see evoMkValue). Only Draft cards are sold (captured Pokemon never).
// Since 15/12 the Market uses cristaux (éclats were merged: one currency less). A chosen featured card costs
// about 60 draws (6000), the average luck needed to draw THAT featured card (1 in 3 of 4.9 %), so the Market
// evens out bad luck and never beats drawing. Selling gives back 1/25 of the buying price: about 20 cristaux
// per draw on average (4.9 % A, 28.2 % B, 66.9 % C), a fifth of a draw, so selling never pays for drawing.

// Since 15/12 (evening) the Market is paid in Bottle Caps, like FC Mobile coins: cristaux are only for the Draft,
// prices are the cristaux prices / 10 (the rate of the boss rewards, 200 cristaux next to 20 caps).
const EVO_MK = { sell: { A: 24, B: 3, C: 1 }, buy: { A: 600, B: 60, C: 6 }, sellShare: 25, genRef: { A: 54, B: 49, C: 38 } } // genRef: median GEN of each Reserve (measured 15/12, linear GEN)

// Card value (11/12, ESTIMATE): the Reserve price times a rating. GEN against the Reserve's usual GEN
// (±5 % a point), plus each Playstyle by its tier and level, halved when it does not suit the card's profile.
// Clamped to ×0.6–×1.8. Selling always gives 1/25 of the buying price of the same card: no profit loop.
const EVO_MK_PS = { S: 0.3, A: 0.18, B: 0.08, C: -0.05 }, EVO_MK_Q = { silver: 1, gold: 1.5, elite: 2, prism: 2 }
function evoMkValue(card, pool) {
  const gen = evoGenOf(card.sp, card.ivs).gen, prof = evoProfileOf(card.sp, card.ivs)
  const g = (gen - EVO_MK.genRef[pool]) * 0.05
  const ps = pool === "C" ? [] : (card.ps || []).map(([k, q]) => {
    const fit = (EVO_ED_PS[prof] || EVO_ED_PS.flex).includes(k)
    return { k, q, tier: EVO_PS_TIER[k] || "C", fit, v: (EVO_MK_PS[EVO_PS_TIER[k] || "C"]) * (EVO_MK_Q[q] || 1) * (fit ? 1 : 0.5) }
  })
  const m = Math.min(1.8, Math.max(0.6, 1 + g + ps.reduce((a, x) => a + x.v, 0)))
  return { m: Math.round(m * 100) / 100, gen, g, ps }
}
function evoMkPrice(card, pool) { const b = EVO_MK.buy[pool], r = b >= 300 ? 10 : 1; return Math.max(3, Math.round((b * evoMkValue(card, pool).m) / r) * r) }
function evoMkSellPrice(card) { const pool = evoMkPool(card); return Math.max(1, Math.floor(evoMkPrice(card, pool) / EVO_MK.sellShare)) }
// One line for the player: "Value ×1.2 · GEN 63 (+2) · Technicien S".
function evoMkValueHtml(card, pool) {
  const v = evoMkValue(card, pool), d = v.gen - EVO_MK.genRef[pool]
  const cls = v.m >= 1.15 ? "up" : v.m <= 0.9 ? "down" : ""
  return `<small class="evo-mk-val ${cls}">${t("mk.value", { m: v.m.toLocaleString(undefined, { minimumFractionDigits: 2 }) })} · GEN ${v.gen} (${d >= 0 ? "+" : ""}${d})${v.ps.map((x) => ` · ${t("ps." + x.k)}${x.fit ? "" : " ⚠"}`).join("")}</small>`
}

function evoCapsPay(n) { item.bottleCap.got -= n } // outside evoMkBuy, where "item" is the offer
function evoEclats() { return item.bottleCap?.got || 0 } // the Market pays in Bottle Caps since 15/12 (evening)
const evoMkPool = (card) => card?.src?.split(":")[2]

// Catalogue: the Drafts of every event that has started (newest first), only the weeks already open.
const EVO_MK_FIRST = Date.parse("2026-12-07"), evoMkAuto = {} // first Draft actually played (the Frozen Festival): the 30/11 Fairy week never had one (feedback 15/12)
function evoMkCatalog(now = Date.now()) {
  const evs = evoEventData.filter((e) => Date.parse(e.start) <= now)
  const cur = evoCurrentEvent(now)
  if (!evs.includes(cur)) evs.push(cur)
  // Automatic weeks too (15/12): once a Draft has opened, all its Pokemon stay on sale.
  for (let w = evoWeekIndex(EVO_MK_FIRST); w < evoWeekIndex(now); w++) {
    const at = w * EVO_WEEK_MS + EVO_WEEK_OFFSET
    if (!evoEventData.some((e) => Date.parse(e.start) <= at && at < Date.parse(e.end))) evs.push(evoMkAuto[w] ||= evoAutoEvent(w))
  }
  const out = [], seen = new Set()
  for (const ev of evs.sort((a, b) => Date.parse(b.start) - Date.parse(a.start))) {
    const d = evoEdDraftOf(ev)
    const add = (tpl, wk) => { const id = `${ev.id}:${wk}:${tpl.pool}:${tpl.sp}`; if (!seen.has(id)) { seen.add(id); out.push({ id, ev, wk, tpl, price: evoMkPrice(tpl, tpl.pool) }) } }
    d.weeks.forEach((w, i) => { if (i === 0 || w.start <= now) { w.A.forEach((tpl) => add(tpl, i)); w.B.forEach((tpl) => add(tpl, i)) } })
    d.C.forEach((tpl) => add(tpl, 0))
  }
  return out
}
// Same rule as a Draft duplicate: same species in the same edition.
function evoMkOwned(tpl) { return Object.values(evoCards().cards).some((c) => c.sp === tpl.sp && c.ed === tpl.ed) }

function evoMkCanBuy(item) {
  if (!item) return "gone"
  if (evoMkOwned(item.tpl)) return "owned"
  if (evoEclats() < item.price) return "eclats"
  return true
}
// One transaction: check, pay, add the card (and the species, like a capture), save.
function evoMkBuy(id) {
  const item = evoMkCatalog().find((x) => x.id === id)
  if (evoMkCanBuy(item) !== true) return null
  const s = evoState(), tpl = item.tpl
  evoCapsPay(item.price)
  if (!(pkmn[tpl.sp].caught > 0)) givePkmn(pkmn[tpl.sp], 1)
  const card = evoAddCard({ uid: Date.now().toString(36) + Math.floor(Math.random() * 1e9).toString(36), sp: tpl.sp, ed: tpl.ed, train: 0, ups: [], ps: tpl.ps.map((p) => [...p]), tilt: null, ivs: { ...tpl.ivs }, src: `${item.ev.id}:${item.wk}:${tpl.pool}`, mk: 1, at: Date.now() })
  evoAutoEquip(card)
  evoMkLog({ at: Date.now(), op: "buy", sp: tpl.sp, pool: tpl.pool, n: -item.price })
  saveGame()
  return card
}

// Sellable: a Draft card that is not locked. Its progress is lost with it (the UI says so). 16/12: an equipped
// card can be sold too (Draft cards are auto-equipped, so nothing could be sold): the base card takes over.
function evoMkCanSell(card) {
  if (!card || card.base || !EVO_MK.sell[evoMkPool(card)] || !/^[^:]+:\d+:[ABC]$/.test(card.src)) return "notDraft"
  if (card.lock) return "locked"
  return true
}
function evoMkSell(uid) {
  const card = evoCards().cards[uid]
  if (evoMkCanSell(card) !== true) return 0
  const n = evoMkSellPrice(card)
  if (evoIsEquipped(card)) delete evoCards().equipped[card.sp] // the free base card fights again
  delete evoCards().cards[uid]
  evoGive("bottleCap", n)
  evoMkLog({ at: Date.now(), op: "sell", sp: card.sp, pool: evoMkPool(card), n, train: card.train || 0 })
  saveGame()
  return n
}
// History of irreversible operations (design §9): the last 100.
function evoMkLog(e) { const s = evoState(); s.mkLog ||= []; s.mkLog.unshift(e); s.mkLog.length = Math.min(s.mkLog.length, 100) }

// ---- screen ----
const EVO_ECLAT = `<img class="evo-ico" src="img/items/bottleCap.png" alt="">`
const evoMkView = { pool: "", mine: false, sort: "price-", type: "", prof: "" }
function evoMarketTab() {
  const v = evoMkView, e = evoEclats()
  const head = `<div class="evo-ed-head"><div><h2>${t("mk.title")}</h2><div class="evo-hint">${t("mk.rule")}</div></div>
    <div class="evo-ed-wallet"><span title="${t("mk.capsTitle")}">${EVO_ECLAT} ${e.toLocaleString()}</span></div></div>
    <div class="evo-row"><div class="evo-btn ${v.mine ? "" : "on"}" onclick="evoMkView.mine=false; evoRenderPanel()">${t("mk.buyTab")}</div><div class="evo-btn ${v.mine ? "on" : ""}" onclick="evoMkView.mine=true; evoRenderPanel()">${t("mk.sellTab")}</div>
    ${v.mine ? "" : ["", "A", "B", "C"].map((p) => `<div class="evo-btn small ${v.pool === p ? "on" : ""}" onclick="evoMkView.pool='${p}'; evoRenderPanel()">${p ? t("ed.reserve", { r: p }) : t("mk.all")}</div>`).join("")}</div>`
  if (v.mine) {
    const mine = Object.values(evoCards().cards).filter((c) => evoMkCanSell(c) !== "notDraft").sort((a, b) => (evoMkPool(a) > evoMkPool(b) ? 1 : -1))
    return head + `<div class="evo-hint">${t("mk.sellInfo")}</div>
      ${mine.length ? `<div class="evo-grid evo-mk-grid">${mine.map((c) => { const ok = evoMkCanSell(c); return `<div class="evo-ed-cell evo-mk-cell">${evoCardHtml(c, { small: true })}
        ${evoIsEquipped(c) ? `<small class="evo-mk-tag">${t("mk.tagEquipped")}</small>` : ""}
        ${ok === true ? `<div class="evo-btn evo-mk-btn" onclick="evoMkDoSell('${c.uid}')">${t("mk.sell")} <b>${EVO_ECLAT} ${evoMkSellPrice(c)}</b></div>` : `<div class="evo-btn evo-mk-btn off">${t("mk.whyLocked")}</div>`}</div>` }).join("")}</div>` : `<div class="evo-hint">${t("mk.noneToSell")}</div>`}`
  }
  // sorting and filters (feedback 15/12): price or GEN, high to low by default; type and profile
  const gen = (x) => evoGenOf(x.tpl.sp, x.tpl.ivs).gen
  const key = { price: (x) => x.price, gen }[v.sort.slice(0, -1)], dir = v.sort.endsWith("-") ? -1 : 1
  const list = evoMkCatalog().filter((x) => (!v.pool || x.tpl.pool === v.pool) && (!v.type || pkmn[x.tpl.sp].type.includes(v.type)) && (!v.prof || evoProfileOf(x.tpl.sp, x.tpl.ivs) === v.prof))
    .sort((a, b) => dir * (key(a) - key(b)) || (a.tpl.sp < b.tpl.sp ? -1 : 1))
  const types = [...new Set(evoMkCatalog().flatMap((x) => pkmn[x.tpl.sp].type))].sort()
  const sel = (k, opts) => `<select class="evo-search" onchange="evoMkView.${k}=this.value; evoRenderPanel()">${opts.map(([val, label]) => `<option value="${val}" ${v[k] === val ? "selected" : ""}>${label}</option>`).join("")}</select>`
  const tools = `<div class="evo-toolbar evo-mk-tools">${sel("sort", [["price-", t("mk.sortPrice") + " ↓"], ["price+", t("mk.sortPrice") + " ↑"], ["gen-", "GEN ↓"], ["gen+", "GEN ↑"]])}
    ${sel("type", [["", t("mk.anyType")], ...types.map((tp) => [tp, evoTypeName(tp)])])}${sel("prof", [["", t("mk.anyProf")], ...["atk", "satk", "tank", "spe", "flex"].map((p) => [p, t("prof." + p)])])}
    <span class="evo-hint">${t("mk.count", { n: list.length })}</span></div>`
  const why = { owned: t("mk.whyOwned"), eclats: t("mk.whyEclats") }
  return head + tools + `<div class="evo-grid evo-mk-grid">${list.map((x) => { const ok = evoMkCanBuy(x); return `<div class="evo-ed-cell evo-mk-cell">${evoCardHtml(evoEdCardOf(x.tpl), { small: true, noShiny: true })}
      <div class="evo-btn evo-mk-btn ${ok === true ? "" : "off"}" onclick="evoMkDoBuy('${x.id}')">${ok === "owned" ? t("mk.owned") : `${t("mk.buy")} <b>${EVO_ECLAT} ${x.price.toLocaleString()}</b>`}</div></div>` }).join("")}</div>`
}
function evoMkDoBuy(id) {
  const item = evoMkCatalog().find((x) => x.id === id)
  if (evoMkCanBuy(item) !== true || !confirm(t("mk.confirmBuy", { name: format(item.tpl.sp), n: item.price }))) return
  if (evoMkBuy(id)) { evoPulse?.(); evoRenderPanel() }
}
function evoMkDoSell(uid) {
  const c = evoCards().cards[uid]
  if (evoMkCanSell(c) !== true) return
  const eq = evoIsEquipped(c) ? "\n" + t("mk.confirmEquipped") : ""
  if (!confirm(t(c.train ? "mk.confirmSellProgress" : "mk.confirmSell", { name: format(c.sp), n: evoMkSellPrice(c), lvl: c.train }) + eq)) return
  if (evoMkSell(uid)) evoRenderPanel()
}
