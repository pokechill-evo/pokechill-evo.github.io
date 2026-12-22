// ---- Pokechill Evo: the Fracture, the world after the VS (22/12) ----
// Once Professor Oak (the last VS trainer) is beaten, a short reveal plays and the VS tab becomes the Fracture:
// a dark red world where the game's villains wait. Ten fractures in a chain, each led by a villain, each harder,
// each with its own battle condition (the game's field effects). The first win over a fracture opens the next one
// and gives a reward; some fractures also unlock a mechanic for good (sigils):
//   daily (fracture 1): the first win of the day in each beaten fracture pays cristaux
//   corrupt (fracture 3): beaten fractures can be replayed corrupted, up to 5 levels (more HP, higher level, more cristaux)
// No new currency: cristaux and existing items. The VS trainers stay one button away, inside the Fracture.
// 22/12 (lot 91): each villain has a signature (a 2nd field, or a status/buff played as each of its Pokémon comes in),
// a decor on the first win, trophies x/10 with the best Corruption, an unstable field of the day on replays (×2 cristaux),
// and the Heart ends on Eternamax Eternatus (phase 2): the Fracture ribbon, a daily 1/20 shiny roll.

const EVO_FRACTURES = [
  { id: "rocket", bg: "town", sig: { field: "unnerve" }, decor: "blackScarf", sprite: "rocketGruntM", lvl: 150, diff: 30, field: "stealthRocks", cr: 1, unlock: "daily", reward: ["bottleCap", 50], team: ["arbok", "weezing", "muk", "golbat", "raticate", "houndoom"] },
  { id: "magma", bg: "volcano", sig: { team: "burn" }, decor: "redHeaddress", sprite: "maxie", lvl: 155, diff: 34, field: "harshSun", cr: 1, reward: ["autoRefightTicket", 1], team: ["camerupt", "mightyena", "torkoal", "crobat", "weezing", "groudon"] },
  { id: "aqua", bg: "sea", sig: { team: "spedown1" }, decor: "blueScarf", sprite: "archie", lvl: 160, diff: 38, field: "heavyRain", cr: 2, unlock: "corrupt", reward: ["abilityCapsule", 1], team: ["sharpedo", "crawdaunt", "walrein", "mightyena", "crobat", "kyogre"] },
  { id: "galactic", bg: "mountain", sig: { team: "confused" }, decor: "comet", sprite: "cyrus", lvl: 165, diff: 42, field: "trickField", cr: 2, reward: ["bottleCap", 100], team: ["weavile", "honchkrow", "crobat", "gyarados", "houndoom", "giratina"] },
  { id: "plasma", bg: "iceCave", sig: { team: "freeze", turns: 2 }, decor: "purpleHeaddress", sprite: "ghetsis", lvl: 170, diff: 46, field: "weakeningCurse", cr: 3, reward: ["autoRefightTicket", 2], team: ["hydreigon", "bisharp", "seismitoad", "eelektross", "cofagrigus", "kyuremBlack"] },
  { id: "colress", bg: "lab", sig: { self: ["defup1", "sdefup1"] }, decor: "gorgeousSpecs", sprite: "colress", lvl: 175, diff: 50, field: "ironBody", cr: 3, reward: ["abilityCapsule", 2], team: ["magnezone", "klinklang", "metagross", "beheeyem", "porygonZ", "genesect"] },
  { id: "aether", bg: "trench", sig: { self: ["atkup1", "satkup1"] }, decor: "coloredParasol", sprite: "lusamine2", lvl: 180, diff: 54, field: "wonderWard", cr: 4, reward: ["bottleCap", 150], team: ["bewear", "clefable", "milotic", "mismagius", "lilligant", "necrozma"] },
  { id: "skull", bg: "cave", sig: { team: "poisoned" }, decor: "blackSpecs", sprite: "guzma", lvl: 185, diff: 58, field: "noMercy", cr: 4, reward: ["autoRefightTicket", 3], team: ["golisopod", "scizor", "pinsir", "ariados", "masquerain", "buzzwole"] },
  { id: "giovanni", bg: "tower", sig: { self: ["atkup2"] }, decor: "wealthyCoins", sprite: "giovanni", lvl: 190, diff: 62, field: "unnerve", cr: 5, reward: ["abilityCapsule", 3], team: ["nidoking", "nidoqueen", "rhyperior", "garchomp", "persian", "mewtwo"] },
  { id: "heart", bg: "space", sig: { hidden: "eternatusEternamax" }, decor: "mysticSmoke", sprite: "shadow", lvl: 200, diff: 70, field: "neutralisingGas", cr: 5, reward: ["bottleCap", 300], gift: "eternatus", team: ["darkrai", "yveltal", "giratinaOrigin", "guzzlord", "hoopaUnbound", "eternatus"] },
]
const EVO_FRAC_CORR_MAX = 5
const EVO_FRAC_TIER = ["bronze", "bronze", "bronze", "silver", "silver", "silver", "gold", "gold", "gold", "crimson"] // colour = tier only

