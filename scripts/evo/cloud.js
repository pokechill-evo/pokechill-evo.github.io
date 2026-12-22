// ---- Pokechill Evo: optional account, online copy of the three games (19/12) ----
// Firebase over plain REST, no library. The key below only names the project and is public by design; what protects the
// games is firestore.rules (each player reads and writes their own games only). The password is never stored here.
// Rule of this file: a game on the device or online is never replaced without a choice or a backup copy.
const EVO_CLOUD = {
  key: "AIzaSyAsrIKLcFoKwR0fxfklFlkwDUhk0vlAdIw",
  auth: "https://identitytoolkit.googleapis.com/v1/accounts",
  token: "https://securetoken.googleapis.com/v1/token",
  db: "https://firestore.googleapis.com/v1/projects/pokechill-evo/databases/(default)/documents",
}
const EVO_CLOUD_KEY = "evo.cloud" // {uid, email, refresh, at, base: {slot: {rt, at}}}: what this device last shared, per game
const EVO_CLOUD_EVERY = 10 * 60 * 1000, EVO_CLOUD_HIDDEN = 60 * 60 * 1000 // the free plan has 20 000 writes a day for everyone
const EVO_CLOUD_SMALL = 11 * 60 * 1000 // less than one sync interval of play not shared yet
let evoCloudTok = null, evoCloudBusy = false, evoCloudMode = "", evoCloudMsg = "", evoCloudLast = 0
const evoCloudLater = new Set() // games whose choice was postponed, until the next visit or a manual sync

const evoCloudGet = () => { try { return JSON.parse(localStorage.getItem(EVO_CLOUD_KEY)) } catch (e) { return null } }
function evoCloudSet(uid, patch) { const s = evoCloudGet(); if (s?.uid === uid) localStorage.setItem(EVO_CLOUD_KEY, JSON.stringify({ ...s, ...patch })) } // a sync ending after a sign-out changes nothing
const evoCloudBase = (uid, n, base) => evoCloudSet(uid, { base: { ...evoCloudGet()?.base, [n]: base } })
const evoCloudErr = (code) => Object.assign(new Error(code), { code })

