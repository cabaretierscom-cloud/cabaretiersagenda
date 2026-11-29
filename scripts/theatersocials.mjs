// Sociale media per zaal (verzoek van de eigenaar, november 2026: de socialmedialinks van de theaters op de
// theaterpagina, onder plaats en website). Bron: de links op de homepage van de zaal zelf (`website`), met robots.txt
// en een pauze per site. Alleen profielpagina's (geen deelknoppen, losse berichten of evenementen); staan er op één site
// twee verschillende profielen van hetzelfde platform, dan geen van beide (twijfel). Een profiel dat bij zalen met
// verschillende websites staat (kaartverkoper, platform, gemeente) valt weg.
// Schrijft data/theater-socials.json: { <theater-id>: { instagram, facebook, tiktok, youtube, bron, opgehaald } }.
// Een zaal die er al in staat, blijft staan (met de hand verbeteren kan daar; "fout": true houdt een zaal leeg).
//
// Gebruik: node scripts/theatersocials.mjs
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { getText } from "../ophalen/lib/http.mjs";
import { PLATFORMS, socialsVan } from "./lib/socials.mjs";

const vandaag = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });
const theaters = JSON.parse(readFileSync(new URL("../data/theaters.json", import.meta.url), "utf8"));
const bestand = new URL("../data/theater-socials.json", import.meta.url);
const socials = existsSync(bestand) ? JSON.parse(readFileSync(bestand, "utf8")) : {};
const GEEN_ZAALSITE = /ticketmatic|weeztix|eventbrite|ticketmaster|ntk\.nl|facebook|instagram|fareharbor|google\.|uitinvlaanderen|truetickets/i;
const zalen = theaters.filter((t) => t.website && !GEEN_ZAALSITE.test(t.website) && !socials[t.id]);
console.log(`${zalen.length} zalen om te bekijken`);

// Vlaamse cultuurcentra linken vaak naar de gemeente of stad; dat is niet het profiel van de zaal.
const GEMEENTE = /(^|\/|@)(stad|gemeente|lokaalbestuur|yo_|uit_?in|jeugdin)|gemeente|profile\.php$/i;
const vondsten = {};
const rij = [...zalen];
let klaar = 0;
await Promise.all(Array.from({ length: 16 }, async () => {
  for (let t; (t = rij.shift()); ) {
    try {
      const pagina = new URL("/", t.website).href;
      const s = socialsVan(await getText(pagina));
      if (Object.keys(s).length) vondsten[t.id] = { ...s, bron: pagina, host: new URL(pagina).hostname.replace(/^www\./, "") };
    } catch { /* niet bereikbaar of verboden */ }
    if (++klaar % 50 === 0) console.log(`${klaar}/${zalen.length}`);
  }
}));
// Een profiel bij zalen met verschillende websites: van een platform of kaartverkoper, weg.
const hosts = new Map();
for (const v of Object.values(vondsten)) for (const p of Object.keys(PLATFORMS)) if (v[p]) (hosts.get(v[p].toLowerCase()) || hosts.set(v[p].toLowerCase(), new Set()).get(v[p].toLowerCase())).add(v.host);
let nieuw = 0;
for (const [id, v] of Object.entries(vondsten)) {
  const s = {};
  for (const p of Object.keys(PLATFORMS)) if (v[p] && hosts.get(v[p].toLowerCase()).size === 1 && !GEMEENTE.test(v[p])) s[p] = v[p];
  if (Object.keys(s).length) { socials[id] = { ...s, bron: v.bron, opgehaald: vandaag }; nieuw++; }
}
writeFileSync(bestand, JSON.stringify(Object.fromEntries(Object.entries(socials).sort(([a], [b]) => a.localeCompare(b))), null, 2) + "\n");
console.log(`${nieuw} zalen met sociale media (${Object.keys(socials).length} in totaal)`);
