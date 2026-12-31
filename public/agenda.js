// Filters op speellijsten, de zoekvelden op de artiesten- en plaatsenpagina en de knoppen van de affichewand.
// Alle pagina's werken ook zonder dit script: dan staat de volledige lijst er.
// Zoeken met tikfouten; staat hier buiten omdat de lijst met podcastafleveringen onderaan dit bestand het ook gebruikt.
let zoekIn;
(() => {
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });

  // ---------- Zoeken met tikfouten (verzoek van de eigenaar, december 2026) ----------
  // zoeker(q) geeft een functie die zegt of een tekst bij de zoekopdracht past. Eerst streng: elk woord van de
  // zoekopdracht staat ergens in de tekst (in elke volgorde, zonder accenten, leestekens en spaties mee te tellen).
  // Vindt dat niets, dan zet de aanroeper .vaag = true: dan telt een woord ook als het erop lijkt (een of twee
  // letters anders, verwisseld, ij/ei/y, ph/f, c/k, dubbele letters), ook bij een half getypt woord.
  const kaalZoek = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/['’`´]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const klank = (w) => w.replace(/ch/g, "g").replace(/ij|ei|ey|y/g, "i").replace(/ph/g, "f").replace(/ck|c(?![ei])/g, "k").replace(/th/g, "t")
    .replace(/ou|au/g, "o").replace(/dt\b/g, "t").replace(/z/g, "s").replace(/(.)\1+/g, "$1");
  // Afstand tussen twee woorden (letters erbij, eraf, anders of verwisseld), met een maximum.
  const afstandW = (a, b, max) => {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let p2 = null, p = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const c = [i]; let min = i;
      for (let j = 1; j <= b.length; j++) {
        let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
        c[j] = v; if (v < min) min = v;
      }
      if (min > max) return max + 1;
      p2 = p; p = c;
    }
    return p[b.length];
  };
  const marge = (n) => (n < 4 ? 0 : n < 7 ? 1 : 2);
  const lijktOp = (w, t) => {
    if (t.startsWith(w) || (w.length > 3 && t.includes(w))) return true;
    const m = marge(w.length);
    if (!m) return false;
    if (afstandW(w, t, m) <= m) return true;
    // Half getypt: vergelijk met het begin van het woord.
    return t.length > w.length && afstandW(w, t.slice(0, w.length), m) <= m;
  };
  // Andere namen voor een plaats (verzoek van de eigenaar, december 2026): wie "Den Bosch" zoekt, vindt
  // 's-Hertogenbosch, en andersom. [officiële naam zoals in de agenda, andere naam], allebei als kaalZoek().
  const BIJNAMEN = [["s hertogenbosch", "den bosch"]];
  const metBijnamen = (k) => {
    for (const [a, b] of BIJNAMEN) {
      const heeft = (x) => (" " + k + " ").includes(" " + x + " ");
      if (heeft(a) && !heeft(b)) k += " " + b; else if (heeft(b) && !heeft(a)) k += " " + a;
    }
    return k;
  };
  // De officiële plaatsnaam bij een andere naam ("den bosch" geeft "s hertogenbosch"), voor /in-de-buurt/.
  const officieleNaam = (q) => BIJNAMEN.find(([, b]) => b === kaalZoek(q))?.[0] || null;
  const woordCache = new Map();
  const woordenVan = (tekst) => {
    let w = woordCache.get(tekst);
    if (!w) {
      const k = metBijnamen(kaalZoek(tekst));
      const kl = [...new Set(k.split(" ").filter(Boolean).map(klank))];
      w = { kaal: k, plat: k.replace(/ /g, ""), klank: kl, klankTekst: kl.join(" ") };
      if (woordCache.size > 30000) woordCache.clear();
      woordCache.set(tekst, w);
    }
    return w;
  };
  const zoeker = (q) => {
    const k = kaalZoek(q), woorden = k.split(" ").filter(Boolean), plat = k.replace(/ /g, "");
    const klanken = woorden.map(klank).filter(Boolean);
    const f = (tekst) => {
      if (!woorden.length) return true;
      const t = woordenVan(tekst);
      // Streng: elk woord staat erin, of klinkt hetzelfde (Myjer/Meijer, Carré/Kare), of alles aan elkaar geschreven.
      if (woorden.every((w) => t.kaal.includes(w)) || klanken.every((w) => t.klankTekst.includes(w)) || (plat.length > 3 && t.plat.includes(plat))) return true;
      if (!f.vaag) return false;
      return klanken.every((w) => t.klank.some((x) => lijktOp(w, x)));
    };
    f.leeg = !woorden.length;
    f.kanVaag = plat.length >= 4; // te korte zoekopdrachten lijken op alles
    f.vaag = false;
    return f;
  };
  // Filtert een lijst; past er streng niets, dan nog een keer met tikfouten. Geeft { lijst, vaag }.
  zoekIn = (items, tekstVan, q, ookPassend = () => true) => {
    const z = zoeker(q);
    let lijst = items.filter((x) => ookPassend(x) && z(tekstVan(x)));
    if (!lijst.length && z.kanVaag) { z.vaag = true; lijst = items.filter((x) => ookPassend(x) && z(tekstVan(x))); }
    return { lijst, vaag: z.vaag && lijst.length > 0, z };
  };
  // Een melding boven de lijst als de treffers met tikfouten zijn gevonden.
  const meldVaag = (veld, vaag, voor) => {
    if (!veld || !voor) return;
    let m = veld._vaag;
    if (!vaag) { if (m) m.hidden = true; return; }
    if (!m) {
      m = veld._vaag = document.createElement("p"); m.className = "zoek-vaag"; m.setAttribute("role", "status");
      voor.before(m);
    }
    m.textContent = `Niets gevonden voor "${veld.value.trim()}". Dit lijkt erop:`;
    m.hidden = false;
  };

  // ---------- 404: "Bedoelde je misschien" (december 2026) ----------
  // De woorden uit het kapotte adres (/artiesten/theo-maassen/ratatatata-3/ geeft theo maassen ratatatata) gaan in
  // de zoekbalk, en worden vergeleken met de namen van alle pagina's uit /paginas.js (gemaakt door build.mjs).
  // Per pagina telt hoeveel woorden erin staan of erop lijken (tikfouten); de beste vijf staan onder de zoekbalk.
  const foutTips = document.querySelector("[data-fout]");
  if (foutTips) {
    const RUIS = new Set(["artiesten", "artiest", "theaters", "theater", "in", "agenda", "festivals", "comedy", "clubs", "nieuws", "plaatsen", "voorstelling", "voorstellingen", "index", "html", "php", "www", "nl", "de", "het", "een", "en", "van", "category", "tag", "page"]);
    let pad = location.pathname;
    try { pad = decodeURIComponent(pad); } catch { /* laat het adres zoals het is */ }
    const woorden = [...new Set(kaalZoek(pad.replace(/[-_/.]+/g, " ")).split(" ").filter((w) => w.length > 1 && !RUIS.has(w) && !/^\d+$/.test(w)))];
    const veld = document.getElementById("fout-q");
    if (woorden.length && veld && !veld.value) veld.value = woorden.join(" ");
    const sectie = pad.split("/")[1] || "";
    if (woorden.length) fetch("/paginas.js").then((r) => r.json()).then((paginas) => {
      const klanken = woorden.map(klank);
      const scores = [];
      for (const [url, naam] of paginas) {
        const t = woordenVan(naam + " " + url.replace(/[-/]+/g, " "));
        let n = 0;
        for (const w of klanken) if (t.klank.some((x) => x === w)) n += 1; else if (w.length > 3 && t.klank.some((x) => lijktOp(w, x))) n += 0.6;
        if (!n) continue;
        // Bij gelijke stand: dezelfde soort pagina als het oude adres, en een kort adres (artiest voor voorstelling).
        scores.push([n + (url.split("/")[1] === sectie ? 0.3 : 0) - url.split("/").length * 0.01, url, naam]);
      }
      scores.sort((a, b) => b[0] - a[0]);
      const drempel = Math.max(1, woorden.length * 0.5);
      const top = scores.filter((s) => s[0] >= drempel).slice(0, 5);
      if (!top.length) return;
      const ul = foutTips.querySelector("ul");
      for (const [, url, naam] of top) {
        const li = document.createElement("li"), a = document.createElement("a");
        a.href = url; a.textContent = naam;
        const sub = document.createElement("span"); sub.textContent = url;
        a.append(sub); li.append(a); ul.append(li);
      }
      foutTips.hidden = false;
    }).catch(() => {});
  }

  // Voorstellingen die sinds de laatste build zijn geweest, verbergen.
  document.querySelectorAll(".gig[data-datum], .poster[data-datum]").forEach((el) => {
    if (el.dataset.datum < today) el.hidden = true;
  });
  // Ook de blokken op een festivalpagina (Comedy Talent Award eerst, daarna de rest).
  const syncGroups = () => document.querySelectorAll(".month-group, .fest-blok").forEach((m) => {
    m.hidden = !m.querySelector(".gig:not([hidden])");
  });
  syncGroups();

  // Vanavond/dit weekend: de pagina is 's nachts gemaakt. Dagen die voorbij zijn verbergen en
  // "Vanavond"/"Morgen" opnieuw bepalen, voor het geval de nachtelijke update later is.
  const morgen = new Date(Date.now() + 864e5).toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });
  document.querySelectorAll(".dag-label[data-dag]").forEach((el) => {
    if (el.dataset.dag === today) el.textContent = "Vanavond";
    else if (el.dataset.dag === morgen) el.textContent = "Morgen";
  });
  const dagLeeg = document.getElementById("dag-leeg");
  if (dagLeeg && !document.querySelector("#gigs .gig:not([hidden])")) dagLeeg.hidden = false;

  // Op een smal scherm schuift het menu opzij; zet het huidige onderdeel in beeld.
  const actief = document.querySelector(".nav [aria-current]");
  const menu = actief?.parentElement;
  if (menu && menu.scrollWidth > menu.clientWidth) menu.scrollLeft = actief.offsetLeft - (menu.clientWidth - actief.offsetWidth) / 2;

  // ---------- Affichewand ----------
  for (const strip of document.querySelectorAll(".strip")) {
    const nav = strip.parentElement.querySelector(".strip-nav");
    const prev = nav.querySelector(".strip-prev"), next = nav.querySelector(".strip-next");
    const step = () => Math.max(300, strip.clientWidth * 0.8);
    prev.addEventListener("click", () => strip.scrollBy({ left: -step() }));
    next.addEventListener("click", () => strip.scrollBy({ left: step() }));
    const sync = () => {
      const scrollable = strip.scrollWidth > strip.clientWidth + 8;
      nav.hidden = !scrollable;
      prev.disabled = strip.scrollLeft < 8;
      next.disabled = strip.scrollLeft + strip.clientWidth > strip.scrollWidth - 8;
    };
    strip.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    sync();

    // Op een touchscreen is er geen muis: daar licht de affiche op waar je naartoe veegt.
    const touch = matchMedia("(hover: none)");
    let frame = 0;
    const markeer = () => {
      frame = 0;
      const posters = [...strip.querySelectorAll(".poster:not([hidden]), .artist-card")];
      strip.classList.toggle("vegen", touch.matches);
      let actief = null;
      if (touch.matches && posters.length) {
        const links = strip.getBoundingClientRect().left;
        const opEinde = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 4;
        actief = opEinde ? posters[posters.length - 1]
          : posters.reduce((a, p) => Math.abs(p.getBoundingClientRect().left - links) < Math.abs(a.getBoundingClientRect().left - links) ? p : a);
      }
      posters.forEach((p) => p.classList.toggle("actief", p === actief));
    };
    const plan = () => { if (!frame) frame = requestAnimationFrame(markeer); };
    strip.addEventListener("scroll", plan, { passive: true });
    window.addEventListener("resize", plan);
    touch.addEventListener("change", plan);
    markeer();
  }

  // ---------- Artiesten van A tot Z ----------
  const zoekArtiest = document.getElementById("f-artiest");
  if (zoekArtiest) {
    const items = [...document.querySelectorAll("#az li[data-naam]")];
    const leeg = document.getElementById("az-leeg");
    zoekArtiest.addEventListener("input", () => {
      const { lijst, vaag } = zoekIn(items, (li) => li.dataset.naam, zoekArtiest.value);
      const raak = new Set(lijst);
      for (const li of items) li.hidden = !raak.has(li);
      document.querySelectorAll(".az-group").forEach((g) => { g.hidden = !g.querySelector("li:not([hidden])"); });
      leeg.hidden = lijst.length > 0;
      meldVaag(zoekArtiest, vaag, document.getElementById("az"));
    });

    // Sorteren (/artiesten/, /alle-cabaretiers/, /theaters/): elke knop behalve A-Z zet alle items in één lijst in de
    // volgorde van data-rang-<soort> (bijv. data-rang-populair, data-rang-voorstellingen); A-Z zet ze terug onder hun
    // letter. De eerste knop is de standaard; een andere keuze staat in het adres (?sorteer=az).
    const knoppen = document.querySelector(".az-sorteer");
    const az = document.getElementById("az");
    if (knoppen && az) {
      const groepen = [...az.querySelectorAll(".az-group")];
      const thuis = new Map(items.map((li) => [li, li.parentElement]));
      const soorten = [...knoppen.querySelectorAll("button[data-sorteer]")].map((k) => k.dataset.sorteer);
      const standaard = soorten[0];
      const sleutel = (soort) => "rang" + soort.replace(/(^|-)(\w)/g, (m, x, c) => c.toUpperCase());
      const populair = document.createElement("section");
      populair.className = "az-group az-populair";
      populair.innerHTML = '<h3 class="visually-hidden">Gesorteerd</h3><ul></ul>';
      az.prepend(populair);
      const zet = (soort, bewaar) => {
        if (!soorten.includes(soort)) soort = standaard;
        const top = soort !== "az";
        if (top) populair.querySelector("ul").append(...[...items].sort((x, y) => x.dataset[sleutel(soort)] - y.dataset[sleutel(soort)]));
        else for (const li of items) thuis.get(li).append(li);
        groepen.forEach((g) => { g.hidden = top || !g.querySelector("li:not([hidden])"); });
        populair.hidden = !top || !populair.querySelector("li:not([hidden])");
        az.classList.toggle("op-populair", top);
        for (const k of knoppen.querySelectorAll("button")) k.setAttribute("aria-pressed", String(k.dataset.sorteer === soort));
        if (bewaar) {
          const u = new URL(location.href);
          if (soort === standaard) u.searchParams.delete("sorteer"); else u.searchParams.set("sorteer", soort);
          history.replaceState(null, "", u);
        }
      };
      knoppen.hidden = false;
      knoppen.addEventListener("click", (e) => { const k = e.target.closest("button[data-sorteer]"); if (k) zet(k.dataset.sorteer, true); });
      // Een letter kiezen schakelt naar A-Z, anders is er niets om naartoe te springen.
      document.querySelectorAll(".letters a").forEach((a) => a.addEventListener("click", () => { if (az.classList.contains("op-populair")) zet("az", true); }));
      const naarLetter = /^#letter-/.test(location.hash);
      zet(naarLetter ? "az" : new URLSearchParams(location.search).get("sorteer") || standaard, false);
      // Zoeken houdt rekening met de gekozen volgorde.
      zoekArtiest.addEventListener("input", () => {
        if (az.classList.contains("op-populair")) {
          groepen.forEach((g) => { g.hidden = true; });
          populair.hidden = !populair.querySelector("li:not([hidden])");
        }
      });
    }
    // Advertentie in de wand (/alle-cabaretiers/, bolBlok({ wand })): na sorteren, zoeken of draaien altijd op de
    // tweede rij (de twee rechtse plekken), in de eerste zichtbare groep met minstens tien artiesten; is die er niet (kleine lijst), aan het eind van de eerste
    // zichtbare groep; bij minder dan tien zichtbare artiesten verborgen.
    // Meer tegels (december 2026): elke volgende tegel staat vier rijen na de vorige, op de twee rechtse plekken van
    // een rij in dezelfde letter; is de lijst daarvoor te kort, dan is hij weg.
    // De boekenplank in de wand (/alle-cabaretiers/, voorstel december 2026): een rij van de hele breedte na de eerste
    // volle rij vanaf tien artiesten (computer, zes naast elkaar: na twaalf, dus als derde rij; telefoon, twee naast
    // elkaar: na zes, verzoek van de eigenaar december 2026; tot dan na tien), in de eerste zichtbare groep met zoveel
    // artiesten; anders verborgen.
    const plank = az?.querySelector("li.az-plank-li");
    if (plank) {
      const zetPlank = () => {
        plank.hidden = true;
        const zichtbaar = (ul) => [...ul.querySelectorAll("li[data-naam]:not([hidden])")];
        const uls = [...az.querySelectorAll(".az-group:not([hidden]) ul")];
        const kolommen = uls[0] ? getComputedStyle(uls[0]).gridTemplateColumns.split(" ").filter(Boolean).length || 2 : 2;
        const n = kolommen <= 2 ? 6 : Math.ceil(10 / kolommen) * kolommen;
        const ul = uls.find((u) => zichtbaar(u).length > n);
        if (ul) { zichtbaar(ul)[n - 1].after(plank); plank.hidden = false; }
        az.querySelectorAll(".az-group").forEach((g) => { if (!g.querySelector("li[data-naam]:not([hidden])")) g.hidden = true; });
      };
      zetPlank();
      zoekArtiest.addEventListener("input", zetPlank);
      knoppen?.addEventListener("click", () => requestAnimationFrame(zetPlank));
      document.querySelectorAll(".letters a").forEach((a) => a.addEventListener("click", () => requestAnimationFrame(zetPlank)));
      let wachtPlank;
      addEventListener("resize", () => { clearTimeout(wachtPlank); wachtPlank = setTimeout(zetPlank, 150); });
    }
    const [adv, ...extraAdv] = az ? az.querySelectorAll("li.az-bol-li") : [];
    if (adv) {
      const plaatsExtra = () => {
        extraAdv.forEach((x) => { x.hidden = true; });
        if (adv.hidden) return;
        const rij = [...az.querySelectorAll(".az-group:not([hidden]) li:not([hidden])")];
        let vanaf = rij.indexOf(adv);
        for (const x of extraAdv) {
          const ul = adv.parentElement;
          const kolommen = getComputedStyle(ul).gridTemplateColumns.split(" ").filter(Boolean).length || 2;
          let doel = null, artiesten = 0;
          for (let i = vanaf + 1; i < rij.length; i++) {
            const li = rij[i];
            if (!li.dataset.naam) continue;
            artiesten++;
            if (artiesten < 3 * kolommen) continue;
            // Plekken in deze letter tot en met deze artiest (een tegel telt voor twee).
            const plekken = [...li.parentElement.children].slice(0, [...li.parentElement.children].indexOf(li) + 1)
              .filter((c) => !c.hidden).reduce((n, c) => n + (c.classList.contains("az-bol-li") ? 2 : 1), 0);
            if (plekken % kolommen === kolommen - 2) { doel = li; break; }
          }
          if (!doel) break;
          doel.after(x);
          x.hidden = false;
          vanaf = [...az.querySelectorAll(".az-group:not([hidden]) li:not([hidden])")].indexOf(x);
          rij.splice(0, rij.length, ...az.querySelectorAll(".az-group:not([hidden]) li:not([hidden])"));
        }
      };
      const plaats = () => {
        adv.hidden = true;
        const zichtbaar = (ul) => [...ul.querySelectorAll("li[data-naam]:not([hidden])")];
        const ul = [...az.querySelectorAll(".az-group:not([hidden]) ul")].find((u) => zichtbaar(u).length >= 10);
        if (ul) {
          const kolommen = getComputedStyle(ul).gridTemplateColumns.split(" ").filter(Boolean).length || 2;
          const n = Math.max(1, Math.min(2 * kolommen - 2, 10));
          zichtbaar(ul)[n - 1].after(adv);
          adv.hidden = false;
        } else {
          // Kleine lijst (vrouwelijke cabaretiers bij A-Z): geen letter met tien artiesten, dan aan het eind van de
          // eerste zichtbare letter, zolang er in totaal minstens tien artiesten te zien zijn.
          const uls = [...az.querySelectorAll(".az-group:not([hidden]) ul")].filter((u) => zichtbaar(u).length);
          if (uls.reduce((n, u) => n + zichtbaar(u).length, 0) >= 10) { uls[0].append(adv); adv.hidden = false; }
        }
        az.querySelectorAll(".az-group").forEach((g) => { if (!g.querySelector("li[data-naam]:not([hidden])")) g.hidden = true; });
        plaatsExtra();
      };
      plaats();
      zoekArtiest.addEventListener("input", plaats);
      knoppen?.addEventListener("click", () => requestAnimationFrame(plaats));
      document.querySelectorAll(".letters a").forEach((a) => a.addEventListener("click", () => requestAnimationFrame(plaats)));
      let wacht;
      addEventListener("resize", () => { clearTimeout(wacht); wacht = setTimeout(plaats, 150); });
    }
  }

  // ---------- Plaatsen en theaters: zoeken op plaats of zaal ----------
  const zoekInLijst = (veld, lijst, leegId) => {
    const zoek = document.getElementById(veld), box = document.getElementById(lijst);
    if (!zoek || !box) return;
    const items = [...box.querySelectorAll("li[data-zoek]")];
    const leeg = document.getElementById(leegId);
    zoek.addEventListener("input", () => {
      const { lijst, vaag } = zoekIn(items, (li) => li.dataset.zoek, zoek.value);
      const raak = new Set(lijst), n = lijst.length;
      for (const li of items) li.hidden = !raak.has(li);
      meldVaag(zoek, vaag, box);
      // Een stad of land zonder treffers verdwijnt helemaal.
      box.querySelectorAll(".stad").forEach((d) => { d.hidden = !d.querySelector("li:not([hidden])"); });
      box.querySelectorAll(":scope > div").forEach((d) => { d.hidden = !d.querySelector("li:not([hidden])"); });
      leeg.hidden = n > 0;
    });
  };
  zoekInLijst("f-plaatsnaam", "plaatsenlijst", "plaatsen-leeg");

  // ---------- Video's ----------
  // Pas bij een klik de YouTube-speler laden (youtube-nocookie.com); daarvoor gaat er niets naar YouTube.
  document.querySelectorAll("a.video[data-youtube]").forEach((link) => {
    link.addEventListener("click", (ev) => {
      ev.preventDefault();
      const iframe = document.createElement("iframe");
      iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(link.dataset.youtube)}?autoplay=1&rel=0`;
      iframe.title = link.querySelector(".video-titel")?.textContent || "Video";
      iframe.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      iframe.allowFullscreen = true;
      iframe.className = "video-speler";
      link.replaceWith(iframe);
      iframe.focus();
    });
  });

  // Voorstellingen op YouTube op /streamen/: de thumbnail komt van YouTube zelf. Bestaat die niet (meer), dan geeft YouTube
  // een grijs plaatje van 120 px: weg ermee, dan is de titelkaart eronder te zien.
  document.querySelectorAll(".stream-beeld.yt img").forEach((img) => {
    const weg = () => { img.parentElement.classList.replace("yt", "leeg"); img.remove(); };
    const kijk = () => { if (img.naturalWidth <= 120) weg(); };
    if (img.complete && img.currentSrc) kijk();
    else { img.addEventListener("load", kijk); img.addEventListener("error", weg); }
  });
  // Een klik opent de speler (youtube-nocookie.com) in een venster op de pagina; met ctrl of cmd gewoon YouTube in een nieuw tabblad.
  document.querySelectorAll("a:is(.stream-tegel, .stream-kijk)[data-youtube]").forEach((link) => {
    link.addEventListener("click", (ev) => {
      if (ev.ctrlKey || ev.metaKey || ev.shiftKey || !window.HTMLDialogElement) return;
      ev.preventDefault();
      const venster = document.createElement("dialog");
      venster.className = "stream-speler";
      venster.setAttribute("aria-label", link.dataset.titel);
      const iframe = document.createElement("iframe");
      iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(link.dataset.youtube)}?autoplay=1&rel=0`;
      iframe.title = link.dataset.titel;
      iframe.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      iframe.allowFullscreen = true;
      const balk = document.createElement("div"), titel = document.createElement("p"), bron = document.createElement("a"), dicht = document.createElement("button");
      balk.className = "stream-speler-balk";
      titel.textContent = link.dataset.titel;
      bron.href = link.href; bron.target = "_blank"; bron.rel = "noopener"; bron.textContent = "Bekijk op YouTube";
      dicht.type = "button"; dicht.textContent = "Sluiten";
      dicht.addEventListener("click", () => venster.close());
      venster.addEventListener("click", (e) => { if (e.target === venster) venster.close(); });
      venster.addEventListener("close", () => { venster.remove(); link.focus(); });
      balk.append(titel, bron, dicht);
      venster.append(iframe, balk);
      document.body.append(venster);
      venster.showModal();
    });
  });

  // Een serie op /streamen/ (30 december 2026): de tegel opent een venster met de afleveringen per seizoen. Het adres krijgt
  // #serie-<id>, zodat je ernaar kunt linken; met ctrl of cmd, of zonder JavaScript, gaat de tegel naar de streamingdienst.
  document.querySelectorAll("a[data-venster]").forEach((link) => {
    const venster = document.getElementById(link.dataset.venster);
    if (!venster || !window.HTMLDialogElement) return;
    const anker = `#${venster.id}`;
    const open = () => {
      if (venster.open) return;
      venster.showModal();
      venster.scrollTop = 0;
      venster.querySelector("h2").focus({ preventScroll: true });
      if (location.hash !== anker) history.replaceState(null, "", anker);
    };
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (ev) => {
      if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
      ev.preventDefault();
      open();
    });
    venster.querySelector(".serie-dicht").addEventListener("click", () => venster.close());
    venster.addEventListener("click", (e) => { if (e.target === venster) venster.close(); });
    venster.addEventListener("close", () => {
      if (location.hash === anker) history.replaceState(null, "", location.pathname + location.search);
      link.focus({ preventScroll: true });
    });
    const knoppen = [...venster.querySelectorAll("[data-seizoen]")], seizoenen = venster.querySelectorAll(".serie-seizoen");
    knoppen.forEach((knop) => knop.addEventListener("click", () => {
      knoppen.forEach((k) => k.setAttribute("aria-pressed", String(k === knop)));
      seizoenen.forEach((z, i) => { z.hidden = i !== Number(knop.dataset.seizoen); });
    }));
    const viaAdres = () => { if (location.hash === anker) open(); };
    window.addEventListener("hashchange", viaAdres);
    viaAdres();
  });

  // ---------- Zet in je agenda ----------
  // Knop naast Tickets bij elke voorstelling met data-wat (niet bij geannuleerd of verplaatst):
  // Google Agenda als link, Apple en Outlook als .ics-bestand. Zonder tijd wordt het een hele dag;
  // met tijd rekenen we twee uur.
  const AGENDA_ICOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5"/></svg>';
  const twee = (n) => String(n).padStart(2, "0");
  // Lokale tijd in Amsterdam naar UTC (zomer- en wintertijd goed).
  function naarUtc(datum, tijd) {
    const [j, m, d] = datum.split("-").map(Number), [u, min] = tijd.split(":").map(Number);
    const gok = Date.UTC(j, m - 1, d, u, min);
    const delen = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Amsterdam", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
      .formatToParts(new Date(gok)).map((p) => [p.type, p.value]));
    const alsAmsterdam = Date.UTC(+delen.year, +delen.month - 1, +delen.day, +delen.hour, +delen.minute);
    return new Date(gok - (alsAmsterdam - gok));
  }
  const utcTekst = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  function agendaGegevens(rij) {
    const { wat, locatie, datum, tijd } = rij.dataset;
    const bron = rij.querySelector(".btn.tickets")?.href || location.href;
    const tekst = `Tickets en informatie: ${bron}\nGevonden op Cabaretiers.com`;
    if (tijd) {
      const start = naarUtc(datum, tijd);
      return { wat, locatie, bron, tekst, start: utcTekst(start), eind: utcTekst(new Date(start.getTime() + 2 * 36e5)), heleDag: false };
    }
    const volgende = new Date(Date.UTC(...datum.split("-").map((x, i) => Number(x) - (i === 1 ? 1 : 0))) + 864e5);
    return { wat, locatie, bron, tekst, start: datum.replace(/-/g, ""), eind: `${volgende.getUTCFullYear()}${twee(volgende.getUTCMonth() + 1)}${twee(volgende.getUTCDate())}`, heleDag: true };
  }
  function googleLink(e) {
    const p = new URLSearchParams({ action: "TEMPLATE", text: e.wat, dates: `${e.start}/${e.eind}`, details: e.tekst, location: e.locatie });
    return `https://calendar.google.com/calendar/render?${p}`;
  }
  function icsBestand(e, rij) {
    const veilig = (s) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
    const tijd = e.heleDag ? `DTSTART;VALUE=DATE:${e.start}\r\nDTEND;VALUE=DATE:${e.eind}` : `DTSTART:${e.start}\r\nDTEND:${e.eind}`;
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Cabaretiers.com//Agenda//NL", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
      `UID:${rij.dataset.datum}-${Math.abs([...e.wat + e.locatie].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7))}@cabaretiers.com`,
      `DTSTAMP:${utcTekst(new Date())}`, tijd, `SUMMARY:${veilig(e.wat)}`, `LOCATION:${veilig(e.locatie)}`, `DESCRIPTION:${veilig(e.tekst)}`, `URL:${e.bron}`,
      "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    a.download = `${e.wat.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "voorstelling"}.ics`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  let openMenu = null;
  const sluitMenu = () => {
    if (!openMenu) return;
    openMenu.menu.hidden = true;
    openMenu.knop.setAttribute("aria-expanded", "false");
    openMenu = null;
  };
  let agendaNr = 0;
  const agendaKnoppen = (root) => root.querySelectorAll(".gig[data-wat] .knoppen").forEach((plek) => {
    if (plek.querySelector(".in-agenda")) return;
    const i = agendaNr++;
    const rij = plek.closest(".gig");
    const knop = document.createElement("button");
    knop.type = "button";
    knop.className = "btn ghost in-agenda";
    knop.setAttribute("aria-expanded", "false");
    knop.setAttribute("aria-controls", `agenda-menu-${i}`);
    knop.setAttribute("aria-label", `Zet in je agenda: ${rij.dataset.wat}`);
    knop.title = "Zet in je agenda";
    knop.innerHTML = AGENDA_ICOON;
    const menu = document.createElement("div");
    menu.className = "agenda-menu";
    menu.id = `agenda-menu-${i}`;
    menu.hidden = true;
    menu.innerHTML = '<a href="#" data-soort="google" target="_blank" rel="noopener">Google Agenda</a><button type="button" data-soort="ics">Apple of Outlook</button>';
    plek.prepend(knop);
    plek.append(menu);
    knop.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const was = openMenu?.menu === menu;
      sluitMenu();
      if (was) return;
      menu.querySelector("[data-soort=google]").href = googleLink(agendaGegevens(rij));
      menu.hidden = false;
      knop.setAttribute("aria-expanded", "true");
      openMenu = { menu, knop };
      menu.querySelector("a").focus();
    });
    menu.addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (ev.target.closest("[data-soort=ics]")) icsBestand(agendaGegevens(rij), rij);
      if (ev.target.closest("[data-soort]")) sluitMenu();
    });
  });
  agendaKnoppen(document);
  document.addEventListener("click", sluitMenu);
  document.addEventListener("keydown", (ev) => {
    if (ev.key !== "Escape" || !openMenu) return;
    const { knop } = openMenu;
    sluitMenu();
    knop.focus();
  });

  // ---------- Maandpagina per week ----------
  // Eerst één week, met één knop voor de rest van de maand; zoeken of filteren toont alle weken.
  const perWeek = document.querySelector("#gigs[data-per-week]");
  const weekKnop = document.getElementById("volgende-week");
  const toonWeken = (n) => {
    if (!perWeek) return;
    const weken = [...perWeek.querySelectorAll(".week-groep")];
    weken.forEach((w, i) => w.classList.toggle("later", i >= n));
    const volgende = weken[n];
    perWeek.toggleAttribute("data-ingeklapt", Boolean(volgende));
    document.getElementById("meer-weken").hidden = !volgende;
    if (volgende) weekKnop.textContent = `Toon alle volgende voorstellingen (${weken.slice(n).reduce((a, w) => a + w.querySelectorAll(".gig").length, 0)})`;
    // Telling onder het filter: hoeveel er nu te zien zijn van de hele maand.
    const regel = document.getElementById("result-line");
    if (regel && volgende) {
      const alle = perWeek.querySelectorAll(".gig").length, zichtbaar = weken.slice(0, n).reduce((a, w) => a + w.querySelectorAll(".gig").length, 0);
      regel.textContent = `${zichtbaar} van ${alle} voorstellingen (${n === 1 ? "eerste week" : `eerste ${n} weken`})`;
    }
    else if (regel && /\(eerste/.test(regel.textContent)) regel.textContent = `Alle ${perWeek.querySelectorAll(".gig").length} voorstellingen`;
    document.querySelectorAll(".week-nav a").forEach((a) => a.setAttribute("aria-current", String(weken.slice(0, n).some((w) => `#${w.id}` === a.getAttribute("href")))));
  };
  let weekenZichtbaar = 1;
  if (perWeek && !location.search) {
    toonWeken(1);
    weekKnop.addEventListener("click", () => toonWeken(weekenZichtbaar = Infinity));
    // Een week kiezen toont de weken tot en met die week.
    document.querySelectorAll(".week-nav a").forEach((a) => a.addEventListener("click", () => {
      const weken = [...perWeek.querySelectorAll(".week-groep")];
      const i = weken.findIndex((w) => `#${w.id}` === a.getAttribute("href"));
      if (i >= weekenZichtbaar) toonWeken(weekenZichtbaar = i + 1);
    }));
  }

  // ---------- Genrekeuze (#f-genre) ----------
  // Een uitklapvak met vinkjes: meerdere genres tegelijk, in het adres als ?genre=cabaret,stand-up.
  // In de balk staan de gekozen genres en het aantal voorstellingen dat erbij hoort.
  // Oude links met ?genre=theaterkomedie (zo heette komedie tot november 2026) werken ook.
  // Kindervoorstellingen staan standaard uit (sinds november 2026): zonder vinkje zie je alles behalve
  // voorstellingen met kindervoorstellingen als hoofdgenre. Wie het vinkje zet, ziet ze wel. Op pagina's met
  // alleen kindervoorstellingen (de genrepagina, een kindergezelschap) zet de server data-kinder op 0.
  const KIND = "kindervoorstellingen";
  // Zoveel voorstellingen per keer in een lijst; de knop "Toon meer voorstellingen" toont de volgende portie.
  const PORTIE = 50;
  const leesGenres = (t) => (t || "").split(",").map((x) => x.trim().replace(/^theaterkomedie$/, "komedie")).filter(Boolean);
  const adres = (p) => p.toString().replace(/%2C/g, ",");
  function genreKeuze(bijWijziging) {
    const el = document.getElementById("f-genre");
    if (!el) return null;
    const vakjes = [...el.querySelectorAll('input[type="checkbox"]')];
    const tekst = el.querySelector(".keuze-tekst"), teller = el.querySelector("summary .keuze-n");
    const waarde = () => vakjes.filter((v) => v.checked).map((v) => v.value);
    const kinder = +el.dataset.kinder || 0;
    const label = () => {
      const gekozen = vakjes.filter((v) => v.checked);
      tekst.textContent = gekozen.length ? gekozen.map((v) => v.nextElementSibling.firstChild.textContent).join(", ") : "Alle genres";
      el.classList.toggle("kind-uit", Boolean(kinder) && !gekozen.length);
      el.classList.toggle("gekozen", gekozen.length > 0);
    };
    vakjes.forEach((v) => v.addEventListener("change", () => { label(); bijWijziging(waarde()); }));
    document.addEventListener("click", (e) => { if (el.open && !el.contains(e.target)) el.open = false; });
    el.addEventListener("keydown", (e) => { if (e.key === "Escape" && el.open) { el.open = false; el.querySelector("summary").focus(); } });
    return {
      zet(lijst) { const s = new Set(lijst); vakjes.forEach((v) => (v.checked = s.has(v.value))); label(); return waarde(); },
      aantal(n) { teller.textContent = n.toLocaleString("nl-NL"); },
      totaal: +el.dataset.totaal - kinder,
      // Zonder vinkjes: hoort deze voorstelling erbij? (genres: hoofdgenre eerst)
      standaard: (genres) => !kinder || genres[0] !== KIND,
      kinder,
    };
  }

  // Afstand als uitklapvak zoals Genre (.keuze): het <select id="f-km"> blijft de bron van de waarde (verborgen), de
  // keuzerondjes zetten die en sturen een change; wordt de waarde in de code gezet (wissen, locatie geweigerd), dan
  // volgt het vak vanzelf.
  // Een select als uitklapvak met rondjes, zoals het genrevak (`.keuze`); het select blijft verborgen de bron van de
  // waarde, dus de rest van het script leest en zet gewoon sel.value. Afstand (#f-km, met het speldje) en maand
  // (#f-maand, verzoek van de eigenaar november 2026: de gewone keuzelijst van de browser paste niet bij de rest).
  function keuzeVanSelect(sel, { klasse, verborgen, leeg }) {
    const pin = verborgen.querySelector("svg")?.outerHTML || "";
    const labelId = `${sel.id}-label`;
    const el = document.createElement("details");
    el.className = `keuze ${klasse}`;
    el.innerHTML = `<summary aria-describedby="${labelId}">${pin}<span class="keuze-tekst"></span></summary><div class="keuze-lijst" role="radiogroup" aria-labelledby="${labelId}">${[...sel.options].map((o) => `<label><input type="radio" name="${sel.id}-keuze" value="${o.value}"><span>${o.textContent}</span>${o.dataset.n ? `<span class="keuze-n">${o.dataset.n}</span>` : ""}</label>`).join("")}</div>`;
    const label = sel.closest(".field").querySelector("label");
    if (label) { label.id = labelId; label.removeAttribute("for"); }
    verborgen.after(el);
    verborgen.hidden = true;
    const rondjes = [...el.querySelectorAll("input")], tekst = el.querySelector(".keuze-tekst");
    const bij = () => {
      for (const r of rondjes) r.checked = r.value === sel.value;
      tekst.textContent = sel.options[sel.selectedIndex]?.textContent || leeg;
      el.classList.toggle("gekozen", Boolean(sel.value));
    };
    const echt = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value");
    Object.defineProperty(sel, "value", { get: () => echt.get.call(sel), set: (v) => { echt.set.call(sel, v); bij(); } });
    rondjes.forEach((r) => r.addEventListener("change", () => { sel.value = r.value; el.open = false; sel.dispatchEvent(new Event("change", { bubbles: true })); }));
    document.addEventListener("click", (e) => { if (el.open && !el.contains(e.target)) el.open = false; });
    el.addEventListener("keydown", (e) => { if (e.key === "Escape" && el.open) { el.open = false; el.querySelector("summary").focus(); } });
    bij();
  }
  // ---------- Datumkeuze (#f-datum, /agenda/) ----------
  // Optie A (verzoek van de eigenaar, november 2026): een uitklapvak zoals het genrevak met snelkeuzes (Vanavond,
  // Dit weekend, Volgende week, Deze maand), één maand om een begin- en einddag te tikken en onderaan "Toon
  // voorstellingen". In het adres als ?van=2026-12-04&tot=2026-12-13. Op de telefoon schuift het vak van onderen in.
  const ISO = /^\d{4}-\d{2}-\d{2}$/;
  const isoPlus = (iso, n) => new Date(Date.parse(iso + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
  const weekdag = (iso) => new Date(iso + "T12:00:00Z").getUTCDay(); // 0 = zondag
  const MAANDNAMEN = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
  const kortDatum = (iso) => `${+iso.slice(8)} ${MAANDNAMEN[+iso.slice(5, 7) - 1].slice(0, 3)}`;
  const datumLabel = (van, tot) => (!van ? "Alle datums" : !tot || tot === van ? kortDatum(van) : `${kortDatum(van)} – ${kortDatum(tot)}`);
  function snelkeuzes() {
    const wd = weekdag(today);
    const zondag = isoPlus(today, (7 - wd) % 7);
    const vrijdag = wd === 0 || wd === 6 ? today : isoPlus(today, 5 - wd);
    const volgendeMa = isoPlus(today, wd === 0 ? 1 : 8 - wd);
    const eindMaand = new Date(Date.UTC(+today.slice(0, 4), +today.slice(5, 7), 0, 12)).toISOString().slice(0, 10);
    return [["Vanavond", today, today], ["Dit weekend", vrijdag, zondag], ["Volgende week", volgendeMa, isoPlus(volgendeMa, 6)], ["Deze maand", today, eindMaand]];
  }
  function datumKeuze(bijWijziging) {
    const veld = document.getElementById("f-datum");
    if (!veld) return null;
    const laatste = ISO.test(veld.dataset.laatste || "") ? veld.dataset.laatste : isoPlus(today, 365);
    const el = document.createElement("details");
    el.className = "keuze keuze-datum";
    el.innerHTML = `<summary aria-describedby="f-datum-label"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg><span class="keuze-tekst">Alle datums</span></summary>
      <div class="datum-vak" role="dialog" aria-label="Kies een datum of periode">
        <div class="datum-snel"></div>
        <div class="datum-maandkop"><button type="button" class="datum-pijl" data-stap="-1" aria-label="Vorige maand">‹</button><b aria-live="polite"></b><button type="button" class="datum-pijl" data-stap="1" aria-label="Volgende maand">›</button></div>
        <div class="datum-raster" role="grid"></div>
        <div class="datum-voet"><span class="datum-stand"></span><span class="datum-knoppen"><button type="button" class="datum-wissen">Wissen</button><button type="button" class="datum-toon">Toon voorstellingen</button></span></div>
      </div>`;
    const wis = document.createElement("button");
    wis.type = "button"; wis.className = "datum-wis"; wis.setAttribute("aria-label", "Datums wissen"); wis.textContent = "×"; wis.hidden = true;
    veld.append(el, wis);
    const tekst = el.querySelector(".keuze-tekst"), snel = el.querySelector(".datum-snel"), raster = el.querySelector(".datum-raster");
    const kop = el.querySelector(".datum-maandkop b"), stand = el.querySelector(".datum-stand");
    let gekozen = { van: "", tot: "" }, concept = { van: "", tot: "" }, maand = today.slice(0, 7);
    const SNEL = snelkeuzes();
    const teken = () => {
      snel.innerHTML = SNEL.map(([t, v, e], i) => `<button type="button" data-i="${i}" class="${concept.van === v && concept.tot === e ? "aan" : ""}">${t}</button>`).join("");
      const [j, m] = maand.split("-").map(Number);
      kop.textContent = `${MAANDNAMEN[m - 1]} ${j}`;
      el.querySelector('[data-stap="-1"]').disabled = maand <= today.slice(0, 7);
      el.querySelector('[data-stap="1"]').disabled = maand >= laatste.slice(0, 7);
      const eerste = `${maand}-01`, start = (weekdag(eerste) + 6) % 7, dagen = new Date(Date.UTC(j, m, 0)).getUTCDate();
      let h = ["ma", "di", "wo", "do", "vr", "za", "zo"].map((w) => `<span class="datum-wd" aria-hidden="true">${w}</span>`).join("") + "<span></span>".repeat(start);
      const tot = concept.tot || concept.van;
      for (let d = 1; d <= dagen; d++) {
        const iso = `${maand}-${String(d).padStart(2, "0")}`;
        const k = [iso === today ? "vandaag" : "", concept.van && iso >= concept.van && iso <= tot ? "in" : "", iso === concept.van ? "begin" : "", iso === tot && concept.van ? "eind" : ""].filter(Boolean).join(" ");
        h += `<button type="button" class="datum-dag ${k}" data-iso="${iso}"${iso < today || iso > laatste ? " disabled" : ""} aria-pressed="${k.includes("in")}" aria-label="${d} ${MAANDNAMEN[m - 1]}"><span>${d}</span></button>`;
      }
      raster.innerHTML = h;
      stand.textContent = !concept.van ? "Kies een begindag" : !concept.tot ? `${kortDatum(concept.van)} – kies een einddag` : datumLabel(concept.van, concept.tot);
    };
    const label = () => {
      tekst.textContent = datumLabel(gekozen.van, gekozen.tot);
      el.classList.toggle("gekozen", Boolean(gekozen.van));
      wis.hidden = !gekozen.van;
    };
    const kies = (van, tot) => { gekozen = { van, tot: van ? tot || van : "" }; label(); el.open = false; bijWijziging(gekozen.van, gekozen.tot); };
    snel.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { const [, v, t] = SNEL[+b.dataset.i]; kies(v, t); } });
    raster.addEventListener("click", (e) => {
      const b = e.target.closest(".datum-dag");
      if (!b || b.disabled) return;
      const iso = b.dataset.iso;
      if (!concept.van || concept.tot) concept = { van: iso, tot: "" };
      else concept = iso < concept.van ? { van: iso, tot: concept.van } : { van: concept.van, tot: iso };
      teken();
    });
    el.querySelectorAll(".datum-pijl").forEach((b) => b.addEventListener("click", () => {
      const [j, m] = maand.split("-").map(Number), n = new Date(Date.UTC(j, m - 1 + +b.dataset.stap, 1));
      maand = n.toISOString().slice(0, 7); teken();
    }));
    el.querySelector(".datum-toon").addEventListener("click", () => kies(concept.van, concept.tot));
    el.querySelector(".datum-wissen").addEventListener("click", () => kies("", ""));
    wis.addEventListener("click", () => kies("", ""));
    el.addEventListener("toggle", () => {
      if (!el.open) return;
      // Zonder keuze in de laatste week van de maand meteen de volgende maand (anders bijna alleen voorbije dagen).
      concept = { ...gekozen }; maand = (gekozen.van || (isoPlus(today, 7).slice(0, 7) <= laatste.slice(0, 7) ? isoPlus(today, 7) : today)).slice(0, 7); teken();
    });
    // Buiten het vak klikken sluit het; op de telefoon ook een tik op de donkere achtergrond (het vak zelf, ::before).
    // composedPath: een tik op een dag tekent de maand opnieuw, waarna e.target niet meer in het vak zit.
    document.addEventListener("click", (e) => { if (el.open && (!e.composedPath().includes(el) || e.target === el)) el.open = false; });
    el.addEventListener("keydown", (e) => { if (e.key === "Escape" && el.open) { el.open = false; el.querySelector("summary").focus(); } });
    return {
      zet(van, tot) {
        van = ISO.test(van || "") && van >= today ? van : "";
        tot = van && ISO.test(tot || "") && tot >= van ? tot : van;
        gekozen = { van, tot }; label(); return gekozen;
      },
    };
  }

  const kmSel = document.getElementById("f-km");
  if (kmSel) keuzeVanSelect(kmSel, { klasse: "keuze-afstand", verborgen: kmSel.closest(".afstand-kies"), leeg: "Overal" });
  const maandSel = document.getElementById("f-maand");
  if (maandSel) keuzeVanSelect(maandSel, { klasse: "keuze-maand", verborgen: maandSel, leeg: "Alle maanden" });

  // ---------- Speler op /podcasts/ (29 december 2026, verzoek van de eigenaar) ----------
  // Eén speler voor alle afleveringen van alle podcasts, nieuwste bovenaan. Pas bij een klik op afspelen laadt de browser
  // het geluid, rechtstreeks van de podcast. De rest van de lijst komt uit /podcasts/alles.js.
  const ps = document.getElementById("podcast-speler");
  if (ps) {
    const $ = (id) => document.getElementById("ps-" + id);
    const { podcasts, eerst } = JSON.parse($("data").textContent);
    const escPs = (x) => String(x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const klok = (s) => { s = Math.max(0, Math.floor(s || 0)); const u = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return `${u ? `${u}:${String(m).padStart(2, "0")}` : m}:${String(s % 60).padStart(2, "0")}`; };
    const dag = (d, lang) => new Date(d + "T12:00:00Z").toLocaleDateString("nl-NL", { day: "numeric", month: "long", timeZone: "UTC", ...(lang || d.slice(0, 4) !== eerst[0][2].slice(0, 4) ? { year: "numeric" } : {}) });
    const hoes = (id) => (podcasts[id].h ? `<img src="/fotos/podcasts/${escPs(podcasts[id].h)}" alt="" width="56" height="56" loading="lazy" decoding="async">` : '<span class="ps-geenhoes"></span>');
    const icoon = $("speel").innerHTML;
    const smal = matchMedia("(max-width: 900px)");
    const geluid = new Audio();
    geluid.preload = "none";
    let alles = null, laden = null, lijst = eerst, nu = eerst[0], getoond = smal.matches ? 5 : 20, sleept = false, snelheid = 1;
    const totaal = +ps.dataset.totaal;
    const haal = () => (laden ??= fetch(ps.dataset.alles).then((r) => { if (!r.ok) throw Error(r.status); return r.json(); }).then((x) => (alles = x)).catch((e) => { laden = null; throw e; }));
    const gefilterd = () => $("q").value.trim() || $("podcast").value;
    const rij = (x) => `<li><button type="button" class="ps-ep" data-audio="${escPs(x[4])}"><span class="ps-ep-hoes">${hoes(x[0])}<span class="ps-ep-i">${icoon}</span></span><span class="ps-ep-t"><span class="ps-ep-titel">${escPs(x[1])}</span><span class="ps-ep-meta"><b>${escPs(podcasts[x[0]].n)}</b> · ${dag(x[2])}${x[3] >= 60 ? ` · ${Math.round(x[3] / 60)} min` : ""}</span></span></button></li>`;
    const stand = () => {
      const speelt = !geluid.paused;
      ps.classList.toggle("speelt", speelt);
      $("speel").setAttribute("aria-label", speelt ? "Pauze" : "Luister");
      for (const k of $("eps").querySelectorAll(".ps-ep")) {
        const deze = k.dataset.audio === nu[4];
        k.classList.toggle("nu", deze);
        k.classList.toggle("speelt", deze && speelt);
        if (deze) k.setAttribute("aria-current", "true"); else k.removeAttribute("aria-current");
      }
      $("volgende").disabled = lijst.indexOf(nu) === lijst.length - 1;
    };
    const teken = () => {
      $("eps").innerHTML = lijst.slice(0, getoond).map(rij).join("");
      $("geen").hidden = lijst.length > 0;
      $("meer").parentElement.hidden = getoond >= (alles || gefilterd() ? lijst.length : totaal);
      stand();
    };
    const filter = () => {
      const keuze = $("podcast").value;
      const past = (x) => !keuze || x[0] === keuze || podcasts[x[0]].t === keuze;
      lijst = zoekIn(alles, (x) => `${x[1]} ${podcasts[x[0]].n} ${podcasts[x[0]].w}`, $("q").value, past).lijst;
      // Na het laden zijn het nieuwe regels: dezelfde aflevering weer aanwijzen.
      nu = alles.find((x) => x[4] === nu[4]) || nu;
    };
    const kies = (x, speel) => {
      nu = x;
      const p = podcasts[x[0]];
      $("hoes").innerHTML = `<span class="pod-vlak pod-hoes klein">${hoes(x[0])}</span>`;
      $("titel").textContent = x[1];
      $("link").textContent = p.n; $("link").href = p.l;
      $("meta").textContent = dag(x[2], true);
      $("label").textContent = "Nu te horen";
      $("fout").hidden = true;
      $("balk").value = 0; $("balk").max = x[3] || 1; $("balk").disabled = true;
      $("balk").style.setProperty("--deel", "0%");
      $("tijd").textContent = "0:00"; $("duur").textContent = x[3] ? klok(x[3]) : "";
      if (speel) { geluid.src = x[4]; start(); }
      stand();
    };
    const start = () => {
      if (geluid.src !== new URL(nu[4], location.href).href) geluid.src = nu[4];
      geluid.defaultPlaybackRate = geluid.playbackRate = snelheid;
      geluid.play().catch((e) => { if (e.name !== "AbortError") mis(); });
      if ("mediaSession" in navigator) {
        const p = podcasts[nu[0]];
        navigator.mediaSession.metadata = new MediaMetadata({ title: nu[1], artist: p.n, artwork: p.h ? [{ src: `/fotos/podcasts/${p.h}` }] : [] });
      }
    };
    const mis = () => {
      $("fout").innerHTML = `Deze aflevering speelt nu niet af. Luister via ${podcasts[nu[0]].x ? `<a href="${escPs(podcasts[nu[0]].x[0])}" rel="noopener" target="_blank">${escPs(podcasts[nu[0]].x[1])}</a>` : `<a href="${escPs(podcasts[nu[0]].l)}">de pagina van ${escPs(podcasts[nu[0]].n)}</a>`}.`;
      $("fout").hidden = false;
      stand();
    };
    const wissel = () => { if (geluid.paused) start(); else geluid.pause(); };
    const spring = (n) => { if (geluid.readyState) geluid.currentTime = Math.min(Math.max(0, geluid.currentTime + n), geluid.duration || Infinity); };
    const tijd = () => {
      if (sleept) return;
      $("balk").value = geluid.currentTime;
      $("tijd").textContent = klok(geluid.currentTime);
      $("balk").setAttribute("aria-valuetext", `${klok(geluid.currentTime)} van ${klok(+$("balk").max)}`);
      $("balk").style.setProperty("--deel", `${(100 * geluid.currentTime) / (+$("balk").max || 1)}%`);
    };
    const volgende = async () => {
      if (!alles) { try { await haal(); filter(); } catch { /* dan alleen de eerste twintig */ } }
      const x = lijst[lijst.indexOf(nu) + 1];
      if (x) { if (lijst.indexOf(x) >= getoond) { getoond += 10; teken(); } kies(x, true); }
    };
    $("speel").addEventListener("click", wissel);
    $("terug").addEventListener("click", () => spring(-15));
    $("vooruit").addEventListener("click", () => spring(30));
    $("volgende").addEventListener("click", volgende);
    $("snelheid").addEventListener("click", () => {
      const stappen = [1, 1.25, 1.5, 2];
      snelheid = stappen[(stappen.indexOf(snelheid) + 1) % stappen.length];
      geluid.defaultPlaybackRate = geluid.playbackRate = snelheid;
      const t = String(snelheid).replace(".", ",");
      $("snelheid").textContent = `${t}×`; $("snelheid").setAttribute("aria-label", `Snelheid: ${t} keer`);
    });
    $("balk").addEventListener("input", () => { sleept = true; $("tijd").textContent = klok($("balk").value); $("balk").style.setProperty("--deel", `${(100 * $("balk").value) / $("balk").max}%`); });
    $("balk").addEventListener("change", () => { sleept = false; geluid.currentTime = +$("balk").value; });
    geluid.addEventListener("loadedmetadata", () => { if (Number.isFinite(geluid.duration)) { $("balk").max = geluid.duration; $("duur").textContent = klok(geluid.duration); } $("balk").disabled = false; });
    geluid.addEventListener("timeupdate", tijd);
    for (const e of ["play", "pause", "ended"]) geluid.addEventListener(e, stand);
    geluid.addEventListener("error", () => { if (geluid.getAttribute("src")) mis(); });
    if ("mediaSession" in navigator) for (const [naam, doe] of [["play", wissel], ["pause", wissel], ["seekbackward", () => spring(-15)], ["seekforward", () => spring(30)], ["nexttrack", volgende]]) {
      try { navigator.mediaSession.setActionHandler(naam, doe); } catch { /* niet elke browser kent ze allemaal */ }
    }
    $("eps").addEventListener("click", (e) => {
      const k = e.target.closest(".ps-ep");
      if (!k) return;
      if (k.dataset.audio === nu[4]) wissel(); else kies(lijst.find((x) => x[4] === k.dataset.audio), true);
    });
    $("meer").addEventListener("click", async () => {
      try { await haal(); } catch { return; }
      filter(); getoond += smal.matches ? 10 : 20; teken();
    });
    let wacht;
    const opnieuw = () => { clearTimeout(wacht); wacht = setTimeout(async () => { try { await haal(); } catch { return; } filter(); getoond = smal.matches ? 5 : 20; teken(); $("rol").scrollTop = 0; }, 150); };
    $("q").addEventListener("input", opnieuw);
    $("podcast").addEventListener("change", opnieuw);
    keuzeVanSelect($("podcast"), { klasse: "keuze-maand", verborgen: $("podcast"), leeg: "Alle podcasts" });
    teken();
    // Een podcast zonder eigen pagina (De Stijn, Tobi en Jeppe Show) linkt naar /podcasts/#podcast-<id>: die podcast
    // kiezen, de nieuwste aflevering klaarzetten (niet als er al iets speelt) en naar de speler gaan.
    const uitAdres = async (hash) => {
      const id = hash.replace("#podcast-", "");
      if (!hash.startsWith("#podcast-") || !podcasts[id]) return;
      $("q").value = ""; $("podcast").value = id;
      ps.scrollIntoView();
      try { await haal(); } catch { return; }
      filter(); getoond = smal.matches ? 5 : 20; teken(); $("rol").scrollTop = 0;
      if (geluid.paused && lijst[0]) { kies(lijst[0]); $("label").textContent = "Nieuwste aflevering"; }
      ps.scrollIntoView();
    };
    document.addEventListener("click", (e) => {
      const a = e.target.closest('a[href^="/podcasts/#podcast-"]');
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey || !podcasts[a.hash.slice(9)]) return;
      e.preventDefault(); history.replaceState(null, "", a.hash); uitAdres(a.hash);
    });
    addEventListener("hashchange", () => uitAdres(location.hash));
    uitAdres(location.hash);
  }

  // ---------- Zoeken en filteren op /streamen/ (verzoek van de eigenaar, 26 december 2026) ----------
  // Zoekbalk, streamingdienst, jaar en de soorten (31 december 2026, verzoek van de eigenaar): cabaretvoorstellingen en
  // series staan standaard aan, oudejaarsconferences uit. In het adres als ?q=, ?dienst=, ?jaar= en, als de soorten anders
  // zijn dan standaard, ?soort=cabaret,oudejaars (het oude ?oudejaars=1 werkt ook nog). De uitgelichte voorstelling valt
  // weg zodra je zoekt, een dienst of jaar kiest of cabaretvoorstellingen uitzet.
  const streamFilter = document.getElementById("stream-filter");
  if (streamFilter) {
    const doek = streamFilter.closest(".stream-doek"), tegels = [...doek.querySelectorAll(".stream-li")];
    const q = document.getElementById("stream-q"), jaar = document.getElementById("stream-jaar"), dienst = document.getElementById("stream-dienst");
    const soortVak = document.getElementById("stream-soort"), soortTekst = soortVak.querySelector(".keuze-tekst");
    const soorten = [...soortVak.querySelectorAll("input")].map((vink) => ({
      vink, id: vink.value, naam: vink.nextElementSibling.textContent, teller: vink.closest("label").querySelector(".keuze-n"), standaard: vink.defaultChecked,
    }));
    const zetSoorten = (aan) => soorten.forEach((s) => { s.vink.checked = aan(s); });
    const anders = () => soorten.some((s) => s.vink.checked !== s.standaard);
    const soortVan = (li) => (li.hasAttribute("data-serie") ? "series" : li.hasAttribute("data-oud") ? "oudejaars" : "cabaret");
    const stand = document.getElementById("stream-stand"), zin = stand.querySelector("span"), knop = stand.querySelector("button");
    const top = doek.querySelector(".stream-top"), kop = document.getElementById("stream-resultaten-titel");
    const aantal = (n, een, meer) => `${n} ${n === 1 ? een : meer}`;
    keuzeVanSelect(dienst, { klasse: "keuze-maand", verborgen: dienst, leeg: "Alle diensten" });
    keuzeVanSelect(jaar, { klasse: "keuze-maand", verborgen: jaar, leeg: "Alle jaren" });
    // Aantallen in de filters (verzoek van de eigenaar, 27 december 2026): achter elke dienst en elk jaar wat je dan te
    // zien krijgt, en bij elke soort hoeveel er zijn; ze volgen het zoeken en de andere keuzes.
    const tellersVan = (sel) => [...sel.closest(".field").querySelectorAll(".keuze-lijst label")].map((label) => {
      const teller = document.createElement("span");
      teller.className = "keuze-n";
      label.append(teller);
      return { label, teller, waarde: label.querySelector("input").value };
    });
    const jaarTellers = tellersVan(jaar), dienstTellers = tellersVan(dienst);
    const uitJaar = (li, j) => !j || li.dataset.jaar.split(" ").includes(j);
    const opDienst = (li, d) => !d || li.dataset.dienst === d;
    const tel = (tellers, telt) => tellers.forEach(({ label, teller, waarde }) => {
      const n = telt(waarde);
      teller.textContent = n;
      label.classList.toggle("geen", !n);
    });
    const filter = () => {
      const term = q.value.trim();
      const { lijst, vaag } = zoekIn(tegels, (li) => li.dataset.zoek, term);
      const aan = soorten.filter((s) => s.vink.checked), ids = aan.map((s) => s.id);
      const mee = lijst.filter((li) => ids.includes(soortVan(li)));
      const zicht = new Set(mee.filter((li) => uitJaar(li, jaar.value) && opDienst(li, dienst.value)));
      tel(jaarTellers, (j) => mee.filter((li) => uitJaar(li, j) && opDienst(li, dienst.value)).length);
      tel(dienstTellers, (d) => mee.filter((li) => uitJaar(li, jaar.value) && opDienst(li, d)).length);
      soorten.forEach((s) => { s.teller.textContent = lijst.filter((li) => soortVan(li) === s.id && uitJaar(li, jaar.value) && opDienst(li, dienst.value)).length; });
      soortTekst.textContent = !aan.length ? "Kies een soort" : aan.length === soorten.length ? "Alle soorten" : aan.map((s) => s.naam).join(", ");
      const enige = aan.length === 1 && aan[0].id !== "cabaret" ? aan[0].naam.toLowerCase() : "voorstellingen";
      const actief = Boolean(term || jaar.value || dienst.value);
      doek.classList.toggle("met-oud", ids.includes("oudejaars"));
      tegels.forEach((li) => { li.hidden = !zicht.has(li); });
      kop.textContent = actief ? "Zoekresultaten" : `Alle ${enige}`;
      if (top) top.hidden = actief || !ids.includes("cabaret");
      doek.classList.toggle("met-zoek", actief);
      // Een serie telt niet als voorstelling: "184 voorstellingen en 1 serie".
      const n = zicht.size, series = [...zicht].filter((li) => li.hasAttribute("data-serie")).length;
      const wat = [n - series && (enige === "oudejaarsconferences" ? aantal(n, "oudejaarsconference", enige) : aantal(n - series, "voorstelling", "voorstellingen")), series && aantal(series, "serie", "series")].filter(Boolean).join(" en ");
      const gekozen = dienst.selectedOptions[0], plus = [...zicht].filter((li) => li.hasAttribute("data-plus")).length;
      const waar = `${dienst.value ? ` op ${gekozen.textContent}` : ""}${jaar.value ? ` uit ${jaar.value}` : ""}`;
      const soort = dienst.value && n ? `, ${gekozen.dataset.soort}${plus ? `, behalve ${plus} met NPO Plus` : ""}` : "";
      zin.textContent = !aan.length ? "Vink bij de soorten aan wat je wilt zien." : vaag ? `Niets gevonden voor "${term}". ${n ? `Wel ${wat} ${n === 1 ? "die erop lijkt" : "die erop lijken"}.` : ""}`
        : n ? `${wat}${waar}${term ? ` voor "${term}"` : ""}${soort}`
        : `Geen ${enige} gevonden${waar}${term ? ` voor "${term}"` : ""}.`;
      knop.hidden = n > 0 || !(actief || anders());
    };
    const adres = () => {
      const p = new URLSearchParams();
      if (q.value.trim()) p.set("q", q.value.trim());
      if (dienst.value) p.set("dienst", dienst.value);
      if (jaar.value) p.set("jaar", jaar.value);
      if (anders()) p.set("soort", soorten.filter((s) => s.vink.checked).map((s) => s.id).join(","));
      history.replaceState(null, "", location.pathname + (p.size ? `?${p.toString().replace(/%2C/g, ",")}` : ""));
    };
    const bij = () => { filter(); adres(); };
    q.addEventListener("input", bij);
    dienst.addEventListener("change", bij);
    jaar.addEventListener("change", bij);
    soorten.forEach((s) => s.vink.addEventListener("change", bij));
    document.addEventListener("click", (e) => { if (soortVak.open && !soortVak.contains(e.target)) soortVak.open = false; });
    soortVak.addEventListener("keydown", (e) => { if (e.key === "Escape" && soortVak.open) { soortVak.open = false; soortVak.querySelector("summary").focus(); } });
    streamFilter.addEventListener("submit", (e) => { e.preventDefault(); q.blur(); });
    knop.addEventListener("click", () => {
      q.value = ""; dienst.value = ""; jaar.value = ""; zetSoorten((s) => s.standaard); q.focus({ preventScroll: true });
      bij();
    });
    const p = new URLSearchParams(location.search);
    q.value = p.get("q") || "";
    for (const [sel, naam] of [[dienst, "dienst"], [jaar, "jaar"]]) if ([...sel.options].some((o) => o.value === p.get(naam))) sel.value = p.get(naam);
    // Een oude link naar de rij Oudejaarsconferences (#oudejaarsconferences) zet het vinkje aan.
    const anker = () => location.hash.startsWith("#oudejaarsconferences");
    const metOud = p.get("oudejaars") === "1" || anker(), gevraagd = p.get("soort")?.split(",");
    zetSoorten((s) => (gevraagd ? gevraagd.includes(s.id) : s.standaard) || (metOud && s.id === "oudejaars"));
    streamFilter.hidden = false;
    filter();
    if (anker()) document.getElementById("stream-resultaten").scrollIntoView();
  }

  // Een agendarij uit de gegevens van /agenda/alles.js; dezelfde opmaak als gigRow() in src/templates.mjs (pas ze samen
  // aan). Gebruikt door /agenda/, de genrepagina's en /in-de-buurt/.
  const rijVoor = (() => {
    const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    const nl = (o) => new Intl.DateTimeFormat("nl-NL", o);
    const fVol = nl({ day: "numeric", month: "long", year: "numeric" }), fKort = nl({ weekday: "short" }), fMnd = nl({ month: "short" });
    const d = (iso) => new Date(iso + "T12:00:00");
    // Het fotootje vooraan in de rij, zoals gigFoto() in src/templates.mjs: [bestand, object-position, maker] of een
    // beginletter in de kleur van de artiest (een oud bestand zonder foto: alleen het kleurvlak).
    // Het affiche als link naar de voorstelling (of de artiest), zoals beeldLink() in src/templates.mjs.
    const beeldLink = (pad, binnen) => pad ? `<a class="gig-beeld" href="${esc(pad)}" tabindex="-1" aria-hidden="true">${binnen}</a>` : `<span class="gig-beeld">${binnen}</span>`;
    const fotoVak = (f, kleur) => Array.isArray(f)
      ? `<img class="gig-foto" src="${esc(f[0])}" alt="" loading="lazy" decoding="async" width="64" height="64"${f[1] ? ` style="object-position:${esc(f[1])}"` : ""}${f[2] ? ` title="Foto: ${esc(f[2])}"` : ""}>`
      : `<span class="gig-foto leeg" style="${kleur}" aria-hidden="true">${esc(f || "")}</span>`;
    return function rijVoor(data, g, vastGenre, vastSoort) {
      const [ais, titel, echte, pad, , kleur, , foto] = g.v, [zid, znaam, plaats, pid, land] = g.z;
      const namen = ais.map((i) => data.a[i][1]).join(" & ");
      // data.a[i][0] is het adres van de artiest (of het festival); een oud bestand heeft nog de id.
      const adres = (x) => (x.startsWith("/") ? x : `/artiesten/${x}/`);
      const artiesten = ais.map((i) => `<a href="${adres(data.a[i][0])}">${esc(data.a[i][1])}</a>`).join(" &amp; ") || esc(titel);
      // Labels linken naar de genre- en soortpagina (zoals rijLabels() in src/templates.mjs).
      const GENRE_SLUG = { "stand-up": "stand-up-comedy", engelstalig: "engelstalige-comedy" };
      const SOORT_PAD = { "try-out": "/agenda/try-outs/", "première": "/agenda/premieres/" };
      // Zelfde opmaak als gigRow()/rijLabels() in src/templates.mjs: titel tussen aanhalingstekens, dan de labels.
      const titelHtml = ais.length && echte ? `<span class="titel">${pad ? `<a href="${pad}">${esc(echte)}</a>` : esc(echte)}</span>` : "";
      const comedyavond = !ais.length && g.genres.some((x) => x === "stand-up" || x === "open-mic");
      const labels = [
        g.soort && !["reprise", "dernière"].includes(g.soort) && g.soort !== vastSoort ? (SOORT_PAD[g.soort] ? `<a class="label-soort" href="${SOORT_PAD[g.soort]}">${esc(g.soort)}</a>` : `<span class="label-soort">${esc(g.soort)}</span>`) : "",
        comedyavond ? `<span class="label-genre">Comedyavond</span>` : "",
        // Geen label Oudejaarsconference als de titel of naam het al zegt (zoals rijLabels() in src/templates.mjs).
        ...g.genres.filter((x) => x !== vastGenre && !(x === "oudejaarsconference" && /oudejaars|eindejaars/i.test(`${titel} ${echte || ""} ${namen}`))).map((x) => `<a class="label-genre" href="/agenda/${GENRE_SLUG[x] || x}/">${esc(data.genres?.[x] || x)}</a>`),
      ].join("");
      const wat = ais.length ? [namen, echte].filter(Boolean).join(": ") : titel;
      const inAgenda = ["geannuleerd", "verplaatst"].includes(g.status) ? "" : ` data-wat="${esc(wat)}" data-locatie="${esc(`${znaam}, ${plaats}`)}"${g.tijd ? ` data-tijd="${g.tijd}"` : ""}`;
      const status = g.status === "uitverkocht" ? '<span class="status sold stempel">Uitverkocht</span>'
        : g.status === "onzeker" ? `<span class="status doubt"${g.opmerking ? ` title="${esc(g.opmerking)}"` : ""}>${data.iconen.doubt}Datum onzeker</span>`
        : ["geannuleerd", "verplaatst"].includes(g.status) ? `<span class="status sold">${data.iconen.sold}${esc(data.statussen[g.status])}</span>` : "";
      const kopen = !["uitverkocht", "geannuleerd", "verplaatst"].includes(g.status);
      // Zelfde gegevens voor de klikmeting als ticketData() in src/templates.mjs.
      const meet = ` data-theater="${esc(znaam)}" data-plaats="${esc(plaats)}" data-artiest="${esc(namen)}" data-voorstelling="${esc(titel)}" data-genre="${esc(g.genre)}" data-speeldatum="${g.datum}"`;
      const ticket = `<a class="btn tickets${kopen ? "" : " ghost"}" href="${esc(g.bron)}" target="_blank" rel="noopener nofollow"${meet}><span class="ticket-tekst">${kopen ? "Tickets" : "Meer info"}</span><span class="ticket-strook">${data.iconen.extern}</span><span class="visually-hidden">: ${esc(namen || titel)} op ${fVol.format(d(g.datum))} in ${esc(znaam)} (externe website, opent in een nieuw tabblad)</span></a>`;
      return `<article class="gig${g.status === "geannuleerd" ? " cancelled" : ""}" data-datum="${g.datum}" data-genre="${g.genres.join(" ")}" data-status="${g.status}"${inAgenda}>
      <div class="date"><b>${d(g.datum).getDate()}<span class="mnd"> ${fMnd.format(d(g.datum)).replace(".", "")}</span></b><small>${fKort.format(d(g.datum)).replace(".", "")}${g.tijd ? " " + g.tijd : ""}</small>${beeldLink(pad || (ais.length ? adres(data.a[ais[0]][0]) : ""), `${fotoVak(foto, kleur)}${g.status === "uitverkocht" ? '<span class="status sold stempel op-foto" aria-hidden="true">Uitverkocht</span>' : ""}`)}</div>
      <div class="main"><div class="main-text"><span class="artist">${artiesten}</span><span class="show">${titelHtml}${labels}</span></div></div>
      <div class="venue"><a href="/theaters/${zid}/">${data.iconen.pin || ""}<span class="visually-hidden">Theater: </span>${esc(znaam)}</a><span><a href="/theaters-in-${pid}/">${esc(plaats)}</a>, ${esc(land)}</span></div>
      <div class="side">${status}<div class="knoppen">${ticket}</div></div>
    </article>`;
    };
  })();
  // Afstand hemelsbreed (haversine) in kilometers, tussen [lat, lon] en [lat, lon].
  const afstandKm = ([a, b], [c, d]) => {
    const r = Math.PI / 180, x = Math.sin(((c - a) * r) / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(x));
  };
  // Een agendarij met de afstand erbij (zoals op /in-de-buurt/).
  // De afstand staat achter de naam van het theater (zelfde plek als in toonAfstand()).
  const metAfstand = (html, km) => html.replace(/(<div class="venue"><a [^]*?)<\/a>/, (_, zaal) => `${zaal} <span class="buurt-afstand">${km < 1 ? "&lt; 1" : Math.round(km)} km</span></a>`);
  // De rijen van /agenda/alles.js leesbaar maken (artiesten, zaal, genres en een zoektekst per voorstelling).
  const kaalTekst = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const leesAlles = (j) => {
    j.rijen = j.r.map(([datum, tijd, vn, zn, status, soort, bron, opmerking]) => {
      const v = j.v[vn], z = j.z[zn];
      const namen = v[0].map((i) => j.a[i][1]);
      return { datum, tijd, v, z, status, soort, bron, opmerking, genre: v[4], genres: [v[4], ...(v[6] || [])], zoek: kaalTekst([v[1], z[1], z[2], ...namen].join(" ")) };
    });
    return j;
  };


  // ---------- /in-de-buurt/: voorstellingen bij je in de buurt ----------
  // Na een klik vraagt de browser om je locatie (of je kiest een plaats). De afstand tot de plaats van elke zaal
  // (coördinaten in /agenda/alles.js) wordt hier uitgerekend; de locatie gaat nergens heen en wordt niet bewaard.
  const buurt = document.querySelector("[data-buurt]");
  if (buurt) {
    buurt.querySelectorAll(".buurt-js").forEach((e) => (e.hidden = false));
    const coords = JSON.parse(document.getElementById("buurt-coordinaten")?.textContent || "{}");
    const status = buurt.querySelector(".buurt-status"), lijstEl = buurt.querySelector(".buurt-lijst");
    const meer = buurt.querySelector(".laad-meer"), meerKnop = buurt.querySelector(".buurt-meer");
    const invoer = buurt.querySelector(".buurt-plaats input"), locKnop = buurt.querySelector(".buurt-locatie");
    const uitverkocht = buurt.querySelector(".buurt-uitverkocht");
    const maandVeld = buurt.querySelector(".buurt-maand");
    const params = new URLSearchParams(location.search);
    // Genre zoals op /agenda/: zonder vinkjes alles behalve kindervoorstellingen; de aantallen tellen binnen de afstand.
    const genre = genreKeuze(() => zoek());
    if (genre) { genre.zet(leesGenres(params.get("genre"))); genre.aantal(genre.totaal); }
    const genreVakjes = [...buurt.querySelectorAll('#f-genre input[type="checkbox"]')];
    const gekozenGenres = () => genreVakjes.filter((v) => v.checked).map((v) => v.value);
    if (params.get("uitverkocht") === "1") uitverkocht.checked = true;
    // Maand (verzoek van de eigenaar, november 2026): alleen voorstellingen in die maand, in het adres als ?maand=2026-12.
    if (maandVeld && [...maandVeld.options].some((o) => o.value && o.value === params.get("maand"))) maandVeld.value = params.get("maand");
    const maandNaamVan = () => (maandVeld?.value ? maandVeld.selectedOptions[0].textContent : "");
    const AFSTANDEN = [10, 25, 50, 100];
    // 75 km bestond even (november 2026); een oude link met km=75 opent op 100 km.
    const kmUitAdres = +params.get("km") === 75 ? 100 : +params.get("km");
    let km = AFSTANDEN.includes(kmUitAdres) ? kmUitAdres : 25;
    let punt = null, naam = "", adresWaarde = "", alternatief = null, data = null, lijst = [], getoond = 0;
    // Postcodes (vier cijfers, NL en BE, GeoNames) pas ophalen als iemand een postcode typt.
    let postcodes = null;
    const haalPostcodes = () => postcodes || (postcodes = fetch(buurt.dataset.postcodes).then((r) => r.json()));
    // Zit er een oude versie zonder coördinaten in de browser, dan het bestand opnieuw ophalen.
    const haal = () => data ? Promise.resolve(data) : fetch(buurt.dataset.alles).then((r) => r.json())
      .then((j) => (j.z.some((z) => z.length > 6) ? j : fetch(buurt.dataset.alles, { cache: "reload" }).then((r) => r.json())))
      .then((j) => (data = leesAlles(j)));
    const afstand = afstandKm;
    const maandJaar = new Intl.DateTimeFormat("nl-NL", { month: "long", year: "numeric" });
    const zetKnoppen = () => buurt.querySelectorAll(".buurt-straal button").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.km === km)));
    const bewaarAdres = () => {
      const p = new URLSearchParams();
      if (naam && naam !== "jouw locatie") p.set("plaats", adresWaarde || naam);
      if (km !== 25) p.set("km", km);
      if (gekozenGenres().length) p.set("genre", gekozenGenres().join(","));
      if (maandVeld?.value) p.set("maand", maandVeld.value);
      if (uitverkocht.checked) p.set("uitverkocht", "1");
      history.replaceState(null, "", p.toString() ? `?${adres(p)}` : location.pathname);
    };
    // Per maand onder een kop; dag en datum staan al in elke rij (28 december 2026, verzoek van de eigenaar; tot dan een kop per dag).
    const toonTot = (n) => {
      const doel = Math.min(n, lijst.length);
      let html = "", vorige = getoond ? lijst[getoond - 1].g.datum.slice(0, 7) : "";
      for (; getoond < doel; getoond++) {
        const { g, km: afst } = lijst[getoond];
        const maand = g.datum.slice(0, 7);
        if (maand !== vorige) { html += `<h3 class="buurt-maandkop">${maandJaar.format(new Date(g.datum + "T12:00:00"))}</h3>`; vorige = maand; }
        html += metAfstand(rijVoor(data, g), afst);
      }
      lijstEl.insertAdjacentHTML("beforeend", html);
      agendaKnoppen(lijstEl);
      const rest = lijst.length - getoond;
      meer.hidden = rest <= 0;
      if (rest > 0) meerKnop.textContent = `Toon meer voorstellingen (${Math.min(PORTIE, rest)} van ${rest})`;
    };
    async function zoek() {
      if (!punt) { bewaarAdres(); return; }
      zetKnoppen(); bewaarAdres();
      locKnop.setAttribute("aria-pressed", String(naam === "jouw locatie"));
      try { localStorage.setItem("cabaretiers-buurt", JSON.stringify(naam === "jouw locatie" ? { soort: "locatie", km } : { soort: "plaats", plaats: adresWaarde || naam, km })); } catch (e) {}
      status.textContent = "Voorstellingen zoeken…";
      await haal();
      const kies = new Set(gekozenGenres());
      const inGenre = (g) => (kies.size ? g.genres.some((x) => kies.has(x)) : !genre || genre.standaard(g.genres));
      const dichtbij = data.rijen
        .filter((g) => g.datum >= today && g.z.length > 6 && g.status !== "geannuleerd")
        .filter((g) => !uitverkocht.checked || g.status !== "uitverkocht")
        .filter((g) => !maandVeld?.value || g.datum.startsWith(maandVeld.value))
        .map((g) => ({ g, km: afstand(punt, [g.z[5], g.z[6]]) }))
        .filter((x) => x.km <= km);
      lijst = dichtbij.filter((x) => inGenre(x.g));
      // Aantallen in het genrevak: per genre binnen deze afstand.
      for (const v of genreVakjes) { const n = dichtbij.filter((x) => x.g.genres.includes(v.value)).length; const t = v.closest("label").querySelector(".keuze-n"); if (t) t.textContent = n.toLocaleString("nl-NL"); }
      if (genre) genre.aantal(lijst.length);
      lijstEl.innerHTML = ""; getoond = 0;
      const n = lijst.length;
      status.textContent = n
        ? `${n} ${n === 1 ? "voorstelling" : "voorstellingen"} binnen ${km} km van ${naam}${maandNaamVan() ? ` in ${maandNaamVan()}` : ""}.`
        : `Geen voorstellingen binnen ${km} km van ${naam}${maandNaamVan() ? ` in ${maandNaamVan()}` : ""}.${maandNaamVan() ? " Kies een andere maand of een grotere afstand." : km < 100 ? " Kies een grotere afstand." : ""}`;
      // Een postcode van vier cijfers bestaat in Nederland én België: we nemen Nederland en bieden België aan.
      if (alternatief) {
        const b = document.createElement("button");
        b.type = "button"; b.className = "buurt-ander";
        b.textContent = `Bedoel je ${alternatief[0]} ${alternatief[1]} in België?`;
        b.addEventListener("click", () => kiesPlaats(`B-${alternatief[0]}`));
        status.append(" ", b);
      }
      toonTot(PORTIE);
    }
    let zoekNr = 0;
    const kiesPlaats = async (waarde) => {
      const nr = ++zoekNr;
      // Postcode: "3511", "3511 AB", "3511AB Utrecht" (Nederland) of "B-9000", "B 9000" (België).
      const pc = waarde.trim().match(/^(?:(b)\s*-?\s*)?(\d{4})(?:\s*([a-z]{2})(?![a-z]))?(?:\s+\D*)?$/i);
      if (pc) {
        status.textContent = "Postcode zoeken…";
        const codes = await haalPostcodes().catch(() => null);
        if (nr !== zoekNr) return; // intussen iets anders gekozen
        const code = pc[2], nl = codes?.NL[code], be = codes?.BE[code];
        const land = pc[1] ? "BE" : pc[3] ? "NL" : nl ? "NL" : "BE";
        const treffer = land === "NL" ? nl : be;
        if (!treffer) { status.textContent = `Postcode ${waarde.trim()} kennen we niet. Typ een plaats of een andere postcode.`; return; }
        punt = [treffer[0], treffer[1]]; naam = `${code} ${treffer[2]}`;
        adresWaarde = land === "BE" && nl ? `B-${code}` : code;
        alternatief = land === "NL" && be && !pc[3] ? [code, be[2]] : null;
        invoer.value = naam; zoek(); return;
      }
      adresWaarde = ""; alternatief = null;
      const officieel = officieleNaam(waarde);
      let sleutel = Object.keys(coords).find((p) => p.toLowerCase() === waarde.trim().toLowerCase() || (officieel && kaalZoek(p) === officieel));
      // Een tikfout in de plaatsnaam: neem de plaats die erop lijkt (met de meeste voorstellingen).
      if (!sleutel && waarde.trim()) { const z = zoeker(waarde); if (z.kanVaag) { z.vaag = true; sleutel = plaatsNamen.find((p) => coords[p] && z(p)); } }
      if (!sleutel) { if (waarde.trim()) status.textContent = `"${waarde.trim()}" kennen we niet. Kies een plaats uit de lijst of typ een postcode.`; return; }
      punt = coords[sleutel]; naam = sleutel; invoer.value = sleutel; zoek();
    };
    const vraagLocatie = () => {
      if (!navigator.geolocation) { status.textContent = "Je browser kan je locatie niet delen. Kies een plaats."; return; }
      status.textContent = "Je locatie opvragen…";
      navigator.geolocation.getCurrentPosition(
        (pos) => { punt = [pos.coords.latitude, pos.coords.longitude]; naam = "jouw locatie"; adresWaarde = ""; alternatief = null; invoer.value = ""; zoek(); },
        () => { status.textContent = "Je locatie is niet gedeeld. Kies een plaats, dan zoeken we vanaf daar."; invoer.focus(); },
        { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
    };
    locKnop.addEventListener("click", vraagLocatie);
    // Geen nieuwe zoekopdracht als het veld nog toont wat we net kozen (een change bij het verlaten van het veld).
    invoer.addEventListener("change", () => { if (invoer.value.trim() !== naam) kiesPlaats(invoer.value); });
    // Eigen keuzelijst met plaatsen in de huisstijl, in plaats van de lijst van de browser (datalist), die niet op te
    // maken is (verzoek van de eigenaar, november 2026). Pijltjes en Enter kiezen, Escape sluit, een klik kiest.
    // Plaatsen met de meeste voorstellingen eerst, zodat "ams" Amsterdam bovenaan zet.
    const plaatsNamen = [...buurt.querySelectorAll("#buurt-plaatsen option")].sort((x, y) => (+y.dataset.n || 0) - (+x.dataset.n || 0)).map((o) => o.value);
    invoer.removeAttribute("list");
    const sugLijst = document.createElement("ul");
    sugLijst.className = "buurt-suggesties"; sugLijst.id = "buurt-suggesties"; sugLijst.setAttribute("role", "listbox"); sugLijst.hidden = true;
    invoer.parentElement.after(sugLijst);
    invoer.setAttribute("role", "combobox"); invoer.setAttribute("aria-controls", sugLijst.id); invoer.setAttribute("aria-expanded", "false"); invoer.setAttribute("aria-autocomplete", "list");
    const zonderTeken = (x) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    let gekozen = -1;
    const sluitLijst = () => { sugLijst.hidden = true; gekozen = -1; invoer.setAttribute("aria-expanded", "false"); invoer.removeAttribute("aria-activedescendant"); };
    const markeerKeuze = () => {
      [...sugLijst.children].forEach((li, i) => li.setAttribute("aria-selected", i === gekozen ? "true" : "false"));
      if (gekozen >= 0) { invoer.setAttribute("aria-activedescendant", sugLijst.children[gekozen].id); sugLijst.children[gekozen].scrollIntoView({ block: "nearest" }); }
    };
    const toonLijst = () => {
      const q = zonderTeken(invoer.value.trim());
      if (!q || /^\d/.test(q)) { sluitLijst(); return; }
      const begin = [], midden = [];
      for (const p of plaatsNamen) { const z = zonderTeken(p); if (z.startsWith(q)) begin.push(p); else if (z.includes(q)) midden.push(p); }
      // Een andere naam voor een plaats ("Den Bosch" voor 's-Hertogenbosch) zet die plaats bovenaan.
      for (const [a, b] of BIJNAMEN) if (b.startsWith(kaalZoek(q))) { const p = plaatsNamen.find((x) => kaalZoek(x) === a); if (p && !begin.includes(p)) begin.unshift(p); }
      // Niets gevonden? Dan plaatsen die erop lijken (tikfout, zoals "Utrect" of "Den Bosh").
      if (!begin.length && !midden.length) { const z = zoeker(q); if (z.kanVaag) { z.vaag = true; begin.push(...plaatsNamen.filter((p) => z(p))); } }
      const vondst = [...begin, ...midden].slice(0, 8);
      if (!vondst.length || (vondst.length === 1 && zonderTeken(vondst[0]) === q)) { sluitLijst(); return; }
      sugLijst.innerHTML = vondst.map((p, i) => `<li role="option" id="buurt-optie-${i}" aria-selected="false">${p.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)}</li>`).join("");
      gekozen = -1; sugLijst.hidden = false; invoer.setAttribute("aria-expanded", "true");
    };
    const kies = (p) => { invoer.value = p; sluitLijst(); kiesPlaats(p); };
    invoer.addEventListener("input", toonLijst);
    invoer.addEventListener("blur", () => setTimeout(sluitLijst, 120));
    sugLijst.addEventListener("mousedown", (e) => e.preventDefault()); // het veld houdt de focus
    sugLijst.addEventListener("click", (e) => { const li = e.target.closest("li"); if (li) kies(li.textContent); });
    invoer.addEventListener("keydown", (e) => {
      const n = sugLijst.hidden ? 0 : sugLijst.children.length;
      if (e.key === "ArrowDown" && n) { e.preventDefault(); gekozen = (gekozen + 1) % n; markeerKeuze(); }
      else if (e.key === "ArrowUp" && n) { e.preventDefault(); gekozen = (gekozen - 1 + n) % n; markeerKeuze(); }
      else if (e.key === "Escape" && n) { e.preventDefault(); sluitLijst(); }
      else if (e.key === "Enter") { e.preventDefault(); if (n && gekozen >= 0) kies(sugLijst.children[gekozen].textContent); else { sluitLijst(); kiesPlaats(invoer.value); } }
    });
    buurt.querySelector(".buurt-straal").addEventListener("click", (e) => { const b = e.target.closest("button[data-km]"); if (b) { km = +b.dataset.km; zetKnoppen(); zoek(); } });
    uitverkocht.addEventListener("change", zoek);
    maandVeld?.addEventListener("change", zoek);
    meerKnop.addEventListener("click", () => toonTot(getoond + PORTIE));
    zetKnoppen();
    status.textContent = "Kies een plaats of gebruik je locatie.";
    // Vanaf de homepage (?locatie=1) meteen om de locatie vragen; met ?plaats= meteen vanaf die plaats zoeken.
    // Anders (verzoek van de eigenaar, november 2026): heeft de browser al toestemming voor de locatie gegeven, dan
    // meteen vanaf je locatie zoeken; of anders de plaats en afstand van je vorige zoekopdracht (alleen in je eigen
    // browser bewaard, cabaretiers-buurt; je locatie zelf wordt nooit bewaard).
    const vorige = (() => { try { return JSON.parse(localStorage.getItem("cabaretiers-buurt") || "null"); } catch (e) { return null; } })();
    const toestemming = () => (navigator.permissions?.query ? navigator.permissions.query({ name: "geolocation" }).then((r) => r.state === "granted", () => false) : Promise.resolve(false));
    if (params.get("plaats")) kiesPlaats(params.get("plaats"));
    else if (params.get("locatie") === "1") { history.replaceState(null, "", location.pathname); vraagLocatie(); }
    else {
      if (!params.get("km") && AFSTANDEN.includes(vorige?.km)) { km = vorige.km; zetKnoppen(); }
      toestemming().then((ja) => {
        if (punt) return; // intussen zelf iets gekozen
        if (ja && (!vorige || vorige.soort === "locatie")) vraagLocatie();
        else if (vorige?.soort === "plaats" && vorige.plaats) kiesPlaats(vorige.plaats);
        else if (ja) vraagLocatie();
      });
    }
  }

  // ---------- /agenda/: alle voorstellingen, eerst een week, dan de rest ----------
  // De pagina bevat de eerste week. De rest staat in /agenda/alles.js (JSON); "Toon alle volgende voorstellingen" voegt
  // in één keer de rest toe, en zoeken of filteren gebeurt in alle voorstellingen. De rijen hebben dezelfde
  // opmaak als gigRow() in src/templates.mjs.
  const alles = document.querySelector("#gigs[data-alles]");
  if (alles) {
    const form = document.getElementById("filters");
    if (form) form.hidden = false;
    const q = document.getElementById("f-q"), vinkUit = document.getElementById("f-uitverkocht");
    const regel = document.getElementById("result-line"), leeg = document.getElementById("empty");
    const laadMeer = document.getElementById("laad-meer"), laadKnop = document.getElementById("laad-week"), naarMaand = document.getElementById("naar-maand");
    const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    const nl = (o) => new Intl.DateTimeFormat("nl-NL", o);
    const maandJaar = nl({ month: "long", year: "numeric" });
    const aantal = (n) => `${n} ${n === 1 ? "voorstelling" : "voorstellingen"}`;

    let data = null, laden = null, vaagGevonden = false;
    const haal = () => laden || (laden = fetch(alles.dataset.alles).then((r) => r.json())
      .then((j) => (j.z.some((z) => z.length > 6) ? j : fetch(alles.dataset.alles, { cache: "reload" }).then((r) => r.json())))
      .then((j) => (data = leesAlles(j))));

    // Afstand (/agenda/, genrepagina's en try-outs): "Binnen 25 km van mij" vraagt de locatie van de browser; die blijft hier en gaat nergens heen.
    const kmVeld = document.getElementById("f-km");
    let punt = null;
    const kmGekozen = () => (kmVeld && kmVeld.value && punt ? +kmVeld.value : 0);
    const afstandVan = (g) => (g.z.length > 6 ? afstandKm(punt, [g.z[5], g.z[6]]) : Infinity);
    const rijHtml = (g) => (kmGekozen() ? metAfstand(rijVoor(data, g, vastGenre, vastSoort), afstandVan(g)) : rijVoor(data, g, vastGenre, vastSoort));

    // Stand van de filters (ook in het webadres, zodat je een zoekopdracht kunt delen).
    const params = new URLSearchParams(location.search);
    // soort (zoals try-out) heeft geen eigen veld: alleen via het adres, vanaf /agenda/try-outs/.
    const stand = { q: params.get("q") || "", genre: params.get("genre") || "", uitverkocht: params.get("uitverkocht") === "1" ? "1" : "", soort: params.get("soort") || "", van: "", tot: "" };
    const datum = datumKeuze((van, tot) => { stand.van = van; stand.tot = tot; pasToe(); });
    if (datum) Object.assign(stand, datum.zet(params.get("van"), params.get("tot")));
    const inDatum = (g) => (!stand.van || g.datum >= stand.van) && (!stand.tot || g.datum <= stand.tot);
    if (q) q.value = stand.q;
    // Op een genrepagina of /agenda/try-outs/ zoekt het script alleen binnen dat genre of die soort.
    const vastGenre = alles.dataset.vastGenre, vastSoort = alles.dataset.vastSoort;
    const inVast = (g) => (!vastGenre || g.genres.includes(vastGenre)) && (!vastSoort || (g.soort === vastSoort && g.status !== "geannuleerd"));
    const genre = genreKeuze((w) => { stand.genre = w.join(","); pasToe(); });
    stand.genre = genre ? genre.zet(leesGenres(stand.genre)).join(",") : "";
    if (vinkUit) vinkUit.checked = stand.uitverkocht === "1";
    const gefilterd = () => Boolean(stand.q.trim() || stand.genre || stand.uitverkocht || stand.soort || stand.van || kmGekozen());

    // Per keer 50 voorstellingen (PORTIE), met een knop voor de volgende 50; ook bij zoeken en filteren.
    // Zonder filter staan de eerste voorstellingen al in de pagina (zonder JavaScript is dat de lijst);
    // de knop laadt dan alles uit /agenda/alles.js en toont de volgende 50.
    let lijst = [], getoond = 0, uitPagina = true;
    const telAlles = () => +alles.dataset.totaal - (genre?.kinder || 0);
    // Rijen toevoegen tot en met nummer n, per maand onder een kop (een maand kan over meer porties lopen).
    const toonTot = (n) => {
      const doel = Math.min(n, lijst.length);
      let sectie = alles.lastElementChild;
      const nieuw = [];
      for (; getoond < doel; getoond++) {
        const g = lijst[getoond], maand = g.datum.slice(0, 7);
        if (!sectie || sectie.dataset.maand !== maand) {
          const plek = document.createElement("div");
          plek.innerHTML = `<section class="month-group" data-maand="${maand}"><h3>${maandJaar.format(new Date(g.datum + "T12:00:00"))}</h3></section>`;
          sectie = plek.firstElementChild;
          alles.append(sectie);
          nieuw.push(sectie);
        }
        sectie.insertAdjacentHTML("beforeend", rijHtml(g));
      }
      for (const x of new Set([...nieuw, sectie].filter(Boolean))) agendaKnoppen(x);
      werkKnopBij();
    };
    const werkKnopBij = () => {
      const totaal = uitPagina ? telAlles() : lijst.length;
      const zichtbaar = uitPagina ? alles.querySelectorAll(".gig:not([hidden])").length : getoond;
      const rest = totaal - zichtbaar;
      laadMeer.hidden = rest <= 0;
      if (rest > 0) laadKnop.textContent = `Toon meer voorstellingen (${Math.min(PORTIE, rest)} van ${rest})`;
      regel.textContent = gefilterd() ? `${vaagGevonden ? `Niets gevonden voor "${stand.q.trim()}". Wel ${aantal(lijst.length)} die erop ${lijst.length === 1 ? "lijkt" : "lijken"}` : `${aantal(lijst.length)} gevonden`}${kmGekozen() ? ` binnen ${kmGekozen()} km van jouw locatie` : ""}${rest > 0 ? `, ${zichtbaar} getoond` : ""}` : `${zichtbaar} van ${aantal(totaal)}`;
      if (leeg) leeg.hidden = !gefilterd() || lijst.length > 0;
      if (naarMaand) naarMaand.hidden = gefilterd();
    };

    async function pasToe() {
      const p = new URLSearchParams();
      for (const [k, v] of Object.entries(stand)) if (v.trim()) p.set(k, v.trim());
      history.replaceState(null, "", p.toString() ? `?${adres(p)}` : location.pathname);
      if (!gefilterd() && uitPagina) { if (genre) genre.aantal(genre.totaal); return begin(); }
      await haal();
      const kies = new Set(leesGenres(stand.genre));
      const inGenre = (g) => (kies.size ? g.genres.some((x) => kies.has(x)) : !genre || genre.standaard(g.genres));
      if (genre) genre.aantal(kies.size ? data.rijen.filter((g) => g.datum >= today && inVast(g) && inGenre(g)).length : genre.totaal);
      // Zoeken met tikfouten: past er streng niets, dan de voorstellingen die erop lijken.
      const gevonden = zoekIn(data.rijen, (g) => g.zoek, stand.q, (g) => g.datum >= today && inVast(g) && inDatum(g) && inGenre(g) && (!stand.soort || g.soort === stand.soort) && (!stand.uitverkocht || g.status !== "uitverkocht") && (!kmGekozen() || afstandVan(g) <= kmGekozen()));
      lijst = gevonden.lijst; vaagGevonden = gevonden.vaag;
      uitPagina = false; getoond = 0;
      alles.innerHTML = "";
      toonTot(PORTIE);
    }

    // Zonder filter: de voorstellingen uit de pagina zelf, de eerste 50 zichtbaar.
    const begin = () => {
      const rijen = [...alles.querySelectorAll(".gig")];
      let n = 0;
      for (const r of rijen) {
        const mag = r.dataset.datum >= today && (!genre || genre.standaard((r.dataset.genre || "").split(" ")));
        r.hidden = !mag || n >= PORTIE;
        if (mag) n++;
      }
      for (const groep of alles.querySelectorAll(".month-group")) groep.hidden = !groep.querySelector(".gig:not([hidden])");
      if (genre) genre.aantal(genre.totaal);
      werkKnopBij();
    };
    laadKnop.addEventListener("click", async () => {
      laadKnop.disabled = true;
      if (uitPagina) {
        // Nog verborgen rijen in de pagina? Eerst die; anders alles laden en verder vanaf daar.
        const verborgen = [...alles.querySelectorAll(".gig[hidden]")].filter((r) => r.dataset.datum >= today && (!genre || genre.standaard((r.dataset.genre || "").split(" "))));
        const zichtbaar = alles.querySelectorAll(".gig:not([hidden])").length;
        if (verborgen.length >= PORTIE || (verborgen.length && zichtbaar + verborgen.length >= telAlles())) {
          verborgen.slice(0, PORTIE).forEach((r) => (r.hidden = false));
          for (const groep of alles.querySelectorAll(".month-group")) groep.hidden = !groep.querySelector(".gig:not([hidden])");
          werkKnopBij();
        } else {
          await haal();
          lijst = data.rijen.filter((g) => g.datum >= today && inVast(g) && (!genre || genre.standaard(g.genres)));
          uitPagina = false; getoond = 0;
          alles.innerHTML = "";
          toonTot(zichtbaar + PORTIE);
        }
      } else toonTot(getoond + PORTIE);
      laadKnop.disabled = false;
    });
    let timer;
    if (q) {
      q.addEventListener("focus", haal, { once: true });
      q.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(() => { stand.q = q.value; pasToe(); }, 200); });
    }
    if (vinkUit) vinkUit.addEventListener("change", () => { stand.uitverkocht = vinkUit.checked ? "1" : ""; pasToe(); });
    // Afstand kiezen: de eerste keer vraagt de browser om de locatie; lukt dat niet, dan terug naar "Overal".
    if (kmVeld) kmVeld.addEventListener("change", () => {
      if (!kmVeld.value || punt) return pasToe();
      if (!navigator.geolocation) { kmVeld.value = ""; regel.textContent = "Je browser kan je locatie niet delen."; return; }
      regel.textContent = "Je locatie opvragen…";
      navigator.geolocation.getCurrentPosition(
        (pos) => { punt = [pos.coords.latitude, pos.coords.longitude]; pasToe(); },
        () => { kmVeld.value = ""; pasToe().then(() => { regel.textContent = "Je locatie is niet gedeeld; je ziet weer alle voorstellingen."; }); },
        { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
    });
    form?.addEventListener("submit", (e) => e.preventDefault());
    document.getElementById("reset")?.addEventListener("click", () => {
      stand.q = stand.genre = stand.uitverkocht = stand.soort = stand.van = stand.tot = "";
      if (datum) datum.zet("", "");
      if (q) q.value = ""; if (genre) genre.zet([]); if (vinkUit) vinkUit.checked = false; if (kmVeld) kmVeld.value = "";
      pasToe();
    });
    if (gefilterd()) pasToe(); else begin();
    return;
  }

  // ---------- Filters op een speellijst ----------
  const form = document.getElementById("filters");
  if (!form) return;
  form.hidden = false;

  const rows = [...document.querySelectorAll("#gigs .gig")].filter((r) => !r.hidden);
  const veld = (id) => document.getElementById(id);
  const selects = { maand: veld("f-maand") };
  const q = veld("f-q");
  const vinkUit = veld("f-uitverkocht");
  const resultLine = veld("result-line");
  const empty = veld("empty");
  // Per keer 50 voorstellingen met een knop voor de volgende 50 (niet op maandpagina's: die tonen per week).
  let limiet = PORTIE;
  const gigs = document.getElementById("gigs");
  const meer = document.createElement("p");
  meer.className = "meer-weken";
  meer.hidden = true;
  meer.innerHTML = '<button type="button" class="btn">Toon meer voorstellingen</button>';
  gigs?.after(meer);
  meer.querySelector("button").addEventListener("click", () => { limiet += PORTIE; apply(); });

  // Filterstand staat in de URL, zodat je een gefilterde lijst kunt delen.
  const params = new URLSearchParams(location.search);
  const state = { q: params.get("q") || "", maand: "", genre: "", uitverkocht: vinkUit && params.get("uitverkocht") === "1" ? "1" : "" };
  for (const [k, el] of Object.entries(selects)) {
    if (!el) continue;
    el.value = params.get(k) || "";
    if (el.value !== (params.get(k) || "")) el.value = "";
    state[k] = el.value;
  }
  if (q) q.value = state.q;
  if (vinkUit) vinkUit.checked = state.uitverkocht === "1";
  const genre = genreKeuze((w) => { state.genre = w.join(","); opnieuw(); });
  if (genre) state.genre = genre.zet(leesGenres(params.get("genre"))).join(",");

  // Afstand: "Binnen 25 km van mij" vraagt de locatie van de browser (die blijft hier en gaat nergens heen). De
  // coördinaten per plaats komen uit /agenda/alles.js (data-geo); de rijen hebben data-land en data-plaats.
  const kmVeld = veld("f-km");
  let punt = null, geo = null;
  const kmGekozen = () => (kmVeld && kmVeld.value && punt && geo ? +kmVeld.value : 0);
  const afstandRij = (r) => { const c = geo.get(`${r.dataset.land}|${r.dataset.plaats}`); return c ? afstandKm(punt, c) : Infinity; };
  const laadGeo = () => geo ? Promise.resolve() : fetch(kmVeld.dataset.geo).then((x) => x.json()).then((j) => {
    geo = new Map();
    const code = { Nederland: "NL", "België": "BE" };
    for (const z of j.z) if (z.length > 6) geo.set(`${code[z[4]] || z[4]}|${z[2]}`, [z[5], z[6]]);
  });
  // De afstand achter de naam van het theater zetten of weer weghalen.
  const toonAfstand = (r, km) => {
    r.querySelector(".buurt-afstand")?.remove();
    if (!km) return;
    r.querySelector(".venue > a")?.insertAdjacentHTML("beforeend", ` <span class="buurt-afstand">${km < 1 ? "&lt; 1" : Math.round(km)} km</span>`);
  };

  const telling = (shown) => shown === rows.length
    ? `${rows.length === 1 ? "1 voorstelling" : `Alle ${rows.length} voorstellingen`}`
    : `${shown} van ${rows.length} voorstellingen`;

  // Op een artiestpagina zoekt het veld alleen in plaats en zaal (data-waar), elders in alles (data-zoek).
  const zoekVeld = q?.dataset.veld || "zoek";
  function apply() {
    const kies = new Set(leesGenres(state.genre));
    const zoekt = zoeker(state.q);
    const inGenre = (r) => (kies.size ? (r.dataset.genre || "").split(" ").some((x) => kies.has(x)) : !genre || genre.standaard((r.dataset.genre || "").split(" ")));
    if (genre) genre.aantal(rows.filter(inGenre).length);
    let shown = 0, passend = 0;
    const max = perWeek ? Infinity : limiet;
    const overig = (r) => (!state.maand || r.dataset.datum.startsWith(state.maand)) &&
      inGenre(r) &&
      (!state.uitverkocht || r.dataset.status !== "uitverkocht") &&
      (!kmGekozen() || afstandRij(r) <= kmGekozen());
    // Zoeken met tikfouten: past er streng niets, dan de rijen die erop lijken.
    if (!zoekt.leeg && zoekt.kanVaag && !rows.some((r) => overig(r) && zoekt(r.dataset[zoekVeld] || ""))) zoekt.vaag = true;
    for (const r of rows) {
      const ok = overig(r) && zoekt(r.dataset[zoekVeld] || "");
      toonAfstand(r, kmGekozen() && afstandRij(r));
      r.hidden = !ok || passend >= max;
      if (ok) { passend++; if (passend <= max) shown++; }
    }
    meer.hidden = passend <= shown;
    if (passend > shown) meer.querySelector("button").textContent = `Toon meer voorstellingen (${Math.min(PORTIE, passend - shown)} van ${passend - shown})`;
    if (perWeek && (Object.values(state).some((v) => v) || kmGekozen())) toonWeken(Infinity);
    syncGroups();
    resultLine.textContent = shown < passend ? `${shown} van ${passend} voorstellingen` : telling(shown);
    if (zoekt.vaag && passend) resultLine.textContent = `Niets gevonden voor "${state.q.trim()}". Wel ${passend} ${passend === 1 ? "voorstelling die erop lijkt" : "voorstellingen die erop lijken"}${shown < passend ? `, ${shown} getoond` : ""}`;
    if (kmGekozen()) resultLine.textContent = `${passend} ${passend === 1 ? "voorstelling" : "voorstellingen"} binnen ${kmGekozen()} km van jouw locatie${shown < passend ? `, ${shown} getoond` : ""}`;
    if (empty) empty.hidden = shown > 0;

    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(state)) if (v.trim()) p.set(k, v.trim());
    const qs = adres(p);
    history.replaceState(null, "", qs ? `?${qs}` : location.pathname);
  }

  // Een nieuwe zoekopdracht of filter begint weer bij de eerste 50.
  function opnieuw() { limiet = PORTIE; apply(); }
  let timer;
  if (q) q.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(() => { state.q = q.value; opnieuw(); }, 150); });
  for (const [k, el] of Object.entries(selects)) if (el) el.addEventListener("change", () => { state[k] = el.value; opnieuw(); });
  if (vinkUit) vinkUit.addEventListener("change", () => { state.uitverkocht = vinkUit.checked ? "1" : ""; opnieuw(); });
  // Afstand kiezen: de eerste keer vraagt de browser om de locatie; lukt dat niet, dan terug naar "Overal".
  if (kmVeld) kmVeld.addEventListener("change", () => {
    if (!kmVeld.value || punt) return laadGeo().then(opnieuw);
    if (!navigator.geolocation) { kmVeld.value = ""; resultLine.textContent = "Je browser kan je locatie niet delen."; return; }
    resultLine.textContent = "Je locatie opvragen…";
    navigator.geolocation.getCurrentPosition(
      (pos) => { punt = [pos.coords.latitude, pos.coords.longitude]; laadGeo().then(opnieuw, () => { kmVeld.value = ""; opnieuw(); }); },
      () => { kmVeld.value = ""; opnieuw(); resultLine.textContent = "Je locatie is niet gedeeld; je ziet weer alle voorstellingen."; },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
  });
  form.addEventListener("submit", (e) => e.preventDefault());
  const reset = veld("reset");
  if (reset) reset.addEventListener("click", () => {
    Object.keys(state).forEach((k) => (state[k] = ""));
    if (q) q.value = "";
    Object.values(selects).forEach((el) => { if (el) el.value = ""; });
    if (genre) genre.zet([]);
    if (vinkUit) vinkUit.checked = false;
    if (kmVeld) kmVeld.value = "";
    opnieuw();
    if (q) q.focus();
  });

  // Alleen de URL bijwerken als er al een filter in stond; anders de lijst laten zoals hij is.
  // Ook zonder adresfilter: kindervoorstellingen standaard uit, en per keer 50 voorstellingen.
  if (location.search || genre?.kinder || (!perWeek && rows.length > PORTIE)) apply();
  else {
    resultLine.textContent = telling(rows.length);
    if (perWeek) toonWeken(weekenZichtbaar);
  }
})();

