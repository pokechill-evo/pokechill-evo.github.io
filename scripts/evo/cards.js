// ---- Pokechill Evo: Cards, Editions, Ranks, Card Training, Playstyles, Fragments ----
// Design (docs/EVO_DESIGN.md):
// - A Pokemon stays ONE battle entity (pkmn[id]: level, IVs, moves, ability... untouched).
//   A card is how that Pokemon is developed: the team fights with each species' EQUIPPED card.
//   Every species you own has a free base card; extra cards (other editions) are owned copies.
// - Card effects are small multipliers applied through the existing combat hooks
//   (damage dealt / taken, attack speed, fatigue): the engine's numbers are never replaced.
// - Distinct systems: Level (the Pokemon, 1-100, unchanged) · Card progression (levels 0-30, tier 0-5
//   every 6 levels, Chill Coins + Fragments; each tier = +1 IV in a stat group) · Edition (identity).
// - Resources: Bottle Caps (were Chill Coins until 15/12), Fragments (from catching duplicates and transferring
//   cards, shared by an evolution family). Rare Candies stay the Pokemon's (lot 4, decision of 11/12).

const EVO_STATS = ["atk", "def", "satk", "sdef", "spe"]
const EVO_TRAIN_MAX = 30
const EVO_TIER_LEVELS = 6 // a tier every 6 levels: 0 to 5
// Cost of one level, by current tier, in Bottle Caps (the game's own currency since 15/12) and family fragments.
// Fragments were halved on 15/12 (maxing a legendary asked for many extra catches); a missing fragment can be
// paid with EVO_CAPS_PER_FRAG caps instead, so a rare species can still be maxed, slowly.
const EVO_LEVEL_COST = [{ coins: 1, frags: 1 }, { coins: 3, frags: 2 }, { coins: 7, frags: 4 }, { coins: 17, frags: 8 }, { coins: 42, frags: 17 }]
const EVO_CAPS_PER_FRAG = 5
const EVO_COINS_PER_CAP = 100 // old Chill Coins: every 100 earned become 1 Bottle Cap
const EVO_GROUPS = { pow: ["atk", "satk"], res: ["def", "sdef"], vit: ["hp"], spe: ["spe"] } // Puissance, Résistance, Vitalité, Vitesse
const EVO_SPEC_GROUP = { atk: "pow", satk: "pow", def: "res", sdef: "res", spe: "spe" } // old rank specialisations
const evoTier = (card) => Math.min(5, Math.floor((card?.train || 0) / EVO_TIER_LEVELS))
const evoLevelCost = (lvl) => EVO_LEVEL_COST[Math.min(4, Math.floor(lvl / EVO_TIER_LEVELS))]
const evoTrainNeedsLevel = (lvl) => Math.min(100, (lvl + 1) * 3) // the Pokemon itself must keep up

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

function evoCards() {
  const s = evoState()
  s.cards ||= {}
  s.equipped ||= {}
  s.frags ||= {}
  s.fragSeen ||= {}
  s.coins ||= 0
  if (!s.tiers) { evoMigrateTiers(s); s.tiers = 1 }
  if (!s.autoEq && typeof evoGenOf === "function") { s.autoEq = 1; for (const c of Object.values(s.cards)) evoAutoEquip(c, s) } // once, for cards obtained before 7.8
  return s
}

// A new Draft or Market card is equipped (so the Cards screen shows it) when it is at least as good as the
// equipped card (GEN) and the player has not levelled the base card: never a silent downgrade, never lost work.
function evoAutoEquip(card, s = evoCards()) {
  const cur = s.cards[s.equipped[card.sp]] || null
  if (cur && cur.uid !== card.uid && (cur.train || 0) > 0) return false
  if (!cur && s.baseUp?.[card.sp]?.train) return false
  const eq = cur || evoBaseCard(card.sp)
  if (eq.uid === card.uid || evoGenOf(card.sp, evoCardIvs(card), card).gen < evoGenOf(card.sp, evoCardIvs(eq), eq).gen) return false
  s.equipped[card.sp] = card.uid
  return true
}

