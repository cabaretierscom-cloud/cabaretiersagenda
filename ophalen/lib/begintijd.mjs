// Het beginuur van een avond zoeken op de pagina achter de kaartlink (de zaal, de kaartverkoop of een eigen
// pagina van de artiest). Alleen een tijd die bij die datum staat; bij twijfel null, nooit raden.
import { jsonLd, isEvent, decodeEntities } from "./html.mjs";

const MAAND = ["jan(?:uari|uary)?", "feb(?:ruari|ruary)?", "(?:mrt|maa(?:rt)?|mar(?:ch)?)", "apr(?:il)?", "(?:mei|may)", "june?|juni?", "jul[iy]?", "aug(?:ustus|ust)?", "sep(?:t(?:ember)?)?", "o[kc]t(?:ober)?", "nov(?:ember)?", "dec(?:ember)?"];
const WD = ["zo(?:ndag)?|sun(?:day)?", "ma(?:andag)?|mon(?:day)?", "di(?:nsdag)?|tue(?:sday)?", "wo(?:ensdag)?|wed(?:nesday)?", "do(?:nderdag)?|thu(?:rsday)?", "vr(?:ijdag)?|fri(?:day)?", "za(?:terdag)?|sat(?:urday)?"];
const twee = (n) => String(n).padStart(2, "0");
// Een voorstelling begint tussen 10 uur 's ochtends en kwart voor twaalf 's avonds.
const goed = (u, m) => Number(u) >= 10 && Number(u) <= 23 && Number(m) < 60 && Number(m) % 5 === 0;
const plat = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

export function paginaTekst(html) {
  return decodeEntities(String(html).replace(/<!--[\s\S]*?-->/g, " ").replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " "))
    .replace(/[\s\u200b]+/g, " ").trim();
}

// Tijden in een stukje tekst: "20:15", "20.15 uur", "20u15", "20u", "20 uur"; met wat eraan voorafgaat. Geen prijzen of datums.
const TIJD = /(?<![\d.,:/€-])(?<!€ ?)([01]?\d|2[0-3])(?:\s?[:.]\s?([0-5]\d)(?![\d.]|[-/]\d|,\d| ?%)|\s?(?:u|h)\s?([0-5]\d)(?!\d)|\s?(?:u(?:ur)?)(?=[\s.,;)|–-]|$))/gi;
const BEGIN = /(aanvang\w*|begint?\b|beginuur|uren|\btijd(?:stip)?\b|start(?:tijd|uur)?\b|show|voorstelling)[^0-9]{0,25}$/i;
const NIET = /\b(deur(?:en)?|doors?|inloop|zaal open|open(?:ing|t)?\b|ontvangst|foyer|diner|dinner|eten|borrel|einde?|eindtijd|eindigt|tot|t\/m|until|pauze|duur|inleiding|nagesprek|kassa|verkoop|bereikbaar|telefon\w*|bar|vanaf)\b[^0-9]{0,25}$/i;
// Ook erachter: "19.15 uur: deuren open 20.00 uur: voorstelling".
const NIET_ERNA = /^\s*(?:uur|u)?\s*[:–-]?\s*(?:(?:deuren|zaal|foyer|bar)\b.{0,12}open|inloop|ontvangst|einde\b)/i;
const BEGIN_ERNA = /^\s*(?:uur|u)?\s*[:–-]?\s*(?:aanvang|begin|start)\b(?![^0-9]{0,25}\d{1,2}\s?[:.uh])/i;
function tijdenIn(stuk) {
  const uit = [];
  let eindeVorige = 0;
  for (const m of stuk.matchAll(TIJD)) {
    const min = m[2] ?? m[3] ?? "00";
    const erna = stuk.slice(m.index + m[0].length);
    // "8:00 PM"
    const uur = /^\s?pm\b/i.test(erna) && Number(m[1]) < 12 ? Number(m[1]) + 12 : m[1];
    const ervoor = stuk.slice(eindeVorige, m.index);
    eindeVorige = m.index + m[0].length;
    if (!goed(uur, min)) continue;
    // "20:15 - 22:00": de tweede is het einde.
    const einde = uit.length && /^\s*(?:uur|u)?\s*[-–—]\s*$/.test(ervoor);
    const label = ervoor.slice(-45);
    const begin = (BEGIN.test(label) && !NIET.test(label.slice(-30))) || BEGIN_ERNA.test(erna);
    uit.push({ tijd: `${twee(uur)}:${min}`, begin, niet: !!einde || (!begin && (NIET.test(label) || NIET_ERNA.test(erna))) });
  }
  return uit;
}
// De begintijden in een stukje: wat "aanvang" heet gaat voor, anders de eerste die geen inloop of einde is.
function kies(stuk) {
  // Een festivaldag (10:00 tot 23:59) zegt niets over het optreden.
  if (/23[:.]59|11:59 PM/i.test(stuk)) return null;
  const t = tijdenIn(stuk);
  const b = t.filter((x) => x.begin && !x.niet);
  if (b.length) return b[0].tijd;
  return t.find((x) => !x.niet)?.tijd || null;
}

