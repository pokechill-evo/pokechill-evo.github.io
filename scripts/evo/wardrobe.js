// ---- Pokechill Evo: accessories wardrobe (feedback 16/12) ----
// The game's decor items (hats, glasses, balloons... like the Pokemon Contest accessories) were invisible in Evo:
// they sit on the sprite, which the cards hide. Now:
// - an accessory is drawn on the Pokemon's card, wherever the card shows (box, team, sheet);
// - one accessory obtained = a wardrobe piece any Pokemon can wear (no more "use it on one Pokemon");
// - a Wardrobe panel shows the whole collection and where pieces come from.
// No new save data: the wardrobe is what the bag holds plus what was already put on a Pokemon.
const EVO_DECOR_ALL = Object.keys(item).filter((k) => item[k].type === "decor")
function evoWardrobe() {
  const own = new Set(EVO_DECOR_ALL.filter((k) => item[k].got > 0))
  for (const k in pkmn) for (const d of pkmn[k].decorOwned || []) own.add(d)
  return EVO_DECOR_ALL.filter((k) => own.has(k))
}
const evoWardrobeHas = (k) => evoWardrobe().includes(k)

// The decor editor lists the whole wardrobe for the Pokemon being dressed.
{
  const base = openDecor
  openDecor = function () {
    const p = pkmn[currentEditedPkmn], keep = p.decorOwned
    p.decorOwned = evoWardrobe()
    try { return base.apply(this, arguments) } finally { p.decorOwned = keep }
  }
}
// Accessories are no longer "used" on one Pokemon from the bag.
for (const k of EVO_DECOR_ALL) { item[k].itemToUse = false; item[k].info = () => t("wd.itemInfo") }
// The shop's accessory rotation hides pieces already in the wardrobe.
for (let i = 1; i <= 6; i++) if (shop["shopDecor" + i]) { const s = shop["shopDecor" + i], c = s.condition; s.condition = () => !evoWardrobeHas(s.icon) && (!c || c()) }

function evoWardrobeOpen() {
  const own = new Set(evoWardrobe()), rar = (k) => item[k].rarity || "special"
  const order = { special: 0, rare: 1, common: 2 }
  const list = [...EVO_DECOR_ALL].sort((a, b) => (own.has(b) - own.has(a)) || order[rar(a)] - order[rar(b)])
  evoPop(`<h3>${t("wd.title")}</h3>
    <p>${t("wd.intro", { n: own.size, of: EVO_DECOR_ALL.length })}</p>
    <div class="evo-wd-bar"><span style="width:${(100 * own.size) / EVO_DECOR_ALL.length}%"></span></div>
    <div class="evo-wd-grid">${list.map((k) => `<div class="evo-wd-cell r-${rar(k)} ${own.has(k) ? "own" : ""}" title="${format(k)}">
      <img src="img/decor/${k}.png" alt=""><small>${own.has(k) ? format(k) : "?"}</small></div>`).join("")}</div>
    <div class="evo-hint">${t("wd.how")}</div>`, "evo-wd-pop")
}

// Wardrobe buttons: in the shop's accessory category and in the decor editor.
{
  const base = updateItemShop
  updateItemShop = function () {
    const r = base.apply(this, arguments)
    if (shopCategory === "decor" && !document.getElementById("evo-wd-btn")) document.getElementById("shop-listing")?.insertAdjacentHTML("afterbegin", `<div id="evo-wd-btn" class="evo-btn" onclick="evoWardrobeOpen()">${t("wd.btn", { n: evoWardrobe().length, of: EVO_DECOR_ALL.length })}</div>`)
    return r
  }
}
document.querySelector("#decor-menu .decor-buttons")?.insertAdjacentHTML("beforeend", `<div onclick="evoWardrobeOpen()">${t("wd.title")}</div>`)
