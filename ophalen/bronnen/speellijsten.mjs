// Speellijsten op de eigen websites van artiesten. Daar staan ook de kleine zalen die we niet per
// theater ophalen. Per artiest: de pagina en welke stukjes van een rij plaats, zaal en titel zijn
// (zie lib/speellijst.mjs). Bron van zo'n speeldatum is de speellijst van de artiest.
// samenvoegen.mjs koppelt de zaal aan een bekend theater in dezelfde plaats, en slaat een avond over
// die een theaterbron al heeft (zelfde artiest, plaats en datum).
import { readFileSync } from "node:fs";
import { getText } from "../lib/http.mjs";
import { speellijstRijen, leesRij } from "../lib/speellijst.mjs";
import { netteNaam } from "../lib/normaliseer.mjs";

// Met vast: plaats en zaal nooit omdraaien ("De Rijp" lijkt op een zaalnaam). Met nederlands: rij is in
// Nederland bij een Belgische artiest.
// Met scheiding: teken tussen datum, plaats en titel op één regel ("5.11.2026 ✦ Aalst, CC De Werf").
// Met jaarUitMaandkop: zie jaarErbij() hieronder.
// Met titel: de titel van de voorstelling, als de site er statussen of "Try-out" in zet.
// Met weekdagControle: staat er een weekdag in de rij die niet bij de datum past, dan is het jaartal
// waarschijnlijk fout geraden (oude seizoenen zonder jaartal op de pagina) en slaan we de rij over.
// Niet standaard: op veel sites staat de weekdag van de volgende rij aan het eind van de vorige.
const WEEKDAGEN = ["zo", "ma", "di", "wo", "do", "vr", "za"];
const WEEKDAG = /^(zondag|maandag|dinsdag|woensdag|donderdag|vrijdag|zaterdag|zo|ma|di|wo|do|vr|za)\.?$/i;
function weekdagKlopt(rij) {
  const dag = WEEKDAGEN[new Date(`${rij.datum}T12:00:00Z`).getUTCDay()];
  return rij.cellen.every((c) => !WEEKDAG.test(c.trim()) || c.trim().slice(0, 2).toLowerCase() === dag);
}

// Met jaarUitMaandkop: de rijen hebben alleen dag en maand ("05-11"); het jaar staat in de kop erboven
// ("november 2026"). Zet dat jaar achter elke datum tot de volgende kop.
const MAANDNAMEN = "januari|februari|maart|april|mei|juni|juli|augustus|september|oktober|november|december";
// Ook rijen met "03 apr" (Bob Koomen): daar komt het jaar achter de maand ("03 apr 2026").
// Ook "vr 11/12" met weekdag en schuine streep (Jasper van der Veen, december 2026).
function jaarErbij(html) {
  let jaar = null;
  return html.replace(new RegExp(`(?:${MAANDNAMEN})(?:\\s|&nbsp;)+(20\\d\\d)|>(\\s*(?:[a-z]{2,3}\\.?\\s+)?)(\\d{1,2})[-/](\\d{1,2})(\\s*)<|>(\\s*)(\\d{1,2}\\s+(?:jan|feb|mrt|maa|apr|mei|jun|jul|aug|sep|sept|okt|nov|dec)\\.?)(\\s*)<`, "gi"), (m, j, voor, d, mnd, na, voor2, dagMaand, na2) => {
    if (j) { jaar = j; return m; }
    if (dagMaand) return jaar ? `>${voor2}${dagMaand} ${jaar}${na2}<` : m;
    return jaar ? `>${voor}${d}-${mnd}-${jaar}${na}<` : m;
  });
}

// Met seizoen: de rijen hebben alleen dag en maand ("25 sep") en de pagina noemt het seizoen ("seizoen 2026/2027",
// Buğra Gedik, december 2026). Augustus tot en met december krijgt het eerste jaar, januari tot en met juli het tweede.
function seizoenJaar(html) {
  const s = html.match(/seizoen\s+(20\d\d)\s*[/-]\s*(20\d\d)/i);
  if (!s) return html;
  const tweede = /^(jan|feb|mrt|maa|apr|mei|jun|jul)/i;
  return html.replace(/>(\s*)(\d{1,2}\s+(jan|feb|mrt|maa|apr|mei|jun|jul|aug|sep|sept|okt|nov|dec)[a-z]*\.?)(\s*)</gi,
    (m, voor, dagMaand, mnd, na) => `>${voor}${dagMaand} ${tweede.test(mnd) ? s[2] : s[1]}${na}<`);
}

const PZ = ["plaats", "zaal"], ZP = ["zaal", "plaats"];
const PZT = ["plaats", "zaal", "titel"], ZPT = ["zaal", "plaats", "titel"];
const TPZ = ["titel", "plaats", "zaal"], TZP = ["titel", "zaal", "plaats"], PTZ = ["plaats", "titel", "zaal"];
const PROVINCIE = /^(Groningen|Friesland|Fryslân|Drenthe|Overijssel|Flevoland|Gelderland|Utrecht|Noord-Holland|Zuid-Holland|Zeeland|Noord-Brabant|Limburg)$|uitverkocht/i;

