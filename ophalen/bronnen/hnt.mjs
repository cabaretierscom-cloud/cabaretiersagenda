import { peppered } from "../platforms/peppered.mjs";

export default peppered({
  id: "hnt",
  naam: "Het Nationale Theater",
  basis: "https://www.hnt.nl",
  agenda: "/nl/agenda",
  meerdereZalen: true,
  // Zalen van de tournee zonder plaats in de evenementgegevens (adres "Het Nationale Theater"):
  // anders kwamen ze in Den Haag terecht (december 2026).
  locaties: {
    "Koninklijke Schouwburg": "koninklijke-schouwburg",
    "Theater De Nieuwe Kolk": "de-nieuwe-kolk",
    "De Oosterpoort": "de-oosterpoort",
    "Podium Hoge Woerd": "podium-hoge-woerd-utrecht",
    "Schouwburg Kunstmin": "kunstmin",
    "Theater Speelhuis": "theater-het-speelhuis",
    "ICOONtheater": "icoontheater-amersfoort",
    "Musis Stadstheater": "stadstheater-arnhem",
    "Lindenberg": "lindenberg-cultuurhuis-nijmegen",
    "Bijlmer Parktheater": "bijlmer-parktheater-amsterdam",
    "Maaspodium": "maaspodium-rotterdam",
    "Theater Kikker": "theater-kikker-utrecht",
  },
  theaters: [
    { id: "koninklijke-schouwburg", naam: "Koninklijke Schouwburg", plaats: "Den Haag", land: "NL", soort: "theater", website: "https://www.hnt.nl" },
  ],
});
