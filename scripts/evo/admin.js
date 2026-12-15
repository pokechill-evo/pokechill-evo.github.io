// ---- Pokechill Evo: admin code (decision of 11/12) ----
// Settings > Code. The right code unlocks every Evo access and grants a large stock of resources, after a backup
// of the save (Settings > Restore a backup undoes it). Only the code's hash is in this public source.
// Saves are local, so this gives nothing a player could not already edit; it exists for testing and demos.
const EVO_ADMIN_HASH = 1389157623
const EVO_ADMIN_GIFT = { caps: 10000, cristaux: 100000, frags: 400, candies: 999 }
const evoAdminNorm = (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "")
function evoAdminCheck(code) { return evoHash(evoAdminNorm(code)) === EVO_ADMIN_HASH }
function evoAdminGrant() {
  const g = EVO_ADMIN_GIFT, s = evoState(), c = evoCards()
  evoGive("bottleCap", g.caps)
  evoEd(); s.cristaux += g.cristaux
  for (const id in pkmn) if (pkmn[id].caught > 0) c.frags[id] = (c.frags[id] || 0) + g.frags
  if (item.rareCandy) item.rareCandy.got += g.candies
  s.admin = (s.admin || 0) + 1 // also unlocks Expeditions (scripts/ce/expeditions.js)
}
function evoAdminPrompt() {
  const code = prompt(t("admin.prompt"))
  if (code === null || !code.trim()) return
  if (!evoAdminCheck(code)) return alert(t("admin.bad"))
  if (!confirm(t("admin.confirm"))) return
  try { saveGame() } catch (e) {}
  backupSave("admin code")
  evoAdminGrant()
  saveGame()
  alert(t("admin.ok"))
}

// Admin opens everything (feedback 15/12): every zone, dungeon and event lock, the rift tiers and the event
// boss levels. Zone locks are functions: wrapped, not replaced, so they work again if admin is ever removed.
function evoIsAdmin() { return !!evoState().admin }
function evoAdminOpen() {
  for (const id in areas) {
    const a = areas[id]
    if (typeof a.unlockRequirement !== "function" || a.unlockRequirement.evoAdmin) continue
    const base = a.unlockRequirement
    a.unlockRequirement = function () { return evoIsAdmin() || base.apply(this, arguments) }
    a.unlockRequirement.evoAdmin = true
  }
  // The game's menus (Genetics, Wonder Trade, Mega-Dimension, Training, Shop...) and the Events category open on
  // these wins: admin marks them won (the save was backed up before the code).
  if (evoIsAdmin()) for (const id of ["vsTeamLeaderGiovanni", "vsGymLeaderBrock", "vsGymLeaderMisty", "vsEliteFourLance", "vsMasterTrainerGeeta", "vsLegendTrainerBrendan"]) if (areas[id]) areas[id].defeated = true
}
{
  const grant = evoAdminGrant
  evoAdminGrant = function () { const r = grant.apply(this, arguments); evoAdminOpen(); return r }
}
window.addEventListener("load", () => { try { evoAdminOpen() } catch (e) {} })
if (typeof evoRiftOpen === "function") { const b = evoRiftOpen; evoRiftOpen = function () { return evoIsAdmin() || b.apply(this, arguments) } }
if (typeof evoEvbUnlocked === "function") { const b = evoEvbUnlocked; evoEvbUnlocked = function () { return evoIsAdmin() || b.apply(this, arguments) } }
