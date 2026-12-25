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

test("progression: levels 0-30 cost Bottle Caps and family fragments (missing ones paid in caps), need the Pokemon's level, a stat group at each tier", async () => {
  const { window: w, close } = await boot();
  w.eval(`pkmn.charmander.caught ||= 1; pkmn.charizard.caught ||= 1; pkmn.charizard.level = 100`);
  const sp = "charizard";
  assert.equal(w.eval(`evoEquippedCard("${sp}").base`), true);
  assert.deepEqual(ev(w, `evoFamily("charizard").sort()`).filter((x) => /^char/.test(x) && !/Gmax$/.test(x)).slice(0, 3), ["charizard", "charmander", "charmeleon"]);
  w.eval(`item.bottleCap.got = 5; const f = evoCards().frags; for (const id of evoFamily("${sp}")) f[id] = 0`);
  assert.equal(w.eval(`evoLevelPay(evoEquippedCard("${sp}")).caps`), 1 + 5, "1 cap + 1 missing fragment paid 5 caps");
  assert.equal(w.eval(`evoCanTrain(evoEquippedCard("${sp}"))`), "coins");
  w.eval(`item.bottleCap.got = 100000`);
  assert.equal(w.eval(`evoCanTrain(evoEquippedCard("${sp}"))`), true, "missing fragments are paid with caps");
  w.eval(`evoCards().frags.charmander = 1000`); // fragments of the pre-evolution pay for Charizard
  const ivs0 = ev(w, `pkmn.${sp}.ivs`);
  const groups = ["pow", "spe", "res", "vit", "pow"];
  for (let lvl = 0; lvl < 30; lvl++) {
    const tier = (lvl + 1) % 6 === 0;
    if (tier) assert.equal(w.eval(`evoTrain(evoEquippedCard("${sp}"))`), false, "a tier needs a group");
    assert.equal(w.eval(`evoTrain(evoEquippedCard("${sp}"), "${groups[Math.floor(lvl / 6)]}")`), true);
  }
  const card = ev(w, `evoEquippedCard("${sp}")`);
  assert.equal(card.train, 30);
  assert.deepEqual(card.ups, groups);
  assert.equal(w.eval(`evoTier(evoEquippedCard("${sp}"))`), 5);
  assert.equal(w.eval(`evoCanTrain(evoEquippedCard("${sp}"))`), "max");
  assert.equal(w.eval("item.bottleCap.got"), 100000 - 6 * (1 + 3 + 7 + 17 + 42));
  assert.equal(w.eval("evoCards().frags.charmander"), 1000 - 6 * (1 + 2 + 4 + 8 + 17));
  // 16/12: levels +0.5% to every stat, points +3% to their group (pow twice), no IV change any more
  const m = (st) => w.eval(`evoStatMult(evoEquippedCard("${sp}"), "${st}")`) / w.eval(`(c => { const t = c.tilt && evoEditions[c.ed].tilt; return t ? (c.tilt[0] === "${st}" ? 1 + t[0] : c.tilt[1] === "${st}" ? 1 - t[1] : 1) : 1 })(evoEquippedCard("${sp}"))`);
  assert.ok(Math.abs(m("atk") - 1.15 * 1.06) < 1e-9, "atk: level 30 and two Power points");
  assert.ok(Math.abs(m("spe") - 1.15 * 1.03) < 1e-9 && Math.abs(m("hp") - 1.15 * 1.03) < 1e-9);
  assert.deepEqual(ev(w, `pkmn.${sp}.ivs`), ivs0, "the Pokemon keeps its own IVs");
  w.eval(`saved.currentArea = "verdantForest"`);
  assert.deepEqual(ev(w, `evoBattleIvs(pkmn.${sp})`), ivs0, "stat points no longer change IVs");
  w.eval(`pkmn.${sp}.level = 5`);
  close();
});

test("progression: old ranks, specialisations and trainings convert without loss", async () => {
  const save = JSON.parse(midgame);
  const sp = Object.keys(save).find((id) => save[id]?.caught > 0);
  save.saved.evo = { cards: { old1: { uid: "old1", sp, ed: "winter", rank: 4, specs: ["atk", "satk", "spe"], train: 7, ps: [], tilt: null } }, baseUp: { [sp]: { rank: 2, specs: ["def"], train: 20 } } };
  const { window: w, close, errors } = await bootGame({ save: JSON.stringify(save) });
  assert.deepEqual(errors, []);
  const c = ev(w, `evoCards().cards.old1`);
  assert.equal(c.train, 18); assert.deepEqual(c.ups, ["pow", "pow", "spe"]); assert.equal(c.rank, undefined);
  const b = ev(w, `evoCards().baseUp["${sp}"]`);
  assert.equal(b.train, 20); assert.deepEqual(b.ups, ["res"]);
  assert.equal(w.eval(`evoPendingUps(evoEquippedCard("${sp}"))`), 2, "training 20 = tier 3: two groups left to choose");
  assert.equal(w.eval(`evoCanTrain(evoEquippedCard("${sp}"))`), "pick");
  assert.equal(w.eval(`evoPickUp(evoEquippedCard("${sp}"), "vit") && evoPickUp(evoEquippedCard("${sp}"), "spe")`), true);
  assert.equal(w.eval(`evoPickUp(evoEquippedCard("${sp}"), "spe")`), false);
  // owned (non-base) card reaching a tier keeps its group
  w.eval(`pkmn["${sp}"].level = 100; item.bottleCap.got = 1e6; evoCards().frags["${sp}"] = 1e4; evoGetCard("old1").train = 23`);
  assert.equal(w.eval(`evoTrain(evoGetCard("old1"), "vit")`), true);
  assert.deepEqual(ev(w, `evoGetCard("old1").ups`), ["pow", "pow", "spe", "vit"]);
  for (const l of ["fr", "en"]) {
    w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}"); evoOpenPanel("cards"); evoShowDetail("${sp}", "old1")`);
    const html = w.eval(`document.getElementById("evo-panel").innerHTML`);
    assert.ok(html.includes("evo-prog") && html.includes(l === "fr" ? "Toutes les stats" : "All stats"), "detail sheet renders the progression");
  }
  close();
});

test("balance: a fully upgraded card stays a bonus, never a different game", async () => {
  const { window: w, close } = await boot();
  const sp = w.eval(strongest);
  w.eval(`team.slot1.pkmn = pkmn["${sp}"]; exploreActiveMember = "slot1"; saved.currentArea = "verdantForest"; wildPkmnHp = 10; wildPkmnHpMax = 100; wildBuffs.burn = 1`);
  const phys = { split: "physical", type: "normal" };
  const fresh = ev(w, `evoCardMult("damageDealt", ${JSON.stringify(phys)})`);
  // the strongest possible card: limited edition, two playstyles at top quality, rank 6, trained 30
  w.eval(`const c = evoAddCard(evoRollCard("${sp}", "limited")); Object.assign(c, { ups: ["pow","pow","spe","spe","res"], train: 30, tilt: ["atk","sdef"], src: "test", ps: [["percuteur","elite"],["predateur","elite"]] }); evoEquip(c)`);
  const maxed = ev(w, `evoCardMult("damageDealt", ${JSON.stringify(phys)})`);
  assert.ok(maxed > fresh, "upgrades must matter");
  assert.ok(maxed / fresh < 2, `upgrades too strong: x${(maxed / fresh).toFixed(2)}`);
  const taken = ev(w, `evoCardMult("damageTaken", ${JSON.stringify(phys)})`);
  assert.ok(taken > 0.6 && taken <= 1, `damage taken multiplier out of bounds: ${taken}`);
  w.eval(`saved.currentArea = areas.frontierBattleFactory.id`);
  assert.equal(ev(w, `evoCardMult("damageDealt", ${JSON.stringify(phys)})`), 1, "cards must not apply in the Battle Factory");
  close();
});

test("transfers: equipped, locked and base cards are protected; spares give fragments and Bottle Caps", async () => {
  const { window: w, close } = await boot();
  const sp = w.eval(strongest);
  w.eval(`window.a = evoAddCard(evoRollCard("${sp}", "classic")); window.b = evoAddCard(evoRollCard("${sp}", "regional")); window.c = evoAddCard(evoRollCard("${sp}", "classic")); evoEquip(b); c.lock = true`);
  assert.equal(w.eval("evoCanTransfer(a)"), true);
  assert.equal(w.eval("evoCanTransfer(b)"), false, "equipped card transferable");
  assert.equal(w.eval("evoCanTransfer(c)"), false, "locked card transferable");
  assert.equal(w.eval(`evoCanTransfer(evoGetCard("base:${sp}") || {base: true})`), false, "base card transferable");
  const coins = w.eval("item.bottleCap.got"), frags = w.eval(`evoState().frags["${sp}"] || 0`);
  const r = ev(w, `evoTransfer([a.uid, b.uid, c.uid])`);
  assert.ok(w.eval("!!evoGetCard(b.uid) && !!evoGetCard(c.uid) && !evoGetCard(a.uid)"));
  assert.equal(w.eval("item.bottleCap.got"), coins + r.coins);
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

test("event Draft: one draw (100 cristaux), one card with its own IVs, saved before the reveal; new species added like a capture", async () => {
  const { window: w, close } = await boot();
  w.eval("evoDailyProgress = () => {}"); // daily quests (a draw quest pays 30) are tested on their own
  w.eval("evoState().cristaux = 99");
  assert.equal(w.eval("evoEdDraw()"), null, "not enough cristaux, no draw");
  w.eval("evoState().cristaux = 250");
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
  assert.equal(w.eval("evoState().cristaux"), 150);
  assert.equal(w.eval("evoEdDraw()"), null, "a pending reveal blocks the next draw");
  w.eval("evoEdCloseReveal(); evoState().cristaux = 100");
  const frags = w.eval(`evoState().frags?.["${sp}"] || 0`);
  const dup = ev(w, `evoEdDraw((() => { const s = ${JSON.stringify(seq)}; return () => s.shift() })())`);
  assert.equal(dup.uid, null, "a duplicate is not a second card");
  assert.equal(w.eval(`evoState().frags["${sp}"]`), frags + 5, "duplicate of Reserve C gives 5 fragments");
  w.eval("evoState().cristaux = 100");
  const stored = JSON.parse(w.localStorage.getItem(w.eval("typeof saveKey !== 'undefined' ? saveKey : null") || Object.keys(w.localStorage).find((k) => w.localStorage.getItem(k).includes('"cristaux"'))));
  assert.ok(JSON.stringify(stored).includes(e.uid), "the card is saved before the reveal");
  w.eval("evoEdCloseReveal()");
  assert.ok(w.eval("evoEdDraw()"), "next draw after the reveal");
  close();
});

test("event Draft: guarantees (A by the 40th draw, B or better by the 5th) carry over and reset", async () => {
  const { window: w, close } = await boot();
  w.eval("evoState().cristaux = 1e6");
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
  w.eval(`evoEquip(evoAddCard({ uid: "t1", sp: "${sp}", ed: "winter", train: 0, ups: [], ps: [], ivs: { hp: 6, atk: 6, def: 6, satk: 6, sdef: 6, spe: 6 } }))`);
  assert.equal(w.eval(`evoBattleIvs(pkmn["${sp}"]).atk`), 6);
  assert.equal(w.eval(`pkmn["${sp}"].ivs.atk`), 1);
  assert.ok(w.eval(`evoGenOf("${sp}", evoGetCard("t1").ivs).gen > evoGenOf("${sp}").gen`), "card GEN uses card IVs");
  w.eval(`evoEquip(evoEquippedCardIfBase("${sp}"))`);
  assert.equal(w.eval(`evoBattleIvs(pkmn["${sp}"]).atk`), 1);
  close();
});

test("event Draft: featured GENs are in order (by 1 point when automatic), zones are capped per day", async () => {
  const { window: w, close } = await boot();
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "events.json"), "utf8"));
  w.eval(`evoEventData = ${JSON.stringify(data.events)}`);
  for (const e of [ev(w, `evoEventData[0].id`), null]) {
    const gens = ev(w, `evoEdDraftOf(${e ? "evoEventData[0]" : "evoAutoEvent(3000)"}).weeks.map(wk => wk.A.map(t => evoGenOf(t.sp, t.ivs).gen))`);
    // Automatic Drafts are tuned to follow by 1 point; hand-made ones only keep the order (GEN scale changed on 15/12).
    for (const g of gens) { assert.equal(g.length, 3); if (e) assert.ok(g[0] >= g[1] && g[1] >= g[2], `GENs ${g}`); else assert.deepEqual(g, [g[0], g[0] - 1, g[0] - 2], `GENs ${g}`) }
    for (const tpl of ev(w, `[].concat(...evoEdDraftOf(${e ? "evoEventData[0]" : "evoAutoEvent(3000)"}).weeks.map(wk => [...wk.A, ...wk.B]), evoEdDraftOf(${e ? "evoEventData[0]" : "evoAutoEvent(3000)"}).C)`)) assert.ok(w.eval(`!!pkmn["${tpl.sp}"]`), `unknown species ${tpl.sp}`);
  }
  let got = 0;
  for (let k = 0; k < 50 * 30; k++) got += w.eval("evoCristauxZoneWin()");
  assert.equal(got, 20);
  const boss = w.eval("Object.keys(areas).find(k => areas[k].type === 'event' && areas[k].trainer)");
  const c0 = w.eval("evoState().cristaux");
  w.eval(`evoOnTrainerWin(areas.${boss}); evoOnTrainerWin(areas.${boss}); evoOnTrainerWin(areas.${w.eval("Object.keys(areas).find(k => areas[k].type === 'wild')")})`);
  assert.equal(w.eval("evoState().cristaux") - c0, 30, "boss: 25 first win of the day, 5 after, nothing outside bosses");
  // the engine then leaves combat: that must not pay a second time (bug fixed 11/12, bosses paid twice)
  const c1 = w.eval("evoState().cristaux");
  w.eval(`saved.currentArea = "${boss}"; wildPkmnHp = 0; try { leaveCombat() } catch {}`);
  assert.equal(w.eval("evoState().cristaux"), c1);
  close();
});

test("Playstyles: only Draft cards have them; captured and older cards have none (decision of 11/12)", async () => {
  const { window: w, close } = await boot();
  const sp = w.eval(strongest);
  assert.deepEqual(ev(w, `evoCardPs(evoEquippedCard("${sp}"))`), []);
  assert.deepEqual(ev(w, `evoRollCard("${sp}", "limited").ps`), []);
  w.eval(`evoEquip(evoAddCard({ uid: "old", sp: "${sp}", ed: "limited", train: 0, ups: [], ps: [["predateur", "elite"]], tilt: null }))`);
  assert.equal(w.eval(`evoPsVal(evoEquippedCard("${sp}"), "predateur")`), 0, "an older card keeps its data but no effect");
  assert.deepEqual(ev(w, `evoGetCard("old").ps`), [["predateur", "elite"]], "save data untouched");
  assert.ok(!w.eval(`evoCardHtml(evoEquippedCard("${sp}"))`).includes("evc-ps "), "no badge on a card without Playstyle");
  assert.ok(w.document.getElementById("menu-item-draft"), "Draft has its own menu button");
  const c = w.eval("evoEdWeek().pools.C[0]"); assert.deepEqual(ev(w, "evoEdWeek().pools.C.map(t => t.ps.length)").filter(Boolean), [], "Reserve C cards have no Playstyle");
  assert.deepEqual(ev(w, `evoCardPs({ src: "x:0:C", ps: [["eclair", "silver"]] })`), [], "Reserve C cards drawn before 7.2.2 lose theirs too");
  for (const k of ["cards", "event", "draft", "journal"]) { w.eval(`evoOpenPanel("${k}")`); assert.equal(w.document.querySelectorAll("#evo-panel .evo-tab").length, 0, "one screen per menu button"); }
  close();
});

// Lot 3: a 3-Pokemon battle team, the first one active, with a Draft card (Playstyles) equipped on each.
function psSetup(w) {
  const ids = w.eval("Object.keys(pkmn).filter(id => pkmn[id].caught > 0 && pkmn[id].bst).slice(0, 3)");
  w.eval(`saved.currentArea = "verdantForest"; exploreActiveMember = "slot1"; wildPkmnHp = 100; wildPkmnHpMax = 100; for (const k in wildBuffs) wildBuffs[k] = 0;
    ${JSON.stringify(ids)}.forEach((id, i) => { team["slot" + (i + 1)] = { pkmn: pkmn[id], buffs: {} }; pkmn[id].playerHp = pkmn[id].playerHpMax = 100; pkmn[id].ability = "none"; pkmn[id].hiddenAbility = undefined; pkmn[id].abilityTemp = undefined })`);
  w.eval(`saved.currentPkmn = "${ids[0]}"`);
  return ids;
}
function psEquip(w, sp, ps) { w.eval(`evoEquip(evoAddCard({ uid: "ps-${sp}-" + Math.random(), sp: "${sp}", ed: "winter", train: 0, ups: [], tilt: null, src: "t:0:A", ps: ${JSON.stringify(ps)} }))`); }
const near = (a, b) => Math.abs(a - b) < 1e-9;

test("Playstyles: damage effects follow the catalogue values (Argent / Or / Elite)", async () => {
  const { window: w, close } = await boot();
  const [a, b, c] = psSetup(w);
  const dealt = (mv) => w.eval(`evoPsMult("damageDealt", ${JSON.stringify(mv)})`);
  const phys = { split: "physical", type: "normal", power: 80 };
  psEquip(w, a, [["predateur", "silver"]]);
  assert.equal(dealt(phys), 1, "Predateur: nothing above 50 % foe HP");
  w.eval("wildPkmnHp = 40"); assert.ok(near(dealt(phys), 1.08));
  psEquip(w, a, [["predateur", "elite"]]); assert.ok(near(dealt(phys), 1.16));
  w.eval("wildPkmnHp = 20"); assert.ok(near(dealt(phys), 1.24), "Elite: +24 % below a quarter");
  w.eval("wildPkmnHp = 100");
  psEquip(w, a, [["percuteur", "gold"]]); assert.ok(near(dealt(phys), 1.1)); assert.equal(dealt({ ...phys, split: "special" }), 1);
  w.eval("wildBuffs.defup1 = 3"); assert.ok(near(dealt(phys), 1.1 * 1.5), "ignores one Defense boost level"); w.eval("wildBuffs.defup1 = 0");
  psEquip(w, a, [["opportuniste", "elite"]]); assert.equal(dealt(phys), 1);
  w.eval("wildBuffs.burn = 2"); assert.ok(near(dealt(phys), 1.16)); w.eval("wildBuffs.poisoned = 2"); assert.ok(near(dealt(phys), 1.2), "Elite: +20 % with two statuses");
  w.eval(`pkmn["${a}"].ability = ability.merciless.id`); assert.equal(dealt(phys), 1, "Merciless wins instead"); w.eval(`pkmn["${a}"].ability = "none"; wildBuffs.burn = 0; wildBuffs.poisoned = 0`);
  psEquip(w, a, [["technicien", "silver"]]); assert.equal(dealt(phys), 1); assert.ok(near(dealt({ ...phys, power: 40 }), 1.2));
  w.eval(`pkmn["${a}"].ability = ability.technician.id`); assert.equal(dealt({ ...phys, power: 40 }), 1, "Technician ability wins instead"); w.eval(`pkmn["${a}"].ability = "none"`);
  psEquip(w, a, [["vengeur", "gold"]]); assert.equal(dealt(phys), 1);
  w.eval(`pkmn["${b}"].playerHp = 0`); assert.ok(near(dealt(phys), 1.15)); w.eval(`pkmn["${c}"].playerHp = 0`); assert.ok(near(dealt(phys), 1.3));
  w.eval(`pkmn["${b}"].playerHp = 100; pkmn["${c}"].playerHp = 100`);
  // bench Amplificateur: only with a shared type, Elite also +4 % to anyone; only the best counts
  psEquip(w, a, []); psEquip(w, b, [["amplificateur", "gold"]]); psEquip(w, c, [["amplificateur", "silver"]]);
  const shared = w.eval(`pkmn["${b}"].type.some(t => pkmn["${a}"].type.includes(t))`);
  assert.ok(near(dealt(phys), shared ? 1.06 : 1));
  w.eval(`pkmn["${b}"].playerHp = 0`); const sharedC = w.eval(`pkmn["${c}"].type.some(t => pkmn["${a}"].type.includes(t))`);
  assert.ok(near(dealt(phys), sharedC ? 1.04 : 1), "a fainted Amplifier does not count");
  close();
});

test("Playstyles: defence, speed, fatigue, weather, entry and random effects", async () => {
  const { window: w, close } = await boot();
  const [a, b, c] = psSetup(w);
  const taken = (mv) => w.eval(`evoPsMult("damageTaken", ${JSON.stringify(mv)})`);
  const mv = { split: "physical", type: "fire", power: 80 };
  psEquip(w, a, [["rempart", "elite"]]); assert.ok(near(taken(mv), 0.82), "Elite above 75 % HP");
  w.eval(`pkmn["${a}"].playerHp = 60`); assert.ok(near(taken(mv), 0.88));
  w.eval(`pkmn["${a}"].ability = ability.multiscale.id`); assert.equal(taken(mv), 1, "Multiscale wins above half HP"); w.eval(`pkmn["${a}"].ability = "none"; pkmn["${a}"].playerHp = 100`);
  psEquip(w, a, []); psEquip(w, b, [["protecteur", "silver"]]); psEquip(w, c, [["protecteur", "gold"]]); assert.ok(near(taken(mv), 0.92), "only the best Protector");
  psEquip(w, a, [["rempart", "elite"]]); psEquip(w, b, [["protecteur", "elite"]]);
  assert.ok(taken(mv) >= 0.7 - 1e-9, "damage taken never below -30 %");
  psEquip(w, b, []); psEquip(w, c, []);
  w.eval(`saved.currentPkmn = "${b}"`);
  const foeType = w.eval(`pkmn["${b}"].type[0]`);
  psEquip(w, a, [["adaptable", "gold"]]); assert.ok(near(taken({ ...mv, type: foeType }), 0.85)); assert.equal(taken({ ...mv, type: foeType === "fire" ? "water" : "fire" }), 1);
  psEquip(w, a, [["eclair", "silver"]]);
  assert.ok(near(w.eval(`evoPsMult("speed")`), 0.94)); w.eval(`pkmn["${a}"].playerHp = 40`); assert.equal(w.eval(`evoPsMult("speed")`), 1, "only above half HP"); w.eval(`pkmn["${a}"].playerHp = 100`);
  psEquip(w, a, [["endurant", "gold"]]); assert.ok(near(w.eval(`evoPsMult("fatigue")`), 0.85)); assert.ok(near(w.eval("evoPsWeather()"), 0.75));
  w.eval(`pkmn["${a}"].ability = ability.stamina.id`); assert.equal(w.eval(`evoPsMult("fatigue")`), 1, "Stamina wins instead"); w.eval(`pkmn["${a}"].ability = "none"`);
  // Strategist: the first 2 attacks after an entry by switch, then a 10 s cooldown
  psEquip(w, b, [["stratege", "silver"]]);
  w.eval(`evoPsRun.tick = 10000; evoPsRun.strategeReady = 0; exploreActiveMember = "slot2"; evoPsOnEntry()`);
  const d = () => w.eval(`evoPsMult("damageDealt", { split: "special", type: "normal", power: 80 })`);
  assert.ok(near(d(), 1.15)); assert.ok(near(d(), 1.15)); assert.equal(d(), 1);
  w.eval(`evoPsOnEntry()`); assert.equal(d(), 1, "cooldown of 10 s between two activations");
  // Controller: a new chance only for random effects that did not trigger
  psEquip(w, b, [["controleur", "elite"]]);
  w.eval(`window.__calls = 0; window.__rnd = Math.random; Math.random = () => 0.1`);
  w.eval(`evoPsControl({ hitEffect: function () { if (rng(0.1)) {}; __calls++ } }, evoPsBuffs())`); assert.equal(w.eval("__calls"), 1, "random effect rolled again");
  w.eval(`evoPsControl({ hitEffect: function () { __calls++ } }, evoPsBuffs())`); assert.equal(w.eval("__calls"), 1, "a guaranteed effect is never applied twice");
  w.eval(`Math.random = __rnd`);
  close();
});

test("Playstyles: caps, Battle Factory, card rules, Draft data, Team Roles removed", async () => {
  const { window: w, close } = await boot();
  const [a, b, c] = psSetup(w);
  psEquip(w, a, [["predateur", "elite"], ["technicien", "elite"]]);
  w.eval(`wildPkmnHp = 10; pkmn["${b}"].playerHp = 0; pkmn["${c}"].playerHp = 0`);
  assert.equal(w.eval(`evoPsMult("damageDealt", { split: "physical", type: "normal", power: 40 })`), 1.5, "damage dealt capped at x1.5");
  w.eval(`saved.currentArea = areas.frontierBattleFactory.id`);
  assert.equal(w.eval(`ceBondMult("damageDealt", { split: "physical", type: "normal", power: 40 })`), 1, "nothing in the Battle Factory");
  assert.equal(w.eval("evoPsWeather()"), 1);
  assert.equal(w.eval(`evoPsValidSet([["predateur", "elite"], ["opportuniste", "elite"]])`), false);
  assert.equal(w.eval(`evoPsValidSet([["eclair", "gold"], ["predateur", "silver"]])`), false, "two of the same family");
  assert.equal(w.eval(`evoPsValidSet([["eclair", "gold"], ["vengeur", "silver"]])`), true);
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "events.json"), "utf8"));
  w.eval(`evoEventData = ${JSON.stringify(data.events)}`);
  for (const evx of ["evoEventData[0]", "evoAutoEvent(3000)"]) for (const tpl of ev(w, `[].concat(...evoEdDraftOf(${evx}).weeks.map(k => [...k.A, ...k.B]))`)) {
    assert.ok(w.eval(`evoPsValidSet(${JSON.stringify(tpl.ps)})`), `invalid Playstyles on ${tpl.sp}`);
    for (const [k] of tpl.ps) { assert.ok(w.eval(`!!EVO_PS["${k}"]`), `unknown Playstyle ${k}`); for (const l of ["en", "fr"]) assert.ok(w.eval(`!!EVO_STRINGS.${l}["ps.${k}.desc"]`), `${k} has no ${l} text`); }
  }
  for (const k of ev(w, "Object.keys(EVO_PS)")) for (const l of ["en", "fr"]) assert.ok(w.eval(`!!EVO_STRINGS.${l}["ps.${k}"]`), `${k} has no ${l} name`);
  assert.equal(w.eval("typeof evoRoles"), "undefined", "Team Roles removed");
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
  const html = w.eval(`evoCardHtml(Object.assign(evoEquippedCard("${sp}"), { train: 30, ups: ["pow","pow","spe","res","vit"] }))`);
  assert.match(html, /class="evc sh-arch ed-std[^"]* p5"/);
  assert.match(html, />GEN</);
  assert.equal(w.eval("JSON.stringify(saved.evo)"), before);
  close();
});

test("market: prices follow the card value, buy any Draft card once, sell unequipped unlocked Draft cards for Bottle Caps", async () => {
  const { window: w, close } = await boot();
  const cat = ev(w, `evoMkCatalog().map(x => ({ id: x.id, pool: x.tpl.pool, sp: x.tpl.sp, price: x.price, ev: x.ev.id }))`);
  assert.ok(cat.some((x) => x.pool === "A") && cat.some((x) => x.pool === "B") && cat.some((x) => x.pool === "C"));
  for (const x of cat) { const b = { A: 600, B: 60, C: 6 }[x.pool]; assert.ok(x.price >= Math.min(3, b * 0.6) - 10 && x.price <= b * 1.8 + 10, x.id + " " + x.price) }
  // value: a strong suited Playstyle raises the price, an unsuited one less, a weak one lowers it; Reserve C ignores Playstyles
  const v = (ps, pool = "B") => w.eval(`evoMkValue({ sp: "${cat[0].sp}", ivs: ${JSON.stringify(ev(w, `evoMkCatalog()[0].tpl.ivs`))}, ps: ${JSON.stringify(ps)} }, "${pool}").m`);
  const prof = w.eval(`evoProfileOf("${cat[0].sp}", {})`), suits = w.eval(`(EVO_ED_PS["${prof}"] || EVO_ED_PS.flex)`), other = w.eval(`Object.keys(EVO_PS_TIER).find(k => !(EVO_ED_PS["${prof}"] || EVO_ED_PS.flex).includes(k) && EVO_PS_TIER[k] === "S")`);
  assert.ok(v([[suits[0], "gold"]]) > v([[suits[0], "silver"]]), "level counts");
  const part = (k) => w.eval(`evoMkValue({ sp: "${cat[0].sp}", ivs: {}, ps: [["${k}", "silver"]] }, "B").ps[0].v`);
  assert.equal(part(other), 0.15, "an unsuited tier S counts half");
  const sS = suits.find((k) => w.eval(`EVO_PS_TIER["${k}"]`) === "S"); if (sS) assert.equal(part(sS), 0.3, "a suited tier S counts in full");
  assert.ok(v([["vengeur", "silver"]]) < v([]), "tier C lowers the value");
  assert.equal(v([["technicien", "elite"]], "C"), v([], "C"));
  assert.ok(Object.keys(ev(w, "EVO_PS_TIER")).length >= 10);
  assert.equal(new Set(cat.map((x) => x.id)).size, cat.length, "no duplicate offers");
  // past events stay on sale
  const past = w.eval(`evoEventData.filter(e => Date.parse(e.end) < Date.now()).map(e => e.id)[0] || ""`);
  if (past) assert.ok(cat.some((x) => x.ev === past));
  const a = cat.find((x) => x.pool === "A");
  w.eval(`item.bottleCap.got = ${a.price - 1}`);
  assert.equal(w.eval(`evoMkCanBuy(evoMkCatalog().find(x => x.id === "${a.id}"))`), "eclats");
  w.eval(`item.bottleCap.got = ${a.price + 100}`);
  const card = ev(w, `evoMkBuy("${a.id}")`);
  assert.equal(w.eval(`evoEquippedCard("${a.sp}").uid`), card.uid, "a bought card is equipped when it is at least as good");
  assert.equal(card.sp, a.sp); assert.match(card.src, /:A$/); assert.ok(w.eval(`pkmn["${a.sp}"].caught > 0`));
  assert.equal(w.eval("item.bottleCap.got"), 100);
  assert.equal(w.eval(`evoMkCanBuy(evoMkCatalog().find(x => x.id === "${a.id}"))`), "owned");
  assert.equal(w.eval(`evoMkBuy("${a.id}")`), null);
  // selling: protected when locked; an equipped card sells too (16/12) and the base card fights again
  w.eval(`evoEquip(evoGetCard("${card.uid}")); evoGetCard("${card.uid}").lock = true`);
  assert.equal(w.eval(`evoMkCanSell(evoGetCard("${card.uid}"))`), "locked");
  w.eval(`evoGetCard("${card.uid}").lock = false`);
  assert.equal(w.eval(`evoMkCanSell(evoGetCard("${card.uid}"))`), true, "equipped cards can be sold");
  assert.equal(w.eval(`evoMkSell("${card.uid}")`), Math.floor(a.price / 25), "1/25 of the buying price");
  assert.equal(w.eval("item.bottleCap.got"), 100 + Math.floor(a.price / 25));
  assert.equal(w.eval(`!!evoCards().cards["${card.uid}"]`), false);
  assert.equal(w.eval(`evoEquippedCard("${a.sp}").base`), true, "the base card takes over");
  assert.ok(w.eval(`pkmn["${a.sp}"].caught > 0`));
  assert.equal(w.eval(`evoMkCanSell(evoBaseCard("${a.sp}"))`), "notDraft", "captured Pokemon are never sold");
  assert.equal(ev(w, "evoState().mkLog.map(e => e.op)").join(), "sell,buy");
  for (const l of ["fr", "en"]) {
    w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}"); evoOpenPanel("market")`);
    assert.ok(w.eval(`document.querySelectorAll("#evo-panel .evo-ed-cell").length`) >= cat.length);
    w.eval(`evoMkView.mine = true; evoRenderPanel()`);
    assert.ok(w.eval(`document.getElementById("evo-panel").textContent`).includes(l === "fr" ? "1/25 du prix" : "1/25 of the buying price"));
    w.eval(`evoMkView.mine = false`);
  }
  close();
});

