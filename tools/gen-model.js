// Reference model for a card's GEN (overall rating), built only from what combat really uses:
// each stat has stars (1-6, species) and IVs (0-6); combat scales attack/defence by 1.1^IV,
// HP by 1.15^IV (explore.js:3115) and attack time by 0.9^stars * 0.95^IV (explore.js:2379).
// Run: node tools/gen-model.js   (self-checks, then prints real species values)
// IVs here mean the card's IVs: fixed by its edition (Draft) or the captured Pokemon's own IVs.
const STATS = ["hp", "atk", "def", "satk", "sdef", "spe"]
const SPE_IV = Math.log(0.95) / Math.log(0.9) // one speed IV is worth ~0.49 speed star

// Effective strength of one stat, in "stars", exactly as combat scales it.
// IVs count half (15/12): GEN ranks species first, since the stars also stand for their moves and abilities.
const IV_W = 0.5
function eff(stat, stars, iv) {
  if (stat === "spe") return stars + SPE_IV * iv * IV_W
  return stars * Math.pow(stat === "hp" ? 1.15 : 1.1, iv * IV_W)
}
const MAX = Object.fromEntries(STATS.map((s) => [s, eff(s, 6, 6)]))
// Stat rating 1-99 shown on the card: 99 x the share of the best possible value (6 stars, 6 IVs).
// Linear since 15/12: the species' stars weigh more than IVs, so a higher GEN means a stronger Pokemon
// (with the old square root a 6-IV Pidgey rated like a 0-IV Dragonite).
const statRating = (stat, stars, iv) => Math.max(1, Math.round(99 * eff(stat, stars, iv) / MAX[stat]))

// GEN = weighted mean: the attack the Pokemon uses counts double, the other one little
// (a Pokemon hits with its best split), speed counts 1.5 because it sets the attack rhythm.
function gen(bst, ivs) {
  const r = Object.fromEntries(STATS.map((s) => [s, statRating(s, bst[s], ivs[s] || 0)]))
  const best = r.atk >= r.satk ? "atk" : "satk", other = best === "atk" ? "satk" : "atk"
  const w = { hp: 1, def: 1, sdef: 1, spe: 1.5, [best]: 2, [other]: 0.5 }
  return { gen: Math.round(STATS.reduce((a, s) => a + r[s] * w[s], 0) / 7), r }
}
const flat = (n) => Object.fromEntries(STATS.map((s) => [s, n]))

if (typeof require !== "undefined" && require.main === module) {
  const assert = require("assert")
  // checks: monotonic in stars and IVs, max is 99, a strong species beats a weak one whatever the IVs
  assert.strictEqual(gen(flat(6), flat(6)).gen, 99)
  assert.ok(gen(flat(1), flat(0)).gen < 20)
  assert.ok(gen(flat(4), flat(0)).gen > gen(flat(2), flat(6)).gen)
  assert.ok(gen(flat(4), flat(3)).gen > gen(flat(4), flat(2)).gen)
  assert.ok(gen(flat(5), flat(0)).gen > gen(flat(4), flat(0)).gen)
  ;(async () => {
    const { bootGame, g } = require("./harness")
    const { window, close } = await bootGame()
    const pk = g(window, "pkmn")
    const show = ["lapras", "arcanine", "dragonite", "scizor", "kyurem", "dragapult", "salamence", "garchomp", "lucario", "pidgey", "pikachu"]
    for (const sp of show) {
      const b = pk[sp].bst
      console.log(sp.padEnd(10), STATS.map((s) => b[s]).join("/"), "· GEN IV0", gen(b, flat(0)).gen, "IV3", gen(b, flat(3)).gen, "IV5", gen(b, flat(5)).gen, "IV6", gen(b, flat(6)).gen)
    }
    const all = Object.values(pk).filter((p) => p?.bst && STATS.every((s) => p.bst[s] > 0))
    const dist = (iv) => { const v = all.map((p) => gen(p.bst, flat(iv)).gen).sort((a, b) => a - b); const q = (x) => v[Math.floor(x * (v.length - 1))]; return `min ${v[0]} p25 ${q(.25)} p50 ${q(.5)} p75 ${q(.75)} p90 ${q(.9)} max ${v[v.length - 1]}` }
    console.log(`${all.length} species · IV0: ${dist(0)} · IV3: ${dist(3)} · IV6: ${dist(6)}`)
    console.log("gen-model: all checks passed")
    close()
  })()
}
if (typeof module !== "undefined") module.exports = { gen, statRating, eff, STATS } // also inlined by the card mockup build
