// ---- Pokechill Evo: Playstyles in combat (lot 3, docs/PLAYSTYLES_CATALOG.md) ----
// A Playstyle says WHEN a Pokemon is strong. Only Draft cards of Reserves A and B carry one (evoCardPs).
// Values per level: Argent (silver) / Or (gold) / Elite. The level is fixed on the card: rank and training never change it.
// Every effect is a real number in combat, applied through ceBondMult (damageDealt, damageTaken, speed, fatigue),
// plus three small engine hooks: entry by switch (teams.js), random move effects and weather damage (explore.js).
// Common rules (catalogue section 4): Playstyle bonuses are capped at x1.5 damage dealt, -30 % damage taken and
// -20 % attack bar time; an equivalent ability wins instead of stacking; nothing applies in the Battle Factory.

const EVO_PS = {
  eclair: { fam: "off", v: [0.06, 0.09, 0.12] }, // attack bar time while above 50 % HP; Elite: first bar half full on entry
  predateur: { fam: "off", v: [0.08, 0.12, 0.16], low: 0.24 }, // foe below 50 % HP; Elite: +24 % below 25 %
  percuteur: { fam: "off", v: [0.07, 0.1, 0.14] }, // physical moves; ignores 1 Defense boost level (Elite: all)
  rempart: { fam: "def", v: [0.06, 0.09, 0.12], high: 0.18 }, // damage taken while active; Elite: -18 % above 75 % HP
  protecteur: { fam: "def", v: [0.05, 0.08, 0.11], same: 0.15 }, // from the bench, to the active Pokemon; Elite: -15 % if it shares a type
  endurant: { fam: "def", v: [0.1, 0.15, 0.2], weather: [0, 0.25, 0.5] }, // fatigue, weather damage
  stratege: { fam: "tac", v: [0.15, 0.22, 0.3], hits: [2, 2, 3] }, // first attacks after entering by a switch, 10 s cooldown
  opportuniste: { fam: "tac", v: [0.08, 0.12, 0.16], two: 0.2 }, // foe has a status; Elite: +20 % with two
  controleur: { fam: "tac", v: [0.15, 0.25, 0.35] }, // new chance for a random move effect that did not trigger
  adaptable: { fam: "tac", v: [0.1, 0.15, 0.2] }, // moves of the foe's main type (Elite: both types)
  vengeur: { fam: "sup", v: [0.1, 0.15, 0.2], max: 2 }, // per fainted ally, 2 at most
  amplificateur: { fam: "sup", v: [0.04, 0.06, 0.08], any: 0.04 }, // from the bench, active sharing a type; Elite: +4 % to any active
  technicien: { fam: "sup", v: [0.2, 0.3, 0.4] }, // moves of power 60 or less
}
const EVO_PS_LV = { silver: 0, gold: 1, elite: 2, prism: 2 }
const EVO_PS_CAP = { dealt: 1.5, taken: 0.7, speed: 0.8 }
const EVO_PS_STRATEGE_COOLDOWN = 600 // speed ticks = 10 game seconds (60 per second, also offline)
const EVO_STATUS_KEYS = ["burn", "poisoned", "paralysis", "sleep", "freeze", "confused"]

// Plain text for players (feedback of 15/12): only the value of THIS card's level, no "a / b / c".
function evoPsText(k, q) {
  const l = EVO_PS_LV[q] ?? 0, d = EVO_PS[k]
  let txt = t(`ps.${k}.plain`, { v: Math.round(d.v[l] * 100), h: d.hits?.[l] })
  if (d.weather?.[l]) txt += " " + t("ps.endurant.weather", { w: Math.round(d.weather[l] * 100) })
  if (l === 2 && t(`ps.${k}.elite`) !== `ps.${k}.elite`) txt += " " + t(`ps.${k}.elite`)
  return txt
}

// Level index (0-2) of a Playstyle on a card, or -1.
function evoPsLevel(card, name) { const p = evoCardPs(card).find(([x]) => x === name); return p ? EVO_PS_LV[p[1]] ?? 0 : -1 }
function evoPsVal(card, name) { const l = evoPsLevel(card, name); return l < 0 ? 0 : EVO_PS[name].v[l] }

