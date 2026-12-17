// ---- Pokechill Evo: holiday features (validated 16/12, ideas 1, 3 and 4 of docs/PROPOSITIONS_2026-12-16.md) ----
// 1. Gift calendar (20/12 -> 1/1): one present a day, the player picks 1 of 3 shown (small rewards, never a top card).
//    A missed day can still be opened until the calendar ends.
// 3. Event egg (events.json "egg"): every event boss win that counts (first win of each level, then the first win
//    of the day) warms the egg; at "goal" it hatches into the event's card of that Pokemon. Played, never bought.
// 4. Last-days exchange (events.json "exchange"): in the event's last days, ONE featured (Reserve A) card of
//    your choice for a high price in event shards and cristaux. Once per event.

// ---------- 1. Gift calendar ----------
const EVO_GIFTS = { start: "2026-12-20", days: 13 } // 17/12: Christmas moved one day earlier
const EVO_GIFT_SPECIAL = { 4: "redScarf", 5: "whiteScarf", 11: "confetti", 12: "silverTiara" } // 24/12, 25/12, 31/12, 1/1
function evoGiftDay(now = Date.now()) { return Math.floor((now - Date.parse(EVO_GIFTS.start)) / 86400000) }
function evoGiftsOn(now = Date.now()) { const k = evoGiftDay(now); return k >= 0 && k < EVO_GIFTS.days }
function evoGiftState() { const s = evoState(); return (s.gifts ||= { got: {} }) }
// A common accessory the player does not own yet, the same one all day.
function evoGiftDecor(k) {
  const own = new Set(evoWardrobe()), pool = EVO_DECOR_ALL.filter((d) => item[d].rarity === "common" && !own.has(d))
  return pool.length ? pool[evoEdHash("gift" + k) % pool.length] : null
}
function evoGiftOffers(k) {
  const deco = (id) => id && { decor: id }
  const day = [
    [{ items: [["rareCandy", 3]] }, { cristaux: 30 }, deco(evoGiftDecor(k)) || { caps: 15 }],
    [{ caps: 20 }, { items: [["rareCandy", 3]] }, deco(evoGiftDecor(k)) || { cristaux: 30 }],
    [{ cristaux: 30 }, { shards: 20 }, deco(evoGiftDecor(k)) || { caps: 15 }],
  ][k % 3]
  if (k === 4) return [{ card: ["delibird", "winter"] }, deco(EVO_GIFT_SPECIAL[4]), { cristaux: 60 }] // Christmas Eve: Delibird's own gift
  if (k === 5) return [deco(EVO_GIFT_SPECIAL[5]), { items: [["rareCandy", 5]] }, { cristaux: 50 }]
  if (k === 11) return [deco(EVO_GIFT_SPECIAL[11]), { caps: 30 }, { shards: 30 }]
  if (k === 12) return [deco(EVO_GIFT_SPECIAL[12]), { cristaux: 80 }, { items: [["rareCandy", 6]] }] // New Year's Day
  return day
}
function evoGiftLabel(o) {
  if (o.decor) return `<img src="img/decor/${o.decor}.png" alt=""><b>${format(o.decor)}</b><small>${t("gift.decor")}</small>`
  if (o.card) return `${evoSprite(o.card[0], 3)}<b>${format(o.card[0])}</b><small>${t("gift.card", { edition: t("ed." + o.card[1]) })}</small>`
  if (o.cristaux) return `<img src="img/items/iceGem.png" alt=""><b>${o.cristaux}</b><small>${t("gift.cristaux")}</small>`
  if (o.caps) return `<img src="img/items/bottleCap.png" alt=""><b>${o.caps}</b><small>${t("gift.caps")}</small>`
  if (o.shards) return `${evoGalIcon()}<b>${o.shards}</b><small>${evoEsc(evoGalName())}</small>`
  const [id, n] = o.items[0]
  return `<img src="img/items/${id}.png" alt=""><b>x${n}</b><small>${format(id)}</small>`
}
function evoGiftTake(k, i) {
  const st = evoGiftState(), o = evoGiftOffers(k)[i]
  if (!o || st.got[k] !== undefined || k > evoGiftDay() || !evoGiftsOn(Date.parse(EVO_GIFTS.start) + k * 86400000)) return false
  st.got[k] = i
  if (o.decor) evoGive(o.decor, 1)
  if (o.card) evoGiveCard(o.card[0], o.card[1])
  if (o.cristaux) evoCristauxGain(o.cristaux)
  if (o.caps) evoGive("bottleCap", o.caps)
  if (o.shards) evoGalGain(o.shards)
  for (const [id, n] of o.items || []) evoGive(id, n)
  evoToast(`<span>🎁 ${t("gift.got")}</span>`, "gold", true)
  saveGame()
  return true
}
function evoGiftPick(k) {
  const offers = evoGiftOffers(k), date = new Date(Date.parse(EVO_GIFTS.start) + k * 86400000)
  evoPopup(`<h3>🎁 ${t("gift.dayTitle", { date: date.toLocaleDateString(evoLang() === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long" }) })}</h3>
    <p>${t("gift.pick")}</p><div class="evo-gift-pick">${offers.map((o, i) => `<div class="evo-gift-opt" onclick="evoGiftTake(${k}, ${i}) && evoGiftsPopup()">${evoGiftLabel(o)}</div>`).join("")}</div>`)
}
function evoGiftsHtml() {
  if (!evoGiftsOn()) return ""
  const st = evoGiftState(), today = evoGiftDay()
  const cells = [...Array(EVO_GIFTS.days).keys()].map((k) => {
    const date = new Date(Date.parse(EVO_GIFTS.start) + k * 86400000).getUTCDate(), got = st.got[k] !== undefined, open = k <= today
    const sp = EVO_GIFT_SPECIAL[k] ? " special" : ""
    return `<div class="evo-gift-cell${sp} ${got ? "got" : open ? "open" : "shut"} ${k === today ? "today" : ""}" ${open && !got ? `onclick="evoGiftPick(${k})"` : ""}>
      <span>${date}</span>${got ? "✔" : open ? "🎁" : "🔒"}</div>`
  }).join("")
  const left = [...Array(today + 1).keys()].filter((k) => st.got[k] === undefined).length
  return `<div class="evo-gifts"><div class="evo-quests-head"><h3>🎁 ${t("gift.title")}</h3>${left ? `<span class="evo-quests-count">${t("gift.left", { n: left })}</span>` : ""}</div>
    <div class="evo-hint">${t("gift.intro")}</div><div class="evo-gift-grid">${cells}</div></div>`
}
function evoGiftsPopup() { evoPopup(evoGiftsHtml()) }
// The daily popup shows the calendar under the quests while it runs.
{
  const base = evoDailyHtml
  evoDailyHtml = function () { return base.apply(this, arguments) + evoGiftsHtml() }
}

