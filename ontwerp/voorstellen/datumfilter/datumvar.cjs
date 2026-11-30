const { chromium } = require('playwright');

const CSS = `
[class*=cookie]{display:none!important}.site-header{position:static!important}
.dv-field{position:relative}
.dv-knop{display:inline-flex;align-items:center;gap:8px;min-height:50px;padding:0 16px;border-radius:999px;border:2px solid var(--ink);background:var(--paper);color:var(--ink);font:600 1rem var(--font-body);white-space:nowrap}
.dv-knop svg{width:20px;height:20px}
.dv-knop.actief{background:var(--ink);color:var(--paper)}
.dv-knop .x{margin-left:4px;font-size:1.1rem;opacity:.8}
.dv-pop{position:absolute;top:calc(100% + 8px);left:0;z-index:50;background:var(--paper);color:var(--ink);border:1.5px solid var(--ink);border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.15);padding:16px}
.dv-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px}
.dv-chips span{display:inline-flex;align-items:center;min-height:36px;padding:0 13px;border-radius:999px;border:1.5px solid var(--ink);font-weight:600;font-size:.92rem;white-space:nowrap}
.dv-chips span.aan{background:var(--ink);color:var(--paper)}
.dv-maand{width:296px}
.dv-maandkop{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}
.dv-maandkop b{font:800 1.45rem/1 var(--font-display);text-transform:lowercase}
.dv-maandkop i{display:inline-grid;place-items:center;width:34px;height:34px;border-radius:50%;border:1.5px solid var(--ink);font-style:normal;font-weight:700}
.dv-grid{display:grid;grid-template-columns:repeat(7,1fr);row-gap:4px;text-align:center}
.dv-grid .wd{font-size:.75rem;color:var(--ink-2);text-transform:uppercase;letter-spacing:.04em;padding:4px 0}
.dv-grid .d{height:38px;display:grid;place-items:center;font-weight:600;font-variant-numeric:tabular-nums;position:relative}
.dv-grid .d.voorbij{color:var(--ink-2);opacity:.4}
.dv-grid .d.tussen{background:var(--paper-2)}
.dv-grid .d.begin,.dv-grid .d.eind{background:var(--paper-2)}
.dv-grid .d.begin{border-radius:999px 0 0 999px}.dv-grid .d.eind{border-radius:0 999px 999px 0}
.dv-grid .d.begin span,.dv-grid .d.eind span{display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:var(--ink);color:var(--paper)}
.dv-grid .d.vandaag span{box-shadow:inset 0 0 0 1.5px var(--ink);border-radius:50%;width:38px;height:38px;display:grid;place-items:center}
.dv-voet{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:14px;padding-top:12px;border-top:2px dotted var(--ink)}
.dv-voet small{color:var(--ink-2);font-size:.9rem}
.dv-voet .btn-toon{display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border-radius:999px;background:var(--ink);color:var(--paper);font-weight:700}
/* B */
.dv-b{display:grid;grid-template-columns:170px auto auto;gap:24px}
.dv-b .dv-chips{flex-direction:column;flex-wrap:nowrap;margin:0;padding-right:20px;border-right:2px dotted var(--ink)}
.dv-b .dv-chips span{justify-content:flex-start;border:0;border-radius:8px;min-height:40px;font-size:1rem}
.dv-b .dv-chips span.aan{background:var(--paper-2);color:var(--ink);box-shadow:inset 3px 0 0 var(--ink)}
.dv-b .dv-voet{grid-column:1/-1;margin-top:0}
/* C: strook */
.dv-strook{display:flex;gap:6px;overflow:hidden;margin-top:14px;padding-bottom:4px}
.dv-dag{flex:0 0 auto;display:grid;justify-items:center;min-width:62px;padding:7px 6px 6px;border-radius:10px;border:1.5px solid #121212;background:#fff;color:#121212;line-height:1.05}
.dv-dag small{font-size:.72rem;text-transform:uppercase;letter-spacing:.05em;color:#4a4a57}
.dv-dag b{font:900 1.7rem/1 var(--font-display)}
.dv-dag em{font-style:normal;font-size:.75rem;color:#4a4a57}
.dv-dag.tussen{background:#efe9d9}
.dv-dag.begin,.dv-dag.eind{background:#121212;color:#fff}.dv-dag.begin small,.dv-dag.eind small,.dv-dag.begin em,.dv-dag.eind em{color:#ddd}
.dv-dag.weekend{box-shadow:inset 0 -4px 0 var(--riso-pink,#ff48b0)}
.dv-maandlabel{flex:0 0 auto;writing-mode:vertical-rl;transform:rotate(180deg);font:800 1rem var(--font-display);text-transform:lowercase;align-self:center;color:#121212}
.dv-strookkop{display:flex;align-items:center;justify-content:space-between;margin-top:14px;font-weight:600;color:#121212}
.dv-strookkop .dv-chips{margin:0}
.dv-strookkop .dv-chips span{background:#fff;color:#121212;border-color:#121212}
.dv-strookkop .dv-chips span.aan{background:#121212;color:#fff}
@media (max-width:760px){
  .dv-pop{position:fixed;left:0;right:0;top:auto;bottom:0;border-radius:18px 18px 0 0;padding:18px 16px 22px;border-width:1.5px 0 0}
  .dv-pop::before{content:"";display:block;width:44px;height:5px;border-radius:9px;background:var(--rule);margin:0 auto 12px}
  .dv-maand{width:auto}
  .dv-grid .d{height:44px}
  .dv-grid .d.begin span,.dv-grid .d.eind span,.dv-grid .d.vandaag span{width:44px;height:44px}
  .dv-b{display:block}
  .dv-b .dv-chips{flex-direction:row;flex-wrap:nowrap;overflow:hidden;border:0;padding:0;margin-bottom:14px}
  .dv-b .dv-chips span{border:1.5px solid var(--ink);border-radius:999px;min-height:36px;font-size:.92rem}
  .dv-b .dv-chips span.aan{background:var(--ink);color:var(--paper);box-shadow:none}
  .dv-b .dv-maand + .dv-maand{display:none}
  .dv-b .dv-voet{margin-top:14px}
  .dv-dag{min-width:56px}
}
`;

