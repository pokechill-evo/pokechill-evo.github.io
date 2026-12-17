// ---- Community Edition 6.0: Expeditions ----
// Problem: only the 6 Pokémon of the active team matter; the hundreds in the box only fill the
// Pokédex. Rare held-item drops (3% per kill) only come from areas in today's rotation.
// Feature: three daily destinations (any wild area, in rotation or not). Send a squad of three
// Pokémon that are NOT in the selected team; they come back after real time (offline too) with
// that area's rare items. Squads must include the destination's type and, for long trips, high
// levels: raising more Pokémon now has a purpose. A squad of three different types brings more.
// Balance: at most 3 trips per day, ~26 rare items/day at most (≈ 1-2 h of active farming), but
// for types the rotation does not offer today. Away Pokémon cannot fight until they return.
// Data lives in saved.ceExpeditions (saved whole by save.js; ignored by the original game).

const EXPEDITION_UNLOCK_SPECIES = 25
const expeditionSlots = {
  1: { hours: 1, minLevel: 1, rolls: 2 },
  2: { hours: 4, minLevel: 30, rolls: 5 },
  3: { hours: 9, minLevel: 70, rolls: 9 }, // Evo 7.11: was 3/8/15 (≈26 rare items a day, too much too fast)
}

function expeditionState() {
  saved.ceExpeditions ??= { day: undefined, runs: {}, claimed: {}, total: 0 }
  const st = saved.ceExpeditions
  const today = Math.floor(Date.now() / 86400000)
  if (st.day !== today) { st.day = today; st.claimed = {} } // a running trip is kept until claimed
  return st
}

function expeditionsUnlocked() {
  if (saved.evo?.admin) return true // admin code (scripts/evo/admin.js)
  let n = 0
  for (const i in pkmn) if (pkmn[i].caught > 0) n++
  return n >= EXPEDITION_UNLOCK_SPECIES
}

// Most common type among the area's wild spawns
function expeditionAreaType(areaId) {
  const count = {}
  for (const tier in areas[areaId].spawns) for (const p of [].concat(areas[areaId].spawns[tier] || [])) {
    if (p?.type) count[p.type[0]] = (count[p.type[0]] || 0) + 1
  }
  return Object.keys(count).sort((a, b) => count[b] - count[a])[0]
}

// Same destinations for everyone on a given day (like the rest of the rotations)
function expeditionDestinations(day) {
  const pool = Object.keys(areas).filter((a) => areas[a].type === "wild" && !areas[a].evoZone && Array.isArray(areas[a].drops?.rare) && areas[a].drops.rare.length && areas[a].spawns && areas[a].background)
  const rand = mulberry32(day * 7919 + 17)
  const picked = []
  while (picked.length < 3 && picked.length < pool.length) {
    const a = pool[Math.floor(rand() * pool.length)]
    if (!picked.includes(a)) picked.push(a)
  }
  const out = {}
  picked.forEach((a, n) => out[n + 1] = { area: a, type: expeditionAreaType(a), ...expeditionSlots[n + 1] })
  return out
}

function expeditionAwayMembers(exceptSlot) {
  const away = new Set()
  const st = expeditionState()
  for (const s in st.runs) if (s != exceptSlot && st.runs[s]) st.runs[s].members.forEach((m) => away.add(m))
  return away
}

// Pokemon still travelling (trip not ended yet) -> the time they come back. Evo 18/12.
function expeditionStillAway(now = Date.now()) {
  const away = {}, st = expeditionState()
  for (const s in st.runs) { const r = st.runs[s]; if (r && !(r.end <= now)) r.members.forEach((m) => { away[m] = r.end }) }
  return away
}

function expeditionSelectedTeamIds() {
  const t = saved.previewTeams?.[saved.currentPreviewTeam] || {}
  return Object.values(t).map((s) => s?.pkmn).filter(Boolean)
}

function expeditionEligible(dest, slot) {
  const away = expeditionAwayMembers(slot)
  const inTeam = new Set(expeditionSelectedTeamIds())
  return Object.keys(pkmn).filter((i) => pkmn[i].caught > 0 && !pkmn[i].hidden && pkmn[i].level >= dest.minLevel && !away.has(i) && !inTeam.has(i))
}

