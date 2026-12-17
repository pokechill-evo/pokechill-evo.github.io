// ---- Pokechill Evo: Trainer Journal ----
// Problem: after the tutorial the game gives no goals; new players do not know what to aim for
// and veterans have nothing left to chase.
// Feature: a journal of chapters, each a handful of concrete missions with real rewards. A chapter
// unlocks when the previous one is complete, so it teaches the game (and every Evo system) in order
// from the first minutes to the end game. Missions complete by themselves while you play.

const evoCount = {
  species: () => Object.values(pkmn).filter((p) => p.caught > 0 && !p.hidden).length,
  shinies: () => Object.values(pkmn).filter((p) => p.caught > 0 && p.shiny).length,
  maxLevel: () => Math.max(1, ...Object.values(pkmn).filter((p) => p.caught > 0).map((p) => p.level || 1)),
  teamTypes: () => new Set(Object.values(saved.previewTeams?.[saved.currentPreviewTeam] || {}).map((s) => s?.pkmn).filter((id) => pkmn[id]).flatMap((id) => pkmn[id].type)).size,
  stat: (k) => evoState().stats[k] || 0,
  alphaKinds: () => Object.keys(evoState().alphaDex).length,
  expeditions: () => saved.ceExpeditions?.total || 0,
  beaten: (id) => (areas[id]?.defeated ? 1 : 0),
  draws: () => evoEd().log.length,
  bond: () => (typeof ceComputeBonds === "function" && ceComputeBonds(Object.values(saved.previewTeams?.[saved.currentPreviewTeam] || {}).map((s) => s?.pkmn).filter(Boolean)).length ? 1 : 0),
  medals: () => evoState().medals,
  weeklyTiers: () => evoWeekly().claimed.length,
}

// [id, counter, goal, rewards]
const evoChapters = [
  { id: "first", missions: [["species5", () => evoCount.species(), 5, [["rareCandy", 1]]], ["kills25", () => evoCount.stat("kills"), 25, [["rareCandy", 1]]], ["level10", () => evoCount.maxLevel(), 10, [["bottleCap", 1]]], ["types3", () => evoCount.teamTypes(), 3, [["rareCandy", 2]]]], reward: [["bottleCap", 2]] },
  { id: "explorer", missions: [["species15", () => evoCount.species(), 15, [["rareCandy", 2]]], ["kills150", () => evoCount.stat("kills"), 150, [["bottleCap", 1]]], ["alpha1", () => evoCount.stat("alphas"), 1, [["rareCandy", 3]]], ["brock", () => evoCount.beaten("vsGymLeaderBrock"), 1, [["bottleCap", 2]]]], reward: [["goldenBottleCap", 1]] },
  { id: "strategist", missions: [["roles2", () => evoCount.draws(), 1, // id kept from the removed Team Roles so finished chapters stay finished
 [["rareCandy", 3]]], ["bond1", () => evoCount.bond(), 1, [["bottleCap", 2]]], ["species25", () => evoCount.species(), 25, [["rareCandy", 3]]], ["expedition1", () => evoCount.expeditions(), 1, [["bottleCap", 2]]]], reward: [["abilityCapsule", 1]] },
  { id: "researcher", missions: [["species50", () => evoCount.species(), 50, [["bottleCap", 3]]], ["alpha5", () => evoCount.alphaKinds(), 5, [["goldenBottleCap", 1]]], ["outbreak30", () => evoCount.stat("outbreak"), 30, [["rareCandy", 5]]], ["level50", () => evoCount.maxLevel(), 50, [["bottleCap", 3]]]], reward: [["goldenBottleCap", 1]] },
  { id: "veteran", missions: [["species100", () => evoCount.species(), 100, [["goldenBottleCap", 1]]], ["shiny1", () => evoCount.shinies(), 1, [["bottleCap", 5]]], ["expedition20", () => evoCount.expeditions(), 20, [["goldenBottleCap", 1]]], ["weekly2", () => evoCount.weeklyTiers(), 2, [["abilityCapsule", 1]]]], reward: [["abilityPatch", 1]] },
  { id: "master", missions: [["species250", () => evoCount.species(), 250, [["goldenBottleCap", 2]]], ["alpha25", () => evoCount.alphaKinds(), 25, [["abilityPatch", 1]]], ["shiny10", () => evoCount.shinies(), 10, [["goldenBottleCap", 2]]], ["medal1", () => evoCount.medals(), 1, [["abilityPatch", 1]]], ["level100", () => evoCount.maxLevel(), 100, [["goldenBottleCap", 2]]]], reward: [["abilityPatch", 2]] },
]

function evoChapterDone(ch) { const d = evoState().journal.done; return ch.missions.every(([id]) => d[id]) }
function evoCurrentChapter() { return evoChapters.findIndex((ch) => !evoChapterDone(ch)) }