// Playstyle tier list: an ESTIMATE from the effect values (11/12), not measured in combat yet.
// S: large bonus, always on with the right Pokemon · A: on almost all the time · B: about half the time · C: rare conditions.
const EVO_PS_TIER = { technicien: "S", percuteur: "S", eclair: "A", rempart: "A", protecteur: "A", predateur: "B", adaptable: "B", amplificateur: "B", endurant: "B", opportuniste: "C", stratege: "C", controleur: "C", vengeur: "C" }

// Lot 4: old ranks and trainings become levels, old specialisations become stat groups. Nothing is lost.
function evoMigrateTiers(s) {
  for (const c of [...Object.values(s.cards), ...Object.values(s.baseUp || {})]) {
    if (c.ups) continue
    c.train = Math.min(EVO_TRAIN_MAX, Math.max(c.train || 0, ((c.rank || 1) - 1) * EVO_TIER_LEVELS))
    c.ups = (c.specs || []).map((x) => EVO_SPEC_GROUP[x]).filter(Boolean)
    delete c.rank; delete c.specs
  }
}

function evoHash(str) { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }

// Decision of 11/12: only Draft cards (they carry `src`) have Playstyles. Captured and older cards have none;
// the Playstyles older saves stored on their cards are kept in the save, just inactive.
function evoCardPs(card) { return card?.src && !/:C$/.test(card.src) ? card.ps || [] : [] } // Reserve C: none (feedback of 11/12)
function evoBaseCard(sp) { return { uid: "base:" + sp, sp, ed: "classic", train: 0, ups: [], ps: [], tilt: null, base: true } }

// Rolls a new card of an edition. Two copies of the same edition can differ (tilt, playstyle).
function evoRollCard(sp, ed, r = Math.random) {
  const e = evoEditions[ed]
  const pick = (arr) => arr[Math.floor(r() * arr.length)]
  const up = e.favour && r() < 0.5 ? e.favour : pick(EVO_STATS)
  const down = pick(EVO_STATS.filter((x) => x !== up))
  const ps = [] // captured and reward cards get no Playstyle (decision of 11/12)
  return { uid: Date.now().toString(36) + Math.floor(r() * 1e9).toString(36), sp, ed, train: 0, ups: [], ps, tilt: [up, down], at: Date.now() }
}

function evoAddCard(card) { evoCards().cards[card.uid] = card; return card }
function evoGetCard(uid) { if (uid?.startsWith("base:")) return evoEquippedCardIfBase(uid.slice(5)); return evoCards().cards[uid] } // base cards keep their progress (bug 15/12: they fell back to level 0)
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
  const b = (s.baseUp[card.sp] ||= { train: 0, ups: [] })
  return b
}
function evoCardsOf(sp) { return [evoEquippedCardIfBase(sp), ...Object.values(evoCards().cards).filter((c) => c.sp === sp)] }
function evoEquippedCardIfBase(sp) { const s = evoCards(); return s.baseUp?.[sp] ? Object.assign(evoBaseCard(sp), s.baseUp[sp]) : evoBaseCard(sp) }

// A Playstyle level is fixed on the card: progression never changes it (decision of 11/12).
function evoQuality(card, q) { return q }

// Card bonuses (validated 16/12, replace the old "+1 IV per point" that free IV training made useless):
// every level +0.5% to all stats, every stat point +3% to its group. Saved cards keep their levels and points,
// read with these rules, so nothing needs converting.
const EVO_LEVEL_BONUS = 0.005, EVO_POINT_BONUS = 0.03
const evoPointsIn = (card, stat) => (card.ups || []).filter((g) => EVO_GROUPS[g]?.includes(stat)).length
function evoCardBonus(card, stat) { return (1 + EVO_LEVEL_BONUS * (card.train || 0)) * (1 + EVO_POINT_BONUS * evoPointsIn(card, stat)) }
// Stat multiplier of a card (1 = neutral): edition tilt x bonuses. Shown to players as bars; used by combat and GEN.
function evoStatMult(card, stat) {
  let m = evoCardBonus(card, stat)
  if (card.tilt) {
    const t = evoEditions[card.ed].tilt
    if (card.tilt[0] === stat) m *= 1 + t[0]
    if (card.tilt[1] === stat) m *= 1 - t[1]
  }
  return m
}

