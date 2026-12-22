// ---- Pokechill Evo: Weekly Boss (15/12) ----
// Every week (Monday, UTC) one trainer waits in the Event tab: a strong team at level 100, often a battle
// condition (permanent weather or field, the game's own field effects), and sometimes a hidden 7th Pokemon
// sent after the six others with a line of its trainer. Beat it as fast as you can:
// - the first win of the week pays cristaux and Bottle Caps, more when your team is modest (low GEN);
// - your best time is kept, and a short result code can be shared so friends compare times (no server).
// Teams: the trainer's usual team, changed after player feedback. Sprites: the game's own; a generic trainer
// sprite stands in when the game has none (never made-up art). Missing forms (Eternamax) are left out.

const EVO_BOSS_LEVEL = 100
const EVO_BOSS_FIRST_WEEK = 2971 // week of 2026-12-14: the rotation starts with Santa Claus (winter)
const EVO_BOSS_REWARD = { cristaux: 200, caps: 20 }
const EVO_BOSS_GEN_REF = 38 // 16/12: GEN now counts the level (a level 70 team is ~85% of its max); a team of this average GEN gets ×1; ±20 GEN = ±1, between ×0.5 and ×2
const evoN = (fr, en) => ({ fr, en })
const EVO_BOSSES = [
  { id: "santa", name: evoN("Père Noël", "Santa Claus"), sprite: "aceTrainerSnowM", team: ["sawsbuckWinter", "avalugg", "ironBundle", "glastrier", "articuno", "regice"], field: "fierceHail", line: null },
  { id: "giovanni", name: evoN("Giovanni", "Giovanni"), sprite: "giovanni", team: ["persian", "nidoking", "nidoqueen", "rhyperior", "kangaskhan", "mewtwo"], hidden: "megaMewtwoY", line: evoN("La Team Rocket ne perd jamais deux fois. Mewtwo, montre-leur ta vraie puissance !", "Team Rocket never loses twice. Mewtwo, show them your true power!") },
  { id: "maxie", name: evoN("Max", "Maxie"), sprite: "maxie", team: ["mightyena", "crobat", "camerupt", "weezing", "torkoal", "groudon"], hidden: "groudonPrimal", field: "harshSun", line: evoN("La terre doit s'étendre ! Que le soleil ne se couche jamais !", "The land must grow! May the sun never set!") },
  { id: "archie", name: evoN("Arthur", "Archie"), sprite: "archie", team: ["mightyena", "crobat", "sharpedo", "muk", "walrein", "kyogre"], hidden: "kyogrePrimal", field: "heavyRain", line: evoN("Les océans reprennent toujours ce qui leur appartient !", "The seas always take back what is theirs!") },
  { id: "cyrus", name: evoN("Hélio", "Cyrus"), sprite: "cyrus", team: ["weavile", "crobat", "gyarados", "honchkrow", "houndoom", "palkia"], hidden: "palkiaOrigin", field: "trickField", line: evoN("L'espace lui-même se plie à ma volonté.", "Space itself bends to my will.") },
  { id: "ghetsis", name: evoN("Ghetis", "Ghetsis"), sprite: "ghetsis", team: ["cofagrigus", "seismitoad", "bisharp", "eelektross", "hydreigon", "kyurem"], hidden: "kyuremBlack", line: evoN("Tu crois avoir gagné ? Kyurem, fusionne et écrase-les !", "You think you have won? Kyurem, fuse and crush them!") },
  { id: "lysandre", name: evoN("Lysandre", "Lysandre"), sprite: "gentleman", team: ["mienshao", "honchkrow", "pyroar", "megaGyarados", "malamar", "zygarde50"], hidden: "megaZygarde", line: evoN("Un monde plus beau exige un ordre parfait. Zygarde !", "A more beautiful world needs perfect order. Zygarde!") },
  { id: "lusamine", name: evoN("Elsa-Mina", "Lusamine"), sprite: "lusamine2", team: ["clefable", "milotic", "bewear", "mismagius", "magearna", "necrozma"], hidden: "ultraNecrozma", line: evoN("Mes trésors brillent plus fort que tout. Contemple la lumière !", "My treasures shine brighter than anything. Behold the light!") },
  { id: "oak", name: evoN("Professeur Chen", "Professor Oak"), sprite: "oak", team: ["tauros", "exeggutor", "arcanine", "venusaur", "charizard", "blastoise"], line: null },
  { id: "royalMask", name: evoN("Masque Royal", "The Masked Royal"), sprite: "veteran", team: ["lycanrocMidday", "braviary", "magnezone", "snorlax", "alolanNinetales", "incineroar"], line: null },
  { id: "sada", name: evoN("Professeure Olim", "Professor Sada"), sprite: "scientist", team: ["greatTusk", "screamTail", "bruteBonnet", "flutterMane", "slitherWing", "roaringMoon"], hidden: "koraidon", field: "harshSun", line: evoN("Le passé a encore des crocs. Koraidon, à toi !", "The past still has fangs. Koraidon, your turn!") },
  { id: "turo", name: evoN("Professeur Turum", "Professor Turo"), sprite: "scientist", team: ["ironMoth", "ironBundle", "ironHands", "ironJugulis", "ironThorns", "ironValiant"], hidden: "miraidon", field: "electricField", line: evoN("Le futur est déjà là. Miraidon, protocole final.", "The future is already here. Miraidon, final protocol.") },
  { id: "red", name: evoN("Red", "Red"), sprite: "veteran", team: ["pikachu", "espeon", "snorlax", "venusaur", "charizard", "blastoise"], line: null },
  { id: "blue", name: evoN("Blue", "Blue"), sprite: "blue", team: ["pidgeot", "alakazam", "rhydon", "gyarados", "exeggutor", "arcanine"], line: null },
  { id: "lance", name: evoN("Peter", "Lance"), sprite: "lance", team: ["gyarados", "aerodactyl", "charizard", "kingdra", "salamence", "dragonite"], hidden: "megaDragonite", line: evoN("Un vrai Maître Dragon garde toujours une écaille en réserve.", "A true Dragon Master always keeps one more scale.") },
  { id: "steven", name: evoN("Pierre Rochard", "Steven Stone"), sprite: "steven", team: ["skarmory", "aggron", "claydol", "armaldo", "metagross", "dialga"], hidden: "dialgaOrigin", line: evoN("Le temps lui-même est une pierre rare. Dialga !", "Time itself is a rare stone. Dialga!") },
  { id: "cynthia", name: evoN("Cynthia", "Cynthia"), sprite: "cynthia", team: ["spiritomb", "roserade", "togekiss", "lucario", "milotic", "garchomp"], hidden: "megaGarchomp", line: evoN("Tu m'as poussée jusqu'ici. Alors voici mon dernier atout.", "You pushed me this far. So here is my last card.") },
  { id: "iris", name: evoN("Iris", "Iris"), sprite: "iris", team: ["hydreigon", "druddigon", "aggron", "lapras", "archeops", "haxorus"], line: null },
  { id: "alain", name: evoN("Alain", "Alain"), sprite: "veteran", team: ["weavile", "metagross", "bisharp", "tyranitar", "chesnaught", "charizard"], hidden: "megaCharizardX", line: evoN("Dracaufeu, on va plus loin. Méga-évolution !", "Charizard, we go further. Mega Evolve!") },
  { id: "diantha", name: evoN("Dianthéa", "Diantha"), sprite: "diantha", team: ["hawlucha", "tyrantrum", "aurorus", "goodra", "trevenant", "xerneas"], hidden: "megaGardevoir", line: evoN("Le rideau tombe… pour mieux se relever. Gardevoir !", "The curtain falls… only to rise again. Gardevoir!") },
  { id: "leon", name: evoN("Tarak", "Leon"), sprite: "leon", team: ["aegislash", "dragapult", "haxorus", "seismitoad", "rhyperior", "charizard"], hidden: "charizardGmax", line: evoN("Le Champion invaincu ne s'arrête jamais ! Dracaufeu, Gigamax !", "The unbeaten Champion never stops! Charizard, Gigantamax!") },
  { id: "lacey", name: evoN("Alisma", "Lacey"), sprite: "lacey", team: ["hydrapple", "kingambit", "dragonite", "ursalunaBloodmoon", "incineroar", "terapagos"], hidden: "terapagosStellar", line: evoN("Tout le monde sur la piste ! Terapagos, brille de toutes tes facettes !", "Everyone on the floor! Terapagos, shine with every facet!") },
  { id: "kieran", name: evoN("Kassis", "Kieran"), sprite: "kieran", team: ["sinistcha", "ludicolo", "alakazam", "kingambit", "ursalunaBloodmoon", "ogerponTeal"], hidden: "ogerponHearthflame", line: evoN("Cette fois, je ne perdrai pas. Ogerpon, mets ton masque !", "This time I won't lose. Ogerpon, put on your mask!") },
  { id: "volo", name: evoN("Percupio", "Volo"), sprite: "gentleman", team: ["spiritomb", "hisuianArcanine", "lucario", "togekiss", "garchomp", "giratina"], hidden: "giratinaOrigin", field: "reverseField", line: evoN("Le monde distordu s'ouvre enfin. Giratina, montre-toi !", "The distorted world opens at last. Giratina, come forth!") },
  { id: "hop", name: evoN("Nabil", "Hop"), sprite: "youngster", team: ["dubwool", "corviknight", "snorlax", "inteleon", "zacian", "zamazenta"], hidden: "corviknightGmax", line: evoN("Mon frère m'a appris à ne jamais lâcher. Gigamax !", "My brother taught me to never give up. Gigantamax!") },
  { id: "ashGalar", name: evoN("Sacha", "Ash"), sprite: "ash", team: ["dragonite", "sirfetchd", "dracovish", "megaLucario", "gengarGmax", "pikachuGmax"], hidden: "pikachuAsh", line: evoN("On a parcouru le monde ensemble. Pikachu, c'est le moment !", "We travelled the world together. Pikachu, it's time!") },
  { id: "skyMaster", name: evoN("Maître du ciel", "Sky Master"), sprite: "veteran", team: ["salamence", "noivern", "tyranitar", "altaria", "goodra", "rayquaza"], hidden: "megaRayquaza", field: "deltaStream", line: evoN("Le ciel m'appartient. Rayquaza, Méga-évolution !", "The sky is mine. Rayquaza, Mega Evolve!") },
  { id: "ashPrime", name: evoN("Sacha (ses meilleurs)", "Ash (all-time best)"), sprite: "ash", team: ["charizard", "sceptile", "infernape", "megaLucario", "greninjaAsh", "pikachuAsh"], hidden: "pikachuGmax", line: evoN("Tous mes amis sont là. On ne lâche rien !", "All my friends are here. We never give up!") },
  { id: "tobias", name: evoN("Tobias", "Tobias"), sprite: "veteran", team: ["darkrai", "latios"], line: null },
  { id: "goh", name: evoN("Goh", "Goh"), sprite: "schoolKid", team: ["inteleon", "cinderace", "scizor", "suicune", "regieleki", "eternatus"], line: null },
  { id: "worldChampion", name: evoN("Champion de tournoi", "Tournament Champion"), sprite: "veteran", team: ["incineroar", "kingambit", "hisuianSneasler", "rillaboom", "megaFloette", "charizard"], hidden: "megaCharizardY", line: evoN("Le tournoi n'est fini qu'au dernier tour.", "The tournament is only over on the last turn.") },
  { id: "stormTrainer", name: evoN("Dresseur de l'orage", "Storm Trainer"), sprite: "aceTrainerSnowM", team: ["pelipper", "hisuianSneasler", "sinistcha", "basculegionM", "archaludon", "swampert"], hidden: "megaSwampert", field: "heavyRain", line: evoN("Sous la pluie, personne ne m'arrête.", "In the rain, nobody stops me.") },
  { id: "seasonedHiker", name: evoN("Randonneur aguerri", "Seasoned Hiker"), sprite: "hiker", team: ["golem", "reuniclus", "aerodactyl", "bruxish", "venusaur", "eeveeGmax"], hidden: "megaVenusaur", line: evoN("Tu pensais avoir tout vu ? Florizarre, Méga-évolution !", "You thought you had seen it all? Venusaur, Mega Evolve!") },
  { id: "medium", name: evoN("Médium", "Medium"), sprite: "psychic", team: ["hypno", "cofagrigus", "kabutops", "xatu", "escavalier", "drifblim"], line: null },
  { id: "scientist", name: evoN("Scientifique", "Scientist"), sprite: "scientist", team: ["polteageist", "unownA", "porygonZ", "galarianWeezing", "corviknight"], hidden: "corviknightGmax", line: evoN("Calcul terminé. Corvaillus, Gigamax.", "Computation done. Corviknight, Gigantamax.") },
  { id: "karateMaster", name: evoN("Maître karatéka", "Karate Master"), sprite: "blackBelt", team: ["oricorioPomPom", "machamp", "floatzel", "throh", "crobat", "medicham"], hidden: "megaMedicham", line: evoN("Respire… et frappe. Charmina, Méga-évolution !", "Breathe… and strike. Medicham, Mega Evolve!") },
  { id: "foreman", name: evoN("Chef de chantier", "Site Foreman"), sprite: "worker", team: ["magnezone", "minior", "sableye", "rotomHeat", "volcanion", "snorlax"], hidden: "snorlaxGmax", line: evoN("Ronflex s'est réveillé. Et il a faim.", "Snorlax woke up. And he is hungry.") },
  { id: "artist", name: evoN("Artiste", "Artist"), sprite: "artist", team: ["smeargle", "grafaiai", "claydol", "trevenant"], line: null },
  { id: "gentleman", name: evoN("Gentleman", "Gentleman"), sprite: "gentleman", team: ["gholdengo", "palafin", "klefki", "braviary", "empoleon", "pyroar"], hidden: "megaPyroar", line: evoN("Un peu de tenue, je vous prie. Némélios, Méga-évolution !", "A little decorum, please. Pyroar, Mega Evolve!") },
]

