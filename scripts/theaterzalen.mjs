// Zalen per theater met het aantal stoelen (verzoek van de eigenaar, november 2026: "voeg de zalen toe voor de 100
// grootste theaters"). Zoekt op de homepage van de zaal links naar de zalen (zalen, zaal, plattegrond, zaalinfo,
// verhuur), volgt per zaal één laag dieper (pagina's met "zaal" in het adres) en bewaart de zinnen met een aantal
// stoelen, zitplaatsen of plaatsen. Zelfde regels als het ophalen: robots.txt, een pauze per site, en een wachtrij of
// botcontrole is het einde voor die zaal. Schrijft <werkmap>/zalen.json; daarna lees je de zinnen met het oog en zet
// je per zaal de namen en aantallen met hun bron in data/theater-zalen.json (alleen wat er echt staat, nooit schatten;
// staanplaatsen of een andere opstelling tellen niet als stoelen).
//
// Gebruik: node scripts/theaterzalen.mjs <werkmap> [aantal zalen, standaard 100]
import { writeFileSync, mkdirSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { getText } from "../ophalen/lib/http.mjs";
import { decodeEntities } from "../ophalen/lib/html.mjs";
import { loadData } from "../src/data.mjs";

const [werkmap, aantal = "100"] = process.argv.slice(2);
if (!werkmap) { console.error("Gebruik: node scripts/theaterzalen.mjs <werkmap> [aantal]"); process.exit(1); }
mkdirSync(werkmap, { recursive: true });
const vandaag = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });
const db = loadData(new URL("../data", import.meta.url).pathname, { today: vandaag });
const GEEN_ZAALSITE = /ticketmatic|weeztix|eventbrite|ticketmaster|ntk\.nl|facebook|instagram|fareharbor|google\.|uitinvlaanderen|truetickets/i;
const zalen = [...db.theaters.values()]
  .filter((z) => z.website && !GEEN_ZAALSITE.test(z.website))
  .map((z) => ({ z, n: db.gigsForTheater(z.id).length }))
  .sort((a, b) => b.n - a.n)
  .slice(0, +aantal);

const LINK = /zalen|onze-zaal|de-zaal|zaalinfo|zaal-info|plattegrond|zaalplattegrond|verhuur|zakelijk|congres|faciliteiten|capaciteit/i;
const GETAL = /\b\d{1,2}[.\s]?\d{3}\b|\b\d{2,4}\b/;
const CAPACITEIT = /(stoel|zitplaats|plaatsen|personen|bezoekers|capaciteit|staanplaats)/i;

const tekstVan = (html) => decodeEntities(html
  .replace(/<(script|style|noscript|svg|header|footer|nav)\b[\s\S]*?<\/\1>/gi, " ")
  .replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|li|h[1-6]|div|section|tr|td|th|dd|dt|span)>/gi, "\n")
  .replace(/<[^>]+>/g, " "))
  .split("\n").map((r) => r.replace(/\s+/g, " ").trim()).filter((r) => r.length > 2);

function links(html, basis, re) {
  const uit = [];
  for (const [, href, inhoud] of html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    let url;
    try { url = new URL(decodeEntities(href), basis); } catch { continue; }
    if (url.host.replace(/^www\./, "") !== new URL(basis).host.replace(/^www\./, "")) continue;
    if (/\.(pdf|jpg|png)$/i.test(url.pathname)) continue;
    const tekst = inhoud.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    if (re.test(url.pathname) || re.test(tekst)) uit.push(url.href.replace(/#.*$/, ""));
  }
  return [...new Set(uit)];
}

// Regels met een aantal en een woord voor stoelen, plus koppen met "zaal" erin (de naam van de zaal).
function stukken(regels) {
  const houd = new Set();
  regels.forEach((r, i) => {
    if (r.length < 400 && GETAL.test(r) && CAPACITEIT.test(r)) for (const j of [i - 2, i - 1, i]) if (regels[j] && regels[j].length < 400) houd.add(j);
  });
  return [...houd].sort((a, b) => a - b).map((i) => regels[i]);
}

const bestand = join(werkmap, "zalen.json");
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
      const rijtje = [z.website, ...links(home, z.website, LINK).slice(0, 5)];
      const bezocht = new Set();
      for (let i = 0; i < rijtje.length && bezocht.size < 9; i++) {
        const url = rijtje[i];
        if (bezocht.has(url)) continue;
        bezocht.add(url);
        try {
          const html = i === 0 ? home : await getText(url);
          if (/redirecting to queue|queue-it/i.test(html.slice(0, 3000))) continue;
          const s = stukken(tekstVan(html));
          if (s.length) uit.paginas.push({ url, stukken: s.slice(0, 40) });
          // Pagina's per zaal ("/zalen/grote-zaal") een laag dieper.
          if (i > 0) rijtje.push(...links(html, url, /zaal|zalen/i).filter((u) => !bezocht.has(u) && u !== z.website).slice(0, 6));
        } catch (e) { uit.fouten = [...(uit.fouten || []), `${url}: ${e.message}`]; }
      }
    } catch (e) { uit.fout = e.message; }
    vondsten[z.id] = uit;
    if (++klaar % 5 === 0) { console.log(`${klaar} klaar`); writeFileSync(bestand, JSON.stringify(vondsten, null, 2)); }
  }
}));
writeFileSync(bestand, JSON.stringify(vondsten, null, 2));
const v = Object.values(vondsten);
console.log(`${v.filter((x) => x.paginas.length).length} van ${v.length} zalen met zinnen over stoelen; ${v.filter((x) => x.fout).length} met een fout`);
