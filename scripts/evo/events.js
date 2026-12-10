// ---- Pokechill Evo: Weekly Events (data driven) + Recruitment ----
// Events are read from data/events.json (schedule, rule, types, edition, objectives, rewards).
// A week without a scheduled event gets an automatic "type week" so there is always something on.
// An event is played, not shopped: objectives come from fighting (type KOs, Alphas, Draft wins,
// Expeditions), its rule drives the Weekly Trial, its type drives the Draft variant, and Pokemon of
// its types can drop event cards. Recruitment uses Chill Coins only, shows its odds, and is capped daily.

const EVO_TYPES = ["normal", "fire", "water", "grass", "electric", "ice", "fighting", "poison", "ground", "flying", "psychic", "bug", "rock", "ghost", "dragon", "dark", "steel", "fairy"]
const EVO_EVENT_CARD_DROP = 1 / 400
let evoEventData = []

function evoAutoEvent(week = evoWeekIndex()) {
  const type = EVO_TYPES[((week % EVO_TYPES.length) + EVO_TYPES.length) % EVO_TYPES.length]
  const start = week * EVO_WEEK_MS + EVO_WEEK_OFFSET
  return {
    id: "auto-" + week, auto: true, start, end: start + EVO_WEEK_MS, types: [type], edition: "event", rule: evoWeeklyRuleAuto(week), draft: { variant: "type", type },
    objectives: [
      { id: "kills", kind: "killsType", type, goal: 150, reward: { coins: 1500 } },
      { id: "alpha", kind: "alphas", goal: 2, reward: { card: "event" } },
      { id: "draft", kind: "draftWins", goal: 3, reward: { coins: 2000 } },
      { id: "kills2", kind: "killsType", type, goal: 600, reward: { card: "event", items: [["rareCandy", 3]] } },
    ],
  }
}

function evoCurrentEvent(now = Date.now()) {
  const ev = evoEventData.find((e) => Date.parse(e.start) <= now && now < Date.parse(e.end))
  return ev || evoAutoEvent(evoWeekIndex(now))
}
function evoEventName(ev = evoCurrentEvent()) { return ev.auto ? t("event.auto", { type: format(ev.types[0]) }) : ev.name[evoLang()] || ev.name.en }
function evoEventDesc(ev = evoCurrentEvent()) { return ev.auto ? t("event.auto.desc", { type: format(ev.types[0]) }) : ev.desc[evoLang()] || ev.desc.en }

function evoEventState(ev = evoCurrentEvent()) {
  const s = evoState()
  s.events ||= {}
  return (s.events[ev.id] ||= { progress: {}, claimed: {} })
}

function evoEventProgress(kind, n = 1, detail) {
  const ev = evoCurrentEvent()
  const st = evoEventState(ev)
  for (const o of ev.objectives) {
    if (o.kind !== kind || st.claimed[o.id]) continue
    if (kind === "killsType" && !(detail || []).includes(o.type)) continue
    st.progress[o.id] = (st.progress[o.id] || 0) + n
    if (st.progress[o.id] >= o.goal) { st.claimed[o.id] = Date.now(); evoGiveReward(o.reward, ev); evoToast(`<span>${t("event.objDone", { name: evoEventName(ev) })}</span>`, "gold") }
  }
}

function evoEventCardSpecies(ev) {
  const pool = Object.keys(pkmn).filter((id) => !pkmn[id].hidden && !/unown|mega|gmax|clone/i.test(id) && pkmn[id].type.some((tp) => ev.types.includes(tp)) && ["D", "C", "B", "A"].includes(returnPkmnDivision(pkmn[id])))
  return arrayPick(pool)
}

function evoGiveCard(sp, edition) {
  if (!(pkmn[sp].caught > 0)) givePkmn(pkmn[sp], 1)
  const card = evoAddCard(evoRollCard(sp, edition))
  evoToast(`${evoSprite(sp)}<span>${t("card.new", { name: format(sp), edition: t("ed." + edition) })}</span>`, "card")
  return card
}

function evoGiveReward(r, ev) {
  if (!r) return
  if (r.coins) evoCoinsGain(r.coins)
  for (const [id, n] of r.items || []) evoGive(id, n)
  if (r.card) evoGiveCard(evoEventCardSpecies(ev), r.card)
}

// Called on every wild KO (scripts/evo/encounters.js).
function evoEventKill(id) {
  const ev = evoCurrentEvent()
  evoEventProgress("killsType", 1, pkmn[id].type)
  if (pkmn[id].type.some((tp) => ev.types.includes(tp)) && rng(EVO_EVENT_CARD_DROP)) evoGiveCard(id, ev.edition || "event")
}

fetch("data/events.json?t=" + Math.floor(Date.now() / 3600000))
  .then((r) => r.json())
  .then((j) => { evoEventData = Array.isArray(j.events) ? j.events : [] })
  .catch(() => {})

// ---- Recruitment ----
const EVO_RECRUIT_DAILY = 10
const evoRecruits = {
  classic: { cost: 1000, odds: { classic: 85, regional: 10, prestige: 4, limited: 1 }, divisions: ["D", "C", "B", "A"] },
  event: { cost: 2500, odds: { event: 75, prestige: 20, limited: 5 }, divisions: ["D", "C", "B", "A"], eventTypes: true },
}

function evoRecruitLeft() {
  const s = evoCards()
  const day = Math.floor(Date.now() / 86400000)
  if (s.recruitDay !== day) { s.recruitDay = day; s.recruitCount = 0 }
  return EVO_RECRUIT_DAILY - s.recruitCount
}

function evoRecruitPool(kind) {
  const def = evoRecruits[kind]
  const ev = evoCurrentEvent()
  return Object.keys(pkmn).filter((id) => !pkmn[id].hidden && !/unown|mega|gmax|clone/i.test(id) && def.divisions.includes(returnPkmnDivision(pkmn[id])) && (!def.eventTypes || pkmn[id].type.some((tp) => ev.types.includes(tp))))
}

function evoRollEdition(odds, r = Math.random) {
  let x = r() * Object.values(odds).reduce((a, b) => a + b, 0)
  for (const [ed, w] of Object.entries(odds)) { if ((x -= w) < 0) return ed }
  return Object.keys(odds)[0]
}

function evoRecruit(kind) {
  const def = evoRecruits[kind]
  const s = evoCards()
  if (!def || evoRecruitLeft() <= 0 || s.coins < def.cost) return null
  s.coins -= def.cost
  s.recruitCount++
  let ed = evoRollEdition(def.odds)
  if (ed === "event") ed = evoCurrentEvent().edition || "event"
  return evoGiveCard(arrayPick(evoRecruitPool(kind)), ed)
}
