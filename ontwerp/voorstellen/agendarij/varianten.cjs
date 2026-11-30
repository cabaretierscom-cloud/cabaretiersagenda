const { chromium } = require('playwright');
const V = {
 huidig: '',
 A: `
.gig{grid-template-columns:222px minmax(0,1fr) minmax(0,17rem) auto!important;padding-block:20px!important}
.gig .gig-foto{width:124px!important;height:155px!important}
.gig .date b{font-size:3.1rem!important}
.gig .date small{font-size:.95rem!important}
.gig .artist{font-size:1.5rem!important}
.gig .show{font-size:1.08rem!important;margin-top:5px!important}
.gig .venue a{font-size:1.15rem!important}
.gig .venue span{font-size:1.05rem!important}
.gig .knoppen .btn.tickets{min-height:52px!important;min-width:10rem!important;font-size:1rem!important;padding-left:18px!important}
.gig .knoppen > :not(.btn){transform:scale(1.15)}
`,
 B: `
.gig{grid-template-columns:262px minmax(0,1fr) minmax(0,18rem) auto!important;padding-block:22px!important}
.gig .gig-foto{width:152px!important;height:190px!important;border-radius:8px!important}
.gig .date b{font-size:3.6rem!important}
.gig .date small{font-size:1rem!important}
.gig .artist{font-family:var(--font-display)!important;font-weight:900!important;font-size:2.2rem!important;line-height:1!important;letter-spacing:-.01em}
.gig .show{font-size:1.12rem!important;margin-top:8px!important}
.gig .venue a{font-size:1.2rem!important}
.gig .venue span{font-size:1.05rem!important}
.gig .knoppen .btn.tickets{min-height:58px!important;min-width:11rem!important;font-size:1.08rem!important;padding-left:20px!important}
.gig .knoppen > :not(.btn){transform:scale(1.25)}
`,
 C: `
.gig{grid-template-columns:232px minmax(0,1fr) auto!important;padding-block:20px!important}
.gig .gig-foto{width:132px!important;height:165px!important}
.gig .date b{font-size:3.2rem!important}
.gig .date small{font-size:.95rem!important}
.gig .date{grid-row:span 2}
.gig .main{grid-column:2;align-self:end}
.gig .venue{grid-column:2;grid-row:2;align-self:start;display:flex;flex-wrap:wrap;align-items:baseline;gap:0 8px}
.gig .venue > span{padding-left:0!important;display:inline!important}
.gig .side{grid-column:3;grid-row:1 / span 2}
.gig .artist{font-size:1.6rem!important}
.gig .show{font-size:1.1rem!important;margin-top:5px!important}
.gig .venue a{font-size:1.1rem!important}
.gig .venue span{font-size:1.05rem!important}
.gig .knoppen .btn.tickets{min-height:54px!important;min-width:10.5rem!important;font-size:1.02rem!important;padding-left:18px!important}
.gig .knoppen > :not(.btn){transform:scale(1.18)}
`,
};
(async () => {
  const b = await chromium.launch();
  for (const [k, css] of Object.entries(V)) {
    const p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
    await p.goto('http://localhost:4321/agenda/');
    await p.addStyleTag({ content: '[class*=cookie]{display:none!important}.site-header{position:static!important}' + css });
    await p.waitForTimeout(500);
    const boxes = (await Promise.all((await p.$$('.gig')).map((r) => r.boundingBox()))).filter((x) => x && x.height > 0);
    const a = boxes[0];
    const z = boxes[4];
    await p.screenshot({ path: `rij-${k}.png`, clip: { x: 0, y: a.y - 10, width: 1600, height: z.y + z.height - a.y + 20 } });
    await p.close();
  }
  await b.close();
})();