// ---------- 3. Event egg ----------
function evoEggState(ev = evoCurrentEvent()) { const s = evoState(); s.egg ||= {}; return (s.egg[ev.id] ||= { n: 0, hatched: 0 }) }
{
  const base = evoEventProgress
  evoEventProgress = function (kind, n = 1) {
    const r = base.apply(this, arguments), ev = evoCurrentEvent()
    if (kind === "eventBoss" && ev.egg && pkmn[ev.egg.sp]) {
      const st = evoEggState(ev)
      if (!st.hatched) {
        st.n = Math.min(ev.egg.goal, st.n + n)
        if (st.n >= ev.egg.goal) { st.hatched = Date.now(); evoGiveCard(ev.egg.sp, ev.edition || "event"); evoToast(`${evoSprite(ev.egg.sp)}<span>${t("egg.hatched", { name: format(ev.egg.sp) })}</span>`, "card", true) }
        else evoToast(`<span>🥚 ${t("egg.warm", { n: st.n, goal: ev.egg.goal })}</span>`, "gold", true)
      }
    }
    return r
  }
}
function evoEggHtml(ev = evoCurrentEvent()) {
  if (!ev.egg || !pkmn[ev.egg.sp]) return ""
  const st = evoEggState(ev), g = ev.egg.goal, stage = st.hatched ? 3 : Math.min(2, Math.floor((3 * st.n) / g))
  const dots = [...Array(g).keys()].map((i) => `<i class="${i < st.n ? "on" : ""}"></i>`).join("")
  return `<div class="evo-egg ${st.hatched ? "done" : ""}">
    <div class="evo-egg-art s${stage}">${st.hatched ? evoSprite(ev.egg.sp, 5) : `<img src="img/items/mysteryEgg.png" alt="">`}</div>
    <div><b>${st.hatched ? t("egg.doneTitle", { name: format(ev.egg.sp) }) : t("egg.title")}</b>
      <p>${st.hatched ? t("egg.doneTxt") : t("egg.txt", { goal: g, edition: t("ed." + (ev.edition || "event")) })}</p>
      <div class="evo-egg-dots">${dots}</div></div></div>`
}

