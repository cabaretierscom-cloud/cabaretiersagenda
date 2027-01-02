// Leest de gegevens uit data/, controleert verwijzingen en bouwt de opzoektabellen
// die de templates gebruiken.
import { vulBegintijden } from "../ophalen/lib/begintijd.mjs";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

export const LANDEN = { NL: "Nederland", BE: "België" };

export const STATUSSEN = {
  gepland: null,
  uitverkocht: "Uitverkocht",
  onzeker: "Datum onzeker",
  verplaatst: "Verplaatst",
  geannuleerd: "Geannuleerd",
};

export const SOORTEN = ["try-out", "première", "reprise", "dernière", "extra voorstelling"];

export const GENRES = {
  cabaret: "Cabaret",
  "stand-up": "Stand-up",
  oudejaarsconference: "Oudejaarsconference",
  komedie: "Komedie",
  "open-mic": "Open mic",
  improvisatie: "Improvisatie",
  festival: "Festival",
  kleinkunst: "Kleinkunst",
  kindervoorstellingen: "Kindervoorstellingen",
  // Sinds november 2026, op verzoek van de eigenaar: toneel van cabaretiers en comedians (Baby Reindeer).
  toneel: "Toneel",
  // Sinds november 2026, op verzoek van de eigenaar; met de hand toegekend (`genres` in voorstelling-correcties.json).
  muzikaal: "Muzikaal",
  satire: "Satire",
  actueel: "Actueel",
  // Sinds 18 december 2026, op verzoek van de eigenaar: Engelstalige comedy, altijd als ookGenres (samenvoegen.mjs, stap 2d-4).
  engelstalig: "Engelstalig",
};
// Naam van het genre bij één voorstelling (labels in de agenda, knopjes op de voorstellingspagina),
// als die anders is dan de genrenaam: "Kindervoorstelling" in plaats van "Kindervoorstellingen".
export const GENRE_ENKELVOUD = { kindervoorstellingen: "Kindervoorstelling" };
export const genreLabel = (g) => GENRE_ENKELVOUD[g] || GENRES[g];

// Optioneel per artiest: solo ("persoon") of duo/groep ("groep"); zonder vorm raadt de site het aan de naam.
export const VORMEN = ["persoon", "groep"];
// Duo's, gezelschappen en festivals zijn een groep; met `vorm` in artiesten.json kan dat per artiest.
export const isGroep = (a) => a.vorm ? a.vorm === "groep"
  : / & | en |\b(festival|club|collectief|comedians|kwis|cabarestafette|brothers|theatertroep|stichting|agency|producties|theaterproducties)\b/i.test(` ${a.naam} `);

// Optioneel per solo-artiest, alleen met bron (Wikidata): voor de pagina's /alle-cabaretiers/mannen/ en /vrouwen/.
export const GESLACHTEN = ["man", "vrouw"];

// Indeling van /festivals/ (veld `soort` in festivals.json), in deze volgorde.
export const FESTIVALSOORTEN = {
  landelijk: "Grote nationale cabaretfestivals",
  studenten: "Studentencabaretfestivals",
  regionaal: "Regionale festivals",
};
export const THEATERSOORTEN = ["theater", "cultuurcentrum", "comedyclub", "café", "festivalterrein", "overig"];

// Inktkleuren; de waarde is de naam van de CSS-variabele en de tekstkleur erop.
// Betaalde vermeldingen (data/uitgelicht.json): waar ze kunnen staan.
export const UITGELICHT_PLEKKEN = ["home", "agenda", "plaats"];

export const KLEUREN = {
  roze: ["--riso-pink", "#121212"],
  geel: ["--riso-yellow", "#121212"],
  blauw: ["--riso-blue", "#FFF"],
  groen: ["--riso-green", "#FFF"],
  oranje: ["--riso-orange", "#121212"],
  paars: ["--riso-purple", "#FFF"],
  rood: ["--riso-red", "#121212"],
  zwart: ["--riso-black", "#FFF"],
  aqua: ["--riso-aqua", "#121212"],
  limoen: ["--riso-lime", "#121212"],
  lila: ["--riso-lilac", "#121212"],
};

