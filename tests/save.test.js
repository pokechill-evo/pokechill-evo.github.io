// Save compatibility and safety tests. They boot the real game in jsdom.
// Fixtures in tests/fixtures were produced by the original Pokechill 5.0 code (tools/make-fixtures.js).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { bootGame } = require("../tools/harness");

const fixture = (n) => fs.readFileSync(path.join(__dirname, "fixtures", n), "utf8");
const ORIGINAL = process.env.POKECHILL_ORIGINAL; // optional: path to an original 5.0 checkout

async function boot(opts) {
  const g = await bootGame(opts);
  assert.deepEqual(g.errors, [], "game booted with errors");
  return g;
}
const ev = (w, expr) => JSON.parse(w.eval(`JSON.stringify(${expr})`)); // cross-realm safe
const stored = (w) => JSON.parse(w.localStorage.getItem("gameData"));

test("new game: first save is written in format 2 with metadata", async () => {
  const { window: w, close } = await boot();
  w.eval("item.miracleSeed.got++; givePkmn(pkmn.turtwig, 10); updatePreviewTeam(); saveGame()");
  const d = stored(w);
  assert.equal(d.__meta.format, 2);
  assert.equal(d.__meta.edition, "CE");
  assert.equal(d.turtwig.caught, 1);
  assert.equal(d.turtwig.level, 10);
  close();
});

for (const name of ["save-v5.0-starter.json", "save-v5.0-midgame.json"]) {
  test(`legacy ${name}: loads, keeps every Pokémon and item value, writes a backup`, async () => {
    const raw = fixture(name);
    const old = JSON.parse(raw);
    const { window: w, close } = await boot({ save: raw });

    assert.equal(w.eval("saved.firstTimePlaying"), false, "save treated as a new game");
    assert.equal(w.localStorage.getItem("gameData_backup"), raw, "pre-migration backup missing or altered");

    w.eval("saveGame()");
    const now = stored(w);
    assert.equal(now.__meta.format, 2);

    const pkmnIds = ev(w, "Object.keys(pkmn)");
    for (const id of pkmnIds) {
      if (!old[id]) continue;
      for (const field of ["caught", "level", "exp", "ivs", "moves", "movepool", "shiny", "nickname", "ability", "hiddenAbilityUnlocked", "ribbons", "starsign", "nature"]) {
        assert.deepEqual(now[id][field], old[id][field], `${id}.${field} changed`);
      }
    }
    for (const id of ev(w, "Object.keys(item)")) {
      if (old[id]) assert.equal(now[id].got, old[id].got, `item ${id}.got changed`);
    }
    for (const id of ev(w, "Object.keys(areas)")) {
      if (old[id]) assert.equal(now[id].defeated, old[id].defeated, `area ${id}.defeated changed`);
    }
    for (const k of Object.keys(old.saved)) assert.ok(k in now.saved, `saved.${k} was dropped`);
    assert.equal(now.saved.version, 6);
    close();
  });
}

test("entries unknown to this version are preserved through load and save", async () => {
  const d = JSON.parse(fixture("save-v5.0-starter.json"));
  d.futureMon = { caught: 3, level: 42 };
  const { window: w, close } = await boot({ save: JSON.stringify(d) });
  w.eval("saveGame()");
  assert.deepEqual(stored(w).futureMon, { caught: 3, level: 42 });
  close();
});

test("corrupted save: kept aside, never deleted, game still starts", async () => {
  const { window: w, errors, close } = await bootGame({ save: "{not json" });
  assert.deepEqual(errors, []);
  assert.equal(w.localStorage.getItem("gameData_corrupt"), "{not json");
  assert.ok(w.__alerts?.some((a) => a.includes("could not be read")), "player was not told");
  close();
});

test("save from a newer format is never overwritten", async () => {
  const d = JSON.parse(fixture("save-v5.0-starter.json"));
  d.__meta = { format: 99 };
  const raw = JSON.stringify(d);
  const { window: w, close } = await boot({ save: raw });
  w.eval("saved.firstTimePlaying = false; saveGame()");
  assert.equal(w.localStorage.getItem("gameData"), raw);
  assert.ok(w.__alerts?.some((a) => a.includes("newer version")));
  close();
});

test("import rejects non-saves without touching the current save", async () => {
  const { window: w, close } = await boot({ save: fixture("save-v5.0-starter.json") });
  const before = w.localStorage.getItem("gameData");
  for (const bad of ["[]", "{}", '{"saved": 3}', "nope", '{"saved":{},"turtwig":{"moves":"x"}}']) {
    assert.equal(w.eval(`importSaveText(${JSON.stringify(bad)})`), false, `accepted ${bad}`);
  }
  assert.equal(w.localStorage.getItem("gameData"), before);
  close();
});

