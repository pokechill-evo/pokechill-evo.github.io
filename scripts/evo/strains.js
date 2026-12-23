// ---- Strains (22/12, chosen by the owner): crossing two types in the Genetics machine creates a power of its own ----
// 24 secret recipes, one pair of types each. The player tries pairs; the Genodex keeps what was found (each unknown page
// shows one of its two types). A Pokémon carries one Strain, level 1 to 3. Creating one is safe; each reinforcement can
// make it collapse: the Strain is lost and the Pokémon cannot fight for 24 h. The donor always rests 24 h.
// Combat: two lines in explore.js (evoStrainAttack on the damage dealt, evoStrainDefend on the damage taken).
// Off in the Battle Factory, in Training (ceBondsApply) and for lent Pokémon (Battle Frontier, Wild Expedition).
const EVO_STRAINS = { // t: recipe · v: value per level (a share, except mult: a multiplier, turns, hits)
  steam: { t: ["fire", "water"], v: [0.12, 0.18, 0.25] },
  thermal: { t: ["ice", "fire"], v: [1.4, 1.65, 1.9] },
  magma: { t: ["rock", "fire"], v: [1, 1.5, 2] },
  conductor: { t: ["electric", "water"], v: [0.05, 0.08, 0.12] },
  swamp: { t: ["grass", "water"], v: [0.015, 0.022, 0.03] },
  bloom: { t: ["poison", "grass"], v: [2, 3, 4] }, // not longer: poison takes 1/12 of the HP a turn in VS fights (measured 155 there, 114 in the League and Rifts)
  railgun: { t: ["steel", "electric"], v: [1.4, 1.7, 2] },
  echo: { t: ["normal", "ghost"], v: [0.1, 0.16, 0.24] },
  void: { t: ["dark", "ghost"], v: [0.2, 0.35, 0.5] }, // measured 127 against enemies that boost themselves, nothing against the others
  paradox: { t: ["fairy", "dragon"], v: [1.2, 1.35, 1.5] },
  forge: { t: ["fire", "steel"], v: [0.03, 0.05, 0.07] },
  bedrock: { t: ["ground", "rock"], v: [0.3, 0.22, 0.15] },
  foresight: { t: ["dark", "psychic"], v: [1, 2, 3] },
  frost: { t: ["ghost", "ice"], v: [0.05, 0.08, 0.12] },
  perfect: { t: ["flying", "fighting"], v: [0.1, 0.16, 0.24] },
  lastBreath: { t: ["bug", "fighting"], v: [0.25, 0.4, 0.6] },
  swarm: { t: ["flying", "bug"], v: [0.02, 0.035, 0.05] },
  nectar: { t: ["fairy", "grass"], v: [0.08, 0.13, 0.19] },
  corrosion: { t: ["steel", "poison"], v: [0.1, 0.16, 0.24] },
  grounding: { t: ["electric", "ground"], v: [0.12, 0.18, 0.25] },
  updraft: { t: ["dragon", "flying"], v: [0.12, 0.18, 0.25] },
  luckyStar: { t: ["fairy", "normal"], v: [0.01, 0.15, 0.3] },
  soulLink: { t: ["ghost", "psychic"], v: [0.3, 0.45, 0.6] },
  shell: { t: ["rock", "bug"], v: [0.15, 0.25, 0.35] },
}
const EVO_STRAIN_RISK = [0, 30, 50] // % of collapse when reaching level 1, 2, 3; -5 per compatibility point
const EVO_STRAIN_TIME = 20 * 60 // seconds to try a pair; a reinforcement takes the time of a normal operation
const evoStrainKey = (a, b) => [a, b].sort().join("+")
const EVO_STRAIN_BY = Object.fromEntries(Object.entries(EVO_STRAINS).map(([k, s]) => [evoStrainKey(...s.t), k]))
let evoGeneMode = "genes", evoStrainPick = { pair: null, item: null }

