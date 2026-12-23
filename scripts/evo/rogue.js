// ---- Pokechill Evo: "Wild Expedition", a world you walk through (roguelike, rebuilt 23/12) ----
// The owner's request: a real map to explore instead of 30 waves in a list. Three zones, each generated anew: paths,
// woods, water, fog, day and night. You walk with one Pokemon, recruit others, and look for relics before the boss.
// This file is the rules, with no drawing (rogue-view.js draws): the run is plain data in the save, so it can be
// closed and resumed anywhere, and a test or a bot can play it.
// Fights are the game's own. Fairness: run Pokemon fight with base cards (no Playstyles) and their run level, IVs and
// moves only; their real data is saved before each battle and restored right after it.
// Rewards (first finished run of the day only), same budget as the 30 waves they replace: a zone is worth 10 steps, a
// fight won 1 (9 at most before the boss); 3 cristaux a step, 5 caps every 5 steps. Beating the first boss keeps the starter.
// Price: 15 cristaux; a LOSS keeps only half the rewards (stopping by yourself keeps all: push your luck).
const EVO_RG = { steps: 30, zone: 10, start: 20, cr: 3, caps: 5, iv: 3, fee: 15, coins: 40,
  starters: ["eevee", "vulpix", "riolu", "charmander", "squirtle", "bulbasaur", "dratini", "larvitar", "gible", "beldum", "growlithe", "aron"] }
const EVO_WX = { w: 15, h: 34, day: 80, night: 30,
  // wild: what roams and can be recruited, common to rare. foe: what trainers, guards and bosses bring. pow: how hard foes hit.
  zones: [
    { k: "forest", pow: 1, foe: ["oddish", "shroomish", "paras", "bellsprout", "sewaddle"], bg: "forest", wild: ["oddish", "shroomish", "paras", "bellsprout", "sewaddle", "scyther", "pinsir", "heracross"], tr: ["bugCatcher", "aromaLady", "hiker"], boss: ["venusaur", "sceptile"] },
    { k: "cave", pow: 1.25, foe: ["golbat", "graveler", "haunter", "machoke", "lairon", "onix"], bg: "cave", wild: ["zubat", "geodude", "gastly", "aron", "machop", "cubone", "onix"], tr: ["hiker", "blackBelt", "hexmaniac"], boss: ["steelix", "aggron"] },
    { k: "volcano", pow: 1.5, foe: ["magcargo", "camerupt", "houndoom", "rapidash", "magmar", "torkoal"], bg: "volcano", wild: ["slugma", "numel", "houndour", "ponyta", "magmar", "torkoal"], tr: ["firebreather", "blackBelt", "hiker"], boss: ["charizard", "typhlosion"] }],
  relics: { left: "leftovers", band: "choiceBand", orb: "lifeOrb", claw: "quickClaw", egg: "luckyEgg", vest: "assaultVest", purse: "goldenBottleCap", lens: "wideLens" } }

// Endgame mode (feedback 15/12): opens after the game's last VS trainer, Professor Oak (or with admin).
function evoRgUnlocked() { return !!areas.vsPokemonProfessorOak?.defeated || !!evoState().admin }
function evoRg() { const s = evoState(); return (s.rogue ||= { run: null, day: -1, best: 0, starters: {} }) }
function evoRgStarters(day = evoEdDay()) { const l = EVO_RG.starters.filter((id) => pkmn[id]?.bst); return [0, 1, 2].map((i) => l[(evoHash(`rg:${day}`) + i * 5) % l.length]) }
// Seeded numbers: the view paints the same ground again when a saved run is resumed.
function evoWxRnd(seed) { let s = seed | 0; return () => { s = (s + 0x6d2b79f5) | 0; let q = Math.imul(s ^ (s >>> 15), 1 | s); q ^= q + Math.imul(q ^ (q >>> 7), 61 | q); return ((q ^ (q >>> 14)) >>> 0) / 4294967296 } }
function evoWxNoise(rnd) {
  const g = Array.from({ length: 288 }, () => rnd()), s = (v) => v * v * (3 - 2 * v)
  return (x, y) => { const X = Math.floor(x), Y = Math.floor(y), f = s(x - X), h = s(y - Y), q = (a, b) => g[(((b % 24) + 24) % 24) * 12 + (((a % 12) + 12) % 12)]; return (q(X, Y) * (1 - f) + q(X + 1, Y) * f) * (1 - h) + (q(X, Y + 1) * (1 - f) + q(X + 1, Y + 1) * f) * h }
}

