// Programma van het Utrecht International Comedy Festival (december 2026, mail van het festival aan de eigenaar:
// "Zouden jullie de pagina kunnen updaten met de rest van de shows?").
// /programma/shows/ is één pagina (FacetWP) met per show div.fwpl-result: dag ("do 25 feb", zonder jaar), tijd,
// taal, titel met link naar /sub-events/<show>/, de comedians (links naar /comedian/…) en de kaartknop
// ("Bestel tickets" of "Uitverkocht"). De zaal staat alleen op de showpagina, onder "Praktische info"
// (Locatie), net als de genres ("Genre & style"). robots.txt staat alles toe. Werkt als een speellijst:
// samenvoegen.mjs koppelt de zaal aan een bekend theater in Utrecht en slaat avonden over die een theaterbron al
// heeft. Een show zonder comedians staat op naam van het festival; de festivalpagina vindt alle avonden van
// deze bron via `herkomst` in data/festivals.json.
import { getText } from "../lib/http.mjs";

const BASIS = "https://utrechtinternationalcomedyfestival.nl";
const LIJST = `${BASIS}/programma/shows/`;
// De voorrondes van de Comedy Talent Award (try-outs, kwartfinales, halve finales) staan niet in het showsoverzicht,
// alleen de finale; zelfde opmaak (verzoek van de eigenaar, december 2026).
const CTA = `${BASIS}/programma/comedy-talent-award/`;
const FESTIVAL = "Utrechts International Comedy Festival";
const MAANDEN = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
// Geen voorstellingen: bijeenkomsten voor de vakwereld.
const GEEN_SHOW = /vakdag|industry day|masterclass|cursus|workshop/i;
// Locaties zoals het festival ze noemt, met de naam van de zaal bij ons.
const ZAAL = { Kargadoor: "De Kargadoor", Ronda: "TivoliVredenburg", "Ronda, TivoliVredenburg": "TivoliVredenburg" };

