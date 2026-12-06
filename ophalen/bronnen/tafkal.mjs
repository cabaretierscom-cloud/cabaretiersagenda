// Speellijst van Tafkal (tafkal.nl, verzoek van de eigenaar, december 2026). De homepage heeft onder "Speeldata"
// per plaats een blok div.shows__city (id = plaats, h3 de plaats), per zaal een h4.shows__venue en daaronder
// li.ticket-list__item met "DO 27 mei 2027", eventueel div.ticket-list__time, de naam van de tournee
// (span.ticket-list__tour, nu Most Wanted) en een kaartlink of span.ticket-list__link--sold-out (uitverkocht).
// robots.txt verbiedt alleen /admin/. Werkt als een speellijst (soort "speellijst"): samenvoegen.mjs koppelt de
// zaal aan een bekend theater in dezelfde plaats en slaat avonden over die een theaterbron al heeft.
import { getText } from "../lib/http.mjs";

const SITE = "https://www.tafkal.nl/";
const MAANDEN = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
const tekst = (s) => s.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

function leesDatum(s) {
  const m = tekst(s).toLowerCase().match(/(\d{1,2})\s+([a-z]{3})[a-z]*\.?\s+(\d{4})/);
  if (!m) return null;
  const mnd = MAANDEN.indexOf(m[2] === "maa" ? "mrt" : m[2]);
  return mnd < 0 ? null : `${m[3]}-${String(mnd + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
}

export default {
  id: "tafkal",
  naam: "Speellijst van Tafkal",
  soort: "speellijst",
  theaters: [],

  async ophalen({ log, vandaag }) {
    const html = await getText(SITE);
    const deel = html.split('class="shows"')[1] || "";
    const out = [];
    for (const blok of deel.split(/<div class="shows__city"/).slice(1)) {
      const plaats = tekst(blok.match(/<h3[^>]*>([\s\S]*?)<\/h3>/)?.[1] || "");
      // Per zaal: de h4 en de lijst erna.
      for (const zaalBlok of blok.split(/<h4 class="shows__venue">/).slice(1)) {
        const zaal = tekst(zaalBlok.slice(0, zaalBlok.indexOf("</h4>")));
        for (const [, rij] of zaalBlok.matchAll(/<li class="ticket-list__item">([\s\S]*?)<\/li>/g)) {
          const datum = leesDatum(rij.match(/ticket-list__date">([\s\S]*?)<div/)?.[1] || "");
          if (!datum || datum < vandaag || !plaats || !zaal) continue;
          const tour = tekst(rij.match(/ticket-list__tour">([\s\S]*?)<\/span>/)?.[1] || "");
          const link = rij.match(/<a href="([^"]+)" class="ticket-list__link/)?.[1]?.replace(/&amp;/g, "&");
          const notitie = tekst(rij);
          out.push({
            theater: { zoeken: true, naam: zaal, plaats, land: "NL" },
            artiesten: ["Tafkal"],
            titel: tour || "Most Wanted",
            genre: "cabaret",
            datum,
            tijd: rij.match(/ticket-list__time">\s*(\d{1,2}[:.]\d{2})/)?.[1]?.replace(".", ":") || null,
            status: /sold-out/.test(rij) ? "uitverkocht" : /cancel|geannuleerd/i.test(notitie) ? "geannuleerd" : "gepland",
            soort: /try-?out/i.test(notitie) ? "try-out" : /premi[eè]re/i.test(notitie) ? "première" : /extra/i.test(notitie) ? "extra voorstelling" : null,
            bron: link || SITE,
          });
        }
      }
    }
    log(`${out.length} avonden vanaf vandaag`);
    return out;
  },
};
