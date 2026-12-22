// Spotlight-video's voor TikTok, Instagram Reels en YouTube Shorts (december 2026): één voorstelling per video,
// ongeveer 7,5 seconden, met de persquote vanaf het eerste beeld (zie ontwerp/social/spotlight.html voor waarom).
// Kiest uit socialSpotlight() in src/templates.mjs: voorstellingen met promobeeld, persquote en komende speeldata,
// de meeste sterren eerst. Uitvoer: ontwerp/social/<datum>/spotlight/<platform>/<voorstelling>.mp4 plus teksten.md.
// Gebruik: node scripts/social-spotlight.mjs [aantal] [tiktok,instagram,youtube]
//          SPOTLIGHT=id1,id2 kiest zelf de voorstellingen (ids uit data/voorstellingen.json).
// Muziek: MUZIEK=/pad/naar/nummer.mp3 zet die eronder (alle platforms; Buffer kan bij Instagram geen muziek kiezen zolang het kanaal niet via Facebook Login gekoppeld is).
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { loadData } from "../src/data.mjs";
import { createTemplates, LOGO_OMGEKEERD_SVG } from "../src/templates.mjs";
import { WOORDMERK_SVG } from "../src/woordmerk.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const today = process.env.BUILD_DATE || new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });
const AANTAL = Number(process.argv[2] || 3);
const FORMATEN = (process.argv[3] || "tiktok,instagram,youtube").split(",");
const playwright = await import(process.env.PLAYWRIGHT || "playwright");
const chromium = playwright.chromium || playwright.default.chromium;

const db = loadData(join(root, "data"), { today });
const alle = createTemplates(db).socialSpotlight();
const gekozen = process.env.SPOTLIGHT
  ? process.env.SPOTLIGHT.split(",").map((id) => alle.find((s) => s.id === id) || (() => { throw new Error(`Geen spotlight voor ${id}`); })())
  : alle.slice(0, AANTAL);

// Instagram-, TikTok- en YouTube-namen van artiesten (data/artiest-links.json), om ze in het bijschrift te noemen.
const links = existsSync(join(root, "data/artiest-links.json")) ? JSON.parse(readFileSync(join(root, "data/artiest-links.json"), "utf8")) : {};
const handle = (id, net) => {
  const url = links[id]?.[net];
  const m = url && url.match(net === "tiktok" ? /tiktok\.com\/@([\w.]+)/ : net === "youtube" ? /youtube\.com\/@([\w.-]+)/ : /instagram\.com\/([\w.]+)/);
  return m ? `@${m[1]}` : "";
};

const FPS = 30, DUUR = 7.5;
const server = createServer((req, res) => {
  const url = decodeURIComponent(req.url.split("?")[0]);
  const pad = url === "/" ? join(root, "ontwerp/social/spotlight.html") : url.startsWith("/social/") ? join(root, "ontwerp", url) : join(root, "public", url);
  try { res.end(readFileSync(pad)); } catch { res.statusCode = 404; res.end(); }
}).listen(0);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1.5 });
await page.goto(`http://localhost:${server.address().port}/`);

const PLATFORM = { tiktok: "TikTok", instagram: "Instagram Reels", youtube: "YouTube Shorts", vol: "Volledig beeld" };
const sterren = (q) => (q.sterren ? `${"★".repeat(q.sterren)} ` : "");
for (const formaat of FORMATEN) {
  const uit = join(root, "ontwerp/social", today, "spotlight", formaat);
  rmSync(uit, { recursive: true, force: true });
  mkdirSync(uit, { recursive: true });
  const teksten = [`# ${PLATFORM[formaat]}: spotlight-video's ${today}`, ""];
  for (const s of gekozen) {
    const naam = `${s.id}.mp4`;
    await page.evaluate(([v, merk, woord, f]) => window.vul(v, merk, woord, f), [s, LOGO_OMGEKEERD_SVG, WOORDMERK_SVG, formaat]);
    await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode().catch(() => {}))]));
    const muziek = process.env.MUZIEK;
    const ffmpeg = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-",
      ...(muziek ? ["-i", process.env.MUZIEK, "-map", "0:v", "-map", "1:a", "-c:a", "aac", "-b:a", "160k",
        "-af", `afade=t=in:d=0.3,afade=t=out:st=${DUUR - 0.8}:d=0.8`, "-shortest"] : []),
      "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", join(uit, naam)]);
    const klaar = new Promise((ok, fout) => ffmpeg.on("close", (c) => (c ? fout(new Error(`ffmpeg stopte met code ${c}`)) : ok())));
    for (let f = 0; f < Math.round(DUUR * FPS); f++) {
      await page.evaluate(([t, d]) => window.zet(t, { DUUR: d }), [f / FPS, DUUR]);
      const beeld = await page.screenshot({ type: "jpeg", quality: 92 });
      if (!ffmpeg.stdin.write(beeld)) await new Promise((ok) => ffmpeg.stdin.once("drain", ok));
    }
    ffmpeg.stdin.end();
    await klaar;

    const wie = `${s.artiest}${s.titel ? ` met ${s.titel}` : ""}`;
    const waar = s.plaatsen.slice(0, 3).join(", ") + (s.plaatsen.length > 3 ? ` en nog ${s.plaatsen.length - 3} plaatsen` : "");
    const quote = `"${s.quote.citaat}" ${sterren(s.quote)}(${s.quote.medium})`;
    if (formaat === "youtube") {
      let titel = `${s.artiest}${s.titel ? `: ${s.titel}` : ""} ${sterren(s.quote)}(${s.quote.medium})`;
      if (titel.length > 90) titel = `${s.artiest}${s.titel ? `: ${s.titel}` : ""}`.slice(0, 90);
      teksten.push(`## ${naam}`, "", `**Titel:** ${titel} #Shorts`, "",
        `**Beschrijving:** ${quote}. ${wie}${handle(s.artiestId, "youtube") ? ` (${handle(s.artiestId, "youtube")})` : ""} is nog te zien in ${waar}. Alle speeldata en kaarten op cabaretiers.com.`, "",
        "#cabaret #comedy #theater #cabaretiers", "");
    } else {
      const tag = handle(s.artiestId, formaat === "tiktok" ? "tiktok" : "instagram");
      const site = formaat === "instagram" ? "Speeldata en kaarten: link in bio." : "Speeldata en kaarten op cabaretiers.com.";
      teksten.push(`## ${naam}`, "", `${quote}${tag ? ` ${tag}` : ""}`, "", `${wie}, nog te zien in ${waar}. ${site}`, "",
        "#cabaret #comedy #theater #cabaretiers #theatertip", "");
    }
    console.log(`${formaat}/${naam}: ${wie} (${s.quote.medium})`);
  }
  writeFileSync(join(uit, "teksten.md"), teksten.join("\n"));
}
await browser.close();
server.close();
