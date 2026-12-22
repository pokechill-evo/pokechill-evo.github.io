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

// ---------- 5. The 12 strikes of midnight (lot 77, 22/12; FC Mobile style daily chain) ----------
// events.json "countdown": one strike opens each day from "start" (the 12th on New Year's Day). Strikes are chained:
// strike k needs strike k-1, so a missed day is caught up later. Each strike has more Pokemon, a higher level and its
// own field modifier ("fields"). The first win of strike k pays shards + k event shards; the 12th also pays "final".
const EVO_MID_N = 12
function evoMidState(ev = evoCurrentEvent()) { const s = evoState(); s.mid ||= {}; return (s.mid[ev.id] ||= { won: {} }) }
function evoMidOpen(ev, k, now = Date.now()) { return !!ev.countdown && now >= Date.parse(ev.countdown.start) + (k - 1) * 86400000 }
function evoMidReady(ev, k, st = evoMidState(ev)) { return k >= 1 && k <= EVO_MID_N && evoMidOpen(ev, k) && (k === 1 || !!st.won[k - 1]) }
function evoMidStrike(ev, k) {
  const c = ev.countdown, team = evoEvbTeam(ev), r = k % Math.max(1, team.length)
  return {
    lvl: Math.round(c.levels[0] + ((c.levels[1] - c.levels[0]) * (k - 1)) / (EVO_MID_N - 1)),
    fields: (c.fields?.[k - 1] || []).filter((f) => field[f]),
    team: [...team.slice(r), ...team.slice(0, r)].slice(0, Math.min(6, 1 + Math.floor(k / 2))),
    shards: (c.shards || 0) + k,
  }
}
function evoMidBattle(k) {
  const ev = evoCurrentEvent()
  if (!evoMidReady(ev, k)) return false
  const x = evoMidStrike(ev, k), area = evoSocArea("evoMidnight", `${evoEvbName(ev)} · ${t("mid.strike", { n: k })}`, evoEvbSprite(ev))
  evoSocFill(area, x.team.map((sp) => ({ sp, lvl: x.lvl, mv: [] })))
  area.fieldEffect = x.fields.length ? x.fields.map((f) => field[f].id) : undefined
  evoSocStart("evoMidnight", { kind: "mid", ev: ev.id, k })
  return true
}
function evoMidWin(run) {
  const ev = evoCurrentEvent(), st = evoMidState(ev)
  if (run.ev !== ev.id || !ev.countdown || st.won[run.k]) return false
  st.won[run.k] = Date.now()
  evoGalGain(evoMidStrike(ev, run.k).shards, t("mid.strike", { n: run.k }))
  if (run.k === EVO_MID_N) evoGiveReward(ev.countdown.final, ev)
  evoToast(`<span>🎆 ${t(run.k === EVO_MID_N ? "mid.midnight" : "mid.won", { n: run.k })}</span>`, "gold", true)
  return true
}
{
  const base = evoSocResult
  evoSocResult = function (area, won) {
    const run = evoState().socRun
    if (area?.id === "evoMidnight" && run?.kind === "mid") { evoState().socRun = null; if (won) evoMidWin(run); saveGame(); return }
    return base.apply(this, arguments)
  }
}
window.addEventListener("load", () => { if (saved?.lastAreaJoined === "evoMidnight") saved.lastAreaJoined = undefined })
function evoMidHtml(ev = evoCurrentEvent()) {
  if (!ev.countdown) return ""
  const st = evoMidState(ev), next = [...Array(EVO_MID_N).keys()].map((i) => i + 1).find((k) => !st.won[k])
  const cells = [...Array(EVO_MID_N).keys()].map((i) => {
    const k = i + 1, won = !!st.won[k], ready = !won && evoMidReady(ev, k, st)
    return `<div class="evo-gift-cell ${won ? "got" : ready ? "open" : "shut"} ${k === EVO_MID_N ? "special" : ""}" ${ready ? `onclick="evoMidBattle(${k})"` : ""}><span>${k}</span>${won ? "✔" : ready ? "🎆" : "🔒"}</div>`
  }).join("")
  let body = `<p>✔ ${t("mid.allDone")}</p>`
  if (next) {
    const x = evoMidStrike(ev, next), ready = evoMidReady(ev, next, st)
    const mods = x.fields.map((f) => t("boss.f." + f)).join(" · ")
    body = `<div class="evo-evb-row ${ready ? "" : "locked"}"><div><b>${t("mid.strike", { n: next })}</b> <small>${t("evb.lvl", { lvl: x.lvl })} · ${t("mid.size", { n: x.team.length })}</small> ${ready ? evoGenChip(evoGenReco(x.lvl)) : ""}
      <div class="evo-hint">${mods ? `${t("mid.mod")} ${mods}` : ""}</div><div class="evo-hint">${evoGalIcon(ev)}${x.shards}${next === EVO_MID_N ? ` + ${EVO_CRISTAL}${ev.countdown.final?.cristaux || 0} + ${t("evb.card", { edition: t("ed." + (ev.edition || "event")) })}` : ""}</div></div>
      ${ready ? `<div class="evo-btn" onclick="evoMidBattle(${next})">${t("boss.fight")}</div>` : `<span class="evo-hint">${evoMidOpen(ev, next) ? t("evb.locked") : t("mid.opens", { time: evoEdLeft(Date.parse(ev.countdown.start) + (next - 1) * 86400000 - Date.now()) })}</span>`}</div>`
  }
  return `<div class="evo-gifts evo-mid"><div class="evo-quests-head"><h3>🎆 ${t("mid.title")}</h3><span class="evo-quests-count">${Object.keys(st.won).length}/${EVO_MID_N}</span></div>
    <div class="evo-hint">${t("mid.intro")}</div><div class="evo-gift-grid">${cells}</div>${body}</div>`
}