const DATUM_ALG = new RegExp(`\\b\\d{1,2}[/.-]\\d{1,2}[/.-](?:20)?2\\d\\b|\\b\\d{1,2}(?:e|ste)?\\s+(?:${MAAND.map((m) => `(?:${m})`).join("|")})\\b|\\b20\\d\\d-\\d\\d-\\d\\d\\b`, "i");

// Alle plekken waar deze datum in de tekst staat (met jaar, of met de goede weekdag ervoor).
function plekken(tekst, datum) {
  const [j, m, d] = datum.split("-").map(Number);
  const wd = WD[new Date(`${datum}T12:00:00Z`).getUTCDay()];
  const mnd = `(?:${MAAND[m - 1]})`, dag = `0?${d}`;
  const res = [
    `\\b${dag}(?:e|ste)?\\s*${mnd}\\b\\.?,?\\s*['’‘]?(?:${j}|${j % 100})(?!\\s?[:.u]\\s?\\d)\\b`,
    `\\b${dag}\\s?[/.-]\\s?0?${m}\\s?[/.-]\\s?(?:${j}|${j % 100})\\b`,
    `\\b${j}-${twee(m)}-${twee(d)}\\b`,
    `\\b(?:${wd})\\b\\.?,?\\s*(?:\\|\\s*)?${dag}\\s*(?:${mnd}\\b\\.?(?!\\s*['’‘]?20\\d\\d)|[/.-]\\s?0?${m}\\b(?![/.-]\\d))`,
    `\\b${mnd}\\.?\\s+${dag}(?:st|nd|rd|th)?,?\\s+${j}\\b`,
  ];
  const uit = [];
  for (const r of res) for (const x of tekst.matchAll(new RegExp(r, "gi"))) uit.push([x.index, x.index + x[0].length]);
  return uit.sort((a, b) => a[0] - b[0]).filter((p, i, a) => !i || p[0] >= a[i - 1][1]);
}

function uitJsonLd(html, datum, tekst) {
  const uit = new Set();
  for (const ev of jsonLd(html).filter(isEvent)) {
    const m = String(ev.startDate || "").match(/^(\d{4}-\d\d-\d\d)[T ](\d\d):(\d\d)(?::\d\d(?:\.\d+)?)?\s*(Z|[+-]\d\d:?\d\d)?/);
    if (!m) continue;
    // Duurt het de hele dag, dan is het een festival of een verkoopperiode.
    const duur = (new Date(ev.endDate ?? NaN) - new Date(ev.startDate)) / 36e5;
    if (duur > 4 && duur < 24) continue;
    const letterlijk = m[1] === datum && goed(m[2], m[3]) ? `${m[2]}:${m[3]}` : null;
    // "Z" of "+00:00": soms echt UTC, soms gewoon de Nederlandse tijd. Dan moet de tijd ook op de pagina staan.
    if (/^(Z|[+-]00:?00)$/.test(m[4] || "")) {
      const nl = new Date(`${m[1]}T${m[2]}:${m[3]}:00Z`).toLocaleString("sv-SE", { timeZone: "Europe/Amsterdam" });
      const lokaal = nl.slice(0, 10) === datum ? nl.slice(11, 16) : null;
      const staat = (t) => t && new RegExp(`\\b${t.replace(":", "\\s?[:.uh]\\s?")}\\b`).test(tekst);
      if (staat(lokaal) !== staat(letterlijk)) uit.add(staat(lokaal) ? lokaal : letterlijk);
      // Met duizendsten (".000Z") is het door een computer omgerekend, dus echt UTC.
      else if (/\.\d{3}Z$/.test(ev.startDate) && lokaal && !staat(lokaal) && goed(...lokaal.split(":"))) uit.add(lokaal);
    } else if (letterlijk) uit.add(letterlijk);
  }
  return uit;
}

/**
 * { tijd, hoe } of null. o.naam: artiest (en eventueel titel) die op de pagina moet staan; op een pagina met
 * meer voorstellingen (agenda van de zaal) vlak bij de datum. o.eigen: de pagina gaat zeker over deze avond.
 */
