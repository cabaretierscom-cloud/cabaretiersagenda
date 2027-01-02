// Voegt de opgehaalde speellijsten (data/bronnen/*.json) samen met data/*.json.
//
// - Per bron worden de vorige vondsten van die bron vervangen door de nieuwe, zodat
//   afgelaste of verplaatste voorstellingen verdwijnen. Speeldata uit het verleden blijven.
// - Artiesten, theaters en voorstellingen die nog niet bestaan, worden aangemaakt.
// - Handmatig ingevoerde speeldata (zonder `herkomst`) blijven staan, behalve als een
//   bron dezelfde avond in dezelfde zaal met dezelfde artiest levert.
// - Wat twijfelachtig is, komt in data/te-controleren.json.
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { slug, netteHoofdletters, netteNaam } from "./lib/normaliseer.mjs";
import { KLEUREN, GENRES, voorstellingSleutel } from "../src/data.mjs";
import { recensie } from "./lib/recensies.mjs";
import { artiestOfTitel, isBekend } from "./lib/artiesten.mjs";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const dataDir = join(root, "data");
const read = (f) => JSON.parse(readFileSync(join(dataDir, f), "utf8"));
const write = (f, v) => writeFileSync(join(dataDir, f), JSON.stringify(v, null, 2) + "\n");

const artiesten = read("artiesten.json");
const theaters = read("theaters.json");
const voorstellingen = read("voorstellingen.json");
let speeldata = read("speeldata.json");
// Wat er al was, om op de controlepagina te tonen wat er nieuw is.
const eerder = { artiesten: new Set(artiesten.map((a) => a.id)), theaters: new Set(theaters.map((t) => t.id)), voorstellingen: new Set(voorstellingen.map((v) => v.id)) };
const controleren = [];
// Bekende andere schrijfwijzen: "Ayoub" -> ["Ayoub Kharkhach"], "Najib & Roué" -> twee artiesten.
const aliassen = existsSync(join(dataDir, "aliassen.json")) ? read("aliassen.json") : {};
// Verbeteringen van impresariaten en artiesten (data/voorstelling-correcties.json): titels die een zaal anders
// noemt ("Nieuw geluid!" is "Cabarestafette 26-27") en tournees die in hun geheel een reprise zijn.
const correcties = existsSync(join(dataDir, "voorstelling-correcties.json")) ? read("voorstelling-correcties.json") : {};
const aliasOpSleutel = new Map(Object.entries(aliassen).map(([k, v]) => [slug(k), v]));
// Opgeslagen voorstellingen met een verbeterde titel krijgen die titel ook, anders trekt de oude titel
// (die op de nieuwe lijkt) de avonden weer naar zich toe.
for (const c of correcties.titels || []) {
  if (!c.naar) continue;
  for (const v of voorstellingen) if (v.artiesten.includes(slug(c.artiest)) && c.van.some((t) => slug(t) === slug(v.titel))) v.titel = c.naar;
}

// Een artiest die er alleen door een zaalmelding bij staat (stap 2f), gaat er eerst weer af, zodat de avonden uit de
// bron (zonder die artiest) bij dezelfde voorstelling blijven; stap 2f zet hem er daarna weer bij.
for (const c of correcties.zaalmeldingen || []) {
  if (!c.artiestErbij) continue;
  for (const v of voorstellingen) if (v.theater === c.theater && zelfdeTitel(v.titel, c.titel)) v.artiesten = v.artiesten.filter((a) => a !== slug(c.artiestErbij));
}

// Speellijsten van artiesten komen als laatste: wat een theater zelf meldt, gaat voor.
const COMEDYCLUB = /\bcomedy[ -]?(club|caf[eé]|huis|train)\b/i;
const isSpeellijst = (f) => JSON.parse(readFileSync(join(dataDir, "bronnen", f), "utf8")).soort === "speellijst";
const bronFiles = existsSync(join(dataDir, "bronnen"))
  ? readdirSync(join(dataDir, "bronnen")).filter((f) => f.endsWith(".json")).sort().sort((a, b) => isSpeellijst(a) - isSpeellijst(b))
  : [];

// ---------- Opzoeken en aanmaken ----------

const naamSleutel = (n) => slug(n);
const artiestOpNaam = new Map(artiesten.map((a) => [naamSleutel(a.naam), a]));
for (const a of artiesten) for (const alias of a.ookBekendAls || []) artiestOpNaam.set(naamSleutel(alias), a);
const theaterOpId = new Map(theaters.map((t) => [t.id, t]));
const ids = (list) => new Set(list.map((x) => x.id));
const artiestIds = ids(artiesten), voorstellingIds = ids(voorstellingen);