function evoBossOfWeek(week = evoWeekIndex()) { const n = EVO_BOSSES.length; return EVO_BOSSES[(((week - EVO_BOSS_FIRST_WEEK) % n) + n) % n] }
function evoBossName(b) { return b.name[evoLang()] || b.name.en }
function evoBossState() {
  const s = evoState(), week = evoWeekIndex()
  if (s.boss?.week !== week) s.boss = { week, id: evoBossOfWeek(week).id, won: 0, best: null, tries: 0, board: [] }
  return s.boss
}

// Reward multiplier: modest teams earn more (feedback of 15/12). GEN of each fighter's equipped card.
function evoBossTeamIds() { const cur = saved.previewTeams?.[saved.currentPreviewTeam] || {}; return [1, 2, 3, 4, 5, 6].map((i) => cur["slot" + i]?.pkmn).filter((sp) => pkmn[sp]?.bst) }
function evoBossTeamGen(ids = evoBossTeamIds()) { return ids.length ? Math.round(ids.reduce((a, id) => a + evoGenNow(id, evoCardIvs(evoEquippedCard(id)), evoEquippedCard(id)), 0) / ids.length) : 0 } // GEN now, level included (16/12)
function evoBossMult(gen) { return Math.round(Math.min(2, Math.max(0.5, 1 + (EVO_BOSS_GEN_REF - gen) / 20)) * 100) / 100 }