function evoStrainState() { const s = evoState(); return (s.strains ||= { on: {}, found: {}, tried: {}, rest: {} }) }
function evoStrainResting(id) { return Math.max(0, (evoStrainState().rest[id] || 0) - Date.now()) }
function evoStrainOf(id) { const s = evoStrainState().on[id]; return s && EVO_STRAINS[s.k] ? s : null }
function evoStrainText(k, l) {
  const v = EVO_STRAINS[k].v[l - 1], mult = ["thermal", "railgun", "paradox"].includes(k), raw = ["bloom", "foresight"].includes(k)
  return t("sx.d." + k, { v: raw ? v : k === "magma" ? v * 10 : mult ? Math.round((v - 1) * 100) : Math.round(v * 1000) / 10 })
}

// ---- in combat ----
let evoStrainRun = { id: null, hits: 0, foeHits: 0, foeTaken: 0, store: 0, saved: {} }
function evoStrainActive() {
  if (!ceBondsApply()) return null
  const id = evoPsActiveId(), s = id && evoStrainOf(id)
  if (!s || /^(zone|rogue):/.test(evoEquippedCard(id)?.uid || "")) return null
  if (evoStrainRun.id !== id) Object.assign(evoStrainRun, { id, hits: 0, foeHits: 0, foeTaken: 0, store: 0 })
  return { id, k: s.k, v: EVO_STRAINS[s.k].v[s.l - 1], p: pkmn[id], r: evoStrainRun }
}
function evoStrainHeal(p, share) { if (p.playerHp > 0) p.playerHp = Math.min(p.playerHpMax, p.playerHp + p.playerHpMax * share) }
function evoStrainAttack(dmg, type) {
  const s = dmg > 0 && evoStrainActive()
  if (!s) return dmg
  const { k, v, p, r } = s
  r.hits++; r.foeHits++
  if (k === "thermal" && r.hits % 3 === 0) return dmg * v
  if (k === "magma") { const m = 1 + Math.min(1.5, r.store * v); r.store = 0; return dmg * m }
  if (k === "conductor") barProgressWild = Math.max(0, barProgressWild - v * 100)
  if (k === "swamp" && p.playerHp < p.playerHpMax / 2) evoStrainHeal(p, v)
  if (k === "bloom" && r.foeHits === 1) moveBuff("wild", "poisoned", undefined, v)
  if (k === "railgun" && r.foeHits === 1) return dmg * v
  if ((k === "echo" || k === "perfect") && Math.random() < v) return dmg * 2
  if (k === "void" && Math.random() < v) for (const b in wildBuffs) if (/up[12]$/.test(b)) wildBuffs[b] = 0
  if (k === "paradox" && typeEffectiveness(type, pkmn[saved.currentPkmn].type) < 1) return dmg * v
  if (k === "forge") return dmg * (1 + v * Math.min(5, r.foeHits - 1))
  if (k === "frost" && Math.random() < v) moveBuff("wild", "freeze", undefined, 1)
  if (k === "lastBreath" && p.playerHp < p.playerHpMax * 0.35) return dmg * (1 + v)
  if (k === "swarm") return dmg * (1 + v * evoPsBench().length)
  if (k === "corrosion" && Math.random() < v) { moveBuff("wild", "defdown1"); moveBuff("wild", "sdefdown1") }
  return dmg
}
function evoStrainDefend(dmg, mv) {
  const s = dmg > 0 && evoStrainActive()
  if (!s) return dmg
  const { k, v, p, r } = s
  r.foeTaken++
  if (k === "steam" && Math.random() < v) dmg = 0
  if (k === "bedrock") dmg = Math.min(dmg, p.playerHpMax * v)
  if (k === "foresight" && r.foeTaken <= v) dmg *= 0.6
  if (k === "grounding" && mv?.split === "special") dmg *= 1 - v
  if (k === "updraft" && mv?.split === "physical") dmg *= 1 - v
  if (k === "shell" && p.playerHp > p.playerHpMax * 0.5) dmg *= 1 - v
  if (k === "soulLink" && Math.random() < v) moveBuff("wild", "confused", undefined, 3)
  if (k === "magma") r.store += dmg / p.playerHpMax
  if (k === "luckyStar" && dmg >= p.playerHp && p.playerHp > 0 && !r.saved[s.id]) { r.saved[s.id] = true; p.playerHp = p.playerHpMax * v; return 0 }
  return dmg
}

