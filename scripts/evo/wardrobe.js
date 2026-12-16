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

// Feedback 16/12 ("cosmetics should show in battle"): the game saved an accessory only after it was dragged, so one
// picked and left where it appeared was never worn (not in battle, not on the card). Picking it now wears it at once,
// where the editor shows it (centred); dragging still moves it.
document.getElementById("decor-list")?.addEventListener("click", function evoWear() {
  if (!currentDecor || !pkmn[currentDecorPokemon]) return // the "remove" row already took it off
  const pic = (evoWear.pics ||= {})[currentDecor]
  if (!pic) { const im = new Image(); im.onload = () => { evoWear.pics[currentDecor] = im; evoWear() }; im.src = `img/decor/${currentDecor}.png`; return } // centre it once its pixels are known
  let x = parseFloat(decorElement.style.left) || 0, y = parseFloat(decorElement.style.top) || 0
  if (!x && !y) { // never placed (the editor computed its start while hidden): centre it on the sprite
    const was = pkmn[currentDecorPokemon].decor
    x = was ? +was.x : (spriteBox.offsetWidth - (decorElement.offsetWidth || 96)) / 2
    y = was ? +was.y : (spriteBox.offsetHeight - (decorElement.offsetHeight || 96)) / 2
    const p = was ? null : evoDecorPixels(pic)
    if (p) { x -= ((p.L + p.R + 1) / 2 - p.W / 2) * 2; y -= ((p.T + p.B + 1) / 2 - p.H / 2) * 2 } // centre what is drawn, not the file (shown at x2)
    decorElement.style.left = x + "px"; decorElement.style.top = y + "px"
  }
  pkmn[currentDecorPokemon].decor = { decor: currentDecor, x, y }
  const ed = document.getElementById("pkmn-edit-decor")
  if (ed) { ed.src = `img/decor/${currentDecor}.png`; ed.style = `position: absolute; left: ${pkmn[currentDecorPokemon].decor.x}px; top: ${pkmn[currentDecorPokemon].decor.y}px; pointer-events: none;`; ed.style.visibility = "visible" }
  if (saved.currentArea == undefined) updatePreviewTeam()
  saveGame()
})

// Team screen: a small round badge on the card shows the accessory being worn.
// The pixels actually drawn in an accessory file (a 96x96 canvas, mostly empty): { L, T, R, B, W, H, src canvas }.
function evoDecorPixels(img) {
  const W = img.naturalWidth, H = img.naturalHeight, src = document.createElement("canvas")
  src.width = W; src.height = H
  const g = src.getContext("2d"); g.drawImage(img, 0, 0)
  const px = g.getImageData(0, 0, W, H).data
  let L = W, T = H, R = -1, B = -1
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3]) { if (x < L) L = x; if (x > R) R = x; if (y < T) T = y; B = y }
  return R < 0 ? null : { L, T, R, B, W, H, src }
}
function evoDecorIcon(img) { // the badge shows the accessory cropped to its pixels
  if (img.dataset.done) return
  img.dataset.done = 1
  const p = evoDecorPixels(img)
  if (!p) return
  const { L, T, src } = p, w = p.R - L + 1, h = p.B - T + 1, s = Math.max(w, h), c = document.createElement("canvas")
  c.width = c.height = s
  c.getContext("2d").drawImage(src, L, T, w, h, (s - w) / 2, (s - h) / 2, w, h)
  img.src = c.toDataURL()
}
{
  const base = evoTeamCards
  evoTeamCards = function () {
    const r = base.apply(this, arguments)
    for (const box of document.querySelectorAll("#team-preview .explore-sprite.evo-has-card[data-pkmn-editor]")) {
      const d = pkmn[box.dataset.pkmnEditor]?.decor?.decor, card = box.querySelector(".evo-teamcard")
      if (d && card) card.insertAdjacentHTML("beforeend", `<span class="evo-team-decor" title="${format(d)}"><img src="img/decor/${d}.png" alt="" onload="evoDecorIcon(this)"></span>`)
    }
    return r
  }
}
