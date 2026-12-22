// ---- Pokechill Evo: card face v8 (arch, GEN, profile, Playstyle rail, tier gem) ----
// Display only: reads the existing card data (pkmn, evo cards). Combat and saves are untouched.
// Drawing code comes from the validated mockup docs/design/cartes-v8.html; GEN from tools/gen-model.js.
(function () {
// Reference model for a card's GEN (overall rating), built only from what combat really uses:
// each stat has stars (1-6, species) and IVs (0-6); combat scales attack/defence by 1.1^IV,
// HP by 1.15^IV (explore.js:3115) and attack time by 0.9^stars * 0.95^IV (explore.js:2379).
// Run: node tools/gen-model.js   (self-checks, then prints real species values)
// IVs here mean the card's IVs: fixed by its edition (Draft) or the captured Pokemon's own IVs.
const STATS = ["hp", "atk", "def", "satk", "sdef", "spe"]
const SPE_IV = Math.log(0.95) / Math.log(0.9) // one speed IV is worth ~0.49 speed star

// Effective strength of one stat, in "stars", exactly as combat scales it.
// IVs count half (15/12): GEN ranks species first, since the stars also stand for their moves and abilities.
const IV_W = 0.5
function eff(stat, stars, iv) {
  if (stat === "spe") return stars + SPE_IV * iv * IV_W
  return stars * Math.pow(stat === "hp" ? 1.15 : 1.1, iv * IV_W)
}
const MAX = Object.fromEntries(STATS.map((s) => [s, eff(s, 6, 6)]))
// Stat rating 1-99 shown on the card: 99 x the share of the best possible value (6 stars, 6 IVs).
// Linear since 15/12: the species' stars weigh more than IVs, so a higher GEN means a stronger Pokemon
// (with the old square root a 6-IV Pidgey rated like a 0-IV Dragonite).
const statRating = (stat, stars, iv) => Math.max(1, Math.round(99 * eff(stat, stars, iv) / MAX[stat]))

// GEN = weighted mean: the attack the Pokemon uses counts double, the other one little
// (a Pokemon hits with its best split), speed counts 1.5 because it sets the attack rhythm.
function gen(bst, ivs) {
  const r = Object.fromEntries(STATS.map((s) => [s, statRating(s, bst[s], ivs[s] || 0)]))
  const best = r.atk >= r.satk ? "atk" : "satk", other = best === "atk" ? "satk" : "atk"
  const w = { hp: 1, def: 1, sdef: 1, spe: 1.5, [best]: 2, [other]: 0.5 }
  return { gen: Math.round(STATS.reduce((a, s) => a + r[s] * w[s], 0) / 7), r }
}
const flat = (n) => Object.fromEntries(STATS.map((s) => [s, n]))


const REDUCED = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches
const svgUrl = (s) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`

// ---------- Décors de l'édition Hiver Festif ----------
const pine = (x, y, h, c) => `<path d="M${x} ${y - h}l${h * .32} ${h * .45}h-${h * .12}l${h * .22} ${h * .32}h-${h * .14}l${h * .2} ${h * .23}h-${h * 1.08}l${h * .2}-${h * .23}h-${h * .14}l${h * .22}-${h * .32}h-${h * .12}z" fill="${c}"/>`
const HILLS = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 290 100" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2f8ff"/><stop offset="1" stop-color="#8fb3dc"/></linearGradient></defs>
  <path d="M0 46Q60 22 125 38T230 30T290 34V100H0Z" fill="#1d3a66"/>${[[18, 44, 22], [40, 38, 28], [205, 34, 26], [232, 31, 32], [262, 35, 24]].map(([x, y, h]) => pine(x, y, h, "#0d1f3f")).join("")}
  <path d="M0 70Q80 50 150 64T290 58V100H0Z" fill="url(#s)"/>${[[8, 70, 30], [272, 62, 34], [250, 66, 22]].map(([x, y, h]) => pine(x, y, h, "#0a1830")).join("")}
  <path d="M0 70Q80 50 150 64T290 58" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.2"/></svg>`)
const FLAKE = (c = "#cfe8ff") => `<svg viewBox="-12 -12 24 24"><g stroke="${c}" stroke-width="1.6" stroke-linecap="round" fill="none">${[0, 60, 120].map(a => `<g transform="rotate(${a})"><path d="M0-10V10M-3-7 0-4 3-7M-3 7 0 4 3 7"/></g>`).join("")}</g><circle r="2" fill="#ffd98a"/></svg>`
const FLAKES = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 46 46"><g transform="translate(12 12)" stroke="#fff" stroke-width="1.2" fill="none">${[0, 60, 120].map(a => `<path transform="rotate(${a})" d="M0-7V7M-2-5 0-3 2-5M-2 5 0 3 2 5"/>`).join("")}</g><g transform="translate(34 33) scale(.6)" stroke="#fff" stroke-width="1.4" fill="none">${[0, 60, 120].map(a => `<path transform="rotate(${a})" d="M0-7V7"/>`).join("")}</g></svg>`)
document.documentElement.style.setProperty("--hills", HILLS); document.documentElement.style.setProperty("--flakes", FLAKES)
function garland(shape) {
  // Guirlande qui suit le haut de la carte (courbe de l'arche, ou ligne festonnée).
  const pts = [], cols = ["#ffd27a", "#ff8a6b", "#9fe3ff", "#c6a2ff", "#ffe9a6"]
  const y = (x) => shape === "arch" ? 34 + 0.0042 * (x - 145) ** 2 * 0.62 + 7 * Math.sin(x / 290 * Math.PI * 6) ** 2 : 14 + 9 * Math.sin(x / 290 * Math.PI * 5) ** 2
  let d = ""; for (let x = 0; x <= 290; x += 5) d += (x ? "L" : "M") + x + " " + y(x).toFixed(1)
  for (let i = 0; i < 15; i++) { const x = 10 + i * 19; pts.push(`<circle class="b" cx="${x}" cy="${(y(x) + 4).toFixed(1)}" r="3" fill="${cols[i % 5]}" style="animation-delay:${(i * 0.37) % 2.2}s; filter:drop-shadow(0 0 4px ${cols[i % 5]})"/>`) }
  return `<svg class="garland" viewBox="0 0 290 56" preserveAspectRatio="none"><path d="${d}" fill="none" stroke="#1a2a44" stroke-width="1.4"/>${pts.join("")}</svg>`
}
// ---------- Badges de Playstyle ----------
function starD(cx, cy, ro, ri, n) { let d = ""; for (let i = 0; i < n * 2; i++) { const r = i % 2 ? ri : ro, a = -Math.PI / 2 + i * Math.PI / n; d += (i ? "L" : "M") + (cx + r * Math.cos(a)).toFixed(2) + " " + (cy + r * Math.sin(a)).toFixed(2) } return d + "Z" }
function gearD(cx, cy, r1, r2, n, rh) { const w = 2 * Math.PI / n; let p = []; for (let i = 0; i < n; i++) { const a = i * w; for (const [r, o] of [[r1, -.5], [r2, -.27], [r2, .27], [r1, .5]]) p.push((cx + r * Math.cos(a + o * w)).toFixed(2) + " " + (cy + r * Math.sin(a + o * w)).toFixed(2)) } return "M" + p.join("L") + `Z M${cx + rh} ${cy}A${rh} ${rh} 0 1 0 ${cx - rh} ${cy}A${rh} ${rh} 0 1 0 ${cx + rh} ${cy}Z` }
// Symboles pleins, d'épaisseur homogène ; ils sont recadrés automatiquement pour ne jamais toucher le cadre.
const GLY = {
  eclair: { d: "M14 0 3 14h7.5L8.5 24 21 9h-7.6z" },
  predateur: { d: "M14.9-1.1C11.9 5.9 7.4 12.4.9 18.9l2.5 1C9.4 13.9 13.4 7.4 16.9-.1zM18.5 1.5C15.5 8.5 11 15 4.5 21.5l2.5 1C13 16.5 17 10 20.5 2.5zM22.1 4.1C19.1 11.1 14.6 17.6 8.1 24.1l2.5 1c6-6 10-12.5 13.5-20z" }, // griffures
  percuteur: { d: starD(12, 12, 12, 5.6, 8) + "M12 8.4a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2z" },
  rempart: { d: "M2 8V2h3.6v3h2.8V2h7.2v3h2.8V2H22v6l-2 2v12H4V10zM9.4 22v-5a2.6 2.6 0 0 1 5.2 0v5z" },
  protecteur: { d: "M12 0l10 3.8v7.4C22 18 17.6 22.6 12 24 6.4 22.6 2 18 2 11.2V3.8zM10.4 6v4.4H6v3.2h4.4V18h3.2v-4.4H18v-3.2h-4.4V6z" },
  endurant: { d: "M4 0h16v3h-1.6c0 4.4-2.6 6.6-4.6 9 2 2.4 4.6 4.6 4.6 9H20v3H4v-3h1.6c0-4.4 2.6-6.6 4.6-9-2-2.4-4.6-4.6-4.6-9H4zM8.6 21h6.8c-.3-2.4-1.8-3.8-3.4-5.4-1.6 1.6-3.1 3-3.4 5.4z" },
  stratege: { d: "M7 21C7 16.5 8.6 14 11.2 12.2L6.2 13.6 4.4 11.4 9.6 5.6 10.2 2.2 12.6 4.4C17 4.6 20 9 19.4 14L18.6 21zM11.4 6.6a1 1 0 1 0 0 2 1 1 0 0 0 0-2zM5 21.6h14V24H5z" }, // cavalier d'échecs
  opportuniste: { d: "M12 4C5.4 4 1 12 1 12s4.4 8 11 8 11-8 11-8-4.4-8-11-8zM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 9.6a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8z" },
  controleur: { s: "M12 12m-1.4 0a1.4 1.4 0 1 1 2.8 0a3.8 3.8 0 1 1-7.6 0a6.2 6.2 0 1 1 12.4 0a8.6 8.6 0 1 1-17.2 0", w: 2.8 },
  adaptable: { s: "M19.8 10A8.2 8.2 0 0 0 5.4 6L3 8.4M3 2.6v5.8h5.8M4.2 14a8.2 8.2 0 0 0 14.4 4L21 15.6M21 21.4v-5.8h-5.8", w: 3 },
  vengeur: { d: "M12 0c1.6 4.8 7.6 7.4 7.6 14.2a7.6 7.6 0 0 1-15.2 0c0-3.6 1.9-5.8 3.6-7.8.4 2.6 1.6 4 3 4.4-.9-4-.4-7.6 1-10.8z" },
  amplificateur: { d: "M9 5a7 7 0 1 0 0 14A7 7 0 0 0 9 5zm0 2.4a4.6 4.6 0 1 1 0 9.2 4.6 4.6 0 0 1 0-9.2zM15 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm0 2.4a4.6 4.6 0 1 1 0 9.2 4.6 4.6 0 0 1 0-9.2z" }, // anneaux liés : même type
  technicien: { d: gearD(12, 12, 8.2, 12, 8, 3.6) },
}
const PSN = { eclair: "Éclair", predateur: "Prédateur", percuteur: "Percuteur", rempart: "Rempart", protecteur: "Protecteur", endurant: "Endurant", stratege: "Stratège", opportuniste: "Opportuniste", controleur: "Contrôleur", adaptable: "Adaptable", vengeur: "Vengeur", amplificateur: "Amplificateur", technicien: "Technicien" }
const LVL = {
  // Argent poli : gris froids, bandes de reflet blanches nettes, ombres presque noires.
  argent: { name: "Argent", rim: [[0, "#f7f9fb"], [.18, "#9aa3ad"], [.32, "#e9edf1"], [.5, "#5d6670"], [.62, "#c9d0d7"], [.8, "#7c858f"], [1, "#eef1f4"]], field: ["#2a3038", "#0b0d10"], line: "#07090c", hi: "#ffffff" },
  // Or : jaune chaud au reflet, ombres brun-roux.
  or: { name: "Or", rim: [[0, "#fff4c4"], [.18, "#d9a23a"], [.32, "#ffe9a0"], [.5, "#8a5710"], [.62, "#f2c75e"], [.8, "#a8701c"], [1, "#ffefb5"]], field: ["#3a2a0e", "#0f0a03"], line: "#120b02", hi: "#fff6d6" },
  elite: { name: "Niveau 3", rim: [[0, "#f3e8ff"], [.18, "#9b5cff"], [.34, "#ff9ad8"], [.5, "#6a2ccc"], [.64, "#8fdcff"], [.8, "#7a3ae6"], [1, "#ffe7a3"]], field: ["#4a1d8f", "#0e0420"], line: "#12052a", hi: "#ffffff" },
}
const rr = (pts, k) => { // polygone aux coins arrondis
  let d = ""; pts.forEach((p, i) => { const a = pts[(i - 1 + pts.length) % pts.length], b = pts[(i + 1) % pts.length]
    const p1 = [p[0] + (a[0] - p[0]) * k, p[1] + (a[1] - p[1]) * k], p2 = [p[0] + (b[0] - p[0]) * k, p[1] + (b[1] - p[1]) * k]
    d += (i ? "L" : "M") + p1.map(v => v.toFixed(2)).join(" ") + "Q" + p.join(" ") + " " + p2.map(v => v.toFixed(2)).join(" ") }); return d + "Z" }
const ngon = (n, r, rot) => Array.from({ length: n }, (_, i) => { const a = (rot + i * 360 / n) * Math.PI / 180; return [50 + r * Math.cos(a), 50 + r * Math.sin(a)] })
// Trois formes proposées ; « safe » = taille du symbole, pour qu'il reste à l'intérieur du fond.
const BSHAPES = {
  hexa: { n: "Hexagone", d: rr(ngon(6, 49, -90), .16), safe: 42 },
}
let BSHAPE = "hexa"
const GBOX = {}
function measureGlyphs() { // boîte réelle de chaque symbole, pour le centrer et l'ajuster
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.style.cssText = "position:absolute; visibility:hidden"; document.body.appendChild(svg)
  for (const k in GLY) { const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", GLY[k].d || GLY[k].s); svg.appendChild(p); const b = p.getBBox(), w = GLY[k].w || 0; GBOX[k] = { cx: b.x + b.width / 2, cy: b.y + b.height / 2, m: Math.max(b.width, b.height) + w } }
  svg.remove()
}
let UID = 0
function badge(k, lv, size = 54, label = false, shape = BSHAPE) {
  const L = LVL[lv], S = BSHAPES[shape], id = "b" + (UID++), g = GLY[k], B = GBOX[k]
  const stops = L.rim.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")
  const spin = lv === "elite" && !REDUCED ? `<animateTransform attributeName="gradientTransform" type="rotate" from="0 .5 .5" to="360 .5 .5" dur="6s" repeatCount="indefinite"/>` : ""
  const sc = (s) => `transform="translate(50 50) scale(${s}) translate(-50 -50)"`
  const fit = `translate(50 50) scale(${(S.safe / B.m).toFixed(3)}) translate(${-B.cx} ${-B.cy})`
  // Le symbole est frappé dans le même métal que le cadre, en relief : il fait partie de l'objet.
  const shapeG = g.d ? `<path d="${g.d}" fill-rule="evenodd"/>` : `<path d="${g.s}" fill="none" stroke="#000" stroke-width="${g.w}" stroke-linecap="round" stroke-linejoin="round"/>`
  const metal = (sel) => sel.replace('<path ', `<path fill="url(#${id}m)" `).replace('stroke="#000"', `stroke="url(#${id}m)"`)
  const sweep = lv !== "argent" && !REDUCED ? `<rect x="-60" y="-10" width="18" height="120" fill="rgba(255,255,255,.35)" transform="skewX(-22)"><animate attributeName="x" values="-60;160;160" keyTimes="0;.45;1" dur="${lv === "or" ? 4.5 : 3.2}s" repeatCount="indefinite"/></rect>` : ""
  const sparkle = lv === "elite" ? [[33, 36, 1], [68, 32, .9], [64, 70, 1.1], [34, 66, .8]].map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"${REDUCED ? "/>" : `><animate attributeName="opacity" values="1;.1;1" dur="${1.7 + i * .3}s" repeatCount="indefinite"/></circle>`}`).join("") : ""
  return `<div class="evc-ps lv-${lv}" data-ps="${k}" data-lv="${lv}" title="${psName(k)}"><svg width="${size}" height="${size}" viewBox="0 0 100 100"><defs>
    <linearGradient id="${id}m" x1="0" y1="0" x2=".35" y2="1">${stops}${spin}</linearGradient>
    <radialGradient id="${id}f" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="${L.field[0]}"/><stop offset="1" stop-color="${L.field[1]}"/></radialGradient>
    <filter id="${id}b" x="-15%" y="-15%" width="130%" height="130%"><feGaussianBlur in="SourceAlpha" stdDeviation="1.6" result="bl"/>
      <feSpecularLighting in="bl" surfaceScale="4" specularConstant="1.1" specularExponent="22" lighting-color="${L.hi}" result="sp"><feDistantLight azimuth="235" elevation="38"/></feSpecularLighting>
      <feComposite in="sp" in2="SourceAlpha" operator="in" result="sp2"/><feComposite in="SourceGraphic" in2="sp2" operator="arithmetic" k2="1" k3=".75"/></filter>
    <filter id="${id}e" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur in="SourceAlpha" stdDeviation=".8" result="bl"/>
      <feSpecularLighting in="bl" surfaceScale="2.4" specularConstant="1.2" specularExponent="16" lighting-color="${L.hi}" result="sp"><feDistantLight azimuth="235" elevation="42"/></feSpecularLighting>
      <feComposite in="sp" in2="SourceAlpha" operator="in" result="sp2"/><feComposite in="SourceGraphic" in2="sp2" operator="arithmetic" k2="1" k3=".9" result="lit"/>
      <feDropShadow dx="0" dy="1.2" stdDeviation=".6" flood-color="#000" flood-opacity=".85"/></filter>
    <clipPath id="${id}o"><path d="${S.d}"/></clipPath><clipPath id="${id}i"><path d="${S.d}" ${sc(.76)}/></clipPath></defs>
    <path d="${S.d}" fill="${L.line}" ${sc(1.02)}/>
    <path d="${S.d}" fill="url(#${id}m)" filter="url(#${id}b)"/>
    <path d="${S.d}" fill="${L.line}" ${sc(.79)}/>
    <path d="${S.d}" fill="url(#${id}f)" ${sc(.76)}/>
    <g clip-path="url(#${id}i)"><path d="${S.d}" fill="none" stroke="rgba(0,0,0,.55)" stroke-width="5" ${sc(.8)}/>${sparkle}
      <g transform="${fit}" filter="url(#${id}e)">${metal(shapeG)}</g></g>
    <g clip-path="url(#${id}o)">${sweep}</g></svg>${label ? `<div class="evc-psn">${psName(k)}</div>` : ""}</div>`
}

// ---------- Repères de rang (remplacent les gemmes) ----------
// Acier et cristal uniquement : jamais d'or ni de violet, réservés aux niveaux de Playstyle.
// Progression 0 à 5 (rank 1 à 6 en interne) : 5 crans de cristal, et le cadre change à chaque palier.
const P = (c) => evoTier(c)
// Palier 0 à 5 : une seule gemme sertie au bas de la carte, dont la couleur change. Jamais or ni violet.
const hex2 = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const mix = (a, b, t) => { const A = hex2(a), B = hex2(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("") }
const PGEM = [["Sertissure vide", null], ["Émeraude", "#2e9f78"], ["Saphir", "#3f6fcf"], ["Rubis", "#bf3a5c"], ["Diamant", "#bfe0ff"], ["Prisme", "prism"]]
const PRISM = ["#ff8fc6", "#ffc98a", "#e8f59a", "#8ff0c8", "#8fd8ff", "#a9b4ff", "#ff8fc6", "#ffc98a"]
function rankMark(rank, big = 1) {
  const p = rank - 1, [, col] = PGEM[p], id = "g" + (UID++), cx = 18, cy = 18
  const pt = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)], f = (a) => a.map(v => v.map(n => n.toFixed(2)).join(",")).join(" ")
  const L = [-.6, -.8] // lumière en haut à gauche
  let stone = `<circle cx="18" cy="18" r="12.4" fill="#07090c"/><circle cx="18" cy="18" r="12.4" fill="url(#${id}h)"/>`
  if (col) {
    stone = ""
    for (let i = 0; i < 8; i++) {
      const a0 = (i - .5) * Math.PI / 4 - Math.PI / 2, a1 = a0 + Math.PI / 4, am = (a0 + a1) / 2
      const c0 = col === "prism" ? PRISM[i] : p === 4 ? mix("#9fc9ee", PRISM[(i * 3) % 6], .28) : col, dot = Math.cos(am) * L[0] + Math.sin(am) * L[1]
      const tone = (k) => k > 0 ? mix(c0, "#ffffff", Math.min(.7, k * .55)) : mix(c0, "#0a0d12", Math.min(.65, -k * .6))
      // couronne (bord) puis étoile (entre bord et table) : deux facettes par secteur
      stone += `<polygon points="${f([pt(12.4, a0), pt(12.4, a1), pt(8, am)])}" fill="${tone(dot * .9 - .05)}"/>`
      stone += `<polygon points="${f([pt(12.4, a0), pt(8, am), pt(6.3, a0)])}" fill="${tone(dot * .6 + .1)}"/><polygon points="${f([pt(12.4, a1), pt(6.3, a1), pt(8, am)])}" fill="${tone(dot * .6 - .05)}"/>`
    }
    const tbl = Array.from({ length: 8 }, (_, i) => pt(6.3, (i - .5) * Math.PI / 4 - Math.PI / 2))
    stone += `<polygon points="${f(tbl)}" fill="url(#${id}t)"/>${p >= 4 ? `<path d="${starD(12.6, 11.6, 4.6, .9, 4)}" fill="#fff"/><circle cx="23.4" cy="23" r=".9" fill="#fff"/>` : ""}<path d="M12 12.6l2.4-2.8" stroke="#fff" stroke-width="1.1" stroke-linecap="round" opacity=".9"/>`
  }
  const tc = col === "prism" ? "#f4fbff" : col || "#000"
  return `<svg class="rk" width="${36 * big}" height="${36 * big}" viewBox="0 0 36 36" style="filter:drop-shadow(0 2px 2px rgba(0,0,0,.6))${col ? ` drop-shadow(0 0 ${p >= 4 ? 6 : 2.5}px ${col === "prism" ? "#d8f2ff" : mix(col, "#ffffff", .3)})` : ""}"><defs>
    <linearGradient id="${id}s" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#f7f9fb"/><stop offset=".3" stop-color="#9aa3ad"/><stop offset=".55" stop-color="#e3e8ed"/><stop offset=".8" stop-color="#5d6670"/><stop offset="1" stop-color="#c9d0d7"/></linearGradient>
    <radialGradient id="${id}t" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#ffffff" stop-opacity=".9"/><stop offset=".5" stop-color="${mix(tc, "#ffffff", .35)}"/><stop offset="1" stop-color="${tc}"/></radialGradient>
    <radialGradient id="${id}h" cx=".5" cy=".5" r=".5"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".12"/></radialGradient></defs>
    <circle cx="18" cy="18" r="17" fill="#07090c"/><circle cx="18" cy="18" r="14.8" fill="none" stroke="url(#${id}s)" stroke-width="2.6"/>
    ${stone}</svg>`
}
const psName = (k) => { const s = t("ps." + k); return s === "ps." + k ? k : s }
const QLV = { silver: "argent", gold: "or", elite: "elite", prism: "elite" }
const GEM_KEYS = ["empty", "emerald", "sapphire", "ruby", "diamond", "prism"]
const ivsOf = (sp, own) => Object.fromEntries(STATS.map((s) => [s, Math.min(6, (own || pkmn[sp].ivs)?.[s] || 0)]))
// GEN of a card: species stars + its IVs (a Draft card has its own, otherwise the Pokemon's).
function evoGenOf(sp, own, card) {
  const g = gen(pkmn[sp].bst, ivsOf(sp, own))
  if (!card || typeof evoStatMult !== "function") return g
  const r = Object.fromEntries(STATS.map((s) => [s, Math.round(g.r[s] * evoStatMult(card, s))])) // 16/12: card bonuses count in GEN
  const best = r.atk >= r.satk ? "atk" : "satk", w = { hp: 1, def: 1, sdef: 1, spe: 1.5, [best]: 2, [best === "atk" ? "satk" : "atk"]: 0.5 }
  return { gen: Math.round(STATS.reduce((a, s) => a + r[s] * w[s], 0) / 7), r }
}
function evoProfileOf(sp, own) {
  const r = evoGenOf(sp, own).r, s = { atk: r.atk, satk: r.satk, tank: (r.def + r.sdef + r.hp) / 3 + 4, spe: r.spe }
  const o = Object.entries(s).sort((a, b) => b[1] - a[1]); return o[0][1] - o[1][1] < 3 ? "flex" : o[0][0]
}
const tchip = (tp) => `<span class="tchip" style="--c:${returnTypeColor(tp)}; --m:url('img/icons/${tp}.svg')"><i></i>${evoTypeName(tp)}</span>`
// Accessory (wardrobe.js). The decor editor shows the sprite trimmed to its pixels (script.js trimTransparent)
// and the accessory (D x D), both at x2, centred in an 11rem (176px) box, and stores the accessory's spot (x, y)
// in px. The card shows the whole sprite, --aw wide and bottom-anchored: the same trim box maps one onto the other.
// 16/12: accessories are shown in battle and on the Pokemon sheet, not on cards (too much on a card with Playstyles).
function decorOf(sp) {
  const d = pkmn[sp]?.decor
  if (!d?.decor || !(pkmn[sp].caught > 0)) return ""
  return `<img class="art-decor" src="img/decor/${d.decor}.png" alt="" data-x="${+d.x || 0}" data-y="${+d.y || 0}" onload="evoDecorFit(this)">`
}
const TRIM = {}
function trimBox(img) {
  if (TRIM[img.src]) return TRIM[img.src]
  const c = document.createElement("canvas"), NW = img.naturalWidth, NH = img.naturalHeight
  c.width = NW; c.height = NH
  const g = c.getContext("2d"); g.drawImage(img, 0, 0)
  const px = g.getImageData(0, 0, NW, NH).data
  let L = NW, T = NH, R = -1, B = -1
  for (let y = 0; y < NH; y++) for (let x = 0; x < NW; x++) if (px[(y * NW + x) * 4 + 3]) { if (x < L) L = x; if (x > R) R = x; if (y < T) T = y; B = y }
  return (TRIM[img.src] = R < 0 ? { L: 0, T: 0, W: NW, H: NH, NW, NH } : { L, T, W: R - L + 1, H: B - T + 1, NW, NH })
}
window.evoDecorFit = function (el) {
  const a = el.parentNode?.querySelector("img.art")
  if (!a) return
  if (!a.complete || !a.naturalWidth) return a.addEventListener("load", () => evoDecorFit(el), { once: true })
  let b
  try { b = trimBox(a) } catch (e) { b = { L: 0, T: 0, W: a.naturalWidth, H: a.naturalHeight, NW: a.naturalWidth, NH: a.naturalHeight } }
  const D = el.naturalWidth || 96, x = +el.dataset.x, y = +el.dataset.y
  const dx = (x - D / 2 - 88 + b.W) / 2, dy = (y - D / 2 - 88 + b.H) / 2 // accessory corner, in sprite px from the trim corner
  el.style.setProperty("--u", `calc(var(--aw, 230px) / ${b.NW})`)
  el.style.setProperty("--d", D)
  el.style.setProperty("--tx", (b.L + dx + D / 2 - b.NW / 2).toFixed(2))
  el.style.setProperty("--ty", (D - b.NH + b.T + dy).toFixed(2))
  el.classList.add("fit")
}
// GEN that counts the level (feedback 16/12: a level 1 Pokemon showed a higher GEN than a level 61 one, while
// combat multiplies damage by 1 + level x 0.1). evoGenOf = species + current IVs, reached at level 100; IVs can still raise it.
// An owned Pokemon shows its GEN now: half of the max at level 1, the whole max at level 100, so levelling up
// raises the card. Previews (Draft, market, Gallery) show the MAX, labelled so.
function genNow(max, lvl) { return Math.max(1, Math.round(max * (0.5 + 0.5 * Math.min(100, Math.max(1, lvl || 1)) / 100))) }
function evoGenNow(sp, own, card) { return genNow(evoGenOf(sp, own, card).gen, pkmn[sp]?.caught > 0 ? pkmn[sp].level : 1) }
window.evoGenNow = evoGenNow
window.evoGenAt = genNow
// What GEN to bring (16/12, so GEN tells you something): a good card (max 42) at the opponent's level for a normal
// fight. The chip compares it with your team's GEN: green = ready, orange = close, red = too weak for now.
// Health-bar fights (rifts): their HP is set per bar count here (rifts.js puts it on the fight, explore.js applies it),
// while the player keeps trainer-fight HP. 24/12, measured on the real combat code (headless fights at 60 Hz: six
// level-100 Pokemon, IVs 0-6, coverage moves, no items, buffs or chosen abilities, against 8 rift bosses of every
// tier): the HP a team removes grows like GEN^4 (GEN 45 ~45 000, 52 ~140 000, 62 ~400 000, 75 ~800 000) and
// GEN 42 removes ~63 000. So reco = 42 x (HP / 63 000)^(1/4).
// The old HP (4 bars 1 302 000, 5 bars 2 170 000) needed GEN ~80 and ~100 (shown 92 and 110): no team reaches that
// (6 IVs untrained: legends ~62-65, fully trained ~75-78, the six best cards in the game ~90). A tester at GEN 61
// removed 1-2 of 5 bars. 550 000 and 800 000 were then too low (tester, 22/12: Mega Rayquaza nearly beaten): now
// 4 bars 800 000 (GEN 79) and 5 bars 1 250 000 (GEN 89); 2 and 3 bars keep the game's HP (GEN 51 and 67; the GEN 57 test team won 2 bars, GEN 43 lost).
// Items, buffs, abilities and type picks roughly double the damage, so a good team wins well below the reco.
const EVO_BAR_HP = window.EVO_BAR_HP = { 2: 139300, 3: 398000, 4: 800000, 5: 1250000 }
window.evoGenReco = (lvl, bars = 1) => Math.round(genNow(42, lvl) * (EVO_BAR_HP[bars] ? Math.pow(EVO_BAR_HP[bars] / 63000, 0.25) : 1))
window.evoGenChip = function (reco) {
  const team = typeof evoBossTeamGen === "function" ? evoBossTeamGen() : 0, c = team >= reco ? "ok" : team >= reco - 5 ? "near" : "low"
  if (!team) return `<span class="evo-genreco" title="${t("gen.teamHint")}">${t("gen.reco", { n: reco })}</span>` // no team picked yet
  return `<span class="evo-genreco ${c}" title="${t("gen.teamHint")}">${t("gen.reco", { n: reco })} · ${t("gen.team", { n: team })}</span>`
}
function face(card, opts) {
  const sp = card.sp, p = pkmn[sp], R = evoGenOf(sp, evoCardIvs(card), card), pal = evoTier(card)
  const live = !opts.noShiny && p.caught > 0, shown = live ? genNow(R.gen, p.level) : R.gen
  const winter = card.ed === "winter", ps = evoCardPs(card).map(([k, q]) => [k, QLV[evoQuality(card, q)] || "argent", evoQuality(card, q)]).filter(([k]) => GLY[k])
  const top = ps.some(([, l]) => l === "elite") ? "fx-elite" : ps.some(([, l]) => l === "or") ? "fx-or" : ""
  const flake = winter ? FLAKE() : "", shiny = p.shiny && !opts.noShiny
  const th = !winter && typeof evoFrames === "object" && evoFrames[card.ed]
  return `<div class="evc sh-arch ${winter ? "ed-hiver" : th ? "ed-std ed-theme m-" + th.motif : "ed-std"} ${top} p${pal}" style="--t1:${returnTypeColor(p.type[0])}${th ? `; --e1:${th.c1}; --e2:${th.c2}` : ""}">
    <div class="shape"></div><div class="in">
      <div class="stage">${winter ? '<div class="aur a1"></div><div class="aur a2"></div><div class="hills"></div><div class="aura"></div>' : ""}<div class="floor"></div><img class="art" src="img/pkmn/${shiny ? "shiny" : "sprite"}/${sp}.png" alt="">${winter ? garland("arch") + '<div class="snowfx"></div>' : ""}</div>
      <div class="plate"><div class="name${format(sp).length > 11 ? " long" : format(sp).length > 8 ? " mid" : ""}">${flake}${format(sp)}${flake}</div><div class="types">${p.type.map(tchip).join("")}</div></div>
    </div>
    <div class="rib">${t("ed." + card.ed)}</div>
    <div class="ovr${live ? "" : " max"}"><b>${shown}</b><span>${live ? "GEN" : t("gen.at100")}</span><em class="prof" onclick="event.stopPropagation(); evoProfInfo('${evoProfileOf(sp, evoCardIvs(card))}')">${t("prof." + evoProfileOf(sp, evoCardIvs(card)))}</em></div>
    <div class="pss">${ps.map(([k, l, q]) => `<span class="evc-psbtn" title="${psName(k)}" onclick="event.stopPropagation(); evoPsInfo('${k}', '${q}')">${badge(k, l, 40)}</span>`).join("")}</div>
    <div class="rkw" title="${t("tier.name", { n: pal, gem: t("gem." + GEM_KEYS[pal]) })}" onclick="event.stopPropagation(); evoGemInfo(${pal})">${rankMark(pal + 1, 1.15)}</div>
    ${pal === 5 ? '<div class="shine"></div>' : ""}<div class="fxl"></div></div>`
}
window.evoGenOf = evoGenOf
window.evoProfileOf = evoProfileOf
window.evoCardHtml = function (card, opts = {}) {
  return `<div class="evo-card evc-wrap ${opts.small ? "small" : ""} ${opts.selected ? "selected" : ""}" ${opts.click ? `onclick="${opts.click}"` : ""}>
    ${face(card, opts)}
    ${card.lock ? `<span class="evc-lock">🔒</span>` : ""}${opts.count > 1 ? `<span class="evc-count">x${opts.count}</span>` : ""}
    ${card.train ? `<div class="evc-train" title="${t("card.training")} ${card.train}/${EVO_TRAIN_MAX}"><span style="width:${(card.train / EVO_TRAIN_MAX) * 100}%"></span></div>` : ""}
  </div>`
}
// Detail view: the six stat ratings behind the GEN (card bonuses included), with each stat's card bonus.
const evoBonusTag = (card, s) => { const m = typeof evoStatMult === "function" ? evoStatMult(card, s) : 1; return Math.abs(m - 1) < 0.0005 ? "" : `<em class="evc-bonus ${m > 1 ? "up" : "down"}">${m > 1 ? "+" : "−"}${(Math.round(Math.abs(m - 1) * 1000) / 10).toLocaleString(evoLang() === "fr" ? "fr-FR" : "en-US")} %</em>` }
window.evoStatBars = function (card) {
  const sp = card.sp, R = evoGenOf(sp, evoCardIvs(card), card), iv = ivsOf(sp, evoCardIvs(card)), pal = evoTier(card)
  // 16/12: at level 100 a Pokemon can still grow through its IVs, so "max" is the species with perfect IVs (6 everywhere).
  const now = pkmn[sp]?.caught > 0 ? genNow(R.gen, pkmn[sp].level) : null, top = evoGenOf(sp, Object.fromEntries(STATS.map((k) => [k, 6])), card).gen
  return `<div class="evc-gen"><div class="evc-gen-head">GEN <b>${now ?? R.gen}</b> <small>/ ${top} max</small> · ${t("prof." + evoProfileOf(sp, evoCardIvs(card)) + ".long")} · ${t("tier.name", { n: pal, gem: t("gem." + GEM_KEYS[pal]) })}</div>${now !== null ? `<div class="evo-hint">${t("gen.now", { now, at100: R.gen, max: top, lvl: pkmn[sp].level })}</div>` : ""}
    ${STATS.map((s) => `<div class="evc-sbar"><span>${t("stat." + s)}</span><b>${R.r[s]}</b><div class="bar"><span style="width:${R.r[s]}%; --pc:${R.r[s] >= 80 ? "#6be0a3" : R.r[s] >= 65 ? "#c9c1ad" : "#7d7769"}"></span></div><small>${"★".repeat(pkmn[sp].bst[s])} · IV ${iv[s]}</small>${evoBonusTag(card, s)}</div>`).join("")}</div>` // 16/12: one list, the card bonus on each line
}
// Detail sheet: the same metal badge as on the card, with its name and level.
// Tap the gem (feedback 15/12: the colour alone said nothing): its tier and the whole ladder.
window.evoGemInfo = (n) => evoToast(`<span><b>${t("tier.name", { n, gem: t("gem." + GEM_KEYS[n]) })}</b> / 5<br>${t("gem.info", { ladder: GEM_KEYS.map((k, i) => (i === n ? `<b>${t("gem." + k)}</b>` : t("gem." + k))).join(" → ") })}</span>`, "gold", true)
window.evoTierName = (n) => t("tier.name", { n, gem: t("gem." + GEM_KEYS[n]) })
window.evoPsBadge = function ([k, q]) { return `<span class="evc-psline" onclick="evoPsInfo('${k}', '${q}')">${badge(k, QLV[q] || "argent", 40)}<b>${psName(k)}</b><small>${t("q." + q)}</small></span>` }

// Playstyle sheet (click a badge): name, level, what it does at this level, which profiles it suits.
// The tier list stays internal (Market value): players asked for clear effects, not a ranking (15/12).
window.evoPsInfo = function (k, q) {
  document.getElementById("evo-ps-pop")?.remove()
  const el = document.createElement("div")
  const fits = Object.keys(EVO_ED_PS).filter((p) => EVO_ED_PS[p].includes(k)).map((p) => t("prof." + p + ".long"))
  el.id = "evo-ps-pop"
  el.innerHTML = `<div class="evo-ps-box"><div class="evo-ps-close" title="${t("close")}">✕</div>
    <div class="evo-ps-top">${badge(k, QLV[q] || "argent", 72)}<div><h3>${psName(k)}</h3><div>${t("q." + q)}</div></div></div>
    <p>${evoPsText(k, q)}</p>
    <div class="evo-hint">${t("ps.thisCard", { lvl: t("q." + q) })} ${t("ps.levels")}</div>
    <div class="evo-hint">${fits.length ? t("ps.fits", { list: fits.join(", ") }) : t("ps.fitsAll")}</div></div>`
  el.onclick = (e) => { if (e.target === el || e.target.closest(".evo-ps-close")) el.remove() }
  document.body.appendChild(el)
}
// Role sheet (feedback 15/12: tap POLY, ATT...): what the role means and the Playstyles that suit it.
window.evoProfInfo = function (prof) {
  const list = (EVO_ED_PS[prof] || []).map(psName).join(", ")
  evoPop(`<div class="evo-ps-top"><div class="evo-prof-big">${t("prof." + prof)}</div><div><h3>${t("prof." + prof + ".long")}</h3></div></div>
    <p>${t("prof." + prof + ".desc")}</p>${list ? `<div class="evo-hint">${t("prof.suits", { list })}</div>` : ""}`)
}
// Card sheet from the Draft (feedback 15/12): the card, the six ratings behind its GEN, its Playstyles.
window.evoCardPopList = []
window.evoCardPop = function (i) {
  const card = evoCardPopList[i]
  if (!card) return
  evoPop(`<div class="evo-cardpop">${evoCardHtml(card)}</div>${evoStatBars(card)}
    ${(card.ps || []).length ? `<div class="evo-hint">${t("card.psTitle")}</div><div class="evo-psrow">${card.ps.map((x) => evoPsBadge(x)).join("")}</div>` : ""}`, "wide")
}
window.evoPop = function (html, cls = "") {
  document.getElementById("evo-ps-pop")?.remove()
  const el = document.createElement("div")
  el.id = "evo-ps-pop"
  el.innerHTML = `<div class="evo-ps-box ${cls}"><div class="evo-ps-close" title="${t("close")}">✕</div>${html}</div>`
  el.onclick = (e) => { if (e.target === el || e.target.closest(".evo-ps-close")) el.remove() }
  document.body.appendChild(el)
}
document.addEventListener("keydown", (e) => { if (e.key === "Escape") document.getElementById("evo-ps-pop")?.remove() })

// No SVG layout outside a real browser (test harness): fall back to the glyphs' 24-unit box.
if (typeof SVGGraphicsElement !== "undefined" && SVGGraphicsElement.prototype.getBBox) measureGlyphs()
else for (const k in GLY) GBOX[k] = { cx: 12, cy: 12, m: 24 }
})()
