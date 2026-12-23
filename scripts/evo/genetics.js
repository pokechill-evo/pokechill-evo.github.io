// ---- Genetics v2 (22/12, design validated by the owner): pick the genes, see the risk, choose the aiding item first ----
// Every gene picked adds Instability; compatibility lowers it. Three outcomes, their odds shown before the start:
// success (every gene), mutation (one gene, +1 star somewhere, -1 elsewhere), rejection (nothing, the donor rests 24 h).
// The host always goes back to level 1 and now keeps its learnt moves. Nobody is ever consumed.
// An operation started before this version (no saved.geneticPlan) ends with the old rules, in the old screen.
const EVO_GENE_STATS = ["hp", "atk", "def", "satk", "sdef", "spe"]
const EVO_GENE_BASE = [55, 35, 15, 0] // by compatibility
const EVO_GENE_DIV = { D: 0, C: 3, B: 6, A: 9, S: 12, SS: 15, SSS: 18 }
const EVO_GENE_CAP = { S: 5, SS: 4, SSS: 3 } // best IV a strong host can receive, as before
const EVO_GENE_COST = { D: 1, C: 3, B: 4, A: 5, S: 6, SS: 7, SSS: 8 } // x10 minutes, as before
const EVO_GENE_SHINY = [100, 96, 80, 0] // total Instability of a lone shiny gene: the old 4 % and 20 %
const EVO_GENE_REST = 24 * 3600e3
const EVO_GENE_ITEMS = ["powerWeight", "powerBracer", "powerBelt", "powerLens", "powerBand", "powerAnklet", "machoBrace", "lockCapsule", "destinyKnot", "everstone", "stableSerum"]
const EVO_GENE_POWER = { powerWeight: "hp", powerBracer: "atk", powerBelt: "def", powerLens: "satk", powerBand: "sdef", powerAnklet: "spe" }
let evoGenePick = { iv: [], mv: [], ab: false, sh: false, item: null }, evoGeneKey = ""

function evoGeneResting(id) { return Math.max(0, (saved.geneticRest?.[id] || 0) - Date.now()) }
function evoGeneOld() { return saved.geneticOperation !== undefined && !saved.geneticPlan }
function evoGenePair() { const h = pkmn[saved.geneticHost], d = pkmn[saved.geneticSample]; return h && d ? [h, d] : null }