function evoRewardHtml(list) { return list.map(([id, n]) => `<span class="evo-reward" title="${format(id)}"><img src="img/items/${id}.png">x${n}</span>`).join("") }

// Checks the open chapter (and only it: the journal is a path, not a checklist of everything).
function evoJournalTick() {
  if (!saved.previewTeams) return
  const s = evoState()
  const ci = evoCurrentChapter()
  if (ci < 0) return
  const ch = evoChapters[ci]
  for (const [id, counter, goal, reward] of ch.missions) {
    if (s.journal.done[id] || counter() < goal) continue
    s.journal.done[id] = Date.now()
    for (const [it, n] of reward) evoGive(it, n)
    s.journal.unseen = (s.journal.unseen || 0) + 1
    evoToast(`<img src="img/items/magazineSubscription.png" style="height:1.8rem"><span>${t("journal.done", { mission: t(`m.${id}`, { goal }) })}</span>`, "journal")
  }
  if (evoChapterDone(ch) && !s.journal.done["ch_" + ch.id]) {
    s.journal.done["ch_" + ch.id] = Date.now()
    for (const [it, n] of ch.reward) evoGive(it, n)
    evoToast(`<img src="img/items/magazineSubscription.png" style="height:1.8rem"><span>${t("journal.chapter", { chapter: t(`ch.${ch.id}`) })}</span>`, "gold")
  }
  evoJournalBadge()
}

function evoJournalBadge() {
  const el = document.getElementById("menu-item-journal")
  if (el) el.classList.toggle("evo-pulse", (evoState().journal.unseen || 0) > 0)
}

function evoOpenJournal() { const s = evoState(); s.journal.unseen = 0; evoJournalBadge(); evoOpenPanel("journal") }

function evoJournalHtml() {
  const s = evoState()
  const ci = evoCurrentChapter()
  const rows = evoChapters.map((ch, i) => {
    if (i > (ci < 0 ? evoChapters.length : ci)) return `<div class="evo-chapter locked"><strong>${t("journal.chapterN", { n: i + 1 })} — ???</strong></div>`
    const missions = ch.missions.map(([id, counter, goal, reward]) => {
      const done = !!s.journal.done[id]
      const cur = done ? goal : Math.min(goal, counter())
      return `<div class="evo-mission ${done ? "done" : ""}"><span class="evo-check">${done ? "✔" : ""}</span><span class="evo-mission-text">${t(`m.${id}`, { goal })}</span>
        <span class="evo-bar small"><span style="width:${(cur / goal) * 100}%"></span><em>${cur}/${goal}</em></span>${evoRewardHtml(reward)}</div>`
    }).join("")
    return `<details class="evo-chapter" ${i === ci ? "open" : ""}><summary><strong>${t("journal.chapterN", { n: i + 1 })} — ${t(`ch.${ch.id}`)}</strong> ${evoChapterDone(ch) ? "✔" : evoRewardHtml(ch.reward)}</summary>${missions}</details>`
  }).join("")
  return `<div class="evo-journal"><div class="evo-journal-stats"><span>${t("journal.alphas", { n: evoCount.alphaKinds() })}</span><span>${t("journal.medals", { n: s.medals })}</span><span>${t("journal.kills", { n: s.stats.kills })}</span></div>${rows}</div>`
}

function evoAddJournalMenu() {
  const travel = document.getElementById("menu-item-travel")
  if (!travel || document.getElementById("menu-item-journal")) return
  travel.insertAdjacentHTML("afterend", `<div class="menu-item" id="menu-item-journal" onClick="evoOpenJournal()"><img src="img/items/magazineSubscription.png"><span>${t("journal.menu")}</span></div>`)
}

// First Evo launch for a player who finished (or skipped) the tutorial: show what is new.
function evoWelcome() {
  const s = evoState()
  if (s.welcomed || saved.tutorial) return
  s.welcomed = true
  document.getElementById("tooltipTop").style.display = "none"
  document.getElementById("tooltipTitle").style.display = "flex"
  document.getElementById("tooltipMid").style.display = "block"
  document.getElementById("tooltipBottom").style.display = "none"
  document.getElementById("tooltipTitle").innerHTML = t("welcome.title")
  document.getElementById("tooltipMid").innerHTML = `<div class="evo-welcome">${["cards", "draft", "journal", "alpha", "weekly"].map((k) => `<div><strong>${t(`welcome.${k}`)}</strong><span>${t(`welcome.${k}.desc`)}</span></div>`).join("")}</div>`
  openTooltip()
}

evoAddJournalMenu()
window.addEventListener("load", () => setTimeout(() => { if (localStorage.getItem("evo.lang")) evoWelcome() }, 1500))
setInterval(evoJournalTick, 2000)
