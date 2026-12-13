// Speellijst van de Cameretten Finalistentournee (cameretten.nl/agenda/, verzoek van de eigenaar, december 2026).
// De agenda is één pagina: per maand een section.ft-maand met een kop ("DECEMBER" zonder jaar, "FEBRUARI 2027" met
// jaar) en per avond article.ft-show met de dag ("16 DEC"), de tijd, de naam van de avond (Finalistentour), de
// plaats in kapitalen, de zaal en een kaartknop (a.ft-btn, met "Uitverkocht" of "Laatste tickets").
// Alleen de Finalistentour; de tv-special en de eindpresentaties van de Comedy Class blijven weg.
// robots.txt staat alles toe. Werkt als een speellijst (soort "speellijst"): samenvoegen.mjs koppelt de zaal aan
// een bekend theater in dezelfde plaats en slaat avonden over die een theaterbron al heeft.
import { getText } from "../lib/http.mjs";

const SITE = "https://cameretten.nl/agenda/";
const MAANDEN = ["jan", "feb", "maa", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
const tekst = (s) => s.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#8217;|&rsquo;/g, "’").replace(/&#0?39;/g, "'").replace(/\s+/g, " ").trim();
// Plaatsen staan in kapitalen; een paar afkortingen voluit.
const PLAATS = { "ALPHEN A.D. RIJN": "Alphen aan den Rijn", "DEN BOSCH": "'s-Hertogenbosch", "BERKEL EN RODENRIJS": "Berkel en Rodenrijs", "CAPELLE A.D. IJSSEL": "Capelle aan den IJssel" };
const netjes = (p) => PLAATS[p] || p.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());

export default {
  id: "cameretten",
  naam: "Speellijst van Cameretten",
  soort: "speellijst",
  theaters: [],

  async ophalen({ log, vandaag }) {
    const html = await getText(SITE);
    const [vj, vm] = vandaag.split("-").map(Number);
    const out = [];
    for (const maand of html.split(/<section class="ft-maand">/).slice(1)) {
      const kop = tekst(maand.match(/ft-maand__titel">([\s\S]*?)<\/h2>/)?.[1] || "");
      const jaarKop = kop.match(/\d{4}/)?.[0];
      for (const show of maand.split(/<article class="ft-show">/).slice(1)) {
        const naam = tekst(show.match(/ft-show__naam">\s*<strong>([\s\S]*?)<\/strong>/)?.[1] || "");
        if (!/finalisten?tou?r/i.test(naam)) continue;
        const d = tekst(show.match(/ft-dag-num">([\s\S]*?)<\/span>/)?.[1] || "").toLowerCase().match(/(\d{1,2})\s+([a-z]{3})/);
        const mnd = d ? MAANDEN.indexOf(d[2] === "mrt" ? "maa" : d[2]) + 1 : 0;
        if (!mnd) continue;
        // Zonder jaar in de maandkop: dit jaar, of volgend jaar als de maand al voorbij is.
        const jaar = jaarKop ? Number(jaarKop) : mnd < vm ? vj + 1 : vj;
        const datum = `${jaar}-${String(mnd).padStart(2, "0")}-${d[1].padStart(2, "0")}`;
        const plaats = netjes(tekst(show.match(/ft-stad">([\s\S]*?)<\/strong>/)?.[1] || ""));
        // "Theater Zundert (locatie Wierenbos)": de locatie tussen haakjes hoort niet bij de naam.
        const zaal = tekst(show.match(/ft-theater">([\s\S]*?)<\/span>/)?.[1] || "").replace(/\s*\(locatie [^)]*\)/i, "");
        if (datum < vandaag || !plaats || !zaal) continue;
        const tijd = show.match(/ft-tijd">\s*(\d{1,2}:\d{2})/)?.[1];
        const knop = tekst(show.match(/ft-show__ticket">([\s\S]*?)<\/div>/)?.[1] || "");
        const link = show.match(/<a href="([^"]+)"[^>]*class="ft-btn/)?.[1]?.replace(/&amp;/g, "&");
        out.push({
          theater: { zoeken: true, naam: zaal, plaats, land: "NL" },
          artiesten: ["Cameretten"],
          titel: "Finalistentournee",
          genre: "cabaret",
          datum,
          tijd: tijd && tijd !== "00:00" ? tijd : null,
          status: /uitverkocht/i.test(knop) ? "uitverkocht" : /geannuleerd|afgelast/i.test(knop) ? "geannuleerd" : "gepland",
          soort: null,
          bron: link || SITE,
        });
      }
    }
    log(`${out.length} avonden vanaf vandaag`);
    return out;
  },
};
