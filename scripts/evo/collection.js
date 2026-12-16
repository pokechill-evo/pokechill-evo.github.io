// ---- Pokechill Evo: every Pokemon shown as its card (feedback of 15/12) ----
// The Pokedex, the team picker and the team screen show each Pokemon's equipped card instead of a bare sprite.
// A click still opens the original Pokemon sheet (moves, stats, ability...), which now also holds the card:
// its level, its progression and a button to its card sheet. The separate Cards menu is gone: one collection.
// Display only: the original functions run first, unchanged, and keep their click handlers.

// Cards are drawn only when they scroll into view: a late save lists 1000+ Pokemon.
const evoDexObserver = typeof IntersectionObserver === "function" ? new IntersectionObserver((list) => {
  for (const e of list) if (e.isIntersecting) { evoDexDraw(e.target); evoDexObserver.unobserve(e.target) }
}, { rootMargin: "300px" }) : null

function evoDexDraw(div) {
  const id = div.dataset.pkmnEditor
  if (!pkmn[id] || div.dataset.evoCard) return
  div.dataset.evoCard = "1"
  const lvl = div.querySelector("span")?.outerHTML || ""
  div.innerHTML = `${lvl}${evoCardHtml(evoEquippedCard(id), { small: true })}`
}

function evoDexCards() {
  for (const div of document.querySelectorAll("#pokedex-list > div[data-pkmn-editor]")) {
    const id = div.dataset.pkmnEditor
    if (!(pkmn[id]?.caught > 0)) continue
    div.classList.add("evo-dexcell")
    if (evoDexObserver) evoDexObserver.observe(div)
    else evoDexDraw(div)
  }
}
const evoOrigUpdatePokedex = updatePokedex
updatePokedex = function () { const r = evoOrigUpdatePokedex.apply(this, arguments); evoDexCards(); return r }

// Team screen: the card sits in the sprite box (the original sprite stays in the page, hidden, for other code).
function evoTeamCards() {
  for (const box of document.querySelectorAll("#team-preview .explore-sprite[data-pkmn-editor]")) {
    const id = box.dataset.pkmnEditor
    if (!pkmn[id]) continue
    box.querySelector(".evo-teamcard")?.remove()
    box.classList.add("evo-has-card")
    box.insertAdjacentHTML("beforeend", `<div class="evo-teamcard">${evoCardHtml(evoEquippedCard(id), { small: true })}</div>`)
  }
}
const evoOrigUpdatePreviewTeam = updatePreviewTeam
updatePreviewTeam = function () { const r = evoOrigUpdatePreviewTeam.apply(this, arguments); evoTeamCards(); return r }

// Pokemon sheet: the card in place of the sprite, its progression under the types.
function evoEditorCard(id) {
  const host = document.getElementById("pkmn-editor-side-content")
  if (!host || !pkmn[id]) return
  document.getElementById("evo-editor-card")?.remove()
  document.getElementById("evo-editor-cardface")?.remove()
  const card = evoEquippedCard(id), n = evoCardsOf(id).length
  // the card takes the sprite's place (feedback 15/12: card + sprite looked odd); the sprite stays in the page, hidden
  host.classList.add("evo-editor-has-card")
  host.querySelector(".sprite-box")?.insertAdjacentHTML("beforeend", `<div id="evo-editor-cardface">${evoCardHtml(card, { small: true, click: `evoEditorOpenCard('${id}')` })}</div>`)
  // 16/12: one dark panel in three parts (progression, Playstyles, accessory) instead of loose lines on the bricks.
  const tier = evoTier(card), ps = evoCardPs(card), d = pkmn[id].decor?.decor
  const ticks = Array.from({ length: 4 }, (_, k) => `<i style="left:${((k + 1) * 6 / EVO_TRAIN_MAX) * 100}%"></i>`).join("")
  host.insertAdjacentHTML("beforeend", `<div id="evo-editor-card" class="evo-sheet">
    <div class="evo-sheet-sec"><div class="evo-sheet-head"><span>${t("card.level")}</span><b class="evo-sheet-pill">${card.train}/${EVO_TRAIN_MAX}</b></div>
      <div class="evo-sheet-bar"><span style="width:${(card.train / EVO_TRAIN_MAX) * 100}%"></span>${ticks}</div>
      <div class="evo-sheet-meta"><span>${t("prog.all", { pct: "+" + Math.round(EVO_LEVEL_BONUS * card.train * 1000) / 10 + " %" })}</span><span>${evoTierName(tier)}</span><span>${t("res.frags", { n: evoFamFrags(id) })}</span><span>${t("card.copies", { n })}</span></div></div>
    <div class="evo-sheet-sec"><div class="evo-sheet-head"><span>${t("card.psTitle")}</span>${ps.length ? `<b class="evo-sheet-pill">${ps.length}</b>` : ""}</div>
      ${ps.length ? `<div class="evo-editor-ps">${ps.map((x) => evoPsBadge(x, card)).join("")}</div>` : `<div class="evo-sheet-empty">${t("card.psNone")}</div>`}</div>
    <div class="evo-sheet-sec evo-sheet-decor" onclick="openDecor()" title="${t("wd.slotHint")}"><span class="evo-sheet-dot">${d ? `<img src="img/decor/${d}.png" alt="" onload="evoDecorIcon(this)">` : "+"}</span>
      <div><span class="evo-sheet-label">${t("wd.slot")}</span><b>${d ? format(d) : t("wd.none")}</b></div><em>${t("wd.change")} ›</em></div>
    <div class="evo-btn big" onclick="evoEditorOpenCard('${id}')">${t("card.open")}</div></div>`)
}
function evoEditorOpenCard(id) { closePkmnEditor(); evoOpenPanel("cards"); evoShowDetail(id) }
const evoOrigTooltipData = tooltipData
tooltipData = function (category, data) { const r = evoOrigTooltipData.apply(this, arguments); if (category === "pkmnEditor") evoEditorCard(data); return r }

