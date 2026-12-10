// Collects the English texts the FR table must cover: move/ability/item descriptions (as templates),
// area/misc names, static interface text and literal text inside the scripts' HTML templates.
// Output: JSON {key: kind} on stdout. Used by tools/translate.js.
const fs = require("fs")
const { bootGame } = require("./harness.js")
;(async () => {
  const { window: w, close } = await bootGame()
  const out = w.eval(`(() => {
    localStorage.setItem("evo.lang", "en")
    const o = {}
    const hasFr = (id) => { localStorage.setItem("evo.lang", "fr"); const r = evoName(id); localStorage.setItem("evo.lang", "en"); return r }
    const add = (s, kind) => { if (!s || !/[A-Za-z]{2}/.test(s)) return; const k = evoTemplate(s).key; if (k && !(k in o)) o[k] = kind }
    for (const [name, dict] of [["move", move], ["ability", ability], ["item", item]]) for (const id in dict) { try { if (typeof dict[id].info === "function") add(dict[id].info(), name + "Info") } catch (e) {} }
    for (const id in areas) { if (!hasFr(id)) add(format(id), "name") }
    for (const k of ["move","ability","item"]) for (const id in eval(k)) if (!hasFr(id)) add(format(id), k + "Name")
    for (const id in pkmn) if (!hasFr(id)) add(format(id), "pkmnName")
    const walk = (n) => { if (n.nodeType === 3) add(n.nodeValue, "ui"); else if (n.nodeType === 1 && !/SCRIPT|STYLE/.test(n.tagName)) { for (const a of ["title","placeholder"]) if (n.getAttribute && n.getAttribute(a)) add(n.getAttribute(a), "ui"); n.childNodes.forEach(walk) } }
    walk(document.body)
    return o
  })()`)
  for (const f of fs.readdirSync("scripts").filter((f) => f.endsWith(".js"))) {
    const src = fs.readFileSync("scripts/" + f, "utf8")
    for (const m of src.matchAll(/>([^<>{}`"]*[A-Za-z]{3}[^<>{}`"]*)</g)) {
      const s = m[1].replace(/\$$/, "").trim()
      if (s && !/[=;()]|\|\||&&/.test(s)) { const k = w.eval(`evoTemplate(${JSON.stringify(s)}).key`); if (!(k in out)) out[k] = "script" }
    }
  }
  process.stdout.write(JSON.stringify(out, null, 1))
  close(); process.exit(0)
})()
