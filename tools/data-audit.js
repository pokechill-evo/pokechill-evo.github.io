// Scans the live game data (booted from the real scripts) for broken references
// and missing assets. Prints a JSON report; exits 1 when "errors" is non-empty.
// Usage: node tools/data-audit.js [--json]
const fs = require("fs");
const path = require("path");
const { bootGame, ROOT } = require("./harness");

// Known pre-existing issues are listed here so CI only fails on NEW breakage.
// Each entry must reference the audit item that tracks it.
const KNOWN = new Set(require("./data-audit.known.json"));

function fileExistsExactCase(rel) {
  // GitHub Pages is case-sensitive; Windows/macOS file systems usually are not.
  const parts = rel.split("/");
  let dir = ROOT;
  for (const p of parts) {
    let entries;
    try { entries = fs.readdirSync(dir); } catch { return false; }
    if (!entries.includes(p)) return false;
    dir = path.join(dir, p);
  }
  return true;
}

async function main() {
  const { window, errors: bootErrors, close } = await bootGame();
  const { pkmn, move, ability, item, areas } = window.eval("({pkmn, move, ability, item, areas})");
  const issues = [];
  const add = (code, id, detail) => issues.push({ code, id, detail, key: `${code}:${id}` });

  // --- Pokémon ---
  for (const id in pkmn) {
    const p = pkmn[id];
    if (p.id !== id) add("PKMN_ID_MISMATCH", id, p.id);
    if (!Array.isArray(p.type) || p.type.length === 0) add("PKMN_NO_TYPE", id);
    if (!p.bst || ["hp", "atk", "def", "satk", "sdef", "spe"].some((s) => typeof p.bst[s] !== "number")) add("PKMN_BAD_BST", id);
    if ("hiddenAbility" in p && p.hiddenAbility === undefined) add("PKMN_HA_UNDEFINED", id);
    if ("signature" in p && p.signature === undefined) add("PKMN_SIGNATURE_UNDEFINED", id);
    if (typeof p.evolve === "function") {
      let evo;
      try { evo = p.evolve(); } catch (e) { add("PKMN_EVOLVE_THROWS", id, e.message); continue; }
      for (const k in evo) {
        const e = evo[k];
        if (!e || !e.pkmn) add("PKMN_EVOLVE_TARGET_UNDEFINED", id, k);
        if (e && "item" in e && !e.item) add("PKMN_EVOLVE_ITEM_UNDEFINED", id, k);
      }
    }
    if (!fileExistsExactCase(`img/pkmn/sprite/${id}.png`)) add("ASSET_SPRITE_MISSING", id);
    if (!fileExistsExactCase(`img/pkmn/shiny/${id}.png`)) add("ASSET_SHINY_MISSING", id);
  }

  // --- Moves ---
  for (const id in move) {
    const m = move[id];
    if (!m.type) add("MOVE_NO_TYPE", id);
    if (m.info !== undefined && typeof m.info === "function") {
      try { m.info(); } catch (e) { add("MOVE_INFO_THROWS", id, e.message); }
    }
  }

  // --- Abilities ---
  for (const id in ability) {
    const a = ability[id];
    if (typeof a.info === "function") {
      try { a.info(); } catch (e) { add("ABILITY_INFO_THROWS", id, e.message); }
    }
  }

  // --- Items ---
  for (const id in item) {
    const it = item[id];
    if (typeof it.info === "function") {
      try {
        const txt = String(it.info());
        // Float artefacts like 1.4000000000000001 (community PR #33)
        if (/\d\.\d*0000000\d/.test(txt) || /\d\.\d*9999999\d/.test(txt)) add("ITEM_FLOAT_ARTEFACT", id, txt.slice(0, 120));
      } catch (e) { add("ITEM_INFO_THROWS", id, e.message); }
    }
    // Icon path rules mirror explore.js updateItemBag(): TMs share an icon,
    // memories use img/items/<image>Memory.png, decor lives in img/decor/.
    const icon = it.type === "memory" ? `img/items/${it.image}Memory.png` : it.type === "decor" ? `img/decor/${id}.png` : `img/items/${id}.png`;
    if (it.type !== "tm" && id !== "nothing" && !fileExistsExactCase(icon)) {
      add("ASSET_ITEM_ICON_MISSING", id);
    }
  }

  // --- Areas: encounters / drops reference real objects ---
  for (const id in areas) {
    const a = areas[id];
    for (const tier in a.spawns || {}) {
      for (const s of [].concat(a.spawns[tier] || [])) if (!s || !s.id || !pkmn[s.id]) add("AREA_SPAWN_UNDEFINED", id, tier);
    }
    for (const tier in a.drops || {}) {
      // drops are arrays of item objects (e.g. [item.mysteryEgg])
      for (const d of [].concat(a.drops[tier] || [])) if (!d || !d.id || !item[d.id]) add("AREA_DROP_UNDEFINED", id, tier);
    }
    for (const slot in a.team || {}) {
      const t = a.team[slot];
      if (t && typeof t === "object" && "id" in t && !pkmn[t.id]) add("AREA_TEAM_UNDEFINED", id, slot);
    }
  }

  close();
  const errors = issues.filter((i) => !KNOWN.has(i.key));
  const known = issues.filter((i) => KNOWN.has(i.key));
  const byCode = {};
  for (const i of issues) byCode[i.code] = (byCode[i.code] || 0) + 1;
  const report = { counts: { pkmn: Object.keys(pkmn).length, moves: Object.keys(move).length, abilities: Object.keys(ability).length, items: Object.keys(item).length, areas: Object.keys(areas).length }, byCode, bootErrors, newIssues: errors, knownIssues: known.length };
  if (process.argv.includes("--json")) console.log(JSON.stringify(issues, null, 1));
  else console.log(JSON.stringify(report, null, 1));
  process.exit(errors.length || bootErrors.length ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(2); });
