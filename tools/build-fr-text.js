// Builds scripts/evo/lang/fr-text.js (EVO_FR_TEXT: English template -> French) from:
//  tools/i18n/fr-manual-*.json (hand-written), tools/i18n/fr.json (model-drafted descriptions, validated),
//  official names (every English display name -> official French name) and composed names
//  ("Event M. Blastoise", "Vs Gym Leader Brock", "Victory Road II"...). Hand-written always wins.
const fs = require("fs")
const { bootGame } = require("./harness.js")
// Deterministic fixes for the model draft: official terms inside tagged keywords, house vocabulary, French punctuation.
function polish(en, fr, terms) {
  const spans = (s) => [...s.matchAll(/⟨[a-z]⟩([^⟨]+)⟨[a-z]⟩/g)]
  const enSpans = spans(en)
  let i = 0
  fr = fr.replace(/(⟨[a-z]⟩)([^⟨]+)(⟨[a-z]⟩)/g, (all, a, txt, b) => { const src = enSpans[i++]?.[1]; return src && terms[src.trim()] ? a + terms[src.trim()] + b : all })
  const rules = [
    [/Pokémon de (Fer|Acier)\b/g, "Pokémon de type Acier"], [/Pokémon de Roches?\b/g, "Pokémon de type Roche"], [/Pokémon de (Combat|Dragon|Feu|Fée|Plante|Poison|Psy|Spectre|Eau|Glace|Sol|Vol|Insecte|Normal|Électrik|Ténèbres)\b/g, "Pokémon de type $1"],
    [/(la grêle|la pluie|le soleil|la tempête de sable|la neige) (⟨[a-z]⟩⟨[a-z]⟩[^⟨]+⟨[a-z]⟩⟨[a-z]⟩)/gi, "la météo $2"],
    [/\bdes mouvements\b/g, "des capacités"], [/\bles mouvements\b/g, "les capacités"], [/\bLes mouvements\b/g, "Les capacités"], [/\bun mouvement\b/g, "une capacité"], [/\bdu mouvement\b/g, "de la capacité"], [/\bce mouvement\b/g, "cette capacité"], [/\bmouvements\b/g, "capacités"], [/\bmouvement\b/g, "capacité"],
    [/effets négatifs des statuses/g, "altérations d'état"], [/\bstatuses\b/g, "statuts"],
    [/\ble temps météorologique/g, "la météo"], [/\bdu temps météorologique/g, "de la météo"], [/temps météorologique/g, "météo"], [/super-effectifs?|super-efficaces?/gi, "super efficace"], [/\bTypes\b/g, "types"],
    [/^Lorsque tenu ?:/, "Tenu :"], [/ ?%/g, " %"], [/(\S) ?([:;!?])(?=\s|$)/g, "$1 $2"],
  ]
  for (const [re, to] of rules) fr = fr.replace(re, to)
  return fr
}

