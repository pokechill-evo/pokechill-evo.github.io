// ---- Pokechill Evo: Cards, Editions, Ranks, Card Training, Playstyles, Fragments ----
// Design (docs/EVO_DESIGN.md):
// - A Pokemon stays ONE battle entity (pkmn[id]: level, IVs, moves, ability... untouched).
//   A card is how that Pokemon is developed: the team fights with each species' EQUIPPED card.
//   Every species you own has a free base card; extra cards (other editions) are owned copies.
// - Card effects are small multipliers applied through the existing combat hooks
//   (damage dealt / taken, attack speed, fatigue): the engine's numbers are never replaced.
// - Distinct systems: Level (the Pokemon, 1-100, unchanged) · Card training (0-30, Rare Candies)
//   · Rank (1-6, Chill Coins + Fragments, one stat specialisation per rank) · Edition (identity,
//   stat tilt and playstyles; rarer editions are different, not stronger).
// - Resources: Chill Coins (general, earned by fighting), Fragments (per species, from catching
//   duplicates and transferring cards), Rare Candies (existing item, card training).

const EVO_STATS = ["atk", "def", "satk", "sdef", "spe"]
const EVO_RANK_MAX = 6
const EVO_TRAIN_MAX = 30
const EVO_SPEC_STEP = 0.04 // per rank specialisation
const EVO_SPEC_CAP = 3 // max specialisations in the same stat
const EVO_TRAIN_STEP = 0.005 // per training level, damage dealt and taken
const evoRankCost = [null, { coins: 500, frags: 10 }, { coins: 1500, frags: 25 }, { coins: 4000, frags: 50 }, { coins: 10000, frags: 100 }, { coins: 25000, frags: 200 }]
const evoTrainCost = (lvl) => 1 + Math.floor(lvl / 6) // Rare Candies for lvl -> lvl+1
const evoTrainNeedsLevel = (lvl) => Math.min(100, (lvl + 1) * 3) // the Pokemon itself must keep up
const EVO_QUALITY = { silver: 1, gold: 1.5, elite: 2, prism: 2.5 }
const EVO_QUALITY_ORDER = ["silver", "gold", "elite", "prism"]

// Editions: identity and availability. tilt = [boosted stat bonus, lowered stat malus].
const evoEditions = {
  classic: { tilt: [0.04, 0.02], ps: 1, quality: "silver", transfer: 5 },
  regional: { tilt: [0.06, 0.03], ps: 1, quality: "gold", pool: ["percuteur", "predateur", "endurant"], transfer: 10 },
  alpha: { tilt: [0.06, 0.03], ps: 1, quality: "gold", pool: ["predateur", "percuteur", "rempart"], transfer: 10 },
  winter: { tilt: [0.06, 0.03], ps: 1, quality: "gold", pool: ["endurant", "rempart", "stratege"], favour: "sdef", transfer: 15 },
  event: { tilt: [0.06, 0.03], ps: 1, quality: "gold", transfer: 15 },
  prestige: { tilt: [0.05, 0.03], ps: 2, quality: "gold", transfer: 30 },
  limited: { tilt: [0.05, 0.03], ps: 1, quality: "elite", transfer: 30 },
}

// Playstyles change WHEN a Pokemon is good, not how big its numbers are. v = base * quality.
const evoPlaystyles = {
  eclair: { base: 0.05, kind: "speed" }, // attacks faster while above half HP
  predateur: { base: 0.08, kind: "offense" }, // more damage to wild Pokemon below half HP
  rempart: { base: 0.06, kind: "defense" }, // less damage taken while active; stronger Guardian on the bench
  opportuniste: { base: 0.08, kind: "offense" }, // more damage to a target with a status condition
  percuteur: { base: 0.07, kind: "offense" }, // physical moves hit harder
  stratege: { base: 0.06, kind: "support" }, // as Tactician, its coaching is stronger
  endurant: { base: 0.08, kind: "defense" }, // the whole team tires more slowly
}

function evoCards() {
  const s = evoState()
  s.cards ||= {}
  s.equipped ||= {}
  s.frags ||= {}
  s.fragSeen ||= {}
  s.coins ||= 0
  return s
}

function evoHash(str) { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }

// Each species' natural playstyle, read from its own stars: gives every Pokemon an identity.
function evoNaturalPlaystyle(sp) {
  const b = pkmn[sp].bst
  if (b.spe >= 5 && b.spe >= b.atk && b.spe >= b.satk) return "eclair"
  if (b.def + b.sdef >= 8) return "rempart"
  if (b.atk >= 5 && b.atk > b.satk) return "percuteur"
  if (b.hp >= 5) return "endurant"
  if (b.satk >= 5) return "opportuniste"
  if (b.atk >= 4 || b.satk >= 4) return "predateur"
  return "stratege"
}