// Card rules (catalogue 4.1 and 5): two at most, never two of the same family, no Elite Predateur + Elite Opportuniste.
function evoPsValidSet(ps) {
  if (ps.length > 2) return false
  if (ps.length === 2 && EVO_PS[ps[0][0]].fam === EVO_PS[ps[1][0]].fam) return false
  const elite = (n) => ps.some(([x, q]) => x === n && EVO_PS_LV[q] === 2)
  return !(elite("predateur") && elite("opportuniste"))
}

const evoPsRun = { tick: 0, entry: null, strategeLeft: 0, strategeReady: 0 }

function evoPsActiveId() { return team[exploreActiveMember]?.pkmn?.id }
function evoPsBench() { const a = evoPsActiveId(); return ceBattleTeamIds().filter((id) => id !== a && pkmn[id]?.playerHp > 0) }
// Bench Playstyles: only the best holder counts (catalogue: Protecteur, Amplificateur).
function evoPsBestBench(name) {
  let best = null
  for (const id of evoPsBench()) { const l = evoPsLevel(evoEquippedCard(id), name); if (l >= 0 && (!best || l > best.l)) best = { id, l } }
  return best
}
function evoPsAbility(id) { return typeof testAbility === "function" && !!testAbility("active", id) }
function evoPsFaintedAllies() { const a = evoPsActiveId(); return ceBattleTeamIds().filter((id) => id !== a && pkmn[id]?.playerHp <= 0).length }

// Called by switchMember (scripts/teams.js) once the new Pokemon is active: an entry by switch, not the first Pokemon of a fight.
function evoPsOnEntry() {
  if (saved.currentArea === areas.frontierBattleFactory?.id) return
  const card = evoEquippedCard(evoPsActiveId())
  const l = evoPsLevel(card, "stratege")
  evoPsRun.strategeLeft = 0
  if (l >= 0 && evoPsRun.tick >= evoPsRun.strategeReady) { evoPsRun.strategeLeft = EVO_PS.stratege.hits[l]; evoPsRun.strategeReady = evoPsRun.tick + EVO_PS_STRATEGE_COOLDOWN }
  if (evoPsLevel(card, "eclair") === 2 && evoHpRatio(card.sp) > 0.5) barProgressPlayer = Math.max(barProgressPlayer, 50)
}

