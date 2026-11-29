// Herkennen van profielen op sociale media in de links van een pagina (gedeeld door scripts/theatersocials.mjs en
// scripts/artiestlinks.mjs). Alleen profielpagina's, geen deelknoppen, losse berichten of evenementen; staan er op één
// pagina twee verschillende profielen van hetzelfde platform, dan geen van beide (twijfel).
import { decodeEntities } from "../../ophalen/lib/html.mjs";

// Per platform: herkennen en terugbrengen tot een nette profiel-URL (of null als het geen profiel is).
export const PLATFORMS = {
  instagram: (u) => { const m = u.match(/^https?:\/\/(?:www\.)?instagram\.com\/([A-Za-z0-9._]{2,30})\/?(?:[?#].*)?$/); return m && !/^(p|reel|reels|explore|stories|accounts|tv|share)$/i.test(m[1]) ? `https://www.instagram.com/${m[1]}/` : null; },
  facebook: (u) => {
    const m = u.match(/^https?:\/\/(?:www\.|nl-nl\.|m\.|nl-be\.)?facebook\.com\/((?:pages\/[^/?#]+\/\d+)|(?:profile\.php\?id=\d+)|[A-Za-z0-9.\-]{3,})\/?(?:[?#].*)?$/);
    if (!m || /^(sharer|share|dialog|events|groups|photo|watch|plugins|tr|policies|help|login|home\.php|privacy|profile\.php$)/i.test(m[1])) return null;
    return `https://www.facebook.com/${m[1]}`.replace(/\/$/, "");
  },
  tiktok: (u) => { const m = u.match(/^https?:\/\/(?:www\.)?tiktok\.com\/@([A-Za-z0-9._]{2,30})\/?(?:[?#].*)?$/); return m ? `https://www.tiktok.com/@${m[1]}` : null; },
  youtube: (u) => { const m = u.match(/^https?:\/\/(?:www\.|m\.)?youtube\.com\/((?:@[A-Za-z0-9._\-]+)|(?:channel\/[A-Za-z0-9_\-]+)|(?:c\/[A-Za-z0-9._\-]+)|(?:user\/[A-Za-z0-9._\-]+))\/?(?:[?#].*)?$/); return m ? `https://www.youtube.com/${m[1]}` : null; },
};

export function socialsVan(html) {
  const gevonden = {};
  for (const [, href] of html.matchAll(/href=["']([^"']+)["']/gi)) {
    const u = decodeEntities(href).trim();
    for (const [p, herken] of Object.entries(PLATFORMS)) {
      const profiel = herken(u);
      if (profiel) (gevonden[p] ??= new Set()).add(profiel.toLowerCase().replace(/\/$/, "") === profiel.toLowerCase() ? profiel : profiel);
    }
  }
  // Eén profiel per platform; bij twee verschillende is het niet zeker welke van de zaal is.
  const uit = {};
  for (const [p, set] of Object.entries(gevonden)) {
    const uniek = [...new Set([...set].map((x) => x.toLowerCase().replace(/\/$/, "")))];
    if (uniek.length === 1) uit[p] = [...set][0];
  }
  return uit;
}

