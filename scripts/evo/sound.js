// ---- Pokechill Evo: sounds for the big moments (16/12) ----
// The game had no sound. Short chimes are synthesised with Web Audio (no audio file, nothing to download):
// a Draft draw (brighter for a featured card), a new card, a gift, a win. Quiet, never during offline catch-up,
// and one setting turns them off (saved on this device).
let evoAudio = null
function evoSoundOn() { return localStorage.getItem("evo.sound") !== "off" }
function evoSfx(kind) {
  if (!evoSoundOn() || (typeof afkSeconds !== "undefined" && afkSeconds > 0)) return
  try {
    evoAudio ||= new (window.AudioContext || window.webkitAudioContext)()
    if (evoAudio.state === "suspended") evoAudio.resume()
    const notes = { draw: [523, 659], rare: [523, 659, 784, 1047], card: [659, 784, 988], gift: [784, 988, 1175], win: [523, 784] }[kind] || [660]
    const t0 = evoAudio.currentTime
    notes.forEach((f, i) => {
      const o = evoAudio.createOscillator(), g = evoAudio.createGain(), at = t0 + i * 0.09
      o.type = "triangle"; o.frequency.value = f
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.07, at + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.35)
      o.connect(g).connect(evoAudio.destination); o.start(at); o.stop(at + 0.4)
    })
  } catch (e) {}
}
{
  const draw = evoEdDraw
  evoEdDraw = function () { const r = draw.apply(this, arguments); if (r) evoSfx(r.pool === "A" ? "rare" : "draw"); return r }
  const toast = evoToast
  evoToast = function (html, kind, live) { const r = toast.apply(this, arguments); if (kind === "card") evoSfx("card"); return r }
  const gift = evoGiftTake
  evoGiftTake = function () { const r = gift.apply(this, arguments); if (r) evoSfx("gift"); return r }
}
// Setting, next to the game's own options.
document.getElementById("settings-alternate-rotation")?.parentElement.insertAdjacentHTML("afterend", `<div>${t("snd.label")} <select id="evo-sound-set" onchange="localStorage.setItem('evo.sound', this.value); evoSfx('win')">
  <option value="on" ${evoSoundOn() ? "selected" : ""}>${t("snd.on")}</option><option value="off" ${evoSoundOn() ? "" : "selected"}>${t("snd.off")}</option></select></div>`)