// Tijdlijn op /nieuws/: filteren op soort (nieuws, premières, nieuw in de agenda). Zonder JavaScript staat alles er.
(() => {
  const blok = document.querySelector("[data-tijdlijn]");
  if (!blok) return;
  const knoppen = blok.querySelector(".tijdlijn-filters");
  const rijen = [...blok.querySelectorAll(".tijdlijn-lijst li")];
  knoppen.hidden = false;
  knoppen.addEventListener("click", (e) => {
    const k = e.target.closest("button");
    if (!k) return;
    for (const b of knoppen.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b === k));
    for (const r of rijen) r.hidden = !!k.dataset.soort && r.dataset.soort !== k.dataset.soort;
  });
})();

// Knop Nachtmodus/Dagmodus onderaan elke pagina: toont de andere weergave dan de huidige. Zonder eigen keuze volgt de
// site het apparaat. Een keuze blijft in de browser staan (cabaretiers-weergave); een klein script in de
// <head> zet hem al voor het tekenen, zodat er niets flitst.
(() => {
  const knop = document.querySelector(".weergave");
  if (!knop) return;
  const SLEUTEL = "cabaretiers-weergave";
  const systeemDonker = matchMedia("(prefers-color-scheme: dark)");
  const isDonker = () => { const t = document.documentElement.dataset.theme; return t ? t === "dark" : systeemDonker.matches; };
  const toon = () => { knop.dataset.donker = String(isDonker()); };
  knop.hidden = false;
  toon();
  systeemDonker.addEventListener?.("change", toon);
  knop.addEventListener("click", () => {
    const donker = !isDonker();
    document.documentElement.dataset.theme = donker ? "dark" : "light";
    try { localStorage.setItem(SLEUTEL, donker ? "donker" : "licht"); } catch { /* privévenster */ }
    toon();
  });
})();

