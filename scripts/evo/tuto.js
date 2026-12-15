// ---- Pokechill Evo: a very short tutorial the first time each page is opened (feedback 15/12) ----
// 2 or 3 cards, a tap goes to the next one, "Skip" closes it. Seen once per page, saved (s.tuto). Details: the wiki.
const EVO_TUTO = { event: 3, draft: 3, market: 2, rifts: 2, journal: 2 }
const EVO_TUTO_ICON = { event: "festivalTicket", draft: "ticket", market: "megaShard", rifts: "dimensionalStatue", journal: "journal" }
const evoTutoView = { tab: null, i: 0 }
function evoTutoSeen(tab) { const s = evoState(); s.tuto ||= {}; return !!s.tuto[tab] }
function evoTutoShow(tab) {
  if (!EVO_TUTO[tab] || evoTutoSeen(tab)) return
  if (tab === "rifts" && typeof evoRiftsUnlocked === "function" && !evoRiftsUnlocked()) return // wait until the page can be used
  evoTutoView.tab = tab; evoTutoView.i = 0
  evoTutoDraw()
}
function evoTutoDraw() {
  document.getElementById("evo-tuto")?.remove()
  const { tab, i } = evoTutoView, n = EVO_TUTO[tab]
  const el = document.createElement("div")
  el.id = "evo-tuto"
  el.innerHTML = `<div class="evo-tuto-card" onclick="evoTutoNext()">
    <img src="img/items/${EVO_TUTO_ICON[tab]}.png" alt="">
    <h3>${t(`tuto.${tab}.t${i}`)}</h3><p>${t(`tuto.${tab}.p${i}`)}</p>
    <div class="evo-tuto-dots">${[...Array(n).keys()].map((k) => `<span class="${k === i ? "on" : ""}"></span>`).join("")}</div>
    <div class="evo-tuto-foot"><span class="evo-tuto-skip" onclick="event.stopPropagation(); evoTutoEnd()">${t("tuto.skip")}</span><b>${i + 1 < n ? t("tuto.next") : t("tuto.go")}</b></div>
  </div>`
  document.body.appendChild(el)
}
function evoTutoNext() { if (++evoTutoView.i >= EVO_TUTO[evoTutoView.tab]) evoTutoEnd(); else evoTutoDraw() }
function evoTutoEnd() { const s = evoState(); s.tuto ||= {}; if (evoTutoView.tab) s.tuto[evoTutoView.tab] = Date.now(); evoTutoView.tab = null; document.getElementById("evo-tuto")?.remove(); saveGame() }
{
  const base = evoOpenPanel
  evoOpenPanel = function (tab) { const r = base.apply(this, arguments); try { evoTutoShow(evoPanelTab) } catch (e) {} return r }
}
