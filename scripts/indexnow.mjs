// Meldt nieuwe, gewijzigde en verdwenen pagina's bij IndexNow (Bing, Yandex, Seznam, Naver en andere; Google doet
// niet mee), zodat die zoekmachines ze sneller bezoeken. Draait in bijwerken.yml nadat de site op Cloud86 staat.
// Documentatie: https://www.indexnow.org/documentation
//
// Gebruik: node scripts/indexnow.mjs [--proef]   (na `npm run build`; --proef toont alleen wat er gemeld zou worden)
//
// - De sleutel is niet geheim: hij staat als <sleutel>.txt in public/ en bewijst dat de site van ons is.
// - Wat er veranderd is, blijkt uit de vingerafdruk per pagina in data/pagina-datums.json (build.mjs). Alleen adressen
//   uit de sitemap tellen mee, dus nooit /controle/, /dashboard/ of /partners/.
// - De stand van de laatste geslaagde melding staat in data/indexnow-stand.json (niet in de repository, wel in de cache
//   van GitHub Actions). Zonder die stand (de eerste keer) meldt het script niets en bewaart het alleen de stand:
//   IndexNow is niet bedoeld voor oude, ongewijzigde pagina's, daarvoor is de sitemap.
// - Mislukt een melding, dan blijft de oude stand staan en gaan dezelfde pagina's de volgende keer weer mee.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SLEUTEL = "1d9d442dd8e468622a17fa9329815227";
const MELDPUNT = "https://api.indexnow.org/indexnow";
const PER_KEER = 10000; // het maximum van IndexNow per verzoek

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const STAND = join(root, "data", "indexnow-stand.json");
const proef = process.argv.includes("--proef");
const lees = (pad) => JSON.parse(readFileSync(pad, "utf8"));

const adressen = [...readFileSync(join(root, "dist", "sitemap.xml"), "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (!adressen.length) throw new Error("Geen adressen in dist/sitemap.xml; draai eerst npm run build.");
const site = new URL(adressen[0]).origin;
const datums = lees(join(root, "data", "pagina-datums.json"));
const nu = Object.fromEntries(adressen.map((a) => new URL(a).pathname).map((pad) => [pad, datums[pad]?.[0] || ""]));
const bewaar = () => { if (!proef) writeFileSync(STAND, JSON.stringify(nu)); };

if (!existsSync(STAND)) {
  bewaar();
  console.log(`IndexNow: nog geen vorige stand; ${adressen.length} pagina's onthouden, niets gemeld.`);
  process.exit(0);
}

const vorig = lees(STAND);
const nieuw = Object.keys(nu).filter((p) => !(p in vorig));
const gewijzigd = Object.keys(nu).filter((p) => p in vorig && vorig[p] !== nu[p]);
const weg = Object.keys(vorig).filter((p) => !(p in nu));
const melden = [...nieuw, ...gewijzigd, ...weg].map((p) => site + p);
console.log(`IndexNow: ${nieuw.length} nieuw, ${gewijzigd.length} gewijzigd, ${weg.length} weg.`);
if (proef) {
  console.log(melden.slice(0, 50).join("\n"));
  process.exit(0);
}

if (melden.length) {
  // Zonder het sleutelbestand op de site weigert IndexNow alles (403); dat is hier duidelijker te melden.
  const keyLocation = `${site}/${SLEUTEL}.txt`;
  const bestand = await fetch(keyLocation, { signal: AbortSignal.timeout(30000) });
  if (!bestand.ok || (await bestand.text()).trim() !== SLEUTEL) throw new Error(`Het sleutelbestand ${keyLocation} is niet te lezen (${bestand.status}).`);

  for (let i = 0; i < melden.length; i += PER_KEER) {
    const urlList = melden.slice(i, i + PER_KEER);
    const antwoord = await fetch(MELDPUNT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: new URL(site).host, key: SLEUTEL, keyLocation, urlList }),
      signal: AbortSignal.timeout(60000),
    });
    // 200 = ontvangen, 202 = ontvangen en de sleutel wordt nog gecontroleerd.
    if (antwoord.status !== 200 && antwoord.status !== 202) throw new Error(`IndexNow gaf ${antwoord.status}: ${(await antwoord.text()).slice(0, 300)}`);
    console.log(`IndexNow: ${urlList.length} adressen gemeld (${antwoord.status}).`);
  }
}
bewaar();
