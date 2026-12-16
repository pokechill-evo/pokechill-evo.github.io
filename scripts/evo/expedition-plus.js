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
