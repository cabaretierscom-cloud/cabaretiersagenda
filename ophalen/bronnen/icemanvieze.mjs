// Speellijst van Khalid Alterch (Ice), Ice: Live in het theater (verzoek van de eigenaar, december 2026).
// icemanvieze.com/tickets/ laadt de avonden met JavaScript uit /data/performances.js: een lijst
// window.PERFORMANCES met per avond { season, date, time, endTime, venue, city, bookingUrl, status, note }.
// Dat bestand lezen we, net als de pagina zelf. Geen robots.txt op de site (404).
// Werkt als een speellijst: samenvoegen.mjs koppelt de zaal aan een bekend theater in dezelfde plaats
// en slaat avonden over die een theaterbron al heeft.
import { getText } from "../lib/http.mjs";

const SITE = "https://icemanvieze.com/tickets/";
const DATA = "https://icemanvieze.com/data/performances.js";
const PLAATSEN = { "Alphen a/d Rijn": "Alphen aan den Rijn" };
const STATUS = { uitverkocht: "uitverkocht", geannuleerd: "geannuleerd", verplaatst: "verplaatst" };

// Eén veld uit een object als { date: "2027-01-07", time: null, … }: tekst, of null.
const veld = (obj, naam) => {
  const m = obj.match(new RegExp(`\\b${naam}:\\s*(?:"((?:[^"\\\\]|\\\\.)*)"|null)`));
  return m && m[1] != null ? m[1].replace(/\\(.)/g, "$1") : null;
};

export default {
  id: "icemanvieze",
  naam: "Speellijst van Khalid Alterch (Ice)",
  soort: "speellijst",
  theaters: [],

  async ophalen({ log, vandaag }) {
    const js = await getText(DATA);
    const lijst = js.split(/window\.PERFORMANCES\s*=/)[1] || "";
    // Zonder commentaar: daar staan ook accolades en aanhalingstekens in.
    const objecten = lijst.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").match(/\{[^{}]*\}/g) || [];
    const out = [];
    for (const o of objecten) {
      const datum = veld(o, "date");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(datum || "") || datum < vandaag) continue;
      const zaal = veld(o, "venue"), plaats = veld(o, "city");
      if (!zaal || !plaats) { log(`avond op ${datum} zonder zaal of plaats, overgeslagen`); continue; }
      const status = STATUS[veld(o, "status")] || "gepland";
      const notitie = veld(o, "note") || "";
      out.push({
        theater: { zoeken: true, naam: zaal, plaats: PLAATSEN[plaats] || plaats, land: "NL" },
        artiesten: ["Khalid Alterch"],
        titel: "Ice: Live in het theater",
        genre: "cabaret",
        datum,
        tijd: veld(o, "time"),
        status,
        soort: /try-?out/i.test(notitie) ? "try-out" : /premi[eè]re/i.test(notitie) ? "première" : /extra voorstelling/i.test(notitie) ? "extra voorstelling" : null,
        bron: veld(o, "bookingUrl") || SITE,
      });
    }
    log(`${objecten.length} avonden in het bestand, ${out.length} vanaf vandaag`);
    return out;
  },
};
