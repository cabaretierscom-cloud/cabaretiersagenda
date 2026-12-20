// Albert Meijer, albertmeijer.nl. Een Wix-site; de homepage is de speellijst van Tim in een tasje: een jaarkop
// ("2027") en per avond "24 januari", de plaats en de zaal als link naar de kaartverkoop ("De Koornbeurs (première)").
// Geen tijden. Daaronder staat "Overige speellijst (kortere voorstellingen)": open mics en avonden met meer
// comedians, die laten we weg (de lijst stopt bij de kop "Tim in een tasje" onder de speellijst).
// Werkt als een speellijst (soort "speellijst").
import { getText } from "../lib/http.mjs";
import { decodeEntities } from "../lib/html.mjs";

const URL = "https://www.albertmeijer.nl/";
const MAANDEN = { januari: 1, februari: 2, maart: 3, april: 4, mei: 5, juni: 6, juli: 7, augustus: 8, september: 9, oktober: 10, november: 11, december: 12 };
const DATUM = /^(\d{1,2}) ([a-z]+)$/i;

export default {
  id: "albertmeijer",
  naam: "Albert Meijer",
  soort: "speellijst",
  theaters: [],

  async ophalen({ log, vandaag }) {
    const html = (await getText(URL)).replace(/<(script|style)[\s\S]*?<\/\1>/gi, "");
    // Stukken tekst, met de kaartlink bij de zaal.
    const t = [];
    let link = null;
    for (const stuk of html.split(/(<[^>]+>)/)) {
      if (stuk.startsWith("<")) {
        if (/^<a\b/i.test(stuk)) link = decodeEntities(stuk.match(/href="([^"]+)"/)?.[1] || "") || null;
        else if (/^<\/a>/i.test(stuk)) link = null;
        continue;
      }
      const tekst = decodeEntities(stuk).replace(/[\s\u200b]+/g, " ").trim();
      if (tekst) t.push({ tekst, link });
    }
    const eind = t.findIndex((x) => x.tekst === "Tim in een tasje" && !x.link);
    const rijen = eind < 0 ? [] : t.slice(0, eind);
    const out = [];
    let jaar = null;
    rijen.forEach((x, i) => {
      if (/^20\d\d$/.test(x.tekst)) { jaar = x.tekst; return; }
      const d = x.tekst.match(DATUM);
      const m = d && MAANDEN[d[2].toLowerCase()];
      if (!m || !jaar) return;
      const plaats = rijen[i + 1], zaal = rijen[i + 2];
      if (!plaats || plaats.link || !zaal?.link) return;
      const datum = `${jaar}-${String(m).padStart(2, "0")}-${d[1].padStart(2, "0")}`;
      if (datum < vandaag) return;
      const soort = /premi[eè]re/i.test(zaal.tekst) ? "première" : /try-?out/i.test(zaal.tekst) ? "try-out" : null;
      out.push({
        theater: { zoeken: true, naam: zaal.tekst.replace(/\s*\(.*?\)\s*$/, ""), plaats: plaats.tekst, land: "NL" },
        artiesten: ["Albert Meijer"],
        titel: "Tim in een tasje",
        genre: "cabaret",
        datum,
        tijd: null,
        status: "gepland",
        soort,
        bron: zaal.link,
      });
    });
    log(`${out.length} voorstellingen vanaf vandaag`);
    return out;
  },
};
