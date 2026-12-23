// Strain balance: what each Strain changes in real fights, alone against a sturdy trainer team (6 opponents).
// Prints the damage dealt before fainting, compared with the same fight without a Strain (100).
// FROM=45: other fights (45, 46...), to add runs up (the damage totals are printed too). BOOST=1: every enemy also has a move
// that boosts itself. TEAM=1: 5 teammates wait behind; only what the first Pokemon deals before fainting counts.
// VS=1: an ordinary VS trainer, where poison and burn hurt far more (1/12 of the HP a turn; 1/100 against League and Rift enemies).
// Run: [L=3] [N=10] [FROM=0] [BOOST=1] [TEAM=1] [VS=1] node tools/strain-sim.js [strain...] or m:<evolution> (move mastery, on every attack of the Pokemon)
const fs = require("fs"), path = require("path"), { bootGame } = require("./harness")
;(async () => {
  const L = Number(process.env.L || 3), N = Number(process.env.N || 10), FROM = Number(process.env.FROM || 0), { BOOST, TEAM, VS } = process.env
  const { window: w, close } = await bootGame({ save: fs.readFileSync(path.join(__dirname, "../tests/fixtures/save-v5.0-midgame.json"), "utf8") })
  const rnd = (seed) => { let t = seed >>> 0; w.Math.random = () => { t = (t + 0x6d2b79f5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296 } }
  w.eval(`areas.vsTeamLeaderGiovanni.defeated = true; saved.tutorialStep = "none"; saved.tutorial = false
    window.__step = (n) => { for (let i = 0; i < n; i++) { if (shouldCombatStop() || exploreActiveMember !== "slot1") return i; const h = wildPkmnHp; exploreCombatPlayer(); exploreCombatWild(); if (wildPkmnHp < h) window.__dmg += h - Math.max(0, wildPkmnHp) } return n }`)
  const run = async (k, seed = 5000) => {
    const out = []
    for (let n = FROM; n < FROM + N; n++) {
      rnd(1000 + n)
      w.eval(`{ window.__dmg = 0; exploreActiveMember = "slot1"; saved.currentArea = undefined; const pool = evoZonePool(["A"]), sp = evoZoneDraw(pool, 1, Math.random)[0], mv = evoZoneMoves(sp, ${n * 77 + 5}), p = pkmn[sp]
        Object.assign(p, { caught: 1, level: 100, movepool: mv, ability: undefined, moves: { slot1: mv[0], slot2: mv[1], slot3: mv[2], slot4: mv[3] } }); p.ivs = Object.fromEntries(EVO_GENE_STATS.map((s) => [s, 4]))
        const st = evoStrainState(); st.on = {}; evoState().mastery = {}; ${/^m:/.test(k || "") ? `evoState().mastery[sp] = Object.fromEntries(mv.filter((x) => move[x].power > 0).map((x) => [x, { p: 1500, b: "${k.slice(2)}" }]))` : k ? `st.on[sp] = { k: "${k}", l: ${L} }` : ""}
        const area = evoSocArea("evoSim", "sim", "youngster"); evoSocFill(area, evoZoneDraw(evoZonePool(["B"]), 6, Math.random).map((x) => ({ sp: x, lvl: 100, mv: ${BOOST ? `[pkmn[x].bst.atk > pkmn[x].bst.satk ? "swordsDance" : "nastyPlot", ...evoZoneMoves(x, 9).slice(0, 3)]` : "evoZoneMoves(x, 9)"} }))); Object.assign(area, { background: "gym", difficulty: 9, encounter: ${!VS} })
        saved.previewTeams[saved.currentPreviewTeam] = Object.fromEntries([1, 2, 3, 4, 5, 6].map((i) => ["slot" + i, i === 1 ? { pkmn: sp } : ${TEAM ? `{ pkmn: ["pikachu", "eevee", "vulpix", "abra", "ponyta"][i - 2] }` : "{}"}]))
        ${TEAM ? `for (const x of ["pikachu", "eevee", "vulpix", "abra", "ponyta"]) Object.assign(pkmn[x], { caught: 1, level: 100, moves: { slot1: "tackle" } })` : ""}
        evoSocStart("evoSim", { kind: "sim" }); injectPreviewTeam() }`)
      rnd(seed + n); w.eval("afkSeconds = 1e9")
      let steps = 0, idle = 0
      while (w.eval(`saved.currentArea === "evoSim" && exploreActiveMember === "slot1"`) && steps < 36000 && idle < 300) { const d = w.__step(300); steps += d; idle = d ? 0 : idle + 1; if (d < 300) await new Promise((ok) => w.setTimeout(ok, 0)) }
      out.push(w.eval("window.__dmg")); w.eval("afkSeconds = 0; if (saved.currentArea) leaveCombat()")
    }
    return out
  }
  // "none2" = a second run without a Strain, other rolls: shows the noise of the measure.
  const sum = (r) => r.reduce((a, x) => a + x, 0), base = sum(await run(null))
  const show = (k, x) => console.log(k.padEnd(11), String(Math.round(100 * x / base)).padStart(4), Math.round(x))
  show("none", base)
  for (const k of ["none2", ...(process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(w.eval("EVO_STRAINS")))]) show(k, sum(await run(k === "none2" ? null : k, k === "none2" ? 9000 : 5000)))
  close(); process.exit(0)
})()