// ---- the world ----
const EVO_WX_4 = [[0, -1], [1, 0], [-1, 0], [0, 1]]
function evoWxAt(run, x, y) { return run.map[y]?.[x] || "#" }
function evoWxWalk(run, x, y) { return ".=,".includes(evoWxAt(run, x, y)) }
function evoWxEnt(run, x, y) { return run.ents.find((e) => e.x === x && e.y === y) }
function evoWxNight(run) { return run.step % (EVO_WX.day + EVO_WX.night) >= EVO_WX.day }
function evoWxSight(run) { return (evoWxNight(run) ? 2 : run.z === 1 ? 3 : 4) + (run.rel.includes("lens") ? 1 : 0) }
// Every tile reachable from a, with the tile it is reached from; a tile where stop() is true is reached but not crossed.
function evoWxReach(run, a, stop) {
  const W = EVO_WX.w, m = new Map([[a.y * W + a.x, -1]]), q = [a]
  for (const { x, y } of q) for (const [i, j] of EVO_WX_4) {
    const X = x + i, Y = y + j, k = Y * W + X
    if (!evoWxWalk(run, X, Y) || m.has(k)) continue
    m.set(k, y * W + x); if (!stop?.(X, Y)) q.push({ x: X, y: Y })
  }
  return m
}
function evoWxPath(run, x, y) {
  const W = EVO_WX.w, m = evoWxReach(run, run.p, (X, Y) => !run.seen[Y][X] || (evoWxEnt(run, X, Y) && !(X === x && Y === y))), out = []
  let k = y * W + x
  if (!m.has(k)) return null
  while (k !== run.p.y * W + run.p.x) { out.unshift([k % W, Math.floor(k / W)]); k = m.get(k) }
  return out
}
function evoWxBuild(run) {
  const { w: W, h: H } = EVO_WX, Z = EVO_WX.zones[run.z], rnd = evoWxRnd(run.seed + run.z * 7919), pick = (l) => l[Math.floor(rnd() * l.length)], n1 = evoWxNoise(rnd), n2 = evoWxNoise(rnd)
  const map = run.map = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => (x < 1 || x > W - 2 || y < 2 || y > H - 3 ? "#" : n1(x / 2.6, y / 2.6) > 0.56 ? "#" : n2(x / 3.4, y / 3.4) > 0.66 ? "~" : n2(x / 1.7 + 5, y / 1.7) > 0.6 ? "," : ".")))
  const carve = (x, y, c) => { if (x > 0 && y > 1 && x < W - 1 && y < H - 2) map[y][x] = c }
  const route = (bend) => {
    let x = 7, y = H - 4
    while (y > 4) {
      const goal = y < 11 ? 7 : 7 + bend * Math.sin(((H - 4 - y) / (H - 15)) * Math.PI)
      if (Math.abs(goal - x) >= 1 && rnd() < 0.75) x += Math.sign(goal - x); else y--
      for (const [a, b] of EVO_WX_4) if ("#~".includes(evoWxAt(run, x + a, y + b))) carve(x + a, y + b, rnd() < 0.4 ? "," : ".")
      carve(x, y, "=")
    }
  }
  route(-5); route(5); if (rnd() < 0.6) route(0)
  for (let y = 2; y < 7; y++) for (let x = 5; x < 10; x++) carve(x, y, ".")
  for (let y = H - 6; y < H - 2; y++) for (let x = 6; x < 9; x++) if (evoWxAt(run, x, y) !== "=") carve(x, y, ".")
  run.p = { x: 7, y: H - 5, f: 1 }; run.fol = { x: 8, y: H - 5 }; run.seen = Array.from({ length: H }, () => Array(W).fill(0))
  let id = 0
  const add = (e) => { e.id = id++; run.ents.push(e); return e }
  run.ents = []; const boss = add({ t: "boss", s: pick(Z.boss), x: 7, y: 3, up: 0 })
  boss.foes = [...Array.from({ length: run.z + 1 }, () => pick(Z.foe)), boss.s] // 2, 3, then 4 Pokemon
  const free = [...evoWxReach(run, run.p).keys()].map((k) => [k % W, Math.floor(k / W)]).filter(([, y]) => y < H - 7 && y > 6)
  const solid = (e) => !["wild", "coin", "boss"].includes(e.t)
  // Nothing may ever close the way to the boss, nor hide something else for good.
  const clear = () => { const m = evoWxReach(run, run.p, (X, Y) => run.ents.some((e) => solid(e) && e.x === X && e.y === Y)); return m.has(3 * W + 7) && run.ents.every((e) => e.t === "chest" || m.has(e.y * W + e.x)) }
  const place = (o, gap = 3, on = "") => {
    for (let i = 0; i < 400; i++) {
      const [x, y] = pick(free)
      if (!run.ents.every((e) => Math.abs(e.x - x) + Math.abs(e.y - y) >= gap) || (on && !on.includes(map[y][x]))) continue
      const e = add({ ...o, x, y })
      if (!solid(e) || clear()) return e
      run.ents.pop()
    }
  }
  for (let i = 0; i < 2; i++) {
    const c = place({ t: "chest" }, 4)
    if (!c) continue
    const s = EVO_WX_4.map(([a, b]) => [c.x + a, c.y + b]).find(([x, y]) => evoWxWalk(run, x, y) && !evoWxEnt(run, x, y))
    if (!s) continue
    const g = add({ t: "elite", s: "aceTrainerSnowM", x: s[0], y: s[1], foes: [pick(Z.foe), pick(Z.foe), pick(Z.foe)] })
    if (clear()) c.g = g.id; else run.ents.pop()
  }
  place({ t: "camp" }, 5); place({ t: "camp" }, 8); place({ t: "shop" }, 5); place({ t: "stone" }, 5); place({ t: "stone" }, 4)
  for (const s of Z.tr) place({ t: "trainer", s, foes: Array.from({ length: run.z > 1 ? 3 : 2 }, () => pick(Z.foe)) }, 4, "=.")
  for (let i = 0; i < 9; i++) { const s = Z.wild[Math.floor(rnd() * rnd() * Z.wild.length)]; place({ t: "wild", s, up: Math.floor(rnd() * 4), foes: [s] }, 2, ",.") }
  for (let i = 0; i < 6; i++) place({ t: "coin" }, 2)
  run.map = map.map((r) => r.join("")); evoWxLook(run)
}
function evoWxLook(run) { const r = (evoWxSight(run) + 0.5) ** 2; run.seen.forEach((row, y) => row.forEach((_, x) => { if ((x - run.p.x) ** 2 + (y - run.p.y) ** 2 <= r) row[x] = 1 })) }

