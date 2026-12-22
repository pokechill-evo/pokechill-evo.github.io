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
  return `<img src="${itemImg(id)}" alt=""><b>x${n}</b><small>${format(id)}</small>`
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
  evoEventProgress("midStrike", 1) // New Year bingo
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
function evoResText(o) { return t("obj." + o.kind, { goal: o.goal, type: o.type ? evoTypeName(o.type) : "" }) }
function evoResReward(r) { return [r.shards ? `${evoGalIcon()}${r.shards}` : "", r.cristaux ? `${EVO_CRISTAL}${r.cristaux}` : "", ...(r.items || []).map(([id, n]) => `<img class="evo-ico" src="${itemImg(id)}" alt="">x${n}`)].filter(Boolean).join(" ") }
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

// ---------- 7. New Year extras (lot 92, 22/12: "the event is only fights, add new mechanics") ----------
// Three short, non-fight features, each driven by its own events.json block (absent = nothing shown):
// "silhouette": a daily "Who's that Pokemon?" among the event's Draft species, few guesses, saved at once.
// "bingo": a 3x3 card filled by normal play; each row/column/diagonal pays, the full card pays more.
// "bouquet": New Year's Eve and Day only, a memory game (repeat the fireworks), a few shows a day, milestone rewards.
const evoUtcDay = (now = Date.now()) => Math.floor(now / 86400000)
function evoNyReward(r = {}) { return [evoResReward(r), r.decor ? `<img class="evo-ico" src="img/decor/${r.decor}.png" alt="">${format(r.decor)}` : "", r.card ? `<span class="evo-reward evo-card-reward ed-${r.card}">${t("ny.card", { ed: t("ed." + r.card) })}</span>` : ""].filter(Boolean).join(" ") }
function evoNyPay(r, ev, why) { if (r.shards) evoGalGain(r.shards, why); if (r.decor) evoGive(r.decor, 1); evoGiveReward(r, ev) }

// 7a. Who's that Pokemon?
function evoSilState(ev, day = evoUtcDay()) { const s = evoState(); s.sil ||= {}; const r = (s.sil[ev.id] ||= {}); return (r[day] ||= { tries: [] }) }
function evoSilOf(ev, day = evoUtcDay()) {
  const d = ev.draft, n = ev.silhouette?.choices || 6
  const pool = d ? [...d.weeks.flatMap((w) => [...w.A.map((x) => x.sp), ...w.B]), ...d.C].filter((sp) => pkmn[sp]) : []
  if (pool.length < n) return null
  const sp = pool[evoEdHash("sil" + day) % pool.length]
  const rest = pool.filter((x) => x !== sp).sort((a, b) => evoEdHash(day + a) - evoEdHash(day + b)).slice(0, n - 1)
  return { sp, choices: [sp, ...rest].sort((a, b) => evoEdHash("c" + day + a) - evoEdHash("c" + day + b)) }
}
function evoSilGuess(sp) {
  const ev = evoCurrentEvent(), c = ev.silhouette, q = c && evoSilOf(ev)
  if (!q || !q.choices.includes(sp)) return null
  const st = evoSilState(ev)
  if (st.ok || st.tries.length >= c.tries || st.tries.includes(sp)) return null
  st.tries.push(sp)
  const ok = sp === q.sp
  if (ok) {
    st.ok = Date.now()
    const first = st.tries.length === 1
    evoGalGain(first ? c.shards : Math.ceil(c.shards / 2), t("sil.title"))
    if (first && c.cristaux) evoCristauxGain(c.cristaux)
    evoEventProgress("silhouette", 1)
  }
  saveGame(); evoRenderPanel?.()
  return ok
}
function evoSilHtml(ev) {
  const c = ev.silhouette, q = c && evoSilOf(ev)
  if (!q) return ""
  const st = evoSilState(ev), over = !!st.ok || st.tries.length >= c.tries, day = evoUtcDay()
  const opts = q.choices.map((sp) => {
    const tried = st.tries.includes(sp), cls = over && sp === q.sp ? "ok" : tried ? "no" : ""
    return `<div class="evo-sil-opt ${cls}" ${over || tried ? "" : `onclick="evoSilGuess('${sp}')"`}>${format(sp)}</div>`
  }).join("")
  const reward = `${evoGalIcon(ev)}${c.shards}${c.cristaux ? ` + ${EVO_CRISTAL}${c.cristaux}` : ""}`
  return `<div class="evo-gifts evo-sil"><div class="evo-quests-head"><h3>❔ ${t("sil.title")}</h3><span class="evo-quests-count">${over ? t("sil.next", { time: evoEdLeft((day + 1) * 86400000 - Date.now()) }) : t("sil.left", { n: c.tries - st.tries.length })}</span></div>
    <div class="evo-hint">${t("sil.intro", { tries: c.tries, reward, shard: evoEsc(evoGalName(ev)) })}</div>
    <div class="evo-sil-row"><div class="evo-sil-art ${over ? "shown" : ""}"><img src="img/pkmn/sprite/${q.sp}.png" alt=""></div><div class="evo-sil-opts">${opts}</div></div>
    ${over ? `<div class="evo-hint">${t(st.ok ? "sil.won" : "sil.lost", { name: format(q.sp) })}</div>` : ""}</div>`
}

