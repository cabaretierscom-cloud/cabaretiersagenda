const { chromium } = require('playwright');
// Twee varianten: A = de witte kaart van de artiestpagina, compacter; B = zwarte kaart (inkt) op het kleurvlak.
const css = (v) => `
@media (min-width:901px){
 .home-intro-grid{grid-template-columns:minmax(0,1.5fr) auto minmax(0,1fr)!important}
 .home-bol{justify-self:end;align-self:end}
 .home-bol-mob{display:none}
}
@media (max-width:900px){ .home-intro-grid .home-bol{display:none} .home-bol-mob{margin-top:28px} }
.home-bol .bol-kaart,.home-bol-mob .bol-kaart{margin:0;max-width:380px;grid-template-columns:88px minmax(0,1fr);gap:16px;padding:14px}
.home-bol .bol-kaart img,.home-bol-mob .bol-kaart img{width:88px}
.home-bol .bol-titel,.home-bol-mob .bol-titel{font-size:1.7rem!important}
.home-bol .bol-zin,.home-bol-mob .bol-zin{display:none}
.home-bol .bol-wie,.home-bol-mob .bol-wie{font-size:.95rem!important}
.home-bol .bol-knop,.home-bol-mob .bol-knop{min-height:42px;font-size:1.05rem;padding:0 12px}
.home-bol .bol-ad{background:transparent!important;top:-20px!important;left:2px!important;padding:0!important;color:var(--kop-inkt)!important;opacity:.8}
.home-bol-mob .bol-kaart{max-width:none}
${v === 'B' ? `.home-bol .bol-kaart{background:#121212;color:#fff;border-color:#121212;box-shadow:6px 6px 0 rgba(0,0,0,.25)}
.home-bol .bol-kaart .bol-wie{color:#fff} .home-bol .bol-kaart img{box-shadow:4px 4px 0 #fff}
.home-bol-mob .bol-kaart{background:#121212;color:#fff;border-color:#121212}.home-bol-mob .bol-kaart .bol-wie{color:#fff}.home-bol-mob .bol-kaart img{box-shadow:4px 4px 0 #fff}
.home-bol-mob .bol-kaart .bol-ad{background:var(--paper)}` : ''}
`;
(async () => {
  const b = await chromium.launch();
  const bron = await b.newPage();
  await bron.goto('http://localhost:4321/artiesten/tineke-schouten/');
  const kaart = await bron.$eval('.bol-kaart', (e) => e.outerHTML);
  await bron.close();
  for (const v of ['A', 'B']) for (const [w, h] of [[1440, 900], [390, 844]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await p.goto('http://localhost:4321/');
    await p.evaluate(() => { const k = ['geel','oranje','limoen','roze']; document.documentElement.dataset.kopDag = 'geel'; });
    await p.addStyleTag({ content: '[class*=cookie]{display:none!important}' + css(v) });
    await p.evaluate((kaart) => {
      const d = document.createElement('div'); d.className = 'home-bol'; d.innerHTML = kaart;
      document.querySelector('.home-intro-grid').appendChild(d);
      const m = document.createElement('div'); m.className = 'wrap home-bol-mob'; m.innerHTML = kaart;
      document.querySelector('.home-kop').after(m);
    }, kaart);
    await p.waitForTimeout(600);
    if (w < 800) {
      const y = await p.$eval('section.wall', (e) => e.getBoundingClientRect().top + scrollY);
      await p.evaluate((y) => scrollTo(0, y - 60), y);
      await p.waitForTimeout(300);
    }
    console.log(v, w, await p.evaluate(() => document.documentElement.scrollWidth));
    await p.screenshot({ path: `home-bol-${v}-${w}.png` });
    await p.close();
  }
  await b.close();
})();