// Compatibility 0-3 with its reasons, same rules as before. fam: the host's family when already known (finder).
function evoGeneCompat(h, d, fam) {
  if ((fam || getEvolutionFamily(h)).has(d) || (!fam && getEvolutionFamily(d).has(h))) return { n: 3, why: ["family"] }
  const why = h.type.filter((x) => d.type.includes(x)).map((x) => "type:" + x)
  if (d.id === "ditto") why.push("ditto")
  if (h.pokerus) why.push("pokerus")
  return { n: Math.min(3, why.length), why }
}
// What this donor can give to this host.
function evoGeneOffer(h, d, compat = evoGeneCompat(h, d)) {
  const div = returnPkmnDivision(h), cap = EVO_GENE_CAP[div] || 6, sharesType = compat.why.some((x) => x !== "pokerus")
  const iv = {}
  for (const s of EVO_GENE_STATS) { const to = Math.min(cap, d.ivs[s]); if (to > h.ivs[s]) iv[s] = [h.ivs[s], to] }
  const mv = (d.movepool || []).filter((m) => move[m] && !h.movepool.includes(m) && (move[m].moveset !== undefined || h.eggMove?.id === m
    || (["B", "C", "D"].includes(div) && item.replicatorUpgradeE.got > 0 && compat.n >= 2)))
  const ab = sharesType && d.ability && d.ability !== h.ability && d.ability !== h.hiddenAbility?.id ? d.ability : null
  return { iv, mv, ab, sh: !!d.shiny && !h.shiny && !h.hidden && compat.n > 0, fam: compat.why[0] === "family", div, compat }
}
function evoGeneWeight(kind, id, o, it) {
  if (kind === "iv") { const w = 10 + 4 * (o.iv[id][1] - o.iv[id][0]); return EVO_GENE_POWER[it] === id ? 0 : it === "machoBrace" ? Math.round(w / 2) : w }
  if (kind === "mv") { const w = move[id].moveset === undefined ? 30 : 20; return it === "lockCapsule" ? w / 2 : w }
  if (kind === "ab") return it === "destinyKnot" ? 0 : [20, 20, 30, 40][ability[o.ab]?.rarity || 3]
  return o.fam ? 0 : EVO_GENE_SHINY[o.compat.n] - EVO_GENE_BASE[o.compat.n] - EVO_GENE_DIV[o.div]
}
function evoGeneRisk(o, p) {
  let n = EVO_GENE_BASE[o.compat.n] + EVO_GENE_DIV[o.div]
  for (const s of p.iv) n += evoGeneWeight("iv", s, o, p.item)
  for (const m of p.mv) n += evoGeneWeight("mv", m, o, p.item)
  if (p.ab) n += evoGeneWeight("ab", null, o, p.item)
  if (p.sh) n += evoGeneWeight("sh", null, o, p.item)
  const bad = Math.min(100, n)
  let rej = Math.round(bad * 0.45)
  if (p.item === "everstone") rej = Math.round(rej / 2)
  if (p.item === "stableSerum") rej = 0
  return { n, ok: 100 - bad, mut: bad - rej, rej }
}
// Keeps only the genes this pair really offers.
function evoGeneClean(o, p) {
  return { iv: p.iv.filter((s) => o.iv[s]), mv: p.mv.filter((m) => o.mv.includes(m)), ab: !!(p.ab && o.ab), sh: !!(p.sh && o.sh), item: item[p.item]?.got > 0 ? p.item : null }
}
function evoGeneTime(h) { const m = 10 * EVO_GENE_COST[returnPkmnDivision(h)]; return (item.replicatorUpgradeS.got > 0 ? Math.max(10, m - 30) : m) * 60 }

