# Voorstel: Uitverkocht links van de stippellijn

24 december 2026, verzoek van de eigenaar: op de telefoon staat de stempel Uitverkocht in rijen zonder affiche (artiest- en voorstellingspagina's) nu tussen de plaats en de knoppen. In dit voorstel staat hij links van de stippellijn, in de lege ruimte onder datum en tijd, op de hoogte van de knoppen. De rij wordt daardoor ongeveer 80 px lager.

Alleen tot 760 px en alleen in rijen zonder affiche (`zonder-beeld`); rijen met affiche hebben de stempel al op het affiche.

Vergelijking: `vergelijking.png` (nu en voorstel, 390 en 320 px, artiestpagina van Peter Pannekoek).

## CSS

```css
@media (max-width:760px){
.gig.zonder-beeld .side{display:contents}.gig.zonder-beeld .date{grid-column:1;grid-row:1/span 3}.gig.zonder-beeld .main{grid-column:2;grid-row:1}.gig.zonder-beeld .venue{grid-column:2;grid-row:2}
.gig.zonder-beeld .side .status.stempel{grid-column:1;grid-row:3;align-self:center;justify-self:start;font-size:.78rem;padding:3px 5px 2px;letter-spacing:.03em;white-space:nowrap;z-index:1}
.gig.zonder-beeld .knoppen{grid-column:2;grid-row:3}
}
```
