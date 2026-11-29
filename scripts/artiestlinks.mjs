// Website en sociale media van artiesten (verzoek van de eigenaar, november 2026: op de artiestpagina de website en
// de profielen van de artiest zelf). Bronnen:
//  1. de eigen website: de site waar we de speellijst van de artiest lezen (bronbestanden met soort "speellijst"),
//     alleen als de naam van de artiest in het domein staat (dus niet de site van een impresariaat zoals Bunker of
//     dgtheater.nl); daarop de profiellinks zoals bij de theaters (scripts/lib/socials.mjs);
//  2. Wikidata, voor artiesten met een Wikidata-item: officiële website (P856), Instagram (P2003), Facebook (P2013),
//     TikTok (P7085) en YouTube-kanaal (P2397). De website van de artiest zelf gaat voor.
// Een profiel dat bij artiesten met verschillende websites staat (impresariaat, zaal), valt weg.
// Schrijft data/artiest-links.json: { <artiest-id>: { website, instagram, facebook, tiktok, youtube, bronnen, opgehaald } };
// een artiest die er al in staat, blijft staan (met de hand verbeteren kan daar; "fout": true houdt een artiest leeg).
//
// Gebruik: node scripts/artiestlinks.mjs
import { readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { getText } from "../ophalen/lib/http.mjs";
import { loadData } from "../src/data.mjs";
import { PLATFORMS, socialsVan } from "./lib/socials.mjs";

const vandaag = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });
const db = loadData(new URL("../data", import.meta.url).pathname, { today: vandaag });
const bestand = new URL("../data/artiest-links.json", import.meta.url);
const links = existsSync(bestand) ? JSON.parse(readFileSync(bestand, "utf8")) : {};
const artiesten = [...db.artiesten.values()].filter((a) => !a.geenArtiest && db.gigsForArtist(a.id).length && !links[a.id]);
console.log(`${artiesten.length} artiesten om te bekijken`);

const kaal = (x) => String(x).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "");
const LOS = new Set(["van", "de", "der", "den", "het", "en", "the", "and"]);
// De naam van de artiest staat in het domein: de hele naam aaneen, of een naamdeel van minstens vijf letters.
const eigenDomein = (host, naam) => {
  const h = kaal(host.replace(/^www\./, "").replace(/\.[a-z]+$/, ""));
  if (h.includes(kaal(naam))) return true;
  return naam.split(/[\s&,]+/).filter((w) => w.length >= 5 && !LOS.has(w.toLowerCase())).some((w) => h.includes(kaal(w)));
};

// 1. Speellijstbronnen: per artiest de bron-URL's van de eigen site.
const perNaam = new Map([...db.artiesten.values()].map((a) => [kaal(a.naam), a]));
const site = new Map();
for (const f of readdirSync(new URL("../data/bronnen/", import.meta.url))) {
  if (!f.endsWith(".json")) continue;
  let d; try { d = JSON.parse(readFileSync(new URL(`../data/bronnen/${f}`, import.meta.url), "utf8")); } catch { continue; }
  if (d.soort !== "speellijst") continue;
  for (const r of d.speeldata || []) {
    const a = perNaam.get(kaal(r.artiesten?.[0] || ""));
    if (!a || site.has(a.id) || !r.bron) continue;
    try { const u = new URL(r.bron); if (eigenDomein(u.hostname, a.naam)) site.set(a.id, `${u.protocol}//${u.hostname}/`); } catch {}
  }
}
console.log(`${site.size} eigen websites uit de speellijsten`);

// 2. Wikidata
const qid = (a) => (a.geslachtBron || a.foto?.wikidata || "").match(/Q\d+/)?.[0];
const wd = new Map();
const metQ = artiesten.filter(qid);
// Per item via Special:EntityData (zoals ophalen/geslacht.mjs; /w/api.php verbiedt robots.txt).
for (const a of metQ) {
  try {
    const q = qid(a);
    const c = JSON.parse(await getText(`https://www.wikidata.org/wiki/Special:EntityData/${q}.json`)).entities?.[q]?.claims || {};
    const w = (p) => c[p]?.find((x) => x.rank !== "deprecated")?.mainsnak?.datavalue?.value;
    const r = {};
    if (w("P856")) r.website = w("P856");
    if (w("P2003")) r.instagram = `https://www.instagram.com/${w("P2003")}/`;
    if (w("P2013")) r.facebook = `https://www.facebook.com/${w("P2013")}`;
    if (w("P7085")) r.tiktok = `https://www.tiktok.com/@${w("P7085")}`;
    if (w("P2397")) r.youtube = `https://www.youtube.com/channel/${w("P2397")}`;
    if (Object.keys(r).length) wd.set(a.id, { ...r, bron: `https://www.wikidata.org/wiki/${q}` });
  } catch (e) { console.log(`Wikidata ${a.naam}: ${e.message}`); }
}
console.log(`${wd.size} artiesten met gegevens in Wikidata`);

// 3. Profielen op de eigen website
const vondst = new Map();
const rij = artiesten.filter((a) => site.has(a.id) || wd.get(a.id)?.website);
let klaar = 0;
await Promise.all(Array.from({ length: 12 }, async () => {
  for (let a; (a = rij.shift()); ) {
    const web = site.get(a.id) || wd.get(a.id).website;
    try { vondst.set(a.id, { website: web, ...socialsVan(await getText(web)) }); } catch { vondst.set(a.id, { website: web, onbereikbaar: true }); }
    if (++klaar % 50 === 0) console.log(`${klaar} sites bekeken`);
  }
}));

// Samenvoegen; een profiel dat bij artiesten met verschillende websites staat, valt weg.
const PL = Object.keys(PLATFORMS);
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };
const voorlopig = {};
for (const a of artiesten) {
  const s = vondst.get(a.id) || {}, w = wd.get(a.id) || {};
  const r = {};
  if (s.website && !s.onbereikbaar) r.website = s.website; else if (w.website) r.website = w.website;
  for (const p of PL) if (s[p] || w[p]) r[p] = s[p] || w[p];
  if (Object.keys(r).length) voorlopig[a.id] = { ...r, bronnen: [...new Set([s.website && !s.onbereikbaar && s.website, w.bron].filter(Boolean))] };
}
const hosts = new Map();
for (const v of Object.values(voorlopig)) for (const p of PL) if (v[p]) (hosts.get(v[p].toLowerCase()) || hosts.set(v[p].toLowerCase(), new Set()).get(v[p].toLowerCase())).add(host(v.website || v[p]));
let nieuw = 0;
for (const [id, v] of Object.entries(voorlopig)) {
  for (const p of PL) if (v[p] && hosts.get(v[p].toLowerCase()).size > 1) delete v[p];
  // Fanpagina's zijn niet van de artiest zelf; kaartverkoop (eventsquare) is geen eigen website.
  for (const p of PL) if (v[p] && /fan/i.test(v[p])) delete v[p];
  if (/eventsquare|ticket/i.test(v.website || "")) delete v.website;
  if (v.website || PL.some((p) => v[p])) { links[id] = { ...v, opgehaald: vandaag }; nieuw++; }
}
writeFileSync(bestand, JSON.stringify(Object.fromEntries(Object.entries(links).sort(([a], [b]) => a.localeCompare(b))), null, 2) + "\n");
console.log(`${nieuw} artiesten met website of sociale media (${Object.keys(links).length} in totaal)`);