// ---- combat ----
// An equipped Draft card fights with its own IVs (decision of 11/12); the Pokemon keeps its own.
// Training raises the Pokemon's IVs, and the Battle Factory has its own rules: both keep the Pokemon's.
function evoBattleIvs(p) {
  if (!p?.id || saved.currentArea === areas.training?.id || saved.currentArea === areas.frontierBattleFactory?.id) return p.ivs
  return evoCardIvs(evoEquippedCard(p.id)) || p.ivs
}
// The card's IVs: Draft cards have their own, others use the Pokemon's (null). Stat points are % bonuses now.
// 19/12 (tester): a card you own takes the better of its IV and the Pokemon's, stat by stat. Training a Pokemon to
// IV 6 made its free classic card beat its winter card. Previews (no uid in the collection) keep the card's own.
function evoCardIvs(card) {
  if (!card?.ivs) return null
  const own = card.uid && evoState().cards?.[card.uid] && pkmn[card.sp]?.ivs
  return own ? Object.fromEntries(Object.keys({ ...own, ...card.ivs }).map((k) => [k, Math.max(own[k] || 0, card.ivs[k] || 0)])) : card.ivs
}
function evoActiveCard() { const id = team[exploreActiveMember]?.pkmn?.id; return id ? evoEquippedCard(id) : null }
function evoHpRatio(id) { const p = pkmn[id]; return p?.playerHpMax ? p.playerHp / p.playerHpMax : 1 }

function evoCardMult(key, mv) {
  if (saved.currentArea === areas.frontierBattleFactory?.id) return 1
  const card = evoActiveCard()
  if (!card) return 1
  let m = 1
  if (key === "damageDealt") {
    if (mv?.split === "physical") m *= evoStatMult(card, "atk")
    if (mv?.split === "special") m *= evoStatMult(card, "satk")
  }
  if (key === "damageTaken") { // more defence or HP = proportionally less damage
    if (mv?.split === "physical") m /= evoStatMult(card, "def")
    if (mv?.split === "special") m /= evoStatMult(card, "sdef")
    m /= evoStatMult(card, "hp")
  }
  if (key === "speed") {
    m /= evoStatMult(card, "spe")
  }
  return m
}

// ---- economy ----
// One soft currency (15/12): the game's Bottle Caps. Rewards still counted in old coins (kills, events,
// transfers) fill a small bank that pays 1 cap per 100, so no source was lost or inflated.
function evoCaps() { return item.bottleCap.got || 0 }
function evoCoinsGain(n) {
  const s = evoCards()
  s.coins += n
  const caps = Math.floor(s.coins / EVO_COINS_PER_CAP)
  if (caps > 0) { s.coins -= caps * EVO_COINS_PER_CAP; evoGive("bottleCap", caps) }
}
// What a level really costs: caps, family fragments, and caps for the fragments that are missing.
function evoLevelPay(card) {
  const c = evoLevelCost(card.train), have = evoFamFrags(card.sp), miss = Math.max(0, c.frags - have)
  return { caps: c.coins + miss * EVO_CAPS_PER_FRAG, frags: c.frags - miss, miss }
}
// Once, after the save is loaded: Chill Coins, éclats and tickets become caps and cristaux; golden caps
// become 10 caps each (the rate Pokechill itself used in 3.0). Nothing is lost.
function evoMergeCurrencies() {
  const s = evoCards()
  if (!s.capsMerged) {
    s.capsMerged = 1
    if (s.coins > 0) { evoGive("bottleCap", Math.ceil(s.coins / EVO_COINS_PER_CAP)); s.coins = 0 }
    if (s.tickets > 0) { s.cristaux = (s.cristaux || 0) + s.tickets * EVO_ED.ticket; s.tickets = 0 }
    if (s.eclats > 0) { s.cristaux = (s.cristaux || 0) + s.eclats * 2; s.eclats = 0 }
  }
  if (item.goldenBottleCap.got > 0) { evoGive("bottleCap", item.goldenBottleCap.got * 10); item.goldenBottleCap.got = 0; item.goldenBottleCap.newItem = 0 }
}
// Silver caps only (decision 15/12): golden caps the game still hands out (arena, frontier, dungeons, weekly trial)
// become 10 silver caps as they come in, summary included; reward previews show silver caps.
function evoGoldToSilver() {
  const g = item.goldenBottleCap
  if (!(g.got > 0)) return
  item.bottleCap.got += g.got * 10
  item.bottleCap.newItem = (item.bottleCap.newItem || 0) + (g.newItem || 0) * 10
  g.got = 0; g.newItem = 0
}
setInterval(() => { try { evoGoldToSilver() } catch (e) {} }, 1000)
// "itemReward" amounts become silver ×10. A plain "reward" list gives ONE of each item, so a golden cap stays there
// and becomes 10 silver on receipt (evoGoldToSilver): swapping it for one silver cap divided the reward by 10 (fixed 15/12).
// The Battle Frontier rebuilds its rewards while playing (explore.js), so this runs again.
function evoGoldRewards() {
  for (const id in areas) {
    const a = areas[id]
    for (const k in a.itemReward || {}) if (a.itemReward[k].item === item.goldenBottleCap.id) Object.assign(a.itemReward[k], { item: item.bottleCap.id, amount: a.itemReward[k].amount * 10 })
  }
}
evoGoldRewards()
setInterval(() => { try { evoGoldRewards() } catch (e) {} }, 5000)
// Shop items priced in golden caps cost 10 times as many caps.
// (The golden-to-silver exchanges become pointless and are removed.)
for (const k in shop) if (shop[k].currency === item.goldenBottleCap.id) { if (shop[k].icon === item.bottleCap.id) delete shop[k]; else { shop[k].currency = item.bottleCap.id; shop[k].price *= 10 } }
item.goldenBottleCap.info = () => evoLang() === "fr" ? "Devient 10 Capsules d'Argent (une seule monnaie depuis la 7.9)." : "Turns into 10 Bottle Caps (one currency since 7.9)."
window.addEventListener("load", () => { evoMergeCurrencies(); setInterval(evoMergeCurrencies, 3000) })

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