function evoFracUnlocked() { return !!areas.vsPokemonProfessorOak?.defeated }
function evoFracState() {
  const s = evoState()
  s.fracture ||= { seen: 0, won: {}, corr: {}, paid: {}, day: -1 }
  const f = s.fracture
  if (f.day !== evoEdDay()) Object.assign(f, { day: evoEdDay(), paid: {} })
  return f
}
function evoFracOpen(i, st = evoFracState()) { return evoFracUnlocked() && !!EVO_FRACTURES[i] && (i === 0 || !!st.won[EVO_FRACTURES[i - 1].id]) }
function evoFracHas(m, st = evoFracState()) { return EVO_FRACTURES.some((f) => f.unlock === m && st.won[f.id]) }
function evoFracCorrMax(i, st = evoFracState()) { const f = EVO_FRACTURES[i]; return st.won[f.id] && evoFracHas("corrupt", st) ? Math.min(EVO_FRAC_CORR_MAX, (st.corr[f.id] || 0) + 1) : 0 }
const evoFracView = { corr: {} }
// 22/12: the unstable fracture of the day, one more field on the replays of beaten fractures; their daily cristaux are doubled.
const EVO_FRAC_UNSTABLE = ["averageTime", "noMercy", "reverseField", "ironBody", "stealthRocks", "fatiguingCurse", "weakeningCurse"]
function evoFracUnstable(day = evoEdDay()) { return EVO_FRAC_UNSTABLE[day % EVO_FRAC_UNSTABLE.length] }
function evoFracFields(i, st = evoFracState()) {
  const f = EVO_FRACTURES[i], u = st.won[f.id] ? evoFracUnstable() : null
  return [...new Set([f.field, f.sig?.field, u].filter((x) => x && field[x]))]
}

