// Brontekst voor een biografie van artiesten zonder Wikipedia-artikel (verzoek van de eigenaar, 21 december 2026:
// "Schrijf ook een biografie voor de artiesten zonder Wikipedia-artikel"). Verzamelt per artiest wat er over hem of
// haar te lezen is: de eigen website (homepage en een pagina "over", "bio" of "about"), de voorstellingspagina's van
// de zalen (de bron van de speeldata, hooguit drie sites per artiest) en de promotekst uit data/promo.json.
// Zelfde regels als het ophalen: robots.txt en een pauze per site. Het script schrijft alleen naar <werkmap>;
// de biografie wordt daarna met de hand in eigen woorden geschreven (alleen feiten die er staan) en komt met
// `herschreven` in data/artiest-bios.json. Een artiest met een herschreven biografie slaat het script over.
//
// Gebruik: node scripts/artiestbronteksten.mjs <werkmap> [--alleen=id,id]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { getText } from "../ophalen/lib/http.mjs";
import { decodeEntities } from "../ophalen/lib/html.mjs";

const werkmap = process.argv[2];
if (!werkmap) { console.error("Gebruik: node scripts/artiestbronteksten.mjs <werkmap> [--alleen=id,id]"); process.exit(1); }
mkdirSync(werkmap, { recursive: true });
const lees = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), "utf8"));
const bios = lees("artiest-bios.json");
const links = lees("artiest-links.json");
const promo = lees("promo.json");
const oms = lees("artiest-omschrijvingen.json");
const artiesten = lees("artiesten.json");
const voorstellingen = lees("voorstellingen.json");
const speeldata = lees("speeldata.json");
const festivals = new Set(lees("festivals.json").map((f) => f.id));
const alleen = process.argv.find((a) => a.startsWith("--alleen="))?.slice(9).split(",");

// Sites die bots weigeren of die we niet ophalen (zie CLAUDE.md).
const NIET = /(^|\.)(bol\.com|rtl\.nl|theater\.nl|nu\.nl|ntk\.nl|spotify\.com|kobratheater\.nl|comedytrain\.nl|orpheus\.nl)$/;
const SPEELLIJST = new Set(["speellijsten", "5to9", "bunker", "kobra", "fris", "aanmeldingen", "jimmiedimmick"]);

const vVan = new Map();
for (const v of voorstellingen) for (const a of v.artiesten || []) (vVan.get(a) || vVan.set(a, []).get(a)).push(v);
const bronnenVan = new Map();
for (const s of speeldata) (bronnenVan.get(s.voorstelling) || bronnenVan.set(s.voorstelling, []).get(s.voorstelling)).push(s);

const kandidaten = artiesten.filter((a) => !a.geenArtiest && !festivals.has(a.id) && vVan.has(a.id)
  && !bios[a.id]?.herschreven && !bios[a.id]?.fout && (!alleen || alleen.includes(a.id)));

function alineas(html) {
  const schoon = String(html).replace(/<(script|style|noscript|svg|header|footer|nav|form|aside)\b[\s\S]*?<\/\1>/gi, " ");
  const uit = [];
  for (const [, p] of schoon.matchAll(/<(?:p|li|h[1-4]|blockquote)\b[^>]*>([\s\S]*?)<\/(?:p|li|h[1-4]|blockquote)>/gi)) {
    const t = decodeEntities(p.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
    if (t.length >= 60 && !uit.includes(t)) uit.push(t);
  }
  return uit;
}
const metaOms = (html) => decodeEntities(String(html).match(/<meta[^>]+(?:name|property)=["'](?:og:)?description["'][^>]*content=["']([^"']*)/i)?.[1] || "").trim();

async function pagina(url) {
  const host = new URL(url).hostname.replace(/^www\./, "");
  if (NIET.test(host)) return null;
  try { const html = await getText(url); return { url, html }; } catch { return null; }
}

const uit = {};
const rij = [...kandidaten];
let klaar = 0;
await Promise.all(Array.from({ length: 12 }, async () => {
  for (let a; (a = rij.shift()); ) {
    const achternaam = a.naam.split(/\s+/).pop().toLowerCase();
    const overArtiest = (t) => t.toLowerCase().includes(achternaam) || t.toLowerCase().includes(a.naam.toLowerCase());
    const r = { naam: a.naam, voorstellingen: vVan.get(a.id).map((v) => `${v.titel || "(zonder titel)"} [${v.genre}]`), eigen: [], zalen: [], promo: [] };
    if (oms[a.id]) r.omschrijving = oms[a.id].tekst;
    for (const p of promo) if (p.tekst && (p.artiest === a.naam || p.artiest === a.id)) r.promo.push({ voorstelling: p.voorstelling, van: p.van, tekst: p.tekst });
    const site = links[a.id]?.website;
    if (site && !links[a.id].fout) {
      const home = await pagina(site);
      if (home) {
        r.eigen.push({ url: site, oms: metaOms(home.html), tekst: alineas(home.html).slice(0, 25) });
        const host = new URL(site).hostname;
        const over = [...home.html.matchAll(/href=["']([^"'#]+)["']/gi)].map((m) => { try { return new URL(m[1], site).href; } catch { return null; } })
          .filter((u) => u && new URL(u).hostname === host && /\/(over|over-mij|over-ons|bio|biografie|about|wie)\b/i.test(new URL(u).pathname));
        const eerste = [...new Set(over)][0];
        if (eerste) { const p = await pagina(eerste); if (p) r.eigen.push({ url: eerste, oms: metaOms(p.html), tekst: alineas(p.html).slice(0, 30) }); }
      }
    }
    const gezien = new Set();
    for (const v of vVan.get(a.id)) for (const s of bronnenVan.get(v.id) || []) {
      if (SPEELLIJST.has(s.herkomst) || !/^https?:/.test(s.bron || "") || r.zalen.length >= 3) continue;
      const host = new URL(s.bron).hostname;
      if (gezien.has(host)) continue;
      gezien.add(host);
      const p = await pagina(s.bron);
      if (!p) continue;
      const t = alineas(p.html).filter(overArtiest).slice(0, 12);
      const m = metaOms(p.html);
      if (t.length || m) r.zalen.push({ url: s.bron, voorstelling: v.titel, oms: m, tekst: t });
    }
    uit[a.id] = r;
    if (++klaar % 25 === 0) console.log(`${klaar}/${kandidaten.length}`);
  }
}));
writeFileSync(join(werkmap, "bronteksten.json"), JSON.stringify(uit, null, 1));
console.log(`${Object.keys(uit).length} artiesten, ${Object.values(uit).filter((r) => r.eigen.length || r.zalen.length || r.promo.length).length} met brontekst`);
