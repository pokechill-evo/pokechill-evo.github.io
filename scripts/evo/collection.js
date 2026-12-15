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

// Pokemon sheet: the card and its progression, under the sprite.
function evoEditorCard(id) {
  const host = document.getElementById("pkmn-editor-side-content")
  if (!host || !pkmn[id]) return
  document.getElementById("evo-editor-card")?.remove()
  const card = evoEquippedCard(id), n = evoCardsOf(id).length
  host.insertAdjacentHTML("beforeend", `<div id="evo-editor-card">
    ${evoCardHtml(card, { small: true, click: `evoEditorOpenCard('${id}')` })}
    <div class="evo-editor-prog"><b>${t("card.level")} ${card.train}/${EVO_TRAIN_MAX}</b><div class="evo-bar"><span style="width:${(card.train / EVO_TRAIN_MAX) * 100}%"></span></div>
    <small>${t("res.frags", { n: evoFamFrags(id) })} · ${t("card.copies", { n })}</small></div>
    <div class="evo-btn" onclick="evoEditorOpenCard('${id}')">${t("card.open")}</div></div>`)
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
