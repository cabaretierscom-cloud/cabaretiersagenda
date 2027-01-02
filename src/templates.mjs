// HTML-templates. Elke functie geeft een string terug; build.mjs schrijft ze weg.
import { LANDEN, STATUSSEN, GENRES, KLEUREN, FESTIVALSOORTEN, isGroep, genreLabel, voorstellingSleutel } from "./data.mjs";
import { fmt, esc, plural, isoWithOffset } from "./format.mjs";
import { WOORDMERK_SVG, C_PAD, C_KADER } from "./woordmerk.mjs";
import { readFileSync } from "node:fs";
import { KAART, PROVINCIES, MEREN } from "./kaart.mjs";
import { createHash } from "node:crypto";

// Versienummer per bestand (stukje van de inhoud-hash): verandert de opmaak of het script, dan
// verandert het adres en halen browsers meteen de nieuwe versie op, ondanks de browsercache.
const VERSIE = Object.fromEntries(["style.css", "agenda.js", "cookies.js"].map((f) =>
  [f, createHash("sha1").update(readFileSync(new URL(`../public/${f}`, import.meta.url))).digest("hex").slice(0, 8)]));

// Webadres-vriendelijke tekst: "Gelukkig heb je mij nog!" -> "gelukkig-heb-je-mij-nog".
export const slugVan = (s) =>
  String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " en ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Maand in het webadres: "2026-10" -> "oktober-2026".
export const maandId = (m) => `${fmt.monthYear(m + "-01").replace(" ", "-")}`;

// Webadres-vriendelijke naam van een plaats: "Den Haag" -> "den-haag".
export const plaatsId = (p) =>
  String(p).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
// Webadres van een plaatspagina: "Den Haag" -> "/theaters-in-den-haag/" (vroeger /plaatsen/den-haag/; .htaccess stuurt door).
export const plaatsPad = (p) => `/theaters-in-${plaatsId(p)}/`;

export const SITE = {
  name: "Cabaretiers.com",
  url: "https://www.cabaretiers.com",
  email: "hallo@cabaretiers.com",
  // Google Analytics 4; laadt pas na toestemming via de cookiemelding (public/cookies.js).
  analytics: "G-MWXCPP6KM0",
  // Microsoft Clarity (opnames en heatmaps); laadt ook pas na toestemming (public/cookies.js).
  clarity: "10022qy9gkc",
  // Eigendomsverificatie van Bing Webmaster Tools, alleen op de homepage: nooit weghalen.
  bing: "6BF8E06C4045816E5FAACED9E7B06085",
  description: "De theateragenda van Nederland en België: alle aankomende cabaret- en comedyvoorstellingen, theaters en artiesten op één plek.",
  // Sociale media: icoon in de footer en sameAs in de gestructureerde gegevens van de organisatie.
  social: [
    { naam: "Instagram", url: "https://www.instagram.com/cabaretiers.comedy/", icoon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>' },
    { naam: "Facebook", url: "https://www.facebook.com/profile.php?id=61595656450246", icoon: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.8c0-.9.3-1.6 1.6-1.6h1.7V4.4c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.3H7.4V14h2.8v8z"/></svg>' },
    { naam: "YouTube", url: "https://www.youtube.com/@cabaretiers", icoon: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M2.5 7.2c.2-1.5 1.3-2.5 2.8-2.6C7.4 4.4 9.7 4.3 12 4.3s4.6.1 6.7.3c1.5.1 2.6 1.1 2.8 2.6.2 1.6.3 3.2.3 4.8s-.1 3.2-.3 4.8c-.2 1.5-1.3 2.5-2.8 2.6-2.1.2-4.4.3-6.7.3s-4.6-.1-6.7-.3c-1.5-.1-2.6-1.1-2.8-2.6-.2-1.6-.3-3.2-.3-4.8s.1-3.2.3-4.8zM10 8.8v6.4l5.5-3.2z"/></svg>' },
    { naam: "TikTok", url: "https://www.tiktok.com/@cabaretiers.com", icoon: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.6 3c.3 2.3 1.7 3.9 4 4.1v3.3c-1.5.1-2.8-.4-4-1.2v6.2c0 3.6-2.6 6.1-6 6.1s-6.1-2.5-6.1-5.9c0-3.5 2.9-6 6.6-5.6v3.4c-1.7-.4-3.2.6-3.2 2.2 0 1.4 1.1 2.4 2.5 2.4 1.5 0 2.6-1 2.6-2.8V3z"/></svg>' },
  ],
};

// Vergrootglas voor de zoekknop op de homepage.
const ICON_ZOEK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>';
const ICON_MASKERS = '<svg class="ic-maskers" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><defs><mask id="genre-masker"><rect width="24" height="24" fill="#fff"/><path d="M2 7c3-1.4 10-1.4 13 0 0 7.5-2.7 13-6.5 13S2 14.5 2 7z" fill="#000" stroke="#000" stroke-width="5"/><path d="M15 7.5h2M19 7.5h1.5M15.5 12.5q2-1.8 4 0" stroke="#000" stroke-width="1.6"/></mask></defs><path mask="url(#genre-masker)" d="M9 3c3-1.4 10-1.4 13 0 0 7.5-2.7 13-6.5 13S9 10.5 9 3z" fill="currentColor"/><path d="M2 7c3-1.4 10-1.4 13 0 0 7.5-2.7 13-6.5 13S2 14.5 2 7z"/><path d="M5 10.5h1.6M10.4 10.5H12M5.5 14q3 2.6 6 0"/></svg>';
const ICON = {
  // Wereldbol: de eigen website van een artiest, als rond icoonknopje naast de sociale media.
  web: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18"/></svg>',
  // Zoeken vanaf je eigen locatie: het vizier (zoals in kaart-apps), niet het speldje van een zaal (verzoek van de eigenaar, november 2026).
  locatie: '<svg class="ic-pin ic-locatie" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5" fill="currentColor" stroke="none"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>',
  pin: '<svg class="ic-pin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>',
  sold: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M6 18L18 6"/></svg>',
  doubt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l10 18H2z"/><path d="M12 10v4M12 17.5v.01"/></svg>',
  prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>',
  // Pijl naar rechtsboven: de link gaat naar een andere website.
  extern: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7"/><path d="M8 7h9v9"/></svg>',
};

// Beeldmerk (logo-ontwerp 15): de kleine c uit het woordmerklettertype in vier inktkleuren, met schuine
// grenzen zoals de G van Google: oranje boven, roze op de uithaal, groen onder, geel links.
// LOGO_SVG staat op een zwart vlak (kop, tabbladicoontje, app-icoon); LOGO_OMGEKEERD_SVG is zonder vlak
// en dient voor de zwarte footer.
// Menu onderin op de telefoon (december 2026, verzoek van de eigenaar, optie F van de tak voorstel-tabbalk-f): Home, Agenda,
// In de buurt, Artiesten, Theaters; de CSS (.tabbalk) toont hem alleen tot 760 px.
const TAB_ICON = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h5v-6h4v6h5V9.5"/></svg>',
  buurt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>',
  artiesten: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.6"/><path d="M2.5 20.5a6.5 6.5 0 0 1 13 0"/><path d="M15.2 4.8a3.4 3.4 0 0 1 0 6.4M18 14.2a6.5 6.5 0 0 1 3.5 6.3"/></svg>',
  // Open toneeldoek in lijnen (15 december 2026, verzoek van de eigenaar, optie A van de tak voorstel-theater-gordijn; tot dan een gevel met zuilen).
  theaters: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h20M2 3v3q2.5 2.4 5 0q2.5 2.4 5 0q2.5 2.4 5 0q2.5 2.4 5 0V3"/><path d="M2.5 8.5V21h3.8c-.4-1.8-1-3.2-2-4.4 2-2 3.2-4.8 3.5-7.6M21.5 8.5V21h-3.8c.4-1.8 1-3.2 2-4.4-2-2-3.2-4.8-3.5-7.6"/><path d="M2 21h20"/></svg>',
  agenda: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="17" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/><path d="M7.5 14h2M11 14h2M14.5 14h2M7.5 17.5h2M11 17.5h2"/></svg>',
};
function tabBalk(path, section) {
  const actief = path === "/" ? "home" : path.startsWith("/in-de-buurt/") ? "buurt" : section === "artiesten" ? "artiesten" : section === "theaters" || section === "comedyclubs" ? "theaters" : section === "agenda" ? "agenda" : "";
  return `<nav class="tabbalk" aria-label="Snelmenu">${[["home", "/", "Ontdek"], ["agenda", "/agenda/", "Agenda"], ["buurt", "/in-de-buurt/", "In de buurt"], ["artiesten", "/artiesten/", "Artiesten"], ["theaters", "/theaters/", "Theaters"]]
    .map(([k, href, label]) => `<a href="${href}"${k === actief ? ' aria-current="page"' : ""}><span class="tab-ic">${TAB_ICON[k]}</span><span class="tab-label" data-nosnippet>${label}</span></a>`).join("")}</nav>`;
}

function beeldmerk({ vlak, id }) {
  const [x0, y0, x1, y1] = C_KADER, h = vlak ? 27.8 : 34, s = h / (y1 - y0), w = (x1 - x0) * s;
  const t = `translate(${(24 - ((x0 + x1) / 2) * s).toFixed(2)} ${(24 - ((y0 + y1) / 2) * s).toFixed(2)}) scale(${s.toFixed(5)})`;
  // Taartpunten vanuit het midden; de hoeken gelden voor een rond gemaakte c (horizontaal geschaald).
  const punt = (a, b) => {
    const p = [[24, 24]];
    for (let g = a; g < b; g += 5) p.push([24 + 100 * Math.cos(g * Math.PI / 180), 24 + 100 * Math.sin(g * Math.PI / 180)]);
    p.push([24 + 100 * Math.cos(b * Math.PI / 180), 24 + 100 * Math.sin(b * Math.PI / 180)]);
    return p.map((q) => q.map((v) => v.toFixed(1)).join(",")).join(" ");
  };
  const vlakken = [["#FF6A13", -140, 10], ["#FF4FA3", 10, 58], ["#B8E04A", 58, 140], ["#FFD23F", 140, 220]];
  return `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">${vlak ? `<rect width="48" height="48" rx="11.5" fill="${vlak}"/>` : ""}<defs><clipPath id="${id}"><path transform="${t}" d="${C_PAD}"/></clipPath></defs><g clip-path="url(#${id})"><g transform="translate(24 24) scale(${(w / h).toFixed(4)} 1) translate(-24 -24)">${vlakken.map(([k, a, b]) => `<polygon points="${punt(a, b)}" fill="${k}"/>`).join("")}</g></g></svg>`;
}
export const LOGO_SVG = beeldmerk({ vlak: "#121212", id: "beeldmerk-c" });
export const LOGO_OMGEKEERD_SVG = beeldmerk({ vlak: null, id: "beeldmerk-c-voet" });

const ink = (kleur) => {
  const [v, fg] = KLEUREN[kleur];
  return `--bg:var(${v});--fg:${fg}`;
};

// Affiches in een rij nooit twee keer dezelfde kleur naast elkaar. Eerst de volgorde iets
// verschuiven (de eerstvolgende met een andere kleur gaat voor); lukt dat niet, of moet de volgorde
// vast blijven (schuiven: false), dan krijgt die affiche een andere kleur dan zijn buren.
// Geeft [{ x, kleur }] terug.
function afwisselend(items, kleurVan, { schuiven = true } = {}) {
  const rest = [...items], uit = [];
  while (rest.length) {
    const vorige = uit.at(-1)?.kleur;
    const i = schuiven ? Math.max(0, rest.findIndex((x) => kleurVan(x) !== vorige)) : 0;
    const [x] = rest.splice(i, 1);
    uit.push({ x, kleur: kleurVan(x) });
  }
  uit.forEach((u, i) => {
    const buren = [uit[i - 1]?.kleur, uit[i + 1]?.kleur];
    if (buren[0] === u.kleur) u.kleur = Object.keys(KLEUREN).find((k) => k !== "zwart" && !buren.includes(k));
  });
  return uit;
}

// Een link naar een theater of artiest met een herkenbaar label, zodat zij in hun eigen statistieken
// zien dat de bezoeker via Cabaretiers.com komt. Een link die al utm-labels heeft, blijft zoals hij is.
export function metUtm(url) {
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol) || u.searchParams.has("utm_source")) return url;
    u.searchParams.set("utm_source", "cabaretiers.com");
    u.searchParams.set("utm_medium", "referral");
    return u.toString();
  } catch { return url; }
}

export function createTemplates(db, { ga = null } = {}) {
  const { artiesten: A, theaters: T, voorstellingen: V } = db;
  // Festivalnamen staan ook als "artiest" in de gegevens (om voorstellingen aan het festival te koppelen,
  // zie festivals.json). Die krijgen geen artiestpagina: links gaan naar de festivalpagina.
  const festivalVan = new Map([...db.festivals.values()].flatMap((f) => (f.artiesten || []).map((a) => [a, f.id])));
  const isFestival = (id) => festivalVan.has(id);
  const artiestPad = (id) => (isFestival(id) ? `/festivals/${festivalVan.get(id)}/` : `/artiesten/${id}/`);

  // Voorstellingen zonder vaste artiest (clubavonden, open mics) tonen hun titel als naam.
  // Staan er in een lijst meer voorstellingen met dezelfde titel ("Dubbel" bij Comedytrain, elke keer met een ander),
  // dan komt erachter met wie: " met Theo Maassen" (29 december 2026, verzoek van de eigenaar). `zonder` zijn de
  // artiesten van de pagina zelf.
  const metWie = (vid, vids, zonder) => {
    const sleutel = (x) => slugVan(V.get(x).titel);
    if (!vids.some((x) => x !== vid && sleutel(x) === sleutel(vid))) return "";
    const anderen = V.get(vid).artiesten.filter((x) => !zonder.includes(x)).map((x) => A.get(x).naam);
    return anderen.length ? ` met ${opsomming(anderen)}` : "";
  };
  const artistNames = (vid) => V.get(vid).artiesten.map((a) => A.get(a).naam).join(" & ") || V.get(vid).titel;
  const leadInk = (vid) => A.get(V.get(vid).artiesten[0])?.kleur || "blauw";
  const artistLinks = (vid) =>
    V.get(vid).artiesten.map((a) => `<a href="${artiestPad(a)}">${esc(A.get(a).naam)}</a>`).join(" &amp; ") || esc(V.get(vid).titel);
  // Titel die alleen de artiestnaam herhaalt ("Dolf Jansen" van "Dolf Jansen") is geen echte titel.
  const echteTitel = (vid) => {
    const v = V.get(vid);
    const naam = v.artiesten.map((a) => A.get(a).naam).join(" & ");
    return v.artiesten.length && v.titel.toLowerCase() === naam.toLowerCase() ? null : v.titel;
  };
  // Elke voorstelling met een eigen titel krijgt een pagina onder haar (eerste) artiest:
  // /artiesten/richard-groenendijk/gelukkig-heb-je-mij-nog/. Niet voor festivals: die hebben hun eigen pagina.
  const voorstellingPad = new Map();
  {
    const bezet = new Set();
    const metData = new Set(db.upcoming.map((g) => g.voorstelling));
    for (const v of [...V.values()].sort((x, y) => x.id.localeCompare(y.id))) {
      if (!metData.has(v.id) || !v.artiesten.length || !echteTitel(v.id) || isFestival(v.artiesten[0])) continue;
      const basis = `/artiesten/${v.artiesten[0]}/${slugVan(v.titel) || "voorstelling"}`;
      let pad = basis, n = 2;
      while (bezet.has(pad)) pad = `${basis}-${n++}`;
      bezet.add(pad);
      voorstellingPad.set(v.id, pad + "/");
    }
  }
  // Voorbije voorstellingen: hun oude adres gaat met een 301 naar de artiestpagina (build.mjs), zodat een link uit
  // Google of elders nooit op niets uitkomt.
  const oudVoorstellingPad = new Map();
  {
    const bezet = new Set(voorstellingPad.values());
    for (const v of [...V.values()].sort((x, y) => x.id.localeCompare(y.id))) {
      if (voorstellingPad.has(v.id) || !v.artiesten.length || !echteTitel(v.id) || isFestival(v.artiesten[0])) continue;
      const pad = `/artiesten/${v.artiesten[0]}/${slugVan(v.titel) || "voorstelling"}/`;
      if (!bezet.has(pad)) { bezet.add(pad); oudVoorstellingPad.set(v.id, pad); }
    }
  }
  const showLink = (vid, tekst) => voorstellingPad.has(vid) ? `<a href="${voorstellingPad.get(vid)}">${tekst}</a>` : tekst;

  // Vaste links onderaan elke pagina; een artiest of theater zonder aankomende voorstellingen valt weg.
  let footerHtml = null;
  const footerLinks = () => footerHtml ??= maakFooterLinks();
  const maakFooterLinks = () => {
  // Artiesten en theaters met de meeste vertoningen in Google (Search Console, uit data/ga-dashboard.json; elke
  // build bijgewerkt). Een artiest telt met de voorstellingspagina's eronder en het oude adres /<artiest>/.
  // Zonder cijfers, of als er te weinig zijn: de vaste lijst.
  const zoekRijen = ga?.zoekPaginas || (ga?.perioden?.[0]?.google || []).map((r) => ({ pagina: r.landingPagePlusQueryString, vertoningen: r.organicGoogleSearchImpressions }));
  const oudTheaterId = new Map([...T.values()].flatMap((t) => (t.oudeIds || []).map((o) => [o, t.id])));
  const meesteVertoningen = (soort, vast) => {
    const tel = new Map();
    for (const r of zoekRijen) {
      const d = String(r.pagina || "").split("?")[0].split("/").filter(Boolean);
      const id = soort === "artiest" ? (d[0] === "artiesten" ? d[1] : d.length === 1 ? d[0] : null) : d[0] === "theaters" ? d[1] : null;
      const nu = soort === "theater" && id ? oudTheaterId.get(id) || id : id;
      if (nu) tel.set(nu, (tel.get(nu) || 0) + (r.vertoningen || 0));
    }
    const ok = soort === "artiest" ? (id) => A.has(id) && !festivalVan.has(id) && db.gigsForArtist(id).length : (id) => T.has(id) && db.gigsForTheater(id).length;
    return [...new Set([...[...tel].sort((a, b) => b[1] - a[1]).map(([id]) => id), ...vast])].filter(ok).slice(0, 5);
  };
  const FOOTER_LINKS = [
    ["Artiesten", "/artiesten/", "Alle artiesten", meesteVertoningen("artiest", ["esther-van-der-voort", "roel-c-verburg", "richard-groenendijk", "theo-maassen", "plien-en-bianca"])
      .map((id) => [A.get(id).naam, `/artiesten/${id}/`])],
    ["Theaters", "/theaters/", "Alle theaters", meesteVertoningen("theater", ["kleine-komedie", "comedy-cafe-amsterdam", "stadsschouwburg-groningen", "parktheater-eindhoven", "stadsschouwburg-utrecht"])
      .map((id) => [T.get(id).naam, `/theaters/${id}/`])],
    ["Plaatsen", "/plaatsen/", "Alle plaatsen", ["Rotterdam", "Amsterdam", "Eindhoven", "Den Haag", "Utrecht"]
      .filter((p) => up.some((g) => T.get(g.theater).plaats === p)).map((p) => [p, plaatsPad(p)])],
    ["Genres", "/agenda/", "De hele agenda", GENRE_PAGINAS.slice(0, 5).map((g) => [GENRE_INFO[g].kop, genrePad(g)])],
  ];
  return `<nav class="footer-links" aria-label="Snel naar">${FOOTER_LINKS.map(([kop, pad, alle, links]) => `<div>
      <h2>${kop}</h2>
      <ul>${links.map(([naam, url]) => `<li><a href="${url}">${esc(naam)}</a></li>`).join("")}<li><a href="${pad}">${alle}</a></li></ul>
    </div>`).join("")}</nav>`;
  };

  // Knop Nachtmodus/Dagmodus onderaan elke pagina (agenda.js).
  const ICON_ZON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const ICON_MAAN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
  function layout({ title, description = SITE.description, path, section, body, schema, noindex = false, canonical = path }) {
    if (!noindex) body = interneLinks(body, path);
    const foto = schema?.foto?.foto;
    // Plaatsen staat sinds 28 december 2026 niet meer in het menu (het werd te vol, verzoek van de eigenaar), wel in de voet.
    const nav = [
      ["agenda", "/agenda/", "Agenda"],
      ["artiesten", "/artiesten/", "Artiesten"],
      ["theaters", "/theaters/", "Theaters"],
      ["comedyclubs", "/comedy-clubs/", "Comedyclubs"],
      ["festivals", "/festivals/", "Festivals"],
      ["podcasts", "/podcasts/", "Podcasts"],
      ["streamen", "/streamen/", "Streamen"],
      ["nieuws", "/nieuws/", "Nieuws"],
    ].map(([key, href, label]) =>
      `<a href="${href}"${key === section ? ' aria-current="page"' : ""}>${label}</a>`).join("")
      // Onderaan het uitklapmenu, apart van de rest (verzoek van de eigenaar, november 2026); zonder JavaScript
      // staat het menu in de kop en is deze link verborgen (hij staat ook in de voet).
      + `<a class="menu-over" href="/over/"${section === "over" ? ' aria-current="page"' : ""}>Over Cabaretiers.com</a>`;
    // Lange titels zonder " | Cabaretiers.com", zodat het belangrijke deel in Google zichtbaar blijft.
    const fullTitle = title ? (`${title} | ${SITE.name}`.length > 62 ? title : `${title} | ${SITE.name}`) : `${SITE.name} | Agenda voor cabaret, stand-up comedy en theater`;
    return `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<script>document.documentElement.classList.add("js");try{var w=localStorage.getItem("cabaretiers-weergave");if(w==="licht"||w==="donker")document.documentElement.dataset.theme=w==="licht"?"light":"dark"}catch(e){}</script>
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE.url}${canonical}">${noindex ? `
<meta name="robots" content="noindex, nofollow">` : ""}${path === "/" ? `
<meta name="msvalidate.01" content="${SITE.bing}">` : ""}
<meta property="og:title" content="${esc(title || SITE.name)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">${foto ? `
<meta property="og:image" content="${SITE.url}${esc(foto.bestand)}">
<meta property="og:image:alt" content="${esc(foto.alt)}">${foto.breedte ? `
<meta property="og:image:width" content="${foto.breedte}">
<meta property="og:image:height" content="${foto.hoogte}">` : ""}` : `
<meta property="og:image" content="${SITE.url}/deelafbeelding.png">
<meta property="og:image:alt" content="Logo van Cabaretiers.com, de theateragenda">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">`}
<meta name="twitter:card" content="summary_large_image">
<meta property="og:url" content="${SITE.url}${path}">
<meta property="og:locale" content="nl_NL">
<meta name="theme-color" content="#FF6A13">
<link rel="icon" href="/favicon.ico?v=2" sizes="48x48">
<link rel="icon" href="/logo.svg?v=2" type="image/svg+xml">
<link rel="icon" href="/icon-192.png?v=2" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=2">
<link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/fonts/big-shoulders-display-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css?v=${VERSIE["style.css"]}">
${schema ? `<script type="application/ld+json">${JSON.stringify(paginaLd({ title, description, path, ...schema })).replace(/</g, "\\u003c")}</script>` : ""}
</head>
<body>
<div data-nosnippet><a class="skip" href="#main">Naar de inhoud</a></div>
<header class="site-header">
  <div class="wrap" data-nosnippet>
    <a class="brand" href="/" aria-label="${SITE.name}, naar de agenda">
      <span class="brand-mark" aria-hidden="true">${LOGO_SVG}</span>
      <span class="logo-tekst"><span class="wordmark">${WOORDMERK_SVG}<span class="tld">.com</span></span><span class="ondertitel">De theateragenda</span></span>
    </a>
    <form class="kop-zoek" id="kop-zoek" action="/agenda/" method="get" role="search">
      <label for="kop-q" class="visually-hidden">Zoek op artiest, voorstelling, plaats of theater</label>
      <input id="kop-q" name="q" type="search" autocomplete="off" placeholder="Zoek artiest, plaats of theater" required>
      <a class="kop-locatie" href="/in-de-buurt/?locatie=1" title="Voorstellingen bij mij in de buurt">${ICON.locatie}<span class="visually-hidden">Gebruik mijn locatie</span></a>
      <button type="submit" aria-label="Zoeken">${ICON_ZOEK}</button>
    </form>
    <button type="button" class="zoek-knop" aria-expanded="false" aria-controls="kop-zoek">${ICON_ZOEK}<span class="visually-hidden">Zoeken</span></button>
    <button type="button" class="menu-knop" aria-expanded="false" aria-controls="hoofdmenu"><span class="menu-icoon" aria-hidden="true"><span></span><span></span><span></span></span><span class="visually-hidden">Menu</span></button>
    <div class="menu-achtergrond" aria-hidden="true"></div>
    <nav class="nav" id="hoofdmenu" aria-label="Hoofdmenu"><button type="button" class="menu-sluit"><span aria-hidden="true">&times;</span><span class="visually-hidden">Menu sluiten</span></button>${nav}</nav>
  </div>
</header>
<main id="main">
${body.includes("<!--kruimelpad-->") ? body.replace("<!--kruimelpad-->", kruimelpadHtml(schema?.kruimels)) : kruimelpadHtml(schema?.kruimels) + body}
</main>
<footer class="site-footer">
  <div class="wrap footer-boven" data-nosnippet>${footerLinks()}</div>
  <div class="wrap" data-nosnippet>
    <a class="brand" href="/" aria-label="${SITE.name}, naar de voorpagina">
      <span class="brand-mark" aria-hidden="true">${LOGO_OMGEKEERD_SVG}</span>
      <span class="logo-tekst" aria-hidden="true"><span class="wordmark">${WOORDMERK_SVG}<span class="tld">.com</span></span><span class="ondertitel">De theateragenda</span></span>
    </a>
    <p>Cabaret en comedy in Nederland en België, verzameld uit openbare speellijsten${db.lastFetched ? `, laatst bijgewerkt op ${fmt.full(db.lastFetched)}` : ""}. Wijzigingen voorbehouden; controleer altijd bij het theater.</p>
    <div class="footer-contact">
    <p class="contact">Contact: <a href="mailto:${SITE.email}">${SITE.email}</a></p>
    <p class="contact footer-paginas"><a href="/over/">Over</a> · <a href="/over/#samenwerken">Samenwerken</a> · <a href="/privacy/">Privacy</a></p>
    <ul class="social" aria-label="Volg ons">${SITE.social.map((s) => `<li><a href="${esc(s.url)}" rel="me noopener" target="_blank" aria-label="${esc(s.naam)} (opent in nieuw venster)" title="${esc(s.naam)}">${s.icoon}</a></li>`).join("")}</ul>
    <button type="button" class="weergave" hidden><span class="weergave-nacht">${ICON_MAAN}Nachtmodus</span><span class="weergave-dag">${ICON_ZON}Dagmodus</span></button>
    </div>
  </div>
</footer>
${tabBalk(path, section)}${noindex ? "" : `
<div class="cookies" id="cookies" data-nosnippet role="region" aria-label="Cookiemelding" hidden>
  <p>Mogen we met cookies van Google Analytics en Microsoft Clarity meten en opnemen hoe je de site gebruikt? Dat helpt ons de agenda beter te maken. <a href="/privacy/">Privacyverklaring</a>.</p>
  <div class="cookies-knoppen"><button type="button" data-keuze="nee">Liever niet</button><button type="button" data-keuze="ja">Akkoord</button></div>
</div>
<script src="/cookies.js?v=${VERSIE["cookies.js"]}" data-ga="${SITE.analytics}" data-clarity="${SITE.clarity}" defer></script>`}
<script src="/agenda.js?v=${VERSIE["agenda.js"]}" defer></script>
</body>
</html>
`;
  }

  // ---------- Bouwstenen ----------

  // Knop naar de speellijst van de zaal (de bron), waar je kaarten koopt. Opent in een nieuw tabblad.
  // Uitverkocht of geannuleerd: geen "Tickets", maar een omlijnde knop "Meer info".
  // De link krijgt utm_source/utm_medium (het theater ziet dan dat de bezoeker van ons komt) en de
  // knop de gegevens voor de klikmeting in Google Analytics (cookies.js, alleen na "Akkoord").
  const ticketData = (g) => {
    const v = V.get(g.voorstelling), t = T.get(g.theater);
    return ` data-theater="${esc(t.naam)}" data-plaats="${esc(t.plaats)}" data-artiest="${esc(v.artiesten.map((a) => A.get(a).naam).join(" & "))}" data-voorstelling="${esc(v.titel)}" data-genre="${esc(v.genre)}" data-speeldatum="${g.datum}"`;
  };
  function ticketKnop(g) {
    const kopen = !["uitverkocht", "geannuleerd", "verplaatst"].includes(g.status);
    const wie = artistNames(g.voorstelling) || V.get(g.voorstelling).titel;
    return `<a class="btn tickets${kopen ? "" : " ghost"}" href="${esc(metUtm(g.bron))}" target="_blank" rel="noopener nofollow"${ticketData(g)}><span class="ticket-tekst">${kopen ? "Tickets" : "Meer info"}</span><span class="ticket-strook">${ICON.extern}</span><span class="visually-hidden">: ${esc(wie)} op ${fmt.full(g.datum)} in ${esc(T.get(g.theater).naam)} (externe website, opent in een nieuw tabblad)</span></a>`;
  }

  function statusLabel(g) {
    if (g.status === "uitverkocht") return `<span class="status sold stempel">Uitverkocht</span>`;
    if (g.status === "onzeker")
      return `<span class="status doubt"${g.opmerking ? ` title="${esc(g.opmerking)}"` : ""}>${ICON.doubt}Datum onzeker</span>`;
    if (g.status === "geannuleerd" || g.status === "verplaatst")
      return `<span class="status sold">${ICON.sold}${STATUSSEN[g.status]}</span>`;
    return "";
  }

  // Labels onder de naam: try-out/première/reprise (omlijnd), "Comedyavond" bij stand-up of een open mic zonder
  // vaste artiest, en de genres (grijs vlak). Op een genrepagina valt dat genre weg, op /agenda/try-outs/ de try-out.
  // Dezelfde opmaak maakt public/agenda.js voor de rijen die later laden (rijHtml): pas ze samen aan.
  // De labels in een agendarij linken naar de pagina van dat genre of die soort (verzoek van de eigenaar 25 december 2026).
  const SOORT_PAD = { "try-out": "/agenda/try-outs/", "première": "/agenda/premieres/" };
  function rijLabels(g, { verbergGenre = null, verbergSoort = null } = {}) {
    const v = V.get(g.voorstelling), genres = genresVanV(v);
    const comedyavond = !v.artiesten.length && genres.some((x) => x === "stand-up" || x === "open-mic");
    return [
      // Geen label voor een reprise of dernière (op verzoek van de eigenaar, november 2026); try-out, première en extra voorstelling wel.
      g.soort && !["reprise", "dernière"].includes(g.soort) && g.soort !== verbergSoort ? (SOORT_PAD[g.soort] ? `<a class="label-soort" href="${SOORT_PAD[g.soort]}">${esc(g.soort)}</a>` : `<span class="label-soort">${esc(g.soort)}</span>`) : "",
      comedyavond ? `<span class="label-genre">Comedyavond</span>` : "",
      ...genres.filter((x) => x !== verbergGenre && !(x === "oudejaarsconference" && OUDEJAARS_IN_NAAM.test(`${v.titel} ${artistNames(g.voorstelling)}`))).map((x) => `<a class="label-genre" href="/agenda/${GENRE_SLUG[x] || x}/">${esc(genreLabel(x))}</a>`),
    ].join("");
  }
  // Staat "oudejaars" of "eindejaars" al in de titel of naam, dan is het label Oudejaarsconference dubbel (ook in agenda.js).
  const OUDEJAARS_IN_NAAM = /oudejaars|eindejaars/i;

  // Een kleine afbeelding vooraan in de agendarij (verzoek van de eigenaar, november 2026): de foto van de voorstelling,
  // anders die van de artiest, bijgesneden rond het gezicht; zonder foto een vlakje in de kleur van de artiest met de
  // beginletter en het bolletjesraster van de affiches. gigFotoGegevens() levert ook de gegevens voor /agenda/alles.js:
  // [bestand, object-position, maker] of de beginletter. agenda.js (fotoVak) maakt er dezelfde opmaak van.
  // Een zaal kan een `placeholder` hebben (Comedy Café Amsterdam: het logo, verzoek van de eigenaar december 2026): dat
  // beeld krijgt een voorstelling zonder eigen foto en zonder foto van de artiest die alleen in die zaal speelt.
  const zalenVan = new Map();
  for (const g of db.gigs) { if (g.datum < db.today) continue; if (!zalenVan.has(g.voorstelling)) zalenVan.set(g.voorstelling, new Set()); zalenVan.get(g.voorstelling).add(g.theater); }
  // Met `herken` (een regex) krijgt ook een voorstelling elders het beeld als titel of artiest erop past: Comedy Club Haug
  // op tournee ("Comedy Club Haug Presents" in Bellevue, "Club Haug x Luxor"; verzoek van de eigenaar december 2026).
  const herkenPh = [...T.values()].filter(t => t.placeholder?.herken).map(t => [new RegExp(t.placeholder.herken, "i"), t.placeholder]);
  function placeholderVan(vid) {
    const zalen = zalenVan.get(vid);
    if (zalen?.size === 1 && T.get([...zalen][0])?.placeholder) return T.get([...zalen][0]).placeholder;
    const v = V.get(vid), tekst = [v.titel, ...v.artiesten.map(a => A.get(a)?.naam || "")].join(" ");
    return herkenPh.find(([re]) => re.test(tekst))?.[1] || null;
  }
  function gigFotoGegevens(vid) {
    const v = V.get(vid);
    const foto = v.foto || fotoArtiest(vid)?.foto;
    if (foto && !foto.heel) return [foto.bestand, (uitsnede(foto, 0.8).match(/object-position:([^"]+)/) || [])[1] || "", foto.maker || ""];
    const ph = placeholderVan(vid);
    if (ph) return [ph.bestand, "", ""];
    const naam = v.artiesten.length ? A.get(v.artiesten[0]).naam : v.titel;
    return naam.replace(/^(de|het|the)\s+/i, "").charAt(0).toUpperCase();
  }
  function gigFoto(vid) {
    const f = gigFotoGegevens(vid);
    if (Array.isArray(f)) return `<img class="gig-foto" src="${esc(f[0])}" alt="" loading="lazy" decoding="async" width="64" height="64"${f[1] ? ` style="object-position:${f[1]}"` : ""}${f[2] ? ` title="Foto: ${esc(f[2])}"` : ""}>`;
    return `<span class="gig-foto leeg" style="${ink(leadInk(vid))}" aria-hidden="true">${esc(f)}</span>`;
  }
  // Het affiche in de agendarij is een link naar de voorstellingspagina (verzoek van de eigenaar, november 2026),
  // zonder eigen pagina naar de artiest.
  // Dezelfde link staat al in de tekst ernaast, dus niet nog eens voor schermlezers en toetsenbord.
  const beeldLink = (pad, binnen) => pad ? `<a class="gig-beeld" href="${esc(pad)}" tabindex="-1" aria-hidden="true">${binnen}</a>` : `<span class="gig-beeld">${binnen}</span>`;
  function gigRow(g, { showArtist = true, showVenue = true, verbergGenre = null, verbergSoort = null, geenBeeld = false } = {}) {
    const v = V.get(g.voorstelling), t = T.get(g.theater);
    const zoek = [v.titel, t.naam, t.plaats, ...v.artiesten.map((a) => A.get(a).naam)].join(" ").toLowerCase();
    // Voor de knop "Zet in je agenda" (public/agenda.js): wat, waar en hoe laat.
    const inAgenda = ["geannuleerd", "verplaatst"].includes(g.status) ? ""
      : ` data-wat="${esc(v.artiesten.length ? [artistNames(g.voorstelling), echteTitel(g.voorstelling)].filter(Boolean).join(": ") : v.titel)}" data-locatie="${esc(`${t.naam}, ${t.plaats}`)}"${g.tijd ? ` data-tijd="${g.tijd}"` : ""}`;
    // De titel van de voorstelling cursief tussen aanhalingstekens; zonder vaste artiest staat de titel al bovenaan.
    const titel = showArtist ? (v.artiesten.length && echteTitel(g.voorstelling) ? showLink(g.voorstelling, esc(echteTitel(g.voorstelling))) : "") : esc(v.titel);
    // Op artiest- en voorstellingspagina's (verzoek van de eigenaar, november 2026): geen beeld (de artiest is in elke
    // rij dezelfde) en de titel van de voorstelling vet.
    return `<article class="gig${g.status === "geannuleerd" ? " cancelled" : ""}${geenBeeld ? " zonder-beeld" : ""}${showArtist ? "" : " zonder-artiest"}${showVenue ? "" : " zonder-zaal"}" data-datum="${g.datum}" data-land="${t.land}" data-plaats="${esc(t.plaats)}" data-genre="${genresVanV(v).join(" ")}" data-status="${g.status}" data-zoek="${esc(zoek)}" data-waar="${esc(`${t.naam} ${t.plaats}`.toLowerCase())}"${inAgenda}>
      <div class="date"><b>${fmt.day(g.datum)}<span class="mnd"> ${fmt.monthShort(g.datum)}</span></b><small>${fmt.weekdayShort(g.datum)}${g.tijd ? " " + g.tijd : ""}</small>${geenBeeld ? "" : `
        ${beeldLink(voorstellingPad.get(g.voorstelling) || (v.artiesten.length ? artiestPad(v.artiesten[0]) : ""), `${gigFoto(g.voorstelling)}${g.status === "uitverkocht" ? '<span class="status sold stempel op-foto" aria-hidden="true">Uitverkocht</span>' : ""}`)}`}</div>
      <div class="main">
        <div class="main-text">
          ${showArtist ? `<span class="artist">${artistLinks(g.voorstelling)}</span>` : ""}
          <span class="show">${titel ? `<span class="titel">${titel}</span>` : ""}${rijLabels(g, { verbergGenre, verbergSoort })}</span>
        </div>
      </div>
      <div class="venue">${showVenue ? `<a href="/theaters/${t.id}/">${ICON.pin}<span class="visually-hidden">Theater: </span>${esc(t.naam)}</a><span><a href="${plaatsPad(t.plaats)}">${esc(t.plaats)}</a>, ${LANDEN[t.land]}</span>` : ""}</div>
      <div class="side">${statusLabel(g)}<div class="knoppen">${ticketKnop(g)}</div></div>
    </article>`;
  }

  function monthGroups(list, opts) {
    const groups = new Map();
    for (const g of list) {
      const k = g.datum.slice(0, 7);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(g);
    }
    return [...groups].map(([k, items]) =>
      `<section class="month-group" data-maand="${k}"><h3>${fmt.monthYear(k + "-01")}</h3>${items.map((g) => gigRow(g, opts)).join("")}</section>`
    ).join("");
  }

  // ---------- Gestructureerde gegevens (schema.org, JSON-LD) ----------
  // Elke pagina krijgt één @graph: de organisatie, de website, de pagina zelf, het kruimelpad
  // en wat er op de pagina staat (voorstellingen, artiest, zaal, lijsten).

  const URL = (pad) => SITE.url + pad;
  const ORG_ID = URL("/#organisatie"), SITE_ID = URL("/#website");
  const EVENT_TYPE = {
    cabaret: "TheaterEvent", muzikaal: "TheaterEvent", satire: "TheaterEvent", actueel: "TheaterEvent", kleinkunst: "TheaterEvent",
    oudejaarsconference: "TheaterEvent", komedie: "TheaterEvent", toneel: "TheaterEvent",
    "stand-up": "ComedyEvent", "open-mic": "ComedyEvent", improvisatie: "ComedyEvent", engelstalig: "ComedyEvent", festival: "Festival",
  };
  const ZAAL_TYPE = { theater: "PerformingArtsTheater", comedyclub: "ComedyClub", café: "BarOrPub" };
  const artiestLd = (id) => {
    const a = A.get(id);
    return {
      "@type": isGroep(a) ? "PerformingGroup" : "Person", "@id": URL(`${artiestPad(id)}#artiest`), name: a.naam, url: URL(artiestPad(id)),
      ...(a.foto ? { image: URL(a.foto.bestand) } : {}),
      // De foto kwam via Wikidata: dat item is deze artiest.
      // Eigen website en profielen (ARTIEST_LINKS).
      ...(() => { const l = ARTIEST_LINKS[id] || {}; const same = [a.foto?.wikidata && `https://www.wikidata.org/wiki/${a.foto.wikidata}`, l.website, l.instagram, l.facebook, l.tiktok, l.youtube].filter(Boolean); return same.length ? { sameAs: same.length === 1 ? same[0] : same } : {}; })(),
    };
  };
  // Foto van een artiest of een zaal (een zaal herken je aan de plaats).
  // Foto van een artiest, zaal (heeft een plaats) of voorstelling (heeft een titel).
  const fotoPad = (a) => a.titel ? voorstellingPad.get(a.id) : `${a.plaats ? "/theaters" : "/artiesten"}/${a.id}/`;
  // Licentie van een vrije foto als webadres; publiek domein heeft geen eigen licentiepagina op Commons.
  const licentieUrl = (f) => f.licentieUrl || (/^public domain$/i.test(f.licentie || "") ? "https://creativecommons.org/publicdomain/mark/1.0/" : null);
  // Een kaartverkoopsite is niet de eigen website van een zaal (komt soms uit een kaartlink in een speellijst).
  const KAARTSITE = /(^|\.)(inboxifier\.eu|ticket\.monster|activetickets\.com|tix4all\.nl|ticketcrew\.nl|mijnetickets\.shop|eventix\.io|stager\.co|weeztix\.com|ticketmaster\.\w+|eventbrite\.\w+|ticketpoint\.nl|ticketkantoor\.nl)$/i;
  const eigenSite = (url) => { try { return url && !KAARTSITE.test(new globalThis.URL(url).hostname) ? url : null; } catch { return null; } };
  const fotoLd = (a) => ({
    "@type": "ImageObject", "@id": URL(`${fotoPad(a)}#foto`),
    url: URL(a.foto.bestand), contentUrl: URL(a.foto.bestand), encodingFormat: "image/jpeg",
    name: a.foto.alt, caption: a.foto.alt, description: a.foto.alt, inLanguage: "nl",
    ...(a.foto.breedte ? { width: a.foto.breedte, height: a.foto.hoogte } : {}),
    ...(a.foto.datum ? { dateCreated: a.foto.datum } : {}),
    // Maker: een persoon, tenzij het een bureau of "Wikimedia Commons" is (geen naam van de fotograaf).
    // Een promofoto zonder bekende fotograaf heeft geen maker.
    ...(a.foto.maker ? { creditText: a.foto.maker, copyrightNotice: `${a.foto.maker}, ${a.foto.licentie}`,
      creator: { "@type": /wikimedia|buro|bureau|studio|b\.?v\.?$|&/i.test(a.foto.maker) ? "Organization" : "Person", name: a.foto.maker } } : {}),
    ...(licentieUrl(a.foto) ? { license: licentieUrl(a.foto) } : {}), ...(a.foto.promo ? {} : { acquireLicensePage: a.foto.bron }),
    about: { "@id": URL(fotoPad(a) + (a.titel ? "#voorstelling" : a.plaats ? "#zaal" : "#artiest")) },
  });
  // Eerste artiest met een foto bij een voorstelling.
  const fotoArtiest = (vid) => V.get(vid).artiesten.map((x) => A.get(x)).find((x) => x.foto);
  const zaalLd = (id) => {
    const t = T.get(id);
    return {
      "@type": ZAAL_TYPE[t.soort] || "EventVenue", "@id": URL(`/theaters/${id}/#zaal`), name: t.naam, url: URL(`/theaters/${id}/`),
      ...(() => { const so = THEATER_SOCIALS[t.id]?.fout ? {} : THEATER_SOCIALS[t.id] || {}; const same = [eigenSite(t.website), t.foto?.wikidata && `https://www.wikidata.org/wiki/${t.foto.wikidata}`, so.instagram, so.facebook, so.tiktok, so.youtube].filter(Boolean); return same.length ? { sameAs: same } : {}; })(),
      ...(t.foto ? { image: URL(t.foto.bestand) } : {}),
      address: { "@type": "PostalAddress", ...(adresVan(t) ? { streetAddress: adresVan(t).straat, ...(adresVan(t).postcode ? { postalCode: adresVan(t).postcode } : {}) } : {}), addressLocality: adresVan(t)?.plaats || t.plaats, addressCountry: t.land },
    };
  };
  // Uitgebreide gegevens van de zaal alleen op de eigen theaterpagina (verzoek van de eigenaar, december 2026):
  // omschrijving, kaart, capaciteit (alleen een vast getal of een maximum, nooit "ongeveer" of "van … tot"),
  // de zalen met hun stoelen en rolstoeltoegankelijkheid volgens OpenStreetMap. Geen coördinaten: die kennen we
  // alleen per plaats, niet per gebouw.
  const capaciteitVan = (tekst) => { const m = /^(?:tot |maximaal )?(\d{1,3}(?:\.\d{3})?|\d+) (?:stoelen|plaatsen|zitplaatsen)$/i.exec(String(tekst || "").trim()); return m ? Number(m[1].replace(".", "")) : null; };
  const zaalVolledigLd = (t, omschrijving) => {
    const a = adresVan(t), b = THEATER_BUURT[t.id] || {};
    const zalen = (THEATER_ZALEN[t.id]?.zalen || []).map((z) => ({ "@type": "Place", name: z.naam, ...(capaciteitVan(z.aantal) ? { maximumAttendeeCapacity: capaciteitVan(z.aantal) } : {}) }));
    const totaal = zalen.length === 1 ? zalen[0].maximumAttendeeCapacity : Number(b.capaciteit) || null;
    return {
      ...zaalLd(t.id), containedInPlace: plaatsLd(t.plaats),
      ...(omschrijving ? { description: omschrijving } : {}),
      ...(a ? { hasMap: `https://www.google.com/maps?q=${encodeURIComponent(`${t.naam}, ${a.straat}, ${a.postcode ? a.postcode + " " : ""}${a.plaats}, ${LANDEN[t.land]}`)}` } : {}),
      ...(totaal ? { maximumAttendeeCapacity: totaal } : {}),
      ...(zalen.length > 1 ? { containsPlace: zalen } : {}),
      ...(b.rolstoel === "yes" || b.rolstoel === "no" ? { amenityFeature: { "@type": "LocationFeatureSpecification", name: "Rolstoeltoegankelijk", value: b.rolstoel === "yes" } } : {}),
    };
  };
  const plaatsLd = (p) => ({ "@type": "City", name: p, containedInPlace: { "@type": "Country", name: LANDEN[landVanPlaats(p)] } });
  const eventId = (g) => URL(`${voorstellingPad.get(g.voorstelling) || `/theaters/${g.theater}/`}#${g.datum}${g.tijd ? "-" + g.tijd.replace(":", "") : ""}-${g.theater}`);

  function eventLd(g) {
    const v = V.get(g.voorstelling), t = T.get(g.theater);
    const status = { geannuleerd: "EventCancelled", verplaatst: "EventPostponed" }[g.status] || "EventScheduled";
    const titel = echteTitel(g.voorstelling);
    return {
      "@type": EVENT_TYPE[v.genre] || "Event",
      "@id": eventId(g),
      name: v.artiesten.length ? `${artistNames(g.voorstelling)}${titel ? `: ${titel}` : ""}` : v.titel,
      description: `${GENRES[v.genre]}${v.artiesten.length ? ` van ${artistNames(g.voorstelling)}` : ""} in ${t.naam}, ${t.plaats}.`,
      startDate: isoWithOffset(g.datum, g.tijd),
      eventStatus: `https://schema.org/${status}`,
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      inLanguage: t.land === "BE" ? "nl-BE" : "nl-NL",
      location: zaalLd(g.theater),
      // Afbeelding: de voorstelling, anders de artiest, anders de zaal, anders de deelafbeelding van de site.
      image: [URL(v.foto?.bestand || fotoArtiest(g.voorstelling)?.foto.bestand || t.foto?.bestand || "/deelafbeelding.png")],
      ...(v.artiesten.length ? { performer: v.artiesten.map(artiestLd) } : {}),
      // De zaal programmeert de voorstelling en verkoopt de kaarten.
      organizer: { "@type": "Organization", name: t.naam, ...(eigenSite(t.website) ? { url: eigenSite(t.website) } : {}) },
      // Kaartverkoop bij de zaal: uitverkocht, of te koop zolang de voorstelling gewoon doorgaat (dan staat er
      // een knop "Tickets"). Prijzen kennen we niet, die laten we weg.
      offers: {
        "@type": "Offer", url: metUtm(g.bron),
        ...(g.status === "uitverkocht" ? { availability: "https://schema.org/SoldOut" } : ["gepland", "onzeker"].includes(g.status) ? { availability: "https://schema.org/InStock" } : {}),
      },
      url: voorstellingPad.has(g.voorstelling) ? URL(voorstellingPad.get(g.voorstelling)) : URL(`/theaters/${g.theater}/`),
    };
  }
  // Google leest per pagina een beperkt aantal evenementen; de eerste 100 volstaan.
  const eventsLd = (list) => list.slice(0, 100).map(eventLd);

  const lijstLd = (items) => ({
    "@type": "ItemList", numberOfItems: items.length,
    itemListElement: items.map(([naam, pad], i) => ({ "@type": "ListItem", position: i + 1, name: naam, url: URL(pad) })),
  });

  // Zichtbaar kruimelpad op dieper liggende pagina's (vanaf twee niveaus onder de voorpagina).
  // Een pagina kan het op een eigen plek zetten met <!--kruimelpad--> in de body (in het gekleurde vlak van /in-de-buurt/).
  function kruimelpadHtml(kruimels = []) {
    if (kruimels.length < 2) return "";
    const pad = [["Home", "/"], ...kruimels];
    return `<nav class="kruimelpad" aria-label="Kruimelpad"><ol class="wrap">${pad.map(([naam, p], i) =>
      i === pad.length - 1 ? `<li aria-current="page">${esc(naam)}</li>` : `<li><a href="${p}">${esc(naam)}</a></li>`).join("")}</ol></nav>
`;
  }

  // schema = { type, kruimels: [[naam, pad], ...], over, hoofd, extra: [...] }
  function paginaLd({ title, description, path, type = "WebPage", kruimels = [], over, hoofd, foto, extra = [] }) {
    const paginaUrl = URL(path);
    const pad = [["Home", "/"], ...kruimels];
    return {
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "Organization", "@id": ORG_ID, name: SITE.name, url: URL("/"), email: SITE.email, description: SITE.description, sameAs: SITE.social.map((s) => s.url),
          areaServed: [{ "@type": "Country", name: "Nederland" }, { "@type": "Country", name: "België" }],
          contactPoint: { "@type": "ContactPoint", contactType: "customer support", email: SITE.email, availableLanguage: ["nl"] }, logo: { "@type": "ImageObject", url: URL("/apple-touch-icon.png"), width: 180, height: 180, caption: "Beeldmerk van Cabaretiers.com" }, image: URL("/deelafbeelding.png") },
        {
          "@type": "WebSite", "@id": SITE_ID, name: SITE.name, url: URL("/"), inLanguage: "nl", description: SITE.description,
          publisher: { "@id": ORG_ID },
          potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: URL("/agenda/?q={search_term_string}") }, "query-input": "required name=search_term_string" },
        },
        {
          "@type": type, "@id": paginaUrl + "#pagina", url: paginaUrl, name: title || SITE.name, description, inLanguage: "nl",
          isPartOf: { "@id": SITE_ID },
          ...(pad.length > 1 ? { breadcrumb: { "@id": paginaUrl + "#kruimelpad" } } : {}),
          ...(over ? { about: over } : {}),
          ...(hoofd ? { mainEntity: hoofd } : {}),
          ...(foto ? { primaryImageOfPage: { "@id": fotoLd(foto)["@id"] }, image: { "@id": fotoLd(foto)["@id"] } } : {}),
          // build.mjs vult de datum van de laatste inhoudelijke wijziging van deze pagina in, dezelfde als in de sitemap.
          dateModified: "__DATUM_GEWIJZIGD__",
        },
        ...(pad.length > 1 ? [{
          "@type": "BreadcrumbList", "@id": paginaUrl + "#kruimelpad",
          itemListElement: pad.map(([naam, p], i) => ({ "@type": "ListItem", position: i + 1, name: naam, item: URL(p) })),
        }] : []),
        ...(foto ? [fotoLd(foto)] : []),
        ...extra,
      ],
    };
  }

  // ---------- Overzichten van de gegevens ----------

  const up = db.upcoming;
  const maanden = [...new Set(up.map((g) => g.datum.slice(0, 7)))].sort();
  const perMaand = (m) => up.filter((g) => g.datum.startsWith(m));
  const plaatsen = [...new Set(up.map((g) => T.get(g.theater).plaats))].sort((a, b) => a.localeCompare(b, "nl"));
  const plaatsSet = new Set(plaatsen);
  const perPlaats = (p) => up.filter((g) => T.get(g.theater).plaats === p);
  // Onthouden per plaats: de plaatspagina's vragen dit voor elke speeldatum op.
  const landPerPlaats = new Map();
  const landVanPlaats = (p) => {
    if (!landPerPlaats.has(p)) landPerPlaats.set(p, T.get(perPlaats(p)[0]?.theater)?.land || [...T.values()].find((t) => t.plaats === p)?.land);
    return landPerPlaats.get(p);
  };
  const artiestenMetData = [...A.values()].filter((a) => !isFestival(a.id)).map((a) => ({ a, list: db.gigsForArtist(a.id) })).filter((x) => x.list.length);
  const F = db.festivals;
  const festivalsMetData = [...F.values()].map((f) => ({ f, list: db.gigsForFestival(f.id) })).filter((x) => x.list.length)
    .sort((x, y) => x.list[0].datum.localeCompare(y.list[0].datum));
  const festivalKleur = (f) => f.kleur || A.get((f.artiesten || [])[0])?.kleur || "geel";
  // Heeft deze zaal een eigen pagina? Ook zonder aankomende voorstellingen, als ze ooit in de agenda stond (verzoek van
  // de eigenaar 18 december 2026); niet als ze zich heeft afgemeld.
  const zaalPaginaCache = new Map();
  const zaalHeeftPagina = (id) => {
    if (!zaalPaginaCache.has(id)) zaalPaginaCache.set(id, T.has(id) && !T.get(id).afgemeld && (db.gigsForTheater(id).length > 0 || db.eerderVoorTheater(id).length > 0));
    return zaalPaginaCache.get(id);
  };
  const zalenMetData = [...T.values()].filter((t) => db.gigsForTheater(t.id).length);
  // Interne links in de SEO-teksten en vragen (verzoek van de eigenaar, november 2026): de eerste keer dat een
  // onderwerp (try-outs, premières, comedyclubs, een genre, vanavond, in de buurt …), een zaal, een artiest of
  // "in <plaats>" in een alinea van .seo-tekst of .faq staat en nog niet gelinkt is, wordt het een link naar die pagina.
  // Elk doel één keer per pagina, nooit naar de pagina zelf, alleen in <p> (niet in koppen of vragen).
  let linkDoelen;
  const reEsc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  function maakLinkDoelen() {
    const onderwerpen = [
      [/\bstand-up ?comedy\b/i, genrePad("stand-up")], [/\boudejaarsconferences?\b(?! \d{4})/i, genrePad("oudejaarsconference")],
      [/\bkindervoorstellingen\b/i, genrePad("kindervoorstellingen")], [/\bimprovisatietheater\b/i, genrePad("improvisatie")],
      [/\bmuzikaal cabaret\b/i, genrePad("muzikaal")], [/\bkleinkunst\b/i, genrePad("kleinkunst")], [/\bopen mics?\b/i, genrePad("open-mic")],
      [/\btry-outs?\b/i, "/agenda/try-outs/"], [/\bpremières?\b/i, "/agenda/premieres/"],
      [/\bcomedyclubs?\b/i, "/comedy-clubs/"], [/\bcabaretfestivals?\b/i, "/festivals/"],
      [/\b(?:bij jou |bij mij |)in de buurt\b/i, "/in-de-buurt/"], [/\bvanavond\b/i, "/vanavond/"], [/\bdit weekend\b/i, "/dit-weekend/"],
      [/\balle cabaretiers\b/i, "/alle-cabaretiers/"], [/\bcabaretiers\b(?!\.com)/i, "/alle-cabaretiers/"],
      [/\bcabaret\b(?!-)/i, genrePad("cabaret")], [/\bkomedie\b/i, genrePad("komedie")], [/\btoneel\b/i, genrePad("toneel")], [/\bsatire\b/i, genrePad("satire")], [/\bagenda\b/i, "/agenda/"],
    ].filter(([, u]) => u !== "/agenda/try-outs/" || tryoutLijst.length).filter(([, u]) => u !== "/agenda/premieres/" || premiereLijst.length)
      .filter(([, u]) => !u.startsWith("/agenda/") || u.split("/").length < 4 || ["try-outs", "premieres"].includes(u.split("/")[2]) || GENRE_PAGINAS.some((g) => genrePad(g) === u));
    // Namen van zalen en artiesten (alleen eenduidige, niet te korte namen), langste eerst.
    const namen = new Map(), dubbel = new Set();
    const zet = (n, u) => { if (n.length < 6 || /^(theater|schouwburg|stadsschouwburg|cultuurcentrum|de schouwburg|comedy club)$/i.test(n)) return; if (namen.has(n) && namen.get(n) !== u) dubbel.add(n); else namen.set(n, u); };
    for (const t of zalenMetData) zet(t.naam, `/theaters/${t.id}/`);
    for (const { a } of artiestenMetData) if (!a.geenArtiest && !GEEN_CABARETIER.test(a.naam) && /\p{Lu}/u.test(a.naam[0])) zet(a.naam, artiestPad(a.id));
    for (const n of dubbel) namen.delete(n);
    const lijst = [...namen.keys()].sort((x, y) => y.length - x.length);
    const plaatsLijst = plaatsen.filter((p) => p.length > 2).sort((x, y) => y.length - x.length);
    return { onderwerpen, namen, naamRe: new RegExp(`(?<![\\p{L}\\d])(${lijst.map(reEsc).join("|")})(?![\\p{L}\\d])`, "gu"),
      plaatsRe: new RegExp(`(?<=\\b(?:in|uit) )(${plaatsLijst.map(reEsc).join("|")})(?![\\p{L}\\d])`, "gu") };
  }
  function interneLinks(body, pad) {
    if (!/class="(?:seo-tekst|faq)/.test(body)) return body;
    linkDoelen ??= maakLinkDoelen();
    const { onderwerpen, namen, naamRe, plaatsRe } = linkDoelen;
    const blokRe = /<(section|div) class="(?:seo-tekst|faq)[^"]*"[\s\S]*?<\/\1>/g;
    // Al gelinkt in de teksten, of de pagina zelf: niet nog eens.
    const gehad = new Set([pad, ...[...body.matchAll(blokRe)].flatMap((m) => [...m[0].matchAll(/href="([^"#?]+)/g)].map((h) => h[1]))]);
    let nieuw = 0;
    const link = (tekst, u) => { if (gehad.has(u) || nieuw >= 20) return null; gehad.add(u); nieuw++; return `<a href="${u}">${tekst}</a>`; };
    const inTekst = (tekst) => {
      // Eerst namen en plaatsen (specifieker), dan onderwerpen; telkens alleen in stukken die nog geen link zijn.
      const stukken = [tekst];
      const vervang = (re, doel) => {
        for (let i = 0; i < stukken.length; i++) {
          if (stukken[i].startsWith("<a ")) continue;
          re.lastIndex = 0;
          let m;
          while ((m = re.exec(stukken[i]))) {
            const html = link(m[0], doel(m[0]));
            if (!html) { if (!re.global) break; continue; }
            stukken.splice(i, 1, stukken[i].slice(0, m.index), html, stukken[i].slice(m.index + m[0].length));
            i++;
            break;
          }
        }
      };
      vervang(naamRe, (n) => namen.get(n));
      vervang(plaatsRe, (p) => plaatsPad(p));
      for (const [re, u] of onderwerpen) vervang(re, () => u);
      return stukken.join("");
    };
    return body.replace(blokRe, (blok) => blok.replace(/<p\b[^>]*>[\s\S]*?<\/p>/g, (alinea) =>
      alinea.split(/(<a\b[\s\S]*?<\/a>|<[^>]+>)/).map((x) => (x.startsWith("<") ? x : inTekst(x))).join("")));
  }
  const tellers = {
    speeldata: up.length,
    artiesten: artiestenMetData.length,
    zalen: zalenMetData.length,
    plaatsen: plaatsen.length,
  };
  // Alle genres van een voorstelling: het hoofdgenre en eventueel ookGenres (cabaret die ook stand-up is).
  const genresVanV = (v) => [v.genre, ...(v.ookGenres || [])];
  const heeftGenre = (gig, genre) => genresVanV(V.get(gig.voorstelling)).includes(genre);
  const genresVan = (list) => [...new Set(list.flatMap((g) => genresVanV(V.get(g.voorstelling))))].sort();
  const maandNaam = (m) => fmt.monthYear(m + "-01");
  const kortMaand = (m) => fmt.monthShort(m + "-01");

  // Filterformulier voor een lijst met speeldata. Welke velden er zijn, hangt af van de pagina.
  // "Utrecht of Carré": de plaats waar het vaakst gespeeld wordt en een zaal in een andere plaats.
  function voorbeeldWaar(list) {
    const steden = telPer(list, (g) => T.get(g.theater).plaats);
    const zaal = list.map((g) => T.get(g.theater)).find((t) => t.plaats !== steden[0]?.[0]);
    return zaal ? `${steden[0][0]} of ${zaal.naam}` : steden[0]?.[0] || "Utrecht";
  }

  // waar: alleen zoeken op plaats en zaal (artiestpagina: de artiest heb je dan al gevonden).
  // Zoeken en filteren boven een speellijst (public/agenda.js). Het zoekveld doorzoekt artiest,
  // voorstelling, zaal en plaats; op een artiestpagina alleen zaal en plaats (waar).
  // Het genrevak (uitklapvak met vinkjes, #f-genre): in de filterbalk en op /in-de-buurt/.
  function genreVeld(list) {
    const kinder = list.some((x) => !heeftGenre(x, "kindervoorstellingen")) ? list.filter((x) => V.get(x.voorstelling).genre === "kindervoorstellingen").length : 0;
    const genres = genresVan(list);
    return `<div class="field">
      <span class="label" id="f-genre-label">Genre</span>
      <details class="keuze" id="f-genre" data-totaal="${list.length}" data-kinder="${kinder}">
        <summary aria-describedby="f-genre-label">${ICON_MASKERS}<span class="keuze-tekst">Alle genres</span><span class="keuze-n">${list.length.toLocaleString("nl-NL")}</span></summary>
        <div class="keuze-lijst" role="group" aria-labelledby="f-genre-label">${genres.map((g) => [g, list.filter((x) => heeftGenre(x, g)).length]).sort((a, b) => (kinder && (a[0] === "kindervoorstellingen") - (b[0] === "kindervoorstellingen")) || b[1] - a[1] || a[0].localeCompare(b[0])).map(([g, n]) => {
          // Kindervoorstellingen staan standaard uit (agenda.js): onderaan, apart, met "standaard uit" erbij.
          const kind = kinder && g === "kindervoorstellingen";
          return `<label${kind ? ' class="keuze-kind"' : ""}><input type="checkbox" name="genre" value="${g}" data-n="${n}"><span>${GENRES[g]}${kind ? '<small class="keuze-uit">Staat uit, vink aan om te tonen</small>' : ""}</span><span class="keuze-n">${n.toLocaleString("nl-NL")}</span></label>`;
        }).join("")}</div>
      </details>
    </div>`;
  }
  function filters(list, { maand = false, waar = false, genre = true, afstand = false, icoon = false, voorbeeld = null, datum = false } = {}) {
    // Kindervoorstellingen (hoofdgenre) die standaard uit staan; 0 als de lijst alleen kindervoorstellingen heeft.
    const kinder = list.some((x) => !heeftGenre(x, "kindervoorstellingen")) ? list.filter((x) => V.get(x.voorstelling).genre === "kindervoorstellingen").length : 0;
    const months = [...new Set(list.map((g) => g.datum.slice(0, 7)))].sort();
    // Geen genrevak als elk genre bij alle voorstellingen hoort (bijv. alleen Cabaret + Kleinkunst): dan filtert het niets
    // (verzoek van de eigenaar 23 december 2026).
    const genres = genresVan(list);
    const uitverkocht = list.some((g) => g.status === "uitverkocht");
    return `<form class="filters" id="filters" role="search" aria-label="Voorstellingen filteren" hidden>
    <div class="field search">
      ${waar ? `<label for="f-q">Zoek op plaats of theater</label>
      <input id="f-q" name="q" type="search" autocomplete="off" data-veld="waar" placeholder="${esc(voorbeeld || `Bijvoorbeeld: ${voorbeeldWaar(list)}`)}">` : `<label for="f-q">Zoek op artiest, voorstelling, plaats of theater</label>
      <input id="f-q" name="q" type="search" autocomplete="off" placeholder="${esc(voorbeeld || "Patrick Laureij, Eindhoven of Carré")}">`}${icoon ? `<span class="zoek-icoon">${ICON_ZOEK}</span>` : ""}
    </div>
    ${maand && months.length > 1 ? `<div class="field">
      <label for="f-maand">Maand</label>
      <select id="f-maand" name="maand"><option value="">Alle maanden</option>${months.map((m) => `<option value="${m}">${maandNaam(m)}</option>`).join("")}</select>
    </div>` : ""}
    ${genre && genres.length > 1 && genres.some((g) => list.some((x) => !heeftGenre(x, g))) ? genreVeld(list) : ""}
    ${afstand ? `<div class="field afstand-veld">
      <label for="f-km">Afstand</label>
      <span class="afstand-kies">${ICON.locatie}<select id="f-km" name="km" data-geo="/agenda/alles.js?v=${allesVersie()}"><option value="">Overal</option>${[10, 25, 50].map((km) => `<option value="${km}">Binnen ${km} km van mij</option>`).join("")}</select></span>
    </div>` : ""}
    ${datum && list.length ? `<div class="field datum-veld" id="f-datum" data-laatste="${list.reduce((m, g) => (g.datum > m ? g.datum : m), "")}">
      <span class="label" id="f-datum-label">Datum</span>
    </div>` : ""}
    ${uitverkocht ? `<div class="field toggle-veld">
      <label class="toggle"><input type="checkbox" id="f-uitverkocht" name="uitverkocht" value="1"> Uitverkocht verbergen</label>
    </div>` : ""}
  </form>
  <p class="result-line" id="result-line" aria-live="polite"></p>`;
  }

  // Lange lijst (genre, try-outs) met zoeken in álle voorstellingen, zoals /agenda/: de pagina toont de eerste
  // MAX (aangevuld tot het eind van die dag), agenda.js laadt de rest uit /agenda/alles.js en houdt zich aan
  // het vaste genre of de vaste soort (data-vast-genre, data-vast-soort).
  function zoekbareLijst(list, { max = 150, genre = null, soort = null, metFilters = true } = {}) {
    const rijOpts = { verbergGenre: genre, verbergSoort: soort };
    const grens = list[Math.min(max, list.length) - 1].datum;
    const eerste = list.filter((g) => g.datum <= grens);
    return { eerste, html: `${metFilters ? filters(list, { genre: !genre, afstand: true }) : ""}
      <div id="gigs" data-alles="/agenda/alles.js?v=${allesVersie()}" data-tot="${grens}" data-totaal="${list.length}"${genre ? ` data-vast-genre="${genre}"` : ""}${soort ? ` data-vast-soort="${soort}"` : ""}>${monthGroups(eerste, rijOpts)}</div>
      ${leegBlok}
      <p class="meer-weken" id="laad-meer"><button type="button" class="btn" id="laad-week">Toon alle ${list.length.toLocaleString("nl-NL")} voorstellingen</button></p>` };
  }

  const leegBlok = `<div class="empty" id="empty" data-nosnippet hidden>
    <p>Geen voorstellingen die aan deze filters voldoen.</p>
    <button type="button" class="btn ghost" id="reset">Filters wissen</button>
  </div>`;

  // Maandkeuze als rij knoppen; de huidige maand is gemarkeerd.
  // Zijwaartse rij met de plaatsen met de meeste voorstellingen (/plaatsen/ en de homepage).
  // Met `buurt` (homepage) begint de rij met de tegel "In de buurt" (speldje, met je locatie), zoals bij de snelkoppelingen;
  // die vervangt de blauwe knop "Gebruik mijn locatie" (verzoek van de eigenaar, november 2026).
  const BUURT_TEGEL = `<a class="buurt-tegel" href="/in-de-buurt/?locatie=1"><b>${ICON.locatie}In de buurt</b><span>met je locatie</span></a>`;
  function plaatsNav({ buurt = false } = {}) {
    return `<nav class="month-nav stad-nav" aria-label="Plaatsen met de meeste voorstellingen">${buurt ? BUURT_TEGEL : ""}${[...plaatsen].sort((x, y) => perPlaats(y).length - perPlaats(x).length || x.localeCompare(y, "nl")).slice(0, 15).map((p) =>
      `<a href="${plaatsPad(p)}"><b>${esc(p)}</b><span>${plural(perPlaats(p).length, "voorstelling", "voorstellingen")}</span></a>`).join("")}</nav>`;
  }

  // Zijwaartse rij met de genres, meeste voorstellingen eerst (homepage), in dezelfde stijl als plaatsNav().
  // De namen beginnen met een kleine letter ("cabaret", "stand-up comedy"), zoals "dec 2026" in de maandtegels
  // (verzoek van de eigenaar, december 2026).
  function genreNav() {
    // Met een hoofdletter (verzoek van de eigenaar 14 december 2026; tot dan "cabaret", "stand-up comedy").
    const groot = (x) => x.charAt(0).toLocaleUpperCase("nl") + x.slice(1);
    return `<nav class="month-nav stad-nav" aria-label="Genres">${[...GENRE_PAGINAS].sort((x, y) => genreLijst(y).length - genreLijst(x).length).map((g) =>
      `<a href="${genrePad(g)}"><b>${esc(groot(GENRE_INFO[g].kop))}</b><span>${plural(genreLijst(g).length, "voorstelling", "voorstellingen")}</span></a>`).join("")}${tryoutLijst.length ? `<a href="/agenda/try-outs/"><b>Try-outs</b><span>${plural(tryoutLijst.length, "voorstelling", "voorstellingen")}</span></a>` : ""}${premiereLijst.length ? `<a href="/agenda/premieres/"><b>Premières</b><span>${plural(premiereLijst.length, "voorstelling", "voorstellingen")}</span></a>` : ""}</nav>`;
  }

  // In de maandenbalk alleen maanden met meer dan MAAND_DREMPEL voorstellingen (verzoek van de eigenaar, november
  // 2026: een maand ver vooruit met één of twee data oogt leeg). De pagina's zelf bestaan wel, ook via vorige/volgende.
  const MAAND_DREMPEL = 5;
  const balkMaanden = maanden.filter((m) => perMaand(m).length > MAAND_DREMPEL);
  function maandNav(huidig) {
    return `<nav class="month-nav" aria-label="Maanden">${maanden.filter((m) => balkMaanden.includes(m) || m === huidig).map((m) =>
      `<a href="/agenda/${maandId(m)}/"${m === huidig ? ' aria-current="page"' : ""}><b>${kortMaand(m)}</b><span>${m.slice(0, 4)}</span></a>`).join("")}</nav>`;
  }

  // ---------- Pagina's ----------

  // Heel lange woorden op affiches en kaarten mogen alleen op een logische plek afbreken
  // ("Oudejaars-conference"), niet midden in het woord.
  const afbreken = (s) => esc(s).replace(/(oudejaars|eindejaars)(conference)/gi, "$1&shy;$2");

  // Lange titels kleiner zetten zodat ze op de affiche passen.
  const titleClass = (titel) => {
    const longestWord = Math.max(...titel.split(/\s+/).map((w) => w.length));
    return longestWord > 13 ? " xlong" : titel.length > 10 ? " long" : "";
  };

  // Uitsnede rond het gezicht (focus in data/promo.json) voor een vlak met verhouding breedte/hoogte.
  // object-position in procenten: 0% legt de rand links/boven, 100% rechts/onder.
  // Het gezicht komt op een derde van de bovenkant (zoals bij een portret), zodat er ook lichaam in
  // beeld is; in de breedte komt het in het midden.
  const GEZICHT_HOOGTE = 0.3;
  const plek = (f, zichtbaar, doel) => zichtbaar >= 1 ? 0.5 : Math.min(1, Math.max(0, (f - doel * zichtbaar) / (1 - zichtbaar)));
  const uitsnede = (foto, verhouding) => {
    if (!foto.focus || !foto.breedte) return "";
    const beeld = foto.breedte / foto.hoogte;
    return ` style="object-position:${Math.round(plek(foto.focus[0], verhouding / beeld, 0.5) * 100)}% ${Math.round(plek(foto.focus[1], beeld / verhouding, GEZICHT_HOOGTE) * 100)}%"`;
  };

  // "Nu in het theater": voorstellingen met een promobeeld (data/promo.json), meeste speeldata eerst,
  // hooguit één per artiest. Bovenin het beeld, daaronder het kleurvlak van de artiest.
  // Met `artiest` (id -> ja/nee) alleen voorstellingen van die artiesten (zoals de mannen of vrouwen).
  // Paginaweergaven per artiest in de laatste 28 dagen (artiestpagina en voorstellingspagina's samen, zoals
  // op /dashboard/). "Nu in het theater" zet de meest bekeken artiesten vooraan; elke build werkt dat bij.
  const ZONDER_DATA_WEERGAVEN = 25;
  const weergavenArtiest = new Map();
  for (const r of ga?.perioden?.[0]?.artiesten || []) {
    const id = String(r.pagePath || "").split("/")[2];
    if (id) weergavenArtiest.set(id, (weergavenArtiest.get(id) || 0) + (Number(r.screenPageViews) || 0));
  }
  const weergaven = (v) => Math.max(0, ...v.artiesten.map((a) => weergavenArtiest.get(a) || 0));

  // zonderTitel: ook voorstellingen zonder eigen pagina (de voorstelling staat zelf als artiest, zoals de Vrouwejaars),
  // met de foto van de artiest en een link naar de artiestpagina.
  // Alleen voorstellingen met minstens NU_MINIMUM komende speeldata (verzoek van de eigenaar, november 2026).
  const NU_MINIMUM = 5;
  function nuInTheater(artiest = () => true, voorstelling = () => true, { zonderTitel = false, minimum = NU_MINIMUM, premiere = false } = {}) {
    const gezien = new Set();
    const fotoVan = (v) => v.foto || (zonderTitel && !voorstellingPad.has(v.id) && !v.titel ? A.get(v.artiesten[0])?.foto : null);
    const lijst = [...V.values()].filter((v) => v.artiesten.length && fotoVan(v)?.bestand && (voorstellingPad.has(v.id) || zonderTitel) && artiest(v.artiesten[0]) && voorstelling(v))
      .map((v) => ({ v, list: up.filter((g) => g.voorstelling === v.id && g.status !== "geannuleerd") }))
      .filter(({ list }) => list.length >= minimum)
      .sort((x, y) => weergaven(y.v) - weergaven(x.v) || y.list.length - x.list.length || x.list[0].datum.localeCompare(y.list[0].datum))
      .filter(({ v }) => !gezien.has(v.artiesten[0]) && gezien.add(v.artiesten[0]))
      .slice(0, 20);
    return afwisselend(lijst, ({ v }) => A.get(v.artiesten[0]).kleur, { schuiven: false })
      .map(({ x: { v, list }, kleur }, i) => {
        const beste = [...(v.recensies || [])].filter((r) => r.sterren).sort((x, y) => y.sterren - x.sterren)[0];
        const aantal = plural(list.length, "speeldatum", "speeldata");
        const eigen = voorstellingPad.has(v.id), foto = fotoVan(v);
        const titel = eigen ? echteTitel(v.id) || v.titel : artistNames(v.id);
        // Bij de premièrerijen: datum en zaal van de (eerste) première op het affiche (verzoek van de eigenaar, 25 december 2026),
        // met daaronder het aantal speeldata zoals in de andere rijen (verzoek van de eigenaar 26 december 2026).
        const pr = premiere ? list.find((g) => g.soort === "première") : null;
        const prZaal = pr ? T.get(pr.theater) : null;
        const prTekst = pr ? `Première ${fmt.dayMonth(pr.datum)}` : "";
        return `<a class="poster poster-foto" href="${eigen ? voorstellingPad.get(v.id) : artiestPad(v.artiesten[0])}" style="${ink(kleur)}">
        <span class="visually-hidden">${esc(titel)}${eigen ? ` van ${esc(artistNames(v.id))}` : ""}, ${aantal}${pr ? `. ${esc(prTekst)} in ${esc(prZaal.naam)}, ${esc(prZaal.plaats)}` : ""}${beste ? `. ${esc(beste.medium)}: ${plural(beste.sterren, "ster", "sterren")}` : ""}</span>
        <span class="poster-beeld" aria-hidden="true">
          <img src="${esc(foto.bestand)}" alt="${esc(foto.alt || "")}"${uitsnede(foto, 1.2)} width="${foto.breedte || 800}" height="${foto.hoogte || 1000}" loading="${i < 4 ? "eager" : "lazy"}" decoding="async">
          ${beste ? `<span class="poster-sterren onder">${"★".repeat(beste.sterren)}<small>${esc(beste.medium)}</small></span>` : ""}
        </span>
        <span class="poster-vlak" aria-hidden="true">
          <span class="poster-info">
          <strong class="ftitel${titleClass(titel)}">${afbreken(titel)}</strong>
          ${eigen ? `<span class="fartiest">${esc(artistNames(v.id))}</span>` : ""}
          ${pr ? `<span class="fpremiere"><b>${esc(prTekst)}</b>${esc(prZaal.naam)}${prZaal.naam.includes(prZaal.plaats) ? "" : `, ${esc(prZaal.plaats)}`}</span>` : ""}
          <span class="tag">${aantal}</span>
          </span>
          <span class="poster-stub"></span>
        </span>
      </a>`;
      }).join("");
  }

  // Theaters met een foto, meeste voorstellingen eerst, als kaartjes met de zaalfoto. De zalen hebben
  // geen eigen kleur: die volgt uit de id, en buren krijgen nooit dezelfde. Maker en licentie van de
  // foto staan op de theaterpagina (waar het kaartje naartoe linkt) en als tooltip op de foto.
  const zaalKleuren = Object.keys(KLEUREN).filter((k) => k !== "zwart");
  const zaalKleur = (t) => t.kleur || zaalKleuren[createHash("sha1").update(t.id).digest()[0] % zaalKleuren.length];
  // Adres per zaal (data/theater-adressen.json, gemaakt door scripts/theateradressen.mjs; verzoek van de eigenaar,
  // november 2026): op de theaterpagina met een Google Maps-kaart en een knop Routebeschrijving, en in de JSON-LD.
  // Een regel met "fout": true is nagelopen en afgekeurd. Schrijfwijze netjes: geen hoofdletters, huisnummer achteraan,
  // de postcode zonder plaats en de plaats zoals op de site als het dezelfde is.
  const ADRESSEN = (() => {
    try { return JSON.parse(readFileSync(new globalThis.URL("../data/theater-adressen.json", import.meta.url), "utf8")); } catch { return {}; }
  })();
  const netjes = (x) => (x === x.toUpperCase() && /[A-Z]{3}/.test(x) ? x.toLowerCase().replace(/(^|[\s\-'’(])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()) : x);
  function adresVan(t) {
    const a = ADRESSEN[t.id];
    if (!a || a.fout || !a.straat || /postbus/i.test(a.straat)) return null;
    // OpenStreetMap geeft soms twee huisnummers ("72,74", "13;15") of de straatnaam dubbel: alleen het eerste nummer.
    let straat = netjes(a.straat.replace(/\s+0$/, "").replace(/(\d+[a-zA-Z]?)[;,][\w\-,;]*$/, "$1").replace(/^(\S+) \1\b/, "$1").trim());
    const m = straat.match(/^(\d+[a-zA-Z]?)\s+(.+)$/);
    if (m) straat = `${m[2]} ${m[1]}`;
    const pc = t.land === "NL" ? (String(a.postcode).toUpperCase().match(/\d{4}\s?[A-Z]{2}/)?.[0] || "").replace(/^(\d{4})([A-Z]{2})$/, "$1 $2") : (String(a.postcode).match(/\d{4}/)?.[0] || "");
    const kaalP = (x) => String(x).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z]/g, "");
    let plaats = netjes(String(a.plaats || t.plaats).split(",")[0].trim());
    if (!plaats || kaalP(plaats).includes(kaalP(t.plaats)) || kaalP(t.plaats).includes(kaalP(plaats))) plaats = t.plaats;
    return { straat, postcode: pc, plaats, bron: a.bron };
  }
  // Korte bio per zaal (data/theater-bios.json, gemaakt door scripts/theaterbios.mjs en theaterbios-verwerk.mjs): de eigen
  // omschrijving van de zaal van haar homepage, in de kop van de theaterpagina (verzoek van de eigenaar, november 2026).
  const THEATER_SOCIALS = (() => {
    try { return JSON.parse(readFileSync(new globalThis.URL("../data/theater-socials.json", import.meta.url), "utf8")); } catch { return {}; }
  })();
  // Website en sociale media van artiesten (data/artiest-links.json, scripts/artiestlinks.mjs), in de kop van de
  // artiestpagina en in sameAs (verzoek van de eigenaar, november 2026).
  const ARTIEST_LINKS = (() => {
    try { const d = JSON.parse(readFileSync(new globalThis.URL("../data/artiest-links.json", import.meta.url), "utf8")); return Object.fromEntries(Object.entries(d).filter(([, v]) => !v.fout)); } catch { return {}; }
  })();
  // Affiliate van bol (data/bol.json, partnernummer BOL_PARTNER): een eigen advertentiekaart (optie B, verzoek van de
  // eigenaar december 2026) op de artiestpagina en de voorstellingspagina, een gewone partnerlink met rel="sponsored",
  // geen script van bol (dus geen extra cookies). Zonder zichtbaar label (de uitleg staat op /privacy/); de hele
  // kaart is de link (het ::after-vlak van de knop). Een product zonder `voorstelling` staat ook op alle
  // voorstellingspagina's van die artiest. Een boek van iemand anders (`auteur`) kan met `artiesten` op meer
  // artiestpagina's staan (Al het blauw van de hemel van Mélissa Da Costa bij Buddy Vedder en Shelley Bos).
  const BOL = (() => {
    try { return JSON.parse(readFileSync(new globalThis.URL("../data/bol.json", import.meta.url), "utf8")); } catch { return []; }
  })();
  const BOL_PARTNER = "1568337";
  // Per soort product de zin onder de titel en de tekst op de knop.
  const BOL_SOORT = { boek: ["Het boek", "Koop het boek"], dvd: ["De dvd", "Koop de dvd"], lp: ["De lp", "Koop de lp"], cd: ["De cd", "Koop de cd"] };
  // Op de homepage staat onder de titel de ondertitel (zonder punt) in plaats van "Het boek van …" (verzoek van de
  // eigenaar, december 2026). Op de homepage (`thuis`: "home" in het kleurvlak naast de cijfers op de computer, "home-mob" onder Nu in het theater
  // op de telefoon) de producten met `homepage: true`, compact en met de titel niet als kop (verzoek van de eigenaar,
  // december 2026, optie A).
  // Op /alle-cabaretiers/ (`wand: "alleCabaretiers"`) het eerste product met `alleCabaretiers: true`, op /alle-cabaretiers/vrouwen/
  // (`wand: "vrouwen"`) het eerste met `vrouwen: true`, als tegel van twee breed in de
  // affichewand, met de ondertitel in plaats van "Het boek van …" (verzoek van de eigenaar, december 2026, optie D).
  // Klikken per product (subid in de partnerlink; oude links zonder subid tellen niet).
  const bolKlikken = new Map();
  for (const r of ga?.perioden?.[0]?.bol || []) {
    const id = /[?&]subid=([^&]+)/.exec(r.linkUrl || "")?.[1];
    if (id) bolKlikken.set(decodeURIComponent(id), (bolKlikken.get(decodeURIComponent(id)) || 0) + (Number(r.eventCount) || 0));
  }
  const bolUrl = (b) => `https://partner.bol.com/click/click?p=2&t=url&s=${b.partner || BOL_PARTNER}&f=TXL&subid=${encodeURIComponent(b.productId)}&url=${encodeURIComponent(b.url || `https://www.bol.com/nl/nl/p/-/${b.productId}/`)}&name=${encodeURIComponent(b.linkNaam || b.titel).replace(/'/g, "%27")}`;
  // "Lachend lezen" op de homepage (december 2026, verzoek van de eigenaar, optie A "boekenplank", ontwerpen op de tak
  // voorstel-lachend-lezen): alle boeken uit data/bol.json (geen platen, verzoek van de eigenaar) in één rij om opzij te vegen, de omslagen op een zwarte
  // plank, titel, schrijver en "bol.com ›" eronder. Elke omslag is een partnerlink (data-bol voor de klikmeting).
  // De rij staat twee keer in de HTML (verzoek van de eigenaar, 9 december 2026): `plek` "boven" alleen op de telefoon
  // (tot 900 px) onder "Nu in het theater", in plaats van de losse advertentie van het kleurvlak; "onder" alleen op de
  // computer, onder de rij Theaters. CSS toont er één.
  // Volgorde (verzoek van de eigenaar, 9 december 2026): de meeste klikken in de laatste 28 dagen eerst (uitgaande
  // klikken uit data/ga-dashboard.json, product via subid in de link); bij gelijke stand de volgorde van data/bol.json.
  function lachendLezen(plek) {
    const items = [...new Map(BOL.filter((b) => !["lp", "cd"].includes(b.soort)).map((b) => [b.productId, b])).values()]
      .map((b, i) => [b, bolKlikken.get(b.productId) || 0, i]).sort((x, y) => (y[0].vooraan ? 1 : 0) - (x[0].vooraan ? 1 : 0) || y[1] - x[1] || x[2] - y[2]).map(([b]) => b);
    if (!items.length) return "";
    const boek = (b) => {
      const wie = b.auteur || (b.artiest && A.get(b.artiest)?.naam) || "";
      const hoes = ["lp", "cd"].includes(b.soort);
      return `<a class="lees-boek" href="${esc(bolUrl(b))}" target="_blank" rel="sponsored noopener" data-bol="${esc(b.productId)}"><span class="lees-omslag${hoes ? " vierkant" : ""}"><img src="${esc(b.afbeelding)}" alt="${esc(`${hoes ? "Hoes" : "Omslag"} van ${b.titel}${wie ? ` van ${wie}` : ""}`)}" width="${b.breedte || 400}" height="${b.hoogte || 618}" loading="lazy" decoding="async"></span><span class="lees-titel">${esc(b.titel)}</span>${wie ? `<span class="lees-wie">${esc(wie)}</span>` : ""}<span class="lees-bol">bol.com ›</span><span class="visually-hidden"> (advertentie, opent bol.com in een nieuw tabblad)</span></a>`;
    };
    // `plek` "wand": als rij van de hele breedte in de affichewand van /alle-cabaretiers/ (voorstel december 2026).
    const kop = plek === "wand" ? "h3" : "h2";
    const blok = `<section class="wall lees-blok lees-${plek} kleine-kop" aria-labelledby="lees-title-${plek}">
  <div class="wrap wall-head"><${kop} id="lees-title-${plek}">De boekenplank</${kop}></div>
  ${strip(`strip-lezen-${plek}`, "Boeken van cabaretiers bij bol.com (advertenties)", items.map(boek).join(""))}
</section>`;
    return plek === "wand" ? `<li class="az-plank-li">${blok}</li>` : blok;
  }
  // Podcasts van artiesten (voorstel december 2026, verzoek van de eigenaar, tak voorstel-podcasts): data/podcasts.json
  // (met de hand nagelopen: alleen podcasts die de artiest zelf maakt of vast presenteert) en de nieuwste aflevering
  // uit de RSS-feed in data/podcast-afleveringen.json (scripts/podcasts.mjs). Geen hoezen (auteursrecht): een vlak in de
  // kleur van de (eerste) artiest met een microfoon. Afspelen pas na een klik (agenda.js), rechtstreeks van de podcast.
  const PODCASTS = (() => {
    try {
      const lijst = JSON.parse(readFileSync(new globalThis.URL("../data/podcasts.json", import.meta.url), "utf8"));
      let afl = {};
      try { afl = JSON.parse(readFileSync(new globalThis.URL("../data/podcast-afleveringen.json", import.meta.url), "utf8")); } catch {}
      // Met alleen `makers` (niemand staat in de agenda: De Stijn, Tobi en Jeppe Show, 29 december 2026, verzoek van de
      // eigenaar) staat de kaart op /podcasts/ zelf.
      // Een podcast hoort bij artiesten of (`festivals`) bij een festival: Achter het lied van het AKF (december 2026).
      return lijst.filter((p) => !p.fout && (p.artiesten.some((x) => A.has(x)) || (p.festivals || []).some((x) => F.has(x)) || (!p.artiesten.length && !p.festivals && p.makers?.length)))
        .map((p) => ({ ...p, artiesten: p.artiesten.filter((x) => A.has(x)), festivals: (p.festivals || []).filter((x) => F.has(x)), laatste: afl[p.id] }));
    } catch { return []; }
  })();
  // Alle afleveringen per podcast (scripts/podcasts.mjs, data/podcast-archief.json; voorstel december 2026, verzoek van de
  // eigenaar): de nieuwste staan in de pagina, de rest laadt agenda.js uit /podcasts/<id>.js (build.mjs).
  const POD_ARCHIEF = (() => { try { return JSON.parse(readFileSync(new globalThis.URL("../data/podcast-archief.json", import.meta.url), "utf8")); } catch { return {}; } })();
  const POD_IN_PAGINA = 10;
  const podArchiefVersie = (id) => createHash("sha1").update(JSON.stringify(POD_ARCHIEF[id] || [])).digest("hex").slice(0, 10);
  const podDatum = (d) => new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(d + "T12:00:00Z"));
  function podAfleveringen(p) {
    // De nieuwste staat al bovenaan de kaart, dus de lijst begint bij de tweede.
    const lijst = (POD_ARCHIEF[p.id] || []).slice(1);
    if (!lijst.length) return "";
    const rij = (x) => `<li class="pod-ep">${x.a ? `<button type="button" class="pod-ep-speel" data-audio="${esc(x.a)}" data-podcast="${esc(p.id)}" aria-label="Luister: ${esc(x.t)}" hidden>${ICON_SPEEL}</button>` : `<span class="pod-ep-speel leeg" aria-hidden="true"></span>`}<span class="pod-ep-t"><span class="pod-ep-titel">${esc(x.t)}</span><span class="pod-ep-meta"><time datetime="${x.d}">${esc(podDatum(x.d))}</time>${x.s >= 60 ? ` · ${podMinuten(x.s)}` : ""}</span></span></li>`;
    const rest = lijst.length - POD_IN_PAGINA;
    return `<div class="pod-archief" data-archief="/podcasts/${esc(p.id)}.js?v=${podArchiefVersie(p.id)}" data-totaal="${lijst.length}" data-podcast="${esc(p.id)}">
          <h4 class="pod-archief-kop">Eerdere afleveringen <span>(${lijst.length.toLocaleString("nl-NL")})</span></h4>
          ${lijst.length > 20 ? `<label class="pod-zoek" hidden><span class="visually-hidden">Zoek in de afleveringen van ${esc(p.naam)}</span><input type="search" placeholder="Zoek in ${lijst.length.toLocaleString("nl-NL")} afleveringen" autocomplete="off"></label>` : ""}
          <ol class="pod-eps">${lijst.slice(0, POD_IN_PAGINA).map(rij).join("")}</ol>
          <p class="pod-geen" hidden>Geen afleveringen gevonden.</p>
          ${rest > 0 ? `<p class="laad-meer pod-meer-p" hidden><button type="button" class="btn pod-meer">Toon meer afleveringen (${Math.min(POD_IN_PAGINA, rest)} van ${rest})</button></p>` : ""}
        </div>`;
  }
  const ICON_MIC = '<svg class="ic-mic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3.5M8.5 21.5h7"/></svg>';
  const ICON_SPEEL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" fill="currentColor"/></svg>';
  const podMinuten = (s) => (s >= 60 ? `${Math.round(s / 60)} min` : "");
  // Een hoes alleen met toestemming (`hoes` in data/podcasts.json: bestand in public/fotos/podcasts/, `van`, `toestemming`;
  // voorstel december 2026, verzoek van de eigenaar: de hoes van Nieuwe Maatjes); anders het gekleurde vlak.
  const podKleur = (p) => (p.artiesten.length ? A.get(p.artiesten[0]).kleur : p.festivals.length ? festivalKleur(F.get(p.festivals[0])) : "roze");
  const podPad = (p) => (p.artiesten.length ? artiestPad(p.artiesten[0]) : p.festivals.length ? `/festivals/${p.festivals[0]}/` : "/podcasts/");
  // Een podcast van makers zonder eigen pagina (podLos) linkt naar /podcasts/#podcast-<id>: agenda.js kiest hem dan in de
  // speler bovenaan; zonder JavaScript is het de tegel zelf.
  const podLos = (p) => !p.artiesten.length && !p.festivals.length;
  const podLink = (p) => `${podPad(p)}#podcast${podLos(p) ? "-" + p.id : ""}`;
  // De makers bij een tegel: artiesten, dan `makers` (namen zonder artiestpagina, zoals Tex de Wit en Anna Gimbrère bij Zo,
  // Opgelost), dan het festival. Een naam die al in een andere naam staat (Alex Agnew in "Alex Agnew en Andries Beckers") valt weg.
  const podNamen = (p) => { const n = [...p.artiesten.map((x) => A.get(x).naam), ...(p.makers || []), ...p.festivals.map((x) => F.get(x).naam)]; return n.filter((x) => !n.some((m) => m !== x && m.includes(x))); };
  const podVlak = (p, klein, kleur) => p.hoes
    ? `<span class="pod-vlak pod-hoes${klein ? " klein" : ""}"><img src="/fotos/podcasts/${esc(p.hoes.bestand)}" alt="Hoes van de podcast ${esc(p.naam)}" width="${p.hoes.breedte}" height="${p.hoes.hoogte}" loading="lazy" decoding="async"></span>`
    : `<span class="pod-vlak${klein ? " klein" : ""}" style="${ink(kleur || podKleur(p))}" aria-hidden="true">${ICON_MIC}<span class="pod-vlak-naam">${esc(p.naam)}</span></span>`;
  // Op de artiestpagina: per podcast een kaart onder de speellijst.
  // In de kop van de artiestpagina, onder de voorstellingen en "Samen met …": een kaartje dat naar #podcast scrolt
  // (optie C, verzoek van de eigenaar 15 december 2026).
  // `a` is een artiest of een festival (`{ festival: true }`).
  const podcastsVan = (a) => PODCASTS.filter((p) => (a.festival ? p.festivals : p.artiesten).includes(a.id));
  // Podcasts in de gestructureerde gegevens (verzoek van de eigenaar, december 2026): de reeks met de makers en de feed.
  const podcastLd = (p) => ({
    "@type": "PodcastSeries", "@id": URL(podPad(p) + "#podcast-" + p.id), name: p.naam, description: p.omschrijving,
    url: p.website || p.apple || p.spotify || URL(podPad(p)), inLanguage: p.taal || "nl",
    ...(p.feed ? { webFeed: p.feed } : {}),
    ...(() => { const same = [p.apple, p.spotify, p.website].filter(Boolean); return same.length ? { sameAs: same } : {}; })(),
    ...(p.hoes ? { image: URL(`/fotos/podcasts/${p.hoes.bestand}`) } : {}),
    ...(p.artiesten.length || podLos(p) ? { actor: [...p.artiesten.map((x) => ({ "@id": artiestLd(x)["@id"] })), ...(p.makers || []).map((naam) => ({ "@type": "Person", name: naam }))] } : { publisher: { "@id": URL(`/festivals/${p.festivals[0]}/#festival`) } }),
  });
  // "nieuw 23 december"; een aflevering van langer dan een half jaar geleden is niet meer nieuw en krijgt maand en jaar
  // ("laatste december 2025", Voor de Show in Toomler).
  // Een gestopte podcast (`gestopt` in data/podcasts.json) heeft geen nieuwe aflevering, maar een laatste.
  const podWanneer = (d, tussen, hoofdletter, gestopt) => {
    const oud = gestopt || d < plusDagen(db.today, -180);
    const woord = oud ? "laatste" : "nieuw";
    return `${hoofdletter ? woord[0].toUpperCase() + woord.slice(1) : woord}${tussen}${esc(oud ? podDatum(d).replace(/^\d+ /, "") : fmt.dayMonth(d))}`;
  };
  function podcastKnop(a) {
    const lijst = podcastsVan(a);
    if (!lijst.length) return "";
    const nieuwste = lijst.map((p) => p.laatste?.datum).filter(Boolean).sort().pop();
    const gestopt = lijst.every((p) => p.gestopt);
    const label = (lijst.length > 1 ? "Podcasts" : "Podcast") + (nieuwste ? ` · ${podWanneer(nieuwste, " ", false, gestopt)}` : "");
    const naam = lijst.length > 1 ? opsomming(lijst.map((p) => `<span class="pk-n">${esc(p.naam)}</span>`)) : esc(lijst[0].naam);
    return `<a class="pod-knop" href="#podcast"><span class="pod-knop-rond">${ICON_MIC}</span><span class="pod-knop-t"><small>${label}</small><b>${naam}</b></span><svg class="pod-knop-pijl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg></a>`;
  }
  // De kaart van een podcast op de pagina van artiest of festival `a`.
  const podKaart = (p, a) => {
    // Een duo met deze artiest erin (Alex Agnew en Andries Beckers) noemen we niet nog eens.
    const anderen = p.artiesten.filter((x) => x !== a.id && !A.get(x).naam.includes(a.naam) && !a.naam.includes(A.get(x).naam));
    const met = [...anderen.map((x) => `<a href="${artiestPad(x)}">${esc(A.get(x).naam)}</a>`), ...(p.makers || []).map(esc)];
    const l = p.laatste;
    const knoppen = [
      p.apple ? `<a class="pod-link" href="${esc(p.apple)}" rel="noopener" target="_blank">Apple Podcasts</a>` : "",
      p.spotify ? `<a class="pod-link" href="${esc(p.spotify)}" rel="noopener" target="_blank">Spotify</a>` : "",
      p.website ? `<a class="pod-link" href="${esc(metUtm(p.website))}" rel="noopener" target="_blank">Website</a>` : "",
    ].join("");
    return `<article class="pod-kaart">
      ${podVlak(p)}
      <div class="pod-tekst">
        <h3 class="pod-titel">${esc(p.naam)}</h3>
        <p class="pod-wie">Podcast van ${a.festival ? "het " : ""}${esc(a.naam)}${met.length ? ` met ${opsomming(met)}` : ""}${p.taal === "en" ? " (Engelstalig)" : ""}</p>
        <p class="pod-zin">${esc(p.omschrijving)}</p>
        ${l ? `<div class="pod-nieuw"><p class="pod-label">${p.gestopt ? "Laatste" : "Nieuwste"} aflevering · <time datetime="${l.datum}">${esc(fmt.full(l.datum))}</time></p>
        <p class="pod-afl">${esc(l.titel)}</p>
        ${l.audio ? `<button type="button" class="pod-speel" data-audio="${esc(l.audio)}" data-podcast="${esc(p.id)}" hidden>${ICON_SPEEL}<span>Luister</span>${l.duur ? `<span class="pod-duur">${podMinuten(l.duur)}</span>` : ""}</button>` : ""}</div>` : ""}
        <div class="pod-links">${knoppen}</div>
      </div>
      ${podAfleveringen(p)}
    </article>`;
  };
  function podcastBlok(a) {
    const lijst = podcastsVan(a);
    if (!lijst.length) return "";
    return `<section class="pod-blok" id="podcast" aria-labelledby="podcast-titel">
      <h2 class="sub-head" id="podcast-titel">${lijst.length > 1 ? "Podcasts" : "Podcast"}</h2>
      ${lijst.map((p) => podKaart(p, a)).join("")}
    </section>`;
  }
  // Op de homepage: de rij "Podcasts" (tot 15 december 2026 "Luisteren"), Nederlandstalige podcasts met de nieuwste aflevering eerst; elke tegel gaat
  // naar de podcast op de artiestpagina.
  function podcastRij() {
    const lijst = PODCASTS.filter((p) => p.taal !== "en" && p.laatste).sort((x, y) => y.laatste.datum.localeCompare(x.laatste.datum));
    if (lijst.length < 3) return "";
    const tegel = ({ x: p, kleur }) => `<a class="pod-tegel" href="${podLink(p)}">
      ${podVlak(p, true, kleur)}
      <span class="pod-tegel-wie">${esc(opsomming(podNamen(p)))}</span>
      <span class="pod-tegel-nieuw">${podWanneer(p.laatste.datum, " · ", true, p.gestopt)}</span>
      <span class="pod-tegel-afl">${esc(p.laatste.titel)}</span>
    </a>`;
    return `<section class="wall pod-rij kleine-kop" aria-labelledby="pod-rij-titel">
  <div class="wrap wall-head"><h2 id="pod-rij-titel">Podcasts</h2><p><a href="/podcasts/" aria-label="Alle podcasts">Alle podcasts</a></p></div>
  ${strip("strip-podcasts", "Podcasts van cabaretiers", afwisselend(lijst, podKleur, { schuiven: false }).map(tegel).join(""))}
</section>`;
  }
  // Voorstellingen om te streamen, voor /streamen/ en de rij op de homepage.
  function streamItems() {
    const kleuren = Object.keys(KLEUREN).filter((k) => k !== "zwart");
    return STREAMEN.map((s) => {
      const a = s.artiest && A.get(s.artiest);
      // Alleen een beeld van de voorstelling zelf (verzoek van de eigenaar, 26 december 2026): `foto` in
      // data/streamen.json, anders het beeld van dezelfde voorstelling in de agenda, nooit een los portret van de artiest.
      const zelfde = a && [...db.voorstellingen.values()].find((v) => v.foto?.bestand && v.artiesten?.includes(s.artiest) && slugVan(v.titel || "") === slugVan(s.titel));
      return { ...s, foto: s.foto || zelfde?.foto, a: a || { naam: s.naam, kleur: kleuren[createHash("sha1").update(s.naam).digest()[0] % kleuren.length] }, metPagina: Boolean(a) };
    }).sort((x, y) => x.naam.localeCompare(y.naam, "nl") || x.titel.localeCompare(y.titel, "nl"));
  }
  const STREAM_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z"/></svg>';
  const youtubeId = (s) => (s.platform === "YouTube" && new globalThis.URL(s.url).searchParams.get("v")) || "";
  // `oudejaars` is het jaar van een oudejaarsconference, `plus` is alleen te zien met NPO Plus.
  const metOudejaar = (s) => (s.oudejaars && !s.titel.includes(s.oudejaars) ? `${s.titel} (${s.oudejaars})` : s.titel);
  // Hiermee opent agenda.js een voorstelling op YouTube in een venster op de pagina.
  const youtube = (s) => (youtubeId(s) ? ` data-youtube="${esc(youtubeId(s))}" data-titel="${esc(`${metOudejaar(s)} – ${s.naam}`)}"` : "");
  const streamBeeld = (s, extra = "", lui = true) => {
    // `focus` in data/streamen.json gaat voor: de uitsnede van een affiche (4:5) past niet altijd liggend.
    const f = s.foto && (s.focus ? { ...s.foto, focus: s.focus } : s.foto);
    // YouTube: de thumbnail van de video zelf, door de browser van de bezoeker bij YouTube geladen; eronder ligt de
    // titelkaart, voor als het beeld er niet (meer) is.
    const yt = !f?.bestand && youtubeId(s);
    if (yt) return `<span class="stream-beeld yt" style="${ink(s.a.kleur)}" aria-hidden="true"><span class="stream-kaart">${esc(s.titel)}</span><img src="https://i.ytimg.com/vi/${esc(yt)}/hqdefault.jpg" alt=""${lui ? ' loading="lazy"' : ""} decoding="async" referrerpolicy="no-referrer" width="480" height="360">${extra}</span>`;
    return `<span class="stream-beeld${f?.bestand ? "" : " leeg"}" style="${ink(s.a.kleur)}" aria-hidden="true">${f?.bestand
      ? `<img src="${esc(f.bestand)}" alt=""${uitsnede(f, 16 / 9)}${lui ? ' loading="lazy"' : ""} decoding="async" width="${f.breedte || 800}" height="${f.hoogte || 1000}">`
      : `<span class="stream-kaart">${esc(s.titel)}</span>`}${extra}</span>`;
  };
  const bekeken = (s) => (s.comedians ? Math.max(0, ...s.comedians.filter((c) => A.has(c.artiest)).map((c) => weergaven({ artiesten: [c.artiest] }))) : s.metPagina ? weergaven({ artiesten: [s.artiest] }) : 0);
  // Voor de zoekbalk en filters (agenda.js): `jaar` in data/streamen.json (een getal of een lijst, met bron in `jaarBron`),
  // bij een oudejaarsconference het jaar in `oudejaars`; zonder jaar valt een voorstelling weg als je op jaar filtert.
  const jarenVan = (s) => [s.oudejaars || s.jaar || []].flat();
  // Het jaar staat voor de naam en bepaalt de volgorde: nieuwste eerst, zonder jaar achteraan (verzoek van de eigenaar,
  // 27 december 2026); binnen een jaar de meest bekeken artiesten eerst, net als in de affichewanden (`bekeken()`).
  const nieuwste = (s) => Math.max(0, ...jarenVan(s));
  const streamVolgorde = (x, y) => nieuwste(y) - nieuwste(x) || bekeken(y) - bekeken(x);
  const jaarTekst = (s) => (jarenVan(s).length ? `<span class="stream-jaartal">${jarenVan(s).join("-")} ·</span> ` : "");
  // Op de artiestpagina, direct onder de speellijst (27 december 2026, verzoek van de eigenaar): alle voorstellingen van
  // de artiest die je kunt streamen, ook de oudejaarsconferences en voorstellingen met anderen samen (De Ramadan
  // Conference), nieuwste eerst. De eerste acht zijn zichtbaar, de rest staat achter "Toon alle … shows".
  const STREAM_OP_ARTIEST = 8;
  function streamBlok(a) {
    const namen = new Set([a.naam, ...(a.ookBekendAls || [])].map(slugVan));
    const lijst = streamItems()
      .filter((s) => s.artiest === a.id || (a.ookIn || []).includes(s.artiest) || s.naam.split(/, | en /).some((x) => namen.has(slugVan(x))))
      .sort(streamVolgorde);
    if (!lijst.length) return "";
    const tegel = (s) => {
      const dienst = s.plus ? "NPO Plus" : esc(s.platform);
      const onder = [jarenVan(s).join("-"), s.naam === a.naam ? "" : esc(s.naam)].filter(Boolean).join(" · ");
      return `<li><a class="stream-tegel" href="${esc(s.url)}" target="_blank" rel="noopener"${youtube(s)}>
          ${streamBeeld(s, `<span class="stream-play">${STREAM_PLAY}</span><span class="stream-dienst">${dienst} ↗</span>`)}
          <span class="stream-titel">${esc(s.titel)}</span>
          ${onder ? `<span class="stream-naam">${onder}</span>` : ""}<span class="visually-hidden">, kijk op ${dienst}${youtubeId(s) ? "" : " (opent in een nieuw tabblad)"}</span>
        </a></li>`;
    };
    const raster = (x) => `<ul class="stream-raster">${x.map(tegel).join("")}</ul>`;
    const rest = lijst.slice(STREAM_OP_ARTIEST);
    return `<section class="stream-thuis stream-artiest" id="streamen" aria-labelledby="streamen-titel">
        <div class="stream-artiest-kop"><h2 class="sub-head" id="streamen-titel">${lijst.length > 1 ? "Shows" : "Show"} van ${esc(a.naam)} streamen</h2><p><a href="/streamen/">Alle shows om te streamen</a></p></div>
        ${raster(lijst.slice(0, STREAM_OP_ARTIEST))}
        ${rest.length ? `<details class="bio-meer stream-meer"><summary>Toon alle ${lijst.length} shows</summary>${raster(rest)}</details>` : ""}
      </section>`;
  }
  // Een tegel in een rij om opzij te vegen (homepage en de oudejaarspagina); YouTube speelt op de pagina zelf af.
  const streamRijTegel = (s) => {
    const dienst = s.plus ? "NPO Plus" : esc(s.platform);
    return `<a class="pod-tegel stream-tegel" href="${esc(s.url)}" target="_blank" rel="noopener"${youtube(s)}>
      ${streamBeeld(s, `<span class="stream-play">${STREAM_PLAY}</span><span class="stream-dienst">${dienst} ↗</span>`)}
      <span class="stream-titel">${esc(s.titel)}</span>
      <span class="stream-naam">${jaarTekst(s)}${esc(s.naam)}</span><span class="visually-hidden">, kijk op ${dienst}${youtubeId(s) ? "" : " (opent in een nieuw tabblad)"}</span>
    </a>`;
  };
  // Op /agenda/oudejaarsconference/, onder de boekadvertentie en boven de voorstellingen (27 december 2026, verzoek van de
  // eigenaar): alle oudejaarsconferences uit data/streamen.json, nieuwste jaar eerst.
  function oudejaarsTerugkijken() {
    const lijst = streamItems().filter((s) => s.oudejaars).sort(streamVolgorde);
    if (lijst.length < 3) return "";
    return `<section class="stream-thuis stream-terugkijken" aria-labelledby="terugkijken-titel">
        <div class="stream-artiest-kop"><h2 class="sub-head" id="terugkijken-titel">Oudejaarsconferences terugkijken</h2><p><a href="/streamen/">Meer shows streamen</a></p></div>
        ${strip("strip-terugkijken", "Oudejaarsconferences om terug te kijken", lijst.map(streamRijTegel).join(""))}
      </section>`;
  }
  // Op de homepage onder Podcasts: de rij "Shows streamen" (verzoek van de eigenaar 26 december 2026), één voorstelling per
  // artiest (de nieuwste), in de volgorde van /streamen/ (27 december 2026, verzoek van de eigenaar): nieuwste jaar eerst,
  // binnen een jaar de meest bekeken artiesten; oudejaarsconferences staan er niet in, net als standaard op /streamen/.
  function streamRij() {
    const gezien = new Set();
    const gratis = (s) => ["NPO Start", "YouTube"].includes(s.platform) && !s.plus;
    const lijst = streamItems().filter((s) => s.foto?.bestand && !s.oudejaars)
      .sort((x, y) => streamVolgorde(x, y) || gratis(y) - gratis(x))
      .filter((s) => !gezien.has(s.naam) && gezien.add(s.naam))
      .slice(0, 16);
    if (lijst.length < 3) return "";
    return `<section class="wall stream-thuis kleine-kop" aria-labelledby="stream-rij-titel">
  <div class="wrap wall-head"><h2 id="stream-rij-titel">Shows streamen</h2><p><a href="/streamen/">Alle shows</a></p></div>
  ${strip("strip-streamen", "Cabaretvoorstellingen om thuis te streamen", lijst.map(streamRijTegel).join(""))}
</section>`;
  }
  // De speler bovenaan /podcasts/ (29 december 2026, verzoek van de eigenaar): alle afleveringen van alle podcasts
  // in één lijst, nieuwste bovenaan. De eerste twintig staan in de pagina, de rest laadt agenda.js uit /podcasts/alles.js
  // (podAlles(), door build.mjs). Afleveringen zonder geluidsbestand (Nerdland, Cocktails & Comedy) kunnen hier niet spelen en staan er niet in.
  const POD_SPELER_EERST = 20;
  const podAlles = () => PODCASTS.flatMap((p) => (POD_ARCHIEF[p.id] || []).filter((x) => x.a).map((x) => [p.id, x.t, x.d, x.s || 0, x.a]))
    .sort((x, y) => y[2].localeCompare(x[2]));
  function podSpeler() {
    const alles = podAlles();
    if (!alles.length) return "";
    const met = PODCASTS.filter((p) => alles.some((x) => x[0] === p.id)).sort((x, y) => x.naam.localeCompare(y.naam, "nl"));
    const gegevens = Object.fromEntries(met.map((p) => [p.id, { n: p.naam, w: podNamen(p).join() === p.naam ? "" : opsomming(podNamen(p)), l: podLink(p), ...(podLos(p) ? { x: p.apple ? [p.apple, "Apple Podcasts"] : p.spotify ? [p.spotify, "Spotify"] : [metUtm(p.website), "de website"] } : {}), h: p.hoes?.bestand || "", t: p.taal || "nl" }]));
    const versie = createHash("sha1").update(JSON.stringify(alles)).digest("hex").slice(0, 10);
    const json = JSON.stringify({ podcasts: gegevens, eerst: alles.slice(0, POD_SPELER_EERST) }).replace(/</g, "\\u003c");
    const [id, titel, datum, sec] = alles[0], p = met.find((x) => x.id === id);
    // Achter elke keuze het aantal afleveringen (verzoek van de eigenaar, 29 december 2026); agenda.js zet data-n erachter.
    const aantal = (past) => alles.filter((x) => past(gegevens[x[0]], x[0])).length;
    const keuze = (waarde, naam, n) => `<option value="${esc(waarde)}" data-n="${n.toLocaleString("nl-NL")}">${esc(naam)}</option>`;
    const keuzes = keuze("", "Alle podcasts", alles.length)
      + (met.some((x) => x.taal === "en") ? [["nl", "Nederlandstalig"], ["en", "Engelstalig"]].map(([t, naam]) => keuze(t, naam, aantal((g) => g.t === t))).join("") : "")
      + met.map((x) => keuze(x.id, x.naam, aantal((g, id) => id === x.id))).join("");
    const spoel = (n, d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/><text x="12" y="16" text-anchor="middle" fill="currentColor" stroke="none" font-size="8" font-weight="700">${n}</text></svg>`;
    return `<section class="ps" id="podcast-speler" aria-labelledby="ps-kop" data-alles="/podcasts/alles.js?v=${versie}" data-totaal="${alles.length}">
      <h2 class="visually-hidden" id="ps-kop">Luister naar alle podcasts</h2>
      <div class="ps-nu">
        <div class="ps-hoes" id="ps-hoes">${podVlak(p, true)}</div>
        <div class="ps-tekst"><p class="ps-label" id="ps-label">Nieuwste aflevering</p>
          <p class="ps-titel" id="ps-titel">${esc(titel)}</p>
          <p class="ps-wie"><a id="ps-link" href="${podLink(p)}">${esc(p.naam)}</a> <span id="ps-meta">${esc(podDatum(datum))}</span></p></div>
        <div class="ps-bediening">
          <div class="ps-balk"><input type="range" id="ps-balk" min="0" max="${sec || 1}" value="0" step="1" aria-label="Plek in de aflevering" disabled>
            <span id="ps-tijd">0:00</span><span id="ps-duur">${sec ? `${Math.floor(sec / 3600) ? `${Math.floor(sec / 3600)}:${String(Math.floor(sec / 60) % 60).padStart(2, "0")}` : Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}` : ""}</span></div>
          <div class="ps-knoppen">
            <button type="button" id="ps-snelheid" class="ps-snel" aria-label="Snelheid: 1 keer">1×</button>
            <button type="button" id="ps-terug" aria-label="15 seconden terug">${spoel(15, "M4.5 8.5A9 9 0 1 1 3 13M4 3.5v5h5")}</button>
            <button type="button" id="ps-speel" class="ps-speel" aria-label="Luister"><svg class="i-speel" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" fill="currentColor"/></svg><svg class="i-pauze" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4.5h4.5v15H6zM13.5 4.5H18v15h-4.5z" fill="currentColor"/></svg></button>
            <button type="button" id="ps-vooruit" aria-label="30 seconden vooruit">${spoel(30, "M19.5 8.5A9 9 0 1 0 21 13M20 3.5v5h-5")}</button>
            <button type="button" id="ps-volgende" aria-label="Volgende aflevering in de lijst"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v14l10.5-7zM16.5 5H19v14h-2.5z" fill="currentColor"/></svg></button>
          </div>
          <p class="ps-fout" id="ps-fout" role="status" hidden></p>
        </div>
      </div>
      <div class="ps-lijst">
        <div class="ps-filters">
          <div class="field ps-zoek"><label class="visually-hidden" for="ps-q">Zoek een aflevering of podcast</label><input id="ps-q" type="search" autocomplete="off" placeholder="Zoeken"><span class="zoek-icoon">${ICON_ZOEK}</span></div>
          <div class="field ps-kies"><label class="visually-hidden" for="ps-podcast">Podcast</label><select id="ps-podcast">${keuzes}</select></div>
        </div>
        <div class="ps-rol" id="ps-rol"><ol class="ps-eps" id="ps-eps"></ol>
          <p class="ps-geen" id="ps-geen" hidden>Geen afleveringen gevonden.</p>
          <p class="ps-meer-p"><button type="button" class="btn" id="ps-meer">Toon meer afleveringen</button></p></div>
      </div>
      <script type="application/json" id="ps-data">${json}</script>
    </section>`;
  }
  // /podcasts/ (verzoek van de eigenaar 26 december 2026): alle podcasts als raster van tegels, Nederlandstalig en
  // Engelstalig apart, nieuwste aflevering eerst; elke tegel gaat naar de podcast op de artiest- of festivalpagina.
  function podcastsPagina() {
    const volgorde = (x, y) => (y.laatste?.datum || "").localeCompare(x.laatste?.datum || "") || x.naam.localeCompare(y.naam, "nl");
    const nl = PODCASTS.filter((p) => p.taal !== "en").sort(volgorde), en = PODCASTS.filter((p) => p.taal === "en").sort(volgorde);
    const tegel = ({ x: p, kleur }) => `<li><a class="pod-tegel"${podLos(p) ? ` id="podcast-${esc(p.id)}"` : ""} href="${podLink(p)}">
      ${podVlak(p, true, kleur)}
      <span class="pod-tegel-naam">${esc(p.naam)}</span>
      ${podNamen(p).join() === p.naam ? "" : `<span class="pod-tegel-wie">${p.festivals.length && !p.artiesten.length ? "Van het " : "Van "}${esc(opsomming(podNamen(p)))}</span>`}
      <span class="pod-tegel-zin">${esc(p.omschrijving)}</span>
      ${p.laatste ? `<span class="pod-tegel-nieuw">${podWanneer(p.laatste.datum, " · ", true, p.gestopt)}</span>
      <span class="pod-tegel-afl">${esc(p.laatste.titel)}</span>` : `<span class="pod-tegel-nieuw">${p.spotify ? "Op Spotify" : "Podcast"}</span>`}
    </a></li>`;
    const raster = (lijst, naam) => `<ul class="pod-raster"${naam ? ` aria-label="${naam}"` : ""}>${afwisselend(lijst, podKleur, { schuiven: false }).map(tegel).join("")}</ul>`;
    const makers = [...new Set(PODCASTS.flatMap((p) => p.artiesten))];
    const makerLink = (id) => `<a href="${artiestPad(id)}">${esc(A.get(id).naam)}</a>`;
    // Engelstalig: van comedians die hier spelen, of van makers die niet in de agenda staan (Amy Poehler).
    const enHier = en.filter((p) => !podLos(p)), enLos = en.filter(podLos);
    const enNaam = (p) => `<em>${esc(p.naam)}</em> (${esc(opsomming(podNamen(p)))})`;
    const n = PODCASTS.length;
    const tekst = [
      `<p>Veel cabaretiers en comedians maken naast hun voorstellingen ook een podcast. Op deze pagina staan ${n} podcasts die de artiesten zelf maken of vast presenteren, van ${opsomming(makers.slice(0, 8).map(makerLink))}${makers.length > 8 ? " en meer" : ""}. Staat de maker in de agenda, dan vind je de podcast ook op zijn of haar pagina, naast de speellijst met alle voorstellingen.</p>`,
      `<p>Bij elke podcast zie je de nieuwste aflevering. Luister bovenaan meteen naar de nieuwste afleveringen van alle podcasts, klik op een podcast voor meer over de makers, of luister via Apple Podcasts, Spotify of de website van de podcast. De afleveringen worden elke nacht bijgewerkt.</p>`,
      enHier.length ? `<p>Ook Engelstalige comedians die in Nederland en België optreden hebben een podcast, zoals ${opsomming(enHier.map((p) => `<em>${esc(p.naam)}</em>`))}.${enLos.length ? ` Daarnaast ${enLos.length === 1 ? "staat" : "staan"} hier ${opsomming(enLos.map((p) => `<em>${esc(p.naam)}</em>`))}.` : ""}</p>` : "",
    ].filter(Boolean);
    const vragen = [
      ["Welke cabaretiers hebben een podcast?", `Op Cabaretiers.com staan podcasts van ${opsomming(makers.map(makerLink))}. Het gaat om podcasts die de artiesten zelf maken of vast presenteren.`],
      ["Waar kan ik podcasts van cabaretiers luisteren?", "Bovenaan deze pagina en op de pagina van de artiest kun je de nieuwste en eerdere afleveringen meteen afspelen. Je vindt de podcasts ook in Apple Podcasts, Spotify en andere podcastapps."],
      ...(en.length ? [["Zijn er ook Engelstalige comedypodcasts?", `${enHier.length ? `Ja, van comedians die ook in Nederland en België spelen: ${opsomming(enHier.map(enNaam))}.` : "Ja."}${enLos.length ? ` En van comedians die hier niet in de agenda staan: ${opsomming(enLos.map(enNaam))}.` : ""}`]] : []),
      ["Mist er een podcast?", `Maakt een cabaretier of comedian uit de agenda een podcast die hier niet staat? Mail de naam naar <a href="mailto:${SITE.email}">${SITE.email}</a>.`],
    ];
    const body = `<section class="block wrap ruim-boven pod-overzicht" aria-labelledby="t">
      <div class="block-head"><h1 id="t">Podcasts</h1><p>${n} podcasts van cabaretiers en makers, met humor of gewoon een goed gesprek.</p></div>
      ${podSpeler()}
      ${nl.length ? raster(nl, "Nederlandstalige podcasts") : ""}
      ${en.length ? `<h2 class="sub-head festival-kop">Engelstalige podcasts</h2>${raster(en)}` : ""}
      <section class="seo-tekst prose" aria-labelledby="over-titel">
        <h2 id="over-titel">Podcasts van cabaretiers en comedians</h2>
        ${tekst.join("\n        ")}
      </section>
      ${faqHtml(vragen, "Veelgestelde vragen over podcasts")}
    </section>`;
    return layout({ title: "Podcasts van cabaretiers en comedians", description: zinnen(`${n} podcasts van cabaretiers en comedians, zoals ${opsomming(nl.slice(0, 3).map((p) => p.naam))}.`, "Met de nieuwste aflevering, meteen te beluisteren."), path: "/podcasts/", section: "podcasts", body,
      schema: { type: "CollectionPage", kruimels: [["Podcasts", "/podcasts/"]], hoofd: lijstLd(PODCASTS.map((p) => [p.naam, podLink(p)])), extra: [...PODCASTS.map(podcastLd), faqLd(vragen, "/podcasts/")] } });
  }
  // Cabaret om te streamen (/streamen/, 26 december 2026, verzoek van de eigenaar): data/streamen.json, met de hand
  // gekozen voorstellingen op streamingdiensten (Videoland en NPO Start). scripts/streamen.mjs kijkt elke nacht of de
  // pagina nog bestaat en zet anders `weg`.
  const STREAMEN = (() => {
    try { return JSON.parse(readFileSync(new globalThis.URL("../data/streamen.json", import.meta.url), "utf8")).filter((s) => !s.weg && !s.fout); } catch { return []; }
  })();
  // Series met seizoenen (30 december 2026, verzoek van de eigenaar): data/streamseries.json, elke nacht bijgewerkt door
  // scripts/streamseries.mjs. Een serie is op /streamen/ één tegel, hoeveel afleveringen er ook zijn; een klik opent een
  // venster met de afleveringen per seizoen (`serieVenster()`, agenda.js). Ze tellen niet mee als voorstelling.
  const SERIES = (() => {
    try { return JSON.parse(readFileSync(new globalThis.URL("../data/streamseries.json", import.meta.url), "utf8")).filter((s) => !s.weg && !s.fout && s.seizoenen?.length); } catch { return []; }
  })().map((s) => ({ ...s, serie: true, naam: s.makers, a: { kleur: s.kleur || "paars" }, afleveringen: s.seizoenen.flatMap((z) => z.afleveringen),
    jaar: [...new Set(s.seizoenen.flatMap((z) => z.afleveringen.map((x) => Number(x.datum?.slice(0, 4)))).filter(Boolean))].sort((x, y) => x - y) }));
  const serieJaren = (s) => [...new Set([s.jaar[0], s.jaar.at(-1)].filter(Boolean))].join("-");
  const serieAantal = (s) => `${s.seizoenen.length > 1 ? `${s.seizoenen.length} seizoenen, ` : ""}${plural(s.afleveringen.length, "aflevering", "afleveringen")}`;
  const seizoenNaam = (z) => (z.nummer ? `Seizoen ${z.nummer}` : "Afleveringen");
  function serieVenster(s) {
    const id = `serie-${s.id}`;
    const aflevering = (x) => `<li><a class="serie-afl" href="${esc(x.url)}" target="_blank" rel="noopener">
            <span class="serie-afl-beeld" aria-hidden="true">${x.beeld ? `<img src="${esc(x.beeld)}" alt="" loading="lazy" decoding="async" width="600" height="338">` : ""}<span class="stream-play">${STREAM_PLAY}</span></span>
            <span class="serie-afl-tekst"><b>${x.nummer ? `Aflevering ${x.nummer}` : esc(x.titel || s.titel)}</b>${x.nummer && x.titel ? `<span>${esc(x.titel)}</span>` : ""}<span>${[x.datum && (x.datum.length === 4 ? x.datum : podDatum(x.datum)), x.minuten && `${x.minuten} min`, x.plus && "NPO Plus"].filter(Boolean).join(" · ")}</span></span><span class="visually-hidden"> (opent ${esc(s.platform)} in een nieuw tabblad)</span>
          </a></li>`;
    const alleGratis = GRATIS.includes(s.platform) && s.afleveringen.every((x) => !x.plus);
    return `<dialog class="serie-venster" id="${id}" aria-labelledby="${id}-titel">
        <button type="button" class="serie-dicht" aria-label="Sluiten"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        ${s.foto?.bestand ? `<img class="serie-kop" src="${esc(s.foto.bestand)}" alt="" loading="lazy" decoding="async" width="${s.foto.breedte || 1500}" height="${s.foto.hoogte || 643}">` : ""}
        <div class="serie-binnen">
          <h2 id="${id}-titel" tabindex="-1">${esc(s.titel)}</h2>
          <p class="serie-feiten">${serieJaren(s)} · ${serieAantal(s)} · ${alleGratis ? "gratis " : ""}op ${esc(s.platform)}</p>
          <p>${esc(s.omschrijving)}</p>
          ${s.comedians?.length ? `<p class="serie-met">Met ${opsomming(s.comedians.map((c) => (A.has(c.artiest) ? `<a href="${artiestPad(c.artiest)}">${esc(c.naam)}</a>` : esc(c.naam))))}.</p>` : ""}
          ${s.seizoenen.length > 1 ? `<div class="serie-seizoenen" role="group" aria-label="Seizoen">${s.seizoenen.map((z, i) => `<button type="button" aria-pressed="${!i}" data-seizoen="${i}">${seizoenNaam(z)}</button>`).join("")}</div>` : ""}
          ${s.seizoenen.map((z, i) => `<section class="serie-seizoen"${i ? " hidden" : ""} aria-label="${seizoenNaam(z)}">
          <div class="serie-seizoen-kop"><h3>${seizoenNaam(z)}</h3><p>${plural(z.afleveringen.length, "aflevering", "afleveringen")}, nieuwste eerst</p></div>
          <ol reversed>${z.afleveringen.map(aflevering).join("")}</ol></section>`).join("")}
        </div>
      </dialog>`;
  }
  // Diensten waar kijken gratis is (NPO Start met uitzondering van `plus`); die staan vooraan op de pagina.
  const GRATIS = ["NPO Start", "YouTube"];
  function streamenPagina() {
    const items = streamItems();
    const n = items.length;
    const diensten = [...new Set(items.map((s) => s.platform))].sort((x, y) => GRATIS.includes(y) - GRATIS.includes(x) || x.localeCompare(y, "nl"));
    const isGratis = (s) => GRATIS.includes(s.platform) && !s.plus;
    // Ontwerp als een videodienst (26 december 2026, verzoek van de eigenaar): een donker doek met bovenaan één
    // uitgelichte voorstelling en daaronder één raster met alle voorstellingen (27 december 2026, tot dan per dienst): liggende beelden (16:9) en een afspeelknop. Zonder
    // beeld van de voorstelling een titelkaart in de kleur van de artiest. Afspelen gebeurt bij de dienst.
    const PLAY = STREAM_PLAY, beeld = streamBeeld;
    const nieuwTab = '<span class="visually-hidden"> (opent in een nieuw tabblad)</span>';
    const speellijst = (s) => (s.metPagina ? `<a class="stream-speel" href="${artiestPad(s.artiest)}">Speellijst<span class="visually-hidden"> van ${esc(s.a.naam)}</span> ›</a>` : "");
    const gegevens = (s) => ` data-zoek="${esc([metOudejaar(s), s.naam, s.plus ? "NPO Plus" : s.platform, ...jarenVan(s), s.oudejaars ? "oudejaarsconference" : ""].join(" "))}" data-jaar="${jarenVan(s).join(" ")}" data-dienst="${slugVan(s.platform)}"${s.oudejaars ? " data-oud" : ""}${s.plus ? " data-plus" : ""}`;
    const tegel = (s) => `<li class="stream-li${s === top ? " bovenaan" : ""}"${gegevens(s)}><a class="stream-tegel" href="${esc(s.url)}" target="_blank" rel="noopener"${youtube(s)}>
      ${beeld(s, `<span class="stream-play">${PLAY}</span><span class="stream-dienst">${s.plus ? "NPO Plus" : esc(s.platform)} ↗</span>`)}
      <span class="stream-titel">${esc(s.titel)}</span>
      <span class="stream-naam">${jaarTekst(s)}${esc(s.naam)}</span><span class="visually-hidden">, kijk op ${esc(s.platform)}${s.plus ? " (met NPO Plus)" : ""}</span>${youtubeId(s) ? "" : nieuwTab}
    </a>${speellijst(s)}</li>`;
    // Een serie: één tegel met een stapeltje erachter en het aantal afleveringen; zonder JavaScript gaat ze naar de dienst.
    const STAPEL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M5 7h14M5 12h14M5 17h9"/></svg>';
    const serieTegel = (s) => `<li class="stream-li stream-serie" data-serie data-zoek="${esc([s.titel, s.naam, ...(s.comedians || []).map((c) => c.naam), s.platform, "serie", ...s.jaar].join(" "))}" data-jaar="${s.jaar.join(" ")}" data-dienst="${slugVan(s.platform)}"><a class="stream-tegel" href="${esc(s.url)}" target="_blank" rel="noopener" data-venster="serie-${esc(s.id)}">
      ${beeld(s, `<span class="serie-label">Serie · ${plural(s.afleveringen.length, "aflevering", "afleveringen")}</span><span class="stream-play">${STAPEL}</span><span class="stream-dienst">${esc(s.platform)}</span>`)}
      <span class="stream-titel">${esc(s.titel)}</span>
      <span class="stream-naam"><span class="stream-jaartal">${serieJaren(s)} ·</span> ${esc(s.naam)}</span><span class="visually-hidden">, bekijk alle afleveringen</span>
    </a></li>`;
    // De uitgelichte voorstelling is de eerste in de volgorde (verzoek van de eigenaar, 27 december 2026), zonder
    // de oudejaarsconferences (die staan standaard uit), en met een eigen beeld. In de lijst eronder is ze verborgen
    // (`bovenaan`, CSS), tot je zoekt of een jaar of dienst kiest: dan valt de uitgelichte voorstelling weg.
    const opVolgorde = [...items].sort(streamVolgorde);
    const top = opVolgorde.find((s) => !s.oudejaars && s.foto?.bestand);
    const uitgelicht = top ? `<article class="stream-top" aria-labelledby="stream-top-titel">
        ${beeld(top, "", false)}
        <div class="stream-top-tekst">
          <h2 id="stream-top-titel">${esc(top.titel)}</h2>
          <p>${jaarTekst(top)}${esc(top.naam)}</p>
          <div class="stream-top-knoppen"><a class="stream-kijk" href="${esc(top.url)}" target="_blank" rel="noopener"${youtube(top)}>${PLAY}<span>Kijk ${isGratis(top) ? "gratis " : ""}op ${top.plus ? "NPO Plus" : esc(top.platform)}</span>${youtubeId(top) ? "" : nieuwTab}</a>${speellijst(top)}</div>
        </div>
      </article>` : "";
    // Zoekbalk en filters (verzoek van de eigenaar 26 december 2026): zoeken op artiest of voorstelling, één dienst en één jaar
    // kiezen (de dienst sinds 27 december 2026), en
    // een uitklapvak met de soorten (31 december 2026, verzoek van de eigenaar; tot dan alleen een vinkje
    // Oudejaarsconferences): cabaretvoorstellingen en series staan aan, oudejaarsconferences uit. Met JavaScript zijn die
    // dan verborgen (de CSS doet dat meteen, `.js .stream-doek:not(.met-oud)`). Zonder JavaScript geen filters en staat alles er.
    const soorten = [["cabaret", "Cabaretvoorstellingen", items.some((s) => !s.oudejaars)], ["series", "Series", SERIES.length], ["oudejaars", "Oudejaarsconferences", items.some((s) => s.oudejaars)]].filter(([, , er]) => er);
    const jaren = [...new Set([...items, ...SERIES].flatMap(jarenVan))].sort((x, y) => y - x);
    const filter = `<form class="stream-filter" id="stream-filter" role="search" aria-label="Voorstellingen zoeken en filteren" hidden>
        <div class="field stream-zoek"><label class="visually-hidden" for="stream-q">Zoek op artiest of voorstelling</label>
          <input id="stream-q" name="q" type="search" autocomplete="off" placeholder="Zoek artiest of voorstelling"><span class="zoek-icoon">${ICON_ZOEK}</span></div>
        <div class="field stream-keuze"><label class="visually-hidden" for="stream-dienst">Streamingdienst</label>
          <select id="stream-dienst" name="dienst"><option value="">Alle diensten</option>${diensten.map((d) => `<option value="${slugVan(d)}" data-soort="${GRATIS.includes(d) ? "gratis" : "met abonnement"}">${esc(d)}</option>`).join("")}</select></div>
        <div class="field stream-keuze"><label class="visually-hidden" for="stream-jaar">Jaar</label>
          <select id="stream-jaar" name="jaar"><option value="">Alle jaren</option>${jaren.map((j) => `<option value="${j}">${j}</option>`).join("")}</select></div>
        <div class="field stream-keuze stream-soort"><span class="visually-hidden" id="stream-soort-label">Soort</span>
          <details class="keuze" id="stream-soort"><summary aria-describedby="stream-soort-label"><span class="keuze-tekst">Alle soorten</span></summary>
            <div class="keuze-lijst" role="group" aria-labelledby="stream-soort-label">${soorten.map(([id, naam]) => `<label><input type="checkbox" value="${id}"${id === "oudejaars" ? "" : " checked"}><span>${naam}</span><span class="keuze-n"></span></label>`).join("")}</div></details></div>
      </form>`;
    // Alle diensten samen in één blok (verzoek van de eigenaar, 27 december 2026; tot dan per dienst een blok).
    const resultaten = `<section class="stream-resultaten" id="stream-resultaten" aria-labelledby="stream-resultaten-titel">
        <div class="stream-resultaten-kop"><h2 id="stream-resultaten-titel">Alle voorstellingen</h2>
          <p class="stream-stand" id="stream-stand" role="status"><span>${n} voorstellingen${SERIES.length ? ` en ${plural(SERIES.length, "serie", "series")}` : ""}</span> <button type="button" hidden>Wis de filters</button></p></div>
        <ul class="stream-raster">${[...items, ...SERIES].sort(streamVolgorde).map((s) => (s.serie ? serieTegel(s) : tegel(s))).join("")}</ul>
        ${SERIES.map(serieVenster).join("\n        ")}
      </section>`;
    const opPagina = items.filter((s) => s.metPagina && db.gigsForArtist(s.artiest).length);
    // NPO Start en YouTube zijn gratis, voor de andere diensten is een abonnement nodig.
    const gratis = items.filter(isGratis);
    const gratisOp = diensten.filter((d) => gratis.some((s) => s.platform === d));
    const plus = items.filter((s) => s.plus);
    const oudejaars = items.filter((s) => s.oudejaars).sort((x, y) => y.oudejaars - x.oudejaars);
    const oudejaarsOp = opsomming(diensten.filter((d) => oudejaars.some((s) => s.platform === d)));
    const betaald = diensten.filter((d) => !GRATIS.includes(d));
    const voorbeeld = opsomming(items.slice(0, 3).map((s) => `${s.naam} (${s.titel})`));
    const tekst = [
      `<p>Niet elke avond kun je naar het theater. Gelukkig staan er ook cabaretvoorstellingen online. Op deze pagina staan ${n} voorstellingen die je kunt streamen op ${opsomming(diensten)}, zoals ${esc(voorbeeld)}. Klik op een voorstelling om haar meteen te bekijken${diensten.includes("YouTube") ? ": de video's van YouTube spelen op deze pagina, de andere bij de streamingdienst" : " bij de streamingdienst"}.${gratis.length ? ` ${opsomming(gratisOp)} ${gratisOp.length === 1 ? "is" : "zijn"} gratis${plus.length ? `, behalve de voorstellingen met het label NPO Plus: daarvoor heb je een abonnement op NPO Plus nodig` : ""}.` : ""}${betaald.length ? ` Voor ${opsomming(betaald)} heb je een abonnement nodig.` : ""}</p>`,
      opPagina.length ? `<p>Wil je een cabaretier ook live zien? ${new Set(opPagina.map((s) => s.artiest)).size} van deze artiesten staan nu of binnenkort in het theater, onder meer ${opsomming([...new Set(opPagina.map((s) => s.artiest))].slice(0, 6).map((id) => `<a href="${artiestPad(id)}">${esc(A.get(id).naam)}</a>`))}. Onder elke voorstelling staat een link naar de speellijst.</p>` : "",
      SERIES.length ? `<p>Ook comedyseries kun je hier vinden: ${opsomming(SERIES.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.titel)}</a> van ${esc(s.naam)} op ${esc(s.platform)} (${serieAantal(s)})`))}. Een serie staat als één tegel tussen de voorstellingen; klik erop voor alle afleveringen per seizoen.</p>` : "",
      oudejaars.length ? `<p>Op ${oudejaarsOp} staan ook ${oudejaars.length} oudejaarsconferences, van ${oudejaars.at(-1).oudejaars} tot en met ${oudejaars[0].oudejaars}, met ${esc(opsomming([...new Set(oudejaars.map((s) => s.naam))].slice(0, 6)))} en meer. Wie er dit jaar een oudejaarsconference speelt, lees je bij <a href="/agenda/oudejaarsconference/">oudejaarsconferences in het theater</a>.</p>` : "",
      `<p>Zoek bovenaan op een artiest of voorstelling, kies een streamingdienst of een jaar: het jaar waarin de voorstelling is opgenomen, voor het eerst op tv of online te zien was, of in première ging. Weten we dat niet zeker, dan zie je de voorstelling alleen bij alle jaren.${oudejaars.length ? " Met het filter op soort kies je cabaretvoorstellingen, series en oudejaarsconferences; die laatste verschijnen als je ze aanvinkt." : ""}</p>`,
      `<p>Het aanbod van streamingdiensten verandert vaak. ${betaald.length || diensten.includes("NPO Start") ? `We kijken elke nacht of de voorstellingen op ${opsomming(diensten.filter((d) => d !== "YouTube"))} nog te zien zijn en halen weg wat verdwenen is.` : ""}${diensten.includes("YouTube") ? " Van YouTube nemen we alleen hele voorstellingen op die op het kanaal van de artiest zelf staan." : ""}</p>`,
    ].filter(Boolean);
    const vragen = [
      ["Waar kan ik cabaret streamen?", `Op ${opsomming(diensten)} staan ${n} cabaretvoorstellingen, van ${esc(opsomming([...new Set(items.map((s) => s.naam))].slice(0, 8)))}${new Set(items.map((s) => s.naam)).size > 8 ? " en meer" : ""}.`],
      ["Kan ik cabaret gratis online kijken?", gratis.length
        ? `Ja, op ${opsomming(gratisOp)}. Daar staan nu ${gratis.length === 1 ? "één voorstelling" : `${gratis.length} voorstellingen`}, met onder anderen ${esc(opsomming([...new Set(gratis.map((s) => s.naam))].slice(0, 10)))}. Op NPO Start is een programma na een tijd soms alleen nog te zien met een betaald abonnement op NPO Plus${plus.length ? `, zoals nu ${plus.length === 1 ? "één voorstelling" : `${plus.length} voorstellingen`} op deze pagina` : ""}.${betaald.length ? ` Voor ${opsomming(betaald)} heb je altijd een abonnement nodig.` : ""}`
        : "Voor de voorstellingen op deze pagina heb je een abonnement op de streamingdienst nodig. Cabaret dat op tv is uitgezonden, kun je soms nog een tijd terugkijken bij de omroep."],
      ...(oudejaars.length ? [["Waar kan ik oude oudejaarsconferences terugkijken?", `Op ${oudejaarsOp}. Daar staan ${oudejaars.length} oudejaarsconferences: ${esc(opsomming(oudejaars.map((s) => `${s.naam} (${s.oudejaars})`)))}. ${oudejaars.some((s) => s.plus) ? `${oudejaars.filter((s) => !s.plus).length} daarvan zijn gratis, voor de andere heb je NPO Plus nodig.` : "Ze zijn allemaal gratis."}`]] : []),
      ["Welke cabaretiers kan ik binnenkort live zien?", `Van ${opsomming([...new Set(opPagina.map((s) => s.artiest))].map((id) => `<a href="${artiestPad(id)}">${esc(A.get(id).naam)}</a>`))} staan voorstellingen in de agenda. In de <a href="/agenda/">agenda</a> vind je alle cabaret en comedy in het theater.`],
      ["Mist er een voorstelling?", `Staat een cabaretvoorstelling online die hier niet staat? Mail de titel en de streamingdienst naar <a href="mailto:${SITE.email}">${SITE.email}</a>.`],
    ];
    const body = `<div class="stream-doek"><!--kruimelpad-->
      <section class="wrap" aria-labelledby="t">
        <div class="stream-kop"><h1 id="t">Cabaret streamen</h1>
          <p>${n} cabaretvoorstellingen die je thuis kunt kijken op ${esc(opsomming(diensten))}.</p></div>
      ${filter}
      ${uitgelicht}
      ${resultaten}
      </section></div>
    <section class="block wrap stream-overzicht" aria-label="Over cabaret streamen">
      <section class="seo-tekst prose" aria-labelledby="over-titel">
        <h2 id="over-titel">Cabaret online kijken</h2>
        ${tekst.join("\n        ")}
      </section>
      ${faqHtml(vragen, "Veelgestelde vragen over cabaret streamen")}
    </section>`;
    return layout({ title: "Cabaret streamen: voorstellingen online kijken", description: zinnen(`${n} cabaretvoorstellingen om thuis te streamen op ${opsomming(diensten)}.`, `Van ${opsomming([...new Set(items.map((s) => s.naam))].slice(0, 3))} en meer.`), path: "/streamen/", section: "streamen", body,
      schema: { type: "CollectionPage", kruimels: [["Streamen", "/streamen/"]], hoofd: { "@type": "ItemList", numberOfItems: n, itemListElement: items.map((s, i) => ({ "@type": "ListItem", position: i + 1, name: `${s.naam} – ${metOudejaar(s)}`, url: s.url })) }, extra: [...SERIES.map((s) => ({ "@type": "TVSeries", name: s.titel, url: s.url, description: s.omschrijving, numberOfSeasons: s.seizoenen.length, numberOfEpisodes: s.afleveringen.length, ...(s.comedians?.length ? { actor: s.comedians.map((c) => ({ "@type": "Person", name: c.naam })) } : {}) })), faqLd(vragen, "/streamen/")] } });
  }
  // Op een genrepagina (`genre`) de producten met dat genre in `genres` (Jips jaaroverzicht op de oudejaarspagina,
  // december 2026), boven de lijst.
  function bolBlok({ artiest, voorstelling, thuis, wand, genre }) {
    const items = BOL.filter((b) => (genre ? b.genres?.includes(genre) : wand ? b[wand] : thuis ? b.homepage : voorstelling ? (b.voorstelling ? b.voorstelling === voorstelling : V.get(voorstelling).artiesten.includes(b.artiest)) : artiest && (b.artiest === artiest || b.artiesten?.includes(artiest)))).slice(0, thuis ? 1 : undefined);
    const kop = thuis ? "p" : "h2";
    const kaarten = items.map((b) => {
      const url = bolUrl(b);
      const wie = b.auteur || (b.artiest && A.get(b.artiest) ? A.get(b.artiest).naam : "");
      const [wat, koop] = BOL_SOORT[b.soort] || ["", "Bekijk bij bol"];
      return `<aside class="bol-kaart${thuis ? " bol-compact" : wand ? " bol-wand" : ""}" aria-label="Advertentie">        <img src="${esc(b.afbeelding)}" alt="${esc(`${["lp", "cd"].includes(b.soort) ? "Hoes" : "Omslag"} van ${b.titel}${wie ? ` van ${wie}` : ""}`)}" width="${b.breedte || 400}" height="${b.hoogte || 618}"${thuis === "home" ? "" : ' loading="lazy"'}>
        <div><${kop} class="bol-titel">${esc(b.titel)}</${kop}>${(thuis || wand) && b.ondertitel ? `<p class="bol-wie">${esc(b.ondertitel.replace(/\.$/, ""))}</p>` : `${wat && wie ? `<p class="bol-wie">${wat} van ${esc(wie)}</p>` : ""}${b.ondertitel ? `<p class="bol-zin">${esc(b.ondertitel)}</p>` : ""}`}
        <a class="bol-knop" href="${esc(url)}" target="_blank" rel="sponsored noopener" data-bol="${esc(b.productId)}">${koop}<span>bol.com ›</span><span class="visually-hidden"> (advertentie, opent bol.com in een nieuw tabblad)</span></a></div></aside>`;
    });
    // In de wand elk product als eigen tegel (een lijst), elders alles achter elkaar.
    return wand ? kaarten : kaarten.join("");
  }
  // Bereikbaarheid per zaal (data/theater-buurt.json, scripts/theaterbuurt.mjs, uit OpenStreetMap): station, halte,
  // parkeren, rolstoel en capaciteit voor de tekst en de veelgestelde vragen (verzoek van de eigenaar, november 2026).
  const THEATER_BUURT = (() => {
    try { const d = JSON.parse(readFileSync(new globalThis.URL("../data/theater-buurt.json", import.meta.url), "utf8")); return Object.fromEntries(Object.entries(d).filter(([, v]) => !v.fout)); } catch { return {}; }
  })();
  // Bereikbaarheid van de eigen website van de zaal (data/theater-bereikbaarheid.json, scripts/theaterbereikbaarheid.mjs,
  // samengevat met de hand; verzoek van de eigenaar, november 2026): gaat voor OpenStreetMap.
  const THEATER_BEREIK = (() => {
    try { const d = JSON.parse(readFileSync(new globalThis.URL("../data/theater-bereikbaarheid.json", import.meta.url), "utf8")); return Object.fromEntries(Object.entries(d).filter(([, v]) => !v.fout)); } catch { return {}; }
  })();
  // Zalen per theater met het aantal stoelen, van de eigen website (data/theater-zalen.json, met de hand nagelopen).
  const THEATER_ZALEN = (() => {
    try { return JSON.parse(readFileSync(new globalThis.URL("../data/theater-zalen.json", import.meta.url), "utf8")); } catch { return {}; }
  })();
  // In het locatieblok onder het adres: de zalen met het aantal stoelen (optie C, verzoek van de eigenaar november 2026).
  const STOEL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v5M5 11h14v4H5zM7 15v5M17 15v5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function zalenRijtje(t) {
    const z = THEATER_ZALEN[t.id]?.zalen;
    if (!z?.length) return "";
    return `<h2 class="zalen-kop-c">Zalen</h2><ul class="bereik-rij zalen-rij">${z.map((x) => `<li>${STOEL}<span>${esc(x.naam)}</span><span class="bereik-m">${esc(x.aantal)}</span></li>`).join("")}</ul>`;
  }
  const THEATER_BIOS = (() => {
    try { return JSON.parse(readFileSync(new globalThis.URL("../data/theater-bios.json", import.meta.url), "utf8")); } catch { return {}; }
  })();
  // Biografieën van artiesten (data/artiest-bios.json; verzoek van de eigenaar december 2026). De brontekst komt van
  // de Nederlandstalige Wikipedia (scripts/artiestbios.mjs), maar alleen de in eigen woorden herschreven regels
  // (`herschreven`) verschijnen, zonder Wikipedia-vermelding (verzoek van de eigenaar 21 december 2026).
  // "fout": true houdt een artiest leeg.
  const ARTIEST_BIOS = (() => {
    try { return Object.fromEntries(Object.entries(JSON.parse(readFileSync(new globalThis.URL("../data/artiest-bios.json", import.meta.url), "utf8"))).filter(([, b]) => !b.fout && b.herschreven && b.alineas?.length)); } catch { return {}; }
  })();
  // Korte intro van de eigen website van de artiest, voor wie geen Wikipedia-artikel heeft (data/artiest-omschrijvingen.json,
  // gemaakt door scripts/artiestomschrijving.mjs en met het oog nagelopen).
  const ARTIEST_OMSCHRIJVINGEN = (() => {
    try { return JSON.parse(readFileSync(new globalThis.URL("../data/artiest-omschrijvingen.json", import.meta.url), "utf8")); } catch { return {}; }
  })();
  // Vaste kleur per plaats (data/plaats-kleuren.json, gemaakt door scripts/plaats-kleuren.mjs): de kop van de plaatspagina
  // en de stip op de kaart van /plaatsen/. Een plaats die er (nog) niet in staat, krijgt een kleur uit haar naam.
  const PLAATS_KLEUREN = (() => {
    try { return JSON.parse(readFileSync(new globalThis.URL("../data/plaats-kleuren.json", import.meta.url), "utf8")); } catch { return {}; }
  })();
  for (const [p, k] of Object.entries(PLAATS_KLEUREN)) if (!KLEUREN[k] || k === "zwart") throw new Error(`data/plaats-kleuren.json: onbekende kleur "${k}" bij ${p}`);
  const plaatsKleur = (p) => PLAATS_KLEUREN[p] || zaalKleuren[createHash("sha1").update(p).digest()[0] % zaalKleuren.length];
  function theaterKaartjes() {
    const kleurVan = zaalKleur;
    const lijst = [...T.values()].filter((t) => t.foto?.bestand)
      .map((t) => ({ t, list: db.gigsForTheater(t.id).filter((g) => g.status !== "geannuleerd") }))
      .filter(({ list }) => list.length)
      .sort((x, y) => y.list.length - x.list.length || x.t.naam.localeCompare(y.t.naam, "nl"))
      .slice(0, 20);
    return afwisselend(lijst, ({ t }) => kleurVan(t), { schuiven: false }).map(({ x: { t, list }, kleur }) => {
      const g = list[0], v = V.get(g.voorstelling);
      const wat = [v.artiesten.length ? artistNames(g.voorstelling) : "", echteTitel(g.voorstelling) || (v.artiesten.length ? "" : v.titel)].filter(Boolean).join(": ");
      const aantal = plural(list.length, "voorstelling", "voorstellingen");
      return `<a class="poster poster-foto poster-zaal" href="/theaters/${t.id}/" style="${ink(kleur)}">
        <span class="visually-hidden">${esc(t.naam)} in ${esc(t.plaats)}, ${aantal}, volgende: ${esc(wat)}</span>
        <span class="poster-beeld" aria-hidden="true"${t.foto.maker ? ` title="Foto: ${esc(t.foto.maker)}, ${esc(t.foto.licentie)}"` : ""}>
          <img src="${esc(t.foto.bestand)}" alt="${esc(t.foto.alt)}"${uitsnede(t.foto, 4 / 3)} width="${t.foto.breedte || 960}" height="${t.foto.hoogte || 720}" loading="lazy" decoding="async">
        </span>
        <span class="poster-vlak" aria-hidden="true">
          <span class="poster-info">
          <strong class="ftitel${titleClass(t.naam)}">${esc(t.naam)}</strong>
          <span class="fartiest">${esc(t.plaats)}</span>
          <span class="where"><span class="wanneer">Volgende voorstelling</span>${esc(wat)}</span>
          <span class="tag">${aantal}</span>
          </span>
          <span class="poster-stub"></span>
        </span>
      </a>`;
    }).join("");
  }

  // Zijwaarts scrollende rij affiches met knoppen (agenda.js).
  const strip = (id, label, inhoud) => `<div class="strip-wrap">
    <div class="strip" id="${id}" tabindex="0" aria-label="${esc(label)}">${inhoud}</div>
    <div class="strip-nav" hidden>
      <button type="button" class="strip-prev" aria-label="Vorige">${ICON.prev}</button>
      <button type="button" class="strip-next" aria-label="Volgende">${ICON.next}</button>
    </div>
  </div>`;

  function artiestKaarten(lijst) {
    return lijst.map(({ a, list }) => {
      const titles = [...new Set(list.map((g) => echteTitel(g.voorstelling)).filter(Boolean))].slice(0, 2).join(", ");
      const langsteWoord = Math.max(...a.naam.split(/\s+/).map((w) => w.length));
      return `<a class="artist-card" href="${artiestPad(a.id)}" style="${ink(a.kleur)}">
          <h3${langsteWoord > 10 ? ' class="lang"' : ""}>${esc(a.naam)}</h3>
          <p>${titles ? `${esc(titles)}<br>` : ""}<span class="count">${plural(list.length, "speeldatum", "speeldata")}</span>, vanaf ${fmt.dayMonth(list[0].datum)}</p>
        </a>`;
    }).join("");
  }


  // ---------- /in-de-buurt/: voorstellingen bij je in de buurt ----------
  // agenda.js vraagt (na een klik) de locatie van de browser, of je kiest een plaats; dan rekent het in de browser de
  // afstand uit tot de plaats van elke zaal (coördinaten in /agenda/alles.js) en toont de voorstellingen binnen de
  // gekozen straal, op datum. De locatie gaat nergens heen. Zonder JavaScript: de lijst met plaatsen.
  // Afstanden op /in-de-buurt/ (10, 25, 50 en 100 km in één samengevoegde knop, november 2026, verzoek van de eigenaar) en de versie van het postcodebestand.
  const BUURT_KM = [10, 25, 50, 100];
  const POSTCODE_VERSIE = createHash("sha1").update(readFileSync(new globalThis.URL("../data/postcodes.json", import.meta.url))).digest("hex").slice(0, 10);
  // SEO-tekst en vragen onder /in-de-buurt/: theater, cabaret, comedy en kindervoorstellingen in de buurt, met de
  // cijfers uit de agenda (verzoek van de eigenaar, november 2026).
  function buurtSeo() {
    const steden = telPer(up, (g) => T.get(g.theater).plaats);
    const nZalen = new Set(up.map((g) => g.theater)).size;
    const cabaret = genreLijst("cabaret"), standup = genreLijst("stand-up"), kind = genreLijst("kindervoorstellingen");
    const cabaretSteden = genrePlaatsen("cabaret");
    const kindSteden = genrePlaatsen("kindervoorstellingen");
    const clubs = comedyclubs();
    const vanavond = up.filter((g) => g.datum === vandaagDag).length, weekend = weekendLijst(up).length;
    const genreA = (g, tekst) => GENRE_PAGINAS.includes(g) ? `<a href="${genrePad(g)}">${tekst}</a>` : tekst;
    const metAantal = ([p, n]) => `${plaatsLink(p)} (${n})`;
    const cabaretLink = ([p, n]) => `<a href="${genrePlaatsPad("cabaret", p)}">${esc(p)}</a> (${n})`;
    const kindLink = ([p, n]) => `<a href="${genrePlaatsPad("kindervoorstellingen", p)}">${esc(p)}</a> (${n})`;
    const clubNaam = ({ t }) => `${theaterLink(t.id)}${t.naam.includes(t.plaats) ? "" : ` in ${esc(t.plaats)}`}`;
    const tekst = [];
    tekst.push(`<h2 id="buurt-uitleg">Theatervoorstellingen bij jou in de buurt</h2>
    <p>Zin in een avondje theater, maar geen idee wat er in de buurt speelt? Op deze pagina zie je alle voorstellingen uit de agenda van Cabaretiers.com binnen 10, 25, 50 of 100 kilometer van je locatie of van een plaats die je kiest, op datum en met de afstand erbij. De agenda telt nu ${up.length.toLocaleString("nl-NL")} voorstellingen in ${nZalen} zalen in ${steden.length} plaatsen in Nederland en België, van grote schouwburgen tot kleine theaters en comedyclubs.</p>
    <p>Vandaag ${vanavond === 1 ? "staat er één voorstelling" : `staan er ${vanavond} voorstellingen`} in de agenda en dit weekend ${weekend}. Wil je alles van vanavond of dit weekend zien, waar dan ook? Kijk dan bij <a href="/vanavond/">vanavond</a> of <a href="/dit-weekend/">dit weekend</a>.</p>`);
    tekst.push(`<h2>Cabaret in de buurt</h2>
    <p>In de agenda staan ${cabaret.length.toLocaleString("nl-NL")} ${genreA("cabaret", "cabaretvoorstellingen")}. Kies bij <em>Alle genres</em> voor Cabaret, dan zie je alleen cabaretvoorstellingen in de buurt.${cabaretSteden.length ? ` De meeste cabaret staat in ${opsomming(cabaretSteden.slice(0, 5).map(cabaretLink))}.` : ""}${tryoutLijst.length ? ` Wil je een nieuw programma als eerste zien? Veel cabaretiers spelen eerst <a href="/agenda/try-outs/">try-outs</a>, vaak met goedkopere kaarten.` : ""}</p>`);
    if (standup.length) tekst.push(`<h2>Comedy en stand-up in de buurt</h2>
    <p>Er staan ${standup.length.toLocaleString("nl-NL")} voorstellingen ${genreA("stand-up", "stand-up comedy")} in de agenda, in theaters en in ${clubs.length ? `<a href="/comedy-clubs/">comedyclubs</a>` : "comedyclubs"}${clubs.length ? ` zoals ${opsomming(clubs.slice(0, 4).map(clubNaam))}` : ""}. Kies bij <em>Alle genres</em> voor Stand-up om alleen comedy in de buurt te zien.</p>`);
    if (kind.length) tekst.push(`<h2>Kindervoorstellingen in de buurt</h2>
    <p>Ook ${genreA("kindervoorstellingen", "kinder- en familievoorstellingen")} staan in de agenda: ${kind.length.toLocaleString("nl-NL")} voorstellingen. Ze staan in de lijst standaard uit; vink bij <em>Alle genres</em> Kindervoorstellingen aan om ze in de buurt te zien.${kindSteden.length ? ` De meeste zijn in ${opsomming(kindSteden.slice(0, 4).map(kindLink))}.` : ""}</p>`);
    tekst.push(`<h2>Hoe werkt zoeken in de buurt?</h2>
    <p>Klik op <em>Mijn locatie</em> en geef je browser toestemming. Je ziet dan alle voorstellingen binnen 10, 25, 50 of 100 kilometer, op datum, met de afstand erbij. Je locatie blijft in je eigen browser: de afstand wordt op je eigen telefoon of computer uitgerekend en we slaan niets op.</p>
    <p>Liever je locatie niet delen? Typ een plaats of postcode (bijvoorbeeld 3511 of 3511 AB; een Belgische postcode als B-9000), dan rekenen we vanaf daar. De afstand is hemelsbreed. Postcodes en coördinaten komen van <a href="https://www.geonames.org/" rel="noopener">GeoNames</a> (CC BY 4.0). Alles van één plaats staat ook bij <a href="/plaatsen/">Plaatsen</a>; de meeste voorstellingen zijn in ${opsomming(steden.slice(0, 5).map(metAantal))}.</p>`);
    const vragen = [
      ["Welke voorstellingen zijn er vanavond bij mij in de buurt?", `Klik bovenaan op <em>Mijn locatie</em> of typ je plaats of postcode: de lijst begint bij vandaag, dus de voorstellingen van vanavond staan bovenaan. Vandaag ${vanavond === 1 ? "staat er één voorstelling" : `staan er ${vanavond} voorstellingen`} in de hele agenda; alles van vanavond staat bij <a href="/vanavond/">vanavond</a>.`],
      ["Hoe vind ik cabaret bij mij in de buurt?", `Typ je plaats of postcode, of gebruik je locatie, en zet bij <em>Alle genres</em> een vinkje bij Cabaret. Je ziet dan alle cabaretvoorstellingen binnen de gekozen afstand, met de afstand tot elke zaal erbij.${cabaretSteden.length ? ` Per plaats staat cabaret ook op een eigen pagina, zoals ${opsomming(cabaretSteden.slice(0, 3).map(([p]) => `<a href="${genrePlaatsPad("cabaret", p)}">cabaret in ${esc(p)}</a>`))}.` : ""}`],
    ];
    if (standup.length) vragen.push(["Waar is stand-up comedy bij mij in de buurt?", `Kies bij <em>Alle genres</em> voor Stand-up. Comedy speelt in theaters en in comedyclubs${clubs.length ? `, zoals ${opsomming(clubs.slice(0, 4).map(clubNaam))}; alle clubs staan bij <a href="/comedy-clubs/">Comedy Clubs</a>` : ""}.`]);
    if (kind.length) vragen.push(["Zijn er kindervoorstellingen bij mij in de buurt?", `Ja, de agenda telt ${kind.length.toLocaleString("nl-NL")} kinder- en familievoorstellingen. Ze staan standaard uit: vink bij <em>Alle genres</em> Kindervoorstellingen aan.`]);
    vragen.push(["Wat betekent \"in de buurt\" hier?", "Binnen 10, 25, 50 of 100 kilometer, dat kies je zelf. De afstand is hemelsbreed, gemeten van je locatie (of de plaats of postcode die je kiest) tot de plaats van het theater."]);
    vragen.push(["Wordt mijn locatie opgeslagen?", `Nee. Je browser vraagt eerst toestemming, en de afstand wordt op je eigen telefoon of computer uitgerekend. Je locatie gaat niet naar Cabaretiers.com en komt ook niet in het webadres. Meer daarover staat in de <a href="/privacy/">privacyverklaring</a>.`]);
    vragen.push(["Hoe koop ik kaarten?", "Klik bij een voorstelling op <em>Tickets</em>: die knop opent de pagina van het theater, waar je kaarten kunt bestellen. Cabaretiers.com verkoopt zelf geen kaarten."]);
    return { vragen, html: `<section class="block wrap" aria-labelledby="buurt-uitleg">
  <div class="seo-tekst prose">
    ${tekst.join("\n    ")}
  </div>
  ${faqHtml(vragen, "Veelgestelde vragen over voorstellingen in de buurt")}
</section>` };
  }

  function inDeBuurtPagina() {
    const plaatsLijst = [...new Map(up.map((g) => T.get(g.theater)).map((t) => [t.plaats, geoPlaats(t.plaats, t.land)])).entries()]
      .filter(([, c]) => c).sort((a, b) => a[0].localeCompare(b[0], "nl"));
    // Kop in het gekleurde vlak zoals /agenda/ (andere kleur per bezoek): alleen de plek (plaats of locatie) en de
    // afstand; genre en uitverkocht staan onder de stippellijn boven de lijst (verzoek van de eigenaar, november 2026).
    const buurtTekst = buurtSeo();
    const body = `${KOP_KLEUR}
<div class="buurt" data-buurt data-alles="/agenda/alles.js?v=${allesVersie()}" data-postcodes="/in-de-buurt/postcodes.js?v=${POSTCODE_VERSIE}">
<div class="home-kop agenda-kop buurt-kop">
<!--kruimelpad-->
<section class="wrap" aria-labelledby="t">
  <div class="block-head"><h1 id="t">Voorstellingen in de buurt</h1><p class="buurt-intro">Cabaret, comedy en theater bij jou in de buurt. Zoek op plaats of postcode, of gebruik je locatie.</p></div>
  <div class="buurt-js buurt-veld" hidden>
    ${ICON_ZOEK}
    <label class="buurt-plaats"><span class="visually-hidden">Plaats of postcode</span><input type="search" list="buurt-plaatsen" placeholder="Plaats of postcode" autocomplete="off" enterkeyhint="search"></label>
    <datalist id="buurt-plaatsen">${(() => { const n = new Map(); for (const g of up) { const pl = T.get(g.theater).plaats; n.set(pl, (n.get(pl) || 0) + 1); } return plaatsLijst.map(([p]) => `<option value="${esc(p)}" data-n="${n.get(p) || 0}">`).join(""); })()}</datalist>
  </div>
  <div class="buurt-js buurt-knoppen" hidden>
    <button type="button" class="buurt-locatie" aria-pressed="false">${ICON.locatie}Mijn locatie</button>
    <div class="buurt-straal" role="group" aria-labelledby="buurt-afstand"><span class="buurt-afstand-label" id="buurt-afstand">Afstand<span class="km-label"> (km)</span></span>${BUURT_KM.map((km) => `<button type="button" data-km="${km}" aria-pressed="${km === 25}">${km}<span class="km"> km</span></button>`).join("")}</div>
  </div>
</section>
</div>
<section class="block wrap buurt-lijst-blok" aria-label="Voorstellingen in de buurt">
  <div class="buurt-js buurt-filters" hidden>
    ${genreVeld(up)}
    <div class="field maand-veld">
      <label for="f-maand">Maand</label>
      <select id="f-maand" class="buurt-maand"><option value="">Alle maanden</option>${[...new Set(up.map((g) => g.datum.slice(0, 7)))].sort().map((m) => `<option value="${m}">${maandNaam(m)}</option>`).join("")}</select>
    </div>
    <div class="field toggle-veld"><label class="toggle"><input type="checkbox" class="buurt-uitverkocht"> Uitverkocht verbergen</label></div>
    <p class="buurt-status" role="status" aria-live="polite"></p>
  </div>
  <div class="buurt-lijst"></div>
  <div class="laad-meer" hidden><button type="button" class="btn ghost buurt-meer">Toon meer voorstellingen</button></div>
  <noscript><p>Voor zoeken op afstand is JavaScript nodig. Kies een plaats bij <a href="/plaatsen/">Plaatsen</a>.</p></noscript>
  <script type="application/json" id="buurt-coordinaten">${JSON.stringify(Object.fromEntries(plaatsLijst)).replace(/</g, "\\u003c")}</script>
</section>
</div>
${buurtTekst.html}`;
    return layout({ title: "Voorstellingen in de buurt: cabaret, comedy en theater", description: zinnen("Welke voorstellingen zijn er bij jou in de buurt? Cabaret, stand-up comedy, theater en kindervoorstellingen binnen 10, 25, 50 of 100 kilometer.", "Zoek op plaats of postcode, of gebruik je locatie."), path: "/in-de-buurt/", section: "plaatsen", body,
      schema: { kruimels: [["Plaatsen", "/plaatsen/"], ["In de buurt", "/in-de-buurt/"]], extra: [faqLd(buurtTekst.vragen, "/in-de-buurt/")] } });
  }

  // ---------- Net binnen (post-its) en nieuws ----------
  // Post-its op de homepage en /nieuws/: premières en eerste try-outs van de komende drie weken, voorstellingen
  // die net in de agenda kwamen (data/eerst-gezien.json) en nieuwsberichten (data/nieuws.json). Alles automatisch
  // uit de agenda, behalve de berichten. Kindervoorstellingen niet (die staan in het filter ook standaard uit).
  const nieuwsPad = (n) => `/nieuws/${n.id}/`;
  // Het beeld bij een bericht met voorstelling: dat van de voorstelling, anders dat van de artiest (houder met .foto).
  // Een eigen beeld bij het bericht (`foto` in data/nieuws.json, zoals een filmaffiche van de eigenaar) gaat voor.
  const nieuwsFoto = (n) => n.foto ? { foto: n.foto } : n.voorstelling ? (V.get(n.voorstelling).foto ? V.get(n.voorstelling) : fotoArtiest(n.voorstelling)) || null : null;
  const plusDagen = (d, n) => new Date(new Date(d + "T12:00:00Z").getTime() + n * 864e5).toISOString().slice(0, 10);
  const geenKind = (g) => V.get(g.voorstelling).genre !== "kindervoorstellingen";
  const metJaar = (d) => `${fmt.weekdayShort(d)} ${fmt.day(d)} ${fmt.monthShort(d)}${d.slice(0, 4) !== db.today.slice(0, 4) ? ` ${d.slice(0, 4)}` : ""}`;
  // Per dag: hoeveel voorstellingen er voor het eerst in de agenda kwamen. Een dag met veel tegelijk is een nieuwe
  // bron (een zaal of genre erbij), geen nieuwe aankondigingen: die telt niet mee voor de post-its.
  const eerstOp = new Map(Object.entries(db.eerstGezien.voorstellingen || {}));
  const nieuwOpDag = new Map();
  for (const v of V.values()) {
    const d = v.artiesten.length && eerstOp.get(voorstellingSleutel(v));
    // Geen festivals, verzamelavonden ("Diverse cabaretiers") of kindervoorstellingen.
    if (!d || d === db.eerstGezien.sinds || d > db.today || v.genre === "kindervoorstellingen" || v.artiesten.some((x) => festivalVan.has(x) || /^divers/i.test(A.get(x).naam))) continue;
    nieuwOpDag.set(d, [...(nieuwOpDag.get(d) || []), v]);
  }
  const BULK = 40;
  // Een dag met veel nieuwe voorstellingen tegelijk (alle genres samen) is een nieuwe bron, geen nieuwe aankondigingen.
  const totaalOpDag = new Map();
  for (const d of eerstOp.values()) totaalOpDag.set(d, (totaalOpDag.get(d) || 0) + 1);
  const bulkDag = (d) => d === db.eerstGezien.sinds || (totaalOpDag.get(d) || 0) > BULK;
  // Echt nieuw: voor het eerst gezien na de eerste vulling, op een gewone dag (niet bij een nieuwe bron).
  const echtNieuw = (vid) => { const v = V.get(vid), d = eerstOp.get(voorstellingSleutel(v)); return !!d && !bulkDag(d); };
  const eersteGig = (vid) => db.upcoming.find((g) => g.voorstelling === vid);

  function netBinnenItems() {
    const tot = plusDagen(db.today, 21);
    const premieres = [], gezien = new Set();
    for (const g of db.upcoming) {
      if (g.datum > tot) break;
      if (!geenKind(g) || gezien.has(g.voorstelling) || !V.get(g.voorstelling).artiesten.length) continue;
      if (g.soort === "première") { premieres.push({ soort: "Première", g }); gezien.add(g.voorstelling); }
      // Eerste try-out: alleen bij een voorstelling die echt nieuw in de agenda kwam (niet bij de eerste vulling of een
      // nieuwe bron: dan kunnen er al eerdere try-outs geweest zijn die we niet kennen) en zonder eerdere speeldatum.
      else if (g.soort === "try-out" && echtNieuw(g.voorstelling) && !db.gigs.some((x) => x.voorstelling === g.voorstelling && x.datum < g.datum)) { premieres.push({ soort: "Eerste try-out", g }); gezien.add(g.voorstelling); }
    }
    const nieuw = [...nieuwOpDag].filter(([d]) => d >= plusDagen(db.today, -10) && !bulkDag(d)).sort((a, b) => b[0].localeCompare(a[0]))
      .flatMap(([, l]) => l).filter((v) => v.artiesten.length <= 2).map((v) => ({ soort: "Nieuw in de agenda", g: eersteGig(v.id) })).filter((x) => x.g && !gezien.has(x.g.voorstelling));
    // Waar nog kaarten voor zijn eerst; uitverkochte achteraan.
    const kaarten = (x) => (["uitverkocht", "geannuleerd", "verplaatst"].includes(x.g.status) ? 1 : 0);
    premieres.sort((a, b) => kaarten(a) - kaarten(b)); nieuw.sort((a, b) => kaarten(a) - kaarten(b));
    const berichten = db.nieuws.filter((n) => n.datum >= plusDagen(db.today, -21)).map((n) => ({ soort: "Nieuws", n }));
    // Afwisselen: premières en try-outs vooraan, met nieuwe voorstellingen en berichten ertussen.
    const patroon = ["p", "p", "w", "p", "n", "p", "w", "p"], bak = { p: premieres, w: nieuw, n: berichten };
    const uit = [];
    for (const k of patroon) { const x = bak[k].shift() || bak.p.shift() || bak.w.shift() || bak.n.shift(); if (x) uit.push(x); }
    return uit;
  }

  // Kleuren en varianten van de briefjes: nooit twee dezelfde kleuren naast elkaar.
  const POSTIT_KLEUREN = ["var(--riso-yellow)", "var(--riso-pink)", "var(--riso-lime)", "var(--riso-aqua)", "var(--riso-lilac)"];
  const POSTIT_VARIANTEN = [
    ["vouw-rechtsonder", -1.6, ""], ["krul", 1.2, ""], ["strook", 1.8, ""], ["strook vouw-linksonder", -1, ""],
    ["strook", 1.4, ""], ["strook vouw-rechtsonder", -1.8, ""], ["vouw-linksboven", 1.6, ""], ["strook krul", -1.2, ""],
  ];
  function postit(x, i) {
    let [klassen, r, extra] = POSTIT_VARIANTEN[i % POSTIT_VARIANTEN.length];
    const kleur = x.n ? "var(--riso-orange)" : POSTIT_KLEUREN[i % POSTIT_KLEUREN.length];
    if (x.n) {
      // Met een beeld (voorstelling bij het bericht) een fotobriefje, net als bij artiesten (verzoek van de eigenaar, december 2026).
      const nf = nieuwsFoto(x.n)?.foto;
      const kop = `<span class="wat">Nieuws</span><b>${esc(x.n.titel)}</b><span class="voet"><span>${esc(fmt.dayMonth(x.n.datum))}</span><span>Lees meer →</span></span>`;
      if (nf && !nf.heel) return `<li><a class="pi bericht krul met-titel foto" href="${nieuwsPad(x.n)}" style="--c:${kleur};--r:${r}deg;${extra}"><span class="vlak" aria-hidden="true"></span><img src="${esc(nf.bestand)}" alt="" loading="lazy" style="object-position:50% ${nf.hoogte > nf.breedte ? 22 : 40}%"${nf.maker ? ` title="Foto: ${esc(nf.maker)}"` : ""}><span class="tekst">${kop}</span></a></li>`;
      return `<li><a class="pi bericht ${klassen}" href="${nieuwsPad(x.n)}" style="--c:${kleur};--r:${r}deg;${extra}"><span class="vlak" aria-hidden="true"></span>${kop}</a></li>`;
    }
    const g = x.g, v = V.get(g.voorstelling), t = T.get(g.theater);
    const titel = echteTitel(g.voorstelling);
    const a = A.get(v.artiesten[0]);
    // Een promofoto (met toestemming) maakt er een fotobriefje van; de maker staat op de artiestpagina.
    // Een foto die niet bijgesneden mag worden (heel: true, zoals bij Buro Haug) niet op een briefje: dat snijdt altijd bij.
    const foto = a?.foto?.promo && !a.foto.heel && v.artiesten.length === 1 ? a.foto : null;
    if (foto) klassen = "krul" + (titel ? " met-titel" : "");
    const kopen = !["uitverkocht", "geannuleerd", "verplaatst"].includes(g.status);
    const voet = `<span class="voet"><span>${esc(metJaar(g.datum))}${g.tijd ? ` · ${g.tijd}` : ""}</span>${kopen ? `<span>Tickets ${ICON.extern}</span>` : `<span class="uit">${esc(STATUSSEN[g.status] || g.status)}</span>`}</span>`;
    const tekst = `${titel ? `<em>${esc(titel)}</em> in ` : "In "}${esc(t.naam)}${t.naam.includes(t.plaats) ? "" : `, ${esc(t.plaats)}`}`;
    const label = `<span class="wat">${esc(x.soort)}</span>`;
    const inhoud = foto
      ? `<img src="${esc(foto.bestand)}" alt="" loading="lazy"${uitsnede(foto, 1.72)}${foto.maker ? ` title="Foto: ${esc(foto.maker)}"` : ""}><span class="tekst">${label}<b>${esc(artistNames(g.voorstelling))}</b>${titel ? `<i class="titel">${esc(titel)}</i>` : ""}${voet}</span>`
      : `${label}<b>${esc(artistNames(g.voorstelling))}</b><p>${tekst}</p>${voet}`;
    return `<li><a class="pi ${klassen}${foto ? " foto" : ""} tickets" href="${esc(metUtm(g.bron))}" target="_blank" rel="noopener nofollow"${ticketData(g)} style="--c:${kleur};--r:${r}deg;${extra}"><span class="vlak" aria-hidden="true"></span>${inhoud}<span class="visually-hidden"> (${esc(x.soort)}: ${esc(artistNames(g.voorstelling))} op ${fmt.full(g.datum)} in ${esc(t.naam)}; externe website, opent in een nieuw tabblad)</span></a></li>`;
  }
  function netBinnenBlok({ kop = "h2", link = true, klein = false } = {}) {
    const items = netBinnenItems();
    if (!items.length) return "";
    return `<section class="block wrap net-binnen${klein ? " kleine-kop" : ""}" aria-labelledby="net-binnen-titel">
  <div class="wall-head"><${kop} id="net-binnen-titel">Dit speelt er</${kop}>${link ? `<p><a href="/nieuws/">Alles in nieuws</a></p>` : ""}</div>
  <ul class="memo">${items.map(postit).join("")}</ul>
</section>`;
  }

  // Tijdlijn op /nieuws/: berichten, nieuwe voorstellingen per dag en premières van de afgelopen tijd, nieuwste eerst.
  function tijdlijnItems() {
    const van = plusDagen(db.today, -60);
    const rijen = [];
    for (const n of db.nieuws) if (n.datum >= van) rijen.push({ soort: "nieuws", datum: n.datum, titel: `<a href="${nieuwsPad(n)}">${esc(n.titel)}</a>`, tekst: esc(n.alineas[0]), link: [nieuwsPad(n), "Lees meer →"] });
    for (const [d, l] of nieuwOpDag) {
      if (d < van) continue;
      const namen = l.map((v) => { const p = voorstellingPad.get(v.id) || artiestPad(v.artiesten[0]); return `<a href="${p}">${esc(artistNames(v.id))}</a>${echteTitel(v.id) ? ` (<em>${esc(echteTitel(v.id))}</em>)` : ""}`; });
      rijen.push(l.length === 1
        ? { soort: "nieuw", datum: d, titel: `${esc(artistNames(l[0].id))} staat in de agenda`, tekst: `Nieuw: ${namen[0]}.`, link: [voorstellingPad.get(l[0].id) || artiestPad(l[0].artiesten[0]), "Speellijst →"] }
        : { soort: "nieuw", datum: d, titel: `${l.length} nieuwe voorstellingen in de agenda`, tekst: `${bulkDag(d) ? "Er kwamen nieuwe theaters en speellijsten bij. " : ""}Onder meer ${opsomming(namen.slice(0, 6))}.`, link: null });
    }
    // Premières die net geweest zijn (uit het archief), één per voorstelling.
    const gehad = new Set();
    for (const g of db.gigs.filter((g) => g.soort === "première" && g.datum >= van && g.datum < db.today && geenKind(g) && V.get(g.voorstelling).artiesten.length).sort((a, b) => a.datum.localeCompare(b.datum))) {
      if (gehad.has(g.voorstelling)) continue;
      gehad.add(g.voorstelling);
      const t = T.get(g.theater), titel = echteTitel(g.voorstelling);
      const p = voorstellingPad.get(g.voorstelling) || artiestPad(V.get(g.voorstelling).artiesten[0]);
      rijen.push({ soort: "premiere", datum: g.datum, titel: `${esc(artistNames(g.voorstelling))}${titel ? `: première van <em>${esc(titel)}</em>` : " in première"}`, tekst: `In ${esc(t.naam)}, ${esc(t.plaats)}.`, link: [p, "Speellijst →"] });
    }
    const volgorde = { nieuws: 0, premiere: 1, nieuw: 2 };
    return rijen.sort((a, b) => b.datum.localeCompare(a.datum) || volgorde[a.soort] - volgorde[b.soort]);
  }
  const TIJDLIJN_LABEL = { nieuws: "Nieuws", nieuw: "Nieuw", premiere: "Première" };

  function nieuwsPagina() {
    const rijen = tijdlijnItems();
    const filters = [["", "Alles"], ["nieuws", "Nieuws"], ["premiere", "Premières"], ["nieuw", "Nieuw in de agenda"]].filter(([k]) => !k || rijen.some((r) => r.soort === k));
    const body = `<section class="block wrap nieuws-kop ruim-boven" aria-labelledby="t"><div class="block-head"><h1 id="t">Nieuws</h1><p>Nieuws vanuit de theaters of van de artiesten zelf. Premières, eerste try-outs en nieuwe voorstellingen.</p></div></section>
${netBinnenBlok({ link: false, klein: true })}
${podcastRij()}
<section class="block wrap tijdlijn kleine-kop" aria-labelledby="tijdlijn-titel" data-tijdlijn>
  <div class="wall-head"><h2 id="tijdlijn-titel">Tijdlijn</h2></div>
  <div class="tijdlijn-filters" role="group" aria-label="Filter de tijdlijn" hidden>${filters.map(([k, n], i) => `<button type="button" data-soort="${k}" aria-pressed="${i === 0}">${n}</button>`).join("")}</div>
  <ol class="tijdlijn-lijst">${rijen.map((r) => `
    <li data-soort="${r.soort}"><time class="d" datetime="${r.datum}"><b>${fmt.day(r.datum)}</b><small>${esc(fmt.monthShort(r.datum))}${r.datum.slice(0, 4) !== db.today.slice(0, 4) ? ` ${r.datum.slice(0, 4)}` : ""}</small></time><span class="tl-label tl-${r.soort}">${TIJDLIJN_LABEL[r.soort]}</span><div><h3>${r.titel}</h3><p>${r.tekst}</p></div>${r.link ? `<a class="tl-link" href="${r.link[0]}">${r.link[1]}</a>` : "<span></span>"}</li>`).join("")}
  </ol>
</section>`;
    const desc = zinnen("Nieuws uit de cabaret- en comedyagenda: premières, eerste try-outs en nieuwe voorstellingen in Nederland en België.", "Elke dag bijgewerkt.");
    return layout({ title: "Nieuws over cabaret en comedy: premières en try-outs", description: desc, path: "/nieuws/", section: "nieuws", body,
      schema: { type: "CollectionPage", kruimels: [["Nieuws", "/nieuws/"]], hoofd: lijstLd(db.nieuws.map((n) => [n.titel, nieuwsPad(n)])) } });
  }

  function nieuwsBericht(n) {
    const a = n.artiest && A.get(n.artiest), t = n.theater && T.get(n.theater);
    // Met voorstelling (id) het beeld van die voorstelling bovenaan, anders dat van de artiest (verzoek van de eigenaar, december 2026).
    const metFoto = nieuwsFoto(n);
    const lijst = a ? db.gigsForArtist(a.id) : t ? db.gigsForTheater(t.id) : [];
    const verder = [
      ...(a && (lijst.length || a.nietOpTournee) ? [[`${a.naam}: speellijst en meer`, artiestPad(a.id)]] : []),
      ...(t && lijst.length ? [[`Programma van ${t.naam}`, `/theaters/${t.id}/`]] : []),
      ...(n.meer ? [n.meer] : []),
    ];
    const body = `<article class="block wrap nieuws-bericht">
  <p class="nb-meta"><span class="tl-label tl-nieuws">Nieuws</span> <time datetime="${n.datum}">${esc(fmt.full(n.datum))}</time></p>
  <h1>${esc(n.titel)}</h1>
  ${metFoto ? `<figure class="nb-foto${metFoto.foto.hoogte > metFoto.foto.breedte ? " staand" : ""}"><img src="${esc(metFoto.foto.bestand)}" alt="${esc(metFoto.foto.alt)}"${metFoto.foto.maker ? ` title="Foto: ${esc(metFoto.foto.maker)}"` : ""}${metFoto.foto.breedte ? ` width="${metFoto.foto.breedte}" height="${metFoto.foto.hoogte}"` : ""} loading="eager" decoding="async" fetchpriority="high"></figure>` : ""}
  <div class="prose">${n.alineas.map((p) => `<p>${esc(p)}</p>`).join("")}
  <p class="nb-bron">Bron: ${n.bronnen.map(([naam, url]) => `<a href="${esc(url)}" rel="noopener">${esc(naam)}</a>`).join(", ")}</p>
  ${verder.length ? `<ul class="nb-verder">${verder.map(([naam, p]) => `<li><a href="${esc(p)}">${esc(naam)} →</a></li>`).join("")}</ul>` : ""}
  <p><a href="/nieuws/">← Al het nieuws</a></p></div>
  ${metFoto ? fotoCredit(metFoto.foto) : ""}
</article>`;
    return layout({ title: n.titel, description: zinnen(...n.alineas.join(" ").split(/(?<=\.)\s+/)), path: nieuwsPad(n), section: "nieuws", body,
      schema: { type: "WebPage", foto: metFoto, kruimels: [["Nieuws", "/nieuws/"], [n.titel, nieuwsPad(n)]], hoofd: { "@id": URL(nieuwsPad(n)) + "#bericht" },
        extra: [{ "@type": "NewsArticle", "@id": URL(nieuwsPad(n)) + "#bericht", headline: n.titel, datePublished: n.datum, dateModified: n.gewijzigd || n.datum, url: URL(nieuwsPad(n)), mainEntityOfPage: { "@id": URL(nieuwsPad(n)) + "#pagina" }, inLanguage: "nl", publisher: { "@id": ORG_ID }, author: { "@id": ORG_ID }, isBasedOn: n.bronnen.map(([, url]) => url),
          // Google wil bij een nieuwsbericht een beeld: het eigen beeld, anders de foto van de artiest, anders het deelbeeld.
          image: URL(metFoto?.foto.bestand || (a?.foto ? a.foto.bestand : "/deelafbeelding.png")),
          ...(a ? { about: { "@type": "Person", name: a.naam, url: URL(artiestPad(a.id)) } } : t ? { about: { "@type": "Place", name: t.naam } } : {}) }] } });
  }

  // Zoekbalk naar /agenda/?q=… en snelkoppelingen met het aantal voorstellingen (een tegel zonder voorstellingen valt
  // weg): in het gele vlak op de homepage en, zonder geel, bovenaan /alle-cabaretiers/ (verzoek van de eigenaar, november 2026).
  // Elk bezoek een andere kleur voor het kopvlak (homepage en /agenda/), nooit twee keer achter elkaar dezelfde
  // (verzoek van de eigenaar, november 2026). Het script staat vóór het vlak, zodat de kleur er meteen is.
  // Het kopvlak heeft één vaste kleur (geel, in donker paars; verzoek van de eigenaar 13 december 2026), uit de CSS.
  const KOP_KLEUR = "";
  // Zoekveld met het vergrootglas vooraan en de knop "zoeken" achter een stippellijn (optie C, verzoek van de eigenaar, november 2026).
  function zoekFormulier(id = "home-q", voorbeeld = "Peter Pannekoek, Utrecht of Carré") {
    return `<div class="home-zoek-rij">
      <form class="home-zoek" action="/agenda/" method="get" role="search">
        <label for="${id}" class="visually-hidden">Zoek op artiest, voorstelling, plaats of theater</label>
        <span class="vg">${ICON_ZOEK}</span>
        <input id="${id}" name="q" type="search" autocomplete="off" placeholder="${esc(voorbeeld)}" required>
        <button type="submit">zoeken</button>
      </form>
    </div>`;
  }
  // Tegels met "in de buurt" vooraan, met het vizier (verzoek van de eigenaar, november 2026).
  function snelkoppelingen() {
    const nOudejaars = up.filter((g) => heeftGenre(g, "oudejaarsconference")).length;
    const snel = [
      ["In de buurt", "/in-de-buurt/?locatie=1", "met je locatie"],
      ["Vanavond", "/vanavond/", up.filter((g) => g.datum === vandaagDag).length],
      ["Dit weekend", "/dit-weekend/", weekendLijst(up).length],
      ["Oudejaars", genrePad("oudejaarsconference"), GENRES.oudejaarsconference ? nOudejaars : 0],
      ["Try-outs", "/agenda/try-outs/", tryoutLijst.length],
      ["Premières", "/agenda/premieres/", premiereLijst.length],
      // De maanden van de maandenbalk erachter (verzoek van de eigenaar, december 2026; tot dan een eigen blok).
      ...balkMaanden.map((m) => [`${kortMaand(m)} ${m.slice(0, 4)}`, `/agenda/${maandId(m)}/`, perMaand(m).length]),
    ].filter(([, , n]) => n).map(([t, u, n]) => [t, u, typeof n === "number" ? plural(n, "voorstelling", "voorstellingen") : n]);
    return `<nav class="month-nav home-snel" aria-label="Snel naar">${snel.map(([t, u, n]) => `<a href="${u}"><b>${u.startsWith("/in-de-buurt/") ? ICON.locatie : ""}${t}</b><span>${n}</span></a>`).join("")}</nav>`;
  }

  function home() {

    const nu = nuInTheater();
    const zalen = theaterKaartjes();
    const clubs = comedyclubs();
    // Voorstellingen die binnenkort in première gaan, als rij onder de snelkoppelingen (verzoek van de eigenaar, 25 december 2026).
    const premiereIds = new Set(up.filter((g) => g.soort === "première" && g.status !== "geannuleerd").map((g) => g.voorstelling));
    const premieres = premiereIds.size ? nuInTheater(() => true, (v) => premiereIds.has(v.id), { premiere: true }) : "";
    // Kindervoorstellingen met een affiche, als rij onder de podcasts (verzoek van de eigenaar, 25 december 2026).
    const kinder = GENRES.kindervoorstellingen ? nuInTheater(() => true, (v) => genresVanV(v).includes("kindervoorstellingen"), { zonderTitel: true }) : "";
    // Elk bezoek een andere kleur voor het kopvlak, nooit twee keer achter elkaar dezelfde (verzoek van de eigenaar,
    // november 2026). Het script staat vóór het vlak, zodat de kleur er meteen is; de vorige keuze staat in de browser.
    const kopKleur = KOP_KLEUR;
    const body = `
${kopKleur}
<div class="home-kop">
<section class="wrap home-intro" aria-labelledby="home-titel">
  <div class="home-intro-grid">
    <div>
      <h1 id="home-titel">Alle cabaretiers bij elkaar, <em>dat is lachen</em></h1>
      <p class="intro">De speellijsten van alle Nederlandse en Vlaamse cabaretiers en comedians, dagelijks bijgewerkt. Zoek je favoriete cabaretier, kijk wat er vanavond speelt of vind een voorstelling bij jou in de buurt.</p>
      ${zoekFormulier()}
    </div>
    <dl class="home-cijfers" aria-label="De agenda in cijfers">
      <div><dt>voorstellingen</dt><dd>${tellers.speeldata.toLocaleString("nl-NL")}</dd></div>
      <div><dt>artiesten</dt><dd>${tellers.artiesten}</dd></div>
      <div><dt>theaters</dt><dd>${tellers.zalen}</dd></div>
    </dl>
    ${BOL.some((b) => b.homepage) ? `<div class="home-bol">${bolBlok({ thuis: "home" })}</div>` : ""}
  </div>
</section>
${nu ? `<section class="wall" aria-labelledby="nu-title">
  <div class="wrap wall-head">
    <h2 id="nu-title">Nu in het theater</h2>
    <p><a href="/agenda/">De volledige agenda</a></p>
  </div>
  ${strip("strip-nu", "Voorstellingen die nu in het theater staan", nu)}
</section>` : ""}
</div>
<section class="wrap home-snel-blok kleine-kop" aria-labelledby="snel-title">
  <div class="wall-head"><h2 id="snel-title">Voorstellingen</h2></div>
  ${snelkoppelingen()}
</section>
${premieres ? `
<section class="wall wall-premiere" aria-labelledby="premiere-title">
  <div class="wrap wall-head">
    <h2 id="premiere-title">Binnenkort in première</h2>
    <p><a href="/agenda/premieres/" aria-label="Alle premières">Premières</a></p>
  </div>
  ${strip("strip-premiere", "Binnenkort in première", premieres)}
</section>` : ""}

${zalen ? `
<section class="wall wall-zalen" aria-labelledby="zalen-title">
  <div class="wrap wall-head">
    <h2 id="zalen-title">Theaters</h2>
    <p><a href="/theaters/">Alle theaters</a></p>
  </div>
  ${strip("strip-zalen", "Theaters met de meeste voorstellingen", zalen)}
</section>` : ""}
${/* De boekenplank onder de rij Theaters, op de computer en de telefoon (verzoek van de eigenaar 25 december 2026). */ ""}
${lachendLezen("onder")}
${clubs.length ? `
<section class="wall wall-zalen kleine-kop" aria-labelledby="clubs-title">
  <div class="wrap wall-head">
    <h2 id="clubs-title">Comedy Clubs</h2>
    <p><a href="/comedy-clubs/">Alle comedyclubs</a></p>
  </div>
  ${strip("strip-clubs", "Comedyclubs met de meeste voorstellingen", kaartenRij(clubKaartItems(clubs), clubKleur, clubOfKeten))}
</section>` : ""}
${festivalsMetData.length ? `
<section class="wall wall-zalen kleine-kop" aria-labelledby="festivals-title">
  <div class="wrap wall-head">
    <h2 id="festivals-title">Festivals</h2>
    <p><a href="/festivals/">Alle festivals</a></p>
  </div>
  ${strip("strip-festivals", "Cabaretfestivals, de eerstvolgende voorop", kaartenRij(festivalsMetData, ({ f }) => festivalKleur(f), festivalKaart))}
</section>` : ""}
${/* Genres en Zoek in de buurt onder Festivals (verzoek van de eigenaar 25 december 2026). */ ""}
${GENRE_PAGINAS.length ? `
<section class="block wrap kies-blok kleine-kop" aria-labelledby="genres-title">
  <div class="wall-head"><h2 id="genres-title">Genres</h2></div>
  ${genreNav()}
</section>` : ""}
<section class="block wrap kies-blok kleine-kop" aria-labelledby="plaats-title">
  <div class="wall-head"><h2 id="plaats-title">Zoek in de buurt</h2><p><a href="/plaatsen/">Alle plaatsen</a></p></div>
  ${plaatsNav({ buurt: true })}
</section>
${podcastRij()}
${streamRij()}
${kinder ? `
<section class="wall wall-kinder kleine-kop" aria-labelledby="kinder-title">
  <div class="wrap wall-head">
    <h2 id="kinder-title">Voor de kleintjes</h2>
    <p><a href="${genrePad("kindervoorstellingen")}">Alle kindervoorstellingen</a></p>
  </div>
  ${strip("strip-kinder", "Kindervoorstellingen in het theater", kinder)}
</section>` : ""}
${netBinnenBlok()}

${uitgelichtBlok("home") ? `<div class="wrap">${uitgelichtBlok("home")}</div>` : ""}

<section class="block wrap" aria-labelledby="over-titel">
  <div class="seo-tekst prose over-blok">
    <h2 id="over-titel">Over cabaretiers.com</h2>
    <p>Cabaretiers.com is de theateragenda voor cabaret en comedy in Nederland en België. Elke nacht verzamelen we de speellijsten van theaters, comedyclubs en artiesten, zodat je op één plek ziet wie waar speelt: van avondvullend cabaret in de schouwburg tot stand-up in een comedyclub, festivals, open mics en komisch toneel.</p>
    <p>Nu staan er ${tellers.speeldata.toLocaleString("nl-NL")} voorstellingen in de agenda, van ${tellers.artiesten} artiesten in ${tellers.zalen} theaters. Bij elke voorstelling brengt de knop <em>Tickets</em> je naar de site van het theater of de artiest, waar je kaarten koopt. Cabaretiers.com verkoopt zelf geen kaarten.</p>
    <p>Speel je zelf, of programmeer je een zaal? Mail je speellijst naar <a href="mailto:${SITE.email}">${SITE.email}</a>. <a href="/over/">Meer over de agenda</a></p>
  </div>
</section>`;
    return layout({ path: "/", section: null, body, schema: { hoofd: { "@id": ORG_ID } } });
  }

  // Week van een datum: maandag als begin (ISO-datum).
  const maandagVan = (iso) => { const d = new Date(iso + "T12:00:00Z"); return new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10); };

  // Alle komende voorstellingen in een compact bestand (/agenda/alles.js, inhoud JSON) voor /agenda/: agenda.js laadt
  // daaruit alles na de eerste week en zoekt erin. Artiesten, zalen en voorstellingen staan er één keer in;
  // de rijen verwijzen ernaar met een volgnummer. Kleuren, iconen en namen zijn al klaar voor de pagina.
  // Versie in het adres van /agenda/alles.js: een vingerafdruk van de inhoud. Zo haalt een browser het bestand opnieuw
  // zodra er iets verandert (ook als het aantal voorstellingen gelijk blijft, zoals toen de coördinaten erbij kwamen).
  let allesVersieCache;
  const allesVersie = () => (allesVersieCache ??= createHash("sha1").update(JSON.stringify(agendaData())).digest("hex").slice(0, 10));
  function agendaData() {
    const ai = new Map(), zi = new Map(), vi = new Map(), a = [], z = [], v = [];
    const nr = (map, lijst, id, maak) => { if (!map.has(id)) { map.set(id, lijst.length); lijst.push(maak()); } return map.get(id); };
    const rijen = up.map((g) => {
      const vs = V.get(g.voorstelling), t = T.get(g.theater);
      const vn = nr(vi, v, g.voorstelling, () => [
        vs.artiesten.map((id) => nr(ai, a, id, () => [artiestPad(id), A.get(id).naam])),
        vs.titel, echteTitel(g.voorstelling) || "", voorstellingPad.get(g.voorstelling) || "", vs.genre, ink(leadInk(g.voorstelling)), vs.ookGenres || [], gigFotoGegevens(g.voorstelling),
      ]);
      // Met de coördinaten van de plaats (voor /in-de-buurt/), of leeg als die onbekend zijn.
      const zn = nr(zi, z, g.theater, () => [t.id, t.naam, t.plaats, plaatsId(t.plaats), LANDEN[t.land], ...(geoPlaats(t.plaats, t.land) || [])]);
      return [g.datum, g.tijd || "", vn, zn, g.status, g.soort || "", metUtm(g.bron), g.opmerking || ""];
    });
    return { iconen: { extern: ICON.extern, doubt: ICON.doubt, sold: ICON.sold, pin: ICON.pin }, statussen: STATUSSEN, genres: Object.fromEntries(Object.keys(GENRES).map((g) => [g, genreLabel(g)])), a, z, v, r: rijen }; // labels bij één voorstelling
  }

  function agendaIndex() {
    // Eerst de lopende week (vandaag t/m zondag; zijn dat maar één of twee dagen, dan tot en met de zondag erna).
    let tot = new Date(new Date(maandagVan(db.today) + "T12:00:00Z").getTime() + 6 * 864e5).toISOString().slice(0, 10);
    if ((new Date(tot) - new Date(db.today)) / 864e5 < 2) tot = new Date(new Date(tot + "T12:00:00Z").getTime() + 7 * 864e5).toISOString().slice(0, 10);
    const eerste = up.filter((g) => g.datum <= tot);
    const overzicht = agendaOverzicht();
    // Kop in een gekleurd vlak zoals op de homepage (andere kleur per bezoek, bolletjesraster), met zoeken en filters
    // erin (de rij periodes is in december 2026 op verzoek van de eigenaar weggehaald); de stippellijn eronder gaat over in de lijst (verzoek van de eigenaar, november 2026).
    const body = `${KOP_KLEUR}
    <div class="home-kop agenda-kop">
    <section class="wrap" aria-labelledby="t">
      <div class="block-head"><h1 id="t">Agenda</h1><p>${plural(tellers.speeldata, "voorstelling", "voorstellingen")} in ${plural(tellers.zalen, "zaal", "zalen")}</p></div>
      ${filters(up, { afstand: true, icoon: true, datum: true })}
    </section>
    </div>
    <section class="block wrap agenda-lijst">
      ${uitgelichtBlok("agenda")}
      <div id="gigs" data-alles="/agenda/alles.js?v=${allesVersie()}" data-tot="${tot}" data-totaal="${up.length}">${monthGroups(eerste)}</div>
      ${leegBlok}
      <p class="meer-weken" id="laad-meer" hidden><button type="button" class="btn" id="laad-week">Toon alle volgende voorstellingen</button></p>
      <p class="more" id="naar-maand"><a class="btn" href="/agenda/${maandId(maanden[0])}/">Verder in ${maandNaam(maanden[0])}</a></p>
      ${GENRE_PAGINAS.length ? `<section class="genre-plaatsen" aria-labelledby="genre-titel">
        <h2 class="sub-head" id="genre-titel">Per genre</h2>
        <p class="genre-plaats-top">${GENRE_PAGINAS.map((g) => `<a href="${genrePad(g)}">${esc(GENRE_INFO[g].kop)} <span>${genreLijst(g).length}</span></a>`).join("")}${tryoutLijst.length ? `<a href="/agenda/try-outs/">Try-outs <span>${tryoutLijst.length}</span></a>` : ""}${premiereLijst.length ? `<a href="/agenda/premieres/">Premières <span>${premiereLijst.length}</span></a>` : ""}</p>
      </section>` : ""}
      <section class="seo-tekst prose" aria-labelledby="over-titel">
        <h2 id="over-titel">Cabaret- en theatervoorstellingen</h2>
        ${overzicht.tekst.join("\n        ")}
      </section>
      ${faqHtml(overzicht.vragen, "Veelgestelde vragen over de agenda")}
    </section>`;
    return layout({ title: "Cabaret- en comedyagenda Nederland en België", description: kort(`Alle ${tellers.speeldata.toLocaleString("nl-NL")} aankomende cabaret- en comedyvoorstellingen in Nederland en België, week voor week. Zoek op artiest, plaats of theater.`), path: "/agenda/", section: "agenda", body, schema: { type: "CollectionPage", kruimels: [["Agenda", "/agenda/"]], extra: [...eventsLd(eerste), faqLd(overzicht.vragen, "/agenda/")] } });
  }

  // Een maand per week (maandag t/m zondag, binnen de maand), met een weekkeuze bovenaan. Zonder
  // JavaScript staan alle weken onder elkaar; agenda.js toont eerst één week met een knop voor de rest.
  function weekGroepen(list, m) {
    const laatste = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).toISOString().slice(0, 10);
    const weekVan = (iso) => {
      const d = new Date(iso + "T12:00:00Z"), ma = new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10);
      return ma < m + "-01" ? m + "-01" : ma;
    };
    const zondag = (w) => new Date(new Date(w + "T12:00:00Z").getTime() + (6 - (new Date(w + "T12:00:00Z").getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10);
    const dagen = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5) + 1;
    // Een stukje week van één of twee dagen aan het begin of eind van de maand hoort bij de week ernaast.
    let eersteEind = zondag(m + "-01");
    const begin = (iso) => {
      let w = weekVan(iso);
      if (w === m + "-01" && dagen(w, eersteEind) <= 2) w = m + "-01";
      return w;
    };
    const kaal = [];
    for (const g of list) kaal.push([begin(g.datum), g]);
    const sleutels = [...new Set(kaal.map(([w]) => w))];
    const samen = new Map(sleutels.map((w) => [w, w]));
    if (sleutels.length > 1 && dagen(sleutels[0], zondag(sleutels[0])) <= 2 && sleutels[0] === m + "-01") samen.set(sleutels[1], sleutels[0]);
    const lw = sleutels.at(-1);
    if (sleutels.length > 1 && dagen(lw, laatste) <= 2 && zondag(lw) > laatste) samen.set(lw, samen.get(sleutels.at(-2)));
    const weken = new Map();
    for (const [w0, g] of kaal) {
      const w = samen.get(w0);
      if (!weken.has(w)) weken.set(w, []);
      weken.get(w).push(g);
    }
    const label = (w) => {
      const items = weken.get(w), eindDatum = items.at(-1).datum;
      let eind = zondag(w); if (eind > laatste) eind = laatste;
      if (zondag(eindDatum) !== zondag(w) || eindDatum > eind) eind = zondag(eindDatum) > laatste ? laatste : zondag(eindDatum);
      // De eerste week begint bij de eerste voorstelling (op de lopende maand is dat vandaag of later).
      const start = w === [...weken.keys()][0] ? items[0].datum : w;
      return eind === start ? fmt.dayMonth(start) : `${fmt.day(start)} – ${fmt.dayMonth(eind)}`;
    };
    const nav = `<nav class="week-nav" aria-label="Kies een week">${[...weken].map(([w, items]) => `<a href="#week-${w}"><b>${label(w)}</b><span>${items.length}</span></a>`).join("")}</nav>`;
    const groepen = [...weken].map(([w, items]) =>
      `<section class="month-group week-groep" id="week-${w}" data-week="${esc(label(w))}"><h3>${label(w)} <small>${plural(items.length, "voorstelling", "voorstellingen")}</small></h3>${items.map((g) => gigRow(g)).join("")}</section>`).join("");
    return { nav, groepen };
  }

  function agendaMaand(m) {
    const list = perMaand(m);
    const i = maanden.indexOf(m);
    const vorige = maanden[i - 1], volgende = maanden[i + 1];
    const weken = weekGroepen(list, m);
    // Kop in het gele kleurvlak zoals /agenda/ (verzoek van de eigenaar 23 december 2026): kruimelpad, titel en aantal, de maanden,
    // zoeken en filters als ronde knopjes; onder de stippellijn de weken en de lijst.
    const body = `${KOP_KLEUR}
    <div class="home-kop agenda-kop maand-kop"><!--kruimelpad-->
    <section class="wrap" aria-labelledby="t">
      <div class="block-head"><h1 id="t">${maandNaam(m)}</h1><p>${plural(list.length, "voorstelling", "voorstellingen")}</p></div>
      ${maandNav(m)}
      ${filters(list, { afstand: true, icoon: true })}
    </section>
    </div>
    <section class="block wrap maand-lijst" aria-label="Voorstellingen in ${maandNaam(m)}">
      ${uitgelichtBlok("agenda")}
      ${weken.nav}
      <div id="gigs" data-per-week>${weken.groepen}</div>
      <p class="meer-weken" id="meer-weken" hidden><button type="button" class="btn" id="volgende-week"></button></p>
      ${leegBlok}
      <p class="pager">${vorige ? `<a class="btn ghost" href="/agenda/${maandId(vorige)}/">${ICON.prev}${maandNaam(vorige)}</a>` : "<span></span>"}${volgende ? `<a class="btn ghost" href="/agenda/${maandId(volgende)}/">${maandNaam(volgende)}${ICON.next}</a>` : ""}</p>
    </section>`;
    const maandNamen = telPer(list.filter((g) => V.get(g.voorstelling).artiesten.length), (g) => V.get(g.voorstelling).artiesten[0]).slice(0, 3).map(([id]) => A.get(id).naam);
    return layout({ title: `Cabaret en comedy in ${maandNaam(m)}`, description: zinnen(`Alle ${list.length} cabaret- en comedyvoorstellingen in ${maandNaam(m)} in Nederland en België, week voor week.`, maandNamen.length ? `Met onder meer ${opsomming(maandNamen)}.` : "", "Met tijden, zalen en kaarten."), path: `/agenda/${maandId(m)}/`, section: "agenda", body, schema: { type: "CollectionPage", kruimels: [["Agenda", "/agenda/"], [maandNaam(m), `/agenda/${maandId(m)}/`]], extra: eventsLd(list) } });
  }

  // Kaart van Nederland en Vlaanderen (met Brussel): de Waalse provincies vallen weg en de kaart is bijgesneden tot de
  // rest. Gebruikt op /plaatsen/ en in de kop van de plaatspagina's.
  let vlKaart = null;
  function vlaanderenKaart() {
    if (vlKaart) return vlKaart;
    const WALLONIE = new Set(["Henegouwen", "Luik", "Luxemburg", "Namen", "Waals-Brabant"]);
    const provs = PROVINCIES.filter((q) => !WALLONIE.has(q.naam));
    const getallen = provs.flatMap((q) => [...q.d.matchAll(/(-?[\d.]+)[ ,](-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]));
    const rand = 12, vx = Math.min(...getallen.map((g) => g[0])) - rand, vy = Math.min(...getallen.map((g) => g[1])) - rand;
    const vb = Math.max(...getallen.map((g) => g[0])) + rand - vx, vh = Math.max(...getallen.map((g) => g[1])) + rand - vy;
    const xy = ([lat, lon]) => [(lon - KAART.lon0) * KAART.k * KAART.schaal, (KAART.lat1 - lat) * KAART.schaal];
    const viewBox = `${vx.toFixed(0)} ${vy.toFixed(0)} ${vb.toFixed(0)} ${vh.toFixed(0)}`;
    return (vlKaart = { provs, vx, vy, vb, vh, xy, viewBox });
  }

  function plaatsIndex() {
    // Kop in het wisselende kleurvlak zoals /theaters/ en /artiesten/ (optie C, verzoek van de eigenaar november 2026),
    // een kaart van Nederland en Vlaanderen met een klikbare stip per plaats (groter = meer voorstellingen) en de
    // top 12, daaronder een compacte lijst per land en letter (vet vanaf 50 voorstellingen).
    const items = plaatsen.map((p) => ({ p, land: landVanPlaats(p), n: perPlaats(p).length, zalen: zalenMetData.filter((t) => t.plaats === p) }));
    const letter = (n) => { const c = n.replace(/^'s-/, "").normalize("NFD")[0].toUpperCase(); return /[A-Z]/.test(c) ? c : "#"; };
    const lijsten = Object.keys(LANDEN).map((land) => {
      const hier = items.filter((x) => x.land === land);
      if (!hier.length) return "";
      const groepen = new Map();
      for (const x of hier) { const l = letter(x.p); if (!groepen.has(l)) groepen.set(l, []); groepen.get(l).push(x); }
      return `<div class="plaats-land" id="land-${land.toLowerCase()}"><h2>${LANDEN[land]} <small>${plural(hier.length, "plaats", "plaatsen")}</small></h2>${[...groepen].sort(([a], [b]) => a.localeCompare(b)).map(([l, xs]) => `<section class="stad plaats-letter"><h3><span data-nosnippet>${l}</span></h3><ul>${xs.map((x) =>
        `<li data-zoek="${esc([x.p, ...x.zalen.map((t) => t.naam)].join(" ").toLowerCase())}"${x.n >= 50 ? ' class="groot"' : ""}><a href="${plaatsPad(x.p)}"><span class="pn">${esc(x.p)}</span><span class="pc">${x.n}</span></a></li>`).join("")}</ul></section>`).join("")}</div>`;
    }).join("");
    // De zoekbalk staat boven de lijst van alle plaatsen, de knop In de buurt in het kleurvlak (verzoek van de eigenaar,
    // november 2026).
    const gereedschap = `<div class="az-tools plaats-zoek">
        <div class="field search">
          <label for="f-plaatsnaam">Zoek een plaats of zaal</label>
          <input id="f-plaatsnaam" type="search" autocomplete="off" placeholder="Bijvoorbeeld: Leiden of Kattendans">
        </div>
      </div>`;
    const grootste = [...items].sort((x, y) => y.n - x.n);
    let kaart = "";
    {
      const { provs, vx, vy, vb, vh, xy, viewBox } = vlaanderenKaart();
      const met = items.map((x) => ({ ...x, c: geoPlaats(x.p, x.land) })).filter((x) => x.c && xy(x.c)[1] <= vy + vh).sort((a, b) => b.n - a.n);
      const max = met[0]?.n || 1;
      const straal = (n) => Math.max(5, 40 * Math.sqrt(n / max));
      const stippen = [...met].reverse().map((x) => { const [cx, cy] = xy(x.c); return `<a href="${plaatsPad(x.p)}"><circle class="pk-stip" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${straal(x.n).toFixed(1)}" style="${ink(plaatsKleur(x.p))}"><title>${esc(x.p)}: ${plural(x.n, "voorstelling", "voorstellingen")}</title></circle></a>`; }).join("");
      const bezet = [];
      const labels = [];
      for (const x of met.slice(0, 40)) {
        if (labels.length >= 16) break;
        const [cx, cy] = xy(x.c), r = straal(x.n), b = 15 * x.p.length + 8, h = 32;
        const vak = [{ x0: cx + r + 6, x1: cx + r + 6 + b, kant: "start" }, { x0: cx - r - 6 - b, x1: cx - r - 6, kant: "end" }]
          .map((v) => ({ ...v, y0: cy - h / 2, y1: cy + h / 2 })).filter((v) => v.x0 > vx && v.x1 < vx + vb)
          .find((v) => !bezet.some((o) => v.x0 < o.x1 && v.x1 > o.x0 && v.y0 < o.y1 && v.y1 > o.y0));
        if (!vak) continue;
        bezet.push(vak, { x0: cx - r, x1: cx + r, y0: cy - r, y1: cy + r });
        labels.push(`<text x="${(vak.kant === "start" ? vak.x0 + 2 : vak.x1 - 2).toFixed(1)}" y="${(cy + 10).toFixed(1)}" text-anchor="${vak.kant}">${esc(x.p)}</text>`);
      }
      kaart = `<section class="wrap plaats-kaart" aria-labelledby="kaart-titel">
        <div class="pk-kaart"><svg viewBox="${viewBox}" role="img" aria-label="Kaart van Nederland en Vlaanderen met een stip per plaats">
          <g class="pk-provincies">${provs.map((q) => `<path class="pk-${q.land.toLowerCase()}" d="${q.d}"/>`).join("")}${MEREN.map((m) => `<path class="pk-meer" d="${m.d}"/>`).join("")}</g>
          <g>${stippen}</g><g class="pk-labels" aria-hidden="true">${labels.join("")}</g></svg></div>
        <div class="pk-top"><h2 id="kaart-titel">Voorstellingen op de kaart</h2><p>Hoe groter de stip, hoe meer voorstellingen. Klik op een stip voor de plaats.</p>
          <ol>${grootste.slice(0, 12).map((x) => `<li><a href="${plaatsPad(x.p)}"><span class="pk-bol" style="${ink(plaatsKleur(x.p))}"></span>${esc(x.p)}</a><span>${x.n}</span></li>`).join("")}</ol></div>
      </section>`;
    }
    const body = `${KOP_KLEUR}
    <div class="home-kop agenda-kop zalen-kop plaatsen-kop">
    <section class="wrap" aria-labelledby="t">
      <div class="block-head"><h1 id="t">Plaatsen</h1><p>Cabaret en comedy in ${items.length} plaatsen in Nederland en België. Kies je plaats en zie wat er bij jou in de buurt speelt.</p></div>
      <p class="plaats-buurt"><a class="zalen-buurt" href="/in-de-buurt/?locatie=1">${ICON.locatie}In de buurt</a></p>
    </section>
    </div>
    ${kaart}
    <section class="block wrap plaatsen-blok" aria-label="Alle plaatsen">
      <h2 class="sub-head">Alle plaatsen</h2>
      ${gereedschap}
      <div class="plaatsen-lijst" id="plaatsenlijst">${lijsten}</div>
      <div class="empty" id="plaatsen-leeg" data-nosnippet hidden>Geen plaats of zaal gevonden met deze naam.</div>
    </section>`;
    return layout({ title: "Theater per plaats in Nederland en België", description: kort(`Cabaret, comedy en komisch theater in ${plaatsen.length} plaatsen in Nederland en België. Kies je plaats en zie wat er in de theaters bij jou in de buurt speelt.`), path: "/plaatsen/", section: "plaatsen", body, schema: { type: "CollectionPage", kruimels: [["Plaatsen", "/plaatsen/"]], hoofd: lijstLd(plaatsen.map((p) => [p, plaatsPad(p)])) } });
  }

  // ---------- Uitgelicht (betaalde vermelding, data/uitgelicht.json) ----------
  // Duidelijk gemarkeerd als betaald (Reclamecode); externe links met rel="sponsored".
  // Een vermelding zonder aankomende voorstellingen wordt niet getoond.
  const uitgelichtOnderwerp = (u) => {
    if (u.theater) return { naam: T.get(u.theater).naam, pad: `/theaters/${u.theater}/`, list: db.gigsForTheater(u.theater), kleur: u.kleur || "geel" };
    if (u.artiest) return { naam: A.get(u.artiest).naam, pad: artiestPad(u.artiest), list: db.gigsForArtist(u.artiest), kleur: u.kleur || A.get(u.artiest).kleur };
    return { naam: F.get(u.festival).naam, pad: `/festivals/${u.festival}/`, list: db.gigsForFestival(u.festival), kleur: u.kleur || "roze" };
  };
  function uitgelichtBlok(plek, plaats = null) {
    const items = db.uitgelicht.filter((u) => u.plekken.includes(plek)).map((u) => ({ u, ...uitgelichtOnderwerp(u) }))
      .map((x) => ({ ...x, list: plaats ? x.list.filter((g) => T.get(g.theater).plaats === plaats) : x.list }))
      .filter((x) => x.list.length).slice(0, 2);
    if (!items.length) return "";
    return `<aside class="uitgelicht-rij" aria-label="Uitgelicht">${items.map(({ u, naam, pad, list, kleur }) => `
      <div class="uitgelicht" style="${ink(kleur)}">
        <p class="uitgelicht-label">Uitgelicht <span>· betaalde vermelding</span></p>
        <h2><a href="${pad}">${esc(naam)}</a></h2>
        ${u.tekst ? `<p class="uitgelicht-tekst">${esc(u.tekst)}</p>` : ""}
        <ul>${list.slice(0, 3).map((g) => `<li><b>${esc(fmt.weekdayShort(g.datum))} ${esc(fmt.dayMonth(g.datum))}</b> ${u.theater ? esc(artistNames(g.voorstelling)) : `${esc(T.get(g.theater).naam)}, ${esc(T.get(g.theater).plaats)}`}</li>`).join("")}</ul>
        <p class="uitgelicht-knoppen"><a class="btn" href="${pad}">Alle voorstellingen</a>${u.link ? `<a class="btn ghost" href="${esc(metUtm(u.link))}" target="_blank" rel="sponsored noopener">Naar de website${ICON.extern}</a>` : ""}</p>
      </div>`).join("")}
    </aside>`;
  }

  // ---------- Vanavond en dit weekend ----------
  // De site wordt 's nachts gebouwd. "Vanavond" bevat daarom ook morgen: komt de nachtelijke build
  // later, dan verbergt agenda.js de voorbije dag en noemt het morgen "Vanavond".
  const dagPlus = (d, n) => new Date(new Date(d + "T12:00:00Z").getTime() + n * 864e5).toISOString().slice(0, 10);
  const weekdag = (d) => new Date(d + "T12:00:00Z").getUTCDay(); // 0 = zondag
  const hoofdletter = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  // Dit weekend: vrijdag tot en met zondag; op vrijdag, zaterdag of zondag vanaf vandaag.
  function weekendVan(d) {
    const w = weekdag(d);
    const start = w === 0 || w >= 5 ? d : dagPlus(d, 5 - w);
    return { start, eind: dagPlus(start, (7 - weekdag(start)) % 7) };
  }
  const vandaagDag = db.today, morgenDag = dagPlus(db.today, 1);
  const weekend = weekendVan(db.today);
  const vanavondLijst = (lijst) => lijst.filter((g) => g.datum === vandaagDag || g.datum === morgenDag);
  const weekendLijst = (lijst) => lijst.filter((g) => g.datum >= weekend.start && g.datum <= weekend.eind);
  // Teksten over vanavond en dit weekend (plaatspagina's): de build draait elke nacht, dus "vanavond" is de builddag.
  const weekendPeriode = () => `${fmt.weekday(weekend.start)} ${fmt.dayMonth(weekend.start)}${weekend.eind !== weekend.start ? ` tot en met ${fmt.weekday(weekend.eind)} ${fmt.dayMonth(weekend.eind)}` : ""}`;
  const avondZin = (gigs, max, metDag) => opsomming(gigs.slice(0, max).map((g) => `${esc(artistNames(g.voorstelling) || V.get(g.voorstelling).titel)}${echteTitel(g.voorstelling) ? ` met <em>${esc(echteTitel(g.voorstelling))}</em>` : ""} ${metDag ? `op ${fmt.weekday(g.datum)} ` : ""}${g.tijd ? `om ${g.tijd} ` : ""}in ${theaterLink(g.theater)}`)) + (gigs.length > max ? ` en nog ${gigs.length - max} meer` : "");
  // Vanavond en dit weekend per stad bestaan niet meer (november 2026): dat was dubbel met het blok
  // "Vanavond en dit weekend" op de plaatspagina. public/.htaccess stuurt die adressen met een 301 door.
  const stadPaginas = new Map();
  const dagPad = (soort, p) => p ? `${plaatsPad(p)}${soort}/` : `/${soort}/`;

  function dagGroepen(list, opts) {
    const groepen = new Map();
    for (const g of list) {
      if (!groepen.has(g.datum)) groepen.set(g.datum, []);
      groepen.get(g.datum).push(g);
    }
    const label = (d) => d === vandaagDag ? "Vanavond" : d === morgenDag ? "Morgen" : hoofdletter(fmt.weekday(d));
    return [...groepen].map(([d, items]) =>
      `<section class="month-group" data-dag="${d}"><h3><span class="dag-label" data-dag="${d}">${label(d)}</span> <small>${esc(fmt.long(d))}</small></h3>${items.map((g) => gigRow(g, opts)).join("")}</section>`
    ).join("");
  }

  function dagPagina(soort, p = null) {
    const avond = soort === "vanavond";
    const bron = p ? perPlaats(p) : up;
    const list = avond ? vanavondLijst(bron) : weekendLijst(bron);
    const waar = p ? ` in ${p}` : "";
    const wanneer = avond ? "vanavond" : "dit weekend";
    const periode = avond ? fmt.long(vandaagDag) : `${fmt.weekday(weekend.start)} ${fmt.dayMonth(weekend.start)}${weekend.eind !== weekend.start ? ` tot en met ${fmt.weekday(weekend.eind)} ${fmt.dayMonth(weekend.eind)}` : ""}`;
    const titel = `Cabaret en comedy ${wanneer}${waar}`;
    const nVandaag = avond ? list.filter((g) => g.datum === vandaagDag).length : list.length;
    // Plaatsen met de meeste voorstellingen in deze periode, met een link naar hun plaatspagina.
    const steden = p ? [] : telPer(list.filter((g) => !avond || g.datum === vandaagDag), (g) => T.get(g.theater).plaats).slice(0, 15).map(([q, n]) => `<a href="${plaatsPad(q)}">${esc(q)} (${n})</a>`);
    // Kop in het wisselende kleurvlak zoals /agenda/ en /theaters/ (optie A, verzoek van de eigenaar november 2026):
    // titel, datum en aantal, zoekbalk, filters als ronde knopjes en een rij periodes; daaronder de lijst per dag.
    // De rij periodes (Vanavond, Dit weekend, …) is weg, net als op /agenda/ (verzoek van de eigenaar 14 december 2026).
    // Op /vanavond/ staat onder de titel geen datumzin meer (verzoek van de eigenaar 15 december 2026).
    const body = `${KOP_KLEUR}
    <div class="home-kop agenda-kop dag-kop">
    <section class="wrap" aria-labelledby="t">
      <div class="block-head"><h1 id="t">${esc(hoofdletter(wanneer))}${esc(waar)}</h1>${avond ? "" : `<p>${esc(hoofdletter(periode))} · ${plural(nVandaag, "voorstelling", "voorstellingen")} ${esc(wanneer)}${p ? "" : " in Nederland en België"}</p>`}</div>
      ${filters(list, { afstand: true, icoon: true })}
    </section>
    </div>
    <section class="block wrap dag-lijst" aria-label="Voorstellingen ${esc(wanneer)}">
      ${p ? uitgelichtBlok("plaats", p) : uitgelichtBlok("agenda")}
      <div id="gigs">${dagGroepen(list)}</div>
      ${leegBlok}
      <div class="empty" id="dag-leeg"${list.length ? " hidden" : ""}><p>${avond ? "Vanavond" : "Dit weekend"} staat er${waar} niets in de agenda. Bekijk <a href="${p ? plaatsPad(p) : "/agenda/"}">de eerstvolgende voorstellingen</a>.</p></div>
      ${steden.length ? `<h2 class="sub-head">${esc(hoofdletter(wanneer))} per plaats</h2><p class="city-chips">${steden.join("")}</p>` : ""}
      <div class="seo-tekst prose">
        <p>${avond
        ? `Zin in een avond lachen? Hier staan alle cabaret- en comedyvoorstellingen van vandaag${waar}, met de tijd, de zaal en een link naar de kaartverkoop. Ook morgen staat er alvast bij.`
        : `Alle cabaret- en comedyvoorstellingen${waar} van vrijdag tot en met zondag, van theatercabaret tot stand-up in comedyclubs, met de tijd, de zaal en een link naar de kaartverkoop.`}
        Kaarten koop je bij het theater; controleer daar ook of een voorstelling is uitverkocht.</p>
      </div>
    </section>`;
    const desc = kort(`${titel}: ${plural(nVandaag, "voorstelling", "voorstellingen")} op ${periode}${list.length ? `, met ${opsomming([...new Set(list.flatMap((g) => V.get(g.voorstelling).artiesten))].slice(0, 3).map((a) => A.get(a).naam))}` : ""}. Met tijden, zalen en tickets.`);
    const kruimels = p ? [["Plaatsen", "/plaatsen/"], [p, plaatsPad(p)], [hoofdletter(wanneer), dagPad(soort, p)]] : [[hoofdletter(wanneer), dagPad(soort)]];
    return layout({ title: titel, description: desc, path: dagPad(soort, p), section: "agenda", body, schema: { type: "CollectionPage", kruimels, ...(p ? { over: plaatsLd(p) } : {}), extra: eventsLd(list) } });
  }

  function plaatsPagina(p) {
    const list = perPlaats(p);
    const zalen = zalenMetData.filter((t) => t.plaats === p);
    // Kop in het kleurvlak zoals /plaatsen/, /theaters/ en /artiesten/ (optie C, verzoek van de eigenaar
    // november 2026): kruimelpad, titel en aantal, de zalen als ronde knopjes (meeste voorstellingen eerst) en rechts
    // een kaartje van Nederland en Vlaanderen met de plaats. Daaronder alle voorstellingen met filters (het blok "Deze week" is op 16 december 2026 op verzoek van de eigenaar weggehaald).
    const perZaal = new Map(telPer(list, (g) => g.theater));
    const zalenOp = [...zalen].sort((x, y) => (perZaal.get(y.id) || 0) - (perZaal.get(x.id) || 0));
    const zaalKnoppen = `<ul class="plaats-knoppen">${zalenOp.map((t) => `<li><a href="/theaters/${t.id}/">${ICON.pin}${esc(t.naam)} <span>${perZaal.get(t.id) || 0}</span></a></li>`).join("")}</ul>`;
    const { provs, xy, viewBox } = vlaanderenKaart();
    const c = geoPlaats(p, landVanPlaats(p));
    const [cx, cy] = c ? xy(c) : [0, 0];
    const kaartje = c ? `<div class="plaats-minikaart" aria-hidden="true"><svg viewBox="${viewBox}">
        <g class="pmk-land">${provs.map((q) => `<path d="${q.d}"/>`).join("")}${MEREN.map((m) => `<path class="pmk-meer" d="${m.d}"/>`).join("")}</g>
        <circle class="pmk-ring" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="46"/><circle class="pmk-stip" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="20"/></svg></div>` : "";
    // De kop in de vaste kleur van de plaats (plaatsKleur), dezelfde als de stip op de kaart van /plaatsen/.
    const [kleurVar, kleurInkt] = KLEUREN[plaatsKleur(p)];
    const body = `<div class="home-kop agenda-kop zalen-kop plaats-kop" style="--kop-geel:var(${kleurVar});--kop-inkt:${kleurInkt}">
    <!--kruimelpad-->
    <section class="wrap plaats-kop-c" aria-labelledby="t"><div><div class="block-head"><h1 id="t">Theater in ${esc(p)}</h1><p>${plural(list.length, "aankomende voorstelling", "aankomende voorstellingen")} in ${plural(zalen.length, "theater", "theaters")}</p></div>${zaalKnoppen}</div>${kaartje}</section>
    </div>
    <div class="wrap detail-body zaal-lijst plaats-lijst">
        ${uitgelichtBlok("plaats", p)}
        <h2 class="sub-head speellijst-kop">Alle voorstellingen in ${esc(p)}</h2>
        ${filters(list, { maand: true, icoon: true, voorbeeld: "Zoek een artiest, voorstelling of theater" })}
        <div id="gigs">${monthGroups(list)}</div>
        ${leegBlok}
        ${heeftGenrePlaats("cabaret", p) || heeftGenrePlaats("kindervoorstellingen", p) ? `<p class="meer-link">${[heeftGenrePlaats("cabaret", p) && `<a href="/agenda/cabaret/${plaatsId(p)}/">Alleen cabaret in ${esc(p)}</a>`, heeftGenrePlaats("kindervoorstellingen", p) && `<a href="/agenda/kindervoorstellingen/${plaatsId(p)}/">Kindervoorstellingen in ${esc(p)}</a>`].filter(Boolean).join(" · ")}</p>` : ""}
        ${plaatsTekst(p, list)}
        ${list.length ? faqHtml(plaatsVragen(p, list), `Veelgestelde vragen over theater in ${p}`) : ""}
      </div>`;
    // Titel "Theater in <plaats>: agenda en kaarten" (verzoek van de eigenaar, december 2026; tot dan
    // "Theater <plaats> agenda en programma 2026-2027" met de zalen). De description begint met de zalen en de
    // genres, niet met een (vaak klein) aantal.
    const zaalNamen = zalenOp.map((t) => t.naam);
    const pTitel = `Theater in ${p}: agenda en kaarten ${SEIZOEN}`;
    // Description breed over theater (verzoek van de eigenaar, december 2026): de zalen en alle soorten voorstellingen
    // die er spelen, in een vaste volgorde van breed naar smal, niet alleen de drie meest gespeelde genres.
    const pAanwezig = new Set(list.flatMap((g) => genresVanV(V.get(g.voorstelling))));
    const pGenres = [["cabaret", "cabaret"], ["stand-up", "comedy"], ["toneel", "toneel"], ["komedie", "komedie"],
      ["kindervoorstellingen", "kindervoorstellingen"], ["muzikaal", "muziektheater"], ["kleinkunst", "kleinkunst"],
      ["improvisatie", "improvisatietheater"], ["oudejaarsconference", "oudejaarsconferences"]]
      .filter(([gid]) => pAanwezig.has(gid)).map(([, woord]) => woord);
    const genreDeel = pGenres.length > 4 ? `${pGenres.slice(0, 4).join(", ")} en meer`
      : pGenres.length ? opsomming(pGenres) : "";
    const zaalDeel = zalen.length <= 2 ? opsomming(zaalNamen)
      : `${zaalNamen.slice(0, 2).join(", ")} en ${zalen.length - 2 === 1 ? "nog een zaal" : `nog ${zalen.length - 2} zalen`}`;
    const desc = zinnen(
      `Theater in ${p}: de agenda van ${zaalDeel}${genreDeel ? `, met ${genreDeel}` : ""}.`,
      list.length > 1 ? `Bekijk alle ${list.length} voorstellingen en koop je kaarten bij het theater.` : "Bekijk de voorstelling en koop je kaarten bij het theater.");
    return layout({ title: pTitel, description: desc, path: plaatsPad(p), section: "plaatsen", body, schema: { type: "CollectionPage", kruimels: [["Plaatsen", "/plaatsen/"], [p, plaatsPad(p)]], over: { ...plaatsLd(p), url: URL(plaatsPad(p)), containsPlace: zalenOp.map((t) => ({ "@id": zaalLd(t.id)["@id"] })) }, hoofd: lijstLd(zalenOp.map((t) => [t.naam, `/theaters/${t.id}/`])), extra: [...eventsLd(list), ...(list.length ? [faqLd(plaatsVragen(p, list), plaatsPad(p))] : [])] } });
  }

  // Zoekveld, letters en de lijst van A tot Z (public/agenda.js filtert op #f-artiest en #az).
  // Een staand affiche per artiest in de lijst van A tot Z (verzoek van de eigenaar, november 2026): de foto van de
  // artiestpagina, bijgesneden zoals de affiches in de agenda; zonder foto een vlak in de kleur van de artiest met de
  // beginletter en het bolletjesraster.
  const azFoto = (a) => {
    const f = a.foto;
    const binnen = f?.bestand
      ? `<img src="${esc(f.bestand)}" alt=""${f.heel ? ` class="heel"` : uitsnede(f, 0.8)} loading="lazy" decoding="async" width="${f.breedte || 800}" height="${f.hoogte || 1000}">`
      : `<span class="az-letter">${esc(a.naam.replace(/^[^\p{L}\p{N}]+/u, "").replace(/^(de|het|the)\s+/i, "").charAt(0).toUpperCase() || "#")}</span>`;
    return `<span class="az-foto${f?.bestand ? "" : " leeg"}" style="${ink(a.kleur)}" aria-hidden="true">${binnen}</span>`;
  };
  // `advertentie` (bolBlok({ wand }), een lijst tegels) staat als tegel van twee breed na de tiende artiest van de eerste
  // letter met minstens tien; agenda.js zet hem na sorteren of zoeken op de tweede rij en verbergt hem bij minder dan tien
  // artiesten. Een tweede tegel (Mama is boos op /vrouwen/, december 2026) staat zonder JavaScript aan het eind van de
  // laatste letter; agenda.js zet elke volgende tegel vier rijen verder.
  function azLijst(items, { zoekLabel = "Zoek een artiest", voorbeeld = "Bijvoorbeeld: Kroos", advertentie = [], plank = "" } = {}) {
    const [eersteAdv, ...extraAdv] = advertentie;
    const opNaam = [...items].sort((x, y) => x.a.naam.localeCompare(y.a.naam, "nl", { sensitivity: "base" }));
    const letter = (n) => { const c = n.normalize("NFD")[0].toUpperCase(); return /[A-Z]/.test(c) ? c : "#"; };
    const groepen = new Map();
    for (const x of opNaam) {
      const l = letter(x.a.naam);
      if (!groepen.has(l)) groepen.set(l, []);
      groepen.get(l).push(x);
    }
    // Volgorde "meest bekeken" (standaard, verzoek van de eigenaar november 2026): paginaweergaven van de artiest in de
    // laatste 28 dagen, dan het aantal speeldata; agenda.js zet de lijst in die volgorde. Zonder JavaScript A-Z.
    const rang = new Map([...items].sort((x, y) => (weergavenArtiest.get(y.a.id) || 0) - (weergavenArtiest.get(x.a.id) || 0)
      || y.list.length - x.list.length || x.a.naam.localeCompare(y.a.naam, "nl")).map((x, i) => [x.a.id, i]));
    return `<div class="az-tools" data-nosnippet>
        <div class="field search">
          <label for="f-artiest">${esc(zoekLabel)}</label>
          <input id="f-artiest" type="search" autocomplete="off" placeholder="${esc(voorbeeld)}">
        </div>
        <div class="az-sorteer" role="group" aria-label="Sorteren" hidden><span>Sorteer</span><button type="button" data-sorteer="populair" aria-pressed="true">Meest bekeken</button><button type="button" data-sorteer="az" aria-pressed="false">A-Z</button></div>
        <nav class="letters" aria-label="Spring naar letter">${[...groepen.keys()].map((l) => `<a href="#letter-${l === "#" ? "0" : l}">${l}</a>`).join("")}</nav>
      </div>
      <div class="az" id="az">${[...groepen].map(([l, items]) => `<section class="az-group" id="letter-${l === "#" ? "0" : l}">
        <h3><span data-nosnippet>${l}</span></h3>
        <ul>${items.map(({ a, list }, i) => `${plank && i === 12 && l === [...groepen].find(([, g]) => g.length > 12)?.[0] ? plank : ""}${eersteAdv && i === 10 && l === [...groepen].find(([, g]) => g.length > 10)?.[0] ? `<li class="az-bol-li">${eersteAdv}</li>` : ""}<li data-naam="${esc(a.naam.toLowerCase())}" data-rang-populair="${rang.get(a.id)}"><a href="${artiestPad(a.id)}">${azFoto(a)}${list.length ? `<span class="ac">${plural(list.length, "datum", "data")}</span>` : ""}<span class="an">${esc(a.naam)}</span><span class="ad">${list.length ? `Volgende voorstelling ${fmt.dayMonth(list[0].datum)} in ${esc(T.get(list[0].theater).plaats)}` : "Nu geen voorstellingen gepland"}</span></a></li>`).join("")}${eersteAdv && l === [...groepen][0][0] && ![...groepen].some(([, g]) => g.length > 10) ? `<li class="az-bol-li">${eersteAdv}</li>` : ""}${l === [...groepen].at(-1)[0] ? extraAdv.map((x) => `<li class="az-bol-li">${x}</li>`).join("") : ""}</ul>
      </section>`).join("")}</div>
      <div class="empty" id="az-leeg" data-nosnippet hidden>Geen artiest gevonden met deze naam.</div>`;
  }

  // /theaters/ als affichewand zoals /artiesten/ (verzoek van de eigenaar, november 2026, optie A): liggende foto van de
  // zaal of een vlak in de kleur van de zaal met de naam, het aantal voorstellingen als knopje, naam en plaats eronder.
  // Sorteren: meeste voorstellingen (standaard), meest bekeken (paginaweergaven van de theaterpagina in de laatste
  // 28 dagen) of A-Z; zonder JavaScript A-Z per letter. agenda.js (zoeken, sorteren) werkt zoals bij de artiesten.
  const weergavenTheater = new Map();
  for (const r of ga?.perioden?.[0]?.theaters || []) {
    const id = String(r.pagePath || "").split("/")[2];
    if (id) weergavenTheater.set(id, (weergavenTheater.get(id) || 0) + (Number(r.screenPageViews) || 0));
  }
  function zalenAz(zalen) {
    const items = zalen.map((t) => ({ t, n: db.gigsForTheater(t.id).length }));
    const letter = (n) => { const c = n.normalize("NFD")[0].toUpperCase(); return /[A-Z]/.test(c) ? c : "#"; };
    const groepen = new Map();
    for (const x of [...items].sort((x, y) => x.t.naam.localeCompare(y.t.naam, "nl", { sensitivity: "base" }))) {
      const l = letter(x.t.naam);
      if (!groepen.has(l)) groepen.set(l, []);
      groepen.get(l).push(x);
    }
    const rangVan = (vgl) => new Map([...items].sort((x, y) => vgl(x, y) || x.t.naam.localeCompare(y.t.naam, "nl")).map((x, i) => [x.t.id, i]));
    const opAantal = rangVan((x, y) => y.n - x.n);
    const opBekeken = rangVan((x, y) => (weergavenTheater.get(y.t.id) || 0) - (weergavenTheater.get(x.t.id) || 0) || y.n - x.n);
    const foto = (t) => {
      const f = t.foto?.bestand ? t.foto : null;
      return `<span class="az-foto${f ? "" : " leeg"}" style="${ink(zaalKleur(t))}" aria-hidden="true">${f
        ? `<img src="${esc(f.bestand)}" alt=""${uitsnede(f, 4 / 3)} loading="lazy" decoding="async" width="${f.breedte || 800}" height="${f.hoogte || 600}">`
        : `<span class="az-letter">${esc(t.naam)}</span>`}</span>`;
    };
    const gereedschap = `<div class="az-tools" data-nosnippet>
        <div class="field search">
          <label for="f-artiest">Zoek een theater of plaats</label>
          <input id="f-artiest" type="search" autocomplete="off" placeholder="Bijvoorbeeld: Carré of Utrecht">
        </div>
        <div class="az-sorteer" role="group" aria-label="Sorteren" hidden><span>Sorteer</span><button type="button" data-sorteer="voorstellingen" aria-pressed="true">Meeste voorstellingen</button><button type="button" data-sorteer="populair" aria-pressed="false">Meest bekeken</button><button type="button" data-sorteer="az" aria-pressed="false">A-Z</button></div>
        <nav class="letters" aria-label="Spring naar letter">${[...groepen.keys()].map((l) => `<a href="#letter-${l === "#" ? "0" : l}">${l}</a>`).join("")}</nav>
      </div>`;
    return { gereedschap, lijst: `<div class="az az-zalen" id="az">${[...groepen].map(([l, lijst]) => `<section class="az-group" id="letter-${l === "#" ? "0" : l}">
        <h3><span data-nosnippet>${l}</span></h3>
        <ul>${lijst.map(({ t, n }) => `<li data-naam="${esc(`${t.naam} ${t.plaats}`.toLowerCase())}" data-rang-voorstellingen="${opAantal.get(t.id)}" data-rang-populair="${opBekeken.get(t.id)}"><a href="/theaters/${t.id}/">${foto(t)}<span class="ac">${plural(n, "voorstelling", "voorstellingen")}</span><span class="an">${esc(t.naam)}</span><span class="ad">${esc(t.plaats)}${t.soort !== "theater" ? ` · ${esc(t.soort)}` : ""}</span></a></li>`).join("")}</ul>
      </section>`).join("")}</div>
      <div class="empty" id="az-leeg" data-nosnippet hidden>Geen theater of plaats gevonden met deze naam.</div>` };
  }

  function artistIndex() {
    const nu = nuInTheater();
    // Alleen echte artiesten: een voorstelling, avond of reeks als artiest (`geenArtiest`) staat niet in de lijst.
    const echte = artiestenMetData.filter(({ a }) => !a.geenArtiest);
    // Ook artiesten zonder komende voorstellingen die nog veel bekeken worden (minstens ZONDER_DATA_WEERGAVEN
    // paginaweergaven in de laatste 28 dagen) en een archief hebben, zoals Jochem Myjer (verzoek van de eigenaar
    // 16 december 2026): hun pagina blijft bestaan, en zo blijven ze vindbaar in de lijst.
    const zonderData = [...A.values()].filter((a) => !isFestival(a.id) && !a.geenArtiest && !db.gigsForArtist(a.id).length
      && (weergavenArtiest.get(a.id) || 0) >= ZONDER_DATA_WEERGAVEN && db.eerderVoorArtist(a.id).length).map((a) => ({ a, list: [] }));
    // Kop in het wisselende kleurvlak zoals /theaters/ en /agenda/ (optie B, verzoek van de eigenaar november 2026):
    // titel en aantal, en de affiches van Nu op tournee steken over de onderrand, zoals op de homepage. Zoeken,
    // sorteren en de letters staan daaronder, boven de affichewand.
    const body = `${KOP_KLEUR}
    <div class="home-kop agenda-kop zalen-kop artiesten-kop">
    <section class="wrap" aria-labelledby="t"><div class="block-head"><h1 id="t">Artiesten</h1><p>${echte.length} cabaretiers, comedians en gezelschappen met aankomende voorstellingen in Nederland en België.</p></div></section>
    ${nu ? `<section class="wall wall-sub" aria-labelledby="nu-title">
      <div class="wrap wall-head"><h2 id="nu-title">Nu op tournee</h2></div>
      ${strip("strip-nu", "Voorstellingen die nu op tournee zijn", nu)}
    </section>` : ""}
    </div>
    <section class="block wrap az-blok zalen-lijst artiesten-lijst" aria-labelledby="az-titel">
      <h2 class="sub-head" id="az-titel">Alle artiesten</h2>
      ${azLijst([...echte, ...zonderData], { voorbeeld: "Peter Pannekoek of Kim Schuddeboom", plank: lachendLezen("wand") })}
      <p class="zie-ook">Bekijk ook: <a href="/alle-cabaretiers/">alle cabaretiers</a>, <a href="/alle-cabaretiers/vrouwen/">vrouwelijke cabaretiers</a> en <a href="/alle-cabaretiers/mannen/">mannelijke cabaretiers</a>.</p>
    </section>`;
    return layout({ title: "Artiesten op tournee: cabaret en comedy", description: kort(`${plural(echte.length, "artiest", "artiesten")} met aankomende voorstellingen in Nederland en België, van A tot Z: cabaretiers, comedians en groepen, met hun speeldata en kaarten.`), path: "/artiesten/", section: "artiesten", body, schema: { type: "CollectionPage", kruimels: [["Artiesten", "/artiesten/"]], hoofd: lijstLd([...echte].sort((x, y) => x.a.naam.localeCompare(y.a.naam, "nl")).map(({ a }) => [a.naam, `/artiesten/${a.id}/`])) } });
  }

  // ---------- Tekst onder artiest- en theaterpagina's ----------
  // Alles komt uit de agenda zelf: geen verzonnen biografie, alleen wat de speeldata laten zien.
  // ---------- Cabaretiers: /alle-cabaretiers/, /mannen/ en /vrouwen/ (SEO-pagina's, niet in het menu) ----------

  // Clubavonden, festivals, kwissen en reeksen zijn geen cabaretier.
  const GEEN_CABARETIER = /\b(festival|club|kwis|cabarestafette|agency|producties|stichting|comedians|finalisten|finalistentour|tournee|open mic|night|marathon|theaterweekend|bingo|lacht|show|revue|vibe)\b/i;
  // Wie alleen kindervoorstellingen speelt, is geen cabaretier: die staat niet op /alle-cabaretiers/.
  // Met `geenArtiest: true` in artiesten.json: een voorstelling, avond of reeks die een zaal als artiest noemt.
  const cabaretiers = artiestenMetData.filter(({ a, list }) => !a.geenArtiest && !GEEN_CABARETIER.test(a.naam) && list.some((g) => V.get(g.voorstelling).genre !== "kindervoorstellingen"));
  const kaal = (html) => html.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
  const artiestLink = (a) => `<a href="${artiestPad(a.id)}">${esc(a.naam)}</a>`;
  const CABARETIER_PAGINAS = {
    alle: { pad: "/alle-cabaretiers/", naam: "Alle cabaretiers", kop: "Alle cabaretiers en comedians", wie: "cabaretiers", filter: () => true },
    vrouw: { pad: "/alle-cabaretiers/vrouwen/", naam: "Vrouwelijke cabaretiers", kop: "Vrouwelijke cabaretiers en comedians", wie: "vrouwelijke cabaretiers", filter: ({ a }) => a.geslacht === "vrouw" },
    man: { pad: "/alle-cabaretiers/mannen/", naam: "Mannelijke cabaretiers", kop: "Mannelijke cabaretiers en comedians", wie: "mannelijke cabaretiers", filter: ({ a }) => a.geslacht === "man" },
  };

  function faqHtml(vragen, titel = "Veelgestelde vragen") {
    return `<section class="faq" aria-labelledby="faq-titel">
        <h2 id="faq-titel">${esc(titel)}</h2>
        ${vragen.map(([v, a]) => `<details>
          <summary><h3>${esc(v)}</h3></summary>
          <p>${a}</p>
        </details>`).join("\n        ")}
      </section>`;
  }
  const faqLd = (vragen, pad) => ({
    "@type": "FAQPage", "@id": URL(pad) + "#faq",
    mainEntity: vragen.map(([v, a]) => ({ "@type": "Question", name: v, acceptedAnswer: { "@type": "Answer", text: kaal(a) } })),
  });

  // Bovenaan /alle-cabaretiers/ twee ronde knopjes naar de agenda, zodat die meteen in beeld is (optie A zonder
  // "Dit weekend", verzoek van de eigenaar december 2026, ontwerpen op de tak voorstel-cabaretiers-agenda).
  function agendaKnoppen() {
    const nVanavond = up.filter((g) => g.datum === vandaagDag).length;
    const kal = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="2" fill="none"/></svg>';
    return `<nav class="ca-knoppen" aria-label="Naar de agenda"><a href="/agenda/">${kal}Hele agenda <span>${up.length.toLocaleString("nl-NL")}</span></a>${nVanavond ? `<a href="/vanavond/">Vanavond <span>${nVanavond}</span></a>` : ""}</nav>`;
  }
  function cabaretiersPagina(soort) {
    const P = CABARETIER_PAGINAS[soort];
    const items = cabaretiers.filter(P.filter);
    const gigs = items.flatMap((x) => x.list);
    const opTournee = [...items].sort((x, y) => y.list.length - x.list.length);
    const top = opTournee.slice(0, 8);
    const steden = telPer(gigs, (g) => T.get(g.theater).plaats);
    const zalen = telPer(gigs, (g) => g.theater);
    const oudejaars = opTournee.filter(({ list }) => list.some((g) => heeftGenre(g, "oudejaarsconference")));
    // "A, B, C en nog 4 anderen"
    const enMeer = (lijst, max) => lijst.length > max ? `${lijst.slice(0, max).join(", ")} en nog ${lijst.length - max} anderen` : opsomming(lijst);
    const tryouts = gigs.filter((g) => g.soort === "try-out" && g.status !== "geannuleerd");
    const binnenkort = [...gigs].sort((x, y) => x.datum.localeCompare(y.datum) || (x.tijd || "").localeCompare(y.tijd || "")).slice(0, 5);
    const belgen = items.filter(({ a, list }) => a.land === "BE" || list.every((g) => T.get(g.theater).land === "BE"));
    const andere = Object.entries(CABARETIER_PAGINAS).filter(([k]) => k !== soort).map(([, p]) => `<a href="${p.pad}">${esc(p.naam.toLowerCase())}</a>`);
    const zin = (x) => `${artiestLink(x.a)} (${keer(x.list.length)})`;
    const standup = opTournee.filter(({ list }) => list.some((g) => heeftGenre(g, "stand-up")));
    // Een naam met gewone woorden erin ("DDT houdt uitverkoop") is een titel, geen artiest.
    const LOS = new Set(["van", "de", "den", "der", "het", "ten", "ter", "en", "&", "la", "le"]);
    const lijktArtiest = (n) => n.split(/\s+/).every((w) => !/^\p{Ll}/u.test(w) || LOS.has(w));
    const vlaams = opTournee.filter((x) => belgen.includes(x) && lijktArtiest(x.a.naam));
    // "Nederlandse comedians": stand-up zonder de Belgen (die staan bij Vlaanderen).
    // Wie meer dan de helft van de avonden in België speelt, telt hier als Vlaams (land staat niet altijd ingevuld).
    const standupNL = standup.filter((x) => !belgen.includes(x) && x.list.filter((g) => T.get(g.theater).land === "BE").length * 2 <= x.list.length);
    const mannen = cabaretiers.filter(CABARETIER_PAGINAS.man.filter).sort((x, y) => y.list.length - x.list.length);
    const vrouwen = cabaretiers.filter(CABARETIER_PAGINAS.vrouw.filter).sort((x, y) => y.list.length - x.list.length);
    const festivalLinks = festivalsMetData.slice(0, 4).map(({ f }) => `<a href="/festivals/${f.id}/">${esc(f.naam)}</a>`);
    const namen = (lijst, n) => opsomming(lijst.slice(0, n).map(({ a }) => artiestLink(a)));

    const intro = {
      alle: `Van schouwburg tot comedyclub. Cabaretiers en comedians in Nederland en België. Per artiest zie je waar en wanneer ze spelen.`,
      vrouw: `${items.length} vrouwelijke cabaretiers en comedians staan de komende tijd op het podium, samen goed voor ${plural(gigs.length, "voorstelling", "voorstellingen")} in ${plural(steden.length, "plaats", "plaatsen")}. Op zoek naar een vrouwelijke cabaretier, een cabaretière of een comedienne? Hieronder vind je ze allemaal, met hun speeldata in Nederland en België.`,
      man: `${items.length} mannelijke cabaretiers en comedians staan de komende tijd op het podium, samen goed voor ${plural(gigs.length, "voorstelling", "voorstellingen")} in ${plural(steden.length, "plaats", "plaatsen")}. Op zoek naar een Nederlandse comedian, komiek of cabaretier? Hieronder vind je ze allemaal, met hun speeldata in Nederland en België.`,
    }[soort];

    // Lopende tekst, uit de gegevens van de agenda. De kopjes volgen de zoektermen uit Search Console
    // (cabaretier, Nederlandse cabaretiers, bekende cabaretiers, comedian, komiek, conferencier, stand-up, Vlaamse comedians).
    const tekst = [];
    const plaatsZin = `De meeste voorstellingen zijn in ${opsomming(steden.slice(0, 4).map(([p, n]) => `${plaatsLink(p)} (${n})`))}${zalen.length ? `, en ${theaterLink(zalen[0][0])} programmeert ${P.wie} het vaakst` : ""}.`;
    if (soort === "alle") {
      tekst.push(`<h2>Nederlandse cabaretiers</h2>
        <p>Een cabaretier maakt een avondvullende voorstelling met humor, verhalen, liedjes en vaak een scherpe kijk op de maatschappij. Nederland en Vlaanderen hebben een rijke cabarettraditie, en elk seizoen gaan er honderden cabaretiers op tournee langs schouwburgen, theaters en comedyclubs. Op deze pagina staan alle cabaretiers die nu met een voorstelling in de agenda staan: ${items.length} in totaal.</p>
        <h2>De grote drie van het Nederlandse cabaret</h2>
        <p>Wie het over de geschiedenis van het Nederlandse cabaret heeft, noemt vaak de grote drie: Wim Kan, Toon Hermans en Wim Sonneveld. In de jaren vijftig en zestig legden zij de basis voor het cabaret zoals we het nu kennen. Wim Kan (1911–1983) maakte met Corry Vonk het ABC-cabaret en maakte de oudejaarsconference tot een jaarlijkse traditie. Toon Hermans (1916–2000) bracht de onemanshow naar het theater, met grappen, gedichten en liedjes. Wim Sonneveld (1917–1974) werd geliefd om typetjes als Frater Venantius en Nikkelen Nelis en om zijn lied <em>Het dorp</em>. De cabaretiers die nu op tournee zijn, bouwen voort op wat zij begonnen.</p>
        <h2>Bekende cabaretiers van dit moment</h2>
        <p>De bekendste cabaretiers zijn vaak ook de drukste: ${opsomming(top.slice(0, 5).map(zin))} staan de komende tijd het vaakst op het podium. ${plaatsZin}</p>`);
      if (mannen.length && vrouwen.length) tekst.push(`<h2>Cabaretiers: mannen en vrouwen</h2>
        <p>Zoek je een mannelijke cabaretier, of juist een cabaretière? Bij de <a href="/alle-cabaretiers/mannen/">mannelijke cabaretiers</a> vind je onder anderen ${namen(mannen, 4)}. Bij de <a href="/alle-cabaretiers/vrouwen/">vrouwelijke cabaretiers</a> staan onder anderen ${namen(vrouwen, 4)}.</p>`);
      tekst.push(`<h2>Cabaretier, comedian, komiek of conferencier?</h2>
        <p>Een cabaretier speelt een voorstelling met een verhaal of thema, vaak met liedjes en serieuze momenten tussen de grappen. Een comedian of stand-upcomedian staat met een microfoon op het podium en brengt vooral grappen en verhalen, los van een decor. Komiek is het algemene woord voor iemand die mensen aan het lachen maakt. Een conferencier is een ouder woord voor een cabaretier die een avond aan elkaar praat; je kent het nog van de oudejaarsconference. Veel Nederlandse comedians en komieken doen allebei: cabaret én stand-up.</p>`);
      if (standupNL.length) tekst.push(`<h2>Nederlandse comedians en komieken</h2>
        <p>Wie zoekt naar een comedian of komiek, zoekt vaak hetzelfde als wie naar een cabaretier zoekt: iemand die een zaal aan het lachen krijgt. Daarom staan ze op deze pagina samen. Bekende Nederlandse comedians die de komende tijd stand-up spelen, in theaters en <a href="/comedy-clubs/">comedyclubs</a>, zijn onder anderen ${namen(standupNL, 6)}. Alle comedyavonden staan bij <a href="${genrePad("stand-up")}">stand-up comedy</a>.</p>`);
      if (vlaams.length) tekst.push(`<h2>Comedians in Vlaanderen en België</h2>
        <p>Ook in Vlaanderen en de rest van België staan comedians en cabaretiers op het podium, van Vlaamse stand-up tot Nederlandse cabaretiers op tournee. In België spelen de komende tijd onder anderen ${namen(vlaams, 8)}.</p>`);
      if (festivalLinks.length) tekst.push(`<h2>Nieuwe en jonge cabaretiers</h2>
        <p>Jonge cabaretiers beginnen vaak op een cabaretfestival. Daar strijden nieuwe talenten om een prijs en een plek in het theater. Bekijk de finalisten van ${opsomming(festivalLinks)} bij de <a href="/festivals/">cabaretfestivals</a>.</p>`);
    } else {
      tekst.push(`<h2>Bekende ${esc(P.wie)}</h2>
        <p>Het vaakst te zien de komende tijd: ${opsomming(top.slice(0, 5).map(zin))}. ${plaatsZin}</p>`);
      if (soort === "vrouw") {
        const nl = opTournee.filter((x) => !belgen.includes(x)), be = vlaams;
        tekst.push(`<h2>Cabaretier, cabaretière of comedienne?</h2>
        <p>Een vrouwelijke cabaretier heet ook wel een cabaretière; wie vooral stand-up doet, is een comedian of comedienne. Op deze pagina staan ze samen: ${plural(items.length, "vrouwelijke cabaretier", "vrouwelijke cabaretiers")} met ${plural(gigs.length, "voorstelling", "voorstellingen")} in de agenda${nl.length && be.length ? `, waarvan ${nl.length} uit Nederland en ${be.length} uit Vlaanderen` : ""}.</p>`);
      }
      if (standup.length) tekst.push(`<h2>${soort === "vrouw" ? "Vrouwelijke" : "Mannelijke"} stand-upcomedians</h2>
        <p>Niet alleen cabaret: ook ${soort === "vrouw" ? "vrouwelijke" : "mannelijke"} comedians als ${namen(standup, 5)} staan op het podium met stand-upcomedy.</p>`);
    }
    if (oudejaars.length) tekst.push(`<h2>Oudejaarsconference</h2>
        <p>Aan het eind van het jaar blikken cabaretiers traditioneel terug in een oudejaarsconference. Dit seizoen spelen ${enMeer(oudejaars.map(({ a }) => artiestLink(a)), 6)} een oudejaarsvoorstelling.</p>`);
    if (tryouts.length) tekst.push(`<h2>Try-outs: als eerste kijken</h2>
        <p>Voordat een nieuwe voorstelling in première gaat, spelen cabaretiers vaak try-outs: de voorstelling is dan nog in ontwikkeling en de kaartjes zijn meestal goedkoper. Er staan nu ${plural(tryouts.length, "try-out", "try-outs")} in de agenda, onder meer van ${opsomming([...new Set(tryouts.map((g) => V.get(g.voorstelling).artiesten[0]))].slice(0, 4).map((id) => artiestLink(A.get(id))))}.</p>`);
    tekst.push(`<h2>Cabaretiers bij jou in de buurt</h2>
        <p>Zoek je een voorstelling dicht bij huis? Bekijk het aanbod per plaats, bijvoorbeeld in ${opsomming(steden.slice(0, 6).map(([p]) => plaatsLink(p)))}, of kijk in de <a href="/agenda/">agenda per maand</a>. Alle zalen staan bij de <a href="/theaters/">theaters</a>, en nieuw talent zie je vaak op de <a href="/festivals/">cabaretfestivals</a>.</p>`);

    const vragen = soort === "alle" ? [
      ["Wat is een cabaretier?", "Een cabaretier is een artiest die een theatervoorstelling maakt met humor, vaak afgewisseld met liedjes en serieuze momenten. Kenmerkend is de persoonlijke en maatschappelijke kijk op de wereld. Een vrouwelijke cabaretier heet ook wel een cabaretière."],
      ["Wat is het verschil tussen cabaret en stand-up comedy?", "Cabaret is een avondvullende voorstelling met een rode draad, vaak met liedjes en een decor. Stand-up comedy is losser: een comedian vertelt grappen en verhalen, meestal alleen met een microfoon. Veel artiesten doen allebei; op deze site vind je ze samen."],
      ["Welke cabaretiers staan nu het vaakst op het podium?", `De komende tijd zijn ${opsomming(top.slice(0, 5).map(zin))} het vaakst te zien.`],
      ...(oudejaars.length ? [["Welke cabaretiers spelen een oudejaarsconference?", `Dit seizoen spelen onder meer ${opsomming(oudejaars.slice(0, 6).map(({ a }) => artiestLink(a)))} een oudejaarsvoorstelling.`]] : []),
      ...(standupNL.length ? [["Welke comedians zijn er in Nederland?", `Bekende Nederlandse comedians en stand-upcomedians die nu op tournee zijn, zijn onder anderen ${namen(standupNL, 6)}. Ze staan in de lijst van A tot Z hierboven, samen met alle cabaretiers.`]] : []),
      ["Wat is een komiek?", "Komiek is het algemene woord voor iemand die mensen aan het lachen maakt: een cabaretier, een comedian of een stand-upcomedian. Alle komieken die nu met een voorstelling in de agenda staan, vind je op deze pagina."],
      ["Welke cabaretiers zijn er in Nederland?", `Op dit moment staan ${items.length} cabaretiers, comedians en komieken met voorstellingen in de agenda, van ${artiestLink(opTournee[0].a)} tot nieuw talent. De lijst van A tot Z hierboven toont ze allemaal, met hun speeldata.`],
      ["Hoe schrijf je cabaretier?", "Cabaretier, met één b en één r, van het Franse woord cabaret. Schrijfwijzen als cabaratier, caberatier of caberetier zijn niet juist. Een vrouwelijke cabaretier is een cabaretière."],
      ["Wat is een conferencier?", "Een conferencier is een ouder woord voor een cabaretier die een avond aan elkaar praat, met grappen en commentaar op de actualiteit. Het woord leeft voort in de oudejaarsconference."],
      ["Wat is een try-out?", `Een try-out is een voorstelling van een nieuw programma vóór de première. De cabaretier test dan wat werkt, en kaartjes zijn vaak goedkoper. Er staan nu ${plural(tryouts.length, "try-out", "try-outs")} in de agenda.`],
      ["Waar kan ik cabaretiers zien?", `In ${plural(tellers.zalen, "zaal", "zalen")} in ${plural(tellers.plaatsen, "plaats", "plaatsen")} in Nederland en België, van grote schouwburgen tot comedyclubs. Kijk per <a href="/plaatsen/">plaats</a> of per <a href="/theaters/">theater</a>.`],
      ["Staan oude of overleden cabaretiers ook op de lijst?", "Nee. Deze lijst toont cabaretiers die nu met een voorstelling in de agenda staan. Wie niet meer optreedt, staat er niet bij."],
      ["Hoe actueel is deze lijst?", "De speellijsten van de theaters worden elke nacht opnieuw opgehaald. Elke speeldatum linkt naar de bron. Wijzigingen zijn altijd voorbehouden: controleer de datum bij het theater voordat je kaartjes koopt."],
    ] : [
      [soort === "vrouw" ? "Wie zijn bekende vrouwelijke cabaretiers?" : "Wie zijn bekende mannelijke cabaretiers?", `De komende tijd staan ${opsomming(top.slice(0, 6).map(zin))} het vaakst op het podium.`],
      ...(soort === "vrouw" ? [["Hoe heet een vrouwelijke cabaretier?", "Een vrouwelijke cabaretier heet een cabaretière. In het dagelijks taalgebruik wordt ook gewoon cabaretier gezegd; een vrouwelijke stand-upcomedian heet ook wel comedienne."],
        ["Hoeveel vrouwelijke cabaretiers staan er nu in de agenda?", `${plural(items.length, "vrouwelijke cabaretier", "vrouwelijke cabaretiers")}, samen goed voor ${plural(gigs.length, "voorstelling", "voorstellingen")} in ${plural(steden.length, "plaats", "plaatsen")}. De lijst van A tot Z hierboven toont ze allemaal.`],
        ...(standup.length ? [["Welke vrouwelijke comedians doen stand-up?", `Onder meer ${namen(standup, 6)}.`]] : [])] : []),
      ...(soort === "man" && standupNL.length ? [["Wie zijn bekende Nederlandse comedians?", `Mannelijke comedians en komieken die nu stand-up spelen, zijn onder anderen ${namen(standupNL, 6)}.`]] : []),
      [soort === "vrouw" ? "Welke cabaretières staan binnenkort in het theater?" : "Welke mannelijke cabaretiers staan binnenkort in het theater?", `Binnenkort: ${opsomming(binnenkort.map((g) => `${artiestLink(A.get(V.get(g.voorstelling).artiesten.find((id) => items.some((x) => x.a.id === id))))} op ${fmt.dayMonth(g.datum)} in ${esc(T.get(g.theater).plaats)}`))}.`],
      ...(oudejaars.length ? [[soort === "vrouw" ? "Welke vrouwelijke cabaretiers spelen een oudejaarsconference?" : "Welke mannelijke cabaretiers spelen een oudejaarsconference?", `Dit seizoen onder meer ${opsomming(oudejaars.slice(0, 6).map(({ a }) => artiestLink(a)))}.`]] : []),
      ...(belgen.length ? [[soort === "vrouw" ? "Spelen er ook cabaretières in België?" : "Spelen er ook cabaretiers in België?", `Ja, in België spelen de komende tijd onder meer ${opsomming(belgen.filter(({ a }) => lijktArtiest(a.naam)).slice(0, 5).map(({ a }) => artiestLink(a)))}.`]] : []),
      [soort === "vrouw" ? "Staat een cabaretière er niet tussen?" : "Staat een cabaretier er niet tussen?", `Deze lijst is gebaseerd op openbare gegevens van Wikipedia en Wikidata. Wie daar (nog) niet in staat, vind je bij <a href="/alle-cabaretiers/">alle cabaretiers</a> of in het overzicht van <a href="/artiesten/">alle artiesten</a>.`],
    ];

    // Affiches met promobeeld van deze cabaretiers, net als op de homepage; zijn die er niet, dan kaarten.
    const ids = new Set(items.map(({ a }) => a.id));
    const affiches = nuInTheater((id) => ids.has(id));
    const kopTournee = soort === "alle" ? "Bekende cabaretiers op tournee" : `Bekende ${esc(P.wie)} op tournee`;
    const body = `<section class="block wrap" aria-labelledby="t">
      <div class="block-head"><h1 id="t">${esc(P.kop)}</h1><p>${intro}</p></div>
      ${soort === "alle" ? agendaKnoppen() : ""}
      ${affiches ? "" : `<h2 class="sub-head">${kopTournee}</h2>
      <div class="artists">${artiestKaarten(top)}</div>`}
    </section>
    ${affiches ? `<section class="wall wall-sub" aria-labelledby="nu-title">
      <div class="wrap wall-head">
        <h2 id="nu-title">${kopTournee}</h2>
      </div>
      ${strip("strip-nu", kopTournee, affiches)}
    </section>` : ""}
    <section class="block wrap az-blok" aria-labelledby="az-titel">
      <h2 class="${soort === "alle" ? "visually-hidden" : "sub-head"}" id="az-titel">${esc(P.naam)} van A tot Z</h2>
      ${azLijst(items, { zoekLabel: soort === "vrouw" ? "Zoek een cabaretière of comedian" : "Zoek een cabaretier of comedian", ...(soort === "alle" ? { voorbeeld: "Peter Pannekoek of Kim Schuddeboom", plank: lachendLezen("wand") } : soort === "vrouw" ? { advertentie: bolBlok({ wand: "vrouwen" }) } : {}) })}
      ${soort === "alle" ? "" : `<p class="zie-ook az-zie-ook">Bekijk ook ${andere.join(", ")} of <a href="/artiesten/">alle artiesten</a>.</p>`}
      <div class="seo-tekst prose">
        ${tekst.join("\n        ")}
      </div>
      ${faqHtml(vragen)}
    </section>`;
    const kruimels = soort === "alle" ? [["Alle cabaretiers", P.pad]] : [["Alle cabaretiers", "/alle-cabaretiers/"], [soort === "vrouw" ? "Vrouwen" : "Mannen", P.pad]];
    const jaar = db.today.slice(0, 4);
    // Cabaretier, comedian en komiek hebben dezelfde zoekintentie (verzoek van de eigenaar, november 2026).
    const titel = { alle: `Cabaretiers en comedians in Nederland en België (${jaar})`, vrouw: `Vrouwelijke cabaretiers en comedians: bekende namen (${jaar})`, man: `Mannelijke cabaretiers en comedians: bekende namen (${jaar})` }[soort];
    const desc = { alle: zinnen(`Lijst van ${items.length} cabaretiers, comedians en komieken, van A tot Z: bekende namen, mannen en vrouwen, met hun speellijst ${SEIZOEN}.`, "Met kaarten via het theater."),
      vrouw: zinnen(`Welke vrouwelijke cabaretiers en comedians zijn er? Een lijst van ${items.length} Nederlandse en Vlaamse cabaretières en comediennes, met hun speellijst.`, `Zoals ${opsomming(top.slice(0, 2).map(({ a }) => a.naam))}.`, "Met kaarten via het theater."),
      man: zinnen(`Welke mannelijke cabaretiers en comedians zijn er? Een lijst van ${items.length} Nederlandse en Vlaamse cabaretiers, comedians en komieken, met hun speellijst.`, `Zoals ${opsomming(top.slice(0, 2).map(({ a }) => a.naam))}.`, "Met kaarten via het theater.") }[soort];
    return layout({ title: titel, description: desc, path: P.pad, section: "artiesten", body, schema: { type: "CollectionPage", kruimels,
      hoofd: lijstLd([...items].sort((x, y) => x.a.naam.localeCompare(y.a.naam, "nl")).map(({ a }) => [a.naam, `/artiesten/${a.id}/`])),
      extra: [faqLd(vragen, P.pad)] } });
  }

  const GENRE_TEKST = {
    cabaret: "cabaret", "stand-up": "stand-up comedy", oudejaarsconference: "oudejaarsconference",
    komedie: "komedie", "open-mic": "open mics", improvisatie: "improvisatietheater",
    festival: "festivals", muzikaal: "muzikaal cabaret", satire: "satire", actueel: "actueel cabaret", kleinkunst: "kleinkunst", kindervoorstellingen: "kindervoorstelling", toneel: "toneel", engelstalig: "Engelstalige comedy",
  };
  // Na "Het genre is …": de naam van het genre zelf.
  const GENRE_NAAM = { ...GENRE_TEKST, muzikaal: "muzikaal" };
  // Theaterseizoen voor titels ("2026-2027"): vanaf augustus het nieuwe seizoen.
  const SEIZOEN = (() => { const [j, m] = db.today.split("-").map(Number); return m >= 8 ? `${j}-${j + 1}` : `${j - 1}-${j}`; })();
  // Meta-description van hele zinnen: de eerste altijd, de volgende alleen als het geheel onder de 155 tekens
  // blijft (Google kapt langer af). Geen datum van de eerstvolgende voorstelling: Google werkt die niet snel bij.
  const zinnen = (...delen) => delen.filter(Boolean).reduce((uit, z) => (!uit ? z : `${uit} ${z}`.length <= 155 ? `${uit} ${z}` : uit), "");
  const kort = (s, max = 158) => s.length <= max ? s : s.slice(0, s.lastIndexOf(" ", max - 1)) + "…";
  const opsomming = (items) => items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} en ${items.at(-1)}`;
  const telPer = (list, key) => {
    const m = new Map();
    for (const g of list) m.set(key(g), (m.get(key(g)) || 0) + 1);
    return [...m].sort((x, y) => y[1] - x[1] || String(x[0]).localeCompare(String(y[0]), "nl"));
  };
  const keer = (n) => (n === 1 ? "één keer" : `${n} keer`);
  const periode = (list) => list[0].datum === list.at(-1).datum
    ? `op ${fmt.long(list[0].datum)}`
    : `van ${fmt.full(list[0].datum)} tot en met ${fmt.full(list.at(-1).datum)}`;
  const theaterLink = (id) => `<a href="/theaters/${id}/">${esc(T.get(id).naam)}</a>`;
  function genrePad(g) { return `/agenda/${GENRE_SLUG[g] || g}/`; }
  const plaatsLink = (p) => `<a href="${plaatsPad(p)}">${esc(p)}</a>`;
  const bijzonder = (list, soort) => list.filter((g) => g.soort === soort && g.status !== "geannuleerd");
  const uitverkochtZin = (list) => {
    const u = list.filter((g) => g.status === "uitverkocht").length;
    if (!u) return "";
    return u === list.length ? (list.length === 1 ? " De voorstelling is uitverkocht." : " Alle voorstellingen zijn uitverkocht.") : ` ${u} van de ${list.length} voorstellingen ${u === 1 ? "is" : "zijn"} al uitverkocht.`;
  };
  const kaartenZin = "Kaarten koop je bij de zaal zelf: via de knop <em>Tickets</em> bij elke datum kom je op de speellijst van het theater of de artiest. Cabaretiers.com werkt de agenda elke nacht bij.";

  // Lopende tekst met tussenkoppen over de artiest, uit de agendagegevens.
  function artiestTekst(a, list) {
    if (!list.length) return "";
    const naam = esc(a.naam);
    const titels = [...new Set(list.map((g) => echteTitel(g.voorstelling)).filter(Boolean))];
    const showIds = [...new Set(list.map((g) => g.voorstelling).filter((vid) => echteTitel(vid)))];
    const genres = telPer(list, (g) => V.get(g.voorstelling).genre).map(([k]) => GENRE_NAAM[k]);
    const steden = telPer(list, (g) => T.get(g.theater).plaats);
    const zalen = telPer(list, (g) => g.theater);
    const jaren = [...new Set(list.map((g) => fmt.year(g.datum)))];
    const metTitels = titels.length === 1 ? ` met de voorstelling <em>${esc(titels[0])}</em>`
      : titels.length > 1 ? ` met de voorstellingen ${opsomming(titels.slice(0, 4).map((t) => `<em>${esc(t)}</em>`))}` : "";
    const delen = [];

    delen.push(`<h2 id="over-titel">${naam} live zien in ${opsomming(jaren.map(String))}</h2>
        <p>${naam} staat de komende tijd ${keer(list.length)} op het podium${metTitels}, ${periode(list)}${list.length > 1 ? `. De eerstvolgende voorstelling is op ${fmt.full(list[0].datum)}` : ""} in ${theaterLink(list[0].theater)} in ${plaatsLink(T.get(list[0].theater).plaats)}. Het genre is ${opsomming(genres.slice(0, 2))}.</p>`);

    if (showIds.length) {
      const over = [];
      const premiere = bijzonder(list, "première")[0];
      if (premiere) over.push(`De première is op ${fmt.long(premiere.datum)} in ${theaterLink(premiere.theater)}.`);
      const tryouts = bijzonder(list, "try-out");
      if (tryouts.length) over.push(tryouts.length === 1 ? `Op ${fmt.full(tryouts[0].datum)} is er een try-out in ${theaterLink(tryouts[0].theater)}.` : `${tryouts.length} voorstellingen zijn try-outs, waarbij de voorstelling nog in ontwikkeling is.`);
      const derniere = bijzonder(list, "dernière")[0];
      if (derniere) over.push(`De laatste voorstelling, de dernière, is op ${fmt.long(derniere.datum)} in ${theaterLink(derniere.theater)}.`);
      const perShow = showIds.slice(0, 4).map((vid) => {
        const n = list.filter((g) => g.voorstelling === vid).length;
        const t = esc(V.get(vid).titel);
        return `${voorstellingPad.has(vid) ? `<a href="${voorstellingPad.get(vid)}"><em>${t}</em></a>` : `<em>${t}</em>`}${list.length > 1 ? ` (${keer(n)})` : ""}`;
      });
      delen.push(`<h2>${showIds.length === 1 ? `De voorstelling van ${naam}` : `De voorstellingen van ${naam}`}</h2>
        <p>${showIds.length === 1 ? `${naam} speelt de voorstelling ${perShow[0]}.` : `${naam} speelt ${opsomming(perShow)}.`} ${over.join(" ")}</p>`);
    }

    const waar = [];
    if (steden.length > 1) waar.push(`De tournee komt langs ${plural(steden.length, "plaats", "plaatsen")}: ${steden.length > 8
      ? `${steden.slice(0, 8).map(([p]) => plaatsLink(p)).join(", ")} en nog ${plural(steden.length - 8, "andere plaats", "andere plaatsen")}`
      : opsomming(steden.map(([p]) => plaatsLink(p)))}.`);
    else waar.push(`${list.length === 1 ? "De voorstelling is" : "Alle voorstellingen zijn"} in ${zalen.length === 1 ? `${theaterLink(zalen[0][0])} in ` : ""}${plaatsLink(steden[0][0])}.`);
    if (zalen.length > 1 && zalen[0][1] > 1) waar.push(`Het vaakst is ${naam} te zien in ${theaterLink(zalen[0][0])} in ${esc(T.get(zalen[0][0]).plaats)} (${keer(zalen[0][1])}).`);
    const be = list.some((g) => T.get(g.theater).land === "BE"), nl = list.some((g) => T.get(g.theater).land === "NL");
    if (be && nl) waar.push("De tournee komt zowel in Nederland als in België langs.");
    else if (be) waar.push("Alle voorstellingen zijn in België.");
    delen.push(`<h2>Waar speelt ${naam}?</h2>
        <p>${waar.join(" ")}</p>`);

    // Wie in dezelfde zalen speelt: interne links naar verwante artiesten.
    const mijnZalen = new Set(zalen.map(([id]) => id));
    const partners = new Set(list.flatMap((g) => V.get(g.voorstelling).artiesten));
    const verwant = artiestenMetData.filter(({ a: b }) => !partners.has(b.id) && b.id !== a.id && !GEEN_CABARETIER.test(b.naam))
      .map((x) => ({ ...x, n: new Set(x.list.filter((g) => mijnZalen.has(g.theater)).map((g) => g.theater)).size }))
      .filter((x) => x.n > 0).sort((x, y) => y.n - x.n || y.list.length - x.list.length).slice(0, 5);

    delen.push(`<h2>Kaarten voor ${naam}</h2>
        <p>${kaartenZin}${uitverkochtZin(list)}</p>`);
    if (verwant.length) delen.push(`<h2>Meer cabaret in dezelfde zalen</h2>
        <p>In de theaters waar ${naam} speelt, staan ook ${opsomming(verwant.map(({ a: b }) => `<a href="${artiestPad(b.id)}">${esc(b.naam)}</a>`))} op het programma.</p>`);

    return `<section class="seo-tekst prose" aria-labelledby="over-titel">
        ${delen.join("\n        ")}
      </section>`;
  }

  // Veelgestelde vragen over één artiest; alleen vragen waar de agenda een antwoord op heeft.
  function artiestVragen(a, list) {
    if (!list.length) return [];
    const naam = esc(a.naam);
    const titels = [...new Set(list.map((g) => echteTitel(g.voorstelling)).filter(Boolean))];
    const steden = telPer(list, (g) => T.get(g.theater).plaats);
    const eerste = list[0];
    const vragen = [];
    vragen.push([`Wanneer speelt ${a.naam}?`, list.length === 1
      ? `${naam} speelt de komende tijd één keer: op ${fmt.full(eerste.datum)}${eerste.tijd ? ` om ${eerste.tijd}` : ""} in ${theaterLink(eerste.theater)} in ${esc(T.get(eerste.theater).plaats)}.`
      : `${naam} speelt de komende tijd ${keer(list.length)}, ${periode(list)}. De eerstvolgende voorstelling is op ${fmt.full(eerste.datum)}${eerste.tijd ? ` om ${eerste.tijd}` : ""} in ${theaterLink(eerste.theater)} in ${esc(T.get(eerste.theater).plaats)}.`]);
    vragen.push([`Waar treedt ${a.naam} op?`, steden.length > 1
      ? `In ${plural(steden.length, "plaats", "plaatsen")}, onder meer ${opsomming(steden.slice(0, 6).map(([p]) => plaatsLink(p)))}.`
      : `In ${new Set(list.map((g) => g.theater)).size === 1 ? `${theaterLink(eerste.theater)} in ` : ""}${plaatsLink(steden[0][0])}.`]);
    if (titels.length) vragen.push([titels.length === 1 ? `Wat is de voorstelling van ${a.naam}?` : `Welke voorstellingen speelt ${a.naam}?`,
      `${titels.length === 1 ? `De voorstelling heet <em>${esc(titels[0])}</em>.` : `${opsomming(titels.slice(0, 4).map((t) => `<em>${esc(t)}</em>`))}.`} Het genre is ${opsomming(telPer(list, (g) => V.get(g.voorstelling).genre).slice(0, 2).map(([k]) => GENRE_NAAM[k]))}.`]);
    const be = list.filter((g) => T.get(g.theater).land === "BE");
    if (be.length || a.land === "BE") vragen.push([`Speelt ${a.naam} ook in België?`, be.length
      ? `Ja, ${keer(be.length)}: in ${opsomming([...new Set(be.map((g) => T.get(g.theater).plaats))].map(plaatsLink))}.`
      : "Op dit moment staan er alleen voorstellingen in Nederland in de agenda."]);
    const oud = list.filter((g) => V.get(g.voorstelling).genre === "oudejaarsconference");
    if (oud.length) vragen.push([`Speelt ${a.naam} een oudejaarsconference?`, `Ja, ${naam} speelt dit seizoen een oudejaarsvoorstelling, ${keer(oud.length)}, de eerste op ${fmt.full(oud[0].datum)} in ${theaterLink(oud[0].theater)}.`]);
    const tryouts = bijzonder(list, "try-out");
    if (tryouts.length) vragen.push([`Zijn er try-outs van ${a.naam}?`, `Ja, ${keer(tryouts.length)}, de eerste op ${fmt.full(tryouts[0].datum)} in ${theaterLink(tryouts[0].theater)}. Bij een try-out is de voorstelling nog in ontwikkeling, en kaartjes zijn vaak goedkoper. Alle try-outs staan op <a href="/agenda/try-outs/">try-outs</a>.`]);
    const uit = list.filter((g) => g.status === "uitverkocht");
    const vrij = list.filter((g) => g.status === "gepland");
    vragen.push([`Is ${a.naam} uitverkocht?`, !uit.length
      ? "Bij geen van de voorstellingen meldt het theater dat ze uitverkocht zijn. Kijk voor de beschikbaarheid bij de zaal."
      : uit.length === list.length ? `Ja, ${list.length === 1 ? "de voorstelling is" : "alle voorstellingen in de agenda zijn"} uitverkocht. Soms komen er last minute kaarten vrij, dus houd de website en de sociale media van het theater in de gaten.`
        : `${uit.length} van de ${list.length} voorstellingen ${uit.length === 1 ? "is" : "zijn"} uitverkocht.${vrij.length ? ` De eerstvolgende voorstelling zonder melding van uitverkocht is op ${fmt.full(vrij[0].datum)} in ${theaterLink(vrij[0].theater)}.` : ""}`]);
    vragen.push([`Hoe koop ik kaarten voor ${a.naam}?`, "Kaarten koop je bij het theater zelf. Klik bij een speeldatum op de knop <em>Tickets</em>: die opent de speellijst van de zaal, waar je kaarten kunt bestellen."]);
    return vragen;
  }

  const ZAALSOORT = { theater: "theater", cultuurcentrum: "cultuurcentrum", comedyclub: "comedyclub", café: "café", festivalterrein: "festivalterrein" };

  // Genres van een zaal met links naar de genrepagina's ("cabaret (40), kindervoorstellingen (12)").
  const GENRE_MEERVOUD = { ...GENRE_TEKST, kindervoorstellingen: "kindervoorstellingen" };
  const genreLinks = (genres) => genres.map(([k, n]) => `${GENRE_PAGINAS.includes(k) ? `<a href="${genrePad(k)}">${esc(GENRE_MEERVOUD[k])}</a>` : esc(GENRE_MEERVOUD[k])} (${n})`);
  const meter = (m) => m >= 1000 ? `${String(Math.round(m / 100) / 10).replace(".", ",")} km` : `${m} meter`;
  const osmBron = `<a href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap</a>`;
  // Zinnen over het openbaar vervoer (hemelsbreed, uit OpenStreetMap).
  function ovZin(t) {
    const b = THEATER_BUURT[t.id];
    if (!b) return "";
    const delen = [];
    if (b.trein) delen.push(`het dichtstbijzijnde treinstation is ${esc(b.trein.naam)}, op ongeveer ${meter(b.trein.m)}`);
    if (b.metro) delen.push(`metrostation ${esc(b.metro.naam)} ligt op ${meter(b.metro.m)}`);
    if (b.tram) delen.push(`tramhalte ${esc(b.tram.naam)} op ${meter(b.tram.m)}`);
    if (b.bus && !(b.tram && b.tram.naam === b.bus.naam)) delen.push(`bushalte ${esc(b.bus.naam)} op ${meter(b.bus.m)}`);
    if (!delen.length) return "";
    const z = delen.join("; ");
    return `${z.charAt(0).toUpperCase()}${z.slice(1)} (hemelsbreed, volgens ${osmBron}).`;
  }
  function parkeerZin(t) {
    const p = THEATER_BUURT[t.id]?.parkeren;
    if (!p?.length) return "";
    return `In de buurt ${p.length === 1 ? "ligt" : "liggen"} ${opsomming(p.map((x) => `${x.garage ? "parkeergarage " : ""}${esc(x.naam)} (${meter(x.m)})`))}, volgens ${osmBron}.`;
  }
  // Eigen tekst van de zaal (uit THEATER_BEREIK) of anders OpenStreetMap.
  // Noemt de eigen tekst geen station of halte ("goed bereikbaar met het openbaar vervoer"), dan komt OpenStreetMap erbij.
  const eigenOv = (t) => {
    const e = THEATER_BEREIK[t.id]?.ov;
    if (!e) return ovZin(t);
    return /station|halte|tram|metro|bus|lijn/i.test(e.replace(/openbaar vervoer/gi, "")) ? esc(e) : [esc(e), ovZin(t)].filter(Boolean).join(" ");
  };
  const eigenParkeren = (t) => THEATER_BEREIK[t.id]?.parkeren ? esc(THEATER_BEREIK[t.id].parkeren) : parkeerZin(t);
  const eigenRolstoel = (t, naam) => THEATER_BEREIK[t.id]?.rolstoel ? esc(THEATER_BEREIK[t.id].rolstoel) : THEATER_BUURT[t.id]?.rolstoel ? ROLSTOEL[THEATER_BUURT[t.id].rolstoel](naam) : "";
  const bereikBron = (t, naam) => THEATER_BEREIK[t.id]?.bron ? `<a href="${esc(metUtm(THEATER_BEREIK[t.id].bron))}" rel="noopener">de website van ${naam}</a>` : "";
  const ROLSTOEL = {
    yes: (n) => `Volgens ${osmBron} is ${n} toegankelijk voor rolstoelgebruikers.`,
    limited: (n) => `Volgens ${osmBron} is ${n} gedeeltelijk toegankelijk voor rolstoelgebruikers.`,
    no: (n) => `Volgens ${osmBron} is ${n} niet goed toegankelijk voor rolstoelgebruikers.`,
  };

  // Lopende tekst over de zaal: wat voor zaal, het hele programma (alle genres), en de bereikbaarheid.
  function theaterTekst(t, list) {
    if (!list.length) return "";
    const naam = esc(t.naam);
    const genres = telPer(list.flatMap((g) => genresVanV(V.get(g.voorstelling))), (x) => x).filter(([k]) => GENRE_MEERVOUD[k]);
    const artiestTel = telPer(list.filter((g) => V.get(g.voorstelling).artiesten.length), (g) => V.get(g.voorstelling).artiesten[0])
      .filter(([id]) => !GEEN_CABARETIER.test(A.get(id).naam) && !A.get(id).geenArtiest);
    const maanden = telPer(list, (g) => g.datum.slice(0, 7));
    const soort = ZAALSOORT[t.soort];
    const adres = adresVan(t);
    const b = THEATER_BUURT[t.id];
    const delen = [];
    delen.push(`<h2 id="over-titel">Over ${naam}</h2>
        <p>${naam} is ${soort ? `een ${soort} ` : ""}in ${plaatsLink(t.plaats)}${adres ? `, aan ${esc(adres.straat)}` : ""}.${THEATER_BEREIK[t.id]?.zalen ? ` ${esc(THEATER_BEREIK[t.id].zalen)}` : b?.capaciteit ? ` Er is plaats voor ongeveer ${b.capaciteit} bezoekers (volgens ${osmBron}).` : ""}` +
      ` Op het programma ${list.length === 1 ? "staat één voorstelling" : `staan ${list.length} voorstellingen`}, ${periode(list)}.` +
      `${genres.length > 1 ? ` Je ziet er ${opsomming(genreLinks(genres.slice(0, 6)))}.` : genres.length ? ` Alles is ${GENRE_PAGINAS.includes(genres[0][0]) ? `<a href="${genrePad(genres[0][0])}">${esc(GENRE_MEERVOUD[genres[0][0]])}</a>` : esc(GENRE_MEERVOUD[genres[0][0]])}.` : ""}</p>`);
    // Vroegere naam (Comedytrain was Toomler), met bron.
    if (t.voorheen) delen.push(...t.voorheen.alineas.map((a, i, alle) => `<p>${esc(a)}${i === alle.length - 1 ? ` <a href="${esc(t.voorheen.bron)}" rel="noopener">Bron</a>` : ""}</p>`));
    const p2 = [];
    if (artiestTel.length) {
      const top = artiestTel.slice(0, 6).map(([id]) => `<a href="${artiestPad(id)}">${esc(A.get(id).naam)}</a>`);
      p2.push(artiestTel.length === 1 ? `Op het podium staat ${top[0]}.` : `Er spelen ${artiestTel.length} artiesten en gezelschappen, onder wie ${opsomming(top)}.`);
      if (artiestTel.length > 1 && artiestTel[0][1] > 1 && artiestTel[0][1] > artiestTel[1][1]) p2.push(`${esc(A.get(artiestTel[0][0]).naam)} staat er het vaakst (${keer(artiestTel[0][1])}).`);
    }
    if (maanden.length > 1 && maanden[0][1] > 1) p2.push(`De drukste maand is ${fmt.monthYear(maanden[0][0] + "-01")}, met ${maanden[0][1]} voorstellingen.`);
    const premieres = bijzonder(list, "première");
    if (premieres.length) p2.push(`${premieres.length === 1 ? "Première" : "Premières"}: ${perNaam(premieres, 3)}.`);
    const tryouts = bijzonder(list, "try-out");
    if (tryouts.length) p2.push(`Er ${tryouts.length === 1 ? "is één try-out" : `zijn ${tryouts.length} try-outs`}: voorstellingen die nog in ontwikkeling zijn, vaak voor een lagere prijs.`);
    const kind = list.filter((g) => heeftGenre(g, "kindervoorstellingen"));
    if (kind.length && kind.length < list.length) p2.push((() => { const titels = [...new Set(kind.map((g) => esc(echteTitel(g.voorstelling) || artistNames(g.voorstelling))))].filter(Boolean); return `Voor kinderen en families ${kind.length === 1 ? "staat er één kindervoorstelling" : `staan er ${kind.length} kindervoorstellingen`} op het programma${titels.length ? `${titels.length === 1 ? ": " : ", zoals "}${opsomming(titels.slice(0, 3))}` : ""}.`; })());
    const tekst = (p2.join(" ") + uitverkochtZin(list)).trim();
    if (tekst) delen.push(`<h2>Het programma van ${naam}</h2>
        <p>${tekst}</p>`);
    // Bereikbaarheid: adres, openbaar vervoer, parkeren en rolstoel (alleen wat bekend is).
    const eigen = THEATER_BEREIK[t.id];
    const bereik = [adres ? `Het adres is ${esc(adres.straat)}, ${esc([adres.postcode, adres.plaats].filter(Boolean).join(" "))}.` : "", eigenOv(t), eigenParkeren(t), eigenRolstoel(t, naam)].filter(Boolean);
    if (bereik.length) delen.push(`<h2 id="bereikbaarheid">Bereikbaarheid en parkeren ${esc(t.naam)}</h2>
        <p>${bereik.join(" ")}${eigen ? ` Dit is een samenvatting van ${bereikBron(t, naam)}; kijk daar voor actuele informatie over route, parkeren en toegankelijkheid.` : t.website ? ` Actuele informatie over route, parkeren en toegankelijkheid staat op <a href="${esc(metUtm(t.website))}" rel="noopener">de website van ${naam}</a>.` : ""}</p>`);
    const buren = zalenMetData.filter((x) => x.plaats === t.plaats && x.id !== t.id);
    delen.push(`<p>${buren.length
      ? `Meer theater in ${esc(t.plaats)} vind je bij ${opsomming(buren.slice(0, 5).map((x) => theaterLink(x.id)))}, of bekijk <a href="${plaatsPad(t.plaats)}">alle voorstellingen in ${esc(t.plaats)}</a>.`
      : `Bekijk ook <a href="${plaatsPad(t.plaats)}">alle voorstellingen in ${esc(t.plaats)}</a> of de <a href="/agenda/">volledige agenda</a>.`} ${kaartenZin}</p>`);
    return `<section class="seo-tekst prose" aria-labelledby="over-titel">
        ${delen.join("\n        ")}
      </section>`;
  }

  // "Jochem Myjer op 26 en 27 oktober, Rundfunk op 30 november en 1 december"
  const datums = (d) => {
    d = d.slice(0, 3);
    const zelfdeMaand = d.every((x) => x.slice(0, 7) === d[0].slice(0, 7));
    return zelfdeMaand && d.length > 1
      ? `${opsomming(d.map((x) => String(Number(x.slice(8)))))} ${fmt.dayMonth(d[0]).replace(/^\d+\s*/, "")}`
      : opsomming(d.map((x) => fmt.dayMonth(x)));
  };
  const perNaam = (gigs, max) => {
    const m = new Map();
    for (const g of gigs) { const n = esc(artistNames(g.voorstelling) || V.get(g.voorstelling).titel); m.set(n, [...(m.get(n) || []), g.datum]); }
    return opsomming([...m].slice(0, max).map(([n, d]) => `${n} op ${datums([...new Set(d)])}`)); // twee keer op één dag: de datum één keer
  };

  // Veelgestelde vragen over één zaal; alleen vragen waar de agenda een antwoord op heeft.
  function theaterVragen(t, list) {
    if (!list.length) return [];
    const naam = esc(t.naam);
    const metArtiest = list.filter((g) => V.get(g.voorstelling).artiesten.length);
    const artiestTel = telPer(metArtiest, (g) => V.get(g.voorstelling).artiesten[0]).filter(([id]) => !GEEN_CABARETIER.test(A.get(id).naam));
    const link = (id) => `<a href="${artiestPad(id)}">${esc(A.get(id).naam)}</a>`;
    const wat = (g) => `${esc(artistNames(g.voorstelling) || V.get(g.voorstelling).titel)}${echteTitel(g.voorstelling) ? ` met <em>${esc(echteTitel(g.voorstelling))}</em>` : ""}`;
    const vragen = [];
    if (t.voorheen) vragen.push([`Is ${t.naam} hetzelfde als ${t.voorheen.naam}?`, esc(t.voorheen.alineas.join(" "))]);
    if (artiestTel.length) vragen.push([`Welke artiesten spelen in ${t.naam}?`, artiestTel.length === 1
      ? `Op het programma staat ${link(artiestTel[0][0])}.`
      : `${artiestTel.length} artiesten, onder wie ${opsomming(artiestTel.slice(0, 8).map(([id]) => link(id)))}.`]);
    const e = list[0];
    vragen.push([`Wat is de eerstvolgende voorstelling in ${t.naam}?`, `${wat(e)}, op ${fmt.full(e.datum)}${e.tijd ? ` om ${e.tijd}` : ""}.${e.status === "uitverkocht" ? " Deze voorstelling is uitverkocht." : ""}`]);
    const maand = list[0].datum.slice(0, 7), inMaand = list.filter((g) => g.datum.startsWith(maand));
    if (inMaand.length > 1) vragen.push([`Wat is er in ${maandNaam(maand)} te zien in ${t.naam}?`, `${plural(inMaand.length, "voorstelling", "voorstellingen")}: ${perNaam(inMaand, 5)}${new Set(inMaand.map((g) => artistNames(g.voorstelling))).size > 5 ? " en meer" : ""}.`]);
    const oud = list.filter((g) => V.get(g.voorstelling).genre === "oudejaarsconference");
    const oudIds = [...new Set(oud.map((g) => V.get(g.voorstelling).artiesten[0]).filter(Boolean))];
    if (oud.length) vragen.push([`Is er een oudejaarsconference in ${t.naam}?`, `Ja: ${opsomming(oudIds.slice(0, 5).map(link))} ${oudIds.length === 1 ? "speelt" : "spelen"} er een oudejaarsvoorstelling, de eerste op ${fmt.full(oud[0].datum)}.`]);
    const tryouts = bijzonder(list, "try-out");
    if (tryouts.length) vragen.push([`Zijn er try-outs in ${t.naam}?`, `${tryouts.length === 1 ? `Ja, één: van ${esc(artistNames(tryouts[0].voorstelling))} op ${fmt.full(tryouts[0].datum)}` : `Ja, ${tryouts.length}, onder meer van ${opsomming([...new Set(tryouts.map((g) => esc(artistNames(g.voorstelling))))].filter(Boolean).slice(0, 4))}`}. Bij een try-out is de voorstelling nog in ontwikkeling, en kaartjes zijn vaak goedkoper. Alle try-outs staan op <a href="/agenda/try-outs/">try-outs</a>.`]);
    const uit = list.filter((g) => g.status === "uitverkocht");
    // Niet elke zaal heeft een wachtlijst (Jan van Besouw, mail december 2026), dus voor alle zalen dezelfde zin over
    // last minute kaarten (verzoek van de eigenaar 18 december 2026).
    if (uit.length) vragen.push([`Welke voorstellingen in ${t.naam} zijn uitverkocht?`, `${uit.length} van de ${list.length}, onder meer ${perNaam(uit, 4)}. Soms komen er last minute kaarten vrij, dus houd de website en de sociale media van ${esc(t.naam)} in de gaten.`]);
    const soort = ZAALSOORT[t.soort];
    const genres = telPer(list.flatMap((g) => genresVanV(V.get(g.voorstelling))), (x) => x).filter(([k]) => GENRE_MEERVOUD[k]);
    if (genres.length > 1) vragen.push([`Welke voorstellingen zijn er in ${t.naam} te zien?`, `${plural(list.length, "voorstelling", "voorstellingen")}: ${opsomming(genreLinks(genres.slice(0, 6)))}.`]);
    const kind = list.filter((g) => heeftGenre(g, "kindervoorstellingen"));
    if (kind.length && kind.length < list.length) vragen.push([`Zijn er kindervoorstellingen in ${t.naam}?`, `Ja, ${kind.length === 1 ? "één" : kind.length}, onder meer ${perNaam(kind, 3)}.`]);
    const adres = adresVan(t), b = THEATER_BUURT[t.id];
    const eigen = THEATER_BEREIK[t.id], bron = bereikBron(t, naam);
    const zl = THEATER_ZALEN[t.id];
    if (zl?.zalen?.length) vragen.push([`Welke zalen heeft ${t.naam} en hoeveel bezoekers passen erin?`, `${zl.zalen.length === 1 ? `${naam} heeft één zaal` : `${naam} heeft ${zl.zalen.length} zalen`}: ${opsomming(zl.zalen.map((x) => `${esc(x.naam)} (${esc(x.aantal)})`))}, volgens <a href="${esc(metUtm(zl.bron))}" rel="noopener">de website van ${naam}</a>.`]);
    else if (eigen?.zalen) vragen.push([`Welke zalen heeft ${t.naam} en hoeveel bezoekers passen erin?`, `${esc(eigen.zalen)} (volgens ${bron})`.replace(/\.? \(volgens/, " (volgens") + "."]);
    else if (b?.capaciteit) vragen.push([`Hoeveel bezoekers passen er in ${t.naam}?`, `Volgens ${osmBron} is er plaats voor ongeveer ${b.capaciteit} bezoekers.${t.website ? ` Het aantal stoelen per zaal staat op <a href="${esc(metUtm(t.website))}" rel="noopener">de website van ${naam}</a>.` : ""}`]);
    vragen.push([`Waar ligt ${t.naam}?`, `${naam} is ${soort ? `een ${soort} ` : ""}in ${plaatsLink(t.plaats)}, ${LANDEN[t.land]}${adres ? `, aan ${esc(adres.straat)}, ${esc([adres.postcode, adres.plaats].filter(Boolean).join(" "))}` : ""}.${!adres && t.website ? ` Het adres staat op <a href="${esc(metUtm(t.website))}" rel="noopener">de website van ${naam}</a>.` : ""}`]);
    const ov = eigenOv(t);
    if (ov) vragen.push([`Hoe kom ik met het openbaar vervoer bij ${t.naam}?`, `${ov}${eigen?.ov ? ` (Bron: ${bron}.)` : ""} Plan je reis met ${t.land === "BE" ? `<a href="https://www.delijn.be/nl/routeplanner/" rel="noopener">de routeplanner van De Lijn</a> of de NMBS` : `<a href="https://9292.nl/" rel="noopener">9292</a>`}.`]);
    const pk = eigenParkeren(t);
    if (pk) vragen.push([`Waar kan ik parkeren bij ${t.naam}?`, eigen?.parkeren ? `${pk} (Bron: ${bron}.)` : `${pk}${t.website ? ` Kijk op <a href="${esc(metUtm(t.website))}" rel="noopener">de website van ${naam}</a> of het theater zelf parkeerplaatsen of afspraken met een garage heeft.` : ""}`]);
    const rs = eigenRolstoel(t, naam);
    if (rs) vragen.push([`Is ${t.naam} toegankelijk voor rolstoelgebruikers?`, `${rs}${eigen?.rolstoel ? ` (Bron: ${bron}.)` : ""} Vraag het theater bij het bestellen van je kaarten naar rolstoelplaatsen en andere voorzieningen.`]);
    vragen.push([`Hoe koop ik kaarten voor ${t.naam}?`, `Kaarten koop je bij ${naam} zelf. Klik bij een voorstelling op de knop <em>Tickets</em>: die opent de speellijst van het theater, waar je kaarten kunt bestellen.`]);
    const buren = zalenMetData.filter((x) => x.plaats === t.plaats && x.id !== t.id);
    if (buren.length) vragen.push([`Welke theaters zijn er nog meer in ${t.plaats}?`, `Ook in ${opsomming(buren.slice(0, 5).map((x) => theaterLink(x.id)))}. Alle voorstellingen staan bij <a href="${plaatsPad(t.plaats)}">theater in ${esc(t.plaats)}</a>.`]);
    return vragen;
  }

  // Lopende tekst met tussenkoppen over een plaats, uit de agendagegevens.
  function plaatsTekst(p, list) {
    if (!list.length) return "";
    const naam = esc(p);
    const zalen = telPer(list, (g) => g.theater);
    const genres = telPer(list, (g) => V.get(g.voorstelling).genre);
    const artiestTel = telPer(list.filter((g) => V.get(g.voorstelling).artiesten.length), (g) => V.get(g.voorstelling).artiesten[0])
      .filter(([id]) => !GEEN_CABARETIER.test(A.get(id).naam));
    const maanden = telPer(list, (g) => g.datum.slice(0, 7));
    const cabaret = list.filter((g) => heeftGenre(g, "cabaret")).length;
    const SOORT = { cultuurcentrum: "cultuurcentrum", comedyclub: "comedyclub", "café": "café" };
    const delen = [];
    // Deze pagina gaat over theater in de plaats (zalen, programma); cabaret heeft een eigen pagina per plaats.
    delen.push(`<h2 id="over-titel">Theater in ${naam}</h2>
        <p>In ${naam} ${list.length === 1 ? "staat één theatervoorstelling" : `staan ${list.length} theatervoorstellingen`} op de agenda, ${periode(list)}, ${zalen.length === 1 ? `in ${theaterLink(zalen[0][0])}` : `in ${zalen.length} theaters en zalen`}.` +
      ` ${genres.length > 1 ? `Op het programma: ${opsomming(genres.slice(0, 4).map(([k, n]) => `${n} keer ${GENRE_TEKST[k]}`))}.` : `Alles is ${GENRE_TEKST[genres[0][0]]}.`}` +
      `${heeftGenrePlaats("cabaret", p) ? ` Zoek je alleen cabaret? Kijk bij <a href="/agenda/cabaret/${plaatsId(p)}/">cabaret in ${naam}</a>.` : ""}` +
      `${heeftGenrePlaats("kindervoorstellingen", p) ? ` Met kinderen? Bekijk de <a href="/agenda/kindervoorstellingen/${plaatsId(p)}/">kindervoorstellingen in ${naam}</a>.` : ""}</p>`);
    delen.push(`<h2>${zalen.length === 1 ? `Het theater in ${naam}` : `Theaters en zalen in ${naam}`}</h2>
        <ul>${zalen.map(([id, n]) => { const t = T.get(id), eerste = list.find((g) => g.theater === id); return `<li>${theaterLink(id)}${SOORT[t.soort] ? ` (${SOORT[t.soort]})` : ""}: ${plural(n, "voorstelling", "voorstellingen")}, de eerste op ${fmt.dayMonth(eerste.datum)}${t.website ? ` (<a href="${esc(metUtm(t.website))}" rel="noopener">website</a>)` : ""}</li>`; }).join("")}</ul>`);
    if (artiestTel.length) {
      const top = artiestTel.slice(0, 8).map(([id, n]) => `<a href="${artiestPad(id)}">${esc(A.get(id).naam)}</a>${n > 1 ? ` (${keer(n)})` : ""}`);
      delen.push(`<h2>Wie staat er op het toneel in ${naam}?</h2>
        <p>${artiestTel.length === 1 ? `Op het programma staat ${top[0]}.` : `${artiestTel.length} artiesten treden de komende tijd op in ${naam}, onder wie ${opsomming(top)}.`}` +
        `${maanden.length > 1 && maanden[0][1] > 1 ? ` De drukste maand in het theater is ${fmt.monthYear(maanden[0][0] + "-01")}, met ${maanden[0][1]} voorstellingen.` : ""}${uitverkochtZin(list)}</p>`);
    }
    // Vanavond en dit weekend (zoektermen als "theater Eindhoven vanavond", "cabaret dit weekend").
    {
      const open = list.filter((g) => g.status !== "geannuleerd");
      const vanavond = open.filter((g) => g.datum === vandaagDag), dw = weekendLijst(open);
      delen.push(`<h2>Vanavond en dit weekend in ${naam}</h2>
        <p>${vanavond.length ? `Vanavond (${esc(fmt.long(vandaagDag))}) ${vanavond.length === 1 ? "staat er één voorstelling" : `staan er ${vanavond.length} voorstellingen`} op het programma: ${avondZin(vanavond, 4)}.` : `Vanavond staat er in ${naam} niets in de agenda.`}` +
        ` ${dw.length ? `Dit weekend, ${esc(weekendPeriode())}, ${dw.length === 1 ? "is er één voorstelling" : `zijn er ${dw.length} voorstellingen`}: ${avondZin(dw, 5, true)}.` : `Dit weekend staat er in ${naam} niets in de agenda.`}` +
        ` Bekijk ook wat er <a href="/vanavond/">vanavond</a> en <a href="/dit-weekend/">dit weekend</a> in heel Nederland en België te zien is.</p>`);
    }
    const bijz = [];
    const tryouts = bijzonder(list, "try-out"), premieres = bijzonder(list, "première");
    if (premieres.length) bijz.push(`${premieres.length === 1 ? "Er is een première" : `Er zijn ${premieres.length} premières`}: ${opsomming(premieres.slice(0, 3).map((g) => `${esc(artistNames(g.voorstelling))} op ${fmt.dayMonth(g.datum)} in ${theaterLink(g.theater)}`))}.`);
    if (tryouts.length) bijz.push(`${tryouts.length === 1 ? `Eén voorstelling is een try-out` : `${tryouts.length} voorstellingen zijn try-outs`}: de voorstelling is dan nog in ontwikkeling, en kaarten zijn vaak goedkoper.`);
    const oud = list.filter((g) => V.get(g.voorstelling).genre === "oudejaarsconference");
    if (oud.length) bijz.push(`Rond de jaarwisseling ${oud.length === 1 ? "is er een oudejaarsvoorstelling" : `zijn er ${oud.length} oudejaarsvoorstellingen`}, van ${opsomming([...new Set(oud.map((g) => esc(artistNames(g.voorstelling))))].slice(0, 4))}.`);
    // De kop noemt alleen wat er is: "Try-outs en premières in Leiden".
    const soorten = [premieres.length && (premieres.length === 1 ? "première" : "premières"), tryouts.length && (tryouts.length === 1 ? "try-out" : "try-outs"), oud.length && "oudejaars"].filter(Boolean);
    if (bijz.length) delen.push(`<h2>${opsomming(soorten).replace(/^./, (c) => c.toUpperCase())} in ${naam}</h2>
        <p>${bijz.join(" ")}</p>`);
    // Plaatsen waar dezelfde artiesten ook spelen (in hetzelfde land), het meest overlappend eerst.
    const land = landVanPlaats(p);
    const hier = new Set(list.flatMap((g) => V.get(g.voorstelling).artiesten));
    const overlap = new Map();
    for (const g of db.upcoming) {
      const x = T.get(g.theater).plaats;
      if (x === p || landVanPlaats(x) !== land || !V.get(g.voorstelling).artiesten.some((a) => hier.has(a))) continue;
      overlap.set(x, (overlap.get(x) || 0) + 1);
    }
    // Gewogen naar de grootte van die plaats, zodat niet altijd Amsterdam en Rotterdam bovenaan staan.
    const score = ([x, n]) => n / Math.sqrt(perPlaats(x).length);
    const andere = [...overlap].filter(([, n]) => n >= 2).sort((a, b) => score(b) - score(a) || a[0].localeCompare(b[0], "nl")).slice(0, 6);
    delen.push(`<h2>Theater in andere plaatsen</h2>
        <p>${andere.length ? `Wie in ${naam} speelt, staat ook vaak in het theater in ${opsomming(andere.map(([x]) => plaatsLink(x)))}. Bekijk <a href="/plaatsen/">alle plaatsen</a> of de <a href="/agenda/">volledige agenda</a>.` : `Bekijk ook de <a href="/agenda/">volledige agenda</a>.`} ${kaartenZin}</p>`);
    return `<section class="seo-tekst prose" aria-labelledby="over-titel">
        ${delen.join("\n        ")}
      </section>`;
  }

  // Veelgestelde vragen over een plaats; alleen vragen waar de agenda een antwoord op heeft.
  function plaatsVragen(p, list) {
    if (!list.length) return [];
    const naam = esc(p);
    const zalen = telPer(list, (g) => g.theater);
    const artiestTel = telPer(list.filter((g) => V.get(g.voorstelling).artiesten.length), (g) => V.get(g.voorstelling).artiesten[0])
      .filter(([id]) => !GEEN_CABARETIER.test(A.get(id).naam));
    const link = (id) => `<a href="${artiestPad(id)}">${esc(A.get(id).naam)}</a>`;
    const wat = (g) => `${esc(artistNames(g.voorstelling) || V.get(g.voorstelling).titel)}${echteTitel(g.voorstelling) ? ` met <em>${esc(echteTitel(g.voorstelling))}</em>` : ""}`;
    const vragen = [];
    vragen.push([`Welke theaters zijn er in ${p}?`, zalen.length === 1
      ? `In deze agenda: ${theaterLink(zalen[0][0])}. Daar ${zalen[0][1] === 1 ? "staat één voorstelling" : `staan ${zalen[0][1]} voorstellingen`} op het programma.`
      : `In deze agenda staan ${zalen.length} theaters en zalen: ${opsomming(zalen.slice(0, 8).map(([id, n]) => `${theaterLink(id)} (${n})`))}${zalen.length > 8 ? " en meer" : ""}. Tussen haakjes staat het aantal voorstellingen.`]);
    if (artiestTel.length) vragen.push([`Wie treedt er op in het theater in ${p}?`, artiestTel.length === 1
      ? `Op het programma staat ${link(artiestTel[0][0])}.`
      : `${artiestTel.length} artiesten, onder wie ${opsomming(artiestTel.slice(0, 8).map(([id]) => link(id)))}.`]);
    const e = list[0];
    vragen.push([`Wat is de eerstvolgende theatervoorstelling in ${p}?`, `${wat(e)}, op ${fmt.full(e.datum)}${e.tijd ? ` om ${e.tijd}` : ""} in ${theaterLink(e.theater)}.${e.status === "uitverkocht" ? " Deze voorstelling is uitverkocht." : ""}`]);
    {
      const open = list.filter((g) => g.status !== "geannuleerd");
      const vanavond = open.filter((g) => g.datum === vandaagDag), dw = weekendLijst(open);
      vragen.push([`Wat is er vanavond te doen in ${p}?`, vanavond.length ? `Vanavond (${esc(fmt.long(vandaagDag))}): ${avondZin(vanavond, 5)}.` : `Vanavond staat er in ${naam} niets in de agenda. De eerstvolgende voorstelling is op ${esc(fmt.full(e.datum))}: ${wat(e)} in ${theaterLink(e.theater)}.`]);
      vragen.push([`Wat is er dit weekend te zien in ${p}?`, dw.length ? `Dit weekend (${esc(weekendPeriode())}): ${avondZin(dw, 6, true)}.` : `Dit weekend staat er in ${naam} niets in de agenda. Bekijk wat er <a href="/dit-weekend/">dit weekend</a> elders te zien is.`]);
    }
    const maand = list[0].datum.slice(0, 7), inMaand = list.filter((g) => g.datum.startsWith(maand));
    if (inMaand.length > 1) vragen.push([`Wat is er in ${maandNaam(maand)} te zien in ${p}?`, `${plural(inMaand.length, "voorstelling", "voorstellingen")}: ${perNaam(inMaand, 5)}${new Set(inMaand.map((g) => artistNames(g.voorstelling))).size > 5 ? " en meer" : ""}.`]);
    const cab = list.filter((g) => heeftGenre(g, "cabaret"));
    if (heeftGenrePlaats("cabaret", p)) vragen.push([`Is er cabaret in ${p}?`, `Ja, ${plural(cab.length, "cabaretvoorstelling", "cabaretvoorstellingen")}. Alle cabaret op een rij staat op <a href="/agenda/cabaret/${plaatsId(p)}/">cabaret in ${naam}</a>.`]);
    const kinder = list.filter((g) => heeftGenre(g, "kindervoorstellingen"));
    if (heeftGenrePlaats("kindervoorstellingen", p)) vragen.push([`Zijn er kindervoorstellingen in ${p}?`, `Ja, ${plural(kinder.length, "kinder- of familievoorstelling", "kinder- en familievoorstellingen")}, onder meer ${perNaam(kinder, 3)}. Alles op een rij staat op <a href="/agenda/kindervoorstellingen/${plaatsId(p)}/">kindervoorstellingen in ${naam}</a>.`]);
    const standup = list.filter((g) => heeftGenre(g, "stand-up"));
    if (standup.length) vragen.push([`Is er stand-up comedy in ${p}?`, `Ja, ${plural(standup.length, "voorstelling", "voorstellingen")}, onder meer ${perNaam(standup, 3)}.`]);
    const oud = list.filter((g) => V.get(g.voorstelling).genre === "oudejaarsconference");
    const oudIds = [...new Set(oud.map((g) => V.get(g.voorstelling).artiesten[0]).filter(Boolean))];
    if (oud.length) vragen.push([`Is er een oudejaarsconference in ${p}?`, `Ja: ${opsomming(oudIds.slice(0, 5).map(link))} ${oudIds.length === 1 ? "speelt" : "spelen"} er een oudejaarsvoorstelling, de eerste op ${fmt.full(oud[0].datum)}.`]);
    const tryouts = bijzonder(list, "try-out");
    if (tryouts.length) vragen.push([`Zijn er try-outs in ${p}?`, `Ja, ${tryouts.length === 1 ? `één: van ${esc(artistNames(tryouts[0].voorstelling))} op ${fmt.full(tryouts[0].datum)}` : `${tryouts.length}, onder meer van ${opsomming([...new Set(tryouts.map((g) => esc(artistNames(g.voorstelling))))].filter(Boolean).slice(0, 4))}`}. Bij een try-out is de voorstelling nog in ontwikkeling, en kaartjes zijn vaak goedkoper. Alle try-outs staan op <a href="/agenda/try-outs/">try-outs</a>.`]);
    const uit = list.filter((g) => g.status === "uitverkocht");
    if (uit.length) vragen.push([`Welke voorstellingen in ${p} zijn uitverkocht?`, `${uit.length} van de ${list.length}, onder meer ${perNaam(uit, 4)}. Soms komen er last minute kaarten vrij, dus houd de website en de sociale media van de theaters in de gaten.`]);
    vragen.push([`Hoe koop ik theaterkaarten in ${p}?`, `Kaarten koop je bij het theater zelf. Klik bij een voorstelling op de knop <em>Tickets</em>: die opent de speellijst van het theater of de artiest, waar je kaarten kunt bestellen.`]);
    return vragen;
  }

  // Rechtenvrije foto (Wikimedia Commons) met verplichte naamsvermelding en licentie; bij promomateriaal alleen de fotograaf.
  // heel: true (promo.json) toont de foto in zijn eigen verhouding, zonder uitsnede (voorwaarde van de afzender).
  // Foto in de kop zonder bijschrift (artiest-, voorstellings- en theaterpagina's, verzoek van de eigenaar, november
  // 2026); de maker staat als tooltip, en waar de licentie of afspraak om naamsvermelding vraagt onderaan (fotoCredit).
  const kopFoto = (a, klasse = "artiest-foto") => `<figure class="${klasse}">
          <img src="${esc(a.foto.bestand)}" alt="${esc(a.foto.alt)}"${a.foto.heel ? ' class="heel"' : uitsnede(a.foto, klasse === "artiest-foto" ? 4 / 5 : 4 / 3)}${a.foto.maker ? ` title="Foto: ${esc(a.foto.maker)}"` : ""}${a.foto.breedte ? ` width="${a.foto.breedte}" height="${a.foto.hoogte}"` : ""} loading="eager" decoding="async" fetchpriority="high">
        </figure>`;
  // Naamsvermelding onderaan: promofoto's met een bekende fotograaf, en Wikimedia-foto's met CC BY of CC BY-SA.
  const fotoCredit = (f) => {
    if (!f || !f.maker) return "";
    if (f.promo) return `<p class="foto-credit">Foto bovenaan: ${esc(f.maker)}.</p>`;
    if (!/^CC BY/i.test(f.licentie || "")) return "";
    return `<p class="foto-credit">Foto bovenaan: <a href="${esc(f.bron)}" rel="noopener">${esc(f.maker)}</a>, ${f.licentieUrl ? `<a href="${esc(f.licentieUrl)}" rel="noopener license">${esc(f.licentie)}</a>` : esc(f.licentie)}.</p>`;
  };

  // Video's van YouTube (promotiemateriaal, data/promo.json). Zonder klik niets van YouTube:
  // agenda.js zet bij een klik de speler van youtube-nocookie.com neer; zonder JavaScript een gewone link.
  const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg>';
  const videosHtml = (a) => `<section class="videos" aria-labelledby="videos-titel">
        <h2 id="videos-titel">Video's van ${esc(a.naam)}</h2>
        <ul style="${ink(a.kleur)}">${a.videos.map((v) => `<li><a class="video" href="https://www.youtube.com/watch?v=${esc(v.youtube)}" data-youtube="${esc(v.youtube)}" target="_blank" rel="noopener"><span class="video-play">${PLAY}</span><span class="video-titel">${esc(v.titel)}</span><span class="video-bron">YouTube</span></a></li>`).join("")}</ul>
        <p class="video-noot">De video's komen van YouTube en laden pas als je erop klikt.</p>
      </section>`;

  // "Eerder te zien": de laatste voorstellingen uit het archief op een artiestpagina zonder komende voorstellingen,
  // nieuwste eerst, zonder kaartjesknoppen.
  function eerderBlok(a, eerder) {
    const zaal = (id) => (zaalHeeftPagina(id) ? `<a href="/theaters/${id}/">${esc(T.get(id).naam)}</a>` : esc(T.get(id).naam));
    const ids = eerder.map((g) => g.voorstelling);
    const rijen = eerder.slice(0, 15).map((g) => {
      const t = echteTitel(g.voorstelling);
      return `<li>${esc(fmt.long(g.datum))}: ${t ? `<em>${showLink(g.voorstelling, esc(t))}</em>${esc(metWie(g.voorstelling, ids, [a.id]))} in ` : ""}${zaal(g.theater)}, ${esc(T.get(g.theater).plaats)}</li>`;
    }).join("");
    return `<section class="seo-tekst prose eerder" aria-labelledby="eerder-titel">
          <h2 id="eerder-titel">Eerder te zien</h2>
          <p>Op dit moment staan er geen voorstellingen van ${esc(a.naam)} in de agenda. Zodra er nieuwe speeldata zijn, staan ze hier. Dit waren de laatste voorstellingen in onze agenda:</p>
          <ul>${rijen}</ul>
        </section>`;
  }

  // Korte intro in de kop van de artiestpagina: de eerste zin van Wikipedia, anders uit de agenda (wat en waar, zonder
  // aantallen; verzoek van de eigenaar december 2026).
  // Op de eigen artiestpagina meer over de artiest (verzoek van de eigenaar, december 2026): de intro als omschrijving
  // (of de eigen omschrijving van de website) en bij een persoon het vak, uit de genres van de eigen voorstellingen.
  const COMEDIAN = new Set(["stand-up", "open-mic", "improvisatie", "engelstalig"]);
  const CABARETIER = new Set(["cabaret", "muzikaal", "satire", "actueel", "oudejaarsconference", "kleinkunst"]);
  function artiestVolledigLd(a, list) {
    const ld = artiestLd(a.id);
    const omschrijving = ARTIEST_BIOS[a.id]?.intro || ARTIEST_OMSCHRIJVINGEN[a.id]?.tekst;
    const genres = telPer((list.length ? list : db.eerderVoorArtist(a.id)).map((g) => V.get(g.voorstelling)?.genre).filter(Boolean), (x) => x);
    const hoofd = genres[0]?.[0];
    const vak = ld["@type"] === "Person" && hoofd ? (COMEDIAN.has(hoofd) ? "Comedian" : CABARETIER.has(hoofd) ? "Cabaretier" : null) : null;
    return { ...ld, ...(omschrijving ? { description: omschrijving } : {}), ...(vak ? { jobTitle: vak } : {}) };
  }
  function artiestIntro(a, list) {
    const b = ARTIEST_BIOS[a.id];
    if (b) return `<p class="zaal-bio">${esc(b.intro)}</p>`;
    const o = ARTIEST_OMSCHRIJVINGEN[a.id];
    if (o) return `<p class="zaal-bio">${esc(o.tekst)} <span class="zaal-bio-bron">(<a href="${esc(metUtm(o.bron))}" rel="noopener">omschrijving van de eigen website</a>)</span></p>`;
    if (!list.length) return "";
    const titels = [...new Set(list.map((g) => echteTitel(g.voorstelling)).filter(Boolean))];
    const genres = telPer(list.flatMap((g) => genresVanV(V.get(g.voorstelling))), (x) => x).map(([x]) => GENRE_TEKST[x]).filter(Boolean).slice(0, 2);
    const zalen = telPer(list, (g) => g.theater).slice(0, 2).map(([t]) => `${esc(T.get(t).naam)} in ${esc(T.get(t).plaats)}`);
    const landen = new Set(list.map((g) => T.get(g.theater).land));
    const waar = landen.size > 1 ? "in Nederland en België" : landen.has("BE") ? "in België" : "in Nederland";
    const wat = titels.length === 1 ? `de voorstelling “${esc(titels[0])}”` : titels.length > 1 ? `de voorstellingen ${opsomming(titels.slice(0, 3).map((t) => `“${esc(t)}”`))}` : "";
    const genreZin = genres.length ? ` (${opsomming(genres.map(esc))})` : "";
    const zin = wat ? `${esc(a.naam)} speelt ${wat}${genreZin} ${waar}` : `${esc(a.naam)} staat ${waar} op het podium${genreZin}`;
    return `<p class="zaal-bio">${zin}${zalen.length ? `, onder meer in ${opsomming(zalen)}` : ""}.</p>`;
  }
  // Biografie onder de speellijst, recensies, podcast en video's: in eigen woorden geschreven (op basis van de feiten
  // uit Wikipedia, zonder vermelding), de eerste drie alinea's zichtbaar, de rest achter "Lees de hele biografie".
  function artiestBio(a) {
    const b = ARTIEST_BIOS[a.id];
    if (!b) return "";
    const al = b.alineas.filter((x) => x.length >= 40);
    if (!al.length) return "";
    const p = (x) => `<p>${esc(x)}</p>`;
    return `<section class="bio prose" aria-labelledby="bio-titel">
          <h2 id="bio-titel" class="sub-head">Biografie van ${esc(a.naam)}</h2>
          ${al.slice(0, 3).map(p).join("")}
          ${al.length > 3 ? `<details class="bio-meer"><summary>Lees de hele biografie</summary>${al.slice(3).map(p).join("")}</details>` : ""}
        </section>`;
  }
  function artistPage(a) {
    const list = db.gigsForArtist(a.id);
    // Zonder komende voorstellingen blijft de pagina bestaan (verzoek van de eigenaar, december 2026), met de
    // voorstellingen die eerder in de agenda stonden.
    const eerder = list.length ? [] : db.eerderVoorArtist(a.id);
    const titles = [...new Set(list.map((g) => echteTitel(g.voorstelling)).filter(Boolean))];
    const showIds = [...new Set((list.length ? list : eerder).map((g) => g.voorstelling).filter((vid) => echteTitel(vid)))];
    const eerderTitels = [...new Set(eerder.map((g) => echteTitel(g.voorstelling)).filter(Boolean))];
    const partners = [...new Set(list.flatMap((g) => V.get(g.voorstelling).artiesten))].filter((x) => x !== a.id && !(a.ookIn || []).includes(x));
    const cityCount = new Set(list.map((g) => T.get(g.theater).plaats)).size;
    const summary = list.length
      ? `${plural(list.length, "speeldatum", "speeldata")} in ${plural(cityCount, "plaats", "plaatsen")}${partners.length ? `, samen met ${partners.map((p) => `<a href="${artiestPad(p)}">${esc(A.get(p).naam)}</a>`).join(" en ")}` : ""}.`
      : a.nietOpTournee ? `Op dit moment staan er geen voorstellingen van ${esc(a.naam)} in de agenda.` : "Op dit moment staan er geen voorstellingen gepland.";
    const festival = [...F.values()].find((f) => (f.artiesten || []).includes(a.id));
    // "Speellijst 2026-2027": zo zoeken mensen ("theo maassen speellijst 2027", Search Console november 2026).
    const jaren = list.length ? [...new Set([list[0].datum.slice(0, 4), list.at(-1).datum.slice(0, 4)])].join("-") : "";
    const eersteJaar = list.length ? Number(list[0].datum.slice(0, 4)) : 0;
    let laatsteJaar = list.length ? Number(list.at(-1).datum.slice(0, 4)) : 0;
    if (laatsteJaar > eersteJaar + 1 && list.filter((g) => g.datum.startsWith(String(laatsteJaar))).length < 3) laatsteJaar--;
    const jarenTitel = laatsteJaar > eersteJaar ? `${eersteJaar}-${laatsteJaar}` : String(eersteJaar);
    // "Alle data 2026 en 2027", "Alle data van 2026 tot en met 2028" (niet "2026 en 2028", dan lijkt 2027 te ontbreken).
    const jarenZin = !list.length ? "" : jaren.includes("-") ? (Number(jaren.slice(5)) - Number(jaren.slice(0, 4)) > 1 ? `van ${jaren.replace("-", " tot en met ")}` : jaren.replace("-", " en ")) : jaren;
    // Kop zoals de theaterpagina's (verzoek van de eigenaar, november 2026): kruimelpad in het vlak, de naam, de
    // voorstellingen als ronde knopjes, het aantal als tekst en de foto rechts (zonder foto de beginletter); zoeken en
    // filters onder de stippellijn.
    const extra = [
      partners.length ? `Samen met ${opsomming(partners.map((p) => `<a href="${artiestPad(p)}">${esc(A.get(p).naam)}</a>`))}.` : "",
      (a.ookIn || []).filter((x) => A.has(x)).length ? `Ook te zien ${a.ookIn.every((x) => A.get(x)?.geenArtiest) ? "in" : "als"} ${opsomming(a.ookIn.filter((x) => A.has(x)).map((x) => `<a href="${artiestPad(x)}">${esc(A.get(x).naam)}</a>`))}.` : "",
      festival ? `Onderdeel van <a href="/festivals/${festival.id}/">${esc(festival.naam)}</a>.` : "",
    ].filter(Boolean).join(" ");
    const aantal = list.length ? `${plural(list.length, "voorstelling", "voorstellingen")} in ${plural(cityCount, "plaats", "plaatsen")}` : a.nietOpTournee ? `Op dit moment staan er geen voorstellingen van ${esc(a.naam)} in de agenda.` : "Op dit moment staan er geen voorstellingen gepland.";
    // Website en sociale media van de artiest zelf (verzoek van de eigenaar, november 2026): de website als rond knopje
    // met een wereldbol (met utm, zoals de zalen), de profielen als icoonknopjes zoals op de theaterpagina's (eigen profielen zonder utm).
    const al = ARTIEST_LINKS[a.id] || {};
    const alItems = [
      al.website ? `<li><a href="${esc(metUtm(al.website))}" rel="noopener" aria-label="Website van ${esc(a.naam)}" title="Website">${ICON.web}</a></li>` : "",
      ...SITE.social.filter((x) => al[x.naam.toLowerCase()]).map((x) => `<li><a href="${esc(al[x.naam.toLowerCase()])}" rel="noopener" aria-label="${esc(a.naam)} op ${x.naam}" title="${x.naam}">${x.icoon}</a></li>`),
    ].join("");
    const artiestLinks = alItems ? `<ul class="zaal-socials artiest-links">${alItems}</ul>` : "";
    const body = `<div class="detail-hero zaal-kop artiest-kop" style="${ink(a.kleur)}">
      <!--kruimelpad-->
      <div class="wrap${a.foto ? " hero-met-foto" : ""}">
        <div class="hero-tekst">
          <h1>${esc(a.naam)}</h1>
          ${artiestLinks}
          <p class="zaal-aantal">${aantal}</p>
          ${artiestIntro(a, list)}
          ${showIds.length ? `<ul class="zaal-feiten">${showIds.map((vid) => { const naam = `“${esc(V.get(vid).titel)}”${esc(metWie(vid, showIds, [a.id]))}`; return `<li>${voorstellingPad.has(vid) ? `<a href="${voorstellingPad.get(vid)}">${naam}</a>` : `<span>${naam}</span>`}</li>`; }).join("")}</ul>` : ""}
          ${extra ? `<p class="kop-extra">${extra}</p>` : ""}
          ${podcastKnop(a)}
        </div>
        ${a.foto ? kopFoto(a) : ""}
      </div></div>
      <div class="wrap detail-body zaal-lijst">
        ${bolBlok({ artiest: a.id })}
        ${list.length ? `<h2 class="sub-head speellijst-kop">Speellijst ${jaren}</h2>` : ""}
        ${list.length > 12 ? filters(list, { maand: true, waar: true, icoon: true, voorbeeld: "Zoek op plaats of theater", afstand: new Set(list.map((g) => T.get(g.theater).plaats)).size > 1 }) : ""}
        <div id="gigs">${monthGroups(list, { showArtist: false, geenBeeld: true })}</div>
        ${list.length > 12 ? leegBlok : ""}
        ${streamBlok(a)}
        ${recensieSamenvatting(a, list.length ? list : eerder)}
        ${podcastBlok(a)}
        ${a.videos?.length ? videosHtml(a) : ""}
        ${artiestBio(a)}
        ${a.nietOpTournee && !list.length ? `<section class="seo-tekst prose" aria-labelledby="over-titel">
          <h2 id="over-titel">Speelt ${esc(a.naam)} nog?</h2>
          ${a.nietOpTournee.alineas.map((x) => `<p>${esc(x)}</p>`).join("")}
          <p>Bronnen: ${opsomming(a.nietOpTournee.bronnen.map(([n, u]) => `<a href="${esc(u)}" rel="noopener">${esc(n)}</a>`))} (bekeken ${esc(fmt.long(a.nietOpTournee.gecontroleerd))}). Zodra er nieuwe speeldata zijn, staan ze hier. Tot die tijd: bekijk <a href="/alle-cabaretiers/">alle cabaretiers</a> die nu op tournee zijn.</p>
        </section>` : artiestTekst(a, list)}
        ${eerder.length ? eerderBlok(a, eerder) : ""}
        ${list.length ? faqHtml(artiestVragen(a, list), `Veelgestelde vragen over ${a.naam}`) : ""}
        ${a.geslacht && !isGroep(a) ? `<p class="zie-ook">Bekijk ook andere <a href="/alle-cabaretiers/${a.geslacht === "vrouw" ? "vrouwen" : "mannen"}/">${a.geslacht === "vrouw" ? "vrouwelijke" : "mannelijke"} cabaretiers</a> of <a href="/alle-cabaretiers/">alle cabaretiers</a>.</p>` : ""}
        ${a.foto ? fotoCredit(a.foto) : ""}
      </div>`;
    const desc = list.length
      ? zinnen(`${a.naam} speellijst: ${plural(list.length, "voorstelling", "voorstellingen")}${titles.length === 1 ? ` van ${titles[0]}` : ""} in ${plural(cityCount, "plaats", "plaatsen")}.`, `Alle data ${jarenZin} en tickets via het theater.`, "Bekijk de hele speellijst.")
      : a.nietOpTournee ? zinnen(`${a.naam} speellijst: staan er voorstellingen gepland? ${a.nietOpTournee.alineas[0].split(":")[0]}.`, `Lees hoe het zit en wat ${a.geslacht === "vrouw" ? "ze" : "hij"} nu doet.`)
      : eerder.length ? zinnen(`Op dit moment staan er geen voorstellingen van ${a.naam} in de agenda.`, eerderTitels.length ? `Eerder te zien met ${opsomming(eerderTitels.slice(0, 3))}.`.replace(/([!?.])\.$/, "$1") : "", "Zodra er nieuwe speeldata zijn, staan ze hier.")
      : `${a.naam} op Cabaretiers.com.`;
    // Titel kort genoeg voor Google (met " | Cabaretiers.com" erachter): bij een lange naam zonder het tweede deel.
    // Mensen zoeken op "tickets", niet op "kaarten" (Search Console, december 2026: "christel de laat 2027 tickets",
    // "jochem myjer show tickets"). De titel noemt de jaren van het seizoen: een los jaar aan het eind met minder dan drie
    // speeldata ("2026-2028" bij één avond in 2028) laat hij weg, want gezocht wordt op "speellijst 2027".
    // Eén voorstelling: de titel erbij, want daar wordt ook op gezocht ("rundfunk wagyu"), en de voorstellingspagina
    // wijst met canonical naar deze pagina (december 2026).
    const metShow = titles.length === 1 && !titles[0].toLowerCase().includes(a.naam.toLowerCase())
      ? [`${a.naam} – ${titles[0]}: speellijst ${jarenTitel} en tickets`, `${a.naam} – ${titles[0]}: speellijst ${jarenTitel}`].find((t) => t.length <= 60) : null;
    const titel = !list.length ? (a.nietOpTournee || eerder.length ? `${a.naam} speellijst en voorstellingen` : a.naam)
      : metShow || [`${a.naam} speellijst ${jarenTitel}: tournee en tickets`, `${a.naam} speellijst ${jarenTitel} en tickets`].find((t, i) => t.length <= [47, 60][i]) || `${a.naam} speellijst ${jarenTitel}`;
    return layout({ title: titel, description: desc, path: `/artiesten/${a.id}/`, section: "artiesten", body, schema: { type: "ProfilePage", foto: a.foto ? a : null, kruimels: [["Artiesten", "/artiesten/"], [a.naam, `/artiesten/${a.id}/`]], hoofd: { "@id": artiestLd(a.id)["@id"] }, extra: [artiestVolledigLd(a, list), ...podcastsVan(a).map(podcastLd), ...eventsLd(list), ...(list.length ? [faqLd(artiestVragen(a, list), `/artiesten/${a.id}/`)] : [])] } });
  }

  function voorstellingTekst(vid, list) {
    const v = V.get(vid);
    const namen = artistNames(vid);
    const steden = telPer(list, (g) => T.get(g.theater).plaats);
    const zalen = telPer(list, (g) => g.theater);
    const zinnen = [];
    zinnen.push(`<p><em>${esc(v.titel)}</em> van ${artistLinks(vid)} staat ${keer(list.length)} op de agenda, ${periode(list)}. ` +
      (zalen.length === 1
        ? `${list.length === 1 ? "De voorstelling is" : "Alle voorstellingen zijn"} in ${theaterLink(zalen[0][0])} in ${plaatsLink(steden[0][0])}.`
        : `De voorstelling is te zien in ${steden.length > 1 ? `${steden.length} plaatsen: ${opsomming(steden.slice(0, 10).map(([p]) => plaatsLink(p)))}${steden.length > 10 ? " en meer" : ""}` : plaatsLink(steden[0][0])}.`) +
      ` Het genre is ${opsomming(genresVanV(v).map((x) => GENRE_NAAM[x]))}.</p>`);
    const p2 = [];
    const premiere = bijzonder(list, "première")[0];
    if (premiere) p2.push(`De première is op ${fmt.long(premiere.datum)} in ${theaterLink(premiere.theater)}.`);
    const tryouts = bijzonder(list, "try-out");
    if (tryouts.length) p2.push(tryouts.length === 1 ? `Op ${fmt.full(tryouts[0].datum)} is er een try-out in ${theaterLink(tryouts[0].theater)}.` : `${tryouts.length} voorstellingen zijn try-outs.`);
    const derniere = bijzonder(list, "dernière")[0];
    if (derniere) p2.push(`De dernière is op ${fmt.long(derniere.datum)} in ${theaterLink(derniere.theater)}.`);
    const tekst = (p2.join(" ") + uitverkochtZin(list)).trim();
    if (tekst) zinnen.push(`<p>${tekst}</p>`);
    const anderen = v.artiesten.flatMap((a) => db.gigsForArtist(a).map((g) => g.voorstelling))
      .filter((x, i, arr) => x !== vid && voorstellingPad.has(x) && arr.indexOf(x) === i);
    zinnen.push(`<p>${anderen.length ? `Ook op de speellijst van ${esc(namen)}: ${opsomming(anderen.slice(0, 4).map((x) => `<a href="${voorstellingPad.get(x)}">${esc(V.get(x).titel)}</a>${esc(metWie(x, [vid, ...anderen], v.artiesten))}`))}. ` : ""}${kaartenZin}</p>`);
    return `<section class="seo-tekst prose" aria-labelledby="over-titel">
        <h2 id="over-titel">${esc(v.titel)} van ${esc(namen)} zien</h2>
        ${zinnen.join("\n        ")}
      </section>`;
  }

  // Recensies van de voorstelling (uit de theaterpagina's): krant, sterren en citaat, met de pagina als bron.
  // Promotekst die een artiest of impresariaat ons gaf (data/promo.json), met vermelding.
  const promotekstHtml = (v) => v.promotekst ? `<section class="promotekst" aria-labelledby="over-titel">
        <h2 id="over-titel" class="sub-head">Over ${esc(v.titel)}</h2>
        ${v.promotekst.alineas.map((t) => `<p>${esc(t)}</p>`).join("")}
        <p class="promotekst-bron">Tekst: ${esc(v.promotekst.van)}</p>
      </section>` : "";

  // Samenvatting van de recensies op de artiestpagina (verzoek van de eigenaar, 21 december 2026): alleen wat er in de
  // recensies staat die de zalen en impresariaten citeren, zonder eigen oordeel. Gemiddelde sterren, welke media, en de
  // citaten met de meeste sterren (elk medium één keer), met een link naar de voorstelling.
  function recensieSamenvatting(a, gigs) {
    const vids = [...new Set(gigs.map((g) => g.voorstelling))].filter((vid) => V.get(vid)?.artiesten[0] === a.id);
    const alle = vids.flatMap((vid) => (V.get(vid).recensies || []).filter((r) => !r.over).map((r) => ({ ...r, vid })));
    if (!alle.length) return "";
    const metSterren = alle.filter((r) => r.sterren);
    const gem = metSterren.length ? metSterren.reduce((t, r) => t + r.sterren, 0) / metSterren.length : 0;
    const media = [...new Set(alle.map((r) => r.medium))];
    const titelVan = (vid) => echteTitel(vid) || V.get(vid).titel;
    const metTitels = new Set(alle.map((r) => r.vid)).size > 1 || vids.length > 1;
    const enige = vids.length && vids.every((vid) => vid === alle[0].vid) && enigeVoorstelling(alle[0].vid);
    const gezien = new Set();
    const keuze = [...alle].sort((x, y) => (y.sterren || 0) - (x.sterren || 0) || x.citaat.length - y.citaat.length)
      .filter((r) => !gezien.has(r.medium + r.vid) && !gezien.has(r.citaat) && gezien.add(r.medium + r.vid).add(r.citaat)).slice(0, enige ? 6 : 3);
    const ster = (n) => `<span class="rs-st" aria-label="${n} van 5 sterren">${"★".repeat(n)}<span aria-hidden="true">${"★".repeat(5 - n)}</span></span>`;
    // Het gemiddelde op een halve ster: 4,5 is vier en een halve ster, niet vijf.
    const half = Math.round(gem * 2) / 2, heel = Math.floor(half), metHalf = half > heel;
    const gemSter = `<span class="rs-st" aria-hidden="true">${"★".repeat(heel)}${metHalf ? '<i class="rs-half">★</i>' : ""}<span>${"★".repeat(5 - heel - (metHalf ? 1 : 0))}</span></span>`;
    const over = (vid) => voorstellingPad.has(vid) && !enige ? `<a href="${voorstellingPad.get(vid)}">${esc(titelVan(vid))}</a>` : esc(titelVan(vid));
    const zin = `${plural(alle.length, "recensie", "recensies")} van ${opsomming(media.map(esc))}${metTitels ? "" : titelVan(alle[0].vid) ? ` over ${over(alle[0].vid)}` : ""}.`;
    const perShow = metTitels ? `<ul class="rs-shows">${vids.filter((vid) => alle.some((r) => r.vid === vid)).map((vid) => {
      const rs = alle.filter((r) => r.vid === vid);
      return `<li><strong>${over(vid)}</strong>: ${rs.map((r) => `${esc(r.medium)}${r.sterren ? ` ${ster(r.sterren)}` : ""}`).join(", ")}</li>`;
    }).join("")}</ul>` : "";
    const meer = !enige ? vids.filter((vid) => voorstellingPad.has(vid) && alle.filter((r) => r.vid === vid).length > keuze.filter((r) => r.vid === vid).length) : [];
    return `<section class="recensies rs" aria-labelledby="rs-titel">
        <h2 id="rs-titel" class="sub-head">Recensies van ${esc(a.naam)}</h2>
        <div class="rs-kaart">
          ${gem ? `<p class="rs-cijfer"><span class="rs-getal" aria-label="Gemiddeld ${gem.toFixed(1).replace(".", ",")} van 5 sterren">${gem.toFixed(1).replace(".", ",")}</span><span class="rs-uit">${gemSter}<small>gemiddeld uit ${plural(metSterren.length, "recensie", "recensies")} met sterren</small></span></p>` : ""}
          <p class="rs-zin">${zin}</p>
          ${perShow}
        </div>
        <ul>${keuze.map((r) => `<li>
          <figure>
            ${r.sterren ? `<p class="sterren" aria-label="${r.sterren} van 5 sterren">${"★".repeat(r.sterren)}<span aria-hidden="true">${"★".repeat(5 - r.sterren)}</span></p>` : ""}
            <blockquote><p>${esc(r.citaat)}</p></blockquote>
            <figcaption><cite>${esc(r.medium)}</cite>${metTitels && titelVan(r.vid) ? ` over ${over(r.vid)}` : ""}</figcaption>
          </figure>
        </li>`).join("")}</ul>
        ${meer.map((vid) => `<p class="rs-meer"><a href="${voorstellingPad.get(vid)}">Alle recensies van ${esc(titelVan(vid))} ›</a></p>`).join("")}
      </section>`;
  }

  function recensiesHtml(v, list) {
    if (!v.recensies?.length) return "";
    const zaal = (bron) => {
      const g = list.find((x) => x.bron === bron);
      return g ? T.get(g.theater).naam : new globalThis.URL(bron).hostname.replace(/^www\./, "");
    };
    const sterren = (n) => n ? `<p class="sterren" aria-label="${n} van 5 sterren">${"★".repeat(n)}<span aria-hidden="true">${"★".repeat(5 - n)}</span></p>` : "";
    return `<section class="recensies" aria-labelledby="recensies-titel">
        <h2 id="recensies-titel" class="sub-head">Recensies van ${esc(v.titel)}</h2>
        <ul>${v.recensies.map((r) => `<li>
          <figure>
            ${sterren(r.sterren)}
            <blockquote><p>${esc(r.citaat)}</p></blockquote>
            <figcaption><cite>${esc(r.medium)}</cite>${r.sterren ? `, ${r.sterren} ${r.sterren === 1 ? "ster" : "sterren"}` : ""}${r.via ? `, via ${esc(r.via)}` : ` <a href="${esc(metUtm(r.bron))}" rel="noopener" target="_blank">via ${esc(zaal(r.bron))}</a>`}</figcaption>
          </figure>
        </li>`).join("")}</ul>
      </section>`;
  }

  // Zonder zoekfilters: wie op deze pagina is, heeft de voorstelling al gevonden.
  // Speelt de (eerste) artiest alleen deze voorstelling, dan toont de artiestpagina dezelfde speellijst. De
  // voorstellingspagina blijft, maar wijst met canonical naar de artiestpagina, zodat Google niet tussen twee bijna
  // gelijke pagina's kiest (Search Console, december 2026: "lisa ostermann speellijst" op positie 6,4 en 7,4).
  const enigeVoorstelling = (vid) => {
    const lijst = db.gigsForArtist(V.get(vid).artiesten[0]);
    const ids = new Set(lijst.map((g) => g.voorstelling).filter((x) => echteTitel(x)));
    return lijst.length > 0 && ids.size === 1 && ids.has(vid);
  };

  function voorstellingPagina(vid) {
    const v = V.get(vid), a = A.get(v.artiesten[0]);
    const list = up.filter((g) => g.voorstelling === vid);
    const steden = new Set(list.map((g) => T.get(g.theater).plaats)).size;
    const beste = (v.recensies || []).find((r) => r.sterren);
    const body = `<div class="detail-hero zaal-kop artiest-kop" style="${ink(a.kleur)}">
      <!--kruimelpad-->
      <div class="wrap${v.foto ? " hero-met-foto" : ""}">
        <div class="hero-tekst">
          <h1${Math.max(...v.titel.split(/\s+/).map((w) => w.length)) > 12 ? ' class="lang"' : ""}>${esc(v.titel)}</h1>
          <p class="kop-van">Voorstelling van ${artistLinks(vid)}</p>
          <ul class="zaal-feiten genre-knoppen" aria-label="Genres">${genresVanV(v).map((g) => `<li>${GENRE_PAGINAS.includes(g) ? `<a href="${genrePad(g)}">${esc(genreLabel(g))}</a>` : `<span>${esc(genreLabel(g))}</span>`}</li>`).join("")}</ul>
          <p class="zaal-aantal">${plural(list.length, "voorstelling", "voorstellingen")} in ${plural(steden, "plaats", "plaatsen")}</p>
        </div>
        ${v.foto ? kopFoto(v) : ""}
      </div></div>
      <div class="wrap detail-body zaal-lijst">
        ${promotekstHtml(v)}
        ${recensiesHtml(v, list)}
        ${bolBlok({ voorstelling: vid })}
        <div id="gigs">${monthGroups(list, { showArtist: false, geenBeeld: true })}</div>
        ${voorstellingTekst(vid, list)}
        ${v.foto ? fotoCredit(v.foto) : ""}
      </div>`;
    const desc = zinnen(`${v.titel} van ${artistNames(vid)}: ${plural(list.length, "voorstelling", "voorstellingen")} in ${plural(steden, "plaats", "plaatsen")}.`, beste ? `${beste.medium}: ${plural(beste.sterren, "ster", "sterren")}.` : "", "Bekijk de speellijst en koop kaarten via het theater.");
    return layout({ title: `${v.titel} van ${artistNames(vid)}: speellijst en tickets`, description: desc, path: voorstellingPad.get(vid), section: "artiesten", body, canonical: enigeVoorstelling(vid) ? `/artiesten/${a.id}/` : voorstellingPad.get(vid), schema: {
      kruimels: [["Artiesten", "/artiesten/"], [a.naam, `/artiesten/${a.id}/`], [v.titel, voorstellingPad.get(vid)]],
      foto: v.foto ? v : fotoArtiest(vid) || null,
      hoofd: { "@id": URL(voorstellingPad.get(vid) + "#voorstelling") },
      extra: [{
        "@type": "EventSeries", "@id": URL(voorstellingPad.get(vid) + "#voorstelling"), name: v.titel, url: URL(voorstellingPad.get(vid)),
        description: desc, performer: v.artiesten.map(artiestLd),
        // De zalen van de reeks (de evenementen hieronder beschrijven ze volledig) en dat het in het theater is.
        location: [...new Set(list.map((g) => g.theater))].slice(0, 50).map((id) => ({ "@id": zaalLd(id)["@id"] })),
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        ...(v.foto || fotoArtiest(vid) ? { image: { "@id": fotoLd(v.foto ? v : fotoArtiest(vid))["@id"] } } : {}),
        startDate: isoWithOffset(list[0].datum, list[0].tijd), endDate: isoWithOffset(list.at(-1).datum, list.at(-1).tijd),
        subEvent: list.slice(0, 100).map((g) => ({ "@id": eventId(g) })),
      }, ...eventsLd(list)],
    } });
  }

  // Kleinere kop op een kaart als het langste woord anders niet op één regel past.
  const kopMaat = (naam) => {
    const langste = Math.max(...naam.split(/\s+/).map((w) => w.length));
    return langste > 13 ? ' class="xlang"' : langste > 9 ? ' class="lang"' : "";
  };

  // Gekleurde kaarten voor festivals en comedyclubs (op /festivals/, /comedy-clubs/ en de homepage).
  const festivalKaart = ({ f, list }, kleur) => `<a class="artist-card" href="/festivals/${f.id}/" style="${ink(kleur)}">
          <h3${kopMaat(f.naam)}>${esc(f.naam)}</h3>
          <p>${esc(f.plaats)}<br><span class="count">${plural(list.length, "speeldatum", "speeldata")}</span>, vanaf ${fmt.dayMonth(list[0].datum)}</p>
        </a>`;
  const clubKaart = ({ t, n }, kleur) => `<a class="artist-card" href="/theaters/${t.id}/" style="${ink(kleur)}">
          <h3${kopMaat(t.naam)}>${esc(t.naam)}</h3>
          <p>${esc(t.plaats)}<br><span class="count">${plural(n, "voorstelling", "voorstellingen")}</span>, vanaf ${fmt.dayMonth(db.gigsForTheater(t.id)[0].datum)}</p>
        </a>`;
  // Kaarten: de locaties van een keten worden één kaart naar de ketenpagina (Puncher, december 2026).
  const clubKaartItems = (clubs) => {
    const uit = [], gezien = new Set();
    for (const c of clubs) {
      const k = c.t.keten && db.ketens.get(c.t.keten);
      if (!k) { uit.push(c); continue; }
      if (gezien.has(k.id)) continue;
      gezien.add(k.id);
      const leden = clubs.filter((x) => x.t.keten === k.id);
      uit.push({ k, n: leden.reduce((a, x) => a + x.n, 0), locaties: leden.length, eerste: db.gigsForKeten(k.id)[0]?.datum });
    }
    return uit.sort((a, b) => b.n - a.n);
  };
  const clubKleur = (x) => x.k ? (x.k.kleur || "oranje") : zaalKleur(x.t);
  const ketenKaart = ({ k, n, locaties, eerste }, kleur) => `<a class="artist-card" href="${ketenPad(k)}" style="${ink(kleur)}">
          <h3${kopMaat(k.naam)}>${esc(k.naam)}</h3>
          <p>${plural(locaties, "locatie", "locaties")}<br><span class="count">${plural(n, "voorstelling", "voorstellingen")}</span>, vanaf ${fmt.dayMonth(eerste)}</p>
        </a>`;
  const clubOfKeten = (x, kleur) => x.k ? ketenKaart(x, kleur) : clubKaart(x, kleur);
  const comedyclubs = () => zalenMetData.filter((t) => t.soort === "comedyclub").map((t) => ({ t, n: db.gigsForTheater(t.id).length }))
    .sort((a, b) => b.n - a.n || a.t.naam.localeCompare(b.t.naam, "nl"));
  const kaartenRij = (items, kleurVan, kaart) => afwisselend(items, kleurVan, { schuiven: false }).map(({ x, kleur }) => kaart(x, kleur)).join("");

  // Tekst en veelgestelde vragen onder /festivals/, met de festivals en datums uit de agenda.
  function festivalsOverzicht() {
    const link = (f) => `<a href="/festivals/${f.id}/">${esc(f.naam)}</a>`;
    const metPlaats = ({ f }) => `${link(f)} (${esc(f.plaats)})`;
    const per = (soort) => festivalsMetData.filter(({ f }) => f.soort === soort);
    const totaal = festivalsMetData.reduce((n, { list }) => n + list.length, 0);
    const steden = telPer(festivalsMetData.flatMap(({ list }) => list), (g) => T.get(g.theater).plaats);
    const tekst = [];
    tekst.push(`<p>Cabaretfestivals zijn de plek waar nieuw cabaret- en comedytalent wordt ontdekt. Bij de meeste festivals spelen jonge makers in voorrondes, halve finales en een finale voor een jury en voor publiek. Wie wint, krijgt vaak een prijs, begeleiding of speelbeurten in het theater. Cabaretiers.com volgt ${plural(festivalsMetData.length, "festival", "festivals")} met samen ${plural(totaal, "aankomende speeldatum", "aankomende speeldata")}.</p>`);
    const delen = Object.keys(FESTIVALSOORTEN).map((soort) => [soort, per(soort)]).filter(([, hier]) => hier.length);
    const zin = { landelijk: (h) => `De grote nationale festivals zijn ${opsomming(h.map(metPlaats))}`, studenten: (h) => `bij de studentenfestivals ${h.length === 1 ? "staat" : "staan"} ${opsomming(h.map(metPlaats))} op het programma`, regionaal: (h) => `daarnaast zijn er kleinere en regionale festivals, zoals ${opsomming(h.map(metPlaats))}` };
    if (delen.length) tekst.push(`<p>${delen.map(([soort, hier]) => zin[soort](hier)).join("; ")}.</p>`);
    tekst.push(`<p>Per festival zie je alle speeldata: de voorrondes, de finale en, als die er is, de tournee met de finalisten langs theaters in het hele land. ${steden.length ? `De meeste festivalavonden zijn in ${opsomming(steden.slice(0, 4).map(([p, n]) => `${plaatsLink(p)} (${n})`))}.` : ""} Alle andere voorstellingen staan in de <a href="/agenda/">agenda</a>.</p>`);
    const vragen = [];
    vragen.push(["Wat is een cabaretfestival?", "Een festival of concours voor (meestal jonge) cabaretiers en comedians. De deelnemers spelen een kort programma in voorrondes en finales, en een jury kiest een winnaar; vaak is er ook een publieksprijs. Voor veel artiesten is een festival de eerste stap naar een eigen theatervoorstelling."]);
    if (festivalsMetData.length) vragen.push(["Welke cabaretfestivals zijn er in Nederland en België?", `${delen.map(([soort, hier]) => `${FESTIVALSOORTEN[soort]}: ${opsomming(hier.map(({ f }) => link(f)))}`).join(". ")}.`]);
    const eerst = festivalsMetData[0];
    if (eerst) { const g = eerst.list[0], t = T.get(g.theater); vragen.push(["Wanneer is het volgende cabaretfestival?", `De eerstvolgende festivalavond is van ${link(eerst.f)}, op ${fmt.full(g.datum)}${g.tijd ? ` om ${g.tijd}` : ""} in ${theaterLink(t.id)}${t.naam.includes(t.plaats) ? "" : ` in ${esc(t.plaats)}`}.`]); }
    vragen.push(["Wat is een finalistentournee?", "Na de finale trekken de finalisten van sommige festivals samen langs theaters in het hele land. Op zo'n avond zie je meerdere nieuwe cabaretiers achter elkaar, elk met een deel van hun festivalprogramma. De speeldata staan op de pagina van het festival."]);
    if (per("studenten").length) vragen.push(["Wat is een studentencabaretfestival?", `Een festival dat door studenten wordt georganiseerd, waar vooral studenten en jonge makers aan meedoen, zoals ${opsomming(per("studenten").map(({ f }) => link(f)))}. Het is vaak een eerste podium voor wie net begint.`]);
    vragen.push(["Hoe kan ik meedoen aan een cabaretfestival?", "Elk festival heeft een eigen inschrijving, meestal een paar maanden voor de voorrondes. Kijk op de website van het festival; die staat op de festivalpagina hier."]);
    vragen.push(["Hoe koop ik kaarten voor een festival?", "Klik bij een voorstelling op <em>Tickets</em>: die knop opent de pagina van het theater of het festival, waar je kaarten kunt bestellen. Cabaretiers.com verkoopt zelf geen kaarten."]);
    vragen.push(["Mijn festival staat er niet bij. Hoe kom ik in de agenda?", `Stuur een mail naar <a href="mailto:${SITE.email}">${SITE.email}</a> met de naam van het festival en de pagina met de speeldata.`]);
    return { tekst, vragen };
  }

  // ---------- Genres: /agenda/<genre>/ (tot november 2026 /genres/<genre>/; .htaccess stuurt door) ----------
  // Per genre een vaste uitleg en eigen vragen; de cijfers, namen en plaatsen komen uit de agenda.
  const oudejaarsJaar = (() => {
    const eerste = up.find((g) => V.get(g.voorstelling).genre === "oudejaarsconference");
    const d = eerste?.datum || db.today;
    return Number(d.slice(0, 4)) - (Number(d.slice(5, 7)) < 7 ? 1 : 0);
  })();
  // ---------- Oudejaarsconference: opening en extra tekst (zoektermen uit Search Console, november 2026:
  // "oudejaarsconference 2026", "wie doet de oudejaarsconference 2026", "twentse oudejaarsconference",
  // "eindejaarsconference"). De tv-gegevens staan met bron in GENRE_INFO.oudejaarsconference.tv, de rest komt uit de agenda.
  const REGIONAAL = /eindejaars|twentse|limburgse|brabantse|groningse|friese|zeeuwse|drentse|achterhoekse|vlaamse|westvlaamse/i;
  const oudejaarsTheater = (list, artiest) => list.filter((g) => V.get(g.voorstelling).artiesten.includes(artiest));
  const voorstellingLink = (vid) => voorstellingPad.has(vid) ? `<a href="${voorstellingPad.get(vid)}">${esc(V.get(vid).titel)}</a>` : `<em>${esc(V.get(vid).titel)}</em>`;
  function oudejaarsIntro(list) {
    const tv = GENRE_INFO.oudejaarsconference.tvNu();
    if (!tv) return "";
    const eigen = oudejaarsTheater(list, tv.artiest);
    const plaatsen = [...new Set(eigen.map((g) => T.get(g.theater).plaats))];
    const naam = A.has(tv.artiest) ? `<a href="${artiestPad(tv.artiest)}">${esc(tv.naam)}</a>` : esc(tv.naam);
    return `<div class="genre-intro prose">
        <p><strong>De oudejaarsconference ${oudejaarsJaar} op televisie is van ${naam}</strong>: op ${esc(tv.datum)} bij ${esc(tv.omroep)} op ${esc(tv.zender)}. Het is haar ${esc(tv.keer)} oudejaarsconference; de vorige was in ${esc(tv.vorige)} (<a href="${esc(tv.bron)}" rel="noopener">bron: ${esc(tv.omroep)}</a>).${eigen.length ? ` In de weken ervoor speelt ze haar ${voorstellingLink(eigen[0].voorstelling)} ook in het theater: ${plural(eigen.length, "voorstelling", "voorstellingen")} in ${plural(plaatsen.length, "plaats", "plaatsen")}.` : ""}</p>
        <p>Naast de tv-conference spelen veel andere cabaretiers een eigen oudejaarsvoorstelling in het theater. Ze staan hieronder allemaal, met tijden, zalen en kaarten.</p>
      </div>`;
  }
  function oudejaarsExtra(list) {
    const tv = GENRE_INFO.oudejaarsconference.tvNu();
    const uit = [];
    const perArtiest = telPer(list.flatMap((g) => V.get(g.voorstelling).artiesten).filter((id) => !isFestival(id)), (id) => id);
    const naamMet = ([id, n]) => `${artiestLink(A.get(id))} (${n})`;
    // Wie
    uit.push(`<h3>Wie doet de oudejaarsconference ${oudejaarsJaar}?</h3>
        <p>${tv ? `Op televisie doet ${esc(tv.naam)} de oudejaarsconference ${oudejaarsJaar}, op ${esc(tv.datum)} bij ${esc(tv.omroep)} op ${esc(tv.zender)}. ` : ""}In het theater staan dit seizoen ${plural(perArtiest.length, "artiest of groep", "artiesten en groepen")} met een oudejaarsvoorstelling in de agenda${perArtiest.length ? `, onder wie ${opsomming(perArtiest.slice(0, 12).map(naamMet))}` : ""}. Tussen haakjes staat het aantal voorstellingen.</p>`);
    // Wanneer en waar
    const perMaand = telPer(list, (g) => g.datum.slice(0, 7)).sort((a, b) => a[0].localeCompare(b[0]));
    const oudejaarsavond = list.filter((g) => g.datum.endsWith("-12-31") && g.status !== "geannuleerd");
    const uitverkocht = list.filter((g) => g.status === "uitverkocht").length;
    const steden = telPer(list, (g) => T.get(g.theater).plaats);
    if (list.length) uit.push(`<h3>Oudejaarsconference in het theater: wanneer en waar?</h3>
        <p>De oudejaarsvoorstellingen spelen ${periode(list)}${perMaand.length > 1 ? `: ${opsomming(perMaand.map(([m, n]) => `${n} in ${maandNaam(m)}`))}` : ""}. ${oudejaarsavond.length ? `Op oudejaarsavond zelf ${oudejaarsavond.length === 1 ? "is er één voorstelling" : `zijn er ${oudejaarsavond.length} voorstellingen`}: ${perNaam(oudejaarsavond, 6)}. ` : ""}De meeste voorstellingen zijn in ${opsomming(steden.slice(0, 6).map(([p, n]) => `${plaatsLink(p)} (${n})`))}.${uitverkocht ? ` Wacht niet te lang met kaarten: ${uitverkocht} van de ${list.length} voorstellingen zijn al uitverkocht.` : ""}</p>`);
    // Eindejaarsconference en regionale conferences
    const regionaal = [...new Set(list.filter((g) => REGIONAAL.test(V.get(g.voorstelling).titel)).map((g) => g.voorstelling))];
    if (regionaal.length) uit.push(`<h3>Eindejaarsconference en regionale oudejaarsconferences</h3>
        <p>Niet elke oudejaarsvoorstelling heet zo. Sommige heten eindejaarsconference, andere kijken terug op het jaar in hun eigen streek, in hun eigen dialect. Dit seizoen in de agenda: ${opsomming(regionaal.slice(0, 8).map((vid) => { const l = list.filter((g) => g.voorstelling === vid); const w = V.get(vid).artiesten.map((a) => A.get(a)?.naam).filter(Boolean); return `${voorstellingLink(vid)}${w.length ? ` van ${esc(opsomming(w))}` : ""} (${plural(l.length, "voorstelling", "voorstellingen")} in ${esc(opsomming([...new Set(l.map((g) => T.get(g.theater).plaats))].slice(0, 3)))})`; }))}.</p>`);
    // Tv en theater
    uit.push(`<h3>Oudejaarsconference op tv en in het theater</h3>
        <p>De oudejaarsconference op televisie is een traditie die Wim Kan groot maakte: elk jaar blikt een cabaretier op oudejaarsavond terug op het jaar, en heel Nederland kijkt mee. Die tv-uitzending is meestal een registratie van een voorstelling die eerst in het theater speelt. Wie de conference live wil zien, kan dus vaak al in november en december een kaartje kopen. Omdat het nieuws tot het laatste moment doorgaat, verandert een oudejaarsvoorstelling vaak nog van avond tot avond.</p>`);
    return uit;
  }
  function oudejaarsVragen(list) {
    const tv = GENRE_INFO.oudejaarsconference.tvNu();
    const vragen = [];
    if (tv) {
      vragen.push([`Wie doet de oudejaarsconference ${oudejaarsJaar}?`, `Op televisie ${esc(tv.naam)}: op ${esc(tv.datum)} bij ${esc(tv.omroep)} op ${esc(tv.zender)}, haar ${esc(tv.keer)} oudejaarsconference (de vorige was in ${esc(tv.vorige)}). In het theater spelen ook andere cabaretiers een oudejaarsvoorstelling; die staan allemaal op deze pagina.`]);
      vragen.push([`Wanneer is de oudejaarsconference ${oudejaarsJaar} op tv?`, `Op ${esc(tv.datum)}, oudejaarsavond, bij ${esc(tv.omroep)} op ${esc(tv.zender)}.`]);
      const eigen = oudejaarsTheater(list, tv.artiest);
      if (eigen.length) vragen.push([`Kan ik de oudejaarsconference van ${esc(tv.naam)} in het theater zien?`, `Ja. ${esc(tv.naam)} speelt haar ${voorstellingLink(eigen[0].voorstelling)} ook in het theater: ${plural(eigen.length, "voorstelling", "voorstellingen")}, ${periode(eigen)}, onder meer in ${esc(opsomming([...new Set(eigen.map((g) => T.get(g.theater).plaats))].slice(0, 5)))}.${eigen.some((g) => g.status === "uitverkocht") ? ` Een deel is al uitverkocht.` : ""}`]);
    }
    const twents = list.filter((g) => /twent/i.test(V.get(g.voorstelling).titel));
    if (twents.length) {
      const v = V.get(twents[0].voorstelling), w = v.artiesten.map((a) => A.get(a)?.naam).filter(Boolean);
      vragen.push(["Is er ook een Twentse oudejaarsconference?", `Ja: ${voorstellingLink(v.id)}${w.length ? `, met ${esc(opsomming(w))}` : ""}. ${plural(twents.length, "voorstelling", "voorstellingen")} in ${esc(opsomming([...new Set(twents.map((g) => T.get(g.theater).plaats))]))}, ${periode(twents)}.`]);
    }
    if (list.some((g) => /eindejaars/i.test(V.get(g.voorstelling).titel))) vragen.push(["Wat is een eindejaarsconference?", "Een andere naam voor een oudejaarsconference: een voorstelling waarin een cabaretier terugkijkt op het afgelopen jaar. De naam komt vooral voor in Twente en Vlaanderen."]);
    return vragen;
  }

  // Adres van een genrepagina. Stand-up heet in het adres stand-up-comedy (november 2026, zo zoeken mensen;
  // /agenda/stand-up/ gaat met een 301 via public/.htaccess). De genre-sleutel zelf (filters, ?genre=) blijft stand-up.
  const GENRE_SLUG = { "stand-up": "stand-up-comedy", engelstalig: "engelstalige-comedy" };
  const GENRE_INFO = {
    cabaret: {
      kop: "Cabaret", meervoud: "cabaretvoorstellingen", wie: "cabaretiers", kleur: "roze",
      titel: `Cabaret agenda ${SEIZOEN}: alle cabaretvoorstellingen`,
      uitleg: "Cabaret is een avondvullende theatervoorstelling met humor, verhalen en vaak liedjes, meestal rond een thema en met een persoonlijke of maatschappelijke kijk op de wereld. Nederland en Vlaanderen hebben een lange cabarettraditie, van de grote drie (Wim Kan, Toon Hermans en Wim Sonneveld) tot de cabaretiers die nu door het land toeren.",
      vragen: [
        ["Wat is cabaret?", "Een theatervoorstelling waarin een cabaretier (of een groep) met humor, verhalen en vaak liedjes een avond vult, meestal rond een thema. Tussen de grappen door is er ook ruimte voor serieuze momenten."],
        ["Wat is het verschil tussen cabaret en stand-up comedy?", "Cabaret heeft meestal een rode draad, liedjes en soms een decor. Stand-up comedy is losser: een comedian vertelt grappen en verhalen met alleen een microfoon. Veel artiesten doen allebei. Bekijk ook <a href=\"/agenda/stand-up-comedy/\">stand-up comedy</a>."],
      ],
    },
    "stand-up": {
      kop: "Stand-up comedy", meervoud: "stand-upvoorstellingen", wie: "comedians", kleur: "blauw",
      // Gericht op de zoekterm "comedy" (Search Console, november 2026): comedy vooraan in titel en omschrijving.
      titel: `Comedy agenda ${SEIZOEN}: stand-up in Nederland en België`,
      desc: (list, steden, namen) => zinnen(`Comedy in Nederland en België: ${plural(list.length, "stand-up comedyshow", "stand-up comedyshows")} in theaters en comedyclubs, seizoen ${SEIZOEN}.`, namen.length ? `Met onder meer ${opsomming(namen.slice(0, 3))}.` : ""),
      uitleg: "Zin in comedy? Hier staat alle stand-up comedy in Nederland en België: solovoorstellingen van comedians in het theater en comedyavonden in comedyclubs, waar op één avond vaak meerdere comedians na elkaar spelen. Bij stand-up comedy staat een comedian met een microfoon op het podium en vertelt grappen en verhalen, zonder decor of vaste verhaallijn.",
      extra: (list) => {
        const clubs = telPer(list.filter((g) => T.get(g.theater).soort === "comedyclub"), (g) => g.theater).slice(0, 8);
        const steden = telPer(list, (g) => T.get(g.theater).plaats).slice(0, 6);
        const uit = [];
        if (clubs.length) uit.push(`<p>De meeste comedy is te zien in comedyclubs als ${opsomming(clubs.map(([id, n]) => `${theaterLink(id)} (${n})`))}. Alle clubs staan op <a href="/comedy-clubs/">Comedy Clubs</a>.</p>`);
        if (steden.length) uit.push(`<p>Comedy in de buurt: de meeste stand-up comedyshows zijn in ${opsomming(steden.map(([p, n]) => `${plaatsLink(p)} (${n})`))}. Kies hierboven <em>Afstand</em> om comedy binnen 10, 25 of 50 km te zien.</p>`);
        return uit;
      },
      extraVragen: () => [
        ["Wat is het verschil tussen comedy en cabaret?", "Stand-up comedy draait om grappen en verhalen, vaak los van elkaar en met veel interactie met het publiek. Cabaret is meestal één avondvullende voorstelling met een rode draad, liedjes en een decor. Veel artiesten doen allebei; <a href=\"/agenda/cabaret/\">cabaret</a> heeft een eigen pagina."],
      ],
      vragen: [
        ["Wat is stand-up comedy?", "Een comedian vertelt grappen en verhalen rechtstreeks aan het publiek, meestal alleen met een microfoon. Een avond kan een solovoorstelling zijn of een line-up met meerdere comedians en een presentator."],
        ["Waar kan ik comedy zien?", "In theaters en vooral in comedyclubs. Op <a href=\"/comedy-clubs/\">Comedy Clubs</a> staan alle clubs met hun programma."],
        ["Is er ook comedy in het Engels?", "Ja. Veel comedyclubs hebben vaste Engelstalige avonden, en internationale comedians spelen regelmatig in Nederland en België."],
      ],
    },
    oudejaarsconference: {
      kop: `Oudejaarsconference ${oudejaarsJaar}`, meervoud: "oudejaarsvoorstellingen", wie: "cabaretiers", kleur: "rood",
      // Kop boven de lijst en tekst in de zoekbalk (27 december 2026, verzoek van de eigenaar).
      lijstKop: "Aankomende conferences", zoekVoorbeeld: "Zoek op artiest, plaats of theater",
      // Google beantwoordt "wie doet de oudejaarsconference" zelf; de titel belooft daarom ook het hele theateraanbod
      // (Search Console, december 2026: 1.609 vertoningen op positie 5,8 met 2,7% klikken). Met de tv-naam: zie onder GENRE_INFO.
      titel: `Oudejaarsconference ${oudejaarsJaar}: op tv en alle theatershows`,
      // Beantwoordt "wie doet de oudejaarsconference 2026" (Search Console): de namen in de omschrijving.
      // De landelijke tv-conference (NPO): met de hand bijhouden, met bron. Alleen getoond als `jaar` het oudejaarsjaar is.
      tv: { jaar: 2026, artiest: "claudia-de-breij", naam: "Claudia de Breij", datum: "31 december", zender: "NPO 1", omroep: "BNNVARA", keer: "vierde", vorige: "2022",
        bron: "https://pers.bnnvara.nl/claudia-de-breij-verzorgt-oudejaarsconference-2026/" },
      desc: (list, steden, namen) => {
        const tv = GENRE_INFO.oudejaarsconference.tvNu();
        return zinnen(`Wie doet de oudejaarsconference ${oudejaarsJaar}?${tv ? ` Op tv ${tv.naam} (${tv.zender}, ${tv.datum}).` : ""}`, `In het theater ook ${namen.filter((n) => n !== tv?.naam)[0] || "andere cabaretiers"} en meer: ${plural(list.length, "voorstelling", "voorstellingen")}.`);
      },
      tvNu: () => { const t = GENRE_INFO.oudejaarsconference.tv; return t && String(t.jaar) === String(oudejaarsJaar) ? t : null; },
      intro: (list) => oudejaarsIntro(list),
      extra: (list) => oudejaarsExtra(list),
      extraVragen: (list) => oudejaarsVragen(list),
      uitleg: "Een oudejaarsconference is een voorstelling waarin een cabaretier terugblikt op het afgelopen jaar, met grappen over de actualiteit, de politiek en het nieuws. Wim Kan maakte er een jaarlijkse traditie van. Op oudejaarsavond is er traditioneel een oudejaarsconference op televisie, maar in november en december spelen veel cabaretiers hun oudejaarsvoorstelling ook in het theater.",
      vragen: [
        ["Wat is een oudejaarsconference?", "Een cabaretvoorstelling aan het eind van het jaar waarin de cabaretier terugkijkt op het nieuws en de actualiteit van dat jaar."],
        ["Wanneer zijn de oudejaarsvoorstellingen in het theater?", "Vooral in november en december, in de weken voor oudejaarsavond. Omdat de voorstelling over het afgelopen jaar gaat, wordt hij vaak tot op het laatste moment bijgewerkt."],
      ],
    },
    kleinkunst: {
      kop: "Kleinkunst", meervoud: "kleinkunstvoorstellingen", wie: "artiesten", kleur: "geel",
      titel: `Kleinkunst agenda ${SEIZOEN}: voorstellingen en kaarten`,
      uitleg: "Kleinkunst is verwant aan cabaret, maar het lied staat centraal: Nederlandstalige liedjes, chansons en teksten, vaak met humor en soms met een serieuze ondertoon. De voorstellingen spelen meestal in kleinere zalen, dicht op het publiek.",
      vragen: [
        ["Wat is kleinkunst?", "Theater waarin liedjes en teksten centraal staan, vaak Nederlandstalig, met humor en emotie. Het ligt dicht bij cabaret; veel artiesten doen allebei."],
        ["Wat is het verschil tussen kleinkunst en cabaret?", "Bij kleinkunst draait het vooral om het lied, bij cabaret om de grap en het verhaal. De grens is vaag: veel voorstellingen zijn een mengvorm."],
      ],
    },
    komedie: {
      kop: "Komedie", meervoud: "komedies", wie: "artiesten", kleur: "oranje",
      titel: `Komedie ${SEIZOEN}: komedies, blijspellen en kluchten`,
      uitleg: "Onder komedie vallen komedies, blijspellen en kluchten: toneel met humor, met een verhaal en een vaste rolverdeling. Gewoon toneel en musicals staan niet in deze agenda; voorstellingen waarin de humor de hoofdrol speelt wel.",
      vragen: [
        ["Wat is het verschil tussen een komedie, een blijspel en een klucht?", "Een komedie is toneel met humor; een blijspel is een luchtige komedie met een goede afloop; een klucht draait om verwikkelingen, misverstanden en slapstick."],
        ["Staan musicals en toneel ook in de agenda?", "Musicals niet. Toneel alleen als het van cabaretiers of comedians is; dat staat onder <a href=\"/agenda/toneel/\">toneel</a>. Verder alleen voorstellingen waarin humor de hoofdrol speelt: cabaret, comedy en komisch theater."],
      ],
    },
    "open-mic": {
      kop: "Open mic", meervoud: "open mics", wie: "comedians", kleur: "limoen",
      titel: `Open mic comedy agenda ${SEIZOEN}`,
      uitleg: "Op een open mic proberen nieuwe en ervaren comedians kort materiaal uit, vaak een paar minuten per persoon. Het is de plek waar nieuwe grappen ontstaan en waar beginnende comedians hun eerste stappen zetten. De sfeer is los en de toegang is vaak goedkoop of gratis.",
      vragen: [
        ["Wat is een open mic?", "Een avond waarop comedians kort nieuw materiaal testen voor publiek. Je ziet beginners naast ervaren comedians die nieuwe grappen uitproberen."],
        ["Kan ik zelf meedoen aan een open mic?", "Meestal wel. De meeste clubs werken met aanmelden vooraf; kijk op de site van de club voor de regels."],
      ],
    },
    // Sinds november 2026; de tekst richt zich op kindervoorstellingen én familievoorstellingen (zo zoeken ouders).
    kindervoorstellingen: {
      kop: "Kindervoorstellingen", meervoud: "kinder- en familievoorstellingen", wie: "makers", kleur: "aqua",
      // Voor de pagina's per plaats (/agenda/kindervoorstellingen/<plaats>/).
      enkelvoud: "kindervoorstelling", waar: "Waar zijn kindervoorstellingen", plaatsTitel: (p) => `Kindervoorstellingen in ${p}: kinder- en familietheater`, anders: "cabaret en comedy voor volwassenen",
      titel: `Kindervoorstellingen en familievoorstellingen ${SEIZOEN}`,
      desc: (list, steden) => zinnen(`Kinder- en familievoorstellingen ${SEIZOEN}: ${plural(list.length, "voorstelling", "voorstellingen")} in ${plural(steden.length, "plaats", "plaatsen")}.`, "Theater voor peuters, kleuters, de hele basisschool en het hele gezin.", "Kaarten koop je bij het theater."),
      uitleg: "Een kindervoorstelling is theater voor kinderen: van peutervoorstellingen van een half uur tot verhalen, poppenspel, muziek, humor en musicals voor de hele basisschool. Een familievoorstelling is gemaakt voor kinderen én volwassenen samen, zodat het hele gezin, opa en oma inbegrepen, er plezier aan heeft. Bij elke voorstelling geeft het theater een leeftijd op, zoals 4+ of 6+: de jongste leeftijd waarvoor de voorstelling geschikt is.",
      vragen: [
        ["Wat is het verschil tussen een kindervoorstelling en een familievoorstelling?", "Een kindervoorstelling is gemaakt voor kinderen, vaak voor een bepaalde leeftijd. Een familievoorstelling is bedoeld voor kinderen en volwassenen samen: de grappen en het verhaal werken voor jong en oud, zodat je er als gezin naartoe gaat."],
        ["Voor welke leeftijd is een voorstelling geschikt?", "Theaters geven een leeftijd op, zoals 2+, 4+ of 8+. Dat is de jongste leeftijd waarvoor de voorstelling geschikt is. Klik bij een voorstelling op <em>Tickets</em> voor de leeftijd en de speelduur op de site van het theater."],
        ["Hoe lang duurt een kindervoorstelling?", "Voorstellingen voor peuters en kleuters duren vaak 30 tot 45 minuten, voor oudere kinderen ongeveer een uur. Familievoorstellingen en musicals duren langer, vaak met een pauze."],
        ["Wanneer zijn er de meeste kinder- en familievoorstellingen?", "Vooral in het weekend, op woensdagmiddag en in de schoolvakanties, zoals de herfstvakantie, de kerstvakantie en de voorjaarsvakantie. Veel voorstellingen beginnen 's middags."],
      ],
    },
    // Sinds november 2026, op verzoek van de eigenaar; met de hand toegekend, vaak als extra genre naast cabaret.
    // Het genre heet "Muzikaal" (2 januari 2027, verzoek van de eigenaar); `onderwerp` is de naam in zinnen en voor Google.
    muzikaal: {
      kop: "Muzikaal", onderwerp: "Muzikaal cabaret", meervoud: "muzikale voorstellingen", wie: "artiesten", kleur: "lila",
      titel: `Muzikaal cabaret ${SEIZOEN}: voorstellingen met liedjes en muziek`,
      uitleg: "Muzikaal cabaret is cabaret waarin liedjes en muziek een grote rol spelen: de artiest zingt, speelt piano of gitaar, of staat op het podium met een band. De grap zit net zo goed in de tekst van het lied als in de conference ertussen.",
      vragen: [
        ["Wat is muzikaal cabaret?", "Cabaret met veel liedjes en muziek, vaak met live begeleiding. De liedjes zijn grappig, ontroerend of allebei."],
        ["Wat is het verschil met kleinkunst?", "Bij kleinkunst staat het lied centraal; bij muzikaal cabaret is de muziek een middel voor de grap en het verhaal. De grens is vaag: veel artiesten doen allebei."],
      ],
    },
    satire: {
      kop: "Satire", meervoud: "satirische voorstellingen", wie: "cabaretiers", kleur: "rood",
      titel: `Satire ${SEIZOEN}: satirisch cabaret in het theater`,
      uitleg: "Satire is cabaret dat de spot drijft met macht, politiek en maatschappij. Met overdrijving, ironie en scherpe grappen houdt de cabaretier een spiegel voor aan de zaal en aan wie de dienst uitmaakt.",
      vragen: [
        ["Wat is satire?", "Humor die de spot drijft met macht en misstanden, vaak door ze uit te vergroten. Satire wil niet alleen laten lachen, maar ook iets laten zien."],
      ],
    },
    actueel: {
      kop: "Actueel cabaret", meervoud: "actuele voorstellingen", wie: "cabaretiers", kleur: "blauw",
      titel: `Actueel cabaret ${SEIZOEN}: cabaret over het nieuws`,
      uitleg: "Actueel cabaret gaat over het nieuws van nu: politiek, wat er in de wereld gebeurt en waar Nederland en België over praten. Omdat het nieuws elke dag verandert, verandert de voorstelling vaak mee.",
      vragen: [
        ["Wat is actueel cabaret?", "Cabaret over het nieuws van dit moment. De oudejaarsconference is het bekendste voorbeeld, maar ook andere voorstellingen zijn actueel."],
      ],
    },
    // Sinds 18 december 2026, op verzoek van de eigenaar: comedy in het Engels (samenvoegen.mjs, stap 2d-4).
    engelstalig: {
      kop: "Engelstalige comedy", meervoud: "Engelstalige voorstellingen", wie: "comedians", kleur: "aqua",
      titel: `Engelstalige comedy ${SEIZOEN}: English stand-up comedy in Nederland en België`,
      uitleg: "Engelstalige comedy is stand-up in het Engels, voor iedereen die geen Nederlands spreekt of gewoon graag comedy in het Engels ziet. Comedyclubs in de grote steden hebben vaste avonden in het Engels, en comedians uit het buitenland spelen hier op tournee en op festivals. English-language stand-up comedy in the Netherlands and Belgium: all shows in one list.",
      vragen: [
        ["Waar zie je Engelstalige comedy in Nederland?", "Vooral in comedyclubs in de grote steden, die vaste avonden en open mics in het Engels hebben, en op comedyfestivals met internationale comedians. Hierboven staan alle Engelstalige voorstellingen in de agenda."],
        ["Where can I see English stand-up comedy in the Netherlands?", "Mostly in comedy clubs in the big cities, which run regular English shows and open mics, and at comedy festivals with international comedians. This page lists every English-language show in our agenda; tickets are sold by the venue."],
        ["Hoe weet ik of een voorstelling in het Engels is?", "Een voorstelling staat hier als de zaal of het festival zegt dat ze in het Engels is, of als dat in de titel staat (English, in English, International). Kijk voor de zekerheid even op de pagina van de zaal."],
      ],
    },
    // Sinds november 2026, op verzoek van de eigenaar.
    toneel: {
      kop: "Toneel", meervoud: "toneelvoorstellingen", wie: "spelers", kleur: "groen",
      titel: `Toneel ${SEIZOEN}: toneelvoorstellingen van cabaretiers en comedians`,
      uitleg: "Onder toneel staan voorstellingen met een verhaal en een rol, gespeeld door cabaretiers en comedians: geen avond vol grappen, maar een stuk. Komedies, blijspellen en kluchten staan onder komedie.",
      vragen: [
        ["Welk toneel staat in deze agenda?", "Toneelvoorstellingen van cabaretiers en comedians. Het overige toneel en musicals staan niet in de agenda; daarvoor kun je bij de theaters zelf kijken."],
        ["Wat is het verschil tussen toneel en komedie?", "Een komedie draait om de humor. Toneel kan ook serieus zijn: een verhaal met een rol, waarin de grap niet altijd voorop staat."],
      ],
    },
    improvisatie: {
      kop: "Improvisatietheater", meervoud: "improvisatievoorstellingen", wie: "spelers", kleur: "paars",
      titel: `Improvisatietheater agenda ${SEIZOEN}: voorstellingen`,
      uitleg: "Bij improvisatietheater (impro) bestaat er geen script: de spelers maken scènes, personages en soms liedjes ter plekke, vaak op basis van suggesties uit het publiek. Geen voorstelling is daardoor hetzelfde.",
      vragen: [
        ["Wat is improvisatietheater?", "Theater zonder script: de spelers verzinnen alles ter plekke, vaak met suggesties uit de zaal."],
      ],
    },
  };
  if (GENRE_INFO.oudejaarsconference.tvNu()) GENRE_INFO.oudejaarsconference.titel = `Oudejaarsconference ${oudejaarsJaar}: ${GENRE_INFO.oudejaarsconference.tvNu().naam} en alle theatershows`;
  const genreLijst = (g) => up.filter((x) => heeftGenre(x, g));
  const GENRE_PAGINAS = Object.keys(GENRE_INFO).filter((g) => GENRES[g] && genreLijst(g).length);
  const genreLink = (g) => `<a href="${genrePad(g)}">${esc(GENRE_INFO[g].kop)}</a>`;

  function genrePagina(g) {
    const info = GENRE_INFO[g], list = genreLijst(g), pad = genrePad(g);
    const artiesten = telPer(list.flatMap((x) => V.get(x.voorstelling).artiesten).filter((id) => !isFestival(id)), (id) => id).slice(0, 6);
    const steden = telPer(list, (x) => T.get(x.theater).plaats);
    const zalen = new Set(list.map((x) => x.theater)).size;
    const perMaand = telPer(list, (x) => x.datum.slice(0, 7)).sort((a, b) => a[0].localeCompare(b[0]));
    const drukste = [...perMaand].sort((a, b) => b[1] - a[1])[0];
    const tryouts = list.filter((x) => x.soort === "try-out").length;
    const anders = GENRE_PAGINAS.filter((x) => x !== g);
    // "Oudejaarsconference 2026" -> "oudejaarsconference"
    const onderwerp = (info.onderwerp || info.kop).replace(/ \d{4}$/, "").toLowerCase();
    const naamMet = ([id, n]) => `${artiestLink(A.get(id))} (${n})`;
    const tekst = [`<p>${info.uitleg}</p>`];
    tekst.push(`<p>De komende tijd staan er ${list.length.toLocaleString("nl-NL")} ${info.meervoud} in de agenda, in ${plural(zalen, "zaal", "zalen")} in ${plural(steden.length, "plaats", "plaatsen")}.${artiesten.length ? ` Het vaakst te zien zijn ${opsomming(artiesten.map(naamMet))}.` : ""} De meeste voorstellingen zijn in ${opsomming(steden.slice(0, 5).map(([p, n]) => `${plaatsLink(p)} (${n})`))}.</p>`);
    tekst.push(`<p>Wil je alles zien? In de <a href="/agenda/?genre=${g}">agenda</a> staan alle ${esc(info.meervoud)}, met zoeken op artiest, plaats of theater. Of kijk bij de andere genres: ${opsomming(anders.map(genreLink))}.</p>`);
    const vragen = [...(info.extraVragen ? info.extraVragen(list) : []), ...info.vragen];
    if (info.extra) tekst.push(...info.extra(list));
    if (artiesten.length) vragen.push([`Welke ${info.wie} spelen het vaakst?`, `De komende tijd ${opsomming(artiesten.slice(0, 5).map(naamMet))}. Tussen haakjes staat het aantal voorstellingen.`]);
    vragen.push([`Waar zie ik ${onderwerp} bij mij in de buurt?`, `De meeste voorstellingen zijn in ${opsomming(steden.slice(0, 6).map(([p]) => plaatsLink(p)))}. Op <a href="/plaatsen/">Plaatsen</a> vind je alles per plaats, en in de <a href="/agenda/?genre=${g}">agenda</a> kun je zoeken op je eigen woonplaats.`]);
    if (drukste && perMaand.length > 1) vragen.push(["In welke maand zijn de meeste voorstellingen?", `In ${maandNaam(drukste[0])}, met ${plural(drukste[1], "voorstelling", "voorstellingen")}.`]);
    if (tryouts) vragen.push(["Zijn er ook try-outs?", `Ja, er staan ${plural(tryouts, "try-out", "try-outs")} in de agenda: voorstellingen van een nieuw programma vóór de première, vaak met goedkopere kaarten. Alle try-outs staan op <a href="/agenda/try-outs/">try-outs</a>.`]);
    vragen.push(["Hoe koop ik kaarten?", "Klik bij een voorstelling op <em>Tickets</em>: die knop opent de pagina van het theater of de club, waar je kaarten kunt bestellen. Cabaretiers.com verkoopt zelf geen kaarten."]);
    // Affiches van voorstellingen in dit genre; de lijst toont de eerstvolgende avonden (alles staat in de agenda).
    const affiches = nuInTheater(() => true, (v) => genresVanV(v).includes(g));
    // Kop in het wisselende kleurvlak (optie B, verzoek van de eigenaar november 2026): kruimelpad, titel en aantal en
    // een rij met alle genres (het huidige zwart); de affiches van Nu in het theater steken over de onderrand, zoals op
    // /artiesten/. Zoeken en filters staan als ronde knopjes direct boven de lijst.
    const MAX = 150, groot = list.length > MAX ? zoekbareLijst(list, { max: MAX, genre: g, metFilters: false }) : null;
    const eerste = groot ? groot.eerste : list;
    const zoekTekst = info.zoekVoorbeeld ? { voorbeeld: info.zoekVoorbeeld } : {};
    const filterHtml = groot ? filters(list, { genre: false, afstand: true, icoon: true, ...zoekTekst }) : list.length > 12 ? filters(list, { maand: true, afstand: true, icoon: true, ...zoekTekst }) : "";
    // Korte namen in de rij (verzoek van de eigenaar, november 2026); het huidige genre staat vooraan, zodat je ziet waar je bent.
    const KORT = { actueel: "Actueel", improvisatie: "Improvisatie", engelstalig: "Engelstalig" };
    const genreRij = `<nav class="periode genre-rij" aria-label="Genres">${[g, ...GENRE_PAGINAS.filter((x) => x !== g)].map((x) => `<a href="${genrePad(x)}"${x === g ? ' aria-current="page"' : ""}>${esc(KORT[x] || GENRE_INFO[x].kop.replace(/ \d{4}$/, ""))} <span class="genre-n">${genreLijst(x).length}</span></a>`).join("")}</nav>`;
    const body = `${KOP_KLEUR}
    <div class="home-kop agenda-kop genre-kop">
    <!--kruimelpad-->
    <section class="wrap" aria-labelledby="t"><div class="block-head"><h1 id="t">${esc(info.kop)}</h1><p>${plural(list.length, "voorstelling", "voorstellingen")} in ${plural(steden.length, "plaats", "plaatsen")}</p></div>${genreRij}</section>
    ${affiches ? `<section class="wall wall-sub" aria-labelledby="nu-title">
      <div class="wrap wall-head"><h2 id="nu-title">Nu in het theater</h2></div>
      ${strip("strip-nu", `${info.kop}: nu in het theater`, affiches)}
    </section>` : ""}
    </div>
    <section class="block wrap az-blok zaal-lijst genre-lijst" aria-labelledby="lijst-titel">
      ${info.intro ? info.intro(list) : ""}
      ${bolBlok({ genre: g })}
      ${g === "oudejaarsconference" ? oudejaarsTerugkijken() : ""}
      <h2 class="sub-head" id="lijst-titel">${info.lijstKop || (list.length > MAX ? "Eerstvolgende voorstellingen" : "Alle voorstellingen")}</h2>
      ${filterHtml}
      ${groot ? groot.html : `<div id="gigs">${monthGroups(list, { verbergGenre: g })}</div>
      ${list.length > 12 ? leegBlok : ""}`}
      ${genrePlaatsen(g).length ? `<section class="genre-plaatsen" aria-labelledby="gp-titel">
        <h2 class="sub-head" id="gp-titel">${esc(info.kop)} per plaats</h2>
        <p class="genre-plaats-top">${genrePlaatsen(g).slice(0, 24).map(([p, n]) => `<a href="${genrePlaatsPad(g, p)}">${esc(p)} <span>${n}</span></a>`).join("")}</p>
        <details class="genre-plaats-alles"><summary>Alle ${genrePlaatsen(g).length} plaatsen</summary>
        ${Object.keys(LANDEN).map((land) => { const hier = genrePlaatsen(g).filter(([p]) => landVanPlaats(p) === land).sort((a, b) => a[0].localeCompare(b[0], "nl")); return hier.length ? `<h3>${LANDEN[land]}</h3><ul class="genre-plaats-lijst">${hier.map(([p, n]) => `<li><a href="${genrePlaatsPad(g, p)}">${esc(p)}</a> <span>${n}</span></li>`).join("")}</ul>` : ""; }).join("")}
        </details>
      </section>` : ""}
      <section class="seo-tekst prose" aria-labelledby="over-titel">
        <h2 id="over-titel">Over ${esc(onderwerp)}</h2>
        ${tekst.join("\n        ")}
      </section>
      ${faqHtml(vragen, `Veelgestelde vragen over ${onderwerp}`)}
    </section>`;
    const namen = artiesten.slice(0, 3).map(([id]) => A.get(id).naam);
    const desc = info.desc ? info.desc(list, steden, namen) : zinnen(`${info.onderwerp || info.kop} in ${SEIZOEN}: ${plural(list.length, "voorstelling", "voorstellingen")} in ${plural(steden.length, "plaats", "plaatsen")} in Nederland en België.`, namen.length ? `Met onder meer ${opsomming(namen)}.` : "", "Kaarten koop je bij het theater.");
    return layout({ title: info.titel, description: desc, path: pad, section: "agenda", body,
      schema: { type: "CollectionPage", kruimels: [["Agenda", "/agenda/"], [info.kop, pad]], extra: [...eventsLd(eerste), faqLd(vragen, pad)] } });
  }


  // Kop van /agenda/try-outs/ en /agenda/premieres/ (optie B, verzoek van de eigenaar november 2026), zoals de
  // genrepagina's: het wisselende kleurvlak met kruimelpad, titel, aantal en de rij periodes (de huidige zwart); de
  // affiches steken over de onderrand. Zoeken en filters staan als ronde knopjes direct boven de lijst.
  function tpKop({ pad, kop, sub, affiches, wandTitel }) {
    // De rij periodes (Vanavond, Dit weekend, …) is weg, net als op /agenda/ (verzoek van de eigenaar 14 december 2026).
    const wand = affiches ? `<section class="wall wall-sub" aria-labelledby="nu-title">
      <div class="wrap wall-head"><h2 id="nu-title">${esc(wandTitel)}</h2></div>
      ${strip("strip-nu", wandTitel, affiches)}
    </section>` : "";
    return `${KOP_KLEUR}<div class="home-kop agenda-kop genre-kop"><!--kruimelpad--><section class="wrap" aria-labelledby="t"><div class="block-head"><h1 id="t">${esc(kop)}</h1><p>${sub}</p></div></section>${wand}</div>`;
  }

  // ---------- Try-outs: /agenda/try-outs/ ----------
  // Alle try-outs (soort "try-out", niet geannuleerd); de lijst toont de eerstvolgende 150, de rest via /agenda/?soort=try-out.
  const tryoutLijst = up.filter((g) => g.soort === "try-out" && g.status !== "geannuleerd");
  function tryoutPagina() {
    const list = tryoutLijst, pad = "/agenda/try-outs/";
    const artiesten = telPer(list.flatMap((x) => V.get(x.voorstelling).artiesten).filter((id) => !isFestival(id) && !GEEN_CABARETIER.test(A.get(id).naam)), (id) => id);
    const steden = telPer(list, (x) => T.get(x.theater).plaats);
    const zalen = telPer(list, (x) => x.theater);
    const genres = telPer(list, (x) => V.get(x.voorstelling).genre);
    const perMaand = telPer(list, (x) => x.datum.slice(0, 7));
    const uit = list.filter((x) => x.status === "uitverkocht").length;
    const naamMet = ([id, n]) => `${artiestLink(A.get(id))} (${n})`;
    // Na de try-outs de première: voorstellingen met try-outs én een première in de agenda.
    const premieres = [...new Set(list.map((x) => x.voorstelling))]
      .map((vid) => up.find((g) => g.voorstelling === vid && g.soort === "première" && g.status !== "geannuleerd"))
      .filter(Boolean).sort((a, b) => a.datum.localeCompare(b.datum));
    const wat = (g) => `${esc(artistNames(g.voorstelling) || V.get(g.voorstelling).titel)}${echteTitel(g.voorstelling) ? ` met <em>${esc(echteTitel(g.voorstelling))}</em>` : ""}`;
    const tekst = [];
    tekst.push(`<p>Een try-out is een voorstelling van een nieuw programma vóór de première. De artiest speelt het programma dan voor publiek om te kijken wat werkt: grappen kunnen nog veranderen, scènes kunnen verdwijnen of erbij komen. Kaarten voor een try-out zijn vaak goedkoper dan voor de voorstelling na de première.</p>`);
    tekst.push(`<p>De komende tijd staan er ${list.length.toLocaleString("nl-NL")} try-outs in de agenda, ${periode(list)}, in ${plural(zalen.length, "zaal", "zalen")} in ${plural(steden.length, "plaats", "plaatsen")}.${artiesten.length ? ` De meeste try-outs spelen ${opsomming(artiesten.slice(0, 6).map(naamMet))}.` : ""} Ze zijn vooral in ${opsomming(steden.slice(0, 5).map(([p, n]) => `${plaatsLink(p)} (${n})`))}.${uit ? ` ${uit} try-outs zijn al uitverkocht.` : ""}</p>`);
    if (genres.length > 1) tekst.push(`<p>Het gaat om ${opsomming(genres.slice(0, 4).map(([g, n]) => `${n} keer ${GENRE_PAGINAS.includes(g) ? `<a href="${genrePad(g)}">${esc(GENRE_TEKST[g])}</a>` : esc(GENRE_TEKST[g])}`))}.</p>`);
    if (premieres.length) tekst.push(`<p>Na de try-outs volgt de première. In de agenda staan onder meer ${opsomming(premieres.slice(0, 4).map((g) => `${wat(g)} op ${fmt.dayMonth(g.datum)} in ${theaterLink(g.theater)}`))}. Alle premières staan op <a href="/agenda/premieres/">premières</a>.</p>`);
    const vragen = [
      ["Wat is een try-out?", "Een voorstelling van een nieuw programma vóór de première. Het programma is nog in ontwikkeling: de artiest test wat werkt en past de voorstelling daarna vaak nog aan."],
      ["Zijn try-outs goedkoper?", "Vaak wel: veel theaters vragen voor een try-out minder dan voor een voorstelling na de première. De prijs staat op de pagina van het theater; klik bij een voorstelling op <em>Tickets</em>."],
    ];
    if (artiesten.length) vragen.push(["Wie speelt er de komende tijd try-outs?", `Onder meer ${opsomming(artiesten.slice(0, 8).map(naamMet))}. Tussen haakjes staat het aantal try-outs.`]);
    vragen.push(["Waar zijn de meeste try-outs?", `In ${opsomming(steden.slice(0, 6).map(([p, n]) => `${plaatsLink(p)} (${n})`))}. De zalen met de meeste try-outs zijn ${opsomming(zalen.slice(0, 4).map(([id, n]) => `${theaterLink(id)} (${n})`))}.`]);
    const drukste = [...perMaand].sort((a, b) => b[1] - a[1])[0];
    if (drukste && perMaand.length > 1) vragen.push(["Wanneer zijn de meeste try-outs?", `In ${maandNaam(drukste[0])}, met ${plural(drukste[1], "try-out", "try-outs")}. Veel artiesten spelen hun try-outs in de maanden voor de première van een nieuw programma.`]);
    if (premieres.length) vragen.push(["Wanneer is de première na de try-outs?", `Dat verschilt per voorstelling. Bijvoorbeeld: ${opsomming(premieres.slice(0, 3).map((g) => `${wat(g)} op ${fmt.full(g.datum)} in ${theaterLink(g.theater)}`))}.`]);
    vragen.push(["Hoe koop ik kaarten voor een try-out?", "Klik bij een voorstelling op <em>Tickets</em>: die knop opent de pagina van het theater, waar je kaarten kunt bestellen. Cabaretiers.com verkoopt zelf geen kaarten."]);
    const affiches = nuInTheater(() => true, (v) => list.some((x) => x.voorstelling === v.id));
    const MAX = 150, groot = list.length > MAX ? zoekbareLijst(list, { max: MAX, soort: "try-out", metFilters: false }) : null;
    const eerste = groot ? groot.eerste : list;
    const filterHtml = groot ? filters(list, { afstand: true, icoon: true }) : list.length > 12 ? filters(list, { maand: true, afstand: true, icoon: true }) : "";
    const kop = tpKop({ pad, kop: "Try-outs", sub: `${plural(list.length, "try-out", "try-outs")} in ${plural(steden.length, "plaats", "plaatsen")}: nieuwe programma's vóór de première`, affiches, wandTitel: "Nu in try-out" });
    const body = `${kop}
    <section class="block wrap az-blok zaal-lijst genre-lijst" aria-labelledby="lijst-titel">
      <h2 class="sub-head" id="lijst-titel">${list.length > MAX ? "Eerstvolgende try-outs" : "Alle try-outs"}</h2>
      ${filterHtml}
      ${groot ? groot.html : `
      <div id="gigs">${monthGroups(list, { verbergSoort: "try-out" })}</div>
      ${list.length > 12 ? leegBlok : ""}`}
      <section class="seo-tekst prose" aria-labelledby="over-titel">
        <h2 id="over-titel">Over try-outs</h2>
        ${tekst.join("\n        ")}
      </section>
      ${faqHtml(vragen, "Veelgestelde vragen over try-outs")}
    </section>`;
    const desc = zinnen(`Try-outs ${SEIZOEN}: ${plural(list.length, "voorstelling", "voorstellingen")} van nieuwe cabaret- en comedyprogramma's vóór de première, in ${plural(steden.length, "plaats", "plaatsen")}.`, "Vaak met goedkopere kaarten.", artiesten.length ? `Met onder meer ${opsomming(artiesten.slice(0, 2).map(([id]) => A.get(id).naam))}.` : "");
    return layout({ title: "Try-outs: cabaret en comedy vóór de première", description: desc, path: pad, section: "agenda", body,
      schema: { type: "CollectionPage", kruimels: [["Agenda", "/agenda/"], ["Try-outs", pad]], extra: [...eventsLd(eerste), faqLd(vragen, pad)] } });
  }

  // ---------- Premières: /agenda/premieres/ ----------
  // Alle premières (soort "première", niet geannuleerd), opgezet zoals /agenda/try-outs/ (verzoek van de eigenaar, november 2026).
  const premiereLijst = up.filter((g) => g.soort === "première" && g.status !== "geannuleerd");
  function premierePagina() {
    const list = premiereLijst, pad = "/agenda/premieres/";
    const artiesten = telPer(list.flatMap((x) => V.get(x.voorstelling).artiesten).filter((id) => !isFestival(id) && !GEEN_CABARETIER.test(A.get(id).naam)), (id) => id);
    const steden = telPer(list, (x) => T.get(x.theater).plaats);
    const zalen = telPer(list, (x) => x.theater);
    const genres = telPer(list, (x) => V.get(x.voorstelling).genre);
    const perMaand = telPer(list, (x) => x.datum.slice(0, 7));
    const uit = list.filter((x) => x.status === "uitverkocht").length;
    const voorstellingen = new Set(list.map((x) => x.voorstelling));
    // Voorstellingen die vóór de première nog try-outs hebben in de agenda.
    const metTryout = [...voorstellingen].filter((vid) => tryoutLijst.some((g) => g.voorstelling === vid && g.datum < list.find((x) => x.voorstelling === vid).datum));
    const wat = (g) => `${esc(artistNames(g.voorstelling) || V.get(g.voorstelling).titel)}${echteTitel(g.voorstelling) ? ` met <em>${esc(echteTitel(g.voorstelling))}</em>` : ""}`;
    const eerstvolgende = list.filter((g, i) => list.findIndex((x) => x.voorstelling === g.voorstelling) === i);
    const tekst = [];
    tekst.push(`<p>De première is de eerste officiële voorstelling van een nieuw programma. Daarvoor heeft de artiest het programma vaak al in try-outs gespeeld en bijgeschaafd; vanaf de première staat de voorstelling en begint de tournee. Recensenten komen meestal naar de première of de voorstellingen kort daarna.</p>`);
    tekst.push(`<p>De komende tijd staan er ${plural(list.length, "première", "premières")} in de agenda, ${periode(list)}, in ${plural(zalen.length, "zaal", "zalen")} in ${plural(steden.length, "plaats", "plaatsen")}. Als eerste gaan ${opsomming(eerstvolgende.slice(0, 4).map((g) => `${wat(g)} (${fmt.dayMonth(g.datum)} in ${theaterLink(g.theater)})`))} in première.${uit ? ` ${uit === 1 ? "Eén première is" : `${uit} premières zijn`} al uitverkocht.` : ""}</p>`);
    if (list.length > voorstellingen.size) tekst.push(`<p>Het gaat om ${plural(voorstellingen.size, "voorstelling", "voorstellingen")}: sommige theaters spelen de première een paar avonden achter elkaar, en een voorstelling kan ook een aparte première in een andere stad of in België hebben.</p>`);
    if (genres.length > 1) tekst.push(`<p>Het gaat om ${opsomming(genres.slice(0, 4).map(([g, n]) => `${n} keer ${GENRE_PAGINAS.includes(g) ? `<a href="${genrePad(g)}">${esc(GENRE_TEKST[g])}</a>` : esc(GENRE_TEKST[g])}`))}.</p>`);
    if (metTryout.length) tekst.push(`<p>Wil je niet tot de première wachten? ${metTryout.length === 1 ? "Eén voorstelling heeft" : `${metTryout.length} van deze voorstellingen hebben`} eerst nog try-outs. Alle try-outs staan op <a href="/agenda/try-outs/">try-outs</a>.</p>`);
    const vragen = [
      ["Wat is een première?", "De eerste officiële voorstelling van een nieuw programma, na de try-outs. Vanaf de première ligt de voorstelling vast en begint de tournee langs de theaters."],
    ];
    vragen.push(["Welke cabaretiers gaan binnenkort in première?", `Onder meer ${opsomming(eerstvolgende.slice(0, 8).map((g) => `${wat(g)} op ${fmt.dayMonth(g.datum)}`))}.`]);
    vragen.push(["Waar zijn de meeste premières?", `In ${opsomming(steden.slice(0, 6).map(([p, n]) => `${plaatsLink(p)} (${n})`))}. De zalen met de meeste premières zijn ${opsomming(zalen.slice(0, 4).map(([id, n]) => `${theaterLink(id)} (${n})`))}.`]);
    const drukste = [...perMaand].sort((a, b) => b[1] - a[1])[0];
    if (drukste && perMaand.length > 1) vragen.push(["Wanneer zijn de meeste premières?", `In ${maandNaam(drukste[0])}, met ${plural(drukste[1], "première", "premières")}.`]);
    vragen.push(["Wat is het verschil tussen een try-out en een première?", `Bij een try-out is het programma nog in ontwikkeling: de artiest test wat werkt en past de voorstelling daarna nog aan. De première is de eerste voorstelling van de vaste versie.${tryoutLijst.length ? ` In de agenda staan nu ook ${plural(tryoutLijst.length, "try-out", "try-outs")}, zie <a href="/agenda/try-outs/">try-outs</a>.` : ""}`]);
    vragen.push(["Hoe koop ik kaarten voor een première?", "Klik bij een voorstelling op <em>Tickets</em>: die knop opent de pagina van het theater, waar je kaarten kunt bestellen. Cabaretiers.com verkoopt zelf geen kaarten."]);
    const affiches = nuInTheater(() => true, (v) => voorstellingen.has(v.id), { premiere: true });
    const filterHtml = list.length > 12 ? filters(list, { maand: true, afstand: true, icoon: true }) : "";
    const kop = tpKop({ pad, kop: "Premières", sub: `${plural(voorstellingen.size, "nieuw programma", "nieuwe programma's")} in première, op ${plural(list.length, "avond", "avonden")} in ${plural(steden.length, "plaats", "plaatsen")}`, affiches, wandTitel: "Binnenkort in première" });
    const body = `${kop}
    <section class="block wrap az-blok zaal-lijst genre-lijst" aria-labelledby="lijst-titel">
      <h2 class="sub-head" id="lijst-titel">Alle premières</h2>
      ${filterHtml}
      <div id="gigs">${monthGroups(list, { verbergSoort: "première" })}</div>
      ${list.length > 12 ? leegBlok : ""}
      <section class="seo-tekst prose" aria-labelledby="over-titel">
        <h2 id="over-titel">Over premières</h2>
        ${tekst.join("\n        ")}
      </section>
      ${faqHtml(vragen, "Veelgestelde vragen over premières")}
    </section>`;
    const desc = zinnen(`Premières ${SEIZOEN}: ${voorstellingen.size} nieuwe cabaret- en comedyprogramma's gaan in première, in ${plural(steden.length, "plaats", "plaatsen")}.`, artiesten.length ? `Met onder meer ${opsomming(artiesten.slice(0, 3).map(([id]) => A.get(id).naam))}.` : "");
    return layout({ title: `Premières ${SEIZOEN}: nieuwe cabaret- en comedyprogramma's`, description: desc, path: pad, section: "agenda", body,
      schema: { type: "CollectionPage", kruimels: [["Agenda", "/agenda/"], ["Premières", pad]], extra: [...eventsLd(list), faqLd(vragen, pad)] } });
  }

  // Landingspagina's per genre en plaats, zoals /agenda/cabaret/amsterdam/ (alleen de genres in GENRE_PER_PLAATS).
  const GENRE_PER_PLAATS = ["cabaret", "kindervoorstellingen"];
  const genrePlaatsPad = (g, p) => `${genrePad(g)}${plaatsId(p)}/`;
  // Alleen plaatsen met minstens GENRE_PLAATS_DREMPEL voorstellingen krijgen een pagina (anders te dun voor Google);
  // een verdwenen pagina stuurt public/.htaccess met een 301 door naar de plaatspagina.
  const GENRE_PLAATS_DREMPEL = 3;
  const genrePlaatsen = (g) => GENRE_PER_PLAATS.includes(g) ? telPer(genreLijst(g), (x) => T.get(x.theater).plaats).filter(([, n]) => n >= GENRE_PLAATS_DREMPEL) : [];
  const heeftGenrePlaats = (g, p) => GENRE_PAGINAS.includes(g) && genrePlaatsen(g).some(([x]) => x === p);
  const genrePlaatsPaginas = GENRE_PER_PLAATS.filter((g) => GENRE_PAGINAS.includes(g)).flatMap((g) => genrePlaatsen(g).map(([p]) => [g, p]));

  function genrePlaatsPagina(g, p) {
    const info = GENRE_INFO[g], pad = genrePlaatsPad(g, p), naam = esc(p);
    const list = genreLijst(g).filter((x) => T.get(x.theater).plaats === p);
    const alles = perPlaats(p);
    const zalen = telPer(list, (x) => x.theater);
    const artiestTel = telPer(list.filter((x) => V.get(x.voorstelling).artiesten.length), (x) => V.get(x.voorstelling).artiesten[0])
      .filter(([id]) => !isFestival(id) && !GEEN_CABARETIER.test(A.get(id).naam));
    const maanden = telPer(list, (x) => x.datum.slice(0, 7));
    const tryouts = bijzonder(list, "try-out"), premieres = bijzonder(list, "première");
    const eerste = list.find((x) => x.status !== "geannuleerd") || list[0];
    const onderwerp = info.kop.toLowerCase();
    // De grootste andere plaatsen met dit genre in hetzelfde land, om door te klikken.
    const andere = genrePlaatsen(g).filter(([x]) => x !== p && landVanPlaats(x) === landVanPlaats(p)).slice(0, 6);
    const top = artiestTel.slice(0, 8).map(([id, n]) => `<a href="${artiestPad(id)}">${esc(A.get(id).naam)}</a>${n > 1 ? ` (${keer(n)})` : ""}`);
    const enkelvoud = info.enkelvoud || `${onderwerp}voorstelling`;
    const tekst = [`<p>In ${naam} ${list.length === 1 ? `staat één ${enkelvoud}` : `staan ${list.length} ${info.meervoud}`} op de agenda, ${periode(list)}, ${zalen.length === 1 ? `in ${theaterLink(zalen[0][0])}` : `in ${plural(zalen.length, "zaal", "zalen")}: ${opsomming(zalen.slice(0, 6).map(([id, n]) => `${theaterLink(id)} (${n})`))}`}.${uitverkochtZin(list)}</p>`];
    if (top.length) tekst.push(`<p>${artiestTel.length === 1 ? `Op het programma staat ${top[0]}.` : `${artiestTel.length} ${info.wie} spelen de komende tijd in ${naam}, onder wie ${opsomming(top)}.`}${maanden.length > 1 && maanden[0][1] > 1 ? ` De drukste maand is ${fmt.monthYear(maanden[0][0] + "-01")}, met ${maanden[0][1]} voorstellingen.` : ""}</p>`);
    tekst.push(`<p>${info.uitleg}</p>`);
    tekst.push(`<p>Ook zin in iets anders? Op <a href="${plaatsPad(p)}">theater in ${naam}</a> staan alle ${plural(alles.length, "voorstelling", "voorstellingen")}, ook ${info.anders || "comedy en komisch theater"}. Alle ${esc(info.meervoud)} in Nederland en België vind je bij ${genreLink(g)}.${andere.length ? ` ${info.kop} in andere plaatsen: ${opsomming(andere.map(([x]) => `<a href="${genrePlaatsPad(g, x)}">${esc(x)}</a>`))}.` : ""}</p>`);
    const vragen = [];
    vragen.push([`${info.waar || `Waar is ${onderwerp}`} in ${p}?`, zalen.length === 1 ? `De komende tijd in ${theaterLink(zalen[0][0])}.` : `De komende tijd in ${opsomming(zalen.slice(0, 6).map(([id, n]) => `${theaterLink(id)} (${plural(n, "voorstelling", "voorstellingen")})`))}.`]);
    if (eerste) vragen.push([`Wanneer is de volgende ${enkelvoud} in ${p}?`, `Op ${esc(fmt.full(eerste.datum))}${eerste.tijd ? ` om ${eerste.tijd}` : ""}: ${esc(artistNames(eerste.voorstelling) || V.get(eerste.voorstelling).titel)} in ${theaterLink(eerste.theater)}.`]);
    if (top.length) vragen.push([`Welke ${info.wie} spelen in ${p}?`, `${opsomming(top.slice(0, 6))}. Tussen haakjes staat hoe vaak, als dat meer dan één keer is.`]);
    if (tryouts.length || premieres.length) vragen.push([`Zijn er try-outs of premières in ${p}?`, `Ja: ${opsomming([premieres.length && plural(premieres.length, "première", "premières"), tryouts.length && plural(tryouts.length, "try-out", "try-outs")].filter(Boolean))}. Bij een try-out is de voorstelling nog in ontwikkeling en zijn kaarten vaak goedkoper.`]);
    // Kindervoorstellingen: ouders zoeken vooral op het weekend, de woensdagmiddag en de familievoorstelling.
    if (g === "kindervoorstellingen") {
      const weekend = list.filter((x) => [0, 6].includes(weekdag(x.datum)) && x.status !== "geannuleerd");
      const woensdag = list.filter((x) => weekdag(x.datum) === 3 && x.status !== "geannuleerd");
      if (weekend.length) vragen.push([`Welke kindervoorstellingen zijn er in het weekend in ${p}?`, `${plural(weekend.length, "voorstelling", "voorstellingen")} op zaterdag of zondag, onder meer ${perNaam(weekend, 4)}.`]);
      if (woensdag.length) vragen.push([`Zijn er kindervoorstellingen op woensdagmiddag in ${p}?`, `Ja, ${plural(woensdag.length, "voorstelling", "voorstellingen")} op woensdag, onder meer ${perNaam(woensdag, 3)}.`]);
      vragen.push([`Zijn er ook familievoorstellingen in ${p}?`, `Ja. Veel voorstellingen in deze lijst zijn voor het hele gezin: de leeftijd (zoals 4+ of 6+) is de jongste leeftijd waarvoor ze geschikt zijn, ouders en grootouders genieten mee. Klik op <em>Tickets</em> voor de leeftijd en de speelduur bij het theater.`]);
    }
    vragen.push(["Hoe koop ik kaarten?", "Klik bij een voorstelling op <em>Tickets</em>: die knop opent de pagina van het theater, waar je kaarten kunt bestellen. Cabaretiers.com verkoopt zelf geen kaarten."]);
    const affiches = nuInTheater(() => true, (v) => genresVanV(v).includes(g) && list.some((x) => x.voorstelling === v.id));
    // Kop in het wisselende kleurvlak zoals de genrepagina's (optie A, verzoek van de eigenaar november 2026): kruimelpad,
    // titel en aantal, de zalen met hun aantal voorstellingen van dit genre als ronde knopjes (meeste eerst; op de
    // telefoon één rij om te vegen) en de affiches van Nu in het theater over de onderrand. Zoeken en filters (zonder
    // genrefilter: het genre ligt vast) als ronde knopjes direct boven de lijst.
    const zaalKnoppen = `<ul class="plaats-knoppen genre-zalen">${zalen.map(([id, n]) => `<li><a href="/theaters/${id}/">${ICON.pin}${esc(T.get(id).naam)} <span>${n}</span></a></li>`).join("")}</ul>`;
    const body = `${KOP_KLEUR}
    <div class="home-kop agenda-kop genre-kop">
    <!--kruimelpad-->
    <section class="wrap" aria-labelledby="t"><div class="block-head"><h1 id="t">${esc(info.kop)} in ${naam}</h1><p>${plural(list.length, "aankomende voorstelling", "aankomende voorstellingen")} in ${plural(zalen.length, "theater", "theaters")}</p></div>${zaalKnoppen}</section>
    ${affiches ? `<section class="wall wall-sub" aria-labelledby="nu-title">
      <div class="wrap wall-head"><h2 id="nu-title">Nu in het theater</h2></div>
      ${strip("strip-nu", `${info.kop} in ${p}: nu in het theater`, affiches)}
    </section>` : ""}
    </div>
      <div class="wrap detail-body zaal-lijst genre-lijst">
        <h2 class="sub-head">${list.length > 1 ? "Alle voorstellingen" : "De voorstelling"}</h2>
        ${list.length > 12 ? filters(list, { maand: true, genre: false, icoon: true, voorbeeld: "Zoek een artiest, voorstelling of theater" }) : ""}
        <div id="gigs">${monthGroups(list, { verbergGenre: g })}</div>
        ${list.length > 12 ? leegBlok : ""}
        <section class="seo-tekst prose" aria-labelledby="over-titel">
          <h2 id="over-titel">${esc(info.kop)} in ${naam}</h2>
          ${tekst.join("\n          ")}
        </section>
        ${faqHtml(vragen, `Veelgestelde vragen over ${onderwerp} in ${p}`)}
      </div>`;
    const desc = zinnen(`${info.kop} in ${p}: ${plural(list.length, "voorstelling", "voorstellingen")} in ${plural(zalen.length, "theater", "theaters")}.`, artiestTel.length ? `Met onder meer ${opsomming(artiestTel.slice(0, 3).map(([id]) => A.get(id).naam))}.` : "", "Kaarten koop je bij het theater.");
    return layout({ title: info.plaatsTitel ? info.plaatsTitel(p) : `${info.kop} in ${p}: agenda en kaarten`, description: desc, path: pad, section: "agenda", body,
      schema: { type: "CollectionPage", kruimels: [["Agenda", "/agenda/"], [info.kop, genrePad(g)], [p, pad]], extra: [...eventsLd(list), faqLd(vragen, pad)] } });
  }




  function festivalIndex() {
    const overzicht = festivalsOverzicht();
    const zonder = [...F.values()].filter((f) => !db.gigsForFestival(f.id).length).sort((a, b) => a.naam.localeCompare(b.naam, "nl"));
    const body = `<section class="block wrap ruim-boven" aria-labelledby="t">
      <div class="block-head"><h1 id="t">Cabaretfestivals</h1><p>Concoursen en festivals in Nederland en België, met hun finales en finalistentournees.</p></div>
      ${Object.entries(FESTIVALSOORTEN).map(([soort, kop]) => {
        const hier = festivalsMetData.filter(({ f }) => f.soort === soort);
        return hier.length ? `<h2 class="sub-head festival-kop">${esc(kop)}</h2>
      <div class="artists festival-kaarten">${kaartenRij(hier, ({ f }) => festivalKleur(f), festivalKaart)}</div>` : "";
      }).join("\n      ")}
      ${zonder.length ? `<h2 class="sub-head">Nog geen speeldata bekend</h2>
      <ul class="sources">${zonder.map((f) => `<li>${f.website ? `<a href="${esc(metUtm(f.website))}" rel="noopener">${esc(f.naam)}</a>` : esc(f.naam)} <span>${esc(f.plaats)}</span></li>`).join("")}</ul>` : ""}
      <section class="seo-tekst prose" aria-labelledby="over-titel">
        <h2 id="over-titel">Cabaretfestivals in Nederland en België</h2>
        ${overzicht.tekst.join("\n        ")}
      </section>
      ${faqHtml(overzicht.vragen, "Veelgestelde vragen over cabaretfestivals")}
    </section>`;
    return layout({ title: "Cabaretfestivals", description: kort(`Alle cabaretfestivals in Nederland en België: ${festivalsMetData.map(({ f }) => f.naam).join(", ")}. Finales, halve finales en finalistentournees.`), path: "/festivals/", section: "festivals", body,
      schema: { type: "CollectionPage", kruimels: [["Festivals", "/festivals/"]], hoofd: lijstLd([...F.values()].map((f) => [f.naam, `/festivals/${f.id}/`])), extra: [faqLd(overzicht.vragen, "/festivals/")] } });
  }

  function festivalTekst(f, list) {
    if (!list.length) return "";
    const steden = telPer(list, (g) => T.get(g.theater).plaats);
    const onderdelen = [...new Set(list.map((g) => V.get(g.voorstelling).titel))];
    const artiesten = [...new Set(list.flatMap((g) => V.get(g.voorstelling).artiesten))].filter((a) => !(f.artiesten || []).includes(a));
    const zinnen = [];
    zinnen.push(`<p>${esc(f.naam)} uit ${plaatsen.includes(f.plaats) ? plaatsLink(f.plaats) : esc(f.plaats)} staat ${keer(list.length)} op de agenda, ${periode(list)}. ` +
      `Op het programma: ${opsomming(onderdelen.slice(0, 5).map((t) => `<em>${esc(t)}</em>`))}. ` +
      (steden.length > 1 ? `De voorstellingen zijn te zien in ${steden.length} plaatsen: ${opsomming(steden.slice(0, 10).map(([p]) => plaatsLink(p)))}.` : `Alle voorstellingen zijn in ${plaatsLink(steden[0][0])}.`) + `</p>`);
    const p2 = [];
    if (artiesten.length) p2.push(`Op de speellijst staan ook ${opsomming(artiesten.slice(0, 6).map((a) => `<a href="${artiestPad(a)}">${esc(A.get(a).naam)}</a>`))}.`);
    const tekst = (p2.join(" ") + uitverkochtZin(list)).trim();
    if (tekst) zinnen.push(`<p>${tekst}</p>`);
    zinnen.push(`<p>${f.website ? `Meer over het festival, de deelnemers en de jury lees je op <a href="${esc(metUtm(f.website))}" rel="noopener">de website van ${esc(f.naam)}</a>. ` : ""}Bekijk ook <a href="/festivals/">alle cabaretfestivals</a>. ${kaartenZin}</p>`);
    return `<section class="seo-tekst prose" aria-labelledby="over-titel">
        <h2 id="over-titel">${esc(f.naam)} ${opsomming([...new Set(list.map((g) => String(fmt.year(g.datum))))])}</h2>
        ${zinnen.join("\n        ")}
      </section>`;
  }

  function festivalPagina(f) {
    const list = db.gigsForFestival(f.id);
    const steden = new Set(list.map((g) => T.get(g.theater).plaats)).size;
    // Kop zoals de theater- en artiestpagina's (verzoek van de eigenaar, december 2026): kruimelpad in het vlak, de naam,
    // plaats en website als ronde knopjes, het aantal als tekst; daaronder "Programma …", zoeken en filters als ronde knopjes.
    const feiten = [
      plaatsen.includes(f.plaats) ? `<li><a href="${plaatsPad(f.plaats)}">${ICON.pin}${esc(f.plaats)}</a></li>` : `<li><span>${ICON.pin}${esc(f.plaats)}</span></li>`,
      f.website ? `<li><a href="${esc(metUtm(f.website))}" rel="noopener">Website${ICON.extern}<span class="visually-hidden"> van ${esc(f.naam)}</span></a></li>` : "",
    ].join("");
    const jaren = list.length ? [...new Set([list[0].datum.slice(0, 4), list.at(-1).datum.slice(0, 4)])].join("-") : "";
    // `vooraan` in festivals.json (UICF, verzoek van de eigenaar december 2026): de voorstellingen met die woorden in de
    // titel (de Comedy Talent Award) eerst onder een eigen kop, daaronder de andere voorstellingen.
    const va = f.vooraan;
    const eerst = va ? list.filter((g) => V.get(g.voorstelling).titel.toLowerCase().includes(va.zoek)) : [];
    const gigsBlokken = eerst.length && eerst.length < list.length
      ? `<section class="fest-blok"><h3 class="sub-head fest-blok-kop">${esc(va.titel)}</h3>${monthGroups(eerst)}</section>
        <section class="fest-blok"><h3 class="sub-head fest-blok-kop">Overige voorstellingen</h3>${monthGroups(list.filter((g) => !eerst.includes(g)))}</section>`
      : monthGroups(list);
    // Een comedyfestival (`comedyfestival: true`, UICF) heeft geen finales of finalistentournee: eigen titel en omschrijving (december 2026).
    const comedy = !!f.comedyfestival;
    const zalen = new Set(list.map((g) => g.theater)).size;
    const body = `<div class="detail-hero zaal-kop festival-pagina-kop" style="${ink(festivalKleur(f))}">
      <!--kruimelpad-->
      <div class="wrap${f.foto ? " hero-met-foto" : ""}">
        <div>
        <h1>${esc(f.naam)}</h1>
        <ul class="zaal-feiten">${feiten}</ul>
        <p class="zaal-aantal">${list.length ? `${comedy ? "Comedyfestival" : "Cabaretfestival"} met ${plural(list.length, "voorstelling", "voorstellingen")} in ${plural(steden, "plaats", "plaatsen")}.` : "Op dit moment staan er geen speeldata in de agenda."}</p>
        ${f.intro ? `<p class="zaal-bio">${esc(f.intro)}</p>` : ""}
        ${podcastKnop({ ...f, festival: true })}
        </div>
        ${f.foto ? kopFoto(f, "theater-foto") : ""}
      </div></div>
      <div class="wrap detail-body zaal-lijst">
        ${list.length ? `<h2 class="sub-head speellijst-kop">Programma ${jaren}</h2>` : ""}
        ${list.length > 12 ? filters(list, { maand: true, genre: false, icoon: true, voorbeeld: "Zoek een artiest, plaats of theater", afstand: steden > 1 }) : ""}
        <div id="gigs">${gigsBlokken}</div>
        ${list.length > 12 ? leegBlok : ""}
        ${podcastBlok({ ...f, festival: true })}
        ${festivalTekst(f, list)}
      </div>`;
    const desc = list.length && comedy
      ? zinnen(`${f.naam} ${jaren}: ${plural(list.length, "show", "shows")} in ${plural(zalen, "zaal", "zalen")} in ${f.plaats}, van stand-up en improvisatie tot muzikale comedy.`, "Bekijk het hele programma en koop kaarten.")
      : list.length
      ? zinnen(`${f.naam} (${f.plaats}): ${plural(list.length, "voorstelling", "voorstellingen")}, van finale tot finalistentournee.`, "Bekijk alle speeldata en koop kaarten via het theater.")
      : `${f.naam}, cabaretfestival uit ${f.plaats}.`;
    const pad = `/festivals/${f.id}/`;
    return layout({ title: comedy && jaren ? `${f.naam} ${jaren}: programma en tickets` : `${f.naam}: finales en finalistentournee`, description: desc, path: pad, section: "festivals", body,
      schema: {
        kruimels: [["Festivals", "/festivals/"], [f.naam, pad]],
        hoofd: { "@id": URL(pad + "#festival") },
        extra: [{
          "@type": "EventSeries", "@id": URL(pad + "#festival"), name: f.naam, url: URL(pad), description: desc,
          ...(f.website ? { sameAs: f.website } : {}),
          location: { "@type": "City", name: f.plaats }, eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
          ...(list.length ? { startDate: isoWithOffset(list[0].datum, list[0].tijd), endDate: isoWithOffset(list.at(-1).datum, list.at(-1).tijd), subEvent: list.slice(0, 100).map((g) => ({ "@id": eventId(g) })) } : {}),
        }, ...podcastsVan({ ...f, festival: true }).map(podcastLd), ...eventsLd(list)],
      } });
  }

  // Comedyclub met meer locaties (`keten` in theaters.json, data/comedy-ketens.json; Puncher, verzoek van de eigenaar
  // december 2026): elke locatie heeft een eigen theaterpagina, en /comedy-clubs/<keten>/ toont alle voorstellingen
  // samen. Kop zoals de festivalpagina's, met de locaties als ronde knopjes met hun aantal.
  const ketenZalen = (k) => [...T.values()].filter((t) => t.keten === k.id && !t.afgemeld);
  const ketenPad = (k) => `/comedy-clubs/${k.id}/`;
  function ketenPagina(k) {
    const list = db.gigsForKeten(k.id);
    const perZaal = new Map(telPer(list, (g) => g.theater));
    const zalen = ketenZalen(k).filter((t) => perZaal.has(t.id)).sort((x, y) => perZaal.get(y.id) - perZaal.get(x.id) || x.plaats.localeCompare(y.plaats, "nl"));
    const steden = [...new Set(zalen.map((t) => t.plaats))];
    const jaren = list.length ? [...new Set([list[0].datum.slice(0, 4), list.at(-1).datum.slice(0, 4)])].join("-") : "";
    const feiten = k.website ? `<li><a href="${esc(metUtm(k.website))}" rel="noopener">Website${ICON.extern}<span class="visually-hidden"> van ${esc(k.naam)}</span></a></li>` : "";
    const zaalKnoppen = zalen.length ? `<ul class="plaats-knoppen genre-zalen" aria-label="Locaties">${zalen.map((t) => `<li><a href="/theaters/${t.id}/">${ICON.pin}${esc(t.plaats)} <span>${perZaal.get(t.id)}</span></a></li>`).join("")}</ul>` : "";
    const titels = telPer(list, (g) => V.get(g.voorstelling).titel || "").filter(([x]) => x);
    const artiesten = telPer(list.flatMap((g) => V.get(g.voorstelling).artiesten), (id) => id).slice(0, 5).map(([id]) => artiestLink(A.get(id)));
    const engels = list.filter((g) => heeftGenre(g, "engelstalig")).length;
    const openMic = list.filter((g) => heeftGenre(g, "open-mic")).length;
    const uitverkocht = list.filter((g) => g.status === "uitverkocht").length;
    const zaalLink = (t) => `<a href="/theaters/${t.id}/">${esc(t.plaats)}</a>`;
    const tekst = [];
    if (list.length) {
      tekst.push(`<p>${esc(k.naam)} organiseert stand-upavonden op ${plural(zalen.length, "locatie", "locaties")}: ${opsomming(zalen.map((t) => `${zaalLink(t)} (${perZaal.get(t.id)})`))}. Tussen haakjes staat het aantal aankomende voorstellingen. Op deze pagina staan ze allemaal bij elkaar, op datum.</p>`);
      tekst.push(`<p>${titels.length ? `Op het programma staan ${opsomming(titels.slice(0, 5).map(([x, n]) => `${esc(x)} (${n})`))}.` : ""}${engels ? ` ${plural(engels, "avond is", "avonden zijn")} in het Engels: die staan ook bij <a href="${genrePad("engelstalig")}">Engelstalige comedy</a>.` : ""}${openMic ? ` Bij een open mic kan iedereen zich aanmelden om op te treden.` : ""}${artiesten.length ? ` Comedians op het programma zijn onder meer ${opsomming(artiesten)}.` : " De line-up wisselt per avond."}</p>`);
    }
    tekst.push(`<p>${k.website ? `Meer over de club lees je op <a href="${esc(metUtm(k.website))}" rel="noopener">de website van ${esc(k.naam)}</a>. ` : ""}Bekijk ook <a href="/comedy-clubs/">alle comedyclubs</a> of de <a href="${genrePad("stand-up")}">agenda bij stand-up comedy</a>.</p>`);
    const vragen = [];
    if (zalen.length) vragen.push([`Waar treedt ${k.naam} op?`, `In ${opsomming(zalen.map((t) => `${zaalLink(t)}${t.naam.toLowerCase().includes(t.plaats.toLowerCase()) ? "" : ` (${esc(t.naam)})`}`))}. Elke locatie heeft een eigen pagina met het adres en de voorstellingen daar.`]);
    if (list.length) vragen.push([`Wanneer is de volgende voorstelling van ${k.naam}?`, `De eerstvolgende is op ${fmt.dayMonth(list[0].datum)} in ${zaalLink(T.get(list[0].theater))}. In totaal staan er ${plural(list.length, "voorstelling", "voorstellingen")} in de agenda.`]);
    if (engels) vragen.push([`Heeft ${k.naam} ook comedy in het Engels?`, `Ja, ${plural(engels, "voorstelling", "voorstellingen")}. Zoek hierboven op "English" om ze te zien.`]);
    vragen.push(["Hoe koop ik kaarten?", `Klik bij een voorstelling op <em>Tickets</em>: die knop opent de pagina van ${esc(k.naam)}, waar je kaarten kunt bestellen. Cabaretiers.com verkoopt zelf geen kaarten.${uitverkocht ? ` ${plural(uitverkocht, "voorstelling is", "voorstellingen zijn")} al uitverkocht.` : ""}`]);
    vragen.push(["Staan uitverkochte avonden er ook bij?", `Niet altijd: ${esc(k.naam)} haalt uitverkochte avonden van de lijst met shows, en die lijst lezen we elke nacht. Kijk voor de zekerheid op de website van de club.`]);
    const body = `<div class="detail-hero zaal-kop festival-pagina-kop" style="${ink(k.kleur || "oranje")}">
      <!--kruimelpad-->
      <div class="wrap">
        <div>
        <h1>${esc(k.naam)}</h1>
        ${feiten ? `<ul class="zaal-feiten">${feiten}</ul>` : ""}
        <p class="zaal-aantal">${list.length ? `Comedyclub met ${plural(list.length, "aankomende voorstelling", "aankomende voorstellingen")} op ${plural(zalen.length, "locatie", "locaties")}.` : "Op dit moment staan er geen voorstellingen in de agenda."}</p>
        ${zaalKnoppen}
        </div>
      </div></div>
      <div class="wrap detail-body zaal-lijst">
        ${list.length ? `<h2 class="sub-head speellijst-kop">Programma ${jaren}</h2>` : ""}
        ${list.length > 12 ? filters(list, { maand: true, icoon: true, voorbeeld: "Zoek een voorstelling, comedian of plaats", afstand: steden.length > 1 }) : ""}
        <div id="gigs">${monthGroups(list)}</div>
        ${list.length > 12 ? leegBlok : ""}
        <section class="seo-tekst prose" aria-labelledby="over-titel">
          <h2 id="over-titel">Over ${esc(k.naam)}</h2>
          ${tekst.join("\n          ")}
        </section>
        ${faqHtml(vragen, `Veelgestelde vragen over ${k.naam}`)}
      </div>`;
    const pad = ketenPad(k);
    const desc = list.length
      ? zinnen(`${k.naam}: ${plural(list.length, "comedyavond", "comedyavonden")} in ${opsomming(steden)}.`, "Bekijk het hele programma van alle locaties en koop kaarten.")
      : `${k.naam}, comedyclub met stand-up op meer locaties.`;
    return layout({ title: `${k.naam} ${jaren}: programma en tickets`.replace("  ", " "), description: desc, path: pad, section: "comedyclubs", body,
      schema: {
        type: "CollectionPage",
        kruimels: [["Comedy Clubs", "/comedy-clubs/"], [k.naam, pad]],
        hoofd: { "@id": URL(pad + "#club") },
        extra: [{
          "@type": "EventSeries", "@id": URL(pad + "#club"), name: k.naam, url: URL(pad), description: desc,
          ...(k.website ? { sameAs: k.website } : {}),
          location: zalen.map((t) => ({ "@id": zaalLd(t.id)["@id"] })), eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
          ...(list.length ? { startDate: isoWithOffset(list[0].datum, list[0].tijd), endDate: isoWithOffset(list.at(-1).datum, list.at(-1).tijd), subEvent: list.slice(0, 100).map((g) => ({ "@id": eventId(g) })) } : {}),
        }, faqLd(vragen, pad), ...eventsLd(list)],
      } });
  }

  // Tekst en vragen onder /theaters/, uit de cijfers van de agenda (werkt zich elke nacht bij).
  function theatersOverzicht() {
    const zalen = zalenMetData.map((t) => ({ t, n: db.gigsForTheater(t.id).length })).sort((a, b) => b.n - a.n || a.t.naam.localeCompare(b.t.naam, "nl"));
    const metAantal = ({ t, n }) => `${theaterLink(t.id)} (${n})`;
    // "Capitole Gent", maar "Arenberg in Antwerpen"
    const metPlaats = (t) => `${theaterLink(t.id)}${t.naam.includes(t.plaats) ? "" : ` in ${esc(t.plaats)}`}`;
    const nl = zalen.filter((x) => x.t.land === "NL"), be = zalen.filter((x) => x.t.land === "BE");
    const clubs = zalen.filter((x) => x.t.soort === "comedyclub");
    const steden = telPer(zalenMetData, (t) => t.plaats);
    const tekst = [];
    tekst.push(`<p>Cabaretiers.com volgt het programma van ${zalen.length} theaters, comedyclubs en podia: ${nl.length} in Nederland${be.length ? ` en ${be.length} in België` : ""}. Samen hebben ze ${tellers.speeldata.toLocaleString("nl-NL")} aankomende voorstellingen met cabaret, comedy en kleinkunst op de agenda.</p>`);
    tekst.push(`<p>De meeste voorstellingen staan in ${opsomming(zalen.slice(0, 5).map(metAantal))}. Naast de grote schouwburgen speelt veel comedy zich af in kleinere zalen en comedyclubs${clubs.length ? `, zoals ${opsomming(clubs.slice(0, 4).map(({ t }) => theaterLink(t.id)))}` : ""}. Daar staan vaak try-outs en nieuw talent op het podium.</p>`);
    tekst.push(`<p>Zoek hierboven op de naam van een theater of een plaats, of kies een stad: ${opsomming(steden.slice(0, 6).map(([p, n]) => `${plaatsLink(p)} (${plural(n, "zaal", "zalen")})`))}. Per theater zie je alle voorstellingen op datum, met een knop naar de kaartverkoop van de zaal zelf.</p>`);
    const vragen = [];
    vragen.push(["Welke theaters hebben de meeste cabaret en comedy?", `${opsomming(zalen.slice(0, 5).map(metAantal))}. Tussen haakjes staat het aantal aankomende voorstellingen.`]);
    vragen.push(["In welke stad zijn de meeste zalen met cabaret?", `${opsomming(steden.slice(0, 3).map(([p, n]) => `${plaatsLink(p)} (${plural(n, "zaal", "zalen")})`))}. Op de pagina van een plaats staan alle voorstellingen in die stad bij elkaar.`]);
    if (clubs.length) vragen.push(["Welke comedyclubs staan in de agenda?", clubs.length <= 6
      ? `${opsomming(clubs.map(({ t }) => metPlaats(t)))}. Daarnaast staat er veel comedy in gewone theaters en cultuurcentra.`
      : `${clubs.length} comedyclubs, onder meer ${opsomming(clubs.slice(0, 6).map(({ t }) => metPlaats(t)))}.`]);
    if (be.length) vragen.push(["Staan er ook Belgische zalen in?", `Ja, ${be.length}. De meeste voorstellingen in België zijn in ${opsomming(be.slice(0, 5).map(({ t, n }) => `${metPlaats(t)} (${n})`))}.`]);
    vragen.push(["Hoe koop ik kaarten?", "Kaarten koop je bij het theater zelf. Klik bij een voorstelling op <em>Tickets</em>: die knop opent de pagina van de zaal waar je kaarten kunt bestellen. Cabaretiers.com verkoopt zelf geen kaarten."]);
    vragen.push(["Hoe actueel is dit overzicht?", "De agenda wordt elke nacht bijgewerkt vanaf de websites van de theaters en de speellijsten van de artiesten. Voorstellingen die voorbij zijn, verdwijnen vanzelf."]);
    vragen.push(["Mijn theater staat er niet bij. Hoe kom ik in de agenda?", `Stuur een mail naar <a href="mailto:${SITE.email}">${SITE.email}</a> met de naam van de zaal en de pagina met het programma. Een theater verschijnt hier zodra er cabaret of comedy op het programma staat.`]);
    return { tekst, vragen };
  }

  // Tekst en veelgestelde vragen onder /agenda/, met de cijfers van de build.
  function agendaOverzicht() {
    const genres = telPer(up, (g) => V.get(g.voorstelling).genre);
    const genreTekst = (n) => opsomming(genres.slice(0, n).map(([g, k]) => `${GENRES[g].toLowerCase()} (${k.toLocaleString("nl-NL")})`));
    const artiesten = telPer(up.flatMap((g) => V.get(g.voorstelling).artiesten), (id) => id).slice(0, 5).map(([id, n]) => `${artiestLink(A.get(id))} (${n})`);
    const steden = telPer(up, (g) => T.get(g.theater).plaats).slice(0, 6);
    const perMaand = telPer(up, (g) => g.datum.slice(0, 7));
    const soort = (s) => up.filter((g) => g.soort === s).length;
    const be = up.filter((g) => T.get(g.theater).land === "BE").length;
    const uitverkocht = up.filter((g) => g.status === "uitverkocht").length;
    const maandLink = (m) => `<a href="/agenda/${maandId(m)}/">${maandNaam(m)}</a>`;
    const tekst = [];
    tekst.push(`<p>Op Cabaretiers.com vind je alle aankomende cabaret- en theatervoorstellingen met humor in Nederland en België op één plek: ${tellers.speeldata.toLocaleString("nl-NL")} voorstellingen van ${tellers.artiesten} artiesten in ${tellers.zalen} theaters, comedyclubs en podia${be ? `, waarvan ${be.toLocaleString("nl-NL")} in België` : ""}. Van de grote zaal van de schouwburg tot een klein vlakkevloertheater en een avond stand-up in de comedyclub.</p>`);
    tekst.push(`<p>Het aanbod is breed: ${genreTekst(5)}. Bij komedie gaat het om komedies, blijspellen en kluchten; gewoon toneel en musicals staan niet in deze agenda. De artiesten die nu het vaakst spelen, zijn ${opsomming(artiesten)}.</p>`);
    tekst.push(`<p>Bovenaan begin je met de voorstellingen van deze week; met één knop zie je alle volgende. Zoek op artiest, voorstelling, plaats of theater, kies een genre of verberg uitverkochte voorstellingen. Liever per maand bladeren? Kies ${opsomming(maanden.slice(0, 3).map(maandLink))}, of kijk wat er <a href="/vanavond/">vanavond</a> en <a href="/dit-weekend/">dit weekend</a> te zien is. De meeste voorstellingen zijn in ${opsomming(steden.map(([p, n]) => `${plaatsLink(p)} (${n})`))}.</p>`);
    const vragen = [];
    vragen.push(["Welke cabaretvoorstellingen zijn er vanavond?", `Op <a href="/vanavond/">Vanavond</a> staan alle voorstellingen van vandaag en morgen, en op <a href="/dit-weekend/">Dit weekend</a> die van vrijdag tot en met zondag. In deze agenda staat bovenaan de lopende week.`]);
    vragen.push(["Wat is het verschil tussen cabaret, stand-up en komedie?", "Cabaret is een avondvullende voorstelling van een of meer artiesten, met grappen, verhalen en vaak liedjes, meestal rond een thema. Stand-up is comedy waarin een comedian los van een verhaallijn grappen vertelt, vaak met meerdere comedians op een avond. Komedie is toneel met humor: komedies, blijspellen en kluchten met een vaste rolverdeling."]);
    vragen.push(["Wat is een try-out?", `Een try-out is een voorstelling die nog in ontwikkeling is: de artiest speelt het nieuwe programma voor publiek voordat de première is. Kaarten zijn vaak goedkoper en je ziet een programma als een van de eersten. In de agenda staan nu ${soort("try-out")} try-outs${soort("première") ? ` en ${soort("première")} premières` : ""}; je herkent ze aan het label bij de voorstelling.`]);
    vragen.push(["Welke cabaretiers spelen het vaakst?", `${opsomming(artiesten)}. Tussen haakjes staat het aantal aankomende voorstellingen. Op <a href="/artiesten/">Artiesten</a> staan alle cabaretiers en comedians.`]);
    vragen.push(["In welke maand zijn de meeste voorstellingen?", `In ${maandLink(perMaand[0][0])}, met ${perMaand[0][1].toLocaleString("nl-NL")} voorstellingen. Het theaterseizoen loopt van september tot en met mei; in de zomer spelen artiesten minder, behalve op festivals.`]);
    vragen.push(["Hoe vind ik een voorstelling bij mij in de buurt?", `Typ de naam van je plaats of theater in het zoekveld, of kies een plaats op <a href="/plaatsen/">Plaatsen</a>. Daar staan alle voorstellingen in die stad bij elkaar.`]);
    if (uitverkocht) vragen.push(["Wat als een voorstelling uitverkocht is?", `Dan staat er een stempel <em>Uitverkocht</em> bij (nu bij ${uitverkocht.toLocaleString("nl-NL")} voorstellingen). Vink <em>Uitverkocht verbergen</em> aan om alleen voorstellingen te zien waarvoor nog kaarten zijn. Vaak speelt dezelfde voorstelling ook in een andere zaal in de buurt.`]);
    vragen.push(["Hoe koop ik kaarten?", "Kaarten koop je bij het theater zelf. Klik bij een voorstelling op <em>Tickets</em>: die knop opent de pagina van de zaal waar je kaarten kunt bestellen. Cabaretiers.com verkoopt zelf geen kaarten."]);
    vragen.push(["Hoe actueel is de agenda?", "De agenda wordt elke nacht bijgewerkt vanaf de websites van de theaters en de speellijsten van de artiesten. Voorstellingen die voorbij zijn, verdwijnen vanzelf. Kijk voor de zekerheid altijd even op de site van het theater."]);
    return { tekst, vragen };
  }

  // /comedy-clubs/: alle comedyclubs met hun aankomende voorstellingen, en uitleg met veelgestelde vragen.
  function comedyclubsPagina() {
    const clubs = comedyclubs();
    const ids = new Set(clubs.map(({ t }) => t.id));
    const list = up.filter((g) => ids.has(g.theater));
    const steden = telPer(clubs.map(({ t }) => t), (t) => t.plaats);
    const genres = telPer(list, (g) => V.get(g.voorstelling).genre);
    const artiesten = telPer(list.flatMap((g) => V.get(g.voorstelling).artiesten), (id) => id).slice(0, 5).map(([id]) => artiestLink(A.get(id)));
    const metPlaats = (t) => `${theaterLink(t.id)}${t.naam.includes(t.plaats) ? "" : ` in ${esc(t.plaats)}`}`;
    const be = clubs.filter(({ t }) => t.land === "BE");
    const tekst = [];
    tekst.push(`<p>Een comedyclub is een kleine zaal of een café waar comedians vlak voor het publiek staan, vaak met een drankje erbij. Op een avond spelen meestal meerdere comedians kort na elkaar, met een presentator (MC) die de avond aan elkaar praat. Cabaretiers.com volgt ${plural(clubs.length, "comedyclub", "comedyclubs")} met samen ${plural(list.length, "aankomende voorstelling", "aankomende voorstellingen")}.</p>`);
    if (clubs.length) tekst.push(`<p>De meeste avonden zijn in ${opsomming(clubs.slice(0, 4).map(({ t, n }) => `${metPlaats(t)} (${n})`))}. ${genres.length ? `Het aanbod bestaat vooral uit ${opsomming(genres.slice(0, 3).map(([g, n]) => `${GENRES[g].toLowerCase()} (${n})`))}.` : ""} In comedyclubs proberen comedians ook nieuw materiaal uit en staat nieuw talent naast bekende namen.${artiesten.length ? ` Op het programma staan onder meer ${opsomming(artiesten)}.` : ""}</p>`);
    tekst.push(`<p>Veel stand-up is ook te zien in gewone theaters: kijk daarvoor in de <a href="/agenda/?genre=stand-up">agenda bij stand-up</a> of zoek een zaal op <a href="/theaters/">Theaters</a>.</p>`);
    const vragen = [];
    vragen.push(["Wat is een comedyclub?", "Een zaal, café of kelder die vooral stand-upcomedy programmeert. Je zit dicht op het podium, en op een avond zie je vaak meerdere comedians, met een presentator die de avond aan elkaar praat. Een voorstelling in een comedyclub is meestal korter en losser dan een avondvullende cabaretvoorstelling in het theater."]);
    if (clubs.length) vragen.push(["Welke comedyclubs staan in de agenda?", `${opsomming(clubs.map(({ t }) => metPlaats(t)))}.`]);
    if (steden.length) vragen.push(["In welke stad zijn de meeste comedyclubs?", `${opsomming(steden.slice(0, 3).map(([p, n]) => `${plaatsLink(p)} (${plural(n, "club", "clubs")})`))}.`]);
    if (be.length) vragen.push(["Zijn er ook comedyclubs in België?", `Ja: ${opsomming(be.map(({ t }) => metPlaats(t)))}.`]);
    vragen.push(["Wat is het verschil tussen stand-up en cabaret?", "Bij stand-up vertelt een comedian grappen en verhalen, vaak zonder decor of vaste verhaallijn. Cabaret is meestal een avondvullende voorstelling rond een thema, vaak met liedjes. In comedyclubs staat vooral stand-up, in theaters vooral cabaret, maar veel artiesten doen allebei."]);
    vragen.push(["Hoe koop ik kaarten voor een comedyclub?", "Klik bij een voorstelling op <em>Tickets</em>: die knop opent de pagina van de club, waar je kaarten kunt bestellen. Cabaretiers.com verkoopt zelf geen kaarten. Comedyclubs zijn klein, dus populaire avonden zijn snel uitverkocht."]);
    vragen.push(["Mijn comedyclub staat er niet bij. Hoe kom ik in de agenda?", `Stuur een mail naar <a href="mailto:${SITE.email}">${SITE.email}</a> met de naam van de club en de pagina met het programma.`]);
    // Zoals /festivals/: per land een kop met gekleurde kaarten (de kleur volgt uit de zaal, buren nooit gelijk).
    const zonder = [...T.values()].filter((t) => t.soort === "comedyclub" && !ids.has(t.id)).sort((a, b) => a.naam.localeCompare(b.naam, "nl"));
    const kaarten = Object.keys(LANDEN).map((land) => {
      const hier = clubKaartItems(clubs.filter(({ t }) => t.land === land));
      return hier.length ? `<h2 class="sub-head festival-kop">${esc(LANDEN[land])}</h2>
      <div class="artists festival-kaarten">${kaartenRij(hier, clubKleur, clubOfKeten)}</div>` : "";
    }).join("\n      ");
    const body = `<section class="block wrap ruim-boven" aria-labelledby="t">
      <div class="block-head"><h1 id="t">Comedy Clubs</h1><p>Comedyclubs en comedycafés in Nederland en België, met hun stand-up en open mics.</p></div>
      ${kaarten || `<p class="empty">Op dit moment staan er geen voorstellingen in comedyclubs gepland.</p>`}
      ${zonder.length ? `<h2 class="sub-head">Nog geen speeldata bekend</h2>
      <ul class="sources">${zonder.map((t) => `<li>${t.website ? `<a href="${esc(metUtm(t.website))}" rel="noopener">${esc(t.naam)}</a>` : esc(t.naam)} <span>${esc(t.plaats)}</span></li>`).join("")}</ul>` : ""}
      <section class="seo-tekst prose" aria-labelledby="over-titel">
        <h2 id="over-titel">Stand-up en comedy in comedyclubs</h2>
        ${tekst.join("\n        ")}
      </section>
      ${faqHtml(vragen, "Veelgestelde vragen over comedyclubs")}
    </section>`;
    const desc = kort(`Alle comedyclubs in Nederland en België met hun programma: ${plural(list.length, "voorstelling", "voorstellingen")} in ${opsomming(clubs.slice(0, 3).map(({ t }) => t.naam))}${clubs.length > 3 ? " en meer" : ""}.`);
    return layout({ title: "Comedy Clubs: stand-up en comedy", description: desc, path: "/comedy-clubs/", section: "comedyclubs", body, schema: { type: "CollectionPage", kruimels: [["Comedy Clubs", "/comedy-clubs/"]], hoofd: lijstLd(clubs.map(({ t }) => [t.naam, `/theaters/${t.id}/`])), extra: [faqLd(vragen, "/comedy-clubs/")] } });
  }

  function theaterIndex() {
    const overzicht = theatersOverzicht();
    // Kop in het gekleurde vlak zoals /agenda/ en /in-de-buurt/ (andere kleur per bezoek, bolletjesraster), met het
    // kruimelpad, zoeken, sorteren en de letters erin; de stippellijn gaat over in de affichewand. Geen zijwaartse
    // rij meer (verzoek van de eigenaar, november 2026).
    const az = zalenAz(zalenMetData);
    const body = `${KOP_KLEUR}
    <div class="home-kop agenda-kop zalen-kop">
    <!--kruimelpad-->
    <section class="wrap" aria-labelledby="t">
      <div class="block-head"><h1 id="t">Theaters</h1><p>${tellers.zalen} zalen, comedyclubs en podia met aankomende voorstellingen in Nederland en België.</p></div>
      ${az.gereedschap}
    </section>
    </div>
    <section class="block wrap az-blok zalen-lijst" aria-label="Alle theaters">
      ${az.lijst}
      <section class="seo-tekst prose" aria-labelledby="over-titel">
        <h2 id="over-titel">Theaters met cabaret en comedy</h2>
        ${overzicht.tekst.join("\n        ")}
      </section>
      ${faqHtml(overzicht.vragen, "Veelgestelde vragen over theaters")}
    </section>`;
    return layout({ title: "Theaters en zalen met cabaret en comedy", description: kort(`${plural(zalenMetData.length, "theater", "theaters")}, comedyclubs en podia in Nederland en België met cabaret en comedy op het programma, per plaats, met hun aankomende voorstellingen.`), path: "/theaters/", section: "theaters", body, schema: { type: "CollectionPage", kruimels: [["Theaters", "/theaters/"]], hoofd: lijstLd([...zalenMetData].sort((x, y) => x.naam.localeCompare(y.naam, "nl")).map((t) => [t.naam, `/theaters/${t.id}/`])), extra: [faqLd(overzicht.vragen, "/theaters/")] } });
  }


  // Bio uit de eigen gegevens voor zalen zonder omschrijving op hun website (verzoek van de eigenaar, november 2026):
  // soort zaal en plaats en de genres die het vaakst op het programma staan, zonder aantallen of namen van artiesten
  // (die veranderen steeds; verzoek van de eigenaar november 2026).
  function eigenBio(t, list) {
    const soort = t.soort === "comedyclub" ? "een comedyclub" : t.soort === "café" ? "een café met cabaret en comedy"
      : t.soort === "cultuurcentrum" || /^(CC|GC|OC)\b|cultuurcentrum|gemeenschapscentrum/i.test(t.naam) ? "een cultuurcentrum"
      : /schouwburg/i.test(t.naam) ? "een schouwburg" : /comedy/i.test(t.naam) ? "een comedypodium" : /theat|tejater/i.test(t.naam) ? "een theater" : "een zaal";
    const zinnen = [`${esc(t.naam)} is ${soort} in ${esc(t.plaats)}${t.land === "BE" ? ", België" : ""}.`];
    const NAAM = { ...GENRE_TEKST, kindervoorstellingen: "kindervoorstellingen", "open-mic": "open mics" };
    const genres = telPer(list.flatMap((g) => genresVanV(V.get(g.voorstelling))), (x) => x).filter(([x]) => NAAM[x]).slice(0, 3);
    const tryouts = list.filter((g) => g.soort === "try-out").length;
    if (genres.length) zinnen.push(`Op het programma staat vooral ${opsomming(genres.map(([x]) => esc(NAAM[x])))}${tryouts ? `, en er zijn ook try-outs` : ""}.`);
    return zinnen.join(" ");
  }
  // Adres met Google Maps-kaart (meteen zichtbaar, verzoek van de eigenaar november 2026; uitgelegd op /privacy/) en
  // het adres (verzoek van de eigenaar november 2026: de knop Routebeschrijving is weer weg).
  // Voorstel (november 2026): naast het adres een kort rijtje Bereikbaarheid in het locatieblok: station, halte,
  // parkeren en rolstoel met een icoontje en de afstand (hemelsbreed, OpenStreetMap), en een link naar de uitleg onderaan.
  const BI = {
    trein: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3" width="14" height="13" rx="3"/><path d="M5 10h14M9 20l-2 2M15 20l2 2M8.5 13h.01M15.5 13h.01" stroke-linecap="round"/></svg>',
    tram: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="3"/><path d="M9 2h6M12 2v4M6 12h12M9 21l-1 1M15 21l1 1" stroke-linecap="round"/></svg>',
    bus: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="13" rx="3"/><path d="M4 11h16M8 17v3M16 17v3M8 14h.01M16 14h.01" stroke-linecap="round"/></svg>',
    p: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M10 17V8h3a2.5 2.5 0 0 1 0 5h-3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    m: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M8 17V8l4 5 4-5v9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    rolstoel: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="4.5" r="1.6"/><path d="M11 7.5v6h5l2 5M11 10h4M8 11.2a5 5 0 1 0 6.5 6.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };
  function bereikRijtje(t) {
    const b = THEATER_BUURT[t.id];
    if (!b) return "";
    const rij = (icoon, tekst, m) => `<li>${BI[icoon]}<span>${tekst}</span>${m ? `<span class="bereik-m">${meter(m).replace(" meter", " m")}</span>` : ""}</li>`;
    const rijen = [];
    if (b.trein) rijen.push(rij("trein", `Station ${esc(b.trein.naam)}`, b.trein.m));
    if (b.metro) rijen.push(rij("m", `Metro ${esc(b.metro.naam)}`, b.metro.m));
    if (b.tram) rijen.push(rij("tram", `Tram ${esc(b.tram.naam)}`, b.tram.m));
    if (b.bus && !(b.tram && b.tram.naam === b.bus.naam) && rijen.length < 3) rijen.push(rij("bus", `Bus ${esc(b.bus.naam)}`, b.bus.m));
    const p = b.parkeren?.find((x) => x.garage) || b.parkeren?.[0];
    if (p) rijen.push(rij("p", `${p.garage && !/garage|parking|q-park/i.test(p.naam) ? "Parkeergarage " : ""}${esc(p.naam)}`, p.m));
    // Alleen als de zaal rolstoeltoegankelijk is (verzoek van de eigenaar); anders staat het niet in het rijtje.
    if (b.rolstoel === "yes") rijen.push(rij("rolstoel", "Rolstoeltoegankelijk"));
    if (!rijen.length) return "";
    return `<div class="zaal-bereik">
            <h2>Bereikbaarheid</h2>
            <ul class="bereik-rij">${rijen.slice(0, 5).join("")}</ul>
          </div>`;
  }
  function adresBlok(t) {
    const a = adresVan(t);
    // Zonder adres maar met zalen: alleen het rijtje zalen in een eigen blok.
    if (!a) return THEATER_ZALEN[t.id]?.zalen?.length ? `<section class="zaal-locatie alleen-zalen" aria-label="Zalen"><div class="zaal-adres">${zalenRijtje(t)}</div></section>` : "";
    const zoek = encodeURIComponent(`${t.naam}, ${a.straat}, ${a.postcode ? a.postcode + " " : ""}${a.plaats}, ${LANDEN[t.land]}`);
    return `<section class="zaal-locatie" aria-labelledby="locatie-titel">
          <iframe class="zaal-kaart" src="https://www.google.com/maps?q=${zoek}&amp;hl=nl&amp;z=15&amp;output=embed" title="Kaart van ${esc(t.naam)} in ${esc(a.plaats)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
          <div class="zaal-adres">
            <h2 id="locatie-titel">Adres</h2>
            <p>${esc(t.naam)}<br>${esc(a.straat)}<br>${a.postcode ? `${esc(a.postcode)} ` : ""}${esc(a.plaats)}${t.land === "BE" ? ", België" : ""}</p>
            ${zalenRijtje(t)}
          </div>
          ${bereikRijtje(t)}
        </section>`;
  }
  // "Eerder te zien" op een theaterpagina zonder aankomende voorstellingen: de laatste avonden uit het archief.
  function eerderZaalBlok(t, eerder) {
    const rijen = eerder.slice(0, 15).map((g) => {
      const v = V.get(g.voorstelling);
      const titel = echteTitel(g.voorstelling);
      const wie = v.artiesten.filter((x) => A.has(x)).map((x) => (db.gigsForArtist(x).length || db.eerderVoorArtist(x).length) && !festivalVan.has(x) ? `<a href="${artiestPad(x)}">${esc(A.get(x).naam)}</a>` : esc(A.get(x).naam));
      return `<li>${esc(fmt.long(g.datum))}: ${wie.length ? opsomming(wie) : ""}${titel ? `${wie.length ? " met " : ""}<em>${showLink(g.voorstelling, esc(titel))}</em>` : ""}</li>`;
    }).join("");
    return `<section class="seo-tekst prose eerder" aria-labelledby="eerder-titel">
          <h2 id="eerder-titel">Eerder te zien in ${esc(t.naam)}</h2>
          <p>Op dit moment staan er geen voorstellingen van ${esc(t.naam)} in de agenda. Zodra er nieuwe voorstellingen zijn, staan ze hier. Dit waren de laatste voorstellingen in onze agenda:</p>
          <ul>${rijen}</ul>
          <p>Bekijk ook ${plaatsSet.has(t.plaats) ? `<a href="${plaatsPad(t.plaats)}">wat er nu speelt in ${esc(t.plaats)}</a>` : `<a href="/plaatsen/">alle plaatsen</a>`} of <a href="/agenda/">de hele agenda</a>.</p>
        </section>`;
  }

  function theaterPage(t) {
    const list = db.gigsForTheater(t.id);
    // Zonder aankomende voorstellingen blijft de pagina bestaan (verzoek van de eigenaar 18 december 2026), met de
    // voorstellingen die eerder in de agenda stonden.
    const eerder = list.length ? [] : db.eerderVoorTheater(t.id);
    // Kop in de eigen kleur van de zaal (dezelfde als het kaartje op de homepage, `zaalKleur`), met het kruimelpad,
    // de naam, de feiten als knopjes en de foto; zoeken en filters onder de stippellijn, met "Zoek een artiest of
    // voorstelling" (plaats en zaal staan al vast) (verzoek van de eigenaar, november 2026).
    const feiten = [
      `<li><a href="${plaatsSet.has(t.plaats) ? plaatsPad(t.plaats) : "/plaatsen/"}">${ICON.pin}${esc(t.plaats)}, ${LANDEN[t.land]}</a></li>`,
      t.website ? `<li><a href="${esc(metUtm(t.website))}" rel="noopener">Website${ICON.extern}<span class="visually-hidden"> van ${esc(t.naam)}</span></a></li>` : "",
      t.keten && db.ketens.has(t.keten) ? `<li><a href="${ketenPad(db.ketens.get(t.keten))}">Alle locaties<span class="visually-hidden"> van ${esc(db.ketens.get(t.keten).naam)}</span></a></li>` : "",
    ].join("");
    // Sociale media van de zaal (data/theater-socials.json, scripts/theatersocials.mjs), als ronde icoonknopjes onder
    // plaats en website (verzoek van de eigenaar, november 2026).
    const so = THEATER_SOCIALS[t.id];
    const socials = so && !so.fout ? SITE.social.filter((x) => so[x.naam.toLowerCase()]).map((x) => `<li><a href="${esc(so[x.naam.toLowerCase()])}" rel="noopener" aria-label="${esc(t.naam)} op ${x.naam}" title="${x.naam}">${x.icoon}</a></li>`).join("") : "";
    const body = `<div class="detail-hero zaal-kop" style="${ink(zaalKleur(t))}">
      <!--kruimelpad-->
      <div class="wrap${t.foto ? " hero-met-foto" : ""}">
        <div>
        <h1>${esc(t.naam)}</h1>
        ${t.voorheen ? `<p>Voorheen ${esc(t.voorheen.naam)}.</p>` : ""}
        <ul class="zaal-feiten">${feiten}</ul>
        ${socials ? `<ul class="zaal-socials">${socials}</ul>` : ""}
        <p class="zaal-aantal">${list.length ? `${plural(list.length, "aankomende voorstelling", "aankomende voorstellingen")}` : "Op dit moment staan er geen voorstellingen gepland."}</p>
        ${THEATER_BIOS[t.id] ? `<p class="zaal-bio">${esc(THEATER_BIOS[t.id].tekst)} <span class="zaal-bio-bron">(omschrijving van de <a href="${esc(metUtm(THEATER_BIOS[t.id].bron))}" rel="noopener">website van de zaal</a>)</span></p>` : list.length ? `<p class="zaal-bio">${eigenBio(t, list)}</p>` : eerder.length ? `<p class="zaal-bio">${eigenBio(t, eerder).split(". ")[0].replace(/\.?$/, ".")}</p>` : ""}
        </div>
        ${t.foto ? kopFoto(t, "theater-foto") : ""}
      </div></div>
      <div class="wrap detail-body zaal-lijst">
        ${adresBlok(t)}
        ${list.length ? `<h2 class="sub-head speellijst-kop">Programma ${[...new Set([list[0].datum.slice(0, 4), list.at(-1).datum.slice(0, 4)])].join("-")}</h2>` : ""}
        ${list.length > 12 ? filters(list, { maand: true, icoon: true, voorbeeld: "Zoek een artiest of voorstelling" }) : ""}
        <div id="gigs">${monthGroups(list, { showVenue: false })}</div>
        ${list.length > 12 ? leegBlok : ""}
        ${theaterTekst(t, list)}
        ${eerder.length ? eerderZaalBlok(t, eerder) : ""}
        ${list.length ? faqHtml(theaterVragen(t, list), `Veelgestelde vragen over ${t.naam}`) : ""}
        ${t.foto ? fotoCredit(t.foto) : ""}
      </div>`;
    const desc = list.length
      ? zinnen(`Wat speelt er in ${t.naam}${t.naam.includes(t.plaats) ? "" : ` in ${t.plaats}`}? ${plural(list.length, "voorstelling", "voorstellingen")} cabaret en comedy in seizoen ${SEIZOEN}.`, (() => { const n = [...new Set(list.flatMap((g) => V.get(g.voorstelling).artiesten))].slice(0, 3).map((x) => A.get(x).naam); return n.length ? `Met onder meer ${opsomming(n)}.` : ""; })(), "Met links naar de kaartverkoop.")
      : zinnen(`${t.naam}${t.naam.includes(t.plaats) ? "" : ` in ${t.plaats}`}: op dit moment staan er geen voorstellingen in de agenda.`, (() => { const n = [...new Set(eerder.flatMap((g) => V.get(g.voorstelling).artiesten))].filter((x) => A.has(x) && !A.get(x).geenArtiest).slice(0, 3).map((x) => A.get(x).naam); return n.length ? `Eerder te zien met onder meer ${opsomming(n)}.` : ""; })(), "Zodra er nieuwe voorstellingen zijn, staan ze hier.");
    const beschrijving = t.voorheen && list.length ? zinnen(`Wat speelt er in ${t.naam} (voorheen ${t.voorheen.naam}) in ${t.plaats}? ${plural(list.length, "voorstelling", "voorstellingen")} comedy en cabaret in seizoen ${SEIZOEN}.`, "Met links naar de kaartverkoop.") : desc;
    // Titel: "<zaal> <plaats> programma 2026-2027", met de genres als het past.
    const zaalTitel = `${t.naam}${t.naam.includes(t.plaats) ? "" : ` ${t.plaats}`} programma${list.length ? ` ${SEIZOEN}` : " en voorstellingen"}`;
    return layout({ title: list.length && `${zaalTitel}: cabaret en comedy`.length <= 62 ? `${zaalTitel}: cabaret en comedy` : zaalTitel, description: beschrijving, path: `/theaters/${t.id}/`, section: "theaters", body, schema: { foto: t.foto ? t : null, kruimels: [["Theaters", "/theaters/"], [t.naam, `/theaters/${t.id}/`]], hoofd: { "@id": zaalLd(t.id)["@id"] }, extra: [zaalVolledigLd(t, THEATER_BIOS[t.id]?.tekst || (list.length ? eigenBio(t, list).replace(/<[^>]+>/g, "").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&") : "")), ...eventsLd(list), ...(list.length ? [faqLd(theaterVragen(t, list), `/theaters/${t.id}/`)] : [])] } });
  }

  // Verwijderverzoek en disclaimer, op /over/ en /privacy/ (verzoek van de eigenaar 14 december 2026).
  const VERWIJDEREN = `<h2 class="sub-head" id="verwijderen">Verwijderen op verzoek</h2>
      <p>Staat er een foto, tekst of ander materiaal van jou op Cabaretiers.com zonder dat je daar toestemming voor gaf, of wil je om een andere reden dat iets weggaat? Mail naar <a href="mailto:${SITE.email}?subject=Verwijderverzoek">${SITE.email}</a> met de link naar de pagina en om welk beeld of welke tekst het gaat. We halen het zo snel mogelijk weg, meestal binnen twee werkdagen, en reageren altijd op je mail. Dat geldt ook voor theaters en artiesten die niet (meer) in de agenda willen staan.</p>`;
  const DISCLAIMER = `<h2 class="sub-head" id="disclaimer">Disclaimer</h2>
      <p>De agenda komt van de websites van theaters, comedyclubs, artiesten en impresariaten, en van wat zij ons mailen. We doen ons best om alles juist en volledig te houden, maar speeldata, tijden en beschikbaarheid kunnen veranderen of fout zijn overgenomen. Kijk voor je kaarten koopt altijd bij het theater of de kaartverkoop: hun informatie gaat voor. Cabaretiers.com verkoopt zelf geen kaarten en is niet aansprakelijk voor fouten in de agenda of voor schade die daardoor ontstaat. Op de websites waar we naar linken, hebben wij geen invloed.</p>
      <p>Foto's, teksten en persquotes gebruiken we met toestemming van de maker of de afzender, of onder een vrije licentie met naamsvermelding. De beelden op <a href="/streamen/">Cabaret streamen</a> komen van de pagina van de voorstelling bij de streamingdienst; de rechten blijven bij de makers en op verzoek halen we een beeld weg. Namen van artiesten en theaters staan hier om hun voorstellingen te vinden; dat betekent niet dat zij met Cabaretiers.com samenwerken of de site steunen. Zie je een fout? Mail naar <a href="mailto:${SITE.email}">${SITE.email}</a>.</p>`;

  function privacy() {
    const body = `<section class="block wrap" aria-labelledby="t">
      <div class="block-head"><h1 id="t">Privacy en cookies</h1></div>
      <div class="prose">
        <p>Cabaretiers.com is een agenda: je hoeft geen account te maken en we vragen je geen gegevens. Wat we wel doen, staat hieronder.</p>
        <h2 id="analytics">Bezoekersstatistieken (Google Analytics)</h2>
        <p>Alleen als je in de cookiemelding op <em>Akkoord</em> klikt, meten we met Google Analytics hoe de site wordt gebruikt: welke pagina's je bekijkt, via welke site of zoekterm je binnenkomt, het soort apparaat en browser, en ongeveer in welk land of welke plaats je bent. We tellen ook wat je in de zoekvelden op de site intypt, zodat we zien waar bezoekers naar zoeken. We tellen ook op welke knop <em>Tickets</em> of <em>Meer info</em> je klikt (bij welk theater, welke artiest en welke voorstelling), zodat we theaters en artiesten kunnen laten zien hoeveel bezoekers we naar hun kaartverkoop sturen. Google Analytics zet daarvoor cookies (<code>_ga</code>). Klik je op <em>Liever niet</em>, dan laden we Google Analytics niet en worden er geen cookies gezet.</p>
        <p>Google bewaart de gegevens maximaal 14 maanden. Google kan gegevens verwerken in de Verenigde Staten, onder het EU-VS-gegevensprivacykader.</p>
        <h2 id="microsoft-clarity">Opnames en heatmaps (Microsoft Clarity)</h2>
        <p>Klik je op <em>Akkoord</em>, dan gebruiken we ook Microsoft Clarity. Dat neemt op hoe je de site gebruikt: welke pagina's je bekijkt, waar je klikt en hoe je scrolt en je muis beweegt, met het soort apparaat en browser en ongeveer waar je bent. We kunnen zo'n bezoek terugkijken en zien op een kaart van de pagina waar veel wordt geklikt, zodat we merken wat niet goed werkt. Wat je in een zoekveld typt, maakt Clarity onleesbaar; een zoekopdracht kan nog wel te zien zijn in het adres of de tekst van een pagina.</p>
        <p>Clarity zet daarvoor cookies: <code>_clck</code> en <code>_clsk</code> op onze site, en cookies van Microsoft zelf, zoals <code>CLID</code> en <code>MUID</code>. We geven geen toestemming om ze voor advertenties te gebruiken. Een opname blijft meestal 30 dagen bewaard, andere gegevens maximaal 13 maanden. Microsoft verwerkt de gegevens ook zelf, en kan dat in de Verenigde Staten doen; daarvoor geldt de <a href="https://privacy.microsoft.com/nl-nl/privacystatement" rel="noopener">privacyverklaring van Microsoft</a>. Klik je op <em>Liever niet</em>, dan laden we Clarity niet.</p>
        <p><button type="button" class="knop-secundair" data-cookies-wijzig hidden>Cookiekeuze wijzigen</button></p>
        <h2 id="bol">Advertenties van bol</h2>
        <p>Op sommige artiest- en voorstellingspagina's staat een advertentie voor een boek of ander product bij bol. Dat is een gewone link: we laden niets van bol op onze pagina's en zetten er geen cookies voor. Klik je erop, dan ga je naar bol.com; bol ziet dan dat je via Cabaretiers.com komt, en koop je iets, dan krijgen wij een kleine vergoeding. Wat bol op zijn eigen site doet, staat in de privacyverklaring van bol. Heb je op <em>Akkoord</em> geklikt, dan tellen we met Google Analytics ook hoe vaak er op zo'n kaartje wordt geklikt.</p>
        <h2 id="opslag">Wat er in je browser blijft staan</h2>
        <p>Je keuze in de cookiemelding bewaren we in je eigen browser (<code>cabaretiers-cookies</code>), zodat we het niet elke keer opnieuw vragen, net als je keuze voor een lichte of donkere weergave met de knop Nachtmodus/Dagmodus onderaan elke pagina (<code>cabaretiers-weergave</code>). Dat gaat niet naar ons of naar anderen.</p>
        <h2 id="locatie">Voorstellingen in de buurt</h2>
        <p>Gebruik je <a href="/in-de-buurt/">Voorstellingen in de buurt</a> en geef je toestemming voor je locatie, dan rekent je eigen browser de afstand tot de theaters uit. Je locatie gaat niet naar ons of naar anderen en wordt niet bewaard. Wel onthoudt je eigen browser de plaats of postcode en de afstand van je laatste zoekopdracht (<code>cabaretiers-buurt</code>), of dat je vanaf je locatie zocht, zodat je de volgende keer meteen de voorstellingen in de buurt ziet. Heb je je browser al eerder toestemming gegeven voor je locatie, dan zoekt de pagina meteen vanaf je locatie, zonder het opnieuw te vragen; die toestemming trek je in via de instellingen van je browser.</p>
        <h2 id="video">Video's</h2>
        <p>Op sommige artiestpagina's staan video's van YouTube. Die laden pas als je erop klikt; dan maakt je browser verbinding met YouTube (in de privacyvriendelijke modus zonder cookies vooraf) en gelden de privacyregels van Google.</p>
        <p>Op <a href="/streamen/">Cabaret streamen</a>, bij de shows om te streamen op artiestpagina's en bij de <a href="/agenda/oudejaarsconference/">oudejaarsconferences</a> om terug te kijken laadt je browser de beelden bij de voorstellingen op YouTube rechtstreeks van YouTube, zodra ze in beeld komen. YouTube ziet dan je IP-adres, maar niet welke pagina je bekijkt. De video zelf laadt pas als je erop klikt, ook in de privacyvriendelijke modus.</p>
        <h2 id="podcasts">Podcasts</h2>
        <p>Op <a href="/podcasts/">Podcasts</a> staat een speler met alle podcasts, en op sommige artiestpagina's staat een podcast van de artiest. Een aflevering laadt pas als je op afspelen klikt; dan haalt je browser het geluidsbestand op bij de dienst waar de podcast staat, en gelden de privacyregels van die dienst. Via de knoppen Apple Podcasts, Spotify of Website ga je naar die sites zelf. De namen van de podcasts en de nieuwste afleveringen halen we op uit de openbare podcastfeeds; wij geven daarbij geen gegevens over jou door.</p>
        <h2 id="kaarten">Kaarten van Google Maps</h2>
        <p>Op de pagina's van theaters staat een kaart van Google Maps met het adres van de zaal. Die kaart laadt meteen als je de pagina opent. Je browser maakt dan verbinding met Google, en Google kan daarbij gegevens verwerken, zoals je IP-adres, en cookies zetten of lezen, ook als je in de cookiemelding <em>Liever niet</em> kiest. Daarvoor gelden de <a href="https://policies.google.com/privacy?hl=nl" rel="noopener">privacyregels van Google</a>; Google kan gegevens verwerken in de Verenigde Staten, onder het EU-VS-gegevensprivacykader. Wij krijgen van Google geen gegevens over jou door die kaart.</p>
        <h2 id="links">Links naar theaters en sociale media</h2>
        <p>Via <em>Tickets</em> ga je naar de site van het theater of de artiest, en via de iconen onderaan naar onze pagina's op Instagram, Facebook, YouTube en TikTok. Daar gelden hun eigen privacyregels. Aan de link naar het theater voegen we een label toe (<code>utm_source=cabaretiers.com</code>), zodat het theater in zijn eigen statistieken ziet dat je via Cabaretiers.com komt. Daarmee geven wij geen gegevens over jou door.</p>
        <h2 id="mail">Mail</h2>
        <p>Mail je ons, dan gebruiken we je adres alleen om je te antwoorden.</p>
        <h2 id="rechten">Vragen</h2>
        <p>Vragen over privacy, of wil je weten welke gegevens we van je hebben? Mail naar <a href="mailto:${SITE.email}">${SITE.email}</a>. Ben je het niet eens met hoe we met je gegevens omgaan, dan kun je een klacht indienen bij de <a href="https://www.autoriteitpersoonsgegevens.nl/" rel="noopener">Autoriteit Persoonsgegevens</a>.</p>
        ${VERWIJDEREN}
        ${DISCLAIMER}
      </div>
    </section>`;
    return layout({ title: "Privacy en cookies", description: "Hoe Cabaretiers.com omgaat met bezoekersstatistieken, cookies en je gegevens.", path: "/privacy/", body, schema: { kruimels: [["Privacy en cookies", "/privacy/"]] } });
  }

  function about() {
    // Optie D (verzoek van de eigenaar, december 2026, ontwerpen op de tak voorstel-over-pagina): het kleurvlak met de
    // cijfers zoals op de homepage, de drie stappen als witte blokken met rand en harde schaduw, een aanmeldkaartje, en de lijst met bronnen uitklapbaar per plaats (het waren honderden zalen onder elkaar).
    const bronnen = zalenMetData.filter((t) => t.website).sort((a, b) => a.plaats.localeCompare(b.plaats, "nl") || a.naam.localeCompare(b.naam, "nl"));
    const perPlaats = new Map();
    for (const t of bronnen) { if (!perPlaats.has(t.plaats)) perPlaats.set(t.plaats, []); perPlaats.get(t.plaats).push(t); }
    const n = (x) => x.toLocaleString("nl-NL");
    const STAPPEN = [
      ["Speellijsten ophalen", "Elke nacht lezen we de agenda's van theaters, comedyclubs en artiesten uit, en volgen we hun regels voor bezoek door programma's."],
      ["Samenvoegen en controleren", "Dezelfde artiest of voorstelling bij verschillende zalen wordt herkend. Verschillen worden gemarkeerd."],
      ["Publiceren", "Nieuwe data staan de volgende ochtend in de agenda, met een link naar de bron."],
    ];
    const body = `${KOP_KLEUR}<div class="home-kop agenda-kop ov-kop"><!--kruimelpad--><section class="wrap" aria-labelledby="t">
      <div class="ov-kop-grid"><div class="block-head"><h1 id="t">Over cabaretiers.com</h1>
        <p class="intro">Alle cabaret en comedy van Nederland en België, op één plek. Van de grootste zaal tot het kleinste podium, van de eerste try-out tot de laatste voorstelling van een tournee.</p></div>
      <dl class="home-cijfers" aria-label="De agenda in cijfers"><div><dt>voorstellingen</dt><dd>${n(tellers.speeldata)}</dd></div><div><dt>artiesten</dt><dd>${tellers.artiesten}</dd></div><div><dt>theaters</dt><dd>${tellers.zalen}</dd></div></dl></div>
    </section></div>
    <section class="block wrap ov-a">
      <div class="prose"><p class="ov-lead">Theaters, comedyclubs en artiesten hebben elk hun eigen agenda. Wij zetten ze naast elkaar, zodat je niet hoeft te zoeken: je ziet meteen wie er wanneer en waar speelt. Van theatercabaret tot stand-up in comedyclubs, festivals, open mics, komisch toneel en kindervoorstellingen.</p></div>
      <h2 class="sub-head" id="hoe">Hoe werkt de agenda</h2>
      <ol class="ov-kaarten">${STAPPEN.map(([k, t], i) => `<li><span class="ov-nr" aria-hidden="true">${i + 1}</span><b>${k}</b><span>${t}</span></li>`).join("")}</ol>
      <div class="ov-ticket" id="aanmelden"><div><h2>Zelf voorstellingen aanmelden</h2><p>Speel je zelf, of programmeer je een zaal of comedyclub? Mail je speellijst of de link naar je agenda naar <a href="mailto:${SITE.email}">${SITE.email}</a>, dan nemen we je voorstellingen op. Persfoto's en voorstellingsteksten zijn ook welkom.</p></div></div>
      <div class="ov-contactblok" id="samenwerken">
      <h2 class="sub-head" id="contact">Contact</h2>
      <div class="ov-contact"><img src="/fotos/over/contact.png" width="160" height="160" alt="Foto van de maker van Cabaretiers.com" loading="lazy"><p>Vragen, een verbeterpunt gezien in de agenda, of een tip voor een zaal of artiest die nog ontbreekt? Mail naar <a href="mailto:${SITE.email}">${SITE.email}</a>.</p></div>
      <div class="prose ov-samen"><h3>Samenwerken</h3><p>Werk je bij een theater, comedyclub, festival of impresariaat, of heb je een product dat past bij liefhebbers van cabaret en comedy? Denk aan het delen van persmateriaal, een uitgelichte voorstelling, een gezamenlijke actie of een advertentie die past bij de site. Mail je idee naar <a href="mailto:${SITE.email}">${SITE.email}</a>, dan denken we graag mee.</p></div>
      </div>
      <div class="prose"><h2 class="sub-head" id="bronnen">Waar de gegevens vandaan komen</h2><p>Elke voorstelling linkt naar de bron: de site van het theater, de comedyclub of de artiest.</p></div>
      <details class="ov-bronnen"><summary><span>Bekijk alle ${n(bronnen.length)} zalen in ${n(perPlaats.size)} plaatsen</span></summary>
        <dl class="ov-plaatsen">${[...perPlaats].map(([p, ts]) => `<div><dt>${esc(p)}</dt>${ts.map((t) => `<dd><a href="${esc(metUtm(t.website))}" rel="noopener">${esc(t.naam)}</a></dd>`).join("")}</div>`).join("")}</dl></details>
      <div class="prose">${DISCLAIMER}</div>
    </section>`;
    return layout({ title: "Over Cabaretiers.com", description: "Cabaretiers.com brengt alle voorstellingen van cabaretiers en comedians in Nederland en België samen op één plek, om meer mensen naar het theater te krijgen.", path: "/over/", section: "over", body, schema: { type: "AboutPage", kruimels: [["Over Cabaretiers.com", "/over/"]], over: { "@id": ORG_ID } } });
  }


  // 404 (live sinds 22 december 2026, verzoek van de eigenaar, ontwerp op de tak voorstel-404-pagina): het gele kopvlak met een
  // toegangskaartje "Rij 4, stoel 04", de zoekbalk, en "Bedoelde je misschien": agenda.js haalt de woorden uit het
  // kapotte adres en zoekt ze in de namen van alle pagina's (/paginas.js, gemaakt door build.mjs). Daaronder de
  // snelkoppelingen en de boekenplank. De server toont deze pagina bij elk onbekend adres, dus alle links zijn absoluut.
  function notFound() {
    const body = `
<div class="home-kop agenda-kop fout-kop">
  <section class="wrap fout-intro" aria-labelledby="fout-titel">
    <div class="fout-grid">
      <div>
        <p class="fout-kicker">Foutmelding 404</p>
        <h1 id="fout-titel">Stilte in de zaal…</h1>
        <p class="intro">Deze pagina bestaat niet (meer). Misschien is de voorstelling al geweest, of is de link veranderd. Geen nood: de show gaat gewoon door.</p>
        ${zoekFormulier("fout-q")}
        <div class="fout-tips" data-fout hidden><h2>Bedoelde je misschien</h2><ul></ul></div>
      </div>
      <div class="fout-kaartje" aria-hidden="true">
        <span class="fk-boven">Toegangsbewijs</span>
        <span class="fk-nr">404</span>
        <span class="fk-regel"><b>Rij</b> 4 <b>Stoel</b> 04</span>
        <span class="fk-scheur"></span>
        <span class="fk-regel"><b>Zaal</b> niet gevonden</span>
        <span class="fk-regel"><b>Status</b> doek gevallen</span>
      </div>
    </div>
  </section>
</div>
<section class="block wrap fout-verder" aria-labelledby="fout-verder">
  <div class="block-head kleine-kop"><h2 id="fout-verder">Of kijk hier verder</h2></div>
  ${snelkoppelingen()}
  <p class="fout-links"><a href="/agenda/">Hele agenda</a> · <a href="/artiesten/">Alle artiesten</a> · <a href="/theaters/">Theaters</a> · <a href="/plaatsen/">Plaatsen</a> · <a href="/">Home</a></p>
</section>
${lachendLezen("fout")}`;
    return layout({ title: "Pagina niet gevonden", path: "/404.html", section: null, body, noindex: true });
  }

  // Controlepagina voor de beheerder (/controle/): hoe het ophalen ging en wat er nieuw is.
  // Niet in het menu, niet in de sitemap en niet in zoekmachines.
  function controlePagina({ rapport, log, alleenSpeellijst }) {
    const vandaag = db.today;
    const dagen = (d) => Math.round((new Date(vandaag) - new Date(d)) / 864e5);
    const datumTekst = (d) => (d ? fmt.full(d) : "onbekend");
    const bronnen = new Map((rapport.bronnen || []).map((b) => [b.bron, b]));
    const regels = Object.entries(log || {}).map(([id, l]) => ({ id, ...l, samen: bronnen.get(id) }));
    const waarschuwingen = [];
    if (rapport.datum && dagen(rapport.datum) > 1) waarschuwingen.push(`Er is sinds ${datumTekst(rapport.datum)} niet meer samengevoegd. Draait de nachtelijke run nog? Kijk bij Actions op GitHub.`);
    for (const r of regels) {
      if (!r.gelukt) waarschuwingen.push(`<strong>${esc(r.naam)}</strong> is mislukt op ${datumTekst(r.datum)}: ${esc(r.fout || "onbekende fout")}. De vorige vondsten blijven staan.`);
      else if (dagen(r.datum) > 2) waarschuwingen.push(`<strong>${esc(r.naam)}</strong> is sinds ${datumTekst(r.datum)} niet opgehaald.`);
      else if (r.aantal === 0) waarschuwingen.push(`<strong>${esc(r.naam)}</strong> leverde geen enkele speeldatum op. Is de website veranderd?`);
      else if (r.samen && r.samen.vorige >= 10 && r.samen.speeldata + (r.samen.dubbel || 0) < r.samen.vorige / 2) waarschuwingen.push(`<strong>${esc(r.naam)}</strong> leverde ${r.samen.speeldata} speeldata, de vorige keer ${r.samen.vorige}. Is de website veranderd?`);
    }
    if (rapport.controleren) waarschuwingen.push(`${plural(rapport.controleren, "geval staat", "gevallen staan")} in data/te-controleren.json.`);

    const g = rapport.geschiedenis || [], gisteren = g.length > 1 ? g[g.length - 2] : null;
    const verschil = (k) => { if (!gisteren) return ""; const d = rapport.totaal[k] - gisteren[k]; return d ? ` <span class="verschil">(${d > 0 ? "+" : ""}${d})</span>` : ""; };
    const tegel = (k, label) => `<div><strong>${rapport.totaal?.[k] ?? "–"}</strong>${verschil(k)}<span>${label}</span></div>`;
    const theaterLink = (id, naam) => (zaalHeeftPagina(id) ? `<a href="/theaters/${id}/">${esc(naam)}</a>` : esc(naam));
    const artiestLink = (id, naam) => (db.gigsForArtist(id).length ? `<a href="${artiestPad(id)}">${esc(naam)}</a>` : esc(naam));
    const site = (w) => (w ? `<a href="${esc(w)}" rel="noopener nofollow">${esc(w.replace(/^https?:\/\/(www\.)?/, ""))}</a>` : `<span class="mis">geen</span>`);
    const nieuw = rapport.nieuw || {};
    const volgorde = (r) => (!r.gelukt ? 0 : r.aantal === 0 ? 1 : 2);
    const body = `<section class="block wrap controle" aria-labelledby="t">
      <div class="block-head"><h1 id="t">Controle</h1><p>Hoe het ophalen ging en wat er nieuw is. Laatst samengevoegd: ${datumTekst(rapport.datum)}. Deze pagina staat niet in het menu en niet in zoekmachines. Bezoekcijfers staan op het <a href="/dashboard/">dashboard</a>.</p></div>
      ${waarschuwingen.length ? `<div class="let-op"><h2>Let op</h2><ul>${waarschuwingen.map((w) => `<li>${w}</li>`).join("")}</ul></div>` : `<p class="alles-goed">Alles in orde: alle bronnen zijn gelukt.</p>`}
      <div class="tegels">${tegel("komend", "komende speeldata")}${tegel("artiesten", "artiesten")}${tegel("zalen", "zalen")}${tegel("plaatsen", "plaatsen")}${tegel("voorstellingen", "voorstellingen")}</div>

      <h2 class="sub-head">Nieuw op ${datumTekst(rapport.datum)}</h2>
      <div class="nieuw-kolommen">
        <div><h3>Artiesten (${(nieuw.artiesten || []).length})</h3>${(nieuw.artiesten || []).length ? `<ul>${nieuw.artiesten.map((a) => `<li>${artiestLink(a.id, a.naam)}</li>`).join("")}</ul>` : "<p>Geen.</p>"}</div>
        <div><h3>Zalen (${(nieuw.zalen || []).length})</h3>${(nieuw.zalen || []).length ? `<ul>${nieuw.zalen.map((t) => `<li>${theaterLink(t.id, t.naam)}, ${esc(t.plaats)}${t.land === "BE" ? " (België)" : ""}</li>`).join("")}</ul>` : "<p>Geen.</p>"}</div>
        <div><h3>Voorstellingen (${(nieuw.voorstellingen || []).length})</h3>${(nieuw.voorstellingen || []).length ? `<ul>${nieuw.voorstellingen.map((v) => `<li>${esc(v.titel)} <span class="mis">${esc(v.artiesten.map((a) => A.get(a)?.naam).filter(Boolean).join(", "))}</span></li>`).join("")}</ul>` : "<p>Geen.</p>"}</div>
      </div>

      <h2 class="sub-head">Bronnen</h2>
      <div class="tabel"><table>
        <thead><tr><th>Bron</th><th>Status</th><th>Opgehaald</th><th>Speeldata</th><th>Vorige keer</th><th>Duur</th></tr></thead>
        <tbody>${regels.sort((a, b) => volgorde(a) - volgorde(b) || a.naam.localeCompare(b.naam, "nl")).map((r) => `<tr class="${!r.gelukt ? "fout" : r.aantal === 0 ? "waarschuwing" : ""}">
          <td>${esc(r.naam)}</td><td>${r.gelukt ? "gelukt" : "mislukt"}</td><td>${r.datum ? fmt.dayMonth(r.datum) : "–"}</td>
          <td>${r.samen ? r.samen.speeldata + (r.samen.dubbel ? ` <span class="mis">+${r.samen.dubbel} al bekend</span>` : "") : r.aantal ?? "–"}</td><td>${r.samen?.vorige ?? "–"}</td><td>${r.seconden != null ? `${Math.round(r.seconden / 60) ? `${Math.round(r.seconden / 60)} min` : `${r.seconden} s`}` : "–"}</td>
        </tr>`).join("")}</tbody>
      </table></div>

      <h2 class="sub-head">Zalen die alleen uit speellijsten komen (${alleenSpeellijst.length})</h2>
      <p>Deze zalen kent de agenda alleen van de speellijsten van artiesten. Loop ze af en toe na op dubbelen, een verkeerde plaats of een verkeerd land, en zet het recht in <code>data/zaal-aliassen.json</code> (zie README).</p>
      <div class="tabel"><table>
        <thead><tr><th>Plaats</th><th>Zaal</th><th>Land</th><th>Website</th><th>Komend</th></tr></thead>
        <tbody>${alleenSpeellijst.map((t) => `<tr><td>${esc(t.plaats)}</td><td>${theaterLink(t.id, t.naam)}<br><code>${esc(t.id)}</code></td><td>${t.land}</td><td>${site(t.website)}</td><td>${db.gigsForTheater(t.id).length}</td></tr>`).join("")}</tbody>
      </table></div>

      <h2 class="sub-head">Verloop</h2>
      <div class="tabel"><table>
        <thead><tr><th>Datum</th><th>Komende speeldata</th><th>Artiesten</th><th>Zalen</th><th>Plaatsen</th></tr></thead>
        <tbody>${[...g].reverse().slice(0, 30).map((x) => `<tr><td>${fmt.dayMonth(x.datum)}</td><td>${x.komend}</td><td>${x.artiesten}</td><td>${x.zalen}</td><td>${x.plaatsen}</td></tr>`).join("")}</tbody>
      </table></div>
    </section>`;
    return layout({ title: "Controle", description: "Controle van de agenda.", path: "/controle/", body, noindex: true });
  }

  // Bezoekerscijfers voor de beheerder (/dashboard/ en per maand /dashboard/<maand-jaar>/): cijfers uit Google
  // Analytics (data/ga-dashboard.json, geschreven door `npm run ga -- dashboard`). Net als /controle/ niet in menu,
  // sitemap of zoekmachines. `data` is het hele bestand, `periodeId` de gekozen periode ("" = laatste 28 dagen).
  // Kaart van Nederland en België met een stip per plaats, zo groot als het aantal bezoekers (Google Analytics,
  // dimensies country/region/city). Coördinaten uit data/plaatsen-geo.json (GeoNames), provincies uit src/kaart.mjs
  // (Natural Earth); beide maakt scripts/kaart.mjs. Gewone SVG met een tooltip per stip: werkt zonder JavaScript.
  let plaatsenGeo;
  const laadGeo = () => {
    if (!plaatsenGeo) {
      const p = JSON.parse(readFileSync(new globalThis.URL("../data/plaatsen-geo.json", import.meta.url), "utf8")).plaatsen;
      const perLand = new Map(); // land|naam -> eerste treffer, als de provincie niet klopt of ontbreekt
      for (const [k, v] of Object.entries(p)) { const [land, , naam] = k.split("|"); if (!perLand.has(`${land}|${naam}`)) perLand.set(`${land}|${naam}`, v); }
      plaatsenGeo = { p, perLand };
    }
    return plaatsenGeo;
  };
  // Coördinaten van een plaats uit de agenda (voor /in-de-buurt/): de naam zoals in GeoNames (zonder accenten, met of
  // zonder streepjes), anders een verwijzing uit data/plaats-coordinaten.json. Onbekend: null.
  let plaatsAlias;
  const geoCache = new Map();
  function geoPlaats(plaats, land) {
    const sleutel = `${land}|${plaats}`;
    if (geoCache.has(sleutel)) return geoCache.get(sleutel);
    const { p, perLand } = laadGeo();
    plaatsAlias ??= JSON.parse(readFileSync(new globalThis.URL("../data/plaats-coordinaten.json", import.meta.url), "utf8")).aliassen;
    const n = String(plaats).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
    const c = (plaatsAlias[sleutel] && p[plaatsAlias[sleutel]]) || perLand.get(`${land}|${n}`) || perLand.get(`${land}|${n.replace(/-/g, " ")}`) || perLand.get(`${land}|${n.replace(/ /g, "-")}`) || null;
    geoCache.set(sleutel, c);
    return c;
  }
  const GA_REGIO = {
    Netherlands: { land: "NL", regio: { Drenthe: "01", Friesland: "02", Gelderland: "03", Groningen: "04", Limburg: "05", "North Brabant": "06", "North Holland": "07", Utrecht: "09", Zeeland: "10", "South Holland": "11", Overijssel: "15", Flevoland: "16" } },
    Belgium: { land: "BE", regio: { Brussels: "BRU", Flanders: "VLG", Wallonia: "WAL" } },
  };
  function bezoekersKaart(steden, getal) {
    laadGeo();
    const zoek = (r) => {
      const g = GA_REGIO[r.country];
      if (!g || !r.city || r.city === "(not set)") return null;
      const naam = r.city.toLowerCase();
      return plaatsenGeo.p[`${g.land}|${g.regio[r.region]}|${naam}`] || plaatsenGeo.perLand.get(`${g.land}|${naam}`) || null;
    };
    const totaal = { NL: 0, BE: 0, elders: 0, onbekend: 0 };
    const punten = new Map();
    for (const r of steden) {
      const land = GA_REGIO[r.country]?.land;
      const n = Number(r.activeUsers || 0);
      if (!land) { totaal[r.country === "(not set)" ? "onbekend" : "elders"] += n; continue; }
      totaal[land] += n;
      const c = zoek(r);
      if (!c) { totaal.onbekend += n; continue; }
      if (r.region === "Wallonia") continue; // telt mee bij België, maar Wallonië staat niet op de kaart
      const k = `${land}|${r.city}`;
      const oud = punten.get(k) || { naam: r.city, land, c, bezoekers: 0, bezoeken: 0 };
      oud.bezoekers += n; oud.bezoeken += Number(r.sessions || 0);
      punten.set(k, oud);
    }
    // Plaatsnamen zoals Google ze in het Engels geeft, in het Nederlands.
    const NL_NAAM = { "The Hague": "Den Haag", Antwerp: "Antwerpen", Ghent: "Gent", Brussels: "Brussel", Bruges: "Brugge", Liege: "Luik", Louvain: "Leuven", Ostend: "Oostende", Mechelen: "Mechelen", Namur: "Namen", Mons: "Bergen", Courtrai: "Kortrijk", Hasselt: "Hasselt", Tournai: "Doornik" };
    const lijst = [...punten.values()].sort((a, b) => b.bezoekers - a.bezoekers);
    if (!lijst.length) return `<p class="mis">Nog geen plaatsen bekend.</p>`;
    const max = lijst[0].bezoekers;
    const straal = (n) => Math.max(4, 46 * Math.sqrt(n / max));
    // Dezelfde kaart van Nederland en Vlaanderen als op /plaatsen/, zonder Wallonië (verzoek van de eigenaar, november 2026).
    const { provs, vx, vb, xy, viewBox } = vlaanderenKaart();
    const naamVan = (p) => NL_NAAM[p.naam] || p.naam;
    const stippen = [...lijst].reverse().map((p) => {
      const [x, y] = xy(p.c);
      return `<circle class="ga-stip" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${straal(p.bezoekers).toFixed(1)}"><title>${esc(naamVan(p))}: ${getal(p.bezoekers)} bezoekers, ${getal(p.bezoeken)} bezoeken</title></circle>`;
    }).join("");
    // Namen bij de grootste plaatsen: rechts van de stip, anders links, en niet over een andere naam of een grotere stip.
    const grote = lijst.slice(0, 30).map((p) => { const [x, y] = xy(p.c); return { x, y, r: straal(p.bezoekers), p }; });
    const bezet = [];
    const raakt = (v, eigen) => bezet.some((o) => v.x0 < o.x1 && v.x1 > o.x0 && v.y0 < o.y1 && v.y1 > o.y0)
      || grote.some((g) => g.p !== eigen && g.p.bezoekers > eigen.bezoekers && g.r > 8 && (Math.max(v.x0, Math.min(g.x, v.x1)) - g.x) ** 2 + (Math.max(v.y0, Math.min(g.y, v.y1)) - g.y) ** 2 < g.r ** 2);
    const labels = [];
    for (const { x, y, r, p } of grote.slice(0, 14)) {
      const tekst = `${naamVan(p)} ${getal(p.bezoekers)}`;
      const b = 13 * tekst.length + 10, h = 30;
      const keuzes = [
        { x0: x + r + 6, x1: x + r + 6 + b, kant: "start" },
        { x0: x - r - 6 - b, x1: x - r - 6, kant: "end" },
      ].map((v) => ({ ...v, y0: y - h / 2, y1: y + h / 2 })).filter((v) => v.x0 > vx && v.x1 < vx + vb);
      const vak = keuzes.find((v) => !raakt(v, p));
      if (!vak) continue;
      bezet.push(vak);
      labels.push(`<text x="${(vak.kant === "start" ? vak.x0 + 4 : vak.x1 - 4).toFixed(1)}" y="${(y + 9).toFixed(1)}" text-anchor="${vak.kant}">${esc(naamVan(p))} <tspan>${getal(p.bezoekers)}</tspan></text>`);
    }
    const svg = `<svg class="ga-landkaart" viewBox="${viewBox}" role="img" aria-label="Kaart van Nederland en Vlaanderen met de bezoekers per plaats">
      <g class="ga-provincies">${provs.map((p) => `<path class="ga-${p.land.toLowerCase()}" d="${p.d}"><title>${esc(p.naam)}</title></path>`).join("")}${MEREN.map((m) => `<path class="ga-meer" d="${m.d}"/>`).join("")}</g>
      <g>${stippen}</g><g class="ga-labels" aria-hidden="true">${labels.join("")}</g></svg>`;
    const deel = (n) => `${getal(n)} (${Math.round((100 * n) / (totaal.NL + totaal.BE + totaal.elders + totaal.onbekend || 1))}%)`;
    return `<p class="ga-noot">Bezoekers per plaats, volgens Google Analytics. Hoe groter de stip, hoe meer bezoekers. De plaats komt uit het internetadres en is soms die van de internetaanbieder. Ga met de muis op een stip staan voor de cijfers. Bezoekers uit Wallonië tellen mee bij België, maar staan niet op de kaart.</p>
      ${svg}
      <ul class="ga-landen"><li><strong>Nederland</strong> ${deel(totaal.NL)}</li><li><strong>België</strong> ${deel(totaal.BE)}</li><li><strong>Elders</strong> ${deel(totaal.elders)}</li><li><strong>Plaats onbekend</strong> ${deel(totaal.onbekend)}</li></ul>`;
  }

  const dashboardPad = (id) => (id ? `/dashboard/${id}/` : "/dashboard/");
  function dashboardPagina(data, periodeId = "") {
    const getal = (n) => Number(n || 0).toLocaleString("nl-NL");
    const perioden = data?.perioden || [];
    const ga = perioden.find((p) => p.id === periodeId);
    const pad = dashboardPad(periodeId);
    // Keuzelijst van perioden: een uitklapmenu met gewone links, werkt ook zonder JavaScript.
    const keuze = perioden.length ? `<details class="ga-keuze">
        <summary>${esc(ga?.naam || "Kies een periode")}</summary>
        <ul>${perioden.map((p) => `<li><a href="${dashboardPad(p.id)}"${p.id === periodeId ? ' aria-current="page"' : ""}>${esc(p.naam)}</a></li>`).join("")}</ul>
      </details>` : "";
    const kop = `<div class="block-head"><h1 id="t">Bezoekerscijfers</h1>${keuze}</div>`;
    if (!ga?.overzicht?.length) {
      const body = `<section class="block wrap dashboard" aria-labelledby="t">${kop}
        <p class="let-op">${perioden.length ? "Nog geen cijfers voor deze periode." : `Nog geen cijfers. Zet het geheim <code>GA_SERVICE_ACCOUNT_B64</code> bij GitHub (Settings &gt; Secrets and variables &gt; Actions); de volgende run haalt ze dan op.`}</p></section>`;
      return layout({ title: "Bezoekerscijfers", description: "Bezoekcijfers van de agenda.", path: pad, body, noindex: true });
    }
    const dagen = ga.overzicht;
    const som = (rijen, k) => rijen.reduce((s, r) => s + Number(r[k] || 0), 0);
    const bezoeken = som(dagen, "sessions"), weergaven = som(dagen, "screenPageViews");
    // Het echte totaal; cijfers van vóór 31 december 2026 in de cache hebben alleen de 100 grootste rijen.
    const klikken = ga.ticketsTotaal ?? som(ga.tickets || [], "eventCount");
    const dagNaam = (iso) => `${fmt.weekday(iso)} ${fmt.dayMonth(iso)}`;

    // Bezoeken (staven) en paginaweergaven (lijn) per dag, gewone HTML met een SVG-lijn: werkt zonder JavaScript.
    // Elk heeft een eigen schaal en een eigen strook, zodat ze elkaar niet raken (de getallen staan erbij):
    // de staven in de onderste helft, de lijn in de strook daarboven (55% tot 92% van de hoogte).
    const n = dagen.length;
    const maxBezoek = Math.max(...dagen.map((d) => d.sessions), 1);
    const maxWeergave = Math.max(...dagen.map((d) => d.screenPageViews), 1);
    const hBalk = (d) => (46 * d.sessions) / maxBezoek;
    const hLijn = (d) => 55 + (37 * d.screenPageViews) / maxWeergave;
    const xMidden = (i) => ((i + 0.5) * 100) / n;
    const punten = dagen.map((d, i) => `${(i + 0.5).toFixed(2)},${(100 - hLijn(d)).toFixed(2)}`).join(" ");
    const perDag = `<div class="ga-legenda"><span class="ga-leg-balk"></span>Bezoeken <span class="ga-leg-lijn"></span>Paginaweergaven</div>
      <div class="ga-combi"><div class="ga-combi-binnen">
        <div class="ga-plot" role="img" aria-label="Bezoeken en paginaweergaven per dag">
          ${dagen.map((d, i) => `<div class="ga-kolom" title="${esc(dagNaam(d.date))}: ${getal(d.sessions)} bezoeken, ${getal(d.screenPageViews)} paginaweergaven, ${getal(d.activeUsers)} bezoekers"><span class="ga-balk${i === n - 1 || d.sessions === maxBezoek ? " ga-hoog" : ""}" style="height:${hBalk(d).toFixed(1)}%"><span>${getal(d.sessions)}</span></span></div>`).join("")}
          <svg class="ga-lijn" viewBox="0 0 ${n} 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${punten}" fill="none" vector-effect="non-scaling-stroke"/></svg>
          ${dagen.map((d, i) => `<span class="ga-punt" style="left:${xMidden(i).toFixed(2)}%;bottom:${hLijn(d).toFixed(2)}%"></span><span class="ga-punt-getal${i % 2 && i < n - 1 ? " ga-onder" : ""}${i === n - 1 || d.screenPageViews === maxWeergave ? " ga-hoog" : ""}" style="left:${xMidden(i).toFixed(2)}%;bottom:${hLijn(d).toFixed(2)}%">${getal(d.screenPageViews)}</span>`).join("")}
        </div>
        <div class="ga-assen">${dagen.map((d, i) => `<span${i % 7 ? "" : ' class="ga-week"'}><span class="ga-wd">${esc(fmt.weekdayShort(d.date))}<br></span>${esc(fmt.day(d.date))}<span class="ga-maand"> ${esc(fmt.monthShort(d.date))}</span></span>`).join("")}</div>
      </div></div>`;

    // Tabel met een balkje bij de weergaven; rijen: { naam (HTML), sub (tekst), weergaven, bezoekers? }.
    const tabel = (kop, rijen, metBezoekers, getalKop = "Weergaven", leeg = "Nog geen weergaven.") => {
      const max = Math.max(...rijen.map((r) => r.weergaven), 1);
      return `<div class="tabel ga-tabel"><table><thead><tr><th>${kop}</th><th class="ga-num">${getalKop}</th>${metBezoekers ? `<th class="ga-num ga-smal-weg">Bezoekers</th>` : ""}</tr></thead><tbody>${rijen.map((r) => `<tr><td class="ga-pad">${r.naam}${r.sub ? ` <span class="mis">${esc(r.sub)}</span>` : ""}</td>
        <td class="ga-num"><span class="ga-celbalk" style="width:${((3.5 * r.weergaven) / max).toFixed(2)}rem"></span>${getal(r.weergaven)}</td>${metBezoekers ? `<td class="ga-num ga-smal-weg">${getal(r.bezoekers)}</td>` : ""}</tr>`).join("") || `<tr><td colspan="3" class="mis">${leeg}</td></tr>`}</tbody></table></div>`;
    };
    const paginas = tabel("Pagina", (ga.paginas || []).map((p) => ({ naam: `<a href="${esc(p.pagePath)}">${esc(p.pagePath)}</a>`, weergaven: p.screenPageViews, bezoekers: p.activeUsers })), true);
    // Weergaven per id opgeteld: /artiesten/<id>/ telt ook de voorstellingspagina's eronder mee, /theaters-in-<plaats>/ (en het oude /plaatsen/<plaats>/) ook vanavond en dit weekend.
    const perId = (rijen) => {
      const m = new Map();
      for (const r of rijen || []) {
        const id = r.pagePath.split("/")[2];
        if (id) m.set(id, (m.get(id) || 0) + r.screenPageViews);
      }
      return [...m].sort((x, y) => y[1] - x[1]).slice(0, 50);
    };
    const link = (pad, naam, bestaat) => (bestaat ? `<a href="${esc(pad)}">${esc(naam)}</a>` : esc(naam));
    const theaters = tabel("Theater", perId(ga.theaters).map(([id, w]) => {
      const th = T.get(id);
      return { naam: link(`/theaters/${id}/`, th?.naam || id, th && zaalHeeftPagina(id)), sub: th?.plaats, weergaven: w };
    }));
    const artiesten = tabel("Artiest", perId(ga.artiesten).map(([id, w]) => {
      const a = A.get(id);
      return { naam: link(artiestPad(id), a?.naam || id, a && db.gigsForArtist(id).length), weergaven: w };
    }));
    const kaart = bezoekersKaart(ga.steden || [], getal);
    // Wat bezoekers in een zoekveld typten (GA: view_search_results met searchTerm), hoofdletters en spaties gelijkgetrokken;
    // de meest gebruikte schrijfwijze blijft staan. Verzoek van de eigenaar 18 december 2026.
    const zoekTop = (() => {
      const m = new Map();
      for (const r of ga.zoekopdrachten || []) {
        const term = String(r.searchTerm || "").replace(/\s+/g, " ").trim();
        if (!term || term === "(not set)") continue;
        const k = term.toLowerCase();
        const x = m.get(k) || { keer: 0, bezoekers: 0, vormen: new Map() };
        x.keer += r.eventCount; x.bezoekers += r.totalUsers || 0;
        x.vormen.set(term, (x.vormen.get(term) || 0) + r.eventCount);
        m.set(k, x);
      }
      return [...m.values()].sort((a, b) => b.keer - a.keer).slice(0, 20)
        .map((x) => ({ term: [...x.vormen].sort((a, b) => b[1] - a[1])[0][0], keer: x.keer, bezoekers: x.bezoekers }));
    })();
    const zoekopdrachten = tabel("Zoekopdracht", zoekTop.map((z) => ({ naam: `<a href="/agenda/?q=${encodeURIComponent(z.term)}">${esc(z.term)}</a>`, weergaven: z.keer, bezoekers: z.bezoekers })), true, "Keer gezocht", "Nog geen zoekopdrachten.");

    const body = `<section class="block wrap dashboard" aria-labelledby="t">
      ${kop}

      <div class="ga-boven">
      <div class="ga-tegels">
        <div class="ga-tegel" style="--bg:var(--riso-orange)"><h2>Bezoeken</h2><strong>${getal(bezoeken)}</strong><p>Sessies op de site, alle dagen samen.</p></div>
        <div class="ga-tegel" style="--bg:var(--riso-yellow)"><h2>Paginaweergaven</h2><strong>${getal(weergaven)}</strong><p>Gemiddeld ${(bezoeken ? weergaven / bezoeken : 0).toLocaleString("nl-NL", { maximumFractionDigits: 1 })} pagina's per bezoek.</p></div>
        <div class="ga-tegel" style="--bg:var(--riso-lime)"><h2>Tickets-klikken</h2><strong>${getal(klikken)}</strong><p>Keer doorgeklikt naar een theater om kaartjes te kopen.</p></div>
      </div>

      <section class="ga-kaart ga-dagen"><h2 class="sub-head">Bezoeken en paginaweergaven per dag</h2>
      ${perDag}</section>
      </div>

      <div class="ga-twee">
        <section class="ga-kaart ga-naast-kaart"><h2 class="sub-head">Meest bekeken pagina's</h2><p class="ga-noot">De 50 pagina's met de meeste weergaven.</p>${paginas}</section>
        <section class="ga-kaart"><h2 class="sub-head">Waar komen de bezoekers vandaan?</h2>${kaart}</section>
      </div>

      <div class="ga-twee">
        <section class="ga-kaart"><h2 class="sub-head">Meest bekeken artiesten</h2><p class="ga-noot">Artiestpagina en voorstellingspagina's samen.</p>${artiesten}</section>
        <section class="ga-kaart"><h2 class="sub-head">Meest bekeken theaters</h2><p class="ga-noot">Weergaven van de theaterpagina's.</p>${theaters}</section>
      </div>

      <div class="ga-twee ga-half">
        <section class="ga-kaart"><h2 class="sub-head">Meest gezocht op de site</h2><p class="ga-noot">De 20 zoekopdrachten die bezoekers het vaakst intypten, in alle zoekvelden van de site samen: de zoekbalk op de homepage en bovenaan, de agenda, artiesten, theaters, plaatsen en in de buurt. Hoofdletters tellen niet mee.</p>${zoekopdrachten}</section>
      </div>
    </section>`;
    return layout({ title: `Bezoekerscijfers ${ga.naam.toLowerCase()}`, description: "Bezoekcijfers van de agenda.", path: pad, body, noindex: true });
  }

  // Partnerpagina's (verzoek van de eigenaar 23 december 2026): per theater of producent uit data/partners.json een
  // pagina met wat Cabaretiers.com voor hen doet, om te sturen bij een voorstel tot samenwerking. Zoals /dashboard/:
  // noindex, niet in menu, sitemap of robots; het adres heeft een token (verborgen, niet geheim: de repository is openbaar).
  // Cijfers uit ga.partners (scripts/ga.mjs partnerCijfers): Tickets-klikken (alleen van bezoekers die cookies accepteren,
  // dus minimaal), weergaven, Search Console en bezoekers per provincie; de agenda zelf uit db.
  const partnerPad = (p) => `/partners/${p.id}-${p.token}/`;
  const PROVINCIE_NL = { "North Holland": "Noord-Holland", "South Holland": "Zuid-Holland", "North Brabant": "Noord-Brabant", Utrecht: "Utrecht", Gelderland: "Gelderland", Flevoland: "Flevoland", Overijssel: "Overijssel", Groningen: "Groningen", Limburg: "Limburg", Drenthe: "Drenthe", Friesland: "Friesland", Zeeland: "Zeeland" };
  const PAGINA_SOORT = { artiesten: "artiest- en voorstellingspagina’s", agenda: "de agenda en genrepagina’s", theaters: "theaterpagina’s", plaatsen: "plaatspagina’s", home: "de homepage", vanavond: "Vanavond", "dit-weekend": "Dit weekend", "in-de-buurt": "In de buurt", festivals: "festivalpagina’s", "comedy-clubs": "comedyclubpagina’s", nieuws: "nieuws", "alle-cabaretiers": "Alle cabaretiers" };
  function partnerPagina(p) {
    const P = ga?.partners;
    const n = (x) => Math.round(Number(x || 0)).toLocaleString("nl-NL");
    const zalen = p.theaters.map((id) => T.get(id)).filter(Boolean);
    const namen = new Set([...zalen.map((z) => z.naam), ...(p.gaNamen || [])]);
    const paden = zalen.flatMap((z) => [z.id, ...(z.oudeIds || [])]).map((id) => `/theaters/${id}/`);
    const periode = P ? `${fmt.full(P.van)} tot en met ${fmt.full(P.tot)}` : "";
    const regio = PROVINCIE_NL[p.regio] || p.regio;
    const som = (rijen, k = "eventCount") => (rijen || []).reduce((s, r) => s + Number(r[k] || 0), 0);
    const tk = (P?.tickets || []).filter((r) => namen.has(r.theater));
    const kliks = som(tk), kliksKort = som((P?.ticketsKort || []).filter((r) => namen.has(r.theater)));
    const perTheater = new Map();
    for (const r of P?.tickets || []) perTheater.set(r.theater, (perTheater.get(r.theater) || 0) + r.eventCount);
    const rang = [...perTheater].sort((a, b) => b[1] - a[1]).map(([k]) => k);
    const kliksTotaal = som(P?.tickets);
    const weergaven = som((P?.theaterPaginas || []).filter((r) => paden.some((x) => r.pagePath.startsWith(x))), "screenPageViews");
    const gscPag = (P?.gscPaginas || []).filter((r) => paden.some((x) => r.pagina.startsWith(x)));
    const vertoningen = som(gscPag, "vertoningen");
    const termen = (P?.gscTermen?.[p.id] || []).filter((t) => t.vertoningen >= 2);
    const termVert = som(termen, "vertoningen");
    const inRegio = som((P?.steden || []).filter((r) => r.region === p.regio), "activeUsers");
    const inStad = som((P?.steden || []).filter((r) => (p.steden || [p.plaats]).includes(r.city)), "activeUsers");
    const gigs = zalen.flatMap((z) => db.gigsForTheater(z.id)).sort((a, b) => a.datum.localeCompare(b.datum));
    const vIds = [...new Set(gigs.map((g) => g.voorstelling))];
    const artiestIds = [...new Set(vIds.flatMap((v) => V.get(v).artiesten))].filter((a) => !isFestival(a));
    const artiestViews = (id) => som((P?.artiestPaginas || []).filter((r) => r.pagePath.startsWith(`/artiesten/${id}/`)), "screenPageViews");
    const artiesten = artiestIds.map((id) => ({ id, w: artiestViews(id), eerst: gigs.find((g) => V.get(g.voorstelling).artiesten.includes(id)) })).sort((a, b) => b.w - a.w);
    const artiestTotaal = som(artiesten, "w");
    const plaatsGigs = db.upcoming.filter((g) => [p.plaats, ...(p.steden || [])].includes(T.get(g.theater)?.plaats));
    const plaatsZalen = [...new Set(plaatsGigs.map((g) => g.theater))].map((id) => T.get(id).naam);
    const eigenBron = gigs.filter((g) => zalen.some((z) => z.website && (() => { try { return new globalThis.URL(g.bron).hostname.replace(/^www\./, "") === new globalThis.URL(z.website).hostname.replace(/^www\./, ""); } catch { return false; } })())).length;

    // Tegels in het kopvlak: de drie sterkste getallen.
    const tegels = zalen.length
      ? [["Tickets-klikken naar jullie kaartverkoop", n(kliks)], ["weergaven van de artiesten die bij jullie spelen", n(artiestTotaal)], [`bezoekers uit ${regio}`, n(inRegio)]]
      : [[`bezoekers uit ${regio}`, n(inRegio)], ["bezoekers in totaal", n(P?.overzicht?.activeUsers)], ["keer in Google getoond", n(P?.gscTotaal?.vertoningen)]];
    const kaartjes = [];
    if (zalen.length) {
      kaartjes.push([n(kliks), "Tickets-klikken", `Zo vaak klikten bezoekers op Tickets bij een voorstelling in ${esc(p.naam)} en gingen ze naar jullie kaartverkoop${kliksKort ? `, waarvan ${n(kliksKort)} in de laatste 28 dagen` : ""}.${rang.length ? ` Daarmee ${zalen.length > 1 ? "staan jullie zalen op plek " + zalen.map((z) => rang.indexOf(z.naam) + 1).filter((x) => x > 0).join(" en ") : "staan jullie op plek " + (rang.indexOf(zalen[0].naam) + 1)} van de ${n(rang.length)} theaters.` : ""}`]);
      kaartjes.push([n(artiestTotaal), "Weergaven artiesten", `Zo vaak werden de pagina’s bekeken van de artiesten die bij jullie spelen, elk met jullie voorstelling en een link naar de kaartverkoop.`]);
      kaartjes.push([n(vertoningen || termVert), "Keer getoond in Google", vertoningen ? `Zo vaak stond jullie theaterpagina op Cabaretiers.com in de zoekresultaten van Google.` : `Zo vaak stond Cabaretiers.com in Google bij een zoekopdracht met jullie naam erin.`]);
      kaartjes.push([n(gigs.length), "Voorstellingen in de agenda", `${n(vIds.length)} verschillende voorstellingen van ${n(artiestIds.length)} artiesten, elk met een link naar jullie kaartverkoop.`]);
    } else {
      kaartjes.push([n(inStad), `Bezoekers uit ${esc(p.plaats)}`, `Mensen uit ${esc(p.plaats)} en omgeving die Cabaretiers.com bezochten (volgens Google Analytics, op basis van het internetadres).`]);
      kaartjes.push([n(P?.overzicht?.screenPageViews), "Paginaweergaven", `Bezoekers bekeken gemiddeld ${(P?.overzicht?.sessions ? P.overzicht.screenPageViews / P.overzicht.sessions : 0).toLocaleString("nl-NL", { maximumFractionDigits: 1 })} pagina’s per bezoek: artiesten, voorstellingen en theaters.`]);
      kaartjes.push([n(kliksTotaal), "Tickets-klikken", `Keer dat bezoekers doorklikten naar de kaartverkoop van een theater.`]);
      kaartjes.push([n(plaatsGigs.length), `Voorstellingen in ${esc(p.plaats)}`, plaatsGigs.length ? `Nu in de agenda bij ${esc(opsomming(plaatsZalen.slice(0, 3)))}.` : "Nu nog geen cabaret of comedy in de agenda."]);
    }

    // Klikken per week (staafjes).
    const weken = new Map();
    for (const r of (P?.ticketsWeek || []).filter((r) => namen.has(r.theater))) weken.set(r.isoYearIsoWeek, (weken.get(r.isoYearIsoWeek) || 0) + r.eventCount);
    const weekLijst = [...weken].sort((a, b) => a[0].localeCompare(b[0]));
    const maxW = Math.max(1, ...weekLijst.map((w) => w[1]));
    // De eerste en laatste week zijn meestal niet compleet (de periode begint op de 1e en eindigt gisteren): lichter.
    const deel = (w, i) => (i === 0 && fmt.weekdayShort(P.van) !== "ma") || (i === weekLijst.length - 1 && fmt.weekdayShort(P.tot) !== "zo");
    const weekGrafiek = weekLijst.length > 1 ? `<div class="pt-weken" role="img" aria-label="Tickets-klikken per week">${weekLijst.map(([w, x], i) => `<div${deel(w, i) ? ' class="pt-deel"' : ""}><span style="height:${((80 * x) / maxW).toFixed(1)}%"><b>${n(x)}</b></span><i>wk ${Number(w.slice(4))}</i></div>`).join("")}</div>` : "";
    // Per voorstelling.
    const perShow = new Map();
    for (const r of tk) { const k = `${r.artiest}|${r.voorstelling}`; perShow.set(k, (perShow.get(k) || 0) + r.eventCount); }
    const shows = [...perShow].sort((a, b) => b[1] - a[1]).slice(0, 10);
    const tabel = (koppen, rijen) => `<div class="tabel ga-tabel"><table><thead><tr>${koppen.map((k, i) => `<th${i ? ' class="ga-num"' : ""}>${k}</th>`).join("")}</tr></thead><tbody>${rijen.join("")}</tbody></table></div>`;
    const showTabel = shows.length ? tabel(["Voorstelling", "Klikken"], shows.map(([k, x]) => { const [a, t] = k.split("|"); return `<tr><td>${esc(a)}${t && t !== "(not set)" && t !== a ? ` <span class="mis">${esc(t)}</span>` : ""}</td><td class="ga-num">${n(x)}</td></tr>`; })) : "";
    // Waar klikten ze?
    const perSoort = new Map();
    for (const r of (P?.ticketsPagina || []).filter((r) => namen.has(r.theater))) { const k = PAGINA_SOORT[r.pagina_type] || "andere pagina’s"; perSoort.set(k, (perSoort.get(k) || 0) + r.eventCount); }
    const soorten = [...perSoort].sort((a, b) => b[1] - a[1]);
    const soortTot = som(soorten.map(([, x]) => ({ eventCount: x })));
    const soortZin = soorten.length > 1 ? `<p>Bezoekers vinden jullie voorstellingen op veel plekken: ${opsomming(soorten.slice(0, 4).map(([k, x]) => `${Math.round((100 * x) / soortTot)}% via ${k}`))}. Ze komen dus niet alleen via jullie eigen pagina, maar vooral via de artiesten en de agenda.</p>` : "";
    const termTabel = termen.length ? tabel(["Zoekopdracht in Google", "Vertoningen", "Positie"], termen.slice(0, 12).map((t) => `<tr><td>${esc(t.term)}</td><td class="ga-num">${n(t.vertoningen)}</td><td class="ga-num">${t.positie.toLocaleString("nl-NL", { maximumFractionDigits: 1 })}</td></tr>`)) : "";
    const artiestRijen = artiesten.filter((a) => a.w > 0).slice(0, 8);
    const artiestTabel = artiestRijen.length ? tabel(["Artiest bij jullie", "Weergaven"], artiestRijen.map((a) => `<tr><td><a href="${artiestPad(a.id)}">${esc(A.get(a.id).naam)}</a>${a.eerst ? ` <span class="mis">${esc(fmt.dayMonth(a.eerst.datum))}</span>` : ""}</td><td class="ga-num">${n(a.w)}</td></tr>`)) : "";
    const bronZin = zalen.length && gigs.length && eigenBron < gigs.length / 2 ? `<li><b>Jullie hele programma in de agenda.</b> De voorstellingen bij jullie komen nu vooral uit de speellijsten van artiesten, dus er ontbreken er waarschijnlijk. Met een overzicht of feed van jullie programma staat al het cabaret en comedy erin, elke nacht bijgewerkt en met een link naar jullie kaartverkoop.</li>` : "";

    // Opmaak zoals /dashboard/ (verzoek van de eigenaar 24 december 2026): gekleurde tegels, kaarten met een rand, tabellen met balkjes.
    const balkTabel = (kop, getalKop, rijen, leeg) => {
      const max = Math.max(1, ...rijen.map((r) => r.w));
      return `<div class="tabel ga-tabel"><table><thead><tr><th>${kop}</th><th class="ga-num">${getalKop}</th></tr></thead><tbody>${rijen.map((r) => `<tr><td class="ga-pad">${r.naam}${r.sub ? ` <span class="mis">${esc(r.sub)}</span>` : ""}</td><td class="ga-num"><span class="ga-celbalk" style="width:${((3.5 * r.w) / max).toFixed(2)}rem"></span>${n(r.w)}</td></tr>`).join("") || `<tr><td colspan="2" class="mis">${leeg}</td></tr>`}</tbody></table></div>`;
    };
    const kaart = (titel, inhoud, noot = "") => `<section class="ga-kaart"><h2 class="sub-head">${titel}</h2>${noot ? `<p class="ga-noot">${noot}</p>` : ""}${inhoud}</section>`;
    const TEGEL_KLEUR = ["var(--riso-orange)", "var(--riso-yellow)", "var(--riso-lime)"];
    const tegelHtml = (lijst) => `<div class="ga-tegels">${lijst.map(([g, k, t], i) => `<div class="ga-tegel" style="--bg:${TEGEL_KLEUR[i % 3]}"><h2>${k}</h2><strong>${g}</strong><p>${t}</p></div>`).join("")}</div>`;
    // Klikken per week, ook zonder zalen (dan alle theaters samen).
    const weekBron = zalen.length ? weekGrafiek : (() => {
      const m = new Map();
      for (const r of P?.ticketsWeek || []) m.set(r.isoYearIsoWeek, (m.get(r.isoYearIsoWeek) || 0) + r.eventCount);
      const l = [...m].sort((a, b) => a[0].localeCompare(b[0]));
      const mx = Math.max(1, ...l.map((w) => w[1]));
      const deel2 = (i) => (i === 0 && fmt.weekdayShort(P.van) !== "ma") || (i === l.length - 1 && fmt.weekdayShort(P.tot) !== "zo");
      return l.length > 1 ? `<div class="pt-weken" role="img" aria-label="Tickets-klikken per week">${l.map(([w, x], i) => `<div${deel2(i) ? ' class="pt-deel"' : ""}><span style="height:${((80 * x) / mx).toFixed(1)}%"><b>${n(x)}</b></span><i>wk ${Number(w.slice(4))}</i></div>`).join("")}</div>` : "";
    })();
    const weekKaart = weekBron ? kaart(zalen.length ? "Tickets-klikken per week" : "Tickets-klikken per week, alle theaters", `${weekBron}${zalen.length ? soortZin : ""}`, "Lichte staafjes zijn weken die nog niet compleet zijn.") : "";
    const kaartTegels = zalen.length ? kaartjes : kaartjes;
    const boven = `<div class="ga-boven">${tegelHtml(kaartTegels.slice(0, 3))}${weekKaart || kaart("Voorstellingen", `<p>${kaartjes[3]?.[2] || ""}</p>`)}</div>`;
    const showRijen = shows.map(([k, x]) => { const [a, t] = k.split("|"); return { naam: esc(a), sub: t && t !== "(not set)" && t !== a ? t : "", w: x }; });
    const rijen1 = [];
    if (zalen.length) rijen1.push(kaart("Meest aangeklikte voorstellingen", balkTabel("Voorstelling", "Klikken", showRijen, "Nog geen klikken."), "Tickets-klikken per voorstelling bij jullie."));
    const rijen2 = [];
    if (artiestRijen.length) rijen2.push(kaart("Het publiek van jullie artiesten", balkTabel("Artiest bij jullie", "Weergaven", artiestRijen.map((a) => ({ naam: `<a href="${artiestPad(a.id)}">${esc(A.get(a.id).naam)}</a>`, sub: a.eerst ? fmt.dayMonth(a.eerst.datum) : "", w: a.w })), ""), `De pagina’s van de artiesten die bij jullie spelen, samen ${n(artiestTotaal)} keer bekeken. Op elke pagina staat jullie voorstelling met een link naar de kaartverkoop.`));
    const twee = (l) => l.length ? `<div class="ga-twee">${l.join("")}</div>` : "";
    const intro = zalen.length
      ? `Cabaretiers.com is de agenda van alle cabaret en comedy in Nederland en België. Elke voorstelling linkt rechtstreeks naar de kaartverkoop van het theater. Dit is wat dat ${esc(p.naam)} opleverde. Nu staan er ${n(gigs.length)} voorstellingen bij jullie in de agenda, ${n(vIds.length)} verschillende van ${n(artiestIds.length)} artiesten${weergaven ? `, en jullie theaterpagina werd ${n(weergaven)} keer bekeken` : ""}.`
      : `Cabaretiers.com is de agenda van alle cabaret en comedy in Nederland en België, met elke voorstelling een link naar de kaartverkoop van het theater. ${esc(p.naam)} staat nog niet in de agenda, maar jullie publiek is er al.${plaatsGigs.length ? ` In ${esc(p.plaats)} staan nu ${n(plaatsGigs.length)} voorstellingen in de agenda, bij ${esc(opsomming(plaatsZalen.slice(0, 3)))}.` : ""}`;
    const body = !P ? `<section class="block wrap"><h1 id="t">${esc(p.naam)}</h1><p class="let-op">Nog geen cijfers. Draai <code>npm run ga -- partners</code>.</p></section>` : `<section class="block wrap dashboard pt" aria-labelledby="t">
      <div class="block-head"><h1 id="t">Cabaretiers.com voor ${esc(p.naam)}</h1><span class="pt-periode">${esc(periode)}</span></div>
      <p class="pt-intro">${intro}</p>
      ${boven}
      ${twee([...rijen1, ...rijen2])}
      <div class="ov-ticket pt-samen"><div><h2>Samen meer kaartjes verkopen</h2>
        <ul>
          <li><b>Uitgelichte voorstelling.</b> Jullie voorstelling bovenaan de agenda, op de homepage of op de pagina’s van het genre en de plaats.</li>
          ${bronZin}
          <li><b>Beeld en tekst.</b> Stuur persfoto’s, voorstellingsteksten en recensies; dan staat elke voorstelling er op zijn best bij, ook in de affichewand “Nu in het theater”.</li>
          <li><b>Een gezamenlijke actie of advertentie</b> die past bij liefhebbers van cabaret en comedy.</li>
        </ul>
        <p>Mail naar <a href="mailto:${SITE.email}?subject=${encodeURIComponent(`Samenwerken met ${p.naam}`)}">${SITE.email}</a>, dan denken we graag mee.</p></div></div>
      <p class="ga-noot pt-noot">Cijfers van ${periode}. Bezoekers, weergaven en klikken uit Google Analytics, alleen van bezoekers die cookies accepteren: de echte aantallen liggen hoger. In heel Nederland en Vlaanderen zochten in deze periode ${n(P.overzicht?.activeUsers)} mensen hun avond uit op Cabaretiers.com. Google-vertoningen en posities uit Google Search Console (tot en met ${esc(fmt.full(P.gscTot || P.tot))}).</p>
    </section>`;
    return layout({ title: `Cabaretiers.com voor ${p.naam}`, description: "Wat Cabaretiers.com voor jullie doet.", path: partnerPad(p), body, noindex: true });
  }

  return {
    geoPlaats,
    adresVan,
    genrePad, controlePagina, dashboardPagina, dashboardPad, partnerPagina, partnerPad, nieuwsPagina, nieuwsBericht, inDeBuurtPagina,
    home, agendaIndex, agendaData, podArchief: () => POD_ARCHIEF, podAlles, agendaMaand, dagPagina, stadPaginas, plaatsIndex, plaatsPagina, artistIndex, comedyclubsPagina, ketenPagina, festivalVan, genrePagina, GENRE_PAGINAS, cabaretiersPagina, artistPage, theaterIndex, theaterPage, zaalHeeftPagina, about, privacy, notFound,
    voorstellingPagina, podcastsPagina, streamenPagina, festivalIndex, festivalPagina, maanden, plaatsen, plaatsId, plaatsPad, maandId, tryoutPagina, tryoutLijst, premierePagina, premiereLijst, genrePlaatsPaginas, genrePlaatsPagina, genrePlaatsPad, voorstellingPaden: voorstellingPad, oudVoorstellingPad,
  };
}