// The fight's area. Also built under another id for the hold-to-preview, like a VS trainer (22/12, owner: keep the VS habits).
function evoFracPrep(id, i, cl = 0) {
  const f = EVO_FRACTURES[i], lvl = f.lvl + 10 * cl
  const area = evoSocArea(id, t("frac.n." + f.id), f.sprite)
  evoSocFill(area, f.team.filter((sp) => pkmn[sp]).map((sp) => ({ sp, lvl, mv: [] })))
  area.background = f.bg
  area.difficulty = Math.round(f.diff * (1 + 0.3 * cl))
  const fx = evoFracFields(i)
  area.fieldEffect = fx.length ? fx.map((x) => field[x].id) : undefined // the area is reused: always reset
  area.evoHidden = f.sig?.hidden && pkmn[f.sig.hidden] ? f.sig.hidden : null // read by evoBossNextPhase (explore.js)
  area.level = lvl
  return area
}
// Each villain's signature, played every time one of its Pokémon comes in (the game's own buffs and statuses).
function evoFracOnSpawn(id) {
  const run = evoState().socRun, f = run?.kind === "fracture" && EVO_FRACTURES[run.i]
  if (saved.currentArea !== "evoFracture" || !f?.sig) return false
  try {
    if (f.sig.team) moveBuff("wild", f.sig.team, "team", f.sig.turns)
    for (const b of f.sig.self || []) moveBuff("player", b, "self")
    updateWildBuffs?.()
  } catch (e) {}
  return true
}
{
  const base = evoAfterSpawn
  evoAfterSpawn = function (id, hp) {
    hp = base.apply(this, arguments)
    if (!evoFracOnSpawn(id)) return hp
    return id === "eternatusEternamax" ? hp * 2 : hp // Eternamax: twice the health
  }
}
// The Heart's last phase: once its six are down, Eternatus comes back Eternamax (same hook as the weekly boss's 7th).
{
  const base = evoBossNextPhase
  evoBossNextPhase = function (area) {
    if (area?.id !== "evoFracture" || !area.evoHidden) return base.apply(this, arguments)
    const sp = area.evoHidden
    area.evoHidden = null
    evoSocFill(area, [{ sp, lvl: area.level, mv: [] }])
    evoToast(`${evoSprite(sp)}<span><b>${t("frac.n.heart")}</b> « ${t("frac.eternamax")} »</span>`, "gold", true)
    return true
  }
}
// The Fracture ribbon (the Endurance ribbon's picture, tinted crimson in styles.css).
ribbon.evoFracture = { get name() { return t("frac.ribbon") }, get description() { return t("frac.ribbonD") } }
// Hold (or right-click) a villain: the game's own trainer preview (team, field). A Pokémon: its sheet, as in the VS list.
document.addEventListener("contextmenu", (e) => {
  const el = e.target.closest?.("[data-frac]")
  if (!el || el.classList.contains("locked") || e.target.closest("[data-pkmn]")) return
  const i = Number(el.dataset.frac)
  if (!EVO_FRACTURES[i]) return
  const f = EVO_FRACTURES[i], first = !evoFracState().won[f.id], area = evoFracPrep("evoFracPreview", i, first ? 0 : evoFracView.corr[i] || 0)
  area.reward = first ? [item[f.reward[0]], pkmn[f.gift]].filter(Boolean) : undefined
  tooltipData("trainer", "evoFracPreview")
  document.getElementById("preview-field-effects")?.insertAdjacentHTML("afterend", `<div class="evo-frac-note"><b>${t("frac.s." + f.id)}</b> ${t("frac.sd." + f.id)}</div>`)
})
function evoFracBattle(i, cl = evoFracView.corr[i] || 0) {
  const st = evoFracState()
  if (!evoFracOpen(i, st)) return false
  const f = EVO_FRACTURES[i]
  cl = Math.max(0, Math.min(cl, evoFracCorrMax(i, st)))
  evoFracPrep("evoFracture", i, cl)
  evoSocStart("evoFracture", { kind: "fracture", i, cl, day: evoEdDay() })
  return true
}
function evoFracWin(run) {
  const st = evoFracState(), f = EVO_FRACTURES[run.i]
  if (!f) return
  const got = [], first = !st.won[f.id]
  if (first) {
    st.won[f.id] = Date.now()
    if (f.reward && item[f.reward[0]]) { evoGive(f.reward[0], f.reward[1]); got.push(`${f.reward[1]} ${format(f.reward[0])}`) }
    if (f.gift && pkmn[f.gift] && !(pkmn[f.gift].caught > 0)) { pkmn[f.gift].newPokemon = true; got.push(format(f.gift)) }
    if (f.decor && item[f.decor]) { evoGive(f.decor, 1); got.push(format(f.decor)) }
    if (f.unlock) got.push(t("frac.sig." + f.unlock))
  } else if (evoFracHas("daily", st) && !st.paid[f.id]) { st.paid[f.id] = true; got.push(`${evoCristauxGain((f.cr + run.cl) * 2)} ${t("evb.cristaux")}`) } // replays always carry the unstable field: ×2
  if (run.cl > (st.corr[f.id] || 0)) { st.corr[f.id] = run.cl; evoGive("bottleCap", run.cl * 10); got.push(`${run.cl * 10} ${format("bottleCap")}`) }
  if (f.sig?.hidden) { // Eternamax beaten: the Fracture ribbon for the team, and once a day a 1 in 20 chance at a shiny Eternatus
    for (const s in team) if (team[s]?.pkmn) giveRibbon(team[s].pkmn, "evoFracture")
    if (pkmn[f.gift]?.caught > 0 || pkmn[f.gift]?.newPokemon) giveRibbon(pkmn[f.gift], "evoFracture")
    got.push(t("frac.ribbon"))
    if (!st.paid.eterna && pkmn[f.gift] && !pkmn[f.gift].shiny) { st.paid.eterna = true; if (Math.random() < 1 / 20) { pkmn[f.gift].shiny = true; got.push("✦" + format(f.gift) + "✦") } }
  }
  evoToast(`<img class="evo-ico" src="img/trainers/${f.sprite}.png" alt=""><span>${t("frac.won")}${got.length ? " +" + got.join(", +") : ""}</span>`, "gold", true)
}
{
  const base = evoSocResult
  evoSocResult = function (area, won) {
    const run = evoState().socRun
    if (area?.id === "evoFracture" && run?.kind === "fracture") { evoState().socRun = null; if (won) evoFracWin(run); saveGame(); return }
    return base(area, won)
  }
}
{ // after a fracture fight, back to the Fracture
  const base = exitCombat
  exitCombat = function () {
    const frac = saved.lastAreaJoined === "evoFracture"
    const r = base.apply(this, arguments)
    if (frac) evoFracGo()
    return r
  }
}
window.addEventListener("load", () => { if (saved?.lastAreaJoined === "evoFracture") saved.lastAreaJoined = undefined })