// ---- the run ----
function evoWxMoves(sp) { // four moves for the whole run, at least two that hit; never one the team screen would refuse
  let mv = []
  for (let i = 0; i < 12; i++) { mv = [...new Set(generateMoves(sp))].filter((m) => move[m]?.moveset && m !== "batonPass"); if (mv.filter((m) => move[m].power > 0).length >= 2) break }
  return mv.length ? mv : [move.tackle.id]
}
function evoWxMember(sp, lvl, hp = 1) { return { sp, lvl, hp, iv: EVO_RG.iv, mv: evoWxMoves(sp), ab: learnPkmnAbility(sp) } }
function evoWxCap(run) { return 28 + run.z * 9 }
function evoWxUp(run, n) { for (const m of run.team) m.lvl = Math.max(m.lvl, Math.min(evoWxCap(run), m.lvl + n)) }
function evoWxHeal(run, n) { for (const m of run.team) if (m.hp > 0) m.hp = Math.min(1, m.hp + n) }
function evoWxCoins(run, n) { run.coins += n > 0 && run.rel.includes("purse") ? Math.round(n * 1.5) : n }
function evoWxLvl(run, e) { return { wild: 11 + (e.up || 0) + (evoWxNight(run) ? 3 : 0), trainer: 16, elite: 19, guard: 20, boss: 24 + (e.up || 0) }[e.t] + [0, 13, 28][run.z] + run.nights }
function evoWxDone(run) { return Math.min(EVO_RG.steps, run.z * EVO_RG.zone + Math.min(EVO_RG.zone - 1, run.won)) }
function evoWxSay(key, vars) { if (typeof evoWxView !== "undefined") evoWxView.say(t(key, vars)) }