// deel: [van, tot] (RegExp of null): alleen het stuk van de pagina tussen die twee plekken, voor een site met twee
// speellijsten (Maaike Dirkje Hop en De Dubieuze Avond).
function stuk(html, [van, tot]) {
  const b = van ? html.search(van) : 0;
  if (b < 0) return "";
  const rest = html.slice(b);
  const e = tot ? rest.slice(1).search(tot) : -1;
  return e < 0 ? rest : rest.slice(0, e + 1);
}

// "Blauwe Kei, Theater aan de Noordkade" is één zaal (in Veghel); de komma of het streepje maakte er een plaats van.
const NOORDKADE = [[/Blauwe Kei\s*(?:,|-|–|&ndash;|&#8211;)\s*Theater aan de Noordkade/gi, "Theater De Blauwe Kei"]];

const ARTIESTEN = [
  { naam: "Alex Agnew", url: "https://alexagnew.be/tour-data/", volgorde: ["-", "titel", "plaats", "zaal"], land: "BE", alleen: /^Comedy\b/ },
  { naam: "Alex Ploeg", url: "https://www.alexploeg.nl/", volgorde: PZT },
  { naam: "An Nelissen", url: "https://www.annelissen.com/", volgorde: TPZ, land: "BE" },
  { naam: "Andries Tunru", url: "https://www.andriestunru.nl/", volgorde: PZ },
  { naam: "Annick Boer", url: "https://annickboer.nl/speellijst/", volgorde: PZ, titel: "Vol Erin!" },
  { naam: "Baas & Adriani", url: "https://www.baasenadriani.nl/", volgorde: ZP },
  { naam: "Berit Companjen", url: "https://beritcompanjen.nl/", volgorde: PZ },
  { naam: "Bert Gabriëls", url: "https://www.bertgabriels.be/", volgorde: ZP, land: "BE" },
  { naam: "Bert Visscher", url: "https://www.bertvisscher.nl/", volgorde: ZP, splits: /^Bert 65\s+|\s+[-–—/|]\s+|,\s+/, overslaan: /sunshine boys/i },
  { naam: "Blauwe Vinkjes", url: "https://blauwevinkjes.nl/agenda/", volgorde: PZ },
  { naam: "Bob Koomen", url: "https://bobkoomen.nl/", volgorde: PZ, titel: "Peer", jaarUitMaandkop: true },
  { naam: "Boban Braspenning", url: "https://www.bobanbraspenning.nl/", volgorde: PZ },
  { naam: "Buğra Gedik", url: "https://bugragedik.nl/agenda/", volgorde: PZ, titel: "Ğelukkig Ğeboren", seizoen: true, overslaan: /benefit|dubbelen|extra show|cabaretcombi/i },
  { naam: "Christel de Laat", url: "https://www.christeldelaat.nl/speellijst/", volgorde: ZP },
  { naam: "Claudia de Breij", url: "https://www.claudiadebreij.nl/", volgorde: PZT },
  { naam: "Daan van der Hoeven", url: "https://www.daanvanderhoeven.nl/", volgorde: PZ },
  { naam: "David Linszen", url: "https://davidlinszen.nl/", volgorde: TPZ },
  { naam: "De Broers van Arkel", url: "https://www.debroersvanarkel.nl/speellijst", volgorde: PZ },
  { naam: "De Cabaret Club", url: "https://decabaretclub.nl/", volgorde: ZPT, herschrijf: NOORDKADE },
  { naam: "De Interventie", url: "https://www.deinterventie.com/speellijst", volgorde: ZP, ruis: /^nationaal theaterweekend$/i },
  { naam: "De Mugge van Brugge", url: "https://www.demuggevanbrugge.be/", volgorde: PZ, land: "BE", ruis: /^pre ?mi[eè]re$|^\d+u\b/i },
  { naam: "De Volksjury", url: "https://www.devolksjury.be/", volgorde: TPZ, land: "BE", splits: /\s*\(B\)\s*|\s+[-–—/|]\s+|,\s+/, ruis: /^read more|^sold out$|^laatste tickets$/i },
  { naam: "Die Verdammte Spielerei", url: "https://www.dieverdammtespielerei.be/agenda-and-tickets", volgorde: TPZ, land: "BE", scheiding: /\s*✦\s*/g, alleen: /Porselijm/ },
  { naam: "Dolf Jansen", url: "https://dolfjansen.com/schaamteloos/", volgorde: ZP, titel: "Schaamteloos" },
  { naam: "Dorine Wiersma", url: "https://www.dorinewiersma.nl/speellijst", volgorde: PZ, titel: "Gaandeweg" },
  { naam: "Elfie Tromp", url: "https://elfietromp.nl/speellijst/", volgorde: ZPT },
  { naam: "Erhan Demirci", url: "https://www.erhandemirci.be/", volgorde: PZ, titel: "Made in cité", land: "BE", deel: [/Speeldata Made In Cit/i, null] },
  { naam: "Esther van der Voort", url: "https://esthervandervoort.com/", volgorde: ZP, herschrijf: NOORDKADE },
  { naam: "Fabian Franciscus", url: "https://www.fabianfranciscus.nl/", volgorde: TZP, ruis: /^(grote|kleine|middel)\s*zaal$/i },
  { naam: "Femke Vernij", url: "https://www.femkevernij.nl/adhd", volgorde: ["plaats", "-", "-", "zaal"], titel: "Alle Dagen Heel Divers", ruis: /^(jan|feb|mrt|apr|april|mei|jun|juni|jul|juli|aug|sep|sept|okt|nov|dec|theaterdiner|matinee)\b/i },
  { naam: "Fieke Opdam", url: "https://www.fiekeopdam.nl/", volgorde: ZP },
  { naam: "Firma Frictie", url: "https://firmafrictie.nl/speellijst/", volgorde: PZT, ruis: /^voorstelling:?$|tickets/i },
  { naam: "Freek de Jonge", url: "https://www.freekdejonge.nl/", volgorde: TZP, overslaan: /hella|verzetsmuseum|voorlezen|signeren|filmvertoning|rondleiding/i },
  { naam: "Gerrie Smits", url: "https://www.gerriesmits.nl/", volgorde: TZP, titel: "Oudejaarsconference 2026: Klem", weekdagControle: true, ruis: /^bekijk detail$/i },
  { naam: "Gewoon Aans", url: "https://gewoonaans.nl/speellijst/", volgorde: ZP, ruis: /^bestel kaarten$/i },
  { naam: "Glodi Lugungu", url: "https://www.glodilugungu.nl/", volgorde: PZ },
  // labloemen.nl/renaissance-2-0-reprise/ toont de speellijst van Impact Entertainment (zelfde opmaak als Greg Shapiro).
  { naam: "Han Solo", url: "https://www.hansolo.be/", volgorde: PZ, titel: "Psycho Solo: Lof der Zotheid", land: "BE", deel: [null, /Reeds gespeelde shows/i], overslaan: /kerstspecial|comedy ?avond/i, herschrijf: [[/\s(\d{1,2})U(?=\s*<)/g, " ($1u00)"]] },
  { naam: "Karin Bloemen", url: "https://www.impactentertainment.nl/voorstelling/karin_bloemen_renaissance_2.0-2627/speellijst-iframe", volgorde: PZ, titel: "Renaissance 2.0", belgisch: /\bGeel\b|De Werft/, ruis: /data-sales|^\d{9,}$|kaarten reserveren|laatste kaarten!?|^uitverkocht!?$|^\d{3,4}-\d{3,}$/i },
  { naam: "Greg Shapiro", url: "https://www.impactentertainment.nl/voorstelling/greg_shapiro_king_me-2627/speellijst-iframe", volgorde: PZ, titel: "King Me - 250 years of Donald Trump", ruis: /data-sales|^\d{9,}$|kaarten reserveren|^uitverkocht!?$|^\d{3,4}-\d{5,}$/i },
  // Grof Geschud: eigen bron grofgeschud.mjs (de site toont maar tien avonden, de rest via "Toon meer").
  { naam: "Guido Spek", url: "https://www.guidospek.com/", volgorde: PZ, overslaan: /verplaats/i },
  { naam: "Guido Weijers", url: "https://www.guidoweijers.nl/speellijst", volgorde: PZT },
  { naam: "Hans Teeuwen", url: "https://www.hansteeuwen.nl/", volgorde: ZP, weekdagControle: true },
  { naam: "Helligen Hendrik", url: "https://www.helligenhendrik.nl/tourschema/", volgorde: PZ },
  { naam: "Hetty Helsmoortel", url: "https://www.hettyhelsmoortel.be/", volgorde: TPZ, land: "BE", nederlands: /Goirle/, titel: "Missie 2026", ruis: /^(try-out|tour)\s*\(16\+\)$|^___/i },
  // Per rij eerst de naam van de avond ("Oudejaarsconference", "Best of Stand-Up"), dan de zaal en de plaats.
  { naam: "Hidde van Gestel", url: "https://www.hiddevangestel.nl/", volgorde: TZP, titel: "Cum Laude" },
  { naam: "Jacques Vermeire", url: "https://www.jacquesvermeire.be/", volgorde: PZ, land: "BE", nederlands: /Terneuzen|Roosendaal/, splits: /\s*[-–—]\s*(?=\d)|\s+[-–—/|]\s+|,\s*/ },
  { naam: "Jade Mintjens", url: "https://jademintjens.be/speellijst/", volgorde: ZP, land: "BE" },
  { naam: "Jan Jaap van der Wal", url: "https://www.janjaapvanderwal.nl/speellijst/", volgorde: PZT, belgisch: /vlaanderen/i },
  { naam: "Jan Van Looveren", url: "https://www.janvanlooveren.com/speellijst", volgorde: ZP, land: "BE", ruis: /^tickets$/i },
  { naam: "Jandino Asporaat", url: "https://www.jandino.nl/speellijst/", volgorde: PZ },
  { naam: "Janneke Jager", url: "https://jannekejager.nl/", volgorde: TZP },
  { naam: "Jasper van der Veen", url: "https://www.jaspervanderveen.com/speellijst/", volgorde: TZP, titel: "Op scherp", jaarUitMaandkop: true,
    // Elke rij staat er nog eens voor de telefoon (tr.mobwat); "THEATERWEEKEND - " voor de titel splitste de rij.
    herschrijf: [[/<tr class=mobwat>[\s\S]*?<\/tr>/gi, ""], [/THEATERWEEKEND\s*-\s*/g, ""]] },
  { naam: "Jay Francis", url: "https://jayfrancis.nl/agenda", volgorde: PZT },
  { naam: "Jeroens Clan", url: "https://www.jeroensclan.com/", volgorde: PZ },
  { naam: "Johan Goossens", url: "https://www.johangoossens.nl/speellijst", volgorde: ZP },
  { naam: "Johnny de Mol", url: "https://dgtheater.nl/voorstelling/johnny-de-mol", volgorde: PZ, titel: "Goed dat jij bestaat!", ruis: /data-sales|^\d{9,}$|kaarten reserveren|^uitverkocht!?$|^\d{3,4}-\d{5,}$/i },
  { naam: "Joosen en de Jager", url: "https://www.joosenendejager.nl/speellijst", volgorde: PTZ },
  // Per rij staat de zaal vóór de datum (en de datum twee keer, voor computer en telefoon): zonder herschrijven kreeg
  // elke zaal de datum van de rij erboven (mail van Het Theater Blaricum, december 2026: 5 in plaats van 6 maart).
  { naam: "Joost Spijkers", url: "https://www.joostspijkers.nl/", volgorde: ZP, herschrijf: [[/<div[^>]*class="everi hideon640">[\s\S]*?<\/div><\/div>/g, ""], [/(<div class="inevents"[^>]*>)([\s\S]*?)(<div[^>]*class="showon640">[\s\S]*?<\/div>)/g, "$1$3$2"], [/<b>(\d\d:\d\d)<\/b> &nbsp; ([^<]*)/g, "$2 $1"]] },
  { naam: "Jules Keeris", url: "https://www.juleskeeris.nl/speellijst.html", volgorde: PZ, titel: "Knegsel-Zuid", overslaan: /comedy|cabaret ?club|cabaretavond|cabaretcollege|line-up|\(mc\)/i, splits: /\s*\|\s*|\s+[-–—/]\s+|,\s+/, ruis: /^kaarten$|nieuw in verkoop/i },
  { naam: "Kasper van der Laan", url: "https://kaspervanderlaan.nl/speellijst/", volgorde: PTZ },
  { naam: "Klaas van der Eerden", url: "https://www.klaasvandereerden.nl/", volgorde: PZT },
  { naam: "Kor Hoebe", url: "https://korhoebe.nl/", volgorde: ZP, ruis: PROVINCIE },
  { naam: "Lebbis", url: "https://www.bunkertheaterzaken.nl/artiesten/lebbis/", volgorde: TPZ },
  { naam: "Leon van der Zanden", url: "https://www.leonvanderzanden.nl/speellijst/", volgorde: ZPT },
  { naam: "Lieven Scheire", url: "https://www.lievenscheire.be/", volgorde: TPZ, land: "BE", overslaan: /kleine nerds|\(\d\+\)\s*$/i },
  { naam: "Lisa Ostermann", url: "https://lisaostermann.nl/", volgorde: PZT },
  // "Shows in het verleden" staan zonder jaar onder de speellijst: niet lezen (24 september 2026 werd 2027).
  { naam: "Lovella Telesford", url: "https://lovellatelesford.nl/", volgorde: ZPT, deel: [null, /Shows in het verleden/i] },
  { naam: "Luuk Ransijn", url: "https://www.luukransijn.nl/", volgorde: PZ },
  // De Dubieuze Avond staat ook op haar site, maar zij stelt die avond alleen samen (mail van Theater De Liefde,
  // december 2026): die rijen niet bij haar, maar als eigen reeks De Dubieuze Avond (het blok "Speellijst Dubieuze
  // Avond"; Comedyhuis heeft de avond zelf al als comedyavond).
  { naam: "Maaike Dirkje Hop", url: "https://www.maaikedirkjehop.nl/", volgorde: PZ, vast: true, splits: /\s*-\s+|\s+-\s*/, ruis: /^dubbel met|^erkenning,? de musical/i, deel: [null, /<h2>\s*De Dubieuze Avond/i], overslaan: /dubieuze avond/i },
  { naam: "De Dubieuze Avond", url: "https://www.maaikedirkjehop.nl/", volgorde: PZ, vast: true, genre: "stand-up", deel: [/Speellijst Dubieuze Avond/i, />\s*Zakelijk\s*</i], overslaan: /comedyhuis/i },
  { naam: "Maarten Westra Hoekzema", url: "https://www.maartenwestrahoekzema.com/", volgorde: TPZ, belgisch: /Mortsel|Morstel|Moorsele|Gent|Kortrijk|\b(OC|CC|GC)\s/, ruis: /^(monday|tuesday|wednesday|thursday|friday|saturday|sunday)$/i },
  { naam: "Maartje en Kine", url: "https://www.maartjeenkine.nl/speellijst/", volgorde: PZT },
  { naam: "Marja van Katendrecht", url: "https://marjavankatendrecht.nl/tickets/", volgorde: TZP },
  { naam: "Marjolijn van Kooten", url: "https://www.marjolijnvankooten.nl/speellijst/", volgorde: PZT },
  { naam: "Marco Lopes", url: "https://www.marcolopes.nl/speellijst2026/", volgorde: TPZ, genre: "stand-up" },
  { naam: "Marlijn Weerdenburg", url: "https://www.marlijnweerdenburg.nl/tickets", volgorde: ZP, ruis: /^tickets$/i },
  { naam: "Max van den Burg", url: "https://maxvandenburg.nl/", volgorde: PTZ },
  { naam: "Merijn Scholten", url: "https://merijnscholten.nl/", volgorde: PTZ },
  { naam: "Micha Wertheim", url: "https://www.michawertheim.nl/agenda/", volgorde: TPZ, splits: /,\s+/, ruis: /^sold out/i, overslaan: /echt gebeurd|brievenbus|kaartjes te koop/i },
  { naam: "Michael Van Peel", url: "https://www.michaelvanpeel.be/", volgorde: TPZ, land: "BE" },
  { naam: "Mike Boddé", url: "https://www.mikebodde.nl/", volgorde: ZP },
  { naam: "Mohsin Abbas", url: "https://www.mohsinabbas.be/speellijst", volgorde: TZP, land: "BE" },
  { naam: "Nabil Aoulad Ayad", url: "https://www.nabil.eu/speellijst", volgorde: PZ, titel: "Daar is hij weer!", belgisch: /Antwerpen/, scheiding: /\b\d{1,2}-\d{1,2}-20\d\d\s+\d{1,2}:\d{2}\b/g },
  { naam: "Najib Amhali", url: "https://najibamhali.nl/speellijst/", volgorde: PZ },
  { naam: "Nathalie Baartman", url: "https://nathaliebaartman.nl/voorstellingen/", volgorde: ZPT },
  { naam: "Nele Bauwens", url: "https://www.nelebauwens.be/", volgorde: PZ, land: "BE", splits: /\s+[-–—/|]\s+|,\s*/, ruis: /^(speeldata|google agenda|ical|outlook|[a-z]{3}|\d{1,2}|\d{1,2}:\d{2} [ap]\.m\.|evenement bekijken.*)$/i },
  { naam: "Nienke Plas", url: "https://nienkeplas.com/theater-voorstellingen/", volgorde: PZ },
  { naam: "Niet Schieten!", url: "https://nietschieten.nl/speellijst-het-hoogtepunt-26-27/", volgorde: ZP, titel: "Het Hoogtepunt", ruis: /^www\.|^\d{3,4}-\d{5,}$|^l$/i },
  { naam: "Niki Jacobs", url: "https://www.nikijacobs.nl/speellijst/", volgorde: TZP, ruis: /^bestel kaarten$/i },
  { naam: "Nilgün Yerli", url: "https://www.nilgunyerli.nl/speellijst", volgorde: PZ },
  { naam: "Patrick Nederkoorn", url: "https://patricknederkoorn.nl/speellijst/", volgorde: TZP },
  { naam: "Pepijn Schoneveld", url: "https://www.pepijnschoneveld.nl/speellijst/", volgorde: PZ },
  { naam: "Peter Pannekoek", url: "https://peterpannekoek.nl/", volgorde: PZT },
  { naam: "Peter van Ewijk", url: "https://www.petervanewijk.nl/speellijst", volgorde: TZP },
  { naam: "Piet van Eeghen", url: "https://www.pietvaneeghen.nl/", volgorde: PZ },
  { naam: "Plien en Bianca", url: "https://plienenbianca.nl/speellijsten/", volgorde: ZP },
  { naam: "Preuteleute", url: "https://www.preuteleute.be/shows", volgorde: PZ, titel: "V", land: "BE", ruis: /^(try-?out|V|(laatste )?tickets)$/i },
  { naam: "Rachid Larouz", url: "https://www.rachidlarouz.nl/", volgorde: ZP },
  // Eigenaar van Cabaretiers.com, november 2026. Per avond "DILIGENTIA Den Haag" in één regel (zaal in kapitalen, dan
  // de plaats) en "Raoul Heertje begrijpt steeds minder (solo)"; line-ups in comedyclubs blijven weg.
  { naam: "Raoul Heertje", url: "https://www.raoulheertje.nl/waar-dan/", volgorde: ZP, vast: true, titel: "Begrijpt steeds minder", alleen: /begrijpt steeds minder/i, splits: /(?<=\p{Lu}{2,}[’']?)\s+(?=\p{Lu}[\p{Ll}’'])/u },
  { naam: "Remy Evers", url: "https://www.remyevers.nl/speellijst-2/", volgorde: PZ },
  { naam: "René Oskam", url: "https://reneoskam.nl/theatertour/", volgorde: ZP, titel: "Carrousel", ruis: /^Ik wil naar/i },
  { naam: "René van Meurs", url: "https://www.renevanmeurs.nl/", volgorde: PZ, titel: "Noodzakelijk kwaad", jaarUitMaandkop: true },
  { naam: "Richard Groenendijk", url: "https://richardgroenendijk.nl/", volgorde: PZ },
  { naam: "Ricky Koole", url: "https://rickykoole.nl/shows/", volgorde: ZP },
  { naam: "Ricky Risolles", url: "https://rickyrisolles.nl/theatershow/", volgorde: PZ, titel: "Niet zo Indiscreet…" },
  { naam: "Rob Scheepers", url: "https://www.robscheepers.com/speellijst", volgorde: ZPT },
  { naam: "Robrecht Vanden Thoren", url: "https://robrechtvandenthoren.be/agenda/", volgorde: ["-", "zaal", "plaats"], titel: "Ten Minste Houdbaar Tot", land: "BE", ruis: /^(nieuwe solo|tickets$|meer info$)/i, herschrijf: [[/\s*\(([^()<]+)\)\s*</g, " – $1<"]] },
  { naam: "Robrecht Vanden Thoren", url: "https://robrechtvandenthoren.be/agenda/page/2/", volgorde: ["-", "zaal", "plaats"], titel: "Ten Minste Houdbaar Tot", land: "BE", ruis: /^(nieuwe solo|tickets$|meer info$)/i, herschrijf: [[/\s*\(([^()<]+)\)\s*</g, " – $1<"]] },
  { naam: "Roel C. Verburg", url: "https://roelcverburg.nl/tourdata/", volgorde: TZP },
  // Verbroedering is een voorstelling van Roel én Jos Maalderink; solovoorstellingen blijven van Roel (eigenaar, november 2026).
  { naam: "Roel Maalderink", url: "https://www.roelmaalderink.nl/", volgorde: ZPT, artiestPerTitel: [[/verbroedering/i, "Roel & Jos Maalderink"]] },
  { naam: "Roué Verveer", url: "https://roueverveer.nl/speellijst/", volgorde: ZP },
  // Line-ups in comedyclubs zonder titel (december 2026, verzoek van de eigenaar). "Grote zaal, 22 uur" staat op de plek
  // van de zaal bij Comedytrain; de Vrouwejaars staat zelf in de agenda (zij speelt mee).
  { naam: "Roos Vervelde", url: "https://www.roosvervelde.nl/speellijst", volgorde: ["-", "zaal", "plaats"], genre: "stand-up", overslaan: /vrouwejaars/i, herschrijf: [[/>Grote zaal,[^<]*</g, ">Comedytrain<"], [/>Comedy Café Amsterdam</g, ">Comedy Café, Amsterdam<"]] },
  { naam: "Ruud Smulders", url: "https://ruudsmulders.nl/speellijst/", volgorde: PZ },
  { naam: "Sara Kroos", url: "https://www.sarakroos.nl/", volgorde: TZP },
  { naam: "Spruijt & Opperman", url: "https://spruijtenopperman.nl/speellijst/", volgorde: PZ },
  { naam: "Stefan Pop", url: "https://www.stefanpop.nl/", volgorde: ZP, splits: /\s*\[[^\]]*\]\s*|\s+[-–—/|]\s+|,\s+/ },
  { naam: "Thijs Kemperink", url: "https://thijskemperink.nl/speellijst/", volgorde: TZP },
  { naam: "Tim Hartog", url: "https://www.timhartog.com/", volgorde: ZP, ruis: /^dubbel met/i },
  { naam: "TimZingt", url: "https://www.timzingt.nl/", volgorde: PZ, ruis: /tickets bestellen|^[\s/\u200b]*$/i },
  { naam: "Tobi Kooiman", url: "https://www.tobikooiman.nl/", volgorde: PZ, splits: /\s*\(met [^)]*\)\s*|\s+[-–—/|]\s+|,\s+/ },
  { naam: "Valentina Tóth", url: "https://valentinatoth.nl/agenda/", volgorde: TZP },
  { naam: "Van Vleuten & Van Muiswinkel", url: "https://www.bunkertheaterzaken.nl/artiesten/van-vleuten-van-muiswinkel/", volgorde: TPZ },
  { naam: "Warre Verlinden", url: "https://www.warreverlinden.be/", volgorde: TZP, land: "BE", titel: "Zeker Onzeker", splits: /\s+·\s+(?:[^·]*?\d{4}\s+)?/ },
  { naam: "William Boeva", url: "https://www.williamboeva.be/", volgorde: ZP, titel: "Drift", land: "BE", ruis: /^DRIFT$/ },
  { naam: "Wim Helsen", url: "https://wimhelsen.be/agenda/", volgorde: TZP, land: "BE" },
  { naam: "Wina Ricardo", url: "https://winaricardo.nl/", volgorde: PZT },
  { naam: "Wouter Deprez", url: "https://www.wouterdeprez.be/", volgorde: PZ, land: "BE" },
  { naam: "Wouter Monden", url: "https://www.woutermonden.nl/", volgorde: ZP },
  { naam: "Xander De Rycke", url: "https://www.xanderderycke.be/home/", volgorde: TPZ, land: "BE", overslaan: /^Stand-up\b/ },
  { naam: "Yannick Noben", url: "https://www.yannicknoben.be/tourdata", volgorde: TPZ, land: "BE", vast: true },
  { naam: "Yentl en de Boer", url: "https://www.yentlendeboer.nl/speellijst/", volgorde: PZT },
];

// Een plaats is kort en zonder cijfers; een zaal is geen hele zin.
const lijktPlaats = (p) => p && p.length <= 40 && p.split(/\s+/).length <= 5 && !/\d|[!?:()]/.test(p) && !/theater|schouwburg|comedy|club|caf[eé]|\bzaal\b|podium|\bplt\b/i.test(p);
const lijktZaal = (z) => z && z.length <= 70 && z.split(/\s+/).length <= 9 && !/[!?]$/.test(z);

// Bestaat de plaats niet, maar staat er verderop in de rij wel een echte plaats, dan stond er nog iets voor de zaal
// (de naam van de avond): "Oudejaarsconference | Comedy Club Haug | Rotterdam" werd de plaats Oudejaarsconference
// (31 december 2026). Dan is dat de plaats, en het stukje ervoor de zaal. Plaatsnamen uit data/plaatsen-geo.json (GeoNames).
const plaatsSleutel = (p) => String(p).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const PLAATSNAMEN = new Set(Object.keys(JSON.parse(readFileSync(new URL("../../data/plaatsen-geo.json", import.meta.url), "utf8")).plaatsen).map((k) => plaatsSleutel(k.split("|")[2])));
export function plaatsVerderop(r) {
  if (!r.plaats || PLAATSNAMEN.has(plaatsSleutel(r.plaats))) return r;
  const i = r.delen.findIndex((d, n) => n >= 2 && PLAATSNAMEN.has(plaatsSleutel(d)) && [r.plaats, r.zaal].includes(r.delen[n - 1]) && [r.plaats, r.zaal].includes(r.delen[n - 2]));
  return i < 0 ? r : { ...r, plaats: r.delen[i], zaal: r.delen[i - 1] };
}

// De site van de zaal uit de kaartlink van een rij: niet die van de artiest zelf, een kaartverkoper,
// sociale media of een kaart.
const GEEN_ZAAL = /facebook|instagram|youtube|twitter|x\.com|tiktok|google|maps|ticketmaster|eventim|ticketcounter|stager|eventbrite|tickettailor|ticketkantoor|paylogic|ticketscript|seetickets|yourticketprovider|weeztix|eventix|tixly|ticketmatic|avayo|comedyshows|captaincomedy|ticketshop|fullhouse|uitinvlaanderen|uitbureau|your-tickets|tickoweb|weticket|ticket\.monster|ticketgang|utick|ordolio|stamhoofd|ticketsforme|wicket|eventsquare|entrytickets|comedytunes|jobra|recreatex|tixbe|mailchi|wix|linktr|spotify|apple/i;
export function zaalSite(links, artiestUrl, naam) {
  const eigen = new URL(artiestUrl).hostname.replace(/^www\./, "");
  // Ook een andere site van de artiest ("najib-roue.nl" bij Najib Amhali) is geen zaal.
  const woorden = naam.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z]+/).filter((w) => w.length >= 4);
  for (const l of links || []) {
    try {
      // "http://https://www…" op de site van René van Meurs: de echte link staat erachter.
      const u = new URL(l.replace(/^https?:\/\/(?=https?:\/\/)/, ""));
      const host = u.hostname.replace(/^www\./, "");
      if (!/^https?:$/.test(u.protocol) || host === eigen || GEEN_ZAAL.test(host) || /^(tickets?|shop|webshop|reservaties|app|apps)\./.test(u.hostname) || woorden.some((w) => host.includes(w))) continue;
      return `${u.protocol}//${u.hostname}`;
    } catch { /* geen geldig adres */ }
  }
  return null;
}