function evoBaseCard(sp) { return { uid: "base:" + sp, sp, ed: "classic", rank: 1, specs: [], train: 0, ps: [[evoNaturalPlaystyle(sp), "silver"]], tilt: null, base: true } }

// Rolls a new card of an edition. Two copies of the same edition can differ (tilt, playstyle).
function evoRollCard(sp, ed, r = Math.random) {
  const e = evoEditions[ed]
  const pick = (arr) => arr[Math.floor(r() * arr.length)]
  const up = e.favour && r() < 0.5 ? e.favour : pick(EVO_STATS)
  const down = pick(EVO_STATS.filter((x) => x !== up))
  const pool = e.pool || Object.keys(evoPlaystyles)
  const ps = []
  while (ps.length < e.ps) { const p = pick(pool); if (!ps.some(([x]) => x === p)) ps.push([p, e.quality]) }
  return { uid: Date.now().toString(36) + Math.floor(r() * 1e9).toString(36), sp, ed, rank: 1, specs: [], train: 0, ps, tilt: [up, down], at: Date.now() }
}

function evoAddCard(card) { evoCards().cards[card.uid] = card; return card }
function evoGetCard(uid) { if (uid?.startsWith("base:")) return evoBaseCard(uid.slice(5)); return evoCards().cards[uid] }
function evoEquippedCard(sp) {
  const s = evoCards()
  const c = s.cards[s.equipped[sp]]
  return c && c.sp === sp ? c : (s.baseUp?.[sp] ? Object.assign(evoBaseCard(sp), s.baseUp[sp]) : evoBaseCard(sp))
}
// Base cards can be upgraded too: their progress lives in s.baseUp[sp].
function evoMutableCard(card) {
  if (!card.base) return card
  const s = evoCards()
  s.baseUp ||= {}
  const b = (s.baseUp[card.sp] ||= { rank: 1, specs: [], train: 0 })
  return b
}
function evoCardsOf(sp) { return [evoEquippedCardIfBase(sp), ...Object.values(evoCards().cards).filter((c) => c.sp === sp)] }
function evoEquippedCardIfBase(sp) { const s = evoCards(); return s.baseUp?.[sp] ? Object.assign(evoBaseCard(sp), s.baseUp[sp]) : evoBaseCard(sp) }

function evoQuality(card, q) {
  if (card.rank < EVO_RANK_MAX) return q
  return EVO_QUALITY_ORDER[Math.min(EVO_QUALITY_ORDER.length - 1, EVO_QUALITY_ORDER.indexOf(q) + 1)] // rank 6: playstyles go up a tier
}
function evoPsValue(card, name) {
  const p = card.ps.find(([x]) => x === name)
  return p ? evoPlaystyles[name].base * EVO_QUALITY[evoQuality(card, p[1])] : 0
}

// Stat multiplier of a card (1 = neutral). Shown to players as bars; used by combat.
function evoStatMult(card, stat) {
  let m = 1 + EVO_SPEC_STEP * card.specs.filter((x) => x === stat).length
  if (card.tilt) {
    const t = evoEditions[card.ed].tilt
    if (card.tilt[0] === stat) m += t[0]
    if (card.tilt[1] === stat) m -= t[1]
  }
  return m
}

// ---- combat ----
// An equipped Draft card fights with its own IVs (decision of 11/12); the Pokemon keeps its own.
// Training raises the Pokemon's IVs, and the Battle Factory has its own rules: both keep the Pokemon's.
function evoBattleIvs(p) {
  if (!p?.id || saved.currentArea === areas.training?.id || saved.currentArea === areas.frontierBattleFactory?.id) return p.ivs
  return evoEquippedCard(p.id)?.ivs || p.ivs
}
const EVO_STATUSES = ["burn", "poisoned", "paralysis", "confused", "sleep", "freeze"]
function evoActiveCard() { const id = team[exploreActiveMember]?.pkmn?.id; return id ? evoEquippedCard(id) : null }
function evoHpRatio(id) { const p = pkmn[id]; return p?.playerHpMax ? p.playerHp / p.playerHpMax : 1 }