export function zoekBegintijd(html, { datum, namen = [], eigen = false }) {
  const tekst = paginaTekst(html);
  const woorden = namen.map((n) => plat(n).split(" ").filter((w) => w.length >= 4 && !/^(theater|show|comedy|cabaret|live|tour|voorstelling)$/.test(w))).filter((w) => w.length);
  // Langste woord van een naam telt ("Spruijt & Opperman" staat ook als "Spruijt en Opperman").
  const noemt = (s, min = 2) => { const p = ` ${plat(s)} `; return woorden.some((w) => w.filter((x) => p.includes(x)).length >= Math.min(min, w.length)); };
  const kop = [...html.matchAll(/<title[^>]*>([\s\S]*?)<\/title>|<h1[^>]*>([\s\S]*?)<\/h1>|property=["']og:title["'][^>]*content=["']([^"']*)/gi)].map((m) => paginaTekst(m[1] || m[2] || m[3] || "")).join(" | ");
  const eigenPagina = eigen || noemt(kop, 1);
  if (!eigenPagina && !noemt(tekst)) return null;
  const een = (set, hoe) => (set.size === 1 ? { tijd: [...set][0], hoe } : null);

  // De tijd na de datum, tot aan de volgende datum.
  const gevonden = new Set();
  const plek = plekken(tekst, datum);
  for (const [van, tot] of plek) {
    if (!eigenPagina && !noemt(tekst.slice(Math.max(0, van - 200), tot + 250))) continue;
    // "Verkoop studentenprijs start 13-2-2027 om 15:00 uur" is geen speeldatum.
    // "Tot 2 april 2027 21:30" is het einde.
    if (/\b(tot|t\/m|einde?|until)[: ]*(?:\w+ )?$/i.test(tekst.slice(Math.max(0, van - 20), van))) continue;
    if (/(verkoop|sale|geplaatst|gepubliceerd)[^.]{0,45}$/i.test(tekst.slice(Math.max(0, van - 60), van))) continue;
    // Staat dezelfde datum er meteen nog eens, dan telt het stuk na de laatste.
    if (plek.some(([v]) => v > van && v - tot < 12 && !/\d/.test(tekst.slice(tot, v)))) continue;
    let stuk = tekst.slice(tot, tot + 160);
    const volgende = stuk.search(DATUM_ALG);
    if (volgende >= 0) stuk = stuk.slice(0, volgende);
    const t = kies(stuk);
    if (t) gevonden.add(t);
  }
  if (eigenPagina) {
    const ld = uitJsonLd(html, datum, tekst);
    if (ld.size > 1) return null;
    // Sommige zalen geven in de JSON-LD de inloop: "19:30 Deuren open 20:30 Aanvang" (TivoliVredenburg).
    const t = [...ld][0], op = tijdenIn(tekst), zelf = op.filter((x) => x.tijd === t);
    // Staat de tijd uit de JSON-LD nergens op de pagina en bij de datum wel een andere, dan geldt wat de bezoeker ziet.
    if (t && !zelf.length && gevonden.size === 1) return een(gevonden, "bij de datum");
    if (t && !(zelf.length && zelf.every((x) => x.niet))) return een(ld, "jsonld");
    if (t) return een(new Set(op.filter((x) => x.begin && x.tijd > t).map((x) => x.tijd)), "aanvang");
  }
  if (gevonden.size) return een(gevonden, "bij de datum");
  if (!eigenPagina) return null;
  // Een pagina over één avond: "Aanvang: 20.15 uur" mag ook ergens anders staan.
  const datums = new Set([...tekst.matchAll(new RegExp(DATUM_ALG.source, "gi"))].map((m) => plat(m[0]).replace(/^0/, "")));
  if (plek.length && datums.size <= 1) {
    const aanvang = new Set(tijdenIn(tekst).filter((x) => x.begin).map((x) => x.tijd));
    if (aanvang.size) return een(aanvang, "aanvang");
  }
  return null;
}

// Gevonden begintijden (data/begintijden.json, gemaakt door scripts/begintijden.mjs) bij avonden zonder tijd zetten. Geeft de aangevulde avonden terug.
export const begintijdSleutel = (s) => `${s.theater}|${s.datum}|${s.bron}`;
export function vulBegintijden(speeldata, stand) {
  // Twee voorstellingen op één avond bij dezelfde zaal en bron hebben elk hun eigen tijd: die vullen we niet in.
  const tel = new Map();
  for (const s of speeldata) tel.set(begintijdSleutel(s), (tel.get(begintijdSleutel(s)) || 0) + 1);
  const gevuld = new Set();
  for (const s of speeldata) {
    const k = begintijdSleutel(s), e = stand.tijden[k];
    if (!e?.tijd || tel.get(k) > 1 || s.tijd) continue;
    s.tijd = e.tijd;
    gevuld.add(s);
  }
  return gevuld;
}