// ---------- 4. Last-days exchange ----------
function evoExchOpenAt(ev) { return Date.parse(ev.end) - ev.exchange.days * 86400000 }
function evoExchState(ev) { const s = evoState(); s.exch ||= {}; return s.exch[ev.id] }
function evoExchList(ev) { const seen = new Set(); return evoEdDraftOf(ev).weeks.flatMap((w) => w.A).filter((x) => !seen.has(x.sp) && seen.add(x.sp)) }
function evoExchBuy(sp) {
  const ev = evoCurrentEvent(), x = ev.exchange, s = evoState(), g = evoGalState(ev)
  const tpl = x && evoExchList(ev).find((c) => c.sp === sp)
  if (!tpl || Date.now() < evoExchOpenAt(ev) || evoExchState(ev) || g.n < x.shards || s.cristaux < x.cristaux) return null
  if (typeof confirm === "function" && !confirm(t("exch.confirm", { name: format(sp), shards: x.shards, cr: x.cristaux, shard: evoGalName(ev) }))) return null
  g.n -= x.shards; s.cristaux -= x.cristaux
  s.exch[ev.id] = { sp, at: Date.now() }
  if (!(pkmn[sp].caught > 0)) givePkmn(pkmn[sp], 1)
  const card = evoAddCard({ uid: Date.now().toString(36) + Math.floor(Math.random() * 1e9).toString(36), sp, ed: tpl.ed, train: 0, ups: [], ps: tpl.ps.map((p) => [...p]), tilt: null, ivs: { ...tpl.ivs }, src: `${ev.id}:exchange:A`, at: Date.now() })
  evoAutoEquip(card)
  evoToast(`${evoSprite(sp)}<span>${t("card.new", { name: format(sp), edition: t("ed." + tpl.ed) })}</span>`, "card", true)
  saveGame(); evoRenderPanel?.()
  return card
}
function evoExchHtml(ev = evoCurrentEvent()) {
  const x = ev.exchange
  if (!x) return ""
  const open = Date.now() >= evoExchOpenAt(ev), done = evoExchState(ev), g = evoGalState(ev), s = evoState()
  const price = `${evoGalIcon(ev)}${x.shards} + ${EVO_CRISTAL}${x.cristaux}`
  const head = `<h3>🔁 ${t("exch.title")}</h3><div class="evo-hint">${t("exch.intro", { days: x.days, price })}</div>`
  if (done) return `<div class="evo-exch">${head}<p>✔ ${t("exch.done", { name: format(done.sp) })}</p></div>`
  if (!open) return `<div class="evo-exch locked">${head}<p>🔒 ${t("exch.opens", { time: evoEdLeft(evoExchOpenAt(ev) - Date.now()), shard: evoGalName(ev) })}</p></div>`
  const can = g.n >= x.shards && s.cristaux >= x.cristaux
  return `<div class="evo-exch">${head}<div class="evo-grid">${evoExchList(ev).map((tpl) => `<div class="evo-ed-cell">${evoCardHtml(evoEdCardOf(tpl), { small: true, noShiny: true })}
    <div class="evo-btn ${can ? "" : "off"}" ${can ? `onclick="evoExchBuy('${tpl.sp}')"` : ""}>${t("exch.take")}</div></div>`).join("")}</div>
    ${can ? "" : `<div class="evo-hint">${t("exch.short", { shard: evoGalName(ev) })}</div>`}</div>`
}

// Egg in the boss part of the Event tab, exchange at the end of the Gallery.
{
  const evb = evoEvbHtml
  evoEvbHtml = function () { return evoEggHtml() + evb.apply(this, arguments) }
  const gal = evoGalHtml
  evoGalHtml = function () { return gal.apply(this, arguments) + evoExchHtml() }
}
