// Tests for Community Edition 6.0 features (Expeditions, Team Bonds, Last Respects).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { bootGame } = require("../tools/harness");

const midgame = fs.readFileSync(path.join(__dirname, "fixtures", "save-v5.0-midgame.json"), "utf8");
const ev = (w, expr) => JSON.parse(w.eval(`JSON.stringify(${expr})`));
async function boot() { const g = await bootGame({ save: midgame }); assert.deepEqual(g.errors, []); return g; }

test("expeditions: three daily destinations, identical for a given day", async () => {
  const { window: w, close } = await boot();
  const a = ev(w, "expeditionDestinations(20000)"), b = ev(w, "expeditionDestinations(20000)"), c = ev(w, "expeditionDestinations(20001)");
  assert.equal(Object.keys(a).filter((s) => !a[s].event).length, 3); // Evo 1.5: a 4th trip during events
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  for (const s of ["1", "2", "3"]) assert.ok(ev(w, `areas[${JSON.stringify(a[s].area)}].drops.rare.length`) > 0);
  close();
});

test("expeditions: send, lock the squad, return with rare items, once per day", async () => {
  const { window: w, close } = await boot();
  w.eval(`for (const i in pkmn) if (!pkmn[i].hidden) { pkmn[i].caught = 1; pkmn[i].level = 100 }`); // enough Pokémon of every type
  assert.equal(w.eval("expeditionsUnlocked()"), true);
  const dest = ev(w, "expeditionDestinations(expeditionState().day)[3]");
  const squad = ev(w, "expeditionSquad(expeditionDestinations(expeditionState().day)[3], 3)");
  assert.equal(squad.length, 3);
  assert.ok(ev(w, `pkmn[${JSON.stringify(squad[0])}].type`).includes(dest.type), "lead lacks destination type");
  assert.equal(w.eval(`sendExpedition(3, ${JSON.stringify(squad)})`), true);
  assert.equal(w.eval(`sendExpedition(3, ${JSON.stringify(squad)})`), false, "slot sent twice");
  assert.ok(ev(w, "[...expeditionAwayMembers()]").includes(squad[0]));
  assert.equal(w.eval("claimExpedition(3)"), null, "claimed before return");

  const before = ev(w, "Object.fromEntries(Object.keys(item).map(i => [i, item[i].got]))");
  w.eval("saved.ceExpeditions.runs[3].end = Date.now() - 1");
  const loot = ev(w, "claimExpedition(3)");
  const n = Object.values(loot).reduce((a, b) => a + b, 0);
  assert.ok(n >= 9 && n <= 11, `unexpected loot size ${n}`);
  for (const id in loot) assert.equal(w.eval(`item.${id}.got`), before[id] + loot[id]);
  assert.equal(ev(w, "[...expeditionAwayMembers()]").length, 0, "squad still away after claim");
  assert.equal(w.eval(`sendExpedition(3, ${JSON.stringify(squad)})`), false, "same destination twice in a day");
  close();
});

