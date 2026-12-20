// Steven Brunswijk, stevenbrunswijk.com. WordPress met The Events Calendar: de openbare REST-koppeling
// (/wp-json/tribe/events/v1/events) geeft per avond datum, tijd, titel ("Navigatie is stuk! – Boxmeer") en de zaal
// met plaats. Een avond waarvan de plaats in de titel niet bij de plaats van de zaal past (2 april 2027: "Brielle"
// in de titel, De Binder in Leersum), slaan we over: dan weten we niet wat klopt. Werkt als een speellijst.
import { getJson } from "../lib/http.mjs";
import { decodeEntities } from "../lib/html.mjs";

const URL = "https://stevenbrunswijk.com/wp-json/tribe/events/v1/events";
const kaal = (s) => decodeEntities(s || "").toLowerCase().replace(/[‘’']/g, "").replace(/^s-hertogenbosch$/, "den bosch").trim();

export default {
  id: "stevenbrunswijk",
  naam: "Steven Brunswijk",
  soort: "speellijst",
  theaters: [],

  async ophalen({ log, vandaag }) {
    const out = [];
    for (let pagina = 1; pagina <= 5; pagina++) {
      const d = await getJson(`${URL}?per_page=50&page=${pagina}&start_date=${vandaag}`).catch(() => null);
      for (const e of d?.events || []) {
        const titel = decodeEntities(e.title);
        const v = e.venue || {};
        const plaats = decodeEntities(v.city || "").replace(/^NIjmegen$/, "Nijmegen");
        const inTitel = titel.split(/\s+[–-]\s+/)[1];
        if (!v.venue || !plaats || (inTitel && kaal(inTitel) !== kaal(plaats) && kaal(inTitel) !== "den bosch")) continue;
        const [datum, tijd] = e.start_date.split(" ");
        if (datum < vandaag) continue;
        out.push({
          theater: { zoeken: true, naam: decodeEntities(v.venue).replace(/,\s*\S+$/, ""), plaats, land: /belg/i.test(v.country || "") ? "BE" : "NL" },
          artiesten: ["Steven Brunswijk"],
          titel: "Navigatie is stuk",
          genre: "cabaret",
          datum,
          tijd: tijd.slice(0, 5),
          status: /uitverkocht/i.test(titel) ? "uitverkocht" : "gepland",
          soort: /try-?out/i.test(titel) ? "try-out" : /premi[eè]re/i.test(titel) ? "première" : null,
          bron: e.url || "https://stevenbrunswijk.com/shows/",
        });
      }
      if (!d?.next_rest_url) break;
    }
    log(`${out.length} voorstellingen vanaf vandaag`);
    return out;
  },
};
