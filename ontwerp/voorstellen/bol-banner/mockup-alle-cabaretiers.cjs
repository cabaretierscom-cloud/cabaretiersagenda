const { chromium } = require('playwright');
// Voorstel: de bol-kaart van Tineke Schouten op /alle-cabaretiers/.
// A = rechts naast de titel en intro (zoals op de homepage), B = als tegel in de affichewand, C = brede strook boven het zoeken.
const LINK = 'https://partner.bol.com/click/click?p=2&t=url&s=1336381&f=TXL&url=https%3A%2F%2Fwww.bol.com%2Fnl%2Fnl%2Fp%2Ffemme-vitaal%2F9300000309326305%2F&name=Femme%20vitaal%2C%20Tineke%20Schouten';
const css = `
.ac-a-grid{display:grid;grid-template-columns:minmax(0,1fr) 380px;gap:40px;align-items:end}
@media (max-width:900px){.ac-a-grid{grid-template-columns:1fr;gap:20px}.ac-a-grid .bol-kaart{max-width:none}}
.az-bol a{display:block;text-decoration:none;color:inherit}
.az-bol .bol-tegel{aspect-ratio:4/5;border-radius:14px;background:#f6c9d8;display:grid;place-items:center;position:relative;overflow:hidden}
.az-bol .bol-tegel img{width:62%;height:auto;box-shadow:6px 6px 0 #121212;border-radius:3px}
.az-bol .bol-tegel .bol-pil{position:absolute;left:10px;top:10px;background:#fff;border:2px solid #121212;border-radius:999px;padding:2px 10px;font-size:.78rem;font-weight:700}
.az-bol .naam{display:block;margin-top:10px;font-family:'Big Shoulders Display',sans-serif;font-weight:800;font-size:1.35rem;text-transform:uppercase;line-height:1.05}
.az-bol .sub{display:block;font-size:.9rem;color:var(--ink-2);margin-top:4px}
.ac-c .bol-kaart{max-width:none;margin:8px 0 28px;grid-template-columns:96px minmax(0,1fr) auto;background:#fde3ec}
.ac-c .bol-kaart img{width:96px}
.ac-c .bol-kaart .bol-zin{margin:0}
@media (max-width:760px){.ac-c .bol-kaart{grid-template-columns:96px minmax(0,1fr)}.ac-c .bol-knop{grid-column:1/-1;justify-content:center}}
`;
(async () => {
  const b = await chromium.launch();
  const bron = await b.newPage();
  await bron.goto('http://localhost:4321/artiesten/tineke-schouten/');
  const kaart = await bron.$eval('.bol-kaart', (e) => e.outerHTML);
  await bron.goto('http://localhost:4321/');
  const compact = await bron.$eval('.home-bol .bol-kaart', (e) => e.outerHTML);
  await bron.close();
  for (const v of ['A', 'B', 'C']) for (const [w, h] of [[1440, 1300], [390, 1500]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await p.goto('http://localhost:4321/alle-cabaretiers/');
    await p.addStyleTag({ content: '[class*=cookie]{display:none!important}' + css });
    await p.waitForTimeout(500);
    await p.evaluate(({ v, kaart, compact, LINK }) => {
      if (v === 'A') {
        const kop = document.querySelector('main > section.block');
        const head = kop.querySelector('.block-head');
        const g = document.createElement('div'); g.className = 'ac-a-grid';
        head.before(g); g.appendChild(head);
        const d = document.createElement('div'); d.innerHTML = compact; g.appendChild(d);
      }
      if (v === 'B') {
        const lis = [...document.querySelectorAll('#az li')].filter((l) => l.offsetParent);
        const li = document.createElement('li'); li.className = 'az-bol';
        li.innerHTML = `<a href="${LINK}" rel="sponsored noopener" target="_blank"><span class="bol-tegel"><span class="bol-pil">boek</span><img src="/fotos/bol/femme-vitaal.jpg" alt=""></span><span class="naam">Femme vitaal</span><span class="sub">Het boek van Tineke Schouten, te koop bij bol.com</span></a>`;
        lis[innerWidth > 800 ? 4 : 3].after(li);
      }
      if (v === 'C') {
        const d = document.createElement('div'); d.className = 'ac-c'; d.innerHTML = kaart;
        document.querySelector('.az-tools').before(d);
      }
    }, { v, kaart, compact, LINK });
    await p.waitForTimeout(400);
    const sel = v === 'A' ? 'main' : v === 'B' ? '.az-bol' : '.ac-c';
    const y = await p.$eval(sel, (e) => e.getBoundingClientRect().top + scrollY);
    await p.evaluate((y) => scrollTo(0, Math.max(0, y - (innerWidth > 800 ? 250 : 200))), v === 'A' ? 0 : y);
    await p.waitForTimeout(300);
    console.log(v, w, await p.evaluate(() => document.documentElement.scrollWidth));
    await p.screenshot({ path: `ac-${v}-${w}.png` });
    await p.close();
  }
  await b.close();
})();
