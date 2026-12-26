// Kijkt of de voorstellingen in data/streamen.json nog op de streamingdienst staan (/streamen/, december 2026).
// Een pagina van Videoland die niet meer bestaat, stuurt door naar de voorpagina. NPO Start geeft ook voor een pagina
// die niet bestaat gewoon antwoord, maar dan met de kale titel "NPO Start" in plaats van "<voorstelling> | NPO Start".
// Netflix verbiedt robots in robots.txt, dus daar halen we niets op: of een voorstelling er nog staat, lezen we op de
// pagina "online kijken" van FilmVandaag (`bron`): een link naar de titel op Netflix, of "niet te streamen".
// Is een voorstelling verdwenen, dan krijgt de regel `weg` (datum), anders wordt `gecontroleerd` vandaag. Lukt een
// verzoek niet, dan blijft de regel zoals hij was. Lijkt van een dienst ineens alles weg, dan is eerder de site
// veranderd dan het aanbod: dan blijft alles staan en komt er een waarschuwing.
import { readFileSync, writeFileSync } from "node:fs";
const pad = new URL("../data/streamen.json", import.meta.url);
const lijst = JSON.parse(readFileSync(pad, "utf8"));
const vandaag = new Date().toLocaleDateString("sv", { timeZone: "Europe/Amsterdam" });

// true: staat er nog, false: verdwenen, null: niet te zeggen (storing, geweigerd).
async function staatErNog(s) {
  const npo = s.platform === "NPO Start";
  const netflix = s.platform === "Netflix";
  const r = await fetch(netflix ? s.bron : s.url, { redirect: npo || netflix ? "follow" : "manual", signal: AbortSignal.timeout(30000), headers: { "user-agent": "Mozilla/5.0 (compatible; CabaretiersBot; +https://www.cabaretiers.com/over/)" } });
  if (netflix) {
    if (r.status !== 200) return null;
    const html = await r.text();
    if (html.includes(`netflix.com/title/${s.url.match(/\d+$/)[0]}`)) return true;
    return /niet te streamen/i.test(html) ? false : null;
  }
  if (r.status === 404 || r.status === 410 || (r.status >= 300 && r.status < 400)) return false;
  if (r.status !== 200) return null;
  if (!npo) return true;
  const titel = (await r.text()).match(/<title[^>]*>([^<]*)<\/title>/i)?.[1].trim();
  return titel ? /\S\s*\|\s*NPO Start$/i.test(titel) : null;
}

const uitkomst = new Map();
for (const s of lijst) {
  if (s.weg || s.fout) continue;
  try { uitkomst.set(s, await staatErNog(s)); } catch (e) { console.warn(`Niet gelukt: ${s.url} (${e.message})`); }
  await new Promise((r) => setTimeout(r, 1500));
}
let weg = 0;
for (const platform of new Set(lijst.map((s) => s.platform))) {
  const regels = [...uitkomst].filter(([s]) => s.platform === platform);
  const verdwenen = regels.filter(([, ok]) => ok === false);
  const allesWeg = verdwenen.length > 1 && !regels.some(([, ok]) => ok);
  if (allesWeg) console.warn(`::warning::Streamen: alle voorstellingen op ${platform} lijken weg; niets aangepast, kijk de controle na.`);
  for (const [s, ok] of regels) {
    if (ok) s.gecontroleerd = vandaag;
    else if (ok === false && !allesWeg) { s.weg = vandaag; weg++; }
  }
}
writeFileSync(pad, JSON.stringify(lijst, null, 2) + "\n");
console.log(`Streamen: ${lijst.filter((s) => !s.weg && !s.fout).length} te zien, ${weg} nieuw weg.`);
