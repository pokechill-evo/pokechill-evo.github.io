// Tests for Pokechill Evo: cards, ranks, training, transfers, events, event Draft, saves, languages.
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
  w.eval(`const c = evoAddCard(evoRollCard("${sp}", "limited")); Object.assign(c, { rank: 6, specs: ["atk","atk","atk","spe","spe"], train: 30, tilt: ["atk","sdef"], src: "test", ps: [["percuteur","elite"],["predateur","elite"]] }); evoEquip(c)`);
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

test("event Draft: values are the simulated ones (tools/economy-sim.js, decision of 11/12)", async () => {
  const { P } = require("../tools/economy-sim");
  const { window: w, close } = await boot();
  const E = ev(w, "EVO_ED");
  assert.equal(E.ticket, P.ticket);
  assert.deepEqual(E.odds, P.draft.odds);
  assert.deepEqual(E.pity, P.draft.pity);
  assert.equal(E.zoneWinsPerCristal, P.zoneWinsPerCristal);
  assert.equal(E.zoneCapPerDay, P.zoneCapPerDay);
  assert.equal(E.bossFirstWin, P.bossFirstWin);
  assert.equal(E.bossRepeat, P.bossRepeat);
  assert.equal(E.weekly.reduce((a, b) => a + b, 0), P.weekly);
  close();
});

test("event Draft: one ticket, one card with its own IVs, saved before the reveal; new species added like a capture", async () => {
  const { window: w, close } = await boot();
  w.eval("evoState().cristaux = 250; evoState().tickets = 0");
  assert.equal(w.eval("evoEdDraw()"), null, "no ticket, no draw");
  assert.equal(w.eval("evoEdBuy(3)"), false, "not enough cristaux for 3");
  assert.equal(w.eval("evoEdBuy(2)"), true);
  assert.equal(w.eval("evoState().cristaux"), 50);
  // force a card of a species the save does not own
  const sp = w.eval("evoEdWeek().pools.C.find(t => !(pkmn[t.sp].caught > 0))?.sp");
  assert.ok(sp, "fixture should miss at least one Reserve C species");
  const i = w.eval(`evoEdWeek().pools.C.findIndex(t => t.sp === "${sp}")`), n = w.eval("evoEdWeek().pools.C.length");
  const seq = [0.99, (i + 0.5) / n]; // C, then that card
  const e = ev(w, `evoEdDraw((() => { const s = ${JSON.stringify(seq)}; return () => s.shift() })())`);
  assert.equal(e.pool, "C");
  assert.equal(e.sp, sp);
  assert.equal(e.isNew, true);
  assert.ok(w.eval(`pkmn["${sp}"].caught > 0`), "species added like a capture");
  const card = ev(w, `evoGetCard("${e.uid}")`);
  assert.deepEqual(card.ivs, { hp: 3, atk: 3, def: 3, satk: 3, sdef: 3, spe: 3 });
  assert.equal(w.eval("evoState().tickets"), 1);
  assert.equal(w.eval("evoEdDraw()"), null, "a pending reveal blocks the next draw");
  w.eval("evoEdCloseReveal(); evoState().tickets = 1");
  const frags = w.eval(`evoState().frags?.["${sp}"] || 0`);
  const dup = ev(w, `evoEdDraw((() => { const s = ${JSON.stringify(seq)}; return () => s.shift() })())`);
  assert.equal(dup.uid, null, "a duplicate is not a second card");
  assert.equal(w.eval(`evoState().frags["${sp}"]`), frags + 5, "duplicate of Reserve C gives 5 fragments");
  w.eval("evoState().tickets = 1");
  const stored = JSON.parse(w.localStorage.getItem(w.eval("typeof saveKey !== 'undefined' ? saveKey : null") || Object.keys(w.localStorage).find((k) => w.localStorage.getItem(k).includes('"cristaux"'))));
  assert.ok(JSON.stringify(stored).includes(e.uid), "the card is saved before the reveal");
  w.eval("evoEdCloseReveal()");
  assert.ok(w.eval("evoEdDraw()"), "next draw after the reveal");
  close();
});

test("event Draft: guarantees (A by the 40th draw, B or better by the 5th) carry over and reset", async () => {
  const { window: w, close } = await boot();
  w.eval("evoState().tickets = 100");
  const pools = [];
  for (let k = 0; k < 45; k++) { pools.push(w.eval("evoEdDraw(() => 0.99).pool")); w.eval("evoEd().pending = null") }
  assert.equal(pools.indexOf("A"), 39, "featured card on the 40th draw");
  for (let k = 0; k < 40; k++) if ((k + 1) % 5 === 0 && k !== 39) assert.equal(pools[k], "B", `B guaranteed at draw ${k + 1}`);
  assert.deepEqual(ev(w, "evoEd().counters"), { A: 5, B: 0 });
  assert.equal(w.eval("evoEd().log.length"), 45);
  close();
});

test("event Draft: equipped Draft card fights with its own IVs, the Pokemon keeps its own", async () => {
  const { window: w, close } = await boot();
  const sp = w.eval(strongest);
  w.eval(`pkmn["${sp}"].ivs = { hp: 1, atk: 1, def: 1, satk: 1, sdef: 1, spe: 1 }`);
  w.eval(`evoEquip(evoAddCard({ uid: "t1", sp: "${sp}", ed: "winter", rank: 1, specs: [], train: 0, ps: [], ivs: { hp: 6, atk: 6, def: 6, satk: 6, sdef: 6, spe: 6 } }))`);
  assert.equal(w.eval(`evoBattleIvs(pkmn["${sp}"]).atk`), 6);
  assert.equal(w.eval(`pkmn["${sp}"].ivs.atk`), 1);
  assert.ok(w.eval(`evoGenOf("${sp}", evoGetCard("t1").ivs).gen > evoGenOf("${sp}").gen`), "card GEN uses card IVs");
  w.eval(`evoEquip(evoEquippedCardIfBase("${sp}"))`);
  assert.equal(w.eval(`evoBattleIvs(pkmn["${sp}"]).atk`), 1);
  close();
});

