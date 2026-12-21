// Biografieën van artiesten (verzoek van de eigenaar, december 2026: "een korte intro op de artiestpagina's en een
// uitgebreide biografie onder de voorstellingen en podcasts").
// Bron: het artikel op de Nederlandstalige Wikipedia. Dit script verzamelt alleen de brontekst; de site toont alleen
// biografieën die daarna met de hand in eigen woorden zijn herschreven (alleen de feiten, eigen zinnen en opbouw) en
// `herschreven` (datum) hebben, zonder Wikipedia-vermelding (verzoek van de eigenaar 21 december 2026). Een
// herschreven regel wordt nooit overschreven, ook niet met --opnieuw, --alleen of --intro. Het artikel komt via Wikidata (sitelink nlwiki) als we het item van de
// artiest kennen, anders op naam; het moet over cabaret of comedy gaan (`VAK`), anders is het misschien een naamgenoot.
// Een doorverwijspagina telt niet. Alleen alinea's (geen lijsten met voorstellingen of prijzen), uit de inleiding en
// de secties over het leven en de loopbaan; secties als Theatervoorstellingen, Prijzen, Filmografie en Externe
// links vallen weg. Hooguit `MAX_ALINEAS` alinea's.
//
// Schrijft data/artiest-bios.json: { <artiest-id>: { intro, alineas, artikel, bron, opgehaald } }; "fout": true
// houdt een artiest leeg (verkeerd artikel). Bestaande regels blijven staan, behalve met --opnieuw.
// Na het draaien met het oog nalopen: gaat het artikel echt over deze artiest?
//
// Gebruik: NODE_EXTRA_CA_CERTS=… NODE_USE_ENV_PROXY=1 node scripts/artiestbios.mjs [--opnieuw] [--alleen=id,id] [--intro]
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { getText } from "../ophalen/lib/http.mjs";
import { stripTags, decodeEntities } from "../ophalen/lib/html.mjs";

const bestand = new URL("../data/artiest-bios.json", import.meta.url);
const bios = existsSync(bestand) ? JSON.parse(readFileSync(bestand, "utf8")) : {};
const artiesten = JSON.parse(readFileSync(new URL("../data/artiesten.json", import.meta.url), "utf8"));
const opnieuw = process.argv.includes("--opnieuw");
const alleen = process.argv.find((x) => x.startsWith("--alleen="))?.slice(9).split(",");
const vandaag = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });

const VAK = /cabaretier|cabaretière|cabaret|comedian|comédienne|komiek|humorist|stand-up|standup|kleinkunst|conférencier|conferencier|imitator|komediant|comedy/i;
const MAX_ALINEAS = 12;
// Secties met lijsten of verwijzingen, en alles daarna dat geen levensloop is.
const STOP = /^(theater|voorstelling|programma|prijzen|onderscheiding|nominatie|filmografie|film|televisie|tv|discografie|bibliografie|boeken|cd|dvd|externe|zie ook|bronnen|referenties|noten|literatuur|trivia|radio|podcast|werk$|werken|repertoire|externe links)/i;

const qid = (a) => (a.geslachtBron || a.foto?.wikidata || "").match(/Q\d+/)?.[0];

async function artikelVia(a) {
  const q = qid(a);
  if (q) {
    try {
      const e = JSON.parse(await getText(`https://www.wikidata.org/wiki/Special:EntityData/${q}.json`)).entities?.[q];
      const t = e?.sitelinks?.nlwiki?.title;
      if (t) return t;
    } catch { /* dan op naam */ }
  }
  return a.naam;
}