// 7b. New Year bingo
const EVO_BINGO_LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]
function evoBingoState(ev) { const s = evoState(); s.bingo ||= {}; return (s.bingo[ev.id] ||= { n: {}, lines: {}, full: 0 }) }
function evoBingoDone(ev, st, i) { const c = ev.bingo.cells[i]; return (st.n[c.id] || 0) >= c.goal }
function evoBingoCheck(ev, st = evoBingoState(ev)) {
  let got = 0
  EVO_BINGO_LINES.forEach((l, k) => { if (!st.lines[k] && l.every((i) => evoBingoDone(ev, st, i))) { st.lines[k] = Date.now(); got++ } })
  if (got) { evoNyPay({ shards: got * ev.bingo.line.shards }, ev, t("bingo.title")); evoToast(`<span>🎯 ${t("bingo.line")}</span>`, "gold", true) }
  if (!st.full && ev.bingo.cells.every((_, i) => evoBingoDone(ev, st, i))) { st.full = Date.now(); evoNyPay(ev.bingo.full, ev); evoToast(`<span>🎯 ${t("bingo.full")}</span>`, "gold", true) }
  return got
}
{
  const base = evoEventProgress
  evoEventProgress = function (kind, n = 1, detail) {
    const r = base.apply(this, arguments), ev = evoCurrentEvent()
    if (ev.bingo?.cells?.length === 9) {
      const st = evoBingoState(ev)
      let hit = false
      ev.bingo.cells.forEach((c, i) => {
        if (c.kind !== kind || evoBingoDone(ev, st, i) || (kind === "killsType" && !(detail || []).includes(c.type))) return
        st.n[c.id] = Math.min(c.goal, (st.n[c.id] || 0) + n)
        hit ||= evoBingoDone(ev, st, i)
      })
      if (hit) evoBingoCheck(ev, st)
    }
    return r
  }
}
const EVO_BINGO_ICO = { silhouette: "img/items/pokeball.png", midStrike: "img/items/fireGem.png", bouquet: "img/items/fireGem.png" }
function evoBingoHtml(ev) {
  const b = ev.bingo
  if (b?.cells?.length !== 9) return ""
  const st = evoBingoState(ev), inLine = new Set(Object.keys(st.lines).flatMap((k) => EVO_BINGO_LINES[k]))
  const cells = b.cells.map((c, i) => {
    const cur = st.n[c.id] || 0, done = cur >= c.goal
    const ico = c.kind === "killsType" ? `<img class="evo-quest-type" src="img/icons/${c.type}.svg" style="background:${returnTypeColor(c.type)}" alt="">` : `<img src="${EVO_BINGO_ICO[c.kind] || EVO_QUEST_ICO[c.kind] || "img/items/pokeball.png"}" alt="">`
    return `<div class="evo-bingo-cell ${done ? "done" : ""} ${inLine.has(i) ? "line" : ""}">${done ? "✔" : ico}<small>${t("obj." + c.kind, { goal: c.goal, type: c.type ? evoTypeName(c.type) : "" })}</small>
      <span class="evo-bar small"><span style="width:${Math.min(1, cur / c.goal) * 100}%"></span><em>${Math.min(cur, c.goal)}/${c.goal}</em></span></div>`
  }).join("")
  return `<div class="evo-gifts evo-bingo"><div class="evo-quests-head"><h3>🎯 ${t("bingo.title")}</h3><span class="evo-quests-count">${st.full ? "✔" : t("bingo.lines", { n: Object.keys(st.lines).length })}</span></div>
    <div class="evo-hint">${t("bingo.intro", { line: evoNyReward(b.line), full: evoNyReward(b.full) })}</div><div class="evo-bingo-grid">${cells}</div></div>`
}

