// Bereikbaarheid per zaal (verzoek van de eigenaar, november 2026: veelgestelde vragen over waar de zaal ligt, het
// openbaar vervoer, parkeren, rolstoeltoegankelijkheid en hoeveel bezoekers erin passen). Alleen feiten uit
// OpenStreetMap (ODbL, naamsvermelding op de pagina) via de Overpass API, nooit verzonnen:
//  1. de zaal zelf: het OSM-object op het adres uit data/theater-adressen.json (of een theater met de naam van de zaal
//     vlakbij), met de labels wheelchair (yes/limited/no) en capacity;
//  2. rond die plek: het dichtstbijzijnde treinstation (2 km), metrostation (1 km), tram- en bushalte (400 m) en
//     parkeergarages of parkeerterreinen met een naam (500 m, niet privé).
// Afstanden hemelsbreed, afgerond op 50 m. Schrijft data/theater-buurt.json; zalen die er al in staan blijven staan
// (met de hand verbeteren kan daar; "fout": true houdt een zaal leeg).
//
// Gebruik: OVERPASS=https://…/api/interpreter node scripts/theaterbuurt.mjs
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { getText, stelPauzeIn, USER_AGENT } from "../ophalen/lib/http.mjs";
import { loadData } from "../src/data.mjs";
import { createTemplates } from "../src/templates.mjs";

const vandaag = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });
const db = loadData(new URL("../data", import.meta.url).pathname, { today: vandaag });
const t = createTemplates(db, {});
const bestand = new URL("../data/theater-buurt.json", import.meta.url);
const buurt = existsSync(bestand) ? JSON.parse(readFileSync(bestand, "utf8")) : {};
const OVERPASS = process.env.OVERPASS || "https://overpass-api.de/api/interpreter";
stelPauzeIn(new URL(OVERPASS).host, 1500);

const zalen = [...db.theaters.values()].filter((z) => db.gigsForTheater(z.id).length && t.adresVan(z) && !buurt[z.id]);
console.log(`${zalen.length} zalen om te bekijken`);

const vraag = async (q) => JSON.parse(await getText(`${OVERPASS}?data=${encodeURIComponent(`[out:json][timeout:40];${q}`)}`, { headers: { "user-agent": USER_AGENT } })).elements || [];
const re = (x) => x.replace(/[.*+?^${}()|[\]\\"]/g, "\\$&");
const afstand = (a, b) => {
  const r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLon = (b[1] - a[1]) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
};
const plek = (e) => [e.lat ?? e.center?.lat, e.lon ?? e.center?.lon];
const rond = (m) => Math.max(50, Math.round(m / 50) * 50);
const osm = (e) => `https://www.openstreetmap.org/${e.type}/${e.id}`;

function bewaar() { writeFileSync(bestand, JSON.stringify(Object.fromEntries(Object.entries(buurt).sort(([a], [b]) => a.localeCompare(b))), null, 2) + "\n"); }

let klaar = 0, gevonden = 0;
for (const z of zalen) {
  try {
    const a = t.adresVan(z);
    const c = t.geoPlaats(z.plaats, z.land);
    if (!c) continue;
    const m = a.straat.match(/^(.+?)\s+(\d+)\S*$/);
    const naam = z.naam.replace(new RegExp(`\\s*${re(z.plaats)}$`, "i"), "");
    // De zaal: op het adres (exacte straatnaam, het huisnummer kiezen we hier; een regex op het huisnummer maakt de
    // vraag aan Overpass erg traag), anders een theater met de naam vlakbij de plaats.
    const opAdres = m ? (await vraag(`nwr(around:5000,${c[0]},${c[1]})["addr:street"="${m[1].replace(/"/g, "")}"];out tags center;`)).filter((e) => new RegExp(`^${m[2]}([^0-9]|$)`).test(e.tags["addr:housenumber"] || "")) : [];
    const kandidaten = opAdres.length ? opAdres : await vraag(`nwr(around:5000,${c[0]},${c[1]})["amenity"~"^(theatre|arts_centre|community_centre)$"]["name"~"^${re(naam)}",i];out tags center 5;`);
    const zaal = kandidaten.find((e) => /theatre|arts_centre/.test(e.tags.amenity || "")) || kandidaten.find((e) => e.tags.amenity || e.tags.name) || kandidaten[0];
    if (!zaal) { console.log(`niet gevonden: ${z.id}`); continue; }
    const p = plek(zaal);
    const om = await vraag(`(nwr(around:2000,${p[0]},${p[1]})["railway"="station"];nwr(around:1000,${p[0]},${p[1]})["station"="subway"];node(around:400,${p[0]},${p[1]})["railway"="tram_stop"];node(around:400,${p[0]},${p[1]})["highway"="bus_stop"];nwr(around:500,${p[0]},${p[1]})["amenity"="parking"]["name"]["access"!~"private|customers|permit"];);out tags center;`);
    const metAfstand = om.filter((e) => e.tags.name).map((e) => ({ e, m: afstand(p, plek(e)) })).sort((x, y) => x.m - y.m);
    const eerste = (f) => { const x = metAfstand.find(({ e }) => f(e.tags)); return x ? { naam: x.e.tags.name, m: rond(x.m) } : undefined; };
    const r = {
      lat: +p[0].toFixed(5), lon: +p[1].toFixed(5), osm: osm(zaal),
      trein: eerste((g) => g.railway === "station" && !/subway|light_rail/.test(g.station || "") && g.train !== "no"),
      metro: eerste((g) => g.station === "subway" || g.subway === "yes"),
      tram: eerste((g) => g.railway === "tram_stop"),
      bus: eerste((g) => g.highway === "bus_stop"),
      parkeren: [...new Map(metAfstand.filter(({ e }) => e.tags.amenity === "parking" && !/^P\s?\d+$/i.test(e.tags.name)).map(({ e, m }) => [e.tags.name, { naam: e.tags.name, m: rond(m), garage: /multi-storey|underground/.test(e.tags.parking || "") }])).values()].slice(0, 3),
      ...(["yes", "limited", "no"].includes(zaal.tags.wheelchair) ? { rolstoel: zaal.tags.wheelchair } : {}),
      ...(/^\d+$/.test(zaal.tags.capacity || "") && Number(zaal.tags.capacity) >= 20 ? { capaciteit: Number(zaal.tags.capacity) } : {}),
      opgehaald: vandaag,
    };
    for (const k of Object.keys(r)) if (r[k] === undefined || (Array.isArray(r[k]) && !r[k].length)) delete r[k];
    buurt[z.id] = r;
    gevonden++;
  } catch (e) { console.log(`fout bij ${z.id}: ${e.message}`); }
  if (++klaar % 10 === 0) { console.log(`${klaar}/${zalen.length}, ${gevonden} gevonden`); bewaar(); }
}
bewaar();
console.log(`${gevonden} zalen met bereikbaarheid (${Object.keys(buurt).length} in totaal)`);