// ---- server ----
async function evoCloudFetch(url, opts) {
  let r
  try { r = await fetch(url, opts) } catch (e) {
    // 22/12: Safari refuses some keepalive sends (a big game, ~60 kB): the same send again without it before saying "offline"
    // 22/12: a school or work filter can block the games server alone while the sign-in works (seen on a managed iPad)
    const off = () => evoCloudErr(url.startsWith(EVO_CLOUD.db) && navigator.onLine !== false && evoCloudTok ? "BLOCKED" : "OFFLINE")
    if (!opts?.keepalive) throw Object.assign(off(), { why: String(e?.message || e) })
    try { r = await fetch(url, { ...opts, keepalive: false }) } catch (e2) { throw Object.assign(off(), { why: String(e2?.message || e2) }) }
  }
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw evoCloudErr(String((url.startsWith(EVO_CLOUD.db) ? j.error?.status : j.error?.message) || r.status).split(/[ :]/)[0])
  return j
}
const evoCloudAuth = (op, body) => evoCloudFetch(`${EVO_CLOUD.auth}:${op}?key=${EVO_CLOUD.key}`, { method: "POST", headers: { "Content-Type": "application/json", "X-Firebase-Locale": evoLang() }, body: JSON.stringify(body) })
async function evoCloudToken() {
  const s = evoCloudGet()
  if (!s) throw evoCloudErr("SIGNED_OUT")
  if (evoCloudTok?.uid === s.uid && evoCloudTok.exp > Date.now() + 60000) return evoCloudTok.v
  try {
    const r = await evoCloudFetch(`${EVO_CLOUD.token}?key=${EVO_CLOUD.key}`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(s.refresh)}` })
    evoCloudTok = { uid: s.uid, v: r.id_token, exp: Date.now() + r.expires_in * 1000 }
    evoCloudSet(s.uid, { refresh: r.refresh_token })
    return evoCloudTok.v
  } catch (e) {
    if (!/^(TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN)$/.test(e.code)) throw e
    evoCloudForget()
    evoToast(t("cloud.e.session"), "", true)
    throw evoCloudErr("SESSION")
  }
}
async function evoCloudDb(method, path, body) {
  const headers = { Authorization: `Bearer ${await evoCloudToken()}` }
  if (body) headers["Content-Type"] = "application/json"
  const text = body && JSON.stringify(body)
  return evoCloudFetch(`${EVO_CLOUD.db}${path}`, { method, headers, body: text, keepalive: !!text && text.length < 20000 }) // shortcut: big games are sent without keepalive, a sync cut by closing the page is redone next visit
}
const evoCloudDoc = (uid, n) => `/players/${uid}/slots/${n}`

// ---- a save <-> base64 bytes (gzip where the browser has it) ----
async function evoCloudPack(text) {
  let b = new TextEncoder().encode(text)
  if (typeof CompressionStream === "function") b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer())
  if (b.length >= 900000) throw evoCloudErr("TOO_BIG")
  let s = ""
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192))
  return btoa(s)
}
async function evoCloudUnpack(b64) {
  const b = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
  if (b[0] !== 0x1f || b[1] !== 0x8b) return new TextDecoder().decode(b)
  if (typeof DecompressionStream !== "function") throw evoCloudErr("OLD_BROWSER")
  return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).text()
}

// ---- games on this device ----
const evoCloudKeyOf = (key, n) => (n === currentSaveSlot() ? key : saveSlotPart(key, n))
const evoCloudRaw = (n) => localStorage.getItem(evoCloudKeyOf(SAVE_KEY, n))
function evoCloudAt(raw) { try { return JSON.parse(raw).__meta?.savedAt || 0 } catch (e) { return 0 } }
function evoCloudBackup(n, text) {
  localStorage.setItem(evoCloudKeyOf(SAVE_BACKUP_KEY, n), text)
  localStorage.setItem(evoCloudKeyOf(SAVE_BACKUP_INFO_KEY, n), JSON.stringify({ reason: "before online sync", at: Date.now() }))
}
function evoCloudCheck(text) {
  let data
  try { data = JSON.parse(text) } catch (e) { throw evoCloudErr("BAD_SAVE") }
  if (!validateSaveData(data).ok) throw evoCloudErr("BAD_SAVE") // damaged, or made by a newer version of the game
}
// Puts an online game in place n. What was there becomes its backup first; if that cannot be written, nothing is replaced.
function evoCloudPut(n, text) {
  evoCloudCheck(text)
  const old = evoCloudRaw(n)
  try {
    if (old) evoCloudBackup(n, old)
    localStorage.setItem(evoCloudKeyOf(SAVE_KEY, n), text)
  } catch (e) { throw evoCloudErr("STORAGE") }
}

// Keeps both: the online game keeps its number (the other devices know it there), the one of this device moves to the
// free place. stay = the game being played is the one further on: it stays on screen and only its number changes.
function evoCloudSplit(n, free, text, stay) {
  evoCloudCheck(text)
  if (evoCloudRaw(free)) throw evoCloudErr("STORAGE")
  const mine = evoCloudRaw(n)
  try {
    if (stay && n === currentSaveSlot()) {
      localStorage.setItem(saveSlotPart(SAVE_KEY, n), text)
      localStorage.setItem(SAVE_SLOT_KEY, String(free))
    } else {
      localStorage.setItem(evoCloudKeyOf(SAVE_KEY, free), mine)
      localStorage.setItem(evoCloudKeyOf(SAVE_KEY, n), text)
    }
  } catch (e) { throw evoCloudErr("STORAGE") }
}

// ---- sync ----
async function evoCloudList(uid) {
  const r = await evoCloudDb("GET", `/players/${uid}/slots?mask.fieldPaths=at&mask.fieldPaths=info`)
  const out = {}
  for (const d of r.documents || []) {
    let info = {}
    try { info = JSON.parse(d.fields.info.stringValue) } catch (e) {}
    out[d.name.split("/").pop()] = { rt: d.updateTime, at: Number(d.fields?.at?.integerValue) || 0, caught: Number(info.caught) || 0, vs: Number(info.vs) || 0 }
  }
  return out
}
// rt = the online version this device knows: if another device wrote in between, the server refuses and nothing is lost.
async function evoCloudPush(uid, n, rt) {
  const raw = evoCloudRaw(n), g = evoSlotInfo(n)
  if (!raw || !g || g.broken) return
  const at = evoCloudAt(raw)
  const fields = { save: { bytesValue: await evoCloudPack(raw) }, at: { integerValue: String(at) }, info: { stringValue: JSON.stringify({ caught: g.caught, vs: g.vs }) } }
  const r = await evoCloudDb("POST", ":commit", { writes: [{ update: { name: EVO_CLOUD.db.split("/v1/")[1] + evoCloudDoc(uid, n), fields }, currentDocument: rt ? { updateTime: rt } : { exists: false } }] })
  evoCloudBase(uid, n, { rt: r.writeResults[0].updateTime || r.commitTime, at })
}
async function evoCloudDownload(uid, n) {
  const d = await evoCloudDb("GET", evoCloudDoc(uid, n))
  return { text: await evoCloudUnpack(d.fields.save.bytesValue), rt: d.updateTime, at: Number(d.fields.at.integerValue) || 0 }
}
// resume = the page was just opened or shown again: "seen" is then the last save from before this visit.
async function evoCloudSync(resume) {
  const st = evoCloudGet()
  if (!st || evoCloudBusy || evoCloudMode || saveBlocked || currentSaveSlot() !== loadedSaveSlot) return
  evoCloudBusy = true
  evoCloudLast = Date.now()
  const uid = st.uid, cur = loadedSaveSlot, seen = resume ? evoCloudAt(evoCloudRaw(cur)) : 0
  let reload = false, asked = false
  const take = async (n) => {
    const d = await evoCloudDownload(uid, n)
    if (evoCloudGet()?.uid !== uid || currentSaveSlot() !== loadedSaveSlot) throw evoCloudErr("SIGNED_OUT")
    if (n === cur) saveGame() // the copy kept as a backup is the very latest
    evoCloudPut(n, d.text)
    evoCloudBase(uid, n, { rt: d.rt, at: d.at })
    if (n === cur) { saveBlocked = true; reload = true } // no autosave may write over it before the page reloads
  }
  evoCloudSay(t("cloud.syncing"))
  try {
    if (!resume || !evoCloudRaw(cur)) saveGame()
    const online = await evoCloudList(uid)
    for (let n = 1; n <= SAVE_SLOTS && !reload; n++) {
      const raw = evoCloudRaw(n), R = online[n], B = evoCloudGet()?.base?.[n]
      const at = n === cur && seen ? seen : evoCloudAt(raw)
      if (!R) { if (raw) await evoCloudPush(uid, n, null); continue }
      if (!raw) { await take(n); continue }
      // 22/12: a game less advanced than the online one (a new game, a reset) is never sent without asking
      if (B && R.rt === B.rt && !evoCloudAhead(R, evoSlotInfo(n) || {})) { if (evoCloudAt(raw) !== B.at) await evoCloudPush(uid, n, R.rt); continue }
      if (B && R.rt === B.rt && evoCloudAt(raw) === B.at) continue
      if (at && R.at === at) { evoCloudBase(uid, n, { rt: R.rt, at }); continue } // the same save, shared another way
      // Only the online game moved on, or this device has a few minutes of older play (kept as the backup).
      // 22/12: never on its own when the game of this device is further on (a game just started had replaced a real one)
      if (B && !evoCloudAhead(evoSlotInfo(n) || {}, R) && (at === B.at || (resume && at > B.at && at - B.at < EVO_CLOUD_SMALL && R.at > at))) {
        await take(n)
        if (reload) evoCloudSet(uid, { note: n }); else evoToast(t("cloud.newer", { n }), "", true) // said after the reload
        continue
      }
      if (evoCloudLater.has(n)) { asked = true; continue }
      const free = [1, 2, 3].find((m) => !evoCloudRaw(m) && !online[m])
      const pick = await evoCloudAsk(n, R, free)
      if (pick === "cloud") await take(n)
      else if (pick === "both") {
        const d = await evoCloudDownload(uid, n)
        if (n === cur) saveGame()
        evoCloudSplit(n, free, d.text, !evoCloudAhead(R, evoSlotInfo(n)))
        if (n === cur) { saveBlocked = true; reload = true }
        evoCloudBase(uid, n, { rt: d.rt, at: d.at })
        await evoCloudPush(uid, free, null)
        online[free] = { rt: evoCloudGet()?.base?.[free]?.rt }
      } else if (pick === "local") {
        const d = await evoCloudDownload(uid, n)
        try { evoCloudBackup(n, d.text) } catch (e) { throw evoCloudErr("STORAGE") }
        await evoCloudPush(uid, n, d.rt)
      } else { evoCloudLater.add(n); asked = true }
    }
    evoCloudSet(uid, { at: Date.now(), n: Object.keys(online).length })
    evoCloudSay(asked ? t("cloud.postponed") : "")
  } catch (e) {
    // Another device wrote at the same moment: nothing was replaced, the next sync sees both versions.
    evoCloudSay(/^(FAILED_PRECONDITION|ALREADY_EXISTS|ABORTED)$/.test(e.code) ? t("cloud.retry") : evoCloudText(e))
  } finally { evoCloudBusy = false }
  if (reload) window.location.reload()
}

const evoCloudAhead = (R, L) => (R.caught - (L?.caught || 0) || R.vs - (L?.vs || 0)) > 0 // the online game is further on
// Two different versions of the same game: the player decides. Resolves to "both", "local", "cloud" or null (later).
function evoCloudAsk(n, R, free) {
  return new Promise((done) => {
    const L = evoSlotInfo(n) || {}, el = document.createElement("div")
    el.id = "evo-cloud-ask"
    el.className = "evo-slots-back"
    el.style.zIndex = 100001 // 22/12: above the language choice of a brand-new device, which hid it
    const go = evoCloudAhead(R, L) // then picking it up is the first answer: a new device usually holds a game just started
    const online = `<button class="evo-btn ${go ? "on" : ""}" data-pick="cloud">${t("cloud.keepOnline")}</button>`
    const side = (title, g) => `<div class="evo-slot"><div><b>${title}</b><p>${t("slot.sum", { caught: g.caught || 0, vs: g.vs || 0 })}</p>${g.at ? `<small>${t("slot.saved", { when: evoSlotWhen(g.at) })}</small>` : ""}</div></div>`
    el.innerHTML = `<div class="evo-tuto-card evo-slots-card"><h3>${t("cloud.askTitle", { n })}</h3><p>${t("cloud.askInfo")}</p>
      ${side(t("cloud.here"), L)}${side(t("cloud.online"), R)}
      <div class="evo-cloud-btns">${go ? online : ""}${free ? `<button class="evo-btn ${go ? "" : "on"}" data-pick="both">${t("cloud.both", { n: free })}</button>` : ""}
        <button class="evo-btn" data-pick="local">${t("cloud.keepHere")}</button>${go ? "" : online}
        <button class="evo-btn" data-pick="">${t("cloud.later")}</button></div><p class="evo-cloud-small">${t("cloud.askBackup")}</p></div>`
    el.onclick = (e) => {
      const b = e.target.closest("[data-pick]")
      if (!b) return
      const less = b.dataset.pick === "local" ? evoCloudAhead(R, L) : b.dataset.pick === "cloud" && evoCloudAhead(L, R) // 22/12: the version further on is about to be replaced
      if (less && !confirm(t("cloud.lessSure", { a: (b.dataset.pick === "local" ? R : L).caught || 0, b: (b.dataset.pick === "local" ? L : R).caught || 0 }))) return
      el.remove(); done(b.dataset.pick || null)
    }
    document.body.appendChild(el)
  })
}

// ---- account ----
// Signed out: the games stay on the device, and what it had shared is remembered, so that signing in again asks nothing.
function evoCloudForget() {
  const s = evoCloudGet()
  if (s) localStorage.setItem(EVO_CLOUD_KEY + ".last", JSON.stringify({ uid: s.uid, base: s.base }))
  localStorage.removeItem(EVO_CLOUD_KEY); evoCloudTok = null; evoCloudMode = ""; evoCloudLater.clear()
}
function evoCloudText(e) {
  const k = { BLOCKED: "blocked", OFFLINE: "offline", EMAIL_EXISTS: "exists", INVALID_LOGIN_CREDENTIALS: "badLogin", EMAIL_NOT_FOUND: "badLogin", INVALID_PASSWORD: "badLogin", INVALID_EMAIL: "badEmail", MISSING_EMAIL: "badEmail", WEAK_PASSWORD: "weak", PASSWORD_DOES_NOT_MEET_REQUIREMENTS: "weak", TOO_MANY_ATTEMPTS_TRY_LATER: "tooMany", RESOURCE_EXHAUSTED: "quota", QUOTA_EXCEEDED: "quota", SESSION: "session", STORAGE: "storage", BAD_SAVE: "badSave", TOO_BIG: "tooBig", OLD_BROWSER: "oldBrowser", PERMISSION_DENIED: "denied" }[e.code]
  if (!k) console.error("Pokechill: online account", e)
  return t("cloud.e." + (k || "other")) + (e.why ? ` (${e.why})` : "") // the browser's own words, for a report
}
function evoCloudSay(msg) { evoCloudMsg = msg; evoCloudDraw() }
async function evoCloudSign(create) {
  const f = document.getElementById("evo-cloud-form")
  if (!f.reportValidity()) return
  const email = f.elements.email.value.trim(), password = f.elements.password.value
  if (create && password.length < 8) return evoCloudNote(t("cloud.e.weak"))
  evoCloudNote(t("cloud.wait"))
  try {
    const r = await evoCloudAuth(create ? "signUp" : "signInWithPassword", { email, password, returnSecureToken: true })
    let last = null
    try { last = JSON.parse(localStorage.getItem(EVO_CLOUD_KEY + ".last")) } catch (e) {}
    localStorage.setItem(EVO_CLOUD_KEY, JSON.stringify({ uid: r.localId, email: r.email || email, refresh: r.refreshToken, base: (last?.uid === r.localId && last.base) || {} }))
    evoCloudTok = { uid: r.localId, v: r.idToken, exp: Date.now() + r.expiresIn * 1000 }
    evoCloudLater.clear()
    evoCloudSay("")
    await evoCloudSync(false)
  } catch (e) { evoCloudNote(evoCloudText(e)) }
}
async function evoCloudReset() {
  const f = document.getElementById("evo-cloud-form")
  if (!f.elements.email.reportValidity()) return
  try { await evoCloudAuth("sendOobCode", { requestType: "PASSWORD_RESET", email: f.elements.email.value.trim() }) } catch (e) { if (e.code !== "EMAIL_NOT_FOUND") return evoCloudNote(evoCloudText(e)) }
  evoCloudNote(t("cloud.resetSent"))
}
async function evoCloudSignOut() {
  if (!confirm(t("cloud.outConfirm"))) return
  await evoCloudSync(false)
  evoCloudForget()
  evoCloudSay("")
}
async function evoCloudDelete() {
  const s = evoCloudGet(), f = document.getElementById("evo-cloud-form")
  if (!s || evoCloudBusy || !f.reportValidity()) return
  evoCloudBusy = true // no sync may put a game back online meanwhile
  evoCloudNote(t("cloud.wait"))
  try {
    const r = await evoCloudAuth("signInWithPassword", { email: s.email, password: f.elements.password.value, returnSecureToken: true })
    evoCloudTok = { uid: r.localId, v: r.idToken, exp: Date.now() + r.expiresIn * 1000 }
    if (typeof evoOnErase === "function") await evoOnErase(r.localId) // public profile and boss times (online.js)
    for (let n = 1; n <= SAVE_SLOTS; n++) await evoCloudDb("DELETE", evoCloudDoc(r.localId, n))
    await evoCloudAuth("delete", { idToken: r.idToken })
    evoCloudForget()
    evoCloudSay(t("cloud.deleted"))
  } catch (e) { evoCloudNote(evoCloudText(e)) } finally { evoCloudBusy = false }
}

// ---- in the "My games" window ----
const evoCloudEsc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
function evoCloudNote(msg) { evoCloudMsg = msg; const el = document.getElementById("evo-cloud-msg"); if (el) el.textContent = msg } // without redrawing a form being filled in
function evoCloudHtml() {
  const s = evoCloudGet(), msg = `<p id="evo-cloud-msg" role="status">${evoCloudEsc(evoCloudMsg)}</p>`
  const pass = `<input name="password" type="password" required autocomplete="current-password" placeholder="${t("cloud.password")}" aria-label="${t("cloud.password")}">`
  const data = `<a href="privacy.html" target="_blank">${t("cloud.privacy")}</a>`
  if (!s) return `<h3>${t("cloud.title")}</h3><p>${t("cloud.info")}</p>
    <form id="evo-cloud-form" onsubmit="event.preventDefault(); evoCloudSign(false)"><input name="email" type="email" required autocomplete="username" placeholder="${t("cloud.email")}" aria-label="${t("cloud.email")}">${pass}
    <div class="evo-cloud-btns"><button class="evo-btn" type="submit">${t("cloud.in")}</button><button class="evo-btn" type="button" onclick="evoCloudSign(true)">${t("cloud.up")}</button></div></form>
    ${msg}<p class="evo-cloud-small"><a href="#" onclick="event.preventDefault(); evoCloudReset()">${t("cloud.forgot")}</a> · ${data}</p>`
  if (evoCloudMode === "del") return `<h3>${t("cloud.del")}</h3><p>${t("cloud.delInfo")}</p>
    <form id="evo-cloud-form" onsubmit="event.preventDefault(); evoCloudDelete()">${pass}
    <div class="evo-cloud-btns"><button class="evo-btn warn" type="submit">${t("cloud.delGo")}</button><button class="evo-btn" type="button" onclick="evoCloudMode = ''; evoCloudSay('')">${t("cloud.cancel")}</button></div></form>${msg}`
  return `<h3>${t("cloud.title")}</h3><p>${evoCloudEsc(s.email)}<br><small>${s.at ? t("cloud.last", { when: evoSlotWhen(s.at), n: s.n ?? Object.keys(s.base || {}).length }) : t("cloud.never")}</small></p>${msg}
    <div class="evo-cloud-btns"><button class="evo-btn" onclick="evoCloudLater.clear(); evoCloudSync(false)">${t("cloud.sync")}</button><button class="evo-btn" onclick="evoCloudSignOut()">${t("cloud.out")}</button></div>
    <p class="evo-cloud-small"><a href="#" onclick="event.preventDefault(); evoCloudMode = 'del'; evoCloudSay('')">${t("cloud.del")}</a> · ${data}</p>`
}
function evoCloudDraw() {
  const box = document.getElementById("evo-cloud-box"), list = document.getElementById("evo-slot-list")
  if (box) box.innerHTML = evoCloudHtml()
  if (list) list.innerHTML = evoSlotsHtml()
}

// When: on opening, when the page is hidden or shown again, and from time to time (rarely while in the background).
window.addEventListener("load", () => {
  const s = evoCloudGet()
  if (s?.note) { evoToast(t("cloud.newer", { n: s.note }), "", true); evoCloudSet(s.uid, { note: 0 }) }
  evoCloudSync(true)
})
document.addEventListener("visibilitychange", () => { if (Date.now() - evoCloudLast > 60 * 1000) evoCloudSync(!document.hidden) })
setInterval(() => { if (Date.now() - evoCloudLast >= (document.hidden ? EVO_CLOUD_HIDDEN : EVO_CLOUD_EVERY)) evoCloudSync(false) }, 60 * 1000)
