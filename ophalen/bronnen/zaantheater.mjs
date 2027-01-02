// Zaantheater, Zaandam. Sinds 17 december 2026 een nieuwe website (WordPress).
// 1. De openbare databron /wp-json/wp/v2/agenda geeft per genre alle voorstellingen met titel en adres, zonder datums.
// 2. Per voorstelling staan op de eigen pagina: de titel (h1), de ondertitel, "vr 22 jan 2027 - 20.00 uur",
//    "Albert Heijnzaal | €32,50 | Cabaret" en de knop Tickets of Uitverkocht. Meer avonden staan onder
//    "Meer data:" als links naar ?datum=2026-12-29-2000; elke avond heeft zo een eigen pagina met haar status.
import { getJson, getText } from "../lib/http.mjs";
import { stripTags, decodeEntities } from "../lib/html.mjs";
import { herkenGenre, herkenSoort, netteHoofdletters, netteNaam } from "../lib/normaliseer.mjs";

const BASIS = "https://zaantheater.nl";
const MAANDEN = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
const DATUM = /\b(?:ma|di|wo|do|vr|za|zo)\s+(\d{1,2})\s+([a-z]{3})[a-z]*\.?\s+(\d{4})\s*[-–|,]?\s*(\d{1,2})[.:](\d{2})/i;

function status(tekst) {
  const t = tekst.toLowerCase();
  if (/geannuleerd|afgelast/.test(t)) return "geannuleerd";
  if (/verplaatst/.test(t)) return "verplaatst";
  if (/uitverkocht|wachtlijst/.test(t)) return "uitverkocht";
  return "gepland";
}

// Eén pagina van een avond: titel, ondertitel, datum, tijd en status, of null als de datum er niet staat.
export function leesPagina(html) {
  const schoon = html.replace(/<(script|style|noscript|svg|head)\b[\s\S]*?<\/\1>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ");
  const h1 = schoon.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
  if (!h1) return null;
  // Alleen het blok van de voorstelling zelf: daaronder staan andere voorstellingen met hun eigen datums en status.
  const blok = schoon.slice(h1.index + h1[0].length).split(/<h2\b|Meer data:|Misschien ook iets voor jou/i)[0];
  const tekst = stripTags(blok);
  const d = tekst.match(DATUM);
  const maand = d ? MAANDEN.indexOf(d[2].toLowerCase()) + 1 : 0;
  if (!maand) return null;
  // De ondertitel is het eerste stukje tekst tussen de titel en de datum. Een weekdag hoort al bij de datum.
  const ondertitel = blok.split(/<[^>]*>/).map((s) => stripTags(s)).find((s) => /[\p{L}\p{N}]/u.test(s) && !/^automatisch afspelen/i.test(s)) || "";
  return {
    titel: stripTags(h1[1]),
    ondertitel: /^(ma|di|wo|do|vr|za|zo)\b(\s+\d|$)/i.test(ondertitel) ? "" : ondertitel,
    datum: `${d[3]}-${String(maand).padStart(2, "0")}-${d[1].padStart(2, "0")}`,
    tijd: `${d[4].padStart(2, "0")}:${d[5]}`,
    // De status staat na de datum; ervoor kan een titel als "Uitverkocht!" staan.
    status: status(tekst.slice(d.index)),
    tekst,
  };
}

// De andere avonden van dezelfde voorstelling (?datum=JJJJ-MM-DD-UUMM).
export function andereAvonden(html, url) {
  const pad = new URL(url).pathname;
  return [...new Set([...html.matchAll(/href=["']([^"']*\?datum=\d{4}-\d{2}-\d{2}-\d{4})["']/g)].map((m) => new URL(decodeEntities(m[1]), url)).filter((u) => u.pathname === pad).map((u) => u.href))];
}

export default {
  id: "zaantheater",
  naam: "Zaantheater",
  theaters: [
    { id: "zaantheater", naam: "Zaantheater", plaats: "Zaandam", land: "NL", soort: "theater", website: BASIS },
  ],

  async ophalen({ log }) {
    const genres = (await getJson(`${BASIS}/wp-json/wp/v2/genre?per_page=100&_fields=id,name,count`))
      .filter((g) => g.count).map((g) => ({ id: g.id, genre: herkenGenre(decodeEntities(g.name)) })).filter((g) => g.genre);
    const paginas = new Map(); // adres -> genre
    for (const g of genres) {
      for (let p = 1; p <= 10; p++) {
        const lijst = await getJson(`${BASIS}/wp-json/wp/v2/agenda?genre=${g.id}&per_page=100&page=${p}&_fields=slug,link`);
        // "test-plien-bianca" is een proefpagina van de site zelf.
        for (const x of lijst) if (!/^test-/.test(x.slug) && !paginas.has(x.link)) paginas.set(x.link, g.genre);
        if (lijst.length < 100) break;
      }
    }
    log(`${paginas.size} voorstellingen met een passend genre`);
    const out = [];
    let zonderDatum = 0;
    for (const [url, genre] of paginas) {
      const avonden = new Map();
      const lees = async (adres) => {
        const html = await getText(adres);
        const a = leesPagina(html);
        if (a) avonden.set(`${a.datum} ${a.tijd}`, a);
        return html;
      };
      try {
        const html = await lees(url);
        for (const adres of andereAvonden(html, url)) {
          const [, dag, uur, min] = adres.match(/datum=(\d{4}-\d{2}-\d{2})-(\d{2})(\d{2})/);
          if (!avonden.has(`${dag} ${uur}:${min}`)) await lees(adres);
        }
      } catch (e) { log(`overgeslagen: ${url} (${e.message})`); }
      if (!avonden.size) { zonderDatum++; continue; }
      for (const a of avonden.values()) {
        out.push({
          theater: "zaantheater",
          artiesten: a.ondertitel ? [netteNaam(a.titel)] : [],
          titel: netteHoofdletters(a.ondertitel || a.titel),
          genre: herkenGenre(a.ondertitel) === "oudejaarsconference" ? "oudejaarsconference" : genre,
          datum: a.datum,
          tijd: a.tijd,
          status: a.status,
          soort: herkenSoort(a.ondertitel, a.tekst),
          bron: url,
        });
      }
    }
    // Lezen we van de meeste pagina's geen datum, dan is de opmaak veranderd: liever de vorige gegevens houden.
    if (zonderDatum > paginas.size / 2) throw new Error(`bij ${zonderDatum} van ${paginas.size} voorstellingen geen datum gevonden; vorige uitkomst blijft staan`);
    return out;
  },
};
