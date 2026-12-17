// ---- Pokechill Evo: Expeditions 2 (validated 16/12) ----
// 1. Experience: the squad comes back with levels (+1 for 1 h, +3 for 4 h, +6 for 9 h; event trip +3), level 100 at most.
// 2. Mastery: every finished trip to a zone raises its mastery (1 to 5); each level adds 1 item to later trips there.
//    The first zone to reach mastery 5 gives one wardrobe accessory the player does not own yet (once in the save).
// 3. Event trip: while an event runs, a 4th 6 h trip to its zone brings back the event's shards instead of items.
const EVO_EXP = { xp: { 1: 1, 4: 3, 6: 3, 9: 6 }, masteryMax: 5, event: { hours: 6, minLevel: 1, shards: 15 } }
let evoExpLast = null // what the last claimed trip added, shown in its tooltip

function evoExpMastery(area) { return Math.min(EVO_EXP.masteryMax, expeditionState().mastery?.[area] || 0) }
function evoExpLevelUp(id, n) {
  const p = pkmn[id]
  let got = 0
  for (; got < n && p.level < 100; got++) { // same steps as a Rare Candy: level, new move, level evolution
    p.level++
    const mv = learnPkmnMove(id, p.level)
    if (mv !== undefined && p.level % 7 === 0) p.movepool.push(mv)
    const evo = p.evolve?.()?.[1]
    if (evo?.level > 0 && p.level >= evo.level && pkmn[evo.pkmn.id].caught === 0) givePkmn(pkmn[evo.pkmn.id], 1)
  }
  return got
}

{
  if (!expeditionSlots[4]) expeditionSlots[4] = { ...EVO_EXP.event, rolls: 0, event: true }
  const dests = expeditionDestinations
  expeditionDestinations = function (day) {
    const out = dests.apply(this, arguments)
    delete out[4]
    for (const s in out) { out[s].mastery = evoExpMastery(out[s].area); out[s].rolls += out[s].mastery }
    const ev = typeof evoCurrentEvent === "function" && typeof evoZoneSync === "function" ? evoCurrentEvent() : null
    if (ev && typeof evoGalGain === "function") { const a = evoZoneSync(); out[4] = { area: a.id, type: ev.types[0], ...expeditionSlots[4], mastery: 0 } }
    return out
  }
  const claim = claimExpedition
  claimExpedition = function (slot) {
    const st = expeditionState(), run = st.runs[slot]
    const loot = claim.apply(this, arguments)
    if (!run || !loot) return loot
    const hours = Math.round((run.end - run.start) / 3600000)
    const xp = EVO_EXP.xp[hours] || 1, levels = {}
    for (const m of run.members) levels[m] = evoExpLevelUp(m, xp)
    let shards = 0, mastery = null, decor = null
    if (run.area === "evoEventZone") {
      shards = Math.round(EVO_EXP.event.shards * (new Set(run.members.map((m) => pkmn[m].type[0])).size === 3 ? 1.25 : 1))
      evoGalGain(shards, t("exp.title"))
    } else {
      st.mastery ||= {}
      const before = evoExpMastery(run.area)
      st.mastery[run.area] = (st.mastery[run.area] || 0) + 1
      mastery = evoExpMastery(run.area)
      if (mastery === EVO_EXP.masteryMax && before < mastery && !st.decorGiven) {
        const own = new Set(typeof evoWardrobe === "function" ? evoWardrobe() : [])
        decor = arrayPick(Object.keys(item).filter((k) => item[k].type === "decor" && !own.has(k))) || "goldenBottleCap"
        item[decor].got++
        st.decorGiven = decor
      }
    }
    evoExpLast = { levels, shards, mastery, decor }
    saveGame()
    return loot
  }
  const open = openExpeditionTooltip
  openExpeditionTooltip = function () {
    evoExpLast = null
    const r = open.apply(this, arguments)
    const L = evoExpLast
    if (L && document.getElementById("tooltipTitle").innerHTML === t("exp.complete")) {
      const lv = Object.entries(L.levels).filter(([, n]) => n > 0).map(([id, n]) => `${format(id)} +${n}`).join(", ")
      const mid = document.getElementById("tooltipMid"), evb = mid.querySelector(".evo-event") // above the on-the-way event
      ;(evb || mid).insertAdjacentHTML(evb ? "beforebegin" : "beforeend", `<div class="exp-plus">
        ${lv ? `<div>${t("exp.xpGot", { list: lv })}</div>` : ""}
        ${L.shards ? `<div>${evoGalIcon()} +${L.shards} ${evoGalName()}</div>` : ""}
        ${L.mastery ? `<div>${t("exp.mastery", { n: L.mastery, max: EVO_EXP.masteryMax })}</div>` : ""}
        ${L.decor ? `<div class="exp-decor"><img src="img/${item[L.decor].type === "decor" ? "decor" : "items"}/${L.decor}.png" alt=""> ${t("exp.decorGot", { name: format(L.decor) })}</div>` : ""}</div>`)
    }
    return r
  }
  // Tickets: mastery stars, and the event trip shows shards instead of an item count.
  const list = setExpeditionAreas
  setExpeditionAreas = function () {
    const r = list.apply(this, arguments)
    const d = expeditionDestinations(expeditionState().day)
    document.querySelectorAll("#explore-listing .explore-ticket .ticket-flair").forEach((f) => {
      const dest = d[f.textContent.replace("#", "")]
      if (!dest) return
      const chips = f.parentElement.querySelector(".exp-chips")
      if (dest.event) {
        f.closest(".explore-ticket").classList.add("exp-event")
        const gift = chips?.lastElementChild
        if (gift) gift.innerHTML = `${evoGalIcon()} ${EVO_EXP.event.shards} ${evoGalName()}`
      } else if (chips) chips.insertAdjacentHTML("beforeend", `<b class="exp-mastery" title="${t("exp.masteryHint")}">${"★".repeat(dest.mastery)}${"☆".repeat(EVO_EXP.masteryMax - dest.mastery)}</b>`)
    })
    return r
  }
}

