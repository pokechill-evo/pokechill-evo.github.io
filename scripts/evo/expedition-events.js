// ---- Pokechill Evo: Expedition Events ----
// Expeditions were a timer and a loot roll. Now half of the returning squads met something on
// the way and the player decides what they did. The squad's types decide whether a bold choice
// pays off, so who you send matters, and the safe choice is always a fair reward.

const EVO_EVENT_CHANCE = 0.5
const evoExpeditionEvents = {
  cave: { helps: ["rock", "ground", "steel"], bold: (area) => evoAreaItems(area, "rare", 2), safe: () => [["rareCandy", 1]], fail: () => [["bottleCap", 1]] },
  injured: { helps: ["fairy", "normal", "water", "grass", "psychic"], bold: (area) => evoBefriend(area), safe: () => [["rareCandy", 1]], fail: () => [["rareCandy", 1]] },
  storm: { helps: ["electric", "flying", "water"], bold: (area) => evoAreaItems(area, "rare", 3), safe: () => [["rareCandy", 2]], fail: () => [] },
  ruins: { helps: ["psychic", "ghost", "dragon"], bold: () => [["goldenBottleCap", 1]], safe: (area) => evoAreaItems(area, "uncommon", 2), fail: () => [["bottleCap", 1]] },
}

function evoAreaItems(area, tier, n) {
  const list = areas[area]?.drops?.[tier] || areas[area]?.drops?.rare || []
  const out = {}
  for (let i = 0; i < n && list.length; i++) { const id = arrayPick(list).id; out[id] = (out[id] || 0) + 1 }
  return Object.entries(out)
}

function evoBefriend(area) {
  const list = areas[area]?.spawns?.common || areas[area]?.spawns?.uncommon || []
  if (!list.length) return [["rareCandy", 2]]
  const id = arrayPick(list).id
  if (pkmn[id].caught === 0) givePkmn(pkmn[id], 1)
  else pkmn[id].caught++
  return [["pkmn:" + id, 1]]
}

function evoRollExpeditionEvent(run) {
  if (!rng(EVO_EVENT_CHANCE)) return
  const keys = Object.keys(evoExpeditionEvents)
  evoState().pendingEvent = { key: arrayPick(keys), area: run.area, members: run.members }
}

function evoResolveEvent(bold) {
  const s = evoState()
  const ev = s.pendingEvent
  if (!ev) return
  s.pendingEvent = null
  const def = evoExpeditionEvents[ev.key]
  const helped = ev.members.some((m) => pkmn[m].type.some((tp) => def.helps.includes(tp)))
  const result = bold ? (helped ? def.bold(ev.area) : def.fail(ev.area)) : def.safe(ev.area)
  const outcome = bold ? (helped ? "win" : "lose") : "rest"
  const loot = result.map(([id, n]) => {
    if (id.startsWith("pkmn:")) { const p = id.slice(5); return `${evoSprite(p)} ${t("event.joined", { name: format(p) })}` }
    evoGive(id, n)
    return `<img src="img/items/${id}.png" style="height:2rem"> ${format(id)} x${n}`
  })
  document.getElementById("tooltipTitle").innerHTML = t(`event.${ev.key}`)
  document.getElementById("tooltipMid").innerHTML = `${expeditionSprites(ev.members)}<br>${t(`event.${ev.key}.${outcome}`)}<br>${loot.join("<br>") || t("event.nothing")}`
  document.getElementById("tooltipBottom").style.display = "none"
  openTooltip()
  if (document.getElementById("explore-menu-header")?.textContent.includes(t("exp.title"))) setExpeditionAreas()
}

function evoEventHtml() {
  const ev = evoState().pendingEvent
  if (!ev) return ""
  const def = evoExpeditionEvents[ev.key]
  return `<div class="evo-event"><strong>${t(`event.${ev.key}`)}</strong><span>${t(`event.${ev.key}.desc`)}</span>
    <span class="evo-small">${t("event.hint", { types: def.helps.map(format).join(", ") })}</span>
    <div class="evo-choices"><div id="prevent-tooltip-exit" onclick="evoResolveEvent(true)">${t(`event.${ev.key}.bold`)}</div><div id="prevent-tooltip-exit" onclick="evoResolveEvent(false)">${t(`event.${ev.key}.safe`)}</div></div></div>`
}

{
  const claim = window.claimExpedition
  window.claimExpedition = function (slot) {
    const run = expeditionState().runs[slot]
    const loot = claim.apply(this, arguments)
    if (run) { evoRollExpeditionEvent(run); evoEventProgress("expeditions", 1) }
    return loot
  }
  const open = window.openExpeditionTooltip
  window.openExpeditionTooltip = function (...a) {
    const r = open.apply(this, a)
    const html = evoEventHtml()
    if (html) document.getElementById("tooltipMid").insertAdjacentHTML("beforeend", html)
    return r
  }
  const list = window.setExpeditionAreas
  window.setExpeditionAreas = function (...a) {
    const r = list.apply(this, a)
    if (evoState().pendingEvent) {
      document.getElementById("explore-listing").insertAdjacentHTML("afterbegin", `<div class="explore-ticket evo-event-ticket" onclick="evoOpenEvent()"><div class="explore-ticket-left" style="padding:0.5rem"><span style="font-size:1.2rem">✦ ${t(`event.${evoState().pendingEvent.key}`)}</span><span><strong style="background:#B18451">${t("event.waiting")}</strong></span></div></div>`)
    }
    return r
  }
}

function evoOpenEvent() {
  document.getElementById("tooltipTop").style.display = "none"
  document.getElementById("tooltipTitle").style.display = "flex"
  document.getElementById("tooltipMid").style.display = "block"
  document.getElementById("tooltipBottom").style.display = "none"
  document.getElementById("tooltipTitle").innerHTML = t("exp.title")
  document.getElementById("tooltipMid").innerHTML = evoEventHtml()
  openTooltip()
}
