// ---- Pokechill Evo: Mega Stones of the Legends Z-A Megas (proposal 3, 15/12) ----
// The game has these Megas but no stone for them. Each stone is defined like the game's own (item.barbaracite):
// it evolves the base Pokemon and boosts the Mega's damage when held. Icons: the game's Barbaracite recoloured
// to the Mega's type (tools/za-stones.py). Loaded before i18n.js so their text is translated like the others.
// The ★★ rift then gives the stone and the base form, like any Mega (rifts.js, evoMegaStone).
const EVO_ZA_STONES = { clefablite: "Clefable", victreebelite: "Victreebel", starminite: "Starmie", meganiumite: "Meganium", feraligite: "Feraligatr",
  skarmorite: "Skarmory", froslassite: "Froslass", emboarite: "Emboar", excadrite: "Excadrill", eelektrossite: "Eelektross",
  chandelurite: "Chandelure", chesnaughtite: "Chesnaught", delphoxite: "Delphox", greninjite: "Greninja", malamarite: "Malamar",
  dragalgite: "Dragalge", drampanite: "Drampa", chimechite: "Chimecho", staraptite: "Staraptor", golurkite: "Golurk",
  meowsticite: "Meowstic", crabominite: "Crabominable", golisopite: "Golisopod", scovillainite: "Scovillain", glimmoranite: "Glimmora",
  // 22/12 (tester): the ★ Megas still without a stone, and the ★★★★ Megas (their rift drops their stone)
  scolipite: "Scolipede", scraftinite: "Scrafty", latiasite: "Latias", latiosite: "Latios", heatranite: "Heatran",
  // 25/12 (tester): Mega Floette comes from the Eternal Flower Floette only
  floettite: "Floette", tatsugirinite: "Tatsugiri" }
for (const id in EVO_ZA_STONES) {
  const name = EVO_ZA_STONES[id], base = id === "floettite" ? "floetteEternal" : name[0].toLowerCase() + name.slice(1), mega = "mega" + name
  if (item[id] || !pkmn[base] || !pkmn[mega] || pkmn[base].evolve) continue // never override the game
  item[id] = {
    id, got: 0, newItem: 0, evo: true,
    info: function () { return `Use: Evolve a certain Pokemon<br>When held: Increases the damage dealt by ${format(this.heldBonusPkmn())} by x${this.heldBonusPower().toFixed(2)}` },
    heldBonusPower: function () { return 1.15 + (0.1 * returnItemLevel(this.id)) },
    heldBonusPkmn: function () { return pkmn[mega].id },
  }
  pkmn[base].evolve = function () { return { 1: { pkmn: pkmn[mega], item: item[id] } } }
  if (typeof EVO_FR_NAMES === "object" && EVO_FR_NAMES.pkmn[base]) EVO_FR_NAMES.item[id] = `Méga-Gemme ${EVO_FR_NAMES.pkmn[name[0].toLowerCase() + name.slice(1)]}`
}
