// ---- Pokechill Evo: languages ----
// Centralised translation for the ORIGINAL game's texts, without rewriting its scripts:
//  1. names: format(id) returns official localised names (scripts/evo/lang/fr-names.js, from PokeAPI)
//     or the project's names for game-specific content (EVO_FR_CUSTOM_NAMES in fr-text.js);
//  2. descriptions: every move / ability / item info() is translated as a template;
//  3. interface: text nodes and title/placeholder attributes are translated as they appear.
// A template is the English text with numbers -> {0},{1}… and HTML tags -> ⟨a⟩,⟨b⟩…, so one entry
// covers every value. Evo's own texts use t() and NOTE: scripts/evo/lang/strings.js.
// Adding a language = one names file + one text file + one flag below.

const EVO_LANGS = {
  fr: { label: "Français", flag: `<svg viewBox="0 0 3 2"><rect width="1" height="2" fill="#0055A4"/><rect x="1" width="1" height="2" fill="#fff"/><rect x="2" width="1" height="2" fill="#EF4135"/></svg>` },
  en: { label: "English", flag: `<svg viewBox="0 0 60 30"><clipPath id="evo-uk"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z"/></clipPath><path d="M0,0 v30 h60 v-30 z" fill="#012169"/><path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" stroke-width="6"/><path d="M0,0 L60,30 M60,0 L0,30" clip-path="url(#evo-uk)" stroke="#C8102E" stroke-width="4"/><path d="M30,0 v30 M0,15 h60" stroke="#fff" stroke-width="10"/><path d="M30,0 v30 M0,15 h60" stroke="#C8102E" stroke-width="6"/></svg>` },
}

function evoTemplate(str) {
  const tags = [], nums = []
  const key = String(str).split(/(<[^>]+>)/).map((part, i) => {
    if (i % 2) { tags.push(part); return `⟨${String.fromCharCode(97 + tags.length - 1)}⟩` }
    return part.replace(/\d+(?:\.\d+)?/g, (m) => { nums.push(m); return `{${nums.length - 1}}` })
  }).join("").replace(/\s+/g, " ").trim()
  return { key, tags, nums }
}
function evoFill(tpl, tags, nums) {
  return tpl.replace(/\{(\d+)\}/g, (_, i) => nums[i] ?? "").replace(/⟨([a-z])⟩/g, (_, c) => tags[c.charCodeAt(0) - 97] ?? "")
}

// Translates any English game text (plain or HTML). Unknown text is returned unchanged.
function evoTr(str) {
  if (evoLang() === "en" || str == null || str === "") return str
  const s = String(str)
  const { key, tags, nums } = evoTemplate(s)
  const fr = EVO_FR_TEXT[key]
  if (fr !== undefined) {
    const lead = s.match(/^\s*/)[0], trail = s.match(/\s*$/)[0]
    return lead + evoFill(fr, tags, nums) + trail
  }
  for (const [re, rep] of EVO_FR_PATTERNS) {
    const m = re.exec(s.trim())
    if (m) return rep.replace(/\{(\d)\}/g, (_, i) => evoTr(m[i])) // captured names are translated too
  }
  return s
}

// Sentences built around names (names are already translated by format()).
const EVO_FR_PATTERNS = [
  [/^(.+) has learnt (.+)!$/, "{1} a appris {2} !"],
  [/^(.+) is now level (\d+)!$/, "{1} est maintenant au niveau {2} !"],
  [/^Select a pokemon to teach (.+)$/, "Choisissez un Pokémon à qui apprendre {1}"],
  [/^lvl (\d+)$/, "N. {1}"],
]

function evoName(id) {
  if (evoLang() !== "fr") return null
  const n = EVO_FR_NAMES
  const c = typeof EVO_FR_CUSTOM_NAMES === "object" ? EVO_FR_CUSTOM_NAMES : {}
  if (c[id]) return c[id]
  for (const k of ["pkmn", "move", "ability", "item", "type"]) if (n[k][id]) return n[k][id]
  let m
  if ((m = /^(.+)Tm$/.exec(id)) && (n.move[m[1]] || c[m[1]])) return `CT ${n.move[m[1]] || c[m[1]]}`
  if ((m = /^(.+)Memory$/.exec(id)) && (n.ability[m[1]] || c[m[1]])) return `Mémoire ${n.ability[m[1]] || c[m[1]]}`
  return null
}

