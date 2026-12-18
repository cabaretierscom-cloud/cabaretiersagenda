// Puncher Comedy Club (puncher.nl, verzoek van de eigenaar 18 december 2026): één club op vijf plekken (Alkmaar,
// Bloemendaal, Haarlem, Uitgeest, Wormerveer). /shows/ toont 24 shows per pagina als <a class="ps-card"> met
// "Vrijdag 1 januari · 20:30" (zonder jaartal; het jaar volgt uit de weekdag), de titel, de stad en eventueel de
// line-up; "Meer shows laden" gaat naar /shows/?pag=2 enzovoort. Uitverkochte shows staan niet in dat overzicht.
// Elke stad is een eigen zaal; de overkoepelende pagina is /comedy-clubs/puncher/ (`keten` in theaters.json).
// De line-ups wisselen per avond, dus de avonden staan zonder artiest. Ranking the Hits LIVE (een muziekpodcast
// live) is geen comedy en blijft weg. robots.txt staat alles toe behalve /wp-admin/ en de winkelbestanden.
import { getText } from "../lib/http.mjs";
import { decodeEntities, stripTags } from "../lib/html.mjs";

const BASIS = "https://puncher.nl";
const DAGEN = ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"];
const MAANDEN = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
const STEDEN = {
  Alkmaar: { id: "puncher-comedy-club-alkmaar", website: `${BASIS}/alkmaar/` },
  Bloemendaal: { id: "puncher-comedy-club-bloemendaal", website: `${BASIS}/bloemendaal/` },
  Haarlem: { id: "puncher-comedy-club-haarlem", website: `${BASIS}/haarlem/` },
  Uitgeest: { id: "puncher-comedy-club-uitgeest", website: `${BASIS}/uitgeest/` },
  Wormerveer: { id: "puncher-comedy-club-wormerveer", website: `${BASIS}/wormerveer/` },
};
const OVERSLAAN = /ranking the hits|workshop|cadeaubon|auditie/i;

function datumUit(weekdag, dag, maand, vandaag) {
  const j0 = +vandaag.slice(0, 4);
  for (const j of [j0, j0 + 1, j0 + 2]) {
    const d = new Date(Date.UTC(j, maand, dag));
    if (d.getUTCMonth() !== maand || DAGEN[d.getUTCDay()] !== weekdag) continue;
    const iso = d.toISOString().slice(0, 10);
    if (iso >= vandaag) return iso;
  }
  return null;
}

const tekst = (s) => decodeEntities(stripTags(s || "")).replace(/\s+/g, " ").trim();
const veld = (b, c) => tekst(b.match(new RegExp(`class="${c}">([\\s\\S]*?)</span>`))?.[1]);

// "Start-up Comedy (Nederlands)-08-01-2027" → "Start-up Comedy", "Comedy Night @ Wormerveer December 2026" →
// "Comedy Night", "Comedynight @ Uitgeest" → "Comedy Night", "Comedy XL (Nederlands)" → "Comedy XL".
// "(English)" blijft: dat is een andere avond.
function titelVan(t) {
  return t.replace(/-\d{2}-\d{2}-\d{4}$/, "").replace(/\s*@.*$/, "").replace(/\s*\(Nederlands\)\s*/i, " ")
    .replace(/^comedynight$/i, "Comedy Night").replace(/\s+/g, " ").trim();
}

export default {
  id: "puncher",
  naam: "Puncher Comedy Club",
  theaters: Object.entries(STEDEN).map(([plaats, s]) => ({ id: s.id, naam: `Puncher Comedy Club ${plaats}`, plaats, land: "NL", soort: "comedyclub", website: s.website })),

  async ophalen({ log, vandaag }) {
    const out = [];
    const gezien = new Set();
    for (let pag = 1; pag <= 20; pag++) {
      const html = await getText(pag === 1 ? `${BASIS}/shows/` : `${BASIS}/shows/?pag=${pag}`);
      const kaarten = [...html.matchAll(/<a class="ps-card" href="([^"]+)">([\s\S]*?)<span class="ps-foot">/g)];
      for (const [, url, b] of kaarten) {
        if (gezien.has(url)) continue;
        gezien.add(url);
        const ruweTitel = veld(b, "ps-title");
        const stad = STEDEN[veld(b, "ps-city")];
        if (!stad || !ruweTitel || OVERSLAAN.test(ruweTitel)) continue;
        const m = veld(b, "ps-when").match(new RegExp(`^(${DAGEN.join("|")})\\s+(\\d{1,2})\\s+(${MAANDEN.join("|")})(?:\\s+\\d{4})?\\s*·\\s*(\\d{1,2}:\\d{2})`, "i"));
        if (!m) continue;
        const datum = datumUit(m[1].toLowerCase(), +m[2], MAANDEN.indexOf(m[3].toLowerCase()), vandaag);
        if (!datum) continue;
        out.push({
          theater: stad.id,
          artiesten: [],
          titel: titelVan(ruweTitel),
          genre: "stand-up",
          datum,
          tijd: m[4].padStart(5, "0"),
          status: /uitverkocht|sold out/i.test(b) ? "uitverkocht" : "gepland",
          soort: null,
          bron: decodeEntities(url),
        });
      }
      if (!/rel="next"/.test(html)) break;
    }
    log(`${out.length} voorstellingen vanaf vandaag`);
    return out;
  },
};