function evoBossBattle() {
  const b = evoBossOfWeek(), st = evoBossState()
  const area = evoSocArea("evoBoss", evoBossName(b), b.sprite)
  evoSocFill(area, b.team.filter((sp) => pkmn[sp]).map((sp) => ({ sp, lvl: EVO_BOSS_LEVEL, mv: [] })))
  area.fieldEffect = b.field && field[b.field] ? [field[b.field].id] : undefined
  area.evoHidden = b.hidden && pkmn[b.hidden] ? b.hidden : null
  st.tries++
  evoSocStart("evoBoss", { kind: "boss", week: st.week, id: b.id })
  return true
}
// Called by the engine when the six are down (explore.js): the hidden 7th comes in, once.
function evoBossNextPhase(area) {
  if (area?.id !== "evoBoss" || !area.evoHidden) return false
  const sp = area.evoHidden, b = evoBossOfWeek()
  area.evoHidden = null
  evoSocFill(area, [{ sp, lvl: EVO_BOSS_LEVEL, mv: [] }])
  if (b.line) evoBossBanner(evoBossName(b), b.line[evoLang()] || b.line.en, sp)
  return true
}
// 23/12 (tester: "a window with Mega Mewtwo appears against Giovanni"): the 7th Pokemon's line was a box in the
// middle of the fight, over the battle on a tablet. It is now a toast, like the game's other fight messages.
function evoBossBanner(who, line, sp) {
  evoToast(`${evoSprite(sp)}<span><b>${evoEsc(who)}</b> « ${evoEsc(line)} »</span>`, "gold", true)
}
// The clock starts with the fight (checked twice a second) and stops on the win.
// Ash's Pikachu is rank S in Ash's boss fights only (player feedback, 15/12); everywhere else it keeps the game's stats.
// The engine reads one shared object per species, so the boost is put on while the fight runs and taken off as
// soon as the player is out of it (win, loss, retreat). Not saved: the stats come from the dictionary on load.
const EVO_BOSS_BOOST = { pikachuAsh: { hp: 3, atk: 3, def: 3, satk: 4, sdef: 2, spe: 5 } } // sum 20 = rank S
let evoBossBoosted = null
function evoBossBoost(on) {
  if (on && !evoBossBoosted) {
    const b = evoBossOfWeek(), sps = [...b.team, b.hidden].filter((sp) => EVO_BOSS_BOOST[sp] && pkmn[sp])
    if (!sps.length) return
    evoBossBoosted = Object.fromEntries(sps.map((sp) => [sp, { ...pkmn[sp].bst }]))
    for (const sp of sps) Object.assign(pkmn[sp].bst, EVO_BOSS_BOOST[sp])
  } else if (!on && evoBossBoosted) {
    for (const sp in evoBossBoosted) Object.assign(pkmn[sp].bst, evoBossBoosted[sp])
    evoBossBoosted = null
  }
}
setInterval(() => {
  const r = evoState?.().socRun
  if (r?.kind === "boss" && !r.start && saved.currentArea === "evoBoss") r.start = Date.now()
  evoBossBoost(saved.currentArea === "evoBoss")
  evoBossClock(r?.kind === "boss" && r.start && saved.currentArea === "evoBoss" ? Date.now() - r.start : null)
}, 500)
// The running clock, shown during the fight (feedback 15/12).
function evoBossClock(ms) {
  let el = document.getElementById("evo-boss-clock")
  if (ms == null) { el?.remove(); return }
  if (!el) { el = document.createElement("div"); el.id = "evo-boss-clock"; (document.getElementById("explore-header") || document.body).appendChild(el) } // in the fight header, never over the game's own elements
  const best = evoBossState().best
  el.innerHTML = `⏱ ${evoBossTime(ms)}${best ? ` <small>${t("boss.best", { time: evoBossTime(best.ms) })}</small>` : ""}`
}

