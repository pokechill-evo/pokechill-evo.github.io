// ---- Pokechill Evo: login streak, event exchange, event chapters (proposal 5, validated 15/12) ----
// Ideas taken from FC Mobile, sized for Pokechill (tools/economy-sim-1215.js budget).

// ---- Login streak: a reward each new day you open the game, the 7th is bigger. A missed day pauses the
// streak, it never resets (Pokechill is a chill game: no punishment for a day off).
// Per week: 45 cristaux + 25 caps + 1 ticket, about 1.5 Draft draws.
const EVO_STREAK = [{ cristaux: 10 }, { caps: 5 }, { cristaux: 15 }, { caps: 10 }, { cristaux: 20 }, { caps: 10 }, { tickets: 1 }]
function evoStreakState() { const s = evoState(); return (s.streak ||= { n: 0, day: -1 }) }
function evoStreakCheck(day = evoEdDay()) {
  const st = evoStreakState()
  if (st.day === day) return null
  const r = EVO_STREAK[st.n % 7]
  st.n++; st.day = day
  if (r.cristaux) evoCristauxGain(r.cristaux)
  if (r.caps) evoGive("bottleCap", r.caps)
  if (r.tickets) { const s = evoState(); s.tickets = (s.tickets || 0) + r.tickets }
  evoToast(`<span>${t("streak.got", { n: ((st.n - 1) % 7) + 1 })} ${evoPassReward(r)}</span>`, "gold")
  saveGame()
  return r
}
function evoStreakHtml() {
  const st = evoStreakState(), done = st.n % 7 || (st.n && st.day === evoEdDay() ? 7 : 0)
  return `<div class="evo-streak"><h3>${t("streak.title")}</h3><div class="evo-pass-track">${EVO_STREAK.map((r, i) => `<div class="evo-pass-step ${i < done ? "got" : i === done ? "next" : ""}"><span>${evoPassReward(r)}</span><small>${t("streak.day", { n: i + 1 })}</small></div>`).join("")}</div>
    <div class="evo-hint">${t("streak.how")}</div></div>`
}
{ const base = evoDailyHtml; evoDailyHtml = function () { return evoStreakHtml() + base.apply(this, arguments) } }
// After the save is loaded (the game loads it on window load), then every minute for a game left open past midnight.
window.addEventListener("load", () => setTimeout(() => { try { if (saved?.evo) evoStreakCheck() } catch (e) {} }, 5000))
setInterval(() => { try { if (saved?.evo) evoStreakCheck() } catch (e) {} }, 60000)

