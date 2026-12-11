// ---- Pokechill Evo: Weekly Trial ----
// Problem: late game is "farm the best team forever"; nothing asks for a different team.
// Feature: every week (UTC, Monday) a rule changes how you must build your team. Every wild
// Pokemon of level 30+ defeated while the battle team respects the rule counts for the Trial.
// Bronze / Silver / Gold give prestigious items (IV caps, Ability Patch) and a medal.
// The rule only counts progress: it never blocks play, so it stays a choice.

const EVO_WEEK_MS = 604800000
const EVO_WEEK_OFFSET = 345600000 // 1970-01-01 is a Thursday: shift so weeks start on Monday
const EVO_WEEKLY_MIN_LEVEL = 30
const evoWeeklyTiers = [
  { goal: 100, reward: [["bottleCap", 3]] },
  { goal: 400, reward: [["goldenBottleCap", 1], ["rareCandy", 3]] },
  { goal: 1200, reward: [["abilityPatch", 1], ["goldenBottleCap", 1]], medal: true },
]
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

function evoWeeklyRespected() { return evoWeeklyRules[evoWeeklyRule()](ceBattleTeamIds()) }

function evoWeeklyKill() {
  if (wildLevel < EVO_WEEKLY_MIN_LEVEL || !evoWeeklyRespected()) return
  const w = evoWeekly()
  w.count++
  evoWeeklyTiers.forEach((tier, i) => {
    if (w.count < tier.goal || w.claimed.includes(i)) return
    w.claimed.push(i)
    for (const [id, n] of tier.reward) evoGive(id, n)
    evoCristauxGain(EVO_ED.weekly[i] || 0)
    if (tier.medal) evoState().medals++
    evoToast(`<span>${t("weekly.tier", { tier: t(`weekly.tier${i}`) })}</span>`, "gold")
  })
}

function evoWeeklyHtml() {
  const w = evoWeekly()
  const rule = evoWeeklyRule()
  const next = evoWeeklyTiers.find((_, i) => !w.claimed.includes(i))
  const ends = (evoWeekIndex() + 1) * EVO_WEEK_MS + EVO_WEEK_OFFSET
  return `<div class="evo-weekly">
    <div class="evo-weekly-title">${t("weekly.title")} — <strong>${t(`weekly.rule.${rule}`)}</strong></div>
    <div class="evo-weekly-desc">${t(`weekly.rule.${rule}.desc`)} ${t("weekly.how", { lvl: EVO_WEEKLY_MIN_LEVEL })}</div>
    <div class="evo-medals">${evoWeeklyTiers.map((tier, i) => `<span class="evo-medal m${i} ${w.claimed.includes(i) ? "got" : ""}" title="${tier.reward.map(([id, n]) => `${format(id)} x${n}`).join(", ")}">${t(`weekly.tier${i}`)} · ${tier.goal}</span>`).join("")}</div>
    ${next ? `<div class="evo-bar"><span style="width:${Math.min(100, (w.count / next.goal) * 100)}%"></span><em>${w.count} / ${next.goal}</em></div>` : `<div>${t("weekly.done")}</div>`}
    <div class="evo-small">${t("weekly.ends", { time: returnHMS((ends - Date.now()) / 1000) })}</div>
  </div>`
}
