// Controleert de gegevens in data/ zonder te bouwen: `npm run check`.
import { fileURLToPath } from "node:url";
import { loadData } from "../src/data.mjs";

try {
  const db = loadData(fileURLToPath(new URL("../data/", import.meta.url)), { today: "0000-00-00" });
  console.log(`Gegevens in orde: ${db.artiesten.size} artiesten, ${db.theaters.size} theaters, ${db.voorstellingen.size} voorstellingen, ${db.upcoming.length} speeldata.`);
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

// De stylesheet moet net zoveel { als } hebben: één ontbrekende } maakte in november 2026 de opmaak van de hele site stuk.
{
  const { readFileSync } = await import("node:fs");
  const css = readFileSync(new URL("../public/style.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  let diepte = 0, regel = 1, fout = "";
  for (const t of css) {
    if (t === "\n") regel++;
    else if (t === "{") diepte++;
    else if (t === "}" && --diepte < 0) { fout = `een } te veel op regel ${regel}`; break; }
  }
  if (!fout && diepte) fout = `${diepte} } te weinig`;
  if (fout) { console.error(`public/style.css: ${fout}`); process.exit(1); }
}
