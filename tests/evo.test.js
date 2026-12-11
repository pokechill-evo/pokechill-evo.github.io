// Tests for Pokechill Evo: cards, ranks, training, transfers, recruitment, events, Draft, saves, languages.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { bootGame } = require("../tools/harness");

const midgame = fs.readFileSync(path.join(__dirname, "fixtures", "save-v5.0-midgame.json"), "utf8");
const ev = (w, expr) => JSON.parse(w.eval(`JSON.stringify(${expr})`));
async function boot() { const g = await bootGame({ save: midgame }); assert.deepEqual(g.errors, []); return g; }
const strongest = "Object.keys(pkmn).filter(id => pkmn[id].caught > 0).sort((a, b) => pkmn[b].level - pkmn[a].level)[0]";

test("cards: every owned Pokemon has a free base card; training costs candies, needs levels and stops at 30", async () => {
  const { window: w, close } = await boot();
  const sp = w.eval(strongest);
  const card = ev(w, `evoEquippedCard("${sp}")`);
  assert.equal(card.base, true);
  assert.equal(card.rank, 1);
  w.eval(`item.rareCandy.got = 0`);
  assert.equal(w.eval(`evoCanTrain(evoEquippedCard("${sp}"))`), "candy");
  w.eval(`item.rareCandy.got = 1000; pkmn["${sp}"].level = 100`);
  let spent = 0;
  for (let i = 0; i < 30; i++) { const c = w.eval(`evoTrainCost(evoEquippedCard("${sp}").train)`); assert.equal(w.eval(`evoTrain(evoEquippedCard("${sp}"))`), true); spent += c; }
  assert.equal(w.eval(`evoEquippedCard("${sp}").train`), 30);
  assert.equal(w.eval(`evoCanTrain(evoEquippedCard("${sp}"))`), "max");
  assert.equal(w.eval("item.rareCandy.got"), 1000 - spent);
  assert.ok(spent <= 120, `training to 30 should stay affordable, cost ${spent}`);
  w.eval(`pkmn["${sp}"].level = 5`);
  close();
});

test("ranks: cost coins and fragments, one stat specialisation per rank, 3 at most per stat, rank 6 max", async () => {
  const { window: w, close } = await boot();
  const sp = w.eval(strongest);
  w.eval(`evoCards().coins = 0; evoState().frags["${sp}"] = 1000`);
  assert.equal(w.eval(`evoCanRankUp(evoEquippedCard("${sp}"), "atk")`), "coins");
  w.eval(`evoCards().coins = 100000`);
  for (const st of ["atk", "atk", "atk"]) assert.equal(w.eval(`evoRankUp(evoEquippedCard("${sp}"), "${st}")`), true);
  assert.equal(w.eval(`evoCanRankUp(evoEquippedCard("${sp}"), "atk")`), "cap");
  assert.equal(w.eval(`evoRankUp(evoEquippedCard("${sp}"), "spe")`), true);
  assert.equal(w.eval(`evoRankUp(evoEquippedCard("${sp}"), "def")`), true);
  const card = ev(w, `evoEquippedCard("${sp}")`);
  assert.equal(card.rank, 6);
  assert.deepEqual(card.specs, ["atk", "atk", "atk", "spe", "def"]);
  assert.notEqual(w.eval(`evoCanRankUp(evoEquippedCard("${sp}"), "satk")`), true);
  assert.equal(w.eval("evoCards().coins"), 100000 - 41000);
  assert.equal(w.eval(`evoState().frags["${sp}"]`), 1000 - 385);
  close();
});

