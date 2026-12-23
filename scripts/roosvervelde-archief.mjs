// Voorbije speeldata van Roos Vervelde, eenmalig ingelezen van haar speellijst (23 december 2026, verzoek van de
// eigenaar). De nachtelijke bron (speellijsten.mjs) leest alleen avonden vanaf vandaag, en op roosvervelde.nl/speellijst
// stonden toen alleen avonden van oktober en november 2026; zo heeft ze meteen een artiestpagina met "Eerder te zien".
// De pagina noemt geen jaar: 2026, daar passen de weekdagen bij. Weggelaten: de Vrouwejaars (staat zelf in de agenda,
// zij speelt mee) en Comedytunes in Vlaardingen (geen zaal). Het zijn line-ups in comedyclubs, dus zonder titel.
// Gebruik: node scripts/roosvervelde-archief.mjs, daarna npm run samenvoegen.
import { writeFileSync } from "node:fs";

const BRON = "https://www.roosvervelde.nl/speellijst";
// [datum, tijd, zaal, plaats, status]
const AVONDEN = [
  ["2026-10-08", null, "Comedy Club Wicked", "Groningen", "uitverkocht"],
  ["2026-10-10", null, "Comedy Café Amsterdam", "Amsterdam", "gepland"],
  ["2026-10-12", null, "Eetcafé Oerknal", "Amsterdam", "gepland"],
  ["2026-10-14", null, "Theater Pepijn", "Den Haag", "gepland"],
  ["2026-10-16", null, "Comedy Café", "Amsterdam", "gepland"],
  ["2026-10-17", "22:00", "Comedytrain", "Amsterdam", "gepland"],
  ["2026-10-27", null, "Theater de Richel", "Amsterdam", "gepland"],
  ["2026-10-29", "20:30", "Comedytrain", "Amsterdam", "gepland"],
  ["2026-11-07", "19:00", "Comedytrain", "Amsterdam", "gepland"],
  ["2026-11-09", null, "Eetcafé Oerknal", "Amsterdam", "gepland"],
];
const speeldata = AVONDEN.map(([datum, tijd, naam, plaats, status]) => ({
  theater: { zoeken: true, naam, plaats, land: "NL", website: null },
  artiesten: ["Roos Vervelde"], titel: null, genre: "stand-up", datum, tijd, status, soort: null, bron: BRON,
}));
const opgehaald = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });
writeFileSync(new URL("../data/bronnen/roosvervelde.json", import.meta.url), JSON.stringify({
  bron: "roosvervelde", naam: "Speellijst van Roos Vervelde (archief)", soort: "speellijst", opgehaald, theaters: [], speeldata, recensies: {},
}, null, 2) + "\n");
console.log(`${speeldata.length} speeldata geschreven naar data/bronnen/roosvervelde.json`);