// ---- the machine ----
function evoStrainPairs(h, d) {
  const out = []
  for (const a of h.type) for (const b of d.type) { const key = evoStrainKey(a, b); if (a !== b && !out.some((x) => x.key === key)) out.push({ key, a, b }) }
  return out
}
// ---- Revival Herb: ends the 24 h rest (rejected donor, collapsed Strain); what was lost stays lost ----
function evoWakeRest(id) { return Math.max(evoGeneResting(id), evoStrainResting(id)) }
function evoWake(id) {
  if (!(item.revivalHerb.got > 0) || !evoWakeRest(id)) return false
  item.revivalHerb.got--
  delete saved.geneticRest?.[id]; delete evoStrainState().rest[id]
  saveGame()
  evoToast(`<span>${t("wk.done", { name: format(id) })}</span>`, "gold")
  return true
}
function evoWakeBtn(id) { return item.revivalHerb.got > 0 && evoWakeRest(id) ? `<div class="evo-btn small evo-wake" onclick="evoWakeTap('${id}')"><img src="${itemImg("revivalHerb")}" alt=""> ${t("wk.btn")} ×${item.revivalHerb.got}</div>` : "" }
function evoWakeTap(id) { if (evoWake(id)) { evoPopClose(); evoGeneRender(); if (document.getElementById("item-menu").style.display === "flex") updateItemBag() } }
function evoWakeList() { // from the bag
  const ids = [...new Set([...Object.keys(saved.geneticRest || {}), ...Object.keys(evoStrainState().rest)])].filter((id) => pkmn[id] && evoWakeRest(id))
  evoPopup(`<h3>${format("revivalHerb")}</h3>${ids.length ? `<div class="evo-gene-items evo-wake-list">${ids.map((id) => `<div>${evoSprite(id, 2.6)}<span><b>${format(id)}</b><small>${t("gx.rest", { h: Math.ceil(evoWakeRest(id) / 3600e3) })}</small></span>${evoWakeBtn(id)}</div>`).join("")}</div>` : `<p>${t("wk.none")}</p>`}`)
  document.querySelector("#evo-pop .evo-tuto-foot .evo-btn").textContent = t("close")
}
function evoStrainRisk(l, compat) { return l <= 1 ? 0 : EVO_STRAIN_RISK[l - 1] - 5 * compat }
// What the pair in the machine can do: "up" (reinforce) or a pair of types to try.
function evoStrainPlan() {
  const pair = evoGenePair(); if (!pair) return null
  const [h, d] = pair, cur = evoStrainOf(h.id), st = evoStrainState(), compat = evoGeneCompat(h, d).n
  const pairs = evoStrainPairs(h, d).filter((x) => !cur || EVO_STRAIN_BY[x.key] !== cur.k), up = cur && cur.l < 3 && d.type.some((x) => EVO_STRAINS[cur.k].t.includes(x))
  let pick = evoStrainPick.pair
  if (!(pick === "up" ? up : pairs.some((x) => x.key === pick && !st.tried[x.key]))) pick = up ? "up" : pairs.find((x) => !st.tried[x.key])?.key || null
  const it = pick === "up" && evoStrainPick.item && item.stableSerum.got > 0 ? "stableSerum" : null
  return { h, d, cur, pairs, up, pick, item: it, risk: pick === "up" ? evoStrainRisk(cur.l + 1, compat) : 0, time: pick === "up" ? evoGeneTime(h) : EVO_STRAIN_TIME }
}
function evoStrainStart(sure) {
  const p = evoStrainPlan()
  if (!p || !p.pick || saved.geneticOperation !== undefined || p.h.level !== 100 || evoGeneResting(p.d.id) || evoStrainResting(p.h.id)) return false
  if (p.pick !== "up" && p.cur && !sure) {
    evoPopup(`<h3>${t("sx.replace")}</h3><p>${t("sx.replaceTxt", { name: t("sx.n." + p.cur.k) })}</p>`)
    document.querySelector("#evo-pop .evo-tuto-foot").innerHTML = `<a class="evo-tuto-skip" onclick="evoPopClose()">${t("close")}</a><b class="evo-btn warn" onclick="evoPopClose(); evoStrainStart(true)">${t("sx.try")}</b>`
    return false
  }
  if (p.item) item[p.item].got--
  saved.geneticPlan = { strain: p.pick, item: p.item, riskS: p.risk, roll: Math.random() * 100 } // drawn now: a reload changes nothing
  evoStrainPick = { pair: null, item: null }
  afkSecondsGenetics = 0
  saved.geneticOperation = saved.geneticOperationTotal = p.time
  setGeneticMenu(); saveGame()
  return true
}
function evoStrainFinish() {
  const p = saved.geneticPlan, pair = evoGenePair()
  if (!p?.strain || saved.geneticOperation > 1) return null
  saved.geneticPlan = undefined; saved.geneticOperation = undefined; saved.geneticPokerus = false
  if (!pair) { saved.geneticHost = undefined; setGeneticMenu(); return null }
  const [h, d] = pair, st = evoStrainState(), cur = evoStrainOf(h.id)
  let kind = "ok", title, txt = ""
  if (p.strain !== "up") {
    const k = EVO_STRAIN_BY[p.strain]
    if (!k) { st.tried[p.strain] = 1; kind = "none"; title = t("sx.nothing"); txt = t("sx.nothingTxt", { a: format(p.strain.split("+")[0]), b: format(p.strain.split("+")[1]) }) }
    else { title = t(st.found[k] ? "sx.made" : "sx.new", { name: t("sx.n." + k) }); st.found[k] ||= 1; st.on[h.id] = { k, l: 1 }; txt = evoStrainText(k, 1) }
  } else if (cur && p.roll >= p.riskS) {
    cur.l = Math.min(3, cur.l + 1); st.found[cur.k] = Math.max(st.found[cur.k] || 1, cur.l)
    title = `${t("sx.n." + cur.k)} ${"★".repeat(cur.l)}`; txt = evoStrainText(cur.k, cur.l)
  } else if (cur && p.item === "stableSerum") { // the serum saves it: one level down at worst, no rest
    kind = "mut"; cur.l = Math.max(1, cur.l - 1); title = t("sx.held"); txt = t("sx.heldTxt", { name: t("sx.n." + cur.k), l: cur.l })
  } else if (cur) {
    kind = "rej"; delete st.on[h.id]; st.rest[h.id] = Date.now() + EVO_GENE_REST
    title = t("sx.collapse"); txt = t("sx.collapseTxt", { name: format(h.id), s: t("sx.n." + cur.k) })
  }
  ;(saved.geneticRest ||= {})[d.id] = Date.now() + EVO_GENE_REST
  saved.geneticSample = undefined
  setGeneticMenu(); saveGame()
  evoPopup(`<div class="evo-gene-end ${kind}"><img class="sprite-trim" src="img/pkmn/${h.shiny ? "shiny" : "sprite"}/${h.id}.png" alt=""><h3>${title || ""}</h3><p>${txt}</p></div>`)
  return kind
}
const evoStrainType = (x) => `<i class="evo-strain-t" style="background:${returnTypeColor(x)}">${format(x)}</i>`
function evoStrainTabs() {
  const n = Object.keys(evoStrainState().found).length, lock = saved.geneticOperation !== undefined
  return `<div class="evo-strain-tabs">${["genes", "strain"].map((m) => `<span class="${evoGeneMode === m ? "on" : ""} ${lock && evoGeneMode !== m ? "off" : ""}" onclick="evoStrainTab('${m}')">${t("sx.tab." + m)}</span>`).join("")}<span onclick="evoGenodex()">${t("sx.dex")} ${n}/${Object.keys(EVO_STRAINS).length}</span></div>`
}
function evoStrainTab(m) { if (saved.geneticOperation === undefined) { evoGeneMode = m; evoGeneRender() } }
function evoStrainChoose(k) { evoStrainPick.pair = k; evoGeneRender() }
function evoStrainSerum() { evoStrainPick.item = evoStrainPick.item ? null : "stableSerum"; evoGeneRender() }
function evoStrainRender(el, start) {
  const plan = saved.geneticPlan, p = evoStrainPlan()
  start.classList.remove("off")
  if (!p) { start.classList.add("off"); el.innerHTML = `${evoStrainTabs()}<p class="evo-gene-hint">${t(saved.geneticHost ? "sx.pickDonor" : "gx.pickHost")}</p>`; return }
  const compat = evoGeneCompat(p.h, p.d).n, st = evoStrainState(), pick = plan ? plan.strain : p.pick, risk = plan ? plan.riskS : p.risk
  document.getElementById("genetics-compat-text").textContent = `${t("gx.compat")} ${compat}/3`
  document.getElementById("genetics-bar-compatibility").style.width = `${compat / 3 * 100}%`
  const head = p.cur ? `<div class="evo-strain-cur"><b>${t("sx.n." + p.cur.k)} ${"★".repeat(p.cur.l)}${"☆".repeat(3 - p.cur.l)}</b><small>${evoStrainText(p.cur.k, p.cur.l)}</small></div>` : ""
  const row = (id, body, off) => `<div class="evo-strain-row ${pick === id ? "on" : ""} ${off ? "off" : ""}" ${off || plan ? "" : `onclick="evoStrainChoose('${id}')"`}>${body}</div>`
  const rows = (p.up ? row("up", `<b>${t("sx.up", { l: p.cur.l + 1 })}</b><small>${evoStrainText(p.cur.k, p.cur.l + 1)}</small>`) : "")
    + p.pairs.map((x) => { const k = EVO_STRAIN_BY[x.key], known = k && st.found[k]
      return row(x.key, `<span>${evoStrainType(x.a)} × ${evoStrainType(x.b)}</span><b>${known ? t("sx.n." + k) : st.tried[x.key] ? t("sx.nope") : "???"}</b>${known ? `<small>${evoStrainText(k, 1)}</small>` : ""}`, st.tried[x.key]) }).join("")
  const serum = pick === "up" && !plan && item.stableSerum.got > 0 ? `<div class="evo-gene-row"><b>${t("gx.r.item")}</b><div><span class="evo-gene ${p.item ? "on" : ""}" onclick="evoStrainSerum()"><img src="${itemImg("stableSerum")}" alt=""> ${format("stableSerum")}</span></div></div>` : ""
  const bar = pick === "up" ? `<div class="evo-gene-bar"><i class="ok" style="width:${100 - risk}%"></i><i class="rej" style="width:${risk}%"></i></div><div class="evo-gene-odds"><span class="ok"><b>${100 - risk}%</b> ${t("gx.ok")}</span><span class="rej"><b>${risk}%</b> ${t("sx.collapse")}</span></div>` : ""
  const rest = evoStrainResting(p.h.id) || evoGeneResting(p.d.id)
  el.innerHTML = `${evoStrainTabs()}${head}${rows || `<p class="evo-gene-hint">${t("sx.same")}</p>`}${serum}${bar}<p class="evo-gene-hint">${plan ? "" : rest ? t("gx.rest", { h: Math.ceil(rest / 3600e3) }) : pick ? `${t("sx.price")} · ${returnHMS(p.time)}` : ""}</p>${plan ? "" : evoWakeBtn(p.h.id) || evoWakeBtn(p.d.id)}`
  if (!plan && (!pick || rest || p.h.level !== 100)) start.classList.add("off")
}
function evoGenodex() {
  const st = evoStrainState(), own = (k) => Object.keys(st.on).filter((id) => st.on[id].k === k && pkmn[id])
  evoPopup(`<h3>${t("sx.dex")} <small>${Object.keys(st.found).length}/${Object.keys(EVO_STRAINS).length}</small></h3><p>${t("sx.how")}</p><div class="evo-genodex">${Object.entries(EVO_STRAINS).map(([k, s]) => st.found[k]
    ? `<div><span>${s.t.map(evoStrainType).join("")}</span><b>${t("sx.n." + k)}</b><small>${evoStrainText(k, st.found[k])}</small>${own(k).length ? `<em>${own(k).slice(0, 6).map((id) => `<span data-pkmn-editor="${id}">${evoSprite(id, 1.8)}</span>`).join("")}</em>` : ""}</div>`
    : `<div class="off"><span>${evoStrainType(s.t[0])}<i class="evo-strain-t">?</i></span><b>???</b></div>`).join("")}</div>`)
  document.querySelector("#evo-pop .evo-tuto-foot .evo-btn").textContent = t("close")
}

