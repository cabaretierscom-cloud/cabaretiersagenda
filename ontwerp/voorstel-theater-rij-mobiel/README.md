# Voorstel: compactere agendarijen op theaterpagina's (telefoon)

24 december 2026, verzoek van de eigenaar: op de theaterpagina's staat op de telefoon veel witruimte in de voorstellingen, omdat de zaal in de rij wegvalt en de datumkolom met het affiche hoger is dan de tekst.

Rijen zonder zaal krijgen de class `zonder-zaal` (`gigRow()` in `src/templates.mjs`). Elk voorstel geldt alleen tot 760 px.

- **A: kleiner affiche.** Affiche 84 × 105 in plaats van 112 × 140, knoppen direct onder de labels.
- **B: datum boven de rij.** Datum en dag/tijd op één regel bovenaan, daaronder het affiche (84 × 105) naast naam, titel, labels en knoppen.
- **C: affiche rechts.** Smalle datumkolom links zoals op artiestpagina's, tekst in het midden, klein affiche (72 × 90) rechts, knoppen over de hele breedte.

Vergelijking: `vergelijking-390.png` en `vergelijking-320.png` (Nu, A, B, C; Theater De Liefde Haarlem).

## CSS (binnen @media (max-width: 760px))

### A
```css
.gig.zonder-zaal{grid-template-columns:96px minmax(0,1fr)}
.gig.zonder-zaal .gig-foto{width:84px;height:105px}
.gig.zonder-zaal .venue{display:none}
.gig.zonder-zaal .date{grid-row:span 2}
.gig.zonder-zaal .side{align-self:start;margin-top:6px}
```

### B
```css
.gig.zonder-zaal{grid-template-columns:96px minmax(0,1fr);row-gap:8px}.gig.zonder-zaal .gig-foto{width:84px;height:105px}
.gig.zonder-zaal .date{display:contents}
.gig.zonder-zaal .date b{grid-column:1/-1;grid-row:1}
.gig.zonder-zaal .date small{grid-column:1/-1;grid-row:1;align-self:end;margin:0 0 3px 6.4rem;max-width:none;white-space:nowrap}
.gig.zonder-zaal .date .gig-beeld{grid-column:1;grid-row:2/4;margin:0}
.gig.zonder-zaal .main{grid-column:2;grid-row:2;align-self:start}
.gig.zonder-zaal .venue{display:none}
.gig.zonder-zaal .side{grid-column:2;grid-row:3;align-self:start}
```

### C
```css
.gig.zonder-zaal{grid-template-columns:84px minmax(0,1fr) 72px;grid-template-rows:auto 1fr auto;column-gap:12px}
.gig.zonder-zaal .date{display:contents}
.gig.zonder-zaal .date b{grid-column:1;grid-row:1;font-size:2rem}

.gig.zonder-zaal .date small{grid-column:1;grid-row:2;align-self:start;max-width:none;font-size:1rem;white-space:normal;line-height:1.2}
.gig.zonder-zaal .date .gig-beeld{grid-column:3;grid-row:1/3;margin:0}
.gig.zonder-zaal .gig-foto{width:72px;height:90px}
.gig.zonder-zaal .main{grid-column:2;grid-row:1/3;align-self:start}
.gig.zonder-zaal .venue{display:none}
.gig.zonder-zaal .side{grid-column:1/-1;grid-row:3}
```