function evoRgStart(sp) {
  const g = evoRg()
  if (!evoRgUnlocked() || g.run || !evoRgStarters().includes(sp) || (evoState().cristaux || 0) < EVO_RG.fee) return false
  evoState().cristaux -= EVO_RG.fee
  g.run = { v: 2, seed: Date.now() % 1e9, z: 0, step: 0, nights: 0, won: 0, coins: EVO_RG.coins, rel: [], lead: 0, team: [evoWxMember(sp, EVO_RG.start)], starter: sp, sheet: null, fight: null, snap: {} }
  evoWxBuild(g.run); saveGame()
  return true
}
function evoWxPass(run, n) { // time goes by: each night makes everything stronger, the boss twice as much
  for (let i = 0; i < n; i++) {
    const was = evoWxNight(run); run.step++
    if (evoWxNight(run) && !was) { run.nights++; run.ents.find((e) => e.t === "boss").up++; evoWxSay("wx.night") } else if (!evoWxNight(run) && was) evoWxSay("wx.dawn")
  }
  evoWxLook(run)
}
// One step on the map. False when it did not move (a meeting, a wall, or something to answer first).
function evoWxStep(x, y) {
  const run = evoRg().run
  if (!run || run.sheet || run.fight || !evoWxWalk(run, x, y) || Math.abs(x - run.p.x) + Math.abs(y - run.p.y) !== 1) return false
  const e = evoWxEnt(run, x, y)
  if (x !== run.p.x) run.p.f = x < run.p.x ? -1 : 1
  if (e && e.t !== "coin") { evoWxMeet(run, e); return false }
  run.fol = { x: run.p.x, y: run.p.y }; run.p.x = x; run.p.y = y
  if (e) { evoWxDrop(run, e); evoWxCoins(run, 10); evoWxSay("wx.coins", { n: run.rel.includes("purse") ? 15 : 10 }) }
  evoWxPass(run, 1); evoWxWilds(run); evoWxSpotted(run)
  return true
}
function evoWxDrop(run, e) { run.ents.splice(run.ents.indexOf(e), 1) }
function evoWxMeet(run, e, must) {
  if (e.t === "chest") { const g = run.ents.find((x) => x.id === e.g); if (g) e = g; else { evoWxDrop(run, e); return evoWxRelic(run, 3) } }
  run.sheet = e.foes ? { k: "foe", e: e.id, must: !!must } : { k: e.t, e: e.id }
}
function evoWxRelic(run, n) {
  const l = Object.keys(EVO_WX.relics).filter((k) => !run.rel.includes(k)).sort(() => Math.random() - 0.5).slice(0, n)
  if (l.length) run.sheet = { k: "relic", l }; else { run.sheet = null; evoWxCoins(run, 50); evoWxSay("wx.coins", { n: 50 }) }
}
// Wild Pokemon wander; at night they come for you.
function evoWxWilds(run) {
  for (const e of run.ents) {
    if (e.t !== "wild" || run.sheet) continue
    const dx = run.p.x - e.x, dy = run.p.y - e.y, hunt = (e.mad = evoWxNight(run) && Math.abs(dx) + Math.abs(dy) < 6 && !(e.tired > run.step))
    if (Math.random() > (hunt ? 0.75 : 0.35)) continue
    const tries = hunt ? (Math.abs(dx) > Math.abs(dy) ? [[Math.sign(dx), 0], [0, Math.sign(dy)]] : [[0, Math.sign(dy)], [Math.sign(dx), 0]]) : [EVO_WX_4[Math.floor(Math.random() * 4)]]
    for (const [a, b] of tries) {
      const X = e.x + a, Y = e.y + b
      if (!a && !b) continue
      if (X === run.p.x && Y === run.p.y) { if (hunt) evoWxMeet(run, e, true); break }
      if (!evoWxWalk(run, X, Y) || evoWxEnt(run, X, Y)) continue
      if (a) e.f = a
      e.x = X; e.y = Y; break
    }
  }
}
// A trainer who sees you in a straight line, 3 tiles away at most, walks up to you.
function evoWxSpotted(run) {
  for (const e of run.ents) {
    if (e.t !== "trainer" || run.sheet || e.tired > run.step) continue
    const dx = run.p.x - e.x, dy = run.p.y - e.y, a = Math.sign(dx), b = Math.sign(dy)
    if ((dx && dy) || Math.abs(dx + dy) > 3) continue
    let ok = true
    for (let X = e.x + a, Y = e.y + b; X !== run.p.x || Y !== run.p.y; X += a, Y += b) if (!evoWxWalk(run, X, Y) || evoWxEnt(run, X, Y)) ok = false
    if (ok) { e.x = run.p.x - a; e.y = run.p.y - b; evoWxMeet(run, e, true) }
  }
}

