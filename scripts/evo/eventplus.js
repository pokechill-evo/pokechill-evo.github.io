// ---- Pokechill Evo: event boss and event zone (15/12) ----
// Event boss: in the Event tab (not a floating window), a trainer whose team uses the event's types,
// three difficulties fought in order. Each difficulty pays once per event; after that, the first win
// of the day pays a little. The Extreme difficulty adds the type's weather and pays an event card.
// Event zone: a wild area that exists only during the event, with the event's types (the winter event
// gives an ice/water zone). It is listed first in Wild Areas; its KOs count like any wild KO.

const EVO_EVB = [
  { k: "normal", lvl: 50, cr: 100, caps: 0 },
  { k: "hard", lvl: 80, cr: 200, caps: 20 },
  { k: "extreme", lvl: 100, cr: 300, caps: 40, card: true },
]
const EVO_EVB_DAILY = 25
const EVO_EVB_SPRITE = { ice: "lorelei", water: "misty", fire: "blaine", grass: "erika", electric: "ltsurge", psychic: "sabrina", ghost: "morty", dragon: "drake", rock: "roark", ground: "clay", fighting: "bruno", poison: "koga", bug: "burgh", dark: "sidney", steel: "jasmine", fairy: "opal", normal: "norman", flying: "skyla" }
const EVO_EVB_FIELD = { ice: "fierceHail", water: "heavyRain", fire: "harshSun", electric: "electricField", grass: "grassyField", ground: "coarseSandstorm", rock: "coarseSandstorm", psychic: "mistyField", fairy: "mistyField", ghost: "thickFog" }
const evoEvbOk = (id) => pkmn[id]?.bst && !pkmn[id].hidden && !/unown|gmax|clone|totem|cap|cosplay|primal|origin|eternamax/i.test(id) && !/Ash$/.test(id)

// Team: the 6 strongest species of the event's types (one per evolution family is not needed: the
// pool is sorted by base stats, then made stable by name). An event may set its own: "boss": { "team": [...] }.
function evoEvbTeam(ev = evoCurrentEvent()) {
  if (Array.isArray(ev.boss?.team)) return ev.boss.team.filter((sp) => pkmn[sp])
  const sum = (id) => returnPkmnDivision(pkmn[id], "sum")
  const pool = Object.keys(pkmn).filter((id) => evoEvbOk(id) && !/^mega/i.test(id) && pkmn[id].type.some((tp) => ev.types.includes(tp)) && ["A", "S"].includes(returnPkmnDivision(pkmn[id])))
  pool.sort((a, b) => sum(b) - sum(a) || (a < b ? -1 : 1))
  const out = [], seen = new Set()
  for (const id of pool) { const tp = pkmn[id].type.join(); if (out.length < 6 && (!seen.has(tp) || pool.length < 12)) { out.push(id); seen.add(tp) } }
  for (const id of pool) if (out.length < 6 && !out.includes(id)) out.push(id)
  return out
}
function evoEvbName(ev = evoCurrentEvent()) { return ev.boss?.name?.[evoLang()] || t("evb.name", { event: evoEventName(ev) }) }
function evoEvbSprite(ev = evoCurrentEvent()) { return ev.boss?.sprite || EVO_EVB_SPRITE[ev.types[0]] || "veteran" }
function evoEvbState(ev = evoCurrentEvent()) {
  const s = evoState()
  if (s.evb?.ev !== ev.id) s.evb = { ev: ev.id, won: {}, day: -1 }
  return s.evb
}
function evoEvbUnlocked(i, st = evoEvbState()) { return i === 0 || !!st.won[EVO_EVB[i - 1].k] }

function evoEvbBattle(i) {
  const ev = evoCurrentEvent(), d = EVO_EVB[i]
  if (!d || !evoEvbUnlocked(i)) return false
  const area = evoSocArea("evoEventBoss", evoEvbName(ev), evoEvbSprite(ev))
  evoSocFill(area, evoEvbTeam(ev).map((sp) => ({ sp, lvl: d.lvl, mv: [] })))
  const f = d.k === "extreme" && EVO_EVB_FIELD[ev.types[0]]
  area.fieldEffect = f && field[f] ? [field[f].id] : undefined
  evoSocStart("evoEventBoss", { kind: "evb", ev: ev.id, i })
  return true
}
function evoEvbWin(run) {
  const ev = evoCurrentEvent(), st = evoEvbState(ev), d = EVO_EVB[run.i]
  if (run.ev !== ev.id || !d) return
  const parts = []
  if (!st.won[d.k]) {
    st.won[d.k] = Date.now()
    parts.push(`+${evoCristauxGain(d.cr)} ${t("evb.cristaux")}`)
    if (d.caps) { evoGive("bottleCap", d.caps); parts.push(`+${d.caps} ${t("evb.caps")}`) }
    if (d.card) evoGiveCard(evoEventCardSpecies(ev), ev.edition || "event")
    evoEventProgress("eventBoss", 1)
  } else if (st.day !== evoEdDay()) {
    st.day = evoEdDay()
    parts.push(`+${evoCristauxGain(EVO_EVB_DAILY)} ${t("evb.cristaux")}`)
    evoEventProgress("eventBoss", 1) // 16/12: the daily win counts too, else "beat the event boss 5 times" could never be done (3 levels)
  }
  evoToast(`<span>${t("evb.won", { level: t("evb." + d.k) })}${parts.length ? " " + parts.join(", ") : ""}</span>`, "gold", true)
}
{
  const base = evoSocResult
  evoSocResult = function (area, won) {
    const run = evoState().socRun
    if (area?.id === "evoEventBoss" && run?.kind === "evb") { evoState().socRun = null; if (won) evoEvbWin(run); saveGame(); return }
    return base(area, won)
  }
}
window.addEventListener("load", () => { if (/^evoEvent(Boss|Zone)$/.test(saved?.lastAreaJoined || "")) saved.lastAreaJoined = undefined })

