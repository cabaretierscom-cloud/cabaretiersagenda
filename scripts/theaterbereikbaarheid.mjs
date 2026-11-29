// Bereikbaarheid van de eigen website van de zaal (verzoek van de eigenaar, november 2026: "veel theaters hebben een
// pagina over bereikbaarheid, haal daar de informatie over openbaar vervoer en parkeren vandaan"). Zoekt op de homepage
// (en zo nodig op de contactpagina) een link naar bereikbaarheid, route, parkeren of praktische informatie, haalt die
// pagina op en bewaart de alinea's over openbaar vervoer, parkeren en rolstoeltoegankelijkheid. Zelfde regels als het
// ophalen: robots.txt, een pauze per site, en een wachtrij of blokkade (403, "queue") is het einde voor die zaal.
// Schrijft <werkmap>/bereikbaarheid.json; daarna lees je de stukken met het oog en zet je per zaal een korte samenvatting
// met de bron in data/theater-bereikbaarheid.json (alleen wat er echt staat, nooit aanvullen).
//
// Gebruik: node scripts/theaterbereikbaarheid.mjs <werkmap> [aantal zalen, standaard 50] [vanaf, standaard 0]
import { writeFileSync, mkdirSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { getText } from "../ophalen/lib/http.mjs";
import { decodeEntities } from "../ophalen/lib/html.mjs";
import { loadData } from "../src/data.mjs";

const [werkmap, aantal = "50", vanaf = "0"] = process.argv.slice(2);
if (!werkmap) { console.error("Gebruik: node scripts/theaterbereikbaarheid.mjs <werkmap> [aantal] [vanaf]"); process.exit(1); }
mkdirSync(werkmap, { recursive: true });
const vandaag = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });
const db = loadData(new URL("../data", import.meta.url).pathname, { today: vandaag });
const GEEN_ZAALSITE = /ticketmatic|weeztix|eventbrite|ticketmaster|ntk\.nl|facebook|instagram|fareharbor|google\.|uitinvlaanderen|truetickets/i;
const zalen = [...db.theaters.values()]
  .filter((z) => z.website && !GEEN_ZAALSITE.test(z.website))
  .map((z) => ({ z, n: db.gigsForTheater(z.id).length }))
  .sort((a, b) => b.n - a.n)
  .slice(+vanaf, +vanaf + +aantal);

const LINK = /bereikbaar|route|parkeren|parking|praktisch|praktische|plan[- ]je[- ]bezoek|je[- ]bezoek|uw[- ]bezoek|bezoekersinfo|bezoekinfo|bezoek-ons|adres|contact|toegankelijk|bereikbaarheid/i;
const BELANGRIJK = /bereikbaar|route|parkeren|parking|bezoek|praktisch|toegankelijk/i; // eerst deze, contact pas als laatste
const ONDERWERP = /parkeer|parkeren|parking|garage|p\+r|trein|station|ns\b|bus\b|bushalte|tram|metro|halte|openbaar vervoer|\bov\b|9292|lijn \d|fiets|rolstoel|mindervalide|invalide|toegankelijk|lift|ringleiding|gehandicapt|blauwe kaart|laadpaal|deur-tot-deur|taxi|shuttle/i;

const tekstVan = (html) => decodeEntities(html
  .replace(/<(script|style|noscript|svg|header|footer|nav)\b[\s\S]*?<\/\1>/gi, " ")
  .replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|li|h[1-6]|div|section|tr|dd|dt)>/gi, "\n")
  .replace(/<[^>]+>/g, " "))
  .split("\n").map((r) => r.replace(/\s+/g, " ").trim()).filter((r) => r.length > 2);

function links(html, basis) {
  const uit = [];
  for (const [, href, inhoud] of html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    let url;
    try { url = new URL(decodeEntities(href), basis); } catch { continue; }
    if (url.host.replace(/^www\./, "") !== new URL(basis).host.replace(/^www\./, "")) continue;
    const tekst = inhoud.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    if (LINK.test(url.pathname) || LINK.test(tekst)) uit.push({ url: url.href.replace(/#.*$/, ""), tekst });
  }
  const gezien = new Set();
  return uit.filter((l) => !gezien.has(l.url) && gezien.add(l.url))
    .sort((a, b) => (BELANGRIJK.test(b.url + b.tekst) ? 1 : 0) - (BELANGRIJK.test(a.url + a.tekst) ? 1 : 0));
}

// Alleen de regels over vervoer, parkeren en toegankelijkheid, met een regel ervoor en erna voor de samenhang.
function stukken(regels) {
  const houd = new Set();
  regels.forEach((r, i) => { if (ONDERWERP.test(r) && r.length < 900) for (const j of [i - 1, i, i + 1]) if (regels[j]) houd.add(j); });
  return [...houd].sort((a, b) => a - b).map((i) => regels[i]);
}

const bestand = join(werkmap, "bereikbaarheid.json");
const vondsten = existsSync(bestand) ? JSON.parse(readFileSync(bestand, "utf8")) : {};
const rij = zalen.filter(({ z }) => !vondsten[z.id]);
console.log(`${rij.length} zalen om te bekijken`);
let klaar = 0;
await Promise.all(Array.from({ length: 12 }, async () => {
  for (let x; (x = rij.shift()); ) {
    const { z, n } = x;
    const uit = { naam: z.naam, plaats: z.plaats, voorstellingen: n, website: z.website, paginas: [] };
    try {
      const home = await getText(z.website);
      if (/redirecting to queue|queue-it|captcha|just a moment/i.test(home.slice(0, 3000))) throw new Error("wachtrij of botcontrole");
      // Een overzichtspagina ("Je bezoek") linkt vaak door naar de echte pagina: die links komen vooraan in de rij.
      const kandidaten = links(home, z.website).slice(0, 4);
      const bezocht = new Set();
      for (let i = 0; i < kandidaten.length && bezocht.size < 7; i++) {
        const l = kandidaten[i];
        if (bezocht.has(l.url)) continue;
        bezocht.add(l.url);
        try {
          const html = await getText(l.url);
          if (/redirecting to queue|queue-it/i.test(html.slice(0, 3000))) continue;
          const s = stukken(tekstVan(html));
          const dieper = links(html, l.url).filter((d) => BELANGRIJK.test(d.url + d.tekst) && !bezocht.has(d.url));
          kandidaten.splice(i + 1, 0, ...dieper.slice(0, 3));
          if (s.length) uit.paginas.push({ url: l.url, link: l.tekst, stukken: s.slice(0, 80) });
          // Genoeg gevonden op een echte bereikbaarheidspagina: niet verder.
          if (s.filter((r) => r.length > 60).length >= 4 && BELANGRIJK.test(l.url + l.tekst)) break;
        } catch (e) { uit.fouten = [...(uit.fouten || []), `${l.url}: ${e.message}`]; }
      }
    } catch (e) { uit.fout = e.message; }
    vondsten[z.id] = uit;
    if (++klaar % 5 === 0) { console.log(`${klaar} klaar`); writeFileSync(bestand, JSON.stringify(vondsten, null, 2)); }
  }
}));
writeFileSync(bestand, JSON.stringify(vondsten, null, 2));
const v = Object.values(vondsten);
console.log(`${v.filter((x) => x.paginas.length).length} van ${v.length} zalen met tekst; ${v.filter((x) => x.fout).length} met een fout`);