function evoBossWin(run) {
  const st = evoBossState()
  if (run.week !== st.week) return
  const ids = ceBattleTeamIds(), ms = Date.now() - (run.start || Date.now()), gen = evoBossTeamGen(ids) || evoBossTeamGen(), m = evoBossMult(gen)
  const first = !st.won
  st.won++
  if (run.start && (!st.best || ms < st.best.ms)) { // no clock, no time: never a 0:00 record
    st.best = { ms, gen, at: Date.now(), team: ids }
    if (typeof evoOnPostTime === "function") evoOnPostTime(st.week, ms, ids) // online ranking (online.js), signed-in players who said yes
  }
  if (first) {
    const cr = Math.round(EVO_BOSS_REWARD.cristaux * m), caps = Math.round(EVO_BOSS_REWARD.caps * m)
    evoCristauxGain(cr); evoGive("bottleCap", caps)
    st.reward = { cr, caps, m }
    evoToast(`<span>${t("boss.firstWin", { cr, caps, m: m.toLocaleString(evoLang()) })}</span>`, "gold", true)
  } else if (run.start) evoToast(`<span>${t("boss.time", { time: evoBossTime(ms) })}</span>`, "gold", true)
}
function evoBossTime(ms) { const s = ms / 1000; return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}` }

// ---- friends' times without a server: a result code, pasted by hand ----
// BOSS-<week>-<tenths of a second>-<GEN>-<name>-<check>. The check only catches typos, not cheating.
function evoBossCode() {
  const st = evoBossState()
  if (!st.best) return ""
  const name = (evoProfile().name || "?").replace(/[^A-Za-z0-9À-ÿ]/g, "").slice(0, 12) || "Dresseur"
  const body = `${st.week}-${Math.round(st.best.ms / 100)}-${st.best.gen}-${name}`
  return `BOSS-${body}-${(evoHash(body) % 1296).toString(36).toUpperCase().padStart(2, "0")}`
}
function evoBossReadCode(code) {
  const m = String(code || "").trim().match(/^BOSS-(\d+)-(\d+)-(\d+)-([A-Za-z0-9À-ÿ]{1,12})-([0-9A-Z]{2})$/i)
  if (!m) return null
  const body = `${m[1]}-${m[2]}-${m[3]}-${m[4]}`
  if ((evoHash(body) % 1296).toString(36).toUpperCase().padStart(2, "0") !== m[5].toUpperCase()) return null
  return { week: +m[1], ms: +m[2] * 100, gen: +m[3], name: m[4] }
}
function evoBossAddCode(code) {
  const r = evoBossReadCode(code), st = evoBossState()
  if (!r) return "bad"
  if (r.week !== st.week) return "week"
  st.board = st.board.filter((x) => x.name !== r.name)
  st.board.push(r)
  saveGame()
  return "ok"
}

// Results: wins come through evoSocWin (edraft.js evoOnTrainerWin), defeats through social.js's leaveCombat wrapper.
{
  const base = evoSocResult
  evoSocResult = function (area, won) {
    const run = evoState().socRun
    if (area?.id === "evoBoss" && run?.kind === "boss") { evoState().socRun = null; if (won) evoBossWin(run); if (typeof evoDailyProgress === "function") evoDailyProgress("bossTries"); saveGame(); return }
    return base(area, won)
  }
}
window.addEventListener("load", () => { if (saved?.lastAreaJoined === "evoBoss") saved.lastAreaJoined = undefined })

// ---- Event tab section ----
function evoBossHtml() {
  const b = evoBossOfWeek(), st = evoBossState(), gen = evoBossTeamGen(), m = evoBossMult(gen)
  const ends = (evoWeekIndex() + 1) * EVO_WEEK_MS + EVO_WEEK_OFFSET
  const me = st.best ? [{ name: evoProfile().name || t("boss.me"), ms: st.best.ms, gen: st.best.gen, me: true }] : []
  const board = [...me, ...st.board].sort((a, c) => a.ms - c.ms)
  const f = b.field && field[b.field] ? `<div class="evo-hint">${t("boss.field")} <b>${t("boss.f." + b.field)}</b></div>` : ""
  return `<div class="evo-boss">
    <div class="evo-boss-head"><img class="evo-boss-trainer" src="img/trainers/${b.sprite}.png" alt=""><div>
      <h3>${t("boss.title")} — ${evoEsc(evoBossName(b))}</h3>
      <div class="evo-hint">${t("boss.rule", { lvl: EVO_BOSS_LEVEL })} · ${t("weekly.ends", { time: evoEdLeft(ends - Date.now()) })}</div>${evoGenChip(evoGenReco(EVO_BOSS_LEVEL))}${f}</div></div>
    <div class="evo-boss-team">${b.team.filter((sp) => pkmn[sp]).map(evoVsTile).join("")}${b.hidden ? `<span class="evo-boss-hidden" title="${t("boss.hidden")}">?</span>` : ""}</div>
    <div class="evo-hint">${st.won ? t("boss.done", { cr: st.reward?.cr || 0, caps: st.reward?.caps || 0 }) : t("boss.reward", { cr: Math.round(EVO_BOSS_REWARD.cristaux * m), caps: Math.round(EVO_BOSS_REWARD.caps * m), gen, m: m.toLocaleString(evoLang()) })}</div>
    <div class="evo-row"><div class="evo-btn big" onclick="evoBossBattle()">${t("boss.fight")}</div>${st.best ? `<span class="evo-boss-best">${t("boss.best", { time: evoBossTime(st.best.ms) })}</span>` : ""}</div>
    ${typeof evoOnBoardHtml === "function" ? evoOnBoardHtml() : ""}
  </div>`
}

// A boss's team as in the VS team preview (feedback 15/12): game tiles; a click opens its sheet (the game's
// own handler only answers a right click / long press, on the same data-pkmn).
function evoVsTile(sp) { return `<div class="area-preview evo-vs-tile" data-pkmn="${sp}" onclick="event.stopPropagation(); tooltipData('pkmn', '${sp}')" title="${format(sp)}"><img class="sprite-trim" src="img/pkmn/sprite/${sp}.png" alt=""></div>` }

// The 4 Z-A Megas of the shop (Barbaracle, Hawlucha, Pyroar, Falinks) are won in the ★★ rifts now (player feedback, 15/12).
// Hidden, not deleted, so saves that hold their stock still load.
for (const k of ["shopbarbaracite", "shophawluchanite", "shoppyroarite", "shopfalinksite"]) if (typeof shop === "object" && shop[k]) shop[k].condition = () => false

// Weekly Trial results (weekly.js, 17/12): same path as the boss.
{
  const base = evoSocResult
  evoSocResult = function (area, won) {
    const run = evoState().socRun
    if (area?.id === "evoTrial" && run?.kind === "trial") { evoState().socRun = null; if (won) evoTrialWin(run); saveGame(); return }
    return base(area, won)
  }
}
