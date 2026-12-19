// Speeldata die een zaal, artiest of organisator zelf aanmeldt per mail aan de redactie (december 2026, verzoek van de
// eigenaar). Elke regel komt uit een mail die de eigenaar doorstuurde; de bron is de kaartlink uit die mail. Alleen
// wat er in de mail staat, nooit aanvullen of schatten. Voor een vaste reeks of een eigen speellijst liever een bron.
// Gebruik: node scripts/aanmeldingen-import.mjs, daarna npm run samenvoegen.
import { writeFileSync } from "node:fs";

// Per aanmelding: wie het stuurde en wanneer, en de avonden.
const AANMELDINGEN = [
  {
    // Mail van Michel de Jong (Comedy Club Uitgeest · Café 't Portiertje), december 2026, met poster (foto Viktor Bentley).
    // Comedy Club Uitgeest is Puncher Uitgeest (verzoek van de eigenaar, 19 december 2026): de avond staat bij die zaal.
    van: "Comedy Club Uitgeest",
    theater: { zoeken: true, naam: "Puncher Comedy Club Uitgeest", plaats: "Uitgeest", land: "NL", website: "https://puncher.nl/uitgeest/", soort: "comedyclub" },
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
  {
    // Mail van Iris Feijen (programmeur Het Theater Blaricum), 8 december 2026: cabaret dat nog ontbrak. De kaartlink
    // is de voorstellingspagina op hettheater.nl (uit de sitemap van de zaal); Peter Heerschop en Maarten Westra
    // Hoekzema staan daar nog niet, dus de homepage. Geen tijden (de pagina's laden die met JavaScript). Joost
    // Spijkers (6 maart) komt van zijn eigen speellijst, die nu goed gelezen wordt; Lovella Telesford was er al.
    van: "Het Theater Blaricum",
    theater: { zoeken: true, naam: "Het Theater", plaats: "Blaricum", land: "NL", website: "https://hettheater.nl" },
    avonden: [
      { artiesten: ["Keistad Cabaret Festival"], titel: "Finalistentournee", genre: "cabaret", datum: "2026-12-10", bron: "https://hettheater.nl/voorstelling/keistad-cabaret-festival-kcf-10-12-2026-277441" },
      { artiesten: ["DE MEIDEN van toen"], titel: "Naar de getver", genre: "cabaret", datum: "2027-01-16", bron: "https://hettheater.nl/voorstelling/de-meiden-van-toen-16-01-2027-277653" },
      { artiesten: ["Anne & Bas"], titel: "De Natte Dromen Revue", genre: "cabaret", datum: "2027-01-21", bron: "https://hettheater.nl/voorstelling/anne-bas-21-01-2027-277755" },
      { artiesten: ["Peter Heerschop"], titel: "Lieve Marianne", genre: "cabaret", datum: "2027-01-23", soort: "try-out", bron: "https://hettheater.nl/" },
      { artiesten: ["Mylou Frencken"], titel: "Familie voor beginners", genre: "cabaret", datum: "2027-01-24", bron: "https://hettheater.nl/voorstelling/mylou-frencken-24-01-2027-277843" },
      { artiesten: ["Gavin Reijnders"], titel: "Jazzebelle", genre: "cabaret", datum: "2027-01-30", bron: "https://hettheater.nl/voorstelling/gavin-reijnders-30-01-2027-277756" },
      { artiesten: ["ZIJ & Aron Elstak"], titel: "Match", genre: "cabaret", datum: "2027-02-05", bron: "https://hettheater.nl/voorstelling/zij-aron-elstak-05-02-2027-277651" },
      { artiesten: ["Chris Verlaan"], titel: "Ach, er komen geen kindjes van", genre: "cabaret", datum: "2027-02-12", bron: "https://hettheater.nl/voorstelling/chris-verlaan-12-02-2027-277699" },
      { artiesten: ["Maartje Mikx"], titel: "Ze vraagt erom", genre: "cabaret", datum: "2027-02-13", soort: "try-out", bron: "https://hettheater.nl/voorstelling/maartje-mikx-13-02-2027-277698" },
      { artiesten: ["Viggo Waas"], titel: "Eigenlijk", genre: "cabaret", datum: "2027-02-18", bron: "https://hettheater.nl/voorstelling/viggo-waas-18-02-2027-277856" },
      { artiesten: ["Stefan de Kogel"], titel: "Sloopkogel", genre: "cabaret", datum: "2027-03-05", soort: "try-out", bron: "https://hettheater.nl/voorstelling/stefan-de-kogel-05-03-2027-277661" },
      { artiesten: ["Luuk Ransijn"], titel: "Uitkijk", genre: "cabaret", datum: "2027-03-11", bron: "https://hettheater.nl/voorstelling/luuk-ransijn-11-03-2027-277710" },
      { artiesten: ["Guido Spek"], titel: "Spektakel", genre: "cabaret", datum: "2027-03-18", soort: "try-out", bron: "https://hettheater.nl/voorstelling/guido-spek-18-03-2027-277660" },
      { artiesten: ["Dokter Bart Stuart"], titel: "Ontsteking", genre: "cabaret", datum: "2027-03-25", soort: "try-out", bron: "https://hettheater.nl/voorstelling/dokter-bart-stuart-25-03-2027-277680" },
      { artiesten: ["Maarten Westra Hoekzema"], titel: "Ik had eigenlijk nee moeten zeggen", genre: "cabaret", datum: "2027-04-01", bron: "https://hettheater.nl/" },
      { artiesten: ["Yunus Aktaş"], titel: "Nieuw Programma", genre: "cabaret", datum: "2027-04-15", soort: "try-out", bron: "https://hettheater.nl/voorstelling/yunus-aktas-15-04-2027-277871" },
      { artiesten: ["Bolder & Van Santen"], titel: "Looprat", genre: "cabaret", datum: "2027-04-17", soort: "try-out", bron: "https://hettheater.nl/voorstelling/bolder-van-santen-17-04-2027-277701" },
      { artiesten: ["Thjum Arts"], titel: "Ja, ik wil", genre: "cabaret", datum: "2027-04-22", soort: "try-out", bron: "https://hettheater.nl/voorstelling/thjum-22-04-2027-277713" },
    ],
  },
  {
    // Mail van Koos Blauw (programmeur Theaterkerk Wadway), 11 december 2026: aanvullingen. De bron is de
    // voorstellingspagina op theaterkerkwadway.nl (titels van de maandpagina's daar); geen tijden (de site noemt er
    // geen). Remy Evers (27 maart) stond er al via zijn eigen speellijst. De zaal ligt in het buurtschap Wadway, met als
    // adres Spanbroek; tot december 2026 stond ze er twee keer in (ook als plaats Wadway), nu samengevoegd.
    van: "Theaterkerk Wadway",
    theater: { zoeken: true, naam: "Theaterkerk Wadway", plaats: "Spanbroek", land: "NL", website: "https://theaterkerkwadway.nl" },
    avonden: [
      { artiesten: ["Cameretten"], titel: "Finalistentournee", genre: "cabaret", datum: "2027-01-23", bron: "https://theaterkerkwadway.nl/cameretten-2/" },
      { artiesten: ["Luuk Ransijn"], titel: "Uitkijk", genre: "cabaret", datum: "2027-02-26", bron: "https://theaterkerkwadway.nl/luuk-ransijn/" },
      { artiesten: ["Amsterdams Kleinkunst Festival"], titel: "Halve Finale", genre: "cabaret", datum: "2027-03-12", bron: "https://theaterkerkwadway.nl/akf-1/" },
      { artiesten: ["Amsterdams Kleinkunst Festival"], titel: "Halve Finale", genre: "cabaret", datum: "2027-03-13", bron: "https://theaterkerkwadway.nl/akf-1/" },
      { artiesten: ["Remy Evers"], titel: "Graag gedaan", genre: "cabaret", datum: "2027-03-27", bron: "https://theaterkerkwadway.nl/remy-evers/" },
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
