const { chromium } = require('playwright');
const COMPUTER = `
@media (min-width:1024px){
.gig{grid-template-columns:214px minmax(0,1fr) minmax(0,18rem) auto!important;padding-block:14px!important;gap:18px!important}
.gig.zonder-beeld{grid-template-columns:88px minmax(0,1fr) minmax(0,18rem) auto!important}
.gig .gig-foto{width:112px!important;height:140px!important}
.gig .date{grid-template-columns:60px auto!important}
.gig .date b{font-size:3rem!important}
.gig .date small{font-size:.92rem!important}
.gig .artist{font-size:1.7rem!important}
.gig .show{font-size:1.08rem!important;margin-top:5px!important}
.gig .venue > a{font-size:1.15rem!important;gap:8px!important}
.gig .venue .ic-pin{width:18px!important;height:18px!important}
.gig .venue > span{font-size:1rem!important;padding-left:26px!important;margin-top:2px!important}
.gig .knoppen .btn.tickets{min-height:48px!important;min-width:9.6rem!important;font-size:1rem!important;padding-left:16px!important}
.gig .btn.in-agenda{min-height:46px!important;width:46px!important}
.gig .btn.in-agenda svg{width:21px!important;height:21px!important}
.gig .knoppen{margin-top:0!important}
}`;
const MOBIEL = `
@media (max-width:760px){
.gig{grid-template-columns:100px minmax(0,1fr)!important;gap:6px 12px!important;padding-block:14px!important}
.gig.zonder-beeld{grid-template-columns:76px minmax(0,1fr)!important}
.gig .date b{font-size:2.3rem!important}
.gig .date small{font-size:.85rem!important}
.gig .date .gig-beeld{margin-top:8px!important}
.gig .gig-foto{width:88px!important;height:110px!important}
.gig .artist{font-size:1.45rem!important}
.gig .show{font-size:.98rem!important;margin-top:4px!important}
.gig .venue > a{font-size:1.02rem!important}
.gig .venue .ic-pin{width:16px!important;height:16px!important}
.gig .venue > span{font-size:.92rem!important;padding-left:23px!important}
.gig .knoppen .btn.tickets{min-height:44px!important;min-width:8.8rem!important;font-size:.95rem!important;padding-left:14px!important}
.gig .btn.in-agenda{min-height:44px!important;width:44px!important}
.gig .btn.in-agenda svg{width:20px!important;height:20px!important}
.gig .knoppen{margin-top:4px!important}
}`;
const runs = [
  ['computer-nu', 1440, 900, ''], ['computer-voorstel', 1440, 900, COMPUTER],
  ['telefoon-nu', 390, 844, ''], ['telefoon-voorstel', 390, 844, MOBIEL],
];
(async () => {
  const b = await chromium.launch();
  for (const [naam, w, h, css] of runs) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await p.goto('http://localhost:4321/agenda/');
    await p.addStyleTag({ content: '[class*=cookie]{display:none!important}' + css });
    await p.waitForTimeout(400);
    const y = await p.evaluate(() => { const r = document.querySelector('#gigs .gig:not([hidden])'); return r.getBoundingClientRect().top + scrollY - 70; });
    await p.evaluate((y) => scrollTo(0, y), y);
    await p.waitForTimeout(300);
    const info = await p.evaluate(() => {
      const rijen = [...document.querySelectorAll('#gigs .gig:not([hidden])')].map((r) => r.getBoundingClientRect());
      const zichtbaar = rijen.filter((r) => r.top >= 0 && r.bottom <= innerHeight).length;
      return { hoogte: Math.round(rijen[0].height), heelZichtbaar: zichtbaar };
    });
    console.log(naam, JSON.stringify(info));
    await p.screenshot({ path: `klein-${naam}.png` });
    await p.close();
  }
  await b.close();
})();
