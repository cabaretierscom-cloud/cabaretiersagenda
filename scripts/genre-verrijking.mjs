// Genreverrijking (verzoek van de eigenaar, december 2026): voorstellingen krijgen er een of twee bestaande genres bij
// als een bron dat met zoveel woorden zegt ("muzikaal cabaret", "satirisch", "geïmproviseerd"). Dit script maakt alleen
// een lijst met voorstellen, met de zin waarin het staat; nalopen gebeurt met het oog, en wat goed is, gaat met bron en
// zin naar data/genre-verrijking.json (samenvoegen.mjs zet het bij de voorstelling als ookGenres, het hoofdgenre blijft).
//
// Teksten komen uit:
//  - de voorstellingspagina's van de zalen (de `bron` van een speeldatum), vastgelegd tijdens een gewone ophaalronde met
//    TEKST_LOG=<werkmap>/teksten.jsonl npm run ophalen (geen extra bezoeken aan de sites);
//  - de teksten van impresariaten in data/promo.json.
//
// Gebruik: node scripts/genre-verrijking.mjs <werkmap>   (schrijft <werkmap>/voorstellen.json en voorstellen.txt)
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const [werkmap] = process.argv.slice(2);
if (!werkmap) { console.error("Gebruik: node scripts/genre-verrijking.mjs <werkmap>"); process.exit(1); }
const data = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), "utf8"));
const lijst = (x) => (Array.isArray(x) ? x : Object.values(x));
const vandaag = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });

const artiesten = new Map(lijst(data("artiesten.json")).map((a) => [a.id, a.naam]));
const voorstellingen = lijst(data("voorstellingen.json"));
const speeldata = lijst(data("speeldata.json")).filter((g) => g.datum >= vandaag);
const promo = lijst(data("promo.json"));
const al = existsSync(new URL("../data/genre-verrijking.json", import.meta.url)) ? data("genre-verrijking.json") : [];

// Alleen sterke formuleringen. "Liedjes" staat in bijna elke cabarettekst; los telt het niet, pas met een tweede
// muziekwoord (zwak) of in een vaste combinatie (sterk).
const REGELS = {
  muzikaal: {
    sterk: /\bmuzika(?:al|le) (?:cabaret|voorstelling|comedy|show|theater|programma|avond|reis)\w*|\bmuziektheater\b|\bliedjescabaret\b|\blive[- ]?(?:band|muziek)\b|\bmet (?:zijn|haar|hun|een) (?:band|pianist|muzikanten|combo)\b|\b(?:aan|achter) de (?:piano|vleugel)\b|\bbegeleid door\b[^.]{0,60}\b(?:piano|pianist|gitaar|band|muzikant)/i,
    zwak: /\b(?:liedjes|liederen|songs|chansons|zingt|zingen|gezongen|piano|pianist|gitaar|muziek|muzikant(?:en)?|band)\b/gi,
  },
  actueel: { sterk: /\bactualiteit\w*|\bactuele (?:onderwerpen|thema|zaken|gebeurtenissen)\b|\bhet nieuws van\b|\bjaaroverzicht\b|\bpolitiek(?:e)? (?:cabaret|satire|comedy|show)\b|\bde (?:politiek|actualiteit)\b/i },
  satire: { sterk: /\bsatir(?:e|isch|ische|ici)\b/i },
  improvisatie: { sterk: /\bimprovis(?:atie|eren|eert|ati[ev]\w*)|\bgeïmproviseerd\w*|\bimprov\b|\bimpro-?(?:show|theater|comedy)\b/i },
  // Een verzamellabel als "Cabaret/Stand-up/Comedy" (Cpunt) of "The Stand-Up Club" zegt niets over de voorstelling.
  "stand-up": { sterk: /(?<![/|&,]\s?)\bstand-?up(?:[- ]?comedian| comedy| show)?\b(?!\s?[/|&,]| club)/i },
  kleinkunst: { sterk: /(?<!cabaret\s?[/&]\s?)\bkleinkunst(?!\s?(?:festival|prijs|academie|concours|award))\w*/i },
};
// Na deze kopjes gaat een pagina over andere voorstellingen of praktische zaken.
const EINDE = /anderen bekeken ook|andere bezoekers|bekijk ook|ook leuk|misschien ook|meer voorstellingen|dit vind je|\btips\b|aanbevolen|vergelijkbare|ook interessant|lees meer lees minder|uitgelicht|nieuwsbrief|programma per genre/i;
// De zin met de treffer; staat er geen punt in de buurt, dan 120 tekens ervoor en erna.
function zinMet(tekst, re) {
  const m = String(tekst).match(new RegExp(re.source, re.flags.replace("g", "")));
  if (!m) return null;
  const t = String(tekst), i = m.index;
  const begin = Math.max(t.lastIndexOf(". ", i) + 2, t.lastIndexOf("\n", i) + 1, i - 160);
  let eind = t.indexOf(". ", i + m[0].length);
  eind = eind < 0 || eind > i + 200 ? i + m[0].length + 120 : eind + 1;
  return t.slice(begin, eind).replace(/\s+/g, " ").trim();
}

