saved.firstTimePlaying = true //esta flag se tiene que quitar cuando seleccione el pkmn, es lo que hace que no puedas guardar


// ---- Community Edition: save safety layer ----
// Two version numbers exist on purpose:
//  - saved.version (script.js updateGameVersion): GAMEPLAY migrations, unchanged convention.
//  - data.__meta.format (here): STORAGE layout of localStorage "gameData".
//    format 1 = original Pokechill <= 5.0 (no __meta), format 2 = CE (adds __meta).
// Format 2 stays loadable by the original game: it ignores unknown top-level keys.
const SAVE_KEY = "gameData"
const SAVE_FORMAT = 2
const SAVE_BACKUP_KEY = "gameData_backup"          // raw snapshot before a risky operation
const SAVE_BACKUP_INFO_KEY = "gameData_backup_info" // {reason, at}
const SAVE_CORRUPT_KEY = "gameData_corrupt"        // unreadable save kept aside, never deleted by the game

// Each entry upgrades data from format N to N+1. Never delete player data in a migration.
const saveFormatMigrations = {
  1: (data) => data, // 1 -> 2: layout unchanged, __meta is written by migrateSaveData
}

let saveBlocked = false           // true when the stored save must not be overwritten (newer format)
let preservedSaveEntries = {}     // top-level entries this build does not know; written back untouched
let saveErrorShown = false

// ---- three games on one device (19/12) ----
// The game being played always stays in SAVE_KEY (old saves, export, import and the original game are unchanged).
// The other games are parked whole, with their own backup, under "<key>_slot<n>".
const SAVE_SLOTS = 3
const SAVE_SLOT_KEY = "gameData_slot" // number of the game being played
const SAVE_SLOT_PARTS = [SAVE_KEY, SAVE_BACKUP_KEY, SAVE_BACKUP_INFO_KEY, SAVE_CORRUPT_KEY]
const saveSlotPart = (key, n) => `${key}_slot${n}`
function currentSaveSlot() { const n = Number(localStorage.getItem(SAVE_SLOT_KEY)); return n >= 1 && n <= SAVE_SLOTS ? n : 1 }
const loadedSaveSlot = currentSaveSlot() // a tab left open on another game must never write over this one

// Parks the current game and puts game n in its place. All or nothing: on a full storage everything is put back.
function switchSaveSlot(n) {
  const from = currentSaveSlot()
  if (from !== loadedSaveSlot || n === from || !(n >= 1 && n <= SAVE_SLOTS)) return false
  saveGame()
  const keys = SAVE_SLOT_PARTS.flatMap((k) => [k, saveSlotPart(k, from), saveSlotPart(k, n)]).concat(SAVE_SLOT_KEY)
  const before = keys.map((k) => [k, localStorage.getItem(k)])
  const put = (k, v) => (v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v))
  const old = Object.fromEntries(before)
  try {
    for (const k of SAVE_SLOT_PARTS) put(saveSlotPart(k, from), old[k])
    for (const k of SAVE_SLOT_PARTS) put(k, old[saveSlotPart(k, n)])
    localStorage.setItem(SAVE_SLOT_KEY, String(n))
  } catch (err) {
    console.error("Pokechill: could not switch game", err)
    for (const [k] of before) localStorage.removeItem(k) // frees the room first, so the originals always fit back
    for (const [k, v] of before) put(k, v)
    return false
  }
  for (const k of SAVE_SLOT_PARTS) localStorage.removeItem(saveSlotPart(k, n))
  saveBlocked = true // the page reloads on the other game
  window.location.reload()
  return true
}

// Another tab switched game: this one follows instead of playing on unsaved.
window.addEventListener("storage", (e) => {
  if (e.key !== SAVE_SLOT_KEY || currentSaveSlot() === loadedSaveSlot) return
  saveBlocked = true
  window.location.reload()
})

function saveDataKind(key) {
  if (key === "saved" || key === "team" || key === "__meta") return "core"
  if (pkmn[key] || item[key] || shop[key] || areas[key]) return "known"
  return "unknown"
}