// Fragments are kept per species but spent and shown for the whole evolution family (decision of 11/12).
let evoFamilyRoot = null
function evoFamily(sp) {
  if (!evoFamilyRoot) {
    const parent = {}
    for (const id in pkmn) { let ev; try { ev = pkmn[id].evolve?.() } catch { ev = null } for (const k in ev || {}) { const to = ev[k]?.pkmn?.id; if (to && to !== id && !parent[to]) parent[to] = id } }
    evoFamilyRoot = {}
    for (const id in pkmn) { let r = id, n = 0; while (parent[r] && n++ < 10) r = parent[r]; evoFamilyRoot[id] = r }
  }
  const root = evoFamilyRoot[sp] || sp
  return Object.keys(evoFamilyRoot).filter((id) => evoFamilyRoot[id] === root)
}
function evoFamFrags(sp) { const f = evoCards().frags; return evoFamily(sp).reduce((n, id) => n + (f[id] || 0), 0) }
function evoSpendFrags(sp, n) {
  const f = evoCards().frags
  for (const id of [sp, ...evoFamily(sp).filter((x) => x !== sp)]) { const k = Math.min(n, f[id] || 0); f[id] = (f[id] || 0) - k; n -= k; if (!n) break }
}

// 16/12: fighting with a Pokemon sometimes gives a fragment of its family: rare, and capped per day.
const EVO_BATTLE_FRAG = { chance: 1 / 40, perDay: 5 }
function evoBattleFrag(roll = Math.random()) {
  const sp = typeof team !== "undefined" && team[exploreActiveMember]?.pkmn?.id
  if (!sp || !pkmn[sp] || roll >= EVO_BATTLE_FRAG.chance) return false
  const s = evoCards(), day = new Date().toDateString()
  if (s.battleFrags?.day !== day) s.battleFrags = { day, n: 0 }
  if (s.battleFrags.n >= EVO_BATTLE_FRAG.perDay) return false
  s.battleFrags.n++
  s.frags[sp] = (s.frags[sp] || 0) + 1
  evoToast(`${evoSprite(sp)} <span>${t("frag.battle", { name: format(sp), n: s.battleFrags.n, max: EVO_BATTLE_FRAG.perDay })}</span>`, "gold")
  return true
}

