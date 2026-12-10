// ---- Pokechill Evo: Draft ----
// A combat activity, not a menu: pick 6 Pokemon one by one (3 offers per round, mostly Pokemon you
// do NOT own yet, each with a random playstyle), then climb 5 trainer battles in the real engine.
// Everyone fights at level 50 with 3 IVs everywhere and generated moves, so choices (types,
// playstyles, roles) decide the run. Losing ends the run; rewards grow with each win and a perfect
// run gives you a card of one of your drafted Pokemon (and that Pokemon if you did not have it).
// Variants come from the current event (scripts/evo/events.js): classic, one type, underdogs.

const EVO_DRAFT_ROUNDS = 6
const EVO_DRAFT_BATTLES = 5
const EVO_DRAFT_LEVEL = 50
const EVO_DRAFT_COST = 500
const evoDraftDivisions = { classic: ["C", "B", "A"], type: ["D", "C", "B", "A"], underdogs: ["D", "C"] }
const evoDraftFoes = [{ div: "C", size: 3 }, { div: "B", size: 4 }, { div: "B", size: 4 }, { div: "A", size: 5 }, { div: "A", size: 6 }]
const evoDraftSprites = ["aceTrainerSnowF", "aceTrainerSnowM", "aaron", "acerola", "alder"]

function evoDraft() { const s = evoState(); return (s.draft ||= { active: false }) }
function evoDraftActive() { return !!evoDraft().active }
function evoDraftDay() { return Math.floor(Date.now() / 86400000) }

function evoDraftPool(variant, type) {
  const divs = evoDraftDivisions[variant] || evoDraftDivisions.classic
  const all = Object.keys(pkmn).filter((id) => !pkmn[id].hidden && !/unown|mega|gmax|clone/i.test(id) && divs.includes(returnPkmnDivision(pkmn[id])) && (variant !== "type" || pkmn[id].type.includes(type)))
  const unowned = all.filter((id) => !(pkmn[id].caught > 0))
  return unowned.length >= 24 ? unowned : all
}

function evoDraftCanStart() { const d = evoDraft(); return d.freeDay !== evoDraftDay() || evoCards().coins >= EVO_DRAFT_COST }

function evoDraftStart(variant = "classic", type) {
  const d = evoDraft()
  if (d.active || !evoDraftCanStart()) return false
  if (d.freeDay === evoDraftDay()) evoCards().coins -= EVO_DRAFT_COST
  else d.freeDay = evoDraftDay()
  Object.assign(d, { active: true, variant, type, stage: "pick", picks: [], wins: 0, offers: [], snapshot: {} })
  evoDraftOffer()
  return true
}

function evoDraftOffer() {
  const d = evoDraft()
  const pool = evoDraftPool(d.variant, d.type).filter((id) => !d.picks.some((p) => p.sp === id))
  const names = Object.keys(evoPlaystyles)
  d.offers = arrayPick(pool, 3).map((sp) => ({ sp, ps: arrayPick(names), q: rng(0.25) ? "gold" : "silver" }))
}

function evoDraftPick(i) {
  const d = evoDraft()
  if (d.stage !== "pick" || !d.offers[i]) return
  d.picks.push(d.offers[i])
  if (d.picks.length < EVO_DRAFT_ROUNDS) return evoDraftOffer()
  d.offers = []
  d.stage = "battle"
}

// The drafted Pokemon get a temporary battle loadout; their real data is restored at the end.
function evoDraftLoadout() {
  const d = evoDraft()
  for (const { sp } of d.picks) {
    const p = pkmn[sp]
    d.snapshot[sp] = JSON.parse(JSON.stringify({ level: p.level, moves: p.moves, movepool: p.movepool, ability: p.ability, ivs: p.ivs, exp: p.exp }))
    p.level = EVO_DRAFT_LEVEL
    const mv = generateMoves(sp).filter(Boolean)
    p.moves = { slot1: mv[0] ?? null, slot2: mv[1] ?? null, slot3: mv[2] ?? null, slot4: mv[3] ?? null }
    p.movepool = [...new Set([...(p.movepool || []), ...mv])]
    p.ability = learnPkmnAbility(sp)
    p.ivs = { hp: 3, atk: 3, def: 3, satk: 3, sdef: 3, spe: 3 }
  }
}

