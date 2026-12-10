// ---- Pokechill Evo: Team Roles (Guardian & Tactician) ----
// Problem: only the active Pokemon matters in a fight, so walls and support Pokemon sit useless
// on the bench and every team is "six attackers".
// Feature: two bench roles per team, chosen in the team menu.
//  - Guardian: while it waits on the bench it covers the active Pokemon: damage taken is reduced
//    by 2.5% per star of Defense + Sp. Defense (max 30%). Walls become great Guardians.
//  - Tactician: while on the bench it coaches the active Pokemon: moves sharing one of the
//    Tactician's types deal 20% more damage. Rewards type cores (e.g. Water attacker + Water coach).
// A role does nothing while its holder is the one fighting, so rotation choices matter.
// Applied through ceBondMult (scripts/ce/bonds.js), so it follows the same rules as Team Bonds.

const EVO_GUARD_PER_STAR = 0.025
const EVO_GUARD_MAX = 0.3
const EVO_TACTICIAN = 1.2

function evoRoles(teamIndex = saved.currentPreviewTeam) {
  const s = evoState()
  return (s.roles[teamIndex] ||= {})
}

let evoBattleRoles = {}
function evoRefreshRoles() {
  const ids = ceBattleTeamIds()
  const r = evoRoles()
  evoBattleRoles = { guardian: ids.includes(r.guardian) ? r.guardian : null, tactician: ids.includes(r.tactician) ? r.tactician : null }
}

function evoGuardReduction(id) { return Math.min(EVO_GUARD_MAX, EVO_GUARD_PER_STAR * (pkmn[id].bst.def + pkmn[id].bst.sdef)) }

function evoRoleMult(key, mv) {
  const active = team[exploreActiveMember]?.pkmn?.id
  const { guardian, tactician } = evoBattleRoles
  if (key === "damageTaken" && guardian && guardian !== active) return 1 - evoGuardReduction(guardian)
  if (key === "damageDealt" && tactician && tactician !== active && mv?.type && pkmn[tactician].type.includes(mv.type)) return EVO_TACTICIAN
  return 1
}

{
  const refresh = window.ceRefreshBonds
  window.ceRefreshBonds = function () { refresh(); evoRefreshRoles() }
  const mult = window.ceBondMult
  window.ceBondMult = function (key, mv) { return ceBondsApply() ? mult(key) * evoRoleMult(key, mv) * (typeof evoCardMult === "function" ? evoCardMult(key, mv) : 1) : 1 }
}

function evoCycleRole(role) {
  const t0 = saved.previewTeams?.[saved.currentPreviewTeam] || {}
  const ids = Object.values(t0).map((s) => s?.pkmn).filter((id) => pkmn[id])
  const r = evoRoles()
  const order = [null, ...ids]
  r[role] = order[(order.indexOf(r[role] ?? null) + 1) % order.length]
  const other = role === "guardian" ? "tactician" : "guardian"
  if (r[role] && r[other] === r[role]) r[other] = null
  ceRenderBondsPreview()
}

const evoRoleIcon = {
  guardian: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2 4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5z"/></svg>`,
  tactician: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24"><path fill="currentColor" d="M5 21V3h2v1h12l-2 4 2 4H7v9z"/></svg>`,
}

{
  const render = window.ceRenderBondsPreview
  window.ceRenderBondsPreview = function () {
    render()
    const el = document.getElementById("ce-team-bonds")
    if (!el) return
    const r = evoRoles()
    const chip = (role) => {
      const id = r[role]
      const valid = id && pkmn[id]
      const detail = valid ? (role === "guardian" ? t("role.guardian.detail", { pct: Math.round(evoGuardReduction(id) * 100) }) : t("role.tactician.detail", { types: pkmn[id].type.map(format).join(" / ") })) : t("role.none")
      return `<span class="evo-role evo-role-${role}" onclick="evoCycleRole('${role}')" title="${t(`role.${role}.info`)}">${evoRoleIcon[role]} ${t(`role.${role}`)}: ${valid ? evoSprite(id, 1.6) : ""}<em>${detail}</em></span>`
    }
    el.insertAdjacentHTML("beforeend", `<div class="evo-roles">${chip("guardian")}${chip("tactician")}</div>`)
  }
}
