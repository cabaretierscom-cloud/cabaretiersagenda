// Beginuur zoeken voor avonden zonder tijd (januari 2027, verzoek van de eigenaar). Veel speellijsten van artiesten
// noemen alleen datum en zaal; het beginuur staat wel op de pagina achter de kaartlink. Draait elke nacht na het
// samenvoegen:
//   node scripts/begintijden.mjs [--cache=<map>] [--minuten=20] [--alles]
// Per avond: de kaartlink(s), een link met de naam van de artiest op die pagina, en anders de sitemap van de website
// van de zaal. De tijd telt alleen als die bij de juiste datum staat (ophalen/lib/begintijd.mjs); nooit geraden.
// Uitkomsten in data/begintijden.json, die src/data.mjs bij het bouwen invult (speeldata.json blijft ongewijzigd;
// sleutel theater|datum|bron): `tijd` met `pagina`, of alleen `gezocht` als er
// niets te vinden was (na een week nog eens). `geweigerd`: sites die ons niet binnenlaten (403), een maand met rust.
// --cache bewaart de pagina's in een map, om te testen zonder nieuwe bezoeken. --alles zoekt ook wat al gezocht is.
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { get } from "../ophalen/lib/http.mjs";
import { decodeEntities } from "../ophalen/lib/html.mjs";
import { zoekBegintijd, begintijdSleutel, vulBegintijden } from "../ophalen/lib/begintijd.mjs";
import { slug } from "../ophalen/lib/normaliseer.mjs";

const data = join(dirname(dirname(fileURLToPath(import.meta.url))), "data");
const lees = (f) => JSON.parse(readFileSync(join(data, f), "utf8"));
const optie = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split("=").slice(1).join("=");
const cache = optie("cache"), alles = process.argv.includes("--alles");
const stopOm = Date.now() + Number(optie("minuten") || 20) * 60e3;
if (cache) mkdirSync(cache, { recursive: true });
const vandaag = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });
const dagenOud = (d) => (new Date(vandaag) - new Date(d)) / 864e5;
const OPNIEUW = 7, GEVONDEN_OPNIEUW = 45, GEWEIGERD = 30; // dagen

const speeldata = lees("speeldata.json"), theaters = new Map(lees("theaters.json").map((t) => [t.id, t]));
const voorstellingen = new Map(lees("voorstellingen.json").map((v) => [v.id, v])), artiesten = new Map(lees("artiesten.json").map((a) => [a.id, a]));
const stand = existsSync(join(data, "begintijden.json")) ? lees("begintijden.json") : { geweigerd: {}, tijden: {} };
for (const [h, d] of Object.entries(stand.geweigerd)) if (dagenOud(d) >= GEWEIGERD) delete stand.geweigerd[h];

// Geen pagina met een speeldatum: sociale media, kaarten, ticketsites die bots weigeren of alles met JavaScript laden.
const NIET = /(^|\.)(facebook|instagram|youtube|youtu|twitter|x|tiktok|google|goo|ticketmaster|ntk|spotify|apple|linktr|weeztix|ticketmatic|whatsapp|wa|stager|eventix)\.[a-z]+$/;
function netteLink(l, basis) {
  try {
    const u = new URL(String(l).trim().replace(/^https?:\/\/(?=https?:\/\/)/, "").replace(/^www\./, "https://www."), basis);
    if (!/^https?:$/.test(u.protocol) || NIET.test(u.hostname)) return null;
    for (const k of [...u.searchParams.keys()]) if (/^(utm_|_g|gad|gclid|fbclid|gbraid|wbraid|srsltid)/.test(k)) u.searchParams.delete(k);
    u.hash = "";
    return u.href;
  } catch { return null; }
}

// De kaartlinks uit de bronbestanden, per bron + adres + datum (zo staat de avond ook in speeldata.json).
const kaartlinks = new Map();
for (const f of readdirSync(join(data, "bronnen"))) {
  const b = lees(join("bronnen", f)), tel = new Map();
  for (const r of b.speeldata) tel.set(r.bron, (tel.get(r.bron) || 0) + 1);
  for (const r of b.speeldata) {
    if (r.tijd || r.datum < vandaag) continue;
    // Zonder kaartlink is het adres van de bron vaak zelf de pagina van de zaal, behalve als het de hele speellijst is.
    const links = r.kaartlinks || (tel.get(r.bron) <= 8 ? [r.bron] : []);
    const k = `${b.bron}|${r.bron}|${r.datum}`;
    kaartlinks.set(k, [...new Set([...(kaartlinks.get(k) || []), ...links.map((l) => netteLink(l, r.bron)).filter(Boolean)])]);
  }
}