// ---- choices: built from the saved sheet, so a run closed on a choice comes back to it ----
// Each option: [item icon or Pokemon, name, detail, effect, unavailable]
function evoWxSheet(run) {
  const s = run?.sheet, item1 = (k, d, vars, f, off) => [EVO_WX_ICON[k], t("wx." + k), t(d, vars), f, off]
  if (!s) return null
  const close = () => { run.sheet = null }, gone = () => evoWxDrop(run, run.ents.find((e) => e.id === s.e)), relic = (k) => [EVO_WX.relics[k], t("wx.r." + k), t("wx.r." + k + "T"), () => { run.rel.push(k); close() }]
  if (s.k === "foe") {
    const e = run.ents.find((x) => x.id === s.e)
    return { h: e.t === "wild" ? format(e.s) : t("wx." + e.t), p: t(s.must ? "wx.must" : "wx.foeTxt"), foes: e.foes, lvl: evoWxLvl(run, e), o: [["vs", t("wx.fight"), "", () => evoWxFight(e)], ...(s.must ? [] : [["oldMap", t("wx.back"), "", close]])] }
  }
  if (s.k === "recruit") return { h: t("wx.weak", { name: format(s.sp) }), p: t("wx.take"), o: [[s.sp, t("wx.recruit"), run.team.some((m) => m.sp === s.sp) ? t("wx.has") : run.team.length > 5 ? t("wx.full") : t("wx.recruitT", { n: s.lvl }), () => { run.team.push(evoWxMember(s.sp, s.lvl, 0.6)); close() }, run.team.length > 5 || run.team.some((m) => m.sp === s.sp)], item1("leave", "wx.plusCoins", { n: 25 }, () => { evoWxCoins(run, 25); close() })] }
  if (s.k === "bonus") return { h: t("wx.won"), p: t("wx.pickOne"), o: [item1("candy", "wx.plusLvl", { n: 2 }, () => { evoWxUp(run, 2); close() }), item1("potion", "wx.plusHp", { n: 35 }, () => { evoWxHeal(run, 0.35); close() }), item1("bag", "wx.plusCoins", { n: 30 }, () => { evoWxCoins(run, 30); close() })] }
  if (s.k === "relic") return { h: t("wx.relic"), p: t("wx.relicTxt"), o: s.l.map(relic) }
  if (s.k === "camp") { const ko = run.team.find((m) => !(m.hp > 0)); return { h: t("wx.camp"), p: t("wx.campTxt"), close: t("wx.go"), o: [item1("sleep", "wx.sleepT", {}, () => { evoWxHeal(run, 0.6); evoWxPass(run, 35); close() }), item1("train", "wx.plusLvl", { n: 2 }, () => { evoWxUp(run, 2); evoWxPass(run, 20); close() }), item1("revive", "wx.reviveT", {}, () => { ko.hp = 0.5; evoWxPass(run, 20); close() }, !ko)] } }
  if (s.k === "shop") { const buy = (k, d, vars, n, f) => item1(k, d, vars, () => { run.coins -= n; f() }, run.coins < n); return { h: t("wx.shop"), p: t("wx.shopTxt", { n: run.coins }), close: t("wx.go"), o: [buy("potion", "wx.price", { d: t("wx.plusHp", { n: 50 }), n: 30 }, 30, () => evoWxHeal(run, 0.5)), buy("candy", "wx.price", { d: t("wx.plusLvl", { n: 2 }), n: 45 }, 45, () => evoWxUp(run, 2)), buy("relicBuy", "wx.price", { d: t("wx.oneOf2"), n: 80 }, 80, () => evoWxRelic(run, 2))] } }
  if (s.k === "stone") return { h: t("wx.stone"), p: t("wx.stoneTxt"), close: t("wx.go"), o: [
    item1("blood", "wx.bloodT", {}, () => { for (const m of run.team) if (m.hp > 0) m.hp = Math.max(0.05, m.hp - 0.3); gone(); evoWxRelic(run, 2) }),
    item1("read", "wx.readT", {}, () => { run.seen.forEach((r) => r.fill(1)); gone(); close() }),
    item1("loot", "wx.lootT", {}, () => { const e = run.ents.find((x) => x.id === s.e), Z = EVO_WX.zones[run.z]; evoWxCoins(run, 60); Object.assign(e, { t: "guard", s: Z.wild[Z.wild.length - 1], foes: [Z.wild[Z.wild.length - 1]] }); evoWxMeet(run, e, true) })] }
}
const EVO_WX_ICON = { leave: "bottleCap", candy: "rareCandy", potion: "maxPotion", bag: "bottleCap", sleep: "berryOran", train: "rareCandy", revive: "revivalHerb", relicBuy: "choiceBand", blood: "lifeOrb", read: "oldMap", loot: "bottleCap" }
const evoWxImg = (k) => `img/${pkmn[k] ? "pkmn/sprite" : k === "brendan" || EVO_WX.zones.some((z) => z.tr.includes(k)) ? "trainers" : "items"}/${k}.png`
function evoWxChoose(i) { // i = -1 closes a sheet that can be closed
  const run = evoRg().run, s = evoWxSheet(run)
  if (!s || run.fight) return false
  if (i === -1) { if (!s.close) return false; run.sheet = null } else { const o = s.o[i]; if (!o || o[4]) return false; o[3]() }
  if (evoRg().run && !run.fight) saveGame()
  return true
}