function evoDraftRestore() {
  const d = evoDraft()
  for (const sp in d.snapshot || {}) Object.assign(pkmn[sp], d.snapshot[sp])
  d.snapshot = {}
}

function evoDraftFoeArea(n) {
  const foe = evoDraftFoes[n]
  const d = evoDraft()
  const pool = Object.keys(pkmn).filter((id) => !pkmn[id].hidden && !/unown|mega|gmax|clone/i.test(id) && returnPkmnDivision(pkmn[id]) === foe.div && (d.variant !== "type" || pkmn[id].type.includes(d.type)))
  const teamObj = {}
  arrayPick(pool, foe.size).forEach((id, i) => { teamObj[`slot${i + 1}`] = pkmn[id]; teamObj[`slot${i + 1}Moves`] = generateMoves(id).filter(Boolean) })
  areas.evoDraft = { id: "evoDraft", name: t("draft.foe", { n: n + 1, total: EVO_DRAFT_BATTLES }), background: "lab", sprite: evoDraftSprites[n % evoDraftSprites.length], trainer: true, type: "vs", level: EVO_DRAFT_LEVEL, team: teamObj, defeated: false }
}

// Starts the next battle with the drafted team, through the game's own team launcher.
function evoDraftFight() {
  const d = evoDraft()
  if (d.stage !== "battle") return
  evoDraftFoeArea(d.wins)
  evoDraftLoadout() // restored after each battle, so owned Pokemon never keep the draft loadout outside it
  d.prevTeam = saved.currentPreviewTeam
  saved.previewTeams.evoDraft = Object.fromEntries(d.picks.map((p, i) => [`slot${i + 1}`, { pkmn: p.sp }]))
  saved.currentPreviewTeam = "evoDraft"
  saved.currentAreaBuffer = "evoDraft"
  evoClosePanel()
  injectPreviewTeam()
}

function evoDraftAfterBattle() {
  const d = evoDraft()
  const won = !!areas.evoDraft?.defeated
  saved.currentPreviewTeam = d.prevTeam || saved.currentPreviewTeam
  delete saved.previewTeams.evoDraft
  evoDraftRestore()
  setTimeout(() => evoOpenPanel("draft"), 300)
  if (won) {
    d.wins++
    evoCoinsGain(300 * d.wins)
    if (typeof evoEventProgress === "function") evoEventProgress("draftWins", 1)
  }
  if (!won || d.wins >= EVO_DRAFT_BATTLES) evoDraftFinish()
}

function evoDraftFinish() {
  const d = evoDraft()
  const result = { wins: d.wins, card: null }
  if (d.wins >= 3) evoCoinsGain(1000)
  if (d.wins >= EVO_DRAFT_BATTLES) {
    const pick = arrayPick(d.picks)
    evoDraftRestore()
    if (!(pkmn[pick.sp].caught > 0)) givePkmn(pkmn[pick.sp], 1)
    const card = evoRollCard(pick.sp, "limited")
    card.ps = [[pick.ps, "elite"]]
    result.card = evoAddCard(card)
  } else evoDraftRestore()
  Object.assign(d, { active: false, stage: null, picks: [], offers: [], last: result })
  return result
}

function evoDraftAbandon() { if (evoDraft().active) evoDraftFinish() }

// Drafted Pokemon fight with their drafted playstyle (a temporary card).
{
  const equipped = window.evoEquippedCard
  window.evoEquippedCard = function (sp) {
    const d = evoDraft()
    const pick = d.active && d.stage === "battle" && saved.currentArea === "evoDraft" ? d.picks.find((p) => p.sp === sp) : null
    return pick ? { uid: "draft:" + sp, sp, ed: "limited", rank: 1, specs: [], train: 0, ps: [[pick.ps, pick.q]], tilt: null, base: true } : equipped(sp)
  }
  const leave = window.leaveCombat
  window.leaveCombat = function (...a) {
    const wasDraft = saved.currentArea === "evoDraft"
    const r = leave.apply(this, a)
    if (wasDraft) evoDraftAfterBattle()
    return r
  }
}
