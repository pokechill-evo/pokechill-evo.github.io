// Move mastery: win rate of the duel against the reflection (tools like zone-sim.js).
// Run: [IV=3] [LVL=100] [N=40] [HPX=3] [EVOLVED=1] node tools/mirror-sim.js
const fs = require("fs"), path = require("path"), { bootGame } = require("./harness")
;(async () => {
  const { IV = 3, LVL = 100, N = 40, HPX, DIV = "A" } = process.env
  const { window: w, close } = await bootGame({ save: fs.readFileSync(path.join(__dirname, "../tests/fixtures/save-v5.0-midgame.json"), "utf8") })
  const rnd = (seed) => { let t = seed >>> 0; w.Math.random = () => { t = (t + 0x6d2b79f5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296 } }
  w.eval(`areas.vsTeamLeaderGiovanni.defeated = true; saved.tutorialStep = "none"; saved.tutorial = false; window.__step = (n) => { for (let i = 0; i < n; i++) { if (shouldCombatStop()) return i; exploreCombatPlayer(); exploreCombatWild() } return n }`)
  let win = 0, time = 0
  for (let n = 0; n < N; n++) {
    rnd(700 + n)
    w.eval(`{ saved.currentArea = undefined; const sp = window.__sp = evoZoneDraw(evoZonePool(["${DIV}"]), 1, Math.random)[0], mv = evoZoneMoves(sp, ${n * 77 + 5}), p = pkmn[sp], k = window.__mv = mv.find((x) => move[x].power > 0)
      Object.assign(p, { caught: 1, level: ${LVL}, movepool: mv, ability: undefined, moves: { slot1: mv[0], slot2: mv[1], slot3: mv[2], slot4: mv[3] } }); p.ivs = Object.fromEntries(EVO_GENE_STATS.map((s) => [s, ${IV}]))
      evoState().mastery = { [sp]: { [k]: { p: EVO_MASTERY_NEED } } }; evoMirrorBattle(sp, k); ${HPX ? `areas.evoMirror.evoHp *= ${HPX} / EVO_MIRROR_HP;` : ""} injectPreviewTeam() }`)
    if (w.eval("saved.currentArea") !== "evoMirror") { console.log("no fight", w.eval("__sp")); continue }
    w.eval("afkSeconds = 1e9"); let steps = 0, idle = 0
    while (w.eval(`saved.currentArea === "evoMirror"`) && steps < 36000 && idle < 300) { const d = w.__step(300); steps += d; idle = d ? 0 : idle + 1; if (d < 300) await new Promise((ok) => w.setTimeout(ok, 0)) }
    w.eval("afkSeconds = 0; if (saved.currentArea) leaveCombat()")
    if (w.eval("!!evoMasteryOf(__sp, __mv).w")) win++
    time += steps / 60
  }
  console.log(`div ${DIV} IV ${IV} lvl ${LVL} hp x${HPX || "std"}: ${win}/${N} wins, ${Math.round(time / N)} s`)
  close(); process.exit(0)
})()