{
  const render = evoGeneRender
  evoGeneRender = function () {
    const plan = saved.geneticPlan
    if (saved.geneticOperation !== undefined) evoGeneMode = plan?.strain ? "strain" : "genes"
    render.apply(this, arguments)
    const el = document.getElementById("evo-genes")
    if (!el || evoGeneOld()) return
    if (evoGeneMode === "genes") el.insertAdjacentHTML("afterbegin", evoStrainTabs())
  }
  const start = evoGeneStart, finish = evoGeneFinish
  evoGeneStart = function () { return evoGeneMode === "strain" ? evoStrainStart() : start.apply(this, arguments) }
  evoGeneFinish = function () { return saved.geneticPlan?.strain ? evoStrainFinish() : finish.apply(this, arguments) }

  const spawn = evoAfterSpawn
  evoAfterSpawn = function () { // a new opponent: its counters restart, Nectar heals after a defeated one
    const s = evoStrainRun.id && evoStrainActive()
    if (s?.k === "nectar" && s.r.foeHits) evoStrainHeal(s.p, s.v)
    evoStrainRun.foeHits = evoStrainRun.foeTaken = 0
    return spawn.apply(this, arguments)
  }
  const init = initialiseArea
  initialiseArea = function () { evoStrainRun = { id: null, hits: 0, foeHits: 0, foeTaken: 0, store: 0, saved: {} }; return init.apply(this, arguments) }

  const inject = injectPreviewTeam
  injectPreviewTeam = function () { // a collapsed Pokémon cannot fight for 24 h (lent ones can)
    const lent = saved.currentPreviewTeam === "evoRogue" || evoState().socRun?.loan
    const out = lent ? [] : Object.values(saved.previewTeams[saved.currentPreviewTeam] || {}).map((s) => s?.pkmn).filter((id) => id && evoStrainResting(id))
    if (out.length) return evoPopup(`<h3>${t("sx.collapse")}</h3><p>${out.map((id) => t("sx.restOne", { name: format(id), h: Math.ceil(evoStrainResting(id) / 3600e3) }) + evoWakeBtn(id)).join("<br>")}</p>`)
    return inject.apply(this, arguments)
  }
  const tip = tooltipData
  tooltipData = function (category, id) { // the Strain on the Pokémon's sheet
    const r = tip.apply(this, arguments), box = document.getElementById("pkmn-editor-type")
    if (category === "pkmnEditor" && box) {
      document.getElementById("evo-strain-tag")?.remove()
      const s = evoStrainOf(id)
      if (s) box.insertAdjacentHTML("afterend", `<div id="evo-strain-tag" onclick="evoGenodex()"><b>${t("sx.n." + s.k)} ${"★".repeat(s.l)}</b><small>${evoStrainText(s.k, s.l)}</small></div>`)
    }
    return r
  }
}