test("import of a valid save backs up the current one first", async () => {
  const { window: w, close } = await boot({ save: fixture("save-v5.0-starter.json") });
  w.eval("saveGame()");
  const before = w.localStorage.getItem("gameData");
  const other = fixture("save-v5.0-midgame.json");
  assert.equal(w.eval(`importSaveText(${JSON.stringify(other)})`), true);
  assert.equal(w.localStorage.getItem("gameData"), JSON.stringify(JSON.parse(other)));
  assert.equal(w.localStorage.getItem("gameData_backup"), before);
  close();
});

test("data reset keeps a restorable backup", async () => {
  const { window: w, close } = await boot({ save: fixture("save-v5.0-starter.json") });
  w.eval("saveGame()");
  const before = w.localStorage.getItem("gameData");
  w.eval("clearData()");
  assert.equal(w.localStorage.getItem("gameData"), null);
  assert.equal(w.localStorage.getItem("gameData_backup"), before);
  close();
});

test("a Community Edition save still loads in the original 5.0 game", { skip: !ORIGINAL && "set POKECHILL_ORIGINAL to an original checkout" }, async () => {
  const { window: ce, close: c1 } = await boot({ save: fixture("save-v5.0-midgame.json") });
  ce.eval("saveGame()");
  const ceRaw = ce.localStorage.getItem("gameData");
  c1();
  const { window: og, errors, close } = await bootGame({ root: ORIGINAL, save: ceRaw });
  assert.deepEqual(errors, []);
  assert.equal(og.eval("saved.firstTimePlaying"), false);
  assert.equal(og.eval("pkmn.incineroar.level"), 100);
  close();
});


test("three games: switching parks the current game whole and brings the other one back", async () => {
  const save = fixture("save-v5.0-starter.json");
  const { window: w, close } = await boot({ save });
  w.eval("saveGame()");
  const one = w.localStorage.getItem("gameData"), backup = w.localStorage.getItem("gameData_backup");
  assert.ok(w.eval("switchSaveSlot(2)"));
  assert.equal(w.localStorage.getItem("gameData"), null, "game 2 starts empty");
  assert.equal(w.localStorage.getItem("gameData_backup"), null, "game 2 cannot restore game 1's backup");
  assert.deepEqual({ ...JSON.parse(w.localStorage.getItem("gameData_slot1")).__meta, savedAt: 0 }, { ...JSON.parse(one).__meta, savedAt: 0 });
  assert.equal(w.localStorage.getItem("gameData_backup_slot1"), backup);
  w.eval("saveBlocked = false; saveGame()"); // an old tab still on game 1
  assert.equal(w.localStorage.getItem("gameData"), null, "a tab on game 1 never writes into game 2");
  const storage = Object.fromEntries(Object.entries(w.localStorage));
  close();

  const { window: w2, close: c2 } = await boot({ storage });
  assert.equal(w2.eval("saved.firstTimePlaying"), true);
  assert.ok(w2.document.getElementById("evo-slot-back"), "a way back from the first screen");
  w2.eval("givePkmn(pkmn.turtwig, 10); updatePreviewTeam(); saveGame(); evoSlotsOpen()");
  assert.equal(w2.document.querySelectorAll(".evo-slot").length, 3);
  assert.ok(w2.eval("switchSaveSlot(1)"));
  assert.equal(w2.localStorage.getItem("gameData"), storage.gameData_slot1, "game 1 comes back unchanged");
  assert.equal(JSON.parse(w2.localStorage.getItem("gameData_slot2")).turtwig.caught, 1);
  assert.equal(w2.localStorage.getItem("gameData_slot1"), null);
  c2();
});

test("three games: a full storage changes nothing, and a wipe only touches the current game", async () => {
  const { window: w, close } = await boot({ save: fixture("save-v5.0-starter.json"), storage: { gameData_slot2: "parked", "gameData_backup_slot2": "b2" } });
  w.eval("saveGame()");
  const snap = () => { const o = Object.fromEntries(Object.entries(w.localStorage)); o.gameData = JSON.stringify({ ...JSON.parse(o.gameData), __meta: 0 }); return o; };
  const before = snap();
  w.eval(`{ const P = Storage.prototype, set = P.setItem; window.__n = 0; P.setItem = function (k, v) { if (k === SAVE_SLOT_KEY && !window.__n++) throw new Error("full"); return set.call(this, k, v) } }`);
  assert.equal(w.eval("switchSaveSlot(2)"), false);
  assert.deepEqual(snap(), before);
  w.eval("clearData()");
  assert.equal(w.localStorage.getItem("gameData"), null);
  assert.equal(w.localStorage.getItem("gameData_slot2"), "parked");
  assert.equal(w.localStorage.getItem("gameData_backup_slot2"), "b2");
  close();
});