// Hamburgermenu in de kop (elk scherm): een paneel dat van rechts inschuift; sluiten met het kruisje, Escape,
// een klik op de vervaagde pagina ernaast of op een link. Zonder JavaScript staat het menu als veegbalk onder het logo.
(() => {
  const knop = document.querySelector(".menu-knop"), menu = document.getElementById("hoofdmenu");
  if (!knop || !menu) return;
  const sluit = menu.querySelector(".menu-sluit");
  let dicht;
  const zet = (open) => {
    clearTimeout(dicht);
    if (open) { menu.classList.add("zichtbaar"); void menu.offsetWidth; menu.classList.add("open"); }
    else if (menu.classList.contains("open")) { menu.classList.remove("open"); dicht = setTimeout(() => menu.classList.remove("zichtbaar"), 300); }
    knop.setAttribute("aria-expanded", String(open));
    document.documentElement.classList.toggle("menu-open", open);
    if (open) (menu.querySelector('[aria-current="page"]') || menu.querySelector("a"))?.focus({ preventScroll: true });
  };
  sluit?.addEventListener("click", () => { zet(false); knop.focus(); });
  knop.addEventListener("click", () => zet(!menu.classList.contains("open")));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.classList.contains("open")) { zet(false); knop.focus(); } });
  document.addEventListener("click", (e) => { if (menu.classList.contains("open") && !menu.contains(e.target) && !knop.contains(e.target)) zet(false); });
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) zet(false); });
  // Telefoon: het vergrootglas klapt een zoekbalk onder de kop uit (en sluit het menu).
  const zoekKnop = document.querySelector(".zoek-knop"), zoekVeld = document.getElementById("kop-q");
  const zoek = (open) => {
    document.documentElement.classList.toggle("zoek-open", open); zoekKnop?.setAttribute("aria-expanded", String(open));
    if (open) { zet(false); zoekVeld?.focus(); }
  };
  zoekKnop?.addEventListener("click", () => zoek(!document.documentElement.classList.contains("zoek-open")));
  knop.addEventListener("click", () => zoek(false), true);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && document.documentElement.classList.contains("zoek-open")) { zoek(false); zoekKnop?.focus(); } });
  matchMedia("(min-width: 961px)").addEventListener?.("change", (m) => { if (m.matches) zoek(false); });
})();

