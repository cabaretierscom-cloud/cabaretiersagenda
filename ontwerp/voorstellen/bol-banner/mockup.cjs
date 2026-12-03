const { chromium } = require('playwright');
const LINK = 'https://partner.bol.com/click/click?p=2&t=url&s=1336381&f=TXL&url=https%3A%2F%2Fwww.bol.com%2Fnl%2Fnl%2Fp%2F-%2F9300000287558030%2F&name=Femme%20vitaal%2C%20Tineke%20Schouten';
const FOTO = '/fotos/promo/boek-femme-vitaal.jpg';
const css = `
.bol-a,.bol-b,.bol-c{margin:28px 0 36px;font-family:inherit}
.bol-lbl{font-size:.75rem;letter-spacing:.06em;text-transform:uppercase;color:var(--muted,#666);margin:0 0 6px}
.bol-a .kader{border:3px solid var(--ink);border-radius:12px;box-shadow:6px 6px 0 var(--ink);padding:16px;background:var(--bg,#fff);max-width:560px}
.bol-b{display:grid;grid-template-columns:130px 1fr;gap:20px;align-items:center;border:3px solid var(--ink);border-radius:12px;box-shadow:6px 6px 0 var(--ink);padding:16px;max-width:640px;background:var(--bg,#fff);position:relative}
.bol-b img{width:130px;height:201px;object-fit:cover;box-shadow:4px 4px 0 #121212;border-radius:6px;display:block}
.bol-b h3{font-family:'Big Shoulders Display',sans-serif;font-weight:800;font-size:2.1rem;line-height:1;margin:0 0 4px;text-transform:uppercase}
.bol-b .wie{margin:0 0 10px;font-size:1.05rem}
.bol-b .zin{margin:0 0 14px;color:var(--muted,#555)}
.bol-knop{display:inline-flex;align-items:center;gap:12px;height:48px;padding:0 18px;border-radius:10px;background:var(--riso-yellow);color:#121212;border:2px solid #121212;font-family:'Big Shoulders Display',sans-serif;font-weight:800;font-size:1.25rem;text-transform:uppercase;text-decoration:none}
.bol-knop span{border-left:2px dashed #121212;padding-left:12px;font-family:'Instrument Sans',sans-serif;font-size:.85rem;font-weight:600;text-transform:none}
.bol-b .bol-lbl{position:absolute;top:-11px;left:14px;background:var(--bg,#fff);padding:0 6px;margin:0}
.bol-c{position:relative;overflow:hidden;display:flex;align-items:center;gap:18px;background:var(--riso-aqua);color:#121212;border-radius:14px;padding:14px 20px 14px 14px}
.bol-c::before{content:"";position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.55) 1.6px,transparent 1.8px);background-size:14px 14px;mask-image:linear-gradient(225deg,#000,transparent 60%);pointer-events:none}
.bol-c img{width:72px;height:111px;object-fit:cover;border-radius:4px;box-shadow:4px 4px 0 #121212;position:relative}
.bol-c .tekst{flex:1;position:relative}
.bol-c strong{display:block;font-family:'Big Shoulders Display',sans-serif;font-weight:800;font-size:1.6rem;line-height:1;text-transform:uppercase}
.bol-c small{display:block;margin-top:4px;font-size:.95rem}
.bol-c .bol-knop{background:#fff;position:relative}
.bol-c .bol-lbl{position:absolute;top:6px;right:12px;margin:0;color:#121212;opacity:.7;font-size:.65rem}
@media (max-width:760px){
 .bol-b{grid-template-columns:96px 1fr;gap:14px;padding:14px}
 .bol-b img{width:96px;height:148px}
 .bol-b h3{font-size:1.6rem}
 .bol-b .zin{display:none}
 .bol-b .bol-knop{height:44px;font-size:1.05rem;padding:0 12px}
 .bol-c{flex-wrap:wrap;padding:14px}
 .bol-c .tekst{flex-basis:calc(100% - 90px)}
 .bol-c .bol-knop{width:100%;justify-content:center}
}`;
const html = {
  A: `<div class="bol-a"><p class="bol-lbl">Advertentie</p><div class="kader">
<img src="/fotos/promo/bol-widget.png" alt="" style="width:370px;display:block"></div></div>`,
  B: `<aside class="bol-b" aria-label="Advertentie"><p class="bol-lbl">Advertentie</p><img src="${FOTO}" alt="">
<div><h3>Femme Vitaal</h3><p class="wie">Het boek van Tineke Schouten</p><p class="zin">Lachend ouder worden op z’n Tinekes.</p>
<a class="bol-knop" href="${LINK}" rel="sponsored noopener" target="_blank">Koop het boek <span>bol.com ›</span></a></div></aside>`,
  C: `<aside class="bol-c" aria-label="Advertentie"><p class="bol-lbl">Advertentie</p><img src="${FOTO}" alt="">
<div class="tekst"><strong>Femme Vitaal</strong><small>Het boek van Tineke Schouten: lachend ouder worden op z’n Tinekes</small></div>
<a class="bol-knop" href="${LINK}" rel="sponsored noopener" target="_blank">Koop het boek <span>bol.com ›</span></a></aside>`,
};
(async () => {
  const b = await chromium.launch();
  for (const [optie, h] of Object.entries(html)) for (const w of [1440, 390]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2 });
    await p.goto('http://localhost:4321/artiesten/tineke-schouten/');
    await p.addStyleTag({ content: '[class*=cookie]{display:none!important}' + css });
    await p.evaluate((h) => {
      const kop = document.querySelector('.speellijst-kop');
      const t = document.createElement('template'); t.innerHTML = h;
      const frag = t.content;
      // scripts uit een template draaien niet: opnieuw aanmaken
      frag.querySelectorAll('script').forEach((s) => { const n = document.createElement('script'); [...s.attributes].forEach((a) => n.setAttribute(a.name, a.value)); n.textContent = s.textContent; s.replaceWith(n); });
      kop.before(frag);
    }, h);
    await p.waitForTimeout(600);
    const el = await p.$('.bol-' + optie.toLowerCase());
    const y = await el.evaluate((e) => e.getBoundingClientRect().top + scrollY);
    await p.evaluate((y) => scrollTo(0, y - (innerWidth < 800 ? 220 : 300)), y);
    await p.waitForTimeout(300);
    await p.screenshot({ path: `bol-${optie}-${w}.png` });
    await p.close();
  }
  await b.close();
})();