// ---- the tab: VS becomes the Fracture once the reveal has played ----
function evoFracMenu() {
  const el = document.getElementById("menu-item-vs")
  if (!el) return
  const on = evoFracUnlocked() && !!evoFracState().seen
  el.classList.toggle("evo-frac-tab", on)
  const img = el.querySelector("img"), span = el.querySelector("span")
  if (img) img.src = on ? "img/icons/bhole.png" : "img/items/vs.png"
  if (span) span.textContent = on ? t("tab.fracture") : "VS"
}
{
  const base = switchMenu
  switchMenu = function (id) {
    if (id !== "vs" || !evoFracUnlocked() || evoFracState().seen || saved.currentArea !== undefined) return base.apply(this, arguments)
    return evoFracReveal()
  }
}
// The reveal: a crack, a red flash, the title. Tap to skip. Plays once, then the tab is swapped.
function evoFracReveal() {
  if (document.getElementById("evo-frac-reveal")) return
  const st = evoFracState()
  st.seen = Date.now()
  saveGame?.()
  const el = document.createElement("div")
  el.id = "evo-frac-reveal"
  el.innerHTML = `<div class="evo-frac-crack"></div><div class="evo-frac-reveal-txt"><h2>${t("tab.fracture")}</h2><p>${t("frac.reveal")}</p></div>`
  document.body.appendChild(el)
  const done = () => { clearTimeout(timer); el.remove(); evoFracMenu(); evoFracGo() }
  const timer = setTimeout(done, 3200)
  el.addEventListener("click", done)
}
setInterval(() => { try { if (evoFracUnlocked() && !evoFracState().seen && saved.currentArea === undefined && !document.getElementById("evo-panel")?.style.display?.includes("flex")) evoFracReveal(); evoFracMenu() } catch (e) {} }, 2000)
evoFracMenu()