// Uitklapvakken (genre, afstand, maand) blijven binnen het scherm: na het openen schuift de lijst zo ver naar links
// als nodig, met 16 px marge aan beide kanten (verzoek van de eigenaar, november 2026: op de telefoon viel het
// genrevak rechts buiten beeld). Werkt voor elk `details.keuze`, ook als de CSS de lijst links of rechts uitlijnt.
(() => {
  const M = 16;
  const pas = (d) => {
    const l = d.querySelector(":scope > .keuze-lijst, :scope > .datum-vak");
    if (!l || getComputedStyle(l).position === "fixed") return;
    l.style.left = l.style.right = "";
    const vw = document.documentElement.clientWidth;
    l.style.maxWidth = `${vw - 2 * M}px`;
    const r = l.getBoundingClientRect();
    let schuif = 0;
    if (r.right > vw - M) schuif = vw - M - r.right;
    if (r.left + schuif < M) schuif = M - r.left;
    const links = l.offsetLeft; // vóór right: auto, anders springt een rechts uitgelijnde lijst eerst terug
    if (schuif) { l.style.right = "auto"; l.style.left = `${links + schuif}px`; }
  };
  document.addEventListener("toggle", (e) => { if (e.target.matches?.("details.keuze") && e.target.open) pas(e.target); }, true);
  addEventListener("resize", () => document.querySelectorAll("details.keuze[open]").forEach(pas));
})();