// Recommended squad: best-levelled Pokémon of the destination type, then two of other types.
// "shuffle" picks randomly among eligible Pokémon instead (to rotate who goes).
function expeditionSquad(dest, slot, shuffle) {
  let pool = expeditionEligible(dest, slot)
  if (shuffle) pool = pool.sort(() => Math.random() - 0.5)
  else pool = pool.sort((a, b) => pkmn[b].level - pkmn[a].level)
  const lead = pool.find((i) => pkmn[i].type.includes(dest.type))
  if (!lead) return null
  const squad = [lead]
  const types = new Set([pkmn[lead].type[0]])
  for (const i of pool) { if (squad.length < 3 && !squad.includes(i) && !types.has(pkmn[i].type[0])) { squad.push(i); types.add(pkmn[i].type[0]) } }
  for (const i of pool) { if (squad.length < 3 && !squad.includes(i)) squad.push(i) }
  return squad.length === 3 ? squad : null
}

function expeditionRolls(run) {
  const distinct = new Set(run.members.map((m) => pkmn[m].type[0])).size
  return Math.round(run.rolls * (distinct === 3 ? 1.25 : 1))
}

function sendExpedition(slot, squad) {
  const st = expeditionState()
  const dest = expeditionDestinations(st.day)[slot]
  if (!dest || st.runs[slot] || st.claimed[slot] || !expeditionSquadOk(dest, slot, squad)) return false
  const now = Date.now()
  st.runs[slot] = { area: dest.area, members: squad.slice(), start: now, end: now + dest.hours * 3600000, rolls: dest.rolls }
  saveGame()
  return true
}

// Returns {item id: amount} or null when the trip is not finished
function claimExpedition(slot) {
  const st = expeditionState()
  const run = st.runs[slot]
  if (!run || Date.now() < run.end) return null
  const pool = areas[run.area]?.drops?.rare || []
  const loot = {}
  for (let n = 0; n < expeditionRolls(run) && pool.length; n++) {
    const it = arrayPick(pool)
    if (!it?.id || !item[it.id]) continue
    const id = item[it.id].type === "held" && item[it.id].got >= 20 && !item[it.id].heldBonusPkmn ? "bottleCap" : it.id // same cap as zone drops
    item[id].got++
    loot[id] = (loot[id] || 0) + 1
  }
  st.runs[slot] = undefined
  st.claimed[slot] = true
  st.total++
  saveGame()
  return loot
}

function expeditionTimeLeft(run) {
  return returnHMS(Math.max(0, (run.end - Date.now()) / 1000)).replace(/^0h /, "")
}

function expeditionSprites(members) {
  return members.map((m) => `<img class="sprite-trim" style="height:2.1rem" src="img/pkmn/sprite/${m}.png">`).join("")
}

