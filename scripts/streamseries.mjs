// Werkt de series in data/streamseries.json bij (/streamen/, 30 december 2026, verzoek van de eigenaar): alle seizoenen en
// afleveringen van NPO Start, uit de gegevens die in de gewone, openbare seriepagina staan (robots.txt staat dat toe).
// Draait elke nacht in bijwerken.yml, dus een nieuwe aflevering of een nieuw seizoen komt er vanzelf bij en een verdwenen
// aflevering gaat weg. Met de hand ingevuld: `id`, `titel`, `makers`, `comedians`, `omschrijving`, `platform`, `url`, `bron`.
// NPO Start geeft bij oude seizoenen van sommige series (Sluipschutters, Draadstaal) de datum van een herhaling, soms zelfs
// in de toekomst. Daarom met de hand per seizoen het echte jaar in `jaren` ({ "1": 2013 }), met bron in `jarenBron`: een
// aflevering met een ander jaar krijgt dan alleen dat jaar als datum. Een datum in de toekomst bewaren we nooit.
// Van elke aflevering bewaren we het beeld van die aflevering (besluit van de eigenaar, 26 december 2026) in
// public/fotos/streamen/<serie>/. Lukt er iets niet, dan blijft de serie zoals hij was.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { getBestand, getText } from "../ophalen/lib/http.mjs";
import { nextFlightText } from "../ophalen/lib/html.mjs";

const pad = new URL("../data/streamseries.json", import.meta.url);
const lijst = JSON.parse(readFileSync(pad, "utf8"));
const dag = (d) => d.toLocaleDateString("sv", { timeZone: "Europe/Amsterdam" });
const vandaag = dag(new Date());

// De ingebakken gegevens van een seriepagina: per queryKey ("series:seasons-…", "programs:season-…") de data.
function gegevens(html) {
  const tekst = nextFlightText(html), uit = {};
  for (const m of tekst.matchAll(/,"queryKey":\["([^"]+)"\]/g)) {
    const van = tekst.lastIndexOf('{"state":{"data":', m.index);
    try { uit[m[1]] = JSON.parse(`${tekst.slice(van, m.index)}}`).state.data; } catch { /* ander soort gegevens */ }
  }
  const vind = (begin) => Object.entries(uit).find(([k, v]) => k.startsWith(begin) && Array.isArray(v))?.[1];
  return { seizoenen: vind("series:seasons-"), afleveringen: vind("programs:season-") };
}

// Een beeld op de goede breedte; NPO Start verkleint het zelf (alleen vaste maten, zoals 600 en 1500) en geeft een jpg.
async function beeld(serie, naam, adres, breedte) {
  const bestand = `/fotos/streamen/${serie}/${naam}.jpg`, doel = new URL(`../public${bestand}`, import.meta.url);
  if (existsSync(doel)) return bestand;
  if (!adres) return undefined;
  try {
    const inhoud = await getBestand(`${adres}?dimensions=${breedte}x${breedte}`);
    if (inhoud[0] !== 0xff || inhoud[1] !== 0xd8) throw new Error("geen jpg");
    mkdirSync(new URL(".", doel), { recursive: true });
    writeFileSync(doel, inhoud);
    return bestand;
  } catch (e) { console.warn(`Beeld niet gelukt: ${adres} (${e.message})`); return undefined; }
}
// De dag van de eerste uitzending, of alleen het jaar als NPO Start die van een herhaling geeft.
function uitgezonden(a, jaar) {
  const d = a.firstBroadcastDate ? dag(new Date(a.firstBroadcastDate * 1000)) : undefined;
  if (jaar && d?.slice(0, 4) !== String(jaar)) return String(jaar);
  return d && d <= vandaag ? d : undefined;
}
// Breedte en hoogte van een jpg, uit de kop van het bestand.
function maten(bestand) {
  const b = readFileSync(new URL(`../public${bestand}`, import.meta.url));
  for (let i = 2; i < b.length - 9; i += 2 + b.readUInt16BE(i + 2)) {
    if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xc3) return { breedte: b.readUInt16BE(i + 7), hoogte: b.readUInt16BE(i + 5) };
  }
  return {};
}
const standaard = (x) => x.images?.find((i) => i.role === "default")?.url;

for (const s of lijst) {
  if (s.weg || s.fout) continue;
  try {
    const html = await getText(`${s.url}/afleveringen`);
    // Een serie die niet meer bestaat, heeft geen eigen titel (net als in streamen.mjs).
    const titel = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1].trim();
    if (titel === "NPO Start") { s.weg = vandaag; console.warn(`::warning::Streamen: de serie ${s.titel} staat niet meer op ${s.platform}.`); continue; }
    const { seizoenen } = gegevens(html);
    if (!seizoenen?.length) throw new Error("geen seizoenen gevonden");
    const nieuw = [];
    for (const z of seizoenen) {
      const { afleveringen } = gegevens(await getText(`${s.url}/afleveringen/${z.slug}`));
      if (!afleveringen) throw new Error(`geen afleveringen gevonden bij ${z.slug}`);
      // Alleen wat al te zien is, en van het gevraagde seizoen.
      const nu = Date.now() / 1000;
      const klaar = afleveringen.filter((a) => a.season?.slug === z.slug && a.restrictions?.some((r) => r.isStreamReady && r.available.from <= nu && (!r.available.till || r.available.till > nu)));
      const rij = [];
      for (const a of klaar) {
        // Gratis in Nederland, anders alleen met NPO Plus.
        const gratis = a.restrictions.some((r) => r.subscriptionType === "free" && r.available.from <= nu && (!r.available.till || r.available.till > nu));
        rij.push({
          nummer: Number(a.programKey) || undefined,
          ...(a.title && a.title.toLowerCase() !== s.titel.toLowerCase() ? { titel: a.title } : {}),
          datum: uitgezonden(a, s.jaren?.[z.seasonKey]),
          minuten: a.durationInSeconds ? Math.floor(a.durationInSeconds / 60) : undefined,
          url: `https://npo.nl/start/afspelen/${a.slug}`,
          ...(gratis ? {} : { plus: true }),
          beeld: await beeld(s.id, a.slug, standaard(a), 600),
        });
      }
      rij.sort((x, y) => (y.nummer || 0) - (x.nummer || 0));
      if (rij.length) nieuw.push({ nummer: Number(z.seasonKey) || undefined, url: `${s.url}/afleveringen/${z.slug}`, afleveringen: rij });
    }
    if (!nieuw.length) throw new Error("geen afleveringen die te zien zijn");
    s.seizoenen = nieuw.sort((x, y) => (y.nummer || 0) - (x.nummer || 0));
    // Het beeld van de serie zelf: het liggende beeld bovenaan de seriepagina.
    if (!s.foto) {
      const bestand = await beeld(s.id, "serie", standaard(JSON.parse(`{"images":${nextFlightText(html).match(/"images":(\[\{.*?\}\])/)?.[1] || "[]"}}`)), 1500);
      if (bestand) s.foto = { bestand, van: s.platform, toestemming: "Besluit van de eigenaar (26 december 2026) om het beeld van de voorstelling bij de streamingdienst te gebruiken; op verzoek halen we het weg.", bron: s.url, ...maten(bestand) };
    }
    s.gecontroleerd = vandaag;
    console.log(`${s.titel}: ${nieuw.length} seizoen(en), ${nieuw.flatMap((z) => z.afleveringen).length} afleveringen.`);
  } catch (e) { console.warn(`::warning::Streamen: serie ${s.titel} niet bijgewerkt (${e.message}).`); }
}
writeFileSync(pad, JSON.stringify(lijst, null, 2) + "\n");
