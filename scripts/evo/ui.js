// ---- Pokechill Evo: one panel for Cards / Recruit / Event / Draft / Journal ----
const EVO_PS_ICON = { eclair: "ϟ", predateur: "⟁", rempart: "⛨", opportuniste: "◎", percuteur: "✸", stratege: "♜", endurant: "∞" }
const EVO_COIN = `<img class="evo-ico" src="img/items/bottleCap.png" alt="">` // Bottle Caps: the one soft currency since 15/12
const EVO_RANK_COLOR = ["", "#a9b1b8", "#4fbf6a", "#4f9bd1", "#9b5fd1", "#e3b341", "prism"]
let evoPanelTab = "cards"
let evoCardsView = { search: "", edition: "", sort: "", team: false, select: false, chosen: new Set(), detail: null, compare: null }

function evoEsc(s) { return String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`) }

function evoGems(card) {
  const rk = evoTier(card) + 1
  return `<span class="evo-gems">${[1, 2, 3, 4, 5, 6].map((r) => `<i class="evo-gem ${r <= rk ? "on" : ""} ${r === 6 ? "prism" : ""}" style="${r <= rk && r < 6 ? `--g:${EVO_RANK_COLOR[rk]}` : ""}"></i>`).join("")}</span>`
}
function evoPsBadge([name, q], card) {
  const qq = card ? evoQuality(card, q) : q
  return `<span class="evo-ps q-${qq}" title="${evoEsc(evoPsText(name, qq))}">${EVO_PS_ICON[name]} ${t(`ps.${name}`)}</span>`
}
function evoTypeIcons(sp) { return pkmn[sp].type.map((tp) => `<img class="evo-type" src="img/icons/${tp}.svg" style="background:${returnTypeColor(tp)}" title="${evoTypeName(tp)}">`).join("") }

function evoCardHtml(card, opts = {}) {
  const sp = card.sp
  const shiny = pkmn[sp].shiny && !opts.noShiny
  return `<div class="evo-card ed-${card.ed} ${opts.small ? "small" : ""} ${opts.selected ? "selected" : ""}" ${opts.click ? `onclick="${opts.click}"` : ""}>
    <div class="evo-card-top"><span class="evo-card-ed">${t("ed." + card.ed)}</span>${card.lock ? `<span class="evo-lock">🔒</span>` : ""}${opts.count > 1 ? `<span class="evo-count">x${opts.count}</span>` : ""}</div>
    <img class="evo-card-sprite" src="img/pkmn/${shiny ? "shiny" : "sprite"}/${sp}.png">
    <div class="evo-card-name">${format(sp)}</div>
    <div class="evo-card-types">${evoTypeIcons(sp)}</div>
    <div class="evo-card-ps">${evoCardPs(card).map((p) => evoPsBadge(p, card)).join("")}</div>
    ${evoGems(card)}
    ${card.train ? `<div class="evo-train-mini" title="${t("card.training")}"><span style="width:${(card.train / EVO_TRAIN_MAX) * 100}%"></span></div>` : ""}
  </div>`
}

function evoStatBars(card) { // card bonus per stat (edition tilt, levels, points), 16/12: the % is written
  return `<div class="evo-stats">${["hp", ...EVO_STATS].map((st) => {
    const m = evoStatMult(card, st), w = Math.max(4, Math.min(100, (m - 0.9) * 250))
    return `<div class="evo-stat"><span>${t("stat." + st)}</span><span class="evo-stat-bar ${m > 1.0001 ? "up" : m < 0.9999 ? "down" : ""}"><span style="width:${w}%"></span></span><span class="evo-stat-pct">${Math.abs(m - 1) < 0.0005 ? "—" : evoPct(m)}</span></div>`
  }).join("")}</div>`
}

function evoOpenPanel(tab = evoPanelTab) {
  evoPanelTab = tab
  evoCollectFragments()
  let el = document.getElementById("evo-panel")
  if (!el) { el = document.createElement("div"); el.id = "evo-panel"; document.body.appendChild(el) }
  el.style.display = "flex"
  evoRenderPanel()
}
function evoClosePanel() { const el = document.getElementById("evo-panel"); if (el) el.style.display = "none" }

function evoRenderPanel() {
  const el = document.getElementById("evo-panel")
  if (!el || el.style.display === "none") return
  const s = evoCards()
  if (evoPanelTab === "recruit") evoPanelTab = "draft"
  if (evoPanelTab === "league") evoPanelTab = "cards"
  const body = { cards: evoCardsTab, event: evoEventTab, draft: evoDraftTab, market: evoMarketTab, friends: evoFriendsTab, rifts: () => evoRiftsTab(), rogue: () => evoRogueHtml(), journal: () => evoJournalHtml() }[evoPanelTab]()
  el.innerHTML = `<div class="evo-panel-box">
    <div class="evo-panel-head">
      <h2 class="evo-panel-title">${t("tab." + evoPanelTab)}</h2>
      <div class="evo-wallet"><span title="${t("ed.cristaux")}">${EVO_CRISTAL} ${(evoState().cristaux || 0).toLocaleString()}</span><span title="${t("res.coins.desc")}">${EVO_COIN} ${evoCaps().toLocaleString()}</span></div>
      <div class="evo-close" onclick="evoClosePanel()">✕</div>
    </div>
    <div class="evo-panel-body">${body}</div></div>`
  if (evoPanelTab === "draft") evoEdShowReveal()
}

// ---------- Cards ----------
function evoOwnedSpecies() {
  const s = evoCards()
  const ids = new Set(Object.keys(pkmn).filter((id) => pkmn[id].caught > 0 && !pkmn[id].hidden))
  for (const c of Object.values(s.cards)) ids.add(c.sp)
  return [...ids]
}

function evoCardsTab() {
  const v = evoCardsView
  if (v.detail) return evoCardDetail(v.detail)
  const s = evoCards()
  const q = evoPlain(v.search.trim())
  const list = evoOwnedSpecies().filter((sp) => {
    if (q && ![].concat(evoSearchNames(sp), format(sp)).some((n) => evoPlain(n).includes(q))) return false // FR or EN name, accents optional (17/12)
    if (v.team && !evoInTeam(sp)) return false
    if (v.edition && !evoCardsOf(sp).some((c) => c.ed === v.edition)) return false
    return true
  }).sort((a, b) => (evoInTeam(b) - evoInTeam(a)) || (Object.values(s.cards).filter((c) => c.sp === b).length - Object.values(s.cards).filter((c) => c.sp === a).length) || format(a).localeCompare(format(b)))
  const genOf = (c) => evoGenOf(c.sp, evoCardIvs(c), c).gen, dir = v.sort === "genUp" ? 1 : -1
  if (v.sort) { const g = Object.fromEntries(list.map((sp) => [sp, genOf(evoEquippedCard(sp))])); list.sort((a, b) => dir * (g[a] - g[b]) || format(a).localeCompare(format(b))) }
  const spare = Object.values(s.cards).filter((c) => evoCanTransfer(c))
  const shown = list.slice(0, 120)
  const grid = v.select
    ? spare.filter((c) => list.includes(c.sp)).sort((a, b) => (v.sort ? dir * (genOf(a) - genOf(b)) : 0)).map((c) => evoCardHtml(c, { small: true, selected: v.chosen.has(c.uid), click: `evoToggleChoose('${c.uid}')` })).join("") || `<div class="evo-empty">${t("cards.noSpare")}</div>`
    : shown.map((sp) => evoCardHtml(evoEquippedCard(sp), { small: true, count: evoCardsOf(sp).length, click: `evoShowDetail('${sp}')` })).join("")
  return `<div class="evo-toolbar">
      <input class="evo-search" placeholder="${t("cards.search")}" value="${evoEsc(v.search)}" oninput="evoCardsView.search=this.value; evoRenderPanelKeepFocus()">
      <select onchange="evoCardsView.edition=this.value; evoRenderPanel()"><option value="">${t("cards.allEditions")}</option>${Object.keys(evoEditions).map((e) => `<option value="${e}" ${v.edition === e ? "selected" : ""}>${t("ed." + e)}</option>`).join("")}</select>
      <select onchange="evoCardsView.sort=this.value; evoRenderPanel()">${["", "genDown", "genUp"].map((k) => `<option value="${k}" ${v.sort === k ? "selected" : ""}>${t("cards.sort." + (k || "default"))}</option>`).join("")}</select>
      <label><input type="checkbox" ${v.team ? "checked" : ""} onchange="evoCardsView.team=this.checked; evoRenderPanel()"> ${t("cards.inTeam")}</label>
      <div class="evo-btn ${v.select ? "on" : ""}" onclick="evoCardsView.select=!evoCardsView.select; evoCardsView.chosen.clear(); evoRenderPanel()">${t("cards.manage")}</div>
      ${v.select ? `<div class="evo-btn" onclick="evoChooseAll()">${t("cards.selectAll")}</div><div class="evo-btn warn ${v.chosen.size ? "" : "off"}" onclick="evoAskTransfer()">${t("cards.transfer", { n: v.chosen.size })}</div>` : ""}
    </div>
    <div class="evo-hint">${v.select ? t("cards.manageHint") : t("cards.hint")}</div>
    <div class="evo-grid">${grid}</div>
    ${!v.select && list.length > shown.length ? `<div class="evo-hint">${t("cards.more", { n: list.length - shown.length })}</div>` : ""}`
}

function evoRenderPanelKeepFocus() {
  const pos = document.activeElement?.selectionStart
  evoRenderPanel()
  const i = document.querySelector("#evo-panel .evo-search")
  if (i) { i.focus(); if (pos != null) i.setSelectionRange(pos, pos) }
}
function evoToggleChoose(uid) { const c = evoCardsView.chosen; c.has(uid) ? c.delete(uid) : c.add(uid); evoRenderPanel() }
function evoChooseAll() { for (const c of Object.values(evoCards().cards)) if (evoCanTransfer(c)) evoCardsView.chosen.add(c.uid); evoRenderPanel() }
function evoAskTransfer() {
  const n = evoCardsView.chosen.size
  if (!n || !confirm(t("cards.confirmTransfer", { n }))) return
  const r = evoTransfer([...evoCardsView.chosen])
  evoCardsView.chosen.clear()
  evoToast(`<span>${t("cards.transferred", { frags: r.frags, coins: r.coins })}</span>`)
  evoRenderPanel()
}
function evoShowDetail(sp, uid) { evoCardsView.detail = { sp, uid: uid || evoEquippedCard(sp).uid }; evoCardsView.compare = null; evoRenderPanel() }

function evoCardDetail({ sp, uid }) {
  const s = evoCards()
  const copies = evoCardsOf(sp)
  const card = copies.find((c) => c.uid === uid) || copies[0]
  const train = evoCanTrain(card)
  const pay = card.train < EVO_TRAIN_MAX ? evoLevelPay(card) : null
  const costTxt = pay ? t("card.cost", { coins: pay.caps.toLocaleString(), frags: pay.frags }) + (pay.miss ? " " + t("card.fragsAsCaps", { n: pay.miss, caps: pay.miss * EVO_CAPS_PER_FRAG }) : "") : ""
  const groups = (fn) => `<div class="evo-row">${Object.keys(EVO_GROUPS).map((g) => `<div class="evo-btn ${fn === "evoPickUp" || train === true ? "" : "off"}" title="${t("group." + g + ".desc")}" onclick="if(${fn}(evoGetCard('${card.uid}'),'${g}')) {evoPulse(); evoRenderPanel()}">+ ${t("group." + g)}</div>`).join("")}</div>`
  const cmp = evoCardsView.compare ? copies.find((c) => c.uid === evoCardsView.compare) : null
  const why = { level: t("card.needLevel", { lvl: evoTrainNeedsLevel(card.train) }), max: t("card.maxed"), coins: t("card.needCoins", { n: pay ? Math.max(0, pay.caps - evoCaps()) : 0 }), frags: t("card.needFrags"), pick: "" }
  return `<div class="evo-toolbar"><div class="evo-btn" onclick="evoCardsView.detail=null; evoRenderPanel()">← ${t("cards.back")}</div><span class="evo-frags"><img src="img/pkmn/sprite/${sp}.png"> ${t("res.frags", { n: evoFamFrags(sp) })}</span></div>
  <div class="evo-detail">
    <div class="evo-detail-card">${evoCardHtml(card)}
      <div class="evo-actions">
        ${evoIsEquipped(card) ? `<div class="evo-btn off">${t("card.equipped")}</div>` : `<div class="evo-btn" onclick="evoEquip(evoGetCard('${card.uid}')); evoRenderPanel()">${t("card.equip")}</div>`}
        ${card.base ? "" : `<div class="evo-btn" onclick="const c=evoGetCard('${card.uid}'); c.lock=!c.lock; evoRenderPanel()">${card.lock ? t("card.unlock") : t("card.lock")}</div>`}
      </div>
    </div>
    <div class="evo-detail-info">
      <div class="evo-prog evo-profile"><div class="evo-prog-head"><span>${t("card.stats")}</span></div>${evoStatBars(card)}
      ${card.tilt ? `<div class="evo-prog-why">${t("card.tilt", { up: t("stat." + card.tilt[0]), down: t("stat." + card.tilt[1]) })}</div>` : ""}</div>
      ${evoCardPs(card).length ? `<div class="evo-prog"><div class="evo-prog-head"><span>${t("card.playstyles")}</span><b class="evo-sheet-pill">${evoCardPs(card).length}</b></div>${evoCardPs(card).map((p) => `<div class="evo-ps-line">${evoPsBadge(p, card)} <span>${evoPsText(p[0], p[1])}</span></div>`).join("")}</div>` : ""}
      ${evoProgHtml(card, train, pay, why)}
      ${typeof evoTransferHtml === "function" ? evoTransferHtml(card) : ""}
      ${evoCardEvoHtml(card)}
    </div>
  </div>
  <h3>${t("card.copies", { n: copies.length })}</h3>
  <div class="evo-grid">${copies.map((c) => `<div class="evo-copy">${evoCardHtml(c, { small: true, selected: c.uid === card.uid, click: `evoShowDetail('${sp}','${c.uid}')` })}
    ${c.uid !== card.uid ? `<div class="evo-btn small" onclick="evoCardsView.compare='${c.uid}'; evoRenderPanel()">${t("card.compare")}</div>` : ""}</div>`).join("")}</div>
  ${cmp ? `<h3>${t("card.compareTitle")}</h3><div class="evo-compare"><div>${evoCardHtml(card, { small: true })}${evoStatBars(card)}</div><div>${evoCardHtml(cmp, { small: true })}${evoStatBars(cmp)}</div></div>` : ""}`
}

// Training transfer, shown on the receiving card: the cards that have training to give, with what it would do.
function evoTransferHtml(card) {
  const from = evoTrainedCards().filter((c) => c.uid !== card.uid), rows = from.map((c) => [c, evoTransferPlan(c, card)]).filter(([, p]) => p && p.gain > 0).slice(0, 8)
  if (!rows.length) {
    // 23/12: a card could pay for the next level, so only the Pokemon's level blocks: say it instead of hiding the section
    const low = card.train < EVO_TRAIN_MAX && from.some((c) => evoCardValue(Math.floor(c.train * EVO_TRANSFER.keep)) >= evoLevelValue(card.train))
    return low ? `<div class="evo-prog"><div class="evo-prog-head"><span>${t("xfer.title")}</span></div><div class="evo-prog-why">${t("xfer.low", { name: format(card.sp), lvl: evoTrainNeedsLevel(card.train) })}</div></div>` : ""
  }
  // 16/12: one row = "their card loses its levels, this one gains", read left to right; the rules sit behind (?)
  return `<details class="evo-xfer"><summary><span class="evo-xfer-ico">⇄</span><b>${t("xfer.title")}</b><em>${rows.length}</em></summary>
    <p class="evo-xfer-lead">${t("xfer.lead")}&nbsp;<span class="evo-xfer-help" title="${evoEsc(t("xfer.how", { keep: EVO_TRANSFER.keep * 100, caps: EVO_TRANSFER.capsPerLevel }))}">?</span></p>
    ${rows.map(([c, p]) => `<div class="evo-xfer-row">
      <div class="evo-xfer-from"><img class="sprite-trim" src="img/pkmn/sprite/${c.sp}.png" alt=""><span><b>${format(c.sp)}</b><small>${t("xfer.lv")} ${c.train} → 0</small></span></div>
      <div class="evo-xfer-arrow">➜</div>
      <div class="evo-xfer-to"><small>${t("xfer.here")}</small><b>${t("xfer.lv")} ${card.train} → ${p.lvl}</b>${p.capped ? `<small class="evo-xfer-cap">${t("xfer.capped")}</small>` : ""}</div>
      <div class="evo-btn small ${evoCaps() >= p.caps ? "" : "off"}" onclick="evoTransferClick('${c.uid}','${card.uid}')">${EVO_COIN} ${p.caps}</div></div>`).join("")}
    <p class="evo-xfer-foot">${t("xfer.foot")}</p></details>`
}
// Card evolution (cards.js evoCardEvolve): one button per form you own.
function evoCardEvoHtml(card) {
  const to = evoCardEvoTargets(card), c = EVO_CARD_EVOLVE.caps
  if (!to.length) return ""
  return `<div class="evo-prog"><div class="evo-prog-head"><span>${t("cevo.title")}</span></div><div class="evo-prog-why">${t("cevo.lead")}</div>
    <div class="evo-row">${to.map((sp) => `<div class="evo-btn ${evoCaps() >= c ? "" : "off"}" onclick="evoCardEvoClick('${card.uid}','${sp}')"><img class="sprite-trim" src="img/pkmn/sprite/${sp}.png" alt="" style="height:1.8em;vertical-align:middle"> ${format(sp)} · ${EVO_COIN} ${c}</div>`).join("")}</div></div>`
}
function evoCardEvoClick(uid, sp) {
  const card = evoGetCard(uid)
  if (!card || !confirm(t("cevo.confirm", { from: format(card.sp), to: format(sp), caps: EVO_CARD_EVOLVE.caps }))) return
  if (evoCardEvolve(uid, sp)) { evoPulse(); if (typeof saveGame === "function") saveGame(); evoShowDetail(sp, uid) }
}
function evoTransferClick(fromUid, toUid) {
  const from = evoGetCard(fromUid), to = evoGetCard(toUid), p = evoTransferPlan(from, to)
  if (!p || !confirm(t("xfer.confirm", { from: format(from.sp), lvl: from.train, to: format(to.sp), res: p.lvl, caps: p.caps }))) return
  if (evoTransferTrain(from, to)) { evoPulse(); if (typeof saveGame === "function") saveGame(); evoRenderPanel() }
}

// Progression block (16/12, card bonuses): level and bar, what the card gives now, then ONE action:
// assign a point, level up (choosing a group at a tier), or nothing left to do.
const evoNum = (n) => n.toLocaleString(evoLang() === "fr" ? "fr-FR" : "en-US")
const evoPct = (m) => `${m >= 1 ? "+" : "−"}${evoNum(Math.round(Math.abs(m - 1) * 1000) / 10)} %`
function evoGroupBtn(card, g, fn, on) {
  const stats = EVO_GROUPS[g].map((st) => t("stat." + st)).join(" · ")
  return `<div class="evo-prog-group ${on ? "" : "off"}" onclick="if(${fn}(evoGetCard('${card.uid}'),'${g}')) {evoPulse(); evoRenderPanel()}">
    <b>${t("group." + g)}</b><small>${stats}</small><em>+${EVO_POINT_BONUS * 100} %</em></div>`
}
// What a level costs, line by line (16/12: one merged number hid the fragments paid in caps). The same numbers
// evoTrain takes: evoLevelPay(card).
function evoCostHtml(card, pay) {
  const c = evoLevelCost(card.train), caps = evoCaps(), frags = evoFamFrags(card.sp), short = caps < pay.caps
  return `<div class="evo-cost">
    <div><span>${t("cost.price")}</span><b>${EVO_COIN} ${c.coins} + ${c.frags} ${t("prog.frags")}</b></div>
    ${pay.miss ? `<div class="evo-cost-miss"><span>${t("cost.miss", { n: pay.miss })}</span><b>+ ${EVO_COIN} ${pay.miss * EVO_CAPS_PER_FRAG}</b></div>` : ""}
    <div class="evo-cost-total"><span>${t("cost.pay")}</span><b>${EVO_COIN} ${pay.caps}${pay.frags ? ` + ${pay.frags} ${t("prog.frags")}` : ""}</b></div>
    <div class="evo-cost-have ${short ? "short" : ""}"><span>${t("cost.have")}</span><b>${EVO_COIN} ${caps} · ${frags} ${t("prog.frags")}</b></div></div>`
}
function evoProgHtml(card, train, pay, why) {
  const lvl = card.train, pts = EVO_STATS.concat("hp"), ups = card.ups || []
  const ticks = Array.from({ length: 4 }, (_, k) => `<i style="left:${((k + 1) * EVO_TIER_LEVELS / EVO_TRAIN_MAX) * 100}%"></i>`).join("")
  const byGroup = Object.keys(EVO_GROUPS).map((g) => [g, ups.filter((u) => u === g).length]).filter(([, n]) => n)
  const chips = [`<span class="evo-prog-chip all">${t("prog.all", { pct: evoPct(1 + EVO_LEVEL_BONUS * lvl) })}</span>`,
    ...byGroup.map(([g, n]) => `<span class="evo-prog-chip">${t("group." + g)} ${evoPct(1 + EVO_POINT_BONUS * n)}</span>`)].join("")
  const cost = pay ? evoCostHtml(card, pay) : ""
  let act
  if (evoPendingUps(card) > 0) act = `<div class="evo-prog-ask">${t("prog.points", { n: evoPendingUps(card) })}</div><div class="evo-prog-groups">${Object.keys(EVO_GROUPS).map((g) => evoGroupBtn(card, g, "evoPickUp", true)).join("")}</div>`
  else if (train === "max") act = `<div class="evo-prog-done">${t("card.maxed")}</div>`
  else if (evoNeedsGroup(card)) act = `<div class="evo-prog-ask">${t("prog.tier", { n: evoTier(card) + 1 })}</div>${cost}
      <div class="evo-prog-groups">${Object.keys(EVO_GROUPS).map((g) => evoGroupBtn(card, g, "evoTrain", train === true)).join("")}</div>${train === true ? "" : `<div class="evo-prog-why">${why[train]}</div>`}`
  else act = `${cost}<div class="evo-btn big evo-prog-up ${train === true ? "" : "off"}" onclick="if(evoTrain(evoGetCard('${card.uid}'))) {evoPulse(); evoRenderPanel()}">
      <span>${t("prog.up", { n: lvl + 1 })}</span><small>${t("prog.gain")}</small></div>${train === true ? `<div class="evo-prog-why">${t("prog.next", { n: EVO_TIER_LEVELS - (lvl % EVO_TIER_LEVELS) })}</div>` : `<div class="evo-prog-why">${why[train]}</div>`}`
  return `<div class="evo-prog">
    <div class="evo-prog-head"><span>${t("card.level")} ${evoGems(card)}</span><b class="evo-sheet-pill">${lvl}/${EVO_TRAIN_MAX}</b></div>
    <div class="evo-sheet-bar"><span style="width:${(lvl / EVO_TRAIN_MAX) * 100}%"></span>${ticks}</div>
    <div class="evo-prog-chips">${chips}</div>
    ${act}</div>`
}

function evoPulse() { const c = document.querySelector("#evo-panel .evo-detail-card .evo-card"); if (c) { c.classList.remove("pulse"); void c.offsetWidth; c.classList.add("pulse") } }

// ---------- Event ----------
// 23/12 (feedback: "too much, we don't get it"): a home of big tiles, then ONE subject per screen.
// A section holds one or more parts (tabs); "todo" = something can be done right now.
const evoEventView = { sec: "home", part: "" }
function evoEventGo(sec = "home", part = "") { evoEventView.sec = sec; evoEventView.part = part; evoOpenPanel("event"); const b = document.querySelector("#evo-panel .evo-panel-body"); if (b) b.scrollTop = 0 }
function evoEventSections(ev = evoCurrentEvent()) {
  const st = evoEventState(ev), evb = evoEvbState(ev), won = Object.keys(evb.won).length, day = evoEdDay(), sp = evoRiftMythic(), rift = evoRiftState()
  const gal = evoGalState(ev), next = evoGalNext(ev, gal), mid = ev.countdown && evoMidState(ev), trial = evoWeekly()
  const sil = ev.silhouette && evoSilOf(ev) && evoSilState(ev), midN = mid ? Object.keys(mid.won).length : 0
  const done = ev.objectives.filter((o) => st.claimed[o.id]).length, img = (id) => "img/items/" + id + ".png"
  return [
    { k: "goals", ico: img("festivalTicket"), n: done + "/" + ev.objectives.length, end: done === ev.objectives.length, parts: [
      { k: "goals", html: () => evoChapterHtml(ev) + '<div class="evo-ev-goals">' + evoEventGoalsHtml(ev, st) + "</div>" },
      { k: "pass", html: () => evoPassHtml(ev) }] },
    { k: "boss", ico: "img/trainers/" + evoEvbSprite(ev) + ".png", n: won + "/" + EVO_EVB.length, parts: [
      { k: "champion", todo: won < EVO_EVB.length || evb.day !== day, html: () => evoEvbHtml() },
      sp && { k: "mythic", label: format(sp), todo: !rift.won[sp] || !rift.paid.ev, html: () => '<div class="evo-rift-ev">' + evoRiftsTab("ev") + "</div>" }] },
    { k: "gallery", ico: img("mysteryEgg"), n: Object.keys(gal.got).length + "/" + evoGalCards(ev).length, end: !next, parts: [
      evoGalCards(ev).length && { k: "puzzle", todo: !!next && gal.n >= evoGalPieceCost(next, gal.pieces?.[next.sp] || 0), html: () => evoGalHtml() },
      ev.exchange && { k: "exchange", todo: Date.now() >= evoExchOpenAt(ev) && !evoExchState(ev), html: () => evoExchHtml(ev) }] },
    { k: "midnight", ico: img("fireGem"), n: midN + "/" + EVO_MID_N, end: midN === EVO_MID_N, parts: [
      mid && { k: "midnight", todo: evoMidReady(ev, midN + 1, mid), html: () => evoMidHtml(ev) }] },
    { k: "games", ico: img("tv"), parts: [
      sil && { k: "silhouette", todo: !sil.ok && sil.tries.length < ev.silhouette.tries, html: () => evoSilHtml(ev) },
      ev.bingo && { k: "bingo", html: () => evoBingoHtml(ev) },
      ev.resolutions?.length && { k: "resolution", todo: !evoResWeek(ev), html: () => evoResHtml(ev) },
      ev.bouquet && { k: "finale", todo: evoBqOpen(ev) && evoBqLeft(ev) > 0, html: () => evoBqHtml(ev) }] },
    { k: "daily", week: true, ico: img("journal"), n: evoDailyDone() + "/3", go: "evoDailyPopup(true)", parts: [{ k: "daily", todo: evoDailyDone() < 3 }] },
    { k: "weekBoss", week: true, ico: "img/trainers/" + evoBossOfWeek().sprite + ".png", parts: [{ k: "weekBoss", todo: !evoBossState().won, html: () => evoBossHtml() }] },
    { k: "trial", week: true, ico: img("vs"), n: trial.claimed.length + "/" + EVO_TRIAL.levels.length, parts: [{ k: "trial", todo: evoTrialNext(trial) >= 0, html: () => evoWeeklyHtml() }] },
  ].map((s) => ({ ...s, parts: s.parts.filter(Boolean) })).filter((s) => s.parts.length)
}
function evoEventGoalsHtml(ev, st) {
  const reward = (r) => [r.coins ? `<span class="evo-reward">${EVO_COIN}${Math.round(r.coins / EVO_COINS_PER_CAP)}</span>` : "", r.cristaux ? `<span class="evo-reward">${EVO_CRISTAL}${r.cristaux}</span>` : "", ...(r.items || []).map(([id, n]) => `<span class="evo-reward"><img src="img/items/${id}.png">x${n}</span>`), r.card ? `<span class="evo-reward evo-card-reward ed-${r.card}">${t("ed." + r.card)}</span>` : ""].join("").replace(/^(.+)$/s, '<span class="evo-rewards">$1</span>')
  const row = (o, locked = "") => evoQuestRow({ k: o.kind, type: o.type, text: t("obj." + o.kind, { goal: o.goal, type: o.type ? evoTypeName(o.type) : "" }), cur: st.progress[o.id] || 0, goal: o.goal, done: !!st.claimed[o.id], locked, reward: reward(o.reward) })
  const open = ev.objectives.filter((o) => evoObjOpen(ev, o)).sort((a, b) => !!st.claimed[a.id] - !!st.claimed[b.id]), later = ev.objectives.filter((o) => !evoObjOpen(ev, o))
  return open.map((o) => row(o)).join("") + (later.length ? `<details class="evo-later"><summary>🔒 ${t("event.later", { n: later.length })}</summary>${later.map((o) => row(o, t("chap.lock", { n: o.chapter }))).join("")}</details>` : "")
    + `<div class="evo-hint">${t("event.drops", { edition: t("ed." + (ev.edition || "event")) })}</div>`
}
function evoEventTab() {
  const ev = evoCurrentEvent(), all = evoEventSections(ev), sec = all.find((s) => s.k === evoEventView.sec && !s.go)
  if (sec) {
    const p = sec.parts.find((x) => x.k === evoEventView.part) || sec.parts[0]
    const tabs = sec.parts.length > 1 ? `<div class="evo-ed-tabs">${sec.parts.map((x) => `<button class="evo-ed-tab ${x === p ? "on" : ""}" onclick="evoEventGo('${sec.k}', '${x.k}')">${x.label || t("event.p." + x.k)}${x.todo ? '<i class="evo-dot"></i>' : ""}</button>`).join("")}</div>` : ""
    return `<div class="evo-event-bar"><button class="evo-btn" onclick="evoEventGo()">‹ ${t("event.back")}</button><b>${t("event.s." + sec.k)}</b></div>${tabs}${p.html()}`
  }
  // 23/12 ("not pretty, we get lost"): the event as a place. The boss in the middle, a medal per activity (ring = progress, "!" = something to do), one button that always says what is next.
  const tile = (s) => { const todo = s.parts.some((p) => p.todo), [a, b] = (s.n || "").split("/")
    return `<button class="evo-ev-tile ${todo ? "todo" : s.end || s.week ? "done" : ""}" onclick="${s.go || `evoEventGo('${s.k}')`}"><span style="--p:${b ? (a / b) * 100 : 0}%"><img src="${s.ico}" alt=""></span><b>${t("event.s." + s.k)}</b>${s.n ? `<small>${s.n}</small>` : ""}</button>` }
  const boss = all.find((s) => s.k === "boss"), order = ["midnight", "games", "gallery", "boss", "daily", "trial", "weekBoss"]
  const next = order.map((k) => all.find((s) => s.k === k)).filter(Boolean).flatMap((s) => s.parts.filter((p) => p.todo).map((p) => ({ s, p })))[0]
  return `<div class="evo-ev-home ed-${ev.edition || "event"}" style="--bg:url('../img/bg/${evoZoneSync().background}.png')">
    <div class="evo-ev-sky"><i></i><i></i><i></i></div>
    <h2>${evoEsc(evoEventName(ev))}</h2><span class="evo-ev-time">⏱ ${evoEdLeft(Number(new Date(ev.end)) - Date.now())}</span>
    <button class="evo-ev-boss ${boss.parts.some((p) => p.todo) ? "todo" : ""}" onclick="evoEventGo('boss')"><img src="${boss.ico}" alt=""><b>${t("event.s.boss")}</b><span>${EVO_EVB.map((d) => `<i class="${evoEvbState(ev).won[d.k] ? "on" : ""}">★</i>`).join("")}</span></button>
    <div class="evo-ev-grid">${all.filter((s) => !s.week && s.k !== "boss").map(tile).join("")}</div>
    <div class="evo-ev-grid week">${all.filter((s) => s.week).map(tile).join("")}</div>
    ${next ? `<button class="evo-rift-go evo-ev-next" onclick="${next.s.go || `evoEventGo('${next.s.k}', '${next.p.k}')`}"><small>${t("event.next")}</small>${t("event.s." + next.s.k)}${next.s.parts.length > 1 ? " · " + (next.p.label || t("event.p." + next.p.k)) : ""} ›</button>` : `<div class="evo-ev-alldone">✔ ${t("event.allDone")}</div>`}</div>`
}

// ---------- Draft (event Draft, scripts/evo/edraft.js) ----------
let evoEdView = { all: false, odds: false, log: false, busy: false, sel: null }
const EVO_CRISTAL = `<img class="evo-ico" src="img/items/iceGem.png" alt="">`
const EVO_TICKET = `<img class="evo-ico" src="img/items/ticket.png" alt="">`
function evoEdCardOf(tpl) { return { sp: tpl.sp, ed: tpl.ed, train: 0, ups: [], ps: tpl.ps, ivs: tpl.ivs, tilt: null, src: "preview" } }
function evoDraftTab() {
  const s = evoState(), d = evoEdDaily(), ev = evoCurrentEvent(), wk = evoEdWeek(ev), v = evoEdView
  const ends = evoEdWeekEnd(ev, wk.index)
  const pct = (x) => `${Math.round(x * 1000) / 10} %`
  const left = (k) => Math.max(1, EVO_ED.pity[k] - d.counters[k])
  const nx = evoEdNextOdds(d.counters) // the odds of THE NEXT draw: 100 % A on the guaranteed draw
  evoCardPopList = []
  const cardsOf = (list, small) => list.map((tpl) => { const c = evoEdCardOf(tpl); evoCardPopList.push(c); return `<div class="evo-ed-cell">${evoCardHtml(c, { small, noShiny: true, click: `evoCardPop(${evoCardPopList.length - 1})` })}</div>` }).join("")
  const can = Math.min(10, Math.floor(s.cristaux / EVO_ED.ticket)), canDraw = can > 0 && !d.pending && !v.busy
  const odds = v.odds ? `<div class="evo-ed-box"><h3>${t("ed.oddsTitle")}</h3><table class="evo-odds"><tr><th></th><th>${t("ed.oddsBase")}</th></tr>
      ${["A", "B", "C"].map((k) => `<tr><td>${t("ed.reserve", { r: k })}</td><td>${pct(EVO_ED.odds[k])}</td></tr>`).join("")}</table>
      <div class="evo-hint">${t("ed.oddsHow", { a: EVO_ED.pity.A, b: EVO_ED.pity.B, a1: EVO_ED.pity.A - 1, b1: EVO_ED.pity.B - 1 })}</div>
      <h3>${t("ed.earn")}</h3><div class="evo-hint">${t("ed.earnZones", { got: d.zoneGot, cap: EVO_ED.zoneCapPerDay, wins: EVO_ED.zoneWinsPerCristal })}</div>
      <div class="evo-hint">${t("ed.earnBoss", { first: EVO_ED.bossFirstWin, again: EVO_ED.bossRepeat })}</div><div class="evo-hint">${t("ed.earnWeekly", { n: EVO_ED.weekly.reduce((a, b) => a + b, 0) })}</div></div>` : ""
  const log = v.log ? `<div class="evo-ed-box"><h3>${t("ed.history")}</h3>${d.log.length ? d.log.slice(0, 30).map((e) => `<div class="evo-ed-log">${evoSprite(e.sp, 1.6)}<span>${format(e.sp)}</span><b class="r-${e.pool}">${e.pool}</b>${e.frags ? `<em>+${e.frags}</em>` : ""}<small>${new Date(e.at).toLocaleString()}</small></div>`).join("") : `<div class="evo-hint">${t("ed.historyEmpty")}</div>`}</div>` : ""
  const open = evoEdOpenWeeks(ev), tk = s.tickets || 0
  const tabs = open.length > 1 ? `<div class="evo-ed-tabs">${open.slice().reverse().map((k) => `<div class="evo-ed-tab ${k === wk.index ? "on" : ""}" onclick="evoEdView.sel=${k}; evoRenderPanel()">${t("ed.week", { n: k + 1 })}${k === open[open.length - 1] ? ` <b>${t("ed.new")}</b>` : ""}</div>`).join("")}</div>` : ""
  const cost = (n) => { const fromT = Math.min(tk, n), rest = n - fromT; return [fromT ? `${fromT} ${EVO_TICKET}` : "", rest ? `${rest * EVO_ED.ticket} ${EVO_CRISTAL}` : ""].filter(Boolean).join(" + ") }
  const can2 = Math.min(10, tk + Math.floor(s.cristaux / EVO_ED.ticket)), canD = can2 > 0 && !d.pending && !v.busy
  return `${tabs}<div class="evo-ed-head ed-${ev.edition || "event"}"><div><h2>${t("ed.title", { name: evoEsc(evoEventName(ev)) })}${evoEdDraftOf(ev).weeks.length > 1 ? ` · ${t("ed.week", { n: wk.index + 1 })}` : ""}
      <span class="evo-ed-i" onclick="evoEdView.odds=!evoEdView.odds; evoRenderPanel()" title="${t("ed.odds")}">i</span></h2>
      <div class="evo-hint">⏱ ${t("ed.endsIn", { time: evoEdLeft(ends - Date.now()) })}</div></div>
      <div class="evo-ed-wallet"><span title="${t("ed.tickets")}">${EVO_TICKET} ${tk}</span><span class="evo-cr-help" onclick="evoCristauxHelp()" title="${t("cr.title")}">${EVO_CRISTAL} ${s.cristaux.toLocaleString()} <b>?</b></span></div></div>
    ${odds}
    <div class="evo-ed-pool">${t("ed.reserve", { r: "A" })}</div><div class="evo-ed-a">${cardsOf(wk.pools.A, false)}</div>
    <div class="evo-ed-pills"><span class="evo-ed-pill b">${t("ed.guarB", { n: left("B") })}</span><span class="evo-ed-pill a">${t("ed.guarA", { n: left("A") })}</span></div>
    <div class="evo-row evo-ed-draws"><div class="evo-btn big ${canD ? "" : "off"}" onclick="evoEdDoDraw()">${t("ed.draw1")} · ${cost(1)}</div><div class="evo-btn big ${canD && can2 >= 2 ? "" : "off"}" onclick="evoEdDoDraw(10)">${t("ed.drawN", { n: Math.max(2, can2) })} · ${cost(Math.max(2, can2))}</div></div>
    <div class="evo-row evo-ed-store"><span class="evo-hint">${t("ed.store")}</span><div class="evo-btn ${s.cristaux >= EVO_ED.ticket ? "" : "off"}" onclick="evoEdBuy(1) && evoRenderPanel()">+1 ${EVO_TICKET} · ${EVO_ED.ticket} ${EVO_CRISTAL}</div><div class="evo-btn ${s.cristaux >= 10 * EVO_ED.ticket ? "" : "off"}" onclick="evoEdBuy(10) && evoRenderPanel()">+10 ${EVO_TICKET} · ${10 * EVO_ED.ticket} ${EVO_CRISTAL}</div></div>
    <div class="evo-row"><div class="evo-btn" onclick="evoEdView.all=!evoEdView.all; evoRenderPanel()">${t("ed.all")}</div><div class="evo-btn" onclick="evoEdView.log=!evoEdView.log; evoRenderPanel()">${t("ed.history")}</div></div>
    ${v.all ? `<h3>${t("ed.reserveB", { n: wk.pools.B.length })}</h3><div class="evo-grid">${cardsOf(wk.pools.B, true)}</div><h3>${t("ed.reserveC", { n: wk.pools.C.length })}</h3><div class="evo-grid">${cardsOf(wk.pools.C, true)}</div>` : ""}
    ${log}
    <div id="evo-ed-reveal"></div>`
}
// Same rules as evoEdDraw (counters incremented first, then the guarantees).
function evoEdNextOdds(c) {
  if (c.A + 1 >= EVO_ED.pity.A) return { A: 1, B: 0, C: 0 }
  if (c.B + 1 >= EVO_ED.pity.B) { const ab = EVO_ED.odds.A + EVO_ED.odds.B; return { A: EVO_ED.odds.A / ab, B: EVO_ED.odds.B / ab, C: 0 } }
  return EVO_ED.odds
}
// n draws in a row (×10 = as many draws as your cristaux pay for, up to 10), each one saved like a single draw.
function evoEdDoDraw(n = 1) {
  if (evoEdView.busy) return
  evoEdView.busy = true // a double click never draws twice
  const got = []
  for (let i = 0; i < n; i++) { const e = evoEdDraw(); if (!e) break; got.push(e); if (n > 1) evoEd().pending = null }
  evoEdView.busy = false
  if (!got.length) return
  evoRenderPanel()
  if (n > 1) { evoEdView.multi = got; saveGame() }
  evoEdShowReveal()
}
// The reveal only shows a result already saved; a reveal left unseen is shown again next time.
// Suspense first (tap to skip): a card back glowing in the Reserve's colour turns over.
function evoEdShowReveal() {
  const d = evoEd(), host = document.getElementById("evo-ed-reveal"), multi = evoEdView.multi
  if (!host || (!d.pending && !multi)) return
  const best = multi ? (multi.some((x) => x.pool === "A") ? "A" : multi.some((x) => x.pool === "B") ? "B" : "C") : d.pending.pool
  host.innerHTML = `<div class="evo-ed-reveal r-${best}" onclick="evoEdRevealNow()"><div class="evo-ed-back r-${best}"><span>?</span></div></div>`
  clearTimeout(evoEdView.timer)
  evoEdView.timer = setTimeout(evoEdRevealNow, best === "A" ? 1900 : 1200)
}
function evoEdRevealNow() {
  clearTimeout(evoEdView.timer)
  const d = evoEd(), host = document.getElementById("evo-ed-reveal"), multi = evoEdView.multi
  if (!host) return
  if (multi) {
    host.innerHTML = `<div class="evo-ed-reveal" onclick="evoEdCloseReveal()"><div class="evo-ed-reveal-in evo-ed-multi">
      <div class="evo-ed-banner">${t("ed.drawsDone", { n: multi.length })}</div><div class="evo-ed-multi-grid">${multi.map((e, i) => { const c = evoGetCard(e.uid); return `<div class="evo-ed-mcell r-${e.pool}" style="animation-delay:${i * 0.08}s">${c ? evoCardHtml(c, { small: true }) : `<div class="evo-ed-dup">${evoSprite(e.sp, 2.5)}<small>${t("ed.dup", { n: e.frags, name: format(e.sp) })}${e.shards ? ` · +${e.shards} ${evoGalIcon()}` : ""}</small></div>`}<b>${t("ed.reserve", { r: e.pool })}</b></div>` }).join("")}</div>
      <div class="evo-hint">${t("ed.tapClose")}</div></div></div>`
    return
  }
  const e = d.pending
  if (!e) return
  const card = evoGetCard(e.uid)
  host.innerHTML = `<div class="evo-ed-reveal r-${e.pool}" onclick="evoEdCloseReveal()"><div class="evo-ed-reveal-in">
    <div class="evo-ed-banner">${e.pool === "A" ? t("ed.gotA") : t("ed.reserve", { r: e.pool })}</div>
    ${card ? evoCardHtml(card) : `<div class="evo-ed-dup">${evoSprite(e.sp, 4)}<div>${t("ed.dup", { n: e.frags, name: format(e.sp) })}${e.shards ? ` · +${e.shards} ${evoGalIcon()}` : ""}</div></div>`}${e.isNew ? `<div class="evo-ed-new">${t("ed.newSpecies")}</div>` : ""}<div class="evo-hint">${t("ed.tapClose")}</div></div></div>`
}
function evoEdCloseReveal() { evoEd().pending = null; evoEdView.multi = null; saveGame(); evoRenderPanel() }

function evoAddMenus() {
  const after = document.getElementById("menu-item-journal") || document.getElementById("menu-item-travel")
  if (!after || document.getElementById("menu-item-events")) return
  // No Cards menu since 15/12: the Pokedex shows every Pokemon as its card (scripts/evo/collection.js).
  after.insertAdjacentHTML("afterend", `<div class="menu-item" id="menu-item-events" onClick="evoEventGo()"><img src="img/items/festivalTicket.png"><span>${t("tab.event")}</span></div>
    <div class="menu-item" id="menu-item-draft" onClick="evoOpenPanel('draft')"><img src="img/items/ticket.png"><span>${t("tab.draft")}</span></div>
    <div class="menu-item" id="menu-item-market" onClick="evoOpenPanel('market')"><img src="img/items/megaShard.png"><span>${t("tab.market")}</span></div>
    <div class="menu-item" id="menu-item-rogue" onClick="evoOpenPanel('rogue')"><img src="img/items/bag.png"><span>${t("tab.rogue")}</span></div>
    <div class="menu-item" id="menu-item-friends" onClick="evoOpenPanel('friends')"><img src="img/items/heartScale.png"><span>${t("tab.friends")}</span></div>
`) // League tab paused (15/12): it needs real players. Friends back (lot 85): online with an account, by code without
}
evoAddMenus()
// The game's sheets (Pokemon, item, move) live inside the main screen, under the Evo panels: moved to the page's
// top level so a sheet opened from a panel shows above it (feedback 15/12).
{ const tb = document.getElementById("tooltipBackground"); if (tb && tb.parentElement !== document.body) document.body.appendChild(tb) }
// Team is the 2nd tab again, right after Travel, before Quests (feedback 15/12).
{ const tr = document.getElementById("menu-item-travel"), tm = document.getElementById("menu-item-team"); if (tr && tm) tr.after(tm) }
setInterval(() => { const n = evoCollectFragments(); if (n && document.getElementById("evo-panel")?.style.display === "flex" && evoPanelTab === "cards" && !document.activeElement?.classList.contains("evo-search")) evoRenderPanel() }, 5000)

// ---- skipping the opening screens (feedback of 11/12): tap once, a hint appears, tap again within 3 s ----
function evoTapTwice(el, done) {
  let armed = 0
  el.addEventListener("click", () => {
    if (Date.now() - armed < 3000) { el.querySelector(".evo-skip-hint")?.remove(); armed = 0; return done() }
    armed = Date.now()
    let h = el.querySelector(".evo-skip-hint")
    if (!h) { h = document.createElement("div"); h.className = "evo-skip-hint"; el.appendChild(h) }
    h.textContent = t("skip.again")
    setTimeout(() => { if (Date.now() - armed >= 2900) h.remove() }, 3000)
  })
}
// The disclaimer: same screens as the original intro, with timers that a skip cancels.
let evoIntroTimers = []
window.newGameIntro = function () {
  saved.tutorial = true
  const d = document.getElementById("disclaimer-menu")
  d.style.display = "flex"; d.style.opacity = ""
  evoIntroTimers = [setTimeout(() => { d.style.opacity = "0"; document.getElementById("starter-menu").style.display = "flex" }, 5000), setTimeout(() => { d.style.display = "none" }, 6000)]
}
evoTapTwice(document.getElementById("disclaimer-menu"), () => {
  evoIntroTimers.forEach(clearTimeout)
  document.getElementById("disclaimer-menu").style.display = "none"
  document.getElementById("starter-menu").style.display = "flex"
})
// The tutorial: its message box becomes tappable; a skip ends the tutorial for good.
evoTapTwice(document.getElementById("tutorial"), () => { saved.tutorialStep = "none"; document.getElementById("tutorial").style.display = "none"; saveGame?.() })