function bouw(variant) {
  const KAL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
  const WD = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'];
  const MAANDEN = ['januari','februari','maart','april','mei','juni','juli','augustus','september','oktober','november','december'];
  const vandaag = new Date(2026, 10, 30), van = new Date(2026, 11, 4), tot = new Date(2026, 11, 13);
  const zelfde = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  const maand = (j, m) => {
    const eerste = new Date(j, m, 1), dagen = new Date(j, m + 1, 0).getDate(), start = (eerste.getDay() + 6) % 7;
    let h = WD.map((w) => `<span class="wd">${w}</span>`).join('') + '<span></span>'.repeat(start);
    for (let d = 1; d <= dagen; d++) {
      const dt = new Date(j, m, d);
      const k = ['d', dt < vandaag ? 'voorbij' : '', zelfde(dt, vandaag) ? 'vandaag' : '', zelfde(dt, van) ? 'begin' : '', zelfde(dt, tot) ? 'eind' : '', dt > van && dt < tot ? 'tussen' : ''].join(' ');
      h += `<span class="${k}"><span>${d}</span></span>`;
    }
    return `<div class="dv-maand"><div class="dv-maandkop"><i>‹</i><b>${MAANDEN[m]} ${j}</b><i>›</i></div><div class="dv-grid">${h}</div></div>`;
  };
  const chips = (aan) => `<div class="dv-chips">${['Vanavond', 'Dit weekend', 'Volgende week', 'Deze maand'].map((c) => `<span class="${c === aan ? 'aan' : ''}">${c}</span>`).join('')}</div>`;
  const voet = '<div class="dv-voet"><small>4 dec – 13 dec</small><span class="btn-toon">Toon voorstellingen</span></div>';
  const knop = `<span class="dv-knop actief">${KAL}4 dec – 13 dec<span class="x">×</span></span>`;
  const veld = document.querySelector('#f-km').closest('.field');
  const nieuw = document.createElement('div');
  nieuw.className = 'field dv-field';
  if (variant === 'A') nieuw.innerHTML = knop + `<div class="dv-pop">${chips()}${maand(2026, 11)}${voet}</div>`;
  if (variant === 'B') nieuw.innerHTML = knop + `<div class="dv-pop"><div class="dv-b">${chips()}${maand(2026, 11)}${maand(2027, 0)}${voet}</div></div>`;
  if (variant === 'C') {
    nieuw.innerHTML = `<span class="dv-knop actief">${KAL}4 dec – 13 dec<span class="x">×</span></span>`;
    let s = '';
    for (let i = 0; i < 24; i++) {
      const dt = new Date(2026, 10, 30 + i);
      if (dt.getDate() === 1) s += `<span class="dv-maandlabel">${MAANDEN[dt.getMonth()]}</span>`;
      const k = ['dv-dag', [0, 6].includes(dt.getDay()) ? 'weekend' : '', zelfde(dt, van) ? 'begin' : '', zelfde(dt, tot) ? 'eind' : '', dt > van && dt < tot ? 'tussen' : ''].join(' ');
      s += `<span class="${k}"><small>${i === 0 ? 'vandaag' : WD[(dt.getDay() + 6) % 7]}</small><b>${dt.getDate()}</b><em>${MAANDEN[dt.getMonth()].slice(0, 3)}</em></span>`;
    }
    const strook = document.createElement('div');
    strook.innerHTML = `<div class="dv-strookkop">${chips()}</div><div class="dv-strook">${s}</div>`;
    veld.parentElement.after(strook);
  }
  veld.after(nieuw);
}

(async () => {
  const b = await chromium.launch();
  for (const v of ['A', 'B', 'C']) for (const [w, h, t] of [[1440, 900, 'computer'], [390, 844, 'telefoon']]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await p.goto('http://localhost:4321/agenda/');
    await p.addStyleTag({ content: CSS });
    await p.evaluate(bouw, v);
    await p.waitForTimeout(400);
    await p.screenshot({ path: `datum-${v}-${t}.png` });
    await p.close();
  }
  await b.close();
})();
