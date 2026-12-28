// Cookiemelding, Google Analytics en Microsoft Clarity. Beide laden pas na "Akkoord"; de keuze staat in de browser
// (localStorage "cabaretiers-cookies": "ja2" of "nee"). Zonder JavaScript wordt er niets gemeten.
// "ja" is een akkoord van vóór 28 december 2026, toen de melding alleen over Google Analytics ging: dan laadt
// Analytics gewoon, maar Clarity niet, en vraagt de melding het nog een keer.
(() => {
  const id = document.currentScript?.dataset.ga;
  const clarityId = document.currentScript?.dataset.clarity;
  const SLEUTEL = "cabaretiers-cookies";
  const melding = document.getElementById("cookies");
  const lees = () => { try { return localStorage.getItem(SLEUTEL); } catch { return null; } };
  const bewaar = (k) => { try { localStorage.setItem(SLEUTEL, k); } catch { /* privévenster */ } };

  function laadAnalytics() {
    if (!id || window.gtag) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", id);
    const s = document.createElement("script");
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
    document.head.appendChild(s);
    // Klikmeting: welke Tickets-knop (theater, artiest, voorstelling) iemand gebruikt, voor de
    // rapportage aan theaters en artiesten. De gegevens staan als data-* op de knop.
    document.addEventListener("click", (e) => {
      const a = e.target.closest?.("a.tickets");
      if (!a || !window.gtag) return;
      const d = a.dataset;
      let domein = "";
      try { domein = new URL(a.href).hostname; } catch { /* ongeldige link */ }
      window.gtag("event", "ticket_klik", {
        theater: d.theater, plaats: d.plaats, artiest: d.artiest || d.voorstelling, voorstelling: d.voorstelling,
        genre: d.genre, speeldatum: d.speeldatum, knop: a.classList.contains("ghost") ? "meer info" : "tickets",
        pagina_type: (location.pathname.split("/")[1] || "home").replace(/^theaters-in-.*/, "plaatsen"), link_domain: domein,
      });
    }, true);
    // Zoekopdrachten in zoekvelden die de zoekterm niet in het adres zetten (artiesten, cabaretiers en theaters van A tot Z,
    // plaatsen, in de buurt, podcastafleveringen). De zoekvelden boven de agendalijsten zetten ?q= in het adres; die telt
    // Google Analytics zelf al als view_search_results. Dit stuurt hetzelfde event, zodat alles in één lijst optelt op
    // /dashboard/. Pas als iemand anderhalve seconde niet typt, op Enter drukt of het veld verlaat, en elke term per veld
    // maar één keer achter elkaar (dus geen halve woorden).
    const ZOEKVELDEN = "#f-artiest, #f-plaatsnaam, .buurt-plaats input, .pod-zoek input";
    const laatst = new WeakMap();
    const wacht = new WeakMap();
    const stuurZoek = (veld) => {
      clearTimeout(wacht.get(veld));
      const term = veld.value.replace(/\s+/g, " ").trim();
      if (term.length < 2 || laatst.get(veld) === term.toLowerCase() || !window.gtag) return;
      laatst.set(veld, term.toLowerCase());
      window.gtag("event", "view_search_results", { search_term: term, zoekveld: veld.id || veld.closest("label")?.className || "zoekveld" });
    };
    document.addEventListener("input", (e) => {
      const veld = e.target.closest?.(ZOEKVELDEN);
      if (!veld) return;
      clearTimeout(wacht.get(veld));
      wacht.set(veld, setTimeout(() => stuurZoek(veld), 1500));
    }, true);
    document.addEventListener("change", (e) => { const veld = e.target.closest?.(ZOEKVELDEN); if (veld) stuurZoek(veld); }, true);
    document.addEventListener("keydown", (e) => { const veld = e.key === "Enter" && e.target.closest?.(ZOEKVELDEN); if (veld) stuurZoek(veld); }, true);
    // Klikmeting van de advertentiekaart van bol (bolBlok()): welk product, vanaf welke pagina.
    document.addEventListener("click", (e) => {
      const a = e.target.closest?.("a.bol-knop");
      if (!a || !window.gtag) return;
      window.gtag("event", "bol_klik", { product: a.dataset.bol, pagina: location.pathname });
    }, true);
  }

  // Microsoft Clarity: opnames van bezoeken en heatmaps. Het script van Microsoft, plus de toestemming die Clarity in
  // Europa verwacht (Consent API v2): wel meten, geen advertenties.
  function laadClarity() {
    if (!clarityId || window.clarity) return;
    window.clarity = function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    window.clarity("consentv2", { ad_Storage: "denied", analytics_Storage: "granted" });
    const s = document.createElement("script");
    s.async = true;
    s.src = `https://www.clarity.ms/tag/${encodeURIComponent(clarityId)}?ref=bwt`;
    document.head.appendChild(s);
  }

  // Na "Liever niet" de cookies van Analytics en Clarity weghalen (voor wie eerder akkoord gaf).
  function wisCookies() {
    for (const c of document.cookie.split(";")) {
      const naam = c.split("=")[0].trim();
      if (!/^(_ga|_clck|_clsk)/.test(naam)) continue;
      for (const domein of ["", location.hostname, `.${location.hostname.replace(/^www\./, "")}`]) {
        document.cookie = `${naam}=; Max-Age=0; path=/${domein ? `; domain=${domein}` : ""}`;
      }
    }
  }

  const keuze = lees();
  if (keuze === "ja" || keuze === "ja2") laadAnalytics();
  if (keuze === "ja2") laadClarity();
  else if (keuze !== "nee" && melding) melding.hidden = false;

  melding?.addEventListener("click", (e) => {
    const knop = e.target.closest("[data-keuze]");
    if (!knop) return;
    const ja = knop.dataset.keuze === "ja";
    bewaar(ja ? "ja2" : "nee");
    melding.hidden = true;
    if (ja) { laadAnalytics(); laadClarity(); }
    else { wisCookies(); if (window.gtag || window.clarity) location.reload(); }
  });

  // Privacypagina: keuze opnieuw maken.
  const wijzig = document.querySelector("[data-cookies-wijzig]");
  if (wijzig && melding) {
    wijzig.hidden = false;
    wijzig.addEventListener("click", () => { melding.hidden = false; melding.querySelector("[data-keuze=ja]")?.focus(); });
  }
})();
