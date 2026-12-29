// Nieuwste aflevering per podcast (voorstel december 2026, verzoek van de eigenaar): leest de RSS-feed van elke
// podcast in data/podcasts.json (robots.txt en pauze per site via getText()) en schrijft per podcast de titel, datum,
// duur en het geluidsbestand van de nieuwste aflevering, en het aantal afleveringen, naar
// data/podcast-afleveringen.json. Lukt een feed niet, dan blijft de vorige vondst staan.
// Alle afleveringen (titel, datum, duur, geluidsbestand; nieuwste eerst) gaan naar data/podcast-archief.json, voor de
// lijst met afleveringen op de artiestpagina (16 december 2026, verzoek van de eigenaar).
//
// Gebruik: node scripts/podcasts.mjs
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { getText } from "../ophalen/lib/http.mjs";
import { decodeEntities } from "../ophalen/lib/html.mjs";

const podcasts = JSON.parse(readFileSync(new URL("../data/podcasts.json", import.meta.url), "utf8"));
const bestand = new URL("../data/podcast-afleveringen.json", import.meta.url);
const oud = existsSync(bestand) ? JSON.parse(readFileSync(bestand, "utf8")) : {};
const archiefBestand = new URL("../data/podcast-archief.json", import.meta.url);
const oudArchief = existsSync(archiefBestand) ? JSON.parse(readFileSync(archiefBestand, "utf8")) : {};
const archief = {};
const vandaag = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });

const tekst = (x) => decodeEntities(String(x || "").replace(/^<!\[CDATA\[|\]\]>$/g, "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const veld = (item, naam) => tekst(item.match(new RegExp(`<${naam}\\b[^>]*>([\\s\\S]*?)</${naam}>`, "i"))?.[1]);
// "01:02:03", "62:03" of seconden.
const seconden = (d) => { if (!d) return null; const s = d.split(":").map(Number); return s.some(isNaN) ? null : s.reduce((t, x) => t * 60 + x, 0); };

const uit = {};
for (const p of podcasts) {
  if (!p.feed) {
    // Zonder feed (Achter het lied: alleen op Spotify) halen we niets op; met de hand ingevulde afleveringen
    // (Cocktails & Comedy, zonder geluidsbestand) blijven staan.
    if (oud[p.id]) uit[p.id] = oud[p.id];
    if (oudArchief[p.id]) archief[p.id] = oudArchief[p.id];
    continue;
  }
  try {
    const xml = await getText(p.feed);
    const items = xml.split(/<item\b/i).slice(1);
    if (!items.length) throw new Error("geen afleveringen");
    // De nieuwste: de hoogste datum (niet elke feed zet de nieuwste bovenaan).
    const lijst = items.map((it) => ({
      titel: veld(it, "title"),
      datum: new Date(veld(it, "pubDate")),
      audio: decodeEntities(it.match(/<enclosure\b[^>]*url=["']([^"']+)["']/i)?.[1] || ""),
      duur: seconden(veld(it, "itunes:duration")),
    })).filter((x) => !isNaN(x.datum));
    lijst.sort((a, b) => b.datum - a.datum);
    const n = lijst[0];
    // Zonder de naam van de podcast achter de titel ("… | RADIO WILLEKEUR") en zonder dag en datum ("… - vrijdag 18
    // december 2026", Weer een dag): de datum staat al bij de aflevering.
    // En zonder de naam vóór een afleveringsnummer ("Mosselen om Half Twee #385 - …").
    const zonderNaam = (t) => (t.toLowerCase().startsWith(`${p.naam.toLowerCase()} #`) ? t.slice(p.naam.length + 1) : t);
    const schoon = (t) => zonderNaam(t).replace(/\s+[|–-]\s+(?:maan|dins|woens|donder|vrij|zater|zon)dag \d{1,2} [a-z]+ \d{4}$/i, "").replace(/\s*[|–-]\s*([^|–-]+)$/, (m, x) => (/^(spears|radio willekeur)/i.test(x.trim()) || x.trim().toLowerCase() === p.naam.toLowerCase() ? "" : m));
    const dag = (d) => d.toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });
    // Compact: t titel, d datum, s seconden, a geluidsbestand.
    archief[p.id] = lijst.map((x) => ({ t: schoon(x.titel), d: dag(x.datum), ...(x.duur ? { s: x.duur } : {}), ...(x.audio ? { a: x.audio } : {}) }));
    uit[p.id] = {
      titel: schoon(n.titel),
      datum: dag(n.datum),
      ...(n.audio ? { audio: n.audio } : {}),
      ...(n.duur ? { duur: n.duur } : {}),
      afleveringen: items.length,
      opgehaald: vandaag,
    };
    console.log(`${p.naam}: ${uit[p.id].datum} ${n.titel}`);
  } catch (e) {
    console.log(`${p.naam}: ${e.message}`);
    if (oud[p.id]) uit[p.id] = oud[p.id];
    if (oudArchief[p.id]) archief[p.id] = oudArchief[p.id];
  }
}
writeFileSync(bestand, JSON.stringify(uit, null, 2) + "\n");
// Eén aflevering per regel, zodat een nieuwe aflevering in git een kleine wijziging is.
writeFileSync(archiefBestand, "{\n" + Object.entries(archief).map(([id, l]) => `${JSON.stringify(id)}: [\n${l.map((x) => JSON.stringify(x)).join(",\n")}\n]`).join(",\n") + "\n}\n");
