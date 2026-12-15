// ---- Pokechill Evo: "Wild Expedition", a roguelike run (validated 15/12) ----
// A side mode tied to Pokechill Evo, not a second game: you start with 1 of 3 Pokemon at level 20, then
// climb up to 30 waves of trainer battles in the game's own engine. After each win, 1 bonus out of 3
// (capture a beaten Pokemon, levels, IVs). A loss ends the run. Every 10th wave is a boss.
// Fairness: run Pokemon fight with base cards (no Playstyles) and their run level and IVs only; their real
// data is saved before each battle and restored right after it (same method as the old combat Draft, lot 1).
// Rewards (first finished run of the day only): 3 cristaux per wave cleared and 5 caps every 5 waves;
// reaching wave 10 for the first time with a starter gives you that Pokemon. Nothing else leaves the run.
// Budget (tools/economy-sim-1215.js scale): ~40 cristaux a day for a regular player, 90 at most.
const EVO_RG = { waves: 30, start: 20, cr: 3, caps: 5, boss: 10, iv: 3,
  starters: ["eevee", "vulpix", "riolu", "pichu", "charmander", "squirtle", "bulbasaur", "dratini", "larvitar", "gible", "ralts", "beldum", "growlithe", "magikarp", "abra", "togepi"],
  sprites: ["youngster", "bugCatcher", "hiker", "birdkeeper", "battlegirl", "swimmer", "pokemaniac"], bossSprites: ["brock", "misty", "roark", "erika"] }

function evoRg() { const s = evoState(); return (s.rogue ||= { run: null, day: -1, best: 0, starters: {} }) }
function evoRgStarters(day = evoEdDay()) { const l = EVO_RG.starters.filter((id) => pkmn[id]?.bst); return [0, 1, 2].map((i) => l[(evoHash(`rg:${day}`) + i * 5) % l.length]) }
function evoRgPool(w) {
  const divs = w <= 10 ? ["D", "C"] : w <= 20 ? ["C", "B"] : ["B", "A"]
  return Object.keys(pkmn).filter((id) => { const p = pkmn[id]; return p.bst && !p.hidden && !/unown|mega|gmax|clone|totem|cap|cosplay|primal|origin|starter/i.test(id) && divs.includes(returnPkmnDivision(p)) }).sort()
}
// Wave w (1-30): level 18 + 2w, 1 to 6 foes; a boss wave has one more foe, 5 more levels, the next division.
function evoRgFoes(run, w = run.wave) {
  const boss = w % EVO_RG.boss === 0, pool = evoRgPool(boss ? Math.min(30, w + 10) : w), n = Math.min(6, 1 + Math.floor(w / 5) + (boss ? 1 : 0))
  let h = evoHash(`${run.seed}:${w}`)
  const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) / 4294967296)
  const out = []
  while (out.length < n && pool.length) out.push({ sp: pool.splice(Math.floor(rnd() * pool.length), 1)[0], lvl: 18 + 2 * w + (boss ? 5 : 0) })
  return out
}

