// Korte intro voor artiesten zonder Wikipedia-artikel (verzoek van de eigenaar, 21 december 2026: "gebruik de eigen
// websites voor de intro"): de omschrijving die de artiest zelf op de homepage van de eigen website geeft (meta
// description, og:description of de description in de JSON-LD). De website komt uit data/artiest-links.json.
// Zelfde regels als het ophalen: robots.txt en een pauze per site. Een tekst die bij artiesten met verschillende
// websites staat (standaardtekst van een platform) valt weg.
// Schrijft de vondsten naar <werkmap>/omschrijvingen.json; bekijk ze met het oog en zet de goede in
// data/artiest-omschrijvingen.json met scripts/artiestomschrijving-verwerk.mjs.
//
// Gebruik: node scripts/artiestomschrijving.mjs <werkmap> [--alle]   (--alle: ook artiesten met een Wikipedia-artikel)
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { getText } from "../ophalen/lib/http.mjs";
import { decodeEntities } from "../ophalen/lib/html.mjs";

const werkmap = process.argv[2];
if (!werkmap) { console.error("Gebruik: node scripts/artiestomschrijving.mjs <werkmap> [--alle]"); process.exit(1); }
mkdirSync(werkmap, { recursive: true });
const lees = (f) => { try { return JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), "utf8")); } catch { return {}; } };
const links = lees("artiest-links.json");
const bios = lees("artiest-bios.json");
const al = lees("artiest-omschrijvingen.json");
const artiesten = new Map(lees("artiesten.json").map((a) => [a.id, a]));
const kandidaten = Object.entries(links)
  .filter(([id, l]) => l.website && !l.fout && artiesten.has(id) && !al[id])
  .filter(([id]) => process.argv.includes("--alle") || !(bios[id] && !bios[id].fout && bios[id].alineas?.length))
  .map(([id, l]) => ({ id, naam: artiesten.get(id).naam, website: l.website }));
console.log(`${kandidaten.length} artiesten met een eigen website`);

function omschrijvingVan(html) {
  const meta = (naam) => html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${naam}["'][^>]+content=["']([^"']+)`, "i"))?.[1]
    || html.match(new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${naam}["']`, "i"))?.[1];
  const kandidaat = [meta("description"), meta("og:description"), meta("twitter:description")];
  for (const [, blok] of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
    try { for (const x of [].concat(JSON.parse(blok)?.["@graph"] || JSON.parse(blok))) if (typeof x?.description === "string") kandidaat.push(x.description); } catch {}
  }
  const schoon = kandidaat.filter(Boolean).map((x) => decodeEntities(decodeEntities(x)).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
  return schoon.sort((a, b) => b.length - a.length)[0] || null;
}

const vondsten = [];
const rij = [...kandidaten];
await Promise.all(Array.from({ length: 16 }, async () => {
  for (let k; (k = rij.shift()); ) {
    try {
      const tekst = omschrijvingVan(await getText(k.website));
      if (tekst && tekst.length >= 40) vondsten.push({ ...k, tekst });
    } catch { /* niet bereikbaar of verboden */ }
  }
}));
const hosts = new Map();
for (const v of vondsten) (hosts.get(v.tekst) || hosts.set(v.tekst, new Set()).get(v.tekst)).add(new URL(v.website).hostname.replace(/^www\./, ""));
const uniek = vondsten.filter((v) => hosts.get(v.tekst).size === 1).sort((a, b) => a.id.localeCompare(b.id));
writeFileSync(join(werkmap, "omschrijvingen.json"), JSON.stringify(uniek, null, 1));
console.log(`${vondsten.length} omschrijvingen gevonden, ${uniek.length} na het weghalen van standaardteksten`);