function evoGeneStart() {
  const pair = evoGenePair()
  if (!pair || saved.geneticOperation !== undefined || pair[0].level !== 100 || evoGeneResting(pair[1].id)) return false
  const o = evoGeneOffer(...pair), p = evoGeneClean(o, evoGenePick), risk = evoGeneRisk(o, p)
  if (risk.ok <= 0) return false
  if (p.item) item[p.item].got--
  // the outcome is drawn now: reloading the page at the end changes nothing
  saved.geneticPlan = { ...p, fam: o.fam, risk, roll: Math.random() * 100 }
  afkSecondsGenetics = 0
  saved.geneticOperation = saved.geneticOperationTotal = evoGeneTime(pair[0])
  setGeneticMenu(); saveGame()
  return true
}
function evoGeneAbort() {
  if (!saved.geneticPlan) return
  if (saved.geneticPlan.item && item[saved.geneticPlan.item]) item[saved.geneticPlan.item].got++
  saved.geneticPlan = undefined; saved.geneticOperation = undefined; saved.geneticPokerus = false
  setGeneticMenu(); saveGame()
}
function evoGeneFinish() {
  const p = saved.geneticPlan, pair = evoGenePair()
  if (!p || saved.geneticOperation > 1) return null
  saved.geneticPlan = undefined; saved.geneticOperation = undefined; saved.geneticPokerus = false
  if (!pair) { saved.geneticHost = undefined; setGeneticMenu(); return null }
  const [h, d] = pair, o = evoGeneOffer(h, d), out = [], shiny = h.shiny
  const kind = p.roll < p.risk.ok ? "ok" : p.roll < p.risk.ok + p.risk.mut ? "mut" : "rej"
  const add = (cls, txt) => out.push([cls, txt]), star = (s, n) => { h.ivs[s] += n; add(n > 0 ? "up" : "down", `${t("stat." + s)} ${n > 0 ? "+" : "−"}${Math.abs(n)} ★`) }
  h.level = 1; h.exp = 1
  const genes = [...p.iv.map((s) => ["iv", s]), ...p.mv.map((m) => ["mv", m]), ...(p.ab ? [["ab"]] : []), ...(p.sh && !p.fam ? [["sh"]] : [])]
  const pass = kind === "ok" ? genes : kind === "mut" && genes.length ? [arrayPick(genes)] : []
  for (const [k, id] of pass) {
    if (k === "iv" && o.iv[id]) star(id, o.iv[id][1] - h.ivs[id])
    if (k === "mv" && !h.movepool.includes(id)) {
      h.movepool.push(id)
      if (!(h.movepoolMemory ||= []).includes(id)) h.movepoolMemory.push(id) // Heart Scale
      add("up", format(id))
    }
    if (k === "ab" && o.ab) { h.ability = o.ab; add("up", format(o.ab)) }
    if (k === "sh" && !h.hidden) h.shiny = true
  }
  if (p.sh && p.fam && !h.hidden) h.shiny = true // same family: guaranteed, as before
  if (p.item === "everstone" && !pass.some(([k]) => k === "ab")) { const a = learnPkmnAbility(h.id, 10); if (a) { h.ability = a; add("up", format(a)) } }
  if (kind !== "rej" && !h.hidden && !h.shiny && rng(1 / 100)) h.shiny = true
  if (kind === "ok") for (const s of EVO_GENE_STATS) { // the old free boost, now only on a success
    let n = 0
    for (let k = 0; k < 7; k++) if (rng(0.2)) n++
    if (Math.min(6, n) > h.ivs[s]) star(s, Math.min(6, n) - h.ivs[s])
  }
  if (kind === "mut") {
    const kept = pass[0]?.[0] === "iv" ? pass[0][1] : null
    const up = arrayPick(EVO_GENE_STATS.filter((s) => h.ivs[s] < 6)), down = arrayPick(EVO_GENE_STATS.filter((s) => h.ivs[s] > 0 && s !== up && s !== kept))
    if (typeof up === "string") star(up, 1)
    if (typeof down === "string") star(down, -1)
  }
  if (kind === "rej") (saved.geneticRest ||= {})[d.id] = Date.now() + EVO_GENE_REST
  if (h.shiny && !shiny) add("up", "✦ " + t("gx.shiny"))
  h.dictionaryTagIvSum = EVO_GENE_STATS.reduce((a, s) => a + h.ivs[s], 0)
  saved.geneticHost = undefined
  if (kind === "rej") saved.geneticSample = undefined
  evoGeneKey = ""
  setGeneticMenu(); saveGame()
  evoPopup(`<div class="evo-gene-end ${kind}"><img class="sprite-trim" src="img/pkmn/${h.shiny ? "shiny" : "sprite"}/${h.id}.png" alt="" data-pkmn-editor="${h.id}"><h3>${t("gx." + kind)}</h3>
    ${out.map(([c, x]) => `<span class="${c}">${x}</span>`).join("")}<p>${kind === "rej" ? t("gx.rejTxt", { name: format(d.id) }) : out.length ? "" : t("gx.none")}</p></div>`)
  return kind
}

// ---- the screen ----
function evoGeneToggle(kind, id) {
  if (saved.geneticOperation !== undefined) return
  const p = evoGenePick
  if (kind === "iv" || kind === "mv") p[kind] = p[kind].includes(id) ? p[kind].filter((x) => x !== id) : [...p[kind], id]
  else p[kind] = !p[kind]
  evoGeneRender()
}
function evoGeneBar(r) { return `<div class="evo-gene-bar">${["ok", "mut", "rej"].map((k) => `<i class="${k}" style="width:${r[k]}%"></i>`).join("")}</div>
  <div class="evo-gene-odds">${["ok", "mut", "rej"].map((k) => `<span class="${k}"><b>${r[k]}%</b> ${t("gx." + k)}</span>`).join("")}</div>` }
