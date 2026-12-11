// ---- Pokechill Evo: Card Market and éclats (lot 5, docs/GAME_DESIGN_V8.md decisions of 11/12) ----
// So that not everything rests on luck: a Draft card can be sold for éclats, and éclats buy the card of
// your choice. Every card of every Draft is on sale, past events included, at a price set by its Reserve and its value (see evoMkValue).
// Only Draft cards are sold (captured Pokemon never). Éclats are used for nothing else.
// Prices: selling everything gives about 50 éclats per draw (4.9 % A, 28.2 % B, 66.9 % C), so a chosen
// featured card costs about 60 draws of sales, the average luck needed to draw THAT featured card (1 in 3
// of 4.9 %). The Market evens out bad luck, it never beats drawing. See docs/GAME_DESIGN_V8.md §7.13.

const EVO_MK = { sell: { A: 600, B: 60, C: 6 }, buy: { A: 3000, B: 300, C: 30 }, genRef: { A: 71, B: 66, C: 59 } }

// Card value (11/12, ESTIMATE): the Reserve price times a rating. GEN against the Reserve's usual GEN
// (±5 % a point), plus each Playstyle by its tier and level, halved when it does not suit the card's profile.
// Clamped to ×0.6–×1.8. Selling always gives a fifth of the buying price of the same card: no profit loop.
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
function evoMkPrice(card, pool) { const b = EVO_MK.buy[pool]; return Math.max(5, Math.round((b * evoMkValue(card, pool).m) / (b >= 300 ? 10 : 1)) * (b >= 300 ? 10 : 1)) }
function evoMkSellPrice(card) { const pool = evoMkPool(card); return Math.max(1, Math.floor(evoMkPrice(card, pool) / 5)) }
// One line for the player: "Value ×1.2 · GEN 63 (+2) · Technicien S".
function evoMkValueHtml(card, pool) {
  const v = evoMkValue(card, pool), d = v.gen - EVO_MK.genRef[pool]
  const cls = v.m >= 1.15 ? "up" : v.m <= 0.9 ? "down" : ""
  return `<small class="evo-mk-val ${cls}">${t("mk.value", { m: v.m.toLocaleString(undefined, { minimumFractionDigits: 2 }) })} · GEN ${v.gen} (${d >= 0 ? "+" : ""}${d})${v.ps.map((x) => ` · ${t("ps." + x.k)} ${x.tier}${x.fit ? "" : " ⚠"}`).join("")}</small>`
}

function evoEclats() { const s = evoState(); s.eclats ||= 0; return s.eclats }
const evoMkPool = (card) => card?.src?.split(":")[2]

// Catalogue: the Drafts of every event that has started (newest first), only the weeks already open.
function evoMkCatalog(now = Date.now()) {
  const evs = evoEventData.filter((e) => Date.parse(e.start) <= now)
  const cur = evoCurrentEvent(now)
  if (!evs.includes(cur)) evs.push(cur)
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
  s.eclats -= item.price
  if (!(pkmn[tpl.sp].caught > 0)) givePkmn(pkmn[tpl.sp], 1)
  const card = evoAddCard({ uid: Date.now().toString(36) + Math.floor(Math.random() * 1e9).toString(36), sp: tpl.sp, ed: tpl.ed, train: 0, ups: [], ps: tpl.ps.map((p) => [...p]), tilt: null, ivs: { ...tpl.ivs }, src: `${item.ev.id}:${item.wk}:${tpl.pool}`, at: Date.now() })
  evoAutoEquip(card)
  evoMkLog({ at: Date.now(), op: "buy", sp: tpl.sp, pool: tpl.pool, n: -item.price })
  saveGame()
  return card
}

// Sellable: a Draft card that is not equipped and not locked. Its progress is lost with it (the UI says so).
function evoMkCanSell(card) {
  if (!card || card.base || !EVO_MK.sell[evoMkPool(card)] || !/^[^:]+:\d+:[ABC]$/.test(card.src)) return "notDraft"
  if (evoIsEquipped(card)) return "equipped"
  if (card.lock) return "locked"
  return true
}
function evoMkSell(uid) {
  const card = evoCards().cards[uid]
  if (evoMkCanSell(card) !== true) return 0
  const n = evoMkSellPrice(card)
  delete evoCards().cards[uid]
  evoEclats(); evoState().eclats += n
  evoMkLog({ at: Date.now(), op: "sell", sp: card.sp, pool: evoMkPool(card), n, train: card.train || 0 })
  saveGame()
  return n
}
// History of irreversible operations (design §9): the last 100.
function evoMkLog(e) { const s = evoState(); s.mkLog ||= []; s.mkLog.unshift(e); s.mkLog.length = Math.min(s.mkLog.length, 100) }