const fouten = new Map(); // host -> aantal mislukte verzoeken in deze run
const paginas = new Map();
function pagina(url) {
  if (!paginas.has(url)) paginas.set(url, (async () => {
    const bestand = cache && join(cache, createHash("md5").update(url).digest("hex"));
    if (bestand && existsSync(bestand)) return readFileSync(bestand, "utf8").replace(/^.*\n/, "");
    const host = new URL(url).host;
    if (stand.geweigerd[host] || (fouten.get(host) || 0) >= 3 || Date.now() > stopOm) return null;
    try {
      const r = await get(url, { timeout: 20000 });
      // Grote pagina's vol ingebakken afbeeldingen hebben we niet nodig.
      const html = r.text.replace(/data:[a-z/+-]+;base64,[A-Za-z0-9+/=]+/g, "").slice(0, 4e6);
      if (bestand) writeFileSync(bestand, `${r.url}\n${html}`);
      return html;
    } catch (e) {
      if (e.status === 403) stand.geweigerd[host] = vandaag;
      else if (e.status !== 404 && !/robots\.txt/.test(e.message)) fouten.set(host, (fouten.get(host) || 0) + 1);
      return null;
    }
  })());
  return paginas.get(url);
}

// Alle adressen uit de sitemap van een site (hooguit vijftien deelsitemaps, geen beelden of nieuws).
const sitemaps = new Map();
function sitemap(site) {
  if (!sitemaps.has(site)) sitemaps.set(site, (async () => {
    const robots = await pagina(`${site}/robots.txt`);
    const start = [...new Set([...(robots || "").matchAll(/^\s*sitemap:\s*(\S+)/gim)].map((m) => netteLink(m[1], site)).filter(Boolean))];
    const rij = (start.length ? start : [`${site}/sitemap.xml`]).slice(0, 3), uit = [];
    for (let n = 0; rij.length && n < 18; n++) {
      const xml = await pagina(rij.shift());
      if (!xml) continue;
      const locs = [...xml.matchAll(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\s\]]+)/g)].map((m) => decodeEntities(m[1]));
      if (/<sitemapindex/i.test(xml)) rij.push(...locs.filter((l) => /^https?:/.test(l) && !/image|video|news|nieuws|post-sitemap|category|tag|author/i.test(l)).slice(0, 15));
      else uit.push(...locs);
    }
    return uit;
  })());
  return sitemaps.get(site);
}

const tePakken = speeldata.filter((s) => s.datum >= vandaag && s.status !== "geannuleerd" && !s.tijd).filter((s) => {
  const e = stand.tijden[begintijdSleutel(s)];
  return alles || !e || dagenOud(e.gezocht) >= (e.tijd ? GEVONDEN_OPNIEUW : OPNIEUW);
});

