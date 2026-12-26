"""Tweede stap van scripts/streambeelden.mjs: de beelden (na het bekijken) als jpg van hooguit 1120 px breed in
public/fotos/streamen/ zetten en als `foto` in data/streamen.json, met `van`, `toestemming` en de pagina bij de
streamingdienst als `bron`, zonder maker (onbekend). Een oude `focus` van een portret vervalt.

Gebruik: python3 scripts/streambeelden-verwerk.py <werkmap> [afgekeurde volgnummers, komma-gescheiden]
"""
import json, os, sys
from PIL import Image

werkmap = sys.argv[1]
af = {int(x) for x in (sys.argv[2] if len(sys.argv) > 2 else "").split(",") if x.strip()}
basis = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
vondsten = json.load(open(os.path.join(werkmap, "vondsten.json")))
pad = os.path.join(basis, "data", "streamen.json")
lijst = json.load(open(pad))
regels = {s["url"]: s for s in lijst}
os.makedirs(os.path.join(basis, "public", "fotos", "streamen"), exist_ok=True)
nieuw = 0
for i, v in enumerate(vondsten):
    s = regels.get(v["url"])
    if i in af or not s or s.get("foto") or not v.get("bestand"):
        continue
    im = Image.open(os.path.join(werkmap, v["bestand"])).convert("RGB")
    im.thumbnail((1120, 1120))
    bestand = f"/fotos/streamen/{v['url'].rstrip('/').split('/')[-1]}.jpg"
    im.save(os.path.join(basis, "public", bestand.lstrip("/")), quality=80, optimize=True, progressive=True)
    s.pop("focus", None)
    s["foto"] = {
        "bestand": bestand,
        "van": s["platform"],
        "toestemming": "Besluit van de eigenaar (26 december 2026) om het beeld van de voorstelling bij de streamingdienst te gebruiken; op verzoek halen we het weg.",
        "bron": v["url"],
        "breedte": im.size[0],
        "hoogte": im.size[1],
    }
    nieuw += 1
with open(pad, "w") as f:
    f.write(json.dumps(lijst, ensure_ascii=False, indent=2) + "\n")
print(f"{nieuw} voorstellingen kregen een beeld")