// Returns {ok, errors[], warnings[]} — errors block a load/import, warnings need confirmation.
function validateSaveData(data) {
  const errors = [], warnings = []
  const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v)
  if (!isObj(data)) return { ok: false, errors: ["The file is not a Pokechill save (expected a JSON object)."], warnings }
  if (!isObj(data.saved)) errors.push(`Missing or invalid "saved" section.`)
  if (data.team !== undefined && !isObj(data.team)) errors.push(`Invalid "team" section.`)
  const format = data.__meta?.format ?? 1
  if (typeof format !== "number" || format > SAVE_FORMAT) errors.push(`This save was made by a newer version of the game (save format ${format}, this game reads up to ${SAVE_FORMAT}).`)

  let caught = 0, badPkmn = 0, unknown = 0
  for (const key in data) {
    if (pkmn[key]) {
      const p = data[key]
      if (!isObj(p) || (p.moves !== undefined && !isObj(p.moves)) || (p.movepool !== undefined && !Array.isArray(p.movepool)) || (p.ivs !== undefined && !isObj(p.ivs))) badPkmn++
      else if (p.caught > 0) caught++
    } else if (saveDataKind(key) === "unknown") unknown++
  }
  if (badPkmn > 0) errors.push(`${badPkmn} Pokémon entries are malformed.`)
  if (errors.length === 0 && caught === 0) warnings.push("This save contains no caught Pokémon.")
  if (unknown > 0) warnings.push(`${unknown} entries are unknown to this version; they will be kept untouched.`)
  return { ok: errors.length === 0, errors, warnings }
}

function migrateSaveData(data) {
  let format = data.__meta?.format ?? 1
  while (format < SAVE_FORMAT) {
    data = saveFormatMigrations[format](data)
    format++
  }
  data.__meta = Object.assign({}, data.__meta, { format: SAVE_FORMAT })
  return data
}

// Keeps one snapshot of the current stored save. Never throws: a full storage must not block the game.
function backupSave(reason) {
  const raw = localStorage.getItem(SAVE_KEY)
  if (!raw) return false
  try {
    localStorage.setItem(SAVE_BACKUP_KEY, raw)
    localStorage.setItem(SAVE_BACKUP_INFO_KEY, JSON.stringify({ reason, at: Date.now() }))
    return true
  } catch (err) {
    console.warn("Pokechill: could not write save backup", err)
    return false
  }
}

function restoreBackup() {
  const raw = localStorage.getItem(SAVE_BACKUP_KEY)
  if (!raw) { alert("No backup save found."); return }
  let info = {}
  try { info = JSON.parse(localStorage.getItem(SAVE_BACKUP_INFO_KEY)) || {} } catch {}
  const when = info.at ? new Date(info.at).toLocaleString() : "unknown date"
  if (!confirm(`Restore the backup save from ${when} (${info.reason || "backup"})?\nYour current save will become the new backup.`)) return
  const current = localStorage.getItem(SAVE_KEY)
  localStorage.setItem(SAVE_KEY, raw)
  if (current) {
    localStorage.setItem(SAVE_BACKUP_KEY, current)
    localStorage.setItem(SAVE_BACKUP_INFO_KEY, JSON.stringify({ reason: "replaced by restore", at: Date.now() }))
  }
  saveBlocked = true // the page reloads; do not let an autosave overwrite the restored data
  window.location.reload()
}


