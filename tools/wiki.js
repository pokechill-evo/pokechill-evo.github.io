// Generates wiki pages from the real game data (booted headless), in the game's own translations.
// Usage: node tools/wiki.js [fr|en]  (default: both). Output: wiki/<lang>/docs/generated/*.md (git-ignored, rebuilt in CI). No sprites are embedded.
const fs = require("fs");
const path = require("path");
const { bootGame } = require("./harness");

const L = {
  fr: { ok: "Données confirmées", gen: "Page générée automatiquement depuis le code du jeu. Les étoiles de stats vont de 1 à 6 ; les valeurs internes ne sont pas affichées en jeu, par choix de l'auteur.", pk: "Pokémon", stats: "Stats : PV Atq Déf AtqS DéfS Vit (en étoiles).", types: "Types", st: "Stats", ha: "Talent caché", sig: "Signature", obt: "Obtention", mv: "Capacités", mv1: "Capacité", ty: "Type", cat: "Catégorie", pow: "Puissance", rar: "Rareté", eff: "Effet", ab: "Talents", ab1: "Talent", it: "Objets", it1: "Objet", desc: "Description", ar: "Zones sauvages", ar1: "Zone", lv: "Niveau", sp: "Apparitions", rot: "Les zones tournent toutes les 12 h (UTC).", physical: "physique", special: "spéciale", status: "statut" },
  en: { ok: "Confirmed data", gen: "Page generated from the game code. Stat stars go from 1 to 6; internal values are not shown in game, by the author's choice.", pk: "Pokémon", stats: "Stats: HP Atk Def SpA SpD Spe (in stars).", types: "Types", st: "Stats", ha: "Hidden ability", sig: "Signature", obt: "Obtained in", mv: "Moves", mv1: "Move", ty: "Type", cat: "Category", pow: "Power", rar: "Rarity", eff: "Effect", ab: "Abilities", ab1: "Ability", it: "Items", it1: "Item", desc: "Description", ar: "Wild areas", ar1: "Area", lv: "Level", sp: "Spawns", rot: "Areas rotate every 12 h (UTC).", physical: "physical", special: "special", status: "status" },
};

async function build(lang) {
  const T = L[lang];
  const OUT = path.join(__dirname, "..", "wiki", lang, "docs", "generated");
  const { window: w, close } = await bootGame();
  w.localStorage.setItem("evo.lang", lang);
  const data = w.eval(`(() => {
    const txt = f => { try { const s = typeof f === "function" ? f() : f; return String(s ?? "").replace(/<[^>]*>/g, "").replace(/\\s+/g, " ").trim() } catch (e) { return "" } };
    const name = id => { try { return format(id) } catch (e) { return id } };
    const STAT = ["hp","atk","def","satk","sdef","spe"];
    return {
      pkmn: Object.values(pkmn).filter(p => !p.hidden).map(p => ({ n: name(p.id), t: p.type.map(name).join(" / "),
        s: STAT.map(k => p.bst[k]).join(" "), ha: p.hiddenAbility ? name(p.hiddenAbility.id) : "", sig: p.signature ? name(p.signature.id) : "",
        o: p.tagObtainedIn || "" })),
      move: Object.values(move).map(m => ({ n: name(m.id), t: name(m.type), sp: m.split, p: m.power, r: m.rarity ?? "", i: txt(m.info) })),
      ability: Object.values(ability).map(a => ({ n: name(a.id), t: (a.type || []).map(name).join(" / "), r: a.rarity ?? "", i: txt(a.info) })),
      item: Object.values(item).map(i => ({ n: name(i.id), ty: i.type || "", i: txt(i.info) })),
      areas: Object.values(areas).filter(a => a.type === "wild").map(a => ({ n: name(a.id || ""), l: a.level ?? "",
        sp: Object.entries(a.spawns || {}).map(([k, v]) => k + ": " + v.map(p => name(p.id)).join(", ")).join(" — ") })),
    };
  })()`);
  close();

  const esc = s => String(s).replace(/\|/g, "\\|");
  const table = (head, rows) => `| ${head.join(" | ")} |\n|${head.map(() => "---").join("|")}|\n` + rows.map(r => `| ${r.map(esc).join(" | ")} |`).join("\n") + "\n";
  const banner = `!!! success "${T.ok}"\n    ${T.gen}\n\n`;
  const byName = (a, b) => a.n.localeCompare(b.n);

  fs.mkdirSync(OUT, { recursive: true });
  const pages = {
    "pokemon.md": `# ${T.pk} (${data.pkmn.length})\n\n${banner}${T.stats}\n\n` +
      table([T.pk, T.types, T.st, T.ha, T.sig, T.obt], data.pkmn.sort(byName).map(p => [p.n, p.t, p.s, p.ha, p.sig, p.o])),
    "moves.md": `# ${T.mv} (${data.move.length})\n\n${banner}` +
      table([T.mv1, T.ty, T.cat, T.pow, T.rar, T.eff], data.move.sort(byName).map(m => [m.n, m.t, T[m.sp] || m.sp, m.p, m.r, m.i])),
    "abilities.md": `# ${T.ab} (${data.ability.length})\n\n${banner}` +
      table([T.ab1, T.types, T.rar, T.eff], data.ability.sort(byName).map(a => [a.n, a.t, a.r, a.i])),
    "items.md": `# ${T.it} (${data.item.length})\n\n${banner}` +
      table([T.it1, T.cat, T.desc], data.item.sort(byName).map(i => [i.n, i.ty, i.i])),
    "wild-areas.md": `# ${T.ar} (${data.areas.length})\n\n${banner}${T.rot}\n\n` +
      table([T.ar1, T.lv, T.sp], data.areas.map(a => [a.n, a.l, a.sp])),
  };
  for (const [f, c] of Object.entries(pages)) fs.writeFileSync(path.join(OUT, f), c);
  console.log(`wiki ${lang}:`, Object.entries(pages).map(([f, c]) => `${f} ${c.length}B`).join(", "));
}

(async () => {
  for (const lang of process.argv[2] ? [process.argv[2]] : ["fr", "en"]) await build(lang);
  process.exit(0);
})();