// ---- fights: the game's own engine ----
// Before a battle: the run team gets its run data; after it, the real data comes back.
const EVO_RG_REAL = ["level", "exp", "moves", "movepool", "ability", "ivs", "caught"]
function evoRgLoadout(run) {
  for (const m of run.team) {
    const p = pkmn[m.sp]
    run.snap[m.sp] ||= JSON.parse(JSON.stringify(Object.fromEntries(EVO_RG_REAL.map((k) => [k, p[k]]))))
    p.level = m.lvl
    p.moves = Object.fromEntries([0, 1, 2, 3].map((i) => ["slot" + (i + 1), m.mv[i] ?? null]))
    p.movepool = [...new Set([...(p.movepool || []), ...m.mv])]
    p.ability = m.ab
    p.ivs = Object.fromEntries(["hp", "atk", "def", "satk", "sdef", "spe"].map((k) => [k, m.iv]))
    if (!(p.caught > 0)) p.caught = 1
  }
}
function evoRgRestore(run = evoRg().run) { // a Pokemon never caught has no ability: the lent one must go too
  if (!run) return
  for (const sp in run.snap || {}) if (pkmn[sp]) for (const k of EVO_RG_REAL) if (k in run.snap[sp] || k === "ability") pkmn[sp][k] = run.snap[sp][k]
  run.snap = {}
}
function evoWxTeamBack(run) { if (saved.currentPreviewTeam === "evoRogue") saved.currentPreviewTeam = run.prevTeam && saved.previewTeams[run.prevTeam] ? run.prevTeam : "preview1"; delete saved.previewTeams.evoRogue; evoRgRestore(run) }
function evoWxFight(e) {
  const run = evoRg().run, lvl = evoWxLvl(run, e), Z = EVO_WX.zones[run.z]
  const area = evoSocArea("evoRogue", e.t === "wild" ? format(e.s) : t("wx." + e.t), ["trainer", "elite"].includes(e.t) ? e.s : "shadow")
  evoSocFill(area, e.foes.map((sp) => ({ sp, lvl })))
  Object.assign(area, { type: "vs", background: Z.bg, evoPow: Z.pow })
  if (!(run.team[run.lead]?.hp > 0)) run.lead = run.team.findIndex((m) => m.hp > 0)
  const alive = [run.team[run.lead], ...run.team.filter((m, i) => i !== run.lead && m.hp > 0)]
  const asked = run.sheet
  run.sheet = null; run.fight = e.id
  evoRgLoadout(run)
  run.prevTeam = saved.currentPreviewTeam
  saved.previewTeams.evoRogue = Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [`slot${i + 1}`, { pkmn: alive[i]?.sp }]))
  saved.currentPreviewTeam = saved.currentAreaBuffer = "evoRogue"
  saved.autoRefight = false
  afkSeconds = 0 // time away spent on the map must not fast-forward the fight
  evoClosePanel(); if (typeof evoWxView !== "undefined") evoWxView.close()
  for (const id of ["tooltipBackground", "pkmn-editor"]) document.getElementById(id).style.display = "none" // the engine pauses a fight while a sheet is open
  tooltipStack.length = 0
  wildPkmnHp = -1 // paused until the new foe is in (0.5 s): the engine would go on against the previous one
  injectPreviewTeam()
  if (saved.currentArea !== "evoRogue") { evoWxTeamBack(run); run.fight = null; run.sheet = asked; if (typeof evoWxView !== "undefined") evoWxView.open() } // refused by a team rule: back to the choice, nothing lost
}
// The fight is over: won, lost (nobody left standing) or left on purpose, which costs half the coins.
function evoRgAfter(won) {
  const run = evoRg().run, e = run?.ents?.find((x) => x.id === run.fight)
  if (!e) return
  evoWxTeamBack(run); run.fight = null
  if (!run.team.some((m) => m.hp > 0)) return evoRgEnd(true)
  if (!(run.team[run.lead]?.hp > 0)) run.lead = run.team.findIndex((m) => m.hp > 0)
  if (!won) { run.coins = Math.floor(run.coins / 2); e.tired = run.step + 15; evoWxSay("wx.fled") }
  else {
    run.won++
    if (run.rel.includes("left")) evoWxHeal(run, 0.12)
    evoWxUp(run, (e.t === "elite" ? 2 : 1) + (run.rel.includes("egg") ? 1 : 0))
    evoWxCoins(run, { wild: 8, trainer: 25, elite: 40, guard: 0, boss: 50 }[e.t])
    const lvl = evoWxLvl(run, e)
    if (e.t !== "boss") evoWxDrop(run, e)
    if (e.t === "wild") run.sheet = { k: "recruit", sp: e.s, lvl: Math.min(lvl, evoWxCap(run)) }
    if (e.t === "trainer") run.sheet = { k: "bonus" }
    if (e.t === "boss") {
      run.z++; run.won = 0; run.step = 0
      if (run.z >= EVO_WX.zones.length) return evoRgEnd()
      for (const m of run.team) m.hp = Math.min(1, m.hp + 0.5)
      evoWxUp(run, 2); evoWxBuild(run)
    }
  }
  saveGame()
}
function evoRgGains(run, lost) { const n = evoWxDone(run), k = lost ? 0.5 : 1; return { n, cr: Math.floor(n * EVO_RG.cr * k), caps: Math.floor(Math.floor(n / 5) * EVO_RG.caps * k) } }
function evoRgEnd(lost = false) {
  const g = evoRg(), run = g.run, { n, cr, caps } = evoRgGains(run, lost), got = []
  g.best = Math.max(g.best || 0, n)
  if (g.day !== evoEdDay()) { // rewards: the first finished run of the day
    g.day = evoEdDay()
    if (cr) { evoCristauxGain(cr); got.push(`${EVO_CRISTAL}${cr}`) }
    if (caps) { evoGive("bottleCap", caps); got.push(`${EVO_COIN}${caps}`) }
  }
  if (run.z >= 1 && !g.starters[run.starter]) {
    g.starters[run.starter] = Date.now()
    if (!(pkmn[run.starter].caught > 0)) { givePkmn(pkmn[run.starter], 1); got.push(format(run.starter)) }
  }
  g.last = { cleared: n, z: Math.min(run.z, 2), full: run.z > 2, got, lost, team: run.team.map((m) => m.sp) }
  g.run = null
  saveGame()
  if (typeof evoWxView !== "undefined") evoWxView.close()
  setTimeout(() => evoOpenPanel("rogue"), 300)
}
function evoRgQuit() { const run = evoRg().run; if (!run || run.fight != null) return; evoRgEnd() }

