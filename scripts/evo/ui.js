// ---- Pokechill Evo: one panel for Cards / Recruit / Event / Draft / Journal ----
const EVO_PS_ICON = { eclair: "ϟ", predateur: "⟁", rempart: "⛨", opportuniste: "◎", percuteur: "✸", stratege: "♜", endurant: "∞" }
const EVO_COIN = `<svg class="evo-coin" viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="10" fill="#e3b341" stroke="#8a6a1f" stroke-width="2"/><circle cx="12" cy="12" r="6" fill="none" stroke="#fff3c4" stroke-width="1.5"/><path d="M9 12h6" stroke="#8a6a1f" stroke-width="2"/></svg>`
const EVO_RANK_COLOR = ["", "#a9b1b8", "#4fbf6a", "#4f9bd1", "#9b5fd1", "#e3b341", "prism"]
let evoPanelTab = "cards"
let evoCardsView = { search: "", edition: "", team: false, select: false, chosen: new Set(), detail: null, compare: null }

function evoEsc(s) { return String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`) }

function evoGems(card) {
  return `<span class="evo-gems">${[1, 2, 3, 4, 5, 6].map((r) => `<i class="evo-gem ${r <= card.rank ? "on" : ""} ${r === 6 ? "prism" : ""}" style="${r <= card.rank && r < 6 ? `--g:${EVO_RANK_COLOR[card.rank]}` : ""}"></i>`).join("")}</span>`
}
function evoPsBadge([name, q], card) {
  const qq = card ? evoQuality(card, q) : q
  return `<span class="evo-ps q-${qq}" title="${evoEsc(t(`ps.${name}.desc`))} (${t(`q.${qq}`)})">${EVO_PS_ICON[name]} ${t(`ps.${name}`)}</span>`
}
function evoTypeIcons(sp) { return pkmn[sp].type.map((tp) => `<img class="evo-type" src="img/icons/${tp}.svg" style="background:${returnTypeColor(tp)}" title="${format(tp)}">`).join("") }

function evoCardHtml(card, opts = {}) {
  const sp = card.sp
  const shiny = pkmn[sp].shiny && !opts.noShiny
  return `<div class="evo-card ed-${card.ed} ${opts.small ? "small" : ""} ${opts.selected ? "selected" : ""}" ${opts.click ? `onclick="${opts.click}"` : ""}>
    <div class="evo-card-top"><span class="evo-card-ed">${t("ed." + card.ed)}</span>${card.lock ? `<span class="evo-lock">🔒</span>` : ""}${opts.count > 1 ? `<span class="evo-count">x${opts.count}</span>` : ""}</div>
    <img class="evo-card-sprite" src="img/pkmn/${shiny ? "shiny" : "sprite"}/${sp}.png">
    <div class="evo-card-name">${format(sp)}</div>
    <div class="evo-card-types">${evoTypeIcons(sp)}</div>
    <div class="evo-card-ps">${card.ps.map((p) => evoPsBadge(p, card)).join("")}</div>
    ${evoGems(card)}
    ${card.train ? `<div class="evo-train-mini" title="${t("card.training")}"><span style="width:${(card.train / EVO_TRAIN_MAX) * 100}%"></span></div>` : ""}
  </div>`
}

function evoStatBars(card) {
  return `<div class="evo-stats">${EVO_STATS.map((st) => {
    const m = evoStatMult(card, st)
    const w = Math.max(4, Math.min(100, 50 + (m - 1) * 250))
    return `<div class="evo-stat"><span>${t("stat." + st)}</span><span class="evo-stat-bar ${m > 1 ? "up" : m < 1 ? "down" : ""}"><span style="width:${w}%"></span></span><span class="evo-stat-stars">${"★".repeat(pkmn[card.sp].bst[st])}</span></div>`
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
  const tabs = ["cards", "recruit", "event", "draft", "journal"]
  const body = { cards: evoCardsTab, recruit: evoRecruitTab, event: evoEventTab, draft: evoDraftTab, journal: () => evoJournalHtml() }[evoPanelTab]()
  el.innerHTML = `<div class="evo-panel-box">
    <div class="evo-panel-head">
      <div class="evo-tabs">${tabs.map((k) => `<div class="evo-tab ${k === evoPanelTab ? "on" : ""}" onclick="evoOpenPanel('${k}')">${t("tab." + k)}</div>`).join("")}</div>
      <div class="evo-wallet"><span title="${t("res.coins.desc")}">${EVO_COIN} ${s.coins.toLocaleString()}</span><span title="${t("res.candy.desc")}"><img src="img/items/rareCandy.png"> ${item.rareCandy.got}</span></div>
      <div class="evo-close" onclick="evoClosePanel()">✕</div>
    </div>
    <div class="evo-panel-body">${body}</div></div>`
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
  const q = v.search.toLowerCase()
  const list = evoOwnedSpecies().filter((sp) => {
    if (q && !format(sp).toLowerCase().includes(q) && !sp.toLowerCase().includes(q)) return false
    if (v.team && !evoInTeam(sp)) return false
    if (v.edition && !evoCardsOf(sp).some((c) => c.ed === v.edition)) return false
    return true
  }).sort((a, b) => (evoInTeam(b) - evoInTeam(a)) || (Object.values(s.cards).filter((c) => c.sp === b).length - Object.values(s.cards).filter((c) => c.sp === a).length) || format(a).localeCompare(format(b)))
  const spare = Object.values(s.cards).filter((c) => evoCanTransfer(c))
  const shown = list.slice(0, 120)
  const grid = v.select
    ? spare.filter((c) => list.includes(c.sp)).map((c) => evoCardHtml(c, { small: true, selected: v.chosen.has(c.uid), click: `evoToggleChoose('${c.uid}')` })).join("") || `<div class="evo-empty">${t("cards.noSpare")}</div>`
    : shown.map((sp) => evoCardHtml(evoEquippedCard(sp), { small: true, count: evoCardsOf(sp).length, click: `evoShowDetail('${sp}')` })).join("")
  return `<div class="evo-toolbar">
      <input class="evo-search" placeholder="${t("cards.search")}" value="${evoEsc(v.search)}" oninput="evoCardsView.search=this.value; evoRenderPanelKeepFocus()">
      <select onchange="evoCardsView.edition=this.value; evoRenderPanel()"><option value="">${t("cards.allEditions")}</option>${Object.keys(evoEditions).map((e) => `<option value="${e}" ${v.edition === e ? "selected" : ""}>${t("ed." + e)}</option>`).join("")}</select>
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
  const rankCost = evoRankCost[card.rank]
  const cmp = evoCardsView.compare ? copies.find((c) => c.uid === evoCardsView.compare) : null
  const why = { level: t("card.needLevel", { lvl: evoTrainNeedsLevel(card.train) }), candy: t("card.needCandy"), max: t("card.maxed"), coins: t("card.needCoins"), frags: t("card.needFrags"), cap: t("card.cap") }
  return `<div class="evo-toolbar"><div class="evo-btn" onclick="evoCardsView.detail=null; evoRenderPanel()">← ${t("cards.back")}</div><span class="evo-frags"><img src="img/pkmn/sprite/${sp}.png"> ${t("res.frags", { n: s.frags[sp] || 0 })}</span></div>
  <div class="evo-detail">
    <div class="evo-detail-card">${evoCardHtml(card)}
      <div class="evo-actions">
        ${evoIsEquipped(card) ? `<div class="evo-btn off">${t("card.equipped")}</div>` : `<div class="evo-btn" onclick="evoEquip(evoGetCard('${card.uid}')); evoRenderPanel()">${t("card.equip")}</div>`}
        ${card.base ? "" : `<div class="evo-btn" onclick="const c=evoGetCard('${card.uid}'); c.lock=!c.lock; evoRenderPanel()">${card.lock ? t("card.unlock") : t("card.lock")}</div>`}
      </div>
    </div>
    <div class="evo-detail-info">
      <h3>${t("card.stats")}</h3>${evoStatBars(card)}
      ${card.tilt ? `<div class="evo-hint">${t("card.tilt", { up: t("stat." + card.tilt[0]), down: t("stat." + card.tilt[1]) })}</div>` : ""}
      <h3>${t("card.playstyles")}</h3>${card.ps.map((p) => `<div class="evo-ps-line">${evoPsBadge(p, card)} <span>${t(`ps.${p[0]}.desc`)}</span></div>`).join("")}
      <h3>${t("card.training")} <small>${card.train}/${EVO_TRAIN_MAX}</small></h3>
      <div class="evo-bar"><span style="width:${(card.train / EVO_TRAIN_MAX) * 100}%"></span></div>
      <div class="evo-row"><div class="evo-btn ${train === true ? "" : "off"}" onclick="if(evoTrain(evoGetCard('${card.uid}'))) {evoPulse(); evoRenderPanel()}">${t("card.train")} <img src="img/items/rareCandy.png">${card.train < EVO_TRAIN_MAX ? evoTrainCost(card.train) : "-"}</div><span class="evo-hint">${train === true ? t("card.trainInfo") : why[train]}</span></div>
      <h3>${t("card.rank")} ${evoGems(card)}</h3>
      ${card.rank < EVO_RANK_MAX ? `<div class="evo-hint">${t("card.rankInfo", { coins: rankCost.coins.toLocaleString(), frags: rankCost.frags })}</div>
      <div class="evo-row">${EVO_STATS.map((st) => { const ok = evoCanRankUp(card, st); return `<div class="evo-btn ${ok === true ? "" : "off"}" title="${ok === true ? "" : why[ok] || ""}" onclick="if(evoRankUp(evoGetCard('${card.uid}'),'${st}')) {evoPulse(); evoRenderPanel()}">+ ${t("stat." + st)}</div>` }).join("")}</div>` : `<div class="evo-hint">${t("card.rankMax")}</div>`}
      ${card.specs.length ? `<div class="evo-hint">${t("card.specs")}: ${card.specs.map((x) => t("stat." + x)).join(", ")}</div>` : ""}
    </div>
  </div>
  <h3>${t("card.copies", { n: copies.length })}</h3>
  <div class="evo-grid">${copies.map((c) => `<div class="evo-copy">${evoCardHtml(c, { small: true, selected: c.uid === card.uid, click: `evoShowDetail('${sp}','${c.uid}')` })}
    ${c.uid !== card.uid ? `<div class="evo-btn small" onclick="evoCardsView.compare='${c.uid}'; evoRenderPanel()">${t("card.compare")}</div>` : ""}</div>`).join("")}</div>
  ${cmp ? `<h3>${t("card.compareTitle")}</h3><div class="evo-compare"><div>${evoCardHtml(card, { small: true })}${evoStatBars(card)}</div><div>${evoCardHtml(cmp, { small: true })}${evoStatBars(cmp)}</div></div>` : ""}`
}

function evoPulse() { const c = document.querySelector("#evo-panel .evo-detail-card .evo-card"); if (c) { c.classList.remove("pulse"); void c.offsetWidth; c.classList.add("pulse") } }

// ---------- Recruit ----------
function evoRecruitTab() {
  const s = evoCards()
  const left = evoRecruitLeft()
  const ev = evoCurrentEvent()
  const offer = (k) => {
    const d = evoRecruits[k]
    const ok = left > 0 && s.coins >= d.cost
    return `<div class="evo-offer">
      <h3>${t("recruit." + k)}</h3><div class="evo-hint">${k === "event" ? t("recruit.eventPool", { types: ev.types.map(format).join(", ") }) : t("recruit.classicPool")}</div>
      <table class="evo-odds">${Object.entries(d.odds).map(([ed, w]) => `<tr><td>${t("ed." + (ed === "event" ? ev.edition || "event" : ed))}</td><td>${w} %</td></tr>`).join("")}</table>
      <div class="evo-btn big ${ok ? "" : "off"}" onclick="evoDoRecruit('${k}')">${EVO_COIN} ${d.cost.toLocaleString()}</div></div>`
  }
  return `<div class="evo-hint">${t("recruit.intro", { left, max: EVO_RECRUIT_DAILY })}</div>
    <div class="evo-offers">${offer("classic")}${offer("event")}</div><div id="evo-reveal"></div>`
}
function evoDoRecruit(k) {
  const card = evoRecruit(k)
  if (!card) return
  evoRenderPanel()
  document.getElementById("evo-reveal").innerHTML = `<div class="evo-reveal">${evoCardHtml(card)}</div>`
}

// ---------- Event ----------
function evoEventTab() {
  const ev = evoCurrentEvent()
  const st = evoEventState(ev)
  const reward = (r) => [r.coins ? `<span class="evo-reward">${EVO_COIN}${r.coins}</span>` : "", ...(r.items || []).map(([id, n]) => `<span class="evo-reward"><img src="img/items/${id}.png">x${n}</span>`), r.card ? `<span class="evo-reward evo-card-reward ed-${r.card}">${t("ed." + r.card)}</span>` : ""].join("")
  const objs = ev.objectives.map((o) => {
    const cur = Math.min(o.goal, st.progress[o.id] || 0)
    const done = !!st.claimed[o.id]
    return `<div class="evo-mission ${done ? "done" : ""}"><span class="evo-check">${done ? "✔" : ""}</span><span class="evo-mission-text">${t("obj." + o.kind, { goal: o.goal, type: o.type ? format(o.type) : "" })}</span>
      <span class="evo-bar small"><span style="width:${(done ? 1 : cur / o.goal) * 100}%"></span><em>${done ? o.goal : cur}/${o.goal}</em></span>${reward(o.reward)}</div>`
  }).join("")
  return `<div class="evo-event-head ed-${ev.edition || "event"}"><div><h2>${evoEsc(evoEventName(ev))}</h2><div>${evoEsc(evoEventDesc(ev))}</div>
      <div class="evo-hint">${t("event.ends", { time: returnHMS((Number(new Date(ev.end)) - Date.now()) / 1000) })} · ${ev.types.map((tp) => `<img class="evo-type" src="img/icons/${tp}.svg" style="background:${returnTypeColor(tp)}">`).join("")}</div></div></div>
    <h3>${t("event.objectives")}</h3>${objs}
    <div class="evo-hint">${t("event.drops", { edition: t("ed." + (ev.edition || "event")) })}</div>
    ${evoWeeklyHtml()}
    <div class="evo-row"><div class="evo-btn big" onclick="evoOpenPanel('draft')">${t("draft.go")}</div><div class="evo-btn big" onclick="evoOpenPanel('recruit')">${t("recruit.go")}</div></div>`
}

// ---------- Draft ----------
function evoDraftTab() {
  const d = evoDraft()
  const ev = evoCurrentEvent()
  if (!d.active) {
    const last = d.last ? `<div class="evo-hint">${t("draft.last", { wins: d.last.wins, total: EVO_DRAFT_BATTLES })}</div>${d.last.card ? evoCardHtml(evoGetCard(d.last.card.uid) || d.last.card, { small: true }) : ""}` : ""
    const free = d.freeDay !== evoDraftDay()
    const btn = (variant, type, label) => `<div class="evo-btn big ${evoDraftCanStart() ? "" : "off"}" onclick="if(evoDraftStart('${variant}'${type ? `,'${type}'` : ""})) evoRenderPanel()">${label}<small>${free ? t("draft.free") : `${EVO_COIN} ${EVO_DRAFT_COST}`}</small></div>`
    return `<div class="evo-hint">${t("draft.intro", { rounds: EVO_DRAFT_ROUNDS, battles: EVO_DRAFT_BATTLES, lvl: EVO_DRAFT_LEVEL })}</div>
      <div class="evo-row">${btn("classic", null, t("draft.classic"))}${btn(ev.draft?.variant || "type", ev.draft?.type || ev.types[0], t("draft.event", { type: format(ev.draft?.type || ev.types[0]) }))}${btn("underdogs", null, t("draft.underdogs"))}</div>
      <div class="evo-hint">${t("draft.rewards")}</div>${last}`
  }
  const picks = `<div class="evo-picks">${d.picks.map((p) => `<div class="evo-pick">${evoSprite(p.sp, 2.5)}<span>${format(p.sp)}</span>${evoPsBadge([p.ps, p.q])}</div>`).join("")}${Array(EVO_DRAFT_ROUNDS - d.picks.length).fill(`<div class="evo-pick empty">?</div>`).join("")}</div>`
  if (d.stage === "pick") {
    return `<h3>${t("draft.round", { n: d.picks.length + 1, total: EVO_DRAFT_ROUNDS })}</h3>${picks}
      <div class="evo-offers">${d.offers.map((o, i) => `<div class="evo-draft-offer" onclick="evoDraftPick(${i}); evoRenderPanel()">${evoCardHtml({ sp: o.sp, ed: "limited", rank: 1, specs: [], train: 0, ps: [[o.ps, o.q]] }, { noShiny: true })}
        <div class="evo-hint">${t("draft.division", { div: returnPkmnDivision(pkmn[o.sp]) })} · ${pkmn[o.sp].caught > 0 ? t("draft.owned") : t("draft.new")}</div></div>`).join("")}</div>`
  }
  return `<h3>${t("draft.ready", { n: d.wins + 1, total: EVO_DRAFT_BATTLES })}</h3>${picks}
    <div class="evo-hint">${t("draft.tip")}</div>
    <div class="evo-row"><div class="evo-btn big" onclick="evoDraftFight()">${t("draft.fight")}</div><div class="evo-btn warn" onclick="if(confirm('${t("draft.abandonConfirm")}')) {evoDraftAbandon(); evoRenderPanel()}">${t("draft.abandon")}</div></div>`
}

function evoAddMenus() {
  const after = document.getElementById("menu-item-journal") || document.getElementById("menu-item-travel")
  if (!after || document.getElementById("menu-item-cards")) return
  after.insertAdjacentHTML("afterend", `<div class="menu-item" id="menu-item-cards" onClick="evoOpenPanel('cards')"><img src="img/items/pokeball.png" style="filter:hue-rotate(180deg)"><span>${t("tab.cards")}</span></div>
    <div class="menu-item" id="menu-item-events" onClick="evoOpenPanel('event')"><img src="img/items/festivalTicket.png"><span>${t("tab.event")}</span></div>`)
}
evoAddMenus()
setInterval(() => { const n = evoCollectFragments(); if (n && document.getElementById("evo-panel")?.style.display === "flex" && evoPanelTab === "cards" && !document.activeElement?.classList.contains("evo-search")) evoRenderPanel() }, 5000)
