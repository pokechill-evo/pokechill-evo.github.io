// ---- Community Edition 6.0: Team Bonds ----
// Problem (tools/meta-analysis.js): fights are damage races fought by the active member alone,
// so defensive Pokémon (Toxapex, Ferrothorn, Shuckle, Registeel, Aegislash...) rank last and
// the 5 other members do nothing until they switch in. Mono-type stacking has no downside.
// Feature: bonds are passive bonuses that the WHOLE team composition grants, so a Pokémon can
// earn its slot without being the best attacker. No stat inflation: each bond costs a team slot
// or a constraint, and values are shown as words, like everything else in Pokechill.
//  - Bulwark: a Pokémon with very high combined defenses (Def+SpDef >= 9 stars, ~3% of species)
//    shields the team: -15% damage taken and -15% fatigue for every member.
//  - Coverage: six members spanning at least 10 different types: +10% damage dealt.
// Hooks: initialiseArea (compute), damage dealt / taken / fatigue in explore.js (one line each).

const teamBond = {
  bulwark: {
    get name() { return t("bond.bulwark") },
    get info() { return t("bond.bulwark.info") },
    test: (ids) => ids.some((id) => pkmn[id].bst.def + pkmn[id].bst.sdef >= 9),
    damageTaken: 0.85,
    fatigue: 0.85,
  },
  coverage: {
    get name() { return t("bond.coverage") },
    get info() { return t("bond.coverage.info") },
    test: (ids) => ids.length === 6 && new Set(ids.flatMap((id) => pkmn[id].type)).size >= 10,
    damageDealt: 1.1,
  },
}

let ceActiveBonds = []

function ceComputeBonds(ids) {
  ids = ids.filter((id) => pkmn[id])
  return Object.keys(teamBond).filter((b) => teamBond[b].test(ids))
}

function ceBattleTeamIds() {
  return Object.keys(team).map((s) => team[s].pkmn?.id).filter(Boolean)
}

// Bonds only apply in fights where the player's team is used normally (not training/factory rentals).
function ceBondsApply() {
  return saved.currentArea !== undefined && saved.currentArea !== areas.training.id && saved.currentArea !== areas.frontierBattleFactory.id
}

function ceBondMult(key) {
  if (!ceBondsApply()) return 1
  let m = 1
  for (const b of ceActiveBonds) if (teamBond[b][key]) m *= teamBond[b][key]
  return m
}

function ceRefreshBonds() { ceActiveBonds = ceComputeBonds(ceBattleTeamIds()) }

// 23/12 (player): the explanation was only a hover text, unreachable on a phone. Tap a bond: what each one does and needs.
function ceBondsHelp() {
  const ids = Object.values(saved.previewTeams?.[saved.currentPreviewTeam] || {}).map((s) => s?.pkmn).filter((id) => pkmn[id])
  const on = ceComputeBonds(ids), who = ids.filter((id) => teamBond.bulwark.test([id])).map((id) => format(id)).join(", ")
  evoPopup(`<h3>${t("bond.label")}</h3>${Object.keys(teamBond).map((b) => `<p style="${on.includes(b) ? "" : "opacity:.6"}"><b>✦ ${teamBond[b].name}${on.includes(b) ? " · " + t("bond.on") : ""}</b><br>${t(`bond.${b}.how`)}${b === "bulwark" && who ? `<br><small>${t("bond.who", { names: who })}</small>` : ""}</p>`).join("")}`)
  document.querySelector("#evo-pop .evo-tuto-foot .evo-btn").textContent = t("close")
}

// Shows the bonds of the selected team under the team preview.
function ceRenderBondsPreview() {
  const host = document.getElementById("team-menu")
  if (!host) return
  let el = document.getElementById("ce-team-bonds")
  if (!el) {
    el = document.createElement("div")
    el.id = "ce-team-bonds"
    el.className = "ce-team-bonds"
    host.appendChild(el)
  }
  const preview = saved.previewTeams?.[saved.currentPreviewTeam] || {}
  const bonds = ceComputeBonds(Object.values(preview).map((s) => s?.pkmn).filter(Boolean))
  const ids = Object.values(preview).map((s) => s?.pkmn).filter(Boolean)
  const gen = typeof evoBossTeamGen === "function" && ids.length ? `<span class="evo-genteam" title="${t("gen.teamHint")}">${t("gen.team", { n: evoBossTeamGen(ids) })}</span> ` : ""
  el.style.display = bonds.length || gen ? "" : "none" // feedback 16/12: no permanent "No Team Bonds" line; the team's GEN instead
  el.innerHTML = gen + (bonds.length
    ? `${t("bond.label")}: ` + bonds.map((b) => `<span role="button" tabindex="0" style="cursor:pointer" title="${teamBond[b].info}" onclick="ceBondsHelp()">✦ ${teamBond[b].name}</span>`).join(" ")
    : "")
}

{
  const original = window.updatePreviewTeam
  window.updatePreviewTeam = function (...args) { const r = original.apply(this, args); ceRenderBondsPreview(); return r }
}