function saveGame() {
  if (saved.firstTimePlaying == true) return //scary!
  if (saveBlocked || currentSaveSlot() !== loadedSaveSlot) return
  let data = {};

  // Entries unknown to this build (e.g. from a newer version) are written back as they were.
  Object.assign(data, preservedSaveEntries)

  // Variable suelta
  data.saved = saved;
  data.team = team;

  // Items
  for (const i in item) {
    data[i] = {};
    data[i].got = item[i].got;
    data[i].newItem = item[i].newItem;
  }


  // Shop
  for (const i in shop) {
    data[i] = {};
    data[i].stock = shop[i].stock;
  }

  // Areas
  for (const i in areas) {
    data[i] = {};
    data[i].defeated = areas[i].defeated;
    data[i].hpPercentage = areas[i].hpPercentage;
    if (areas[i].type=="event" && areas[i].encounter) data[i].ticketIndex = areas[i].ticketIndex;

    if (areas[i].type=="frontier") data[i].level = areas[i].level;
    if (areas[i].type=="frontier") data[i].team = areas[i].team;
    if (areas[i].type=="frontier") data[i].difficulty = areas[i].difficulty;
    if (areas[i].type=="frontier") data[i].tier = areas[i].tier;
    if (areas[i].type=="frontier") data[i].reward = areas[i].reward;
    if (areas[i].type=="frontier") data[i].itemReward = areas[i].itemReward;
    if (areas[i].type=="frontier") data[i].background = areas[i].background;
    if (areas[i].type=="frontier") data[i].fieldEffect = areas[i].fieldEffect;
    if (areas[i].id=="training") data[i].tier = areas[i].tier;
    if (areas[i].id=="training") data[i].currentTraining = areas[i].currentTraining;
    if (areas[i].id=="wildlifePark") data[i].spawns = areas[i].spawns;
    if (areas[i].id=="wildlifePark") data[i].icon = areas[i].icon;
    if (areas[i].id==areas.frontierBattleFactory.id) data[i].icon = areas[i].icon;
    if (areas[i].type=="dimension") data[i].spawns = areas[i].spawns;

  }

  // Pokémon
  for (const i in pkmn) {
    if (!data[i]) data[i] = {};
    data[i].caught = pkmn[i].caught;
    data[i].movepool = pkmn[i].movepool;
    data[i].level = pkmn[i].level;
    data[i].moves = pkmn[i].moves;
    data[i].newMoves = pkmn[i].newMoves; // was saved as "newmoves" (always undefined) before CE
    data[i].ivs = pkmn[i].ivs;
    data[i].exp = pkmn[i].exp;
    data[i].newEvolution = pkmn[i].newEvolution;
    data[i].ability = pkmn[i].ability;
    data[i].shiny = pkmn[i].shiny;
    data[i].shinyDisabled = pkmn[i].shinyDisabled;
    data[i].hiddenAbilityUnlocked = pkmn[i].hiddenAbilityUnlocked;
    data[i].tag = pkmn[i].tag;
    data[i].ribbons = pkmn[i].ribbons;
    data[i].pokerus = pkmn[i].pokerus;
    data[i].recordSpiraling = pkmn[i].recordSpiraling;
    data[i].movepoolMemory = pkmn[i].movepoolMemory;
    data[i].nuzlocked = pkmn[i].nuzlocked;
    data[i].nickname = pkmn[i].nickname;
    data[i].decor = pkmn[i].decor;
    data[i].decorOwned = pkmn[i].decorOwned;
    data[i].starsign = pkmn[i].starsign;
    data[i].starsignList = pkmn[i].starsignList;
    data[i].nature = pkmn[i].nature;
    data[i].tagList = pkmn[i].tagList;

  }

  data.__meta = { format: SAVE_FORMAT, gameVersion: saved.version, edition: "CE", savedAt: Date.now() }

  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch (err) {
    // Previously this threw silently inside setInterval and progress was lost without notice.
    console.error("Pokechill: save failed", err)
    if (!saveErrorShown) {
      saveErrorShown = true
      alert("Pokechill could not save your progress (browser storage is full or disabled).\nUse Settings > Export Data to keep a copy of your save.")
    }
  }
}