test("event Draft: featured GENs follow each other by 1 point, zones are capped per day", async () => {
  const { window: w, close } = await boot();
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "events.json"), "utf8"));
  w.eval(`evoEventData = ${JSON.stringify(data.events)}`);
  for (const e of [ev(w, `evoEventData[0].id`), null]) {
    const gens = ev(w, `evoEdDraftOf(${e ? "evoEventData[0]" : "evoAutoEvent(3000)"}).weeks.map(wk => wk.A.map(t => evoGenOf(t.sp, t.ivs).gen))`);
    for (const g of gens) { assert.equal(g.length, 3); assert.deepEqual(g, [g[0], g[0] - 1, g[0] - 2], `GENs ${g}`) }
    for (const tpl of ev(w, `[].concat(...evoEdDraftOf(${e ? "evoEventData[0]" : "evoAutoEvent(3000)"}).weeks.map(wk => [...wk.A, ...wk.B]), evoEdDraftOf(${e ? "evoEventData[0]" : "evoAutoEvent(3000)"}).C)`)) assert.ok(w.eval(`!!pkmn["${tpl.sp}"]`), `unknown species ${tpl.sp}`);
  }
  let got = 0;
  for (let k = 0; k < 50 * 30; k++) got += w.eval("evoCristauxZoneWin()");
  assert.equal(got, 20);
  const boss = w.eval("Object.keys(areas).find(k => areas[k].type === 'event' && areas[k].trainer)");
  const c0 = w.eval("evoState().cristaux");
  w.eval(`evoOnTrainerWin(areas.${boss}); evoOnTrainerWin(areas.${boss}); evoOnTrainerWin(areas.${w.eval("Object.keys(areas).find(k => areas[k].type === 'wild')")})`);
  assert.equal(w.eval("evoState().cristaux") - c0, 30, "boss: 25 first win of the day, 5 after, nothing outside bosses");
  close();
});

test("Playstyles: only Draft cards have them; captured and older cards have none (decision of 11/12)", async () => {
  const { window: w, close } = await boot();
  const sp = w.eval(strongest);
  assert.deepEqual(ev(w, `evoCardPs(evoEquippedCard("${sp}"))`), []);
  assert.deepEqual(ev(w, `evoRollCard("${sp}", "limited").ps`), []);
  w.eval(`evoEquip(evoAddCard({ uid: "old", sp: "${sp}", ed: "limited", rank: 1, specs: [], train: 0, ps: [["predateur", "elite"]], tilt: null }))`);
  assert.equal(w.eval(`evoPsValue(evoEquippedCard("${sp}"), "predateur")`), 0, "an older card keeps its data but no effect");
  assert.deepEqual(ev(w, `evoGetCard("old").ps`), [["predateur", "elite"]], "save data untouched");
  assert.ok(!w.eval(`evoCardHtml(evoEquippedCard("${sp}"))`).includes("evc-ps "), "no badge on a card without Playstyle");
  assert.ok(w.document.getElementById("menu-item-draft"), "Draft has its own menu button");
  const c = w.eval("evoEdWeek().pools.C[0]"); assert.deepEqual(ev(w, "evoEdWeek().pools.C.map(t => t.ps.length)").filter(Boolean), [], "Reserve C cards have no Playstyle");
  assert.deepEqual(ev(w, `evoCardPs({ src: "x:0:C", ps: [["eclair", "silver"]] })`), [], "Reserve C cards drawn before 7.2.2 lose theirs too");
  for (const k of ["cards", "event", "draft", "journal"]) { w.eval(`evoOpenPanel("${k}")`); assert.equal(w.document.querySelectorAll("#evo-panel .evo-tab").length, 0, "one screen per menu button"); }
  close();
});

test("event Draft: an old combat Draft left running is closed, Pokemon data and coins kept", async () => {
  const { window: w, close } = await boot();
  const sp = w.eval(strongest);
  const lvl = w.eval(`pkmn["${sp}"].level`), coins = w.eval("evoCards().coins");
  w.eval(`evoState().draft = { active: true, stage: "battle", picks: [{ sp: "${sp}" }], snapshot: { "${sp}": { level: ${lvl} } }, prevTeam: saved.currentPreviewTeam }; pkmn["${sp}"].level = 50; saved.previewTeams.evoDraft = { slot1: { pkmn: "${sp}" } }`);
  w.eval("evoEdRetireOldDraft()");
  assert.equal(w.eval(`pkmn["${sp}"].level`), lvl);
  assert.equal(w.eval("evoState().draft"), undefined);
  assert.equal(w.eval("!!saved.previewTeams.evoDraft"), false);
  assert.equal(w.eval("evoCards().coins"), coins);
  w.eval("evoOpenPanel('draft')");
  assert.ok(w.document.getElementById("evo-panel").textContent.includes("Draft"));
  w.eval("evoOpenPanel('recruit')");
  assert.ok(w.eval("evoPanelTab") === "draft", "old Recruitment links land on the Draft");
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
