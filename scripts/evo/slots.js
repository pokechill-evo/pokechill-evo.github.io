// ---- Pokechill Evo: "My games" window, three separate games on one device (19/12). Storage side: scripts/save.js ----
function evoSlotInfo(n) {
  const raw = localStorage.getItem(n === currentSaveSlot() ? SAVE_KEY : saveSlotPart(SAVE_KEY, n))
  if (!raw) return null
  try {
    const d = JSON.parse(raw), ids = Object.keys(d)
    return {
      name: String(d.saved?.evo?.profile?.name || ""),
      caught: ids.filter((k) => pkmn[k] && d[k]?.caught > 0).length,
      vs: ids.filter((k) => areas[k]?.type === "vs" && d[k]?.defeated === true).length,
      at: d.__meta?.savedAt || 0,
    }
  } catch (e) { return { broken: true } }
}
const evoSlotWhen = (at) => new Date(at).toLocaleString(evoLang() === "fr" ? "fr-FR" : "en-GB", { dateStyle: "short", timeStyle: "short" })
function evoSlotsHtml() {
  const cur = currentSaveSlot(), esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
  return Array.from({ length: SAVE_SLOTS }, (_, i) => i + 1).map((n) => {
    const g = evoSlotInfo(n)
    const what = !g ? t("slot.empty") : g.broken ? t("slot.broken") : t("slot.sum", { caught: g.caught, vs: g.vs })
    const when = g?.at ? `<small>${t("slot.saved", { when: evoSlotWhen(g.at) })}</small>` : ""
    const bk = evoSlotBackup(n), back = bk ? `<small class="evo-slot-bk">${t("slot.backup", { caught: bk.caught, vs: bk.vs, when: bk.at ? evoSlotWhen(bk.at) : "?" })} · <a href="#" onclick="event.preventDefault(); evoSlotRestore(${n})">${t("slot.restore")}</a></small>` : ""
    return `<div class="evo-slot ${n === cur ? "on" : ""}"><div><b>${t("slot.n", { n })}${g?.name ? ` · ${esc(g.name)}` : ""}</b><p>${what}</p>${when}${back}</div>
      ${n === cur ? `<span class="evo-slot-cur">${t("slot.current")}</span>` : `<button class="evo-btn" onclick="evoSlotGo(${n})">${t(g ? "slot.play" : "slot.new")}</button>`}</div>`
  }).join("")
}
function evoSlotsOpen() {
  saveGame()
  document.getElementById("evo-slots")?.remove()
  const el = document.createElement("div")
  el.id = "evo-slots"
  el.innerHTML = `<div class="evo-tuto-card evo-slots-card" onclick="event.stopPropagation()"><h3>${t("slot.title")}</h3><p>${t("slot.info")}</p><div id="evo-slot-list">${evoSlotsHtml()}</div><div id="evo-cloud-box">${evoCloudHtml()}</div>
    <div class="evo-tuto-foot"><span></span><button class="evo-btn" onclick="document.getElementById('evo-slots').remove()">${t("slot.close")}</button></div></div>`
  el.onclick = () => el.remove()
  document.body.appendChild(el)
}
// 22/12: the backup copy of each game, shown and restorable from here (it was hidden in the settings, for the game being played only).
function evoSlotBackup(n) {
  const raw = localStorage.getItem(n === currentSaveSlot() ? SAVE_BACKUP_KEY : saveSlotPart(SAVE_BACKUP_KEY, n))
  if (!raw) return null
  try {
    const d = JSON.parse(raw), ids = Object.keys(d)
    return { caught: ids.filter((k) => pkmn[k] && d[k]?.caught > 0).length, vs: ids.filter((k) => areas[k]?.type === "vs" && d[k]?.defeated === true).length, at: d.__meta?.savedAt || 0 }
  } catch (e) { return null }
}
function evoSlotRestore(n) {
  if (n === currentSaveSlot()) return restoreBackup()
  const g = saveSlotPart(SAVE_KEY, n), b = saveSlotPart(SAVE_BACKUP_KEY, n), cur = localStorage.getItem(g), bk = localStorage.getItem(b)
  if (!bk || !confirm(t("slot.restoreSure", { n }))) return
  localStorage.setItem(g, bk)
  if (cur) localStorage.setItem(b, cur); else localStorage.removeItem(b) // the two swap: nothing is lost
  evoCloudDraw()
}
function evoSlotGo(n) {
  if (!confirm(t(evoSlotInfo(n) ? "slot.confirm" : "slot.confirmNew", { n, cur: currentSaveSlot() }))) return
  if (!switchSaveSlot(n)) alert(t("slot.fail"))
}
// On the very first screen of a new game the menu is not open yet: keep a way to the account and to the other games.
window.addEventListener("load", () => {
  if (localStorage.getItem(SAVE_KEY)) return
  const b = document.createElement("button")
  b.id = "evo-slot-back"; b.className = "evo-btn"; b.textContent = t("slot.first"); b.onclick = evoSlotsOpen
  document.body.appendChild(b)
  const timer = setInterval(() => { if (!saved.firstTimePlaying) { b.remove(); clearInterval(timer) } }, 1000)
})
