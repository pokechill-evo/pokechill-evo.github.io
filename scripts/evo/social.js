// ---- Pokechill Evo: profile, friends, friendly battles and the AI League (lot 6, docs/SOCIAL_LIGUE.md) ----
// No server: the game is a static page (GitHub Pages) and the project uses no paid service. So:
// - a FRIEND CODE carries your profile and showcase team; you share it however you like (Discord...).
//   Pasting a friend's code adds them. No requests, no online status: that needs a server (doc §4).
// - a FRIENDLY BATTLE fights your friend's team with the game's own trainer engine (same rules as every
//   trainer: their species, moves and level, no rewards, no ranking). Their IVs and cards are shown, not used.
// - the LEAGUE ranks you against AI trainers, always labelled AI (brief §15): divisions, tiers, seasons.
//   It is a solo ladder until a server exists; its points never count as wins against players.

const EVO_SOC = { maxFriends: 50, nameMax: 16 }
const EVO_LG = {
  win: 25, loss: 15, step: 100, // points per tier; a win is worth more than a loss so a 50 % player still climbs slowly
  divs: [
    { k: "debutant", lvl: [15, 20, 25], n: 3, pool: ["D", "C"] },
    { k: "combattant", lvl: [30, 35, 40], n: 4, pool: ["C", "B"] },
    { k: "expert", lvl: [48, 54, 60], n: 5, pool: ["B"] },
    { k: "maitre", lvl: [66, 72, 78], n: 6, pool: ["B", "A"] },
    { k: "champion", lvl: [84, 90, 96], n: 6, pool: ["A"] },
    { k: "legende", lvl: [115], n: 6, pool: ["A", "S"] },
  ],
}

