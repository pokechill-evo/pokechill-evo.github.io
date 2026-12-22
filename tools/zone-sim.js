// Battle Frontier difficulty: plays real floors headlessly with three kinds of teams (new teams on every floor).
// Run: [LVL=100] [IV=3] [DIV=A] [RUNS=6] node tools/zone-sim.js [floor...]
const fs = require("fs"), path = require("path"), { bootGame } = require("./harness")
;(async () => {
  const save = fs.readFileSync(path.join(__dirname, "../tests/fixtures/save-v5.0-midgame.json"), "utf8")
  const LVL = Number(process.env.LVL || 100), IV = Number(process.env.IV || 3), DIV = process.env.DIV || "A", RUNS = Number(process.env.RUNS || 6)
  const floors = process.argv.slice(2).map(Number)
  const { window: w, close } = await bootGame({ save })
  w.eval(`areas.vsTeamLeaderGiovanni.defeated = true; saved.tutorialStep = "none"; saved.tutorial = false; window.__week = 0; evoWeekIndex = () => 3000 + window.__week
    window.__step = (n) => { for (let i = 0; i < n; i++) { if (shouldCombatStop()) return i; exploreCombatPlayer(); exploreCombatWild() } return n }`)
  for (const key of floors.length ? floors : [0, 1, 2, 3, 4, 4.1, 4.2, 5, 6]) {
    const i = Math.floor(key), opt = Math.round((key - i) * 10); let wins = 0, secs = 0
    for (let k = 0; k < RUNS; k++) {
      w.eval(`window.__week = ${k}; saved.currentArea = undefined; evoState().zone = null; { const z = evoZoneState(); z.floor = ${i}
        if (${i} === 2) evoZoneLoanFight(evoZoneDraw(evoZoneRentals(), 3, Math.random)); else {
          const ids = evoZoneDraw(evoZonePool(["${DIV}"]), EVO_ZONE[${i}].n, Math.random); evoZoneBattle(${i}, ${opt})
          ids.forEach((sp, n) => { const p = pkmn[sp]; Object.assign(p, { caught: 1, level: ${LVL}, movepool: [], ability: learnPkmnAbility(sp) }); const mv = evoZoneMoves(sp, Math.floor(Math.random() * 1e6)); p.moves = { slot1: mv[0], slot2: mv[1], slot3: mv[2], slot4: mv[3] }; p.movepool = mv; p.ivs = Object.fromEntries(EVO_GENE_STATS.map((s) => [s, ${IV}])); saved.previewTeams.evoZone["slot" + (n + 1)] = { pkmn: sp } })
          injectPreviewTeam() } }`)
      await new Promise((ok) => w.setTimeout(ok, 600)); w.eval("afkSeconds = 1e9")
      let steps = 0, idle = 0
      while (w.eval("evoState().socRun !== null") && steps < 60 * 900 && idle < 400) { const d = w.__step(600); steps += d; idle = d ? 0 : idle + 1; if (d < 600) await new Promise((ok) => w.setTimeout(ok, 1)) }
      if (w.eval("evoState().zone.floor") > i) wins++
      else if (w.eval("evoState().socRun !== null")) { console.log("STUCK", key, k, idle, steps, w.eval("saved.currentArea + ' ' + wildPkmnHp")); w.eval("leaveCombat()") }
      w.eval("afkSeconds = 0"); secs += steps / 60
    }
    console.log(`DIV ${DIV} IV ${IV} LVL ${LVL} floor ${i + 1}${opt ? "+" + opt : ""}: ${wins}/${RUNS} wins, ${Math.round(secs / RUNS)} s`)
  }
  close(); process.exit(0)
})()
