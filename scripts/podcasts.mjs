// Nieuwste aflevering per podcast (voorstel december 2026, verzoek van de eigenaar): leest de RSS-feed van elke
// podcast in data/podcasts.json (robots.txt en pauze per site via getText()) en schrijft per podcast de titel, datum,
// duur en het geluidsbestand van de nieuwste aflevering, en het aantal afleveringen, naar
// data/podcast-afleveringen.json. Lukt een feed niet, dan blijft de vorige vondst staan.
//
// Gebruik: node scripts/podcasts.mjs
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { getText } from "../ophalen/lib/http.mjs";
import { decodeEntities } from "../ophalen/lib/html.mjs";

const podcasts = JSON.parse(readFileSync(new URL("../data/podcasts.json", import.meta.url), "utf8"));
const bestand = new URL("../data/podcast-afleveringen.json", import.meta.url);
const oud = existsSync(bestand) ? JSON.parse(readFileSync(bestand, "utf8")) : {};
const vandaag = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });

const tekst = (x) => decodeEntities(String(x || "").replace(/^<!\[CDATA\[|\]\]>$/g, "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const veld = (item, naam) => tekst(item.match(new RegExp(`<${naam}\\b[^>]*>([\\s\\S]*?)</${naam}>`, "i"))?.[1]);
// "01:02:03", "62:03" of seconden.
const seconden = (d) => { if (!d) return null; const s = d.split(":").map(Number); return s.some(isNaN) ? null : s.reduce((t, x) => t * 60 + x, 0); };

const uit = {};
for (const p of podcasts) {
  if (!p.feed) continue; // alleen op Spotify (Achter het lied): geen feed, dus geen nieuwste aflevering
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
    uit[p.id] = {
      // Zonder de naam van de podcast achter de titel ("… | RADIO WILLEKEUR").
      titel: n.titel.replace(/\s*[|–-]\s*([^|–-]+)$/, (m, x) => (/^(spears|radio willekeur)/i.test(x.trim()) || x.trim().toLowerCase() === p.naam.toLowerCase() ? "" : m)),
      datum: n.datum.toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" }),
      ...(n.audio ? { audio: n.audio } : {}),
      ...(n.duur ? { duur: n.duur } : {}),
      afleveringen: items.length,
      opgehaald: vandaag,
    };
    console.log(`${p.naam}: ${uit[p.id].datum} ${n.titel}`);
  } catch (e) {
    console.log(`${p.naam}: ${e.message}`);
    if (oud[p.id]) uit[p.id] = oud[p.id];
  }
}
writeFileSync(bestand, JSON.stringify(uit, null, 2) + "\n");
