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
  for (const [modus, w, h] of [['az',1440,1300],['az',390,1400],['zoek',1440,1300],['zoek',390,1400],['weinig',1440,1000],['weinig',390,1000]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await p.goto('http://localhost:4321/alle-cabaretiers/');
    await p.addStyleTag({ content: '[class*=cookie]{display:none!important}' + css });
    await p.waitForTimeout(500);
    if (modus === 'az') await p.click('.az-sorteer button[data-sorteer="az"]');
    if (modus === 'zoek') await p.fill('#f-artiest', 'van');
    if (modus === 'weinig') await p.fill('#f-artiest', 'schouten');
    await p.waitForTimeout(300);
    // Regel: na de tiende zichtbare artiest in de eerste groep met minstens tien; minder dan tien: geen advertentie.
    const n = await p.evaluate(() => {
      const k = document.querySelector('.bol-strook'); k.classList.remove('bol-strook');
      const groep = [...document.querySelectorAll('#az .az-group:not([hidden]) ul')].find((u) => u.querySelectorAll('li:not([hidden])').length >= 10);
      if (!groep) { k.remove(); return 0; }
      const li = document.createElement('li'); li.className = 'az-bol-li'; li.appendChild(k);
      const n = innerWidth >= 1024 ? 10 : 2;
      groep.querySelectorAll('li:not([hidden])')[n - 1].after(li);
      return [...document.querySelectorAll('#az li[data-naam]:not([hidden])')].filter((l) => l.offsetParent).length;
    });
    await p.waitForTimeout(300);
    const doel = n ? '.az-bol-li' : '#az';
    const y = await p.$eval(doel, (e) => e.getBoundingClientRect().top + scrollY);
    await p.evaluate(([y, n]) => scrollTo(0, n ? y - (innerWidth > 800 ? 560 : 520) : y - 420), [y, n]);
    await p.waitForTimeout(300);
    console.log(modus, w, n, await p.evaluate(() => document.documentElement.scrollWidth));
    await p.screenshot({ path: `acrij-${modus}-${w}.png` });
    await p.close();
  }
  await b.close();
})();
