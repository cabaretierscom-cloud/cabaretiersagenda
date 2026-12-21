// Zet de goedgekeurde omschrijvingen uit scripts/artiestomschrijving.mjs in data/artiest-omschrijvingen.json (korte
// intro op de artiestpagina voor artiesten zonder Wikipedia-artikel, verzoek van de eigenaar 21 december 2026).
// Per artiest: de tekst van de eigen website, zonder oproepen ("Bekijk de speellijst", "Ontdek …"), hooguit twee
// hele zinnen.
// Gebruik: node scripts/artiestomschrijving-verwerk.mjs <werkmap> <afgekeurde volgnummers, komma-gescheiden>
// Afgekeurd wordt wat niet over de artiest zelf gaat (kaartverkoper, oude voorstelling, tourreclame), Engelse
// teksten, grappen die als feit gelezen worden en teksten die afgekapt of te kort zijn.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const [werkmap, af = ""] = process.argv.slice(2);
if (!werkmap) { console.error("Gebruik: node scripts/artiestomschrijving-verwerk.mjs <werkmap> <afgekeurde volgnummers>"); process.exit(1); }
const afgekeurd = new Set(af.split(",").filter(Boolean).map(Number));
const vondsten = JSON.parse(readFileSync(join(werkmap, "omschrijvingen.json"), "utf8"));
const bestand = new URL("../data/artiest-omschrijvingen.json", import.meta.url);
const oms = existsSync(bestand) ? JSON.parse(readFileSync(bestand, "utf8")) : {};
const vandaag = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });

const OPROEP = /^(bekijk|bestel|koop|boek|reserveer|ontdek|hier vind je|mis het niet|kom (langs|kijken)|meld je|volg (ons|mij)|tickets)/i;
let nieuw = 0;
vondsten.forEach((v, i) => {
  if (afgekeurd.has(i)) return;
  let tekst = v.tekst.replace(/\s+/g, " ").trim();
  // Eén zin zonder punt aan het eind (veel meta descriptions): de punt erbij, tenzij afgekapt.
  if (!/[.!?…]$/.test(tekst) && !/(\.\.\.|\[…\])$/.test(tekst)) tekst += ".";
  let zinnen = tekst.split(/(?<=[a-z0-9à-ÿ)”"’][.!?])\s+(?=[A-ZÀ-Ý‘'"„“])/).map((z) => z.trim()).filter((z) => /[.!?]$/.test(z));
  if (zinnen.length > 1) zinnen = zinnen.filter((z) => !OPROEP.test(z));
  tekst = zinnen.filter((z) => !/\.\.\.$|…$/.test(z)).slice(0, 2).join(" ");
  if (tekst.length < 40) return;
  oms[v.id] = { tekst, bron: v.website, opgehaald: vandaag };
  nieuw++;
});
writeFileSync(bestand, JSON.stringify(Object.fromEntries(Object.entries(oms).sort(([a], [b]) => a.localeCompare(b))), null, 2) + "\n");
console.log(`${nieuw} omschrijvingen in data/artiest-omschrijvingen.json (${Object.keys(oms).length} in totaal)`);