function evoGeneRender() {
  const menu = document.getElementById("genetics-menu"); if (!menu) return
  let el = document.getElementById("evo-genes")
  if (!el) { el = document.createElement("div"); el.id = "evo-genes"; menu.querySelector(".genetics-overview").before(el) }
  const old = evoGeneOld()
  menu.classList.toggle("evo-gene-v2", !old)
  if (old) { el.innerHTML = ""; return }
  const start = document.getElementById("genetics-start"), pair = evoGenePair(), find = `<div class="evo-btn evo-gene-find" onclick="evoGeneFinder()">🔍 ${t("gx.find")}</div>`
  if (evoGeneMode === "strain") return evoStrainRender(el, start) // strains.js
  start.classList.remove("off")
  if (!pair) { start.classList.add("off"); el.innerHTML = `${find}<p class="evo-gene-hint">${t(saved.geneticHost ? "gx.pickDonor" : "gx.pickHost")}</p>`; return }
  const [h, d] = pair, o = evoGeneOffer(h, d), plan = saved.geneticPlan, key = h.id + "/" + d.id
  if (key !== evoGeneKey) { evoGeneKey = key; evoGenePick = { iv: [], mv: [], ab: false, sh: o.sh && o.fam, item: evoGenePick.item, ...evoGeneWish }; evoGeneWish = {} }
  if (!plan) evoGenePick = evoGeneClean(o, evoGenePick)
  const p = plan || evoGenePick, r = plan ? plan.risk : evoGeneRisk(o, p)
  document.getElementById("genetics-compat-text").textContent = `${t("gx.compat")} ${o.compat.n}/3`
  document.getElementById("genetics-bar-compatibility").style.width = `${o.compat.n / 3 * 100}%`
  const chip = (kind, id, label, help = "") => { const on = Array.isArray(p[kind]) ? p[kind].includes(id) : p[kind]
    return `<span class="evo-gene ${on ? "on" : ""}" ${help} onclick="evoGeneToggle('${kind}'${id ? `, '${id}'` : ""})">${label}${plan ? "" : `<small>+${evoGeneWeight(kind, id, o, p.item)}</small>`}</span>` }
  const row = (k, chips) => chips.length ? `<div class="evo-gene-row"><b>${t("gx.r." + k)}</b><div>${chips.join("")}</div></div>` : ""
  const why = o.compat.why.map((x) => x.startsWith("type:") ? format(x.slice(5)) : t("gx.w." + x))
  const rows = plan
    ? row("iv", p.iv.map((s) => chip("iv", s, t("stat." + s)))) + row("mv", p.mv.map((m) => chip("mv", m, format(m)))) + row("ab", p.ab ? [chip("ab", null, format(o.ab || d.ability))] : []) + row("sh", p.sh ? [chip("sh", null, "✦")] : [])
    : row("iv", EVO_GENE_STATS.filter((s) => o.iv[s]).map((s) => chip("iv", s, `${t("stat." + s)} ${o.iv[s][0]}→${o.iv[s][1]}`)))
      + row("mv", o.mv.map((m) => chip("mv", m, format(m), `data-move="${m}"`))) + row("ab", o.ab ? [chip("ab", null, format(o.ab), `data-ability="${o.ab}"`)] : []) + row("sh", o.sh ? [chip("sh", null, o.fam ? t("gx.sure") : "✦")] : [])
  const s = evoGeneTime(h), it = p.item
  el.innerHTML = `<div class="evo-gene-why">${why.length ? why.map((x) => `<span>${x}</span>`).join("") : `<span class="no">${t("gx.w.none")}</span>`}</div>
    ${plan ? "" : find}${rows || (plan ? "" : `<p class="evo-gene-hint">${t("gx.nothing")}</p>`)}
    <div class="evo-gene-row"><b>${t("gx.r.item")}</b><div><span class="evo-gene ${it ? "on" : ""}" onclick="evoGeneItems()">${it ? `<img src="${itemImg(it)}" alt=""> ${format(it)}` : t("gx.noItem")}</span></div></div>
    ${evoGeneBar(r)}<p class="evo-gene-hint">${plan ? "" : r.ok <= 0 ? t("gx.tooMuch") : `${t("gx.price")} · ${returnHMS(s)}`}</p>`
  if (!plan && (r.ok <= 0 || evoGeneResting(d.id) || h.level !== 100)) start.classList.add("off")
  if (!plan && evoGeneResting(d.id)) el.insertAdjacentHTML("beforeend", `<p class="evo-gene-hint">${t("gx.rest", { h: Math.ceil(evoGeneResting(d.id) / 3600e3) })}</p>${evoWakeBtn(d.id)}`)
}
function evoGeneItems() {
  if (saved.geneticOperation !== undefined) return
  const own = EVO_GENE_ITEMS.filter((i) => item[i].got > 0)
  evoPopup(`<h3>${t("gx.r.item")}</h3><div class="evo-gene-items">${own.map((i) => `<div onclick="evoGeneItem('${i}')"><img src="${itemImg(i)}" alt=""><span><b>${format(i)} ×${item[i].got}</b><small>${t("gx.i." + i)}</small></span></div>`).join("") || `<p>${t("gx.noOwn")}</p>`}
    ${own.length ? `<div onclick="evoGeneItem(null)"><span><b>${t("gx.noItem")}</b></span></div>` : ""}</div>`)
}
function evoGeneItem(i) { evoGenePick.item = i; evoPopClose(); evoGeneRender() }