// Slepen om opzij te scrollen (verzoek van de eigenaar, november 2026): op de computer kan elke rij die opzij scrolt
// (affichewanden, letters, maanden, periodes, knopjes) ook met de muis worden versleept, naast de pijlknoppen en het
// scrollwiel. Pas na 5 px beweging is het slepen; dan telt de klik op een affiche of link niet. Alleen met de muis:
// op een touchscreen veeg je zoals altijd.
(() => {
  const scroller = (el) => {
    for (; el && el !== document.body; el = el.parentElement) {
      const o = getComputedStyle(el).overflowX;
      if ((o === "auto" || o === "scroll") && el.scrollWidth > el.clientWidth + 2) return el;
    }
    return null;
  };
  let rij = null, startX = 0, startScroll = 0, schaal = 1, sleept = false, snap = "";
  addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || e.target.closest("input, select, textarea, summary, details[open] .keuze-lijst, iframe")) return;
    rij = scroller(e.target);
    if (!rij) return;
    startX = e.clientX; startScroll = rij.scrollLeft; sleept = false;
    schaal = rij.getBoundingClientRect().width / rij.offsetWidth || 1; // onder de zoom van 90%
  });
  addEventListener("pointermove", (e) => {
    if (!rij) return;
    const dx = e.clientX - startX;
    if (!sleept) {
      if (Math.abs(dx) < 5) return;
      sleept = true;
      snap = rij.style.scrollSnapType;
      rij.style.scrollSnapType = "none";
      rij.style.scrollBehavior = "auto";
      rij.classList.add("slepen");
    }
    rij.scrollLeft = startScroll - dx / schaal;
  });
  const los = () => {
    if (!rij) return;
    if (sleept) {
      const r = rij;
      r.classList.remove("slepen");
      r.style.scrollBehavior = "";
      r.style.scrollSnapType = snap;
      // De klik die op het loslaten volgt, hoort bij het slepen en opent dus geen affiche.
      const stop = (e) => { e.preventDefault(); e.stopPropagation(); };
      addEventListener("click", stop, true);
      setTimeout(() => removeEventListener("click", stop, true), 50);
    }
    rij = null;
  };
  addEventListener("pointerup", los);
  addEventListener("pointercancel", los);
  // Geen slepen van plaatjes en links naar een ander venster tijdens het opzij schuiven.
  addEventListener("dragstart", (e) => { if (e.target instanceof Element && scroller(e.target) && matchMedia("(pointer: fine)").matches) e.preventDefault(); });
})();