test("expeditions: the player picks the squad, invalid squads are refused, rewards are shown before leaving", async () => {
  const { window: w, close } = await boot();
  w.eval(`for (const i in pkmn) if (!pkmn[i].hidden) { pkmn[i].caught = 1; pkmn[i].level = 100 }`);
  const dest = ev(w, "expeditionDestinations(expeditionState().day)[2]");
  const elig = ev(w, "expeditionEligible(expeditionDestinations(expeditionState().day)[2], 2)");
  const lead = elig.find((m) => ev(w, `pkmn.${m}.type`).includes(dest.type));
  const others = elig.filter((m) => !ev(w, `pkmn.${m}.type`).includes(dest.type)).slice(-2); // not what the suggestion would pick
  const team = w.eval("Object.values(saved.previewTeams[saved.currentPreviewTeam]).map(s => s?.pkmn).filter(Boolean)[0]");
  const D = "expeditionDestinations(expeditionState().day)[2]";
  assert.equal(w.eval(`expeditionSquadOk(${D}, 2, ${JSON.stringify([others[0], others[1], elig.find((m) => m !== others[0] && m !== others[1] && !ev(w, `pkmn.${m}.type`).includes(dest.type))])})`), false, "no Pokémon of the destination type");
  assert.equal(w.eval(`expeditionSquadOk(${D}, 2, ${JSON.stringify([lead, lead, others[0]])})`), false, "twice the same Pokémon");
  if (team) assert.equal(w.eval(`expeditionSquadOk(${D}, 2, ${JSON.stringify([lead, others[0], team])})`), false, "a member of the selected team");
  assert.equal(w.eval(`sendExpedition(2, ["notAPokemon", "x", "y"])`), false);
  // the tooltip: choose member 2 from the list, rewards listed, send
  w.eval(`expeditionPrepare(2, ${JSON.stringify([lead, others[0], others[1]])})`);
  const mid = w.eval(`document.getElementById("tooltipMid").textContent`);
  const pool = ev(w, `[...new Set(areas[${JSON.stringify(dest.area)}].drops.rare.map(i => i.id))].filter(id => item[id])`);
  for (const id of pool) assert.ok(mid.includes(w.eval(`format("${id}")`)), "reward listed: " + id);
  w.eval(`expeditionPick.member = 1; expeditionRenderPick()`);
  assert.ok(w.eval(`document.querySelectorAll("#tooltipMid .exp-option").length`) > 0);
  w.eval(`document.querySelector("#tooltipMid .exp-option").click()`);
  const picked = ev(w, "expeditionPick.squad");
  assert.equal(picked.length, 3); assert.equal(new Set(picked).size, 3);
  assert.equal(w.eval(`sendExpedition(2, expeditionPick.squad)`), true);
  assert.deepEqual(ev(w, "expeditionState().runs[2].members"), picked);
  close();
});

test("expeditions survive save and reload", async () => {
  const { window: w, close } = await boot();
  w.eval(`for (const i in pkmn) if (!pkmn[i].hidden) { pkmn[i].caught = 1; pkmn[i].level = 100 }`);
  w.eval("sendExpedition(1, expeditionSquad(expeditionDestinations(expeditionState().day)[1], 1)); saveGame()");
  const raw = w.localStorage.getItem("gameData");
  close();
  const { window: w2, close: c2 } = await bootGame({ save: raw });
  assert.equal(ev(w2, "expeditionState().runs[1].members").length, 3);
  c2();
});

test("team bonds: Bulwark needs a real wall, Coverage needs ten types", async () => {
  const { window: w, close } = await boot();
  assert.deepEqual(ev(w, `ceComputeBonds(["shuckle"])`), ["bulwark"]);
  assert.deepEqual(ev(w, `ceComputeBonds(["pikachu"])`), []);
  const varied = ["charizard", "blastoise", "venusaur", "gengar", "lucario", "garchomp"]; // fire/flying water grass/poison ghost/poison fighting/steel dragon/ground
  assert.ok(ev(w, `ceComputeBonds(${JSON.stringify(varied)})`).includes("coverage"));
  assert.ok(!ev(w, `ceComputeBonds(["pikachu","raichu","jolteon","electabuzz","manectric","luxray"])`).includes("coverage"));
  close();
});

test("team bonds change combat numbers only inside normal fights", async () => {
  const { window: w, close } = await boot();
  w.eval(`ceActiveBonds = ["bulwark", "coverage"]`);
  assert.equal(w.eval(`saved.currentArea = undefined; ceBondMult("damageTaken")`), 1);
  const wild = w.eval(`Object.keys(areas).find(a => areas[a].type === "wild")`);
  assert.equal(w.eval(`saved.currentArea = ${JSON.stringify(wild)}; ceBondMult("damageTaken")`), 0.85);
  assert.equal(w.eval(`ceBondMult("damageDealt")`), 1.1);
  assert.equal(w.eval(`saved.currentArea = areas.training.id; ceBondMult("damageDealt")`), 1);
  close();
});

test("Last Respects: power grows with fainted allies, learnable by Ghost types", async () => {
  const { window: w, close } = await boot();
  w.eval(`team.slot1.pkmn = pkmn.gengar; team.slot2.pkmn = pkmn.pikachu; team.slot3.pkmn = pkmn.eevee; exploreActiveMember = "slot1";
          pkmn.pikachu.playerHp = 10; pkmn.eevee.playerHp = 10`);
  assert.equal(w.eval("move.lastRespects.powerMod()"), 1);
  w.eval("pkmn.pikachu.playerHp = 0; pkmn.eevee.playerHp = -3");
  assert.equal(w.eval("move.lastRespects.powerMod()"), 3);
  assert.equal(w.eval("move.lastRespects.rarity"), 3);
  close();
});
