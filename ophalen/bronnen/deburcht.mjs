// Comedy Club de Burcht, Leiden (Grand Café de Burcht, comedyclubdeburcht.nl/events/, verzoek van de eigenaar december
// 2026). Eén Elementor-pagina met alle shows: per show "wo 06/01" (zonder jaartal; het jaar volgt uit de weekdag),
// "20:15 uur", de soort avond als kop met link naar de showpagina (Comedy Night, Comedy Night International, Sunday
// Open Mic, Oneliners, Comedy Dubbel, Comedy Solo), "Line-up: …" en "Info & tickets" of "UITVERKOCHT!".
// Bij Comedy Solo en Comedy Dubbel is de line-up de artiest; de andere avonden hebben een wisselende line-up en
// staan zonder artiest. robots.txt verbiedt alleen /wp-admin/.
import { getText } from "../lib/http.mjs";
import { decodeEntities, stripTags } from "../lib/html.mjs";

const URL_ = "https://www.comedyclubdeburcht.nl/events/";
const CLUB = "comedy-club-de-burcht-leiden";
const DAGEN = ["zo", "ma", "di", "wo", "do", "vr", "za"];

function datumUit(weekdag, dag, maand, vandaag) {
  const j0 = +vandaag.slice(0, 4);
  for (const j of [j0, j0 + 1, j0 + 2]) {
    const d = new Date(Date.UTC(j, maand - 1, dag));
    if (d.getUTCMonth() !== maand - 1 || DAGEN[d.getUTCDay()] !== weekdag) continue;
    const iso = d.toISOString().slice(0, 10);
    if (iso >= vandaag) return iso;
  }
  return null;
}

const tekst = (s) => decodeEntities(stripTags((s || "").replace(/<br\s*\/?>/gi, " "))).replace(/\s+/g, " ").trim();

export default {
  id: "deburcht",
  naam: "Comedy Club de Burcht",
  theaters: [
    { id: CLUB, naam: "Comedy Club de Burcht", plaats: "Leiden", land: "NL", soort: "comedyclub", website: "https://www.comedyclubdeburcht.nl" },
  ],

  async ophalen({ log, vandaag }) {
    const html = await getText(URL_);
    const delen = html.split(/elementor-shortcode">\s*/).slice(1);
    const out = [];
    for (const deel of delen) {
      const m = deel.match(/^(zo|ma|di|wo|do|vr|za)\s+(\d{1,2})\/(\d{1,2})\s*</i);
      if (!m) continue;
      const datum = datumUit(m[1].toLowerCase(), +m[2], +m[3], vandaag);
      if (!datum) continue;
      const tijd = deel.match(/>\s*(\d{1,2}:\d{2})\s*uur\s*</)?.[1] || null;
      const kop = deel.match(/<a href="(https:\/\/www\.comedyclubdeburcht\.nl\/events\/[^"]+)">([\s\S]*?)<\/a>/);
      if (!kop) continue;
      const soortAvond = tekst(kop[2]);
      const rest = tekst(deel);
      const lineup = (rest.match(/Line-up:\s*(.*?)(?:Info & tickets|UITVERKOCHT|$)/i)?.[1] || "").replace(/\(.*?\)/g, "").trim();
      const status = /UITVERKOCHT/i.test(rest.slice(0, rest.search(/Info & tickets|$/i) + 40)) && !/Info & tickets/i.test(rest.split(/UITVERKOCHT/i)[0].slice(rest.indexOf("Line-up"))) ? "uitverkocht" : "gepland";
      let artiesten = [];
      // "Comedy Night International" heet "International Show" (zo noemt de club hem ook): anders zou de gewone
      // "Comedy Night" er als dezelfde titel bij komen (zelfdeTitel in samenvoegen.mjs).
      let titel = /^comedy night international$/i.test(soortAvond) ? "International Show" : soortAvond;
      if (/^comedy (solo|dubbel)$/i.test(soortAvond)) {
        artiesten = lineup.replace(/[.…]+$/, "").split(/\s*,\s*|\s+en\s+|\s*&\s*/).map((s) => s.trim()).filter(Boolean);
        titel = "";
      }
      out.push({
        theater: CLUB,
        artiesten,
        titel,
        genre: /open mic/i.test(soortAvond) ? "open-mic" : "stand-up",
        datum,
        tijd,
        status,
        soort: null,
        bron: kop[1],
      });
    }
    log(`${out.length} voorstellingen vanaf vandaag`);
    return out;
  },
};
