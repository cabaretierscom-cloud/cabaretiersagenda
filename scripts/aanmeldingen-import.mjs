// Speeldata die een zaal, artiest of organisator zelf aanmeldt per mail aan de redactie (december 2026, verzoek van de
// eigenaar). Elke regel komt uit een mail die de eigenaar doorstuurde; de bron is de kaartlink uit die mail. Alleen
// wat er in de mail staat, nooit aanvullen of schatten. Voor een vaste reeks of een eigen speellijst liever een bron.
// Gebruik: node scripts/aanmeldingen-import.mjs, daarna npm run samenvoegen.
import { writeFileSync } from "node:fs";

// Per aanmelding: wie het stuurde en wanneer, en de avonden.
const AANMELDINGEN = [
  {
    // Mail van Michel de Jong (Comedy Club Uitgeest · Café 't Portiertje), december 2026, met poster (foto Viktor Bentley).
    van: "Comedy Club Uitgeest",
    theater: { zoeken: true, naam: "Comedy Club Uitgeest", plaats: "Uitgeest", land: "NL", website: null, soort: "comedyclub" },
    avonden: [
      { artiesten: ["Kees Meerman"], titel: "De Kracht van Zacht", genre: "cabaret", datum: "2027-02-13", tijd: "20:00", bron: "https://www.ticketkantoor.nl/shop/ComedyClubUitgeest" },
    ],
  },
];

const speeldata = AANMELDINGEN.flatMap(({ theater, avonden }) => avonden.map((a) => ({
  theater, artiesten: a.artiesten, titel: a.titel, genre: a.genre, datum: a.datum, tijd: a.tijd ?? null,
  status: a.status || "gepland", soort: a.soort ?? null, bron: a.bron,
})));
const opgehaald = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });
writeFileSync(new URL("../data/bronnen/aanmeldingen.json", import.meta.url), JSON.stringify({
  bron: "aanmeldingen", naam: "Aanmeldingen per mail (import)", soort: "speellijst", opgehaald, theaters: [], speeldata, recensies: {},
}, null, 2) + "\n");
console.log(`${speeldata.length} speeldata geschreven naar data/bronnen/aanmeldingen.json`);
