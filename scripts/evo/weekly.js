// ---- Pokechill Evo: Weekly Trial ----
// Problem: late game is "farm the best team forever"; nothing asks for a different team.
// 17/12 (redesign, validated): every week (UTC, Monday) a rule changes how you must build your team, and a Trial
// trainer waits with 3 fights of rising level. The rule is REQUIRED to enter a fight (checked when it starts).
// Each win pays cristaux (EVO_ED.weekly); the third also 1 Draft ticket, 2 Auto-Refight tickets and a medal.
// (Until 17/12: 1,700 wild KOs counted in the background for small rewards: "a bit useless".)

const EVO_WEEK_MS = 604800000
const EVO_WEEK_OFFSET = 345600000 // 1970-01-01 is a Thursday: shift so weeks start on Monday
const EVO_TRIAL = { levels: [60, 80, 100], sprite: "veteran", last: { tickets: 1, autoRefightTicket: 2 } }
const evoWeeklyRules = {
  mono: (ids) => ids.length > 0 && pkmn[ids[0]].type.some((tp) => ids.every((id) => pkmn[id].type.includes(tp))),
  trio: (ids) => ids.length > 0 && ids.length <= 3,
  slow: (ids) => ids.length > 0 && ids.every((id) => pkmn[id].bst.spe <= 3),
  fortress: (ids) => ids.length > 0 && ids.every((id) => pkmn[id].bst.def + pkmn[id].bst.sdef >= 6),
  underdogs: (ids) => ids.length > 0 && ids.every((id) => Object.values(pkmn[id].bst).reduce((a, b) => a + b, 0) <= 15),
  rainbow: (ids) => ids.length >= 4 && new Set(ids.map((id) => pkmn[id].type[0])).size === ids.length,
}

function evoWeekIndex(now = Date.now()) { return Math.floor((now - EVO_WEEK_OFFSET) / EVO_WEEK_MS) }
function evoWeeklyRuleAuto(week = evoWeekIndex()) { const k = Object.keys(evoWeeklyRules); return k[((week % k.length) + k.length) % k.length] }
// The Trial rule comes from the current event (data/events.json), or rotates automatically.
function evoWeeklyRule() { const r = typeof evoCurrentEvent === "function" ? evoCurrentEvent().rule : null; return evoWeeklyRules[r] ? r : evoWeeklyRuleAuto() }

function evoWeekly() {
  const s = evoState()
  const week = evoWeekIndex()
  if (s.weekly.week !== week) s.weekly = { week, count: 0, claimed: [] }
  return s.weekly
}

function evoWeeklyRespected(ids = ceBattleTeamIds()) { return evoWeeklyRules[evoWeeklyRule()](ids) }
function evoWeeklyKill() {} // 17/12: wild KOs no longer count (kept: encounters.js calls it)

// The Trial trainer's team for fight i: wild species that follow the rule themselves, the same for everyone.
function evoTrialTeam(i, week = evoWeekIndex(), rule = evoWeeklyRule()) {
  const seen = new Set(), pool = []
  for (const a of Object.values(areas)) if (a.type === "wild" && !a.evoZone && a.spawns) for (const t of ["common", "uncommon", "rare"]) for (const p of [].concat(a.spawns[t] || [])) if (p?.id && p.bst && !seen.has(p.id)) { seen.add(p.id); pool.push(p.id) }
  pool.sort()
  const r = mulberry32(week * 977 + i * 131 + 5), size = rule === "trio" ? 3 : 6
  for (let k = pool.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [pool[k], pool[j]] = [pool[j], pool[k]] }
  const team = []
  for (const sp of pool) { if (team.length >= size) break; const next = [...team, sp]; if (rule === "rainbow" ? new Set(next.map((x) => pkmn[x].type[0])).size === next.length : evoWeeklyRules[rule](next)) team.push(sp) }
  return team
}
function evoTrialNext(w = evoWeekly()) { return w.claimed.length < EVO_TRIAL.levels.length ? w.claimed.length : -1 }
function evoTrialBattle() {
  const i = evoTrialNext()
  if (i < 0) return false
  const area = evoSocArea("evoTrial", t("weekly.trainer"), EVO_TRIAL.sprite)
  evoSocFill(area, evoTrialTeam(i).map((sp) => ({ sp, lvl: EVO_TRIAL.levels[i], mv: [] })))
  evoSocStart("evoTrial", { kind: "trial", week: evoWeekly().week, i })
  return true
}
function evoTrialWin(run) {
  const w = evoWeekly()
  if (run.week !== w.week || w.claimed.includes(run.i) || run.i !== evoTrialNext(w)) return
  w.claimed.push(run.i)
  evoCristauxGain(EVO_ED.weekly[run.i] || 0)
  if (run.i === EVO_TRIAL.levels.length - 1) {
    const s = evoState(); s.tickets = (s.tickets || 0) + EVO_TRIAL.last.tickets
    evoGive("autoRefightTicket", EVO_TRIAL.last.autoRefightTicket)
    s.medals++
  }
  evoToast(`<span>${t("weekly.tier", { tier: t(`weekly.tier${run.i}`) })}</span>`, "gold", true)
}
// Results: the evoSocResult wrapper is in bosses.js, which loads after social.js.
// The rule is required: a team that breaks it is sent back as soon as the fight starts.
setInterval(() => {
  try {
    const r = evoState?.().socRun
    if (r?.kind !== "trial" || saved.currentArea !== "evoTrial" || r.checked) return
    r.checked = true
    if (!evoWeeklyRespected()) { evoState().socRun = null; evoToast(`<span>${t("weekly.badTeam", { rule: t("weekly.rule." + evoWeeklyRule()) })}</span>`, "alpha"); leaveCombat() }
  } catch (e) {}
}, 400)
window.addEventListener("load", () => { if (saved?.lastAreaJoined === "evoTrial") saved.lastAreaJoined = undefined })

function evoWeeklyHtml() {
  const w = evoWeekly(), rule = evoWeeklyRule(), i = evoTrialNext(w)
  const ends = (evoWeekIndex() + 1) * EVO_WEEK_MS + EVO_WEEK_OFFSET
  const ok = evoWeeklyRespected(typeof evoBossTeamIds === "function" ? evoBossTeamIds() : [])
  return `<div class="evo-weekly">
    <div class="evo-weekly-title">${t("weekly.title")} — <strong>${t(`weekly.rule.${rule}`)}</strong></div>
    <div class="evo-weekly-desc">${t(`weekly.rule.${rule}.desc`)} ${t("weekly.how")}</div>
    <div class="evo-medals">${EVO_TRIAL.levels.map((lvl, k) => `<span class="evo-medal m${k} ${w.claimed.includes(k) ? "got" : ""}">${t(`weekly.tier${k}`)} · ${t("weekly.lvl", { lvl })}</span>`).join("")}</div>
    ${i < 0 ? `<div>${t("weekly.done")}</div>` : `<div class="evo-boss-team">${evoTrialTeam(i).map(evoVsTile).join("")}</div>
      <div class="evo-hint">${t(i === EVO_TRIAL.levels.length - 1 ? "weekly.rewardLast" : "weekly.reward", { cr: EVO_ED.weekly[i] || 0 })}</div>
      ${ok ? "" : `<div class="evo-hint evo-warn">${t("weekly.badTeamNow")}</div>`}
      <div class="evo-row"><div class="evo-btn big" onclick="evoTrialBattle()">${t("weekly.fight", { lvl: EVO_TRIAL.levels[i] })}</div></div>`}
    <div class="evo-small">${t("weekly.ends", { time: evoEdLeft(ends - Date.now()) })}</div>
  </div>`
}