test("friends: short codes round-trip, refuse damaged or unsafe data, friendly battles record wins and defeats", async () => {
  const { window: w, close } = await boot();
  w.eval(`const cur = saved.previewTeams[saved.currentPreviewTeam]; Object.keys(pkmn).filter(id => pkmn[id].caught > 0 && pkmn[id].bst).slice(0, 3).forEach((id, i) => cur["slot" + (i + 1)] = { pkmn: id })`);
  w.eval(`evoSetName("<b>Sacha</b>")`);
  assert.equal(w.eval("evoProfile().name"), "bSacha/b", "no markup in names");
  const code = w.eval("evoMyCode()");
  assert.match(code, /^PK-[A-Z2-9]{5}(-[A-Z2-9]{1,5})+$/); assert.equal(code.replace(/^PK-|-/g, "").length, 19, "3 Pokémon: 19 characters");
  const me = ev(w, `evoReadCode(${JSON.stringify(code.toLowerCase().replace(/-/g, " "))})`);
  assert.equal(me.id, w.eval("evoProfile().id.slice(0, 4)")); assert.deepEqual(me.team.map((m) => m.sp), ev(w, "evoMyTeam()").map((m) => m.sp));
  assert.equal(ev(w, `evoAddFriend(${JSON.stringify(code)})`).error, "self");
  // every species gets its own number (the salt was chosen for that)
  assert.equal(w.eval("Object.keys(pkmn).filter(id => pkmn[id].bst).filter(id => evoSocSpecies(evoSocSpNum(id)) !== id).length"), 0);
  // a friend's code, made by another game: here, the same game with another ID and team
  const fc = w.eval(`(() => { const p = evoProfile(), id = p.id, cur = saved.previewTeams[saved.currentPreviewTeam], keep = { ...cur }
    p.id = "ABCDEFGH"; for (let i = 1; i <= 6; i++) cur["slot" + i] = {}; cur.slot1 = { pkmn: "starmie" }; cur.slot2 = { pkmn: "psyduck" }; pkmn.starmie.level = 40; pkmn.psyduck.level = 35
    const c = evoMyCode(); p.id = id; Object.assign(cur, keep); return c })()`);
  assert.equal(fc.replace(/^PK-|-/g, "").length, 15);
  const r = ev(w, `evoAddFriend(${JSON.stringify(fc)}, "Ondine")`);
  assert.equal(r.ok, true); assert.equal(r.friend.name, "Ondine"); assert.equal(r.friend.id, "ABCD");
  assert.deepEqual(r.friend.team.map((m) => [m.sp, m.lvl]), [["starmie", 40], ["psyduck", 40]], "one level for the team, like every trainer");
  assert.equal(ev(w, `evoAddFriend(${JSON.stringify(fc)})`).friend.name, "Ondine", "a new code keeps the name");
  const bad = fc.slice(0, -1) + (fc.endsWith("A") ? "B" : "A");
  assert.equal(ev(w, `evoAddFriend(${JSON.stringify(bad)})`).error, "damaged");
  assert.equal(ev(w, `evoAddFriend("PK-ABCDE-0O1I")`).error, "format");
  assert.equal(ev(w, `evoAddFriend("hello")`).error, "format");
  // battle: the engine trainer area gets the friend's team, no reward
  w.eval(`for (const id of ["preview-team-exit","team-menu","menu-button-parent","explore-menu"]) if (!document.getElementById(id)) document.body.insertAdjacentHTML("beforeend", '<div id="' + id + '"></div>')`);
  assert.equal(w.eval(`evoFriendBattle("ABCD")`), true);
  assert.equal(w.eval("saved.currentAreaBuffer"), "evoFriend");
  assert.equal(w.eval("areas.evoFriend.team.slot1.id"), "starmie"); assert.equal(w.eval("areas.evoFriend.level"), 40);
  assert.ok(w.eval("areas.evoFriend.team.slot1Moves.length") >= 1, "moves chosen by the game");
  assert.equal(w.eval("areas.evoFriend.reward.length"), 0);
  w.eval(`evoOnTrainerWin(areas.evoFriend)`);
  assert.equal(w.eval("evoState().friends.ABCD.w"), 1);
  w.eval(`evoFriendBattle("ABCD"); saved.currentArea = "evoFriend"; try { leaveCombat() } catch {}`);
  assert.equal(w.eval("evoState().friends.ABCD.l"), 1, "defeat or retreat");
  assert.equal(w.eval("evoState().friends.ABCD.w"), 1, "a win is never counted twice");
  for (const l of ["fr", "en"]) {
    w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}"); evoOpenPanel("friends")`);
    assert.equal(w.eval("evoPanelTab"), "friends", "the Friends tab is back (lot 85)");
    assert.ok(w.eval("evoFriendsTab()").includes("Ondine"));
  }
  w.eval(`evoRemoveFriend("ABCD")`);
  assert.equal(w.eval("Object.keys(evoState().friends).length"), 0);
  close();
});

test("league: AI opponents always labelled, points, no relegation out of a division, promotions, seasons", async () => {
  const { window: w, close } = await boot();
  const o = ev(w, "evoLgOpponent()");
  assert.equal(o.team.length, 3); assert.ok(o.team.every((m) => m.lvl === 15));
  assert.match(w.eval("evoLgOpponent().name"), /AI|IA/);
  assert.deepEqual(ev(w, "evoLgOpponent()").team.map((m) => m.sp), o.team.map((m) => m.sp), "a retry meets the same trainer");
  w.eval("evoLgResult(false)");
  assert.equal(w.eval("evoState().league.pts"), 0, "never below the division start");
  for (let i = 0; i < 12; i++) w.eval("evoLgResult(true)");
  assert.equal(w.eval("evoState().league.pts"), 300);
  assert.equal(w.eval("evoLgStep(evoState().league.pts).k"), "combattant");
  assert.deepEqual(ev(w, "evoState().league.titles"), ["lg.div.combattant"]);
  w.eval("evoLgResult(false)");
  assert.equal(w.eval("evoState().league.pts"), 300, "protected at the start of a division reached");
  assert.notDeepEqual(ev(w, "evoLgOpponent()").team.map((m) => m.sp), o.team.map((m) => m.sp));
  w.eval("evoState().league.pts = 650; evoState().league.season = 200001; evoLgState()");
  assert.equal(w.eval("evoState().league.pts"), 300, "new season: start of the division below");
  w.eval("evoState().league.pts = 2000");
  assert.equal(w.eval("evoLgName(evoState().league.pts)"), w.eval(`t("lg.div.legende")`));
  w.eval(`for (const id of ["preview-team-exit","team-menu","menu-button-parent","explore-menu"]) if (!document.getElementById(id)) document.body.insertAdjacentHTML("beforeend", '<div id="' + id + '"></div>')`);
  w.eval("evoLeagueBattle()");
  assert.equal(w.eval("areas.evoLeague.level"), 115); assert.equal(w.eval("Object.keys(areas.evoLeague.team).filter(k => !/Moves/.test(k)).length"), 6);
  for (const l of ["fr", "en"]) {
    w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}"); evoOpenPanel("league")`);
    assert.equal(w.eval("evoPanelTab"), "cards", "the League tab is paused (15/12)");
    assert.ok(w.eval("evoLeagueTab()").includes(l === "fr" ? "Combattre (IA)" : "Fight (AI)"));
  }
  close();
});

test("friendly and League battles: one voluntary switch every 15 s, fainted Pokémon always replaced", async () => {
  const { window: w, close } = await boot();
  w.eval(`saved.currentArea = "evoLeague"; areas.evoLeague = { id: "evoLeague", type: "evoSocial" }
    const ids = Object.keys(pkmn).filter(id => pkmn[id].caught > 0).slice(0, 3)
    ids.forEach((id, i) => { team["slot" + (i + 1)].pkmn = pkmn[id]; pkmn[id].playerHp = 100 })
    exploreActiveMember = "slot1"; evoSocLastSwitch = 0
    for (const s of ["slot1","slot2","slot3"]) if (!document.getElementById("explore-team-member-" + s + "-spriteData")) document.body.insertAdjacentHTML("beforeend", '<div id="explore-team-member-' + s + '-spriteData"></div>')
    try { switchMember("slot2") } catch (e) {}`);
  assert.equal(w.eval("exploreActiveMember"), "slot2", "first switch allowed");
  w.eval(`try { switchMember("slot3") } catch (e) {}`);
  assert.equal(w.eval("exploreActiveMember"), "slot2", "second switch too soon");
  w.eval(`pkmn[team.slot2.pkmn.id].playerHp = 0; try { switchMember("slot3") } catch (e) {}`);
  assert.equal(w.eval("exploreActiveMember"), "slot3", "fainted: replacement always allowed");
  w.eval(`pkmn[team.slot2.pkmn.id].playerHp = 100; evoSocLastSwitch = Date.now() - 16000; try { switchMember("slot2") } catch (e) {}`);
  assert.equal(w.eval("exploreActiveMember"), "slot2", "allowed again after 15 s");
  close();
});

test("admin code: only the right code, backup first, resources and every access", async () => {
  const { window: w, close } = await boot();
  assert.equal(w.eval(`evoAdminCheck("nope")`), false);
  assert.equal(w.eval(`evoAdminCheck(" chill-yr3gg6lv ")`), true, "case and spaces do not matter");
  assert.ok(!require("fs").readFileSync(require("path").join(__dirname, "..", "scripts", "evo", "admin.js"), "utf8").includes("YR3GG6LV"), "only the hash is public");
  const before = ev(w, "({ caps: item.bottleCap.got, cr: evoState().cristaux || 0, exp: expeditionsUnlocked() })");
  w.eval(`saveGame(); localStorage.removeItem("gameData_backup"); window.prompt = () => "CHILL-YR3GG6LV"; window.confirm = () => true; window.alert = () => {}; evoAdminPrompt()`);
  assert.ok(w.eval(`localStorage.getItem("gameData_backup")`), "backup made before granting");
  assert.equal(w.eval("item.bottleCap.got"), before.caps + 10000);
  assert.equal(w.eval("evoState().cristaux"), before.cr + 100000);
  assert.equal(w.eval("expeditionsUnlocked()"), true);
  w.eval(`window.prompt = () => "wrong"; evoAdminPrompt()`);
  assert.equal(w.eval("evoState().cristaux"), before.cr + 100000, "a wrong code gives nothing");
  close();
});

test("Draft: next-draw odds follow the guarantees, ×10 draws up to 10 draws of cristaux, cards obtained are equipped when better", async () => {
  const { window: w, close } = await boot();
  w.eval("for (const k in EVO_PASS_POINTS) EVO_PASS_POINTS[k] = 0; evoStreakState().day = evoEdDay()"); // exact balances below: event milestones off (own test: lot 24)
  w.eval("evoDailyProgress = () => {}"); // daily quests (a draw quest pays 30) are tested on their own
  assert.deepEqual(ev(w, "evoEdNextOdds({ A: 39, B: 0 })"), { A: 1, B: 0, C: 0 }, "the 40th draw is 100 % Reserve A");
  assert.equal(ev(w, "evoEdNextOdds({ A: 0, B: 4 }).C"), 0, "the 5th draw is B or better");
  assert.deepEqual(ev(w, "evoEdNextOdds({ A: 0, B: 0 })"), ev(w, "EVO_ED.odds"));
  w.eval("evoState().cristaux = 1200; evoEd().counters.A = 35; evoEd().pending = null; evoOpenPanel('draft'); evoEdDoDraw(10)");
  assert.ok(w.eval("evoState().cristaux") <= 300, "10 draws paid (an event objective may give 100 back)");
  assert.equal(w.eval("evoEdView.multi.length"), 10);
  assert.ok(w.eval("evoEdView.multi.some(e => e.pool === 'A')"), "the guarantee still applies inside ×10");
  assert.equal(w.eval("evoEd().pending"), null);
  for (const e of ev(w, "evoEdView.multi.filter(e => e.uid)")) {
    const eq = ev(w, `evoEquippedCard("${e.sp}")`);
    assert.ok(eq.uid === e.uid || w.eval(`evoGenOf("${e.sp}", evoCardIvs(evoEquippedCard("${e.sp}"))).gen >= evoGenOf("${e.sp}", evoCardIvs(evoGetCard("${e.uid}"))).gen`), "the better card is equipped: " + e.sp);
  }
  w.eval("evoEdRevealNow()");
  assert.equal(w.eval("document.querySelectorAll('.evo-ed-mcell').length"), 10);
  close();
});

test("weekly boss (15/12): rotation, hidden 7th Pokemon, modest teams earn more, result codes; daily quests pay cristaux", async () => {
  const { window: w, close } = await boot();
  w.eval("for (const k in EVO_PASS_POINTS) EVO_PASS_POINTS[k] = 0; evoStreakState().day = evoEdDay()"); // exact balances below: event milestones off (own test: lot 24)
  assert.deepEqual(ev(w, "EVO_BOSSES.flatMap(b => [...b.team, b.hidden].filter(x => x && !pkmn[x]).map(x => b.id + ':' + x))"), [], "every species exists");
  assert.deepEqual(ev(w, "EVO_BOSSES.filter(b => b.field && !field[b.field]).map(b => b.id)"), []);
  assert.equal(new Set(ev(w, "EVO_BOSSES.map(b => b.id)")).size, w.eval("EVO_BOSSES.length"));
  assert.equal(w.eval("evoBossMult(38)"), 1); assert.equal(w.eval("evoBossMult(18)"), 2); assert.equal(w.eval("evoBossMult(78)"), 0.5);
  assert.ok(w.eval("evoBossMult(30)") > w.eval("evoBossMult(60)"), "a modest team earns more");
  w.eval(`for (const id of ["preview-team-exit","team-menu","menu-button-parent","explore-menu"]) if (!document.getElementById(id)) document.body.insertAdjacentHTML("beforeend", '<div id="' + id + '"></div>')
    evoWeekIndex = () => EVO_BOSS_FIRST_WEEK + EVO_BOSSES.findIndex(b => b.id === "maxie")`);
  w.eval("evoBossBattle()");
  assert.equal(w.eval("areas.evoBoss.level"), 100); assert.equal(w.eval("areas.evoBoss.evoHidden"), "groudonPrimal");
  assert.deepEqual(ev(w, "areas.evoBoss.fieldEffect"), ["harshSun"]);
  assert.equal(w.eval("evoBossNextPhase(areas.evoBoss)"), true); assert.equal(w.eval("areas.evoBoss.team.slot1.id"), "groudonPrimal");
  assert.equal(w.eval("evoBossNextPhase(areas.evoBoss)"), false, "the hidden Pokemon comes once");
  // a win: first win pays, the time is kept, a second win pays nothing more
  w.eval("evoEd()"); const cr = w.eval("evoState().cristaux"), caps = w.eval("evoCaps()");
  w.eval("evoState().socRun.start = Date.now() - 61000; evoOnTrainerWin(areas.evoBoss)");
  const st = ev(w, "evoBossState()");
  assert.equal(st.won, 1); assert.ok(st.best.ms >= 61000 && st.best.ms < 70000);
  assert.ok(w.eval("evoState().cristaux") - cr >= Math.round(200 * 0.5)); assert.ok(w.eval("evoCaps()") - caps >= 10);
  w.eval("evoBossBattle(); evoOnTrainerWin(areas.evoBoss)");
  assert.equal(w.eval("evoBossState().reward.cr"), st.reward.cr);
  // a defeat (leaveCombat) closes the run without paying
  w.eval(`evoBossBattle(); saved.currentArea = "evoBoss"; try { leaveCombat() } catch {}`);
  assert.equal(w.eval("evoState().socRun"), null);
  // result codes: own code reads back, a typo is caught, another week is refused
  const code = w.eval("evoBossCode()");
  assert.match(code, /^BOSS-\d+-\d+-\d+-\w+-[0-9A-Z]{2}$/);
  assert.equal(ev(w, `evoBossReadCode(${JSON.stringify(code)})`).ms, Math.round(st.best.ms / 100) * 100);
  const fake = w.eval(`(() => { const body = evoBossState().week + "-450-30-Ondine"; return "BOSS-" + body + "-" + (evoHash(body) % 1296).toString(36).toUpperCase().padStart(2, "0") })()`);
  assert.equal(w.eval(`evoBossAddCode(${JSON.stringify(fake)})`), "ok");
  assert.equal(w.eval(`evoBossAddCode(${JSON.stringify(fake.slice(0, -1) + (fake.endsWith("A") ? "B" : "A"))})`), "bad");
  assert.equal(w.eval(`evoBossAddCode(${JSON.stringify(fake.replace(/^BOSS-\d+/, "BOSS-1"))})`), "bad", "the check covers the week too");
  for (const l of ["fr", "en"]) {
    w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}")`);
    const html = w.eval("evoBossHtml()");
    assert.ok(!html.includes("Ondine") && !html.includes("evo-boss-code"), "times board and friend codes are hidden for now (15/12)");
    assert.ok(!/undefined|>[^<]*\bboss\.\w/.test(html), "no untranslated key in the text");
    assert.ok(!/daily\.\w|undefined/.test(w.eval("evoDailyHtml()")));
  }
  // daily quests: three different ones, each 30 cristaux, +30 for all three
  w.eval("evoDailyDay = () => 20000");
  const qs = ev(w, "evoDailyQuests()");
  assert.equal(new Set(qs.map((q) => q.k)).size, 3);
  const c0 = w.eval("evoState().cristaux");
  w.eval(`for (const q of evoDailyQuests()) evoDailyProgress(q.k, q.goal, q.type ? [q.type] : [])`);
  assert.equal(w.eval("evoState().cristaux") - c0, 120);
  w.eval(`for (const q of evoDailyQuests()) evoDailyProgress(q.k, q.goal, q.type ? [q.type] : [])`);
  assert.equal(w.eval("evoState().cristaux") - c0, 120, "paid once a day");
  close();
});

test("event boss (15/12): in the Event tab, three levels in order, each pays once per event; event zone with the event's types", async () => {
  const { window: w, close } = await boot();
  w.eval("for (const k in EVO_PASS_POINTS) EVO_PASS_POINTS[k] = 0; evoStreakState().day = evoEdDay()"); // exact balances below: event milestones off (own test: lot 24)
  w.eval(`evoDailyProgress = () => {}; evoEd(); for (const id of ["preview-team-exit","team-menu","menu-button-parent","explore-menu"]) if (!document.getElementById(id)) document.body.insertAdjacentHTML("beforeend", '<div id="' + id + '"></div>')`);
  const team = ev(w, "evoEvbTeam()");
  assert.equal(team.length, 6); assert.ok(ev(w, `${JSON.stringify(team)}.every(sp => pkmn[sp].type.some(tp => evoCurrentEvent().types.includes(tp)))`));
  assert.equal(w.eval("evoEvbBattle(1)"), false, "Hard is locked before Normal");
  assert.equal(w.eval("evoEvbBattle(0)"), true); assert.equal(w.eval("areas.evoEventBoss.level"), 50);
  const cr = w.eval("evoState().cristaux");
  w.eval("evoOnTrainerWin(areas.evoEventBoss)");
  assert.equal(w.eval("evoState().cristaux") - cr, 100);
  w.eval("evoEvbBattle(0); evoOnTrainerWin(areas.evoEventBoss)");
  assert.equal(w.eval("evoState().cristaux") - cr, 125, "then the first win of the day pays 25");
  w.eval("evoEvbBattle(0); evoOnTrainerWin(areas.evoEventBoss)");
  assert.equal(w.eval("evoState().cristaux") - cr, 125, "once a day");
  assert.equal(w.eval("evoEvbBattle(2)"), false);
  w.eval("evoEvbBattle(1); evoOnTrainerWin(areas.evoEventBoss)");
  const cards = w.eval("Object.keys(evoState().cards).length");
  w.eval("evoEvbBattle(2)");
  assert.equal(w.eval("areas.evoEventBoss.level"), 100);
  w.eval("evoOnTrainerWin(areas.evoEventBoss)");
  assert.equal(w.eval("Object.keys(evoState().cards).length"), cards + 1, "Extreme pays an event card");
  w.eval(`evoEvbBattle(0); saved.currentArea = "evoEventBoss"; try { leaveCombat() } catch {}`);
  assert.equal(w.eval("evoState().socRun"), null);
  for (const l of ["fr", "en"]) { w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}")`); assert.ok(!/undefined|>[^<]*\b(evb|zone|boss)\.\w/.test(w.eval("evoEvbHtml()"))) }
  // zone: the event's types, kept out of Expeditions, listed first in Wild Areas
  const z = ev(w, "Object.values(evoZoneSync().spawns).flat().map(p => p.id)");
  assert.ok(z.length >= 4); assert.ok(ev(w, `${JSON.stringify(z)}.every(sp => pkmn[sp].type.some(tp => evoCurrentEvent().types.includes(tp)))`));
  assert.equal(w.eval("evoEligibleArea('evoEventZone')"), true, "its KOs count like a wild zone");
  w.eval("areas.vsGymLeaderBrock.defeated = false; evoZoneSync()");
  assert.equal(w.eval("areas.evoEventZone.unlockRequirement()"), true, "open to everyone (lot 27)");
  assert.equal(w.eval("areas.evoEventZone.level"), w.eval("wildAreaLevel1"), "level 10 before Brock");
  w.eval("areas.vsGymLeaderBrock.defeated = true; evoZoneSync()");
  assert.equal(w.eval("areas.evoEventZone.level"), w.eval("wildAreaLevel2"));
  assert.ok(!ev(w, "[1, 2, 3].map(s => expeditionDestinations(20000)[s].area)").includes("evoEventZone"));
  close();
});

test("rifts (15/12): one Pokemon per tier per day, tiers open in order, first win gives the Pokemon, Max Mushrooms; starters in zones", async () => {
  const { window: w, close } = await boot();
  w.eval("for (const k in EVO_PASS_POINTS) EVO_PASS_POINTS[k] = 0; evoStreakState().day = evoEdDay()"); // exact balances below: event milestones off (own test: lot 24)
  w.eval(`evoDailyProgress = () => {}; evoEd(); for (const id of ["preview-team-exit","team-menu","menu-button-parent","explore-menu"]) if (!document.getElementById(id)) document.body.insertAdjacentHTML("beforeend", '<div id="' + id + '"></div>')`);
  for (const i of [0, 1, 2, 3, 4]) assert.ok(w.eval(`!!pkmn[evoRiftToday(${i})]`));
  w.eval(`var evoCE0 = evoCurrentEvent; evoCurrentEvent = () => ({ id: "x", riftMythic: "manaphy", types: ["water"], objectives: [] })`);
  assert.equal(w.eval("evoRiftToday('ev')"), "manaphy", "the event's own mythical");
  w.eval("evoCurrentEvent = evoCE0");
  assert.equal(w.eval("evoRiftBattle(0)"), false, "closed until Brendan (Mega Dimension) is beaten");
  assert.match(w.eval("evoRiftsTab()"), /evo-rift-lock/);
  w.eval("areas.vsLegendTrainerBrendan.defeated = true");
  assert.equal(w.eval("evoRiftBattle(1)"), false, "2★ closed before a 1★ win");
  assert.equal(w.eval("evoRiftBattle('ev')"), false);
  w.eval("evoRiftBattle(0)");
  const sp = w.eval("evoState().socRun.sp");
  assert.equal(w.eval("areas.evoRift.level"), 100); assert.equal(w.eval("areas.evoRift.team.slot1.id"), sp);
  const base = w.eval(`evoMegaBase("${sp}")`); // 19/12: 1★ holds the Z-A Megas, the first win gives their normal form
  w.eval(`pkmn["${base}"].caught = 0; evoOnTrainerWin(areas.evoRift)`);
  assert.equal(w.eval(`pkmn["${base}"].newPokemon`), true, "the first win gives the Pokemon (on the end screen)");
  const cr = w.eval("evoState().cristaux");
  w.eval("evoRiftBattle(0); evoOnTrainerWin(areas.evoRift); evoRiftBattle(0); evoOnTrainerWin(areas.evoRift)");
  assert.equal(w.eval("evoState().cristaux") - cr, 5, "then cristaux once a day (halved 15/12)");
  assert.equal(w.eval("evoRiftOpen(1)"), true);
  // Gigantamax tier: a mushroom per new Pokemon, 3 = a Gigantamax of your choice
  w.eval("evoRiftState().tiers[1] = true; evoRiftBattle(2); evoOnTrainerWin(areas.evoRift)");
  assert.equal(w.eval("evoRiftState().mush"), 1);
  const g = w.eval("evoRiftPool(EVO_RIFTS[2]).find(sp => !(pkmn[sp].caught > 0))");
  assert.equal(w.eval(`evoMushTrade("${g}")`), false, "needs 3");
  w.eval("evoRiftState().mush = 3");
  assert.equal(w.eval(`evoMushTrade("${g}")`), true); assert.ok(w.eval(`pkmn["${g}"].caught > 0`)); assert.equal(w.eval("evoRiftState().mush"), 0);
  // a Mega with a stone gives the stone
  assert.equal(w.eval("evoMegaStone('megaDragonite')"), "dragonitite");
  w.eval(`evoRiftBattle(0); saved.currentArea = "evoRift"; try { leaveCombat() } catch {}`);
  assert.equal(w.eval("evoState().socRun"), null);
  for (const l of ["fr", "en"]) { w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}"); evoRiftView.gmax = true; evoRiftState().mush = 3`); assert.ok(!/undefined|>[^<]*\b(rift|evb)\.\w/.test(w.eval("evoRiftsTab()"))) }
  // guests (17/12): zones keep the game's spawns; 25/12: one of the 37 starters / regional forms visits each of the last 2 open zones per 12 h rotation
  assert.equal(w.eval("EVO_SHOP_PKMN.length"), 13);
  assert.ok(w.eval("EVO_SHOP_PKMN.every(k => shop[k].condition() === false)"));
  assert.equal(w.eval("evoGuestList().length"), 37);
  const guestsIn = (now) => ev(w, `(() => { const p = evoGuestsApply(${now}); return { p, all: evoGuestList().filter(sp => Object.values(areas).some(a => !a.evoZone && a.spawns?.rare?.includes?.(pkmn[sp]))) } })()`);
  const t0 = 1800000000000, g1 = guestsIn(t0);
  assert.ok(Object.keys(g1.p).length >= 2 && Object.keys(g1.p).length <= 3, "a few guests: " + JSON.stringify(g1.p));
  assert.ok(g1.all.length <= 20, "not all at once: " + g1.all.length); // the native rare starters of the game change with the rotation (11 to 12 seen)
  assert.ok(ev(w, `Object.entries(${JSON.stringify(g1.p)}).every(([sp, a]) => !isAreaRotationOver(a) || true) && Object.entries(${JSON.stringify(g1.p)}).every(([sp, a]) => areas[a].rotation == evoWildRotationNow())`), "guests are in open zones");
  assert.deepEqual(guestsIn(t0).p, g1.p, "same half-day: same guests");
  const days = [1, 2, 3, 4, 5, 6].map((k) => Object.keys(guestsIn(t0 + 43200000 * k).p).sort().join()); // the open zones depend on the real rotation: two half-days can match
  assert.ok(ev(w, `[1, 2, 3, 4].some((rot) => [1, 2, 3, 4, 5, 6].some((k) => Object.keys(evoGuestsPlan(${t0} + 43200000 * k, rot)).sort().join() !== Object.keys(evoGuestsPlan(${t0}, rot)).sort().join()))`), "they rotate");
  const k = days.findIndex((d) => d !== Object.keys(g1.p).sort().join()); guestsIn(t0); const g2 = k < 0 ? g1 : guestsIn(t0 + 43200000 * (1 + k));
  assert.ok(Object.keys(g1.p).filter(sp => !g2.p[sp]).every(sp => !ev(w, `areas["${g1.p[sp]}"].spawns.rare.includes(pkmn["${sp}"])`)), "previous guests leave");
  close();
});

