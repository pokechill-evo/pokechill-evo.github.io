// ---- Pokechill Evo: online friends and weekly boss ranking (lot 85, signed-in players only) ----
// Uses the account of cloud.js (Firestore over REST). Without an account nothing here talks to a server: the
// offline friend codes of social.js stay as they are. Nothing is published before the player said yes (profile.pub).
// Data, checked by firestore.rules:
//   profiles/{uid}           {name, code, team: [{sp, lvl, mv, gen}], gen, updated}   readable by signed-in players
//   boss/{week}/times/{uid}  {name, ms, team: [species], at}                          best time of the week, only a better one replaces it
// The friend list stays in the save (evoState().friends, keyed by uid, online: 1), so it follows the games.
const EVO_ON = { every: 10 * 60 * 1000, friends: 60 * 1000, board: 5 * 60 * 1000 } // the free plan counts every read and write
const evoOnUid = () => { const u = evoCloudGet()?.uid; return /^[A-Za-z0-9]{1,128}$/.test(u || "") ? u : null }

// ---- Firestore values <-> plain values ----
function evoOnEnc(v) {
  if (Array.isArray(v)) return { arrayValue: { values: v.map(evoOnEnc) } }
  if (typeof v === "number") return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }
  if (v && typeof v === "object") return { mapValue: { fields: evoOnMap(v) } }
  return { stringValue: String(v ?? "") }
}
const evoOnMap = (o) => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, evoOnEnc(x)]))
function evoOnDec(f) {
  if (!f || typeof f !== "object") return null
  if ("arrayValue" in f) return (f.arrayValue.values || []).map(evoOnDec)
  if ("mapValue" in f) return evoOnFields(f.mapValue.fields)
  if ("integerValue" in f) return Number(f.integerValue)
  return f.doubleValue ?? f.stringValue ?? null
}
const evoOnFields = (fs) => Object.fromEntries(Object.entries(fs || {}).map(([k, v]) => [k, evoOnDec(v)]))
const evoOnRoot = () => EVO_CLOUD.db.split("/v1/")[1]
async function evoOnBatch(paths) { // {"/profiles/uid": fields} for the documents that exist
  if (!paths.length) return {}
  const r = await evoCloudDb("POST", ":batchGet", { documents: paths.map((p) => evoOnRoot() + p) })
  const out = {}
  for (const x of r || []) if (x.found) out[x.found.name.split("/documents")[1]] = evoOnFields(x.found.fields)
  return out
}

// ---- what other players send is untrusted: only known species and moves, numbers in range ----
const evoOnHas = (o, k) => typeof k === "string" && Object.hasOwn(o, k)
const evoOnInt = (x, lo, hi) => Math.min(hi, Math.max(lo, Math.round(+x) || 0))
function evoOnTeam(team) {
  return (Array.isArray(team) ? team : []).slice(0, 6).filter((m) => evoOnHas(pkmn, m?.sp) && pkmn[m.sp].bst)
    .map((m) => ({ sp: m.sp, lvl: evoOnInt(m.lvl, 1, 100), mv: (Array.isArray(m.mv) ? m.mv : []).filter((x) => evoOnHas(move, x)).slice(0, 4), gen: evoOnInt(m.gen, 0, 999) }))
}
function evoOnFriendOf(p) {
  const team = evoOnTeam(p.team)
  return { name: evoSocCleanName(p.name) || t("soc.anon"), code: String(p.code || "").replace(/[^A-Z0-9]/g, "").slice(0, 12), team, av: team[0]?.sp || "pikachu", gen: evoOnInt(p.gen, 0, 999), at: evoOnInt(p.updated, 0, 1e14) }
}
const evoOnRow = (uid, f) => ({ uid, name: evoSocCleanName(f.name), ms: evoOnInt(f.ms, 0, 864e5), team: (Array.isArray(f.team) ? f.team : []).filter((sp) => evoOnHas(pkmn, sp)).slice(0, 6) })

