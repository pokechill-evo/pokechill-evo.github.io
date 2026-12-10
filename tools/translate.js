// Drafts French for the English templates collected by tools/collect-en.js, with a local model
// (Ollama, qwen2.5:7b) constrained by an official-terminology glossary, then validates each line:
// identical {n} / ⟨x⟩ placeholders, non-empty, not left in English. Reviewed entries live in
// tools/i18n/fr.json (the cache: re-running only drafts missing keys); scripts/evo/lang/fr-text.js
// is generated from it. Usage: node tools/translate.js <en-keys.json>
const fs = require("fs")
const CACHE = "tools/i18n/fr.json"
const GLOSSARY = `Pokemon=Pokémon; HP=PV; Attack=Attaque; Defense=Défense; Special Attack / Sp. Atk=Attaque Spéciale / Atq. Spé.; Special Defense / Sp. Def=Défense Spéciale / Déf. Spé.; Speed=Vitesse; move=capacité; ability=talent; hidden ability=talent caché; held item=objet tenu; damage=dégâts; critical hit=coup critique; wild Pokemon=Pokémon sauvage; area=zone; team=équipe; Burn/Burned=Brûlure/brûlé; Poison/Poisoned=Poison/empoisonné; Paralysis=Paralysie; Sleep=Sommeil; Freeze/Frozen=Gel/gelé; Confusion/Confused=Confusion/confus; Sunny=Soleil; Rainy/Rain=Pluie; Sandstorm=Tempête de sable; Hail=Grêle; Misty Terrain=Champ Brumeux; Grassy Terrain=Champ Herbu; Electric Terrain=Champ Électrifié; Psychic Terrain=Champ Psychique; Shiny=chromatique; TM=CT; Rare Candy=Super Bonbon; Bottle Cap=Capsule d'Argent; Golden Bottle Cap=Capsule d'Or; Ability Patch=Patch Talent; Ability Capsule=Pilule Talent; Mega Stone=Méga-Gemme; Z-Crystal=Cristal Z; Berry=Baie; Dungeon=Donjon; Raid=Raid; Battle Frontier=Zone de Combat; Mystery Gift=Cadeau Mystère; Poke-Mart=Boutique; Pokedex=Pokédex; Genetics=Génétique; Dojo=Dojo; STAB=bonus de type (STAB); IV=IV; EXP=Exp.; level=niveau; types: Normal=Normal, Fire=Feu, Water=Eau, Grass=Plante, Electric=Électrik, Ice=Glace, Fighting=Combat, Poison=Poison, Ground=Sol, Flying=Vol, Psychic=Psy, Bug=Insecte, Rock=Roche, Ghost=Spectre, Dragon=Dragon, Dark=Ténèbres, Steel=Acier, Fairy=Fée, Stellar=Stellaire.`
const SYSTEM = `You localise a calm idle Pokemon fan game from English to French. Use official French Pokemon terminology: ${GLOSSARY}
Rules: natural, concise French as in official games; vouvoiement for the player; keep every placeholder {0} {1} ⟨a⟩ ⟨b⟩ exactly, same count, in a sensible position; translate place and item names descriptively; keep proper nouns of characters as they are; never add explanations.
Examples: "Hits {0}-{1} times" -> "Frappe {0} à {1} fois"; "Power doubles if the target is Paralyzed" -> "La puissance double si la cible est paralysée"; "Decreases enemy Speed by {0}%" -> "Baisse la Vitesse de l'ennemi de {0} %"; "{0}% chance to inflict ⟨a⟩Burn⟨b⟩" -> "{0} % de chances d'infliger ⟨a⟩Brûlure⟨b⟩"; "Attacks x{0} faster than usual" -> "Attaque x{0} plus vite que d'habitude"; "Switches to the next party member" -> "Passe au membre suivant de l'équipe".
You receive a JSON object {id: english}. Answer ONLY a JSON object {id: french} with the same ids.`

const toks = (s) => (s.match(/\{\d+\}|⟨[a-z]⟩/g) || []).sort().join()
const ENGLISH = /\b(the|and|with|when|your|this|that|of|to|is|are|by|for|will|from|each)\b/i
function valid(en, fr) {
  if (typeof fr !== "string" || !fr.trim()) return false
  if (toks(en) !== toks(fr)) return false
  if (en.split(" ").length > 3 && ENGLISH.test(fr)) return false
  return true
}
async function ask(batch) {
  const r = await fetch("http://127.0.0.1:11434/api/chat", { method: "POST", body: JSON.stringify({ model: "qwen2.5:7b", stream: false, format: "json", options: { temperature: 0.2 }, messages: [{ role: "system", content: SYSTEM }, { role: "user", content: JSON.stringify(batch) }] }) })
  return JSON.parse((await r.json()).message.content)
}
;(async () => {
  const keys = Object.keys(JSON.parse(fs.readFileSync(process.argv[2], "utf8")))
  const fr = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, "utf8")) : {}
  let todo = keys.filter((k) => !(k in fr))
  for (let pass = 0; pass < 3 && todo.length; pass++) {
    const size = pass === 0 ? 12 : 1
    for (let i = 0; i < todo.length; i += size) {
      const batch = Object.fromEntries(todo.slice(i, i + size).map((k, j) => [String(j), k]))
      try {
        const res = await ask(batch)
        for (const [j, en] of Object.entries(batch)) if (valid(en, res[j])) fr[en] = res[j].trim()
      } catch (e) { console.error("batch failed", e.message) }
      fs.writeFileSync(CACHE, JSON.stringify(fr, null, 1))
      console.error(`pass ${pass} ${Math.min(i + size, todo.length)}/${todo.length}`)
    }
    todo = todo.filter((k) => !(k in fr))
  }
  console.error("untranslated:", todo.length)
  fs.writeFileSync("tools/i18n/untranslated.json", JSON.stringify(todo, null, 1))
})()
