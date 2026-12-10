// Meta analysis from the real game data and the real combat formulas (explore.js).
// Prints JSON used by docs/META_V6.md. Usage: node tools/meta-analysis.js
const { bootGame } = require("./harness");

(async () => {
  const { window: w, close } = await bootGame();
  const out = w.eval(`(() => {
    const STAT = ["hp","atk","def","satk","sdef","spe"];
    const finals = Object.keys(pkmn).filter(id => {
      const p = pkmn[id];
      if (p.hidden) return false;
      let evo; try { evo = p.evolve ? p.evolve() : null } catch (e) {}
      // fully evolved = no level/item evolution except Mega/forms
      return !evo || Object.values(evo).every(e => e.item && /ite$|ite[XYZ]?$|Crystal|Orb/.test(e.item?.id || ""));
    });
    // Moves a species can ever learn (same rule as learnPkmnMove)
    const learnable = id => Object.keys(move).filter(m => move[m].moveset && (move[m].moveset.includes("all") || pkmn[id].type.some(t => move[m].moveset.includes(t))));
    // Offensive score: best damaging STAB move at level 100, 6 IVs, vs a neutral 3-star target, per second.
    const dmg = (pw, stars) => (pw + Math.max(0, stars * 30 * Math.pow(1.1, 6) - 90)) * 11;
    const rows = finals.map(id => {
      const p = pkmn[id], b = p.bst;
      const moves = learnable(id).map(m => move[m]).filter(m => m.power > 0);
      let best = 0, bestMove = null;
      for (const m of moves) {
        const stars = m.split === "physical" ? b.atk : b.satk;
        const stab = p.type.includes(m.type) ? 1.5 : 1;  // STAB is checked below
        const per = dmg(m.power * (m.multihit ? (m.multihit[0] + m.multihit[1]) / 2 : 1), stars) * stab / ((m.timer || 2000) * Math.pow(0.9, b.spe));
        if (per > best) { best = per; bestMove = m.id }
      }
      const bulk = 100 + b.hp * 30 * Math.pow(1.15, 6) + b.def * 15 * Math.pow(1.15, 6) + b.sdef * 15 * Math.pow(1.15, 6);
      return { id, type: p.type.join("/"), stars: STAT.map(s => b[s]).join(""), sum: STAT.reduce((a, s) => a + b[s], 0),
        division: returnPkmnDivision(p), off: Math.round(best * 1000), bulk: Math.round(bulk), bestMove,
        ha: p.hiddenAbility?.id, sig: p.signature?.id, learnable: moves.length };
    });
    const stab = Object.keys(move).filter(m => move[m].power > 0);
    // Is STAB really applied? look for the multiplier in the engine
    const stabInEngine = /type\\.includes\\(nextMove\\.type\\)|stab/i.test(exploreCombatPlayer.toString());
    // Division distribution
    const div = {}; rows.forEach(r => div[r.division] = (div[r.division] || 0) + 1);
    // Abilities: how many species can roll each (via ability.type) and how many have it as HA
    const abil = Object.keys(ability).map(a => ({ id: a, rarity: ability[a].rarity, types: (ability[a].type || []).join("/"),
      asHA: Object.keys(pkmn).filter(p => pkmn[p].hiddenAbility?.id === a).length }));
    // Moves nobody can learn / moves everyone can learn
    const learnCount = {}; for (const m of Object.keys(move)) learnCount[m] = 0;
    for (const id of finals) for (const m of learnable(id)) learnCount[m]++;
    const typeCount = {}; rows.forEach(r => r.type.split("/").forEach(t => typeCount[t] = (typeCount[t] || 0) + 1));
    const moveTypePower = {}; for (const m of stab) { const t = move[m].type; (moveTypePower[t] = moveTypePower[t] || []).push(move[m].power) }
    const mtp = {}; for (const t in moveTypePower) { const a = moveTypePower[t].sort((x,y)=>y-x); mtp[t] = { n: a.length, top3: a.slice(0,3) } }
    rows.sort((a, b) => b.off - a.off);
    return { finals: rows.length, stabInEngine, divisions: div, typeCount, moveTypePower: mtp,
      topOffense: rows.slice(0, 25), bottomOffense: rows.slice(-25),
      topBulk: [...rows].sort((a,b)=>b.bulk-a.bulk).slice(0,15).map(r=>r.id+" "+r.stars),
      noSignatureShare: rows.filter(r => !r.sig).length,
      unlearnedMoves: Object.keys(learnCount).filter(m => learnCount[m] === 0 && move[m].moveset),
      abilitiesNeverHA: abil.filter(a => a.asHA === 0).map(a => a.id),
      abilityRarity: abil.reduce((o, a) => (o[a.rarity] = (o[a.rarity] || 0) + 1, o), {}),
      starsHistogram: rows.reduce((o, r) => (o[r.sum] = (o[r.sum] || 0) + 1, o), {}) };
  })()`);
  console.log(JSON.stringify(out, null, 1));
  close(); process.exit(0);
})();