const teller = { kaartlink: 0, doorgeklikt: 0, sitemap: 0, niets: 0 };
async function zoek(s) {
  const v = voorstellingen.get(s.voorstelling), t = theaters.get(s.theater);
  const artiestNamen = v.artiesten.map((a) => artiesten.get(a)?.naam).filter(Boolean);
  const namen = [...artiestNamen, v.titel].filter(Boolean);
  // Hoe de artiest of de titel in een webadres staat.
  const slugs = [...new Set(namen.map(slug))].filter((x) => x.length >= 6);
  const inAdres = (u) => { let p; try { p = slug(decodeURIComponent(new URL(u).pathname)); } catch { return false; } return slugs.some((x) => `-${p}-`.includes(`-${x}-`)); };
  // Een kaartlink met precies deze datum in het adres (comedyshows.be/kalender/ddt/2027-02-12/) hoort zeker bij deze
  // avond, ook als de show daar anders heet (Jacques Vermeire speelt met DDT).
  const dezeDatum = (u) => u.includes(s.datum) || u.includes(s.datum.replaceAll("-", "")) || u.includes(s.datum.split("-").reverse().join("-"));
  const geprobeerd = new Set();
  const probeer = async (url, hoe) => {
    if (geprobeerd.has(url)) return null;
    geprobeerd.add(url);
    const html = await pagina(url);
    const r = html && zoekBegintijd(html, { datum: s.datum, namen, eigen: hoe === "kaartlink" && dezeDatum(url) });
    return r ? { tijd: r.tijd, pagina: url, hoe } : null;
  };
  // Een pagina met een datum in het adres hoort alleen bij die datum.
  const [j, m, d] = s.datum.split("-");
  const andereDatum = (u) => { const x = u.match(/(\d{2})-(\d{2})-(20\d\d)|(20\d\d)-(\d{2})-(\d{2})/); return x && (x[3] ? x[1] !== d || x[2] !== m || x[3] !== j : x[4] !== j || x[5] !== m || x[6] !== d); };

  const links = (kaartlinks.get(`${s.herkomst}|${s.bron}|${s.datum}`) || []).slice(0, 4);
  for (const l of links) { const r = await probeer(l, "kaartlink"); if (r) return r; }
  for (const l of links) {
    const html = await pagina(l);
    if (!html) continue;
    const verder = [...new Set([...html.matchAll(/<a\b[^>]*?href=["']([^"']+)/gi)].map((x) => netteLink(decodeEntities(x[1]), l)).filter((u) => u && new URL(u).host === new URL(l).host && inAdres(u) && !andereDatum(u)))];
    for (const u of verder.slice(0, 3)) { const r = await probeer(u, "doorgeklikt"); if (r) return r; }
  }
  const site = t?.website && netteLink(t.website);
  if (site) {
    const urls = (await sitemap(new URL(site).origin)).map((u) => netteLink(u, site)).filter((u) => u && inAdres(u) && !andereDatum(u));
    for (const u of [...new Set(urls)].slice(0, 4)) { const r = await probeer(u, "sitemap"); if (r) return r; }
  }
  return null;
}

const rij = tePakken.sort((a, b) => a.datum.localeCompare(b.datum));
let klaar = 0;
const zoeken = Promise.all(Array.from({ length: 60 }, async () => {
  for (let s; (s = rij.shift()) && Date.now() < stopOm;) {
    const k = begintijdSleutel(s), r = await zoek(s).catch((e) => (console.error(`${k}: ${e.message}`), null));
    if (Date.now() > stopOm && !r) return; // niet afgemaakt: de volgende nacht
    teller[r?.hoe || "niets"]++; klaar++;
    // Nu niets gevonden maar eerder wel: de oude tijd blijft.
    if (r) stand.tijden[k] = { tijd: r.tijd, pagina: r.pagina, gezocht: vandaag };
    else stand.tijden[k] = { ...(stand.tijden[k] || {}), gezocht: vandaag };
  }
}));
// Sites met een lange pauze per pagina houden een rij: op de stoptijd schrijven we op wat er is, de rest komt de volgende nacht.
await Promise.race([zoeken, new Promise((r) => setTimeout(r, stopOm - Date.now()))]);

// Voorbije avonden en avonden die er niet meer zijn eruit.
const nodig = new Set(speeldata.filter((s) => s.datum >= vandaag).map(begintijdSleutel));
stand.tijden = Object.fromEntries(Object.entries(stand.tijden).filter(([k]) => nodig.has(k)).sort(([a], [b]) => a.localeCompare(b)));
// Eén regel per avond, dan blijft het bestand leesbaar.
writeFileSync(join(data, "begintijden.json"), `{\n"geweigerd": ${JSON.stringify(Object.fromEntries(Object.entries(stand.geweigerd).sort()))},\n"tijden": {\n${Object.entries(stand.tijden).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n}\n}\n`);
const gevuld = vulBegintijden(speeldata.filter((s) => s.datum >= vandaag), stand).size;
console.log(`Begintijden: ${klaar} avonden gezocht (${teller.kaartlink} via de kaartlink, ${teller.doorgeklikt} na doorklikken, ${teller.sitemap} via de sitemap van de zaal, ${teller.niets} niet gevonden), ${gevuld} avonden met een gevonden tijd; nog ${speeldata.filter((s) => s.datum >= vandaag && !s.tijd && s.status !== "geannuleerd").length} avonden zonder tijd.`);
process.exit(0); // een trage site kan nog openstaan
