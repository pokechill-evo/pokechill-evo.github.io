// ---- Pokechill Evo: daily quests (15/12: "more ways to earn cristaux") ----
// Three quests a day, the same for everyone that day (picked from the day number), each worth 30 cristaux,
// plus 30 when all three are done: 120 cristaux a day, a bit more than one Draft draw.
// They count what the game already reports: wild KOs (by type), zone wins, Expeditions, Draft draws, boss wins.

const EVO_DAILY = { per: 30, bonus: 30 }
const EVO_DAILY_POOL = [
  { k: "kills", goal: 300 },
  { k: "killsType", goal: 80 },
  { k: "expeditions", goal: 2 },
  { k: "draftDraws", goal: 1 },
  { k: "bossTries", goal: 1 },
  { k: "kills", goal: 600 },
]
const EVO_DAILY_TYPES = ["normal", "fire", "water", "grass", "electric", "ice", "fighting", "poison", "ground", "flying", "psychic", "bug", "rock", "ghost", "dragon", "dark", "steel", "fairy"]

function evoDailyDay() { return Math.floor(Date.now() / 86400000) }
function evoDailyQuests(day = evoDailyDay()) {
  const out = [], used = new Set()
  for (let i = 0; out.length < 3; i++) {
    const q = EVO_DAILY_POOL[evoHash(`${day}:${i}`) % EVO_DAILY_POOL.length]
    if (used.has(q.k)) continue
    used.add(q.k)
    out.push({ ...q, type: q.k === "killsType" ? EVO_DAILY_TYPES[day % EVO_DAILY_TYPES.length] : undefined })
  }
  return out
}
function evoDailyState() {
  const s = evoState(), day = evoDailyDay()
  if (s.daily?.day !== day) s.daily = { day, prog: [0, 0, 0], done: [false, false, false], bonus: false }
  return s.daily
}
function evoDailyProgress(kind, n = 1, types) {
  const st = evoDailyState()
  evoDailyQuests().forEach((q, i) => {
    if (st.done[i] || q.k !== kind || (q.type && !(types || []).includes(q.type))) return
    st.prog[i] += n
    if (st.prog[i] < q.goal) return
    st.done[i] = true
    evoCristauxGain(EVO_DAILY.per)
    evoToast(`<span>${t("daily.done", { n: EVO_DAILY.per })}</span>`, "gold")
  })
  if (!st.bonus && st.done.every(Boolean)) { st.bonus = true; evoCristauxGain(EVO_DAILY.bonus); if (typeof evoPassAdd === "function") evoPassAdd(EVO_PASS_POINTS.daily); evoToast(`<span>${t("daily.all", { n: EVO_DAILY.bonus })}</span>`, "gold") }
}
// Feeds: every event objective report also counts for the day (KOs by type, Expeditions, draws).
{
  const base = evoEventProgress
  evoEventProgress = function (kind, n, detail) {
    const r = base.apply(this, arguments)
    if (kind === "killsType") { evoDailyProgress("killsType", n, detail); evoDailyProgress("kills", n) }
    else evoDailyProgress(kind, n, detail)
    return r
  }
}
function evoDailyHtml() {
  const st = evoDailyState(), qs = evoDailyQuests()
  const left = (evoDailyDay() + 1) * 86400000 - Date.now(), n = st.done.filter(Boolean).length
  return `<div class="evo-daily"><div class="evo-quests-head"><h3>📅 ${t("daily.title")}</h3><span class="evo-quests-count">${n}/3</span></div>
    ${qs.map((q, i) => evoQuestRow({ k: q.k, type: q.type, text: t("daily." + q.k, { goal: q.goal, type: q.type ? evoTypeName(q.type) : "" }), cur: st.prog[i], goal: q.goal, done: st.done[i], reward: `${EVO_CRISTAL}${EVO_DAILY.per}` })).join("")}
    <div class="evo-quests-bonus ${st.bonus ? "done" : ""}">🎁 ${t("daily.bonus", { n: EVO_DAILY.bonus })} <span>${EVO_CRISTAL}${EVO_DAILY.bonus}</span></div>
    <div class="evo-hint">${t("daily.reset", { time: returnHMS(left / 1000) })}</div></div>`
}

// ---- Quests that say where to go (feedback 16/12): an icon, one line of help, and a tap takes you there ----
const EVO_QUEST_GO = { kills: "wild", killsType: "wild", alphas: "wild", expeditions: "exp", draftDraws: "draft", draftWins: "draft", bossTries: "boss", eventBoss: "boss" }
const EVO_QUEST_ICO = { kills: "img/items/pokeball.png", alphas: "img/items/luckyEgg.png", expeditions: "img/items/bag.png", draftDraws: "img/items/ticket.png", draftWins: "img/items/ticket.png", bossTries: "img/items/vs.png", eventBoss: "img/items/vs.png" }
function evoQuestRow(q) {
  const cur = Math.min(q.goal, q.cur || 0), go = !q.done && !q.locked && EVO_QUEST_GO[q.k]
  const ico = q.k === "killsType" && q.type ? `<img class="evo-quest-type" src="img/icons/${q.type}.svg" style="background:${returnTypeColor(q.type)}" alt="">` : `<img src="${EVO_QUEST_ICO[q.k] || "img/items/pokeball.png"}" alt="">`
  return `<div class="evo-quest ${q.done ? "done" : ""} ${q.locked ? "locked" : ""} ${go ? "go" : ""}" ${go ? `onclick="evoGo('${go}')"` : ""}>
    <div class="evo-quest-ico">${q.done ? "✔" : q.locked ? "🔒" : ico}</div>
    <div class="evo-quest-main"><b>${q.text}</b><small>${q.locked || t("qh." + q.k, { type: q.type ? evoTypeName(q.type) : "" })}</small>
      <span class="evo-bar small"><span style="width:${(q.done ? 1 : cur / q.goal) * 100}%"></span><em>${q.done ? q.goal : cur}/${q.goal}</em></span></div>
    <div class="evo-quest-side">${q.reward}${go ? `<span class="evo-quest-go">${t("qh.go")} ›</span>` : ""}</div></div>`
}
function evoGo(where) {
  try { evoPopClose() } catch (e) {}
  if (where === "draft") return evoOpenPanel("draft")
  if (where === "boss") { evoEventView.sec = "boss"; return evoOpenPanel("event") }
  evoClosePanel()
  try { switchMenu("travel") } catch (e) {}
  try { if (where === "exp" && typeof setExpeditionAreas === "function") setExpeditionAreas(); else setWildAreas() } catch (e) {}
}