// ---- the gene finder: which Pokemon has this move and / or this ability? ----
let evoGeneWish = {}
const evoGeneFold = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim()
function evoGeneByName(dict, txt) {
  const q = evoGeneFold(txt); if (!q) return null
  const ids = Object.keys(dict).filter((k) => dict[k].rarity !== undefined || dict === move), name = (k) => evoGeneFold(format(k))
  return ids.find((k) => name(k) === q || k.toLowerCase() === q) || ids.find((k) => q.length > 2 && name(k).startsWith(q)) || undefined
}
function evoGeneSearch(m, a) {
  const h = pkmn[saved.geneticHost], fam = h && getEvolutionFamily(h), res = { ready: [], can: [], wild: [] }
  if (!m && !a) return res
  const where = {}
  for (const id in areas) for (const tier of Object.values(areas[id].spawns || {})) for (const x of [].concat(tier)) if (x?.id && !(x.id in where)) where[x.id] = id
  const couldMove = (p) => p.signature?.id === m || (move[m].moveset && [1, 2, 3].includes(move[m].rarity) && (move[m].moveset.includes("all") || p.type.some((x) => move[m].moveset.includes(x))))
  const couldAb = (p) => ability[a].type && p.hiddenAbility?.id !== a && (ability[a].type.includes("all") || ability[a].type.some((x) => p.type.includes(x)))
  for (const id in pkmn) {
    const p = pkmn[id]; if (p === h || !p.type) continue
    const own = p.caught > 0, hasM = !m || (own && p.movepool?.includes(m)), hasA = !a || (own && p.ability === a)
    if (!(hasM || couldMove(p)) || !(hasA || couldAb(p))) continue
    if (!own) { if (where[id] && !p.hidden) res.wild.push({ id, area: where[id] }); continue }
    if (!hasM || !hasA) { res.can.push({ id, miss: [hasM ? null : m, hasA ? null : a].filter(Boolean) }); continue }
    const e = { id, rest: evoGeneResting(id) }
    if (h) { // same maths as the machine; ok = null when this host cannot take the wanted genes
      const o = evoGeneOffer(h, p, evoGeneCompat(h, p, fam))
      e.ok = (m && !o.mv.includes(m)) || (a && o.ab !== a) ? null : evoGeneRisk(o, { iv: [], mv: m ? [m] : [], ab: !!a, sh: false, item: evoGenePick.item }).ok
    }
    res.ready.push(e)
  }
  res.ready.sort((x, y) => (y.ok ?? -1) - (x.ok ?? -1))
  return res
}
function evoGeneFinder() {
  const list = (id, dict) => `<datalist id="${id}">${Object.keys(dict).filter((k) => dict[k].rarity !== undefined || dict === move).map((k) => `<option value="${format(k).replace(/"/g, "&quot;")}">`).join("")}</datalist>`
  evoPopup(`<h3>${t("gx.find")}</h3><div class="evo-gene-q"><input id="evo-gf-m" list="evo-gf-ml" placeholder="${t("gx.qm")}" autocomplete="off"><input id="evo-gf-a" list="evo-gf-al" placeholder="${t("gx.qa")}" autocomplete="off"></div>
    ${list("evo-gf-ml", move)}${list("evo-gf-al", ability)}<div id="evo-gf-r" class="evo-gene-res"></div>`)
  document.querySelector("#evo-pop .evo-tuto-foot .evo-btn").textContent = t("close")
  for (const i of ["evo-gf-m", "evo-gf-a"]) document.getElementById(i).addEventListener("input", evoGeneResults)
  evoGeneResults()
}
function evoGeneResults() {
  const val = (i) => document.getElementById(i).value, el = document.getElementById("evo-gf-r")
  const m = evoGeneByName(move, val("evo-gf-m")), a = evoGeneByName(ability, val("evo-gf-a"))
  if (m === undefined || a === undefined) { el.innerHTML = `<p>${t("gx.unknown")}</p>`; return }
  if (!m && !a) { el.innerHTML = `<p>${t("gx.type")}</p>`; return }
  const r = evoGeneSearch(m, a), max = 24
  const cell = (id, sub, click = "", cls = "") => `<div class="${cls}" data-pkmn="${id}" ${click}>${evoSprite(id, 2.6)}<b>${format(id)}</b><small>${sub}</small></div>`
  const block = (k, items) => items.length ? `<h4>${t("gx.f." + k)} <small>${items.length}</small></h4><div>${items.slice(0, max).join("")}</div>${items.length > max ? `<p>${t("gx.more", { n: items.length - max })}</p>` : ""}` : ""
  el.innerHTML = `<p><b>${[m, a].filter(Boolean).map((x) => format(x)).join(" + ")}</b></p>`
    + block("ready", r.ready.map((e) => cell(e.id, e.rest ? t("gx.rest", { h: Math.ceil(e.rest / 3600e3) }) : e.ok === undefined ? "" : e.ok === null || e.ok <= 0 ? t("gx.cant") : e.ok + "%", e.rest || saved.geneticOperation !== undefined ? "" : `onclick="evoGeneUse('${e.id}', ${m ? `'${m}'` : null}, ${!!a})"`, e.rest || e.ok === null || e.ok <= 0 ? "dim" : "")))
    + block("can", r.can.map((e) => cell(e.id, m && a ? e.miss.map((x) => format(x)).join(", ") : "", "", "dim")))
    + block("wild", r.wild.map((e) => cell(e.id, format(e.area), "", "dim")))
    + (r.ready.length + r.can.length + r.wild.length ? "" : `<p>${t("gx.nobody")}</p>`)
}
function evoGeneUse(id, m, a) {
  saved.geneticSample = id; evoGeneWish = { mv: m ? [m] : [], ab: a }; evoGeneKey = ""
  evoPopClose(); setGeneticMenu()
  if (!saved.geneticHost) evoGeneWish = { mv: m ? [m] : [], ab: a } // kept until a host is chosen
}