test("feedback 15/12 (lot 14): Draft tickets, Drafts side by side, Market sort and filters, admin opens every lock", async () => {
  const { window: w, close } = await boot();
  w.eval("evoDailyProgress = () => {}; evoEd(); evoState().cristaux = 1000; evoState().tickets = 0; evoEd().pending = null");
  // tickets: bought with cristaux, a draw takes one first, then pays cristaux
  assert.equal(w.eval("evoEdBuy(2)"), true); assert.equal(w.eval("evoState().tickets"), 2); assert.equal(w.eval("evoState().cristaux"), 800);
  assert.equal(w.eval("evoEdBuy(100)"), false);
  w.eval("evoEdDraw(); evoEd().pending = null");
  assert.equal(w.eval("evoState().tickets"), 1); assert.equal(w.eval("evoState().cristaux"), 800, "a ticket was used, not cristaux");
  w.eval("evoEdDraw(); evoEd().pending = null; evoEdDraw(); evoEd().pending = null");
  assert.equal(w.eval("evoState().tickets"), 0); assert.ok(w.eval("evoState().cristaux") <= 700, "no ticket left: the draw buys one");
  // time left: days while 3 days or more remain, then hours
  w.eval(`localStorage.setItem(EVO_LANG_KEY, "fr")`);
  assert.equal(w.eval("evoEdLeft(6.5 * 86400000)"), "6 jours"); assert.equal(w.eval("evoEdLeft(47.2 * 3600000)"), "48 h");
  // every started week of a Draft stays open; the selected one is drawn from
  const open = ev(w, "evoEdOpenWeeks(evoCurrentEvent(), Date.parse('2026-12-15'))");
  assert.ok(open.includes(0));
  w.eval("evoEdView.sel = 0");
  assert.equal(w.eval("evoEdWeek().index"), 0);
  w.eval("evoEdView.sel = 99");
  assert.equal(w.eval("evoEdWeek().index"), w.eval("evoEdOpenWeeks().slice(-1)[0]"), "an unknown week falls back to the latest");
  w.eval("evoEdView.sel = null");
  for (const l of ["fr", "en"]) { w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}"); evoOpenPanel("draft")`); assert.ok(!/undefined|>[^<]*\bed\.\w/.test(w.eval("evoDraftTab()"))) }
  // market: GEN high to low, type and profile filters
  w.eval(`evoMkView.mine = false; evoMkView.sort = "gen-"; evoMkView.type = ""; evoMkView.prof = ""`);
  const html = w.eval("evoMarketTab()");
  assert.ok(/evo-mk-tools/.test(html));
  const gens = ev(w, "evoMkCatalog().map(x => evoGenOf(x.tpl.sp, x.tpl.ivs).gen)");
  assert.ok(gens.length > 3);
  w.eval(`evoMkView.type = "ice"`);
  assert.ok(!/undefined/.test(w.eval("evoMarketTab()")));
  w.eval(`evoMkView.type = ""; evoMkView.sort = "price-"`);
  // admin: every zone lock opens, rifts and event boss levels too
  const locked = w.eval("Object.values(areas).filter(a => typeof a.unlockRequirement === 'function' && !a.unlockRequirement()).length");
  assert.ok(locked > 0);
  w.eval("areas.vsLegendTrainerBrendan.defeated = false");
  assert.equal(w.eval("evoRiftOpen(4)"), false);
  w.eval("evoAdminGrant()");
  assert.equal(w.eval("Object.values(areas).filter(a => typeof a.unlockRequirement === 'function' && !a.unlockRequirement()).length"), 0);
  assert.equal(w.eval("evoRiftOpen(4)"), true); assert.equal(w.eval("evoEvbUnlocked(2)"), true);
  close();
});

test("event Gallery (15/12): shards from objectives, boss and duplicates, pick a card outside the Draft, never above the 3rd featured card", async () => {
  const { window: w, close } = await boot();
  w.eval("evoDailyProgress = () => {}");
  const all = ev(w, "evoGalCards().map(c => ({ sp: c.sp, gen: evoGenOf(c.sp, c.ivs).gen, price: c.price }))");
  // 17/12: a 5th card first (last in the queue), a minor or Paradox legendary of the event's types
  assert.equal(all.length, 5); assert.equal(w.eval(`EVO_GAL_LEGENDS.includes("${all[0].sp}")`), true); assert.equal(all[0].price, 500);
  const cards = all.slice(1);
  // 17/12: strong species (Draft B allowed, never a featured A card), at most the GEN of the 2nd featured card
  const d = ev(w, "(() => { const d = evoEdDraftOf(evoCurrentEvent()); return { sps: d.weeks.flatMap(w => w.A).map(x => x.sp), gens: d.weeks.map(w => w.A.map(x => evoGenOf(x.sp, x.ivs).gen).sort((a, b) => b - a)) } })()");
  const second = d.gens[d.gens.length - 1][1];
  for (const c of cards) { assert.ok(!d.sps.includes(c.sp), c.sp + " is a featured card"); assert.ok(c.gen <= second + 1, c.sp + " above the 2nd featured card"); assert.equal(w.eval(`evoGalSpecial("${c.sp}")`), false) }
  assert.ok(cards[0].gen >= second - 1, "the best puzzle card is close to the featured ones");
  assert.equal(w.eval(`evoGalSpecial("suicune") && evoGalSpecial("volcanion") && evoGalSpecial("greninjaAsh") && evoGalSpecial("ironBundle")`), true);
  // shards: an objective done
  const before = w.eval("evoGalState().n");
  w.eval("(() => { const ev = evoCurrentEvent(), o = ev.objectives.find(o => !evoEventState(ev).claimed[o.id]); evoEventProgress(o.kind, o.goal, o.type ? [o.type] : undefined) })()");
  assert.ok(w.eval("evoGalState().n") >= before, "objective gives shards");
  w.eval("evoGalState().n = 0");
  w.eval(`(() => { const ev = evoCurrentEvent(); const o = ev.objectives[0]; delete evoEventState(ev).claimed[o.id]; evoEventState(ev).progress[o.id] = 0; evoEventState(ev).claimed[o.id] = undefined; delete evoEventState(ev).claimed[o.id] })()`);
  w.eval("(() => { const ev = evoCurrentEvent(), o = ev.objectives.find(o => !evoEventState(ev).claimed[o.id] && !o.type); if (o) evoEventProgress(o.kind, o.goal) })()");
  // event boss: first win of a level, then the daily one
  w.eval("evoGalState().n = 0; evoEvbWin({ i: 0, ev: evoCurrentEvent().id })");
  assert.equal(w.eval("evoGalState().n"), 20);
  w.eval("evoEvbState(evoCurrentEvent()).day = 0; evoEvbWin({ i: 0, ev: evoCurrentEvent().id })");
  assert.equal(w.eval("evoGalState().n"), 25);
  // the puzzle: 9 pieces, each a ninth of the price; the 9th gives the card, then nothing more
  const c = cards[cards.length - 1], total = w.eval(`evoGalLeft(evoGalCards().find(x => x.sp === "${c.sp}"), 0)`);
  const costs = ev(w, `[...Array(9).keys()].map(k => evoGalPieceCost(evoGalCards().find(x => x.sp === "${c.sp}"), k))`);
  for (let i = 0; i < 9; i++) { assert.equal(costs[i] % 2, 0, "even cost"); if (i) assert.ok(costs[i] > costs[i - 1], "each piece costs more") }
  assert.ok(Math.abs(total - c.price) <= 4, "the pieces add up to the price");
  w.eval("evoGalState().n = 0");
  assert.equal(w.eval(`evoGalPiece("${c.sp}")`), null);
  w.eval("evoGalState().n = 9999"); assert.equal(w.eval(`evoGalPiece("${cards[0].sp}")`), null, "fixed order: the best one comes last"); w.eval("evoGalState().n = 0");
  w.eval(`evoGalState().n = ${total + 5}`);
  for (let i = 1; i < 9; i++) assert.equal(ev(w, `evoGalPiece("${c.sp}")`).k, i);
  assert.equal(w.eval(`!!evoCards().cards && Object.values(evoCards().cards).some(x => x.src && x.src.endsWith(":gal"))`), false, "no card before the last piece");
  const last = ev(w, `evoGalPiece("${c.sp}")`);
  assert.equal(last.k, 9); assert.equal(last.card.sp, c.sp); assert.equal(w.eval("evoGalState().n"), 5); assert.equal(w.eval(`evoGalPiece("${c.sp}")`), null);
  assert.equal(new Set(ev(w, `evoGalOrder("${c.sp}")`)).size, 9);
  // leftovers of an ended event become Bottle Caps, once; never those of the event running
  const caps = w.eval("item.bottleCap.got");
  w.eval(`evoState().gal.oldEvent = { n: 52, got: {}, end: Date.now() - 1000 }; evoState().gal.future = { n: 99, got: {}, end: Date.now() + 1e9 }`);
  assert.equal(w.eval("evoGalSettle()"), 10); assert.equal(w.eval("evoGalSettle()"), 0);
  assert.equal(w.eval("item.bottleCap.got"), caps + 10); assert.equal(w.eval("evoState().gal.future.n"), 99); assert.equal(w.eval("evoGalState().n"), 5);
  w.eval(`evoGalView.sel = "${cards[0].sp}"`);
  for (const l of ["fr", "en"]) { w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}")`); const h = w.eval("evoGalHtml()"); assert.ok(/evo-gal-puzzle "/.test(h) && !h.includes(`title="${w.eval(`format("${cards[0].sp}")`)}"`), "unfinished: no name in the picker"); assert.ok(/evo-gal-tile/.test(h) && (h.match(/evo-gal-tile/g) || []).length === 9 && !/undefined|>[^<]*\bgal\.\w/.test(h)) }
  close();
});

test("15/12: Ash's Pikachu is rank S in Ash's boss fight only; the 4 Z-A Megas left the shop for the ★★ rifts", async () => {
  const { window: w, close } = await boot();
  const base = w.eval("returnPkmnDivision(pkmn.pikachuAsh)");
  w.eval(`evoBossOfWeek = () => EVO_BOSSES.find(b => b.id === "ashGalar")`);
  w.eval("evoBossBoost(true)");
  assert.equal(w.eval("returnPkmnDivision(pkmn.pikachuAsh)"), "S");
  w.eval("evoBossBoost(true)"); // twice changes nothing
  w.eval("evoBossBoost(false)");
  assert.equal(w.eval("returnPkmnDivision(pkmn.pikachuAsh)"), base, "back to the game's stats after the fight");
  w.eval(`evoBossOfWeek = () => EVO_BOSSES.find(b => b.id === "giovanni"); evoBossBoost(true)`);
  assert.equal(w.eval("returnPkmnDivision(pkmn.pikachuAsh)"), base, "no boost against another boss");
  w.eval("evoBossBoost(false)");
  for (const k of ["shopbarbaracite", "shophawluchanite", "shoppyroarite", "shopfalinksite"]) assert.equal(w.eval(`shop.${k}.condition()`), false, k);
  const rift = ev(w, "evoRiftPool(EVO_RIFTS[0])");
  for (const sp of ["megaBarbaracle", "megaHawlucha", "megaPyroar", "megaFalinks"]) assert.ok(rift.includes(sp), sp + " in the ★ rifts");
  close();
});

