//automatically checks git commits and warns when running outdated version
//PR submitted by enyxiel
//changes made by duck are marked with PR-EDIT
//
// Community Edition: the check now reads version.json from the site that serves the game
// (written by the deploy workflow with the commit id) instead of the GitHub API of the
// original repository. This works on any fork or host, has no API rate limit (the GitHub
// API allows 60 requests/hour per IP). The banner itself is unchanged: its slide-away
// animation (styles.css .update-banner) is the original answer to issue #30.

let initialCommit = null;
let updateShown = false;
let updateInterval = null;

async function getLatestCommit() {
  try {
    const res = await fetch(`version.json?t=${Date.now()}`, { cache: "no-store" });

    if (!res.ok) {
      console.warn(`Update check: version.json returned ${res.status}`);
      return null;
    }

    const data = await res.json();
    return data.build || null;

  } catch (err) {
    console.warn(`Update check failed: ${err}`);
    return null;
  }
}

async function checkForUpdates() {
  const latest = await getLatestCommit();
  if (!latest) return; // Fetch failed; try again later

  if (!initialCommit) {
    // First run: store the current commit
    initialCommit = latest;
  } else if (initialCommit !== latest) {
    // Update detected — stop polling and notify listeners
    clearInterval(updateInterval);
    window.dispatchEvent(new Event("app-update-available"));
  }
}

// Initial setup
(async () => {
  initialCommit = await getLatestCommit();

  // Poll every 5 minutes
  updateInterval = setInterval(checkForUpdates, 300000);
})();


window.addEventListener("app-update-available", () => {
  // Prevent duplicate banners
  if (updateShown) return;
  updateShown = true;
  saveGame();
  const banner = document.createElement("div");
  banner.textContent = "A new update is available";
  banner.style.position = "fixed";  
  banner.style.top = "0";  
  banner.style.left = "0";  
  banner.style.width = "100%";  
  banner.style.background = "rgb(150, 226, 87)";  
  banner.style.color = "white";  
  banner.style.padding = "10px";  
  banner.style.textAlign = "center";  
  banner.style.cursor = "pointer";  
  banner.style.zIndex = "9999";
  banner.classList = "update-banner"
  banner.onclick = () => {saveGame(); location.reload()};
  document.body.appendChild(banner);
});
