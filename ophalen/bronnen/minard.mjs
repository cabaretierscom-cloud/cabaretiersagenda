// Minardschouwburg, Gent. Sinds eind 2026 een nieuwe website op het Peppered-platform (www.minard.be/agenda);
// tot dan WordPress met The Events Calendar. robots.txt verbiedt sindsdien het adres van de oude databron.
import { peppered } from "../platforms/peppered.mjs";

export default peppered({
  id: "minard",
  naam: "Minardschouwburg",
  basis: "https://www.minard.be",
  agenda: "/agenda",
  theaters: [
    { id: "minardschouwburg-gent", naam: "Minardschouwburg", plaats: "Gent", land: "BE", soort: "theater", website: "https://minard.be" },
  ],
});
