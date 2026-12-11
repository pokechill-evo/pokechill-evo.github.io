// Economy of the event Draft (lot 2), simulated BEFORE it is built (decision of 11/12).
// Combat rhythm comes from tools/measure-gains.js (real game code, headless):
//   early team (one L10 Pokemon, L2-8 zones): 290-410 wins per hour; late team (L93-100, L47-65 zones): 740-950.
// Offline time counts as combat in Pokechill (explore.js: afkSeconds += elapsed), so zone income needs a daily cap.
// Run: node tools/economy-sim.js   (self-checks, then a table per player profile)
const { draw } = require("./draft-sim")

// Proposed values: the only place to tune them.
const P = {
  ticket: 100, // cristaux per draw
  draft: { cost: 1, odds: { A: 0.03, B: 0.22, C: 0.75 }, pity: { A: 40, B: 5 }, noDupA: false, dupFrags: { A: 40, B: 15, C: 5 } },
  zoneWinsPerCristal: 50, zoneCapPerDay: 20,
  bossFirstWin: 25, bossRepeat: 5, // per boss, per day (bosses already cost a Pokeflute per attempt)
  weekly: 150, // weekly objectives
  eventObjectives: 300, // over the whole event
  eventDays: 14,
}
const PROFILES = {
  occasionnel: { daysPlayed: 0.5, winsPerDay: 1200, bossWins: 1, bossRepeats: 0, weeklyDone: 0.5, eventObjDone: 0.5 },
  regulier: { daysPlayed: 0.85, winsPerDay: 6000, bossWins: 3, bossRepeats: 2, weeklyDone: 1, eventObjDone: 1 },
  intensif: { daysPlayed: 1, winsPerDay: 15000, bossWins: 5, bossRepeats: 6, weeklyDone: 1, eventObjDone: 1 },
}

function cristauxPerEvent(pr, p = P) {
  const zone = Math.min(p.zoneCapPerDay, Math.floor(pr.winsPerDay / p.zoneWinsPerCristal))
  const boss = pr.bossWins * p.bossFirstWin + pr.bossRepeats * p.bossRepeat
  const daily = (zone + boss) * pr.daysPlayed * p.eventDays
  return Math.floor(daily + p.weekly * pr.weeklyDone * (p.eventDays / 7) + p.eventObjectives * pr.eventObjDone)
}

// Draws one event for a player; returns featured cards obtained. The A counter carries over between events.
function runEvent(cristaux, state, rnd) {
  const pools = { A: ["a1", "a2", "a3"], B: Array.from({ length: 12 }, (_, i) => "b" + i), C: Array.from({ length: 30 }, (_, i) => "c" + i) }
  state.coupons = Math.floor(cristaux / P.ticket)
  let featured = 0
  while (state.coupons >= P.draft.cost) { if (draw(state, "event", pools, rnd).pool === "A") featured++ }
  return featured
}

function simulate(profile, events = 4, runs = 20000) {
  const c = cristauxPerEvent(PROFILES[profile])
  const per = []
  for (let r = 0; r < runs; r++) {
    const st = { counters: {}, owned: {}, frags: {}, log: [] }
    for (let e = 0; e < events; e++) per.push(runEvent(c, st, Math.random))
  }
  const none = per.filter((x) => x === 0).length / per.length
  return { cristaux: c, draws: Math.floor(c / P.ticket), avgFeatured: per.reduce((a, b) => a + b, 0) / per.length, noFeatured: none }
}

require("./draft-sim").DRAFTS.event = P.draft
if (require.main === module) {
  const assert = require("assert")
  // self-checks: pity holds across events, money is never created
  const st = { counters: {}, owned: {}, frags: {}, log: [] }
  const never = () => 0.99 // always lands in C unless pity forces it
  assert.strictEqual(runEvent(3900, st, never), 0) // 39 draws: no guarantee yet
  assert.strictEqual(runEvent(100, st, never), 1) // 40th draw, next event: guaranteed featured
  assert.strictEqual(st.coupons, 0)
  assert.ok(cristauxPerEvent(PROFILES.intensif) > cristauxPerEvent(PROFILES.regulier))
  console.log("profil".padEnd(12), "cristaux/événement", "tirages", "vedettes/événement", "événements sans vedette")
  for (const k of Object.keys(PROFILES)) {
    const r = simulate(k)
    console.log(k.padEnd(12), String(r.cristaux).padStart(18), String(r.draws).padStart(8), r.avgFeatured.toFixed(2).padStart(19), (r.noFeatured * 100).toFixed(0).padStart(21) + " %")
  }
  console.log("economy-sim: all checks passed")
}
module.exports = { P, PROFILES, cristauxPerEvent, simulate }
