// Regression tests for Community Edition bug fixes. Each test names the issue it covers.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { bootGame } = require("../tools/harness");

const starter = fs.readFileSync(path.join(__dirname, "fixtures", "save-v5.0-starter.json"), "utf8");

// Values from the game window live in another JS realm; compare them as JSON.
const ev = (w, expr) => JSON.parse(w.eval(`JSON.stringify(${expr})`));

async function boot() {
  const g = await bootGame({ save: starter });
  assert.deepEqual(g.errors, []);
  return g;
}

test("#40: a wild Pokémon faint is processed once even if two damage sources hit 0 HP", async () => {
  const { window: w, close } = await boot();
  w.eval(`
    saved.currentArea = areas.training.id;
    saved.trainingPokemon = "turtwig"; areas.training.tier = 1;
    currentTrainingWave = 10;
    wildFaintHandled = false;
    wildPkmnHpMax = 100; wildPkmnHp = -5;
    // burn + poison in the same tick. The rest of the faint routine needs a full team in combat,
    // which this test does not build, so errors after the wave counter are ignored.
    try { updateWildPkmn() } catch (e) {}
    try { updateWildPkmn() } catch (e) {}
  `);
  assert.equal(w.eval("currentTrainingWave"), 9);
  w.eval("try { setWildPkmn() } catch (e) {}"); // next spawn re-arms the guard (first statement)
  assert.equal(w.eval("wildFaintHandled"), false);
  close();
});

test("#34: finished wild/dungeon rotations are detected", async () => {
  const { window: w, close } = await boot();
  const r = ev(w, `(() => {
    const wild = Object.keys(areas).filter(a => areas[a].type === "wild");
    const cur = wild.find(a => areas[a].rotation === rotationWildCurrent);
    const old = wild.find(a => areas[a].rotation !== rotationWildCurrent);
    return { cur: isAreaRotationOver(cur), old: isAreaRotationOver(old), vs: isAreaRotationOver(Object.keys(areas).find(a => areas[a].type === "vs")) };
  })()`);
  assert.deepEqual(r, { cur: false, old: true, vs: false });
  close();
});

test("training fallback asks typeWeak with a real type, not the ranking number", async () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "scripts", "explore.js"), "utf8");
  assert.doesNotMatch(src, /typeWeak\(pkmn\[saved\.trainingPokemon\]\.type\[0\],[12]\)/);
});

test("item descriptions render at every item level without float artefacts or crashes", async () => {
  const { window: w, close } = await boot();
  const bad = ev(w, `(() => {
    const bad = [];
    for (const got of [0, 5, 10, 15, 20]) for (const id in item) {
      if (typeof item[id].info !== "function") continue;
      const keep = item[id].got; item[id].got = got;
      try { const t = String(item[id].info()); if (/\\d\\.\\d*(0{6,}|9{6,})\\d/.test(t)) bad.push(id + "@" + got + ": " + t) }
      catch (e) { bad.push(id + "@" + got + " threw " + e.message) }
      item[id].got = keep;
    }
    return bad;
  })()`);
  assert.deepEqual(bad, []);
  close();
});

test("Moody Aura describes Moody", async () => {
  const { window: w, close } = await boot();
  assert.match(w.eval("field.moodyAura.info()"), /Moody/);
  close();
});

test("decor preview uses the edited Pokémon's own shiny toggle", () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "scripts", "decor.js"), "utf8");
  assert.doesNotMatch(src, /pkmn\.piloswine\.shinyDisabled/);
});

test("save namespaces never collide (items, shop, areas, Pokémon share one object)", async () => {
  const { window: w, close } = await boot();
  const r = ev(w, `(() => {
    const seen = {}, clash = [];
    for (const [ns, obj] of [["item", item], ["shop", shop], ["areas", areas], ["pkmn", pkmn]])
      for (const k in obj) { if (seen[k]) clash.push(k + " in " + seen[k] + "+" + ns); seen[k] = ns; if (["saved","team","__meta"].includes(k)) clash.push(k) }
    return clash;
  })()`);
  assert.deepEqual(r, []);
  close();
});