// Paginateksten per URL (de eerste opgeslagen versie per adres).
const teksten = new Map();
const logPad = join(werkmap, "teksten.jsonl");
if (existsSync(logPad)) {
  for (const regel of readFileSync(logPad, "utf8").split("\n")) {
    if (!regel) continue;
    try { const r = JSON.parse(regel); for (const u of [r.url, r.eind]) if (u && !teksten.has(u)) teksten.set(u, r); } catch {}
  }
}
// Alleen het stuk van de pagina dat over deze voorstelling gaat: de omschrijving plus de tekst vanaf de eerste vermelding
// van de titel of de artiest (zo tellen menu's en "ook leuk"-blokken met andere voorstellingen niet mee).
function paginaStuk(r, namen) {
  const t = r.tekst || "", laag = t.toLowerCase();
  let i = -1;
  // Eerst de titel (die staat boven de omschrijving), anders de artiest.
  for (const n of namen.filter((x) => x && x.length > 3)) { const j = laag.indexOf(n.toLowerCase()); if (j >= 0) { i = j; break; } }
  let stuk = i >= 0 ? t.slice(i, i + 2500) : "";
  const e = stuk.slice(40).search(EINDE);
  if (e >= 0) stuk = stuk.slice(0, e + 40);
  return [r.beschrijving || "", stuk].join(" \n ");
}

const voorstellen = [];
const uitgesloten = new Set(["kindervoorstellingen", "open-mic"]);
for (const v of voorstellingen) {
  const gigs = speeldata.filter((g) => g.voorstelling === v.id);
  if (!gigs.length || uitgesloten.has(v.genre)) continue;
  const namen = v.artiesten.map((a) => artiesten.get(a) || a);
  const huidig = new Set([v.genre, ...(v.ookGenres || [])]);
  const bronnen = [];
  for (const url of new Set(gigs.map((g) => g.bron))) { const r = teksten.get(url); if (r) bronnen.push({ bron: url, tekst: paginaStuk(r, [v.titel, ...namen]) }); }
  for (const p of promo.filter((p) => p.voorstelling && p.tekst && namen.includes(p.artiest) && p.voorstelling.toLowerCase() === String(v.titel).toLowerCase())) {
    bronnen.push({ bron: p.bron || `promo: ${p.van}`, tekst: [].concat(p.tekst).join(" ") });
  }
  const per = {};
  for (const { bron, tekst } of bronnen) {
    for (const [genre, r] of Object.entries(REGELS)) {
      if (huidig.has(genre)) continue;
      let zin = r.sterk.test(tekst) ? zinMet(tekst, r.sterk) : null;
      if (!zin && r.zwak) {
        const woorden = new Set((tekst.match(r.zwak) || []).map((w) => w.toLowerCase().replace(/en$|s$/, "")));
        if (woorden.size >= 3) zin = zinMet(tekst, new RegExp(r.zwak.source, "i")) + ` [${[...woorden].join(", ")}]`;
      }
      if (zin) (per[genre] ||= []).push({ bron, zin });
    }
  }
  const genres = Object.keys(per);
  if (!genres.length) continue;
  if (al.some((a) => a.voorstelling === v.id)) continue;
  voorstellen.push({ voorstelling: v.id, artiest: namen.join(" & "), titel: v.titel, genre: v.genre, ookGenres: v.ookGenres || [], speeldata: gigs.length,
    voorstel: genres.map((g) => ({ genre: g, bronnen: per[g].length, ...per[g][0] })) });
}
voorstellen.sort((a, b) => b.speeldata - a.speeldata);
writeFileSync(join(werkmap, "voorstellen.json"), JSON.stringify(voorstellen, null, 2));
writeFileSync(join(werkmap, "voorstellen.txt"), voorstellen.map((v, i) => `${i + 1}. ${v.artiest} – ${v.titel} [${v.genre}${v.ookGenres.length ? " + " + v.ookGenres.join(", ") : ""}]\n${v.voorstel.map((x) => `   + ${x.genre} (${x.bronnen}×): "${x.zin}"`).join("\n")}`).join("\n\n"));
const tel = {};
for (const v of voorstellen) for (const x of v.voorstel) tel[x.genre] = (tel[x.genre] || 0) + 1;
console.log(`${teksten.size} paginateksten, ${voorstellen.length} voorstellingen met een voorstel:`, tel);
