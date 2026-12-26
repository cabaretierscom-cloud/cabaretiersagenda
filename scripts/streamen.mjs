// Kijkt of de voorstellingen in data/streamen.json nog op de streamingdienst staan (/streamen/, december 2026).
// Een pagina van Videoland die niet meer bestaat, stuurt door naar de voorpagina: dan krijgt de regel `weg` (datum),
// anders wordt `gecontroleerd` vandaag. Lukt een verzoek niet, dan blijft de regel zoals hij was.
import { readFileSync, writeFileSync } from "node:fs";
const pad = new URL("../data/streamen.json", import.meta.url);
const lijst = JSON.parse(readFileSync(pad, "utf8"));
const vandaag = new Date().toLocaleDateString("sv", { timeZone: "Europe/Amsterdam" });
let weg = 0;
for (const s of lijst) {
  if (s.weg || s.fout) continue;
  try {
    const r = await fetch(s.url, { redirect: "manual", headers: { "user-agent": "Mozilla/5.0 (compatible; CabaretiersBot; +https://www.cabaretiers.com/over/)" } });
    if (r.status === 200) s.gecontroleerd = vandaag;
    else if (r.status === 404 || r.status === 410 || (r.status >= 300 && r.status < 400)) { s.weg = vandaag; weg++; }
  } catch (e) { console.warn(`Niet gelukt: ${s.url} (${e.message})`); }
  await new Promise((r) => setTimeout(r, 1500));
}
writeFileSync(pad, JSON.stringify(lijst, null, 2) + "\n");
console.log(`Streamen: ${lijst.filter((s) => !s.weg).length} te zien, ${weg} nieuw weg.`);