const tekst = (s) => s.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
  .replace(/&#8211;|&ndash;/g, "–").replace(/&#8212;|&mdash;/g, "—").replace(/&#8217;|&rsquo;/g, "’").replace(/&#8216;/g, "‘")
  .replace(/&#8220;|&#8221;/g, '"').replace(/&#0?39;/g, "'").replace(/&#038;/g, "&").replace(/\s+/g, " ").trim();

function genreVan(labels, titel) {
  const l = labels.join(" ").toLowerCase();
  if (/\(\d+\+\)|familie|kinder/.test(`${titel} ${l}`.toLowerCase())) return "kindervoorstellingen";
  if (/improv/.test(l)) return "improvisatie";
  if (/muzikale comedy|musical comedy|muzikaal/.test(l)) return "muzikaal";
  if (/cabaret/.test(l) && !/stand-?up/.test(l)) return "cabaret";
  return "stand-up";
}

// Titel zonder de naam van de comedian ervoor of erachter ("Phil Nichol: Aren't We Lucky", "Peter zonder Wolf –
// Mark van Vliet (5+)"), zonder leeftijd en zonder de dag ("– Saturday"); wat dan alleen nog namen of
// "met supportact …" is, wordt geen titel.
function schoon(titel, namen) {
  let t = titel.replace(/\s*\(\d+\+\)\s*$/, "").replace(/\s*[–-]\s*(saturday|friday|zaterdag|vrijdag)\s*$/i, "");
  for (const n of namen) {
    const e = n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    t = t.replace(new RegExp(`^${e}\\s*[:–—-]\\s*`, "i"), "").replace(new RegExp(`\\s*[–—-]\\s*${e}\\s*$`, "i"), "");
  }
  if (/^met supportact/i.test(t) || namen.some((n) => n.toLowerCase() === t.toLowerCase())) return "";
  return t;
}

// "TRY OUT COMEDY TALENT AWARD KWART FINALISTEN" en "COMEDY TALENT AWARD – KWARTFINALE 1" netjes, zonder
// volgnummer, zodat elke ronde één voorstelling is ("Comedy Talent Award – Kwartfinale").
export function ctaTitel(t) {
  if (!/comedy talent award/i.test(t) || /finale$/i.test(t.trim()) && !/halve|kwart/i.test(t)) return t;
  const r = t.toLowerCase();
  const ronde = /try[- ]?out/.test(r)
    ? `Try-out ${/kwart/.test(r) ? "kwartfinalisten" : /halve/.test(r) ? "halvefinalisten" : "finalisten"}`
    : /kwart/.test(r) ? "Kwartfinale" : /halve/.test(r) ? "Halve finale" : null;
  return ronde ? `Comedy Talent Award – ${ronde}` : t;
}

export default {
  id: "uicf",
  naam: "Programma van het Utrecht International Comedy Festival",
  soort: "speellijst",
  theaters: [],

  async ophalen({ log, vandaag }) {
    const html = (await getText(LIJST)) + (await getText(CTA));
    const [vj, vm] = vandaag.split("-").map(Number);
    const out = [];
    const gezien = new Set();
    for (const blok of html.split(/<div class="fwpl-result r\d+">/).slice(1)) {
      const d = tekst(blok.match(/el-6w1do6">([\s\S]*?)<\/div>/)?.[1] || "").toLowerCase().match(/(\d{1,2})\s+([a-z]{3})/);
      const mnd = d ? MAANDEN.indexOf(d[2] === "maa" ? "mrt" : d[2]) + 1 : 0;
      if (!mnd) continue;
      // Geen jaar op de pagina: dit jaar, of volgend jaar als de maand al voorbij is.
      const jaar = mnd < vm ? vj + 1 : vj;
      const datum = `${jaar}-${String(mnd).padStart(2, "0")}-${d[1].padStart(2, "0")}`;
      if (datum < vandaag) continue;
      const tijd = blok.match(/el-6gda2p">\s*(\d{1,2}:\d{2})/)?.[1] || null;
      // Taal van de show ("Nederlands", "Engels"): Engels wordt het genre engelstalig (samenvoegen.mjs, stap 2d-4).
      const taal = tekst(blok.match(/el-a7uz4c">([\s\S]*?)<\/div>/)?.[1] || "");
      const titelM = blok.match(/el-zix6h9"><a href="([^"]+)">([\s\S]*?)<\/a>/);
      if (!titelM) continue;
      const [, pagina, ruweTitel] = titelM;
      if (gezien.has(pagina)) continue;
      gezien.add(pagina);
      const titel = ctaTitel(tekst(ruweTitel));
      if (GEEN_SHOW.test(titel)) continue;
      const namen = [...(blok.match(/el-e7k38v">([\s\S]*?)<\/div>/)?.[1] || "").matchAll(/<a [^>]*>([\s\S]*?)<\/a>/g)].map((m) => tekst(m[1])).filter(Boolean);
      const knop = tekst(blok.match(/el-ihmc8a">([\s\S]*?)<\/div>/)?.[1] || "");
      const kaart = blok.match(/el-ihmc8a"><a href="([^"]+)"/)?.[1]?.replace(/&amp;/g, "&");

      const show = await getText(pagina);
      const info = show.slice(show.indexOf("Praktische info"));
      // Een paar voorrondes van de Comedy Talent Award hebben een leeg vak Locatie maar zeggen in de tekst
      // "Comedyhuis is partner, locatie en producent"; zonder zo'n zin geen zaal en dus geen avond.
      const locatie = tekst(info.match(/<td>Locatie<\/td>\s*<td>([\s\S]*?)<\/td>/)?.[1] || "")
        || (/Comedyhuis is partner, locatie/.test(show) ? "Comedyhuis" : "");
      if (!locatie) { log(`geen locatie: ${titel} (${datum})`); continue; }
      const genreBlok = show.match(/Genre &amp; style[\s\S]*?(?=Themes|Thema|Bestel tickets)/)?.[0] || "";
      const labels = [...genreBlok.matchAll(/<(?:li|a|span|p)[^>]*>([^<]{3,60})<\//g)].map((m) => tekst(m[1]));

      // Een titel die alleen de namen noemt ("René van Meurs & Alina Sharipova") is geen voorstellingstitel.
      const alleenNamen = namen.length && tekst(titel.replace(/&|,| en /g, " ")).split(" ").every((w) => namen.join(" ").includes(w));
      out.push({
        theater: { zoeken: true, naam: ZAAL[locatie] || locatie, plaats: "Utrecht", land: "NL" },
        artiesten: namen.length ? namen : [FESTIVAL],
        titel: alleenNamen ? "" : schoon(titel, namen),
        genre: genreVan(labels, titel),
        datum,
        tijd,
        status: /uitverkocht/i.test(knop) ? "uitverkocht" : /geannuleerd|afgelast/i.test(knop) ? "geannuleerd" : "gepland",
        soort: /try-?\s?out/i.test(titel) ? "try-out" : null,
        bron: kaart || pagina,
        ...(/^engels|^english/i.test(taal) ? { taal: "en" } : {}),
      });
    }
    log(`${out.length} shows vanaf vandaag`);
    return out;
  },
};
