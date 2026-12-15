// Podcasts van artiesten zoeken (verzoek van de eigenaar, december 2026): op de eigen website van de artiest
// (data/artiest-links.json) links naar Spotify-shows, Apple Podcasts en andere podcastplatforms, en één laag dieper
// op een eigen pagina met "podcast" in het adres of de linktekst. Robots.txt en pauze per site via getText().
// De vondsten zijn kandidaten: met het oog nalopen en dan met de hand in data/podcasts.json zetten.
//
// Gebruik: node scripts/podcasts-zoeken.mjs <werkmap>
import { writeFileSync } from "node:fs";
import { getText } from "../ophalen/lib/http.mjs";
import { decodeEntities } from "../ophalen/lib/html.mjs";

const werkmap = process.argv[2];
if (!werkmap) { console.error("Gebruik: node scripts/podcasts-zoeken.mjs <werkmap>"); process.exit(1); }
const links = JSON.parse((await import("node:fs")).readFileSync(new URL("../data/artiest-links.json", import.meta.url), "utf8"));

const PODCAST = /^https?:\/\/(open\.spotify\.com\/show\/[A-Za-z0-9]+|podcasts\.apple\.com\/[^"'\s]*\/podcast\/[^"'\s]+|(?:www\.)?(?:podcasts\.google\.com|pod\.link|podcast\.app|linktr\.ee|anchor\.fm|creators\.spotify\.com\/pod|podbean\.com|buzzsprout\.com|omny\.fm\/shows|podnews\.net|npo3\.nl\/[^"'\s]*podcast|nporadio1\.nl\/podcasts|dpgmedia[^"'\s]*podcast)[^"'\s]*)/i;
const hrefs = (html, basis) => [...html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)].map(([, h, t]) => {
  try { return { url: new URL(decodeEntities(h).trim(), basis).href, tekst: t.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() }; } catch { return null; }
}).filter(Boolean);

const uit = [];
const rij = Object.entries(links).filter(([, l]) => l.website && !l.fout);
let klaar = 0;
await Promise.all(Array.from({ length: 10 }, async () => {
  for (let x; (x = rij.shift()); ) {
    const [id, l] = x;
    const vondst = { id, website: l.website, podcasts: new Set(), paginas: new Set() };
    try {
      const html = await getText(l.website);
      const host = new URL(l.website).hostname;
      const lijst = hrefs(html, l.website);
      for (const a of lijst) if (PODCAST.test(a.url)) vondst.podcasts.add(a.url.split("?")[0]);
      const eigen = lijst.filter((a) => new URL(a.url).hostname === host && (/podcast/i.test(a.url) || /podcast/i.test(a.tekst)));
      for (const a of eigen.slice(0, 2)) {
        vondst.paginas.add(a.url);
        try { for (const b of hrefs(await getText(a.url), a.url)) if (PODCAST.test(b.url)) vondst.podcasts.add(b.url.split("?")[0]); } catch {}
      }
      if (/podcast/i.test(html)) vondst.woord = true;
    } catch (e) { vondst.fout = e.message; }
    if (vondst.podcasts.size || vondst.paginas.size || vondst.woord) uit.push({ ...vondst, podcasts: [...vondst.podcasts], paginas: [...vondst.paginas] });
    if (++klaar % 25 === 0) console.log(`${klaar} sites bekeken`);
  }
}));
writeFileSync(`${werkmap}/podcast-kandidaten.json`, JSON.stringify(uit, null, 2));
console.log(`${uit.length} artiesten met iets over podcasts`);
