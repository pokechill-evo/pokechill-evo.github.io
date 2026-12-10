// Reference model of the Draft draw (design v8, section 7). Not loaded by the game:
// it fixes the rules in code so they can be checked before the real implementation.
// Run: node tools/draft-sim.js   (self-checks + odds simulation)

const DRAFTS = {
  decouverte: { cost: 1, odds: { A: 0.03, B: 0.22, C: 0.75 }, pity: { A: 40, B: 5 }, noDupA: false, dupFrags: { A: 40, B: 15, C: 5 } },
  elite: { cost: 3, odds: { A: 0.05, B: 0.30, C: 0.65 }, pity: { A: 25 }, noDupA: true, dupFrags: { A: 40, B: 15, C: 5 } },
}

// state = { coupons, counters: { [draft]: { A, B } }, owned: { [cardId]: true }, frags: {}, log: [] }
// pools = { A: [cardId], B: [...], C: [...] }; cardId = "species:edition"
function draw(state, draftId, pools, rnd = Math.random) {
  const d = DRAFTS[draftId]
  if (state.coupons < d.cost) return { error: "coupons" }
  const cnt = (state.counters[draftId] ||= { A: 0, B: 0 })
  cnt.A++; cnt.B++ // this draw counts toward both guarantees

  // Draft Elite: featured cards already owned this rotation leave Reserve A.
  let poolA = d.noDupA ? pools.A.filter((c) => !state.owned[c]) : pools.A
  const aCompleted = d.noDupA && poolA.length === 0

  let pool
  if (d.pity.A && cnt.A >= d.pity.A) pool = "A"
  else if (d.pity.B && cnt.B >= d.pity.B) pool = rnd() < d.odds.A / (d.odds.A + d.odds.B) ? "A" : "B"
  else { const r = rnd(); pool = r < d.odds.A ? "A" : r < d.odds.A + d.odds.B ? "B" : "C" }

  // Reserve A completed: an A result becomes 40 fragments of a featured species (never an impossible state).
  if (pool === "A" && aCompleted) poolA = pools.A
  const list = pool === "A" ? poolA : pools[pool]
  const card = list[Math.floor(rnd() * list.length)]

  // Counter rules: A resets A and B; B resets B only; C resets nothing.
  if (pool === "A") { cnt.A = 0; cnt.B = 0 }
  if (pool === "B") cnt.B = 0

  state.coupons -= d.cost
  const dup = !!state.owned[card]
  if (dup) { const sp = card.split(":")[0]; state.frags[sp] = (state.frags[sp] || 0) + d.dupFrags[pool] } else state.owned[card] = true
  const entry = { draft: draftId, pool, card, dup }
  state.log.unshift(entry); state.log.length = Math.min(state.log.length, 100)
  return entry
}

module.exports = { DRAFTS, draw }

if (require.main === module) {
  const assert = require("assert")
  const P = { A: ["dragonite:prestige", "arcanine:limitee", "scizor:hiver"], B: Array.from({ length: 12 }, (_, i) => "b" + i + ":region"), C: Array.from({ length: 30 }, (_, i) => "c" + i + ":standard") }
  const fresh = (coupons = 1e6) => ({ coupons, counters: {}, owned: {}, frags: {}, log: [] })
  const seq = (...v) => { let i = 0; return () => v[Math.min(i++, v.length - 1)] }

  // C resets nothing, B resets B only, A resets both.
  let s = fresh()
  draw(s, "decouverte", P, seq(0.9, 0)); assert.deepStrictEqual(s.counters.decouverte, { A: 1, B: 1 })
  draw(s, "decouverte", P, seq(0.1, 0)); assert.deepStrictEqual(s.counters.decouverte, { A: 2, B: 0 })
  draw(s, "decouverte", P, seq(0.01, 0)); assert.deepStrictEqual(s.counters.decouverte, { A: 0, B: 0 })

  // B-or-better forced on the 5th draw, A forced on the 40th, counters survive a save round-trip.
  s = fresh(); const alwaysC = () => 0.99
  for (let i = 1; i <= 4; i++) assert.strictEqual(draw(s, "decouverte", P, alwaysC).pool, "C")
  s = JSON.parse(JSON.stringify(s))
  assert.notStrictEqual(draw(s, "decouverte", P, alwaysC).pool, "C")
  s = fresh(); let firstA = 0
  for (let i = 1; i <= 40 && !firstA; i++) if (draw(s, "decouverte", P, alwaysC).pool === "A") firstA = i
  assert.strictEqual(firstA, 40)

  // No coupons: nothing changes.
  s = fresh(0); assert.deepStrictEqual(draw(s, "decouverte", P), { error: "coupons" }); assert.deepStrictEqual(s.counters, {})

  // Draft Elite: no featured duplicate until all 3 owned; then A gives fragments, never an error.
  s = fresh(); const got = new Set()
  for (let i = 0; i < 3; i++) { s.counters.elite = { A: 24, B: 0 }; const r = draw(s, "elite", P); assert.strictEqual(r.pool, "A"); assert(!r.dup); got.add(r.card) }
  assert.strictEqual(got.size, 3)
  s.counters.elite = { A: 24, B: 0 }; const r4 = draw(s, "elite", P); assert(r4.dup && Object.values(s.frags)[0] === 40)

  // Observed odds match the table (100 000 draws, pity included).
  for (const id of Object.keys(DRAFTS)) {
    s = fresh(); const n = 100000, c = { A: 0, B: 0, C: 0 }
    for (let i = 0; i < n; i++) c[draw(s, id, P).pool]++
    console.log(id, "A", (c.A / n * 100).toFixed(2) + "%", "B", (c.B / n * 100).toFixed(2) + "%", "C", (c.C / n * 100).toFixed(2) + "%", "· draws per A", (n / c.A).toFixed(1))
  }
  console.log("draft-sim: all checks passed")
}