// Multiplier of the active Pokemon's Playstyles and of bench Playstyles for one combat key.
function evoPsMult(key, mv) {
  const id = evoPsActiveId()
  if (!id) return 1
  const card = evoEquippedCard(id)
  const hp = evoHpRatio(id)
  let m = 1
  if (key === "damageDealt") {
    const foe = typeof wildPkmnHpMax !== "undefined" && wildPkmnHpMax ? wildPkmnHp / wildPkmnHpMax : 1
    const pl = evoPsLevel(card, "predateur")
    if (pl >= 0 && foe < 0.5) m *= 1 + (pl === 2 && foe < 0.25 ? EVO_PS.predateur.low : EVO_PS.predateur.v[pl])
    if (mv?.split === "physical") m *= 1 + evoPsVal(card, "percuteur")
    const statuses = EVO_STATUS_KEYS.filter((s) => wildBuffs?.[s] > 0).length
    const ol = evoPsLevel(card, "opportuniste")
    if (ol >= 0 && statuses && !evoPsAbility(ability.merciless.id)) m *= 1 + (ol === 2 && statuses >= 2 ? EVO_PS.opportuniste.two : EVO_PS.opportuniste.v[ol])
    if (mv?.power > 0 && mv.power <= 60 && !evoPsAbility(ability.technician.id)) m *= 1 + evoPsVal(card, "technicien")
    m *= 1 + evoPsVal(card, "vengeur") * Math.min(EVO_PS.vengeur.max, evoPsFaintedAllies())
    if (evoPsRun.strategeLeft > 0) { m *= 1 + evoPsVal(card, "stratege"); evoPsRun.strategeLeft-- }
    const amp = evoPsBestBench("amplificateur")
    if (amp) { const shared = pkmn[amp.id].type.some((tp) => pkmn[id].type.includes(tp)); m *= 1 + (shared ? EVO_PS.amplificateur.v[amp.l] : amp.l === 2 ? EVO_PS.amplificateur.any : 0) }
    m = Math.min(EVO_PS_CAP.dealt, m)
    // Percuteur cancels Defense boosts of the foe (a malus removed, so outside the cap). Unaware already ignores them.
    const kl = evoPsLevel(card, "percuteur")
    if (kl >= 0 && mv?.split === "physical" && !evoPsAbility(ability.unaware.id)) {
      if (wildBuffs?.defup2 > 0) m *= kl === 2 ? 2 : 2 / 1.5
      else if (wildBuffs?.defup1 > 0) m *= 1.5
    }
  }
  if (key === "damageTaken") {
    const rl = evoPsLevel(card, "rempart")
    if (rl >= 0 && !(hp >= 0.5 && evoPsAbility(ability.multiscale.id))) m *= 1 - (rl === 2 && hp > 0.75 ? EVO_PS.rempart.high : EVO_PS.rempart.v[rl])
    const pro = evoPsBestBench("protecteur")
    if (pro) m *= 1 - (pro.l === 2 && pkmn[pro.id].type.some((tp) => pkmn[id].type.includes(tp)) ? EVO_PS.protecteur.same : EVO_PS.protecteur.v[pro.l])
    const al = evoPsLevel(card, "adaptable")
    const foeTypes = pkmn[saved.currentPkmn]?.type || []
    if (al >= 0 && mv?.type && (mv.type === foeTypes[0] || (al === 2 && mv.type === foeTypes[1]))) m *= 1 - EVO_PS.adaptable.v[al]
    m = Math.max(EVO_PS_CAP.taken, m)
  }
  if (key === "speed") {
    evoPsRun.tick++
    if (hp > 0.5) m *= 1 - evoPsVal(card, "eclair")
  }
  if (key === "fatigue" && !evoPsAbility(ability.stamina.id)) m *= 1 - evoPsVal(card, "endurant")
  return m
}

// Weather damage of heavy weather fields (explore.js): Endurant Gold -25 %, Elite -50 %.
function evoPsWeather() {
  if (saved.currentArea === areas.frontierBattleFactory?.id) return 1
  const l = evoPsLevel(evoEquippedCard(evoPsActiveId()), "endurant")
  return l < 0 ? 1 : 1 - EVO_PS.endurant.weather[l]
}

// Controleur: a random move effect that did not trigger gets a new chance (like Serene Grace, which wins instead).
// Only effects with a random roll: a guaranteed effect would otherwise apply twice.
function evoPsBuffs() { return JSON.stringify([wildBuffs, team[exploreActiveMember]?.buffs]) }
function evoPsControl(mv, before) {
  if (!mv?.hitEffect || saved.currentArea === areas.frontierBattleFactory?.id || evoPsAbility(ability.sereneGrace.id)) return
  if (!/rng\(/.test(String(mv.hitEffect)) || evoPsBuffs() !== before) return
  const v = evoPsVal(evoEquippedCard(evoPsActiveId()), "controleur")
  if (v && Math.random() < v) mv.hitEffect("wild")
}

// Team Bonds (scripts/ce/bonds.js) carry every Evo multiplier, with the same rules (normal fights only).
{
  const mult = window.ceBondMult
  window.ceBondMult = function (key, mv) {
    if (!ceBondsApply()) return 1
    const ps = saved.currentArea === areas.frontierBattleFactory?.id ? 1 : evoPsMult(key, mv)
    const cards = evoCardMult(key, mv)
    return mult(key) * (key === "speed" ? Math.max(EVO_PS_CAP.speed, ps * cards) : ps * cards)
  }
}