test("balance: a fully upgraded card stays a bonus, never a different game", async () => {
  const { window: w, close } = await boot();
  const sp = w.eval(strongest);
  w.eval(`team.slot1.pkmn = pkmn["${sp}"]; exploreActiveMember = "slot1"; saved.currentArea = "verdantForest"; wildPkmnHp = 10; wildPkmnHpMax = 100; wildBuffs.burn = 1`);
  const phys = { split: "physical", type: "normal" };
  const fresh = ev(w, `evoCardMult("damageDealt", ${JSON.stringify(phys)})`);
  // the strongest possible card: limited edition, two playstyles at top quality, rank 6, trained 30
  w.eval(`const c = evoAddCard(evoRollCard("${sp}", "limited")); Object.assign(c, { rank: 6, specs: ["atk","atk","atk","spe","spe"], train: 30, tilt: ["atk","sdef"], ps: [["percuteur","elite"],["predateur","elite"]] }); evoEquip(c)`);
  const maxed = ev(w, `evoCardMult("damageDealt", ${JSON.stringify(phys)})`);
  assert.ok(maxed > fresh, "upgrades must matter");
  assert.ok(maxed / fresh < 2, `upgrades too strong: x${(maxed / fresh).toFixed(2)}`);
  const taken = ev(w, `evoCardMult("damageTaken", ${JSON.stringify(phys)})`);
  assert.ok(taken > 0.6 && taken <= 1, `damage taken multiplier out of bounds: ${taken}`);
  w.eval(`saved.currentArea = areas.frontierBattleFactory.id`);
  assert.equal(ev(w, `evoCardMult("damageDealt", ${JSON.stringify(phys)})`), 1, "cards must not apply in the Battle Factory");
  close();
});

test("transfers: equipped, locked and base cards are protected; spares give fragments and coins", async () => {
  const { window: w, close } = await boot();
  const sp = w.eval(strongest);
  w.eval(`window.a = evoAddCard(evoRollCard("${sp}", "classic")); window.b = evoAddCard(evoRollCard("${sp}", "regional")); window.c = evoAddCard(evoRollCard("${sp}", "classic")); evoEquip(b); c.lock = true`);
  assert.equal(w.eval("evoCanTransfer(a)"), true);
  assert.equal(w.eval("evoCanTransfer(b)"), false, "equipped card transferable");
  assert.equal(w.eval("evoCanTransfer(c)"), false, "locked card transferable");
  assert.equal(w.eval(`evoCanTransfer(evoGetCard("base:${sp}") || {base: true})`), false, "base card transferable");
  const coins = w.eval("evoCards().coins"), frags = w.eval(`evoState().frags["${sp}"] || 0`);
  const r = ev(w, `evoTransfer([a.uid, b.uid, c.uid])`);
  assert.ok(w.eval("!!evoGetCard(b.uid) && !!evoGetCard(c.uid) && !evoGetCard(a.uid)"));
  assert.equal(w.eval("evoCards().coins"), coins + r.coins);
  assert.equal(w.eval(`evoState().frags["${sp}"]`), frags + r.frags);
  close();
});

test("recruitment: displayed odds add up to 100 %, coins only, 10 a day", async () => {
  const { window: w, close } = await boot();
  for (const k of ["classic", "event"]) assert.equal(ev(w, `Object.values(evoRecruits.${k}.odds).reduce((a, b) => a + b, 0)`), 100);
  w.eval("evoCards().coins = 0");
  assert.equal(w.eval(`evoRecruit("classic")`), null);
  w.eval("evoCards().coins = 1e7");
  let got = 0;
  for (let i = 0; i < 12; i++) if (w.eval(`!!evoRecruit("classic")`)) got++;
  assert.equal(got, 10);
  assert.equal(w.eval("evoRecruitLeft()"), 0);
  assert.equal(w.eval("evoCards() === saved.evo && evoState() === saved.evo"), true, "state object must stay the same");
  close();
});

test("events: data-driven event when scheduled, otherwise an automatic type week with objectives", async () => {
  const { window: w, close } = await boot();
  const auto = ev(w, "evoAutoEvent(3000)");
  assert.ok(auto.types.length >= 1 && auto.objectives.length >= 3);
  assert.deepEqual(auto, ev(w, "evoAutoEvent(3000)"));
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "events.json"), "utf8"));
  for (const e of data.events) {
    assert.ok(e.id && e.start && e.end && e.types && e.objectives?.length, `event ${e.id} incomplete`);
    for (const t of e.types) assert.ok(w.eval(`EVO_TYPES.includes("${t}")`), `unknown type ${t}`);
    for (const o of e.objectives) assert.ok(w.eval(`!!EVO_STRINGS.en["obj.${o.kind}"]`), `objective kind ${o.kind} has no text`);
  }
  close();
});