// ---- my public profile ----
function evoOnProfile() {
  const p = evoProfile()
  return { name: p.name || "", code: p.id, team: evoMyTeam().map(({ sp, lvl, mv, gen }) => ({ sp, lvl, mv, gen: Math.round(gen) || 0 })), gen: evoBossTeamGen() || 0 }
}
// force = changed by the player (name, showcase): sent now; otherwise at most once per EVO_ON.every. Unchanged: never.
async function evoOnPublish(force) {
  const uid = evoOnUid()
  if (!uid || !evoProfile().pub) return
  const body = evoOnProfile(), h = JSON.stringify(body), last = evoCloudGet()?.pub
  if (last?.h === h || (!force && last && Date.now() - last.at < EVO_ON.every)) return
  await evoCloudDb("PATCH", `/profiles/${uid}`, { fields: evoOnMap({ ...body, updated: Date.now() }) })
  evoCloudSet(uid, { pub: { h, at: Date.now() } })
}
// The one-time yes: shown in the Friends tab and the boss ranking until given.
function evoOnConsentHtml() {
  return `<div class="evo-ed-box"><h3>${t("on.consentTitle")}</h3><div class="evo-hint">${t("on.consent")}</div>
    <div class="evo-row"><div class="evo-btn" onclick="evoOnAccept()">${t("on.accept")}</div><a class="evo-hint" href="privacy.html" target="_blank">${t("cloud.privacy")}</a></div></div>`
}
async function evoOnAccept() {
  evoProfile().pub = true
  saveGame()
  try {
    await evoOnPublish(true)
    const st = evoBossState()
    if (st.best) await evoOnPostTime(st.week, st.best.ms, st.best.team || evoBossTeamIds())
  } catch (e) { evoOnView.msg = evoCloudText(e) }
  evoOnView.at = evoOnBoard.at = 0
  evoRenderPanel()
}

