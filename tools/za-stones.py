# Icons of the Legends Z-A Mega Stones the game has no image for (proposal 3, 15/12/2026).
# Each one is the game's own Barbaracite sprite, recoloured to the Mega's first type. No generated art.
# Run: python tools/za-stones.py   (writes img/items/<stone>.png, 32x32, and a contact sheet in the scratch dir)
import colorsys, sys
from PIL import Image
STONES = {  # stone id: (mega id, first type); keep in step with scripts/evo/zastones.js
 "clefablite": "fairy", "victreebelite": "grass", "starminite": "water", "meganiumite": "grass", "feraligite": "water",
 "skarmorite": "steel", "froslassite": "ice", "emboarite": "fire", "excadrite": "ground", "eelektrossite": "electric",
 "chandelurite": "ghost", "chesnaughtite": "grass", "delphoxite": "fire", "greninjite": "water", "malamarite": "dark",
 "dragalgite": "poison", "drampanite": "normal", "chimechite": "psychic", "staraptite": "fighting", "golurkite": "ground",
 "meowsticite": "psychic", "crabominite": "fighting", "golisopite": "bug", "scovillainite": "grass", "glimmoranite": "rock"}
HUE = {"fairy": (330, .45), "grass": (110, .7), "water": (210, .75), "steel": (200, .15), "ice": (185, .45), "fire": (18, .85),
 "ground": (38, .6), "electric": (52, .9), "ghost": (270, .5), "dark": (260, .25), "poison": (290, .6), "normal": (45, .15),
 "psychic": (335, .7), "fighting": (5, .75), "bug": (75, .7), "rock": (45, .4)}
src = Image.open("img/items/barbaracite.png").convert("RGBA")
sheet = Image.new("RGBA", (34 * len(STONES), 34), (40, 40, 40, 255))
for n, (sid, tp) in enumerate(STONES.items()):
    h, s = HUE[tp]; out = src.copy(); px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, a = px[x, y]
            if not a: continue
            _, l, s0 = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
            if s0 < .12: continue  # keep the grey rim and the white highlights
            r2, g2, b2 = colorsys.hls_to_rgb(h / 360, l, max(.08, min(1, s0 * s / .6)))
            px[x, y] = (round(r2 * 255), round(g2 * 255), round(b2 * 255), a)
    out.save(f"img/items/{sid}.png"); sheet.paste(out, (34 * n + 1, 1))
if len(sys.argv) > 1: sheet.resize((sheet.width * 3, sheet.height * 3), Image.NEAREST).save(sys.argv[1])