// ---- screen ----
const EVO_ECLAT = `<img class="evo-ico" src="img/items/megaShard.png" alt="">`
const evoMkView = { pool: "", mine: false }
function evoMarketTab() {
  const v = evoMkView, e = evoEclats()
  const head = `<div class="evo-ed-head"><div><h2>${t("mk.title")}</h2><div class="evo-hint">${t("mk.rule")}</div></div>
    <div class="evo-ed-wallet"><span title="${t("mk.eclats")}">${EVO_ECLAT} ${e.toLocaleString()}</span></div></div>
    <div class="evo-row"><div class="evo-btn ${v.mine ? "" : "on"}" onclick="evoMkView.mine=false; evoRenderPanel()">${t("mk.buyTab")}</div><div class="evo-btn ${v.mine ? "on" : ""}" onclick="evoMkView.mine=true; evoRenderPanel()">${t("mk.sellTab")}</div>
    ${v.mine ? "" : ["", "A", "B", "C"].map((p) => `<div class="evo-btn small ${v.pool === p ? "on" : ""}" onclick="evoMkView.pool='${p}'; evoRenderPanel()">${p ? t("ed.reserve", { r: p }) : t("mk.all")}</div>`).join("")}</div>`
  if (v.mine) {
    const mine = Object.values(evoCards().cards).filter((c) => evoMkCanSell(c) !== "notDraft").sort((a, b) => (evoMkPool(a) > evoMkPool(b) ? 1 : -1))
    const why = { equipped: t("mk.whyEquipped"), locked: t("mk.whyLocked") }
    return head + `<div class="evo-hint">${t("mk.sellInfo")}</div>
      ${mine.length ? `<div class="evo-grid">${mine.map((c) => { const ok = evoMkCanSell(c); return `<div class="evo-ed-cell">${evoCardHtml(c, { small: true })}${evoMkValueHtml(c, evoMkPool(c))}
        <div class="evo-btn ${ok === true ? "" : "off"}" title="${ok === true ? "" : why[ok] || ""}" onclick="evoMkDoSell('${c.uid}')">${t("mk.sell")} · ${evoMkSellPrice(c)} ${EVO_ECLAT}</div></div>` }).join("")}</div>` : `<div class="evo-hint">${t("mk.noneToSell")}</div>`}`
  }
  const list = evoMkCatalog().filter((x) => !v.pool || x.tpl.pool === v.pool)
  const why = { owned: t("mk.whyOwned"), eclats: t("mk.whyEclats") }
  return head + `<div class="evo-grid">${list.map((x) => { const ok = evoMkCanBuy(x); return `<div class="evo-ed-cell">${evoCardHtml(evoEdCardOf(x.tpl), { small: true, noShiny: true })}
      <small class="evo-mk-from">${t("ed.reserve", { r: x.tpl.pool })} · ${evoEsc(evoEventName(x.ev))}</small>${evoMkValueHtml(x.tpl, x.tpl.pool)}
      <div class="evo-btn ${ok === true ? "" : "off"}" title="${ok === true ? "" : why[ok] || ""}" onclick="evoMkDoBuy('${x.id}')">${ok === "owned" ? t("mk.owned") : `${t("mk.buy")} · ${x.price.toLocaleString()} ${EVO_ECLAT}`}</div></div>` }).join("")}</div>`
}
function evoMkDoBuy(id) {
  const item = evoMkCatalog().find((x) => x.id === id)
  if (evoMkCanBuy(item) !== true || !confirm(t("mk.confirmBuy", { name: format(item.tpl.sp), n: item.price }))) return
  if (evoMkBuy(id)) { evoPulse?.(); evoRenderPanel() }
}
function evoMkDoSell(uid) {
  const c = evoCards().cards[uid]
  if (evoMkCanSell(c) !== true) return
  if (!confirm(t(c.train ? "mk.confirmSellProgress" : "mk.confirmSell", { name: format(c.sp), n: evoMkSellPrice(c), lvl: c.train }))) return
  if (evoMkSell(uid)) evoRenderPanel()
}