const read = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : {})
;(async () => {
  const { window: w, close } = await bootGame()
  const ids = read("tools/i18n/fr-ids.json")
  const names = w.eval(`(() => {
    const o = {}, ids = ${JSON.stringify(ids)}
    for (const k of ["pkmn", "move", "ability", "item"]) for (const id in eval(k)) {
      localStorage.setItem("evo.lang", "en"); const en = format(id)
      localStorage.setItem("evo.lang", "fr"); const fr = ids[id] || evoName(id)
      if (fr && en !== fr) o[en] = fr
    }
    localStorage.setItem("evo.lang", "en")
    return o
  })()`)
  close()
  const manual = Object.assign({}, ...fs.readdirSync("tools/i18n").filter((f) => f.startsWith("fr-manual")).map((f) => read("tools/i18n/" + f)))
  const nm = (s) => manual[s] || names[s] || s
  const classes = { "Youngster": "Gamin", "Aroma Lady": "Aromanie", "Bug Catcher": "Scout", "Gym Leader": "Champion d'Arène", "Black Belt": "Karatéka", "School Kid": "Écolier", "Rocket Grunt": "Sbire Rocket", "Swimmer": "Nageur", "Veteran": "Vétéran", "Clown": "Clown", "Twin Trainers": "Jumelles", "Ace Trainer": "Topdresseur", "Elite Trainer": "Dresseuse d'élite", "Elite Four": "Conseil 4", "Team Leader": "Chef de team", "Master Trainer": "Dresseur Maître", "Ultra Entity": "Ultra-Entité", "Legend Trainer": "Dresseur Légende", "Pokemon Professor": "Professeur" }
  const people = { Brock: "Pierre", Misty: "Ondine", Lorelei: "Olga", Flint: "Adrien", Lance: "Peter", Cyrus: "Hélio", Ghetsis: "Ghetis", Archie: "Arthur", Maxie: "Max", Colress: "Nikolaï", Steven: "Pierre Rochard", Geeta: "Alisma", Nemona: "Menzi", Alder: "Goyah", Wallace: "Marc", Lusamine: "Elsa-Mina", Lillie: "Lilie", Dawn: "Aurore", Brendan: "Brice", Ash: "Sacha", Oak: "Chen", Phoebe: "Spectra", Poppy: "Popi", Morty: "Mortimer", Roark: "Pierrick", Nessa: "Donna", "Lt Surge": "Major Bob", Roxie: "Strykna", Sabrina: "Morgane", Blaine: "Auguste", Marnie: "Rosemary", Skyla: "Carolina", Opal: "Sally", Burgh: "Artie", Candice: "Gladys", Clay: "Bardane", Korrina: "Cornélia", Olivia: "Alyxia", Siebold: "Narcisse", Lucian: "Lucio", Crispin: "Rubesto", Larry: "Okuba", Sidney: "Damien", Drake: "Aragon", Lacey: "Lisane", Bertha: "Terry", Bruno: "Aldo", Acerola: "Margie", Kieran: "Kassis", Penny: "Pania", Leon: "Tarak", Diantha: "Dianthéa" }
  const person = (s) => people[s] || s
  const out = { ...names }
  for (const en of Object.keys(read(process.argv[2] || "../en-keys.json"))) {
    let m, fr
    if ((m = /^(.+) (I{1,3})$/.exec(en)) && manual[m[1]]) fr = `${manual[m[1]]} ${m[2]}`
    else if ((m = /^Event M\. (.+)$/.exec(en))) fr = `Événement Méga-${nm(m[1]).replace(/^Méga-/, "")}`
    else if ((m = /^Event (.+)$/.exec(en))) fr = `Événement ${nm(m[1])}`
    else if ((m = /^Dimension (.+)$/.exec(en))) fr = `Dimension ${nm(m[1].replace(/^M\. /, "Mega "))}`.replace("Rift", "Faille")
    else if ((m = /^Secret (.+)$/.exec(en))) fr = `${nm(m[1])} secret`
    else if ((m = /^Frontier (.+)$/.exec(en))) fr = `Zone de Combat : ${manual[m[1]] || person(m[1])}`
    else if ((m = /^Vs (.+)$/.exec(en))) { const c = Object.keys(classes).find((k) => m[1].startsWith(k + " ") || m[1].startsWith(k + "{")); fr = c ? `VS ${classes[c]} ${person(m[1].slice(c.length).trim())}`.replace(" {0}", "{0}") : `VS ${m[1]}` }
    else if ((m = /^New Dungeon: (.+)$/.exec(en))) fr = `Nouveau donjon : ${manual[m[1]] || m[1]}`
    if (fr) out[en] = fr
  }
  const drafted = read("tools/i18n/fr.json")
  for (const en in drafted) out[en] = polish(en, drafted[en], { ...names, ...manual })
  Object.assign(out, manual)
  const js = "// Generated by tools/build-fr-text.js — edit tools/i18n/*.json, not this file.\nconst EVO_FR_TEXT = " + JSON.stringify(out, null, 0).replace(/","/g, '",\n"') + "\nconst EVO_FR_CUSTOM_NAMES = " + JSON.stringify(ids) + "\n"
  fs.writeFileSync("scripts/evo/lang/fr-text.js", js)
  console.log("entries", Object.keys(out).length)
  process.exit(0)
})()