// The Pokedex replaces the Cards menu; managing spare copies stays one tap away from it.
function evoDexManageButton() {
  const at = document.getElementById("pokedex-total")
  if (!at || document.getElementById("evo-dex-manage")) return
  at.insertAdjacentHTML("afterend", `<div id="evo-dex-manage" class="evo-btn" onclick="evoCardsView.select=true; evoCardsView.detail=null; evoCardsView.chosen.clear(); evoOpenPanel('cards')">${t("cards.manage")}</div>`)
}
evoDexManageButton()

// Right click / long press on a team card opens the Pokemon sheet, as on the original sprite (feedback 15/12):
// the original handler only looks one element up, and the card sits deeper than that.
document.addEventListener("contextmenu", (e) => {
  const box = e.target.closest?.("#team-preview .explore-sprite.evo-has-card[data-pkmn-editor]")
  if (!box || e.target === box || e.target.dataset?.item !== undefined || e.target.parentElement === box && e.target.dataset?.pkmnEditor) return
  tooltipData("pkmnEditor", box.dataset.pkmnEditor)
})

// ---- the game's Pokemon box: sort by card GEN, filter by role (feedback 15/12) ----
let evoBoxCache = {}
function evoBoxCard(sp) { return (evoBoxCache[sp] ||= (() => { const c = evoEquippedCard(sp), own = evoCardIvs(c); return { gen: evoGenNow(sp, own, c), prof: evoProfileOf(sp, own) } })()) }
function evoBoxGen(sp) { try { return evoBoxCard(sp).gen } catch (e) { return 0 } }
function evoBoxRoleOk(sp) { const v = document.getElementById("pokedex-filter-evorole")?.value; if (!v || v === "all") return true; try { return evoBoxCard(sp).prof === v } catch (e) { return true } }
function evoBoxControls() {
  const sort = document.getElementById("pokedex-sort-filter"), div = document.getElementById("pokedex-filter-division")
  if (sort && !sort.querySelector('option[value="evoGen"]')) sort.querySelector('option[value="default"]')?.insertAdjacentHTML("afterend", `<option value="evoGen">GEN</option>`)
  if (div && !document.getElementById("pokedex-filter-evorole")) {
    div.insertAdjacentHTML("afterend", `<select id="pokedex-filter-evorole"></select>`)
    document.getElementById("pokedex-filter-evorole").addEventListener("change", () => updatePokedex())
  }
  const r = document.getElementById("pokedex-filter-evorole")
  if (r && !r.options.length) r.innerHTML = `<option value="all">${t("box.role")}</option>` + ["atk", "satk", "tank", "spe", "flex"].map((p) => `<option value="${p}">${t("prof." + p + ".long")}</option>`).join("")
}
{
  const base = updatePokedex
  updatePokedex = function () { evoBoxCache = {}; try { evoBoxControls() } catch (e) {} return base.apply(this, arguments) }
  if (typeof resetPokedexFilters === "function") { const reset = resetPokedexFilters; resetPokedexFilters = function () { const r = reset.apply(this, arguments); const el = document.getElementById("pokedex-filter-evorole"); if (el) el.value = "all"; return r } }
}