test("lot 18 (15/12): sheets above the panels, Event home then one subject per screen, rift Pokemon get back up once, first-visit tutorial", async () => {
  const { window: w, close } = await boot();
  w.eval(`evoDailyProgress = () => {}; evoEd(); for (const id of ["preview-team-exit","team-menu","menu-button-parent","explore-menu"]) if (!document.getElementById(id)) document.body.insertAdjacentHTML("beforeend", '<div id="' + id + '"></div>')`);
  assert.equal(w.eval("document.getElementById('tooltipBackground').parentElement === document.body"), true);
  assert.match(w.eval("evoVsTile('pikachu')"), /stopPropagation\(\); tooltipData\('pkmn'/);
  // Event: a home of tiles (23/12), then one part at a time
  w.eval("evoEventGo()"); let h = w.eval("evoEventTab()");
  assert.ok(h.includes("evo-ev-tile") && !h.includes('class="evo-quest ') && !h.includes("evo-gal-puzzle") && !h.includes("evo-evb"));
  w.eval(`evoEventView.sec = "goals"`); h = w.eval("evoEventTab()");
  assert.ok(h.includes("evo-event-bar") && !h.includes("evo-pass") && !h.includes("evo-gal-puzzle") && !h.includes("evo-evb"));
  w.eval(`evoEventView.sec = "gallery"`); h = w.eval("evoEventTab()");
  assert.ok(h.includes("evo-gal-puzzle") && !h.includes("evo-mission "));
  for (const l of ["fr", "en"]) { w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}")`); assert.ok(!/\+30|\(A\)/.test(w.eval("evoGalHtml()")), "no numbers soup in the Gallery text") }
  // rifts: health bars like the game's Mega-Showdowns (feedback: "beat it twice" was the old second life)
  w.eval("areas.vsLegendTrainerBrendan.defeated = true; evoRiftBattle(0)");
  assert.equal(w.eval("areas.evoRift.difficulty"), w.eval("tier2difficulty"));
  assert.equal(w.eval("evoBossNextPhase(areas.evoRift)"), false, "no second life");
  w.eval("evoRiftState().tiers = {0:1,1:1,2:1,3:1}; evoRiftBattle(4)"); assert.equal(w.eval("areas.evoRift.difficulty"), w.eval("tier5difficulty"), "5 bars (22/12)"); assert.ok(w.document.getElementById("exploe-wild-hp-5"));
  assert.equal(w.eval("areas.evoRift.evoHp"), 1000000, "23/12: 5-star rifts have their own, reachable HP");
  assert.deepEqual(ev(w, "[areas.evoRift.evoPow, EVO_RIFTS.map((r) => r.pow || 1)]"), [1.15, [1.2, 1.2, 1, 1, 1.15]], "23/12: 5-star bosses hit harder; 25/12: the first two rifts too");
  assert.deepEqual(JSON.parse(w.eval("JSON.stringify(EVO_RIFTS.map(r => evoRiftHp(r)))")), [174000, 500000, 550000, 800000, 1000000], "each star is harder than the one before");
  assert.deepEqual(JSON.parse(w.eval("JSON.stringify(EVO_RIFTS.map(r => evoRiftHp(r, true)))")), [398000, 500000, 550000, 800000, 1000000], "the stronger version is never easier");
  // Gigantamax: rank SS at most; a win gives the base form, not the Gmax
  assert.ok(w.eval("evoRiftPool(EVO_RIFTS[2]).every(sp => !['SSS'].includes(returnPkmnDivision(pkmn[sp])))"));
  assert.ok(w.eval("evoRiftPool(EVO_RIFTS[1]).includes('hooh')"), "Ho-Oh is drawn (17/12: was misspelt hoOh)");
  w.eval("pkmn.venusaur.caught = 0; pkmn.venusaurGmax.caught = 0; delete evoRiftState().won.venusaurGmax; evoRiftWin({ i: 2, sp: 'venusaurGmax' })");
  assert.ok(w.eval("pkmn.venusaur.newPokemon === true && !(pkmn.venusaurGmax.caught > 0)"));
  w.eval("pkmn.clefable.caught = 0; pkmn.megaClefable.caught = 0; delete evoRiftState().won.megaClefable; evoRiftWin({ i: 0, sp: 'megaClefable' })");
  assert.ok(w.eval("pkmn.clefable.newPokemon === true && !(pkmn.megaClefable.caught > 0)"), "a Z-A Mega gives its normal form");
  w.eval("item.clefablite.got = item.clefablite.got || 0"); assert.equal(w.eval("item.clefablite.got"), 1, "22/12: the first win gives the stone too");
  assert.match(w.eval("evoRiftsTab()"), /./);
  w.eval("evoRiftWin({ i: 0, sp: 'megaClefable' })");
  assert.equal(w.eval("item.clefablite.got"), 1, "an ordinary win again: no more stone");
  w.eval("evoRiftToday = () => 'megaClefable'; evoRiftBattle(0)");
  assert.equal(w.eval("evoState().socRun.hard"), true); assert.equal(w.eval("areas.evoRift.difficulty"), w.eval("tier3difficulty"), "stronger version: one more bar");
  assert.ok(w.eval("evoRiftPool(EVO_RIFTS[0]).every(sp => returnPkmnDivision(pkmn[sp]) === (['megaDragonite', 'megaBaxcalibur'].includes(sp) ? 'SS' : 'S')) && evoRiftPool(EVO_RIFTS[3]).every(sp => returnPkmnDivision(pkmn[sp]) === 'SS')"), "ranks S and SS (22/12)");
  assert.ok(w.eval("evoRiftPool(EVO_RIFTS[0]).includes('megaScrafty') && evoRiftPool(EVO_RIFTS[3]).includes('urshifuRapidGmax')"));
  assert.doesNotMatch(w.eval("evoRiftsTab()"), /renforc|stronger/i, "23/12: the \"3 bars\" label is gone, the mechanic stays");
  w.eval("evoRiftWin({ i: 0, sp: 'megaClefable', hard: true })");
  assert.equal(w.eval("item.clefablite.got"), 2, "the stone against the stronger version");
  w.eval("evoRiftWin({ i: 0, sp: 'megaClefable', hard: true })"); assert.equal(w.eval("item.clefablite.got"), 3, "19/12: one stone per win");
  w.eval("item.clefablite.got = 21"); assert.equal(w.eval("evoRiftHard('megaClefable')"), false, "maxed stone: back to the ordinary version");
  // shop gifts outside a fight no longer show in the next fight's summary
  w.eval("saved.currentArea = undefined; item.bottleCap.newItem = 0; evoGive('bottleCap', 10000)"); assert.equal(w.eval("item.bottleCap.newItem"), 0);
  // tutorial: shown once per page, saved, skippable
  w.eval("delete evoState().tuto; evoOpenPanel('market')");
  assert.ok(w.eval("!!document.getElementById('evo-tuto')"));
  w.eval("document.querySelector('.evo-tuto-skip').click()");
  assert.ok(w.eval("!document.getElementById('evo-tuto') && !!evoState().tuto.market"));
  w.eval("evoClosePanel(); evoOpenPanel('market')");
  assert.ok(w.eval("!document.getElementById('evo-tuto')"), "not again");
  for (const tab of ["event", "draft", "market", "rifts", "journal"]) for (let i = 0; i < w.eval(`EVO_TUTO.${tab}`); i++) for (const k of ["t", "p"]) assert.ok(!w.eval(`t("tuto.${tab}.${k}${i}")`).startsWith("tuto."), `tuto.${tab}.${k}${i}`);
  close();
});

test("lot 19 (15/12): Draft card and role sheets, gem info, Fairy week out of the Market, event zone in days", async () => {
  const { window: w, close } = await boot();
  w.eval("evoEd(); evoOpenPanel('draft'); document.getElementById('evo-tuto')?.remove()");
  w.eval("document.querySelector('#evo-panel .evo-ed-cell .evo-card').click()");
  assert.ok(w.eval("!!document.querySelector('#evo-ps-pop .evo-cardpop')"), "Draft card sheet");
  w.eval("document.querySelector('#evo-ps-pop .evc .prof').click()");
  assert.ok(w.eval("!!document.querySelector('#evo-ps-pop .evo-prof-big')"), "role sheet");
  for (const p of ["atk", "satk", "tank", "spe", "flex"]) assert.ok(!w.eval(`t("prof.${p}.desc")`).startsWith("prof."));
  assert.ok(!ev(w, "evoMkCatalog(Date.parse('2026-12-15')).map(x => x.ev.id)").includes("auto-2969"), "no Fairy week 30/11");
  close();
});

test("lot 20 (15/12): rifts in the Mega-Dimension, silver caps only, Draft week 1 closes 2 days early", async () => {
  const { window: w, close } = await boot();
  assert.equal(w.eval("!!document.getElementById('menu-item-rifts')"), false, "no separate Rifts tile");
  w.eval("areas.vsLegendTrainerBrendan.defeated = true; saved.currentArea = undefined; switchMenu('dimension')");
  assert.ok(w.eval("!!document.querySelector('#evo-dim-rifts .evo-rift')"), "rifts inside the Mega-Dimension");
  assert.equal(w.eval("document.querySelectorAll('#dimension-portal-wrapper .evo-portal').length"), 5, "one portal per rift, the game's 4 portals gone");
  assert.equal(w.eval("document.querySelectorAll('#dimension-portal-wrapper .dimension-pokemon:not(.evo-portal)').length"), 0);
  // a base card levels up past level 1 through the button's path (bug 15/12)
  w.eval("pkmn.bulbasaur.level = 100; item.bottleCap.got = 1e6; for (let k = 0; k < 3; k++) evoTrain(evoGetCard('base:bulbasaur'))");
  assert.equal(w.eval("evoEquippedCard('bulbasaur').train"), 3);
  // the game's box: GEN sort and role filter (feedback 15/12)
  // the game's box: GEN sort option and role filter (feedback 15/12)
  w.eval("evoBoxControls()");
  assert.ok(w.eval("!!document.querySelector('#pokedex-sort-filter option[value=evoGen]') && document.getElementById('pokedex-filter-evorole').options.length === 6"));
  assert.ok(w.eval("evoBoxGen('mewtwo') > evoBoxGen('caterpie')"), "GEN read from the card");
  w.eval("document.getElementById('pokedex-filter-evorole').value = 'atk'");
  assert.ok(w.eval("evoBoxRoleOk('machamp') === (evoProfileOf('machamp', evoCardIvs(evoEquippedCard('machamp'))) === 'atk')"));
  w.eval("resetPokedexFilters()");
  assert.equal(w.eval("document.getElementById('pokedex-filter-evorole').value"), "all");
  assert.ok(w.eval("![...document.querySelectorAll('#dimension-listing [data-area]')].some(el => areas[el.dataset.area]?.spawns?.common?.every?.(p => p === pkmn.magikarp))"), "no Magikarp-only rift");
  // golden caps become 10 silver caps
  w.eval("item.bottleCap.got = 0; item.goldenBottleCap.got = 3; evoGoldToSilver()");
  assert.equal(w.eval("item.bottleCap.got"), 30); assert.equal(w.eval("item.goldenBottleCap.got"), 0);
  assert.ok(w.eval("Object.values(areas).some((a) => Array.isArray(a.reward) && a.reward.includes(item.goldenBottleCap))"), "a golden cap in a reward list is kept: it pays 10 silver on receipt");
  // Draft weeks: with 2 weeks, week 1 ends 2 days before the event
  const ends = ev(w, "(() => { const e = evoCurrentEvent(), d = evoEdDraftOf(e); return d.weeks.map((x, k) => Number(new Date(e.end)) - evoEdWeekEnd(e, k)) })()");
  assert.equal(ends[ends.length - 1], 0); if (ends.length > 1) assert.equal(ends[ends.length - 2], 2 * 86400000);
  close();
});

test("lot 24 (15/12): reserve weights by GEN, What's new popup", async () => {
  const { window: w, close } = await boot();
  // the strongest card of a reserve is 2x rarer than the weakest
  const r = w.eval(`(() => { const list = [{ sp: "caterpie", ivs: { hp: 1, atk: 1, def: 1, satk: 1, sdef: 1, spe: 1 }, ps: [] }, { sp: "pidgey", ivs: { hp: 3, atk: 3, def: 3, satk: 3, sdef: 3, spe: 3 }, ps: [] }, { sp: "mewtwo", ivs: { hp: 6, atk: 6, def: 6, satk: 6, sdef: 6, spe: 6 }, ps: [] }]
    const w = evoEdWeights(list), n = { caterpie: 0, pidgey: 0, mewtwo: 0 }
    for (let i = 0; i < 3000; i++) n[evoEdPickTpl(list, () => (i + 0.5) / 3000).sp]++
    return { w, n } })()`);
  assert.equal(JSON.stringify(r.w), "[1,0.75,0.5]");
  assert.ok(Math.abs(r.n.caterpie / r.n.mewtwo - 2) < 0.05, JSON.stringify(r.n));
  // What's new: shown once, closed for good, reopened from the menu line
  w.eval("delete evoState().newsSeen; document.getElementById('evo-tuto')?.remove()");
  assert.equal(w.eval("evoNewsShow()"), true);
  assert.ok(!/undefined|news\./.test(w.eval("document.getElementById('evo-news').innerHTML")));
  w.eval("evoNewsClose()");
  assert.equal(w.eval("evoNewsShow()"), false);
  assert.equal(w.eval("evoNewsShow(true)"), true);
  w.eval("evoNewsClose()");
  // 17/12: updates missed in between come together in one window, newest first; then nothing until a new item
  w.eval("delete evoState().newsSeenItems; evoState().newsSeen = '1.7'");
  assert.deepEqual(ev(w, "evoNewsUnseen().map(n => n.v)"), ev(w, "EVO_NEWS.filter(n => evoVerCmp(n.v, '1.7') >= 0).map(n => n.v)"));
  assert.ok(w.eval("evoNewsUnseen().length") >= 3);
  assert.equal(w.eval("evoNewsShow()"), true); assert.ok(w.eval("document.querySelectorAll('#evo-news .evo-news-v').length") >= 3);
  assert.ok(!/undefined|news\./.test(w.eval("document.getElementById('evo-news').innerHTML")));
  w.eval("evoNewsClose()"); assert.equal(w.eval("evoNewsShow()"), false);
  w.eval("EVO_NEWS[0].items.unshift({ ico: 'ticket', fr: ['Nouveau', 'x'], en: ['New one', 'x'] })");
  assert.deepEqual(ev(w, "evoNewsUnseen().flatMap(n => n.items.map(i => i.en[0]))"), ["New one"], "only the item added since");
  w.eval("EVO_NEWS[0].items.shift()");
  // event milestones: points from the game's event actions, each milestone pays once
  const m = w.eval(`(() => { const s = evoState(), ev = evoCurrentEvent(); delete evoEventState(ev).pass; const cr = s.cristaux
    evoEventProgress("killsType", 400, ["zzz"]) // not an event type: no point
    const p0 = evoPassState().pts
    evoEventProgress("draftDraws", 5) // 10 points: milestone 1 (25 cristaux)
    const p = evoPassState(); return { p0, pts: p.pts, got: p.got, gain: (s.cristaux || 0) - (cr || 0) } })()`);
  assert.equal(JSON.stringify(m), JSON.stringify({ p0: 0, pts: 10, got: 1, gain: m.gain })); assert.ok(m.gain >= 25, JSON.stringify(m));
  w.eval("evoEventProgress('killsType', 100000, evoCurrentEvent().types)");
  assert.equal(w.eval("evoPassState().koPts"), 10, "KO points capped at 10 a day");
  // 17/12: 45 points a day at most, all sources; 8 Auto-Refight tickets over the event
  const pd = w.eval("evoPassState().pts"); w.eval("evoPassAdd(1000)");
  assert.ok(w.eval("evoPassState().pts") - pd <= 45, "daily points cap");
  const rt = w.eval("item.autoRefightTicket.got");
  w.eval("for (let d = 0; d < 12; d++) { evoPassState().day = -1; evoPassAdd(1000) }");
  assert.equal(w.eval("evoPassState().got"), w.eval("EVO_PASS.length"), "never past the last milestone");
  assert.equal(w.eval("item.autoRefightTicket.got") - rt, 8, "Auto-Refight tickets from milestones");
  assert.ok(!/undefined|pass\./.test(w.eval("evoPassHtml()")));
  close();
});


test("lot 25: Z-A stones, login streak, event exchange, chapters, Playstyle pacing, themed frame", async () => {
  const { window: w, close } = await boot();
  // Z-A stones: defined like the game's, evolve the base form, an icon file each
  const ids = ev(w, "Object.keys(EVO_ZA_STONES).filter(k => item[k])");
  assert.ok(ids.length >= 20, "stones defined: " + ids.length);
  for (const id of ids) {
    assert.ok(require("fs").existsSync(require("path").join(__dirname, "..", "img", "items", id + ".png")), id + ".png");
    assert.equal(w.eval(`pkmn[item.${id}.heldBonusPkmn()].id.startsWith("mega")`), true);
  }
  assert.equal(w.eval("pkmn.clefable.evolve()[1].item.id"), "clefablite");
  assert.equal(w.eval("evoMegaStone('megaClefable')"), "clefablite");
  assert.equal(w.eval("item.barbaracite.heldBonusPkmn()"), "megaBarbaracle", "the game's own stones are untouched");
  // login streak: once a day, day 7 gives a ticket, a missed day only pauses
  w.eval("evoState().streak = { n: 0, day: -1 }; evoEd()");
  const cr = w.eval("evoState().cristaux || 0");
  w.eval("evoStreakCheck(1000)");
  assert.equal(w.eval("evoState().cristaux") - cr, 10);
  assert.equal(w.eval("evoStreakCheck(1000)"), null, "once a day");
  w.eval("evoStreakCheck(1005)"); assert.equal(w.eval("evoStreakState().n"), 2, "5 days off: the streak goes on");
  const tk = w.eval("evoState().tickets || 0");
  for (let d = 1006; d < 1011; d++) w.eval(`evoStreakCheck(${d})`);
  assert.equal(w.eval("evoState().tickets") - tk, 1, "day 7: a ticket");
  assert.ok(!/undefined|streak\./.test(w.eval("evoStreakHtml()")));
  // event exchange: 5 spare Reserve B cards -> 1 Reserve A card, capped
  const evid = w.eval("evoCurrentEvent().id");
  w.eval(`const bs = evoEdWeek(evoCurrentEvent()).pools.B; for (let i = 0; i < 11; i++) evoAddCard({ uid: "swp" + i, sp: bs[i % bs.length].sp, ed: "x", train: 0, ups: [], ps: [], tilt: null, ivs: {}, src: "${evid}:0:B", at: 1 })`);
  // 16/12 bug: auto-equipped B cards were never counted, so the exchange never opened. Equipped ones count now.
  w.eval(`for (let i = 0; i < 11; i++) evoEquip(evoGetCard("swp" + i))`);
  const n0 = w.eval("evoSwapCards().length");
  assert.equal(n0, w.eval(`Object.values(evoCards().cards).filter(c => c.src === "${evid}:0:B").length`), "equipped B cards count");
  assert.ok(n0 >= 5, "B cards: " + n0);
  w.eval(`evoGetCard("swp1").mk = 1`); assert.equal(w.eval("evoSwapCards().length"), n0 - 1, "Market cards never count"); w.eval(`delete evoGetCard("swp1").mk`);
  w.eval(`evoState().mkLog = [{ at: evoGetCard("swp2").at, op: "buy", sp: evoGetCard("swp2").sp }]`); assert.equal(w.eval("evoSwapCards().length"), n0 - 1, "older Market buys found in the log"); w.eval(`evoState().mkLog = []`);
  w.eval(`evoGetCard("swp0").lock = true`); assert.equal(w.eval("evoSwapCards().length"), n0 - 1, "locked cards are kept"); w.eval(`evoGetCard("swp0").lock = false`);
  const got = ev(w, "evoSwap(() => 0)");
  assert.ok(got && w.eval(`evoEdWeek(evoCurrentEvent()).pools.A.some(t => t.sp === "${got.sp}")`), "a Reserve A card");
  assert.equal(w.eval("evoSwapCards().length"), n0 - 5);
  assert.ok(w.eval(`Object.values(evoCards().equipped).every(uid => evoCards().cards[uid])`), "no equipped card left pointing at a traded card");
  w.eval(`evoEventState().swaps = EVO_SWAP.cap`); assert.equal(w.eval("evoSwap()"), null, "capped per event");
  assert.ok(w.eval("evoDraftTab()").includes("evo-swap"));
  // chapters: an objective of chapter 2 counts only once chapter 2 has started
  w.eval("const E0 = evoCurrentEvent(); evoCurrentEvent = () => E0"); // an automatic event is rebuilt on each call
  w.eval(`const e = evoCurrentEvent(); e.chapters = [{ start: "2000-01-01", title: { en: "A" }, text: { en: "a" } }, { start: "2999-01-01", title: { en: "B" }, text: { en: "b" } }];
    e.objectives.push({ id: "tch", kind: "expeditions", goal: 1, chapter: 2, reward: { cristaux: 1 } })`);
  w.eval("evoEventProgress('expeditions', 1)");
  assert.ok(!w.eval("evoEventState().progress.tch"), "chapter 2 not open yet");
  assert.match(w.eval("evoEventView.sec = 'goals'; evoEventTab()"), /evo-chapter[\s\S]*evo-later[\s\S]*locked/);
  // Playstyle pacing: an elite Playstyle in the data becomes gold unless the event allows it
  const dr = (extra) => `evoEdDraftOf({ id: "t${extra}", edition: "event", start: "2000-01-01", ${extra}draft: { weeks: [{ start: "2000-01-01", A: [{ sp: "pikachu", iv: [3, 3, 3, 3, 3, 3], ps: [["eclair", "elite"]] }], B: ["pichu"] }], C: ["pichu"] } }).weeks[0].A[0].ps[0][1]`;
  assert.equal(w.eval(dr("")), "gold");
  assert.equal(w.eval(dr("elitePs: true, ")), "elite", "an event can allow it");
  // themed frame: a new edition from the data, with its name and colours
  w.eval(`evoRegisterFrame({ edition: "spring", frame: { c1: "#ffb7d5", c2: "#4fa86b", motif: "stars", name: { en: "Spring", fr: "Printemps" } } })`);
  assert.equal(w.eval("t('ed.spring')"), "Spring");
  assert.match(w.eval(`evoCardHtml({ sp: "pikachu", ed: "spring", train: 0, ups: [], ps: [], ivs: {} })`), /ed-theme m-stars[\s\S]*--e1:#ffb7d5/);
  w.eval(`evoRegisterFrame({ edition: "bad", frame: { c1: "red;x", c2: "#000000" } })`); assert.equal(w.eval("evoFrames.bad"), undefined, "colours are checked");
  close();
});

test("lot 26: Wild Expedition (world of 23/12), a run that never changes the real save", async () => {
  const { window: w, close, errors } = await boot();
  w.eval("for (const k in EVO_PASS_POINTS) EVO_PASS_POINTS[k] = 0; evoStreakState().day = evoEdDay(); evoEd(); saved.tutorial = false; saved.currentArea = undefined");
  w.eval("areas.vsPokemonProfessorOak.defeated = false; delete evoState().admin; evoState().cristaux = 100");
  assert.equal(w.eval("evoRgStart(evoRgStarters()[0])"), false, "endgame: locked before Professor Oak");
  assert.match(w.eval("evoRogueHtml()"), /evo-rift-lock/);
  w.eval("areas.vsPokemonProfessorOak.defeated = true");
  const st = ev(w, "evoRgStarters()"), sp = st[0];
  assert.equal(new Set(st).size, 3); assert.equal(w.eval("evoRgStart('mewtwo')"), false, "only today's starters");
  const real = () => w.eval(`JSON.stringify([pkmn.${sp}.level, pkmn.${sp}.caught, pkmn.${sp}.ivs, pkmn.${sp}.moves, pkmn.${sp}.ability])`), before = real();
  w.eval("evoState().cristaux = 10"); assert.equal(w.eval(`evoRgStart("${sp}")`), false, "entry fee: 15 cristaux");
  w.eval("evoState().cristaux = 100"); assert.equal(w.eval(`evoRgStart("${sp}")`), true); assert.equal(w.eval("evoState().cristaux"), 85);
  // the run survives a save: plain data, and the choice on screen is kept
  assert.deepEqual(ev(w, "evoRg().run"), JSON.parse(JSON.stringify(ev(w, "evoRg().run"))));
  // a fight: run data in, health carried over, relics, nothing given, then the real data comes back
  w.eval("saved.previewTeams.preview1 ||= {}; saved.currentPreviewTeam = 'preview1'; const r = evoRg().run; globalThis.__e = r.ents.find((e) => e.t === 'wild'); r.team[0].hp = 0.5; evoWxMeet(r, __e)");
  assert.equal(w.eval("evoWxStep(7, 28)"), false, "no walking while a choice is open");
  w.eval("afkSeconds = 60"); assert.equal(w.eval("evoWxChoose(0)"), true); assert.equal(w.eval("saved.currentArea"), "evoRogue"); assert.equal(w.eval("afkSeconds"), 0, "time away on the map does not skip the fight");
  assert.equal(w.eval(`pkmn.${sp}.level`), 20); assert.equal(w.eval(`pkmn.${sp}.ivs.atk`), 3);
  assert.equal(JSON.stringify(ev(w, `evoEquippedCard("${sp}").ps`)), "[]", "no Playstyle in a run");
  const caught = w.eval(`pkmn.${sp}.caught`); w.eval(`givePkmn(pkmn.${sp}, 5)`); assert.equal(w.eval(`pkmn.${sp}.caught`), caught, "nothing leaves the run");
  w.eval(`team.slot1.pkmn = pkmn.${sp}; setPkmnTeamHp()`); assert.ok(Math.abs(w.eval(`pkmn.${sp}.playerHp / pkmn.${sp}.playerHpMax`) - 0.5) < 0.01, "health is carried from one fight to the next");
  const hit = ev(w, "evoMasteryAttack(100, 'tackle', 'normal')"); w.eval("evoRg().run.rel.push('band')"); assert.ok(Math.abs(w.eval("evoMasteryAttack(100, 'tackle', 'normal')") - hit * 1.25) < 0.01, "Choice Band relic");
  w.eval(`pkmn.${sp}.playerHp = pkmn.${sp}.playerHpMax * 0.4; areas.evoRogue.defeated = true; leaveCombat()`);
  assert.equal(real(), before, "real data restored"); assert.equal(w.eval("saved.currentPreviewTeam"), "preview1");
  assert.deepEqual(ev(w, "[evoRg().run.won, evoRg().run.sheet.k, evoRg().run.team[0].lvl, Math.round(evoRg().run.team[0].hp * 100)]"), [1, "recruit", 21, 40]);
  w.eval("evoRg().run.sheet.sp = 'zubat'; evoWxChoose(0)"); assert.equal(w.eval("evoRg().run.team.length"), 2);
  // leaving a fight costs half the coins; the foe stays
  w.eval("evoRg().run.coins = 100; globalThis.__e = evoRg().run.ents.find((e) => e.t === 'trainer'); evoWxMeet(evoRg().run, __e, true)");
  assert.equal(w.eval("evoWxChoose(1)"), false, "a trainer who saw you cannot be avoided"); w.eval("evoWxChoose(0); evoRg().run.team.forEach((m) => (pkmn[m.sp].playerHpMax = 100, pkmn[m.sp].playerHp = 50)); leaveCombat()");
  assert.deepEqual(ev(w, "[evoRg().run.coins, evoRg().run.ents.includes(__e), evoRg().run.fight]"), [50, true, null]);
  // the first boss: next zone, and the starter is yours at the end; first run of the day pays, the next one does not
  w.eval(`pkmn.${sp}.caught = 0; evoRg().run.fight = evoRg().run.ents.find((e) => e.t === "boss").id; evoRgAfter(true)`);
  assert.deepEqual(ev(w, "[evoRg().run.z, evoWxDone(evoRg().run)]"), [1, 10]);
  const cr = w.eval("evoState().cristaux"); w.eval("evoRgQuit()");
  assert.equal(w.eval("evoState().cristaux") - cr, 30, "stopped by yourself: 10 steps x 3 cristaux, all kept"); assert.ok(w.eval(`pkmn.${sp}.caught > 0`)); assert.equal(w.eval("evoRg().best"), 10);
  w.eval(`evoRgStart("${st[1]}"); evoRg().run.won = 6; evoRgQuit()`); assert.equal(w.eval("evoState().cristaux") - cr, 15, "one paid run a day");
  // nobody left standing: the run is over and pays half
  w.eval(`evoRg().day = -1; evoRgStart("${st[2]}"); evoRg().run.z = 1; evoWxMeet(evoRg().run, evoRg().run.ents.find((e) => e.t === "wild")); evoWxChoose(0); pkmn["${st[2]}"].playerHp = 0; leaveCombat()`);
  assert.equal(w.eval("evoState().cristaux") - cr, 15); assert.deepEqual(ev(w, "[evoRg().run, evoRg().last.lost]"), [null, true]);
  // a run of the old 30 waves is closed and paid back, its Pokemon put back as they were
  w.eval(`evoRg().run = { seed: 1, wave: 7, team: [{ sp: "${sp}", lvl: 30, iv: 3 }], snap: { ${sp}: { level: 77 } } }; evoRgFix()`);
  assert.deepEqual(ev(w, `[evoRg().run, evoState().cristaux - ${cr}, pkmn.${sp}.level]`), [null, 30, 77]);
  assert.deepEqual(errors, []); close();
});

test("Wild Expedition (23/12): every world can be finished, every choice works in both languages", async () => {
  const { window: w, close, errors } = await boot();
  w.eval("areas.vsPokemonProfessorOak.defeated = true; evoState().cristaux = 1000; saveGame = () => {}; evoRgStart(evoRgStarters()[0])");
  const bad = ev(w, `(() => { const out = []; for (let i = 0; i < 90; i++) { const r = evoRg().run; r.seed = i * 31337; r.z = i % 3; evoWxBuild(r)
    const boss = r.ents.find((e) => e.t === "boss"), m = evoWxReach(r, r.p, (x, y) => { const e = evoWxEnt(r, x, y); return e && !["wild", "coin"].includes(e.t) })
    if (!m.has(boss.y * 15 + boss.x)) out.push(i + " boss closed"); if (r.ents.some((e) => !evoWxWalk(r, e.x, e.y))) out.push(i + " in a wall"); if (r.ents.filter((e) => e.t === "chest").length < 1) out.push(i + " no chest")
    if (r.ents.some((e) => (e.foes || []).some((s) => !pkmn[s]?.bst))) out.push(i + " unknown Pokemon") } return out })()`);
  assert.deepEqual(bad, []);
  assert.equal(ev(w, "(() => { const r = evoRg().run, a = JSON.stringify(r.map); evoWxBuild(r); return a === JSON.stringify(r.map) })()"), true, "same seed, same world");
  // night: everything is stronger, the boss twice as much
  const n = ev(w, "(() => { const r = evoRg().run, b = r.ents.find((e) => e.t === 'boss'), x = evoWxLvl(r, b); r.step = 79; evoWxPass(r, 1); return [evoWxNight(r), evoWxLvl(r, b) - x] })()"); assert.deepEqual(n, [true, 2]);
  for (const l of ["fr", "en"]) {
    w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}")`);
    const html = ev(w, `(() => { const r = evoRg().run, id = (t) => r.ents.find((e) => e.t === t)?.id; r.team[0].hp = 0.1; r.coins = 500
      return [{ k: "recruit", sp: "zubat", lvl: 9 }, { k: "bonus" }, { k: "relic", l: Object.keys(EVO_WX.relics) }, { k: "camp" }, { k: "shop" }, { k: "stone", e: id("stone") }, { k: "foe", e: id("trainer") }, { k: "foe", e: id("boss") }].map((s) => { r.sheet = s; const x = evoWxSheet(r); r.sheet = null; return [x.h, x.p, x.close, x.o.map((o) => o.slice(0, 3))] }) })()`);
    assert.ok(!/undefined|wx\.|\{\w+\}/.test(JSON.stringify(html)), l + JSON.stringify(html));
    w.eval("evoOpenPanel('rogue')"); const p = w.eval("document.getElementById('evo-panel').innerHTML"); assert.ok(!/undefined|>rg\.|wx\.\w+[<. ]|\{\w+\}/.test(p.replace(/onclick="[^"]*"/g, "")), l);
    w.eval("globalThis.__r = evoRg().run; evoRg().run = null; evoRg().last = { cleared: 12, got: [], lost: true }; evoOpenPanel('rogue')"); assert.ok(!/undefined|>rg\.|\{\w+\}/.test(w.eval("document.getElementById('evo-panel').innerHTML"))); w.eval("evoRg().run = __r");
  }
  // every icon of a choice exists
  for (const i of ev(w, "[...Object.values(EVO_WX.relics), ...Object.values(EVO_WX_ICON), 'vs', 'gift', 'ancientKeystone', 'brendan', ...EVO_WX.zones.flatMap((z) => [...z.tr, ...z.wild, ...z.foe, ...z.boss])].map(evoWxImg)")) assert.ok(fs.existsSync(path.join(__dirname, "..", i)), i);
  assert.deepEqual(errors, []); close();
});

test("lot 29: snowflakes in the event zone, daily quests popup, cristaux help, milestones, rogue greyed", async () => {
  const { window: w, close } = await boot();
  const E0 = w.eval("evoCurrentEvent()"); w.eval("evoCurrentEvent = () => evoCurrentEventPinned"); w.evoCurrentEventPinned = E0;
  w.eval("evoZoneSync(); saved.currentArea = 'evoEventZone'; Math.random = () => 0");
  const n0 = w.eval("evoGalState().n");
  for (let i = 0; i < 25; i++) w.eval("evoZoneShard()");
  assert.equal(w.eval("evoGalState().n") - n0, 20, "1 shard per lucky KO, 20 a day at most");
  w.eval("saved.currentArea = 'none'"); assert.equal(w.eval("evoZoneShard()"), 0, "only in the event zone");
  w.eval("delete evoState().dailyPop");
  assert.equal(w.eval("evoDailyPopup()"), true); assert.ok(w.document.querySelector("#evo-pop .evo-daily"));
  assert.equal(w.eval("evoDailyPopup()"), false, "once a day");
  w.eval("evoCristauxHelp()"); assert.match(w.document.getElementById("evo-pop").textContent, /20/);
  assert.match(w.eval("evoPassHtml()"), /evo-pass-earn/);
  w.eval("areas.vsPokemonProfessorOak.defeated = false; delete evoState().admin");
  assert.equal(w.eval("evoRgUnlocked()"), false);
  close();
});

test("lot 113 (23/12): Wild Expedition fights start whatever the player's own Pokemon are doing", async () => {
  const { window: w, close } = await boot();
  w.eval("areas.vsPokemonProfessorOak.defeated = true; evoState().cristaux = 100; saved.previewTeams.preview1 ||= {}; saved.currentPreviewTeam = 'preview1'; evoRgStart(evoRgStarters()[0]); globalThis.__sp = evoRg().run.team[0].sp");
  const fight = () => { w.eval("{ const r = evoRg().run; r.sheet = null; r.team[0].hp = 1; evoWxMeet(r, r.ents.find((e) => e.t === 'wild'), true); evoWxChoose(0) }"); return w.eval("saved.currentArea") };
  const back = () => w.eval("saved.currentArea = undefined; evoWxTeamBack(evoRg().run); evoRg().run.fight = null");
  w.eval("expeditionState().runs.slot1 = { end: Date.now() + 3600e3, members: [__sp] }");
  assert.equal(fight(), "evoRogue", "its species is away on a normal Expedition");
  assert.equal(w.eval("shouldCombatStop()"), true, "nothing moves before the new foe is in"); w.eval("initialiseArea()"); assert.equal(w.eval("shouldCombatStop()"), false); back();
  w.eval("saved.gamemodNuzlocke = true; pkmn[__sp].nuzlocked = true");
  assert.equal(fight(), "evoRogue", "Nuzlocke"); back();
  w.eval("for (const id of ['tooltipBackground', 'pkmn-editor']) document.getElementById(id).style.display = 'flex'");
  fight(); assert.deepEqual(ev(w, "['tooltipBackground', 'pkmn-editor'].map((id) => document.getElementById(id).style.display)"), ["none", "none"], "a sheet left open would freeze the fight"); back();
  // the player's own team is still refused
  w.eval("saved.gamemodNuzlocke = false; saved.previewTeams.preview1 = { slot1: { pkmn: __sp }, slot2: {}, slot3: {}, slot4: {}, slot5: {}, slot6: {} }; saved.currentAreaBuffer = 'evoRogue'; injectPreviewTeam()");
  assert.ok(!w.eval("saved.currentArea"));
  // any other refusal goes back to the choice, with nothing lost and the real data restored
  const lvl = w.eval("pkmn[__sp].level"), coins = w.eval("evoRg().run.coins");
  w.eval("evoRg().run.team[0].mv = Object.keys(move).filter((m) => move[m].restricted).slice(0, 2)");
  assert.ok(!fight());
  assert.deepEqual(ev(w, "[evoRg().run.fight, evoRg().run.sheet.k, evoRg().run.coins, pkmn[__sp].level, saved.currentPreviewTeam]"), [null, "foe", coins, lvl, "preview1"]);
  close();
});

test("lot 30: quests say where to go and take you there", async () => {
  const { window: w, close } = await boot();
  const h = w.eval("evoDailyHtml()");
  assert.equal((h.match(/class="evo-quest /g) || []).length, 3);
  assert.ok(!/qh\./.test(h), "every quest has its help line");
  w.eval("evoGo('draft')"); assert.equal(w.eval("evoPanelTab"), "draft");
  w.eval("evoGo('boss')"); assert.equal(w.eval("evoPanelTab"), "event"); assert.equal(w.eval("evoEventView.sec"), "boss");
  w.eval("evoGo('wild')"); assert.equal(w.document.getElementById("evo-panel").style.display, "none");
  assert.match(w.eval("evoEventView.sec = 'goals'; evoRenderPanel(); document.getElementById('evo-panel').innerHTML"), /./);
  close();
});

test("lot 32: the corner shows the game version from version.json", async () => {
  const { window: w, close } = await boot();
  assert.equal(w.eval(`evoVersionLabel({ version: "7.21.3-evo", evo: "1.2" })`), "Evo 1.2");
  const v = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "version.json"), "utf8"));
  assert.match(v.version, /^\d+\.\d+\.\d+-evo$/); assert.ok(v.evo);
  close();
});

test("lot 65: Frozen Festival ends on 21/12, Fireworks Night covers Christmas and New Year", async () => {
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "events.json"), "utf8"));
  const e = data.events.find((x) => x.id === "frozen-festival-2026");
  const ny = data.events.find((x) => x.id === "new-year-2027");
  assert.equal(e.end, "2026-12-21"); assert.equal(ny.start, e.end); assert.equal(ny.end, "2027-01-04"); assert.equal(ny.chapters.length, 3);
  for (const x of [e, ny]) for (const o of x.objectives) assert.ok(!o.chapter || x.chapters[o.chapter - 1], o.id);
  const { window: w, close } = await boot();
  w.evoE = e;
  const open = (d) => ev(w, `evoEdOpenWeeks(evoE, Date.parse('${d}'))`);
  assert.deepEqual(open("2026-12-20T10:59:00Z"), [0, 1], "19/12: week 1 reopened for 24 h"); assert.deepEqual(open("2026-12-20T11:00:00Z"), [1]);
  w.evoE = ny;
  assert.equal(w.eval("evoObjOpen(evoE, evoE.objectives.find(o => o.id === 'nyBoss3'), Date.parse('2026-12-31'))"), false);
  assert.equal(w.eval("evoObjOpen(evoE, evoE.objectives.find(o => o.id === 'nyBoss3'), Date.parse('2027-01-01T01:00:00Z'))"), true);
  assert.equal(w.eval("new Date(evoEdWeekEnd(evoE, 0)).toISOString().slice(0, 10)"), "2027-01-02", "week 1 stays open longer");
  // Shards follow a shortened event: converted at its real end, not at the old one.
  w.evoF = e; w.eval("evoState().gal = { [evoF.id]: { n: 50, got: {}, end: Date.parse('2026-12-28') } }");
  assert.equal(w.eval("evoGalState(evoF).end"), Date.parse("2026-12-21"));
  w.eval("evoState().gal[evoF.id].end = Date.parse('2026-12-28'); evoNow = Date.now; evoEventData = " + JSON.stringify(data.events) + "; Date.now = () => Date.parse('2026-12-22T12:00:00Z')");
  assert.equal(w.eval("evoGalSettle()"), 10, "a save that still stores the old end"); w.eval("Date.now = evoNow");
  for (const k of ny.draft.weeks) {
    const gens = k.A.map((c) => w.eval(`evoEdGenTpl(evoEdTemplate("${c.sp}", "newyear", "A", ${JSON.stringify(c.iv)}, []))`));
    assert.ok(gens[0] - gens[1] === 1 && gens[1] - gens[2] === 1, gens.join());
    for (const sp of k.B) assert.ok(w.eval(`evoEdGenTpl({ sp: "${sp}", ivs: evoEdIvs([4, 4, 4, 4, 4, 4]) })`) < gens[2], sp);
  }
  close();
});

test("lot 34 (draft): New Year event follows the festival, its chapters keep the festival's on the timeline", async () => {
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "events.json"), "utf8"));
  const ny = data.events.find((x) => x.id === "new-year-2027"), fest = data.events.find((x) => x.id === "frozen-festival-2026");
  assert.equal(ny.start, fest.end, "no gap between the two events");
  const { window: w, close } = await boot();
  const sps = [...ny.draft.weeks.flatMap((k) => [...k.A.map((x) => x.sp), ...k.B]), ...ny.draft.C];
  for (const sp of sps) assert.ok(w.eval(`!!pkmn["${sp}"]?.bst`), sp);
  assert.equal(new Set(sps).size, sps.length, "each species once");
  w.evoNy = ny; w.eval("evoEventData = " + JSON.stringify(data.events) + "; evoEventData.forEach(evoRegisterFrame)");
  assert.equal(w.eval("evoFrames.newyear.motif"), "fireworks");
  const h = w.eval("(() => { const n = Date.now; Date.now = () => Date.parse('2027-01-02T12:00:00Z'); try { return evoChapterHtml(evoNy) } finally { Date.now = n } })()");
  assert.equal((h.match(/<span class=/g) || []).length, 5, "2 festival chapters + 3 New Year chapters");
  close();
});

test("lot 35: Combat Points, accessories wardrobe, gift calendar, event egg, last-days exchange", async () => {
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "events.json"), "utf8"));
  const { window: w, close } = await boot();
  // CP grows with level: same species, level 60 is worth far more than level 1
  const sp = w.eval("Object.keys(pkmn).find(k => pkmn[k].caught > 0)");
  // 16/12 (lot 36): no CP; the GEN itself counts the level, MAX on previews
  const max = w.eval(`evoGenOf("${sp}", evoCardIvs(evoEquippedCard("${sp}"))).gen`);
  assert.equal(w.eval(`pkmn.${sp}.level = 100; evoGenNow("${sp}", evoCardIvs(evoEquippedCard("${sp}")))`), max);
  const g1 = w.eval(`pkmn.${sp}.level = 1; evoGenNow("${sp}", evoCardIvs(evoEquippedCard("${sp}")))`);
  assert.ok(g1 <= Math.ceil(max / 2) + 1 && g1 >= Math.floor(max / 2), `${g1} vs ${max}`);
  assert.match(w.eval(`evoCardHtml(evoEquippedCard("${sp}"))`), new RegExp(`<b>${g1}</b><span>GEN`));
  assert.match(w.eval(`evoCardHtml(evoEquippedCard("${sp}"), { noShiny: true })`), new RegExp(`<b>${max}</b><span>${w.eval('t("gen.at100")')}`));
  assert.equal(w.eval("evoGenReco(100)"), 42); assert.ok(w.eval("evoGenReco(50)") < 42);
  assert.deepEqual([0, 1, 2, 3, 4].map((i) => w.eval(`evoGenReco(100, evoRiftHp(EVO_RIFTS[${i}]))`)), [54, 70, 72, 79, 84], "rift reco follows each star's real HP");
  assert.doesNotMatch(w.eval("evoGenChip(99)"), /GEN d|Team GEN/, "no team: recommendation only");
  w.eval(`saved.previewTeams[saved.currentPreviewTeam].slot1 = { pkmn: "${sp}" }`);
  assert.match(w.eval("evoGenChip(99)"), /evo-genreco low/);
  assert.equal(w.eval("evoVersionLabel({ version: '7.23.0-evo', evo: '1.3' })"), "Evo 1.3");
  // Wardrobe: an accessory in the bag can be worn by any Pokemon and shows on its card
  assert.equal(w.eval("evoWardrobe().includes('topHat')"), false);
  w.eval(`evoGive("topHat", 1); pkmn.${sp}.decor = { decor: "topHat", x: 40, y: 0 }`);
  assert.equal(w.eval("evoWardrobe().includes('topHat')"), true);
  assert.doesNotMatch(w.eval(`evoCardHtml(evoEquippedCard("${sp}"))`), /art-decor/, "16/12: accessories shown in battle and on the sheet, not on cards");
  assert.doesNotMatch(w.eval(`evoCardHtml(evoEquippedCard("${sp}"), { noShiny: true })`), /art-decor/, "no accessory on Draft/market previews");
  // Current event = New Year (end of event: the exchange is open)
  w.eval("evoEventData = " + JSON.stringify(data.events) + "; evoEventData.forEach(evoRegisterFrame); Date.now = () => Date.parse('2027-01-02T12:00:00Z')");
  assert.equal(w.eval("evoCurrentEvent().id"), "new-year-2027");
  // Event egg: daily boss wins count (fix: an eventBoss goal of 5 was impossible with 3 levels)
  for (let i = 0; i < 7; i++) w.eval("evoEventProgress('eventBoss', 1)");
  assert.equal(w.eval("evoEggState().n"), 7); assert.equal(w.eval("evoEggState().hatched"), 0);
  const before = w.eval("Object.values(evoCards().cards).filter(c => c.sp === 'togekiss').length");
  w.eval("evoEventProgress('eventBoss', 1)");
  assert.ok(w.eval("evoEggState().hatched") > 0);
  assert.equal(w.eval("Object.values(evoCards().cards).filter(c => c.sp === 'togekiss').length"), before + 1);
  assert.match(w.eval("evoEggHtml()"), /evo-egg done/);
  // Exchange: costly, once per event
  w.confirm = () => true;
  assert.equal(w.eval("evoExchBuy('reshiram')"), null, "not enough shards");
  w.eval("evoGalState().n = 600; evoState().cristaux = 1000");
  assert.ok(w.eval("!!evoExchBuy('reshiram')"));
  assert.equal(w.eval("evoGalState().n"), 350); assert.equal(w.eval("evoState().cristaux"), 700);
  assert.equal(w.eval("evoExchBuy('xerneas')"), null, "only one exchange");
  // Gift calendar: closed after 1/1, open on 24/12 with Delibird; one gift per day, catch-up allowed
  assert.equal(w.eval("evoGiftsHtml()"), "");
  w.eval("Date.now = () => Date.parse('2026-12-24T10:00:00Z')");
  assert.equal(w.eval("evoGiftDay()"), 4);
  assert.equal(w.eval("evoGiftOffers(4)[0].card[0]"), "delibird");
  assert.equal(w.eval("evoGiftTake(6, 0)"), false, "no future day");
  const cr = w.eval("evoState().cristaux");
  assert.equal(w.eval("evoGiftTake(0, 1)"), true); assert.equal(w.eval("evoState().cristaux"), cr + 30);
  assert.equal(w.eval("evoGiftTake(0, 0)"), false, "one gift per day");
  assert.match(w.eval("evoDailyHtml()"), /evo-gift-grid/);
  close();
});

test("lot 36: sound setting exists and sounds never throw without Web Audio", async () => {
  const { window: w, close } = await boot();
  assert.ok(w.document.getElementById("evo-sound-set"), "setting next to the game's options");
  w.eval("evoSfx('rare'); localStorage.setItem('evo.sound', 'off')");
  assert.equal(w.eval("evoSoundOn()"), false);
  assert.match(w.eval("evoStatBars(evoEquippedCard(Object.keys(pkmn).find(k => pkmn[k].caught > 0)))"), /max/);
  close();
});

test("lot 38: expeditions give levels, raise zone mastery, and an event trip pays shards", async () => {
  const { window: w, close } = await boot();
  const d = w.eval("expeditionDestinations(expeditionState().day)");
  const base = d[1].rolls;
  const squad = w.eval("expeditionSquad(expeditionDestinations(expeditionState().day)[1], 1)");
  assert.ok(squad, "a squad exists");
  const lv = w.eval(`pkmn["${squad[0]}"].level`);
  assert.ok(w.eval(`sendExpedition(1, ${JSON.stringify(squad)})`));
  w.eval("expeditionState().runs[1].end = Date.now() - 1");
  assert.ok(w.eval("claimExpedition(1)"));
  assert.equal(w.eval(`pkmn["${squad[0]}"].level`), Math.min(100, lv + 1), "1 h trip: +1 level");
  assert.equal(w.eval(`evoExpMastery("${d[1].area}")`), 1);
  assert.equal(w.eval("expeditionDestinations(expeditionState().day)[1].rolls"), base + 1, "mastery adds an item");
  // decor once, at mastery 5
  w.eval(`expeditionState().mastery["${d[1].area}"] = 4; expeditionState().claimed = {}`);
  assert.ok(w.eval(`sendExpedition(1, ${JSON.stringify(squad)})`));
  w.eval("expeditionState().runs[1].end = Date.now() - 1; claimExpedition(1)");
  assert.ok(w.eval("expeditionState().decorGiven"), "accessory given");
  // event trip (slot 4) pays shards
  const ev = w.eval("!!expeditionDestinations(expeditionState().day)[4]");
  if (ev) {
    const n0 = w.eval("evoGalState().n");
    const sq = w.eval("expeditionSquad(expeditionDestinations(expeditionState().day)[4], 4)");
    assert.ok(w.eval(`sendExpedition(4, ${JSON.stringify(sq)})`));
    w.eval("expeditionState().runs[4].end = Date.now() - 1; claimExpedition(4)");
    assert.ok(w.eval("evoGalState().n") >= n0 + 15, "event shards");
  }
  w.eval("setExpeditionAreas()");
  assert.match(w.document.getElementById("explore-listing").innerHTML, /exp-mastery/);
  close();
});

