// Economy check of 15/12 (evening): every cristaux source live in Evo 1.0, per 14-day event, per player profile.
// Values are copied from the game files named next to each one: change them there, then here.
// Run: node tools/economy-sim-1215.js
const { draw } = require("./draft-sim")
require("./draft-sim").DRAFTS.event = { cost: 1, odds: { A: 0.03, B: 0.22, C: 0.75 }, pity: { A: 40, B: 5 }, noDupA: false, dupFrags: { A: 40, B: 15, C: 5 } } // edraft.js EVO_ED
const DAYS = 14
const SRC = {
  daily: 120, // daily.js: 3 x 30 + 30
  zoneCap: 20, // edraft.js zoneCapPerDay
  evb: [100, 200, 300], evbDaily: 25, // eventplus.js EVO_EVB
  weeklyBoss: 200, // bosses.js EVO_BOSS_REWARD (x0.5..x2 by team GEN)
  trial: 150, // edraft.js weekly
  objectives: 300, // events.json frozen-festival objectives
  rifts: [5, 10, 15, 20, 25], riftEv: 15, // rifts.js cr, once a day per rift won
}
const PASS = process.env.PASS ? JSON.parse(process.env.PASS) : { tiers: [10, 25, 45, 70, 100, 135, 175, 220, 270, 325, 385, 450], cr: 350, tickets: 7 }
const PTS = { koPerPoint: 200, koCap: 10, draw: 2, exp: 5, daily: 10 } // eventpass.js
const PROFILES = {
  debutant: { days: 0.6, dailyDone: 0.6, zone: 1, evbLv: 1, evbDaily: 0.3, wBoss: 1, wMult: 1.6, trial: 0.5, obj: 0.5, rifts: 0, riftEv: 0, eventKos: 600, exp: 1 },
  regulier: { days: 0.85, dailyDone: 0.9, zone: 1, evbLv: 2, evbDaily: 0.8, wBoss: 1, wMult: 1, trial: 1, obj: 1, rifts: 2, riftEv: 0.5, eventKos: 2000, exp: 2 },
  endgame: { days: 1, dailyDone: 1, zone: 1, evbLv: 3, evbDaily: 1, wBoss: 1, wMult: 0.6, trial: 1, obj: 1, rifts: 5, riftEv: 1, eventKos: 5000, exp: 3 },
}
function income(p) {
  const d = DAYS * p.days
  const base = {
    quêtes: SRC.daily * p.dailyDone * d,
    zones: SRC.zoneCap * p.zone * d,
    bossEvent: SRC.evb.slice(0, p.evbLv).reduce((a, b) => a + b, 0) + SRC.evbDaily * p.evbDaily * d,
    bossSemaine: SRC.weeklyBoss * p.wMult * p.wBoss * (DAYS / 7),
    épreuve: SRC.trial * p.trial * (DAYS / 7),
    objectifs: SRC.objectives * p.obj,
    failles: (SRC.rifts.slice(0, p.rifts).reduce((a, b) => a + b, 0) + SRC.riftEv * p.riftEv) * d,
  }
  const sum = Object.values(base).reduce((a, b) => a + b, 0)
  const drawsPerDay = sum / 100 / d
  const ptsPerDay = Math.min(PTS.koCap, p.eventKos / PTS.koPerPoint) + drawsPerDay * PTS.draw + p.exp * PTS.exp + p.dailyDone * PTS.daily
  const pts = ptsPerDay * d, reached = PASS.tiers.filter((x) => x <= pts).length, share = reached / PASS.tiers.length
  const pass = { cr: Math.round(PASS.cr * share), tickets: Math.round(PASS.tickets * share) }
  return { base, sum: Math.round(sum), ptsPerDay: Math.round(ptsPerDay), reached, pass, draws: Math.floor((sum + pass.cr) / 100) + pass.tickets }
}
function featured(draws, runs = 20000) {
  const pools = { A: ["a1", "a2", "a3"], B: Array.from({ length: 12 }, (_, i) => "b" + i), C: Array.from({ length: 30 }, (_, i) => "c" + i) }
  let tot = 0, none = 0
  for (let r = 0; r < runs; r++) { const st = { coupons: draws, counters: {}, owned: {}, frags: {}, log: [] }; let f = 0; while (st.coupons >= 1) if (draw(st, "event", pools).pool === "A") f++; tot += f; if (!f) none++ }
  return { avg: tot / runs, none: none / runs }
}
if (require.main === module) {
  for (const [k, p] of Object.entries(PROFILES)) {
    const r = income(p), f = featured(r.draws)
    console.log(`\n${k}: ${r.sum} cristaux sur ${DAYS} jours + paliers ${r.reached}/12 (${r.pass.cr} cr, ${r.pass.tickets} tickets, ${r.ptsPerDay} pts/jour)`)
    console.log("  " + Object.entries(r.base).map(([a, b]) => `${a} ${Math.round(b)}`).join(" · "))
    console.log(`  => ${r.draws} tirages, ${f.avg.toFixed(2)} vedettes en moyenne, ${(f.none * 100).toFixed(0)} % sans vedette`)
  }
}
module.exports = { income, featured, PROFILES }