function evoCardMult(key, mv) {
  if (saved.currentArea === areas.frontierBattleFactory?.id) return 1
  const card = evoActiveCard()
  if (!card) return 1
  const id = card.sp
  let m = 1
  if (key === "damageDealt") {
    if (mv?.split === "physical") m *= evoStatMult(card, "atk") * (1 + evoPsValue(card, "percuteur"))
    if (mv?.split === "special") m *= evoStatMult(card, "satk")
    m *= 1 + EVO_TRAIN_STEP * card.train
    if (typeof wildPkmnHp !== "undefined" && wildPkmnHp / wildPkmnHpMax < 0.5) m *= 1 + evoPsValue(card, "predateur")
    if (EVO_STATUSES.some((st) => wildBuffs[st] > 0)) m *= 1 + evoPsValue(card, "opportuniste")
    const tac = evoBattleRoles?.tactician
    if (tac && tac !== id && mv?.type && pkmn[tac].type.includes(mv.type)) m *= 1 + evoPsValue(evoEquippedCard(tac), "stratege")
  }
  if (key === "damageTaken") {
    if (mv?.split === "physical") m *= 2 - evoStatMult(card, "def")
    if (mv?.split === "special") m *= 2 - evoStatMult(card, "sdef")
    m *= 1 - EVO_TRAIN_STEP * card.train
    m *= 1 - evoPsValue(card, "rempart")
    const g = evoBattleRoles?.guardian
    if (g && g !== id) m *= 1 - evoPsValue(evoEquippedCard(g), "rempart")
  }
  if (key === "speed") {
    m /= evoStatMult(card, "spe")
    if (evoHpRatio(id) > 0.5) m *= 1 - evoPsValue(card, "eclair")
  }
  if (key === "fatigue") {
    for (const tid of ceBattleTeamIds()) m *= 1 - evoPsValue(evoEquippedCard(tid), "endurant")
  }
  return m
}

// ---- economy ----
function evoCoinsGain(n) { evoCards().coins += n }

// Catching a species again gives its fragments (old saves: up to 50 retroactive per species).
function evoCollectFragments() {
  const s = evoCards()
  let gained = 0
  for (const id in pkmn) {
    const c = pkmn[id].caught || 0
    if (c <= 0) continue
    if (s.fragSeen[id] === undefined) s.fragSeen[id] = Math.max(1, c - 50)
    if (c > s.fragSeen[id]) { const n = c - s.fragSeen[id]; s.frags[id] = (s.frags[id] || 0) + n; s.fragSeen[id] = c; gained += n }
  }
  return gained
}

function evoCanTrain(card) {
  const lvl = card.train
  if (lvl >= EVO_TRAIN_MAX) return "max"
  if ((pkmn[card.sp].level || 1) < evoTrainNeedsLevel(lvl)) return "level"
  if (item.rareCandy.got < evoTrainCost(lvl)) return "candy"
  return true
}
function evoTrain(card) {
  if (evoCanTrain(card) !== true) return false
  item.rareCandy.got -= evoTrainCost(card.train)
  evoMutableCard(card).train++
  return true
}

function evoCanRankUp(card, stat) {
  if (card.rank >= EVO_RANK_MAX) return "max"
  if (!EVO_STATS.includes(stat)) return "stat"
  if (card.specs.filter((x) => x === stat).length >= EVO_SPEC_CAP) return "cap"
  const cost = evoRankCost[card.rank]
  const s = evoCards()
  if (s.coins < cost.coins) return "coins"
  if ((s.frags[card.sp] || 0) < cost.frags) return "frags"
  return true
}
function evoRankUp(card, stat) {
  if (evoCanRankUp(card, stat) !== true) return false
  const cost = evoRankCost[card.rank]
  const s = evoCards()
  s.coins -= cost.coins
  s.frags[card.sp] -= cost.frags
  const m = evoMutableCard(card)
  m.rank = card.rank + 1
  m.specs = [...card.specs, stat]
  return true
}

function evoEquip(card) { const s = evoCards(); if (card.base) delete s.equipped[card.sp]; else s.equipped[card.sp] = card.uid }
function evoIsEquipped(card) { const s = evoCards(); return card.base ? !s.cards[s.equipped[card.sp]] : s.equipped[card.sp] === card.uid }
function evoInTeam(sp) { return Object.values(saved.previewTeams || {}).some((t) => Object.values(t || {}).some((s) => s?.pkmn === sp)) }

// Transfer = turn spare copies into fragments and coins. Base, locked and equipped cards are safe.
function evoCanTransfer(card) { return !!card && !card.base && !card.lock && !evoIsEquipped(card) }
function evoTransfer(uids) {
  const s = evoCards()
  let frags = 0, coins = 0
  for (const uid of uids) {
    const c = s.cards[uid]
    if (!evoCanTransfer(c)) continue
    const n = evoEditions[c.ed].transfer + 5 * (c.rank - 1)
    s.frags[c.sp] = (s.frags[c.sp] || 0) + n
    frags += n
    coins += 100
    delete s.cards[uid]
  }
  s.coins += coins
  return { frags, coins }
}