function evoEvbHtml() {
  const ev = evoCurrentEvent(), st = evoEvbState(ev), team = evoEvbTeam(ev)
  const rows = EVO_EVB.map((d, i) => {
    const done = !!st.won[d.k], open = evoEvbUnlocked(i, st)
    const reward = done ? t("evb.daily", { n: EVO_EVB_DAILY }) : [`${EVO_CRISTAL}${d.cr}`, d.caps ? `${EVO_COIN}${d.caps}` : "", d.card ? t("evb.card", { edition: t("ed." + (ev.edition || "event")) }) : ""].filter(Boolean).join(" ")
    const f = d.k === "extreme" && EVO_EVB_FIELD[ev.types[0]] ? ` · ${t("boss.f." + EVO_EVB_FIELD[ev.types[0]])}` : ""
    return `<div class="evo-evb-row ${done ? "done" : ""} ${open ? "" : "locked"}">
      <div><b>${done ? "✔ " : ""}${t("evb." + d.k)}</b> <small>${t("evb.lvl", { lvl: d.lvl })}${f}</small> ${open && !done ? evoGenChip(evoGenReco(d.lvl)) : ""}<div class="evo-hint">${reward}</div></div>
      ${open ? `<div class="evo-btn" onclick="evoEvbBattle(${i})">${t("boss.fight")}</div>` : `<span class="evo-hint">${t("evb.locked")}</span>`}</div>`
  }).join("")
  return `<div class="evo-boss evo-evb">
    <div class="evo-boss-head"><img class="evo-boss-trainer" src="img/trainers/${evoEvbSprite(ev)}.png" alt=""><div>
      <h3>${evoEsc(evoEvbName(ev))}</h3><div class="evo-hint">${t("evb.rule")}</div></div></div>
    <div class="evo-boss-team">${team.map(evoVsTile).join("")}</div>
    ${rows}</div>`
}