// Reaching a tier (levels 6, 12... 30) asks for a stat group; a converted card may also owe picks.
const evoPendingUps = (card) => evoTier(card) - (card.ups?.length || 0)
const evoNeedsGroup = (card) => (card.train + 1) % EVO_TIER_LEVELS === 0
function evoCanTrain(card) {
  const lvl = card.train
  if (evoPendingUps(card) > 0) return "pick" // free picks owed by converted cards come first
  if (lvl >= EVO_TRAIN_MAX) return "max"
  if ((pkmn[card.sp].level || 1) < evoTrainNeedsLevel(lvl)) return "level"
  if (evoCaps() < evoLevelPay(card).caps) return "coins"
  return true
}
function evoTrain(card, group) {
  if (evoCanTrain(card) !== true) return false
  const tier = evoNeedsGroup(card) // read before the level changes: owned cards are mutated in place
  if (tier && !EVO_GROUPS[group]) return false
  const pay = evoLevelPay(card)
  item.bottleCap.got -= pay.caps
  evoSpendFrags(card.sp, pay.frags)
  const m = evoMutableCard(card)
  m.train = card.train + 1
  if (tier) m.ups = [...(card.ups || []), group]
  return true
}
function evoPickUp(card, group) {
  if (evoPendingUps(card) <= 0 || !EVO_GROUPS[group]) return false
  const m = evoMutableCard(card)
  m.ups = [...(card.ups || []), group]
  return true
}

// Training transfer (design validated 16/12): a card's training moves to another card, any Pokemon. The source
// goes back to level 0, the receiver loses its stat choices and picks them again. What moves is the VALUE of 80% of
// the source's levels (caps, fragments counted at EVO_CAPS_PER_FRAG), bought at the receiver's own prices: a fresh
// card gets 80% of the levels, a trained one fewer (its levels cost more), so it never beats training directly.
const EVO_TRANSFER = { keep: 0.8, capsPerLevel: 3 }
const evoLevelValue = (lvl) => { const c = evoLevelCost(lvl); return c.coins + c.frags * EVO_CAPS_PER_FRAG }
function evoCardValue(train) { let v = 0; for (let l = 0; l < train; l++) v += evoLevelValue(l); return v }
function evoTransferPlan(from, to) {
  if (!from || !to || from.uid === to.uid || !(from.train > 0)) return null
  const cap = Math.min(EVO_TRAIN_MAX, Math.floor((pkmn[to.sp]?.level || 1) / 3)) // the Pokemon must keep up (evoTrainNeedsLevel)
  let budget = evoCardValue(Math.floor(from.train * EVO_TRANSFER.keep)), lvl = to.train
  while (lvl < cap && budget >= evoLevelValue(lvl)) { budget -= evoLevelValue(lvl); lvl++ }
  const gain = lvl - to.train
  return { lvl, gain, caps: gain * EVO_TRANSFER.capsPerLevel, capped: lvl === cap && lvl < EVO_TRAIN_MAX && budget >= evoLevelValue(lvl) }
}
// Card evolution (validated 17/12): a card follows its Pokemon's evolution or Mega, to a form you already own.
// The SAME card changes form (IVs, level, points, Playstyles, origin kept): it is moved, never copied, so every card
// stays one unique Pokemon. No way back. The old form keeps its base card.
const EVO_CARD_EVOLVE = { caps: 100 }
// 23/12: forms the game's data does not list as evolutions (evolve()), so a card could not follow its Pokemon to them.
const EVO_CARD_FORMS = { mewtwo: ["megaMewtwoY"], groudon: ["groudonPrimal"], kyogre: ["kyogrePrimal"], rayquaza: ["megaRayquaza"],
  dialga: ["dialgaOrigin"], palkia: ["palkiaOrigin"], giratina: ["giratinaOrigin"], kyurem: ["kyuremBlack", "kyuremWhite"], zygarde50: ["zygarde100"], zygarde100: ["megaZygarde"],
  necrozma: ["necrozmaDuskMane", "necrozmaDawnWings", "ultraNecrozma"], necrozmaDuskMane: ["ultraNecrozma"], necrozmaDawnWings: ["ultraNecrozma"],
  zacian: ["zacianCrowned"], zamazenta: ["zamazentaCrowned"], eternatus: ["eternatusEternamax"], calyrex: ["calyrexIce", "calyrexShadow"],
  urshifuSingle: ["urshifuSingleGmax"], urshifuRapid: ["urshifuRapidGmax"], terapagos: ["terapagosStellar"], floette: ["megaFloette"], floetteEternal: ["megaFloette"],
  cosmoem: ["solgaleo", "lunala"], zygarde10: ["zygarde50"], magearna: ["megaMagearna"], lucario: ["megaLucarioZ"], absol: ["megaAbsolZ"], darkrai: ["megaDarkrai"], zeraora: ["megaZeraora"], melmetal: ["melmetalGmax"],
  tornadus: ["tornadusTherian"], thundurus: ["thundurusTherian"], landorus: ["landorusTherian"], enamorus: ["enamorusTherian"], hoopa: ["hoopaUnbound"], shaymin: ["shayminSky"],
  deoxys: ["deoxysAttack", "deoxysDefense", "deoxysSpeed"], keldeo: ["keldeoResolute"], meloetta: ["meloettaPirouette"] }