// ---- friends online ----
const evoOnView = { at: 0, busy: false, msg: "" }
async function evoOnAdd(code) {
  const list = evoState().friends, me = evoOnUid()
  const r = await evoCloudDb("POST", ":runQuery", { structuredQuery: { from: [{ collectionId: "profiles" }], where: { fieldFilter: { field: { fieldPath: "code" }, op: "EQUAL", value: { stringValue: code } } }, limit: 2 } })
  const docs = (r || []).filter((x) => x.document)
  if (!docs.length) return { error: "notFound" }
  // shortcut: codes are random (32^8) but not reserved, so a copied code makes two profiles; refused rather than guessed. Add a codes/{code} collection if it happens.
  if (docs.length > 1) return { error: "twice" }
  const uid = docs[0].document.name.split("/").pop()
  if (uid === me) return { error: "self" }
  if (!/^[A-Za-z0-9]{1,128}$/.test(uid)) return { error: "notFound" }
  if (!list[uid] && Object.keys(list).length >= EVO_SOC.maxFriends) return { error: "full" }
  const old = list[uid]
  list[uid] = { ...evoOnFriendOf(evoOnFields(docs[0].document.fields)), id: uid, uid, online: 1, w: old?.w || 0, l: old?.l || 0, added: old?.added || Date.now() }
  saveGame()
  evoOnView.at = 0 // its boss time comes with the next refresh
  return { ok: true, updated: !!old, friend: list[uid] }
}
// Fresh pseudo, team, GEN and boss time of each online friend, at most once a minute (when the tab is opened).
async function evoOnRefresh(force) {
  if (!evoOnUid() || !evoProfile().pub || evoOnView.busy || (!force && Date.now() - evoOnView.at < EVO_ON.friends)) return
  evoOnView.busy = true; evoOnView.at = Date.now()
  try {
    await evoOnPublish(true)
    const fr = Object.values(evoState().friends).filter((f) => f.online), week = evoWeekIndex()
    const got = await evoOnBatch(fr.flatMap((f) => [`/profiles/${f.uid}`, `/boss/${week}/times/${f.uid}`]))
    for (const f of fr) {
      const p = got[`/profiles/${f.uid}`], tm = got[`/boss/${week}/times/${f.uid}`]
      if (p) Object.assign(f, evoOnFriendOf(p))
      Object.assign(f, { best: tm ? evoOnInt(tm.ms, 0, 864e5) : null, bestWeek: week })
    }
    evoOnView.msg = ""
    saveGame()
  } catch (e) { evoOnView.msg = evoCloudText(e) } finally { evoOnView.busy = false }
  evoRenderPanel()
}
function evoOnFriendsHead() {
  const uid = evoOnUid()
  if (!uid) return `<div class="evo-hint">${t("on.signInFriends")}</div>`
  if (!evoProfile().pub) return evoOnConsentHtml()
  setTimeout(() => evoOnRefresh(), 0)
  const code = evoProfile().id
  return `<div class="evo-ed-box"><h3>${t("on.code")}</h3><div class="evo-hint">${t("on.codeInfo")}</div>
    <input class="evo-soc-code" readonly onclick="this.select()" value="${code}">
    <div class="evo-row"><div class="evo-btn" onclick="navigator.clipboard?.writeText('${code}').then(() => { evoSocView.msg = t('soc.copied'); evoRenderPanel() })">${t("soc.copy")}</div>${evoOnView.msg ? `<span class="evo-hint">${evoEsc(evoOnView.msg)}</span>` : ""}</div></div>`
}
{
  const base = evoFriendsTab
  evoFriendsTab = function () { return evoOnFriendsHead() + base() }
  const add = evoSocDoAdd
  evoSocDoAdd = function () { // an 8-character code is an online code; PK-… codes stay offline
    const raw = String(document.getElementById("evo-soc-paste")?.value || "").toUpperCase().replace(/[\s-]/g, "")
    if (!evoOnUid() || raw.length !== 8 || raw.startsWith("PK")) return add()
    if (!evoProfile().pub) { evoSocView.msg = t("on.needYes"); return evoRenderPanel() }
    evoOnAdd(raw).then((r) => { evoSocView.msg = r.ok ? t(r.updated ? "soc.okUpdated" : "on.added", { name: r.friend.name }) : t("on.err." + r.error) },
      (e) => { evoSocView.msg = evoCloudText(e) }).then(() => evoRenderPanel())
  }
  const name = evoSetName
  evoSetName = function (n) { name(n); evoOnPublish(true).catch(() => {}) }
  const sync = evoCloudSync
  evoCloudSync = async function (...a) { await sync.apply(this, a); try { await evoOnPublish(false) } catch (e) {} } // not worth a message: retried next sync
}