function setExpeditionAreas() {
  const st = expeditionState()
  document.getElementById("event-banner").style.display = "none"
  document.getElementById("event-banner-category").style.display = "none"
  document.getElementById("explore-listing").innerHTML = ""
  document.getElementById("explore-menu-header").innerHTML = `
    <div style="display:flex; gap:0.2rem"><span>${expeditionIcon} ${t("exp.title")}</span></div>
    <div class="rotation-timer"><strong>${expeditionIcon} ${t("exp.newIn")}</strong><div class="time-counter-expedition">${returnHMS((86400000 - Date.now() % 86400000) / 1000)}</div></div>`
  document.getElementById("explore-menu-header").style.backgroundImage = "url(img/bg/forest.png)"
  setExpeditionSelector()
  if (typeof t === "function") document.getElementById("explore-listing").insertAdjacentHTML("beforeend", `<div class="exp-how" title="${t("exp.how")}">${["exp.r.trips", "exp.r.out", "exp.r.offline", "exp.r.mix"].map((k) => `<span>${t(k)}</span>`).join("")}</div>`) // 16/12: rules as chips, the full text on hover

  const dests = expeditionDestinations(st.day)
  const unlocked = expeditionsUnlocked()
  for (const slot in expeditionSlots) {
    const run = st.runs[slot]
    const dest = dests[slot] || (run ? { ...expeditionSlots[slot], type: "normal" } : null) // Evo slot 4 exists only during an event
    if (!dest) continue
    const area = run ? run.area : dest.area
    const div = document.createElement("div")
    div.className = "explore-ticket"
    let status = `<span class="exp-chips"><b>⏱ ${dest.hours} h</b><b style="background:${returnTypeColor(dest.type)}">${format(dest.type)}</b>${dest.minLevel > 1 ? `<b>${t("exp.lv", { lvl: dest.minLevel })}</b>` : ""}<b>🎁 ${t("exp.items", { n: dest.rolls })}</b></span>`
    if (run && Date.now() < run.end) status = `<strong style="background:#B18451">${t("exp.returns", { time: expeditionTimeLeft(run) })}</strong>`
    else if (run) status = `<strong style="background:#4f9bd1">${t("exp.back")}</strong>`
    else if (st.claimed[slot]) status = `<strong style="background:#7a7a7a">${t("exp.explored")}</strong>`
    const lock = unlocked ? "" : `<span class="ticket-unlock"><span>${t("exp.unlock", { n: EXPEDITION_UNLOCK_SPECIES })}</span></span>`
    div.innerHTML = `${lock}
      <span class="hitbox"></span>
      <div style="width: 100%;">
        <span class="explore-ticket-left">
          <span class="ticket-flair">#${slot}</span>
          <span style="font-size:1.2rem">${format(area)}</span>
          <span>${status}<span></span></span>
        </span>
      </div>
      <div style="width: 8rem;" class="explore-ticket-right">
        <span class="explore-ticket-bg" style="background-image: url(img/bg/${areas[area].background}.png);"></span>
        ${run ? `<span style="z-index:10; display:flex">${expeditionSprites(run.members)}</span>` : `<img class="explore-ticket-sprite" style="z-index: 10; scale: 2; image-rendering:pixelated; filter:drop-shadow(rgba(0,0,0,0.4) 2px 2px)" src="img/items/${areas[area].drops.rare[0].id}.png">`}
      </div>`
    if (unlocked) div.addEventListener("click", () => openExpeditionTooltip(Number(slot)))
    document.getElementById("explore-listing").appendChild(div)
  }
}

function openExpeditionTooltip(slot, shuffle) {
  const st = expeditionState()
  const run = st.runs[slot]
  const dest = expeditionDestinations(st.day)[slot]
  document.getElementById("tooltipTop").style.display = "none"
  document.getElementById("tooltipTitle").style.display = "flex"
  document.getElementById("tooltipBottom").style.display = "flex"
  document.getElementById("tooltipMid").style.display = "block"

  if (run && Date.now() >= run.end) {
    const loot = claimExpedition(slot)
    document.getElementById("tooltipTitle").innerHTML = t("exp.complete")
    document.getElementById("tooltipMid").innerHTML = `${expeditionSprites(run.members)}<br>${t("exp.cameBack", { area: format(run.area) })}<br>` +
      Object.keys(loot).map((i) => `<img src="img/items/${i}.png" style="height:2rem"> ${format(i)} x${loot[i]}`).join("<br>")
    document.getElementById("tooltipBottom").innerHTML = ``
    document.getElementById("tooltipBottom").style.display = "none"
    openTooltip(); setExpeditionAreas(); return
  }
  if (run) {
    document.getElementById("tooltipTitle").innerHTML = format(run.area)
    document.getElementById("tooltipMid").innerHTML = `${expeditionSprites(run.members)}<br>${t("exp.away", { time: expeditionTimeLeft(run) })}`
    document.getElementById("tooltipBottom").style.display = "none"
    openTooltip(); return
  }
  if (st.claimed[slot]) {
    document.getElementById("tooltipTitle").innerHTML = format(dest.area)
    document.getElementById("tooltipMid").innerHTML = t("exp.already")
    document.getElementById("tooltipBottom").style.display = "none"
    openTooltip(); return
  }

  expeditionPrepare(slot, expeditionSquad(dest, slot, shuffle) || [])
}