function evoCardEvoTargets(card) {
  if (!card || card.base) return []
  const out = [], seen = new Set([card.sp]), next = [card.sp]
  while (next.length) {
    const id = next.shift()
    let ev; try { ev = pkmn[id]?.evolve?.() } catch { ev = null }
    for (const to of [...Object.values(ev || {}).map((e) => e?.pkmn?.id), ...(EVO_CARD_FORMS[id] || [])]) if (to && pkmn[to] && !seen.has(to)) { seen.add(to); next.push(to); if (pkmn[to].caught > 0) out.push(to) }
  }
  return out
}
function evoCardEvolve(uid, to) {
  const s = evoCards(), card = s.cards[uid]
  if (!card || !evoCardEvoTargets(card).includes(to) || evoCaps() < EVO_CARD_EVOLVE.caps) return null
  item.bottleCap.got -= EVO_CARD_EVOLVE.caps
  if (s.equipped[card.sp] === uid) delete s.equipped[card.sp]
  card.sp = to
  s.equipped[to] = uid // evolved to be used: it takes the new form's slot (a card already there stays in the collection)
  return card
}
function evoTransferTrain(from, to) {
  const p = evoTransferPlan(from, to)
  if (!p || p.gain <= 0 || evoCaps() < p.caps) return null
  item.bottleCap.got -= p.caps
  Object.assign(evoMutableCard(from), { train: 0, ups: [] })
  Object.assign(evoMutableCard(to), { train: p.lvl, ups: [] })
  return p
}
// Cards with training to give, best first (base cards included).
function evoTrainedCards() {
  const s = evoCards(), base = Object.keys(s.baseUp || {}).filter((sp) => s.baseUp[sp].train > 0).map(evoEquippedCardIfBase)
  return [...base, ...Object.values(s.cards).filter((c) => c.train > 0)].sort((a, b) => b.train - a.train)
}

function evoEquip(card) { const s = evoCards(); if (card.base) delete s.equipped[card.sp]; else s.equipped[card.sp] = card.uid }
function evoIsEquipped(card) { const s = evoCards(); return card.base ? !s.cards[s.equipped[card.sp]] : s.equipped[card.sp] === card.uid }
function evoInTeam(sp) { return Object.values(saved.previewTeams || {}).some((t) => Object.values(t || {}).some((s) => s?.pkmn === sp)) }

// Transfer = turn spare copies into fragments and Bottle Caps. Base, locked and equipped cards are safe.
function evoCanTransfer(card) { return !!card && !card.base && !card.lock && !evoIsEquipped(card) }
function evoTransfer(uids) {
  const s = evoCards()
  let frags = 0, coins = 0
  for (const uid of uids) {
    const c = s.cards[uid]
    if (!evoCanTransfer(c)) continue
    const n = evoEditions[c.ed].transfer + 5 * evoTier(c)
    s.frags[c.sp] = (s.frags[c.sp] || 0) + n
    frags += n
    coins += 1 // 1 Bottle Cap per card (was 100 Chill Coins)
    delete s.cards[uid]
  }
  evoGive("bottleCap", coins)
  return { frags, coins }
}