// ---- weekly boss ranking ----
async function evoOnPostTime(week, ms, team) {
  const uid = evoOnUid()
  ms = Math.round(ms)
  if (!uid || !evoProfile().pub || !(ms >= 10000 && ms <= 86400000)) return
  try {
    await evoCloudDb("PATCH", `/boss/${week}/times/${uid}`, { fields: evoOnMap({ name: evoProfile().name || "", ms, team: (team || []).slice(0, 6), at: Date.now() }) })
    evoOnBoard.at = 0
  } catch (e) { if (e.code !== "PERMISSION_DENIED") console.error("Pokechill: boss time", e) } // denied: a better time is already online (another device)
}
const evoOnBoard = { week: -1, at: 0, busy: false, friends: false, top: [], mates: [], mine: null, rank: 0, err: "" }
async function evoOnBoardLoad() {
  const B = evoOnBoard, uid = evoOnUid(), week = evoWeekIndex()
  if (!uid || B.busy) return
  B.busy = true
  try {
    const q = await evoCloudDb("POST", `/boss/${week}:runQuery`, { structuredQuery: { from: [{ collectionId: "times" }], orderBy: [{ field: { fieldPath: "ms" }, direction: "ASCENDING" }], limit: 50 } })
    const top = (q || []).filter((x) => x.document).map((x) => evoOnRow(x.document.name.split("/").pop(), evoOnFields(x.document.fields)))
    const ids = [uid, ...Object.values(evoState().friends).filter((f) => f.online).map((f) => f.uid)]
    const got = await evoOnBatch(ids.map((u) => `/boss/${week}/times/${u}`))
    const mates = ids.filter((u) => got[`/boss/${week}/times/${u}`]).map((u) => evoOnRow(u, got[`/boss/${week}/times/${u}`])).sort((a, b) => a.ms - b.ms)
    const mine = mates.find((r) => r.uid === uid) || null
    let rank = top.findIndex((r) => r.uid === uid) + 1
    if (mine && !rank) {
      const c = await evoCloudDb("POST", `/boss/${week}:runAggregationQuery`, { structuredAggregationQuery: { structuredQuery: { from: [{ collectionId: "times" }], where: { fieldFilter: { field: { fieldPath: "ms" }, op: "LESS_THAN", value: { integerValue: String(mine.ms) } } } }, aggregations: [{ alias: "n", count: {} }] } })
      rank = Number(c?.[0]?.result?.aggregateFields?.n?.integerValue) + 1 || 0
    }
    Object.assign(B, { week, top, mates, mine, rank, err: "" })
  } catch (e) { B.err = evoCloudText(e) } finally {
    if (B.week !== week) Object.assign(B, { top: [], mates: [], mine: null, rank: 0 })
    Object.assign(B, { week, busy: false, at: Date.now() }) // also after a failure: no reload loop, next try in EVO_ON.board
  }
  evoRenderPanel()
}
function evoOnBoardHtml() {
  if (!evoOnUid()) return `<div class="evo-hint">${t("on.signInBoard")}</div>`
  if (!evoProfile().pub) return evoOnConsentHtml()
  const B = evoOnBoard, week = evoWeekIndex(), me = evoOnUid()
  if (!B.busy && (B.week !== week || Date.now() - B.at > EVO_ON.board)) setTimeout(() => evoOnBoardLoad(), 0)
  const rows = B.week === week ? (B.friends ? B.mates : B.top) : []
  return `<div class="evo-ed-box evo-on-board"><h3>${t("on.board")}</h3>
    <div class="evo-row"><div class="evo-btn ${B.friends ? "" : "on"}" onclick="evoOnBoard.friends = false; evoRenderPanel()">${t("on.all")}</div><div class="evo-btn ${B.friends ? "on" : ""}" onclick="evoOnBoard.friends = true; evoRenderPanel()">${t("on.friends")}</div></div>
    ${rows.length ? `<table class="evo-odds">${rows.map((r, i) => `<tr><td>${i + 1}</td><td>${r.uid === me ? "<b>" : ""}${evoEsc(r.name || t("soc.anon"))}${r.uid === me ? "</b>" : ""}</td><td><div class="evo-soc-team">${r.team.map((sp) => evoSprite(sp, 1.4)).join("")}</div></td><td>${evoBossTime(r.ms)}</td></tr>`).join("")}</table>`
      : `<div class="evo-hint">${t(B.busy || B.week !== week ? "on.loading" : "on.empty")}</div>`}
    <div class="evo-hint">${B.mine ? t("on.rank", { n: B.rank || "50+", time: evoBossTime(B.mine.ms) }) : t("on.noRank")}</div>
    ${B.err ? `<div class="evo-hint">${evoEsc(B.err)}</div>` : ""}<div class="evo-hint">${t("on.honest")}</div></div>`
}

// Account deleted (cloud.js): the profile and the boss times go too, in one request.
async function evoOnErase(uid) {
  const now = evoWeekIndex(), writes = [{ delete: `${evoOnRoot()}/profiles/${uid}` }]
  for (let w = Math.max(EVO_BOSS_FIRST_WEEK, now - 498); w <= now; w++) writes.push({ delete: `${evoOnRoot()}/boss/${w}/times/${uid}` }) // 500 writes per request at most: ~9 years of weeks
  await evoCloudDb("POST", ":commit", { writes })
}