// ---- Expeditions 3 (18/12, player feedback: "sending weak or strong Pokemon changes nothing, and I don't
// understand much when they come back") ----
// 1. Squad strength (0-100): level 55 %, IVs 30 %, destination type 15 %, averaged over the 3 members.
//    It scales the items found from x0.5 (weak squad) to x1.2 (strong squad), on top of the variety bonus,
//    so a top squad finds about what it did before and a weak one half. It is saved when the squad leaves.
// 2. The bold choice of the on-the-way event now succeeds by chance: high with a helpful type, low without,
//    better with a strong squad; the chance is shown on the button.
// 3. The return screen: who came back (with levels), the strength, then the items as tiles.
const EVO_EXP_POWER = { lvl: 0.55, iv: 0.3, type: 0.15, min: 0.5, max: 1.2 }
function evoExpPower(squad, type) {
  const ms = (squad || []).filter((m) => pkmn[m])
  if (!ms.length) return 0
  const one = (m) => { const p = pkmn[m], iv = Object.values(p.ivs || {}), ivAvg = iv.length ? iv.reduce((a, b) => a + (+b || 0), 0) / iv.length : 0
    return EVO_EXP_POWER.lvl * Math.min(1, (p.level || 1) / 100) + EVO_EXP_POWER.iv * Math.min(1, ivAvg / 6) + EVO_EXP_POWER.type * (type && p.type.includes(type) ? 1 : 0) }
  return Math.round(ms.reduce((a, m) => a + one(m), 0) / 3 * 100)
}
function evoExpMult(power) { return EVO_EXP_POWER.min + (EVO_EXP_POWER.max - EVO_EXP_POWER.min) * Math.max(0, Math.min(100, power)) / 100 }
const evoExpNum = (x) => { const s = String(Math.round(x * 100) / 100); return evoLang() === "fr" ? s.replace(".", ",") : s }
function evoExpRollsFor(baseRolls, squad, power) {
  const diverse = squad.length === 3 && new Set(squad.map((m) => pkmn[m].type[0])).size === 3
  return Math.max(1, Math.round(baseRolls * evoExpMult(power) * (diverse ? 1.25 : 1)))
}
expeditionRolls = function (run) {
  const power = run.power ?? evoExpPower(run.members, areas[run.area] ? expeditionAreaType(run.area) : null)
  return evoExpRollsFor(run.rolls, run.members, power)
}
{
  const send = sendExpedition
  sendExpedition = function (slot, squad) {
    const ok = send.apply(this, arguments)
    if (ok) { const st = expeditionState(), run = st.runs[slot], d = expeditionDestinations(st.day)[slot]; if (run) { run.power = evoExpPower(run.members, d?.type); run.type = d?.type; saveGame() } }
    return ok
  }
}
function evoExpGauge(power) {
  const tier = power >= 75 ? "hi" : power >= 45 ? "mid" : "lo"
  return `<div class="exp-power ${tier}"><div class="exp-power-head"><b>${t("exp.power")}</b><span>${power}/100 · ${t("exp.powerMult", { x: evoExpNum(evoExpMult(power)) })}</span></div>
    <div class="exp-power-bar"><i style="width:${power}%"></i></div><small>${t("exp.powerHow")}</small></div>`
}
// Preparing a trip: the strength gauge, then what can be found (amount with strength and variety).
expeditionRewardsHtml = function (dest, squad) {
  const pool = areas[dest.area].drops.rare, count = {}
  for (const it of pool) if (it?.id && item[it.id]) count[it.id] = (count[it.id] || 0) + 1
  const power = evoExpPower(squad, dest.type), rolls = squad.length === 3 ? evoExpRollsFor(dest.rolls, squad, power) : dest.rolls
  const diverse = squad.length === 3 && new Set(squad.map((m) => pkmn[m].type[0])).size === 3
  return `${squad.length ? evoExpGauge(power) : ""}<div class="exp-rewards"><div class="exp-rewards-head">${t("exp.rewards")} · ${t("exp.rolls", { n: rolls })}${diverse ? ` <span class="exp-bonus">${t("exp.variedTag")}</span>` : ""}</div>
    <div class="exp-reward-list">${Object.keys(count).sort((a, b) => count[b] - count[a]).map((id) => `<span class="exp-reward"><img src="img/items/${id}.png" alt=""><span>${format(id)}<small>${t("exp.chance", { p: Math.round(count[id] / pool.length * 100), n: Math.round(count[id] / pool.length * rolls * 10) / 10 })}</small></span></span>`).join("")}</div>
    <div class="exp-note">${t(diverse ? "exp.varied" : "exp.notVaried")}</div></div>`
}
// The on-the-way event: a chance, shown on the bold button.
function evoEventChance(ev) {
  const def = evoExpeditionEvents[ev.key], p = (ev.power ?? evoExpPower(ev.members, null)) / 100
  const helped = ev.members.some((m) => pkmn[m]?.type.some((tp) => def.helps.includes(tp)))
  return Math.round((helped ? 0.55 + 0.4 * p : 0.1 + 0.3 * p) * 100)
}
{
  const roll = evoRollExpeditionEvent
  evoRollExpeditionEvent = function (run) { roll.apply(this, arguments); const ev = evoState().pendingEvent; if (ev && ev.members === run.members) ev.power = run.power ?? evoExpPower(run.members, run.type) }
}
evoResolveEvent = function (bold) {
  const s = evoState(), ev = s.pendingEvent
  if (!ev) return
  s.pendingEvent = null
  const def = evoExpeditionEvents[ev.key], win = bold && Math.random() * 100 < evoEventChance(ev)
  const result = bold ? (win ? def.bold(ev.area) : def.fail(ev.area)) : def.safe(ev.area)
  const outcome = bold ? (win ? "win" : "lose") : "rest"
  const loot = result.map(([id, n]) => {
    if (id.startsWith("pkmn:")) { const p = id.slice(5); return `<span class="exp-tile">${evoSprite(p)}<b>${t("event.joined", { name: format(p) })}</b></span>` }
    evoGive(id, n)
    return `<span class="exp-tile"><img src="img/items/${id}.png" alt=""><b>x${n}</b><small>${format(id)}</small></span>`
  })
  document.getElementById("tooltipTitle").innerHTML = t(`event.${ev.key}`)
  document.getElementById("tooltipMid").innerHTML = `<div class="exp-res"><div class="exp-res-line">${expeditionSprites(ev.members)}</div><p>${t(`event.${ev.key}.${outcome}`)}</p>
    <div class="exp-loot">${loot.join("") || `<small>${t("event.nothing")}</small>`}</div></div>`
  document.getElementById("tooltipBottom").style.display = "none"
  openTooltip()
  if (document.getElementById("explore-menu-header")?.textContent.includes(t("exp.title"))) setExpeditionAreas()
}
evoEventHtml = function () {
  const ev = evoState().pendingEvent
  if (!ev) return ""
  const def = evoExpeditionEvents[ev.key], c = evoEventChance(ev)
  return `<div class="evo-event"><strong>✦ ${t(`event.${ev.key}`)}</strong><span>${t(`event.${ev.key}.desc`)}</span>
    <span class="evo-small">${t("event.hint", { types: def.helps.map(format).join(", ") })}</span>
    <div class="evo-choices"><div id="prevent-tooltip-exit" onclick="evoResolveEvent(true)"><b>${t(`event.${ev.key}.bold`)}</b><small>${t("event.chance", { p: c })}</small></div><div id="prevent-tooltip-exit" onclick="evoResolveEvent(false)"><b>${t(`event.${ev.key}.safe`)}</b><small>${t("event.sure")}</small></div></div></div>`
}
// The return screen, rebuilt around what the game computed (loot, levels, mastery).
{
  const claim = claimExpedition
  claimExpedition = function (slot) {
    const run = expeditionState().runs[slot], loot = claim.apply(this, arguments)
    if (run && loot && evoExpLast) Object.assign(evoExpLast, { loot, members: run.members, area: run.area, power: run.power ?? evoExpPower(run.members, run.type) })
    return loot
  }
  const open = openExpeditionTooltip
  openExpeditionTooltip = function () {
    const r = open.apply(this, arguments)
    const L = evoExpLast, mid = document.getElementById("tooltipMid")
    if (!L?.loot || document.getElementById("tooltipTitle").innerHTML !== t("exp.complete")) return r
    const ev = mid.querySelector(".evo-event")
    document.getElementById("tooltipTitle").innerHTML = t("exp.backFrom", { area: format(L.area) })
    mid.innerHTML = `<div class="exp-res">
      <div class="exp-res-squad">${L.members.map((m) => `<div class="exp-res-mon">${evoSprite(m, 2.4)}<b>${format(m)}</b><small>${L.levels?.[m] ? t(L.levels[m] === 1 ? "exp.lvUp1" : "exp.lvUp", { n: L.levels[m], lvl: pkmn[m].level }) : t("evb.lvl", { lvl: pkmn[m].level })}</small></div>`).join("")}</div>
      ${evoExpGauge(L.power)}
      <div class="exp-sub">${t("exp.found")}</div>
      <div class="exp-loot">${Object.keys(L.loot).map((i) => `<span class="exp-tile"><img src="img/items/${i}.png" alt=""><b>x${L.loot[i]}</b><small>${format(i)}</small></span>`).join("") || `<small>${t("event.nothing")}</small>`}
        ${L.shards ? `<span class="exp-tile">${evoGalIcon()}<b>+${L.shards}</b><small>${evoGalName()}</small></span>` : ""}
        ${L.decor ? `<span class="exp-tile"><img src="img/${item[L.decor].type === "decor" ? "decor" : "items"}/${L.decor}.png" alt=""><b>+1</b><small>${format(L.decor)}</small></span>` : ""}</div>
      ${L.mastery ? `<div class="exp-sub exp-mastery-line">${"★".repeat(L.mastery)}${"☆".repeat(EVO_EXP.masteryMax - L.mastery)} ${t("exp.mastery", { n: L.mastery, max: EVO_EXP.masteryMax })}</div>` : ""}
    </div>`
    if (ev) mid.appendChild(ev)
    return r
  }
}