{
  const base = setGeneticMenu
  setGeneticMenu = function () {
    if (saved.geneticPlan && saved.geneticOperation === undefined) saved.geneticPlan = undefined
    const r = base.apply(this, arguments)
    evoGeneRender()
    return r
  }
}
document.addEventListener("click", (e) => { // the Start / Abort / Finish button, before the old handler
  if (!e.target.closest?.("#genetics-start") || evoGeneOld()) return
  e.stopPropagation()
  if (saved.geneticOperation === undefined) evoGeneStart()
  else if (saved.geneticOperation <= 1) evoGeneFinish()
  else {
    evoPopup(`<h3>${t("gx.abort")}</h3><p>${t("gx.abortTxt")}</p>`)
    document.querySelector("#evo-pop .evo-tuto-foot").innerHTML = `<a class="evo-tuto-skip" onclick="evoPopClose()">${t("close")}</a><b class="evo-btn warn" onclick="evoPopClose(); evoGeneAbort()">${t("gx.abortYes")}</b>`
  }
}, true)
for (const i of EVO_GENE_ITEMS) if (item[i]) item[i].info = () => t("gx.i." + i)
guide.genetics.description = () => t("gx.help")
guide.compatibility.description = () => t("gx.compatHelp")
guide.powerCost.description = () => t("gx.powerHelp")