// 7c. Grand finale: watch the fireworks (type badges light up), repeat them; each round adds one.
const EVO_BQ_TYPES = ["fire", "fairy", "water", "electric", "grass", "psychic"], EVO_BQ_START = 3, EVO_BQ_MAX = 15
let evoBqRun = null
function evoBqOpen(ev, now = Date.now()) { const b = ev.bouquet; return !!b && now >= Date.parse(b.start) && now < Date.parse(b.end) }
function evoBqState(ev) { const s = evoState(); s.bq ||= {}; return (s.bq[ev.id] ||= { best: 0, paid: {}, days: {} }) }
function evoBqLeft(ev) { return ev.bouquet.tries - (evoBqState(ev).days[evoUtcDay()] || 0) }
function evoBqGrow(r) { do r.seq.push(Math.floor(Math.random() * EVO_BQ_TYPES.length)); while (r.seq.length < EVO_BQ_START); r.i = 0 }
function evoBqStart() {
  const ev = evoCurrentEvent()
  if (evoBqRun) evoBqEnd(evoBqRun.best) // a show left open counts as over
  if (!evoBqOpen(ev) || evoBqLeft(ev) <= 0) return false
  const st = evoBqState(ev), d = evoUtcDay()
  st.days[d] = (st.days[d] || 0) + 1 // spent at the start: closing or reloading never gives a free retry
  saveGame()
  evoBqRun = { ev: ev.id, seq: [], i: 0, best: 0 }
  evoBqGrow(evoBqRun)
  return true
}
function evoBqTap(k) {
  const r = evoBqRun
  if (!r || r.show) return null
  if (r.seq[r.i] !== k) { evoBqEnd(r.best); return "fail" }
  if (++r.i < r.seq.length) return "ok"
  r.best = r.seq.length
  if (r.best >= EVO_BQ_MAX) { evoBqEnd(r.best); return "max" }
  evoBqGrow(r)
  return "next"
}
function evoBqEnd(score) {
  const r = evoBqRun, ev = evoCurrentEvent()
  evoBqRun = null
  if (!r || r.ev !== ev.id || !ev.bouquet) return 0
  const st = evoBqState(ev)
  st.best = Math.max(st.best, score)
  for (const m of ev.bouquet.steps || []) if (score >= m.at && !st.paid[m.at]) { st.paid[m.at] = Date.now(); evoNyPay(m, ev, t("bq.title")) }
  evoEventProgress("bouquet", 1)
  saveGame()
  return score
}
function evoBqPads() { return EVO_BQ_TYPES.map((tp, i) => `<div class="evo-bq-pad" style="background:${returnTypeColor(tp)}" onclick="evoBqPress(${i})"><img src="img/icons/${tp}.svg" alt=""></div>`).join("") }
function evoBqSay(key, vars) { const el = document.getElementById("evo-bq-say"); if (el) el.textContent = t(key, vars) }
function evoBqFlash(k) { const p = document.querySelectorAll("#evo-bq .evo-bq-pad")[k]; if (!p) return; p.classList.remove("lit"); void p.offsetWidth; p.classList.add("lit"); setTimeout(() => p.classList.remove("lit"), 450) }
function evoBqShow() {
  const r = evoBqRun
  if (!r) return
  r.show = true; evoBqSay("bq.watch")
  r.seq.forEach((k, j) => setTimeout(() => evoBqRun === r && evoBqFlash(k), 500 + 650 * j))
  setTimeout(() => { if (evoBqRun === r) { r.show = false; evoBqSay("bq.turn") } }, 500 + 650 * r.seq.length)
}
function evoBqPress(k) {
  const best = evoBqRun?.best || 0, res = evoBqTap(k)
  if (!res) return
  evoBqFlash(k)
  if (res === "next") { evoBqSay("bq.good", { n: evoBqRun.best }); setTimeout(evoBqShow, 700) }
  if (res === "fail" || res === "max") { evoBqSay("bq.end", { n: res === "max" ? EVO_BQ_MAX : best }); evoRenderPanel?.() }
}
function evoBqPlay() {
  if (!evoBqStart()) return false
  evoPopup(`<h3>🎇 ${t("bq.title")}</h3><div id="evo-bq"><div class="evo-hint" id="evo-bq-say"></div><div class="evo-bq-pads">${evoBqPads()}</div></div>`)
  document.querySelector("#evo-pop .evo-tuto-foot .evo-btn").textContent = t("bq.stop") // closing ends the show
  evoBqShow()
  return true
}
function evoBqHtml(ev) {
  const b = ev.bouquet
  if (!b) return ""
  const st = evoBqState(ev), now = Date.now(), open = evoBqOpen(ev, now), left = open ? evoBqLeft(ev) : 0
  const steps = (b.steps || []).map((m) => `<span class="evo-reward ${st.paid[m.at] ? "got" : ""}">${st.paid[m.at] ? "✔ " : ""}<b>${m.at}</b> → ${evoNyReward(m)}</span>`).join("")
  const act = !open ? `<span class="evo-hint">${now < Date.parse(b.start) ? t("bq.opens", { time: evoEdLeft(Date.parse(b.start) - now) }) : t("bq.over")}</span>`
    : left > 0 ? `<div class="evo-btn" onclick="evoBqPlay()">${t("bq.launch")}</div>` : `<span class="evo-hint">${t("bq.none")}</span>`
  return `<div class="evo-gifts evo-bq"><div class="evo-quests-head"><h3>🎇 ${t("bq.title")}</h3><span class="evo-quests-count">${t("bq.best", { n: st.best })}${open ? ` · ${t("bq.left", { n: left })}` : ""}</span></div>
    <div class="evo-hint">${t("bq.intro", { tries: b.tries })}</div><div class="evo-rewards">${steps}</div><div class="evo-row">${act}</div></div>`
}
{
  const base = evoPopClose
  evoPopClose = function () { if (evoBqRun && document.getElementById("evo-bq")) { evoBqEnd(evoBqRun.best); evoRenderPanel?.() } return base.apply(this, arguments) }
}
function evoNyHtml(ev) { return evoSilHtml(ev) + evoBqHtml(ev) + evoBingoHtml(ev) }