// Tekst van één alinea: zonder voetnoten, uitspraak en opmaak.
// Tags zonder spatie weghalen: anders wordt "<a>Nederlands</a>-<a>Belgisch</a>" "Nederlands - Belgisch".
const alinea = (p) => decodeEntities(p
  .replace(/<sup[^>]*class="[^"]*reference[^"]*"[\s\S]*?<\/sup>/g, "")
  .replace(/<style[\s\S]*?<\/style>/g, "")
  .replace(/<span[^>]*class="[^"]*(IPA|noprint)[^"]*"[\s\S]*?<\/span>/g, "")
  .replace(/<br\s*\/?>/g, " ").replace(/<[^>]*>/g, ""))
  .replace(/\[(\d+|bron\?|noot \d+|[a-z])\]/g, "").replace(/\s+([,.;:)])/g, "$1").replace(/\(\s+/g, "(").replace(/\s+/g, " ").trim();

// Eerste zin(nen) als intro: minstens 80 tekens, hooguit 260.
function introVan(t) {
  // Een zin eindigt na een kleine letter, cijfer of haakje met een punt, gevolgd door een hoofdletter
  // (dus niet bij "A.S.C.F." of "o.a.").
  const zinnen = t.split(/(?<=[a-z0-9à-ÿ)”"’][.!?])\s+(?=[A-ZÀ-Ý"“‘(])/);
  let uit = "";
  for (const z of zinnen) {
    if (uit && (uit.length >= 80 || (uit + " " + z).length > 260)) break;
    uit = uit ? `${uit} ${z}` : z;
  }
  return uit;
}

async function bioVan(a) {
  const titel = await artikelVia(a);
  const url = `https://nl.wikipedia.org/wiki/${encodeURIComponent(titel.replace(/ /g, "_"))}`;
  let html;
  try { html = await getText(url); } catch { return { reden: "geen artikel" }; }
  if (/id="disambigbox"|class="[^"]*\bdmbox/.test(html)) return { reden: "doorverwijspagina" };
  const inhoud = html.split(/<div[^>]*class="mw-content-ltr mw-parser-output"[^>]*>/)[1] || html;
  // In stukken per kop van niveau 2 (de inleiding heeft geen kop).
  const stukken = inhoud.split(/<div class="mw-heading mw-heading2"[^>]*>|<h2[ >]/);
  const alineas = [];
  stukken.forEach((s, i) => {
    if (i > 0) {
      const kop = stripTags(s.match(/<h2[^>]*>([\s\S]*?)<\/h2>/)?.[1] || s.slice(0, s.indexOf("</h2>"))).replace(/\[bewerken.*$/, "").trim();
      if (STOP.test(kop)) return;
    }
    // Alleen gewone alinea's, niet die in infoboxen of tabellen.
    const zonder = s.replace(/<table[\s\S]*?<\/table>/g, "").replace(/<div[^>]*class="[^"]*(thumb|infobox|navbox|metadata)[^"]*"[\s\S]*?<\/div>/g, "");
    for (const p of zonder.match(/<p[ >][\s\S]*?<\/p>/g) || []) {
      const t = alinea(p);
      if (t.length >= 60) alineas.push(t);
    }
  });
  if (!alineas.length) return { reden: "geen tekst" };
  if (!VAK.test(alineas.slice(0, 2).join(" "))) return { reden: "geen cabaret of comedy in de inleiding" };
  return {
    bio: { intro: introVan(alineas[0]), alineas: alineas.slice(0, MAX_ALINEAS), artikel: titel.replace(/_/g, " "), bron: url, opgehaald: vandaag },
  };
}

// --intro: alleen de intro's opnieuw maken uit de eerste alinea (zonder iets op te halen).
if (process.argv.includes("--intro")) {
  for (const b of Object.values(bios)) if (b.alineas?.length && !b.herschreven) b.intro = introVan(b.alineas[0]);
  writeFileSync(bestand, JSON.stringify(bios, null, 2) + "\n");
  process.exit(0);
}

const redenen = {};
let n = 0;
for (const a of artiesten) {
  if (alleen ? !alleen.includes(a.id) : (a.geenArtiest || (bios[a.id] && !opnieuw))) continue;
  if (bios[a.id]?.fout || bios[a.id]?.herschreven) continue;
  try {
    const r = await bioVan(a);
    if (r.bio) { bios[a.id] = r.bio; n++; console.log(`✓ ${a.naam}: ${r.bio.intro.slice(0, 110)}`); }
    else redenen[r.reden] = (redenen[r.reden] || 0) + 1;
  } catch (e) { redenen[`fout: ${e.message.slice(0, 50)}`] = (redenen[`fout: ${e.message.slice(0, 50)}`] || 0) + 1; }
}
const gesorteerd = Object.fromEntries(Object.entries(bios).sort(([x], [y]) => x.localeCompare(y)));
writeFileSync(bestand, JSON.stringify(gesorteerd, null, 2) + "\n");
console.log(`${n} biografieën gevonden`, redenen);