function evoRgStart(sp) {
  const g = evoRg()
  if (g.run || !evoRgStarters().includes(sp)) return false
  g.run = { seed: Date.now() % 1e9, wave: 1, team: [{ sp, lvl: EVO_RG.start, iv: EVO_RG.iv }], starter: sp, offer: null, snap: {} }
  saveGame(); evoRenderPanel()
  return true
}
// Before a battle: the run team gets its run data; after it, the real data comes back.
function evoRgLoadout(run) {
  for (const m of run.team) {
    const p = pkmn[m.sp]
    run.snap[m.sp] ||= JSON.parse(JSON.stringify({ level: p.level, exp: p.exp, moves: p.moves, movepool: p.movepool, ability: p.ability, ivs: p.ivs, caught: p.caught }))
    p.level = m.lvl
    const mv = generateMoves(m.sp).filter(Boolean)
    p.moves = { slot1: mv[0] ?? null, slot2: mv[1] ?? null, slot3: mv[2] ?? null, slot4: mv[3] ?? null }
    p.movepool = [...new Set([...(p.movepool || []), ...mv])]
    p.ability = learnPkmnAbility(m.sp)
    p.ivs = Object.fromEntries(["hp", "atk", "def", "satk", "sdef", "spe"].map((k) => [k, m.iv]))
    if (!(p.caught > 0)) p.caught = 1
  }
}
function evoRgRestore(run = evoRg().run) { if (!run) return; for (const sp in run.snap || {}) if (pkmn[sp]) Object.assign(pkmn[sp], run.snap[sp]); run.snap = {} }
function evoRgFight() {
  const run = evoRg().run
  if (!run || run.offer || run.wave > EVO_RG.waves) return false
  const foes = evoRgFoes(run), boss = run.wave % EVO_RG.boss === 0
  const area = evoSocArea("evoRogue", t(boss ? "rg.boss" : "rg.wave", { n: run.wave, of: EVO_RG.waves }), (boss ? EVO_RG.bossSprites : EVO_RG.sprites)[run.wave % (boss ? 4 : 7)])
  evoSocFill(area, foes)
  Object.assign(area, { type: "vs", background: "forest" })
  evoRgLoadout(run)
  run.prevTeam = saved.currentPreviewTeam
  saved.previewTeams.evoRogue = Object.fromEntries([1, 2, 3, 4, 5, 6].map((i) => [`slot${i}`, { pkmn: run.team[i - 1]?.sp }]))
  saved.currentPreviewTeam = "evoRogue"
  saved.currentAreaBuffer = "evoRogue"
  saved.autoRefight = false
  evoClosePanel()
  injectPreviewTeam()
  return true
}
function evoRgAfter(won) {
  const g = evoRg(), run = g.run
  if (!run) return
  saved.currentPreviewTeam = run.prevTeam && saved.previewTeams[run.prevTeam] ? run.prevTeam : "preview1"
  delete saved.previewTeams.evoRogue
  evoRgRestore(run)
  if (!won) return evoRgEnd()
  run.last = evoRgFoes(run)
  if (run.wave >= EVO_RG.waves) { run.wave++; return evoRgEnd() }
  run.wave++
  run.offer = evoRgOffer(run)
  saveGame()
  setTimeout(() => evoOpenPanel("rogue"), 300)
}
// 3 bonuses out of: capture (team under 6), +4 levels for the team, +1 IV for the team, +8 levels for the weakest.
function evoRgOffer(run) {
  const all = ["lvlTeam", "ivTeam", "lvlOne"]
  if (run.team.length < 6) all.unshift("catch")
  const list = all.sort(() => Math.random() - 0.5).slice(0, 3)
  return list.map((k) => (k === "catch" ? { k, sp: arrayPick(run.last.filter((f) => !run.team.some((m) => m.sp === f.sp)))?.sp } : { k })).filter((o) => o.k !== "catch" || o.sp)
}
function evoRgPick(i) {
  const run = evoRg().run, o = run?.offer?.[i]
  if (!o) return
  const top = Math.max(...run.team.map((m) => m.lvl))
  if (o.k === "catch") run.team.push({ sp: o.sp, lvl: Math.max(EVO_RG.start, top - 3), iv: EVO_RG.iv })
  if (o.k === "lvlTeam") run.team.forEach((m) => (m.lvl = Math.min(100, m.lvl + 4)))
  if (o.k === "ivTeam") run.team.forEach((m) => (m.iv = Math.min(6, m.iv + 1)))
  if (o.k === "lvlOne") { const m = run.team.reduce((a, b) => (b.lvl < a.lvl ? b : a)); m.lvl = Math.min(100, m.lvl + 8) }
  run.offer = null
  saveGame(); evoRenderPanel()
}
function evoRgEnd() {
  const g = evoRg(), run = g.run, cleared = Math.min(EVO_RG.waves, run.wave - 1), got = []
  g.best = Math.max(g.best || 0, cleared)
  if (g.day !== evoEdDay()) { // rewards: the first finished run of the day
    g.day = evoEdDay()
    const cr = cleared * EVO_RG.cr, caps = Math.floor(cleared / 5) * EVO_RG.caps
    if (cr) { evoCristauxGain(cr); got.push(`${EVO_CRISTAL}${cr}`) }
    if (caps) { evoGive("bottleCap", caps); got.push(`${EVO_COIN}${caps}`) }
  }
  if (cleared >= EVO_RG.boss && !g.starters[run.starter]) {
    g.starters[run.starter] = Date.now()
    if (!(pkmn[run.starter].caught > 0)) { givePkmn(pkmn[run.starter], 1); pkmn[run.starter].newPokemon = true; got.push(format(run.starter)) }
  }
  g.last = { cleared, got, team: run.team.map((m) => m.sp) }
  g.run = null
  evoToast(`<span>${t("rg.over", { n: cleared })}${got.length ? " +" + got.join(", +") : ""}</span>`, "gold", true)
  saveGame()
  setTimeout(() => evoOpenPanel("rogue"), 300)
}
function evoRgQuit() { if (!evoRg().run) return; evoRgRestore(); evoRgEnd() }