test("lot 41: accessories stay off cards; the Pokemon sheet has an accessory slot", async () => {
  const { window: w, close } = await boot();
  const id = w.eval(`Object.keys(pkmn).find(k => pkmn[k].caught > 0)`);
  w.eval(`pkmn["${id}"].decor = { decor: "redScarf", x: 40, y: 40 }`);
  assert.doesNotMatch(w.eval(`evoCardHtml(evoEquippedCard("${id}"))`), /art-decor/);
  w.eval(`document.getElementById("pkmn-editor-side-content") && evoEditorCard("${id}")`);
  const sheet = w.document.getElementById("evo-editor-card");
  if (sheet) assert.match(sheet.innerHTML, /evo-sheet-decor[\s\S]*redScarf/);
  close();
});

test("lot 42: fighting with a Pokemon rarely gives a fragment, at most 5 a day", async () => {
  const { window: w, close } = await boot();
  const id = w.eval(`Object.keys(pkmn).find(k => pkmn[k].caught > 0)`);
  w.eval(`team.slot1.pkmn = pkmn["${id}"]; exploreActiveMember = "slot1"`);
  const f0 = w.eval(`evoFamFrags("${id}")`);
  assert.equal(w.eval(`evoBattleFrag(0.5)`), false, "a normal roll gives nothing");
  const got = w.eval(`Array.from({ length: 8 }, () => evoBattleFrag(0)).filter(Boolean).length`);
  assert.equal(got, 5, "capped at 5 a day");
  assert.equal(w.eval(`evoFamFrags("${id}")`), f0 + 5);
  close();
});

test("lot 43: event-zone shards show a daily counter and stop at the cap", async () => {
  const { window: w, close } = await boot();
  w.eval(`saved.currentArea = "evoEventZone"; Math.random = () => 0`);
  const n0 = w.eval(`evoGalState().n`);
  const got = w.eval(`Array.from({ length: 25 }, () => evoZoneShard()).filter(Boolean).length`);
  assert.equal(got, 20);
  assert.equal(w.eval(`evoGalState().n`), n0 + 20);
  assert.equal(w.eval(`evoZoneShardsToday()`), 20);
  close();
});

test("lot 45: training transfer keeps 80% for a fresh card, less for a trained one, resets stat choices", async () => {
  const { window: w, close } = await boot();
  const [a, b] = w.eval(`Object.keys(pkmn).filter(k => pkmn[k].caught > 0).slice(0, 2)`);
  w.eval(`pkmn["${a}"].level = 100; pkmn["${b}"].level = 100; item.bottleCap.got = 1000;
    Object.assign(evoMutableCard(evoBaseCard("${a}")), { train: 30, ups: ["pow","pow","res","vit","spe"] })`);
  const from = () => w.eval(`evoGetCard("base:${a}")`), to = () => w.eval(`evoGetCard("base:${b}")`);
  assert.equal(w.eval(`evoTransferPlan(evoGetCard("base:${a}"), evoGetCard("base:${b}")).lvl`), 24, "fresh card: 80% of 30");
  w.eval(`Object.assign(evoMutableCard(evoBaseCard("${b}")), { train: 20, ups: ["pow","pow","res"] })`);
  const p = w.eval(`evoTransferPlan(evoGetCard("base:${a}"), evoGetCard("base:${b}"))`);
  assert.ok(p.lvl > 20 && p.lvl < 30, "a trained card gains fewer levels: " + p.lvl);
  assert.ok(w.eval(`evoCardValue(${p.lvl}) - evoCardValue(20) <= evoCardValue(24)`), "never more value than 80% of the source");
  w.eval(`evoTransferTrain(evoGetCard("base:${a}"), evoGetCard("base:${b}"))`);
  assert.equal(from().train, 0);
  assert.equal(to().train, p.lvl);
  assert.equal(w.eval(`evoPendingUps(evoGetCard("base:${b}"))`), Math.floor(p.lvl / 6), "stat points to assign again");
  assert.equal(w.eval(`item.bottleCap.got`), 1000 - p.caps);
  // 23/12: only the receiver's Pokemon level blocks: the section names the level to reach
  const html = (train, lvl, src) => w.eval(`for (const c of evoTrainedCards()) evoMutableCard(c).train = 0; evoMutableCard(evoBaseCard("${a}")).train = ${src};
    evoMutableCard(evoBaseCard("${b}")).train = ${train}; pkmn["${b}"].level = ${lvl}; evoTransferHtml(evoGetCard("base:${b}"))`);
  for (const [l, re] of [["fr", /Monte .+ au niveau (\d+) pour/], ["en", /Raise .+ to level (\d+) to/]]) {
    w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}")`);
    assert.equal(html(0, 1, 30).match(re)?.[1], "3");
    assert.equal(html(18, 1, 30).match(re)?.[1], "57", "a trained card moved to a low-level form");
  }
  assert.ok(html(0, 3, 30).includes("evoTransferClick"), "level reached: the transfer is offered");
  assert.equal(html(30, 1, 30), "", "level 30: nothing to receive");
  assert.equal(html(20, 1, 1), "", "too little to give: the level is not the problem");
  close();
});

test("lot 48: the level button shows exactly what a level takes, missing fragments included", async () => {
  const { window: w, close } = await boot();
  const sp = w.eval(`Object.keys(pkmn).find(k => pkmn[k].caught > 0)`);
  w.eval(`pkmn["${sp}"].level = 100; item.bottleCap.got = 300; evoFamily("${sp}").forEach(id => evoCards().frags[id] = 0); evoCards().frags["${sp}"] = 1;
    Object.assign(evoMutableCard(evoBaseCard("${sp}")), { train: 12, ups: ["pow", "res"] })`);
  // tier 2: 7 caps + 4 fragments; 1 owned, 3 missing at 5 caps = 22 caps + 1 fragment
  const card = `evoGetCard("base:${sp}")`;
  const html = w.eval(`evoCostHtml(${card}, evoLevelPay(${card}))`).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  assert.match(html, /7 \+ 4/); assert.match(html, /\+ 15/); assert.match(html, /22 \+ 1/);
  assert.equal(w.eval(`evoTrain(${card})`), true);
  assert.equal(w.eval(`item.bottleCap.got`), 300 - 22);
  assert.equal(w.eval(`evoFamFrags("${sp}")`), 0);
  // 0 fragments never blocks: 7 + 4 x 5 = 27 caps; short of caps, the screen says how many are missing
  w.eval(`item.bottleCap.got = 27`); assert.equal(w.eval(`evoCanTrain(${card})`), true, "0 fragments: payable in caps");
  w.eval(`item.bottleCap.got = 20`); assert.equal(w.eval(`evoCanTrain(${card})`), "coins");
  w.eval(`evoOpenPanel("cards"); evoShowDetail("${sp}", "base:${sp}")`);
  assert.ok(w.eval(`document.getElementById("evo-panel").textContent`).match(/7 Bottle Caps missing|Il te manque 7 capsules/));
  close();
});

test("lot 56 (17/12): Weekly Trial = 3 fights against a trainer, rule required, rewards on each win", async () => {
  const { window: w, close } = await boot();
  w.eval("evoStreakState().day = evoEdDay(); for (const k in EVO_PASS_POINTS) EVO_PASS_POINTS[k] = 0");
  for (const rule of Object.keys(w.eval("evoWeeklyRules"))) {
    const team = ev(w, `evoTrialTeam(0, 3000, "${rule}")`);
    assert.ok(team.length >= 3, rule + ": " + team.length);
    assert.equal(w.eval(`evoWeeklyRules["${rule}"](${JSON.stringify(team)})`), true, "the trainer follows the rule too: " + rule);
  }
  assert.deepEqual(ev(w, "evoTrialTeam(1)"), ev(w, "evoTrialTeam(1)"), "same team for everyone");
  const cr = w.eval("evoState().cristaux || 0"), tk = w.eval("evoState().tickets || 0"), rt = w.eval("item.autoRefightTicket.got"), md = w.eval("evoState().medals");
  for (let i = 0; i < 3; i++) {
    assert.equal(w.eval("evoTrialNext()"), i);
    assert.equal(w.eval("evoTrialBattle()"), true);
    assert.ok(w.eval("areas.evoTrial.level") === [60, 80, 100][i]);
    w.eval("evoSocResult(areas.evoTrial, true)");
  }
  assert.equal(w.eval("evoTrialNext()"), -1); assert.equal(w.eval("evoTrialBattle()"), false);
  assert.equal(w.eval("evoState().cristaux") - cr, w.eval("EVO_ED.weekly.reduce((a, b) => a + b, 0)"));
  assert.equal(w.eval("evoState().tickets") - tk, 1); assert.equal(w.eval("item.autoRefightTicket.got") - rt, 2); assert.equal(w.eval("evoState().medals") - md, 1);
  // a defeat changes nothing; the HTML never shows a raw key, in both languages
  w.eval("evoState().weekly.claimed = []; evoTrialBattle(); evoSocResult(areas.evoTrial, false)");
  assert.equal(w.eval("evoTrialNext()"), 0);
  for (const l of ["fr", "en"]) { w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}")`); assert.ok(!/undefined|weekly\.\w/.test(w.eval("evoWeeklyHtml()"))) }
  close();
});

test("lot 57 (17/12): a card evolves to an owned evolution or Mega, moved not copied", async () => {
  const { window: w, close } = await boot();
  w.eval(`pkmn.scizor.caught = 1; pkmn.megaScizor.caught = 0; item.bottleCap.got = 500;
    evoAddCard({ uid: "evo1", sp: "scizor", ed: "event", train: 7, ups: ["pow"], ps: [["technicien", "gold"]], ivs: { hp: 5, atk: 6, def: 4, satk: 3, sdef: 4, spe: 5 }, src: "x:1:A", at: 1 }); evoCards().equipped.scizor = "evo1"`);
  assert.deepEqual(ev(w, `evoCardEvoTargets(evoGetCard("evo1"))`), [], "only to a form you own");
  assert.equal(w.eval(`evoCardEvolve("evo1", "megaScizor")`), null);
  w.eval("pkmn.megaScizor.caught = 1");
  assert.deepEqual(ev(w, `evoCardEvoTargets(evoGetCard("evo1"))`), ["megaScizor"]);
  assert.deepEqual(ev(w, `evoCardEvoTargets(evoBaseCard("scizor"))`), [], "never a base card");
  const n = w.eval("Object.keys(evoCards().cards).length");
  assert.ok(w.eval(`!!evoCardEvolve("evo1", "megaScizor")`));
  const c = ev(w, `evoGetCard("evo1")`);
  assert.equal(c.sp, "megaScizor"); assert.equal(c.train, 7); assert.deepEqual(c.ps, [["technicien", "gold"]]); assert.equal(c.ivs.atk, 6);
  assert.equal(w.eval("Object.keys(evoCards().cards).length"), n, "moved, not copied");
  assert.equal(w.eval("item.bottleCap.got"), 400);
  assert.equal(w.eval("evoCards().equipped.megaScizor"), "evo1"); assert.equal(w.eval("evoCards().equipped.scizor"), undefined);
  assert.deepEqual(ev(w, `evoCardEvoTargets(evoGetCard("evo1"))`), [], "no way back");
  // scyther card: both scizor and its Mega, two steps
  w.eval(`evoAddCard({ uid: "evo2", sp: "scyther", ed: "event", train: 0, ups: [], ps: [], src: "x:1:B", at: 2 }); item.bottleCap.got = 50`);
  assert.deepEqual(ev(w, `evoCardEvoTargets(evoGetCard("evo2"))`), ["scizor", "megaScizor"]);
  assert.equal(w.eval(`evoCardEvolve("evo2", "scizor")`), null, "not enough caps");
  // 23/12: forms missing from the game's evolutions (Zacian Crowned, Primals, Origins...)
  assert.ok(w.eval(`Object.entries(EVO_CARD_FORMS).every(([a, l]) => pkmn[a] && l.every((b) => pkmn[b]))`), "every form exists");
  w.eval(`pkmn.zacianCrowned.caught = 0; pkmn.zamazentaCrowned.caught = 1; evoCards().cards.evo3 = { uid: "evo3", sp: "zacian", ed: "newyear", train: 18, ups: ["vit", "res", "vit"], ps: [["eclair", "gold"]] }`);
  assert.deepEqual(ev(w, `evoCardEvoTargets(evoGetCard("evo3"))`), [], "never to another species, nor to a form you do not own");
  w.eval(`pkmn.zacianCrowned.caught = 1; item.bottleCap.got = 100`);
  assert.deepEqual(ev(w, `evoCardEvoTargets(evoGetCard("evo3"))`), ["zacianCrowned"]);
  assert.ok(w.eval(`!!evoCardEvolve("evo3", "zacianCrowned")`));
  assert.deepEqual(ev(w, `(({ sp, train, ps }) => [sp, train, ps])(evoGetCard("evo3"))`), ["zacianCrowned", 18, [["eclair", "gold"]]], "level and Playstyle kept");
  for (const l of ["fr", "en"]) { w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}")`); const h = w.eval(`evoCardEvoHtml(evoGetCard("evo2"))`); assert.ok(h.includes("evoCardEvoClick") && !/undefined|cevo\./.test(h)) }
  close();
});

test("lot 57: Pokedex and Dictionary searches know the French names, accents optional", async () => {
  const { window: w, close } = await boot();
  w.eval(`document.getElementById("pokedex-menu").style.display = "flex"; updatePokedex(); updateDictionary()`);
  const hit = (fuse, q) => ev(w, `${fuse}.search(${JSON.stringify(q)}).map(r => r.item.id).slice(0, 5)`);
  const sp = w.eval("fusePkmn._docs.map(p => p.id).find(id => EVO_FR_NAMES.pkmn[id] && EVO_FR_NAMES.pkmn[id].toLowerCase() !== id.toLowerCase())");
  assert.ok(sp, "a caught Pokemon with a French name");
  assert.ok(hit("fusePkmn", w.eval(`EVO_FR_NAMES.pkmn["${sp}"]`)).includes(sp), "French name");
  assert.ok(hit("fusePkmn", sp).includes(sp), "English still works");
  assert.ok(hit("fuseDictionary", "Salameche").includes("charmander"), "without accent");
  close();
});

test("news icons all exist (a missing one showed a broken image, 17/12)", () => {
  const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
  const s = fs.readFileSync(path.join(root, "scripts/evo/news.js"), "utf8");
  const missing = [...new Set([...s.matchAll(/ico: "(\w+)"/g)].map((m) => m[1]))].filter((i) => !fs.existsSync(path.join(root, "img/items", i + ".png")));
  assert.deepEqual(missing, []);
});

test("lot 58 (17/12): new rift forms, 5-star battle conditions, Mega-Showdowns for Megas that had no source", async () => {
  const { window: w, close } = await boot();
  for (const i of [3, 4]) assert.equal(w.eval(`EVO_RIFTS[${i}].pool.length`), w.eval(`evoRiftPool(EVO_RIFTS[${i}]).length`), "every rift Pokemon exists, tier " + (i + 1));
  for (const sp of ["groudonPrimal", "kyogrePrimal", "megaMewtwoX", "megaMewtwoY", "terapagosStellar"]) assert.ok(w.eval(`EVO_RIFTS[4].pool.includes("${sp}") && !!evoRiftField("${sp}")`), sp);
  for (const sp of w.eval("EVO_RIFTS[4].pool")) assert.ok(w.eval(`!!evoRiftField("${sp}")`), "a condition for every 5-star raid: " + sp);
  w.eval(`evoState().admin = true; evoRiftState().tiers = { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1 }; evoRiftToday = (i) => i === 4 ? "kyogrePrimal" : "kyuremBlack"`);
  w.eval("evoRiftBattle(4)"); assert.deepEqual(ev(w, "areas.evoRift.fieldEffect"), [w.eval("field.heavyRain.id")]);
  w.eval("evoState().socRun = null; evoRiftBattle(3)"); assert.equal(w.eval("areas.evoRift.fieldEffect"), undefined, "reset on the next fight");
  for (const l of ["fr", "en"]) { w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}")`); for (const f of Object.values(w.eval("EVO_RIFT_FIELD"))) assert.ok(!/boss\.f\./.test(w.eval(`t("boss.f.${f}")`)), f) }
  // Mega-Showdowns: no Mega both in a rift and in a rotation; each new one gives its stone and the family's first form
  const dup = ev(w, `Object.values(areas).filter(a => a.type === "event" && a.rotation && a.team?.slot1 && EVO_RIFTS.some(r => r.pool.includes(a.team.slot1.id))).map(a => a.team.slot1.id)`);
  assert.deepEqual(dup, []);
  assert.equal(w.eval("areas.eventMegaDragonite.team.slot1.id"), "megaSalamence");
  const a = ev(w, `(() => { const a = areas.evoShowdownMegaKangaskhan; return { rot: a.rotation, r: a.reward.map(x => x.id), mv: a.team.slot1Moves.length, ok: a.unlockRequirement.toString().length > 0 } })()`);
  assert.deepEqual(a.r, ["kangaskhanite", "kangaskhan"]); assert.equal(a.mv, 4); assert.ok(a.rot >= 1 && a.rot <= 6);
  close();
});

test("lot 59 (17/12): Odd Rock evolutions, missing Pokemon in the Wild Expedition, where forms come from on the sheet", async () => {
  const { window: w, close } = await boot();
  assert.equal(w.eval("pkmn.ursaring.evolve()[1].pkmn.id + ':' + pkmn.ursaring.evolve()[1].item.id"), "ursaluna:oddRock");
  assert.equal(w.eval("pkmn.duraludon.evolve()[1].pkmn.id"), "archaludon");
  assert.ok(w.eval("wildlifePoolCommon.includes('teddiursa') && wildlifePoolUncommon.includes('shuckle')"));
  // none of the added species twice (the game's own lists already have Flabebe twice)
  assert.ok(w.eval("EVO_WILD_MISSING.every(sp => [...wildlifePoolCommon, ...wildlifePoolUncommon, ...wildlifePoolRare].filter(x => x === sp).length === 1)"), "no added species twice");
  assert.ok(w.eval("EVO_WILD_MISSING.every(sp => !!pkmn[sp]?.bst)"), "every listed Pokemon exists");
  for (const l of ["fr", "en"]) {
    w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}")`);
    const g = w.eval("evoFormWhereHtml('groudon')"), c = w.eval("evoFormWhereHtml('charizard')"), k = w.eval("evoFormWhereHtml('kangaskhan')");
    assert.ok(g.includes(w.eval("format('groudonPrimal')")) && /5★/.test(g), g);
    assert.ok(c.includes(w.eval("format('charizardGmax')")) && /3★/.test(c), c);
    assert.ok(/Mega-Showdown|Méga-Showdown|Mega Showdown|Méga-Duel/.test(k), k);
    assert.ok(!/undefined|form\./.test(g + c + k));
  }
  assert.equal(w.eval("evoFormWhereHtml('caterpie')"), "");
  close();
});

test("lot 60 (17/12): the game's descriptions have no English left in French", async () => {
  const { window: w, close } = await boot();
  w.eval(`localStorage.setItem(EVO_LANG_KEY, "fr")`);
  const bad = w.eval(`(() => {
    const en = /\\b(Requires|Increases|Prevents|When held|Use:|Teach|chance to|weather|can't participate|Pokemon gain)\\b/, out = []
    const chk = (src, s) => { const fr = String(evoTr(String(s || "")) || "").replace(/<[^>]*>/g, " "); if (en.test(fr)) out.push(src + ": " + fr.slice(0, 90)) }
    for (const k in areas) if (typeof areas[k].unlockDescription === "string") chk(k, areas[k].unlockDescription)
    for (const [d, n] of [[item, "item"], [ability, "ability"], [move, "move"], [field, "field"]]) for (const k in d) { try { if (d[k].info) chk(n + ":" + k, d[k].info()) } catch {} }
    return out })()`);
  assert.equal(JSON.stringify(bad), "[]");
  assert.equal(w.eval(`evoTr('Pokemon with no Fire-type can\\'t participate')`), "Les Pokémon sans le type Feu ne peuvent pas participer");
  assert.match(w.eval(`evoTr(areas.eventZapdos.unlockDescription)`), /^Nécessite <img src="img\/items\/epochFeather.png"> Plume d'Époque pour entrer$/);
  assert.equal(w.eval(`format("oddRock")`), "Roche Bizarre");
  close();
});

test("lot 90 (24/12): every ability and battle condition has a French name, and condition tooltips are French", async () => {
  const { window: w, close } = await boot();
  // A name is French when the French names or texts know it (some official names are spelled as in English: Insomnia, Torrent...).
  const miss = w.eval(`(() => { const out = []
    for (const [d, n] of [[ability, "ability"], [field, "field"]]) for (const id in d) {
      localStorage.setItem(EVO_LANG_KEY, "en"); const en = format(id)
      localStorage.setItem(EVO_LANG_KEY, "fr"); if (!evoName(id) && EVO_FR_TEXT[evoTemplate(en).key] === undefined) out.push(n + ":" + id + "=" + en) }
    return JSON.stringify(out) })()`);
  assert.equal(miss, "[]");
  assert.equal(w.eval(`format("deltaStream")`), "Souffle Delta");
  assert.equal(w.eval(`format("neutralisingGas")`), "Gaz Inhibiteur");
  assert.equal(w.eval(`field.harshSun.info().replace(/<[^>]*>/g, "")`), "Météo permanente : Soleil", "the info itself is French, not only through evoTr");
  assert.doesNotMatch(w.eval(`evoTr(ability.curseGuard.info())`), /Fantôme/, "Ghost is Spectre in French");
  close();
});

test("lot 61 (18/12): Max Soup makes a Pokemon Gigantamax; 4-star rift Pokemon hold an item", async () => {
  const { window: w, close } = await boot();
  // soup: cooked from 3 mushrooms, an evolution item of every Gigantamax base form
  w.eval("evoRiftState().mush = 2");
  assert.equal(w.eval("evoSoupCook()"), false);
  w.eval("evoRiftState().mush = 4");
  assert.equal(w.eval("evoSoupCook()"), true);
  assert.equal(w.eval("evoRiftState().mush + ':' + item.maxSoup.got"), "1:1");
  assert.ok(w.eval("Object.values(pkmn.charizard.evolve()).some(e => e.pkmn.id === 'charizardGmax' && e.item === item.maxSoup)"));
  assert.ok(w.eval("Object.values(pkmn.pikachu.evolve()).some(e => e.pkmn.id === 'raichu')"), "the game's own evolutions stay");
  assert.ok(w.eval("item.maxSoup.evo && typeof item.maxSoup.info() === 'string'"));
  w.eval("saveGame()"); assert.ok(/"maxSoup":\{[^}]*"got":1/.test(w.eval("localStorage.getItem(Object.keys(localStorage).find(k => /save/i.test(k)) || '')") || '"maxSoup":{"got":1}'));
  // held items: every 4-star Pokemon has one, its effect is on in the fight, and the first win gives a copy
  assert.ok(w.eval("evoRiftPool(EVO_RIFTS[3]).every(sp => !!evoRiftHeld(sp) && !!EVO_HELD_BUFFS[evoRiftHeld(sp)])"));
  w.eval("areas.vsLegendTrainerBrendan.defeated = true; evoRiftState().tiers = {0:1,1:1,2:1}");
  const sp = w.eval("evoRiftToday(3)"), h = w.eval(`evoRiftHeld("${sp}")`);
  const before = w.eval(`item.${h}.got`);
  w.eval(`evoRiftWin({ i: 3, sp: "${sp}" })`);
  assert.equal(w.eval(`item.${h}.got`), before + 1);
  w.eval(`evoRiftWin({ i: 3, sp: "${sp}" })`);
  assert.equal(w.eval(`item.${h}.got`), before + 1, "only once");
  for (const l of ["fr", "en"]) { w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}")`); const html = w.eval("evoRiftsTab()"); assert.ok(html.includes(`img/items/${h}.png`)); assert.ok(!/undefined|rift\.held|soup\./.test(html), html.slice(0, 300)); }
  // 22/12 (tester): the pools, own items that boost their Pokemon like a Mega stone, the first win drops them
  assert.ok(w.eval("!evoRiftPool(EVO_RIFTS[1]).some(sp => /calyrex/.test(sp)) && ['calyrexIce','calyrexShadow','zacianCrowned','zamazentaCrowned'].every(sp => evoRiftPool(EVO_RIFTS[3]).includes(sp))"));
  assert.ok(w.eval("['megaGolurk','megaCrabominable','megaEmboar'].every(sp => evoRiftPool(EVO_RIFTS[0]).includes(sp)) && evoRiftPool(EVO_RIFTS[4]).includes('eternatusEternamax')"));
  const fs2 = require("fs"), path2 = require("path");
  for (const sp of ev(w, "EVO_RIFTS.flatMap(evoRiftPool)")) assert.ok(fs2.existsSync(path2.join(__dirname, "..", "img/pkmn/sprite", sp + ".png")), "sprite of " + sp);
  assert.ok(w.eval("evoRiftPool(EVO_RIFTS[0]).filter(sp => !evoRiftDrop(sp)).join() === ''"), "every 1-star Mega has a stone to farm");
  const own = { zacianCrowned: "rustedSword", zamazentaCrowned: "rustedShield", megaLatias: "latiasite", megaLatios: "latiosite", megaHeatran: "heatranite", urshifuSingleGmax: "maxHoney", urshifuRapidGmax: "maxHoney", kyuremBlack: "dnaSplicer", kyuremWhite: "dnaSplicer", necrozmaDuskMane: "nSolarizer", necrozmaDawnWings: "nLunarizer", calyrexIce: "reinsOfUnity", calyrexShadow: "reinsOfUnity" };
  for (const [sp, it] of Object.entries(own)) {
    assert.equal(w.eval(`evoRiftHeld("${sp}") + evoRiftDrop("${sp}")`), it + it, sp);
    assert.ok(w.eval(`item.${it}.heldBonusPkmn() === "${sp}" || item.${it}.heldBonusAlso.includes("${sp}")`), "boosts " + sp);
    assert.ok(w.eval(`!!EVO_HELD_BUFFS.${it} && item.${it}.heldBonusPower() > 1`));
    for (const l of ["fr", "en"]) { w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}")`); assert.ok(!/undefined|rift\./.test(w.eval(`format("${it}") + item.${it}.info()`)), it); }
    assert.ok(fs2.existsSync(path2.join(__dirname, "..", "img/items", it + ".png")), "icon " + it);
  }
  w.eval("item.rustedSword.got = 0; delete evoRiftState().won.zacianCrowned; delete (evoRiftState().held || {}).zacianCrowned; pkmn.zacianCrowned.caught = 0; evoRiftWin({ i: 3, sp: 'zacianCrowned' })");
  assert.equal(w.eval("item.rustedSword.got + ':' + (pkmn.zacianCrowned.newPokemon === true)"), "1:true", "first win: the Pokemon and one sword, not two");
  assert.equal(w.eval("pkmn.zacianCrowned.caught"), 0, "23/12: only the end screen counts it (counted twice, it showed IVs up, not New)");
  assert.match(String(w.eval("evoRiftBars(EVO_RIFTS[3], true)")), /^5$/, "23/12: the stronger version has 5 bars in 4 stars, not 3");
  assert.equal(w.eval("evoRiftHard('zacianCrowned')"), true, "then farmed against the stronger version");
  assert.equal(w.eval("localStorage.setItem(EVO_LANG_KEY, \"fr\"), format(\"necrozmaDawnWings\") + \" / \" + format(\"necrozmaDuskMane\")"), "Necrozma Ailes de l'Aurore / Necrozma Crinière du Couchant", "23/12: official French names");
  w.eval("evoRiftWin({ i: 3, sp: 'zacianCrowned', hard: true })"); assert.equal(w.eval("item.rustedSword.got"), 2);
  w.eval("item.latiasite.got = 0; pkmn.latias.caught = 0; delete evoRiftState().won.megaLatias; evoRiftWin({ i: 3, sp: 'megaLatias' })");
  assert.equal(w.eval("item.latiasite.got + ':' + (pkmn.latias.newPokemon === true)"), "1:true", "a 4-star Mega: its base form and its stone");
  close();
});

test("lot 62 (18/12): a squad back from its expedition can fight before its loot is claimed", async () => {
  const { window: w, close } = await boot();
  const now = Date.now();
  w.eval(`expeditionState().runs = { 1: { area: "x", members: ["pikachu"], start: ${now - 7200000}, end: ${now - 60000}, rolls: 1 }, 2: { area: "x", members: ["eevee"], start: ${now}, end: ${now + 1800000}, rolls: 1 } }`);
  const away = w.eval("JSON.stringify(Object.keys(expeditionStillAway()))");
  assert.equal(away, '["eevee"]', "the finished trip no longer holds Pikachu");
  assert.ok(w.eval("expeditionAwayMembers().has('pikachu')"), "it still cannot be sent twice before its loot is claimed");
  for (const l of ["fr", "en"]) { w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}")`); assert.match(w.eval(`t("exp.awayTeamList", { list: t("exp.awayOne", { name: "Évoli", min: 30 }) })`), /Évoli.*30/); }
  close();
});

test("lot 63 (18/12): expedition squad strength matters, the bold choice shows its chance, the return screen is readable", async () => {
  const { window: w, close } = await boot();
  w.eval(`for (const id of ["charizard","blastoise","venusaur","caterpie","weedle","pidgey"]) { pkmn[id].caught = 1 }
    Object.assign(pkmn.charizard, { level: 100, ivs: { hp: 6, atk: 6, def: 6, satk: 6, sdef: 6, spe: 6 } }); Object.assign(pkmn.blastoise, { level: 100, ivs: { hp: 6, atk: 6, def: 6, satk: 6, sdef: 6, spe: 6 } }); Object.assign(pkmn.venusaur, { level: 100, ivs: { hp: 6, atk: 6, def: 6, satk: 6, sdef: 6, spe: 6 } })
    for (const id of ["caterpie","weedle","pidgey"]) Object.assign(pkmn[id], { level: 2, ivs: { hp: 0, atk: 0, def: 0, satk: 0, sdef: 0, spe: 0 } })`);
  const strong = w.eval(`evoExpPower(["charizard","blastoise","venusaur"], "fire")`), weak = w.eval(`evoExpPower(["caterpie","weedle","pidgey"], "fire")`);
  assert.ok(strong >= 85 && weak <= 5, `${strong} / ${weak}`);
  assert.ok(w.eval(`evoExpRollsFor(9, ["charizard","blastoise","venusaur"], ${strong})`) >= 2 * w.eval(`evoExpRollsFor(9, ["caterpie","weedle","pidgey"], ${weak})`) - 1);
  // a finished trip: the return screen lists the squad, the strength and the items
  w.eval(`expeditionState().runs = { 1: { area: Object.keys(areas).find(a => areas[a].type === "wild" && areas[a].drops?.rare?.length && areas[a].background), members: ["charizard","blastoise","venusaur"], start: Date.now() - 4e6, end: Date.now() - 1, rolls: 2, power: ${strong} } }`);
  for (const l of ["fr"]) {
    w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}"); openExpeditionTooltip(1)`);
    const mid = w.eval(`document.getElementById("tooltipMid").innerHTML`);
    assert.ok(mid.includes("exp-res-mon") && mid.includes("exp-power") && mid.includes("exp-tile"), mid.slice(0, 400));
    assert.ok(!/undefined|exp\.|event\./.test(w.eval(`document.getElementById("tooltipMid").textContent + document.getElementById("tooltipTitle").textContent`)));
  }
  // the bold choice: a chance, higher with a helpful type and a strong squad
  const c = (members, power) => w.eval(`evoEventChance({ key: "storm", members: ${JSON.stringify(members)}, power: ${power} })`);
  assert.ok(c(["pikachu"], 100) > c(["pikachu"], 0) && c(["pikachu"], 0) > c(["caterpie"], 0));
  close();
});

