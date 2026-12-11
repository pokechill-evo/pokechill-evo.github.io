// Measures real combat rhythm headlessly: boots the game with a save, joins a wild area and runs the
// real combat steps (60 per game second, as gameLoop does) without waiting in real time.
// Run: [SAVE=starter|midgame] [SEED=n] [PS=name:level,...] node tools/measure-gains.js [minutes=10] [areaId...]
const fs = require("fs")
const path = require("path")
const { bootGame } = require("./harness")

async function measure(save, areaId, minutes) {
  const { window: w, close } = await bootGame({ save })
  // SEED=n: same random spawns, levels and rolls for every run, so two setups compare on equal terms.
  if (process.env.SEED) { let t = Number(process.env.SEED) >>> 0; w.Math.random = () => { t = (t + 0x6d2b79f5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296 } }
  const r = w.eval(`(() => {
    saved.currentArea = ${JSON.stringify(areaId)}; saved.lastAreaJoined = saved.currentArea
    const cur = saved.previewTeams[saved.currentPreviewTeam] // same as the team confirm button (teams.js)
    // A save without a team (the test fixture) gets its 6 highest-level Pokemon.
    if (!cur.slot1?.pkmn) Object.keys(pkmn).filter(id => pkmn[id].caught > 0).sort((a, b) => pkmn[b].level - pkmn[a].level).slice(0, 6).forEach((id, i) => cur["slot" + (i + 1)] = { pkmn: id })
    for (const slot in team) { team[slot].pkmn = pkmn[cur[slot]?.pkmn]; team[slot].item = cur[slot]?.item }
    // PS=predateur:elite,technicien:elite equips every team member with a Draft card carrying these Playstyles (lot 3).
    const PS = ${JSON.stringify((process.env.PS || "").split(",").filter(Boolean).map((x) => x.split(":")))}
    if (PS.length) for (const slot in team) if (team[slot].pkmn) evoEquip(evoAddCard({ uid: "m" + slot, sp: team[slot].pkmn.id, ed: "winter", train: 0, ups: [], tilt: null, src: "measure:0:A", ps: PS }))
    const team0 = Object.values(team).filter(s => s.pkmn).map(s => s.pkmn.id + " L" + s.pkmn.level)
    for (const id of ["team-menu", "vs-menu", "explore-menu", "tooltipBackground", "pkmn-editor"]) { const e = document.getElementById(id); if (e) e.style.display = "none" }
    document.getElementById("content-explore").style.display = "flex"
    initialiseArea()
    afkSeconds = 1e9 // offline mode: the next wild Pokemon spawns on the next tick instead of after 1 s
    window.__m = { k0: evoState().stats.kills, c0: evoCards().coins, team: team0, caught0: Object.fromEntries(Object.keys(pkmn).map(id => [id, pkmn[id].caught || 0])) }
    // One batch of combat steps; returns false when the fight waits for the next spawn.
    window.__step = (n) => { for (let i = 0; i < n; i++) { if (shouldCombatStop()) return i; exploreCombatPlayer(); exploreCombatWild() } return n }
  })()`)
  // Game time = combat steps / 60, plus 1 s per kill for the online respawn delay (explore.js updateWildPkmn).
  const target = minutes * 60 * 60
  let steps = 0, idle = 0, stalled = false, refights = 0, extra = 0
  while (steps < target) {
    const done = w.__step(Math.min(600, target - steps))
    steps += done
    idle = done ? 0 : idle + 1
    // Team wiped: press "fight again" like a player (button area-refight), 2 s of game time.
    if (idle > 20 && w.eval(`document.getElementById("area-end").style.display === "flex"`)) {
      w.eval("afkSeconds = 0; autoRefight()"); await new Promise((ok) => w.setTimeout(ok, 600)); w.eval("afkSeconds = 1e9")
      refights++; extra += 2; idle = 0; continue
    }
    // Still stopped (area closed, rotation over): stop measuring instead of waiting forever.
    if (idle > 40) { stalled = true; break }
    if (done < 600 && steps < target) await new Promise((ok) => w.setTimeout(ok, 1))
  }
  const out = w.eval(`({ team: __m.team, wildLevel, kills: evoState().stats.kills - __m.k0, coins: evoCards().coins - __m.c0, catches: Object.keys(pkmn).map(id => [id, (pkmn[id].caught || 0) - __m.caught0[id]]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]), why: { area: saved.currentArea, wildHp: wildPkmnHp, wildLevel, fainted: Object.values(team).filter(s => s.pkmn && s.pkmn.playerHp <= 0).length, endShown: document.getElementById("area-end").style.display } })`)
  out.gameSeconds = steps / 60 + out.kills + extra
  out.refights = refights
  out.stalled = stalled
  close()
  return out
}

if (require.main === module) {
  ;(async () => {
    const minutes = Number(process.argv[2] || 10)
    const fixture = process.env.SAVE || "midgame" // SAVE=starter for an early-game team
    const save = fs.readFileSync(path.join(__dirname, "..", "tests", "fixtures", `save-v5.0-${fixture}.json`), "utf8")
    const ids = process.argv.slice(3)
    for (const id of ids) {
      const t = Date.now(), r = await measure(save, id, minutes)
      const perH = (x) => Math.round(x * 3600 / r.gameSeconds)
      console.log(id.padEnd(22), `wild L${r.wildLevel}`, `kills/h ${perH(r.kills)}`, `coins/h ${perH(r.coins)}`, `catches/h ${perH(r.catches.reduce((n, x) => n + x[1], 0))} (top: ${r.catches.slice(0, 3).map(([id, n]) => id + ' ' + perH(n)).join(', ')})`, `${Math.round(r.gameSeconds / 60)} min`, `refights ${r.refights}`, r.stalled ? "STALLED " + JSON.stringify(r.why) : "", `(${((Date.now() - t) / 1000).toFixed(0)} s)`, r.team.join(", "))
    }
  })()
}
module.exports = { measure }
