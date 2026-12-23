// ---- Move mastery (22/12, chosen by the owner): Training, "Mastery" tab ----
// A move progresses each time its Pokémon uses it in a real fight. When ready, the Pokémon fights its own reflection,
// alone: only the move being mastered hurts it fully. A win gives a choice between two evolutions of that move, for
// good (one path closes the other). A loss, a retreat or a reload costs half the progress (staked when the fight starts).
// Combat: three hooks in explore.js (attack bar, damage dealt, second roll of the move's effect).
// Off in the Battle Factory, in Training and for lent Pokémon, like Strains.
const EVO_MASTERY = { // side a: what the hit does · side b: how the fight goes · v: the number shown to the player
  effect: { side: "a", fit: (m) => /rng\(/.test(String(m.hitEffect || "")) },
  crush: { side: "a", v: 80, slow: 1.4, fit: (m) => m.power >= 60 },
  pierce: { side: "a", fit: (m) => m.type !== "normal" },
  finish: { side: "a", v: 100, fit: () => true },
  ambush: { side: "a", v: 45, fit: () => true },
  payback: { side: "a", v: 60, fit: () => true },
  burst: { side: "b", v: 45, slow: 0.5, fit: (m) => (m.timer || defaultPlayerMoveTimer) >= defaultPlayerMoveTimer },
  momentum: { side: "b", v: 25, fit: () => true },
  hinder: { side: "b", v: 20, fit: () => true },
  drain: { side: "b", v: 2, fit: () => true },
  relay: { side: "b", v: 40, fit: () => true },
  gamble: { side: "b", fit: () => true },
  share: { side: "b", v: 4, fit: () => true },
}
const EVO_MASTERY_NEED = 1500 // uses of the move, about 2 to 3 hours of fights with 4 moves
const EVO_MASTERY_FIXED = { flamethrower: ["effect", "burst"] }
const EVO_MIRROR_HP = 2.7, EVO_MIRROR_OTHER = 0.5 // reflection HP (in normal trainer HP) and damage of the other moves (tools/mirror-sim.js)
const EVO_MIRROR_LONG = 3 // every hit of the duel, on both sides, is divided by this: a longer fight, less luck
let evoTrainMode = "mastery"
const evoMasteryRun = { id: null, foe: false, relay: null }

function evoMasteryAll() { return (evoState().mastery ||= {}) }
function evoMasteryOf(sp, mv) { return evoMasteryAll()[sp]?.[mv] || null }
// The two evolutions of a move, always the same for everyone.
function evoMasteryPaths(mv) {
  const m = move[mv]
  if (!(m?.power > 0)) return null
  if (EVO_MASTERY_FIXED[mv]) return EVO_MASTERY_FIXED[mv]
  const pick = (side) => { const l = Object.keys(EVO_MASTERY).filter((k) => EVO_MASTERY[k].side === side && EVO_MASTERY[k].fit(m)); return l[evoHash(`mastery:${side}:${mv}`) % l.length] }
  return [EVO_MASTERY.effect.fit(m) ? "effect" : pick("a"), pick("b")]
}
function evoMasteryText(k) { return t("mx.d." + k, { v: EVO_MASTERY[k].v }) }

// ---- in combat ----
function evoMasteryOn(mv) { // the active Pokémon's own evolved move, or null
  const id = evoPsActiveId(), k = id && evoMasteryOf(id, mv)?.b
  return k && EVO_MASTERY[k] && evoMasteryFights(id) ? k : null
}
function evoMasteryFights(id) { return ceBondsApply() && !/^(zone|rogue):/.test(evoEquippedCard(id)?.uid || "") }
function evoMasterySpeed(mv) { const id = evoPsActiveId(); return evoMasteryAll()[id]?.[mv]?.b ? EVO_MASTERY[evoMasteryOn(mv)]?.slow || 1 : 1 }
function evoMasteryAttack(dmg, mv, type) {
  const id = evoPsActiveId(), r = evoMasteryRun
  if (!(dmg > 0) || !id || !evoMasteryFights(id)) return dmg
  if (saved.currentArea === "evoMirror") { dmg *= (mv === evoState().socRun?.mv ? 1 : EVO_MIRROR_OTHER) / EVO_MIRROR_LONG }
  else evoMasteryUse(id, mv)
  if (r.id !== id) Object.assign(r, { id, used: {}, relay: null })
  if (r.relay && r.relay !== mv) { dmg *= 1 + EVO_MASTERY.relay.v / 100; r.relay = null }
  const k = evoMasteryOn(mv), p = pkmn[id], v = EVO_MASTERY[k]?.v / 100, first = !r.used[mv]
  r.used[mv] = true
  if (!k) return dmg
  if (k === "crush") return dmg * (1 + v)
  if (k === "pierce") { const e = typeEffectiveness(type, pkmn[saved.currentPkmn].type); return e > 0 && e < 1 ? dmg / e : dmg }
  if (k === "finish" && wildPkmnHp < wildPkmnHpMax * 0.35) return dmg * (1 + v)
  if (k === "ambush" && first) return dmg * (1 + v)
  if (k === "payback") return dmg * (1 + v * (1 - Math.max(0, p.playerHp) / p.playerHpMax))
  if (k === "burst") return dmg * (1 - v)
  if (k === "momentum") barProgressPlayer = EVO_MASTERY[k].v
  if (k === "hinder") barProgressWild = Math.max(0, barProgressWild - EVO_MASTERY[k].v)
  if (k === "drain" && p.playerHp > 0) p.playerHp = Math.min(p.playerHpMax, p.playerHp + p.playerHpMax * v)
  if (k === "relay") r.relay = mv
  if (k === "gamble") return dmg * (Math.random() < 0.5 ? 2 : 0.5)
  if (k === "share") {
    const a = evoPsBench().map((x) => pkmn[x]).sort((x, y) => x.playerHp / x.playerHpMax - y.playerHp / y.playerHpMax)[0]
    if (a) a.playerHp = Math.min(a.playerHpMax, a.playerHp + a.playerHpMax * v)
  }
  return dmg
}
function evoMasteryUse(id, mv) {
  if (!(move[mv]?.power > 0)) return
  const e = ((evoMasteryAll()[id] ||= {})[mv] ||= { p: 0 })
  if (e.b || e.w || e.p >= EVO_MASTERY_NEED) return
  if (++e.p >= EVO_MASTERY_NEED) evoToast(`${evoSprite(id)}<span>${t("mx.readyToast", { name: format(id), mv: format(mv) })}</span>`, "gold", true)
}

// ---- the duel ----
function evoMirrorBattle(sp, mv) {
  const e = evoMasteryOf(sp, mv)
  if (!e || e.b || e.w || e.p < EVO_MASTERY_NEED || !Object.values(pkmn[sp].moves).includes(mv) || saved.currentArea !== undefined) return false
  if (evoStrainResting(sp)) { evoPopup(`<p>${t("sx.restOne", { name: format(sp), h: Math.ceil(evoStrainResting(sp) / 3600e3) })}</p>${evoWakeBtn(sp)}`); return false }
  const lvl = pkmn[sp].level, area = evoSocArea("evoMirror", t("mx.mirror"), "shadow")
  evoSocFill(area, [{ sp, lvl, mv: Object.values(pkmn[sp].moves).filter((x) => move[x]) }])
  Object.assign(area, { background: "dimension1", difficulty: undefined, fieldEffect: undefined, evoHp: Math.round((100 + pkmn[sp].bst.hp * 30 * (1 + lvl * 0.2)) * 2 * EVO_MIRROR_HP) })
  if (saved.currentPreviewTeam !== "evoMirror") evoState().mirrorPrev = saved.currentPreviewTeam
  const held = Object.values(saved.previewTeams[saved.currentPreviewTeam] || {}).find((s) => s?.pkmn === sp)?.item
  saved.previewTeams.evoMirror = Object.fromEntries([1, 2, 3, 4, 5, 6].map((k) => ["slot" + k, k === 1 ? { pkmn: sp, item: held } : {}]))
  saved.currentPreviewTeam = "evoMirror"
  document.getElementById("training-menu").style.display = "none" // it would stay above the fight
  evoSocStart("evoMirror", { kind: "mirror", sp, mv })
  return true
}
function evoMirrorBack() {
  if (saved.currentPreviewTeam === "evoMirror") { const p = evoState().mirrorPrev; saved.currentPreviewTeam = saved.previewTeams[p] ? p : "preview1" }
}
function evoMirrorEnd(run, won) {
  const e = evoMasteryOf(run.sp, run.mv)
  if (!e || !run.staked) return
  if (won) { e.w = 1; e.p = EVO_MASTERY_NEED; setTimeout(() => evoMasteryChoose(run.sp, run.mv), 600) }
  else evoPopup(`<div class="evo-gene-end rej"><img class="sprite-trim" src="img/pkmn/${pkmn[run.sp].shiny ? "shiny" : "sprite"}/${run.sp}.png" alt=""><h3>${t("mx.lost")}</h3><p>${t("mx.lostTxt", { mv: format(run.mv) })}</p></div>`)
}
function evoMasteryPick(sp, mv, k) {
  const e = evoMasteryOf(sp, mv)
  if (!e?.w || e.b || !evoMasteryPaths(mv)?.includes(k)) return false
  e.b = k; delete e.w
  evoPopClose(); saveGame(); evoMasteryRender()
  evoToast(`${evoSprite(sp)}<span>${format(mv)} · ${t("mx.n." + k)}</span>`, "gold", true)
  return true
}
function evoMasteryChoose(sp, mv) {
  const e = evoMasteryOf(sp, mv), can = !!e?.w
  evoPopup(`<h3>${format(mv)}</h3><p>${t(can ? "mx.choose" : "mx.preview", { n: EVO_MASTERY_NEED })}</p><div class="evo-mx-paths">${evoMasteryPaths(mv).map((k) => `<div class="${e?.b ? (e.b === k ? "on" : "off") : ""} ${can ? "can" : ""}" ${can ? `onclick="evoMasteryPick('${sp}','${mv}','${k}')"` : ""}><b>${t("mx.n." + k)}</b><span>${evoMasteryText(k)}</span></div>`).join("")}</div>`)
  document.querySelector("#evo-pop .evo-tuto-foot .evo-btn").textContent = t(can ? "mx.later" : "close")
}
function evoMasteryTab(m) { evoTrainMode = m; evoMasteryRender() }
function evoMasteryRender() {
  const list = document.getElementById("training-list"), sp = saved.trainingPokemon
  if (!list) return
  let el = document.getElementById("evo-mastery")
  if (!el) { el = document.createElement("div"); el.id = "evo-mastery"; list.before(el) }
  list.style.display = evoTrainMode === "mastery" ? "none" : ""
  const tabs = `<div class="evo-strain-tabs">${["mastery", "training"].map((m) => `<span class="${evoTrainMode === m ? "on" : ""}" onclick="evoMasteryTab('${m}')">${t("mx.tab." + m)}</span>`).join("")}</div>`
  if (evoTrainMode !== "mastery") { el.innerHTML = tabs; return }
  if (!pkmn[sp]) { el.innerHTML = `${tabs}<p class="evo-gene-hint">${t("mx.pick")}</p>`; return }
  const rows = Object.values(pkmn[sp].moves).filter((m) => move[m]).map((m) => {
    const e = evoMasteryOf(sp, m), type = `<i class="evo-strain-t" style="background:${returnTypeColor(move[m].type)}">${evoTypeName(move[m].type)}</i>`
    if (!(move[m].power > 0)) return `<div class="evo-mx-row off"><span>${type}<b>${format(m)}</b></span><small>${t("mx.status")}</small></div>`
    const p = e?.p || 0, ready = !e?.b && !e?.w && p >= EVO_MASTERY_NEED
    const right = e?.b ? `<em>${t("mx.n." + e.b)}</em>` : e?.w ? `<b class="evo-btn">${t("mx.toChoose")}</b>` : ready ? `<b class="evo-btn" onclick="event.stopPropagation(); evoMirrorBattle('${sp}','${m}')">${t("mx.duel")}</b>` : `<small>${p}/${EVO_MASTERY_NEED}</small>`
    return `<div class="evo-mx-row ${e?.b ? "on" : ""}" onclick="evoMasteryChoose('${sp}','${m}')"><span>${type}<b>${format(m)}</b></span>${right}${e?.b ? `<small class="txt">${evoMasteryText(e.b)}</small>` : `<div class="evo-mx-bar"><i style="width:${Math.min(100, p / EVO_MASTERY_NEED * 100)}%"></i></div>`}${ready ? `<small class="txt">${t("mx.stake")}</small>` : ""}</div>`
  }).join("")
  el.innerHTML = tabs + rows
}

{
  const menu = setTrainingMenu
  setTrainingMenu = function () { const r = menu.apply(this, arguments); evoMasteryRender(); return r }
  const eff = typeEffectiveness
  typeEffectiveness = function () { return saved.currentArea === "evoMirror" ? 1 : eff.apply(this, arguments) } // a reflection has no weakness and no immunity
  const defend = evoStrainDefend
  evoStrainDefend = function (dmg, mv) { return defend(saved.currentArea === "evoMirror" ? dmg / EVO_MIRROR_LONG : dmg, mv) }
  const spawn = evoAfterSpawn
  evoAfterSpawn = function () { evoMasteryRun.used = {}; return spawn.apply(this, arguments) }
  const init = initialiseArea
  initialiseArea = function () { Object.assign(evoMasteryRun, { id: null, used: {}, relay: null }); return init.apply(this, arguments) }
  const inject = injectPreviewTeam
  injectPreviewTeam = function () {
    const run = evoState().socRun
    if (saved.currentPreviewTeam !== "evoMirror" || run?.kind !== "mirror") return inject.apply(this, arguments)
    const team = saved.previewTeams.evoMirror, item = Object.values(team).find((s) => s?.pkmn === run.sp)?.item // alone, whatever was added
    saved.previewTeams.evoMirror = Object.fromEntries([1, 2, 3, 4, 5, 6].map((k) => ["slot" + k, k === 1 ? { pkmn: run.sp, item } : {}]))
    const r = inject.apply(this, arguments), e = evoMasteryOf(run.sp, run.mv)
    if (saved.currentArea === "evoMirror" && e && !run.staked) { run.staked = true; e.p = Math.floor(e.p / 2); saveGame() }
    return r
  }
  const result = evoSocResult
  evoSocResult = function (area, won) {
    const run = evoState().socRun
    if (area?.id !== "evoMirror" || run?.kind !== "mirror") return result.apply(this, arguments)
    evoState().socRun = null; evoMirrorBack(); evoMirrorEnd(run, won); saveGame()
  }
  const back = () => { evoClosePanel(); evoTrainMode = "mastery"; switchMenu("training"); if (document.getElementById("menu-button")?.classList.contains("menu-button-open")) openMenu() }
  const exit = exitCombat
  exitCombat = function () { const mine = saved.lastAreaJoined === "evoMirror", r = exit.apply(this, arguments); if (mine) back(); return r }
  const leave = exitPkmnTeam
  exitPkmnTeam = function () { // left the team screen without fighting: nothing is lost
    const mine = saved.currentAreaBuffer === "evoMirror" && saved.currentArea === undefined, r = leave.apply(this, arguments)
    if (mine) { evoMirrorBack(); saved.currentAreaBuffer = undefined; evoState().socRun = null; back() }
    return r
  }
  const tip = tooltipData
  tooltipData = function (category, id) { // evolved moves on the Pokémon's sheet
    const r = tip.apply(this, arguments), box = document.getElementById("pkmn-editor-type")
    if (category === "pkmnEditor" && box) {
      document.getElementById("evo-mx-tag")?.remove()
      const l = Object.values(pkmn[id]?.moves || {}).filter((m) => evoMasteryOf(id, m)?.b)
      if (l.length) box.insertAdjacentHTML("afterend", `<div id="evo-mx-tag">${l.map((m) => `<b>${format(m)} · ${t("mx.n." + evoMasteryOf(id, m).b)}</b>`).join("")}</div>`)
    }
    return r
  }
}
window.addEventListener("load", () => {
  if (saved?.lastAreaJoined === "evoMirror") saved.lastAreaJoined = undefined
  if (evoState().socRun?.kind === "mirror") evoState().socRun = null
  evoMirrorBack()
})