// ---- choosing the squad (11/12): the game suggests one, the player can replace each member ----
// The tooltip stays closable (click outside, Escape): nothing in it uses the "prevent-tooltip-exit" id.
let expeditionPick = null // { slot, squad, member, filter, onlyType } while the tooltip is open

// Same rules as the suggestion: three different eligible Pokémon, one of the destination type.
function expeditionSquadOk(dest, slot, squad) {
  const ok = new Set(expeditionEligible(dest, slot))
  return Array.isArray(squad) && squad.length === 3 && new Set(squad).size === 3 && squad.every((m) => ok.has(m)) && squad.some((m) => pkmn[m].type.includes(dest.type))
}

// What the trip can bring back: the area's rare drops, chance per roll, expected amount.
function expeditionRewardsHtml(dest, squad) {
  const pool = areas[dest.area].drops.rare
  const count = {}
  for (const it of pool) if (it?.id && item[it.id]) count[it.id] = (count[it.id] || 0) + 1
  const diverse = squad.length === 3 && new Set(squad.map((m) => pkmn[m].type[0])).size === 3
  const rolls = Math.round(dest.rolls * (diverse ? 1.25 : 1))
  return `<div class="exp-rewards"><div class="exp-rewards-head">${t("exp.rewards")} · ${t("exp.rolls", { n: rolls })}${diverse ? ` <span class="exp-bonus">×1.25</span>` : ""}</div>
    <div class="exp-reward-list">${Object.keys(count).sort((a, b) => count[b] - count[a]).map((id) => `<span class="exp-reward"><img src="img/items/${id}.png" alt=""><span>${format(id)}<small>${t("exp.chance", { p: Math.round(count[id] / pool.length * 100), n: +(rolls * count[id] / pool.length).toFixed(1) })}</small></span></span>`).join("")}</div>
    <div class="exp-note">${t(diverse ? "exp.varied" : "exp.notVaried")} ${t("exp.eventNote")}</div></div>`
}

function expeditionPrepare(slot, squad) {
  const dest = expeditionDestinations(expeditionState().day)[slot]
  expeditionPick = { slot, squad: squad.slice(0, 3), member: null, filter: "", onlyType: false }
  expeditionRenderPick()
  if (document.getElementById("tooltipBackground").style.display !== "flex") openTooltip() // no replayed animation when re-rendering
}

function expeditionRenderPick() {
  const { slot, squad, member } = expeditionPick
  const dest = expeditionDestinations(expeditionState().day)[slot]
  document.getElementById("tooltipTitle").innerHTML = format(dest.area)
  if (member !== null) return expeditionRenderList(dest)
  const ok = expeditionSquadOk(dest, slot, squad)
  const hasType = squad.some((m) => pkmn[m]?.type.includes(dest.type))
  document.getElementById("tooltipMid").innerHTML = `<div class="exp-need">${t("exp.needs", { h: dest.hours, type: format(dest.type) })}${dest.minLevel > 1 ? ` · ${t("exp.lv", { lvl: dest.minLevel })}` : ""}</div>
    <div class="exp-squad">${[0, 1, 2].map((i) => { const m = squad[i]; return `<div class="exp-member ${m && pkmn[m].type.includes(dest.type) ? "lead" : ""}" onclick="expeditionPick.member = ${i}; expeditionRenderPick()" title="${t("exp.change")}">${m ? `<img class="sprite-trim" src="img/pkmn/sprite/${m}.png" alt=""><b>${format(m)}</b><small>${t("exp.lvOf", { lvl: pkmn[m].level })} · ${pkmn[m].type.map(format).join(" / ")}</small>` : `<span class="exp-empty">+</span><small>${t("exp.choose")}</small>`}</div>` }).join("")}</div>
    <div class="exp-hint">${!expeditionEligible(dest, slot).length ? t(dest.minLevel > 1 ? "exp.needSquadLv" : "exp.needSquad", { lvl: dest.minLevel, type: format(dest.type) }) : !hasType ? t("exp.needType", { type: format(dest.type) }) : squad.length < 3 ? t("exp.needThree") : t("exp.tapToChange")}</div>
    ${expeditionRewardsHtml(dest, squad)}`
  document.getElementById("tooltipBottom").style.display = "flex"
  document.getElementById("tooltipBottom").innerHTML = `<div class="exp-actions">
      <div class="exp-btn" onclick="expeditionPrepare(${slot}, expeditionSquad(expeditionDestinations(expeditionState().day)[${slot}], ${slot}) || [])">${t("exp.suggested")}</div>
      <div class="exp-btn" onclick="expeditionPrepare(${slot}, expeditionSquad(expeditionDestinations(expeditionState().day)[${slot}], ${slot}, true) || [])">${t("exp.shuffle")}</div>
      <div class="exp-btn go ${ok ? "" : "off"}" onclick="if (sendExpedition(${slot}, expeditionPick.squad)) { closeTooltip(); setExpeditionAreas() }">${t("exp.send")}</div>
    </div>`
}

