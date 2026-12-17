// ---- Pokechill Evo: event milestones (inspired by FC Mobile's event milestones, 15/12) ----
// Everything already done during an event earns event points; each milestone reached pays once, automatically.
// Free for everyone, no premium track. Points are per event (saved in the event's state), so a new event starts at 0.
// Budget (tools/economy-sim-1215.js): ~35 points on a regular day, the 12 milestones in about 2 weeks;
// 200 cristaux + 70 caps + 3 tickets in all (about 4 days of daily quests).
const EVO_PASS_KO_CAP = 10 // KO points per day at most: Pokechill fights offline too
const EVO_PASS_POINTS = { killsType: 0.005, expeditions: 5, alphas: 5, eventBoss: 10, draftDraws: 2, daily: 10 } // killsType: event types only, 1 per 200 KOs
const EVO_PASS = [
  [10, { cristaux: 25 }], [25, { caps: 10 }], [45, { cristaux: 25 }], [70, { tickets: 1 }],
  [100, { caps: 15 }], [135, { cristaux: 40 }], [175, { refight: 3 }], [220, { tickets: 1 }],
  [270, { cristaux: 50 }], [325, { refight: 5 }], [385, { cristaux: 60 }], [450, { tickets: 1 }],
]
function evoPassState(ev = evoCurrentEvent()) { const st = evoEventState(ev); return (st.pass ||= { pts: 0, got: 0 }) }
// 17/12: at most EVO_PASS_DAY points a day (all sources), so the 12 milestones take ~10 days even when farming hard
// (they were all reached in 2 days: Draft draws alone gave 2 points each).
const EVO_PASS_DAY = 45
function evoPassAdd(pts, ev = evoCurrentEvent()) {
  if (!ev || !(pts > 0)) return
  const p = evoPassState(ev), day = Math.floor(Date.now() / 86400000)
  if (p.day !== day) { p.day = day; p.dayPts = 0 }
  pts = Math.min(pts, EVO_PASS_DAY - p.dayPts)
  if (!(pts > 0)) return
  p.dayPts = Math.round((p.dayPts + pts) * 1000) / 1000
  p.pts = Math.round((p.pts + pts) * 100) / 100
  while (p.got < EVO_PASS.length && p.pts >= EVO_PASS[p.got][0]) {
    const r = EVO_PASS[p.got][1]
    if (r.cristaux) evoCristauxGain(r.cristaux)
    if (r.caps) evoGive("bottleCap", r.caps)
    if (r.tickets) { const s = evoState(); s.tickets = (s.tickets || 0) + r.tickets }
    if (r.refight) evoGive("autoRefightTicket", r.refight) // the game's own Auto-Refight tickets (17/12): 8 per event
    p.got++
    evoToast(`<span>${t("pass.reached", { n: p.got })} ${evoPassReward(r)}</span>`, "gold", true)
  }
}
function evoPassReward(r) { return r.cristaux ? `${EVO_CRISTAL}${r.cristaux}` : r.caps ? `${EVO_COIN}${r.caps}` : r.refight ? `<img src="img/items/autoRefightTicket.png" style="height:1.2em;vertical-align:middle">${r.refight}` : `${EVO_TICKET}${r.tickets}` }
{
  const base = evoEventProgress
  evoEventProgress = function (kind, n = 1, detail) {
    const r = base.apply(this, arguments)
    try {
      const ev = evoCurrentEvent()
      if (kind === "killsType") {
        if (!(detail || []).some((tp) => ev.types.includes(tp))) return r
        const p = evoPassState(ev), day = Math.floor(Date.now() / 86400000)
        if (p.koDay !== day) { p.koDay = day; p.koPts = 0 }
        const add = Math.min(EVO_PASS_POINTS.killsType * n, EVO_PASS_KO_CAP - p.koPts)
        if (add > 0) { p.koPts = Math.round((p.koPts + add) * 1000) / 1000; evoPassAdd(add, ev) }
        return r
      }
      evoPassAdd((EVO_PASS_POINTS[kind] || 0) * n, ev)
    } catch (e) {}
    return r
  }
}
function evoPassHtml(ev = evoCurrentEvent()) {
  const p = evoPassState(ev), next = EVO_PASS[p.got], prev = p.got ? EVO_PASS[p.got - 1][0] : 0
  const pct = next ? Math.min(100, ((p.pts - prev) / (next[0] - prev)) * 100) : 100
  const earn = [["daily", 10], ["eventBoss", 10], ["expeditions", 5], ["alphas", 5], ["draftDraws", 2], ["killsType", 1]]
  return `<div class="evo-pass"><div class="evo-pass-top"><h3>🏆 ${t("pass.title")}</h3><div class="evo-pass-pts"><b>${Math.floor(p.pts)}</b> ${t("pass.pts")}</div></div>
    <div class="evo-pass-track">${EVO_PASS.map(([need, r], i) => `<div class="evo-pass-step ${i < p.got ? "got" : i === p.got ? "next" : ""}"><span>${evoPassReward(r)}</span><small>${need}</small></div>`).join("")}</div>
    <div class="evo-hint">${next ? `${t("pass.next", { pts: Math.floor(p.pts), need: next[0] })} → ${evoPassReward(next[1])}` : t("pass.done")}</div><span class="evo-bar small"><span style="width:${pct}%"></span></span>
    <details class="evo-pass-earn"><summary>${t("pass.earn")}</summary><div>${earn.map(([k, n]) => `<span><b>+${n}</b> ${t("pass.p." + k)}</span>`).join("")}</div></details></div>`
}