// ---- CARGAR ----
function loadGame() {
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) {
    return;
  }

  let data
  try {
    data = JSON.parse(raw);
  } catch (err) {
    // Keep the unreadable save aside instead of letting a new game overwrite it.
    let kept = false
    try { localStorage.setItem(SAVE_CORRUPT_KEY, raw); kept = true } catch {}
    if (kept) localStorage.removeItem(SAVE_KEY)
    else saveBlocked = true // could not copy it aside: leave it in place and do not overwrite it
    alert(`Your save could not be read (${err.message}).\nIt was not deleted${kept ? ` (copy kept in this browser under "${SAVE_CORRUPT_KEY}")` : ""}. If you have an exported save, use Settings > Import Data or Restore Backup.`)
    return
  }

  const check = validateSaveData(data)
  if (!check.ok) {
    saveBlocked = true // never overwrite a save we could not understand
    alert("Your save could not be loaded:\n- " + check.errors.join("\n- ") + "\nNothing was changed or deleted. Progress will not be saved until this is resolved.")
    return
  }

  if ((data.__meta?.format ?? 1) < SAVE_FORMAT) {
    backupSave(`before upgrade to save format ${SAVE_FORMAT}`)
    data = migrateSaveData(data)
  }

  preservedSaveEntries = {}
  for (const key in data) if (saveDataKind(key) === "unknown") preservedSaveEntries[key] = data[key]

  if (data.saved !== undefined) saved = data.saved;
  if (data.team !== undefined) team = data.team;

  for (const i in item) {
    if (data[i]) {
      item[i].got = data[i].got;
      item[i].newItem = data[i].newItem;
    }
  }


  for (const i in shop) {
    if (data[i]) {
      shop[i].stock = data[i].stock;
    }
  }

  for (const i in areas) {
    if (data[i]) {
    areas[i].defeated = data[i].defeated;
    if (areas[i].type=="event" && areas[i].encounter) areas[i].ticketIndex = data[i].ticketIndex;
    if (data[i].hpPercentage!==undefined) areas[i].hpPercentage = data[i].hpPercentage;

    if (areas[i].type=="frontier") areas[i].level = data[i].level;
    if (areas[i].type=="frontier") areas[i].team = data[i].team;
    if (areas[i].type=="frontier") areas[i].difficulty = data[i].difficulty;
    if (areas[i].type=="frontier") areas[i].tier = data[i].tier;
    if (areas[i].type=="frontier") areas[i].reward = data[i].reward;
    if (areas[i].type=="frontier") areas[i].itemReward = data[i].itemReward;
    if (areas[i].type=="frontier") areas[i].background = data[i].background;
    if (areas[i].type=="frontier") areas[i].fieldEffect = data[i].fieldEffect;
    if (areas[i].id=="training") areas[i].tier = data[i].tier;
    if (areas[i].id=="training") areas[i].currentTraining = data[i].currentTraining;
    if (areas[i].id=="wildlifePark") areas[i].spawns = data[i].spawns;
    if (areas[i].id=="wildlifePark") areas[i].icon = data[i].icon;
    if (areas[i].id==areas.frontierBattleFactory.id) areas[i].icon = data[i].icon;
    if (areas[i].type=="dimension") areas[i].spawns = data[i].spawns;

  }
  }

  for (const i in pkmn) {
    if (data[i]) {
      pkmn[i].caught = data[i].caught;
      pkmn[i].movepool = data[i].movepool;
      pkmn[i].level = data[i].level;
      pkmn[i].moves = data[i].moves;
      if (Array.isArray(data[i].newMoves)) pkmn[i].newMoves = data[i].newMoves;
      pkmn[i].ivs = data[i].ivs;
      pkmn[i].exp = data[i].exp;
      pkmn[i].newEvolution = data[i].newEvolution;
      pkmn[i].ability = data[i].ability;
      pkmn[i].shiny = data[i].shiny;
      pkmn[i].shinyDisabled = data[i].shinyDisabled;
      pkmn[i].hiddenAbilityUnlocked = data[i].hiddenAbilityUnlocked;
      pkmn[i].tag = data[i].tag;
      pkmn[i].ribbons = data[i].ribbons;
      pkmn[i].pokerus = data[i].pokerus;
      pkmn[i].recordSpiraling = data[i].recordSpiraling;
      pkmn[i].movepoolMemory = data[i].movepoolMemory;
      pkmn[i].nuzlocked = data[i].nuzlocked;
      pkmn[i].nickname = data[i].nickname;
      pkmn[i].decor = data[i].decor;
      pkmn[i].decorOwned = data[i].decorOwned;
      pkmn[i].starsign = data[i].starsign;
      pkmn[i].starsignList = data[i].starsignList;
      pkmn[i].nature = data[i].nature;
      pkmn[i].tagList = data[i].tagList;
    }
  }

}


function exportData() {
  const raw = localStorage.getItem("gameData");
  if (!raw) return;

  const blob = new Blob([raw], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = `Pokechill-${new Date().toISOString().split("T")[0]}.json`;
  a.click();

  URL.revokeObjectURL(url);
}

function importData() {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".json";

  input.onchange = () => {
    const file = input.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => importSaveText(String(reader.result));

    reader.readAsText(file);
  };

  input.click();
}







function exportToText() {
  const raw = localStorage.getItem("gameData");
  if (!raw) {
    console.log("No save data found");
    return null;
  }
  
  return raw;
}

function loadFromText() {
  const input = document.getElementById("text-data-raw");
  if (!input) {
    alert("Element with id 'text-data-raw' not found");
    return;
  }

  const jsonData = input.value.trim();
  if (!jsonData) {
    alert("No data found in the input");
    return;
  }

  importSaveText(jsonData);
}

// Shared by file import and text import: parse, validate, back up the current save, then replace it.
// Returns true when the save was replaced (the page then reloads).
function importSaveText(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch (err) {
    alert("This is not a valid save file (JSON error: " + err.message + ").\nYour current save was not changed.")
    return false
  }
  const check = validateSaveData(data)
  if (!check.ok) {
    alert("This save cannot be imported:\n- " + check.errors.join("\n- ") + "\nYour current save was not changed.")
    return false
  }
  if (check.warnings.length && !confirm("Warning:\n- " + check.warnings.join("\n- ") + "\n\nImport anyway? Your current save will be kept as a backup.")) return false

  backupSave("before import")
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data))
  } catch (err) {
    alert("Import failed: browser storage is full (" + err.message + ").\nYour current save was not changed.")
    return false
  }
  saveBlocked = true // reload without an autosave overwriting the imported data
  window.location.reload()
  return true
}