function evoRogueHtml() {
  const g = evoRg(), run = g.run, paid = g.day === evoEdDay()
  const team = (l) => `<div class="evo-soc-team">${l.map((m) => `<span title="${format(m.sp)} · ${t("soc.lvl", { n: m.lvl })} · IV ${m.iv}">${evoSprite(m.sp, 2.6)}<small>${m.lvl}</small></span>`).join("")}</div>`
  const head = `<div class="evo-hint">${t("rg.how", { waves: EVO_RG.waves, lvl: EVO_RG.start })}</div><div class="evo-hint">${t(paid ? "rg.paid" : "rg.reward", { cr: EVO_RG.cr, caps: EVO_RG.caps })} · ${t("rg.best", { n: g.best || 0 })}</div>`
  if (!run) {
    const last = g.last ? `<div class="evo-hint">${t("rg.last", { n: g.last.cleared })}${g.last.got.length ? " +" + g.last.got.join(", +") : ""}</div>` : ""
    return `${head}${last}<h3>${t("rg.choose")}</h3><div class="evo-rg-pick">${evoRgStarters().map((sp) => `<div class="evo-rg-opt" onclick="evoRgStart('${sp}')">${evoSprite(sp, 4)}<b>${format(sp)}</b>${g.starters[sp] ? `<small>${t("rg.kept")}</small>` : `<small>${t("rg.keep")}</small>`}</div>`).join("")}</div>`
  }
  if (run.offer) return `${head}<h3>${t("rg.cleared", { n: run.wave - 1 })}</h3>${team(run.team)}<h3>${t("rg.bonus")}</h3>
    <div class="evo-rg-pick">${run.offer.map((o, i) => `<div class="evo-rg-opt" onclick="evoRgPick(${i})">${o.k === "catch" ? evoSprite(o.sp, 3) : ""}<b>${t("rg.b." + o.k, { name: o.sp ? format(o.sp) : "" })}</b></div>`).join("")}</div>`
  const foes = evoRgFoes(run)
  return `${head}<h3>${t(run.wave % EVO_RG.boss === 0 ? "rg.boss" : "rg.wave", { n: run.wave, of: EVO_RG.waves })}</h3>
    <div class="evo-hint">${t("rg.yours")}</div>${team(run.team)}<div class="evo-hint">${t("rg.foes")}</div>${team(foes.map((f) => ({ ...f, iv: 0 })))}
    <div class="evo-row"><div class="evo-btn big" onclick="evoRgFight()">${t("rg.fight")}</div><div class="evo-btn warn" onclick="evoRgQuit()">${t("rg.quit")}</div></div>`
}

{
  // Run Pokemon fight with a base card: no Playstyle, no card training (fair for everyone).
  const equipped = window.evoEquippedCard
  window.evoEquippedCard = function (sp) {
    const run = evoRg().run
    if (run && saved.currentArea === "evoRogue" && run.team.some((m) => m.sp === sp)) return { uid: "rogue:" + sp, sp, ed: "classic", train: 0, ups: [], ps: [], tilt: null, base: true }
    return equipped(sp)
  }
  // Nothing leaves the run: no level-up evolution given during a run battle.
  const give = window.givePkmn
  window.givePkmn = function (...a) { if (saved?.currentArea === "evoRogue" && evoRg().run) return; return give.apply(this, a) }
  const leave = window.leaveCombat
  window.leaveCombat = function (...a) {
    const was = saved.currentArea === "evoRogue", won = !!areas.evoRogue?.defeated
    const r = leave.apply(this, a)
    if (was) evoRgAfter(won)
    return r
  }
}
// A run left in the middle of a battle (game closed): the real data comes back when the save loads.
window.addEventListener("load", () => setTimeout(() => { try { const run = evoRg().run; if (run && Object.keys(run.snap || {}).length && saved.currentArea !== "evoRogue") { evoRgRestore(run); if (saved.previewTeams?.evoRogue) { saved.currentPreviewTeam = run.prevTeam || "preview1"; delete saved.previewTeams.evoRogue } } } catch (e) {} }, 1500))