// ---- profile ----
function evoSocRandomId() { const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", b = new Uint32Array(8); crypto.getRandomValues(b); return [...b].map((x) => a[x % a.length]).join("") }
function evoProfile() {
  const s = evoState()
  s.profile ||= { id: evoSocRandomId(), name: "", av: null }
  s.friends ||= {}
  s.league ||= { season: evoLgSeason(), pts: 0, best: 0, w: 0, l: 0, titles: [], n: 0 }
  return s.profile
}
function evoSocCleanName(n) { return String(n || "").replace(/[<>&"'`\\\u0000-\u001f]/g, "").trim().slice(0, EVO_SOC.nameMax) }
function evoSetName(n) { evoProfile().name = evoSocCleanName(n); saveGame() }

// Showcase team: the current team, as the engine would field it, plus each equipped card for display.
function evoMyTeam() {
  const cur = saved.previewTeams?.[saved.currentPreviewTeam] || {}
  const out = []
  for (let i = 1; i <= 6; i++) {
    const sp = cur["slot" + i]?.pkmn, p = pkmn[sp]
    if (!p?.bst) continue
    const card = evoEquippedCard(sp)
    out.push({ sp, lvl: p.level || 1, mv: Object.values(p.moves || {}).filter((m) => m && move[m]).slice(0, 4), gen: evoGenOf(sp, evoCardIvs(card), card).gen, ps: evoCardPs(card).map((x) => [...x]), tier: evoTier(card) })
  }
  return out
}

// ---- friend code: PK-XXXXX-XXXXX-... (about 20 to 30 characters, decision of 11/12) ----
// Bits: player key (20) · team level (7) · 1 to 6 species (18 each) · checksum (10), in 32 unambiguous symbols.
// The name is not in the code (typed when adding); moves are chosen by the game, like any trainer's.
// A species is numbered by a salted hash, so adding new species never changes the others' numbers.
// shortcut: a future species may collide with an existing one (about 0.5 % each); such a code then reads as "unknown". Re-salt or move to a server if it happens.
const EVO_SOC_ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", EVO_SOC_SALT = "pk23:"
const evoSocSpNum = (sp) => evoHash(EVO_SOC_SALT + sp) % 262144
let evoSocSpMap = null
function evoSocSpecies(n) {
  if (!evoSocSpMap) { evoSocSpMap = new Map(); for (const id in pkmn) if (pkmn[id].bst) { const k = evoSocSpNum(id); evoSocSpMap.set(k, evoSocSpMap.has(k) ? null : id) } }
  return evoSocSpMap.get(n) // null when two species share the number
}
const evoSocKey = (id) => id.slice(0, 4) // 20 bits of the 8-character player ID
const evoSocBits = (n) => 37 + 18 * n
function evoMyCode() {
  const team = evoMyTeam(); if (!team.length) return ""
  let v = 0n
  const put = (x, b) => { v = (v << BigInt(b)) | BigInt(x) }
  for (const c of evoSocKey(evoProfile().id)) put(EVO_SOC_ABC.indexOf(c), 5)
  put(Math.max(...team.map((m) => m.lvl)), 7)
  for (const m of team) put(evoSocSpNum(m.sp), 18)
  put(evoHash(v.toString(36)) % 1024, 10)
  const len = Math.ceil(evoSocBits(team.length) / 5)
  let out = ""
  for (let i = 0; i < len; i++) { out = EVO_SOC_ABC[Number(v & 31n)] + out; v >>= 5n }
  return "PK-" + out.match(/.{1,5}/g).join("-")
}
// A pasted code is untrusted: everything is checked, anything unknown is refused.
function evoReadCode(code) {
  const raw = String(code || "").toUpperCase().replace(/^\s*PK-?/, "").replace(/[\s-]/g, "")
  const n = [1, 2, 3, 4, 5, 6].find((k) => Math.ceil(evoSocBits(k) / 5) === raw.length)
  if (!n || [...raw].some((c) => !EVO_SOC_ABC.includes(c))) return { error: "format" }
  let v = 0n
  for (const c of raw) v = (v << 5n) | BigInt(EVO_SOC_ABC.indexOf(c))
  const take = (b) => { const x = Number(v & ((1n << BigInt(b)) - 1n)); v >>= BigInt(b); return x }
  const check = take(10), body = v
  if (evoHash(body.toString(36)) % 1024 !== check) return { error: "damaged" }
  const nums = []; for (let i = 0; i < n; i++) nums.unshift(take(18))
  const lvl = take(7)
  let id = ""; for (let i = 0; i < 4; i++) id = EVO_SOC_ABC[take(5)] + id
  if (v !== 0n || !(lvl >= 1 && lvl <= 100)) return { error: "format" }
  const team = nums.map((k) => evoSocSpecies(k))
  if (team.some((sp) => !sp)) return { error: "unknown" }
  return { id, at: Date.now(), av: team[0], team: team.map((sp) => ({ sp, lvl, mv: [] })) }
}
function evoAddFriend(code, name) {
  const f = evoReadCode(code)
  if (f.error) return f
  const p = evoProfile(), list = evoState().friends
  if (f.id === evoSocKey(p.id)) return { error: "self" }
  const old = list[f.id]
  if (!old && Object.keys(list).length >= EVO_SOC.maxFriends) return { error: "full" }
  f.name = evoSocCleanName(name) || old?.name || t("soc.friendN", { id: f.id })
  list[f.id] = { ...f, w: old?.w || 0, l: old?.l || 0, added: old?.added || Date.now() }
  saveGame()
  return { ok: true, updated: !!old, friend: list[f.id] }
}
function evoRemoveFriend(id) { delete evoState().friends[id]; saveGame() }

// ---- battles: one engine area per kind, refilled before each fight ----
function evoSocArea(id, name, sprite) {
  areas[id] ||= { id, type: "evoSocial", trainer: true, encounter: true, background: "gym", reward: [], team: { slot1: pkmn.bulbasaur, slot1Moves: [] }, level: 5 }
  Object.assign(areas[id], { name, sprite, icon: pkmn.pikachu, defeated: false })
  return areas[id]
}
function evoSocFill(area, members) {
  const team = {}
  members.slice(0, 6).forEach((m, i) => {
    team["slot" + (i + 1)] = pkmn[m.sp]
    let mv = m.mv?.length ? m.mv : []
    if (!mv.length) for (const lv of [0, 10, 20, 30]) if (m.lvl > lv) { const x = learnPkmnMove(m.sp, m.lvl, "wild"); if (x && !mv.includes(x)) mv.push(x) }
    team["slot" + (i + 1) + "Moves"] = mv.length ? mv : [move.tackle.id]
  })
  area.team = team
  area.level = Math.max(...members.map((m) => m.lvl)) // the engine gives a trainer one level for the whole team
}
// Same path as clicking a trainer in the game: pick your team, then fight.
function evoSocStart(areaId, run) {
  evoState().socRun = run
  saved.autoRefight = false
  evoSocLastSwitch = 0
  evoClosePanel()
  if (document.getElementById("menu-button")?.classList.contains("menu-button-open")) openMenu() // the game menu closes too, as when the game starts a fight (15/12)
  saved.currentAreaBuffer = areaId
  document.getElementById("preview-team-exit").style.display = "flex"
  document.getElementById("team-menu").style.zIndex = "50"
  document.getElementById("team-menu").style.display = "flex"
  document.getElementById("menu-button-parent").style.display = "none"
  updatePreviewTeam()
  afkSeconds = 0
  document.getElementById("explore-menu").style.display = "none"
}
function evoFriendBattle(id) {
  const f = evoState().friends[id]
  if (!f) return false
  evoSocFill(evoSocArea("evoFriend", f.name, "aceTrainerSnowM"), f.team)
  evoSocStart("evoFriend", { kind: "friend", id })
  return true
}

// ---- League (AI) ----
function evoLgSeason(now = Date.now()) { const d = new Date(now); return d.getUTCFullYear() * 100 + d.getUTCMonth() + 1 }
const evoLgSteps = () => EVO_LG.divs.flatMap((d, di) => d.lvl.map((lvl, ti) => ({ di, ti, k: d.k, lvl, n: d.n, pool: d.pool, tier: d.lvl.length - ti })))
function evoLgState() {
  evoProfile()
  const L = evoState().league
  const season = evoLgSeason()
  if (L.season !== season) { // new season: back to the start of the division below
    const st = evoLgStep(L.pts)
    L.pts = Math.max(0, evoLgDivStart(Math.max(0, st.di - 1)))
    Object.assign(L, { season, best: L.pts, w: 0, l: 0, n: 0 })
  }
  return L
}
function evoLgStep(pts) { const s = evoLgSteps(); return s[Math.min(s.length - 1, Math.floor(pts / EVO_LG.step))] }
function evoLgDivStart(di) { return evoLgSteps().findIndex((s) => s.di === di) * EVO_LG.step }
function evoLgName(pts) { const s = evoLgStep(pts); return t("lg.div." + s.k) + (EVO_LG.divs[s.di].lvl.length > 1 ? " " + ["I", "II", "III"][s.tier - 1] : "") }

// The AI opponent of a match: seeded by season and match number, so a retry meets the same trainer.
function evoLgOpponent(L = evoLgState()) {
  const st = evoLgStep(L.pts)
  let h = evoHash(`${L.season}:${L.n}:${evoProfile().id}`)
  const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) / 4294967296)
  const pool = Object.keys(pkmn).filter((id) => { const p = pkmn[id]; return p.bst && !p.hidden && !/mega|gmax|totem|cap|cosplay|clone|primal|origin|unown/i.test(id) && st.pool.includes(returnPkmnDivision(p)) }).sort()
  const team = []
  while (team.length < st.n && pool.length) team.push({ sp: pool.splice(Math.floor(rnd() * pool.length), 1)[0], lvl: st.lvl, mv: [] })
  return { name: t("lg.botName", { div: evoLgName(L.pts) }), team, step: st }
}
function evoLeagueBattle() {
  const L = evoLgState(), o = evoLgOpponent(L)
  evoSocFill(evoSocArea("evoLeague", o.name, "veteran"), o.team)
  evoSocStart("evoLeague", { kind: "league", season: L.season })
  return true
}
function evoLgResult(won) {
  const L = evoLgState(), before = evoLgStep(L.pts)
  if (won) { L.pts += EVO_LG.win; L.w++ } else { L.pts = Math.max(evoLgDivStart(before.di), L.pts - EVO_LG.loss); L.l++ } // never relegated out of a division
  L.n++
  L.best = Math.max(L.best, L.pts)
  const after = evoLgStep(L.pts)
  if (after.di > before.di) { const title = "lg.div." + after.k; if (!L.titles.includes(title)) L.titles.push(title); evoToast?.(`<span>${t("lg.promoted", { div: t(title) })}</span>`, "gold") }
  return L
}

// Called by the engine on a real trainer victory (edraft.js evoOnTrainerWin); a defeat ends with leaveCombat.
function evoSocWin(area) { evoSocResult(area, true) }
function evoSocResult(area, won) {
  const s = evoState(), run = s.socRun
  if (!run || !area || (area.id !== "evoFriend" && area.id !== "evoLeague")) return
  s.socRun = null
  if (run.kind === "friend" && s.friends[run.id]) s.friends[run.id][won ? "w" : "l"]++
  if (run.kind === "league") evoLgResult(won)
  s.socLog ||= []; s.socLog.unshift({ at: Date.now(), kind: run.kind, id: run.id || null, won }); s.socLog.length = Math.min(s.socLog.length, 50)
  saveGame()
}
{
  const leave = window.leaveCombat
  window.leaveCombat = function (...a) {
    const area = areas[saved.currentArea]
    const r = leave.apply(this, a)
    if (area?.type === "evoSocial") {
      evoSocResult(area, false) // after a win the run is already closed: this records only defeats and retreats
      saved.autoRefight = false
      const rj = document.getElementById("area-rejoin"); if (rj) rj.style.display = "none" // next match from the League screen
    }
    return r
  }
}
// A reload in the middle of such a fight must not try to rejoin an area that no longer exists.
window.addEventListener("load", () => { if (/^evo(Friend|League)$/.test(saved?.lastAreaJoined || "")) saved.lastAreaJoined = undefined })

// Friendly, League and boss battles only (decision 23/12; the other "evoSocial" battles switch freely): a voluntary switch waits EVO_SOC_SWITCH_S seconds after the last one.
// Replacing a fainted Pokémon is always allowed (the active one has 0 HP).
const EVO_SOC_SWITCH_S = 15, EVO_SOC_SWITCH_IN = /^evo(Friend|League|Rift|Boss|EventBoss|Midnight)$/
let evoSocLastSwitch = 0
if (typeof switchMember === "function") {
  const evoBaseSwitch = switchMember
  switchMember = function (member) {
    const a = areas[saved.currentArea], cur = team[exploreActiveMember]?.pkmn?.id
    if (a?.type !== "evoSocial" || !EVO_SOC_SWITCH_IN.test(saved.currentArea) || member === exploreActiveMember || !(pkmn[cur]?.playerHp > 0)) return evoBaseSwitch(member)
    const left = EVO_SOC_SWITCH_S * 1000 - (Date.now() - evoSocLastSwitch)
    if (left > 0) { document.querySelector(".evo-toast.wait")?.remove(); return evoToast(`⏱ <span>${t("soc.switchWait", { s: Math.ceil(left / 1000) })}</span>`, "wait", true) } // one message at a time
    const before = exploreActiveMember
    try { evoBaseSwitch(member) } finally { if (exploreActiveMember !== before) evoSocLastSwitch = Date.now() }
  }
}

// ---- screens ----
const evoSocView = { msg: "" }
function evoSocTeamHtml(team, h = 2.2) { return `<div class="evo-soc-team">${team.map((m) => `<span title="${format(m.sp)} · ${t("soc.lvl", { n: m.lvl })}${m.gen ? " · GEN " + m.gen : ""}">${evoSprite(m.sp, h)}<small>${m.lvl}</small></span>`).join("")}</div>` }
function evoFriendsTab() {
  const p = evoProfile(), mine = evoMyTeam(), list = Object.values(evoState().friends).sort((a, b) => b.added - a.added)
  return `<div class="evo-ed-box evo-soc-me"><div class="evo-soc-av">${evoSprite(p.av || mine[0]?.sp || "pikachu", 3.5)}</div>
      <div class="evo-soc-me-in"><h3>${t("soc.profile")}</h3>
        <label>${t("soc.name")} <input class="evo-search" maxlength="${EVO_SOC.nameMax}" value="${evoEsc(p.name)}" placeholder="${t("soc.anon")}" onchange="evoSetName(this.value); evoRenderPanel()"></label>
        <div class="evo-hint">${t("soc.id")} <b>${p.id}</b> · ${t("soc.avatar")} <select onchange="evoProfile().av=this.value||null; saveGame(); evoRenderPanel()"><option value="">${t("soc.avatarTeam")}</option>${mine.map((m) => `<option value="${m.sp}" ${p.av === m.sp ? "selected" : ""}>${format(m.sp)}</option>`).join("")}</select></div>
        ${mine.length ? evoSocTeamHtml(mine) : `<div class="evo-hint">${t("soc.noTeam")}</div>`}</div></div>
    <div class="evo-ed-box"><h3>${t("soc.myCode")}</h3><div class="evo-hint">${t("soc.myCodeInfo")}</div>
      <input class="evo-soc-code" readonly onclick="this.select()" value="${evoMyCode()}">
      <div class="evo-row"><div class="evo-btn ${mine.length ? "" : "off"}" onclick="navigator.clipboard?.writeText(evoMyCode()).then(() => { evoSocView.msg = t('soc.copied'); evoRenderPanel() })">${t("soc.copy")}</div></div></div>
    <div class="evo-ed-box"><h3>${t("soc.add")}</h3>
      <input class="evo-soc-code" id="evo-soc-paste" placeholder="PK-XXXXX-XXXXX-…">
      <label class="evo-hint">${t("soc.friendName")} <input class="evo-search" id="evo-soc-name" maxlength="${EVO_SOC.nameMax}" placeholder="${t("soc.optional")}"></label>
      <div class="evo-row"><div class="evo-btn" onclick="evoSocDoAdd()">${t("soc.addBtn")}</div>${evoSocView.msg ? `<span class="evo-hint">${evoSocView.msg}</span>` : ""}</div></div>
    <h3>${t("soc.friends", { n: list.length, max: EVO_SOC.maxFriends })}</h3>
    ${list.length ? list.map((f) => `<div class="evo-ed-box evo-soc-friend"><div class="evo-soc-av">${evoSprite(f.av, 2.8)}</div>
      <div class="evo-soc-me-in"><b>${evoEsc(f.name)}</b> <small>${f.online ? `${t("on.badge")} ${f.code} · GEN ${f.gen}${f.best && f.bestWeek === evoWeekIndex() ? " · " + t("on.best", { time: evoBossTime(f.best) }) : ""}` : `${f.id} · ${t("soc.updated", { date: new Date(f.at).toLocaleDateString() })}`} · ${t("soc.record", { w: f.w, l: f.l })}</small>
        ${evoSocTeamHtml(f.team, 1.9)}</div>
      <div class="evo-soc-actions"><div class="evo-btn" onclick="evoFriendBattle('${f.id}')">${t("soc.challenge")}</div><div class="evo-btn small warn" onclick="if(confirm(t('soc.confirmRemove', { name: evoState().friends['${f.id}'].name }))) { evoRemoveFriend('${f.id}'); evoRenderPanel() }">${t("soc.remove")}</div></div></div>`).join("") : `<div class="evo-hint">${t("soc.none")}</div>`}
    <div class="evo-hint">${t("soc.honest")}</div>`
}
function evoSocDoAdd() {
  const r = evoAddFriend(document.getElementById("evo-soc-paste")?.value, document.getElementById("evo-soc-name")?.value)
  evoSocView.msg = r.ok ? t(r.updated ? "soc.okUpdated" : "soc.okAdded", { name: r.friend.name }) : t("soc.err." + r.error)
  evoRenderPanel()
}
function evoLeagueTab() {
  const L = evoLgState(), st = evoLgStep(L.pts), o = evoLgOpponent(L), last = st === evoLgSteps().at(-1)
  const inTier = last ? L.pts - evoLgDivStart(st.di) : L.pts % EVO_LG.step
  return `<div class="evo-ed-head evo-lg-head"><div><h2>${evoLgName(L.pts)}</h2>
      <div class="evo-hint">${t("lg.season", { s: String(L.season).replace(/(\d{4})(\d\d)/, "$2/$1") })} · ${t("lg.record", { w: L.w, l: L.l })} · ${t("lg.points", { n: L.pts })}</div>
      ${last ? `<div class="evo-hint">${t("lg.legend", { n: inTier })}</div>` : `<div class="evo-bar"><span style="width:${inTier}%"></span></div><div class="evo-hint">${t("lg.next", { n: EVO_LG.step - inTier })}</div>`}</div></div>
    <div class="evo-ed-box"><h3>${t("lg.opponent")} <span class="evo-lg-ai">${t("lg.ai")}</span></h3><div class="evo-hint">${evoEsc(o.name)} · ${t("soc.lvl", { n: st.lvl })}</div>${evoSocTeamHtml(o.team)}
      <div class="evo-row"><div class="evo-btn big" onclick="evoLeagueBattle()">${t("lg.fight")}</div></div></div>
    <div class="evo-ed-box"><h3>${t("lg.divisions")}</h3><div class="evo-lg-divs">${EVO_LG.divs.map((d, di) => `<span class="${di === st.di ? "on" : ""} ${L.titles.includes("lg.div." + d.k) || di <= st.di ? "got" : ""}">${t("lg.div." + d.k)}<small>${t("soc.lvl", { n: d.lvl[0] })}${d.lvl.length > 1 ? "–" + d.lvl.at(-1) : ""}</small></span>`).join("")}</div>
      <div class="evo-hint">${t("lg.rules", { w: EVO_LG.win, l: EVO_LG.loss, step: EVO_LG.step })}</div>
      ${L.titles.length ? `<div class="evo-hint">${t("lg.titles")} ${L.titles.map((x) => `<b>${t(x)}</b>`).join(", ")}</div>` : ""}</div>
    <div class="evo-hint">${t("lg.honest")}</div>`
}