test("draft: picks unowned Pokemon, fights at level 50, restores owned Pokemon after each battle", async () => {
  const { window: w, close } = await boot();
  w.eval("evoCards().coins = 0");
  assert.equal(w.eval(`evoDraftStart("classic")`), true, "first draft of the day is free");
  for (let i = 0; i < 6; i++) w.eval("evoDraftPick(0)");
  assert.equal(w.eval("evoDraft().stage"), "battle");
  // make one drafted Pokemon an owned one, to check its real data comes back
  const sp = w.eval("evoDraft().picks[0].sp");
  w.eval(`pkmn["${sp}"].caught = 1; pkmn["${sp}"].level = 7`);
  w.eval("evoDraftFight()");
  assert.equal(w.eval(`pkmn["${sp}"].level`), 50);
  assert.equal(w.eval("saved.currentArea"), "evoDraft");
  w.eval("areas.evoDraft.defeated = true; evoDraftAfterBattle()");
  assert.equal(w.eval(`pkmn["${sp}"].level`), 7, "level not restored after battle");
  assert.equal(w.eval("evoDraft().wins"), 1);
  assert.ok(w.eval("evoCards().coins") >= 300);
  w.eval("evoDraftAbandon()");
  assert.equal(w.eval("evoDraft().active"), false);
  assert.equal(w.eval(`pkmn["${sp}"].level`), 7);
  close();
});

test("saves: Evo progress survives save and reload; old saves get defaults", async () => {
  const g = await boot();
  assert.equal(g.window.eval("evoCards().coins"), 0, "old save starts with no coins");
  const sp = g.window.eval(strongest);
  g.window.eval(`evoCards().coins = 1234; evoAddCard(evoRollCard("${sp}", "winter")); saveGame()`);
  const raw = g.window.localStorage.getItem("gameData");
  g.close();
  const h = await bootGame({ save: raw });
  assert.deepEqual(h.errors, []);
  assert.equal(h.window.eval("evoCards().coins"), 1234);
  assert.equal(h.window.eval(`evoCardsOf("${sp}").some(c => c.ed === "winter")`), true);
  h.close();
});

test("languages: official French names, translated descriptions and UI, English untouched", async () => {
  const { window: w, close } = await boot();
  const en = ev(w, `[format("bulbasaur"), format("rareCandy"), format("fire")]`);
  assert.deepEqual(en, ["Bulbasaur", "Rare Candy", "Fire"]);
  w.localStorage.setItem("evo.lang", "fr");
  assert.deepEqual(ev(w, `[format("bulbasaur"), format("rareCandy"), format("fire"), format("floetteBlue")]`), ["Bulbizarre", "Super Bonbon", "Feu", "Floette Fleur Bleue"]);
  assert.equal(w.eval(`t("tab.cards")`), "Cartes");
  assert.equal(w.eval(`evoTr("Save and exit")`), "Sauvegarder et quitter");
  assert.equal(w.eval(`evoTr("Team 3")`), "Équipe 3", "numbers must survive templates");
  assert.equal(w.eval(`evoTr("Bulbasaur has learnt Vine Whip!")`), "Bulbizarre a appris Fouet Lianes !");
  const keys = ev(w, "[Object.keys(EVO_STRINGS.en).filter(k => !(k in EVO_STRINGS.fr)), Object.keys(EVO_STRINGS.fr).filter(k => !(k in EVO_STRINGS.en))]");
  assert.deepEqual(keys, [[], []]);
  close();
});

test("card face v8: GEN matches tools/gen-model, profile and tier gem render, save untouched", async () => {
  const { window: w, close } = await boot();
  const { gen } = require("../tools/gen-model");
  const sp = w.eval(strongest);
  w.eval(`evoEquippedCard("${sp}")`); // fills Evo defaults first, as the panel does
  const before = w.eval("JSON.stringify(saved.evo)");
  const bst = ev(w, `pkmn["${sp}"].bst`), ivs = ev(w, `pkmn["${sp}"].ivs`);
  const capped = Object.fromEntries(Object.entries(ivs).map(([k, v]) => [k, Math.min(6, v)]));
  assert.equal(w.eval(`evoGenOf("${sp}").gen`), gen(bst, capped).gen);
  assert.ok(["atk", "satk", "tank", "spe", "flex"].includes(w.eval(`evoProfileOf("${sp}")`)));
  const html = w.eval(`evoCardHtml(Object.assign(evoEquippedCard("${sp}"), { rank: 6 }))`);
  assert.match(html, /class="evc sh-arch ed-std[^"]* p5"/);
  assert.match(html, />GEN</);
  assert.equal(w.eval("JSON.stringify(saved.evo)"), before);
  close();
});
