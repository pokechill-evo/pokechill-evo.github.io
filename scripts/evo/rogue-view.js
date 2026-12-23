// ---- Pokechill Evo: Wild Expedition, the drawing (rules: rogue.js) ----
// One canvas over the game: painted ground, trees and rocks, water, day and night, fog, and the choices in a sheet at the
// bottom. Nothing here decides anything: it reads evoRg().run, walks with evoWxStep and answers with evoWxChoose.
const evoWxView = (() => {
  const { w: W, h: H } = EVO_WX, A = 24, T = 48
  const LOOK = {
    forest: { g: [[92, 156, 84], [84, 146, 78], [104, 168, 90]], path: [206, 178, 124], edge: [164, 134, 88], liq: [70, 140, 196], foam: [196, 232, 240], fog: [24, 36, 44], bug: "leaf", dark: 0, night: "12,16,52" },
    cave: { g: [[98, 88, 104], [90, 80, 96], [108, 98, 114]], path: [146, 132, 134], edge: [74, 64, 80], liq: [52, 110, 140], foam: [120, 220, 220], fog: [22, 18, 32], bug: "dust", dark: 0.45, night: "12,16,52" },
    volcano: { g: [[104, 72, 66], [94, 64, 60], [116, 82, 72]], path: [164, 118, 92], edge: [78, 48, 46], liq: [240, 120, 40], foam: [255, 220, 110], fog: [34, 18, 22], bug: "ember", dark: 0.15, night: "40,8,20" } }
  const IMG = {}, soft = new Map(), $ = (q) => el.querySelector(q)
  let el, cv, g, run, Z, zone, raf = 0, last = 0, acc = 0, path = [], camX = 0, camY = 0, ground, props, fogA, parts, fog, nt, floats = [], sheetKey = "", bang = null, sayT, mt = 0, cols

  // ---- images, trimmed of their empty border so that everything stands on its tile ----
  const load = (k) => IMG[k] || (IMG[k] = null, new Promise((r) => {
    const i = new Image()
    i.onerror = () => r()
    i.onload = () => {
      const c = document.createElement("canvas"); c.width = i.width; c.height = i.height
      const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(i, 0, 0)
      let a = 0, b = 0, e = i.width - 1, f = i.height - 1
      try {
        const d = x.getImageData(0, 0, i.width, i.height).data; a = i.width; b = i.height; e = f = 0
        for (let Y = 0; Y < i.height; Y++) for (let X = 0; X < i.width; X++) if (d[(Y * i.width + X) * 4 + 3] > 20) { a = Math.min(a, X); b = Math.min(b, Y); e = Math.max(e, X); f = Math.max(f, Y) }
      } catch (err) {} // opened as a local file: the image is used as it is
      const o = document.createElement("canvas"); o.width = e - a + 1; o.height = f - b + 1; o.getContext("2d").drawImage(c, -a, -b); IMG[k] = o; r()
    }
    i.src = evoWxImg(k)
  }))
  const need = () => ["brendan", "gift", "bottleCap", "maxPotion", "rareCandy", "ancientKeystone", ...run.ents.map((e) => e.s).filter(Boolean), ...run.team.map((m) => m.sp)].forEach(load)

  // ---- the ground, painted pixel by pixel: soft borders instead of square tiles ----
  function paint() {
    const rnd = evoWxRnd(run.seed + run.z), n = evoWxNoise(rnd), n3 = evoWxNoise(rnd), ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick = (l) => l[Math.floor(rnd() * l.length)]
    ground = document.createElement("canvas"); ground.width = W * A; ground.height = H * A
    const x = ground.getContext("2d"), d = x.createImageData(W * A, H * A), is = (c, X, Y) => (run.map[Math.max(0, Math.min(H - 1, Y))][Math.max(0, Math.min(W - 1, X))] === c ? 1 : 0)
    const amt = (c, u, v) => { const X = Math.floor(u), Y = Math.floor(v), f = u - X, h = v - Y; return (is(c, X, Y) * (1 - f) + is(c, X + 1, Y) * f) * (1 - h) + (is(c, X, Y + 1) * (1 - f) + is(c, X + 1, Y + 1) * f) * h }
    for (let py = 0; py < H * A; py++) for (let px = 0; px < W * A; px++) {
      const u = px / A - 0.5, v = py / A - 0.5, j = (n(px / 5, py / 5) - 0.5) * 0.34, w = amt("~", u, v) + j, p = amt("=", u, v) + j, q = n3(px / 30, py / 30), sp = (((px * 7 + py * 13) * 31) % 97) / 97
      let c = q > 0.62 ? Z.g[2] : q < 0.38 ? Z.g[1] : Z.g[0]
      if (p > 0.44) c = p < 0.52 || sp > 0.95 ? Z.edge : Z.path
      else if (sp > 0.975) c = Z.g[2].map((k) => k + 16)
      if (w > 0.36) c = w < 0.42 ? Z.edge : w < 0.5 ? Z.foam : Z.liq
      const i = (py * W * A + px) * 4; d.data[i] = c[0]; d.data[i + 1] = c[1]; d.data[i + 2] = c[2]; d.data[i + 3] = 255
    }
    x.putImageData(d, 0, 0)
    const dk = `rgb(${Z.g[1].map((q) => q * 0.72)})`, lt = `rgb(${Z.g[2].map((q) => q * 1.12)})`, box = (c, ...r) => { x.fillStyle = c; x.fillRect(...r) }
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      if (run.map[Y][X] === ",") for (let b = 0; b < 9; b++) {
        const a = X * A + 2 + (b % 3) * 7 + ri(0, 2), e = Y * A + 4 + Math.floor(b / 3) * 7 + ri(0, 2)
        if (zone === "forest") { box(dk, a, e, 1, 5); box(dk, a + 2, e - 1, 1, 6); box(dk, a + 4, e + 1, 1, 4); box(lt, a + 1, e + 1, 1, 4); box(lt, a + 3, e, 1, 5) } else { box(dk, a, e + 2, 4, 2); box(lt, a, e + 1, 3, 1) }
      } else if (run.map[Y][X] === "." && zone === "forest" && rnd() < 0.22) { const a = X * A + ri(4, 18), e = Y * A + ri(4, 18), c = pick(["#f4e06a", "#f3a6c0", "#fff"]); box(c, a - 1, e, 3, 1); box(c, a, e - 1, 1, 3); box("#d9882f", a, e, 1, 1) }
    }
    props = []
    for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) if (run.map[y][X] === "#") props.push({ x: X, y, c: prop(rnd, ri, pick) })
  }
  function prop(rnd, ri, pick) {
    const c = document.createElement("canvas"); c.width = 34; c.height = 44
    const x = c.getContext("2d"), box = (k, ...r) => { x.fillStyle = k; x.fillRect(...r) }
    const blob = (cx, cy, r, cs) => { for (let y = -r; y <= r; y++) for (let X = -r; X <= r; X++) { const q = X * X + y * y; if (q > r * r + r * 0.4) continue; const l = (-X * 0.6 - y) / r + (((X * 5 + y * 3) & 3) - 1.5) * 0.13; box(q > (r - 1) * (r - 1) ? cs[0] : l > 0.45 ? cs[3] : l > -0.25 ? cs[2] : cs[1], cx + X, cy + y, 1, 1) } }
    x.fillStyle = "#0003"; x.beginPath(); x.ellipse(17, 40, 13, 4, 0, 0, 7); x.fill()
    if (zone === "forest") { box("#4a3122", 13, 28, 8, 12); box("#7a5234", 15, 28, 3, 12); const p = pick([["#173a26", "#235a35", "#2f7a42", "#59a552"], ["#1a3b22", "#2c6133", "#41843c", "#77b04e"]]); blob(10, 25, 8, p); blob(24, 25, 8, p); blob(17, 20, 10, p); blob(17, 11, 8, p); return c }
    const rock = zone === "cave", p = rock ? ["#2b2433", "#433a50", "#61566f", "#8d819c"] : ["#231818", "#3b2828", "#573a36", "#84594c"]
    blob(11, 32, 9, p); blob(23, 33, 8, p); blob(17, 24, ri(9, 11), p)
    if (rnd() < 0.3) { for (const [a, b, h] of [[14, 14, 9], [19, 17, 7], [10, 20, 5]]) { box(rock ? "#58e0dc" : "#ff9a3c", a, b, 3, h); box(rock ? "#58e0dc" : "#ff9a3c", a + 1, b - 2, 1, 2) } box("#fff9", 14, 14, 1, 8) }
    return c
  }

  // ---- screen ----
  function make() {
    el = document.createElement("div"); el.id = "evo-wx"
    el.innerHTML = `<div class="wx-in"><canvas class="wx-map"></canvas>
      <div class="wx-top"><button class="wx-pill wx-pause" aria-label="${t("wx.pause")}"><i></i><i></i></button><div class="wx-pill wx-zone"></div><div class="wx-pill wx-day"><div><i></i></div></div><div class="wx-side"><div class="wx-pill"><img src="img/items/bottleCap.png" alt=""><span class="wx-coin"></span></div><canvas class="wx-mini"></canvas></div></div>
      <div class="wx-hud"><div class="wx-rel"></div><div class="wx-team"></div></div><div class="wx-say" role="status"></div><div class="wx-pop"><div class="wx-box"></div></div></div>`
    document.body.appendChild(el)
    cv = $(".wx-map"); g = cv.getContext("2d"); fog = document.createElement("canvas"); fog.width = W + 2; fog.height = H + 2; nt = document.createElement("canvas")
    cv.addEventListener("pointerdown", (e) => tap(e.clientX, e.clientY))
    $(".wx-pause").onclick = pause
    addEventListener("keydown", (e) => {
      const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]
      if (!d || !raf || run.sheet || bang || sheetKey) return
      e.preventDefault(); if (evoWxWalk(run, run.p.x + d[0], run.p.y + d[1])) path = [[run.p.x + d[0], run.p.y + d[1]]]
    })
  }
  function open() {
    run = evoRg().run
    if (!run || run.v !== 2 || run.fight != null) return
    evoClosePanel()
    if (document.getElementById("menu-button")?.classList.contains("menu-button-open")) openMenu()
    if (!el) make()
    if (!g) return // no canvas here (tests)
    el.classList.add("on"); enter()
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame) }
    if (!run.step && !run.z && !run.sheet) say(t("wx.walk"))
  }
  function close() { if (!el) return; el.classList.remove("on"); cancelAnimationFrame(raf); raf = 0; path = [] }
  function enter() { // a new zone, or back on the map
    const k = run.seed + ":" + run.z
    need(); path = []; soft.clear(); bang = null; sheetKey = ""; $(".wx-pop").classList.remove("on")
    if (ground?.key !== k) { zone = EVO_WX.zones[run.z].k; Z = LOOK[zone]; paint(); ground.key = k; fogA = run.seen.map((r) => r.map(() => 1)); parts = Array.from({ length: 26 }, () => ({ x: Math.random(), y: Math.random(), v: Math.random(), p: Math.random() * 6 })); cols = { "#": Z.g[1].map((q) => q * 0.45), "~": Z.liq, "=": Z.path, ".": Z.g[0], ",": Z.g[1] } }
    $(".wx-zone").textContent = `${t("wx.z." + zone)} ${run.z + 1}/3`;
    [camX, camY] = view(); hud(); sheet()
  }
  function say(s) { if (!el) return; const d = $(".wx-say"); d.textContent = s; d.classList.add("on"); clearTimeout(sayT); sayT = setTimeout(() => d.classList.remove("on"), 1900) }

  function hud() {
    $(".wx-coin").textContent = run.coins
    const q = run.step % (EVO_WX.day + EVO_WX.night), sun = $(".wx-day i"); sun.style.left = (q / (EVO_WX.day + EVO_WX.night)) * 100 + "%"; sun.className = evoWxNight(run) ? "moon" : ""
    const rk = run.rel.join(), box = $(".wx-rel"); if (box.dataset.k !== rk) { box.dataset.k = rk; box.innerHTML = run.rel.map((r) => `<button title="${t("wx.r." + r)}" onclick="evoWxView.say('${t("wx.r." + r).replace(/'/g, "\\'")} : ${t("wx.r." + r + "T").replace(/'/g, "\\'")}')"><img src="img/items/${EVO_WX.relics[r]}.png" alt=""></button>`).join("") }
    $(".wx-team").innerHTML = [0, 1, 2, 3, 4, 5].map((i) => { const m = run.team[i]; return m ? `<button class="${i === run.lead ? "on" : ""} ${m.hp > 0 ? "" : "ko"}" onclick="evoWxView.lead(${i})" aria-label="${format(m.sp)}"><img src="${evoWxImg(m.sp)}" alt=""><small>${m.lvl}</small>${hp(m.hp)}</button>` : "<button disabled></button>" }).join("")
  }
  const hp = (v) => `<u style="--h:${Math.round(v * 100)}%;--c:${v > 0.5 ? "#6fcf6f" : v > 0.2 ? "#f0b840" : "#e0413a"}"></u>`
  function lead(i) { if (run.sheet || !(run.team[i]?.hp > 0)) return; run.lead = i; hud() }

  // ---- choices ----
  function show(s, pickOne) {
    $(".wx-box").innerHTML = `<h2>${s.h}</h2><p>${s.p}</p>${s.foes ? `<div class="wx-foes">${s.foes.map((sp) => `<span><img src="${evoWxImg(sp)}" alt=""><b>${format(sp)}</b><small>${t("soc.lvl", { n: s.lvl })}</small></span>`).join("")}</div>` : ""}
      <div class="wx-ch">${s.o.map((o, i) => `<button data-n="${i}" ${o[4] ? "disabled" : ""}><img src="${evoWxImg(o[0])}" alt=""><b>${o[1]}</b>${o[2] ? `<small>${o[2]}</small>` : ""}</button>`).join("")}</div>${s.close ? `<button class="wx-go" data-n="-1">${s.close}</button>` : ""}`
    $(".wx-pop").classList.add("on"); el.querySelectorAll(".wx-box [data-n]").forEach((b) => (b.onclick = () => pickOne(+b.dataset.n)))
  }
  function sheet() {
    const s = evoWxSheet(run)
    if (!s) { sheetKey = ""; $(".wx-pop").classList.remove("on"); return }
    sheetKey = JSON.stringify(run.sheet)
    show(s, (i) => { if (!evoWxChoose(i) || !raf) return; run = evoRg().run; if (!run) return; need(); hud(); sheet() })
  }
  function pause() {
    if (run.sheet || bang) return
    path = []; sheetKey = "pause"
    const n = evoRgGains(run), out = () => { sheetKey = ""; $(".wx-pop").classList.remove("on") }
    show({ h: t("wx.pause"), p: t("wx.pauseTxt"), close: t("wx.go"), o: [["oldMap", t("wx.later"), ""], ["bottleCap", t("wx.stop"), evoRg().day === evoEdDay() ? t("wx.stopPaid") : t("wx.stopT", n)]] },
      (i) => { out(); if (i === 0) { saveGame(); close() } if (i === 1) evoRgQuit() })
  }

  // ---- walking ----
  function tap(cx, cy) {
    if (run.sheet || bang || sheetKey) return
    const r = cv.getBoundingClientRect(), x = Math.floor((cx - r.left + camX) / T), y = Math.floor((cy - r.top + camY) / T)
    path = []
    if (x === run.p.x && y === run.p.y) return
    if (!run.seen[y]?.[x]) return say(t("wx.unknown"))
    if (!evoWxWalk(run, x, y)) return say(t("wx.wall"))
    path = evoWxPath(run, x, y) || (say(t("wx.noPath")), [])
  }
  function walk() {
    if (run.sheet || !path.length) return
    const night = evoWxNight(run), [x, y] = path.shift(), coin = evoWxEnt(run, x, y)?.t === "coin", c0 = run.coins
    if (!evoWxStep(x, y)) path = []
    if (coin) floats.push({ s: "+" + (run.coins - c0), x, y, t: performance.now() })
    if (night !== evoWxNight(run)) path = []
    hud()
    if (!run.sheet) return
    path = []
    if (run.sheet.must) { bang = { id: run.sheet.e, t: performance.now() }; setTimeout(() => { bang = null; if (raf && run.sheet) sheet() }, 800) } else sheet()
  }

  // ---- drawing ----
  const pos = (o, key) => soft.get(key) || (soft.set(key, { x: o.x, y: o.y }), soft.get(key))
  const view = () => { const p = pos(run.p, "p"), w = cv.clientWidth, h = cv.clientHeight; return [Math.max(0, Math.min(W * T - w, p.x * T + T / 2 - w / 2)), Math.max(-60, Math.min(H * T - h + 90, p.y * T - h * 0.52))] }
  function frame(now) {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(50, now - last), w = cv.clientWidth, h = cv.clientHeight; last = now
    if (!w || evoRg().run !== run) return
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h }
    if ((acc += dt) > 190) { acc = 0; walk(); if (!raf) return }
    const ease = (o, k, s) => { const p = pos(o, k); p.x += Math.sign(o.x - p.x) * Math.min(Math.abs(o.x - p.x), dt / s); p.y += Math.sign(o.y - p.y) * Math.min(Math.abs(o.y - p.y), dt / s); return p }
    const me = ease(run.p, "p", 185), fo = ease(run.fol, "f", 185), v = view(); camX += (v[0] - camX) * 0.14; camY += (v[1] - camY) * 0.14
    const ox = -Math.round(camX), oy = -Math.round(camY), y0 = Math.max(0, Math.floor(camY / T - 1)), y1 = Math.min(H - 1, Math.floor((camY + h) / T + 2))
    g.imageSmoothingEnabled = false; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#0b1013"; g.fillRect(0, 0, w, h); g.translate(ox, oy); g.drawImage(ground, 0, 0, W * T, H * T)
    for (let y = y0; y <= y1; y++) for (let x = 0; x < W; x++) if (run.map[y][x] === "~") { const k = Math.sin(now / 600 + x * 1.7 + y); g.fillStyle = `rgba(255,255,255,${0.12 + 0.1 * k})`; g.fillRect(x * T + 10 + k * 6, y * T + 14, 14, 2); g.fillRect(x * T + 22 - k * 6, y * T + 32, 10, 2) }
    g.fillStyle = "#fff9"; for (const [x, y] of path) g.fillRect(x * T + T / 2 - 3, y * T + T / 2 - 3, 6, 6)
    const L = [], hop = (p) => Math.abs(Math.sin((p.x + p.y) * Math.PI)) * 5
    for (const p of props) if (p.y >= y0 - 1 && p.y <= y1 + 1) L.push([p.y, () => g.drawImage(p.c, p.x * T - 10 + (zone === "forest" ? Math.sin(now / 1400 + p.x + p.y) : 0), p.y * T - 42, 68, 88)])
    for (const e of run.ents) {
      const q = ease(e, e.id, 190)
      if (!run.seen[e.y][e.x] && e.t !== "boss") continue
      if (e.t === "wild" && (e.x - run.p.x) ** 2 + (e.y - run.p.y) ** 2 > (evoWxSight(run) + 1.5) ** 2) continue
      L.push([q.y, () => {
        const b = Math.abs(Math.sin(now / 420 + e.id)) * 3
        if (e.t === "wild") { spr(e.s, q, Math.min(50, (IMG[e.s]?.height || 40) * 0.95), -(e.f || 1), hop(q) + b); if (e.mad) mark("!", q, "#ff6a5e") }
        if (e.t === "trainer") spr(e.s, q, 58, 1, hop(q))
        if (e.t === "elite") { aura(q, "224,65,58", now); spr(e.s, q, 60) }
        if (e.t === "guard") { aura(q, "120,200,255", now, 1.5); spr(e.s, q, 62, -1, b) }
        if (e.t === "boss") { aura(q, "224,65,58", now, 2.1); spr(e.s, q, 94, -1, b) }
        if (e.t === "chest") { aura(q, "255,215,102", now); spr("gift", q, 34, 1, b) }
        if (e.t === "coin") spr("bottleCap", q, 22, 1, b)
        if (e.t === "stone") { aura(q, "120,200,255", now); spr("ancientKeystone", q, 42) }
        if (e.t === "shop") tent(q)
        if (e.t === "camp") fire(q, now)
        if (bang?.id === e.id) mark("!", q, "#ffd766", 28)
      }])
    }
    L.push([me.y + 0.01, () => spr("brendan", me, 58, run.p.f, hop(me))])
    const ld = run.team[run.lead]
    if (ld?.hp > 0 && (run.fol.x !== run.p.x || run.fol.y !== run.p.y)) L.push([fo.y, () => spr(ld.sp, fo, Math.min(46, (IMG[ld.sp]?.height || 40) * 0.9), -run.p.f, hop(fo))])
    L.sort((a, b) => a[0] - b[0]).forEach((l) => l[1]())
    floats = floats.filter((f) => now - f.t < 900); for (const f of floats) { const a = (now - f.t) / 900; txt(f.s, f.x * T + T / 2, f.y * T - a * 30, "#ffd766", 20, 1 - a) }
    g.setTransform(1, 0, 0, 1, 0, 0); light(now, w, h, ox, oy, me); dust(now, w, h); mist(ox, oy, dt); if (!(mt++ % 12)) mini()
  }
  function spr(k, p, hh, f = 1, bob = 0) {
    const c = IMG[k]; if (!c?.width) return
    const s = hh / c.height, w = c.width * s; g.fillStyle = "#0004"; g.beginPath(); g.ellipse(p.x * T + T / 2, p.y * T + T - 6, Math.min(22, w * 0.42), 6, 0, 0, 7); g.fill()
    g.save(); g.translate(p.x * T + T / 2, p.y * T + T - 5 - bob); g.scale(f, 1); g.drawImage(c, -w / 2, -hh, w, hh); g.restore()
  }
  const txt = (s, x, y, c, z, a = 1) => { g.globalAlpha = a; g.font = z + "px 'Winky Sans'"; g.textAlign = "center"; g.lineWidth = 5; g.lineJoin = "round"; g.strokeStyle = "#141c21"; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); g.globalAlpha = 1 }
  const mark = (s, p, c, z = 22) => txt(s, p.x * T + T / 2, p.y * T - 12, c, z)
  function aura(p, c, now, k = 1) { const x = p.x * T + T / 2, y = p.y * T + T / 2, r = (34 + Math.sin(now / 400) * 4) * k, q = g.createRadialGradient(x, y, 4, x, y, r); q.addColorStop(0, `rgba(${c},.5)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2) }
  function tent(p) {
    const x = p.x * T, y = p.y * T, box = (c, ...r) => { g.fillStyle = c; g.fillRect(...r) }
    box("#0003", x - 4, y + 40, 56, 6); for (let i = 0; i < 7; i++) { box(i % 2 ? "#f3ead2" : "#c9443e", x - 6 + i * 8.6, y - 14, 9, 20); g.fillRect(x - 6 + i * 8.6, y + 6, 9, i % 2 ? 4 : 7) }
    box("#6b4529", x - 4, y + 6, 4, 36); g.fillRect(x + 48, y + 6, 4, 36); g.fillRect(x - 4, y + 26, 56, 16); box("#8d6039", x - 4, y + 24, 56, 5)
    if (IMG.maxPotion?.width) g.drawImage(IMG.maxPotion, x + 4, y + 8, 16, 18); if (IMG.rareCandy?.width) g.drawImage(IMG.rareCandy, x + 27, y + 8, 18, 18)
  }
  function fire(p, now) {
    const x = p.x * T + T / 2, y = p.y * T + T - 10
    aura(p, "255,170,70", now, 1.7); g.fillStyle = "#5a3b25"; g.fillRect(x - 14, y - 2, 28, 6); g.fillStyle = "#7a5234"; g.fillRect(x - 10, y - 6, 20, 5);
    [["#e0512f", 22, 14], ["#f59a33", 16, 10], ["#ffe38a", 9, 5]].forEach(([c, h, w], i) => { const k = h + Math.sin(now / 90 + i) * 3; g.fillStyle = c; for (let j = 0; j < k; j += 2) { const q = w * (1 - j / k) * (j < 3 ? 0.8 : 1); g.fillRect(x - q + Math.sin(now / 120 + j / 5) * 2, y - 6 - j, q * 2, 2) } })
  }
  function light(now, w, h, ox, oy, me) { // dusk, night, dawn: a dark sheet with holes around the lights
    const q = run.step % (EVO_WX.day + EVO_WX.night), D = EVO_WX.day, d = Math.max(Z.dark, q < D - 22 ? 0 : q < D ? ((q - D + 22) / 22) * 0.72 : q > D + EVO_WX.night - 6 ? (0.72 * (D + EVO_WX.night - q)) / 6 : 0.72)
    if (d < 0.01) return
    if (nt.width !== w || nt.height !== h) { nt.width = w; nt.height = h }
    const n = nt.getContext("2d"); n.globalCompositeOperation = "source-over"; n.clearRect(0, 0, w, h); n.fillStyle = `rgba(${Z.night},${d})`; n.fillRect(0, 0, w, h); n.globalCompositeOperation = "destination-out"
    const hole = (p, r) => { const X = p.x * T + T / 2 + ox, Y = p.y * T + T / 2 + oy; r += Math.sin(now / 300) * 3; const c = n.createRadialGradient(X, Y, 8, X, Y, r); c.addColorStop(0, "#000f"); c.addColorStop(0.5, "#000a"); c.addColorStop(1, "#0000"); n.fillStyle = c; n.fillRect(X - r, Y - r, r * 2, r * 2) }
    hole(me, 150); for (const e of run.ents) if (run.seen[e.y][e.x]) { if (e.t === "camp") hole(e, 150); if (["chest", "shop", "stone"].includes(e.t)) hole(e, 65) }
    g.drawImage(nt, 0, 0)
    const X = me.x * T + T / 2 + ox, Y = me.y * T + T / 2 + oy, c = g.createRadialGradient(X, Y, 5, X, Y, 140); c.addColorStop(0, `rgba(255,190,90,${d * 0.28})`); c.addColorStop(1, "#0000"); g.fillStyle = c; g.fillRect(0, 0, w, h)
  }
  function dust(now, w, h) {
    const b = Z.bug, fly = evoWxNight(run) && b === "leaf"
    for (const p of parts) {
      let x = (p.x * w + now * (b === "leaf" ? 0.02 : 0.006) * (1 + p.v) + Math.sin(now / 900 + p.p) * 18 - camX * 0.3) % w, y = (p.y * h + (b === "ember" ? -1 : 1) * now * (fly ? 0.004 : 0.022) * (0.5 + p.v) - camY) % h
      if (x < 0) x += w; if (y < 0) y += h
      const s = 2 + p.v * 2
      if (fly) { g.fillStyle = `rgba(230,255,130,${0.5 + 0.5 * Math.sin(now / 300 + p.p * 3)})`; g.fillRect(x, y, 3, 3) } else { g.fillStyle = b === "leaf" ? (p.v > 0.5 ? "#cfe08a" : "#e9c46a") : b === "ember" ? (p.v > 0.5 ? "#ffb347" : "#ff6a3c") : "#d8d0e855"; g.globalAlpha = 0.75; g.fillRect(x, y, b === "leaf" ? s + 2 : s, s); g.globalAlpha = 1 }
    }
  }
  function mist(ox, oy, dt) { // the fog of what was never seen
    const f = fog.getContext("2d"), d = f.createImageData(W + 2, H + 2)
    for (let y = -1; y <= H; y++) for (let x = -1; x <= W; x++) {
      const X = Math.max(0, Math.min(W - 1, x)), Y = Math.max(0, Math.min(H - 1, y)), i = ((y + 1) * (W + 2) + x + 1) * 4
      if (x === X && y === Y) fogA[y][x] += ((run.seen[y][x] ? 0 : 1) - fogA[y][x]) * Math.min(1, dt / 220)
      d.data[i] = Z.fog[0]; d.data[i + 1] = Z.fog[1]; d.data[i + 2] = Z.fog[2]; d.data[i + 3] = fogA[Y][X] * 246
    }
    f.putImageData(d, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(fog, ox - T, oy - T, (W + 2) * T, (H + 2) * T); g.imageSmoothingEnabled = false
  }
  function mini() {
    const m = $(".wx-mini"), x = m.getContext("2d"); if (m.width !== W * 2) { m.width = W * 2; m.height = H * 2 }
    x.clearRect(0, 0, W * 2, H * 2)
    for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) if (run.seen[y][X]) { x.fillStyle = `rgb(${cols[run.map[y][X]]})`; x.fillRect(X * 2, y * 2, 2, 2) }
    for (const e of run.ents) { const c = { boss: "#ff4a40", chest: "#ffd766", camp: "#ff9a3c", shop: "#fff", stone: "#7cd0ff", elite: "#ff4a40" }[e.t]; if (c && (run.seen[e.y][e.x] || e.t === "boss")) { x.fillStyle = c; x.fillRect(e.x * 2, e.y * 2, 2, 2) } }
    x.fillStyle = "#fff"; x.fillRect(run.p.x * 2 - 1, run.p.y * 2 - 1, 3, 3)
  }
  return { open, close, say, lead, tap }
})()