// ---- event zone ----
function evoZoneSpawns(ev = evoCurrentEvent()) {
  const [t1, t2 = t1] = ev.types // the first type leads: the winter event is an ice zone with some water
  const of = (divs, tp) => Object.keys(pkmn).filter((id) => evoEvbOk(id) && !/^mega/i.test(id) && pkmn[id].type.includes(tp) && divs.includes(returnPkmnDivision(pkmn[id]))).sort()
  // the same picks all week for everyone: seeded by the event id
  const pick = (list, n, salt) => { const l = list.slice(), out = []; let h = evoHash(ev.id + salt); while (out.length < n && l.length) { out.push(l.splice(h % l.length, 1)[0]); h = evoHash(String(h)) } return out.map((id) => pkmn[id]) }
  const uniq = (l) => [...new Map(l.map((p) => [p.id, p])).values()]
  return { common: uniq([...pick(of(["D", "C"], t1), 2, "c"), ...pick(of(["D", "C"], t2), 1, "c2")]), uncommon: uniq([...pick(of(["B"], t1), 1, "u"), ...pick(of(["B"], t2), 1, "u2")]), rare: pick(of(["A"], t1), 1, "r") }
}
function evoZoneSync() {
  const ev = evoCurrentEvent()
  const a = (areas.evoEventZone ||= { id: "evoEventZone", type: "wild", evoZone: true, level: wildAreaLevel2, unlockDescription: "", unlockRequirement: () => true })
  // Open to everyone (feedback 15/12): level of the first wild areas until Brock is beaten, then of the second ones.
  a.level = areas.vsGymLeaderBrock?.defeated ? wildAreaLevel2 : wildAreaLevel1
  if (a.ev === ev.id) return a
  const rareItems = { fire: wildRareItemsFire, water: wildRareItemsWater, electric: wildRareItemsElectric, grass: wildRareItemsGrass, ice: wildRareItemsIce, fighting: wildRareItemsFighting, poison: wildRareItemsPoison, ground: wildRareItemsGround, flying: wildRareItemsFlying, psychic: wildRareItemsPsychic, bug: wildRareItemsBug, rock: wildRareItemsRock, ghost: wildRareItemsGhost, dragon: wildRareItemsDragon, dark: wildRareItemsDark, steel: wildRareItemsSteel, normal: wildRareItemsNormal, fairy: wildRareItemsFairy }[ev.types[0]] || []
  Object.assign(a, { ev: ev.id, spawns: evoZoneSpawns(ev), drops: { common: [item.mysteryEgg], rare: rareItems }, background: ev.zone?.background || (ev.types.includes("ice") ? "snow" : ev.types.includes("water") ? "lake" : "forest") })
  a.icon = a.spawns.rare[0] || a.spawns.common[0] || pkmn.pikachu
  a.name = ev.zone?.name?.[evoLang()] || t("zone.name", { event: evoEventName(ev) })
  return a
}
// Listed first in Wild Areas, while the event lasts.
{
  const base = setWildAreas
  setWildAreas = function (...args) {
    const r = base.apply(this, args)
    const list = document.getElementById("explore-listing")
    if (!list || typeof evoCurrentEvent !== "function") return r
    const a = evoZoneSync(), ev = evoCurrentEvent(), open = a.unlockRequirement()
    const div = document.createElement("div")
    div.className = "explore-ticket evo-zone-ticket"
    div.dataset.area = a.id
    div.innerHTML = `${open ? "" : `<span class="ticket-unlock"><span>${t("zone.locked")}</span></span>`}<span class="hitbox"></span>
      <div style="width: 100%;"><span class="explore-ticket-left">
        <span style="font-size:1.2rem">${evoEsc(a.name)}</span>
        <span><strong style="background:#4f9bd1">${t("zone.until", { time: evoEdLeft(Number(new Date(ev.end)) - Date.now()) })}</strong>
        <strong style="background:#B18451">${t("zone.level", { a: Math.max(1, a.level - 10), b: a.level })}</strong>
        ${typeof evoGalGain === "function" ? `<strong class="evo-zone-shards" title="${t("zone.shards", { name: evoEsc(evoGalName(ev)), n: evoZoneShardsToday(), max: EVO_ZONE_SHARDS.cap })}">${evoGalIcon(ev)}${evoZoneShardsToday()}/${EVO_ZONE_SHARDS.cap}</strong>` : ""}</span></span></div>
      <div style="width: 8rem;" class="explore-ticket-right">
        <span class="explore-ticket-bg" style="background-image: url(img/bg/${a.background}.png);"></span>
        <img class="explore-ticket-sprite sprite-trim" style="z-index: 10;" src="img/pkmn/sprite/${a.icon.id}.png"></div>`
    if (open) div.addEventListener("click", () => {
      saved.currentAreaBuffer = a.id
      document.getElementById("preview-team-exit").style.display = "flex"
      document.getElementById("team-menu").style.zIndex = "50"
      document.getElementById("team-menu").style.display = "flex"
      document.getElementById("menu-button-parent").style.display = "none"
      updatePreviewTeam()
      afkSeconds = 0
      document.getElementById("explore-menu").style.display = "none"
    })
    list.prepend(div)
    return r
  }
}
window.addEventListener("load", () => { try { evoZoneSync() } catch (e) {} })

// Event zone KOs can drop the event's shards (Snowflakes in winter, feedback 16/12): 1 in 8 KOs, 20 a day at most.
const EVO_ZONE_SHARDS = { chance: 1 / 8, cap: 20 }
function evoZoneShardsToday() { const st = evoGalState(); return st.zDay === evoEdDay() ? st.zN : 0 }
function evoZoneShard() {
  if (saved.currentArea !== "evoEventZone" || typeof evoGalGain !== "function" || !(Math.random() < EVO_ZONE_SHARDS.chance)) return 0
  const st = evoGalState(), day = evoEdDay()
  if (st.zDay !== day) { st.zDay = day; st.zN = 0 }
  if (st.zN >= EVO_ZONE_SHARDS.cap) return 0
  st.zN++
  const ev = evoCurrentEvent(), got = evoGalGain(1, t("zone.shardWhy", { n: st.zN, max: EVO_ZONE_SHARDS.cap }))
  if (st.zN === EVO_ZONE_SHARDS.cap) evoToast(`${evoGalIcon(ev)}<span>${t("zone.capped", { max: EVO_ZONE_SHARDS.cap, name: evoEsc(evoGalName(ev)) })}</span>`)
  return got
}
{ const base = evoOnWildFaint; evoOnWildFaint = function () { const r = base.apply(this, arguments); try { evoZoneShard() } catch (e) {} return r } }