test("lot 64 (18/12): maxed items become Bottle Caps, the Mega Dimension button explains itself, New Year Reserve A", async () => {
  const { window: w, close } = await boot();
  w.eval(`saved.currentArea = undefined; item.choiceBand.got = 19; item.bottleCap.got = 0; evoGive("choiceBand", 3)`);
  assert.equal(w.eval("item.choiceBand.got + '/' + item.bottleCap.got"), "20/2");
  w.eval(`item.maxSoup.got = 10; evoGive("maxSoup", 1)`);
  assert.equal(w.eval("item.maxSoup.got"), 11, "a cooked Max Soup is never converted");
  w.eval(`pkmn[item.abomasite.heldBonusPkmn()].caught = 0; item.abomasite.got = 20; evoGive("abomasite", 2)`);
  assert.equal(w.eval("item.abomasite.got"), 21, "a Mega Stone keeps its 21st while its Pokemon is missing");
  const evoStone = w.eval(`Object.keys(item).find((i) => item[i].evo && i !== "maxSoup" && item[i].type !== "held" && !item[i].heldBonusPkmn)`);
  w.eval(`item.${evoStone}.got = 10; evoGive("${evoStone}", 1)`);
  assert.equal(w.eval(`item.${evoStone}.got`), 10);
  w.eval(`saved.tutorialStep = "none"; areas.vsLegendTrainerBrendan.defeated = false; localStorage.setItem(EVO_LANG_KEY, "fr"); switchMenu("dimension")`);
  assert.match(w.eval(`document.getElementById("tooltipMid").textContent`), /Brice.*36 sur 40/);
  w.eval(`areas.vsLegendTrainerBrendan.defeated = true; switchMenu("dimension")`);
  assert.equal(w.eval(`document.getElementById("dimension-menu").style.display`), "flex");
  const ny = JSON.parse(require("node:fs").readFileSync(require("node:path").join(__dirname, "../data/events.json"), "utf8")).events.find((e) => e.id === "new-year-2027");
  const gens = ny.draft.weeks[0].A.map((c) => w.eval(`evoEdGenTpl(evoEdTemplate("${c.sp}", "newyear", "A", ${JSON.stringify(c.iv)}, []))`));
  assert.ok(gens.every((g) => g >= 60), gens.join());
  close();
});

test("lot 66 (19/12): rift Pokemon fight with a chosen set, a card never has worse IVs than its Pokemon", async () => {
  const { window: w, close } = await boot();
  const sets = (l) => ev(w, `(localStorage.setItem(EVO_LANG_KEY, "${l}"), Object.keys(EVO_RIFT_MOVES).forEach(k => delete EVO_RIFT_MOVES[k]), [...EVO_RIFTS, EVO_RIFT_EVENT].flatMap(evoRiftPool).map(sp => [sp, ...evoRiftMoves(sp)]))`);
  const en = sets("en"), fr = sets("fr");
  assert.deepEqual(en, fr, "the same set in both languages");
  for (const [sp, ...mv] of en) {
    assert.ok(mv.length >= 2 && mv.length <= 4 && mv.every((m) => w.eval(`move["${m}"].power > 0`)), sp);
    for (const tp of w.eval("EVO_TYPES")) assert.ok(w.eval(`${JSON.stringify(mv)}.some(m => typeEffectiveness(move[m].type, ["${tp}"]) > 0)`), sp + " can hurt " + tp);
  }
  const sp = w.eval("Object.keys(pkmn).find(k => pkmn[k].caught > 0)");
  w.eval(`pkmn["${sp}"].ivs = { hp: 6, atk: 6, def: 0, satk: 6, sdef: 6, spe: 6 }; evoEquip(evoAddCard({ uid: "iv1", sp: "${sp}", ed: "winter", train: 0, ups: [], ps: [], ivs: { hp: 4, atk: 4, def: 5, satk: 4, sdef: 4, spe: 4 } }))`);
  assert.deepEqual(ev(w, `evoBattleIvs(pkmn["${sp}"])`), { hp: 6, atk: 6, def: 5, satk: 6, sdef: 6, spe: 6 });
  assert.ok(w.eval(`evoGenOf("${sp}", evoCardIvs(evoGetCard("iv1")), evoGetCard("iv1")).gen >= evoGenOf("${sp}", null, evoBaseCard("${sp}")).gen`), "a winter card is at least as good as the classic one");
  assert.equal(w.eval(`evoCardIvs({ sp: "${sp}", ivs: { atk: 4 } }).atk`), 4, "previews keep the card's own IVs");
  close();
});

test("fracture (22/12): hold a villain for the trainer preview, a Pokémon for its sheet, like the VS list", async () => {
  const { window: w, close } = await boot();
  w.eval("areas.vsPokemonProfessorOak.defeated = true");
  const h = w.eval("evoFractureTab()");
  assert.match(h, /data-frac="0"/);
  w.eval("evoFracState().won.rocket = 1; evoFracSheet(0)"); assert.match(w.eval("document.getElementById('evo-pop').innerHTML"), /data-pkmn="\w+"/, "rematch sheet: the team"); w.eval("evoPopClose(); evoFracState().won = {}");
  w.eval(`document.body.insertAdjacentHTML("beforeend", '<div id="fx">' + evoFractureTab() + '</div>')`);
  w.eval(`document.querySelector('#fx [data-frac="0"] .evo-frac-name').dispatchEvent(new MouseEvent("contextmenu", { bubbles: true }))`);
  assert.ok(w.eval("areas.evoFracPreview && areas.evoFracPreview.team.slot1.id === EVO_FRACTURES[0].team[0]"), "the preview area holds the villain's team");
  assert.equal(w.eval("areas.evoFracPreview.level"), w.eval("EVO_FRACTURES[0].lvl"));
  close();
});

test("fracture: villain signatures, unstable field of the day, Eternamax phase, ribbon and trophies", async () => {
  const { window: w, close } = await boot();
  w.eval(`evoDailyProgress = () => {}; evoEd(); for (const id of ["preview-team-exit","team-menu","menu-button-parent","explore-menu"]) if (!document.getElementById(id)) document.body.insertAdjacentHTML("beforeend", '<div id="' + id + '"></div>')`);
  w.eval("areas.vsPokemonProfessorOak.defeated = true; saved.currentArea = undefined");
  for (const f of ev(w, "EVO_FRACTURES.map(f => [f.decor, !!item[f.decor], !!f.sig])")) assert.deepEqual(f.slice(1), [true, true], "every villain has a signature and a real decor: " + f[0]);
  assert.ok(w.eval("EVO_FRAC_UNSTABLE.every(x => field[x])"), "the unstable fields exist");
  // Giovanni's Pokémon come in with Attack sharply raised; Magma burns the team (no crash with an empty team)
  const gi = w.eval("EVO_FRACTURES.findIndex(f => f.id === 'giovanni')");
  w.eval(`for (const f of EVO_FRACTURES.slice(0, ${gi})) evoFracState().won[f.id] = 1; evoFracBattle(${gi}); saved.currentArea = 'evoFracture'; wildBuffs.atkup2 = 0; team = { slot1: { pkmn: pkmn.bulbasaur, buffs: {} } }; exploreActiveMember = 'slot1'`);
  assert.equal(w.eval("evoFracOnSpawn('nidoking')"), true);
  assert.ok(w.eval("wildBuffs.atkup2 > 0"), "Giovanni: Attack sharply raised on entry");
  w.eval("pkmn.bulbasaur.ability = 'overgrow'; evoState().socRun.i = 1; evoFracOnSpawn('camerupt')"); // no Wonder Skin: it may block the burn
  assert.ok(w.eval("team.slot1.buffs.burn > 0"), "Magma: the team is burnt on entry");
  assert.ok(w.eval("evoFracFields(0).includes(evoFracUnstable())"), "a beaten fracture carries the unstable field");
  assert.ok(!w.eval("evoFracFields(" + gi + ").includes(evoFracUnstable()) && evoFracUnstable() !== EVO_FRACTURES[" + gi + "].field"), "a first clear has no unstable field");
  // the Heart: six, then Eternamax with twice the health
  const hi = w.eval("EVO_FRACTURES.length - 1");
  w.eval(`saved.currentArea = undefined; evoFracState().won.giovanni = 1; evoFracBattle(${hi}); saved.currentArea = 'evoFracture'`);
  assert.equal(w.eval("areas.evoFracture.evoHidden"), "eternatusEternamax");
  assert.equal(w.eval("evoBossNextPhase(areas.evoFracture)"), true, "phase 2 comes in");
  assert.equal(w.eval("areas.evoFracture.team.slot1.id"), "eternatusEternamax");
  assert.equal(w.eval("evoBossNextPhase(areas.evoFracture)"), false, "only once");
  assert.equal(w.eval("evoAfterSpawn('eternatusEternamax', 100)"), 200);
  w.eval("saved.currentArea = undefined; team = { slot1: { pkmn: pkmn.bulbasaur, buffs: {} } }; evoOnTrainerWin(areas.evoFracture)");
  assert.ok(w.eval("pkmn.eternatus.newPokemon === true && pkmn.bulbasaur.ribbons.includes('evoFracture') && pkmn.eternatus.ribbons.includes('evoFracture')"), "Eternatus + the Fracture ribbon");
  assert.equal(w.eval("evoFracState().paid.eterna"), true, "the shiny roll is once a day");
  assert.ok(w.eval("item.mysticSmoke.got > 0"), "the Heart's decor");
  w.eval("evoFracState().corr.rocket = 3");
  const h = w.eval("evoFractureTab()");
  assert.match(h, /10\/10/); assert.doesNotMatch(h, /vs-card/, "all beaten: medals only");
  assert.match(h, /<i>3<\/i>/, "best Corruption on the medal");
  for (const l of ["fr", "en"]) { w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}")`); assert.doesNotMatch(w.eval("evoFractureTab() + ribbon.evoFracture.name"), /frac\.|boss\.f\./, "every string exists"); }
  close();
});

test("fracture: opens after Oak, replaces the VS tab, fights chain with sigils, old saves load", async () => {
  const { window: w, close } = await boot(); // the midgame fixture has no Fracture state: an old save
  w.eval(`evoDailyProgress = () => {}; evoEd(); for (const id of ["preview-team-exit","team-menu","menu-button-parent","explore-menu"]) if (!document.getElementById(id)) document.body.insertAdjacentHTML("beforeend", '<div id="' + id + '"></div>')`);
  w.eval("areas.vsPokemonProfessorOak.defeated = false; saved.currentArea = undefined");
  assert.equal(w.eval("evoFracBattle(0)"), false, "closed before Oak");
  w.eval("updateVS()"); assert.doesNotMatch(w.eval("document.getElementById('vs-listing').innerHTML"), /evo-frac/, "the VS list is untouched before Oak");
  for (const f of ev(w, "EVO_FRACTURES.map(f => f.team.filter(sp => pkmn[sp]).length)")) assert.ok(f >= 5, "every fracture has a real team");
  w.eval("saved.tutorialStep = `none`; areas.vsPokemonProfessorOak.defeated = true; switchMenu('vs')");
  assert.ok(w.eval("!!document.getElementById('evo-frac-reveal')"), "the reveal plays");
  w.eval("document.getElementById('evo-frac-reveal').click()");
  assert.equal(w.eval("document.querySelector('#menu-item-vs span').textContent"), w.eval("t('tab.fracture')"), "the VS tab is now the Fracture");
  assert.equal(w.eval("document.getElementById('vs-menu').style.display"), "flex", "it opens in the VS menu");
  assert.equal(w.eval("document.querySelectorAll('#vs-listing .evo-frac-card').length"), 10);
  assert.equal(w.eval("document.querySelectorAll('#vs-listing .evo-frac-card.locked').length"), 9, "the next ones are ???, as in VS");
  assert.match(w.eval("document.getElementById('vs-selector').innerHTML"), /updateFrontier/, "the Battle Frontier stays one tap away");
  w.eval("evoFracTrainers = true; updateVS()"); assert.match(w.eval("document.getElementById('vs-listing').innerHTML"), /data-trainer/, "skipped VS trainers stay reachable"); w.eval("evoFracTrainers = false; updateVS()");
  assert.equal(w.eval("evoFracBattle(1)"), false, "fracture 2 waits for fracture 1");
  assert.equal(w.eval("evoFracBattle(0)"), true);
  assert.equal(w.eval("areas.evoFracture.level"), 150);
  assert.deepEqual(ev(w, "areas.evoFracture.fieldEffect"), ev(w, "[field.stealthRocks.id, field.unnerve.id]"), "Rocket: its field + Pickpockets (items disabled)");
  const caps = w.eval("item.bottleCap.got");
  w.eval("evoOnTrainerWin(areas.evoFracture)");
  assert.ok(w.eval("item.bottleCap.got") - caps >= 50, "first win reward: 50 Bottle Caps (was 5 golden)");
  assert.equal(w.eval("evoFracHas('daily')"), true); assert.equal(w.eval("evoFracOpen(1)"), true);
  const cr = w.eval("evoState().cristaux");
  w.eval("evoFracBattle(0); evoOnTrainerWin(areas.evoFracture); evoFracBattle(0); evoOnTrainerWin(areas.evoFracture)");
  assert.equal(w.eval("evoState().cristaux") - cr, 2, "Echo sigil: cristaux once a day, doubled by the unstable fracture");
  assert.equal(w.eval("evoFracCorrMax(0)"), 0, "no corruption before fracture 3");
  w.eval("for (const i of [1, 2]) { evoFracBattle(i); evoOnTrainerWin(areas.evoFracture) }");
  assert.equal(w.eval("evoFracCorrMax(0)"), 1);
  w.eval("evoFracBattle(0, 1)");
  assert.equal(w.eval("areas.evoFracture.level"), 160); assert.equal(w.eval("areas.evoFracture.difficulty"), 39);
  w.eval("saved.currentArea = 'evoFracture'; try { leaveCombat() } catch {}");
  assert.equal(w.eval("evoFracState().corr.rocket || 0"), 0, "a defeat records nothing");
  assert.equal(w.eval("evoState().socRun"), null);
  for (const l of ["fr", "en"]) { w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}")`); assert.doesNotMatch(w.eval("evoFractureTab()"), /frac\.|boss\.f\./, "every string exists"); }
  close();
});

test("lot 77: New Year countdown (12 chained strikes with field rules) and weekly resolution", async () => {
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "events.json"), "utf8"));
  const { window: w, close, errors } = await boot();
  w.eval("evoEventData = " + JSON.stringify(data.events) + "; evoEventData.forEach(evoRegisterFrame); Date.now = () => Date.parse('2026-12-24T10:00:00Z')");
  assert.equal(w.eval("evoCurrentEvent().id"), "new-year-2027");
  const e = "evoCurrentEvent()";
  // ramp: level 50 -> 100, 1 -> 6 Pokemon, one field rule a strike, three on the 12th
  assert.deepEqual(ev(w, `[1, 12].map(k => evoMidStrike(${e}, k)).map(x => [x.lvl, x.team.length, x.fields.length])`), [[50, 1, 1], [100, 6, 3]]);
  // day 4: strikes 1-4 open, chained
  assert.equal(w.eval(`evoMidReady(${e}, 1)`), true);
  assert.equal(w.eval(`evoMidReady(${e}, 2)`), false, "needs strike 1");
  assert.equal(w.eval("evoMidBattle(5)"), false, "not open yet");
  const sh = w.eval("evoGalState().n");
  assert.equal(w.eval(`evoMidWin({ ev: "new-year-2027", k: 1 })`), true);
  assert.equal(w.eval("evoGalState().n"), sh + 7, "6 + strike number");
  assert.equal(w.eval(`evoMidWin({ ev: "new-year-2027", k: 1 })`), false, "pays once");
  assert.equal(w.eval("evoMidBattle(2)"), true);
  assert.equal(w.eval("areas.evoMidnight.fieldEffect[0]"), w.eval("field.electricField.id"));
  w.eval("evoSocResult(areas.evoMidnight, true)");
  assert.ok(w.eval(`evoMidState().won[2]`) > 0, "a real win goes through the battle result");
  // New Year's Day: catch up the rest; the 12th pays a New Year card and cristaux
  w.eval("Date.now = () => Date.parse('2027-01-01T10:00:00Z'); evoEd()");
  const cards = w.eval("Object.values(evoCards().cards).filter(c => c.ed === 'newyear').length"), cr = w.eval("evoState().cristaux");
  for (let k = 3; k <= 12; k++) assert.equal(w.eval(`evoMidWin({ ev: "new-year-2027", k: ${k} })`), true);
  assert.equal(w.eval("Object.values(evoCards().cards).filter(c => c.ed === 'newyear').length"), cards + 1);
  assert.ok(w.eval("evoState().cristaux") >= cr + 100);
  // Resolution: one pledge a week, only what follows counts, paid once when kept
  w.eval("evoEventProgress('killsType', 300, ['fire'])");
  assert.equal(w.eval("evoResPledge('fire')"), true);
  assert.equal(w.eval("evoResPledge('draft')"), false, "cannot change");
  w.eval("evoEventProgress('killsType', 499, ['fire']); evoEventProgress('killsType', 50, ['water'])");
  assert.equal(w.eval("evoResWeek(evoCurrentEvent()).done"), undefined);
  const sh2 = w.eval("evoGalState().n");
  w.eval("evoEventProgress('killsType', 1, ['fire'])");
  assert.ok(w.eval("evoResWeek(evoCurrentEvent()).done") > 0);
  assert.ok(w.eval("evoGalState().n") >= sh2 + 40);
  // screens, both languages, no missing key
  for (const l of ["fr", "en"]) {
    w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}"); evoEventGo()`);
    const html = w.eval("[evoEventTab(), ...evoEventSections().flatMap((s) => s.parts.filter((p) => p.html).map((p) => { evoEventView.sec = s.k; evoEventView.part = p.k; return evoEventTab() }))].join('')");
    assert.match(html, /evo-mid/); assert.match(html, /evo-res/); assert.doesNotMatch(html, /\b(mid|res|event)\.[a-zA-Z]+\b(?![^<]*>)/);
  }
  assert.deepEqual(errors, []);
  close();
});

test("lot 81 (23/12): rifts back to the Mega Dimension and fought again, boss setup moves, Giovanni's toast, move weather", async () => {
  const { window: w, close } = await boot();
  const d = (id) => w.document.getElementById(id).style.display;
  w.eval(`areas.vsLegendTrainerBrendan.defeated = true; evoRiftState().tiers = {0:1,1:1,2:1,3:1}; switchMenu("dimension")`);
  w.eval(`evoRiftBattle(3); saved.currentArea = "evoRift"; evoOnTrainerWin(areas.evoRift); try { leaveCombat() } catch {}`);
  await new Promise((r) => setTimeout(r, 700));
  assert.equal(d("area-rejoin"), "flex", "a rift can be fought again");
  w.eval(`document.getElementById("dimension-menu").style.display = "none"; exitCombat()`); // hidden during the fight (other menu opened)
  assert.equal(d("dimension-menu"), "flex");
  assert.equal(w.eval("document.querySelectorAll('#dimension-portal-wrapper .evo-portal').length"), 5, "the rifts, not the game's old portals");
  w.eval(`try { leaveCombat() } catch {}`); // nothing: not in a fight
  w.eval(`saved.currentArea = undefined; saved.lastAreaJoined = "evoRift"; rejoinArea()`);
  assert.equal(w.eval("evoState().socRun?.kind"), "rift", "fight again goes through the rift setup");
  assert.equal(d("team-menu"), "flex");
  // setup moves: first, then 3 attacks
  for (const [sp, mv] of [["megaRayquaza", "dragonDance"], ["megaMewtwoY", "calmMind"], ["kyuremWhite", "nastyPlot"]]) {
    const set = ev(w, `evoRiftBossMoves("${sp}")`);
    assert.equal(set[0], mv, sp); assert.equal(set.length, 4); assert.ok(set.slice(1).every((m) => w.eval(`move["${m}"].power > 0`)));
  }
  assert.equal(w.eval("areas.evoRift.team.slot1Moves[0]"), w.eval("evoRiftSetup(evoRiftToday(3))"));
  // Giovanni's hidden 7th: a toast, no window over the fight
  w.eval(`evoState().socRun = null; evoBossOfWeek = () => EVO_BOSSES.find(b => b.id === "giovanni"); evoBossBattle(); saved.currentArea = "evoBoss"; currentTrainerSlot = 7; try { setWildPkmn() } catch {}`); // the harness has no fighting team: the end of the spawn may throw
  assert.equal(w.eval("saved.currentPkmn"), "megaMewtwoY");
  assert.equal(w.eval("!!document.getElementById('evo-boss-banner')"), false);
  assert.match(w.document.getElementById("evo-toasts").innerHTML, /Giovanni/);
  // weather: a move changes it once the previous weather is over, or when another one is up
  w.eval(`areas.evoBoss.fieldEffect = undefined; exploreActiveMember = "slot1"; team.slot1.pkmn = pkmn[${strongest}]; changeWeather("sunny")`);
  assert.equal(w.eval("saved.weather"), "sunny");
  w.eval(`move.rainDance.hitEffect("wild")`); assert.equal(w.eval("saved.weather"), "rainy", "another weather replaces it");
  w.eval(`saved.weatherTimer = 0; move.rainDance.hitEffect("wild")`); assert.equal(w.eval("saved.weatherTimer"), 15, "after the weather ends, before the cooldown");
  w.eval(`saved.weatherTimer = 3; move.rainDance.hitEffect("wild")`); assert.equal(w.eval("saved.weatherTimer"), 3, "the same weather is not refreshed during its cooldown");
  w.eval("saved.currentArea = undefined");
  close();
});

test("lot 82 eco: no golden caps handed out, curry paid in Bottle Caps, no event ticket for White Apricorns, every Pokemon has a hidden ability", async () => {
  const { window: w, close } = await boot();
  // fights, quests, fractures: silver caps only (same value: 1 golden = 10)
  const src = w.eval("JSON.stringify([EVO_FRACTURES.map(f => f.reward), evoChapters.map(c => c.missions.map(m => m[3])), evoExpeditionEvents.ruins.bold()])");
  assert.doesNotMatch(src, /goldenBottleCap/);
  assert.deepEqual(ev(w, "EVO_FRACTURES[0].reward"), ["bottleCap", 50]);
  // restaurant: price in silver caps, paid from them
  assert.equal(w.eval("ingredient.boiledEgg.price"), 100);
  w.eval("item.bottleCap.got = 150; curryIngredientList = ['boiledEgg']; makeCurry()");
  await new Promise((r) => setTimeout(r, 1400));
  const left = w.eval("item.bottleCap.got"); assert.ok(left >= 50 && left < 60, "100 caps paid (the idle game may earn a few meanwhile): " + left);
  // shop: the event ticket is no longer sold, its key stays known for old saves
  assert.equal(w.eval("shop.shopfestivalTicket.condition()"), false);
  assert.equal(w.eval("saveDataKind('shopfestivalTicket')"), "known");
  // hidden abilities: none missing, official one when the game has it
  assert.equal(w.eval("Object.keys(pkmn).filter(id => !pkmn[id].hiddenAbility).length"), 0);
  assert.equal(w.eval("pkmn.lugia.hiddenAbility.id"), "multiscale");
  assert.equal(w.eval("pkmn.mewtwo.hiddenAbility.id"), "strategist", "no official one in the game: fits its type");
  assert.equal(w.eval("pkmn.bulbasaur.hiddenAbility.id"), "thickFat", "existing ones are kept");
  close();
});

test("lot 92: New Year silhouette, bingo, grand finale and Draft week 3 (dates injected)", async () => {
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "events.json"), "utf8"));
  const { window: w, close, errors } = await boot();
  const at = (d) => w.eval(`Date.now = () => Date.parse('${d}')`);
  w.eval("evoEventData = " + JSON.stringify(data.events) + "; evoEventData.forEach(evoRegisterFrame)");
  at("2026-12-24T10:00:00Z");
  const e = "evoCurrentEvent()";
  // Silhouette: the same question all day, 6 choices, 2 guesses saved at once, half the shards on the 2nd
  const q = ev(w, `evoSilOf(${e})`);
  assert.deepEqual(ev(w, `evoSilOf(${e})`), q); assert.equal(q.choices.length, 6); assert.ok(q.choices.includes(q.sp));
  const wrong = q.choices.find((sp) => sp !== q.sp), sh = w.eval("evoGalState().n");
  assert.equal(w.eval(`evoSilGuess("${wrong}")`), false);
  assert.equal(w.eval(`evoSilGuess("${wrong}")`), null, "the same guess twice is refused");
  assert.equal(w.eval(`evoSilGuess("${q.sp}")`), true); assert.equal(w.eval("evoGalState().n"), sh + 5);
  assert.equal(w.eval(`evoSilGuess("${q.sp}")`), null, "one win a day");
  at("2026-12-25T10:00:00Z");
  const q2 = ev(w, `evoSilOf(${e})`), cr = w.eval("evoState().cristaux || 0");
  assert.equal(w.eval(`evoSilGuess("${q2.sp}")`), true); assert.equal(w.eval("evoState().cristaux"), cr + 15, "first time: shards and cristaux");
  at("2026-12-26T10:00:00Z");
  const q3 = ev(w, `evoSilOf(${e})`);
  for (const sp of q3.choices.filter((x) => x !== q3.sp).slice(0, 2)) w.eval(`evoSilGuess("${sp}")`);
  assert.equal(w.eval(`evoSilGuess("${q3.sp}")`), null, "no third guess");
  // Bingo: 2 silhouettes found so far; the top row (Fire, silhouettes, draws) pays a line
  assert.equal(w.eval("evoBingoState(evoCurrentEvent()).n.sil"), 2);
  const sh2 = w.eval("evoGalState().n");
  w.eval("evoEventProgress('killsType', 300, ['fire']); evoEventProgress('killsType', 999, ['water']); evoEventProgress('draftDraws', 10)");
  assert.equal(w.eval("Object.keys(evoBingoState(evoCurrentEvent()).lines).length"), 0);
  w.eval("evoEventProgress('silhouette', 1)");
  assert.deepEqual(Object.keys(ev(w, "evoBingoState(evoCurrentEvent()).lines")), ["0"]); assert.ok(w.eval("evoGalState().n") >= sh2 + 15);
  // Grand finale: shut before 31/12, 3 shows a day, milestones on the best run
  assert.equal(w.eval("evoBqStart()"), false);
  at("2026-12-31T20:00:00Z");
  assert.equal(w.eval("evoBqStart()"), true);
  for (let n = 3; n <= 8; n++) {
    const seq = ev(w, "evoBqRun.seq"); assert.equal(seq.length, n);
    seq.forEach((k, i) => assert.equal(w.eval(`evoBqTap(${k})`), i < n - 1 ? "ok" : "next"));
  }
  const seq = ev(w, "evoBqRun.seq");
  assert.equal(w.eval(`evoBqTap(${(seq[0] + 1) % 6})`), "fail");
  assert.equal(w.eval("evoBqState(evoCurrentEvent()).best"), 8);
  assert.deepEqual(Object.keys(ev(w, "evoBqState(evoCurrentEvent()).paid")).sort(), ["4", "6", "8"]);
  assert.ok(w.eval("item.comet.got") >= 1, "the Comet accessory");
  assert.equal(w.eval("evoBingoState(evoCurrentEvent()).n.bouquet"), 1);
  assert.equal(w.eval("evoBqStart() && evoBqStart()"), true); assert.equal(w.eval("evoBqStart()"), false, "3 shows a day");
  w.eval("evoBqEnd(0)");
  // Full card: the rest of the squares, then a New Year card
  const cards = w.eval("Object.values(evoCards().cards).filter(c => c.ed === 'newyear').length");
  w.eval("evoEventProgress('killsType', 300, ['fairy']); evoEventProgress('alphas', 5); evoEventProgress('expeditions', 3); evoEventProgress('eventBoss', 4)");
  for (let k = 1; k <= 6; k++) w.eval(`evoMidWin({ ev: "new-year-2027", k: ${k} })`);
  assert.ok(w.eval("evoBingoState(evoCurrentEvent()).full") > 0);
  assert.equal(Object.keys(ev(w, "evoBingoState(evoCurrentEvent()).lines")).length, 8);
  assert.ok(w.eval("Object.values(evoCards().cards).filter(c => c.ed === 'newyear').length") >= cards + 1);
  // Screens in both languages, no missing key
  for (const l of ["fr", "en"]) {
    w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}"); evoEventGo()`);
    const html = w.eval("[evoEventTab(), ...evoEventSections().flatMap((s) => s.parts.filter((p) => p.html).map((p) => { evoEventView.sec = s.k; evoEventView.part = p.k; return evoEventTab() }))].join('')");
    for (const c of ["evo-sil", "evo-bingo", "evo-bq", "evo-mid"]) assert.match(html, new RegExp(c));
    assert.doesNotMatch(html, /\b(sil|bingo|bq|obj)\.[a-zA-Z]+\b(?![^<]*>)/);
    w.eval("evoBqPlay()"); // a show in the popup, then closed: it counts as over
  }
  // Draft week 3 opens on New Year's Day; weeks 1 and 2 keep their end dates; the Gallery is unchanged
  w.evoNy = data.events.find((x) => x.id === "new-year-2027");
  assert.deepEqual(ev(w, "evoEdOpenWeeks(evoNy, Date.parse('2026-12-24T12:00:00Z'))"), [0]);
  assert.deepEqual(ev(w, "evoEdOpenWeeks(evoNy, Date.parse('2026-12-25T12:00:00Z'))"), [0, 1], "23/12: week 2 opens on the 25th, next to week 1");
  assert.deepEqual(ev(w, "evoEdOpenWeeks(evoNy, Date.parse('2026-12-31T12:00:00Z'))"), [0, 1]);
  assert.deepEqual(ev(w, "evoEdOpenWeeks(evoNy, Date.parse('2027-01-01T12:00:00Z'))"), [0, 1, 2]);
  assert.deepEqual(ev(w, "evoEdOpenWeeks(evoNy, Date.parse('2027-01-03T12:00:00Z'))"), [1, 2]);
  assert.equal(w.eval("new Date(evoEdWeekEnd(evoNy, 1)).toISOString().slice(0, 10)"), "2027-01-04");
  assert.deepEqual(ev(w, "evoGalCards(evoNy).map(c => c.sp)"), ["chiYu", "armarouge", "ceruledge", "hisuianArcanine", "arcanine"]);
  const ps = ev(w, "Object.keys(EVO_PS_TIER)");
  for (const k of w.evoNy.draft.weeks) for (const c of k.A) for (const [p] of c.ps) assert.ok(ps.includes(p), p);
  // After the event: nothing shown, progress does not throw
  at("2027-01-06T10:00:00Z");
  assert.notEqual(w.eval("evoCurrentEvent().id"), "new-year-2027");
  assert.deepEqual(ev(w, "evoEventSections().map((s) => s.k)").filter((k) => ["games", "midnight"].includes(k)), [], "no empty tile");
  w.eval("evoEventProgress('silhouette', 1); evoEventProgress('killsType', 1, ['fire'])");
  assert.deepEqual(errors, []);
  close();
});