// The menu page: what it is, today's three partners, or the run in progress.
function evoRogueHtml() {
  if (!evoRgUnlocked()) return `<div class="evo-rift-lock"><img src="img/items/bag.png" alt=""><h3>${t("tab.rogue")}</h3><p>${t("rg.locked", { name: format("oak") })}</p></div>`
  evoRgFix()
  const g = evoRg(), run = g.run, paid = g.day === evoEdDay(), l = g.last
  const hero = `<div class="evo-wx-hero"><div>${t("wx.intro")}</div></div>`
  if (run) return `${hero}<div class="evo-soc-team">${run.team.map((m) => `<span>${evoSprite(m.sp, 2.6)}<small>${m.lvl}</small></span>`).join("")}</div>
    <div class="evo-btn big" onclick="evoWxView.open()">${t("wx.resume", { zone: t("wx.z." + EVO_WX.zones[run.z].k), n: run.z + 1 })}</div>`
  const can = (evoState().cristaux || 0) >= EVO_RG.fee
  const last = l ? `<div class="evo-wx-last ${l.lost ? "lost" : ""}"><b>${t(l.full ? "wx.lastFull" : l.lost ? "wx.lastLost" : "wx.last", { n: l.cleared, of: EVO_RG.steps })}</b>${l.got?.length ? " +" + l.got.join(", +") : ""}</div>` : ""
  return `${hero}${last}<h3>${t("rg.choose")} · ${EVO_RG.fee} ${EVO_CRISTAL}</h3>${can ? "" : `<div class="evo-hint">${t("rg.noFee", { fee: EVO_RG.fee })}</div>`}
    <div class="evo-rg-pick ${can ? "" : "off"}">${evoRgStarters().map((sp) => `<div class="evo-rg-opt" onclick="if (evoRgStart('${sp}')) evoWxView.open()">${evoSprite(sp, 4)}<b>${format(sp)}</b><small>${t(g.starters[sp] ? "rg.kept" : "wx.keep")}</small></div>`).join("")}</div>
    <div class="evo-hint">${t("wx.rules", { cr: EVO_RG.cr * EVO_RG.zone, caps: 2 * EVO_RG.caps })}${paid ? " " + t("wx.paid") : ""} ${t("wx.best", { n: g.best || 0, of: EVO_RG.steps })}</div>`
}
// A run of the old 30 waves is closed and its entry fee given back; a run closed in the middle of a fight has left it.
function evoRgFix() {
  const run = evoRg().run
  if (!run || saved.currentArea === "evoRogue") return
  if (run.v !== 2) { evoWxTeamBack(run); evoRg().run = null; evoState().cristaux = (evoState().cristaux || 0) + EVO_RG.fee; evoToast(`<span>${t("wx.refund", { n: EVO_RG.fee })}</span>`, "gold", true) }
  else if (run.fight != null) evoRgAfter(false)
}