// ---------- 6. New Year's resolution (lot 77, 22/12; weekly pledge) ----------
// events.json "resolutions": each week (Monday UTC) the player pledges ONE of them. Only what is done after the pledge
// counts, the pledge cannot be changed, and it pays "reward" (shards, cristaux, items) only if kept before the week ends.
function evoResWeek(ev) { const s = evoState(); s.resol ||= {}; const r = (s.resol[ev.id] ||= {}); return r[evoWeekIndex()] }
function evoResPledge(id) {
  const ev = evoCurrentEvent(), s = evoState(), o = (ev.resolutions || []).find((x) => x.id === id)
  if (!o || evoResWeek(ev)) return false
  if (typeof confirm === "function" && !confirm(t("res.confirm", { text: evoResText(o) }))) return false
  s.resol[ev.id][evoWeekIndex()] = { id, n: 0, at: Date.now() }
  saveGame(); evoRenderPanel?.()
  return true
}
{
  const base = evoEventProgress
  evoEventProgress = function (kind, n = 1, detail) {
    const r = base.apply(this, arguments), ev = evoCurrentEvent(), p = evoResWeek(ev), o = p && (ev.resolutions || []).find((x) => x.id === p.id)
    if (o && !p.done && o.kind === kind && (kind !== "killsType" || (detail || []).includes(o.type))) {
      p.n += n
      if (p.n >= o.goal) {
        p.done = Date.now()
        evoGiveReward(o.reward, ev)
        if (o.reward?.shards) evoGalGain(o.reward.shards)
        evoToast(`<span>🥂 ${t("res.kept")}</span>`, "gold", true)
      }
    }
    return r
  }
}
function evoResText(o) { return t("obj." + o.kind, { goal: o.goal, type: o.type ? format(o.type) : "" }) }
function evoResReward(r) { return [r.shards ? `${evoGalIcon()}${r.shards}` : "", r.cristaux ? `${EVO_CRISTAL}${r.cristaux}` : "", ...(r.items || []).map(([id, n]) => `<img class="evo-ico" src="img/items/${id}.png" alt="">x${n}`)].filter(Boolean).join(" ") }
function evoResHtml(ev = evoCurrentEvent()) {
  if (!ev.resolutions?.length) return ""
  const p = evoResWeek(ev), o = p && ev.resolutions.find((x) => x.id === p.id)
  const end = Math.min(Date.parse(ev.end), (evoWeekIndex() + 1) * EVO_WEEK_MS + EVO_WEEK_OFFSET)
  const head = `<div class="evo-quests-head"><h3>🥂 ${t("res.title")}</h3><span class="evo-quests-count">${t("res.ends", { time: evoEdLeft(end - Date.now()) })}</span></div>`
  if (o) return `<div class="evo-gifts evo-res">${head}<div class="evo-hint">${t(p.done ? "res.doneTxt" : "res.pledged")}</div>
    ${evoQuestRow({ k: o.kind, type: o.type, text: evoResText(o), cur: p.n, goal: o.goal, done: !!p.done, reward: `<span class="evo-rewards">${evoResReward(o.reward || {})}</span>` })}</div>`
  return `<div class="evo-gifts evo-res">${head}<div class="evo-hint">${t("res.intro")}</div>
    <div class="evo-gift-pick">${ev.resolutions.map((x) => `<div class="evo-gift-opt" onclick="evoResPledge('${x.id}')"><b>${evoResText(x)}</b><small>${evoResReward(x.reward || {})}</small></div>`).join("")}</div></div>`
}
