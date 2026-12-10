// Boots the real game (index.html + all scripts) headlessly in jsdom.
// Used by tests and by the wiki data extractor, so both read the actual game code.
const path = require("path");
const fs = require("fs");
const { JSDOM, VirtualConsole } = require("jsdom");

const ROOT = path.resolve(__dirname, "..");

// Only load local scripts; never images/fonts/CSS/network (fast + offline).
class LocalScriptsOnly extends require("jsdom").ResourceLoader {
  constructor(root) { super(); this.root = root; }
  fetch(url, options) {
    if (!url.startsWith("http://localhost/") || !/\.js(\?|$)/.test(url)) return null;
    const p = path.join(this.root, decodeURIComponent(new URL(url).pathname));
    return Promise.resolve(fs.readFileSync(p));
  }
}

/**
 * @param {object} opts
 * @param {string} [opts.save]   raw localStorage "gameData" to preload (string)
 * @param {object} [opts.storage] extra localStorage entries
 * @param {boolean} [opts.realtime] run the requestAnimationFrame game loops (off by default:
 *                    tests call game functions directly and offline fast-forward would make them slow)
 * @param {string} [opts.root]   game folder to boot (default: this repo); tests use it to boot the original game
 * @returns {Promise<{window, errors:string[], close:Function}>}
 */
async function bootGame(opts = {}) {
  const errors = [];
  const vc = new VirtualConsole();
  vc.on("jsdomError", (e) => {
    // jsdom does not implement media playback / canvas; those are not game errors.
    if (/Not implemented|HTMLCanvasElement|HTMLMediaElement/.test(String(e.message))) return;
    errors.push(String(e.stack || e.message || e));
  });
  vc.on("error", (...a) => {
    const m = a.join(" ");
    if (!m.includes("offline test harness")) errors.push(m);
  });

  const root = opts.root || ROOT;
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const dom = new JSDOM(html, {
    url: "http://localhost/",
    runScripts: "dangerously",
    resources: new LocalScriptsOnly(root),
    pretendToBeVisual: true,
    virtualConsole: vc,
    beforeParse(window) {
      if (opts.save !== undefined) window.localStorage.setItem("gameData", opts.save);
      for (const [k, v] of Object.entries(opts.storage || {})) window.localStorage.setItem(k, v);
      // Network is never used in tests (update checker etc.).
      window.fetch = () => Promise.reject(new Error("offline test harness"));
      window.alert = (m) => (window.__alerts = (window.__alerts || []).concat(String(m)));
      window.confirm = () => true;
      window.scrollTo = () => {};
      window.HTMLCanvasElement.prototype.getContext = () => null;
      if (!opts.realtime) window.requestAnimationFrame = () => 0;
    },
  });

  // Wait for scripts + window "load" handlers (loadGame runs there).
  await new Promise((res) => {
    if (dom.window.document.readyState === "complete") return res();
    dom.window.addEventListener("load", () => setTimeout(res, 50));
  });

  // Timers (autosave interval, update checks) must not keep Node alive after a test.
  return { window: dom.window, errors, close: () => dom.window.close() };
}

/** Evaluate an expression in the game's global scope (top-level const/let included). */
function g(window, expr) {
  return window.eval(expr);
}

module.exports = { bootGame, g, ROOT };