// Sleutel van een voorstelling die een andere id of een kleine verschrijving overleeft: de artiesten en de titel
// zonder leestekens. Voor data/eerst-gezien.json (wanneer een voorstelling voor het eerst in de agenda kwam).
export const voorstellingSleutel = (v) => `${[...v.artiesten].sort().join("+")}|${String(v.titel || "").toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "")}`;

const read = (dir, name) => JSON.parse(readFileSync(join(dir, name), "utf8"));

export function loadData(dir, { today }) {
  const artiesten = read(dir, "artiesten.json");
  const theaters = read(dir, "theaters.json");
  const voorstellingen = read(dir, "voorstellingen.json");
  // Een zaal die zich heeft afgemeld (afgemeld in theaters.json) staat nergens meer in de agenda, ook niet via speellijsten.
  const afgemeld = new Set(theaters.filter((t) => t.afgemeld).map((t) => t.id));
  let speeldata = read(dir, "speeldata.json").filter((s) => !afgemeld.has(s.theater));
  // Begintijden van de pagina achter de kaartlink (scripts/begintijden.mjs), bij avonden zonder tijd. Stond dezelfde
  // avond er al met die tijd uit een andere bron, dan blijft er één.
  if (existsSync(join(dir, "begintijden.json"))) {
    const aangevuld = vulBegintijden(speeldata, read(dir, "begintijden.json"));
    const sleutel = (s) => [s.voorstelling, s.theater, s.datum, s.tijd].join("|");
    const anders = new Set(speeldata.filter((s) => !aangevuld.has(s)).map(sleutel));
    speeldata = speeldata.filter((s) => !aangevuld.has(s) || !anders.has(sleutel(s)));
  }
  // Festivals bundelen voorstellingen: via hun "artiest" (Cameretten) of een stuk van de titel.
  const festivals = existsSync(join(dir, "festivals.json")) ? read(dir, "festivals.json") : [];
  // Comedyclubs met meer locaties (Puncher, december 2026): elke locatie is een eigen zaal met `keten` in theaters.json,
  // en de keten krijgt een overzichtspagina /comedy-clubs/<id>/ met alle voorstellingen.
  const ketens = existsSync(join(dir, "comedy-ketens.json")) ? read(dir, "comedy-ketens.json") : [];
  // Uitgelicht: betaalde vermeldingen van een theater, artiest of festival, van-tot (zie README).
  const uitgelicht = existsSync(join(dir, "uitgelicht.json")) ? read(dir, "uitgelicht.json") : [];
  // Promotiemateriaal dat een artiest of impresariaat ons heeft gegeven (foto, video's), met toestemming.
  const promo = existsSync(join(dir, "promo.json")) ? read(dir, "promo.json") : [];
  // Nieuwsberichten van de redactie (/nieuws/), altijd met bron.
  const nieuws = existsSync(join(dir, "nieuws.json")) ? read(dir, "nieuws.json") : [];
  // Wanneer een voorstelling voor het eerst in de agenda kwam (bijgehouden door samenvoegen.mjs).
  const eerstGezien = existsSync(join(dir, "eerst-gezien.json")) ? read(dir, "eerst-gezien.json") : { sinds: null, voorstellingen: {} };

  const errors = [];
  const byId = (list, kind) => {
    const map = new Map();
    for (const item of list) {
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(item.id || "")) errors.push(`${kind}: ongeldige id "${item.id}"`);
      if (map.has(item.id)) errors.push(`${kind}: dubbele id "${item.id}"`);
      map.set(item.id, item);
    }
    return map;
  };
  const A = byId(artiesten, "artiesten.json");
  const T = byId(theaters, "theaters.json");
  const V = byId(voorstellingen, "voorstellingen.json");
  const F = byId(festivals, "festivals.json");
  for (const f of festivals) {
    if (!f.naam || !f.plaats) errors.push(`festival ${f.id}: naam en plaats zijn verplicht`);
    if (!LANDEN[f.land]) errors.push(`festival ${f.id}: onbekend land "${f.land}"`);
    if (!FESTIVALSOORTEN[f.soort]) errors.push(`festival ${f.id}: onbekende soort "${f.soort}" (kies uit ${Object.keys(FESTIVALSOORTEN).join(", ")})`);
    for (const a of f.artiesten || []) if (!A.has(a)) errors.push(`festival ${f.id}: onbekende artiest "${a}"`);
    if (f.kleur != null && !KLEUREN[f.kleur]) errors.push(`festival ${f.id}: onbekende kleur "${f.kleur}"`);
    if (f.foto && (!f.foto.bestand || !f.foto.van || !f.foto.toestemming)) errors.push(`festival ${f.id}: een foto heeft bestand, van en toestemming nodig`);
  }

  const K = byId(ketens, "comedy-ketens.json");
  for (const k of ketens) {
    if (!k.naam) errors.push(`keten ${k.id}: naam is verplicht`);
    if (k.kleur != null && !KLEUREN[k.kleur]) errors.push(`keten ${k.id}: onbekende kleur "${k.kleur}"`);
  }
  for (const t of theaters) if (t.keten && !K.has(t.keten)) errors.push(`theater ${t.id}: onbekende keten "${t.keten}"`);

  const U = byId(uitgelicht, "uitgelicht.json");
  for (const u of uitgelicht) {
    const waar = `uitgelicht ${u.id}`;
    const doelen = ["theater", "artiest", "festival"].filter((k) => u[k]);
    if (doelen.length !== 1) errors.push(`${waar}: kies precies één van theater, artiest of festival`);
    if (u.theater && !T.has(u.theater)) errors.push(`${waar}: onbekend theater "${u.theater}"`);
    if (u.artiest && !A.has(u.artiest)) errors.push(`${waar}: onbekende artiest "${u.artiest}"`);
    if (u.festival && !F.has(u.festival)) errors.push(`${waar}: onbekend festival "${u.festival}"`);
    if (!u.adverteerder) errors.push(`${waar}: adverteerder is verplicht (wie betaalt)`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(u.van || "") || !/^\d{4}-\d{2}-\d{2}$/.test(u.tot || "") || u.tot < u.van) errors.push(`${waar}: van en tot moeten JJJJ-MM-DD zijn, tot niet vóór van`);
    if (!Array.isArray(u.plekken) || !u.plekken.length || u.plekken.some((p) => !UITGELICHT_PLEKKEN.includes(p))) errors.push(`${waar}: plekken moet een lijst zijn uit ${UITGELICHT_PLEKKEN.join(", ")}`);
    if (u.tekst != null && (typeof u.tekst !== "string" || u.tekst.length > 160)) errors.push(`${waar}: tekst is hooguit 160 tekens`);
    if (u.link != null && !/^https:\/\//.test(u.link)) errors.push(`${waar}: link moet met https:// beginnen`);
    if (u.kleur != null && !KLEUREN[u.kleur]) errors.push(`${waar}: onbekende kleur "${u.kleur}"`);
  }

  // Promotiemateriaal: de foto vervangt een Wikimedia-foto, video's komen op de artiestpagina.
  // Hoort de foto bij een voorstelling, dan staat hij ook op de voorstellingspagina; de artiest houdt
  // de eerste promofoto. Staat de artiest (nog) niet in de agenda, dan ligt het klaar voor later.
  const promoFoto = new Set();
  for (const p of promo) {
    const waar = `promo ${p.artiest || p.voorstellingId}`;
    if (!p.van || !p.toestemming) errors.push(`${waar}: van wie en welke toestemming zijn verplicht`);
    // Promofoto: de fotograaf als die bekend is; zonder vermelding mag ook (dan staat er niets onder).
    if (p.foto && !(p.foto.bestand && p.foto.alt && p.foto.bron)) errors.push(`${waar}: foto zonder alt-tekst of bron`);
    if (p.foto?.bestand && !existsSync(join(dir, "..", "public", p.foto.bestand))) errors.push(`${waar}: fotobestand ${p.foto.bestand} ontbreekt`);
    // focus: [x, y] van het gezicht als deel van breedte en hoogte (0 t/m 1), voor de uitsnede.
    if (p.foto?.focus != null && !(Array.isArray(p.foto.focus) && p.foto.focus.length === 2 && p.foto.focus.every((n) => typeof n === "number" && n >= 0 && n <= 1))) errors.push(`${waar}: focus moet [x, y] zijn met getallen van 0 t/m 1`);
    for (const v of p.videos || []) if (!/^[\w-]{11}$/.test(v.youtube || "") || !v.titel) errors.push(`${waar}: video zonder geldige YouTube-id of titel`);
    if ((p.tekst || p.recensies) && !p.voorstelling) errors.push(`${waar}: tekst of recensies zonder voorstelling`);
    for (const r of p.recensies || []) if (!r.medium || !r.citaat || (r.sterren != null && !(Number.isInteger(r.sterren) && r.sterren >= 1 && r.sterren <= 5))) errors.push(`${waar}: recensie zonder krant of citaat, of met ongeldige sterren`);
    // Een voorstelling zonder artiest (Boeing Boeing van Pretpakhuis) vindt het materiaal via `voorstellingId`.
    if (p.voorstellingId && !p.artiest) {
      const v = voorstellingen.find((x) => x.id === p.voorstellingId);
      if (v && p.foto) v.foto = { licentie: `met toestemming van ${p.van}`, ...p.foto, promo: true };
      continue;
    }
    const a = artiesten.find((x) => x.naam === p.artiest);
    if (!a) continue;
    // promo: aangeleverd materiaal; de site toont de naam van maker en afzender, maar niet de downloadlink.
    const foto = p.foto && { licentie: `met toestemming van ${p.van}`, ...p.foto, promo: true };
    // alleenVoorstelling: een promotiebeeld van de voorstellingspagina van een zaal (scripts/voorstellingsbeelden.mjs);
    // dat wordt alleen de foto van de artiest als die nog geen foto heeft.
    if (foto && !promoFoto.has(a.id) && !(p.alleenVoorstelling && a.foto)) { a.foto = foto; promoFoto.add(a.id); }
    if (p.videos?.length) a.videos = p.videos;
    // Tekst en persquotes horen bij de voorstelling met die titel; staat die er (nog) niet, dan later.
    const gewoon = (t) => String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
    // Dezelfde titel, of de titel met een toevoeging tussen haakjes ("Gelukskoekje (leesvoorstelling)").
    const v = p.voorstelling && voorstellingen.find((x) => x.artiesten?.includes(a.id) && (gewoon(x.titel) === gewoon(p.voorstelling) || x.titel.toLowerCase().startsWith(`${p.voorstelling.toLowerCase()} (`)));
    if (!v) continue;
    if (foto) v.foto = foto;
    if (p.tekst?.length) v.promotekst = { alineas: p.tekst, van: p.van };
    // Persquotes erbij, behalve als dezelfde krant hetzelfde citaat al via een theater heeft.
    const woorden = (t) => new Set(gewoon(t).split(" "));
    const overlap = (x, y) => { const a = woorden(x), b = woorden(y); return [...a].filter((w) => b.has(w)).length / Math.min(a.size, b.size); };
    const zelfde = (x, y) => gewoon(x.medium) === gewoon(y.medium) && overlap(x.citaat, y.citaat) > 0.6;
    const nieuw = (p.recensies || []).map((r) => ({ ...r, bron: p.bron || p.foto?.bron, via: p.van })).filter((r) => !(v.recensies || []).some((x) => zelfde(x, r)));
    if (nieuw.length) v.recensies = [...(v.recensies || []), ...nieuw];
  }

  for (const a of artiesten) {
    if (a.land != null && !LANDEN[a.land]) errors.push(`artiest ${a.id}: onbekend land "${a.land}"`);
    if (!KLEUREN[a.kleur]) errors.push(`artiest ${a.id}: onbekende kleur "${a.kleur}"`);
    if (a.vorm != null && !VORMEN.includes(a.vorm)) errors.push(`artiest ${a.id}: onbekende vorm "${a.vorm}"`);
    if (a.geenArtiest != null && a.geenArtiest !== true) errors.push(`artiest ${a.id}: geenArtiest is alleen true`);
    for (const g of a.ookIn || []) if (!A.has(g) || g === a.id) errors.push(`artiest ${a.id}: ookIn "${g}" is geen andere bekende artiest`);
    if (a.geslacht != null && !GESLACHTEN.includes(a.geslacht)) errors.push(`artiest ${a.id}: onbekend geslacht "${a.geslacht}"`);
    if (a.geslacht != null && !a.geslachtBron) errors.push(`artiest ${a.id}: geslacht zonder geslachtBron`);
    // Een artiest zonder tournee met een eigen pagina: tekst met bronnen (bijv. Stefano Keizers, gestopt onder die naam).
    if (a.nietOpTournee && !(a.nietOpTournee.alineas?.length && a.nietOpTournee.bronnen?.length)) errors.push(`artiest ${a.id}: nietOpTournee zonder alineas of bronnen`);
    // Een foto mag alleen met naamsvermelding, licentie en bron.
    if (a.foto && typeof a.foto === "object" && !(a.foto.bestand && a.foto.alt && (a.foto.maker || a.foto.promo) && a.foto.licentie && a.foto.bron)) errors.push(`artiest ${a.id}: foto zonder alt-tekst, maker, licentie of bron`);
    if (a.foto?.bestand && !existsSync(join(dir, "..", "public", a.foto.bestand))) errors.push(`artiest ${a.id}: fotobestand ${a.foto.bestand} ontbreekt`);
  }
  // Twee schrijfwijzen van één plaats ("gent" en "Gent") krijgen hetzelfde webadres; dan overschrijft de ene
  // plaatspagina de andere. Zet de plaats gelijk met "verbeteren" in data/zaal-aliassen.json.
  const plaatsPerAdres = new Map();
  for (const t of theaters) {
    const adres = String(t.plaats).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const eerder = plaatsPerAdres.get(adres);
    if (eerder && eerder !== t.plaats) errors.push(`theater ${t.id}: plaats "${t.plaats}" heeft hetzelfde webadres als "${eerder}"; kies één schrijfwijze`);
    else plaatsPerAdres.set(adres, t.plaats);
  }
  for (const t of theaters) {
    if (!LANDEN[t.land]) errors.push(`theater ${t.id}: onbekend land "${t.land}"`);
    if (t.kleur != null && !KLEUREN[t.kleur]) errors.push(`theater ${t.id}: onbekende kleur "${t.kleur}"`);
    if (!THEATERSOORTEN.includes(t.soort)) errors.push(`theater ${t.id}: onbekende soort "${t.soort}"`);
    // Een Wikimedia-foto heeft maker en licentie; een beeld van de site van de zaal (`promo`) heeft afzender en toestemming.
    if (t.foto && typeof t.foto === "object" && !(t.foto.bestand && t.foto.alt && t.foto.bron && (t.foto.promo ? t.foto.van && t.foto.toestemming : t.foto.maker && t.foto.licentie))) errors.push(`theater ${t.id}: foto zonder alt-tekst, bron, maker en licentie (of afzender en toestemming)`);
    if (t.foto?.bestand && !existsSync(join(dir, "..", "public", t.foto.bestand))) errors.push(`theater ${t.id}: fotobestand ${t.foto.bestand} ontbreekt`);
    if (t.placeholder && !(t.placeholder.bestand && t.placeholder.van && t.placeholder.toestemming && existsSync(join(dir, "..", "public", t.placeholder.bestand)))) errors.push(`theater ${t.id}: placeholder zonder bestand, afzender of toestemming`);
    if (t.placeholder?.herken) { try { new RegExp(t.placeholder.herken, "i"); } catch { errors.push(`theater ${t.id}: placeholder.herken is geen geldige regex`); } }
    // Een vroegere naam (Comedytrain was Toomler): met uitleg en bron.
    if (t.voorheen && !(t.voorheen.naam && t.voorheen.alineas?.length && /^https?:\/\//.test(t.voorheen.bron || ""))) errors.push(`theater ${t.id}: voorheen zonder naam, alineas of bron`);
    if (t.afgemeld !== undefined && !(t.afgemeld && /^\d{4}-\d{2}-\d{2}$/.test(t.afgemeld.datum) && t.afgemeld.opmerking)) errors.push(`theater ${t.id}: afgemeld heeft datum (JJJJ-MM-DD) en opmerking nodig`);
    if (t.oudeIds !== undefined && !(Array.isArray(t.oudeIds) && t.oudeIds.every((x) => typeof x === "string" && x !== t.id))) errors.push(`theater ${t.id}: oudeIds moet een lijst oude ids zijn`);
  }
  const N = byId(nieuws, "nieuws.json");
  for (const n of nieuws) {
    const waar = `nieuws ${n.id}`;
    if (!/^\d{4}-\d\d-\d\d$/.test(n.datum || "")) errors.push(`${waar}: datum moet JJJJ-MM-DD zijn`);
    if (!n.titel || !n.alineas?.length) errors.push(`${waar}: titel en alineas zijn verplicht`);
    if (!n.bronnen?.length || n.bronnen.some((b) => !Array.isArray(b) || !b[0] || !/^https?:\/\//.test(b[1] || ""))) errors.push(`${waar}: elk bericht heeft bronnen als [naam, url]`);
    if (n.artiest && !A.has(n.artiest)) errors.push(`${waar}: onbekende artiest "${n.artiest}"`);
    if (n.theater && !T.has(n.theater)) errors.push(`${waar}: onbekend theater "${n.theater}"`);
    if (n.voorstelling && !voorstellingen.some((v) => v.id === n.voorstelling)) errors.push(`${waar}: onbekende voorstelling "${n.voorstelling}"`);
    // Een eigen beeld bij het bericht alleen met toestemming: afzender, toestemming en bron (zoals bij promo.json).
    if (n.foto !== undefined && !(n.foto?.bestand && n.foto.alt && n.foto.van && n.foto.toestemming && n.foto.bron && n.foto.breedte && n.foto.hoogte)) errors.push(`${waar}: foto heeft bestand, alt, van, toestemming, bron, breedte en hoogte nodig`);
  }
  for (const v of voorstellingen) {
    if (!GENRES[v.genre]) errors.push(`voorstelling ${v.id}: onbekend genre "${v.genre}"`);
    // Extra genres naast het hoofdgenre (een cabaretvoorstelling die ook stand-up is).
    if (v.ookGenres !== undefined && (!Array.isArray(v.ookGenres) || v.ookGenres.some((g) => !GENRES[g] || g === v.genre))) errors.push(`voorstelling ${v.id}: ookGenres moet een lijst bekende genres zijn, zonder het hoofdgenre`);
    if (!Array.isArray(v.artiesten)) errors.push(`voorstelling ${v.id}: artiesten moet een lijst zijn`);
    // Een clubavond of open mic zonder vaste artiest hoort bij één zaal.
    if (!v.artiesten?.length && !T.has(v.theater)) errors.push(`voorstelling ${v.id}: geen artiesten en geen geldig theater`);
    for (const a of v.artiesten || []) if (!A.has(a)) errors.push(`voorstelling ${v.id}: onbekende artiest "${a}"`);
    // Recensies alleen met krant, citaat en de pagina waar ze staan; sterren 1 t/m 5 of leeg.
    for (const r of v.recensies || []) {
      if (!r.medium || !r.citaat || !/^https?:\/\//.test(r.bron || "")) errors.push(`voorstelling ${v.id}: recensie zonder krant, citaat of bron`);
      if (r.sterren != null && !(Number.isInteger(r.sterren) && r.sterren >= 1 && r.sterren <= 5)) errors.push(`voorstelling ${v.id}: recensie met ongeldige sterren "${r.sterren}"`);
    }
  }

  const seen = new Set();
  const gigs = [];
  speeldata.forEach((s, i) => {
    const where = `speeldata.json #${i + 1}`;
    if (!V.has(s.voorstelling)) errors.push(`${where}: onbekende voorstelling "${s.voorstelling}"`);
    if (!T.has(s.theater)) errors.push(`${where}: onbekend theater "${s.theater}"`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s.datum || "")) errors.push(`${where}: datum moet JJJJ-MM-DD zijn`);
    if (s.tijd != null && !/^\d{2}:\d{2}$/.test(s.tijd)) errors.push(`${where}: tijd moet UU:MM zijn`);
    if (!(s.status in STATUSSEN)) errors.push(`${where}: onbekende status "${s.status}"`);
    if (s.soort != null && !SOORTEN.includes(s.soort)) errors.push(`${where}: onbekende soort "${s.soort}"`);
    if (!/^https?:\/\//.test(s.bron || "")) errors.push(`${where}: bron moet een webadres zijn`);
    // Dezelfde voorstelling, zaal, datum en tijd is één speeldatum.
    const key = [s.voorstelling, s.theater, s.datum, s.tijd || ""].join("|");
    if (seen.has(key)) errors.push(`${where}: dubbele speeldatum (${key})`);
    seen.add(key);
    gigs.push({ ...s, id: `${s.datum}-${s.theater}-${s.voorstelling}${s.tijd ? "-" + s.tijd.replace(":", "") : ""}` });
  });

  if (errors.length) {
    const err = new Error(`Fouten in de gegevens:\n  - ${errors.join("\n  - ")}`);
    err.dataErrors = errors;
    throw err;
  }

  const upcoming = gigs
    .filter((g) => g.datum >= today)
    .sort((a, b) =>
      a.datum.localeCompare(b.datum) ||
      (a.tijd || "").localeCompare(b.tijd || "") ||
      T.get(a.theater).plaats.localeCompare(T.get(b.theater).plaats, "nl"));

  const lastFetched = gigs.reduce((m, g) => (g.opgehaald > m ? g.opgehaald : m), "");

  return {
    artiesten: A, theaters: T, voorstellingen: V, upcoming, lastFetched, today,
    // Alle speeldata, ook voorbije (het archief), voor premières die net geweest zijn op /nieuws/.
    gigs,
    // Nieuwsberichten tot en met vandaag, nieuwste eerst.
    nieuws: [...N.values()].filter((n) => n.datum <= today).sort((a, b) => b.datum.localeCompare(a.datum)),
    eerstGezien,
    // ookIn: de artiest speelt ook in een duo of groep (Roel Maalderink in Roel & Jos Maalderink); die avonden
    // staan dan ook op zijn of haar eigen pagina.
    // Voorbije speeldata van een artiest (het archief), nieuwste eerst: voor de artiestpagina zonder komende
    // voorstellingen (december 2026, verzoek van de eigenaar: artiestpagina's gaan nooit meer offline).
    eerderVoorArtist: (id) => { const ids = [id, ...(A.get(id)?.ookIn || [])]; return gigs.filter((g) => g.datum < today && V.get(g.voorstelling).artiesten.some((a) => ids.includes(a))).sort((x, y) => y.datum.localeCompare(x.datum)); },
    gigsForArtist: (id) => { const ids = [id, ...(A.get(id)?.ookIn || [])]; return upcoming.filter((g) => V.get(g.voorstelling).artiesten.some((a) => ids.includes(a))); },
    gigsForTheater: (id) => upcoming.filter((g) => g.theater === id),
    // Voorbije speeldata van een zaal, nieuwste eerst: een theaterpagina blijft bestaan als er niets meer gepland staat
    // (verzoek van de eigenaar 18 december 2026, net als de artiestpagina's).
    eerderVoorTheater: (id) => gigs.filter((g) => g.datum < today && g.theater === id).sort((x, y) => y.datum.localeCompare(x.datum) || (y.tijd || "").localeCompare(x.tijd || "")),
    festivals: F,
    ketens: K,
    gigsForKeten: (id) => upcoming.filter((g) => T.get(g.theater)?.keten === id),
    // Alleen vermeldingen die vandaag lopen.
    uitgelicht: [...U.values()].filter((u) => u.van <= today && today <= u.tot).sort((a, b) => a.van.localeCompare(b.van)),
    gigsForFestival: (id) => {
      const f = F.get(id);
      const titels = (f.titels || []).map((t) => t.toLowerCase());
      return upcoming.filter((g) => {
        const v = V.get(g.voorstelling);
        // `herkomst`: alle avonden uit de eigen programmabron van het festival (UICF, december 2026).
        return (f.herkomst && g.herkomst === f.herkomst) || v.artiesten.some((a) => (f.artiesten || []).includes(a)) || titels.some((t) => v.titel.toLowerCase().includes(t));
      });
    },
  };
}
