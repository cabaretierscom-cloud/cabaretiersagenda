// De Gestampte Meisjes, degestamptemeisjes.nl. Een Wix-site; /agenda heeft onder "THEATER TOUR" per avond een knop
// "16 januari GORINCHEM | 't Pand" met de kaartlink, soms met "uitverkocht" erachter. Geen jaartal, weekdag of tijd.
// Het jaar volgt uit het seizoen van de tournee (SEIZOEN): na de zomer van 2027 aanpassen als er nieuwe avonden zijn.
// Het beginuur (en of het uitverkocht is) komt van de pagina van de zaal, als de datum met jaartal daar ook staat.
// Werkt als een speellijst (soort "speellijst").
import { getText } from "../lib/http.mjs";
import { decodeEntities } from "../lib/html.mjs";

const SITE = "https://www.degestamptemeisjes.nl/agenda";
const SEIZOEN = 2026; // 2026-2027: september tot en met december 2026, januari tot en met augustus 2027
const MAANDEN = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
const PLAATSEN = { "naarde vesting": "Naarden", "naarden vesting": "Naarden", "den hoorn (texel)": "Texel", ijsselstein: "IJsselstein" };
// Deze sites weigeren geautomatiseerde bezoekers of hebben geen eigen pagina per voorstelling.
// theaterkerk.nl noemt geen jaartal en citeert een recensie van hun vorige voorstelling (Dream On), die hier niet hoort.
const NIET_BEZOEKEN = /(^|\.)(theaterkerk|agnietenhof|dekom|ticketcrew|demess|hetdiekhuus|go-leerdam)\.nl$/;

const tekstVan = (html) => decodeEntities(html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, "").replace(/<[^>]+>/g, " ")).replace(/[\s\u200b]+/g, " ").trim();
const plaatsnaam = (p) => PLAATSEN[p.toLowerCase()] || p.toLowerCase().replace(/(^|[\s-])\p{L}/gu, (l) => l.toUpperCase());

// "zaterdag 16 januari 2027 … Aanvang: 20:30 uur" of "za 3 apr 2027 20:00".
function vanZaal(tekst, dag, maand, jaar) {
  // De datum kan vaker op de pagina staan; de eerste met een tijd erachter telt.
  const datum = new RegExp(`\\b0?${dag} ${MAANDEN[maand - 1].slice(0, 3)}[a-z]*\\.? ${jaar}(?=(.{0,80}))`, "gi");
  const erna = [...tekst.matchAll(datum)].map((m) => m[1]);
  if (!erna.length) return {};
  const uur = erna.map((t) => t.match(/aanvang:? (\d{1,2})[:.](\d{2})/i) || t.match(/(\d{1,2})[:.](\d{2})/)).find(Boolean);
  return { tijd: uur ? `${uur[1].padStart(2, "0")}:${uur[2]}` : null, uitverkocht: /deze voorstelling (is )?uitverkocht/i.test(tekst) };
}

export default {
  id: "gestampte-meisjes",
  naam: "De Gestampte Meisjes",
  soort: "speellijst",
  theaters: [],

  async ophalen({ log, vandaag }) {
    const html = await getText(SITE);
    const out = [];
    for (const [, kop, inhoud] of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
      const m = tekstVan(inhoud).match(/^(\d{1,2}) ([a-z]+) (.+?) \| (.+)$/i);
      const maand = m ? MAANDEN.indexOf(m[2].toLowerCase()) + 1 : 0;
      if (!maand) continue;
      const dag = Number(m[1]), jaar = maand >= 9 ? SEIZOEN : SEIZOEN + 1;
      const datum = `${jaar}-${String(maand).padStart(2, "0")}-${String(dag).padStart(2, "0")}`;
      if (datum < vandaag) continue;
      const link = new URL(decodeEntities(kop.match(/href="([^"]+)"/)?.[1] || SITE), SITE);
      for (const k of [...link.searchParams.keys()]) if (/^(gad_|gbraid|wbraid|gclid|fbclid|utm_)/.test(k)) link.searchParams.delete(k);
      let zaal = {};
      if (!NIET_BEZOEKEN.test(link.hostname)) {
        try { zaal = vanZaal(tekstVan(await getText(link.href)), dag, maand, jaar); }
        catch (e) { log(`${link.hostname}: ${e.message}`); }
      }
      out.push({
        theater: { zoeken: true, naam: m[4].replace(/\s*\(?uitverkocht\)?!?\s*$/i, ""), plaats: plaatsnaam(m[3]), land: "NL" },
        artiesten: ["De Gestampte Meisjes"],
        titel: "Strot",
        genre: "cabaret",
        datum,
        tijd: zaal.tijd || null,
        status: zaal.uitverkocht || /uitverkocht/i.test(m[4]) ? "uitverkocht" : "gepland",
        soort: null,
        bron: link.href,
      });
    }
    log(`${out.length} voorstellingen vanaf vandaag`);
    return out;
  },
};