// ---- Event exchange: 5 spare Reserve B cards of this event become 1 Reserve A card of the open week.
// A Reserve A card comes in ~20 draws, 5 Reserve B cards in ~18: a fair trade, capped at 2 per event.
const EVO_SWAP = { need: 5, cap: 2 }
// 16/12: equipped cards count too (a B card is auto-equipped when it beats the base card, so the exchange almost
// never opened); spare cards go first, then the weakest; an equipped card taken leaves the base card in its place.
// 17/12: cards bought at the Market never count (5 B at 60 caps made a random A for 300 caps, half its price).
// Cards bought before the "mk" mark are found in the Market log (same species, same moment).
function evoIsMarketCard(c) {
  if (c.mk) return true
  return (evoState().mkLog || []).some((e) => e.op === "buy" && e.sp === c.sp && Math.abs(e.at - (c.at || 0)) < 2000)
}
function evoSwapCards(ev = evoCurrentEvent()) {
  return Object.values(evoCards().cards).filter((c) => (c.src || "").startsWith(ev.id + ":") && c.src.endsWith(":B") && !c.lock && !evoIsMarketCard(c))
    .sort((a, b) => evoIsEquipped(a) - evoIsEquipped(b) || evoGenOf(a.sp, evoCardIvs(a), a).gen - evoGenOf(b.sp, evoCardIvs(b), b).gen)
}
function evoSwapLeft(ev = evoCurrentEvent()) { return EVO_SWAP.cap - (evoEventState(ev).swaps || 0) }
function evoSwap(rnd = Math.random) {
  const ev = evoCurrentEvent(), list = evoSwapCards(ev)
  if (list.length < EVO_SWAP.need || evoSwapLeft(ev) < 1) return null
  const { pools, index } = evoEdWeek(ev), tpl = evoEdPickTpl(pools.A, rnd), s = evoState(), cards = evoCards().cards
  for (const c of list.slice(0, EVO_SWAP.need)) { if (evoIsEquipped(c)) delete evoCards().equipped[c.sp]; delete cards[c.uid] } // the weakest ones go
  evoEventState(ev).swaps = (evoEventState(ev).swaps || 0) + 1
  if (!(pkmn[tpl.sp].caught > 0)) givePkmn(pkmn[tpl.sp], 1)
  let card = null
  if (Object.values(cards).some((c) => c.sp === tpl.sp && c.ed === tpl.ed)) { s.frags ||= {}; s.frags[tpl.sp] = (s.frags[tpl.sp] || 0) + EVO_ED.dupFrags.A }
  else { card = evoAddCard({ uid: Date.now().toString(36) + Math.floor(rnd() * 1e9).toString(36), sp: tpl.sp, ed: tpl.ed, train: 0, ups: [], ps: tpl.ps.map((p) => [...p]), tilt: null, ivs: { ...tpl.ivs }, src: `${ev.id}:${index}:A`, at: Date.now() }); evoAutoEquip(card) }
  evoToast(`${evoSprite(tpl.sp)}<span>${t("swap.got", { name: format(tpl.sp) })}${card ? "" : ` (+${EVO_ED.dupFrags.A} ${t("swap.frags")})`}</span>`, "gold", true)
  saveGame()
  return { sp: tpl.sp, card }
}
function evoSwapAsk() {
  const list = evoSwapCards().slice(0, EVO_SWAP.need)
  if (list.length < EVO_SWAP.need) return
  evoPop(`<h3>${t("swap.title")}</h3><p>${t("swap.confirm", { n: EVO_SWAP.need })}</p><div class="evo-grid">${list.map((c) => `<div class="evo-mk-cell">${evoCardHtml(c, { small: true })}${evoIsEquipped(c) ? `<small class="evo-mk-tag">${t("mk.tagEquipped")}</small>` : ""}</div>`).join("")}</div>
    ${list.some(evoIsEquipped) ? `<div class="evo-hint">${t("mk.confirmEquipped")}</div>` : ""}
    <div class="evo-row"><div class="evo-btn" onclick="document.getElementById('evo-ps-pop').remove(); evoSwap(); evoRenderPanel()">${t("swap.do")}</div></div>`, "wide")
}
function evoSwapHtml() {
  const n = evoSwapCards().length, left = evoSwapLeft(), ok = n >= EVO_SWAP.need && left > 0
  return `<div class="evo-ed-box evo-swap"><h3>${t("swap.title")}</h3><div class="evo-hint">${t("swap.how", { n: EVO_SWAP.need, cap: EVO_SWAP.cap })}</div>
    <div class="evo-row"><span class="evo-hint">${t("swap.have", { n, need: EVO_SWAP.need, left })}</span><div class="evo-btn ${ok ? "" : "off"}" onclick="evoSwapAsk()">${t("swap.do")}</div></div></div>`
}
{ const base = evoDraftTab; evoDraftTab = function () { return base.apply(this, arguments).replace('<div id="evo-ed-reveal"></div>', evoSwapHtml() + '<div id="evo-ed-reveal"></div>') } }

