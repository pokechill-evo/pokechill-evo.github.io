// Generates reference saves with the ORIGINAL game code (Pokechill 5.0), so save
// compatibility tests use authentic data instead of hand-written JSON.
// Usage: node tools/make-fixtures.js <path-to-original-pokechill-checkout>
const fs = require("fs");
const path = require("path");
const { bootGame } = require("./harness");

const originalRoot = process.argv[2];
if (!originalRoot) { console.error("usage: node tools/make-fixtures.js <original checkout>"); process.exit(1); }
const out = path.join(__dirname, "..", "tests", "fixtures");
fs.mkdirSync(out, { recursive: true });

async function make(name, script) {
  const { window, errors, close } = await bootGame({ root: path.resolve(originalRoot) });
  if (errors.length) throw new Error(errors.join("\n"));
  window.eval(script);
  window.eval("saveGame()");
  const raw = window.localStorage.getItem("gameData");
  fs.writeFileSync(path.join(out, name), raw);
  console.log(name, raw.length, "bytes, version", JSON.parse(raw).saved.version);
  close();
}

(async () => {
  // Fresh game right after picking a starter (what most new players have).
  await make("save-v5.0-starter.json", `
    item.miracleSeed.got++; givePkmn(pkmn.turtwig, 10); updatePreviewTeam();
  `);

  // A progressed game: many species, shinies, IVs, nicknames, held items, defeated trainers,
  // tags, currency. Built only with the game's own functions and fields.
  await make("save-v5.0-midgame.json", `
    item.charcoal.got++; givePkmn(pkmn.litten, 10); updatePreviewTeam();
    const ids = Object.keys(pkmn).filter((k, i) => i % 23 === 0).slice(0, 60);
    ids.forEach((id, n) => {
      givePkmn(pkmn[id], 5 + (n * 7) % 96);
      pkmn[id].ivs = { hp: n % 7, atk: (n + 1) % 7, def: (n + 2) % 7, satk: (n + 3) % 7, sdef: (n + 4) % 7, spe: (n + 5) % 7 };
      if (n % 9 === 0) pkmn[id].shiny = true;
      if (n % 11 === 0) pkmn[id].nickname = "Chill" + n;
      if (n % 13 === 0) pkmn[id].hiddenAbilityUnlocked = true;
    });
    pkmn.incineroar.caught = 1; pkmn.incineroar.level = 100;
    for (const i of ["bottleCap", "rareCandy", "charcoal", "mysticWater", "leftovers", "autoRefightTicket"]) if (item[i]) item[i].got = 17;
    let beaten = 0; for (const a in areas) { if (areas[a].type === "vs" && beaten < 12) { areas[a].defeated = true; beaten++ } }
    saved.version = 5.0; saved.tagSystemTags = [];
  `);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
