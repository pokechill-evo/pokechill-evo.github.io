// ---- Pokechill Evo: admin code (decision of 11/12) ----
// Settings > Code. The right code unlocks every Evo access and grants a large stock of resources, after a backup
// of the save (Settings > Restore a backup undoes it). Only the code's hash is in this public source.
// Saves are local, so this gives nothing a player could not already edit; it exists for testing and demos.
const EVO_ADMIN_HASH = 1389157623
const EVO_ADMIN_GIFT = { coins: 1000000, cristaux: 100000, tickets: 100, eclats: 100000, frags: 400, candies: 999 }
const evoAdminNorm = (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "")
function evoAdminCheck(code) { return evoHash(evoAdminNorm(code)) === EVO_ADMIN_HASH }
function evoAdminGrant() {
  const g = EVO_ADMIN_GIFT, s = evoState(), c = evoCards()
  c.coins += g.coins
  evoEd(); s.cristaux += g.cristaux
  s.tickets = (s.tickets || 0) + g.tickets
  s.eclats = evoEclats() + g.eclats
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