{
  const mine = () => (saved?.currentArea === "evoRogue" ? evoRg().run : null), rel = (k) => mine()?.rel?.includes(k)
  // Run Pokemon fight with a base card: no Playstyle, no card training (fair for everyone).
  const equipped = window.evoEquippedCard
  window.evoEquippedCard = function (sp) { return mine()?.team.some((m) => m.sp === sp) ? { uid: "rogue:" + sp, sp, ed: "classic", train: 0, ups: [], ps: [], tilt: null, base: true } : equipped(sp) }
  // Nothing leaves the run: no level-up evolution given during a run battle.
  const give = window.givePkmn
  window.givePkmn = function (...a) { if (mine()) return; return give.apply(this, a) }
  // Health is carried from one fight to the next.
  const hp = window.setPkmnTeamHp
  window.setPkmnTeamHp = function (...a) { const r = hp.apply(this, a); for (const m of mine()?.team || []) if (pkmn[m.sp].playerHp > 0) pkmn[m.sp].playerHp *= m.hp; return r }
  // Relics
  const atk = window.evoMasteryAttack, def = window.evoStrainDefend, spd = window.evoMasterySpeed
  window.evoMasteryAttack = function (dmg, ...a) {
    dmg = atk(dmg, ...a)
    if (rel("band")) dmg *= 1.25
    if (rel("orb") && dmg > 0) { dmg *= 1.5; const p = pkmn[evoPsActiveId()]; if (p) p.playerHp = Math.max(1, p.playerHp - p.playerHpMax * 0.03) }
    return dmg
  }
  window.evoStrainDefend = function (dmg, ...a) { return def(dmg, ...a) * (rel("vest") ? 0.8 : 1) }
  window.evoMasterySpeed = function (...a) { return spd(...a) / (rel("claw") ? 1.25 : 1) }
  const leave = window.leaveCombat
  window.leaveCombat = function (...a) {
    const run = mine(), won = !!areas.evoRogue?.defeated
    if (run) for (const m of run.team) if (m.hp > 0) { const p = pkmn[m.sp]; m.hp = Math.min(1, Math.max(0, p.playerHp / p.playerHpMax || 0)) }
    const r = leave.apply(this, a)
    if (run) {
      evoRgAfter(won); exitCombat(); saved.lastAreaJoined = undefined // no end screen: straight back to the map
      document.getElementById("vs-menu").style.display = "none"; document.getElementById("explore-menu").style.display = "flex"
      if (evoRg().run && typeof evoWxView !== "undefined") evoWxView.open()
    }
    return r
  }
}
// The game was closed in the middle of a battle, or on a run of the old mode.
window.addEventListener("load", () => setTimeout(() => { try { evoRgFix() } catch (e) {} }, 1500))
// Greyed out in the menu like a locked zone until Professor Oak is beaten (feedback 16/12: endgame, not a priority).
setInterval(() => { try { document.getElementById("menu-item-rogue")?.classList.toggle("menu-item-locked", !evoRgUnlocked()) /* the game's own locked look */ } catch (e) {} }, 3000)
