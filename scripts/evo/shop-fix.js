// ---- Pokechill Evo: clearer shop rows (feedback 16/12: "Time Candy looks impossible") ----
// The two Time Candy rows are an exchange, not a purchase (3 Time Candies <-> 1 Time Candy XL): with none of
// either they could never work and nothing said so. Rows paid with something other than Bottle Caps now say
// how many you have, and look dimmed when you cannot afford them. English-only shop names get their item name.
{
  for (const k in shop) { const m = /^[A-Z][A-Za-z ]+ x(\d+)$/.exec(shop[k].name || ""); if (m && item[shop[k].icon]) shop[k].name = `${format(shop[k].icon)} x${m[1]}` }
  shop.shoptimeCandyXL.name = t("shop.tcXL")
  shop.shoptimeCandy.name = t("shop.tc")
  const base = updateItemShop
  updateItemShop = function () {
    const r = base.apply(this, arguments)
    for (const i in shop) {
      const cur = document.getElementById(`shop-currency-${i}`)
      const c = shop[i].currency
      if (!cur || !c || c === "bottleCap" || c === "goldenBottleCap" || !item[c]) continue
      const row = cur.parentElement
      row.classList.toggle("evo-shop-short", item[c].got < shop[i].price)
      row.querySelector("span")?.insertAdjacentHTML("beforeend", ` <small class="evo-shop-have">${t("shop.have", { n: item[c].got, name: format(c) })}</small>`)
    }
    if (shopCategory === "goods" && !document.getElementById("evo-shop-tc")) document.getElementById("shop-listing")?.insertAdjacentHTML("beforeend", `<div id="evo-shop-tc" class="evo-hint">${t("shop.tcWhere")}</div>`)
    return r
  }
}