{
  const original = window.format
  window.format = function (input) {
    const fr = evoName(input)
    if (fr) return fr
    const en = original(input)
    return evoLang() === "fr" ? EVO_FR_TEXT[evoTemplate(en).key] ?? en : en
  }
  for (const dict of [move, ability, item]) for (const id in dict) {
    const o = dict[id]
    if (typeof o.info !== "function") continue
    const info = o.info
    o.info = function () { return evoTr(info.apply(this, arguments)) }
  }
}

// ---- interface text, as it appears ----
const evoTranslated = new WeakMap()
function evoTranslateNode(node) {
  if (node.nodeType === 3) {
    const v = node.nodeValue
    if (!v || !/[A-Za-z]/.test(v) || evoTranslated.get(node) === v) return
    const fr = evoTr(v)
    evoTranslated.set(node, fr)
    if (fr !== v) node.nodeValue = fr
    return
  }
  if (node.nodeType !== 1 || node.tagName === "SCRIPT" || node.tagName === "STYLE") return
  for (const a of ["title", "placeholder"]) if (node.hasAttribute?.(a)) { const v = node.getAttribute(a), fr = evoTr(v); if (fr !== v) node.setAttribute(a, fr) }
  for (const c of node.childNodes) evoTranslateNode(c)
}
function evoStartTranslator() {
  if (evoLang() === "en") return
  document.documentElement.lang = evoLang()
  evoTranslateNode(document.body)
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === "characterData") evoTranslateNode(m.target)
      else if (m.type === "attributes") evoTranslateNode(m.target)
      else for (const n of m.addedNodes) evoTranslateNode(n)
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["title", "placeholder"] })
}

// ---- language picker: first launch, and Settings > Language ----
function evoLanguagePicker(firstLaunch) {
  if (document.getElementById("evo-lang")) return
  const el = document.createElement("div")
  el.id = "evo-lang"
  el.innerHTML = `<div class="evo-lang-box"><div class="evo-lang-title">Pokechill Evo</div>
    <div class="evo-lang-sub">Choose your language · Choisissez votre langue</div>
    <div class="evo-lang-flags">${Object.entries(EVO_LANGS).map(([k, l]) => `<button class="evo-flag ${evoLang() === k && !firstLaunch ? "on" : ""}" onclick="evoSetLanguage('${k}')">${l.flag}<span>${l.label}</span></button>`).join("")}</div>
    ${firstLaunch ? "" : `<div class="evo-lang-close" onclick="document.getElementById('evo-lang').remove()">✕</div>`}</div>`
  document.body.appendChild(el)
}
function evoSetLanguage(lang) {
  const changed = localStorage.getItem("evo.lang") !== lang
  localStorage.setItem("evo.lang", lang)
  document.getElementById("evo-lang")?.remove()
  if (changed) { try { saveGame() } catch (e) {} location.reload() }
}

window.addEventListener("load", () => {
  if (!localStorage.getItem("evo.lang")) evoLanguagePicker(true)
  evoStartTranslator()
})

// 17/12: the Pokedex and Dictionary searches match the French names too (they only knew the English ids), with
// or without accents, in both languages. Every Fuse index built after this point gets the extra names.
const evoPlain = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
function evoSearchNames(id) {
  const n = EVO_FR_NAMES, c = typeof EVO_FR_CUSTOM_NAMES === "object" ? EVO_FR_CUSTOM_NAMES : {}
  const fr = c[id] || n.pkmn[id] || n.move[id] || n.ability[id] || n.item[id]
  return fr ? [id, fr, evoPlain(fr)] : id
}
if (typeof Fuse === "function") {
  const BaseFuse = Fuse
  window.Fuse = Fuse = function (list, opts) {
    if (opts?.keys) opts = { ...opts, keys: opts.keys.map((k) => (k?.name === "name" && typeof k.getFn === "function" ? { ...k, getFn: (o) => evoSearchNames(o.id) } : k)) }
    return new BaseFuse(list, opts)
  }
  Object.assign(Fuse, BaseFuse)
}
