// Online account: two "devices" (two booted games) share one server. No test may lose a game.
// By default the server is the small stand-in below. With FIREBASE_EMULATOR=1 the same tests run against the official
// emulator (auth on 9099, firestore on 8080, with firestore.rules), which also checks the real rules.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { bootGame } = require("../tools/harness");

const fixture = (n) => fs.readFileSync(path.join(__dirname, "fixtures", n), "utf8");
const EMU = !!process.env.FIREBASE_EMULATOR;

function fakeServer() {
  const users = {}, docs = {}; // users: email -> password; uid = the email without its symbols (like a real uid)
  let tick = 0;
  const res = (status, j) => ({ ok: status < 400, status, json: async () => j });
  const err = (status, name) => res(status, { error: { code: status, message: name, status: name } });
  const doc = (p) => ({ name: "projects/x/databases/(default)/documents/" + p, fields: docs[p].fields, updateTime: docs[p].rt });
  const id = (m) => m.replace(/[^A-Za-z0-9]/g, "");
  const val = (v) => v && (v.integerValue !== undefined ? Number(v.integerValue) : v.stringValue);
  // A small copy of firestore.rules (the emulator checks the real ones).
  const only = (f, keys) => Object.keys(f).every((k) => keys.includes(k));
  const str = (v, n) => typeof v?.stringValue === "string" && v.stringValue.length <= n, int = (v) => v?.integerValue !== undefined, list = (v, n) => v?.arrayValue && (v.arrayValue.values || []).length <= n;
  function allowed(p, auth, f) { // f = fields written, null for a read or a delete
    const seg = p.split("/");
    if (seg[0] === "players") return auth === seg[1] && (!f || (["1", "2", "3"].includes(seg[3]) && only(f, ["save", "at", "info"]) && f.save?.bytesValue && f.save.bytesValue.length < 1200000));
    if (seg[0] === "profiles" && seg.length === 2) return f === undefined ? !!auth : auth === seg[1] && (!f || (only(f, ["name", "code", "team", "gen", "updated"]) && str(f.name, 16) && str(f.code, 12) && list(f.team, 6) && int(f.gen) && int(f.updated)));
    if (seg[0] === "boss" && seg[2] === "times" && seg.length === 4) return f === undefined ? !!auth : auth === seg[3] && (!f || (only(f, ["name", "ms", "team", "at"]) && str(f.name, 16) && int(f.ms) && val(f.ms) >= 10000 && val(f.ms) <= 86400000 && list(f.team, 6) && int(f.at) && (!docs[p] || val(f.ms) < val(docs[p].fields.ms))));
    return false;
  }
  function query(parent, q) {
    let out = Object.keys(docs).filter((k) => k.startsWith(parent) && k.slice(parent.length).split("/").length === 2 && k.slice(parent.length).split("/")[0] === q.from[0].collectionId);
    const w = q.where?.fieldFilter;
    if (w) out = out.filter((k) => w.op === "EQUAL" ? val(docs[k].fields[w.field.fieldPath]) === val(w.value) : val(docs[k].fields[w.field.fieldPath]) < val(w.value));
    if (q.orderBy) out.sort((a, b) => val(docs[a].fields.ms) - val(docs[b].fields.ms));
    return q.limit ? out.slice(0, q.limit) : out;
  }
  return async (url, o) => {
    const u = new URL(url), body = o.body && o.headers["Content-Type"].includes("json") ? JSON.parse(o.body) : null;
    const session = (m) => ({ localId: id(m), email: m, idToken: id(m), refreshToken: m, expiresIn: "3600" });
    if (u.pathname.endsWith(":signUp")) { if (users[body.email]) return err(400, "EMAIL_EXISTS"); users[body.email] = body.password; return res(200, session(body.email)); }
    if (u.pathname.endsWith(":signInWithPassword")) return users[body.email] === body.password ? res(200, session(body.email)) : err(400, "INVALID_LOGIN_CREDENTIALS");
    if (u.pathname.endsWith(":delete")) { for (const m in users) if (id(m) === body.idToken) delete users[m]; return res(200, {}); }
    if (u.pathname.endsWith("/token")) { const m = new URLSearchParams(o.body).get("refresh_token"); return users[m] ? res(200, { id_token: id(m), refresh_token: m, expires_in: "3600" }) : err(400, "USER_NOT_FOUND"); }
    const auth = Object.keys(users).map(id).find((x) => o.headers.Authorization === `Bearer ${x}`) || null;
    const [, rest] = decodeURIComponent(u.pathname).split("/documents"), [where, op] = rest.replace(/^\//, "").split(":");
    const name = (n) => n.split("/documents/")[1];
    if (op === "commit") {
      const writes = body.writes.map((w) => ({ w, p: name(w.update?.name || w.delete) }));
      for (const { w, p } of writes) {
        if (!allowed(p, auth, w.delete ? null : w.update.fields)) return err(403, "PERMISSION_DENIED");
        const { updateTime: rt, exists } = w.currentDocument || {};
        if (exists === false && docs[p]) return err(409, "ALREADY_EXISTS");
        if (rt && docs[p]?.rt !== rt) return err(400, "FAILED_PRECONDITION");
      }
      for (const { w, p } of writes) if (w.delete) delete docs[p]; else docs[p] = { fields: w.update.fields, rt: `t${++tick}` };
      return res(200, { writeResults: writes.map(({ p }) => ({ updateTime: docs[p]?.rt })), commitTime: `t${tick}` });
    }
    if (op === "batchGet") {
      const ps = body.documents.map(name);
      if (ps.some((p) => !allowed(p, auth))) return err(403, "PERMISSION_DENIED");
      return res(200, ps.map((p) => (docs[p] ? { found: doc(p) } : { missing: p })));
    }
    if (op === "runQuery" || op === "runAggregationQuery") {
      const q = body.structuredQuery || body.structuredAggregationQuery.structuredQuery, parent = where ? where + "/" : "";
      if (!allowed(parent + q.from[0].collectionId + "/x", auth)) return err(403, "PERMISSION_DENIED");
      const hits = query(parent, q);
      return res(200, op === "runQuery" ? (hits.length ? hits.map((p) => ({ document: doc(p) })) : [{ readTime: "t" }]) : [{ result: { aggregateFields: { n: { integerValue: String(hits.length) } } } }]);
    }
    const p = where;
    if (o.method === "GET" && p.endsWith("/slots")) return auth === p.split("/")[1] ? res(200, { documents: Object.keys(docs).filter((k) => k.startsWith(p + "/")).map(doc) }) : err(403, "PERMISSION_DENIED");
    if (!allowed(p, auth, o.method === "PATCH" ? body.fields : o.method === "DELETE" ? null : undefined)) return err(403, "PERMISSION_DENIED");
    if (o.method === "GET") return docs[p] ? res(200, doc(p)) : err(404, "NOT_FOUND");
    if (o.method === "DELETE") { delete docs[p]; return res(200, {}); }
    docs[p] = { fields: body.fields, rt: `t${++tick}` }; // PATCH without precondition: create or replace
    return res(200, doc(p));
  };
}

async function device(server, opts) {
  const g = await bootGame(opts), w = g.window;
  assert.deepEqual(g.errors, []);
  w.fetch = (url, o) => server(url, o);
  w.confirm = () => true;
  Object.assign(w, { TextEncoder, TextDecoder });
  if (EMU) w.eval(`EVO_CLOUD.auth = "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts"; EVO_CLOUD.token = "http://127.0.0.1:9099/securetoken.googleapis.com/v1/token"; EVO_CLOUD.db = "http://127.0.0.1:8080/v1/projects/pokechill-evo/databases/(default)/documents"`);
  return {
    w, close: g.close,
    async sign(email, password, create) {
      w.eval("evoSlotsOpen()");
      const f = w.document.getElementById("evo-cloud-form");
      f.reportValidity = () => true; f.elements.email.value = email; f.elements.password.value = password;
      await w.eval(`evoCloudSign(${create})`);
    },
    sync: (resume = false) => w.eval(`evoCloudSync(${resume})`),
    async click(pick) { // answers the "two versions" window, after checking that it shows up
      for (let i = 0; i < 2000 && !w.document.getElementById("evo-cloud-ask"); i++) await new Promise((r) => setTimeout(r, 10));
      const b = w.document.querySelector(`#evo-cloud-ask [data-pick="${pick}"]`);
      assert.ok(b, `choice "${pick}" offered`); b.click();
    },
    play(k) { w.eval(`item.rareCandy.got = ${k}; saveGame()`); }, // a visible change in the game
    candy: (key = "gameData") => JSON.parse(w.localStorage.getItem(key)).rareCandy.got,
    msg: () => w.eval("evoCloudMsg"),
    storage: () => Object.fromEntries(Object.entries(w.localStorage)),
  };
}
let mailN = 0;
const newMail = () => `player${Date.now()}${++mailN}@example.com`;
const PASS = "test-only-password";
const server = () => (EMU ? (url, o) => fetch(url, { ...o, keepalive: undefined }) : fakeServer());

test("account: a new account keeps the game of the device and a second, empty device gets it", async () => {
  const s = server(), mail = newMail();
  const a = await device(s, { save: fixture("save-v5.0-midgame.json") });
  a.play(41);
  const before = a.w.localStorage.getItem("gameData");
  await a.sign(mail, PASS, true);
  assert.equal(a.msg(), "");
  assert.equal(a.candy(), 41);
  assert.deepEqual(Object.keys(JSON.parse(a.w.localStorage.getItem("gameData"))), Object.keys(JSON.parse(before)), "the local game is untouched");
  assert.ok(!JSON.stringify(a.storage()).includes(PASS), "the password is never stored");

  const b = await device(s, {});
  await b.sign(mail, "wrong-password", false);
  assert.match(b.msg(), /Wrong email/);
  assert.equal(b.w.localStorage.getItem("evo.cloud"), null);
  await b.sign(mail, PASS, false);
  assert.equal(b.candy(), 41, "the second device received the game");
  assert.ok(b.w.eval("saveBlocked"), "no autosave before the reload");
  a.close(); b.close();
});

test("account: signing in with another game on the device asks, and 'keep both' loses neither", async () => {
  const s = server(), mail = newMail();
  const a = await device(s, { save: fixture("save-v5.0-midgame.json") });
  a.play(41); await a.sign(mail, PASS, true);
  const b = await device(s, { save: fixture("save-v5.0-starter.json") });
  b.play(7);
  const done = b.sign(mail, PASS, false);
  await b.click("both"); await done;
  assert.equal(b.msg(), "");
  assert.equal(b.candy(), 41, "the game that is further on is the one on screen");
  assert.equal(b.w.eval("currentSaveSlot()"), 1, "with the same number as online");
  assert.equal(b.candy("gameData_slot2"), 7, "the one of this device is game 2");
  const b2 = await device(s, { storage: b.storage() }); // the reload: nothing more to ask
  await b2.sync(true);
  assert.equal(b2.msg(), ""); assert.ok(b2.candy() >= 41); assert.equal(b2.candy("gameData_slot2"), 7);
  // Device A sees no change in its game 1, and receives game 2.
  await a.sync();
  assert.ok(a.candy() >= 41, "its own game, which went on by itself"); assert.equal(a.candy("gameData_slot2"), 7);
  // Both are online too: a third, empty device gets the two games.
  const c = await device(s, {});
  await c.sign(mail, PASS, false);
  assert.ok(c.candy() >= 41);
  const c2 = await device(s, { storage: c.storage() });
  await c2.sync(true);
  assert.equal(c2.candy("gameData_slot2"), 7);
  for (const d of [a, b, b2, c, c2]) d.close();
});

test("account: 'keep both' on the device that is further on does not interrupt its game", async () => {
  const s = server(), mail = newMail();
  const a = await device(s, { save: fixture("save-v5.0-starter.json") });
  a.play(7); await a.sign(mail, PASS, true);
  const b = await device(s, { save: fixture("save-v5.0-midgame.json") });
  b.play(41);
  const done = b.sign(mail, PASS, false);
  await b.click("both"); await done;
  assert.equal(b.msg(), ""); assert.ok(b.candy() >= 41);
  assert.equal(b.w.eval("currentSaveSlot()"), 2); assert.equal(b.candy("gameData_slot1"), 7);
  a.close(); b.close();
});

test("account: a game just started online never replaces on its own a game further on", async () => {
  const s = server(), mail = newMail();
  const a = await device(s, { save: fixture("save-v5.0-midgame.json") });
  a.play(41); await a.sign(mail, PASS, true);
  const b = await device(s, { save: fixture("save-v5.0-starter.json") });
  b.play(7);
  const done = b.sign(mail, PASS, false);
  await b.click("local"); await done; // the small game goes online
  const a2 = await device(s, { storage: a.storage() }); // device A, not played since
  const sync = a2.sync(true);
  await a2.click(""); await sync;
  assert.ok(a2.candy() >= 41, "the real game stays (the game may earn one more while it runs)");
  a.close(); b.close(); a2.close();
});

test("account: a game started again on a device never goes online over the real one; backups can be restored", async () => {
  const s = server(), mail = newMail();
  const a = await device(s, { save: fixture("save-v5.0-midgame.json") });
  a.play(41); await a.sign(mail, PASS, true);
  a.w.localStorage.setItem("gameData", fixture("save-v5.0-starter.json")); // a game started over on the same device
  const a2 = await device(s, { storage: a.storage() });
  const sync = a2.sync(); await a2.click(""); await sync;
  const c = await device(s, {}); await c.sign(mail, PASS, false);
  assert.ok(c.candy() >= 41, "online, the real game is still there");
  // the backup of each game is shown and comes back with one tap
  a2.w.localStorage.setItem("gameData_backup_slot2", a2.w.localStorage.getItem("gameData_slot2") || fixture("save-v5.0-midgame.json"));
  a2.w.eval("evoSlotsOpen()");
  assert.match(a2.w.document.getElementById("evo-slot-list").innerHTML, /Backup: \d+ Pokémon/);
  a2.w.eval("evoSlotRestore(2)");
  assert.ok(a2.w.localStorage.getItem("gameData_slot2"));
  for (const d of [a, a2, c]) d.close();
});

test("account: a brand-new device can sign in before starting a game, and a refusal by the server is said", async () => {
  const d = await device(async (url) => url.includes(":signIn")
    ? { ok: true, status: 200, json: async () => ({ localId: "u", email: "u@example.com", idToken: "i", refreshToken: "r", expiresIn: "3600" }) }
    : { ok: false, status: 403, json: async () => ({ error: { status: "PERMISSION_DENIED" } }) }, {});
  const back = d.w.document.getElementById("evo-slot-back");
  assert.ok(back, "a button on the very first screen");
  assert.match(back.textContent, /account/);
  await d.sign("u@example.com", PASS, false);
  assert.match(d.msg(), /refuses/);
  d.close();
});

test("account: the version not kept becomes the backup, and 'later' changes nothing", async () => {
  const s = server(), mail = newMail();
  const a = await device(s, { save: fixture("save-v5.0-midgame.json") });
  a.play(41); await a.sign(mail, PASS, true);
  for (const [pick, here, backup] of [["", 7, null], ["cloud", 41, 7], ["local", 7, 41]]) {
    const b = await device(s, { save: fixture("save-v5.0-starter.json") });
    b.play(7);
    const done = b.sign(mail, PASS, false);
    await b.click(pick); await done;
    assert.equal(b.candy(), here, pick);
    if (pick) assert.equal(b.msg(), "");
    if (backup !== null) assert.equal(b.candy("gameData_backup"), backup, pick + " backup");
    else assert.match(b.msg(), /two versions/);
    b.close();
  }
  a.close();
});

test("account: the newer game follows the player from one device to the other; real conflicts ask", async () => {
  const s = server(), mail = newMail();
  const a = await device(s, { save: fixture("save-v5.0-midgame.json") });
  a.play(1); await a.sign(mail, PASS, true);
  const b0 = await device(s, {});
  await b0.sign(mail, PASS, false);
  const b = await device(s, { storage: b0.storage() }); // the reload
  b.play(2); await b.sync();
  // Device A is opened again with the game it had already shared: it just takes the newer one.
  const a2 = await device(s, { storage: a.storage() });
  await a2.sync(true);
  assert.equal(a2.candy(), 2); assert.equal(a2.candy("gameData_backup"), 1);
  // Both play on: device A must ask instead of writing over device B.
  const a3 = await device(s, { storage: a2.storage() });
  a3.play(30); b.play(20); await b.sync();
  const done = a3.sync();
  await a3.click(""); await done;
  assert.equal(a3.candy(), 30);
  const c = await device(s, {});
  await c.sign(mail, PASS, false);
  assert.equal(c.candy(), 20, "online, device B's game was not replaced");
  for (const d of [a, b0, b, a2, a3, c]) d.close();
});

test("account: a write by another device in the middle of a sync is refused, offline and damaged games replace nothing", async () => {
  const s = server(), mail = newMail();
  const a = await device(s, { save: fixture("save-v5.0-midgame.json") });
  a.play(1); await a.sign(mail, PASS, true);
  const uid = a.w.eval("evoCloudGet().uid"), rt = a.w.eval("evoCloudGet().base[1].rt");
  a.play(2); await a.sync(); assert.equal(a.msg(), "");
  a.play(3);
  await assert.rejects(a.w.eval(`evoCloudPush(${JSON.stringify(uid)}, 1, ${JSON.stringify(rt)})`), (e) => /FAILED_PRECONDITION|ABORTED/.test(e.code));
  a.w.fetch = async () => { throw new Error("Load failed"); };
  await a.sync();
  assert.match(a.msg(), /blocks the games server.*\(Load failed\)/, "a filter blocking only the games server is said (22/12, managed iPad)");
  Object.defineProperty(a.w.navigator, "onLine", { value: false, configurable: true });
  await a.sync();
  assert.match(a.msg(), /No connection/);
  assert.equal(a.candy(), 3);
  const raw = a.w.localStorage.getItem("gameData");
  for (const bad of ["{not json", JSON.stringify({ saved: {}, __meta: { format: 99 } })]) assert.throws(() => a.w.eval(`evoCloudPut(1, ${JSON.stringify(bad)})`));
  assert.equal(a.w.localStorage.getItem("gameData"), raw);
  a.close();
});

test("account: signing out or deleting the account keeps the games of the device; texts exist in both languages", async () => {
  const s = server(), mail = newMail();
  const a = await device(s, { save: fixture("save-v5.0-midgame.json") });
  a.play(5); await a.sign(mail, PASS, true);
  await a.w.eval("evoCloudSignOut()");
  assert.equal(a.w.localStorage.getItem("evo.cloud"), null); assert.equal(a.candy(), 5);
  await a.sign(mail, PASS, false);
  a.w.eval("evoCloudMode = 'del'; evoCloudSay('')");
  const f = a.w.document.getElementById("evo-cloud-form");
  f.reportValidity = () => true; f.elements.password.value = PASS;
  await a.w.eval("evoCloudDelete()");
  assert.match(a.msg(), /deleted/);
  assert.equal(a.candy(), 5);
  await a.sign(mail, PASS, false);
  assert.match(a.msg(), /Wrong email/, "the account is gone");
  for (const l of ["fr", "en"]) {
    a.w.eval(`localStorage.setItem("evo.lang", "${l}")`);
    const src = fs.readFileSync(path.join(__dirname, "..", "scripts", "evo", "cloud.js"), "utf8");
    for (const [, k] of src.matchAll(/t\("((?:cloud|slot)\.[\w.]*\w)"/g)) assert.notEqual(a.w.eval(`t("${k}")`), k, `${l} ${k}`);
    assert.ok(!/undefined|cloud\.\w+</.test(a.w.eval("evoCloudHtml()")));
  }
  a.close();
});

test("account: nobody reads or writes another player's games", { skip: !EMU && "needs the Firebase emulator" }, async () => {
  const s = server(), m1 = newMail(), m2 = newMail();
  const a = await device(s, { save: fixture("save-v5.0-midgame.json") });
  await a.sign(m1, PASS, true);
  const b = await device(s, { save: fixture("save-v5.0-starter.json") });
  await b.sign(m2, PASS, true);
  const uid = a.w.eval("evoCloudGet().uid"), denied = (p) => assert.rejects(p, (e) => e.code === "PERMISSION_DENIED");
  const save = `{ fields: { save: { bytesValue: "AAAA" } } }`;
  await denied(b.w.eval(`evoCloudDb("GET", "/players/${uid}/slots")`));
  await denied(b.w.eval(`evoCloudDb("GET", "/players/${uid}/slots/1")`));
  await denied(b.w.eval(`evoCloudDb("PATCH", "/players/${uid}/slots/1", ${save})`));
  await denied(b.w.eval(`evoCloudDb("DELETE", "/players/${uid}/slots/1")`));
  await denied(a.w.eval(`evoCloudDb("PATCH", "/players/${uid}/slots/4", ${save})`));
  await denied(a.w.eval(`evoCloudDb("PATCH", "/players/${uid}/slots/2", { fields: { save: { bytesValue: "AAAA" }, other: { stringValue: "x" } } })`));
  await denied(a.w.eval(`evoCloudDb("PATCH", "/players/${uid}/slots/2", { fields: { save: { bytesValue: btoa("x".repeat(900000)) } } })`));
  await denied(a.w.eval(`evoCloudDb("PATCH", "/players/${uid}", ${save})`));
  a.close(); b.close();
});

// ---- online friends and weekly boss ranking (lot 85) ----
test("online: a friend added by code sees the live profile, the boss ranking is ordered, nobody writes another player's data", { timeout: 120000 }, async () => {
  const s = server(), m1 = newMail(), m2 = newMail(), W = 100000 + Math.floor(Math.random() * 1e8); // a week of its own: the emulator keeps earlier runs
  const a = await device(s, { save: fixture("save-v5.0-midgame.json") });
  const b = await device(s, { save: fixture("save-v5.0-starter.json") });
  for (const d of [a, b]) d.w.eval(`evoWeekIndex = () => ${W}`);
  await a.sign(m1, PASS, true); await b.sign(m2, PASS, true);
  a.w.eval(`evoProfile().name = "Ondine"; saved.previewTeams ||= {}; saved.currentPreviewTeam ||= "preview1"; const cur = (saved.previewTeams[saved.currentPreviewTeam] ||= {}); cur.slot1 = { pkmn: "starmie" }; cur.slot2 = { pkmn: "psyduck" }`);
  assert.match(a.w.eval("evoFriendsTab()"), /real name/, "the yes is asked before anything is public");
  assert.match(a.w.eval("evoBossHtml()"), /real name/);
  const codeA = a.w.eval("evoProfile().id"), uidA = a.w.eval("evoCloudGet().uid"), uidB = b.w.eval("evoCloudGet().uid");
  assert.equal((await b.w.eval(`evoOnAccept().then(() => evoOnAdd(${JSON.stringify(codeA)}))`)).error, "notFound", "no profile before the yes");
  await a.w.eval("evoOnAccept()"); await b.w.eval("evoOnAccept()");
  const r = await b.w.eval(`evoOnAdd(${JSON.stringify(codeA)})`);
  assert.equal(r.ok, true); assert.equal(r.friend.name, "Ondine");
  const teamA = a.w.eval("JSON.stringify(evoMyTeam().map((m) => m.sp))");
  assert.ok(JSON.parse(teamA).length > 0);
  assert.equal(JSON.stringify(r.friend.team.map((m) => m.sp)), teamA, "the friend's showcase team");
  assert.equal((await b.w.eval(`evoOnAdd(${JSON.stringify(b.w.eval("evoProfile().id"))})`)).error, "self");
  assert.equal((await b.w.eval(`evoOnAdd("ZZZZZZZZ")`)).error, "notFound");
  // the friend changes name and team: seen at the next refresh
  await a.w.eval(`(() => { const cur = saved.previewTeams[saved.currentPreviewTeam]; for (let i = 2; i <= 6; i++) cur["slot" + i] = {}; evoSetName("Ondine2"); return evoOnPublish(true) })()`);
  await b.w.eval("evoOnRefresh(true)");
  const f = JSON.parse(b.w.eval(`JSON.stringify(evoState().friends[${JSON.stringify(uidA)}])`));
  assert.equal(f.name, "Ondine2"); assert.equal(f.team.length, 1); assert.equal(f.team[0].sp, JSON.parse(teamA)[0]);
  assert.match(b.w.eval("evoFriendsTab()"), /Ondine2[\s\S]*online/);
  b.w.eval(`for (const id of ["preview-team-exit","team-menu","menu-button-parent","explore-menu"]) if (!document.getElementById(id)) document.body.insertAdjacentHTML("beforeend", '<div id="' + id + '"></div>')`);
  assert.equal(b.w.eval(`evoFriendBattle(${JSON.stringify(uidA)})`), true);
  assert.equal(b.w.eval("areas.evoFriend.team.slot1.id"), f.team[0].sp, "the friendly battle fights the live team");
  // weekly boss times: only a better one replaces the old one; the ranking is ordered
  await a.w.eval(`evoOnPostTime(${W}, 30000, ["pikachu"])`);
  await b.w.eval(`evoOnPostTime(${W}, 20000, [])`);
  await a.w.eval(`evoOnPostTime(${W}, 40000, [])`);
  await a.w.eval("evoOnBoardLoad()");
  const board = (d) => JSON.parse(d.w.eval("JSON.stringify(evoOnBoard)"));
  let B = board(a);
  assert.equal(B.err, "");
  assert.deepEqual(B.top.map((x) => [x.uid, x.ms]), [[uidB, 20000], [uidA, 30000]]);
  assert.equal(B.rank, 2); assert.deepEqual(B.top[1].team, ["pikachu"]);
  assert.deepEqual(B.mates.map((x) => x.uid), [uidA], "A has no friend");
  await b.w.eval("evoOnBoardLoad()"); B = board(b);
  assert.deepEqual(B.mates.map((x) => x.uid), [uidB, uidA], "friends filter");
  assert.equal(await b.w.eval(`evoOnView.at = 0, evoOnRefresh(true).then(() => evoState().friends[${JSON.stringify(uidA)}].best)`), 30000, "the friend's best time this week");
  assert.match(b.w.eval("evoBossHtml()"), /Ondine2[\s\S]*0:30\.0/);
  // the rules
  const denied = (p) => assert.rejects(p, (e) => e.code === "PERMISSION_DENIED");
  const prof = (o) => `{ fields: evoOnMap(Object.assign({ name: "x", code: "ABCDEFGH", team: [], gen: 1, updated: 1 }, ${JSON.stringify(o)})) }`;
  const time = (o) => `{ fields: evoOnMap(Object.assign({ name: "x", ms: 15000, team: [], at: 1 }, ${JSON.stringify(o)})) }`;
  await denied(b.w.eval(`evoCloudDb("PATCH", "/profiles/${uidA}", ${prof({})})`));
  await denied(b.w.eval(`evoCloudDb("DELETE", "/profiles/${uidA}")`));
  await denied(b.w.eval(`evoCloudDb("PATCH", "/boss/${W}/times/${uidA}", ${time({ ms: 15000 })})`));
  await denied(a.w.eval(`evoCloudDb("PATCH", "/profiles/${uidA}", ${prof({ name: "x".repeat(17) })})`));
  await denied(a.w.eval(`evoCloudDb("PATCH", "/profiles/${uidA}", ${prof({ team: [1, 2, 3, 4, 5, 6, 7] })})`));
  await denied(a.w.eval(`evoCloudDb("PATCH", "/profiles/${uidA}", ${prof({ email: "a@b.c" })})`));
  await denied(a.w.eval(`evoCloudDb("PATCH", "/boss/${W}/times/${uidA}", ${time({ ms: 9999 })})`));
  await denied(a.w.eval(`evoCloudDb("PATCH", "/boss/${W}/times/${uidA}", ${time({ ms: 86400001 })})`));
  await denied(a.w.eval(`evoCloudDb("PATCH", "/boss/${W}/times/${uidA}", ${time({ ms: 25000, extra: 1 })})`));
  await denied(a.w.eval(`evoCloudDb("PATCH", "/boss/${W}/times/${uidA}", ${time({ ms: 35000 })})`), "a worse time never replaces the best");
  await a.w.eval(`evoCloudDb("PATCH", "/boss/${W}/times/${uidA}", ${time({ ms: 25000 })})`); // a better one does
  // deleting the account erases the profile and the times
  a.w.eval("evoSlotsOpen(); evoCloudMode = 'del'; evoCloudSay('')");
  const form = a.w.document.getElementById("evo-cloud-form");
  form.reportValidity = () => true; form.elements.password.value = PASS;
  await a.w.eval("evoCloudDelete()");
  assert.match(a.msg(), /deleted/);
  await b.w.eval("evoOnBoardLoad()");
  assert.deepEqual(board(b).top.map((x) => x.uid), [uidB]);
  assert.equal((await b.w.eval(`evoOnAdd(${JSON.stringify(codeA)})`)).error, "notFound");
  a.close(); b.close();
});

test("online: without an account the friends tab and the boss work offline and no server is called", async () => {
  let calls = 0;
  const d = await device(async () => { calls++; throw new Error("no server"); }, { save: fixture("save-v5.0-midgame.json") });
  assert.match(d.w.eval("evoFriendsTab()"), /With an account[\s\S]*PK-/);
  assert.match(d.w.eval("evoBossHtml()"), /Sign in/);
  d.w.eval(`evoSetName("Misty"); evoProfile().pub = true`);
  await d.w.eval("evoOnPublish(true)"); await d.w.eval(`evoOnPostTime(evoWeekIndex(), 30000, [])`); await d.w.eval("evoOnRefresh(true)"); await d.w.eval("evoOnBoardLoad()");
  d.w.document.body.insertAdjacentHTML("beforeend", '<input id="evo-soc-paste" value="ABCDEFGH">');
  d.w.eval("evoSocDoAdd()");
  assert.match(d.w.eval("evoSocView.msg"), /not a friend code/, "an 8-character code is read as an offline code");
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(calls, 0);
  for (const l of ["fr", "en"]) {
    d.w.eval(`localStorage.setItem("evo.lang", "${l}")`);
    const src = fs.readFileSync(path.join(__dirname, "..", "scripts", "evo", "online.js"), "utf8") + fs.readFileSync(path.join(__dirname, "..", "scripts", "evo", "social.js"), "utf8");
    for (const [, k] of src.matchAll(/t\("(on\.[\w.]*\w)"/g)) assert.notEqual(d.w.eval(`t("${k}")`), k, `${l} ${k}`);
    for (const k of ["notFound", "twice", "self", "full"]) assert.notEqual(d.w.eval(`t("on.err.${k}")`), `on.err.${k}`);
  }
  d.close();
});
