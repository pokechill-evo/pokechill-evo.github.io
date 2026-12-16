// ---- Pokechill Evo: Alphas & Outbreaks ----
// Problem: a wild area is the same loop forever; nothing ever surprises the player.
// Alphas: any wild/dungeon spawn has a small chance to be an Alpha: bigger, glowing, 4x HP.
//   Beating one always brings back one of the area's rare items, and the Alpha itself joins
//   the team at the end of the trip with boosted IVs (the existing "trainer reward" path,
//   which also has the better encounter shiny odds). Available from the very first area.
// Outbreaks: every 12h (UTC) one open wild area has an outbreak of one of its uncommon species:
//   it appears much more often and each one defeated may join you. Shown in the area list.
// Hooks in explore.js: evoPickSpawn / evoAfterSpawn (setWildPkmn), evoOnWildFaint (faint).

const EVO_ALPHA_CHANCE = 1 / 40
const EVO_OUTBREAK_SHARE = 0.35
const EVO_OUTBREAK_JOIN = 1 / 20
let evoWild = { alpha: false, outbreak: false, id: null }

function evoEligibleArea(id = saved.currentArea) {
  const a = areas[id]
  return !!a && (a.type === "wild" || a.type === "dungeon") && !!a.spawns && !a.trainer && !a.encounter
}

function evoOutbreak(now = Date.now()) {
  const half = Math.floor(now / 43200000)
  const pool = Object.values(areas)
    .filter((a) => a.type === "wild" && a.rotation == rotationWildCurrent && a.spawns?.uncommon?.length)
    .sort((a, b) => (a.id < b.id ? -1 : 1))
  if (!pool.length) return null
  const r = mulberry32(half * 7919 + 17)
  const area = pool[Math.floor(r() * pool.length)]
  const species = area.spawns.uncommon[Math.floor(r() * area.spawns.uncommon.length)].id
  return { area: area.id, species, ends: (half + 1) * 43200000 }
}

function evoPickSpawn(id) {
  evoWild = { alpha: false, outbreak: false, id }
  if (!evoEligibleArea()) return id
  const ob = evoOutbreak()
  if (ob && ob.area === saved.currentArea && rng(EVO_OUTBREAK_SHARE)) { id = ob.species; evoWild.outbreak = true }
  if (rng(EVO_ALPHA_CHANCE)) evoWild.alpha = true
  evoWild.id = id
  return id
}

function evoAfterSpawn(id, hp) {
  const sprite = document.getElementById("explore-wild-sprite")
  sprite.classList.remove("evo-alpha")
  if (evoWild.id !== id || !evoEligibleArea()) { evoWild = { alpha: false, outbreak: false, id: null }; return hp }
  const name = document.getElementById("explore-wild-name")
  if (evoWild.outbreak) name.innerHTML = `<span class="evo-tag evo-tag-outbreak" title="${t("outbreak.title")}">✺</span> ` + name.innerHTML
  if (evoWild.alpha) {
    sprite.classList.add("evo-alpha")
    name.innerHTML = `<span class="evo-tag evo-tag-alpha" title="${t("alpha.title")}">α</span> ` + name.innerHTML
    evoToast(`${evoSprite(id)} <span>${t("alpha.appear", { name: format(id) })}</span>`, "alpha")
    return hp * 4
  }
  return hp
}

function evoOnWildFaint() {
  if (!evoEligibleArea()) return
  const s = evoState()
  s.stats.kills++
  const id = saved.currentPkmn
  evoCoinsGain(1 + Math.floor(wildLevel / 25))
  evoCristauxZoneWin()
  evoWeeklyKill()
  evoEventKill(id)
  evoBattleFrag()
  if (evoWild.id !== id) return
  if (evoWild.alpha) {
    s.stats.alphas++
    s.alphaDex[id] = true
    pkmn[id].newPokemon = true
    evoEventProgress("alphas", 1)
    if (rng(1 / 4)) evoGiveCard(id, "alpha")
    const rare = areas[saved.currentArea].drops?.rare
    let loot = ""
    if (rare?.length) { const it = arrayPick(rare).id; evoGive(it); loot = ` <img src="img/items/${it}.png" style="height:1.6rem">` }
    if (typeof updateItemsGot === "function") updateItemsGot()
    evoToast(`${evoSprite(id)} <span>${t("alpha.beaten", { name: format(id) })}</span>${loot}`, "alpha")
  }
  if (evoWild.outbreak) {
    s.stats.outbreak++
    if (rng(EVO_OUTBREAK_JOIN)) { pkmn[id].newPokemon = true; evoToast(`${evoSprite(id)} <span>${t("outbreak.join", { name: format(id) })}</span>`) }
  }
}

// Outbreak banner + badge on the matching area ticket.
function evoShowOutbreak() {
  const ob = evoOutbreak()
  if (!ob) return
  const header = document.getElementById("explore-menu-header")
  if (header && !document.querySelector("#explore-menu .evo-outbreak")) { // below the header, not inside: it overflowed onto the tabs on phones
    header.insertAdjacentHTML("afterend", `<div class="evo-outbreak">${evoSprite(ob.species, 1.6)}<span>${t("outbreak.banner", { name: format(ob.species), area: format(ob.area) })}</span></div>`)
  }
  for (const ticket of document.querySelectorAll("#explore-listing .explore-ticket")) {
    if (ticket.dataset.evoOb) continue
    if (ticket.textContent.includes(format(ob.area))) {
      ticket.dataset.evoOb = "1"
      ticket.querySelector(".explore-ticket-left")?.insertAdjacentHTML("beforeend", `<span class="evo-ticket-badge">✺ ${t("outbreak.short", { name: format(ob.species) })}</span>`)
    }
  }
}
{
  const original = window.setWildAreas
  window.setWildAreas = function (...a) { const r = original.apply(this, a); evoShowOutbreak(); return r }
}