// Podcasts (voorstel december 2026): de knop Luister verschijnt alleen met JavaScript. Pas bij een klik laadt de
// browser de aflevering, rechtstreeks van de podcast zelf; daarvoor gaat er niets naar de podcast. Na de klik staat er
// een gewone speler met pauze en spoelen.
(() => {
  for (const knop of document.querySelectorAll(".pod-speel")) {
    knop.hidden = false;
    knop.addEventListener("click", () => {
      const speler = document.createElement("audio");
      speler.className = "pod-speler";
      speler.controls = true;
      speler.preload = "none";
      speler.src = knop.dataset.audio;
      knop.replaceWith(speler);
      speler.play().catch(() => {});
      // Eén aflevering tegelijk.
      speler.addEventListener("play", () => { for (const a of document.querySelectorAll("audio.pod-speler")) if (a !== speler) a.pause(); });
    });
  }
})();

// Eerdere afleveringen van een podcast (voorstel december 2026; de nieuwste staat al bovenaan): de eerste tien staan in de pagina; "Toon meer" en zoeken
// laden de hele lijst uit /podcasts/<id>.js. Elke aflevering speelt pas na een klik, één tegelijk.
(() => {
  const PER = 10;
  const datum = (d) => new Date(d + "T12:00:00Z").toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const speelIcoon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" fill="currentColor"/></svg>';
  const rij = (x, id) => `<li class="pod-ep">${x.a ? `<button type="button" class="pod-ep-speel" data-audio="${esc(x.a)}" data-podcast="${esc(id)}" aria-label="Luister: ${esc(x.t)}">${speelIcoon}</button>` : '<span class="pod-ep-speel leeg" aria-hidden="true"></span>'}<span class="pod-ep-t"><span class="pod-ep-titel">${esc(x.t)}</span><span class="pod-ep-meta"><time datetime="${x.d}">${datum(x.d)}</time>${x.s >= 60 ? ` · ${Math.round(x.s / 60)} min` : ""}</span></span></li>`;
  document.addEventListener("click", (e) => {
    const knop = e.target.closest(".pod-ep-speel[data-audio]");
    if (!knop) return;
    const speler = document.createElement("audio");
    speler.className = "pod-speler";
    speler.controls = true;
    speler.preload = "none";
    speler.src = knop.dataset.audio;
    const li = knop.closest(".pod-ep");
    li.classList.add("speelt");
    li.append(speler);
    knop.disabled = true;
    speler.play().catch(() => {});
    speler.addEventListener("play", () => { for (const a of document.querySelectorAll("audio.pod-speler")) if (a !== speler) a.pause(); });
  });
  for (const blok of document.querySelectorAll(".pod-archief")) {
    for (const k of blok.querySelectorAll(".pod-ep-speel[hidden]")) k.hidden = false;
    const lijst = blok.querySelector(".pod-eps"), meerP = blok.querySelector(".pod-meer-p"), meer = blok.querySelector(".pod-meer");
    const zoekLabel = blok.querySelector(".pod-zoek"), zoek = zoekLabel?.querySelector("input"), geen = blok.querySelector(".pod-geen");
    const id = blok.dataset.podcast;
    let alles = null, laden = null, getoond = lijst.children.length, gevonden = null;
    const haal = () => (laden ??= fetch(blok.dataset.archief).then((r) => r.json()).then((x) => (alles = x.slice(1))));
    const teken = () => {
      const bron = gevonden || alles;
      // Afleveringen die al spelen blijven staan zolang de lijst niet verandert.
      lijst.innerHTML = bron.slice(0, getoond).map((x) => rij(x, id)).join("");
      const rest = bron.length - getoond;
      if (meerP) {
        meerP.hidden = rest <= 0;
        if (rest > 0) meer.textContent = `Toon meer afleveringen (${Math.min(PER, rest)} van ${rest})`;
      }
      if (geen) geen.hidden = bron.length > 0;
    };
    if (meerP) {
      meerP.hidden = false;
      meer.addEventListener("click", async () => {
        meer.disabled = true;
        try { await haal(); getoond += PER; teken(); } catch { meer.disabled = false; return; }
        meer.disabled = false;
      });
    }
    if (zoek) {
      zoekLabel.hidden = false;
      let wacht;
      zoek.addEventListener("input", () => {
        clearTimeout(wacht);
        wacht = setTimeout(async () => {
          try { await haal(); } catch { return; }
          gevonden = zoek.value.trim() ? zoekIn(alles, (x) => x.t, zoek.value).lijst : null;
          getoond = PER;
          teken();
        }, 150);
      });
    }
  }
})();
