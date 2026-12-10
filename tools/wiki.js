// Generates wiki pages from the real game data (booted headless). Usage: node tools/wiki.js
// Output: wiki/docs/generated/*.md (git-ignored, rebuilt in CI). No sprites are embedded.
const fs = require("fs");
const path = require("path");
const { bootGame } = require("./harness");

const OUT = path.join(__dirname, "..", "wiki", "docs", "generated");

(async () => {
  const { window: w, close } = await bootGame();
  const data = w.eval(`(() => {
    const txt = f => { try { const s = typeof f === "function" ? f() : f; return String(s ?? "").replace(/<[^>]*>/g, "").replace(/\\s+/g, " ").trim() } catch (e) { return "" } };
    const name = id => { try { return format(id) } catch (e) { return id } };
    const STAT = ["hp","atk","def","satk","sdef","spe"];
    return {
      pkmn: Object.values(pkmn).filter(p => !p.hidden).map(p => ({ n: name(p.id), t: p.type.join(" / "),
        s: STAT.map(k => p.bst[k]).join(" "), ha: p.hiddenAbility ? name(p.hiddenAbility.id) : "", sig: p.signature ? name(p.signature.id) : "",
        o: p.tagObtainedIn || "" })),
      move: Object.values(move).map(m => ({ n: name(m.id), t: m.type, sp: m.split, p: m.power, r: m.rarity ?? "", i: txt(m.info) })),
      ability: Object.values(ability).map(a => ({ n: name(a.id), t: (a.type || []).join(" / "), r: a.rarity ?? "", i: txt(a.info) })),
      item: Object.values(item).map(i => ({ n: name(i.id), ty: i.type || "", i: txt(i.info) })),
      areas: Object.values(areas).filter(a => a.type === "wild").map(a => ({ n: name(a.id || ""), l: a.level ?? "",
        sp: Object.entries(a.spawns || {}).map(([k, v]) => k + ": " + v.map(p => name(p.id)).join(", ")).join(" — ") })),
    };
  })()`);
  close();

  const esc = s => String(s).replace(/\|/g, "\\|");
  const table = (head, rows) => `| ${head.join(" | ")} |\n|${head.map(() => "---").join("|")}|\n` + rows.map(r => `| ${r.map(esc).join(" | ")} |`).join("\n") + "\n";
  const banner = "!!! success \"Données confirmées\"\n    Page générée automatiquement depuis le code du jeu (CE 6.0). Les étoiles de stats vont de 1 à 6 ; les valeurs internes ne sont pas affichées en jeu, par choix de l'auteur.\n\n";
  const byName = (a, b) => a.n.localeCompare(b.n);

  fs.mkdirSync(OUT, { recursive: true });
  const pages = {
    "pokemon.md": `# Pokémon (${data.pkmn.length})\n\n${banner}Stats : PV Atq Déf AtqS DéfS Vit (en étoiles).\n\n` +
      table(["Pokémon", "Types", "Stats", "Talent caché", "Signature", "Obtention"], data.pkmn.sort(byName).map(p => [p.n, p.t, p.s, p.ha, p.sig, p.o])),
    "moves.md": `# Attaques (${data.move.length})\n\n${banner}` +
      table(["Attaque", "Type", "Catégorie", "Puissance", "Rareté", "Effet"], data.move.sort(byName).map(m => [m.n, m.t, m.sp, m.p, m.r, m.i])),
    "abilities.md": `# Talents (${data.ability.length})\n\n${banner}` +
      table(["Talent", "Types", "Rareté", "Effet"], data.ability.sort(byName).map(a => [a.n, a.t, a.r, a.i])),
    "items.md": `# Objets (${data.item.length})\n\n${banner}` +
      table(["Objet", "Catégorie", "Description"], data.item.sort(byName).map(i => [i.n, i.ty, i.i])),
    "wild-areas.md": `# Zones sauvages (${data.areas.length})\n\n${banner}Les zones tournent toutes les 12 h (UTC).\n\n` +
      table(["Zone", "Niveau", "Apparitions"], data.areas.map(a => [a.n, a.l, a.sp])),
  };
  for (const [f, c] of Object.entries(pages)) fs.writeFileSync(path.join(OUT, f), c);
  console.log("wiki:", Object.entries(pages).map(([f, c]) => `${f} ${c.length}B`).join(", "));
  process.exit(0);
})();