// paste from clipboard using the API
async function pasteFromClipboard() {
  const input = document.getElementById("text-data-raw");
  if (!input) {
    alert("Element with id 'text-data-raw' not found");
    return;
  }

  try {
    const text = await navigator.clipboard.readText();
    input.value = text;
    alert("Data pasted successfully!");
  } catch (err) {
    alert("Could not paste from clipboard. Please paste manually or grant clipboard permissions.");
  }
}

function textData() {
  saveGame();
  document.getElementById("tooltipTop").style.display = `none`;
  document.getElementById("tooltipTitle").style.display = `none`;

  const savedData = exportToText();

  if (savedData) {
    document.getElementById("tooltipMid").innerHTML = `
      This is your savefile code<br>You can copy or paste savefile codes here to export or import saves<br>
      <textarea id="text-data-raw" rows="10" style="width:95%; resize:vertical; font-family:monospace; font-size:0.9rem;"></textarea>
    `;
    
    document.getElementById("text-data-raw").value = savedData;

    document.getElementById("tooltipBottom").innerHTML = `
      <div style="display:flex;width:100%; align-items:center;justify-content:center; flex-wrap:wrap;">
        <div onClick='navigator.clipboard.writeText(document.getElementById("text-data-raw").value); alert("Data copied to the Clipboard!");' 
             style="cursor:pointer; font-size:2rem; width:33%; padding:10px;" id="prevent-tooltip-exit">
          Copy
        </div>
        <div onClick='pasteFromClipboard()' 
             style="cursor:pointer; font-size:2rem; width:33%; padding:10px;" id="prevent-tooltip-exit">
          Paste
        </div>
        <div onClick='loadFromText()' 
             style="cursor:pointer; font-size:2rem; width:33%; padding:10px;" id="prevent-tooltip-exit">
          Load
        </div>
      </div>
    `;
  } else {
    document.getElementById("tooltipMid").innerHTML = `
      You can copy or paste savefile codes here to export or import saves<br>
      <textarea id="text-data-raw" rows="10" style="width:95%; resize:vertical; font-family:monospace; font-size:0.9rem;"></textarea>
    `;

    document.getElementById("tooltipBottom").innerHTML = `
      <div style="display:flex;width:100%; align-items:center;justify-content:center;">
        <div onClick='pasteFromClipboard()' 
             style="cursor:pointer; font-size:2rem; width:50%; padding:10px;" id="prevent-tooltip-exit">
          Paste
        </div>
        <div onClick='loadFromText()' 
             style="cursor:pointer; font-size:2rem; width:50%; padding:10px;" id="prevent-tooltip-exit">
          Load
        </div>
      </div>
    `;
  }

  openTooltip();
}





setInterval(saveGame, 1 * 60 * 1000); 

document.addEventListener("keydown", (ev) => {
  if (ev.key.toLowerCase() === "s") {
    saveGame();
  }
});

// Saving when the tab is closed/hidden keeps up to one minute of progress that the
// autosave interval would otherwise lose.
window.addEventListener("pagehide", () => saveGame());

function clearData() {
  // Keep the deleted save as a backup so an accidental reset can be undone (Settings > Restore Backup).
  const raw = localStorage.getItem(SAVE_KEY);
  // Only the game being played is wiped: the other games parked on this device stay.
  const parked = Object.entries(localStorage).filter(([k]) => /_slot/.test(k));
  localStorage.clear();
  for (const [k, v] of parked) localStorage.setItem(k, v);
  if (raw) {
    try {
      localStorage.setItem(SAVE_BACKUP_KEY, raw);
      localStorage.setItem(SAVE_BACKUP_INFO_KEY, JSON.stringify({ reason: "before data reset", at: Date.now() }));
    } catch {}
  }
  saveBlocked = true;
  window.location.reload();
}