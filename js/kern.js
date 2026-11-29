/* Kern: Bewegungsmodus, CSS-Variablen aus der Config, Hilfen, Sprache, Projektdaten, Aufsteigen der Bilder.
   Klassische Skripte ohne Module – die Seite läuft auch per Doppelklick (file://). */
(function () {
  'use strict';
  var C = window.ARCH_CONFIG;
  var G = window.G = { C: C };
  // Ohne Werkzeug-Tafel (Export „fuer-github“) gelten die festen Standards aus config.js → export (Pfad → Wert)
  if (!(C.werkzeuge && C.werkzeuge.an) && C.export) {
    Object.keys(C.export).forEach(function (pfad) {
      var teile = pfad.split('.'), o = C;
      for (var i = 0; i < teile.length - 1; i++) o = o[teile[i]] = o[teile[i]] || {};
      o[teile[teile.length - 1]] = C.export[pfad];
    });
  }

  /* ---------------- Bewegungsmodus ---------------- */
  var mqReduziert = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function modusBestimmen() {
    if (!C.animationen) return 'aus';
    if (C.reduzierteBewegungBeachten && mqReduziert && mqReduziert.matches) return 'reduziert';
    return 'voll';
  }
  /** Dauer einer Blende: voll, kurz (reduziert) oder 0. */
  G.blende = function (ms) { return G.modus === 'aus' ? 0 : G.modus === 'reduziert' ? C.reduziertDauer : ms; };
  /** Dauer einer Bewegung (gleiten, wachsen): nur im vollen Modus. */
  G.bewegung = function (ms) { return G.modus === 'voll' ? ms : 0; };

  G.klemmen = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ---------------- Bewegung / Easing (config.js → bewegung; feste Regel in CLAUDE.md) ----------------
     Nie linear. G.kurve.rein = Erscheinen, .raus = Verschwinden, .wandel = Bewegen/Wachsen, .zusammen = Zusammenziehen.
     Die alten Namen (C.kurve, C.kurveRein, C.kurveRaus, C.kurveFlug) zeigen auf dieselben Kurven. */
  var BW = C.bewegung = C.bewegung || {};
  BW.rein = BW.rein || 'cubic-bezier(0.22, 1, 0.36, 1)';
  BW.raus = BW.raus || 'cubic-bezier(0.64, 0, 0.78, 0)';
  BW.wandel = BW.wandel || 'cubic-bezier(0.65, 0, 0.35, 1)';
  BW.zusammen = BW.zusammen || BW.wandel;
  G.kurve = { rein: BW.rein, raus: BW.raus, wandel: BW.wandel, zusammen: BW.zusammen, zoom: BW.zoom || BW.raus };
  C.kurve = BW.wandel; C.kurveRein = BW.rein; C.kurveRaus = BW.raus; C.kurveFlug = BW.wandel;
  /** Kurve als Funktion u → Fortschritt (für Bewegungen, die Bild für Bild gerechnet werden). name = rein|raus|wandel|zusammen
      oder ein cubic-bezier(…)-Text. */
  var kurvenCache = {};
  G.kurveFn = function (name) {
    var css = G.kurve[name] || name;
    if (kurvenCache[css]) return kurvenCache[css];
    var m = /cubic-bezier\(([^)]+)\)/.exec(css), p = m ? m[1].split(',').map(Number) : [0.65, 0, 0.35, 1];
    var x1 = p[0], y1 = p[1], x2 = p[2], y2 = p[3];
    function b(t, a1, a2) { return 3 * a1 * t * (1 - t) * (1 - t) + 3 * a2 * t * t * (1 - t) + t * t * t; }
    function db(t, a1, a2) { return 3 * a1 * (1 - t) * (1 - t) + 6 * (a2 - a1) * t * (1 - t) + 3 * (1 - a2) * t * t; }
    var f = function (u) {
      if (u <= 0) return 0;
      if (u >= 1) return 1;
      var t = u;
      for (var i = 0; i < 8; i++) {                       // Newton, danach Halbieren als Sicherung
        var d = db(t, x1, x2), x = b(t, x1, x2) - u;
        if (Math.abs(x) < 1e-6) break;
        if (Math.abs(d) < 1e-6) break;
        t -= x / d;
      }
      if (!(t >= 0 && t <= 1) || Math.abs(b(t, x1, x2) - u) > 1e-4) {
        var lo = 0, hi = 1; t = u;
        for (var j = 0; j < 30; j++) { if (b(t, x1, x2) < u) lo = t; else hi = t; t = (lo + hi) / 2; }
      }
      return b(t, y1, y2);
    };
    kurvenCache[css] = f;
    return f;
  };
  /** Dauer des Verschwindens zu einer Erscheinen-Dauer (etwas kürzer). */
  G.aus = function (ms) { return Math.round(ms * (BW.rausAnteil || 0.75)); };
  /** Dauer passend zur Strecke (px): kurze Wege kurz, lange etwas länger, nie träge. */
  G.strecke = function (ms, weg) {
    var S = BW.strecke || {}, f = Math.sqrt(Math.max(0, weg || 0) / (S.bezug || 600));
    return Math.round(ms * G.klemmen(f, S.min || 0.75, S.max || 1.3));
  };
  /** Versatz für das i-te von mehreren Elementen (Stagger). */
  G.versatz = function (i, ms) { return i * (ms != null ? ms : (BW.versatz || 40)); };
  /** Ladefortschritt: die Anzeige gleitet dem Ziel (echter Stand, ggf. durch die Mindestdauer begrenzt) gedämpft
      hinterher – nie rückwärts, nie über das Ziel hinaus; ein kleiner Mindestschritt sorgt dafür, dass sie ankommt. */
  /** Ladefortschritt aus echtem Stand e (0…1) und Mindestdauer (zeit = verstrichen / Mindestdauer): der echte Stand
      wird gedämpft geglättet (st._glatt[k]), die Mindestdauer läuft über eine weiche Kurve (wandel) und kommt genau zur
      Mindestdauer an; angezeigt wird das kleinere – nie voraus, nie rückwärts, nie stur linear, ohne Nachlauf. */
  G.fortschritt = function (anzeige, st, e, zeit, dt, k) {
    k = '_glatt' + (k || '');
    st[k] = G.folgen(st[k] || 0, e, dt);
    return Math.max(anzeige, Math.min(st[k], G.kurveFn('wandel')(G.klemmen(zeit, 0, 1))));
  };
  G.folgen = function (anzeige, ziel, dt) {
    if (!(ziel > anzeige)) return anzeige;
    var tau = BW.folgen || 140, n = anzeige + (ziel - anzeige) * (1 - Math.exp(-dt / tau));
    n = Math.max(n, anzeige + dt / (tau * 60));
    if (n > ziel || ziel - n < 0.0015) n = ziel;
    return n;
  };

  /* ---------------- Werkzeug-Einstellungen (unten links) ----------------
     Was dort gewählt wird (Abstand, Bildspalten am Handy, Zeiten des Ladebildschirms …), steht hier und bleibt in
     localStorage („arch-wahl“). Sind die Werkzeuge in config.js ausgeschaltet, gelten nur die Werte aus config.js. */
  G.werkzeugeAn = function () { return !!(C.werkzeuge && C.werkzeuge.an); };
  G.wahl = (function () {
    var stand = {}, hoerer = {};
    if (G.werkzeugeAn()) {
      try { stand = JSON.parse(localStorage.getItem('arch-wahl') || '{}') || {}; } catch (e) { stand = {}; }
    }
    var L = C.ladeschirm || {};
    function SF(k) { var x = (C.schriften || {})[k] || {}; return { familie: ['sans', 'serif', 'taipei', 'genyo', 'genwan'].indexOf(x.familie) >= 0 ? x.familie : 'sans', gewicht: [300, 400, 500].indexOf(Number(x.gewicht)) >= 0 ? Number(x.gewicht) : 400 }; }
    var STANDARD = {
      abstand: C.galerie.abstand,
      weich: !(C.scrollen && C.scrollen.weich === false),
      spaltenHandy: C.galerie.spaltenHandy || 2,
      variante: [1, 2, 3, '3a', 4, 5].indexOf(L.variante) >= 0 ? L.variante : 5, fuellung: L.fuellung, einblenden: L.einblenden, zahlWeg: L.zahlWeg,
      pause: L.pause, ausblenden: L.ausblenden, luecke: L.luecke, wort: L.wort,
      logoSpalten: L.logoSpalten, logoEin: L.logoEin, logoEinGroesse: L.logoEinGroesse, logoAus: L.logoAus,
      logoAusGroesse: L.logoAusGroesse, abdunkeln: L.abdunkeln, abdunkelnSchluss: L.abdunkelnSchluss,
      zahl3: !!L.zahl3, zahlGroesse3: L.zahlGroesse3, bloecke: (L.bloecke || [64, 32, 16, 8, 4]).slice(),
      balkenZahlAus: L.balkenZahlAus, balkenZurueck: L.balkenZurueck, balkenZeichenEin: L.balkenZeichenEin, balkenZahlGroesse: L.balkenZahlGroesse,
      schrift5: L.schrift5 || 'wirbeln', richtung5: L.richtung5 || 'zoom', wirbelArt5: L.wirbelArt5 || 'naechster', schnitt5: L.schnitt5 || 'bold',
      ebenenHandy5: L.ebenenHandy5, auftauchen5: L.auftauchen5, wirbelDauer5: L.wirbelDauer5, fensterAus5: L.fensterAus5, fenster5: L.fenster5,
      breite5: L.breite5, rand5: L.rand5, randMin5: L.randMin5, punkt5: L.punkt5, wirbelTakt: L.wirbelTakt, schriftZeit5: L.schriftZeit5,
      wachsen5: L.wachsen5, zahlGroesse5: L.zahlGroesse5, zahlAus5: L.zahlAus5, zusammen5: L.zusammen5, zeichenEin5: L.zeichenEin5,
      halten5: L.halten5, zoom5: L.zoom5,
      navigation: (C.leiste.art === 'leiste') ? 'leiste' : 'quadrat',
      nav: C.leiste.nav === 'alt' ? 'alt' : 'neu',                       // Auftrag v4: Galerie als Zuhause ('neu') oder 4 Reiter
      knopfForm: C.leiste.form === 'kreis' ? 'kreis' : 'quadrat',          // Korrektur v4: Standard Quadrat
      kreisAbstand: (C.leiste.kreis || {}).abstand != null ? C.leiste.kreis.abstand : 2,
      kreisSchatten: (C.leiste.kreis || {}).schatten != null ? C.leiste.kreis.schatten : 0.22,
      uebergang: C.werke.uebergang === 'umsortieren' ? 'umsortieren' : 'einblenden',
      ueberZeile: (C.seiten.ueber || {}).zeile || 1.9, ueberZeichen: (C.seiten.ueber || {}).zeichen != null ? C.seiten.ueber.zeichen : 0.04,
      ueberEinleitung: (C.seiten.ueber || {}).einleitung || 1.12,
      pille: (C.leiste.pille && C.leiste.pille.art === 'deckend') ? 'deckend' : 'glas',
      glasUnschaerfe: C.leiste.pille ? C.leiste.pille.unschaerfe : 18, glasDeckkraft: C.leiste.pille ? C.leiste.pille.deckkraft : 0.4,
      fMenue: SF('menue').familie, fMenueW: SF('menue').gewicht, fName: SF('name').familie, fNameW: SF('name').gewicht,
      fText: SF('text').familie, fTextW: SF('text').gewicht,
      palette: (C.palette && C.palette.standard === 'bisher') ? 'bisher' : 'fontshare',
      farbeFontshareDunkel: '', farbeFontshareHell: '', farbeBisherDunkel: '', farbeBisherHell: '',   // '' = Wert aus config.js
      menueZeichen: C.leiste.zeichenZahl === 2 ? 2 : 1, ladeQuadrat: C.bild.ladeQuadrat || 1,
      projektnamen: C.werke.titel !== false, abstandOhneTitel: C.werke.abstandOhneTitel || 3,
      blockabstandHandy: C.werke.blockabstandHandy, blockabstandPc: C.werke.blockabstandPc,
      aktivArt: (C.leiste.aktiv && C.leiste.aktiv.art === 'umriss') ? 'umriss' : 'rahmen',
      rahmenEin: C.leiste.aktiv ? C.leiste.aktiv.einrueckung : 6, rahmenLinie: C.leiste.aktiv ? C.leiste.aktiv.linie : 2
    };
    // Versionsnummer der Standards (Runde 29.11.2026): gespeichert wird mit „arch-standard“ ein Fingerabdruck aller
    // Standards (config.js: Werte der Werkzeuge, Ton, Sprache, werkzeuge.stand). Ändern sie sich, gelten die alten
    // Werte der Werkzeug-Tafel nicht mehr – sie werden verworfen (auch Ton und Sprache), es gilt wieder config.js.
    if (G.werkzeugeAn()) {
      try {
        var D0 = C.dunkel || {}, roh = JSON.stringify([STANDARD, D0.start, D0.standard, C.sprache, C.werkzeuge.stand || 0]);
        var fp = 5381;
        for (var fi = 0; fi < roh.length; fi++) fp = ((fp * 33) ^ roh.charCodeAt(fi)) >>> 0;
        fp = (C.werkzeuge.stand || 0) + '-' + fp.toString(36);
        if (localStorage.getItem('arch-standard') !== fp) {
          ['arch-wahl', 'arch-ton', 'arch-ton-i', 'arch-sprache'].forEach(function (k) { localStorage.removeItem(k); });
          localStorage.setItem('arch-standard', fp);
          stand = {};
        }
        G.standardVersion = fp;
      } catch (e) {}
    }
    // Versteckter Wechsel (config.js → ladeschirm.geheim5): die Variante für GENAU diesen automatischen Neustart steht in
    // sessionStorage – sofort gelesen und gelöscht (selbst neu laden = wieder der Standard). Nie in localStorage.
    var einmal = null;
    try {
      var e1 = sessionStorage.getItem('arch-neustart5');
      if (e1 != null) {
        sessionStorage.removeItem('arch-neustart5');
        var V = (L.geheim5 && L.geheim5.varianten) || [];
        if (V[Number(e1)]) { einmal = {}; for (var ek in V[Number(e1)]) einmal[ek] = V[Number(e1)][ek]; }
      }
    } catch (e) { einmal = null; }
    function get(k) { return einmal && einmal[k] != null ? einmal[k] : stand[k] != null ? stand[k] : STANDARD[k]; }
    return {
      get: get,
      /** Wert setzen, merken und alle Hörer benachrichtigen. */
      set: function (k, v) {
        if (einmal) delete einmal[k];                  // eine Wahl unten links gilt sofort wieder
        if (get(k) === v) return;
        stand[k] = v;
        if (G.werkzeugeAn()) { try { localStorage.setItem('arch-wahl', JSON.stringify(stand)); } catch (e) {} }
        (hoerer[k] || []).concat(hoerer['*'] || []).forEach(function (fn) { fn(v, k); });
      },
      bei: function (k, fn) { (hoerer[k] || (hoerer[k] = [])).push(fn); },
      standard: function (k) { return STANDARD[k]; }
    };
  })();

  /* ---------------- Maße: Raster, Rand, Menüquadrat (bzw. alte Leiste rechts) ----------------
     Ein Wert für Bildabstand, Seitenrand und Abstand zwischen den Projektblöcken (Werkzeug „Abstand“).
     Menüquadrat (Standard, PC und Handy): das Raster geht über die volle Breite; unten rechts ein eigenes Quadrat (選),
     sichtbar gleich weit vom rechten und vom unteren Fensterrand. Es wächst zum Menü nach oben (js/leiste.js) und ist der
     Ladebalken von Ladebildschirm 4. Alte Leiste (Werkzeug „Navigation“, nur PC): rechts senkrecht über die volle Höhe,
     dazwischen eine deutlich größere Lücke. */
  G.istHandy = function () { return (document.documentElement.clientWidth || window.innerWidth) <= C.handy.breite; };
  /** Menüquadrat statt der alten Leiste? (am Handy immer) */
  G.istQuadrat = function () { return G.istHandy() || G.navNeu() || G.wahl.get('navigation') !== 'leiste'; };
  /** Auftrag v4: Navigation „neu“ (die Galerie ist das Zuhause; config.js → leiste.nav, Werkzeug „Navigation“). */
  G.navNeu = function () { return G.wahl.get('nav') !== 'alt'; };
  /** Form des Knopfs samt Leiste: Kreis/Pille oder Quadrat/Rechteck (Werkzeug „Form“, config.js → leiste.form). */
  G.istKreis = function () { return G.wahl.get('knopfForm') === 'kreis'; };
  /** Knopf mit Symbolen und Glas-Leiste (Navigation neu immer, beide Formen; alt nur als Kreis – das alte Quadrat mit 選
      und dem Balken gibt es nur noch mit Navigation alt). */
  G.mitPille = function () { return G.navNeu() || G.istKreis(); };
  G.mass = function () {
    var L = C.leiste, W = document.documentElement.clientWidth || window.innerWidth, H = window.innerHeight;
    var handy = W <= C.handy.breite, quadrat = handy || G.navNeu() || G.wahl.get('navigation') !== 'leiste';
    var ab = Number(G.wahl.get('abstand')) || 20;
    if (handy) ab = Math.max(4, Math.round(ab * L.handyAbstand));
    var teil = H / 4;                                                       // Höhe eines Viertels der Leiste (PC)
    var z = Math.round(G.klemmen(teil * L.zeichen, L.min, L.max));
    var luecke = Math.round(Math.max(ab * L.luecke, z * L.lueckeZeichen));
    // alte Leiste (Nachtrag 3): das Zeichen steht exakt mittig in seinem Streifen – Raster → Zeichen = Zeichen → Fensterrand.
    // Menüquadrat: das Raster geht über die volle Breite (rechts derselbe Rand wie links)
    var rechts = quadrat ? ab : luecke + z + luecke;                       // vom rechten Fensterrand bis zum Raster
    return {
      W: W, H: H, handy: handy, quadrat: quadrat, abstand: ab, rand: ab, zeichen: z, luecke: luecke, rechts: rechts, teil: teil,
      zeichenEn: Math.round(Math.min(z * L.enGroesse, teil * 0.78 / 4.3)),   // „Projects“ ≈ 4,3 em – passt in sein Viertel
      innen: W - ab - rechts,                                               // Breite des Rasters
      q: G.quadratMass(W, window.visualViewport ? Math.min(H, window.visualViewport.height) : H, handy)
    };
  };
  /** Maße des Menüquadrats und des aufgeklappten Menüs (config.js → leiste.menue). H = sichtbare Fensterhöhe. */
  G.quadratMass = function (W, H, handy) {
    var M = C.leiste.menue;
    var k = handy ? M.knopf : Math.round(G.klemmen(Math.min(W, H) * M.knopfAnteil, M.knopfMin, M.knopfMax));
    k = Math.max(48, k);                                                    // Tippfläche mindestens 48 × 48
    var rand = Math.round(G.klemmen(k * M.randAnteil, M.randMin, M.randMax));
    // Kreis: schwebt bewusst – Abstand zum Fensterrand × kreisAbstand (Werkzeug „Form“, live); Quadrat wie bisher
    if (G.istKreis && G.istKreis() && G.mitPille()) { var fa = Number(G.wahl.get('kreisAbstand')); rand = Math.round(rand * (fa > 0 ? fa : 1)); }
    // Feinschliff Teil 4: am PC fester Abstand zum rechten und unteren Rand (config.js → leiste.menue.randPc), beide Formen
    if (!handy && M.randPc > 0) rand = M.randPc;
    // aufgeklappt: vier Bereiche über dem Quadrat – zwei Zeichen übereinander, oder (Modus 中, „1 Zeichen“) je ein Feld
    // wie das Quadrat selbst: so groß wie der Knopf, das Zeichen so groß wie 選, mittig – wie ein Stempel
    var eins = G.sprache === 'zh' && Number(G.wahl.get('menueZeichen')) !== 2;   // (= G.einZeichen; hier, weil früher gebraucht)
    var z = eins ? Math.round(k * M.zeichenKnopf) : Math.round(k * M.zeichenAnteil), zeile = eins ? k : Math.round(z * M.zeileAnteil);
    var anteil = zeile / z;
    var platz = H - 2 * rand - k;                                           // so viel Höhe hat der Balken über dem Quadrat
    var nz = G.navNeu && G.navNeu() ? 3 : 4;                               // (neu: 作品 · 關於 · 聯絡 – ohne 圖集)
    if (nz * zeile > platz) {                                               // niedriges Fenster: Zeichen kleiner
      zeile = Math.max(44, Math.floor(platz / nz));
      if (nz * zeile > platz) zeile = Math.max(24, Math.floor(platz / nz)); // (nur bei winzigen Fenstern unter 44 px)
      z = Math.max(10, Math.floor(zeile / anteil));
    }
    return {
      knopf: k, rand: rand, zeile: zeile, zeichen: z,
      zeichenEn: Math.max(9, Math.round(Math.min(z * M.enGroesse, (zeile - 10) / 4.6, k * 0.42))),   // „Projects“ ≈ 4,3 em, gedreht
      zeichenKnopf: Math.round(k * M.zeichenKnopf)
    };
  };
  /** Wie weit der sichtbare Fensterrand unten über dem Rand des Layouts liegt (iPhone: Safari-Leiste über der Seite). */
  function sichtUnten() {
    var v = window.visualViewport;
    if (!v) return 0;
    var d = window.innerHeight - (v.height + v.offsetTop);
    return d > 0.5 && v.scale <= 1.01 ? Math.round(d) : 0;
  }
  function massVariablen() {
    var r = document.documentElement.style, m = G.mass();
    document.documentElement.classList.toggle('nav-quadrat', m.quadrat);
    document.documentElement.classList.toggle('nav-leiste', !m.quadrat);
    r.setProperty('--abstand', m.abstand + 'px');
    r.setProperty('--rand', m.rand + 'px');
    r.setProperty('--rechts', m.rechts + 'px');
    r.setProperty('--l-zeichen', m.zeichen + 'px');
    r.setProperty('--l-zeichen-en', m.zeichenEn + 'px');
    r.setProperty('--l-luecke', m.luecke + 'px');
    r.setProperty('--l-breite', m.rechts + 'px');
    r.setProperty('--l-strich', Math.max(1.5, Math.round(m.zeichen * C.leiste.strich * 10) / 10) + 'px');
    var q = m.q;
    r.setProperty('--q-knopf', q.knopf + 'px');
    r.setProperty('--q-rand', q.rand + 'px');
    r.setProperty('--q-sicht', sichtUnten() + 'px');
    r.setProperty('--q-zeile', q.zeile + 'px');
    r.setProperty('--q-n', G.navNeu() ? '3' : '4');
    r.setProperty('--q-zeichen', q.zeichen + 'px');
    r.setProperty('--q-zeichen-en', q.zeichenEn + 'px');
    r.setProperty('--q-zeichen-knopf', q.zeichenKnopf + 'px');
    r.setProperty('--q-strich', Math.max(1.2, Math.round(q.zeichen * C.leiste.strich * 10) / 10) + 'px');
    // Kreis und Pille (Auftrag v4): Symbole, Strich, Ring der Pille um den Kreis, Einträge
    var K = C.leiste.kreis || {}, P = C.leiste.pille || {};
    r.setProperty('--k-sym', Math.round(q.knopf * (K.symbol || 0.4)) + 'px');
    r.setProperty('--k-strich', Math.max(1.5, Math.round(q.knopf * (K.strich || 0.034) * 10) / 10) + 'px');
    r.setProperty('--k-ring', Math.round(q.knopf * (K.ring != null ? K.ring : 0.08)) + 'px');
    r.setProperty('--p-schrift', Math.round(G.klemmen(q.knopf * (P.schrift || 0.3), P.schriftMin || 17, P.schriftMax || 24)) + 'px');
    r.setProperty('--p-zeile', Math.round(Math.max(44, q.knopf * (P.zeile || 0.84))) + 'px');
    var cl = document.documentElement.classList;
    cl.toggle('nav-neu', G.navNeu()); cl.toggle('nav-alt', !G.navNeu());
    cl.toggle('knopf-kreis', G.istKreis()); cl.toggle('knopf-quadrat', !G.istKreis()); cl.toggle('mit-pille', G.mitPille());
    var ks = Number(G.wahl.get('kreisSchatten'));
    r.setProperty('--k-schatten', String(ks >= 0 && ks <= 1 ? ks : 0.22));
    r.setProperty('--n-schrift', Math.round(G.klemmen(q.knopf * (P.nameSchrift || 0.46), P.nameMin || 13, P.nameMax || 34)) + 'px');
    cl.toggle('pille-glas', G.wahl.get('pille') !== 'deckend'); cl.toggle('pille-deckend', G.wahl.get('pille') === 'deckend');
    r.setProperty('--glas-blur', (Number(G.wahl.get('glasUnschaerfe')) >= 0 ? Number(G.wahl.get('glasUnschaerfe')) : 18) + 'px');
    var ga = Number(G.wahl.get('glasDeckkraft'));
    r.setProperty('--glas-a', String(ga >= 0 && ga <= 1 ? ga : 0.4));
    r.setProperty('--glas-innen-a', String(P.innen != null ? P.innen : 0.42));
  }
  G.massVariablen = massVariablen;
  /* Chinesische Schriften je Bereich (Auftrag v4, config.js → schriften, Werkzeug „Schrift“): Noto Sans TC / Noto Serif TC
     (Teilmengen „Studio Sans TC“ / „Studio Serif TC“ mit eigenem Latein) oder Taipei Sans TC („Studio TC“, nur Bold –
     davor Heros für Latein). CSS: --f-menue / --f-name / --f-text und je -w das Gewicht. */
  var STAPEL = {
    sans: '"Studio Sans TC", "Heros", "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif',
    serif: '"Studio Serif TC", "Songti TC", "Noto Serif TC", "PMingLiU", serif',
    taipei: '"Heros", "Studio TC", "PingFang TC", "Microsoft JhengHei", sans-serif',
    // Nachtrag A: 源樣明體 GenYoMin / 源雲明體 GenWanMin (TW-Fassung, SIL OFL 1.1) – Teilmengen mit eigenem Latein
    genyo: '"Studio GenYo TC", "Studio Serif TC", "Songti TC", "PMingLiU", serif',
    genwan: '"Studio GenWan TC", "Studio Serif TC", "Songti TC", "PMingLiU", serif'
  };
  var NAMEN = { sans: 'Studio Sans TC', serif: 'Studio Serif TC', taipei: 'Studio TC', genyo: 'Studio GenYo TC', genwan: 'Studio GenWan TC' };
  G.schrift = function (bereich) {
    var g = { menue: 'fMenue', name: 'fName', text: 'fText' }[bereich] || 'fText';
    var fam = STAPEL[G.wahl.get(g)] ? G.wahl.get(g) : 'sans', w = Number(G.wahl.get(g + 'W')) || 400;
    return { familie: fam, stapel: STAPEL[fam], gewicht: fam === 'taipei' ? 700 : w,
      name: NAMEN[fam] };
  };
  function schriftVariablen() {
    var r = document.documentElement.style;
    ['menue', 'name', 'text'].forEach(function (b) { var f = G.schrift(b); r.setProperty('--f-' + b, f.stapel); r.setProperty('--f-' + b + '-w', String(f.gewicht)); });
  }
  schriftVariablen();
  ['fMenue', 'fMenueW', 'fName', 'fNameW', 'fText', 'fTextW'].forEach(function (k) {
    G.wahl.bei(k, function () {
      schriftVariablen();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { window.dispatchEvent(new Event('resize')); });
    });
  });
  function cssVariablen() {
    var r = document.documentElement.style;
    var ms = function (v) { return Math.max(0, Math.round(v)) + 'ms'; };
    r.setProperty('--kurve', C.kurve);
    r.setProperty('--kurve-rein', C.kurveRein);
    r.setProperty('--kurve-raus', C.kurveRaus);
    r.setProperty('--kurve-zusammen', G.kurve.zusammen);
    r.setProperty('--t-fuellung', ms(G.blende(C.leiste.fuellung)));
    r.setProperty('--t-menue', ms(G.blende(C.leiste.menue.dauer)));
    r.setProperty('--t-menue-aus', ms(G.aus(G.blende(C.leiste.menue.dauer))));
    r.setProperty('--t-sym', ms(G.blende((C.leiste.kreis || {}).dauer || 250)));
    r.setProperty('--t-pille', ms(G.blende((C.leiste.pille || {}).dauer || 300)));
    r.setProperty('--t-pille-aus', ms(G.aus(G.blende((C.leiste.pille || {}).dauer || 300))));
    // Feinschliff 2, Teil 1: Leiste in zwei Phasen – 1 rundum wachsen, 2 ausfahren; zu umgekehrt (× rausAnteil)
    var PL = C.leiste.pille || {};
    r.setProperty('--t-p1', ms(G.blende(PL.wachsen || 150)));
    r.setProperty('--t-p2', ms(G.blende(PL.ausfahren || 350)));
    r.setProperty('--t-p1-aus', ms(G.aus(G.blende(PL.wachsen || 150))));
    r.setProperty('--t-p2-aus', ms(G.aus(G.blende(PL.ausfahren || 350))));
    r.setProperty('--t-gleiten', ms(G.blende((C.leiste.pille || {}).gleiten || 250)));
    r.setProperty('--t-scharf', ms(G.blende(C.bild.scharf || 300)));
    r.setProperty('--b-unschaerfe', (C.bild.unschaerfe || 18) + 'px');
    r.setProperty('--b-lade', String((G.wahl && Number(G.wahl.get('ladeQuadrat'))) || C.bild.ladeQuadrat || 1));
    r.setProperty('--t-rahmen', ms(G.bewegung(C.leiste.aktiv ? C.leiste.aktiv.dauer : 300) || G.blende(C.leiste.aktiv ? C.leiste.aktiv.dauer : 300)));
    r.setProperty('--t-seite', ms(G.blende(C.seiten.ueberblendung)));
    var cl = document.documentElement.classList;
    cl.toggle('bewegung-voll', G.modus === 'voll');
    cl.toggle('bewegung-reduziert', G.modus === 'reduziert');
    cl.toggle('bewegung-aus', G.modus === 'aus');
  }
  G.modus = modusBestimmen();
  cssVariablen();
  massVariablen();
  window.addEventListener('resize', massVariablen);     // (vor allen anderen Größen-Hörern registriert)
  if (window.visualViewport) window.visualViewport.addEventListener('resize', massVariablen);   // iPhone: Safari-Leiste ein/aus
  G.wahl.bei('abstand', massVariablen);
  G.wahl.bei('ladeQuadrat', function (v) { document.documentElement.style.setProperty('--b-lade', String(Number(v) || 1)); });
  G.wahl.bei('menueZeichen', function () { massVariablen(); if (G.leiste && G.leiste.sprachen) G.leiste.sprachen(); });
  // Navigation Menüquadrat ↔ alte Leiste: alles misst sich neu (die Galerie hört auf „resize“)
  G.wahl.bei('navigation', function () { massVariablen(); window.dispatchEvent(new Event('resize')); });
  ['nav', 'knopfForm', 'pille', 'glasUnschaerfe', 'glasDeckkraft', 'kreisAbstand', 'kreisSchatten'].forEach(function (k) {
    G.wahl.bei(k, function () { massVariablen(); if (k === 'nav' || k === 'knopfForm' || k === 'kreisAbstand') window.dispatchEvent(new Event('resize')); });
  });
  if (mqReduziert) {
    var neu = function () { G.modus = modusBestimmen(); cssVariablen(); };
    if (mqReduziert.addEventListener) mqReduziert.addEventListener('change', neu);
    else if (mqReduziert.addListener) mqReduziert.addListener(neu);
  }

  /* ---------------- Hell / dunkel ----------------
     <html data-ton="hell|dunkel">. Der dunkle Grundton kommt aus config.js (dunkel.toene); daraus werden Platzhalter
     und Glas abgeleitet und als CSS-Variablen gesetzt. Gemerkt in localStorage („arch-ton“: 'hell' oder '1'…'3'). */
  G.ton = (function () {
    var D = C.dunkel || { toene: [] }, root = document.documentElement;
    var stand = { dunkel: false, i: D.standard || 0 };
    function rgb(hex) {
      var h = String(hex).replace('#', '');
      if (h.length === 3) h = h.replace(/(.)/g, '$1$1');
      return [0, 2, 4].map(function (k) { return parseInt(h.substr(k, 2), 16) || 0; });
    }
    function heller(c, d) { return c.map(function (v) { return Math.min(255, Math.round(v + (255 - v) * d)); }); }
    function hex(c) { return '#' + c.map(function (v) { return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
    function ton(i) { return D.toene[i] || D.toene[0]; }
    /** Die zwei Farben der aktiven Palette (config.js → palette, Werkzeug „Palette“): { name, dunkel, hell } als #rrggbb. */
    function palette() {
      var P = C.palette || {}, name = G.wahl.get('palette') === 'bisher' ? 'bisher' : 'fontshare', q = P[name] || {};
      var gross = name === 'bisher' ? 'Bisher' : 'Fontshare';
      var dunkel = G.wahl.get('farbe' + gross + 'Dunkel') || q.dunkel || (D.toene.length ? ton(stand.i).grund : '#2b2a28');
      var hell = G.wahl.get('farbe' + gross + 'Hell') || q.hell || '#ffffff';
      return { name: name, dunkel: hex(rgb(dunkel)), hell: hex(rgb(hell)) };
    }
    /** Immer nur zwei Farben: dunkel = Grund dunkel, alles andere (Schrift, Unterzeilen, Menüknopf, Kacheln …) hell;
        hell umgekehrt. Alle Farbvariablen des CSS kommen von hier. */
    function anwenden() {
      var s = root.style, P = palette();
      root.setAttribute('data-ton', stand.dunkel ? 'dunkel' : 'hell');
      root.setAttribute('data-palette', P.name);
      var grund = stand.dunkel ? P.dunkel : P.hell, tinte = stand.dunkel ? P.hell : P.dunkel;
      var g = rgb(grund), t = rgb(tinte);
      var v = {
        '--grund': grund, '--grund-rgb': g.join(', '), '--ph': grund, '--flaeche': grund, '--flaeche-rgb': g.join(', '),
        '--text': tinte, '--text-rgb': t.join(', '), '--leise': tinte, '--neg-grund': tinte, '--neg-text': grund,
        '--x-hover': tinte, '--linie': 'rgba(' + t.join(', ') + ', .14)', '--feld-hover': 'rgba(' + t.join(', ') + ', .05)',
        '--q-grund': tinte, '--q-tinte': grund, '--q-tinte-rgb': g.join(', '), '--anthrazit': P.dunkel, '--hell': P.hell,
        '--ls-farbe': tinte,
        // Glas (Auftrag v4, Vorlage gauge): getönt in der Farbe des Knopfs; Kanten je nach hellem/dunklem Glas
        '--glas-rgb': t.join(', '),
        // Kante (Feinschliff 2, Teil 2): weicher Lichtsaum (innen unscharf glimmend) statt einer harten hellen Linie
        '--glas-licht': stand.dunkel ? 'rgba(255, 255, 255, .42)' : 'rgba(255, 255, 255, .3)',
        '--glas-kontur': stand.dunkel ? 'rgba(255, 255, 255, .12)' : 'rgba(0, 0, 0, .06)'
      };
      for (var k in v) s.setProperty(k, v[k]);
      if (stand.dunkel) root.setAttribute('data-dunkel', String(stand.i + 1)); else root.removeAttribute('data-dunkel');
      var m = document.querySelector('meta[name="theme-color"]');
      if (m) m.setAttribute('content', grund);
    }
    function merken() {
      if (!G.werkzeugeAn()) return;
      try { localStorage.setItem('arch-ton', stand.dunkel ? String(stand.i + 1) : 'hell'); localStorage.setItem('arch-ton-i', String(stand.i + 1)); } catch (e) {}
    }
    // Startwert: config.js (dunkel.start) – mit Werkzeugen die gemerkte Wahl (sofort, vor dem ersten Bild – kein Blitz)
    stand.dunkel = !!D.start && D.toene.length > 0;
    if (G.werkzeugeAn()) {
      try {
        var g = localStorage.getItem('arch-ton'), gi = parseInt(localStorage.getItem('arch-ton-i') || g, 10) - 1;
        if (gi >= 0 && gi < D.toene.length) stand.i = gi;
        if (g === 'hell') stand.dunkel = false;
        else if (g && D.toene.length) stand.dunkel = true;
      } catch (e) {}
    }
    anwenden();
    var hoerer = [];
    /** Weich umschalten: kurz bekommen alle Flächen einen Farbübergang. */
    function wechseln(fn) {
      var t = G.blende(D.wechsel || 0);
      if (t) {
        root.style.setProperty('--t-ton', t + 'ms');
        root.classList.add('ton-wechsel');
        clearTimeout(wechseln.uhr);
        wechseln.uhr = setTimeout(function () { root.classList.remove('ton-wechsel'); }, t + 60);
      }
      fn();
      anwenden();
      merken();
      hoerer.forEach(function (h) { h(); });
    }
    return {
      dunkel: function () { return stand.dunkel; },
      index: function () { return stand.i; },
      anzahl: function () { return D.toene.length; },
      name: function (i) { return ton(i == null ? stand.i : i).name; },
      /** Die dunkle Farbe der aktiven Palette (auch im hellen Modus – für den Ladebildschirm). */
      anthrazit: function () { return palette().dunkel; },
      /** Die aktive Palette { name, dunkel, hell }. */
      palette: palette,
      /** Palette oder ihre Farben geändert (Werkzeug): weich neu anwenden. */
      neu: function () { wechseln(function () {}); },
      umschalten: function () { if (D.toene.length) wechseln(function () { stand.dunkel = !stand.dunkel; }); },
      /** Ton i (0-basiert) wählen – schaltet auf dunkel. */
      waehlen: function (i) { if (D.toene[i]) wechseln(function () { stand.dunkel = true; stand.i = i; }); },
      hell: function () { wechseln(function () { stand.dunkel = false; }); },
      beiWechsel: function (fn) { hoerer.push(fn); }
    };
  })();
  // Palette und ihre beiden Farben (Werkzeug „Palette“) wirken sofort
  ['palette', 'farbeFontshareDunkel', 'farbeFontshareHell', 'farbeBisherDunkel', 'farbeBisherHell'].forEach(function (k) { G.wahl.bei(k, G.ton.neu); });

  /* ---------------- Hilfen ---------------- */
  G.el = function (tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  G.warte = function (t) { return new Promise(function (ok) { setTimeout(ok, t); }); };
  G.frame = function () { return new Promise(function (ok) { requestAnimationFrame(function () { ok(); }); }); };
  G.zwei = function (n) { return (n < 10 ? '0' : '') + n; };
  /** Fisher–Yates (Kopie). */
  G.mischen = function (a, zufall) {
    a = a.slice();
    var r = zufall || Math.random;
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  };
  /** Wiederholbarer Zufall (gleiches Projekt → gleiche Anordnung). */
  G.zufall = function (text) {
    var h = 1779033703 ^ String(text).length;
    for (var i = 0; i < String(text).length; i++) { h = Math.imul(h ^ String(text).charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
    var a = h >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  };
  /** Web Animation, wenn erlaubt; löst immer auf. Ohne Dauer: sofort der Endzustand. */
  G.animiere = function (el, frames, opts) {
    if (!el.animate || !opts.duration) {
      var last = frames[frames.length - 1];
      for (var k in last) if (k !== 'offset' && k !== 'easing') el.style[k] = last[k];
      return Promise.resolve(null);
    }
    var a = el.animate(frames, opts);
    return new Promise(function (ok) { a.onfinish = function () { ok(a); }; a.oncancel = function () { ok(a); }; });
  };
  /** Ein Bild ist bereit = geladen UND dekodiert (nie ein halb aufgebautes Bild). */
  G.bildBereit = function (img) {
    return new Promise(function (ok) {
      function fertig() { var d = img.decode ? img.decode() : Promise.resolve(); d.then(null, function () {}).then(function () { img._dekodiert = true; ok(true); }); }
      if (img.complete && img.naturalWidth) fertig();
      else { img.addEventListener('load', fertig, { once: true }); img.addEventListener('error', function () { ok(false); }, { once: true }); }
    });
  };

  /** Beim Scrollen (Nachtrag 2, Punkt 4: nie leere Flächen): was ins Fenster kommt und schon geladen und dekodiert
      ist – dank Vorladen je 1,5 Bildschirme der Normalfall –, steht sofort da, ohne Aufsteigen. Nur ein Bild, das bei
      sehr schnellem Scrollen noch nicht fertig ist, blendet kurz ein, sobald es bereit ist. (Das Einblenden einzeln
      in zufälliger Reihenfolge gibt es nur nach dem Ladebildschirm – G.welle.) */
  G.beimScrollenZeigen = function (els) {
    els.forEach(function (el) {
      if (!el || !el.classList.contains('vor-aufstieg')) return;
      G.welle.heraus([el]);
      var img = el.tagName === 'IMG' ? el : el.querySelector('img');
      if (!img || img._dekodiert) { el.classList.remove('vor-aufstieg'); return; }
      G.bildBereit(img).then(function () {
        if (!el.classList.contains('vor-aufstieg')) return;
        el.classList.remove('vor-aufstieg');
        if (G.modus !== 'aus') el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: G.blende(160), easing: G.kurve.rein, fill: 'backwards' });
      });
    });
  };

  /* ---------------- Große Fassungen unbemerkt nachladen ----------------
     Erst wenn die Seite steht (nach dem Ladebildschirm), holt der Browser im Hintergrund die großen Fassungen
     (media/bilder) der Bilder in der Nähe – höchstens zwei gleichzeitig, mit niedriger Priorität. Die Großansicht ist
     dann sofort scharf; wo eine Kachel mehr Pixel braucht als die kleine Fassung hat, wird sie still getauscht. */
  /* Kacheln (kleine Fassungen) laden: gezählt, damit die großen Fassungen erst danach kommen (Kacheln zuerst). Eine Kachel
     gilt höchstens 15 s als offen (falls ein Laden ohne Ereignis abbricht). */
  var kachelnOffen = [];
  G.kachelLaden = function (img, url) {
    var x = { img: img, t: performance.now() };
    kachelnOffen.push(x);
    var fertig = function (e) {
      var i = kachelnOffen.indexOf(x); if (i >= 0) kachelnOffen.splice(i, 1);
      img.removeEventListener('load', fertig); img.removeEventListener('error', fertig);
      if (e && e.type === 'load') G.platzhalterWeg(img);
    };
    img.addEventListener('load', fertig);
    img.addEventListener('error', function nochmal(e) {
      img.removeEventListener('error', nochmal);
      // AVIF kaputt/fehlt: einmal die JPEG-Fassung (Rückfall), sonst zählt der Fehler als fertig
      if (/\.avif$/.test(url)) { e.stopImmediatePropagation(); img.src = url.replace(/\.avif$/, '.jpg'); return; }
    });
    img.addEventListener('error', fertig);
    img.src = url;
  };
  /* Platzhalter (überall, wo Kacheln nachladen – 圖集 und 作品): statt einer leeren/grauen Fläche sofort die winzige Fassung
     des Bildes, stark unscharf (span.kachel-ph hinter dem Bild; CSS). Ist die Kachel da und schon zu sehen, wird das Bild
     an Ort und Stelle scharf übergeblendet (config.js → galerie.platzhalter.scharf, ease-out), dann geht der Platzhalter. */
  G.platzhalter = function (kachel, url) {
    if (!url || !kachel) return;
    var ph = G.el('span', 'kachel-ph');
    ph.setAttribute('aria-hidden', 'true');
    ph.style.backgroundImage = 'url("' + url + '")';
    kachel.appendChild(ph);
  };
  G.kachelStat = { ueberblendet: 0 };
  G.platzhalterWeg = function (img) {
    var k = img.parentNode, ph = k && k.querySelector ? k.querySelector('.kachel-ph') : null;
    if (!ph) return;
    var weg = function () { if (ph.parentNode) ph.parentNode.removeChild(ph); };
    // Unter dem Ladebildschirm (oder nicht im Dokument): Platzhalter einfach weg – die Bilder tauchen danach wie gewohnt
    // auf. Sonst stand der Platzhalter sichtbar da: das Bild blendet an Ort und Stelle scharf darüber (es steigt nicht mehr
    // auf, die Welle lässt es aus), dann geht der Platzhalter.
    if (!img.isConnected || !img.animate || (G.ladeschirm && G.ladeschirm.laeuft && G.ladeschirm.laeuft())) { weg(); return; }
    var d = G.blende((C.galerie.platzhalter || {}).scharf || 300);
    (img.decode ? img.decode() : Promise.resolve()).then(null, function () {}).then(function () {
      if (!img.isConnected) { weg(); return; }
      if (G.welle) G.welle.heraus([img]);
      if (img.getAnimations) img.getAnimations().forEach(function (a) { a.cancel(); });
      img.classList.remove('vor-aufstieg');
      G.kachelStat.ueberblendet++;
      G.animiere(img, [{ opacity: 0 }, { opacity: 1 }], { duration: d, easing: G.kurve.rein }).then(weg);
    });
  };
  G.kachelnOffen = function () {
    var jetzt = performance.now();
    kachelnOffen = kachelnOffen.filter(function (x) { return jetzt - x.t < 15000; });
    return kachelnOffen.length;
  };
  // zuletzt gescrollt (irgendein Scrollbereich): solange gescrollt wird, ruht das Nachladen der großen Fassungen
  var letzterScroll = -1e9;
  document.addEventListener('scroll', function () { letzterScroll = performance.now(); }, { capture: true, passive: true });

  G.nachladen = (function () {
    var schlange = [], vorab = [], laufend = 0, stand = {}, an = false, MAX = 2, uhr = null;
    function weiter() {
      if (!an) return;
      // erst alle sichtbaren/gebrauchten Kacheln, nie während des Scrollens (das Scrollen wird nicht gebremst)
      if ((schlange.length || vorab.length) && (G.kachelnOffen() > 0 || performance.now() - letzterScroll < 250)) {
        if (!uhr) uhr = setTimeout(function () { uhr = null; weiter(); }, 200);
        return;
      }
      // zuerst die vorgemerkten Kacheln (作品), dann die großen Fassungen
      while (laufend < MAX && vorab.length) {
        var v = vorab.shift();
        if (!stand[v]) laden({ url: v });
      }
      while (laufend < MAX && schlange.length) {
        var x = schlange.shift();
        if (stand[x.url]) { if (stand[x.url] === 'da' && x.fertig) x.fertig(); continue; }
        laden(x);
      }
    }
    function laden(x) {
      stand[x.url] = 'laeuft';
      laufend++;
      var im = new Image();
      im.decoding = 'async';
      try { im.fetchPriority = 'low'; } catch (e) {}
      im.onload = im.onerror = function (e) {
        laufend--;
        stand[x.url] = e.type === 'load' ? 'da' : 'fehler';
        if (e.type === 'load' && x.fertig) x.fertig();
        setTimeout(weiter, 20);
      };
      im.src = x.url;
    }
    return {
      start: function () { if (!C.galerie.grossNachladen) return; an = true; weiter(); },
      laeuft: function () { return an; },
      /** url in die Schlange (vorn = als Nächstes); fertig() wird aufgerufen, sobald sie da ist. */
      dazu: function (url, vorn, fertig) {
        if (!C.galerie.grossNachladen || stand[url] === 'laeuft' || stand[url] === 'fehler') return;
        if (stand[url] === 'da') { if (fertig) fertig(); return; }
        var x = { url: url, fertig: fertig };
        if (vorn) schlange.unshift(x); else schlange.push(x);
        if (schlange.length > 400) schlange.length = 400;
        weiter();
      },
      /** Kacheln (kleine Fassungen) vor den großen Fassungen vorladen – die Liste ersetzt die bisherige (neue Reihenfolge). */
      vorab: function (urls) { vorab = urls.filter(function (u) { return !stand[u]; }); weiter(); },
      da: function (url) { return stand[url] === 'da'; },
      _stand: function () { var z = { da: 0, laeuft: 0 }; for (var k in stand) z[stand[k]] = (z[stand[k]] || 0) + 1; z.schlange = schlange.length; z.vorab = vorab.length; return z; }
    };
  })();
  /** Braucht eine Kachel dieser Breite (CSS-px) die große Fassung? (kleine Fassung: 720 px breit) */
  G.brauchtGross = function (breite) { return breite * (window.devicePixelRatio || 1) > 720 * 1.1; };
  /** Bild in einer Kachel still gegen die große Fassung tauschen (erst wenn sie dekodiert ist – kein Flackern). */
  G.grossTauschen = function (img, url) {
    if (!img || !img.isConnected || img.dataset.gross) return;
    var neu = new Image();
    neu.decoding = 'async';
    neu.src = url;
    (neu.decode ? neu.decode() : Promise.resolve()).then(function () {
      if (img.isConnected) { img.src = url; img.dataset.gross = '1'; }
    }, function () {});
  };

  /* ---------------- Sprache ---------------- */
  var T = window.ARCH_TEXTE || {};
  G.sprache = C.sprache === 'en' ? 'en' : 'zh';
  try { var gemerkt = localStorage.getItem('arch-sprache'); if (G.werkzeugeAn() && (gemerkt === 'zh' || gemerkt === 'en')) G.sprache = gemerkt; } catch (e) {}
  massVariablen();                                     // (jetzt steht die Sprache fest – Menü mit 1 oder 2 Zeichen)
  /** Text aus js/sprache.js (fehlt er in der Sprache: der chinesische). */
  G.t = function (k) { var s = T[G.sprache] || {}; return s[k] != null ? s[k] : ((T.zh || {})[k] != null ? T.zh[k] : k); };
  /** Wort der Kopfzeile in der eingestellten (andere = true: in der anderen) Sprache. */
  G.kopfWort = function (k, andere) {
    var w = (T.kopf || {})[k] || {}, s = G.sprache === 'en' ? 'en' : 'zh';
    if (andere) s = s === 'en' ? 'zh' : 'en';
    return w[s] || k;
  };
  /** Ein Zeichen je Bereich im Menü? (nur Chinesisch; Werkzeug „Menü“, config.js → leiste.zeichenZahl) */
  G.einZeichen = function () { return G.sprache === 'zh' && Number(G.wahl.get('menueZeichen')) !== 2; };
  /** Was im Menü steht: im Modus 中 mit „1 Zeichen“ das eine Zeichen (圖 · 案 · 人 · 聯), sonst das ganze Wort. */
  G.kopfZeichen = function (k) {
    var w = (T.kopf || {})[k] || {};
    return G.einZeichen() && w.zhKurz ? w.zhKurz : G.kopfWort(k);
  };
  G.spracheSetzen = function (s) {
    G.sprache = s === 'en' ? 'en' : 'zh';
    try { localStorage.setItem('arch-sprache', G.sprache); } catch (e) {}
    document.documentElement.lang = G.sprache === 'en' ? 'en' : 'zh-Hant-TW';
    if (G.massVariablen) G.massVariablen();          // (Menü: 1 Zeichen nur im Modus 中 – die Felder ändern sich)
    document.title = G.t('seitenTitel');
  };
  document.documentElement.lang = G.sprache === 'en' ? 'en' : 'zh-Hant-TW';

  /* ---------------- Projektdaten (data/projekte.js, erzeugt vom Backend) ---------------- */
  var roh = (window.ARCH_DATEN && window.ARCH_DATEN.projekte) || [];
  /* Stufen-Fassungen für Ladebildschirm 3 (bau/stufen.py): Breiten; die kleinste steht als „pixel“ beim Bild. */
  /** Dateiendung der Bildfassungen: '.avif' (kleiner bei gleicher Optik), wenn vorhanden und der Browser es kann. */
  G.bildEndung = function (b) { return b && b.avif && window.ARCH_AVIF === true ? '.avif' : '.jpg'; };
  G.stufen = ((window.ARCH_DATEN && window.ARCH_DATEN.stufen) || []).filter(function (x) { return x > 0; });
  function sauber(v) { return String(v == null ? '' : v).trim(); }
  G.projekte = roh.filter(function (p) { return p.bilder && p.bilder.length; }).map(function (p, pi) {
    var inf = p.info || {}, tx = inf.text || {};
    var info = { ort: { zh: sauber(inf.ort), en: sauber(inf.ort_en) }, flaeche: sauber(inf.flaeche_ping), jahr: sauber(inf.jahr),
      art: { zh: sauber(inf.art), en: sauber(inf.art_en) }, text: { zh: sauber(tx.zh), en: sauber(tx.en) } };
    return {
      id: p.id, nr: pi + 1, name: { zh: sauber((p.name || {}).zh), en: sauber((p.name || {}).en) }, test: !!p.test,
      info: info,
      hatText: !!(info.text.zh || info.text.en),        // in irgendeiner Sprache (dann wird die Kachel gebaut)
      bilder: p.bilder.map(function (b, bi) {
        return { pi: pi, bi: bi, name: b.name, v: (b.b && b.h) ? b.b / b.h : 1.5,
          ph: b.pixel || null,                            // winzige Fassung (data:, ≈ 0,5 KB) – unscharfer Platzhalter der Kachel
          // AVIF, wenn „Bestätigen“ es erzeugt hat (b.avif) und der Browser es kann (index.html → ARCH_AVIF), sonst JPEG
          get klein() { return 'media/klein/' + encodeURIComponent(b.name) + G.bildEndung(b); },
          get gross() { return 'media/bilder/' + encodeURIComponent(b.name) + G.bildEndung(b); },
          // Ladebildschirm 3: [kleinste (data:), media/stufen/<breite>/…] – nur wenn „Bestätigen“ sie erzeugt hat
          stufen: b.pixel && G.stufen.length ? [b.pixel].concat(G.stufen.slice(1).map(function (w) { return 'media/stufen/' + w + '/' + encodeURIComponent(b.name) + '.jpg'; })) : null };
      })
    };
  });
  /* Sprache ohne Mischung: im Modus 中 steht alles chinesisch, im Modus EN alles englisch (einzige Ausnahme: der
     Studioname). Fehlt ein Projektname in der eingestellten Sprache, steht ausnahmsweise der andere da – das Backend
     warnt davor. Eckdaten und Text kommen nur aus der eingestellten Sprache. */
  /** Name in der eingestellten Sprache (fehlt er: der andere – das Backend warnt). */
  G.projektName = function (p) {
    if (!p) return '';
    return (G.sprache === 'en' ? (p.name.en || p.name.zh) : (p.name.zh || p.name.en)) || p.id;
  };
  /** 作品 = Projektliste (Auftrag v4): ALLE Projekte – mit Bildern (anklickbar, pi = Index in G.projekte) und „nur Liste“
      (pi = -1, blass) –, sortiert nach Jahr, neueste oben, ohne Jahr am Ende; bei gleichem Jahr zuerst die mit Bildern,
      sonst die Reihenfolge aus dem Backend. Daten: data/projekte.js → liste (vom Backend); fehlt sie, die Projekte. */
  G.liste = function () {
    var roh = window.ARCH_DATEN && window.ARCH_DATEN.liste, l;
    if (roh && roh.length) {
      l = roh.map(function (e, i) {
        return { id: e.id, name: { zh: sauber((e.name || {}).zh), en: sauber((e.name || {}).en) }, jahr: sauber(e.jahr),
          pi: e.bilder ? G.projektIndex(e.id) : -1, nr: i };
      });
    } else l = G.projekte.map(function (p, i) { return { id: p.id, name: p.name, jahr: p.info.jahr, pi: i, nr: i }; });
    function jahrZahl(j) { var m = /(\d{4})/.exec(j || ''); return m ? Number(m[1]) : null; }
    return l.sort(function (a, b) {
      var ja = jahrZahl(a.jahr), jb = jahrZahl(b.jahr);
      if (ja !== jb) { if (ja == null) return 1; if (jb == null) return -1; return jb - ja; }
      if ((a.pi >= 0) !== (b.pi >= 0)) return a.pi >= 0 ? -1 : 1;
      return a.nr - b.nr;
    });
  };
  /** Gibt es einen Text in der eingestellten Sprache? Nur dann hat das Projekt eine Textkachel. */
  G.hatText = function (p) { return !!(p && p.info.text[G.sprache === 'en' ? 'en' : 'zh']); };
  /** Seiten eines Projekts in der Großansicht: alle Bilder, zuletzt die Textseite (falls es einen Text gibt). */
  G.seitenZahl = function (p) { return p.bilder.length + (G.hatText(p) ? 1 : 0); };
  /** Fläche: 坪 im Modus 中; im Modus EN „28 ping (93 m²)“ (1 坪 = 3,3058 m²). */
  G.flaecheText = function (f) {
    if (!f) return '';
    var n = Number(String(f).replace(',', '.'));
    if (G.sprache !== 'en') return f + ' ' + G.t('ping');
    return f + ' ping' + (n > 0 ? ' (' + Math.round(n * 3.3058) + ' m²)' : '');
  };

  /** Inhalt der Textkachel und der Textseite: oben die Eckdaten, darunter der Text – alles in der eingestellten
      Sprache. gross = Textseite der Großansicht (mit dem Namen als Titel). */
  G.textBauen = function (p, ziel, gross) {
    ziel.textContent = '';
    var s = G.sprache === 'en' ? 'en' : 'zh', i = p.info;
    ziel.lang = s === 'en' ? 'en' : 'zh-Hant-TW';
    if (gross) {
      var kopf = G.el('div', 'tx-kopf');
      kopf.appendChild(G.el('h2', 'tx-titel', G.projektName(p)));      // (das Jahr steht in den Eckdaten)
      ziel.appendChild(kopf);
    }
    var E = G.t('eckdaten') || {}, dl = G.el('dl', 'tx-eckdaten');
    [['ort', i.ort[s]], ['flaeche', G.flaecheText(i.flaeche)], ['jahr', i.jahr], ['art', i.art[s]]].forEach(function (z) {
      if (!z[1]) return;
      var zeile = G.el('div', 'tx-zeile');
      zeile.appendChild(G.el('dt', null, E[z[0]] || z[0]));
      zeile.appendChild(G.el('dd', null, z[1]));
      dl.appendChild(zeile);
    });
    if (dl.childNodes.length) ziel.appendChild(dl);
    var t = i.text[s];
    if (t) {
      var box = G.el('div', 'tx-text');
      t.split(/\n\s*\n|\n/).forEach(function (abs) { if (abs.trim()) box.appendChild(G.el('p', null, abs.trim())); });
      ziel.appendChild(box);
    }
  };
  G.projektIndex = function (id) {
    for (var i = 0; i < G.projekte.length; i++) if (G.projekte[i].id === id) return i;
    return -1;
  };

  /* ---------------- Aufsteigen (wie bei gauge) ----------------
     Bilder erscheinen nicht alle auf einmal: nacheinander steigen sie ein wenig von unten auf und blenden ein.
     Ein Bild steigt erst, wenn es wirklich da ist (bis dahin die ruhige graue Fläche). Dauert eines zu lange,
     geht die Welle ohne es weiter; es steigt später von selbst. */
  /** Die Welle nach dem Ladebildschirm (Bilder einzeln in zufälliger Reihenfolge, reines Einblenden) – auch beim
      Rückweg Projekt → Galerie (Feinschliff 2, Teil 4). Werte: config.js → ladeschirm.bildDauer/gesamt/versatzMin/Max. */
  G.auftauchenOpt = function () {
    var L = C.ladeschirm;
    return { hub: 0, dauer: L.bildDauer, gesamt: L.gesamt, versatzMin: L.versatzMin, versatzMax: L.versatzMax, kurve: G.kurve.rein };
  };
  G.welle = (function () {
    var schlange = [], naechster = 0, uhr = null;
    function W() { return C.welle; }
    function aufsteigen(e) {
      var w = e.w;
      e.els.forEach(function (el) {
        if (!el) return;
        el.classList.remove('vor-aufstieg');
        if (G.modus === 'aus') return;
        var frames = G.modus === 'voll' && w.hub
          ? [{ opacity: 0, transform: 'translateY(' + w.hub + 'px)' }, { opacity: 1, transform: 'translateY(0)' }]
          : [{ opacity: 0 }, { opacity: 1 }];
        el.animate(frames, { duration: G.blende(w.dauer), easing: w.kurve || G.kurve.rein, fill: 'backwards' });
      });
    }
    function lauf() {
      clearTimeout(uhr); uhr = null;
      var jetzt = performance.now();
      while (schlange.length) {
        var e = schlange[0];
        if (e.weg) { schlange.shift(); continue; }
        if (!e.bereit) {
          if (!e.kopf) e.kopf = jetzt;
          if (jetzt - e.kopf > e.w.warten) { schlange.shift(); e.spaet = true; continue; }
          uhr = setTimeout(lauf, Math.max(20, e.w.warten - (jetzt - e.kopf) + 5));
          return;
        }
        if (naechster > jetzt + 1) { uhr = setTimeout(lauf, naechster - jetzt); return; }
        schlange.shift();
        naechster = jetzt + e.versatz;
        aufsteigen(e);
      }
    }
    return {
      /** liste: [{ els: [Elemente], bereit: Promise }] – schon in der Reihenfolge der Welle.
          opt (optional) überschreibt Werte aus config.js → welle (z. B. beim Einstieg: hub 0 = reines Einblenden). */
      einreihen: function (liste, opt) {
        if (!liste.length) return;
        var w = Object.assign({}, W(), opt || {}), n = liste.length;
        var versatz = n > 1 ? Math.max(w.versatzMin, Math.min(w.versatzMax, (w.gesamt - w.dauer) / (n - 1))) : 0;
        if (G.modus === 'aus') versatz = 0;
        liste.forEach(function (x) {
          var e = { els: x.els, bereit: false, versatz: versatz, w: w };
          x.els.forEach(function (el) { if (el) el.classList.add('vor-aufstieg'); });
          Promise.resolve(x.bereit).then(function () {
            e.bereit = true;
            if (e.spaet && !e.weg) { e.spaet = false; e.kopf = 0; schlange.push(e); }
            lauf();
          });
          schlange.push(e);
        });
        lauf();
      },
      /** Elemente nicht mehr aufsteigen lassen (z. B. weil sie gerade woandershin gleiten oder verschwinden). */
      heraus: function (els) {
        schlange.forEach(function (e) { e.els = e.els.filter(function (x) { return els.indexOf(x) < 0; }); if (!e.els.length) e.weg = true; });
      }
    };
  })();

  /* ---------------- Symbole (Lucide, ISC-Lizenz – lizenzen/LUCIDE-LICENSE.txt) ---------------- */
  var SYM = {
    zu: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    links: '<path d="m15 18-6-6 6-6"/>',
    rechts: '<path d="m9 18 6-6-6-6"/>',
    mond: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    sonne: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>'
  };
  G.icon = function (name, groesse, strich) {
    var s = groesse || 24;
    var span = document.createElement('span');
    span.className = 'icon';
    span.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (strich || 1.5) + '" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true" focusable="false">' + SYM[name] + '</svg>';
    return span;
  };
})();
