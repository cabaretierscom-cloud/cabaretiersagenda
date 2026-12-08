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
  {
    // Mail van Simone (Theater De Liefde, Haarlem), 8 december 2026, met een foto van de zaal. De titels zijn de
    // voorstellingen waarmee deze artiesten nu op tournee zijn; zonder tijd als de mail er geen noemt. De Dubieuze
    // Avond (samengesteld door Maaike Dirkje Hop, maar niet van haar) komt van de speellijst op maaikedirkjehop.nl.
    // Marijn (Martijn?) Crins, Tobi Kooiman en Arjan Kleton "in april" hebben nog geen datum.
    van: "Theater De Liefde",
    theater: { zoeken: true, naam: "Theater De Liefde", plaats: "Haarlem", land: "NL", website: "https://theaterdeliefde.nl" },
    avonden: [
      { artiesten: ["Chris Verlaan"], titel: "Ach, er komen geen kindjes van", genre: "cabaret", datum: "2027-01-22", tijd: "20:30", bron: "https://stichtingtheaterdeliefde.stager.co/shop/default/events/111590031" },
      { artiesten: ["Maartje Mikx"], titel: "Ze vraagt erom", genre: "cabaret", datum: "2027-02-26", tijd: "20:30", bron: "https://stichtingtheaterdeliefde.stager.co/shop/default/events/111594136" },
      { artiesten: ["ZIJ & Aron Elstak"], titel: "Match", genre: "cabaret", datum: "2027-03-20", bron: "https://stichtingtheaterdeliefde.stager.co/shop/default/events/111590535" },
      { artiesten: ["Selma Visscher"], titel: "Trekvogel", genre: "cabaret", datum: "2027-04-02", bron: "https://stichtingtheaterdeliefde.stager.co/shop/default/events/111590550" },
      { artiesten: ["Martijn Kardol"], titel: "Voor de vorm", genre: "cabaret", datum: "2027-06-05", bron: "https://theaterdeliefde.nl/" },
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
