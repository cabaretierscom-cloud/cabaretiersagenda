// Haalt voor elke voorstelling in data/streamen.json zonder eigen beeld het beeld op van haar pagina bij de
// streamingdienst (besluit van de eigenaar, 26 december 2026): het grote liggende beeld bovenaan (16:9, Videoland),
// anders het deelbeeld (og:image, twitter:image of JSON-LD, bij NPO Start de versie van 16:9). Het deelbeeld van
// Videoland is een staand affiche waar boven en onder een stuk af is, vaak ook het hoofd. Zelfde regels als het ophalen: robots.txt en een pauze per site. Een beeld dat bij
// meer dan één voorstelling staat (logo, standaardbeeld van de dienst) valt weg.
// Schrijft de vondsten en de beelden naar een werkmap; scripts/streambeelden-verwerk.py zet ze na het bekijken als jpg
// in public/fotos/streamen/ en als `foto` in data/streamen.json.
//
// Gebruik: node scripts/streambeelden.mjs <werkmap>
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { getText, getBestand } from "../ophalen/lib/http.mjs";
import { decodeEntities } from "../ophalen/lib/html.mjs";

const werkmap = process.argv[2];
if (!werkmap) { console.error("Gebruik: node scripts/streambeelden.mjs <werkmap>"); process.exit(1); }
mkdirSync(join(werkmap, "beelden"), { recursive: true });
const lijst = JSON.parse(readFileSync(new URL("../data/streamen.json", import.meta.url), "utf8"));

function beeldenVan(html, pagina) {
  const uit = [];
  // Videoland: het eerste liggende beeld op de pagina hoort bij de voorstelling zelf (daaronder staan andere titels).
  const kop = html.match(/<picture[^>]*aspectRatio:\s*16 \/ 9[^>]*>\s*<source[^>]*srcset="([^"]+)"[^>]*>\s*<img[^>]*fetchPriority="high"/i)?.[1];
  if (kop) {
    const maten = decodeEntities(kop).split(/,\s+/).map((x) => x.trim().split(/\s+/)).map(([u, w]) => [u, parseInt(w)]);
    uit.push((maten.find(([, w]) => w >= 1100) || maten.at(-1))[0]);
  }
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    if (/(?:property|name)=["'](?:og:image(?::url|:secure_url)?|twitter:image(?::src)?)["']/i.test(tag)) uit.push(tag.match(/content=["']([^"']+)/i)?.[1]);
  }
  const zoek = (d) => {
    if (Array.isArray(d)) return d.forEach(zoek);
    if (!d || typeof d !== "object") return;
    for (const im of [].concat(d.image || [], d.thumbnailUrl || [])) uit.push(typeof im === "string" ? im : im?.url);
    if (d["@graph"]) zoek(d["@graph"]);
  };
  for (const [, blok] of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { zoek(JSON.parse(blok)); } catch { /* geen geldige JSON */ }
  }
  return [...new Set(uit.filter(Boolean).map((u) => { try { return new URL(decodeEntities(u), pagina).href; } catch { return null; } }).filter(Boolean))]
    .sort((x, y) => /dimensions=1200x675/.test(y) - /dimensions=1200x675/.test(x));
}

const vondsten = [];
for (const s of lijst) {
  if (s.weg || s.fout || s.foto || s.platform === "YouTube") continue; // YouTube weigert robots: daar halen we niets op
  const v = { url: s.url, naam: s.naam, titel: s.titel, platform: s.platform };
  try {
    const html = await getText(s.url);
    v.paginatitel = html.match(/<title[^>]*>([^<]*)/i)?.[1].trim();
    [v.beeld, ...v.andere] = beeldenVan(html, s.url);
    if (!v.beeld) v.reden = "geen deelbeeld op de pagina";
  } catch (e) { v.reden = e.message; }
  vondsten.push(v);
}
const aantal = new Map();
for (const v of vondsten) if (v.beeld) aantal.set(v.beeld, (aantal.get(v.beeld) || 0) + 1);
for (const [i, v] of vondsten.entries()) {
  if (!v.beeld) continue;
  if (aantal.get(v.beeld) > 1) { v.reden = "standaardbeeld van de dienst"; continue; }
  try {
    v.bestand = `beelden/${String(i).padStart(2, "0")}.bin`;
    writeFileSync(join(werkmap, v.bestand), await getBestand(v.beeld));
  } catch (e) { v.reden = e.message; delete v.bestand; }
}
writeFileSync(join(werkmap, "vondsten.json"), JSON.stringify(vondsten, null, 1) + "\n");
for (const v of vondsten) console.log(`${v.platform} | ${v.naam}: ${v.titel} | ${v.bestand ? v.beeld : v.reden}`);
console.log(`${vondsten.filter((v) => v.bestand).length} beelden voor ${vondsten.length} voorstellingen`);