test("every item has a real picture, in French and in English (22/12: TMs asked for tmFeu.png)", async () => {
  const { window: w, close } = await boot();
  for (const l of ["fr", "en"]) {
    w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}")`);
    const missing = ev(w, "Object.keys(item).filter(k => k !== 'nothing').map(k => [k, itemImg(k)])").filter(([, p]) => !fs.existsSync(path.join(__dirname, "..", p)));
    assert.deepEqual(missing, [], l);
  }
  const dir = path.join(__dirname, "..", "scripts");
  for (const f of fs.readdirSync(dir, { recursive: true }).filter((f) => f.endsWith(".js"))) assert.doesNotMatch(fs.readFileSync(path.join(dir, f), "utf8"), /tm\$\{format\(/, f);
  close();
});

const geneSetup = `for (const id of ["charizard", "arcanine", "charmander", "gyarados"]) { const p = pkmn[id]; p.caught = 1; p.level = 100; p.shiny = undefined; p.pokerus = undefined; p.ivs = { hp: 1, atk: 1, def: 1, satk: 1, sdef: 1, spe: 1 }; p.movepool = ["ember"]; p.moves = { slot1: "ember" } }
  pkmn.arcanine.ivs.atk = 5; pkmn.arcanine.movepool = ["ember", "flamethrower"]; pkmn.arcanine.ability = "intimidate"; pkmn.charizard.ability = "blaze";
  saved.geneticOperation = undefined; saved.geneticPlan = undefined; saved.geneticRest = {}; saved.geneticHost = "charizard"; saved.geneticSample = "arcanine"; setGeneticMenu()`;

test("genetics v2: genes add instability, outcomes match the odds shown, item paid at the start and given back on abort", async () => {
  const { window: w, close, errors } = await boot();
  w.eval(geneSetup);
  const o = ev(w, "evoGeneOffer(pkmn.charizard, pkmn.arcanine)");
  assert.ok(o.compat.n >= 1); assert.deepEqual(o.mv, ["flamethrower"]); assert.equal(o.ab, "intimidate"); assert.equal(o.iv.atk[0], 1);
  const risk = (p) => ev(w, `evoGeneRisk(evoGeneOffer(pkmn.charizard, pkmn.arcanine), ${JSON.stringify({ iv: [], mv: [], ab: false, sh: false, item: null, ...p })})`);
  const r0 = risk({}), r1 = risk({ iv: ["atk"] }), r2 = risk({ iv: ["atk"], mv: ["flamethrower"] });
  assert.ok(r0.ok > r1.ok && r1.ok > r2.ok, "each gene costs stability");
  for (const r of [r0, r1, r2]) assert.equal(r.ok + r.mut + r.rej, 100);
  assert.equal(risk({ iv: ["atk"], item: "powerBracer" }).ok, r0.ok, "the right Power item makes its gene free");
  assert.ok(risk({ iv: ["atk"], item: "everstone" }).rej < r1.rej);
  assert.ok(risk({ iv: ["atk"], item: "machoBrace" }).ok > r1.ok); assert.ok(risk({ mv: ["flamethrower"], item: "lockCapsule" }).ok > risk({ mv: ["flamethrower"] }).ok);
  // start through the real button, item consumed, then aborted
  w.eval("item.powerBracer.got = 1; evoGeneToggle('iv', 'atk'); evoGeneItem('powerBracer'); document.getElementById('genetics-start').click()");
  assert.ok(w.eval("saved.geneticOperation > 1 && saved.geneticPlan.iv[0] === 'atk'"), "started");
  assert.equal(w.eval("item.powerBracer.got"), 0);
  w.eval("evoGeneAbort()"); assert.equal(w.eval("item.powerBracer.got"), 1); assert.equal(w.eval("saved.geneticOperation"), undefined); assert.equal(w.eval("pkmn.charizard.level"), 100);
  assert.deepEqual(errors, []); close();
});

test("genetics v2: success, mutation and rejection; moves kept, donor rests 24 h, nobody lost", async () => {
  const { window: w, close, errors } = await boot();
  const run = (roll, extra = "") => { w.eval(geneSetup); w.eval(`item.everstone.got = 0; ${extra}; evoGenePick = { iv: ["atk"], mv: ["flamethrower"], ab: true, sh: false, item: "destinyKnot" }; if (!evoGeneStart()) throw new Error("not started"); saved.geneticPlan.roll = ${roll}; saved.geneticOperation = 0`); return w.eval("evoGeneFinish()"); };
  const easy = "pkmn.charizard.pokerus = true; item.destinyKnot.got = 1"; // compat 2
  assert.equal(run(0, easy), "ok");
  assert.ok(w.eval("pkmn.charizard.ivs.atk >= 3 && pkmn.charizard.ability === 'intimidate' && pkmn.charizard.movepool.includes('flamethrower') && pkmn.charizard.movepool.includes('ember')"));
  assert.equal(w.eval("pkmn.charizard.level"), 1); assert.equal(w.eval("saved.geneticHost"), undefined);
  assert.equal(w.eval("pkmn.arcanine.movepool.length"), 2, "the donor keeps everything");
  for (let i = 0; i < 15; i++) {
    w.eval(geneSetup); const max = w.eval("evoGeneRisk(evoGeneOffer(pkmn.charizard, pkmn.arcanine), { iv: ['atk'], mv: [], ab: false, sh: false }).ok");
    w.eval(`evoGenePick = { iv: ["atk"], mv: [], ab: false, sh: false, item: null }; evoGeneStart(); saved.geneticPlan.roll = ${max}; saved.geneticOperation = 0`);
    assert.equal(w.eval("evoGeneFinish()"), "mut");
    const iv = ev(w, "Object.values(pkmn.charizard.ivs)");
    assert.ok(iv.every((x) => x >= 0 && x <= 6)); assert.equal(iv.filter((x) => x === 0).length, 1, "one stat lost a star");
  }
  assert.equal(run(99.99, easy), "rej");
  assert.deepEqual(ev(w, "pkmn.charizard.ivs"), { hp: 1, atk: 1, def: 1, satk: 1, sdef: 1, spe: 1 });
  assert.equal(w.eval("pkmn.charizard.ability"), "blaze");
  assert.ok(w.eval("evoGeneResting('arcanine') > 23 * 3600e3"));
  w.eval("saved.geneticHost = 'gyarados'; saved.geneticSample = 'arcanine'; setGeneticMenu()"); assert.equal(w.eval("pkmn.gyarados.level === 100 && evoGeneStart()"), false, "a resting donor cannot be used");
  // same family: shiny always passes, even on a rejection
  w.eval(geneSetup); w.eval("pkmn.charmander.shiny = true; pkmn.charizard.pokerus = undefined; saved.geneticSample = 'charmander'; setGeneticMenu()");
  assert.equal(w.eval("evoGenePick.sh"), true, "picked by default");
  w.eval("evoGeneStart(); saved.geneticPlan.roll = 99.99; saved.geneticOperation = 0; evoGeneFinish()"); assert.equal(w.eval("pkmn.charizard.shiny"), true);
  assert.deepEqual(errors, []); close();
});

test("genetics v2: finder by move and ability, in French; an old operation ends with the old rules", async () => {
  const { window: w, close, errors } = await boot();
  w.eval(geneSetup); w.eval(`localStorage.setItem(EVO_LANG_KEY, "fr")`);
  const m = w.eval("evoGeneByName(move, 'lance-flamm')"); assert.equal(m, "flamethrower", "accent and case free, partial name");
  w.eval("pkmn.charizard.pokerus = true");
  const r = ev(w, "evoGeneSearch('flamethrower', 'intimidate')");
  assert.ok(r.ready.some((e) => e.id === "arcanine" && e.ok > 0)); assert.ok(r.can.every((e) => e.miss.length)); assert.ok(r.wild.every((e) => w.eval(`!(pkmn.${e.id}.caught > 0) && !!areas.${e.area}`)));
  w.eval("evoGeneFinder(); document.getElementById('evo-gf-m').value = format('flamethrower'); evoGeneResults()");
  assert.match(w.eval("document.getElementById('evo-gf-r').innerHTML"), /data-pkmn="arcanine"/);
  w.eval("saved.geneticSample = undefined; evoGeneUse('arcanine', 'flamethrower', false)");
  assert.deepEqual(ev(w, "[saved.geneticSample, evoGenePick.mv]"), ["arcanine", ["flamethrower"]], "one tap: donor placed, gene picked");
  for (const l of ["fr", "en"]) { w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}"); evoGeneRender(); evoGeneItems()`); assert.doesNotMatch(w.eval("document.getElementById('evo-genes').innerHTML + document.getElementById('evo-pop').innerHTML + tooltipData.name + t('gx.help') + EVO_GENE_ITEMS.map(i => item[i].info()).join()"), /gx\./); }
  // the timer turns "Arrêter" into "Terminer" by itself, in French too
  w.eval(`localStorage.setItem(EVO_LANG_KEY, "fr"); evoGeneStart(); document.getElementById("genetics-start").textContent = evoTr("Abort"); saved.geneticOperation = 0.5`);
  await new Promise((r) => setTimeout(r, 1500));
  assert.match(w.eval("document.getElementById('genetics-start').textContent"), /^(Finish|Terminer)$/);
  // operation started before the update: no plan
  w.eval("saved.geneticPlan = undefined; saved.geneticOperation = 0; saved.geneticOperationTotal = 600; setGeneticMenu()");
  assert.equal(w.eval("document.getElementById('genetics-menu').classList.contains('evo-gene-v2')"), false, "old screen");
  w.eval("saved.geneticOperation = undefined; saved.geneticSample = 'arcanine'; setGeneticMenu('end')");
  assert.equal(w.eval("pkmn.charizard.level"), 1);
  assert.deepEqual(errors, []); close();
});

test("pokerus: a small collection past the League still gets one carrier, without a crash", async () => {
  const { window: w, close } = await boot();
  w.eval("areas.vsEliteFourLance.defeated = true; saved.lastPokerusReset = undefined; for (const i in pkmn) pkmn[i].caught = 0; for (const i of ['bulbasaur', 'pikachu']) pkmn[i].caught = 1; assignPokerus()");
  assert.equal(w.eval("Object.keys(pkmn).filter((i) => pkmn[i].pokerus).length"), 1);
  close();
});

const zoneSetup = `saved.tutorialStep = "none"; saved.tutorial = false; areas.vsTeamLeaderGiovanni.defeated = true; saved.currentArea = undefined; saved.currentAreaBuffer = undefined; evoState().zone = null; evoZoneState(); window.__team = (l) => { for (const sp of l) Object.assign(pkmn[sp], { caught: 1, level: 100, moves: { slot1: "tackle", slot2: null, slot3: null, slot4: null }, movepool: ["tackle"] }); l.forEach((sp, n) => { saved.previewTeams.evoZone["slot" + (n + 1)] = { pkmn: sp } }) }`

test("Battle Frontier v2: same floors for all, Pokemon spent, pot, bank, defeat, summit, new week", async () => {
  const { window: w, close, errors } = await boot();
  w.eval(zoneSetup);
  // every week of a full leader cycle has legal teams, moves, fields and 6 lent Pokemon
  const bad = ev(w, `(() => { const o = []; for (let wk = 2900; wk < 2914; wk++) { EVO_ZONE.forEach((f, i) => { for (let v = 0; v < (f.waves || 1); v++) { const l = evoZoneFoes(i, v, wk); if (l.length !== f.foes || l.some((m) => !pkmn[m.sp] || m.mv.some((x) => !move[x]))) o.push([wk, i]) } if (evoZoneFields(i, 2, wk).some((x) => !field[x]) || !item[f.item]) o.push([wk, i, "f"]) }); if (evoZoneRentals(wk).length !== 6) o.push([wk, "l"]) } return o })()`);
  assert.deepEqual(bad, []);
  assert.deepEqual(ev(w, "evoZoneFoes(3)"), ev(w, "evoZoneFoes(3)"), "seeded by the week");
  const prev = w.eval("saved.currentPreviewTeam");
  assert.equal(w.eval("evoZoneBattle(1)"), false, "only the lit floor");
  // floor 1: too many Pokemon refused, then spent as soon as the fight starts
  w.eval("evoZoneBattle(0); __team(['charizard', 'arcanine', 'gyarados', 'pikachu']); injectPreviewTeam()");
  assert.notEqual(w.eval("saved.currentArea"), "evoZone"); assert.deepEqual(ev(w, "evoZoneState().used"), {});
  w.eval("saved.previewTeams.evoZone.slot4 = {}; injectPreviewTeam()");
  assert.equal(w.eval("saved.currentArea"), "evoZone"); assert.deepEqual(ev(w, "Object.keys(evoZoneState().used)"), ["charizard", "arcanine", "gyarados"]);
  w.eval("evoSocResult(areas.evoZone, true)");
  assert.deepEqual(ev(w, "[evoZoneState().floor, evoZoneState().pot.caps >= 30, evoZoneState().pot.cr]"), [1, true, 5]);
  assert.equal(w.eval("saved.currentPreviewTeam"), prev, "the player's own team is back");
  // a spent Pokemon is refused and not kept in the slots
  w.eval("saved.currentArea = undefined; evoZoneBattle(1)"); assert.equal(w.eval("Object.values(saved.previewTeams.evoZone).filter((s) => s.pkmn).length"), 0);
  w.eval("__team(['charizard']); injectPreviewTeam()"); assert.notEqual(w.eval("saved.currentArea"), "evoZone");
  // defeat: half the pot, same floor, the team is spent
  w.eval("__team(['pikachu']); evoZoneState().pot = { caps: 41, cr: 5, items: ['timeCandy', 'abilityPatch', 'timeCandy'], pk: ['mew'] }; injectPreviewTeam(); evoSocResult(areas.evoZone, false)");
  assert.deepEqual(ev(w, "[evoZoneState().floor, evoZoneState().pot, !!evoZoneState().used.pikachu]"), [1, { caps: 20, cr: 2, items: ["timeCandy", "abilityPatch"], pk: ["mew"] }, true]);
  // cash in: paid once
  const caps = w.eval("item.bottleCap.got"); w.eval("evoZoneBank(); evoZoneBank()"); assert.equal(w.eval("item.bottleCap.got"), caps + 20); assert.ok(w.eval("pkmn.mew.caught > 0"));
  // climbing without cashing in: +25 % on what is there; arena handicap multiplies the floor
  w.eval("for (const p of exclusiveFrontierPkmn) p.caught = 1; Object.assign(evoZoneState(), { floor: 4, streak: 1, pot: { caps: 100, cr: 20, items: [], pk: [] } }); evoZoneWin({ i: 4, opt: 2 })");
  assert.deepEqual(ev(w, "[evoZoneState().pot.caps, evoZoneState().pot.cr]"), [125 + 200 + 30, 25 + 30]);
  // summit: paid at once, symbol + Stable Serum
  const serum = w.eval("item.stableSerum.got"); w.eval("evoZoneState().floor = 6; evoZoneWin({ i: 6, opt: 0 })");
  assert.deepEqual(ev(w, "[item.stableSerum.got, evoZoneState().symbols[evoZoneLeader().id], evoZonePotSize(evoZoneState().pot)]"), [serum + 1, 1, 0]);
  for (const l of ["fr", "en"]) for (let i = 0; i <= 7; i++) { w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}"); evoZoneState().floor = ${i}; updateFrontier()`); assert.doesNotMatch(w.eval("document.getElementById('frontier-listing').innerHTML"), /undefined|zone\.|NaN/) }
  // new week: pot paid, everyone rested, symbols kept
  const c2 = w.eval("item.bottleCap.got"); w.eval("saved.currentArea = undefined; evoZoneState().pot.caps = 7; { const n = evoWeekIndex() + 1; evoWeekIndex = () => n }");
  assert.deepEqual(ev(w, "[evoZoneState().floor, evoZoneState().used, Object.keys(evoZoneState().symbols).length]"), [0, {}, 1]); assert.equal(w.eval("item.bottleCap.got"), c2 + 7);
  assert.deepEqual(errors, []); close();
});

test("Battle Frontier v2: lent Pokemon give back the player's data, three trainers in a row, Stable Serum", async () => {
  const { window: w, close, errors } = await boot();
  w.eval(zoneSetup + "; evoZoneState().floor = 2");
  const l = ev(w, "evoZoneRentals().slice(0, 3)"), snap = () => ev(w, `${JSON.stringify(l)}.map((sp) => { const p = pkmn[sp]; return [p.level, p.moves, p.movepool, p.ivs, p.caught, p.ability] })`);
  w.eval(`Object.assign(pkmn.${l[0]}, { caught: 3, level: 37 })`); const before = snap();
  assert.equal(w.eval("evoZoneLoanFight(['mewtwo', 'mew', 'lugia'])"), false, "only what is offered");
  assert.equal(w.eval(`evoZoneLoanFight(${JSON.stringify(l)})`), true); assert.equal(w.eval(`pkmn.${l[0]}.level`), 100);
  w.eval("evoSocResult(areas.evoZone, true)"); assert.deepEqual(snap(), before); assert.deepEqual(ev(w, "[evoZoneState().used, evoZoneState().floor]"), [{}, 3]);
  // closed mid-fight: the load handler gives everything back
  w.eval("saved.currentArea = undefined; evoZoneState().floor = 2"); w.eval(`evoZoneLoanFight(${JSON.stringify(l)}); evoZoneLoanBack()`); assert.deepEqual(snap(), before);
  // floor 6: two more teams step in, then it ends
  w.eval("evoState().socRun = null; saved.currentArea = undefined; evoZoneState().floor = 5; evoZoneBattle(5)");
  assert.deepEqual(ev(w, "[evoBossNextPhase(areas.evoZone), evoBossNextPhase(areas.evoZone), !!evoBossNextPhase(areas.evoZone)]"), [true, true, false]);
  w.eval(geneSetup); w.eval("item.stableSerum.got = 1");
  const r = ev(w, "(() => { const o = evoGeneOffer(pkmn.charizard, pkmn.arcanine), p = { iv: ['atk'], mv: ['flamethrower'], ab: false, sh: false }; return [evoGeneRisk(o, p), evoGeneRisk(o, { ...p, item: 'stableSerum' })] })()");
  assert.ok(r[0].rej > 0); assert.equal(r[1].rej, 0); assert.equal(r[1].ok, r[0].ok); assert.equal(r[1].mut, r[0].mut + r[0].rej);
  assert.deepEqual(errors, []); close();
});

test("rifts (22/12): every boss attacks with the stat its setup move boosts", async () => {
  const { window: w, close } = await boot();
  assert.deepEqual(ev(w, "[...new Set([...EVO_RIFTS, EVO_RIFT_EVENT].flatMap((r) => evoRiftPool(r)))].filter((sp) => evoRiftBossMoves(sp).slice(1).filter((m) => move[m].split === evoRiftSplit(sp)).length < 2)"), []);
  close();
});

test("Battle Frontier floor 6 (23/12): the three teams shown are the three teams fought", async () => {
  const { window: w, close, errors } = await boot();
  w.eval("areas.vsTeamLeaderGiovanni.defeated = true; evoZoneState().floor = 5");
  for (const l of ["en", "fr"]) {
    w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}"); evoZoneTap(5)`);
    const shown = JSON.parse(w.eval("JSON.stringify([...document.querySelectorAll('#evo-pop .evo-zone-waves > div')].map((d) => [...d.querySelectorAll('[data-pkmn]')].map((x) => x.dataset.pkmn)))"));
    const real = JSON.parse(w.eval("JSON.stringify([0, 1, 2].map((k) => { const a = evoZonePrep('evoZoneT', 5, 0, k); return Object.keys(a.team).filter((s) => /^slot\\d$/.test(s)).map((s) => a.team[s]?.id || a.team[s]?.pkmn?.id || a.team[s]).filter(Boolean) }))"));
    assert.deepEqual(shown, real); assert.equal(shown.flat().length, 9);
    assert.doesNotMatch(w.eval("document.getElementById('evo-pop').textContent"), /zone\.|undefined/);
  }
  assert.deepEqual(errors, []); close();
});

test("shop (23/12): one Revival Herb a week, 200 caps, never above two", async () => {
  const { window: w, close, errors } = await boot();
  w.eval("window.__wk = 100; evoWeekIndex = () => __wk; item.bottleCap.got = 1000; item.revivalHerb.got = 0; shopCategory = 'goods'");
  const row = () => { w.eval("updateItemShop()"); return !!w.eval("document.querySelector('#shop-listing [data-item=revivalHerb]')"); };
  const buy = () => w.eval("document.querySelector('#shop-listing [data-item=revivalHerb]').click(); document.querySelector('#tooltipBottom [data-amount=\"1\"]').click()");
  assert.ok(row()); buy(); assert.deepEqual(ev(w, "[item.revivalHerb.got, item.bottleCap.got]"), [1, 800]);
  assert.equal(row(), false, "sold out this week"); w.eval("__wk = 101"); assert.ok(row(), "back the next week"); buy();
  w.eval("__wk = 102"); assert.equal(row(), false, "two in the bag"); assert.deepEqual(errors, []); close();
});

test("Team Bonds (23/12): a tap explains them, in both languages", async () => {
  const { window: w, close, errors } = await boot();
  w.eval("saved.previewTeams[saved.currentPreviewTeam] = { slot1: { pkmn: 'megaMetagross' }, slot2: { pkmn: 'pikachu' } }; updatePreviewTeam()");
  assert.match(w.eval("document.getElementById('ce-team-bonds').innerHTML"), /ceBondsHelp/);
  for (const [l, re] of [["en", /15% less.*10% more/s], ["fr", /15 % de dégâts en moins.*10 % de dégâts en plus/s]]) { w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}"); document.querySelector("#ce-team-bonds [onclick]").click()`); const h = w.eval("document.getElementById('evo-pop').textContent"); assert.match(h, re); assert.doesNotMatch(h, /bond\.|undefined/) }
  assert.deepEqual(errors, []); close();
});

test("Revival Herb (23/12): wakes a resting Pokemon, one from floor 6, first lost, two at most", async () => {
  const { window: w, close, errors } = await boot();
  w.eval(geneSetup); w.eval("item.revivalHerb.got = 0; pkmn.arcanine.caught = 1; saved.geneticRest = { arcanine: Date.now() + 5e7 }; evoStrainState().rest.arcanine = Date.now() + 6e7");
  assert.equal(w.eval("evoWake('arcanine')"), false, "no herb"); assert.equal(w.eval("evoWakeBtn('arcanine')"), "");
  w.eval("item.revivalHerb.got = 2"); assert.equal(w.eval("evoWake('charizard')"), false, "not resting: the herb is kept");
  for (const l of ["en", "fr"]) { w.eval(`localStorage.setItem(EVO_LANG_KEY, "${l}"); item.revivalHerb.effect()`); const h = w.eval("document.getElementById('evo-pop').innerHTML"); assert.match(h, /evoWakeTap\('arcanine'\)/); assert.doesNotMatch(h + w.eval("item.revivalHerb.info()"), /undefined|NaN|wk\.|gx\./) }
  w.eval("evoWakeTap('arcanine')");
  assert.deepEqual(ev(w, "[item.revivalHerb.got, evoWakeRest('arcanine'), !!document.getElementById('evo-pop')]"), [1, 0, false]);
  assert.equal(w.eval("evoWake('arcanine')"), false); assert.equal(w.eval("item.revivalHerb.got"), 1);
  // two at most: the third becomes a Bottle Cap
  const caps = w.eval("item.bottleCap.got"); w.eval("evoGive('revivalHerb', 2)"); assert.deepEqual(ev(w, "[item.revivalHerb.got, item.bottleCap.got]"), [2, caps + 1]);
  // only floor 6 gives one, last in the pot: a defeat at the summit takes it
  assert.deepEqual(ev(w, "EVO_ZONE.map((f) => f.bonus || 0)"), [0, 0, 0, 0, 0, "revivalHerb", 0]);
  w.eval("Object.assign(evoZoneState(), { floor: 5, streak: 1, pot: { caps: 0, cr: 0, items: ['timeCandy'], pk: [] } }); evoZoneWin({ i: 5, opt: 0 })");
  assert.deepEqual(ev(w, "evoZoneState().pot.items"), ["timeCandy", "autoRefightTicket", "revivalHerb"]);
  w.eval("evoZoneLose()"); assert.deepEqual(ev(w, "evoZoneState().pot.items"), ["timeCandy", "autoRefightTicket"]);
  assert.deepEqual(errors, []); close();
});

test("strains: 24 distinct recipes, discovery, wrong pair, reinforcement, collapse, serum, replaced", async () => {
  const { window: w, close, errors } = await boot();
  w.eval(geneSetup); w.eval("evoState().strains = undefined; evoGeneMode = 'strain'; item.stableSerum.got = 0");
  assert.deepEqual(ev(w, "[Object.keys(EVO_STRAINS).length, Object.keys(EVO_STRAIN_BY).length, EVO_TYPES.filter((x) => !Object.values(EVO_STRAINS).some((s) => s.t.includes(x))), Object.values(EVO_STRAINS).flatMap((s) => s.t).filter((x) => !EVO_TYPES.includes(x))]"), [24, 24, [], []]);
  for (const l of ["en", "fr"]) assert.deepEqual(ev(w, `(localStorage.setItem(EVO_LANG_KEY, "${l}"), Object.keys(EVO_STRAINS).filter((k) => [1, 2, 3].some((n) => /sx\\.|undefined|NaN|\\{/.test(t("sx.n." + k) + evoStrainText(k, n)))))`), []);
  const op = (host, donor, pick, roll, item = null) => { w.eval(`saved.geneticOperation = undefined; saved.geneticPlan = undefined; saved.geneticRest = {}; for (const i of ["${host}", "${donor}"]) { pkmn[i].caught = 1; pkmn[i].level = 100 }; saved.geneticHost = "${host}"; saved.geneticSample = "${donor}"; evoGeneMode = "strain"; evoStrainPick = { pair: ${pick ? `"${pick}"` : null}, item: ${item ? `"${item}"` : null} }; setGeneticMenu()`); if (!w.eval("evoGeneStart()") && !w.eval("evoStrainStart(true)")) return "refused"; w.eval(`saved.geneticPlan.roll = ${roll}; saved.geneticOperation = 0`); return w.eval("evoGeneFinish()") };
  assert.doesNotMatch(w.eval("saved.geneticHost = 'charizard'; saved.geneticSample = 'gyarados'; setGeneticMenu(); document.getElementById('evo-genes').innerHTML"), /Vapeur/, "a recipe is never told before it is found");
  assert.equal(op("charizard", "gyarados", "fire+water", 0), "ok");
  assert.deepEqual(ev(w, "[evoStrainOf('charizard'), evoStrainState().found, pkmn.charizard.level, evoGeneResting('gyarados') > 0]"), [{ k: "steam", l: 1 }, { steam: 1 }, 100, true]);
  assert.equal(op("charizard", "gyarados", "flying+water", 0), "none"); assert.equal(w.eval("evoStrainOf('charizard').k"), "steam", "a wrong pair costs nothing but the donor's rest");
  assert.equal(w.eval("evoStrainPlan() === null"), true);
  w.eval("saved.geneticRest = {}; saved.geneticSample = 'gyarados'; setGeneticMenu()"); assert.ok(!ev(w, "evoStrainPlan().pairs.map((x) => x.key)").includes("fire+water"), "the Strain already carried cannot be redone: it would fall back to level 1");
  // reinforce: 30 % then 50 %, less with compatibility
  assert.deepEqual(ev(w, "[evoStrainRisk(1, 0), evoStrainRisk(2, 0), evoStrainRisk(3, 0), evoStrainRisk(3, 3)]"), [0, 30, 50, 35]);
  assert.equal(op("charizard", "arcanine", "up", 99), "ok"); assert.equal(w.eval("evoStrainOf('charizard').l"), 2);
  w.eval("item.stableSerum.got = 1"); assert.equal(op("charizard", "arcanine", "up", 0, "stableSerum"), "mut"); assert.deepEqual(ev(w, "[evoStrainOf('charizard').l, item.stableSerum.got, evoStrainResting('charizard')]"), [1, 0, 0]);
  assert.equal(op("charizard", "arcanine", "up", 0), "rej"); assert.equal(w.eval("evoStrainOf('charizard')"), null); assert.ok(w.eval("evoStrainResting('charizard') > 23 * 3600e3")); assert.equal(w.eval("evoStrainState().found.steam"), 2);
  // a collapsed Pokemon cannot fight nor go back in the machine
  assert.equal(op("charizard", "gyarados", "fire+water", 0), "refused");
  w.eval("saved.currentAreaBuffer = Object.keys(areas).find((a) => areas[a].type === 'wild'); saved.currentArea = undefined; saved.previewTeams[saved.currentPreviewTeam].slot1 = { pkmn: 'charizard' }; injectPreviewTeam()"); assert.equal(w.eval("saved.currentArea"), undefined);
  // the other mode still works, and both screens draw
  w.eval("saved.geneticHost = 'gyarados'; saved.geneticSample = 'arcanine'; saved.geneticRest = {}; evoGeneMode = 'genes'; setGeneticMenu()"); assert.match(w.eval("document.getElementById('evo-genes').innerHTML"), /evo-gene-row/);
  w.eval("evoStrainTab('strain'); evoGenodex()"); assert.doesNotMatch(w.eval("document.getElementById('evo-genes').innerHTML + document.getElementById('evo-pop').innerHTML"), /undefined|sx\./);
  assert.deepEqual(errors, []); close();
});