// Zwart is te zwaar als willekeurige kleur; die wordt alleen met de hand gekozen.
const kleurNamen = Object.keys(KLEUREN).filter((k) => k !== "zwart");
const kleurVoor = (id) => kleurNamen[[...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % kleurNamen.length];

function uniekId(basis, bezet) {
  let id = basis || "onbekend", i = 2;
  while (bezet.has(id)) id = `${basis}-${i++}`;
  bezet.add(id);
  return id;
}

function zorgVoorTheater(t) {
  if (theaterOpId.has(t.id)) return theaterOpId.get(t.id);
  // "Comedy Club Haug", "Comedy Café Noordkade", "Comedyhuis": een comedyclub, tenzij de bron iets anders zegt.
  const soort = t.soort && t.soort !== "theater" ? t.soort : COMEDYCLUB.test(t.naam) ? "comedyclub" : t.soort || "theater";
  const nieuw = { id: t.id, naam: t.naam, plaats: t.plaats, land: t.land, soort, website: t.website ?? null };
  theaters.push(nieuw);
  theaterOpId.set(nieuw.id, nieuw);
  return nieuw;
}

// Plaatsnamen uit speellijsten gelijktrekken: "DEN BOSCH" -> "'s-Hertogenbosch", "Alphen ad Rijn" -> ...
const PLAATS_ALIAS = {
  "den bosch": "'s-Hertogenbosch", "s-hertogenbosch": "'s-Hertogenbosch", "'s hertogenbosch": "'s-Hertogenbosch",
  "alphen ad rijn": "Alphen aan den Rijn", "alphen a/d rijn": "Alphen aan den Rijn", "alphen": "Alphen aan den Rijn",
  "capelle ad ijssel": "Capelle aan den IJssel", "capelle a/d ijssel": "Capelle aan den IJssel", "krimpen ad ijssel": "Krimpen aan den IJssel", "krimpen a/d ijssel": "Krimpen aan den IJssel", "spijkernisse": "Spijkenisse",
  "the hague": "Den Haag", "heist op den berg": "Heist-op-den-Berg", "a'dam": "Amsterdam", "a’dam": "Amsterdam", "r'dam": "Rotterdam", "r’dam": "Rotterdam", "s-gravenhage": "Den Haag", "'s-gravenhage": "Den Haag", "amersfoot": "Amersfoort",
  "doetichem": "Doetinchem", "gorichem": "Gorinchem", "berkel en roderijs": "Berkel en Rodenrijs", "h-i-ambacht": "Hendrik-Ido-Ambacht",
  "capelle aan de ijssel": "Capelle aan den IJssel", "krimpen a/d ijssel": "Krimpen aan den IJssel", "laren nh": "Laren", "bussem": "Bussum",
  "noordwijk aan zee": "Noordwijk", "hengelo (o)": "Hengelo", "hengelo (ov)": "Hengelo", "den hoorn texel": "Texel", "oost-knollendam": "Oostknollendam", "h. i. ambacht": "Hendrik-Ido-Ambacht", "s'-heerenberg": "'s-Heerenberg", "alphen nb": "Alphen (NB)",
};
// Opschoning van zalen (data/zaal-aliassen.json): zaalnamen uit speellijsten bij een bekend theater,
// dubbele zalen samenvoegen en namen of plaatsen met de hand verbeteren.
const zaalAliassen = existsSync(join(dataDir, "zaal-aliassen.json")) ? read("zaal-aliassen.json") : {};
const ZAAL_ALIAS = zaalAliassen.zalen || {};
const ZAAL_SAMEN = zaalAliassen.samenvoegen || {};
for (const [id, nieuw] of Object.entries(zaalAliassen.verbeteren || {})) if (theaterOpId.has(id)) Object.assign(theaterOpId.get(id), nieuw);
// Het theater dat overblijft als een zaal is samengevoegd.
const doelTheater = (t) => (t && ZAAL_SAMEN[t.id] && theaterOpId.has(ZAAL_SAMEN[t.id]) ? theaterOpId.get(ZAAL_SAMEN[t.id]) : t);
const KLEIN = new Set(["aan", "den", "de", "het", "op", "bij", "in", "ter", "ten", "a/d", "ad"]);
function netPlaats(p) {
  let t = String(p || "").replace(/\s*\((NL|BE?|[A-Z][a-z]+)\)\s*$/, "").replace(/\s+/g, " ").trim();
  if (PLAATS_ALIAS[t.toLowerCase()]) return PLAATS_ALIAS[t.toLowerCase()];
  // "VENLO" of "venlo" -> "Venlo"; "IJsselstein" blijft goed.
  if (t === t.toUpperCase() || t === t.toLowerCase()) {
    t = t.toLowerCase().split(" ").map((w, i) => (i && KLEIN.has(w) ? w : w.replace(/^ij/, "IJ").replace(/^(\p{L})/u, (c) => c.toUpperCase()).replace(/-(\p{L})/gu, (m, c) => `-${c.toUpperCase()}`))).join(" ");
  }
  return t;
}
const ZAAL_STOP = new Set(["theater", "theaters", "schouwburg", "stadsschouwburg", "stadstheater", "de", "het", "t", "zaal", "grote", "kleine",
  "cultuurcentrum", "cultuurhuis", "centrum", "cc", "podium", "en", "concertzaal", "concertgebouw", "filmhuis", "van", "the"]);
const kern = (naam, plaats) => slug(naam).split("-").filter((w) => w.length > 1 && !ZAAL_STOP.has(w) && !slug(plaats).split("-").includes(w));

// Een zaal uit een speellijst: een bekend theater in dezelfde plaats met (bijna) dezelfde naam,
// anders een nieuwe zaal.
const compact = (s) => slug(s).replace(/-/g, "");
// Een gevonden zaal zonder website krijgt die uit de speellijst.
function zoekTheater(t) {
  const gevonden = zoekTheaterZelf(t);
  if (gevonden && !gevonden.website && gevonden.website !== false && t.website) gevonden.website = t.website;
  return gevonden;
}
function zoekTheaterZelf(t) {
  const plaats = netPlaats(t.plaats);
  const alias = ZAAL_ALIAS[`${slug(plaats)}|${slug(t.naam)}`];
  if (alias && theaterOpId.has(alias)) return theaterOpId.get(alias);
  const kandidaten = theaters.filter((x) => slug(x.plaats) === slug(plaats));
  const k = kern(t.naam, plaats);
  let beste = null, score = 0;
  for (const x of kandidaten) {
    const kx = kern(x.naam, x.plaats);
    const s = kx.filter((w) => k.includes(w)).length / Math.max(1, Math.min(kx.length, k.length));
    if (s > score) [beste, score] = [x, s];
  }
  if (beste && score >= 0.5) return beste;
  // "Hof 88" / "Hof88", "Schaffelaartheater" / "Schaffelaar Theater", "Schaffelaertheater" (tikfout).
  const kc = k.join("");
  const opNaam = kandidaten.find((x) => { const xc = kern(x.naam, x.plaats).join(""); return kc.length >= 4 && xc.length >= 4 && (xc.includes(kc) || kc.includes(xc) || (Math.min(xc.length, kc.length) >= 8 && afstand(xc, kc) <= 1)); });
  if (opNaam) return opNaam;
  // "Stadsschouwburg" en er is één schouwburg in die plaats.
  if (/schouwburg/i.test(t.naam)) { const sb = kandidaten.filter((x) => /schouwburg/i.test(x.naam)); if (sb.length === 1) return sb[0]; }
  // "Schouwburg" of "Stadsschouwburg" zonder meer, en er is maar één zaal in die plaats. Niet als die zaal geen
  // schouwburg is: "Deventer Schouwburg" is niet Mimik, de enige zaal die we in Deventer kenden.
  if (!k.length && kandidaten.length === 1 && !(/schouwburg/i.test(t.naam) && !/schouwburg/i.test(kandidaten[0].naam))) return kandidaten[0];
  let naam = t.naam.replace(/\s+/g, " ").trim();
  // "CC", "Stadsschouwburg" of "Cultuurhuis" zegt op de site weinig: dan de plaats erachter.
  if (!k.length && !slug(naam).includes(slug(plaats))) naam = `${naam.replace(/^(cc|gc)$/i, (x) => x.toUpperCase())} ${plaats}`;
  const id = slug(`${naam} ${slug(naam).includes(slug(plaats)) ? "" : plaats}`);
  // Wat de artiest over het land zegt, gaat voor (Deurne ligt in Nederland én in België).
  const land = t.land || kandidaten[0]?.land || "NL";
  return theaterOpId.get(id) || zorgVoorTheater({ id, naam, plaats, land, soort: "theater", website: t.website || null });
}

function zorgVoorArtiest(naam) {
  const key = naamSleutel(naam);
  if (artiestOpNaam.has(key)) return artiestOpNaam.get(key).id;
  // Eén letter verschil in een lange naam is een tikfout ("Lisa Osterman" / "Lisa Ostermann").
  const compact = key.replace(/-/g, "");
  if (compact.length >= 10) {
    for (const [k, a] of artiestOpNaam) {
      const kc = k.replace(/-/g, "");
      if (Math.abs(kc.length - compact.length) <= 1 && afstand(kc, compact) <= 1) {
        artiestOpNaam.set(key, a);
        return a.id;
      }
    }
  }
  const id = uniekId(key, artiestIds);
  // Het land van een artiest weten we niet uit een speellijst; dat vul je zelf aan.
  const nieuw = { id, naam, land: null, kleur: kleurVoor(id) };
  artiesten.push(nieuw);
  artiestOpNaam.set(key, nieuw);
  return id;
}

const zelfdeSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

// Titels van dezelfde voorstelling verschillen per zaal vaak een paar letters
// ("Small Talk" / "Smalltalk", "En verbied de vogels..." / "En verbied vogels...").
function afstand(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
// Een Engelstalige of internationale versie van een clubavond is een andere avond: "Start-up Comedy (English)" is
// niet "Start-up Comedy" (Puncher), "Comedy Night International" niet "Comedy Night" (De Burcht), december 2026.
function zelfdeTitel(x, y) {
  const ANDERE_TAAL = /\b(english|engels|international|internationaal)\b/i;
  const a = slug(x).replace(/-/g, ""), b = slug(y).replace(/-/g, "");
  if (a === b) return true;
  if (ANDERE_TAAL.test(x) !== ANDERE_TAAL.test(y)) return false;
  if (Math.min(a.length, b.length) >= 4 && (a.includes(b) || b.includes(a))) return true;
  return Math.min(a.length, b.length) >= 8 && afstand(a, b) <= Math.max(2, Math.floor(Math.min(a.length, b.length) / 8));
}

function zorgVoorVoorstelling(r, artiestIdsVanRecord, theaterId) {
  // Sommige zalen geven alleen de artiestnaam als titel ("Dolf Jansen"). Heeft de artiest precies
  // één voorstelling met een echte titel, dan hoort deze avond daarbij.
  const namen = artiestIdsVanRecord.map((a) => artiesten.find((x) => x.id === a).naam).join(" ");
  if (artiestIdsVanRecord.length && slug(r.titel) === slug(namen)) {
    const echte = voorstellingen.filter((v) => zelfdeSet(v.artiesten, artiestIdsVanRecord) && slug(v.titel) !== slug(namen));
    if (echte.length === 1) return echte[0].id;
    // Speellijst zonder titel: ook voorstellingen waarin de artiest met anderen staat (Najib Amhali in
    // "Alles is comedy" met Roué Verveer). Bij meer: die met een speeldatum het dichtst bij deze avond.
    if (r.zonderTitel && !echte.length) echte.push(...voorstellingen.filter((v) => artiestIdsVanRecord.every((a) => v.artiesten.includes(a)) && slug(v.titel) !== slug(namen)));
    if (echte.length === 1) return echte[0].id;
    if (echte.length > 1 && r.zonderTitel) {
      const afstandTot = (v) => Math.min(...speeldata.filter((s) => s.voorstelling === v.id).map((s) => Math.abs(new Date(s.datum) - new Date(r.datum))), Infinity);
      const dichtst = echte.map((v) => [v, afstandTot(v)]).sort((a, b) => a[1] - b[1])[0];
      if (dichtst[1] < Infinity) return dichtst[0].id;
    }
  }
  // Toneel: hetzelfde stuk is één voorstelling, ook als elke zaal andere spelers noemt
  // (Ratatatata! met Theo Maassen bij de ene zaal, met Plien en Bianca bij de andere).
  // Een zaal die het als cabaret labelt, hoort bij hetzelfde stuk als er spelers overlappen.
  {
    const overlap = (v) => !v.artiesten.length || !artiestIdsVanRecord.length || v.artiesten.some((a) => artiestIdsVanRecord.includes(a));
    const kind = r.genre === "kindervoorstellingen";
    const stuk = voorstellingen.find((v) => (isStuk(v.genre) || isStuk(r.genre)) && (kind || v.genre === "kindervoorstellingen" ? v.genre === r.genre && kinderSleutel(v.titel) === kinderSleutel(r.titel) : zelfdeTitel(v.titel, r.titel)) && overlap(v));
    if (stuk) {
      stuk.artiesten = [...new Set([...stuk.artiesten, ...artiestIdsVanRecord])];
      if (stuk.artiesten.length) delete stuk.theater;
      return stuk.id;
    }
  }
  const match = voorstellingen.find((v) => {
    if (!zelfdeSet(v.artiesten, artiestIdsVanRecord)) return false;
    if (!artiestIdsVanRecord.length && v.theater !== theaterId) return false;
    return zelfdeTitel(v.titel, r.titel);
  });
  if (match) return match.id;
  const basis = [slug([...artiestIdsVanRecord.map((a) => artiesten.find((x) => x.id === a).naam), r.titel].join(" ")) || "voorstelling",
    artiestIdsVanRecord.length ? "" : theaterId].filter(Boolean).join("-");
  const id = uniekId(basis, voorstellingIds);
  const nieuw = { id, titel: r.titel, artiesten: artiestIdsVanRecord, genre: GENRES[r.genre] ? r.genre : "cabaret" };
  // Clubavonden zonder vaste artiest horen bij één zaal.
  if (!artiestIdsVanRecord.length) nieuw.theater = theaterId;
  voorstellingen.push(nieuw);
  return id;
}

// Artiestnamen uit bronnen opschonen:
// "Lisa Ostermann (reprise)" -> "Lisa Ostermann", "Jimmy Carr - Laughs funny" -> "Jimmy Carr",
// "Alex Ploeg, Pepijn Schoneveld en Christine de Boer" -> drie artiesten, en aliassen toepassen.
function opgeschoondeArtiesten(namen) {
  const uit = [];
  for (const ruw of namen) {
    // "Kobra theaterproducties | Thijs van de Meeberg": de producent ervoor valt weg, de artiest blijft.
    // "TIP van de Lindenberg: Grof Geschud" (Stadsschouwburg Nijmegen): een reeks vooraan, de artiest erachter.
    let n = netteNaam(String(ruw).trim().replace(/^[^|]*\b(theater)?producties?\s*\|\s*(?=\S)/i, "").replace(/^tip van de lindenberg\s*:\s*/i, ""))
      .replace(/\s*[(\[]\s*(reprise|try[ -]?out|premi[eè]re|derni[eè]re|herneming)\s*[)\]]\s*$/i, "").replace(/\s*\(\d{1,2}\+\)\s*$/, "")
      .replace(/\s*:\s+.*$|\s+[-–|]\s+.*$/, "")
      .replace(/,?\s+e\.?\s?a\.?$/i, "")
      .trim();
    if (!n) continue;
    // Een alias voor de hele naam gaat voor het splitsen op komma's ("Het leven is kort, net als ik!" is een titel
    // op de plek van de artiest: de alias maakt er Eva Eikhout van).
    const heel = aliasOpSleutel.get(slug(n)) || aliasOpSleutel.get(slug(n.replace(/[!?.]+$/, "")));
    if (heel) { uit.push(...heel); continue; }
    const delen = n.includes(",") ? n.split(/\s*,\s*|\s+(?:en|&)\s+(?=[^,]*$)/).map((x) => x.replace(/\s*\(mc\)\s*$/i, "").replace(/\s+e\.?\s?a\.?$/i, "").replace(/\.$/, "").trim()).filter(Boolean) : [n];
    for (const d of delen) uit.push(...(aliasOpSleutel.get(slug(d)) || [d]));
  }
  return [...new Set(uit)];
}

// Bekende artiesten die in een stuk tekst genoemd worden ("Met Theo Maassen, Plien & Bianca e.a.").
// Wat na "regie" of "tekst" staat, telt niet: dat zijn makers, geen spelers.
const kaalTekst = (s) => ` ${String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " en ").replace(/[^a-z0-9]+/g, " ").trim()} `;
function bekendeNamenIn(tekst) {
  const t = kaalTekst(String(tekst || "").split(/\b(regie|geregisseerd|tekst|bewerking|vertaling)\b/i)[0]);
  return artiesten.filter((a) => [a.naam, ...(a.ookBekendAls || [])].some((n) => n.length >= 6 && /\s/.test(n) && t.includes(kaalTekst(n)))).map((a) => a.naam);
}

// Toneel en komedie: vaak staat de titel van het stuk op de plek van de artiest en de rolverdeling of
// een omschrijving als titel ("Ratatatata!" / "Met Theo Maassen, Plien & Bianca e.a."). Dan wordt het
// stuk de titel en spelen de bekende artiesten uit de rolverdeling mee. Een gezelschap als titel
// ("Silence of the Dogs" / "Het Zuidelijk Toneel") is omgedraaid.
// Een hele rolverdeling als artiesten ("Bianca Krijgsman, Theo Maassen, Rop Verheijen e.a.") wordt
// teruggebracht tot de bekende artiesten erin; acteurs die we verder niet kennen krijgen geen pagina.
// Kindervoorstellingen (sinds november 2026) gedragen zich als toneel: het stuk is de voorstelling, het
// gezelschap of de cast de "artiest". Zie isStuk(); de leeftijd ("(6+)", "| 3+", "(2 t/m 5 jaar)") staat
// bij de zaal en hoort niet in de titel of de naam.
const isStuk = (genre) => genre === "komedie" || genre === "kindervoorstellingen";
// Sleutel om hetzelfde kinderstuk bij verschillende zalen te herkennen: zonder "de musical" of "naar het
// boek van ..." erachter ("Juf Braaksel: De Musical" = "Juf Braaksel De Musical naar het boek van Carry Slee").
const kinderSleutel = (t) => slug(String(t || "").replace(/\s+naar (het|de|een)\b.*$/i, "").replace(/[\s:,–-]*\b(de|the)?\s*musical\s*$/i, "")).replace(/-/g, "");
const zonderLeeftijd = (t) => String(t || "")
  .replace(/\s*[(\[][^()\[\]]*\d[^()\[\]]*(\+|jaar|jr\b|maand)[^()\[\]]*[)\]]/gi, "")
  .replace(/\s*\(\s*\d{1,2}\s*(t\/m|-|–)\s*\d{1,3}\s*(mnd|maanden)?\s*\)/gi, "")
  .replace(/\s+\d{1,2}\s*[-–]\s*\d{1,3}\s*(jaar|jr)\.?\s*$/i, "")
  .replace(/\s*[|–-]?\s*\b\d{1,2}([,.]\d)?\s*\+(\s*(en|&)\s*\d{1,2}\s*\+)*\s*$/i, "")
  .replace(/\s*\|\s*(bijgeboekt|extra voorstelling|wegens succes[^|]*)!?\s*$/i, "")
  .replace(/^\s*(van |voor kinderen (van|tot) )?\d+([,.]\d+)?\s*((t\/m|tot|-|–)\s*\d+([,.]\d+)?\s*)?(jaar|maanden)(\s*en ouder)?\s*$/i, "").replace(/\s*[|–-]\s*$/, "").trim();
// Bij kindervoorstellingen is de voorstelling (het stuk) de hoofdzaak; zalen zetten de titel, het
// gezelschap, de cast of een omschrijving wisselend in het artiest- en het titelveld. kinderOpOrde()
// maakt daar één lijn van: titel = de voorstelling, artiest = het gezelschap of het merk (Woezel & Pip),
// of geen artiest. Hetzelfde stuk bij verschillende zalen wordt daarna één voorstelling (stap 2c-2).
// Gezelschappen en makers van kindervoorstellingen die zalen op de plek van de titel zetten (zoals
// "Gewoontedieren" / "Percossa"); december 2026 nagelopen, verzoek van de eigenaar.
const GEZELSCHAP = /\b(theater|theatre|producties|productions|company|compagnie|collectief|gezelschap|studios?|toneel\w*|dans|media|ensemble|tg(?=\.)|orkest|philharmonie|opera|hetpaleis|horde|laagland|sonnevanck|artemis|wunderbaum|filiaal|houten huis|meneer monster|van hoorne|klein amsterdam|lil ones|plan-d|kik productions|entertainment|events|stichting|mediadome|jaski & groenteman|theaterhuis|\w+theater$|danstheater aya|staatsopera|introdans|percossa|oortwolk|hoge fronten|sterke verhalen|grote mensen$|knars|de zaak a|lab lento|jan sobrie|sibran sampers|the ruggeds|canti vaganti|louise baduel|laika|nigel otermans|oorkaan|donnie stories|daalruit|ministerie van onverrichter zake|deschonecompanie|lloydscompany|krulmuziek|cie\b|groen & van lien|judith nab|marcel barelli|kid koala|kapitein winokio|leo petersen|tafel van vijf|movedbymatter|kopergietery|thomas van caeneghem|the100hands|efrem stein|goele denil|huub cooijmans|mark van vliet|garage tdi|bram van beusekom|muziekdocenten)\b/i;
// Reeksen en festivals van zalen zijn geen maker: "Anansi de Spin" / "Prentenboekjesfestival",
// "PEUTERFESTIVAL | nijntje op de fiets", "NTW: Meneer Monster". Ze vallen weg uit naam en titel.
const REEKS = "onderdeel van het (prentenboekjes|peuter)festival!?|prentenboekjesfestival!?|peuter ?kleuter ?festival|peuterfestival(\\s*-\\s*[^|]+)?|peuter ?kleuter ?pret|peuterpret|nationaal theaterweekend( \\d{4})?|nat\\. theaterweekend|ntw|caat peutercaf[eé]|caf[eé] peuter|theaterlab|muziektheater blind date|theatercollege blind date|alleen voor kinderen\\.? ouders zijn verboden!?";
const IS_REEKS = new RegExp(`^(${REEKS})$`, "i");
const zonderReeks = (t) => String(t || "").replace(/\s+onderdeel van het (prentenboekjes|peuter)festival!?\s*$/i, "").replace(new RegExp(`^\\s*(${REEKS})(\\s*[|:–-]\\s*|\\s+met\\s+)`, "i"), "").replace(new RegExp(`\\s*[|–-]\\s*(${REEKS})\\s*$`, "i"), "").trim();
// Opgeslagen kindervoorstellingen met een reeks of de titel zelf als artiest ("Prentenboekjesfestival" /
// "Anansi de Spin") trekken anders de nieuwe avonden weer naar zich toe: daar gaat die artiest af.
{
  const naamVan = new Map(artiesten.map((a) => [a.id, a.naam]));
  for (const v of voorstellingen) {
    if (v.genre !== "kindervoorstellingen") continue;
    // Een gezelschap als titel en het stuk als artiest ("Waar je uitkomt als je weggaat" / "The100Hands").
    const enige = v.artiesten.length === 1 ? naamVan.get(v.artiesten[0]) || "" : "";
    if (enige && GEZELSCHAP.test(v.titel || "") && !GEZELSCHAP.test(enige) && !/^([Mm]et|[Dd]oor|[Vv]oor) /.test(v.titel)) {
      if (process.env.KINDER_LOG) console.log("omgedraaid:", enige, "|", v.titel);
      const gezelschap = slug(v.titel);
      v.titel = netteHoofdletters(zonderLeeftijd(enige)); v.artiesten = naamVan.has(gezelschap) ? [gezelschap] : []; continue;
    }
    if (IS_REEKS.test(v.titel || "") && v.artiesten.length === 1) { v.titel = netteHoofdletters(zonderLeeftijd(naamVan.get(v.artiesten[0]) || v.titel)); v.artiesten = []; }
    v.artiesten = v.artiesten.filter((id) => { const n = naamVan.get(id) || ""; return !IS_REEKS.test(n) && slug(zonderLeeftijd(n)) !== slug(v.titel); });
  }
}
const OMSCHRIJVING = { test: (t) => /^(de |een )?(musical|theatershow|voorstelling|familievoorstelling|kindervoorstelling|familiemusical|show|theaterconcert)$|^(gebaseerd|naar het|naar de|met |door |voor |over |een )|\bjaar\b/i.test(t) || /^\p{Ll}/u.test(t) };
const isCast = (t) => !GEZELSCHAP.test(t) && (/,|\be\.?\s?v?\.?a\.?$/i.test(t) || /^\p{Lu}\S* \p{Lu}\S*( [\p{L}']+)*( en | & )\p{Lu}/u.test(t));
function kinderOpOrde(r, ruw) {
  let a = zonderLeeftijd(zonderReeks(ruw || "")), t = zonderLeeftijd(zonderReeks(r.titel));
  if (IS_REEKS.test(a)) a = "";
  if (IS_REEKS.test(t)) t = "";
  // "De dinoshow | A.vontura Silent Disco Theater" in één veld, zonder (bruikbare) andere kant.
  for (const veld of ["a", "t"]) {
    const delen = (veld === "a" ? a : t).split(/\s+\|\s+/);
    const anders = veld === "a" ? t : a;
    if (delen.length === 2 && !anders && GEZELSCHAP.test(delen[1]) !== GEZELSCHAP.test(delen[0])) {
      const [g, st] = GEZELSCHAP.test(delen[1]) ? [delen[1], delen[0]] : [delen[0], delen[1]];
      a = g; t = st;
    }
  }
  let titel = t, maker = a;
  if (!t && !a) [titel, maker] = [zonderLeeftijd(r.titel), ""];
  else if (slug(a) === slug(t)) [titel, maker] = [t, ""];
  else if (!t || OMSCHRIJVING.test(t) && t.length < 25 && /musical|show|voorstelling/i.test(t)) [titel, maker] = [a, ""]; // "Aladdin" / "De Musical"
  else if (!a) [titel, maker] = [t, ""];
  else if (GEZELSCHAP.test(t) && !GEZELSCHAP.test(a) && !/^([Mm]et|[Dd]oor|[Vv]oor) /.test(t)) [titel, maker] = [a, t];
  else if (GEZELSCHAP.test(a) && !GEZELSCHAP.test(t)) [titel, maker] = [t, a];
  else if (OMSCHRIJVING.test(a) || a.length > 45) [titel, maker] = [t, ""];
  else if (slug(a).startsWith(slug(t))) [titel, maker] = [a, t]; // "Juf Roos gaat op vakantie" / "Juf Roos"
  else if ((/^\p{Ll}/u.test(t) || /^(gaat|gaan|heeft|hebben|bouwen|bouwt|is|zijn|viert|vieren|maakt|maken|zoekt|zoeken|wil|willen)\b/i.test(t)) && t.length < 40) [titel, maker] = [`${a} ${t[0].toLowerCase()}${t.slice(1)}`, ""]; // "Buurman en Buurman" / "bouwen een feestje"
  else if (OMSCHRIJVING.test(t) || t.length > 45 || isCast(t)) [titel, maker] = [a, ""];
  r.titel = netteHoofdletters(titel);
  // Een gezelschap blijft één naam ("Maas theater en dans & Acteursgroep Wunderbaum"), tenzij aliassen.json iets anders zegt.
  r.artiesten = maker ? aliasOpSleutel.get(slug(maker)) || [netteNaam(maker)] : [];
}

// Geen voorstelling: voorleesuurtjes, workshops en dergelijke uit de jeugdagenda van een zaal.
const GEEN_KINDERVOORSTELLING = /voorle[ez]|babybieb|workshop|cursus|knutsel|speurtocht|rondleiding|lezing|open dag|\bles(sen)?\b|kinderfeestje|vakantieweek|spelinstuif/i;

function stukOpOrde(r, ruweArtiest) {
  // Een "artiest" die via aliassen.json wegvalt ("Lift": []), is hier waarschijnlijk de titel van het stuk.
  if (!r.artiesten.length && ruweArtiest && bekendeNamenIn(r.titel).length) r.artiesten = [ruweArtiest];
  const plaatsen = (titel, artiesten) => { r.titel = netteHoofdletters(titel.replace(/[\u200b-\u200d\ufeff]/g, "").trim()); r.artiesten = artiesten; };
  if (r.artiesten.length > 1) {
    const bekend = [...new Set(r.artiesten.flatMap((n) => isBekend(n) ? [n] : bekendeNamenIn(n)))];
    r.artiesten = bekend.length ? bekend : bekendeNamenIn(r.artiesten.join(", "));
    r.titel = netteHoofdletters(r.titel);
    return;
  }
  if (r.artiesten.length !== 1) return void (r.titel = netteHoofdletters(r.titel));
  const [a] = r.artiesten;
  // Bekende namen in de "titel" gaan voor: dan is de "artiest" het stuk ("Lift" / "Komedie met Jelka van Houten ...").
  const inTitel = bekendeNamenIn(r.titel).filter((n) => slug(n) !== slug(a));
  if (inTitel.length && !bekendeNamenIn(a).length) return plaatsen(a, inTitel);
  // Een omschrijving of rolverdeling als titel ("De nieuwe romantische comedy", "Met regie van ...").
  if (/^(met|regie|komedie|een|de nieuwe)\b|\bregie\b|,.*,|\be\.\s?a\.?$/i.test(r.titel)) return plaatsen(a, []);
  if (isBekend(a)) return void (r.titel = netteHoofdletters(r.titel));
  const inArtiest = bekendeNamenIn(a);
  if (inArtiest.length) return plaatsen(r.titel, inArtiest);
  if (/toneel|theater|gezelschap|producties/i.test(r.titel)) return plaatsen(a, [r.titel]);
  r.titel = netteHoofdletters(r.titel);
}

// Oude voorstellingen met een omschrijving als titel ("komedie met Jelka van Houten ..."): weg als ze
// alleen komende speeldata hebben; de bronnen leveren die zo meteen opnieuw, nu met de goede titel.
{
  const vandaagNu = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });
  const oud = new Set(speeldata.filter((sd) => sd.datum < vandaagNu).map((sd) => sd.voorstelling));
  const weg = new Set(voorstellingen.filter((v) => /^(komedie|blijspel|klucht) met\b/i.test(v.titel) && !oud.has(v.id)).map((v) => v.id));
  voorstellingen.splice(0, voorstellingen.length, ...voorstellingen.filter((v) => !weg.has(v.id)));
  speeldata = speeldata.filter((sd) => !weg.has(sd.voorstelling));
}

// ---------- Samenvoegen per bron ----------

// Hoe de zalen een voorstelling labelen: voorstelling-id -> { genre: Set(theater-ids) }. Elke zaal telt
// één keer, hoe vaak de voorstelling daar ook speelt; het genre dat de meeste zalen noemen, wint (stap 2d).
// Speellijsten tellen niet mee: die noemen geen genre (altijd "cabaret").
const genreStemmen = new Map();
// Voorstellingen die een bron Engelstalig noemt (`taal: "en"` in een record, zoals bij UICF): stap 2d-4.
const engelsVanBron = new Set();
const stem = (vId, genre, theaterId) => {
  if (!genreStemmen.has(vId)) genreStemmen.set(vId, {});
  const st = genreStemmen.get(vId);
  (st[genre] ||= new Set()).add(theaterId);
};

// Leidende speellijst: avonden van dezelfde artiest(en), op dezelfde dag en in dezelfde plaats, uit een
// theaterbron met een andere titel krijgen de titel van de speellijst. Heeft de speellijst die dag meer
// voorstellingen van de artiest (twee in Gent), dan de titel die het meest op die van de zaal lijkt.
const woorden = (t) => new Set(slug(t).split("-").filter((w) => w.length > 2));
function herschik(r, ids, bestand, bronRecord) {
  const plaats = slug(netPlaats(r.theater.plaats));
  const zelfdeDag = bestand.speeldata.filter((x) => x.datum === r.datum && slug(netPlaats(x.theater?.plaats || "")) === plaats && x.titel && (x.artiesten || []).every((n) => ids.includes(zorgVoorArtiest(n))));
  for (const s of speeldata) {
    if (s.datum !== r.datum || speellijstBronnen.has(s.herkomst) || slug(theaterOpId.get(s.theater)?.plaats) !== plaats) continue;
    const v = voorstellingen.find((x) => x.id === s.voorstelling);
    if (!v || !zelfdeSet(v.artiesten, ids)) continue;
    // Try-out of première volgens de speellijst, als de zaal niets noemt.
    const eigen = zelfdeDag.find((x) => zelfdeTitel(x.titel, v.titel)) || (zelfdeDag.length === 1 ? zelfdeDag[0] : null);
    if (eigen === bronRecord && bronRecord.soort && !s.soort) { s.soort = bronRecord.soort; soortOvergenomen++; }
    if (zelfdeDag.some((x) => zelfdeTitel(x.titel, v.titel))) continue;
    const score = (x) => [...woorden(x.titel)].filter((w) => woorden(v.titel).has(w)).length;
    const beste = [...zelfdeDag].sort((a, b) => score(b) - score(a))[0];
    if (beste !== bronRecord) continue;
    s.voorstelling = zorgVoorVoorstelling(r, ids, s.theater);
    herschikt++;
  }
}
let herschikt = 0, soortOvergenomen = 0;

const stats = [], bronStats = [];
// Recensies per voorstelling uit alle bronnen: voorstelling-id -> Map(bron|medium -> recensie).
const recensieKandidaten = new Map();
// Citaten die een theater expliciet bij een andere voorstelling zet ("NRC over Team Solo"):
// die weren we ook op pagina's die het niet zeggen.
const citatenElders = new Set();
const citaatSleutel = (c) => slug(c).slice(0, 40);
// Bron-ids van de speellijstbestanden, en welke bestanden in deze run al verwerkt zijn.
const speellijstBronnen = new Set(bronFiles.filter(isSpeellijst).map((f) => JSON.parse(readFileSync(join(dataDir, "bronnen", f), "utf8")).bron));
const verwerkt = new Set();
for (const f of bronFiles) {
  const bestand = JSON.parse(readFileSync(join(dataDir, "bronnen", f), "utf8"));
  for (const t of bestand.theaters || []) {
    // De bron weet waar haar eigen zaal staat: een verbeterde plaats of land neemt ze mee.
    const bekend = theaterOpId.get(t.id);
    if (bekend && t.plaats && (bekend.plaats !== t.plaats || bekend.land !== t.land)) Object.assign(bekend, { plaats: t.plaats, land: t.land || bekend.land });
    zorgVoorTheater(t);
  }

  // Vorige vondsten van deze bron vanaf de ophaaldatum vervangen; oudere blijven als archief.
  const voor = speeldata.length;
  speeldata = speeldata.filter((s) => s.herkomst !== bestand.bron || s.datum < bestand.opgehaald);
  const vervangen = voor - speeldata.length;

  // Ook hier niet de oude vondsten van een speellijst die later in deze run nog komt.
  const sleutels = new Set(speeldata.filter((s) => !speellijstBronnen.has(s.herkomst) || verwerkt.has(s.herkomst) || s.herkomst === bestand.bron).map((s) => [s.voorstelling, s.theater, s.datum, s.tijd || ""].join("|")));
  // Bij een speellijst: welke artiest al op welke datum in welke plaats staat (uit de theaterbronnen).
  const alBekend = new Set();
  if (bestand.soort === "speellijst") {
    const vOpId = new Map(voorstellingen.map((v) => [v.id, v]));
    // Niet de oude vondsten van een speellijst die later in deze run nog komt: die vervalt dan misschien
    // (bijv. een artiest die van speellijsten.json naar fris.json is verhuisd).
    for (const s of speeldata) if (!speellijstBronnen.has(s.herkomst) || verwerkt.has(s.herkomst)) for (const a of vOpId.get(s.voorstelling)?.artiesten || []) alBekend.add(`${a}|${slug(theaterOpId.get(s.theater)?.plaats)}|${s.datum}`);
  }
  let dubbel = 0;
  let nieuw = 0, handmatigVervangen = 0;
  for (const bronRecordRuw of bestand.speeldata) {
    // Een status in de titel ("We zien het wel even - GEANNULEERD", "(geannuleerd)"): weg uit de titel, wel de status.
    // Anders wordt het een losse voorstelling met "geannuleerd" in naam en adres (november 2026, Hokjesdenker).
    const STATUS_IN_TITEL = /\s*(?:[(\[]\s*(?:geannuleerd|afgelast|gecanceld)\s*[)\]]|(?:^|\s+[-–|:]\s*)(?:geannuleerd|afgelast|gecanceld))\s*$/i;
    const bronRecord = STATUS_IN_TITEL.test(bronRecordRuw.titel || "")
      ? { ...bronRecordRuw, titel: bronRecordRuw.titel.replace(STATUS_IN_TITEL, "").trim(), status: "geannuleerd" }
      : bronRecordRuw;
    // Vangnet voor alle bronnen: geen titels of namen in KAPITALEN, geen losse punt aan het eind.
    const r = {
      ...bronRecord,
      titel: netteHoofdletters(String(bronRecord.titel || "")
        .replace(/\s*[(\[]\s*(reprise|try[ -]?out|premi[eè]re|derni[eè]re|herneming)\s*[)\]]\s*$/i, "")
        .replace(/\s+[-–|]\s*(reprise|try[ -]?out|premi[eè]re|derni[eè]re|herneming)\s*$/i, "")
        .replace(/[\u200b-\u200d\ufeff]/g, "").replace(/\.$/, "").replace(/^speelt\s+/i, "").trim()) || bronRecord.titel,
      soort: bronRecord.soort ?? (/\b(herneming|reprise)\b/i.test(bronRecord.titel || "") ? "reprise" : null),
      artiesten: opgeschoondeArtiesten(bronRecord.artiesten || []),
    };
    if (r.genre === "kindervoorstellingen") {
      if (GEEN_KINDERVOORSTELLING.test(`${(bronRecord.artiesten || []).join(" ")} ${bronRecord.titel || ""}`)) continue;
      kinderOpOrde(r, (bronRecord.artiesten || []).join(" & "));
      if (!r.titel) continue;
    }
    // Nog eens kijken of artiest en titel omgedraaid zijn, nu met alle artiesten uit alle bronnen
    // ("CabaRock De Liefde!" / "Jim de Groot & Sebas Wolfensberger").
    const ruweArtiest = bronRecord.artiesten?.length === 1 ? (r.genre === "kindervoorstellingen" ? zonderLeeftijd(bronRecord.artiesten[0]) : bronRecord.artiesten[0]) : null;
    if (ruweArtiest && r.genre !== "kindervoorstellingen") {
      const { artiest, titel } = artiestOfTitel(ruweArtiest, r.titel);
      if (artiest !== ruweArtiest) { r.titel = titel; r.artiesten = opgeschoondeArtiesten([artiest]); }
    }
    // Geen artiest, maar de namen vooraan in de titel ("Najib & Roué – Alles is comedy", Goudse Schouwburg):
    // is het deel vóór het streepje een bekende artiest of een alias, dan is dat de artiest.
    if (!r.artiesten.length && !isStuk(bronRecord.genre)) {
      const m = r.titel.match(/^(.+?)\s+[–—-]\s+(.+)$/);
      if (m && (aliasOpSleutel.has(slug(m[1])) || isBekend(m[1]))) { r.artiesten = opgeschoondeArtiesten([m[1]]); r.titel = m[2]; }
    }
    // Geen artiest en de titel is precies een bekende artiest of alias ("Cabarestafette", Parktheater).
    // Niet bij kindervoorstellingen: daar is de titel het stuk (kinderOpOrde).
    if (r.genre !== "kindervoorstellingen" && !r.artiesten.length && r.titel && (aliasOpSleutel.has(slug(r.titel)) || isBekend(r.titel))) { r.artiesten = opgeschoondeArtiesten([r.titel]); r.titel = ""; r.zonderTitel = true; }
    // Toneel en komedie hebben hun eigen opruimregels (stukOpOrde); de regels hieronder zijn voor cabaret.
    if (r.genre === "kindervoorstellingen") { /* al op orde (kinderOpOrde) */ }
    else if (isStuk(r.genre) || /^(komedie|blijspel|klucht)\b/i.test(r.titel)) stukOpOrde(r, ruweArtiest);
    // "Eigenlijk" / "Viggo Waas, Eddie B. Wahr & Kees van der Vooren": een namenlijst als titel en een
    // onbekende "artiest" (of één los woord) zijn omgedraaid.
    else if (r.artiesten.length === 1 && (!isBekend(r.artiesten[0]) || !/\s/.test(r.artiesten[0])) && /^[^,]+(, [^,]+)+ (&|en) [^,]+$/.test(r.titel)) {
      [r.titel, r.artiesten] = [r.artiesten[0], opgeschoondeArtiesten([r.titel])];
    }
    // Een rolverdeling als titel ("Paul de Leeuw, Annick Boer e.a.") betekent: de "artiest" is de titel.
    if (!isStuk(r.genre) && !/^(komedie|blijspel|klucht)\b/i.test(r.titel) && r.artiesten.length === 1 && /(,.*,|\be\.a\.?$|\bea$)/i.test(r.titel)) {
      r.titel = r.artiesten[0];
      r.artiesten = [];
    }
    // Staat die voorstelling elders als "artiest" in de agenda ("Vrouwejaars 2026", "We zijn toch familie"),
    // dan hoort deze avond daarbij in plaats van een losse voorstelling per zaal.
    if (r.genre !== "kindervoorstellingen" && !r.artiesten.length && r.titel && (aliasOpSleutel.has(slug(r.titel)) || isBekend(r.titel))) { r.artiesten = opgeschoondeArtiesten([r.titel]); r.titel = ""; r.zonderTitel = true; }
    // Verbeteringen (voorstelling-correcties.json): andere schrijfwijzen van een titel worden één voorstelling.
    // "naar": "" betekent: zonder titel (de naam is de voorstelling); "leeg": false laat avonden zonder titel met rust.
    for (const c of correcties.titels || []) {
      if (!r.artiesten.some((n) => slug(n) === slug(c.artiest))) continue;
      if ((!r.titel && c.leeg !== false) || (r.titel && c.van.some((t) => slug(t) === slug(r.titel)))) {
        r.titel = c.naar;
        if (c.naar) delete r.zonderTitel; else r.zonderTitel = true;
      }
    }
    if (r.theater?.zoeken) {
      // Speellijst: dezelfde artiest op dezelfde dag in dezelfde plaats staat er al via het theater.
      const ids = (r.artiesten || []).map((n) => zorgVoorArtiest(n));
      if (ids.some((a) => alBekend.has(`${a}|${slug(netPlaats(r.theater.plaats))}|${r.datum}`))) {
        // Een leidende speellijst (impresariaat, bijv. Bunker) weet de juiste titel: de avond die een zaal
        // onder een andere titel heeft, gaat naar de voorstelling met de titel van de speellijst.
        if (bestand.leidend && r.titel) herschik(r, ids, bestand, bronRecord);
        dubbel++; continue;
      }
      if (!r.titel) { r.titel = r.artiesten.join(" & "); r.zonderTitel = true; }
    }
    const theater = doelTheater(typeof r.theater === "string" ? theaterOpId.get(r.theater) : r.theater?.zoeken ? zoekTheater(r.theater) : zorgVoorTheater(r.theater));
    if (!theater) {
      controleren.push({ bron: bestand.bron, reden: `onbekend theater "${r.theater}"`, record: r });
      continue;
    }
    const aIds = (r.artiesten || []).map((n) => zorgVoorArtiest(n));
    const vId = zorgVoorVoorstelling(r, aIds, theater.id);
    if (bestand.soort !== "speellijst" && GENRES[r.genre]) stem(vId, r.genre, theater.id);
    if (r.taal === "en" || bronRecord.taal === "en") engelsVanBron.add(vId);
    for (const ruw of bestand.recensies?.[r.bron] || []) {
      const rc = recensie(ruw.over ? `${ruw.medium} over ${ruw.over}` : ruw.medium, ruw.citaat, ruw.sterren);
      if (!rc) continue;
      if (rc.over && !zelfdeTitel(rc.over, r.titel)) { citatenElders.add(citaatSleutel(rc.citaat)); continue; }
      delete rc.over;
      if (!recensieKandidaten.has(vId)) recensieKandidaten.set(vId, new Map());
      recensieKandidaten.get(vId).set(`${r.bron}|${rc.medium}`, { ...rc, bron: r.bron });
    }

    // Handmatige invoer voor dezelfde avond, zaal en artiest maakt plaats.
    const v = voorstellingen.find((x) => x.id === vId);
    speeldata = speeldata.filter((s) => {
      if (s.herkomst || s.theater !== theater.id || s.datum !== r.datum) return true;
      const sv = voorstellingen.find((x) => x.id === s.voorstelling);
      const zelfde = sv && (sv.id === vId || (aIds.length && sv.artiesten.some((a) => aIds.includes(a))));
      if (zelfde) handmatigVervangen++;
      return !zelfde;
    });

    const key = [vId, theater.id, r.datum, r.tijd || ""].join("|");
    if (sleutels.has(key)) continue;
    sleutels.add(key);
    const s = {
      voorstelling: vId, theater: theater.id, datum: r.datum, tijd: r.tijd ?? null,
      status: r.status || "gepland", soort: r.soort ?? null, bron: r.bron,
      opgehaald: r.opgehaald || bestand.opgehaald, herkomst: bestand.bron,
    };
    if (r.opmerking) s.opmerking = r.opmerking;
    speeldata.push(s);
    nieuw++;
    if (!v.artiesten.length && !r.titel) controleren.push({ bron: bestand.bron, reden: "voorstelling zonder artiest en titel", record: r });
  }
  bronStats.push({ bron: bestand.bron, naam: bestand.naam, opgehaald: bestand.opgehaald, speeldata: nieuw, vorige: vervangen, dubbel });
  verwerkt.add(bestand.bron);
  stats.push(`${bestand.naam}: ${nieuw} speeldata (${vervangen} vorige vervangen${handmatigVervangen ? `, ${handmatigVervangen} handmatige vervangen` : ""}${dubbel ? `, ${dubbel} al bekend via het theater` : ""})`);
}

// ---------- Opruimen ----------

// 1. Bestaande artiesten samenvoegen: aliassen ("Ayoub" -> "Ayoub Kharkhach") en tikfouten
//    (één letter verschil in een lange naam). Verwijzingen in voorstellingen gaan mee.
const vervang = new Map(); // oud artiest-id -> [nieuwe ids]
for (const a of [...artiesten]) {
  const doel = aliasOpSleutel.get(slug(a.naam));
  if (doel && !(doel.length === 1 && slug(doel[0]) === slug(a.naam))) vervang.set(a.id, doel.map((n) => zorgVoorArtiest(n)));
}
const opLengte = [...artiesten].sort((x, y) => y.naam.length - x.naam.length || x.id.localeCompare(y.id));
for (let i = 0; i < opLengte.length; i++) {
  const a = opLengte[i], ac = slug(a.naam).replace(/-/g, "");
  if (ac.length < 10 || vervang.has(a.id)) continue;
  for (let j = i + 1; j < opLengte.length; j++) {
    const b = opLengte[j], bc = slug(b.naam).replace(/-/g, "");
    if (vervang.has(b.id) || Math.abs(ac.length - bc.length) > 1 || afstand(ac, bc) > 1) continue;
    vervang.set(b.id, [a.id]); // de langere schrijfwijze blijft ("Ostermann" boven "Osterman")
  }
}
for (const v of voorstellingen) {
  v.artiesten = [...new Set(v.artiesten.flatMap((id) => vervang.get(id) || [id]))];
}

// 2. Voorstellingen die nu dezelfde artiesten en (bijna) dezelfde titel hebben, worden één.
const naarVoorstelling = new Map();
for (let i = 0; i < voorstellingen.length; i++) {
  const v = voorstellingen[i];
  if (naarVoorstelling.has(v.id)) continue;
  for (let j = i + 1; j < voorstellingen.length; j++) {
    const w = voorstellingen[j];
    if (naarVoorstelling.has(w.id) || !zelfdeSet(v.artiesten, w.artiesten)) continue;
    if (!v.artiesten.length && v.theater !== w.theater) continue;
    if (zelfdeTitel(v.titel, w.titel)) naarVoorstelling.set(w.id, v.id);
  }
}
if (naarVoorstelling.size) {
  const gezien = new Set();
  speeldata = speeldata
    .map((s) => (naarVoorstelling.has(s.voorstelling) ? { ...s, voorstelling: naarVoorstelling.get(s.voorstelling) } : s))
    .filter((s) => {
      const k = [s.voorstelling, s.theater, s.datum, s.tijd || ""].join("|");
      if (gezien.has(k)) return false;
      gezien.add(k);
      return true;
    });
}

// 2b. Recensies bij de voorstelling. Per krant tellen de theaterpagina's: de sterren die de meeste
//     pagina's noemen, winnen (een pagina met een citaat over een vorige voorstelling telt zo minder mee).
//     Kranten die deze keer niet gevonden zijn, blijven staan.
const recensiesPer = new Map();
for (const [vId, kandidaten] of recensieKandidaten) {
  const doel = naarVoorstelling.get(vId) || vId;
  if (!recensiesPer.has(doel)) recensiesPer.set(doel, []);
  recensiesPer.get(doel).push(...kandidaten.values());
}
const eersteDatum = new Map();
for (const s of speeldata) if (!eersteDatum.has(s.voorstelling) || s.datum < eersteDatum.get(s.voorstelling)) eersteDatum.set(s.voorstelling, s.datum);
// Nog te spelen try-outs of première: de voorstelling is nog niet besproken, dus recensies op de
// theaterpagina gaan over een vorig programma (bijv. "Wildbloei" bij "Revue Revanche").
const vandaag = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });
const nogNietBesproken = new Set(speeldata.filter((s) => s.datum >= vandaag && (s.soort === "try-out" || s.soort === "première")).map((s) => s.voorstelling));
for (const v of voorstellingen) {
  if (nogNietBesproken.has(v.id)) { delete v.recensies; continue; }
  // Een voorstelling met een jaartal ("Oudejaarsconference 2026") die nog niet gespeeld is, kan nog
  // geen recensies hebben: wat op de theaterpagina staat, gaat over een vorig jaar.
  // Bestaande recensies zonder dat jaar in het citaat vallen ook af.
  const jaar = v.titel.match(/\b(20\d\d)\b/)?.[1];
  if (jaar && (eersteDatum.get(v.id) || "") > vandaag) { delete v.recensies; continue; }
  const kandidaten = recensiesPer.get(v.id)
    ?.filter((k) => !citatenElders.has(citaatSleutel(k.citaat)))
    // Bij een titel met jaartal alleen citaten die dat jaar noemen; de rest gaat over een andere editie.
    ?.filter((k) => !jaar || ((k.citaat.match(/\b20\d\d\b/g) || []).includes(jaar) && !(k.citaat.match(/\b20\d\d\b/g) || []).some((j) => j !== jaar)));
  // Bewaarde recensies krijgen dezelfde schoonmaak van de krantennaam ("De Trouw" -> "Trouw", december 2026).
  if (v.recensies) v.recensies = v.recensies.filter((r) => recensie(r.medium, r.citaat, r.sterren)).map((r) => ({ ...r, medium: recensie(r.medium, r.citaat, r.sterren).medium }))
    .filter((r) => (!jaar || r.citaat.includes(jaar)) && !citatenElders.has(citaatSleutel(r.citaat)));
  if (!kandidaten?.length) { if (v.recensies && !v.recensies.length) delete v.recensies; continue; }
  const perMedium = new Map();
  for (const k of kandidaten) perMedium.set(k.medium, [...(perMedium.get(k.medium) || []), k]);
  const nieuw = [...perMedium].map(([medium, lijst]) => {
    const perSterren = new Map();
    for (const k of lijst) perSterren.set(k.sterren, [...(perSterren.get(k.sterren) || []), k]);
    // Een pagina zonder sterren spreekt een pagina met sterren niet tegen: noemt een pagina sterren,
    // dan tellen alleen de pagina's met sterren (december 2026, David van Rosmalen: twee zalen zonder
    // en SPOT met vijf sterren van de Volkskrant).
    const [sterren, groep] = [...perSterren].sort((a, b) => (a[0] == null) - (b[0] == null) || b[1].length - a[1].length)[0];
    const citaten = new Map();
    for (const k of groep) { const c = slug(k.citaat).slice(0, 60); citaten.set(c, [...(citaten.get(c) || []), k]); }
    const k = [...citaten.values()].sort((a, b) => b.length - a.length)[0][0];
    return { medium, sterren, citaat: k.citaat, bron: k.bron };
  });
  const media = new Set(nieuw.map((r) => r.medium));
  v.recensies = [...nieuw, ...(v.recensies || []).filter((r) => !media.has(r.medium))]
    .sort((a, b) => (b.sterren ?? 0) - (a.sterren ?? 0) || a.medium.localeCompare(b.medium, "nl"));
}

// 2c. Samengevoegde zalen: oude speeldata naar de zaal die blijft, de dubbele zaal weg.
if (Object.keys(ZAAL_SAMEN).length) {
  const gezien = new Set();
  speeldata = speeldata.map((s) => ({ ...s, theater: doelTheater(theaterOpId.get(s.theater))?.id || s.theater })).filter((s) => {
    const k = [s.voorstelling, s.theater, s.datum, s.tijd || ""].join("|");
    if (gezien.has(k)) return false;
    gezien.add(k);
    return true;
  });
  for (const v of voorstellingen) if (v.theater) v.theater = doelTheater(theaterOpId.get(v.theater))?.id || v.theater;
  const weg = new Set(Object.keys(ZAAL_SAMEN).filter((id) => theaterOpId.has(ZAAL_SAMEN[id])));
  theaters.splice(0, theaters.length, ...theaters.filter((t) => !weg.has(t.id)));
}

// 2c-2. Toneel: hetzelfde stuk dat toch op twee plekken terechtkwam (andere zaallabels of spelers),
// samenvoegen tot één voorstelling. Alleen als een van de twee komedie is en de spelers niet botsen.
{
  const opTitel = new Map();
  for (const v of voorstellingen) {
    const k = v.genre === "kindervoorstellingen" ? `kind:${kinderSleutel(v.titel)}` : slug(v.titel);
    if (!opTitel.has(k)) opTitel.set(k, []);
    opTitel.get(k).push(v);
  }
  const komisch = (v) => isStuk(v.genre) || genreStemmen.get(v.id)?.komedie || genreStemmen.get(v.id)?.kindervoorstellingen;
  for (const groep of opTitel.values()) {
    if (groep.length < 2 || !groep.some(komisch)) continue;
    groep.sort((a, b) => b.artiesten.length - a.artiesten.length);
    const [hoofd, ...rest] = groep;
    for (const v of rest) {
      if (v.artiesten.length && hoofd.artiesten.length && !v.artiesten.some((a) => hoofd.artiesten.includes(a))) continue;
      hoofd.artiesten = [...new Set([...hoofd.artiesten, ...v.artiesten])];
      for (const sd of speeldata) if (sd.voorstelling === v.id) sd.voorstelling = hoofd.id;
      for (const [g, zalen] of Object.entries(genreStemmen.get(v.id) || {})) for (const t of zalen) stem(hoofd.id, g, t);
      if (engelsVanBron.has(v.id)) engelsVanBron.add(hoofd.id);
    }
    if (hoofd.artiesten.length) delete hoofd.theater;
  }
  const gezien = new Set();
  speeldata = speeldata.filter((sd) => {
    const k = [sd.voorstelling, sd.theater, sd.datum, sd.tijd || ""].join("|");
    if (gezien.has(k)) return false;
    gezien.add(k);
    return true;
  });
}

// 2d. Genre volgens de meeste zalen (zie genreStemmen); genres die ook vaak genoemd worden, gaan naar ookGenres. Bij een gelijke stand blijft het huidige genre,
// anders gaat komedie voor. Zonder stemmen (alleen via speellijsten) blijft het genre zoals het was.
// Een stuk zonder artiest hoort bij de zaal van zijn eerste speeldatum.
let genreGewijzigd = 0;
for (const v of voorstellingen) {
  const st = genreStemmen.get(v.id);
  if (st && Object.keys(st).length) {
    const voorkeur = (g) => (g === v.genre ? 2 : g === "komedie" ? 1 : 0);
    const [beste] = Object.entries(st).map(([g, zalen]) => [g, zalen.size]).sort((a, b) => b[1] - a[1] || voorkeur(b[0]) - voorkeur(a[0]) || a[0].localeCompare(b[0]));
    if (beste[0] !== v.genre) { v.genre = beste[0]; genreGewijzigd++; }
    // Ook genres: wat minstens een vijfde van de zalen noemt (en minstens twee zalen, behalve bij vier zalen of minder), komt erbij
    // ("cabaret" met ook "stand-up"). Zonder stemmen blijven de ookGenres zoals ze waren.
    const totaal = new Set(Object.values(st).flatMap((z) => [...z])).size;
    const ook = Object.entries(st).filter(([g, zalen]) => g !== v.genre && zalen.size >= totaal / 5 && (zalen.size >= 2 || totaal <= 4)).map(([g]) => g).sort();
    if (ook.length) v.ookGenres = ook; else delete v.ookGenres;
  }
  if (!v.artiesten.length && !theaterOpId.has(v.theater)) v.theater = speeldata.find((s) => s.voorstelling === v.id)?.theater;
}

// 2d-2. Vaste genres (voorstelling-correcties.json, `genres`): een voorstelling die de zalen anders noemen dan
// de artiest ("Vaarwel 2026" van Sjaak Bral is een oudejaarsconference, de zalen zeggen cabaret). Het genre van de
// zalen blijft dan bij ookGenres.
for (const c of correcties.genres || []) {
  const aId = artiesten.find((a) => slug(a.naam) === slug(c.artiest))?.id;
  for (const v of voorstellingen.filter((x) => aId && x.artiesten.includes(aId) && zelfdeTitel(x.titel, c.titel))) {
    // Zonder `genre` alleen extra genres erbij, het hoofdgenre blijft (bijv. satire naast cabaret).
    if (!c.genre) {
      const erbij = [...new Set([...(v.ookGenres || []), ...(c.ookGenres || [])])].filter((g) => g !== v.genre).sort();
      if (JSON.stringify(erbij) !== JSON.stringify(v.ookGenres || [])) { v.ookGenres = erbij; genreGewijzigd++; }
      continue;
    }
    // Met `ookGenres` liggen ook de andere genres vast (Oudejaars-extravaganza: improvisatie en cabaret).
    const ook = new Set(c.ookGenres || [...(v.ookGenres || []), v.genre]);
    ook.delete(c.genre);
    const nieuw = ook.size ? [...ook].sort() : undefined;
    if (v.genre === c.genre && JSON.stringify(v.ookGenres) === JSON.stringify(nieuw)) continue;
    v.genre = c.genre;
    if (nieuw) v.ookGenres = nieuw; else delete v.ookGenres;
    genreGewijzigd++;
  }
}

// 2d-2b. Genreverrijking (data/genre-verrijking.json, december 2026, verzoek van de eigenaar): extra genres die een bron
// met zoveel woorden noemt ("muzikaal cabaret", "satirisch"), voorgesteld door scripts/genre-verrijking.mjs en met het oog
// nagelopen. Alleen erbij als ookGenres; het hoofdgenre blijft. Op id, en anders op artiest en titel (een id kan veranderen).
const verrijking = existsSync(join(dataDir, "genre-verrijking.json")) ? read("genre-verrijking.json") : [];
for (const r of verrijking) {
  const aId = artiesten.find((a) => slug(a.naam) === slug(r.artiest))?.id;
  const v = voorstellingen.find((x) => x.id === r.voorstelling) || voorstellingen.find((x) => aId && x.artiesten.includes(aId) && zelfdeTitel(x.titel, r.titel));
  if (!v) continue;
  const erbij = [...new Set([...(v.ookGenres || []), ...r.ookGenres])].filter((g) => g !== v.genre).sort();
  if (JSON.stringify(erbij) !== JSON.stringify(v.ookGenres || [])) { v.ookGenres = erbij; genreGewijzigd++; }
}

// 2d-3. Elke oudejaarsconference is ook actueel cabaret (verzoek van de eigenaar, november 2026), ook in latere seizoenen.
for (const v of voorstellingen) {
  const genres = [v.genre, ...(v.ookGenres || [])];
  if (genres.includes("oudejaarsconference") && !genres.includes("actueel")) {
    v.ookGenres = [...(v.ookGenres || []), "actueel"].sort();
    genreGewijzigd++;
  }
}

// 2d-4. Engelstalig (genre `engelstalig`, verzoek van de eigenaar 18 december 2026): een voorstelling die een bron
// Engelstalig noemt (UICF), of met English, Engels(talig) of International in de titel ("Start-up Comedy (English)",
// "Chuckle-Up! in English", "Comedy Night International"). Alleen als ookGenres; elke run opnieuw bepaald.
const ENGELS_IN_TITEL = /\b(english|engels|engelstalig|international)\b/i;
for (const v of voorstellingen) {
  const engels = engelsVanBron.has(v.id) || ENGELS_IN_TITEL.test(v.titel || "");
  const heeft = (v.ookGenres || []).includes("engelstalig");
  if (engels === heeft || v.genre === "engelstalig") continue;
  const ook = engels ? [...(v.ookGenres || []), "engelstalig"].sort() : v.ookGenres.filter((g) => g !== "engelstalig");
  if (ook.length) v.ookGenres = ook; else delete v.ookGenres;
  genreGewijzigd++;
}

// 2e. Tournees die in hun geheel een reprise zijn (voorstelling-correcties.json): elke avond zonder soort is een reprise.
let reprises = 0;
for (const c of correcties.reprise || []) {
  const aId = artiesten.find((a) => slug(a.naam) === slug(c.artiest))?.id;
  for (const v of voorstellingen.filter((x) => aId && x.artiesten.includes(aId) && zelfdeTitel(x.titel, c.titel))) {
    for (const s of speeldata) if (s.voorstelling === v.id && !s.soort) { s.soort = "reprise"; reprises++; }
  }
}
if (herschikt || reprises || soortOvergenomen) console.log(`Verbeteringen: ${herschikt} avonden naar de titel van een leidende speellijst, ${soortOvergenomen} keer try-out/première uit die speellijst, ${reprises} avonden als reprise.`);

// 2f. Zaalmeldingen (voorstelling-correcties.json, `zaalmeldingen`, december 2026): wat een zaal zelf over haar eigen
// avonden meldt, gaat voor de bronnen: uitverkocht of juist niet, een avond die er niet zo staat (Gerrie Smits speelt
// in Schiedam niet zijn oudejaarsconference maar staat in de line-up van Stand-up het jaar uit!), of een artiest erbij.
let zaalmeldingen = 0;
for (const c of correcties.zaalmeldingen || []) {
  const aId = c.artiest && artiesten.find((a) => slug(a.naam) === slug(c.artiest))?.id;
  // Met artiest en titel moeten beide kloppen (anders valt bij Gerrie Smits ook Stand-up het jaar uit! weg, waar hij erbij staat).
  const past = (s) => {
    const v = voorstellingen.find((x) => x.id === s.voorstelling);
    return s.theater === c.theater && (!c.datum || s.datum === c.datum) && v && (!c.artiest || v.artiesten.includes(aId)) && (!c.titel || zelfdeTitel(v.titel, c.titel));
  };
  if (c.weg) { const voor = speeldata.length; speeldata = speeldata.filter((s) => !(aId && past(s))); zaalmeldingen += voor - speeldata.length; continue; }
  for (const s of speeldata.filter(past)) {
    if (c.status && s.status !== c.status) { s.status = c.status; zaalmeldingen++; }
    // tijd: het beginuur dat de zaal opgeeft, alleen bij avonden zonder tijd; zonder datum voor al haar avonden
    // (Theaterkerk Wadway: "Onze voorstellingen beginnen om 20.30 uur").
    if (c.tijd && !s.tijd) { s.tijd = c.tijd; zaalmeldingen++; }
    if (c.artiestErbij) {
      const erbij = artiesten.find((a) => slug(a.naam) === slug(c.artiestErbij))?.id, v = voorstellingen.find((x) => x.id === s.voorstelling);
      if (erbij && !v.artiesten.includes(erbij)) { v.artiesten.push(erbij); zaalmeldingen++; }
    }
  }
}
// Een tijd erbij kan twee keer dezelfde avond geven (een zonder en een met tijd uit een andere bron): één houden.
{ const gezien = new Set(); speeldata = speeldata.filter((s) => { const k = [s.voorstelling, s.theater, s.datum, s.tijd].join("|"); if (gezien.has(k)) return false; gezien.add(k); return true; }); }
if (zaalmeldingen) console.log(`Zaalmeldingen: ${zaalmeldingen} aanpassingen.`);

// 3. Alles zonder speeldata weg. Artiesten met een handmatig ingevuld land of ookBekendAls blijven,
// net als artiesten die bij een festival horen (data/festivals.json).
const festivalArtiesten = new Set((existsSync(join(dataDir, "festivals.json")) ? read("festivals.json") : []).flatMap((f) => f.artiesten || []));
const gebruikteVoorstellingen = new Set(speeldata.map((s) => s.voorstelling));
const blijvendeVoorstellingen = voorstellingen.filter((v) => gebruikteVoorstellingen.has(v.id));
const gebruikteArtiesten = new Set(blijvendeVoorstellingen.flatMap((v) => v.artiesten));
const blijvendeArtiesten = artiesten.filter((a) => gebruikteArtiesten.has(a.id) || festivalArtiesten.has(a.id) || a.land || a.ookBekendAls?.length || a.ookIn?.length || a.nietOpTournee);
const verwijderd = { voorstellingen: voorstellingen.length - blijvendeVoorstellingen.length, artiesten: artiesten.length - blijvendeArtiesten.length };
voorstellingen.splice(0, voorstellingen.length, ...blijvendeVoorstellingen);
artiesten.splice(0, artiesten.length, ...blijvendeArtiesten);

// ---------- Wegschrijven ----------

// Een zaal die zich heeft afgemeld (afgemeld in theaters.json, zoals De Heerd in Heerde) gaat er helemaal uit,
// ook de avonden die via speellijsten van artiesten binnenkomen.
const afgemeld = new Set(theaters.filter((t) => t.afgemeld).map((t) => t.id));
speeldata = speeldata.filter((s) => !afgemeld.has(s.theater));

speeldata.sort((a, b) => a.datum.localeCompare(b.datum) || (a.tijd || "").localeCompare(b.tijd || "") || a.theater.localeCompare(b.theater) || a.voorstelling.localeCompare(b.voorstelling));
const opNaam = (a, b) => a.naam.localeCompare(b.naam, "nl");
artiesten.sort(opNaam);
theaters.sort((a, b) => a.land.localeCompare(b.land) || a.plaats.localeCompare(b.plaats, "nl") || opNaam(a, b));
voorstellingen.sort((a, b) => a.id.localeCompare(b.id));

write("artiesten.json", artiesten);
write("theaters.json", theaters);
write("voorstellingen.json", voorstellingen);
write("speeldata.json", speeldata);
write("te-controleren.json", controleren);
// Wanneer een voorstelling voor het eerst in de agenda kwam (voor "Nieuw in de agenda" op de homepage en /nieuws/).
// Een sleutel van artiesten + titel, zodat een nieuwe id of een verbeterde schrijfwijze niet opnieuw als nieuw telt.
{
  const pad = join(dataDir, "eerst-gezien.json");
  const eerst = existsSync(pad) ? JSON.parse(readFileSync(pad, "utf8")) : { sinds: vandaag, voorstellingen: {} };
  let erbij = 0;
  for (const v of voorstellingen) if (v.artiesten.length && !eerst.voorstellingen[voorstellingSleutel(v)]) { eerst.voorstellingen[voorstellingSleutel(v)] = vandaag; erbij++; }
  eerst.voorstellingen = Object.fromEntries(Object.entries(eerst.voorstellingen).sort());
  writeFileSync(pad, JSON.stringify(eerst, null, 1) + "\n");
  if (erbij) console.log(`Eerst gezien: ${erbij} nieuwe voorstellingen.`);
}

// ---------- Rapport voor de controlepagina (/controle/) ----------
// Per dag: wat er nieuw is. Meer keren samenvoegen op één dag telt op.
{
  const vandaagNL = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });
  const vorig = existsSync(join(dataDir, "rapport.json")) ? read("rapport.json") : {};
  const zelfdeDag = vorig.datum === vandaagNL;
  const plus = (oud, nieuw) => [...new Map([...(zelfdeDag ? oud || [] : []), ...nieuw].map((x) => [x.id, x])).values()];
  const nieuwe = {
    artiesten: plus(vorig.nieuw?.artiesten, artiesten.filter((a) => !eerder.artiesten.has(a.id)).map((a) => ({ id: a.id, naam: a.naam }))),
    zalen: plus(vorig.nieuw?.zalen, theaters.filter((t) => !eerder.theaters.has(t.id)).map((t) => ({ id: t.id, naam: t.naam, plaats: t.plaats, land: t.land, website: t.website || null }))),
    voorstellingen: plus(vorig.nieuw?.voorstellingen, voorstellingen.filter((v) => !eerder.voorstellingen.has(v.id)).map((v) => ({ id: v.id, titel: v.titel, artiesten: v.artiesten }))),
  };
  // Blijven bestaan: zijn ze na het opruimen nog in de database?
  const nog = { artiesten: new Set(artiesten.map((a) => a.id)), zalen: new Set(theaters.map((t) => t.id)), voorstellingen: new Set(voorstellingen.map((v) => v.id)) };
  for (const k of Object.keys(nieuwe)) nieuwe[k] = nieuwe[k].filter((x) => nog[k].has(x.id));
  const totaal = { speeldata: speeldata.length, komend: speeldata.filter((s) => s.datum >= vandaagNL).length, artiesten: artiesten.length, zalen: theaters.length, plaatsen: new Set(theaters.map((t) => t.plaats)).size, voorstellingen: voorstellingen.length };
  const geschiedenis = [...(vorig.geschiedenis || []).filter((g) => g.datum !== vandaagNL), { datum: vandaagNL, ...totaal }].slice(-60);
  write("rapport.json", { datum: vandaagNL, totaal, bronnen: bronStats, nieuw: nieuwe, controleren: controleren.length, geschiedenis });
}

for (const s of stats) console.log(s);
if (vervang.size || naarVoorstelling.size || verwijderd.artiesten || verwijderd.voorstellingen) {
  console.log(`Genre volgens de meeste zalen: ${genreGewijzigd} voorstellingen aangepast.`);
  console.log(`Opgeruimd: ${vervang.size} artiesten samengevoegd, ${naarVoorstelling.size} voorstellingen samengevoegd, ${verwijderd.artiesten} artiesten en ${verwijderd.voorstellingen} voorstellingen zonder speeldata verwijderd.`);
}
console.log(`Totaal: ${speeldata.length} speeldata, ${artiesten.length} artiesten, ${theaters.length} theaters, ${voorstellingen.length} voorstellingen.`);
if (controleren.length) console.log(`${controleren.length} gevallen in data/te-controleren.json`);
