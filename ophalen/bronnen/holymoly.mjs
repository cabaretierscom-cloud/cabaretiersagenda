// Holy Moly Comedy Club, Breda (holymolybreda.nl/comedy-club/, verzoek van de eigenaar december 2026). Eén pagina met
// alle comedyavonden als <article class="ev-row">: datumbadge (WO 23 DEC), titel met link naar de evenementpagina,
// een regel "Woensdag 23 december[ 2027] · 18:00 diner · 20:30 show · €19,95" en de kaartknop. De specials staan er
// nog een keer onder (filter Specials): dubbele avonden vallen weg. Zonder jaartal volgt het jaar uit de weekdag.
// robots.txt staat alles toe.
import { getText } from "../lib/http.mjs";
import { decodeEntities, stripTags } from "../lib/html.mjs";
import { herkenSoort } from "../lib/normaliseer.mjs";

const URL_ = "https://holymolybreda.nl/comedy-club/";
const CLUB = "holy-moly-comedy-club-breda";
const DAGEN = ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"];
const MAANDEN = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];

function datumUit(weekdag, dag, maand, jaar, vandaag) {
  const j0 = +vandaag.slice(0, 4);
  for (const j of jaar ? [jaar] : [j0, j0 + 1, j0 + 2]) {
    const d = new Date(Date.UTC(j, maand, dag));
    if (d.getUTCMonth() !== maand || (!jaar && DAGEN[d.getUTCDay()] !== weekdag)) continue;
    return d.toISOString().slice(0, 10);
  }
  return null;
}

const tekst = (s) => decodeEntities(stripTags(s || "")).replace(/\s+/g, " ").trim();

export default {
  id: "holymoly",
  naam: "Holy Moly Comedy Club",
  theaters: [
    { id: CLUB, naam: "Holy Moly Comedy Club", plaats: "Breda", land: "NL", soort: "comedyclub", website: "https://holymolybreda.nl" },
  ],

  async ophalen({ log, vandaag }) {
    const html = await getText(URL_);
    const blokken = [...html.matchAll(/<article class="ev-row"[\s\S]*?<\/article>/g)].map((m) => m[0]);
    log(`${blokken.length} blokken op de pagina`);
    const gezien = new Set();
    const out = [];
    for (const b of blokken) {
      const kop = b.match(/ev-row__title"><a href="([^"]+)">([\s\S]*?)<\/a>/);
      const meta = tekst(b.match(/ev-row__meta">([\s\S]*?)<\/p>/)?.[1]);
      if (!kop || !meta) continue;
      const m = meta.match(new RegExp(`^(${DAGEN.join("|")})\\s+(\\d{1,2})\\s+(${MAANDEN.join("|")})(?:\\s+(\\d{4}))?`, "i"));
      if (!m) continue;
      const datum = datumUit(m[1].toLowerCase(), +m[2], MAANDEN.indexOf(m[3].toLowerCase()), m[4] ? +m[4] : null, vandaag);
      if (!datum || datum < vandaag) continue;
      const tijd = meta.match(/(\d{1,2}:\d{2})\s*show/i)?.[1] || meta.match(/·\s*(\d{1,2}:\d{2})\s*[–-]/)?.[1] || null;
      let titel = tekst(kop[2]);
      const status = /sold\s*out|uitverkocht/i.test(titel) ? "uitverkocht" : /geannuleerd|afgelast/i.test(titel) ? "geannuleerd" : "gepland";
      const soort = herkenSoort(titel);
      titel = titel.replace(/\s*[–-]\s*(sold\s*out|uitverkocht|try-?out|première)\s*$/i, "").replace(/\s+\d{2}\.\d{2}$/, "").trim();
      const sleutel = `${datum}|${titel}`;
      if (gezien.has(sleutel)) continue;
      gezien.add(sleutel);
      let artiesten = [];
      // "Duoshow: Steff Balm & Kor Hoebe": de namen zijn de artiesten, zonder titel (dan hoort de avond bij hun
      // voorstelling, het Try-out dubbelprogramma).
      const duo = titel.match(/^(Duoshow|Solo(?:show)?):\s*(.+)$/i);
      if (duo) { artiesten = duo[2].split(/\s*&\s*|\s*,\s*/); titel = ""; }
      // De gewone woensdagavond: diner en een verrassingsline-up.
      else if (/^comedy club$/i.test(titel)) titel = "Holy Moly Comedy Club";
      // Alleen een naam ("Jay Francis"): een avond van die comedian met gasten.
      else if (/^[A-Z][a-zé]+ [A-Z][a-zé]+$/.test(titel) && !/comedy|club|grinch|biecht|tonpraten/i.test(titel)) { artiesten = [titel]; titel = ""; }
      out.push({
        theater: CLUB,
        artiesten,
        titel,
        genre: "stand-up",
        datum,
        tijd,
        status,
        soort: soort || null,
        bron: decodeEntities(kop[1]),
      });
    }
    log(`${out.length} voorstellingen vanaf vandaag`);
    return out;
  },
};
