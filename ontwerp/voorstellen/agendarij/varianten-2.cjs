const { chromium } = require('playwright');
const B2 = `
.gig{grid-template-columns:262px minmax(0,1fr) minmax(0,20rem) auto!important;padding-block:22px!important}
.gig .gig-foto{width:152px!important;height:190px!important;border-radius:8px!important}
.gig .date b{font-size:3.6rem!important}
.gig .date small{font-size:1rem!important}
.gig .artist{font-family:var(--font-display)!important;font-weight:900!important;font-size:2.2rem!important;line-height:1!important;letter-spacing:-.01em}
.gig .show{font-size:1.28rem!important;margin-top:8px!important}
.gig .show .label-genre,.gig .show .label-soort{font-size:.8rem!important}
.gig .venue > a{gap:9px!important}
.gig .venue a{font-size:1.4rem!important}
.gig .venue .ic-pin{width:21px!important;height:21px!important}
.gig .venue > span{padding-left:30px!important;margin-top:3px}
.gig .venue > span{font-size:1.2rem!important}
.gig .venue > span *{font-size:inherit!important}
.gig .knoppen .btn.tickets{min-height:58px!important;min-width:11rem!important;font-size:1.08rem!important;padding-left:20px!important}
.gig .knoppen > :not(.btn){transform:scale(1.25)}
`;
const MOBIEL = `
.gig{grid-template-columns:118px minmax(0,1fr)!important;gap:8px 14px!important;padding-block:18px!important}
.gig .date b{font-size:2.6rem!important}
.gig .date small{font-size:.9rem!important;max-width:none!important}
.gig .date .gig-beeld{margin-top:10px!important}
.gig .gig-foto{width:104px!important;height:130px!important;border-radius:8px!important}
.gig .artist{font-family:var(--font-display)!important;font-weight:900!important;font-size:1.75rem!important;line-height:1!important}
.gig .show{font-size:1.05rem!important;margin-top:6px!important}
.gig .venue a{font-size:1.12rem!important}
.gig .venue .ic-pin{width:18px!important;height:18px!important}
.gig .venue > span{padding-left:25px!important}
.gig .venue > span{font-size:1rem!important}
.gig .venue > span *{font-size:inherit!important}
.gig .knoppen .btn.tickets{min-height:50px!important;min-width:9.5rem!important;font-size:1rem!important;padding-left:16px!important}
`;
const runs = [
  ['B2-computer', 1600, B2],
  ['mobiel-huidig', 390, ''],
  ['mobiel-voorstel', 390, MOBIEL],
];
(async () => {
  const b = await chromium.launch();
  for (const [naam, w, css] of runs) {
    const p = await b.newPage({ viewport: { width: w, height: 1000 }, deviceScaleFactor: w < 500 ? 2 : 1 });
    await p.goto('http://localhost:4321/agenda/');
    await p.addStyleTag({ content: '[class*=cookie]{display:none!important}.site-header{position:static!important}' + css });
    await p.waitForTimeout(500);
    const boxes = (await Promise.all((await p.$$('.gig')).map((r) => r.boundingBox()))).filter((x) => x && x.height > 0);
    const a = boxes[0];
    const z = boxes[w < 500 ? 2 : 3];
    await p.screenshot({ path: `rij-${naam}.png`, clip: { x: 0, y: a.y - 10, width: w, height: z.y + z.height - a.y + 20 } });
    await p.close();
  }
  await b.close();
})();