export default {
  id: "speellijsten",
  naam: "Speellijsten van artiesten",
  soort: "speellijst",
  theaters: [],

  async ophalen({ log, vandaag }) {
    const out = [];
    // Niet alle sites tegelijk: met tientallen verbindingen tegelijk gaf de server van GitHub
    // "fetch failed" bij de helft van de sites. Acht tegelijk is genoeg.
    let vorige = [];
    try { vorige = JSON.parse(readFileSync(new URL("../../data/bronnen/speellijsten.json", import.meta.url), "utf8")).speeldata || []; } catch { /* nog geen vorig bestand */ }
    const rij = [...ARTIESTEN];
    const werker = async () => { for (let a; (a = rij.shift());) await artiest(a); };
    const artiest = async (a) => {
      let html;
      try { html = await getText(a.url); if (a.scheiding) html = html.replace(a.scheiding, "<br>"); if (a.jaarUitMaandkop) html = jaarErbij(html); if (a.seizoen) html = seizoenJaar(html); if (a.deel) html = stuk(html, a.deel); for (const [re, n] of a.herschrijf || []) html = html.replace(re, n); } catch (e) {
        // Site niet bereikbaar: de vorige speeldata van deze artiest (vanaf vandaag) blijven staan,
        // anders verdwijnen ze tot de volgende nacht uit de agenda.
        const oud = vorige.filter((r) => r.artiesten[0] === a.naam && r.datum >= vandaag);
        out.push(...oud);
        log(`${a.naam}: niet bereikbaar (${e.message}), ${oud.length} vorige speeldata bewaard`);
        return;
      }
      let n = 0;
      for (const rij of speellijstRijen(html, { vandaag })) {
        if (rij.datum < vandaag || (a.weekdagControle && !weekdagKlopt(rij))) continue;
        const tekst = rij.cellen.join(" ");
        if ((a.alleen && !a.alleen.test(tekst)) || (a.overslaan && a.overslaan.test(tekst)) || /besloten|privé|bedrijfsvoorstelling|personeelsfeest|feestavond voor|mantelzorg|niet openbaar/i.test(tekst)) continue;
        const r = plaatsVerderop(leesRij(rij, { ...a, naam: a.naam }));
        if (r.plaats) r.plaats = netteNaam(r.plaats);
        if (a.belgisch?.test(tekst)) r.land = "BE";
        if (a.nederlands?.test(tekst)) r.land = "NL";
        // Alleen Nederland en België; geen tournees op de Antillen of in Suriname.
        if (!lijktPlaats(r.plaats) || !lijktZaal(r.zaal) || /cura[cç]ao|aruba|bonaire|suriname|paramaribo|sint maarten/i.test(tekst)) continue;
        out.push({
          theater: { zoeken: true, naam: r.zaal, plaats: r.plaats, land: r.land, website: zaalSite(rij.links, a.url, a.naam) },
          // artiestPerTitel: een voorstelling op de site van de artiest die van een duo of groep is ([regex, naam]).
          artiesten: [a.artiestPerTitel?.find(([re]) => re.test(a.titel || r.titel || ""))?.[1] || a.naam],
          titel: a.titel || r.titel,
          genre: a.genre || "cabaret",
          datum: r.datum,
          tijd: r.tijd,
          status: r.status,
          soort: r.soort,
          bron: a.url,
          // Zonder beginuur de links uit de rij: scripts/begintijden.mjs zoekt de tijd daarachter.
          ...(!r.tijd && rij.links.length ? { kaartlinks: [...new Set(rij.links)].filter((l) => !/^(#|mailto:|tel:|javascript:)/i.test(l)).slice(0, 4) } : {}),
        });
        n++;
      }
      if (n === 0) {
        // Geen enkele speeldatum terwijl er gisteren wel waren: meestal een lege of geblokkeerde pagina
        // (28 november 2026 gaven twaalf sites op GitHub ineens 0). Dan de vorige speeldata bewaren, net
        // als bij een site die niet bereikbaar is.
        const oud = vorige.filter((r) => r.artiesten[0] === a.naam && r.datum >= vandaag && r.bron === a.url);
        if (oud.length) {
          out.push(...oud);
          log(`${a.naam}: 0 speeldata gevonden, ${oud.length} vorige speeldata bewaard`);
          return;
        }
      }
      log(`${a.naam}: ${n} speeldata`);
    };
    await Promise.all(Array.from({ length: 8 }, werker));
    return out;
  },
};