// ---- the screen: it lives in the VS menu, with the VS cards (22/12, owner: "we lost the VS landmarks, too much text") ----
// Tap the next villain = pick your team, hold = the VS preview. Beaten villains become medals: tap one for a rematch.
function evoFracEmblem(i) { return `<div class="evo-frac-emblem ${EVO_FRAC_TIER[i]}"><img src="img/trainers/${EVO_FRACTURES[i].sprite}.png" alt=""></div>` }
function evoFracBg(f) { return `style="background-image:linear-gradient(90deg, #1c0a0eee 25%, #1c0a0e55 75%), url(img/bg/${f.bg}.png)"` }
function evoFracLevel(f, cl = 0) { return t("evb.lvl", { lvl: f.lvl + 10 * cl }) }
function evoFractureTab() {
  const st = evoFracState(), all = EVO_FRACTURES.map((f, i) => [f, i]), won = all.filter(([f]) => st.won[f.id])
  const medal = ([f, i]) => `<div class="evo-frac-medal" data-frac="${i}" onclick="evoFracSheet(${i})" title="${t("frac.n." + f.id)}">${evoFracEmblem(i)}${st.corr[f.id] ? `<i>${st.corr[f.id]}</i>` : ""}${evoFracHas("daily", st) && !st.paid[f.id] ? '<em class="evo-frac-due"></em>' : ""}</div>`
  const card = ([f, i]) => evoFracOpen(i, st)
    ? `<div class="vs-card evo-frac-card" data-frac="${i}" onclick="evoFracBattle(${i})"><div class="vs-card-bg" ${evoFracBg(f)}></div>
        <span class="explore-ticket-left"><span class="evo-frac-name">${t("frac.n." + f.id)}</span><span><strong>${evoFracLevel(f)}</strong><strong class="sig">${t("frac.t." + f.id)}</strong></span></span>
        <div class="vs-card-left"><img class="sprite-trim" src="img/trainers/${f.sprite}.png" alt=""></div></div>`
    : `<div class="vs-card evo-frac-card locked"><div class="vs-card-bg" ${evoFracBg(f)}></div>
        <span class="explore-ticket-left"><span class="evo-frac-name">???</span><span><strong>${evoFracLevel(f)}</strong></span></span>
        <div class="vs-card-left"><img class="sprite-trim" src="img/trainers/${f.sprite}.png" alt=""></div></div>`
  return `${won.length ? `<div class="evo-frac-medals"><b>${t("frac.rematch")} <small>${won.length}/${all.length}</small></b><div>${won.map(medal).join("")}</div></div>` : ""}
    ${won.length === all.length ? `<div class="evo-frac-end">${t("frac.end")}</div>` : all.filter(([f]) => !st.won[f.id]).map(card).join("")}`
}
// Rematch sheet: team, conditions, corruption dial, fight.
function evoFracSheet(i) {
  const st = evoFracState(), f = EVO_FRACTURES[i], max = evoFracCorrMax(i, st), cl = Math.min(evoFracView.corr[i] || 0, max)
  const daily = evoFracHas("daily", st) && (st.paid[f.id] ? "✔ " + t("frac.paidToday") : `${EVO_CRISTAL}${(f.cr + cl) * 2}`)
  const step = (n, txt) => `<span class="evo-btn ${n < 0 || n > max ? "off" : ""}" ${n < 0 || n > max ? "" : `onclick="evoFracView.corr[${i}]=${n}; evoFracSheet(${i})"`}>${txt}</span>`
  evoPopup(`<div class="evo-frac-hero" ${evoFracBg(f)} data-frac="${i}"><div><b>${t("frac.n." + f.id)}</b><small>${evoFracLevel(f, cl)}</small></div><img src="img/trainers/${f.sprite}.png" alt=""></div>
    <div class="evo-frac-team">${f.team.filter((sp) => pkmn[sp]).map((sp) => `<span data-pkmn="${sp}" title="${format(sp)}">${evoSprite(sp, 2.6)}</span>`).join("")}</div>
    <div class="evo-frac-pills"><span class="sig">${t("frac.t." + f.id)}</span>${evoFracFields(i, st).filter((x) => x !== f.sig?.field).map((x) => `<span ${x === evoFracUnstable() ? 'class="day"' : ""}>${t("boss.f." + x)}</span>`).join("")}</div>
    ${max ? `<div class="evo-frac-dial"><b>${t("frac.corr")}</b>${step(cl - 1, "−")}<strong>${cl}</strong>${step(cl + 1, "+")}</div>` : ""}
    ${daily ? `<div class="evo-frac-daily">${t("frac.daily")} ${daily}</div>` : ""}`)
  document.querySelector("#evo-pop .evo-tuto-foot").innerHTML = `<a class="evo-tuto-skip" onclick="evoPopClose()">${t("close")}</a><b class="evo-btn" onclick="evoPopClose(); evoFracBattle(${i})">${t("boss.fight")}</b>`
}
function evoFracHelp() {
  const line = (ico, k) => `<p><img src="img/${ico}.png" alt=""><span>${t(k)}</span></p>`
  evoPopup(`<h3>${t("tab.fracture")}</h3><div class="evo-frac-help">${line("trainers/" + EVO_FRACTURES[0].sprite, "frac.h1")}${line("items/vs", "frac.h2")}${line("icons/bhole", "frac.h3")}${evoFracHas("corrupt") ? line("trainers/" + EVO_FRACTURES[2].sprite, "frac.h4") : ""}</div>`)
  document.querySelector("#evo-pop .evo-tuto-foot .evo-btn").textContent = t("close")
}
// Opens the VS menu on the Fracture (after the reveal, after a fight).
function evoFracGo() {
  evoClosePanel()
  switchMenu("vs")
  if (document.getElementById("menu-button")?.classList.contains("menu-button-open")) openMenu()
}
let evoFracTrainers = false // true = the last VS trainers are shown instead
{
  const base = updateVS, front = updateFrontier, on = () => evoFracUnlocked() && !!evoFracState().seen
  const tab = (el, txt) => { const s = el?.querySelector("svg"); if (s) el.replaceChildren(s, txt) }
  updateVS = function () {
    const r = base.apply(this, arguments)
    if (!on()) return r
    const sel = document.getElementById("vs-selector"), left = Object.values(areas).some((a) => a.type === "vs" && !a.defeated)
    const [mine, frontier] = sel.children
    if (left) { // trainers skipped before Oak stay reachable
      const vs = mine.cloneNode(true)
      tab(vs, t("frac.toVs")); vs.setAttribute("onclick", "evoFracTrainers = true; updateVS()")
      sel.insertBefore(vs, frontier)
      if (!evoFracTrainers) vs.removeAttribute("style")
    }
    tab(mine, t("tab.fracture")); mine.setAttribute("onclick", "evoFracTrainers = false; updateVS()")
    if (left && evoFracTrainers) { mine.removeAttribute("style"); return r }
    mine.style.cssText = "background:#8a1f28; outline:solid 1px #ff5a4a; color:white; z-index:2"
    const head = document.getElementById("vs-menu-header"), [title, help] = head.querySelectorAll("span")
    tab(title, t("tab.fracture"))
    if (help) { delete help.dataset.help; help.setAttribute("onclick", "evoFracHelp()"); help.style.cursor = "pointer" }
    head.style.backgroundImage = "linear-gradient(#5a0a1455, #1c0a0ecc), url(img/bg/volcano.png)"
    document.getElementById("vs-listing").innerHTML = evoFractureTab()
    return r
  }
  updateFrontier = function () {
    const r = front.apply(this, arguments), first = document.getElementById("vs-selector")?.firstElementChild
    if (on() && first) tab(first, t("tab.fracture"))
    return r
  }
}
