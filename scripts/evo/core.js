// ---- Pokechill Evo: shared state, i18n helper, toasts ----
// All Evo data lives in saved.evo (old saves simply do not have it: defaults below).

const EVO_LANG_KEY = "evo.lang"
function evoLang() { return localStorage.getItem(EVO_LANG_KEY) || "en" }

// t("key", {name: "Pikachu"}) -> text in the player's language, falling back to English.
function t(key, vars) {
  const s = (EVO_STRINGS[evoLang()] || {})[key] ?? EVO_STRINGS.en[key] ?? key
  return vars ? s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "") : s
}

function evoState() {
  // Fill missing fields in place: callers keep references to this object, so it must never be replaced.
  const e = (saved.evo ||= {})
  const d = { stats: {}, alphaDex: {}, journal: { done: {} }, roles: {}, weekly: { week: -1, count: 0, claimed: [] }, medals: 0 }
  for (const k in d) if (e[k] === undefined) e[k] = d[k]
  for (const k of ["kills", "alphas", "outbreak"]) e.stats[k] ||= 0
  return e
}

// Short, non-blocking message at the bottom of the screen. Skipped during offline catch-up.
function evoToast(html, kind = "", live = false) { // live: answers a click, shown even during catch-up
  if (!live && typeof afkSeconds !== "undefined" && afkSeconds > 0) return
  let host = document.getElementById("evo-toasts")
  if (!host) { host = document.createElement("div"); host.id = "evo-toasts"; document.body.appendChild(host) }
  const el = document.createElement("div")
  el.className = "evo-toast " + kind
  el.innerHTML = html
  host.appendChild(el)
  setTimeout(() => el.classList.add("out"), 3800)
  setTimeout(() => el.remove(), 4400)
}

// newItem feeds the end-of-fight summary: only counted during a fight, or gifts outside one (admin code, Market,
// Draft) showed up later as "+10001" at the end of the next fight (player feedback, 15/12; nothing was given twice).
function evoGive(id, n = 1) {
  if (!item[id]) return
  let over = 0
  for (let k = 0; k < n; k++) {
    const to = id !== "maxSoup" && evoItemFull(id) ? "bottleCap" : id // a Max Soup is cooked on purpose, for several Pokemon
    if (to !== id) over++
    item[to].got++
    if (saved.currentArea) item[to].newItem = (item[to].newItem || 0) + 1
  }
  if (over) evoToast(`<img class="evo-ico" src="img/items/bottleCap.png" alt=""><span>${t("item.full", { name: format(id), n: over, cap: format("bottleCap") })}</span>`)
}
// The game's own maximum, one rule for every reward (18/12): held items 20 (a Mega Stone 21 until its Pokemon is
// caught), evolution items 10. What comes on top becomes a Bottle Cap.
function evoItemFull(id) {
  const it = item[id]
  if (!it) return false
  if (it.max) return it.got >= it.max
  if (it.type === "held" || it.heldBonusPkmn) return it.got >= (it.heldBonusPkmn && pkmn[it.heldBonusPkmn()].caught === 0 ? 21 : 20)
  return !!it.evo && it.got >= 10
}

function evoSprite(id, h = 2) { return `<img class="sprite-trim" style="height:${h}rem;image-rendering:pixelated" src="img/pkmn/sprite/${id}.png">` }

// Every Pokemon gets a hidden ability (tester request 22/12). The official one when the game has it,
// else one that fits its first type. Runs again on load so Pokemon added by later scripts get one too.
const EVO_HA_OFFICIAL = {
  alolanDiglett: "sandForce", alolanDugtrio: "sandForce", galarianMrmime: "iceBody", mrRime: "iceBody", kleavor: "sharpness",
  delibird: "insomnia", phanpy: "sandVeil", donphan: "sandVeil", lugia: "multiscale", corphish: "adaptability", crawdaunt: "adaptability",
  anorith: "swiftSwim", armaldo: "swiftSwim", carnivine: "levitate", phione: "hydratation", manaphy: "hydratation",
  pansage: "overgrow", simisage: "overgrow", cottonee: "chlorophyll", whimsicott: "chlorophyll", karrablast: "noGuard",
  hisuianBraviary: "tintedLens", larvesta: "swarm", volcarona: "swarm", landorusTherian: "intimidate", keldeo: "justified", keldeoResolute: "justified",
  helioptile: "solarPower", heliolisk: "solarPower", pumpkaboo: "insomnia", gourgeist: "insomnia", yveltal: "darkAura",
  hisuianDecidueye: "scrappy", lycanrocDusk: "toughClaws", sandygast: "sandVeil", palossand: "sandVeil", pyukumuku: "unaware",
  dracozolt: "sandRush", fuecoco: "unaware", crocalor: "unaware", skeledirge: "unaware", lechonk: "thickFat", oinkologne: "thickFat",
  tandemaus: "ownTempo", maushold: "ownTempo", fidough: "aromaVeil", dachsbun: "aromaVeil", squawkabilly: "sheerForce", charcadet: "flameBody",
  veluza: "sharpness", dondozo: "unaware", megaMedicham: "hugePower", megaMewtwoY: "insomnia", kyogrePrimal: "drizzle", groudonPrimal: "drought",
}
const EVO_HA_BY_TYPE = {
  normal: "guts", fire: "flashPyro", water: "swiftSwim", grass: "flashHerba", electric: "flashElectro", ice: "slushRush", fighting: "justified",
  poison: "flashVenum", ground: "sandRush", flying: "reckless", psychic: "strategist", bug: "moltShed", rock: "sandyPelt", ghost: "blackPelt",
  dragon: "intimidate", dark: "moxie", steel: "hyperconductor", fairy: "faeRush",
}
function evoFillHiddenAbilities() {
  let n = 0
  for (const id in pkmn) {
    const p = pkmn[id]
    if (!p || typeof p !== "object" || p.hiddenAbility) continue
    const a = ability[EVO_HA_OFFICIAL[id] || EVO_HA_BY_TYPE[(p.type || [])[0]]]
    if (a) { p.hiddenAbility = a; n++ }
  }
  return n
}
evoFillHiddenAbilities()
window.addEventListener("load", evoFillHiddenAbilities)