function expeditionRenderList(dest) {
  const P = expeditionPick, others = P.squad.filter((_, i) => i !== P.member)
  const q = P.filter.trim().toLowerCase()
  const list = expeditionEligible(dest, P.slot).filter((m) => !others.includes(m) && (!P.onlyType || pkmn[m].type.includes(dest.type)) && (!q || format(m).toLowerCase().includes(q)))
    .sort((a, b) => (pkmn[b].type.includes(dest.type) - pkmn[a].type.includes(dest.type)) || pkmn[b].level - pkmn[a].level)
  document.getElementById("tooltipMid").innerHTML = `<div class="exp-filter"><input id="exp-search" placeholder="${t("exp.search")}" value="${P.filter.replace(/"/g, "")}" oninput="expeditionPick.filter = this.value; expeditionRenderList(expeditionDestinations(expeditionState().day)[expeditionPick.slot]); const e = document.getElementById('exp-search'); e.focus(); e.setSelectionRange(e.value.length, e.value.length)">
      <label><input type="checkbox" ${P.onlyType ? "checked" : ""} onchange="expeditionPick.onlyType = this.checked; expeditionRenderPick()"> ${t("exp.onlyType", { type: format(dest.type) })}</label></div>
    <div class="exp-list">${list.slice(0, 60).map((m) => `<div class="exp-option ${pkmn[m].type.includes(dest.type) ? "lead" : ""}" onclick="expeditionPick.squad[expeditionPick.member] = '${m}'; expeditionPick.member = null; expeditionRenderPick()"><img class="sprite-trim" src="img/pkmn/sprite/${m}.png" alt=""><span><b>${format(m)}</b><small>${t("exp.lvOf", { lvl: pkmn[m].level })} · ${pkmn[m].type.map(format).join(" / ")}</small></span></div>`).join("") || `<div class="exp-hint">${t("exp.noneFound")}</div>`}</div>
    ${list.length > 60 ? `<div class="exp-hint">${t("exp.more", { n: list.length - 60 })}</div>` : ""}`
  document.getElementById("tooltipBottom").innerHTML = `<div class="exp-actions"><div class="exp-btn" onclick="expeditionPick.member = null; expeditionRenderPick()">${t("exp.backBtn")}</div></div>`
}

const expeditionIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7m0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5"/></svg>`

// Adds the Expeditions tab next to Wild Areas / Dungeons / Events without rewriting those menus.
function setExpeditionSelector() {
  const sel = document.getElementById("explore-selector")
  if (!sel.querySelector('[data-ce-tab="expeditions"]')) {
    // Same look as the other tabs; becomes highlighted when this tab is open.
    sel.insertAdjacentHTML("beforeend", `<div data-ce-tab="expeditions" onclick="setExpeditionAreas()">${expeditionIcon} ${t("exp.title")}</div>`)
  }
  const tab = sel.querySelector('[data-ce-tab="expeditions"]')
  const active = document.getElementById("explore-menu-header").textContent.includes(t("exp.title"))
  for (const d of sel.children) if (d !== tab && active) d.removeAttribute("style")
  tab.style.cssText = active ? "background: #4b5f64; outline: solid 1px #60c2df; color: white; z-index: 2;" : ""
}

for (const fn of ["setWildAreas", "setDungeonAreas", "setEventAreas"]) {
  const original = window[fn]
  window[fn] = function (...args) { const r = original.apply(this, args); setExpeditionSelector(); return r }
}
