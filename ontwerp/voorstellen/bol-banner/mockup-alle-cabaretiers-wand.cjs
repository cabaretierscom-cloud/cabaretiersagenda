const { chromium } = require('playwright');
// Voorstel: de advertentie als tegel van twee breed in de affichewand van /alle-cabaretiers/,
// op de computer de twee rechtse plekken van de tweede rij, op de telefoon de hele tweede rij.
const css = `
.az-bol-li{grid-column:span 2;display:flex}
.az-bol-li .bol-kaart{flex:1;margin:0;max-width:none;align-content:center;grid-template-columns:minmax(0,.7fr) minmax(0,1fr);gap:22px;padding:22px;background:color-mix(in srgb,var(--riso-pink) 16%,var(--paper));border-radius:16px}
.az-bol-li .bol-kaart img{width:100%}
.az-group .az-bol-li a.bol-knop{display:inline-flex;flex-direction:row;color:#121212;white-space:nowrap}
.az-bol-li .bol-titel{font-size:2.4rem}
.az-bol-li .bol-wie{display:none}
.az-bol-li .bol-zin{display:block!important;color:var(--ink);font-size:1.1rem;margin:4px 0 18px}
@media (max-width:760px){.az-bol-li .bol-kaart{grid-template-columns:110px minmax(0,1fr);gap:14px;padding:14px;margin-right:6px}.az-bol-li .bol-kaart img{width:110px}.az-bol-li .bol-titel{font-size:1.7rem}.az-bol-li .bol-zin{font-size:1rem;margin:2px 0 12px}}
`;
(async () => {
  const b = await chromium.launch();
  for (const [w, h, kleur] of [[1440, 1300, 'light'], [390, 1400, 'light'], [1440, 1300, 'dark']]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2, colorScheme: kleur });
    await p.goto('http://localhost:4321/alle-cabaretiers/');
    await p.addStyleTag({ content: '[class*=cookie]{display:none!important}' + css });
    await p.waitForTimeout(500);
    await p.evaluate(() => {
      const k = document.querySelector('.bol-strook'); k.classList.remove('bol-strook');
      const li = document.createElement('li'); li.className = 'az-bol-li'; li.appendChild(k);
      const lis = [...document.querySelectorAll('#az li')].filter((l) => l.offsetParent);
      lis[innerWidth >= 1024 ? 9 : 1].after(li);
    });
    await p.waitForTimeout(400);
    const y = await p.$eval('.az-bol-li', (e) => e.getBoundingClientRect().top + scrollY);
    await p.evaluate((y) => scrollTo(0, y - (innerWidth > 800 ? 560 : 520)), y);
    await p.waitForTimeout(300);
    console.log(w, kleur, await p.evaluate(() => document.documentElement.scrollWidth));
    await p.screenshot({ path: `acrij-${w}-${kleur}.png` });
    await p.close();
  }
  await b.close();
})();