// ---- Chapters: data/events.json "chapters" (start, title, text); an objective with "chapter": n opens with it.
function evoChapterNow(ev = evoCurrentEvent(), now = Date.now()) { let i = -1; (ev.chapters || []).forEach((c, k) => { if (Date.parse(c.start) <= now) i = k }); return i }
function evoChapterHtml(ev = evoCurrentEvent()) {
  const i = evoChapterNow(ev), c = ev.chapters?.[i], lang = evoLang() === "fr" ? "fr" : "en"
  if (!c) return ""
  const next = ev.chapters[i + 1]
  // The story goes on from one event to the next (16/12): "after" names the previous event, whose chapters stay on the timeline.
  const prev = (ev.after && typeof evoEventData !== "undefined" && evoEventData.find((e) => e.id === ev.after)?.chapters) || []
  const all = [...prev.map((p) => ({ ...p, past: true })), ...ev.chapters], cur = prev.length + i
  const line = all.length > 1 ? `<div class="evo-chap-line">${all.map((p, k) => `<span class="${k < cur ? "done" : k === cur ? "on" : ""} ${p.past ? "prev" : ""}" title="${evoEsc(p.title[lang] || p.title.en)}">${k < cur ? "✔" : k + 1}</span>`).join("<i></i>")}</div>` : ""
  return `<div class="evo-chapter">${line}<b>${t("chap.n", { n: i + 1, of: ev.chapters.length })} · ${evoEsc(c.title[lang] || c.title.en)}</b><p>${evoEsc(c.text[lang] || c.text.en)}</p>
    ${next ? `<div class="evo-hint">${t("chap.next", { time: evoEdLeft(Date.parse(next.start) - Date.now()) })}</div>` : ""}</div>`
}

// ---- Popups (feedback 16/12): daily quests in a popup once a day, and "how to earn cristaux" in plain words ----
function evoPopup(html) {
  document.getElementById("evo-pop")?.remove()
  const el = document.createElement("div")
  el.id = "evo-pop"; el.className = "evo-news-wrap"
  el.innerHTML = `<div class="evo-tuto-card evo-news-card" onclick="event.stopPropagation()">${html}
    <div class="evo-tuto-foot"><span></span><b class="evo-btn" onclick="evoPopClose()">${t("news.ok")}</b></div></div>`
  el.onclick = evoPopClose
  document.body.appendChild(el)
}
function evoPopClose() { document.getElementById("evo-pop")?.remove() }
function evoDailyDone() { const st = evoDailyState(); return st.done.filter(Boolean).length }
function evoDailyPopup(force) {
  const s = evoState(), day = evoEdDay()
  if (!force && (s.dailyPop === day || document.getElementById("evo-news") || document.getElementById("evo-tuto"))) return false
  s.dailyPop = day
  evoPopup(evoDailyHtml())
  return true
}
function evoDailyButton() { return `<div class="evo-pop-btn" onclick="evoDailyPopup(true)">📅 ${t("daily.title")} <b>${evoDailyDone()}/3</b> <span>›</span></div>` }
function evoCristauxHelp() {
  const d = evoEd(), row = (ico, title, txt) => `<div class="evo-news-item"><img src="img/items/${ico}.png" alt=""><div><b>${title}</b><p>${txt}</p></div></div>`
  evoPopup(`<h3>${EVO_CRISTAL} ${t("cr.title")}</h3><div class="evo-hint">${t("cr.intro", { n: EVO_ED.ticket })}</div>
    ${row("iceGem", t("cr.daily"), t("cr.dailyTxt", { per: EVO_DAILY.per, bonus: EVO_DAILY.bonus, all: 3 * EVO_DAILY.per + EVO_DAILY.bonus }))}
    ${row("ticket", t("cr.boss"), t("cr.bossTxt", { first: EVO_ED.bossFirstWin, again: EVO_ED.bossRepeat }))}
    ${row("oldMap", t("cr.zones"), t("cr.zonesTxt", { wins: EVO_ED.zoneWinsPerCristal, cap: EVO_ED.zoneCapPerDay, got: d.zoneGot }))}
    ${row("mysteryEgg", t("cr.event"), t("cr.eventTxt"))}
    ${row("bottleCap", t("cr.week"), t("cr.weekTxt", { n: EVO_ED.weekly.reduce((a, b) => a + b, 0) }))}`)
}
setTimeout(() => { try { evoDailyPopup() } catch (e) {} }, 9000)