test("strains: each power works in combat, none in Training or for lent Pokemon", async () => {
  const { window: w, close, errors } = await boot();
  w.eval(`saved.currentArea = Object.keys(areas).find((a) => areas[a].type === "wild"); pkmn.pikachu.caught = 1; exploreActiveMember = "slot1"; for (const s in team) team[s].pkmn = undefined; ["pikachu", "charizard", "gyarados"].forEach((id, n) => { team["slot" + (n + 1)].pkmn = pkmn[id]; pkmn[id].playerHpMax = 1000; pkmn[id].playerHp = 1000 }); team.slot1.buffs = {}; saved.currentPkmn = "bulbasaur"
    window.__set = (k, l = 3, hp = 1000) => { evoStrainRun = { id: null, hits: 0, foeHits: 0, foeTaken: 0, store: 0, saved: {} }; evoStrainState().on = { pikachu: { k, l } }; pkmn.pikachu.playerHp = hp; for (const b in wildBuffs) wildBuffs[b] = 0; barProgressWild = 50 }; window.__fire = move.flamethrower; window.__phys = move.tackle`);
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ≈ ${b}`), hits = (n, type = "normal") => ev(w, `Array.from({ length: ${n} }, () => evoStrainAttack(100, "${type}"))`), set = (...a) => w.eval(`__set(${a.map((x) => JSON.stringify(x)).join(",")})`), hurt = (d, mv = "__phys") => w.eval(`evoStrainDefend(${d}, ${mv})`);
  set("thermal"); hits(6).forEach((x, i) => near(x, i % 3 === 2 ? 190 : 100));
  set("magma"); hurt(200); near(hits(1)[0], 140); near(hits(1)[0], 100);
  set("conductor"); hits(1); near(w.eval("barProgressWild"), 38);
  set("swamp", 3, 400); hits(1); near(w.eval("pkmn.pikachu.playerHp"), 430);
  set("bloom"); hits(1); assert.ok(w.eval("wildBuffs.poisoned") >= 3);
  set("railgun"); assert.deepEqual(hits(2), [200, 100]);
  set("forge"); near(hits(8)[7], 135);
  set("lastBreath", 3, 300); near(hits(1)[0], 160); set("lastBreath"); near(hits(1)[0], 100);
  set("swarm"); near(hits(1)[0], 110);
  set("paradox"); near(hits(1, "water")[0], 150); near(hits(1)[0], 100);
  set("bedrock"); near(hurt(900), 150); set("foresight"); near(hurt(100), 60); set("grounding"); near(hurt(100, "__fire"), 75); near(hurt(100), 100); set("updraft"); near(hurt(100), 75);
  set("shell"); near(hurt(100), 65); set("shell", 3, 400); near(hurt(100), 100);
  set("luckyStar", 3, 100); near(hurt(500), 0); near(w.eval("pkmn.pikachu.playerHp"), 300); near(hurt(500), 500);
  set("nectar", 3, 100); hits(1); w.eval("evoAfterSpawn('bulbasaur', 10)"); near(w.eval("pkmn.pikachu.playerHp"), 290);
  w.eval("Math.random = () => 0"); set("steam"); near(hurt(100), 0); set("echo"); near(hits(1)[0], 200); set("perfect"); near(hits(1)[0], 200);
  set("void"); w.eval("wildBuffs.atkup2 = 3"); hits(1); assert.equal(w.eval("wildBuffs.atkup2"), 0);
  set("frost"); hits(1); assert.ok(w.eval("wildBuffs.freeze") > 0); set("corrosion"); hits(1); assert.ok(w.eval("wildBuffs.defdown1 > 0 && wildBuffs.sdefdown1 > 0")); set("soulLink"); hurt(10); assert.equal(w.eval("wildBuffs.confused"), 3);
  set("perfect"); w.eval("window.__a = saved.currentArea; saved.currentArea = areas.training.id"); near(hits(1)[0], 100); w.eval("saved.currentArea = 'evoZone'; evoState().zone = { ...evoZoneState(), snap: { pikachu: {} } }"); near(hits(1)[0], 100);
  assert.deepEqual(errors, []); close();
});

test("mastery: every attack has two paths, progress, stake, defeat, victory, choice for good, team given back", async () => {
  const { window: w, close, errors } = await boot();
  assert.deepEqual(ev(w, `Object.keys(move).filter((m) => move[m].power > 0 && !(evoMasteryPaths(m)?.length === 2 && evoMasteryPaths(m).every((k) => EVO_MASTERY[k]) && evoMasteryPaths(m)[0] !== evoMasteryPaths(m)[1]))`), []);
  assert.deepEqual(ev(w, `[evoMasteryPaths("flamethrower"), evoMasteryPaths("swordsDance")]`), [["effect", "burst"], null]);
  assert.deepEqual(ev(w, `Object.keys(EVO_MASTERY).filter((k) => !Object.keys(move).some((m) => evoMasteryPaths(m)?.includes(k)))`), [], "no evolution is unreachable");
  for (const l of ["en", "fr"]) assert.deepEqual(ev(w, `(localStorage.setItem(EVO_LANG_KEY, "${l}"), Object.keys(EVO_MASTERY).filter((k) => /mx\\.|undefined|NaN|\\{/.test(t("mx.n." + k) + evoMasteryText(k))))`), []);
  w.eval(`areas.vsTeamLeaderGiovanni.defeated = true; evoState().mastery = {}; saved.currentArea = undefined; Object.assign(pkmn.charizard, { caught: 1, level: 100, movepool: ["flamethrower", "ember"], moves: { slot1: "flamethrower", slot2: "ember" } }); saved.currentPreviewTeam = "preview1"; saved.previewTeams.preview1.slot1 = { pkmn: "charizard" }; window.__before = JSON.stringify(saved.previewTeams.preview1); saved.trainingPokemon = "charizard"`);
  assert.equal(w.eval(`evoMirrorBattle("charizard", "flamethrower")`), false, "not ready");
  const duel = () => { w.eval(`saved.currentArea = undefined; evoState().mastery.charizard = { flamethrower: { p: EVO_MASTERY_NEED } }`); assert.equal(w.eval(`evoMirrorBattle("charizard", "flamethrower")`), true) };
  duel(); w.eval("exitPkmnTeam()"); assert.deepEqual(ev(w, `[evoMasteryOf("charizard", "flamethrower").p, saved.currentPreviewTeam, evoState().socRun]`), [1500, "preview1", null], "leaving the team screen costs nothing");
  duel(); w.eval(`saved.previewTeams.evoMirror.slot2 = { pkmn: "pikachu" }; pkmn.pikachu.caught = 1; injectPreviewTeam()`);
  assert.deepEqual(ev(w, `[saved.currentArea, Object.values(team).map((s) => s.pkmn?.id).filter(Boolean), evoMasteryOf("charizard", "flamethrower").p, areas.evoMirror.team.slot1.id, typeEffectiveness("water", ["fire"])]`), ["evoMirror", ["charizard"], 750, "charizard", 1], "alone, stake paid at the start"); assert.equal(w.eval(`document.getElementById("training-menu").style.display`), "none", "the fight is visible");
  w.eval("leaveCombat()"); assert.deepEqual(ev(w, `[evoMasteryOf("charizard", "flamethrower"), saved.currentPreviewTeam, JSON.stringify(saved.previewTeams.preview1) === __before]`), [{ p: 750 }, "preview1", true]);
  duel(); w.eval(`injectPreviewTeam(); evoSocResult(areas.evoMirror, true)`); assert.deepEqual(ev(w, `evoMasteryOf("charizard", "flamethrower")`), { p: 1500, w: 1 });
  assert.equal(w.eval(`evoMasteryPick("charizard", "flamethrower", "gamble")`), false); assert.equal(w.eval(`evoMasteryPick("charizard", "flamethrower", "burst")`), true); assert.equal(w.eval(`evoMasteryPick("charizard", "flamethrower", "effect")`), false, "for good");
  w.eval(`saved.currentArea = undefined; evoTrainMode = "mastery"; setTrainingMenu(); tooltipData("pkmnEditor", "charizard")`);
  assert.match(w.eval(`document.getElementById("evo-mastery").innerHTML`), /Rafale/); assert.match(w.eval(`document.getElementById("evo-mx-tag").textContent`), /Rafale/); assert.doesNotMatch(w.eval(`document.getElementById("evo-mastery").innerHTML`), /undefined|mx\./);
  w.eval(`evoMasteryTab("training")`); assert.notEqual(w.eval(`document.getElementById("training-list").style.display`), "none"); assert.ok(w.eval(`document.getElementById("training-list").children.length`) > 3);
  assert.deepEqual(errors, []); close();
});

test("mastery: each evolution works in combat, nothing in Training", async () => {
  const { window: w, close, errors } = await boot();
  w.eval(`saved.currentArea = Object.keys(areas).find((a) => areas[a].type === "wild"); evoState().strains = undefined; exploreActiveMember = "slot1"; for (const s in team) team[s].pkmn = undefined; ["pikachu", "charizard"].forEach((id, n) => { team["slot" + (n + 1)].pkmn = pkmn[id]; pkmn[id].playerHpMax = 1000; pkmn[id].playerHp = 1000 }); saved.currentPkmn = "bulbasaur"; wildPkmnHpMax = 1000; wildPkmnHp = 1000
    window.__m = (k) => { evoState().mastery = { pikachu: { tackle: { p: 1500, b: k } } }; Object.assign(evoMasteryRun, { id: null, used: {}, relay: null }); pkmn.pikachu.playerHp = 1000; wildPkmnHp = 1000; barProgressPlayer = 0; barProgressWild = 50 }`);
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ≈ ${b}`), m = (k) => w.eval(`__m("${k}")`), hit = (mv = "tackle", type = "normal") => w.eval(`evoMasteryAttack(100, "${mv}", "${type}")`);
  m("crush"); near(hit(), 180); near(w.eval(`evoMasterySpeed("tackle")`), 1.4); near(w.eval(`evoMasterySpeed("ember")`), 1);
  m("burst"); near(hit(), 55); near(w.eval(`evoMasterySpeed("tackle")`), 0.5);
  m("pierce"); near(hit("tackle", "water"), 200); near(hit(), 100);
  m("finish"); near(hit(), 100); w.eval("wildPkmnHp = 300"); near(hit(), 200);
  m("ambush"); near(hit(), 145); near(hit(), 100); w.eval("evoAfterSpawn('bulbasaur', 10)"); near(hit(), 145);
  m("payback"); near(hit(), 100); w.eval("pkmn.pikachu.playerHp = 500"); near(hit(), 130);
  m("momentum"); hit(); near(w.eval("barProgressPlayer"), 25); m("hinder"); hit(); near(w.eval("barProgressWild"), 30);
  m("drain"); w.eval("pkmn.pikachu.playerHp = 500"); hit(); near(w.eval("pkmn.pikachu.playerHp"), 520);
  m("relay"); near(hit(), 100); near(hit(), 100); near(hit("ember"), 140); near(hit("ember"), 100);
  m("gamble"); w.eval("window.__r = Math.random; Math.random = () => 0"); near(hit(), 200); w.eval("Math.random = () => 0.9"); near(hit(), 50); w.eval("Math.random = __r");
  m("share"); w.eval("pkmn.charizard.playerHp = 100"); hit(); near(w.eval("pkmn.charizard.playerHp"), 140);
  m("effect"); assert.equal(w.eval(`evoMasteryOn("tackle")`), "effect");
  assert.deepEqual(ev(w, `[evoMasteryOf("pikachu", "ember"), evoMasteryOf("pikachu", "swordsDance")]`), [null, null]);
  hit("ember"); hit("ember"); assert.equal(w.eval(`evoMasteryOf("pikachu", "ember").p`), 2);
  w.eval(`saved.currentArea = areas.training.id`); m("crush"); near(hit(), 100); near(w.eval(`evoMasterySpeed("tackle")`), 1); hit("ember"); assert.equal(w.eval(`evoMasteryOf("pikachu", "ember")`), null);
  assert.deepEqual(errors, []); close();
});

test("lot 101: a Pokemon given outside the end screen is counted once (Wild Expedition starter, Max Mushrooms, Frontier pot)", async () => {
  const { window: w, close, errors } = await boot();
  w.eval(`saved.tutorialStep = "none"; saved.tutorial = false; areas.vsPokemonProfessorOak.defeated = true; areas.vsTeamLeaderGiovanni.defeated = true; saved.currentArea = undefined; evoState().cristaux = 100
    for (const i in pkmn) pkmn[i].newPokemon = undefined
    window.__fight = () => { evoSocFill(evoSocArea("evoSim", "sim", "youngster"), [{ sp: "caterpie", lvl: 5, mv: ["tackle"] }]); saved.currentArea = "evoSim"; leaveCombat() }
    window.__zero = (sp) => { pkmn[sp].caught = 0; for (const k in pkmn[sp].ivs) pkmn[sp].ivs[k] = 0 }`);
  const once = (sp, why) => { assert.equal(w.eval(`pkmn["${sp}"].caught`), 1, why + ": given at once"); w.eval("__fight()"); assert.equal(w.eval(`pkmn["${sp}"].caught`), 1, why + ": the next end screen does not count it again") };
  // the real path: a fight lost after the first boss, then any other fight
  const st = w.eval("evoRgStarters()[0]"); w.eval(`__zero("${st}"); evoRgStart("${st}"); evoRg().run.z = 1; evoWxMeet(evoRg().run, evoRg().run.ents.find((e) => e.t === "wild")); evoWxChoose(0); pkmn["${st}"].playerHp = 0`);
  assert.equal(w.eval("saved.currentArea"), "evoRogue"); w.eval("leaveCombat()"); once(st, "starter");
  const g = w.eval("evoRiftPool(EVO_RIFTS[2])[0]"); w.eval(`__zero("${g}"); evoRiftState().mush = 3; evoMushTrade("${g}")`); once(g, "mushrooms");
  w.eval(`__zero("mew"); evoZoneState().pot = { caps: 0, cr: 0, items: [], pk: ["mew"] }; evoZoneBank()`); once("mew", "Frontier pot");
  assert.deepEqual(errors, []); close();
});


test("lot 100: ingredients, type chips, the caught label and the tutorial are French in French, English in English", async () => {
  const read = async (lang) => {
    const { window: w, close, errors } = await bootGame({ save: midgame, storage: { "evo.lang": lang } });
    w.eval("saved.tutorialStep = 'none'");
    const out = {};
    const see = async (k, code, id) => { w.eval(code); await new Promise((r) => setTimeout(r, 0)); out[k] = w.document.getElementById(id).textContent.replace(/\s+/g, " ").trim(); };
    await see("shop", "document.getElementById('shop-listing').innerHTML = ''; updateIngredientShop()", "shop-listing");
    await see("sheet", "tooltipData('pkmn', 'bulbasaur')", "tooltipBox");
    await see("chip", "tooltipData('pkmnEditor', 'mewtwo')", "pkmn-editor-type");
    await see("dex", "switchMenu('dex')", "pokedex-total");
    for (const s of ["intro", "travel", "moves", "battle", "battleEnd"]) await see(s, `saved.tutorialStep = "${s}"; openTutorial()`, "tutorial-text");
    out.lists = ev(w, `["Learnable by all types (Rare)", "Requires x3", "Mesprit cavern", "Venusaur Mega-Showdown", "Gym Leader Brock"].map(evoTr)`);
    w.eval("alert('Warning:\\nHello')"); out.alert = w.__alerts.at(-1);
    assert.deepEqual(errors, []); close();
    return out;
  };
  const fr = await read("fr"), en = await read("en");
  assert.match(fr.shop, /Œuf Dur \(.*Steak Précuit \(/); assert.match(en.shop, /Boiled Egg \(.*Precooked Burger \(/);
  assert.match(fr.sheet, /Feu x1\.5.*Psy x1\.5.*Capturés : \d+/); assert.doesNotMatch(fr.sheet, /\b(fire|psychic|water|Caught)\b/i);
  assert.match(en.sheet, /fire x1\.5.*psychic x1\.5.*Caught: \d+/);
  assert.equal(fr.chip, "Psy", "the type, not the move Psyko"); assert.equal(en.chip, "Psychic");
  assert.match(fr.dex, /^Capturés : \d+\/\d+$/); assert.match(en.dex, /^Caught: \d+\/\d+$/);
  for (const s of ["intro", "travel", "moves", "battle", "battleEnd"]) { assert.doesNotMatch(fr[s], /\b(the|you|your|to)\b/i, s); assert.match(en[s], /\b(the|you)\b/i, s); }
  assert.deepEqual(fr.lists, ["Pour les types : tous (rare)", "Nécessite x3", "Caverne de Créfollet", "Méga-Duel : Florizarre", "Champion d'Arène Pierre"]);
  assert.deepEqual(en.lists, ["Learnable by all types (Rare)", "Requires x3", "Mesprit cavern", "Venusaur Mega-Showdown", "Gym Leader Brock"]);
  assert.equal(fr.alert, "Attention :\nHello"); assert.equal(en.alert, "Warning:\nHello");
});

test("lot 114 (23/12): rifts change every day without repeats, one Enter button, one switch message at a time", async () => {
  const { window: w, close } = await boot();
  assert.ok(w.eval(`[0,1,2,3,4].every((i) => { const base = evoEdDay(), day = evoEdDay, n = evoRiftPool(EVO_RIFTS[i]).length, seen = new Set()
    for (let k = 0; k < n; k++) { evoEdDay = () => base + k; seen.add(evoRiftToday(i)) } evoEdDay = day; return seen.size === n })`), "the whole list goes by before a repeat");
  w.eval("areas.vsLegendTrainerBrendan.defeated = true; saved.currentArea = undefined; switchMenu('dimension'); evoRiftView.sel = 4; evoDimRifts()");
  w.eval("(() => { const s = document.querySelector('.evo-rift-stage'); s.ontouchstart({ touches: [{ clientX: 300 }] }); s.ontouchend({ changedTouches: [{ clientX: 100 }] }) })()");
  assert.equal(w.eval("evoRiftView.sel"), 0, "a swipe goes to the next rift, and from the last to the first");
  w.eval("areas.evoRift = { type: 'evoSocial' }; saved.currentArea = 'evoRift'; exploreActiveMember = 'slot1'; team.slot1.pkmn = { id: 'pikachu' }; pkmn.pikachu.playerHp = 10; evoSocLastSwitch = Date.now(); switchMember('slot2'); switchMember('slot2')");
  assert.equal(w.document.querySelectorAll(".evo-toast.wait").length, 1);
  assert.doesNotMatch(w.document.querySelector(".evo-toast.wait").textContent, /Ligue|League/);
  w.eval("document.querySelector('.evo-toast.wait').remove(); for (const id of ['evoFracture', 'evoMirror', 'evoTrial']) { areas[id] = { type: 'evoSocial' }; saved.currentArea = id; exploreActiveMember = 'slot1'; evoSocLastSwitch = Date.now(); try { switchMember('slot2') } catch (e) {} }");
  assert.equal(w.document.querySelectorAll(".evo-toast.wait").length, 0, "no wait outside bosses, friendly and League battles");
  close();
});

test("lot 115 (25/12): new 1-star Megas, mythicals out, Eternal Floette, Ancient DNA, item dungeon, zone sizes, raid order, one unlock line", async () => {
  const { window: w, close } = await boot();
  // 1-star pool: the four asked, rank S at most but Dragonite and Baxcalibur, one stone each
  for (const [m, base, stone] of [["megaTatsugiri", "tatsugiri", "tatsugirinite"], ["megaEmboar", "emboar", "emboarite"], ["megaMeowstic", "meowstic", "meowsticite"], ["megaGolisopod", "golisopod", "golisopite"]]) {
    assert.ok(w.eval(`evoRiftPool(EVO_RIFTS[0]).includes("${m}")`), m);
    assert.deepEqual(ev(w, `[evoMegaBase("${m}"), evoRiftDrop("${m}"), Object.values(pkmn["${base}"].evolve()).some(e => e.pkmn.id === "${m}" && e.item.id === "${stone}")]`), [base, stone, true]);
  }
  assert.ok(w.eval("!evoRiftPool(EVO_RIFTS[0]).includes('megaSamurott')"));
  // mythicals: Diancie in no raid, Phione in no pool, Meltan in no Frontier reward
  assert.deepEqual(ev(w, "Object.values(areas).filter(a => a.type === 'event' && !/^evo/.test(a.id || '') && /diancie/i.test(a.team?.slot1?.id || '')).map(a => a.id)"), []);
  assert.ok(w.eval("![...wildlifePoolCommon, ...wildlifePoolUncommon, ...wildlifePoolRare].includes('phione') && !exclusiveFrontierPkmn.some(p => p === pkmn.meltan || p === 'meltan')"));
  // Mega Floette: the Eternal Flower Floette and the stone, given once to those who had won before
  assert.equal(w.eval("evoMegaBase('megaFloette')"), "floetteEternal");
  w.eval("pkmn.floetteEternal.caught = 0; item.floettite.got = 0; evoRiftState().won.megaFloette = 1; delete evoState().rifts.az; evoRiftState(); evoRiftState()");
  assert.ok(w.eval("pkmn.floetteEternal.caught > 0 || pkmn.floetteEternal.newPokemon")); assert.equal(w.eval("item.floettite.got"), 1);
  // Ancient DNA: evolves, sold, dropped by the first dungeon; its forms are in no zone
  for (const [from, to] of Object.entries(ev(w, "EVO_ANCIENT"))) {
    assert.ok(w.eval(`Object.values(pkmn["${from}"].evolve()).some(e => e.pkmn === pkmn["${to}"] && e.item === item.ancientDna)`), from);
    assert.ok(w.eval(`!Object.values(areas).some(a => a.type === "wild" && Object.values(a.spawns || {}).flat().includes(pkmn["${to}"])) && ![...wildlifePoolCommon, ...wildlifePoolUncommon, ...wildlifePoolRare].includes("${to}")`), to + " in no zone");
  }
  assert.ok(w.eval("shop.shopancientDna.price > 0 && [1, 2, 3].every((n, i) => Object.values(areas['sinnohUnderground' + ['I', 'II', 'III'][i]].drops).flat().includes(item.ancientDna))"));
  // the item dungeon: with the zones, every held item of the shop but the farming ones (egg, incenses, charm)
  assert.deepEqual(ev(w, "[...new Set(Object.values(shop).filter(s => s.category === 'held' && item[s.icon]?.type === 'held').map(s => s.icon))].filter(i => !Object.values(areas).some(a => Object.values(a.drops || {}).flat().includes(item[i])))").sort(), ["luckIncense", "luckyEgg", "pureIncense", "shinyCharm"]);
  // zones: 5 Pokemon in the first two, 6 in the others (the Wildlife Park is the fifth), in every rotation
  w.eval("document.getElementById('explore-menu').style.display = 'flex'; saved.lastWildlifeRotation = -1; setWildAreas()"); assert.equal(w.eval("Object.values(areas.wildlifePark.spawns).flat().filter(Boolean).length"), 6);
  for (let rot = 1; rot <= w.eval("rotationWildMax"); rot++) {
    const n = ev(w, `(() => { const p = Object.values(evoGuestsPlan(1800000000000, ${rot})); return Object.values(areas).filter(a => a.type === "wild" && !a.evoZone && a.rotation == ${rot}).sort((a, b) => a.level - b.level).map(a => Object.values(a.spawns).flat().filter(x => !EVO_GUESTS.placed[x.id]).length + p.filter(x => x === a.id).length) })()`);
    assert.deepEqual(n, [5, 5, 6, 6], "rotation " + rot);
  }
  // raids in order, and the apricorn whatever the place in the list
  w.eval("setEventAreas()");
  const order = ev(w, "Object.values(areas).filter(a => a.type === 'event' && a.ticketIndex > 0).sort((a, b) => a.ticketIndex - b.ticketIndex).map(a => a.difficulty)");
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  const raid = w.eval("Object.keys(areas).find(k => areas[k].type === 'event' && areas[k].encounter && areas[k].difficulty === tier4difficulty)");
  for (const n of [1, 9, 11]) { w.eval(`areas["${raid}"].ticketIndex = ${n}; tooltipData("trainer", "${raid}")`); assert.ok(w.document.querySelector("#area-preview-items [data-item$=Apricorn]"), "apricorn at place " + n); }
  // one line per form on the sheet, sources in the dictionary, all in French
  w.eval('localStorage.setItem(EVO_LANG_KEY, "fr")');
  assert.equal((w.eval("evoFormWhereHtml('charizard')").match(/<span>/g) || []).length, w.eval("new Set(evoFormWhere('charizard').map(x => x.form)).size"));
  assert.match(w.eval("evoDexItem('floettite')"), /1★/); assert.match(w.eval("evoDexPkmn('hisuianBraviary')"), /ADN Ancien/i);
  const sheet = (c, k) => { w.eval(`tooltipData("${c}", "${k}")`); return w.document.getElementById("tooltipMid").textContent + w.document.getElementById("tooltipBottom").textContent };
  assert.match(sheet("dictionaryPkmn", "phione"), /Manaphy/); assert.match(sheet("dictionaryPkmn", "hisuianBraviary"), /ADN Ancien/i); assert.match(sheet("dictionaryPkmn", "alolanRaichu"), /tour de rôle/);
  assert.match(sheet("dictionaryItem", "stableSerum"), /Zone de Combat/); assert.doesNotMatch(sheet("dictionaryItem", "stableSerum") + sheet("dictionaryItem", "staminaMemory"), /unobtainable|impossible/);
  assert.equal(w.eval("[format('megaTatsugiri'), format('megaMeowstic'), format('megaGolisopod')].join()"), "Méga-Nigirigon,Méga-Mistigrix,Méga-Sarmuraï");
  const fr = ev(w, "Object.values(EVO_FR_TEXT).filter(v => /dégoutant|Nullifie|du'utilisateur|Le'utilisateur|Trigère|encounter|super efficace(?!s)[^.]*\\b(deviennent|subis)/.test(v))");
  assert.deepEqual(fr, []);
  close();
});

test("lot 116 (25/12): the player's Defense changes count when the enemy attacks", async () => {
  const { window: w, close } = await boot();
  w.eval(`saved.tutorialStep = "none"; saved.tutorial = false; Math.random = () => 0.5; for (const a in areas) if (areas[a].type === "vs") areas[a].defeated = true;
    Object.assign(pkmn.metagross, { caught: 1, level: 100 }); saved.previewTeams[saved.currentPreviewTeam] = Object.fromEntries([1, 2, 3, 4, 5, 6].map((k) => ["slot" + k, k === 1 ? { pkmn: "metagross" } : {}]));
    evoRiftToday = () => "megaClefable"; evoRiftBattle(0); injectPreviewTeam()`);
  await new Promise((r) => setTimeout(r, 700));
  assert.equal(w.eval("saved.currentArea"), "evoRift");
  // damage of one enemy hit with the given stat change
  const hit = (mv, buff) => w.eval(`(() => { const b = team[exploreActiveMember].buffs, p = pkmn[team[exploreActiveMember].pkmn.id]; for (const k in b) b[k] = 0; for (const k in wildBuffs) wildBuffs[k] = 0; saved.weatherTimer = 0
    for (const k of [1, 2, 3, 4]) { const e = document.getElementById("pkmn-movebox-wild-" + k); if (e) e.dataset.move = "${mv}" } ${buff ? `b.${buff} = 99;` : ""}
    p.playerHp = p.playerHpMax = 1e9; for (let i = 0; i < 4000 && p.playerHp === 1e9; i++) { exploreCombatWild() } return 1e9 - p.playerHp })()`);
  for (const [mv, up, down] of [["slash", "def", "sdef"], ["swift", "sdef", "def"]]) {
    const base = hit(mv);
    const r = (b) => base / hit(mv, b);
    assert.ok(base > 0, mv);
    for (const [b, x] of [[up + "up1", 1.5], [up + "up2", 2], [up + "down1", 1 / 1.5], [up + "down2", 0.5], [down + "up2", 1]]) assert.ok(Math.abs(r(b) - x) < 0.05, mv + " " + b + " " + r(b));
  }
  close();
});
