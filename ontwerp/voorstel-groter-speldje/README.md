# Voorstel: groter speldje bij het theater in de agendarijen

24 december 2026, verzoek van de eigenaar. Geldt voor alle agendarijen met een speldje (/agenda/, genre-, plaats-, artiest- en voorstellingspagina's, /in-de-buurt/; dezelfde classes in `gigRow()` en `rijVoor()`).

- **A: groter, op de regel van het theater.** Speldje 24 px (telefoon 22 px) in plaats van 18/16 px, zwart in plaats van grijs; de plaats lijnt uit met de naam.
- **B: groot, naast naam en plaats samen.** Speldje 30 px (telefoon 28 px), zwart, verticaal in het midden van naam en plaats, zoals een icoon bij een adres.

Schermafbeeldingen: `telefoon.png` (390 px, /agenda/ en een artiestpagina) en `computer.png` (1300 px). Op 320 px past alles.

## CSS A
```css
.gig .venue > a{gap:9px}.gig .venue .ic-pin{width:24px;height:24px;color:var(--ink)}.gig .venue > span{padding-left:33px}
@media (max-width:760px){.gig .venue .ic-pin{width:22px;height:22px}.gig .venue > span{padding-left:31px}}
```

## CSS B
```css
.gig .venue{position:relative;padding-left:40px}.gig .venue > a{display:inline}.gig .venue .ic-pin{position:absolute;left:0;top:50%;translate:0 -50%;width:30px;height:30px;color:var(--ink)}.gig .venue > span{display:block;padding-left:0}
@media (max-width:760px){.gig .venue{padding-left:36px}.gig .venue .ic-pin{width:28px;height:28px}}
```
