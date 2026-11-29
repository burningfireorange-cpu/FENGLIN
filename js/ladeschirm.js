/* Ladebildschirm (kommt bei jedem Neuladen) – fünf Varianten, umschaltbar unten links („Ladebildschirm 4 / 1 / 2 / 3 / 3a“,
   config.js → ladeschirm.variante; Standard 4).

   Variante 4 (zeigen4, Standard): Grund im Seitenton, keine Bilder, kein Logo – nur das Menüquadrat unten rechts (noch
     ohne 選). Es wird mit dem echten Fortschritt nach links länger (rechte Kante fest), 100 % = linke Kante so weit vom
     linken Rand wie das Quadrat vom rechten; die Prozentzahl steht linksbündig an der wandernden Kante. Fertig: Zahl
     blendet aus, der Balken zieht sich zurück aufs Quadrat, 選 erscheint, die Bilder tauchen einzeln auf.

   Variante 3 (zeigen3):
     a) „unprofessional.studio“ (Taipei Sans TC als Vektor) mittig über dem Raster, genau zwei Bildspalten breit, voll
        weiß als EINE geschlossene Fläche (ein Pfad, nur Füllung – keine Kontur, kein Rand). Blendet in 0,3 s ein
        (108 % → 100 %, 0 → voll deckend).
     b) Darunter steht sofort die echte Seite (圖集 mit Leiste bzw. Menüknopf). Sie wird aber in eine kleine Leinwand
        gezeichnet (Breite = Fensterbreite / Blockgröße) und mit harten Pixeln bildschirmfüllend gezeigt: EIN Raster aus
        gleich großen Quadraten über alles, unabhängig von Bild- und Fugengrenzen. Blöcke 64 → 32 → 16 → 8 → 4 → scharf
        (config.js → ladeschirm.bloecke). Jede Stufe kommt erst, wenn die Bildqualität dafür wirklich geladen ist (ein
        Bildpixel je Block: grobe Blöcke brauchen nur die eingebetteten 16-px-Fassungen, feinere 32/64/160 px, scharf die
        echten Bilder) – nie rückwärts, nie vor dem echten Stand, Mindestdauer und Sicherungen wie bei 1 und 2.
     c) Abdunklung über der ganzen Fläche, am Anfang stark, mit dem Feinerwerden heller. Scharf: die Leinwand geht weg,
        darunter liegt genau dieselbe Seite (gleiche Lage, kein Sprung); Logo blendet in 0,3 s aus (→ 94 %, auf 0), die
        restliche Abdunklung geht mit.
     d) Prozentzahl (Standard aus, Werkzeug „Zahl“): klein, rechtsbündig unter dem Logo, Ziffern gleicher Breite.
     Ohne Stufen-Fassungen (noch nicht „Bestätigen“ gedrückt) läuft trotzdem 3 – die groben Stufen warten dann auf die
     normalen Bilder; warum, steht unten links (hinweise()) und im Backend.
   Variante 3a (zeigen3a, die frühere Fassung): wie 3, aber jedes Bild für sich gepixelt (16 → 32 → 64 → 160 px →
     scharf, je Kachel höchstens die für sie geladene Stufe); die Leiste blendet erst danach ein. Braucht die Stufen.
   3 und 3a gelten nur, wenn die Seite mit 圖集 beginnt – sonst läuft Variante 1.
 Hintergrund ist immer der Seitenton (der gewählte Ton) – kein Farbwechsel,
   kein Weiß. Schrift: Taipei Sans TC als Vektor (Umrisse aus js/schriftzug.js, erzeugt von bau/schriftzug.py) – steht
   sofort da, ohne auf eine Schrift zu warten, und bleibt bei jeder Größe scharf. Linie und Füllung: Weiß (im hellen
   Modus die Schriftfarbe, Weiß wäre dort unsichtbar).

   Variante 1:
     a) „unprofessional.studio“ blendet weich ein – nur als Umrisslinie (nur die Außenkontur, keine inneren Linien:
        hinten die Kontur in doppelter Breite, davor eine Fläche im Seitenton).
     b) Der Umriss füllt sich von links nach rechts mit vollem Weiß, harte Kante, im Takt des echten Ladefortschritts.
     c) Mittig darunter zählt klein die Prozentzahl mit („63 %“).
     d) Bei 100 % verschwindet die Zahl mit einer kurzen Animation.
     e) Kurz danach blendet der Name weich aus – im selben Moment tauchen die Galeriebilder einzeln in zufälliger
        Reihenfolge auf, die Leiste blendet ein.
   Variante 2:
     Mittig groß eine Prozentzahl, die dem echten Fortschritt folgt. Bei 100 % harter Schnitt, dann an derselben Stelle
     nacheinander, hart geschnitten: „unprofessional“ → „.“ → „studio“. Danach tauchen die Bilder auf, die Leiste blendet ein.

   Fortschritt (beide): Bilder des ersten Bildschirms und je 1,5 Bildschirme darüber und darunter, geladen und
   dekodiert, dazu die Schriften. Die Anzeige läuft gleichmäßig, nie schneller als die Mindestdauer, nie rückwärts,
   nie dem echten Stand voraus. Sicherungen: nach spätestens 15 s geht es weiter; steht der Fortschritt ab 85 % vier
   Sekunden still, ebenfalls (die fehlenden Bilder erscheinen dann von selbst).
   Zeiten: config.js → ladeschirm, live einstellbar unten links (G.wahl). */
(function () {
  'use strict';
  var G = window.G, C = G.C, L = C.ladeschirm || {};
  var NS = 'http://www.w3.org/2000/svg';
  var SCHLUESSEL = ['variante', 'einblenden', 'fuellung', 'zahlWeg', 'pause', 'ausblenden', 'luecke', 'wort',
    'logoSpalten', 'logoEin', 'logoEinGroesse', 'logoAus', 'logoAusGroesse', 'abdunkeln', 'abdunkelnSchluss', 'zahl3', 'zahlGroesse3', 'bloecke',
    'balkenZahlAus', 'balkenZurueck', 'balkenZeichenEin', 'balkenZahlGroesse',
    'breite5', 'rand5', 'randMin5', 'punkt5', 'wirbelTakt', 'schriftZeit5', 'wachsen5', 'zahlGroesse5', 'zahlAus5', 'zusammen5',
    'zeichenEin5', 'halten5', 'zoom5', 'auftauchen5', 'wirbelDauer5', 'fensterAus5', 'fenster5', 'ebenenHandy5'];
  var SCHALTER5 = ['schrift5', 'richtung5', 'schnitt5', 'wirbelArt5'];

  G.ladeschirm = (function () {
    var laeuft = false, nr = 0;

    function zeiten() {
      var z = function (k) { var v = Number(G.wahl.get(k)); return v >= 0 ? v : (L[k] || 0); };
      var t = {};
      SCHLUESSEL.forEach(function (k) { t[k] = z(k); });
      t.zahl3 = G.wahl.get('zahl3') === true;
      var v = G.wahl.get('variante');
      t.variante = v === '3a' ? '3a' : [1, 2, 3, 4, 5].indexOf(Number(v)) >= 0 ? Number(v) : 5;
      var s5 = G.wahl.get('schrift5'), r5 = G.wahl.get('richtung5'), w5 = G.wahl.get('wirbelArt5');
      t.schrift5 = s5 === 'wirbeln' || s5 === 'schreiben' ? s5 : 'auftauchen';
      t.richtung5 = r5 === 'rechteck' || r5 === 'zoom' ? r5 : 'fenster';
      t.wirbelArt5 = w5 === 'naechster' || w5 === 'alle' ? w5 : 'aktuell';
      t.schnitt5 = String(G.wahl.get('schnitt5') || 'bold');
      t.bloecke = bloecke(G.wahl.get('bloecke'));
      t.fuellung = Math.max(1, t.fuellung);
      return t;
    }
    function svgEl(tag, at) {
      var e = document.createElementNS(NS, tag);
      for (var k in at) e.setAttribute(k, at[k]);
      return e;
    }
    /** Kamera (Schrift-Einheiten): Name mittig, so breit wie config.js → ladeschirm.breite. */
    function ausgang(Z, W, H) {
      var r = Z.rahmen, tw = r.x1 - r.x0;
      var px = Math.min(W * (W <= C.handy.breite ? L.breiteHandy : L.breite), L.maxBreite || 1e9);
      var s = px / tw;                                   // px je Schrift-Einheit
      var w = W / s, h = H / s;
      return { x: (r.x0 + r.x1) / 2 - w / 2, y: (r.y0 + r.y1) / 2 - h / 2, w: w, h: h, s: s };
    }
    function setzeView(svg, v) { svg.setAttribute('viewBox', v.x.toFixed(3) + ' ' + v.y.toFixed(3) + ' ' + v.w.toFixed(3) + ' ' + v.h.toFixed(3)); }

    /** Zahl „63 %“ als Pfade (Ziffern aus der Taipei Sans TC). → { d, breite, y0, y1 } in Schrift-Einheiten, x ab 0. */
    function zahlPfad(Z, n) {
      var Zi = Z.ziffern || {}, text = String(n), x = 0, d = [], ein = Z.einheit || 1000;
      function zeichen(ch) {
        var g = Zi[ch];
        if (!g) return;
        d.push('<path d="' + g.d + '" transform="translate(' + x.toFixed(1) + ' 0)"/>');
        x += g.v;
      }
      for (var i = 0; i < text.length; i++) zeichen(text[i]);
      x += ein * (L.prozentAbstand != null ? L.prozentAbstand : 0.16);           // schmaler Abstand vor dem %
      zeichen('%');
      var y0 = Zi['0'] ? Zi['0'].y0 : -ein * 0.72, y1 = Zi['0'] ? Zi['0'].y1 : 0;
      return { html: d.join(''), breite: x, y0: y0, y1: y1 };
    }

    function bauen(T) {
      var Z = window.ARCH_SCHRIFTZUG, r = Z.rahmen;
      var el = G.el('div', 'ladeschirm ls-v' + T.variante);
      el.setAttribute('role', 'progressbar');
      el.setAttribute('aria-label', G.t('studio'));
      el.setAttribute('aria-valuemin', '0'); el.setAttribute('aria-valuemax', '100'); el.setAttribute('aria-valuenow', '0');
      var svg = svgEl('svg', { 'class': 'ls-svg', preserveAspectRatio: 'xMidYMid meet', 'aria-hidden': 'true', focusable: 'false' });
      var B = { el: el, svg: svg, Z: Z };
      var d = Z.d + (Z.punkt ? Z.punkt.d : '');
      if (T.variante === 1) {
        var id = 'ls-fuellung-' + (++nr);
        var defs = svgEl('defs', {}), cp = svgEl('clipPath', { id: id, clipPathUnits: 'userSpaceOnUse' });
        B.rect = svgEl('rect', { x: r.x0 - 200, y: r.y0 - 400, width: 0, height: (r.y1 - r.y0) + 800 });
        cp.appendChild(B.rect); defs.appendChild(cp); svg.appendChild(defs);
        B.name = svgEl('g', { 'class': 'ls-name' });
        B.name.style.opacity = '0';                          // (blendet ein – nie ein Bild voll vorher)
        // nur die Außenkontur: hinten die Kontur in doppelter Breite, davor eine Fläche im Seitenton (deckt die innere
        // Hälfte und alle Linien im Inneren), darüber die Füllung mit harter Kante
        B.kontur = svgEl('path', { 'class': 'ls-kontur', d: d, 'vector-effect': 'non-scaling-stroke' });
        B.name.appendChild(B.kontur);
        B.name.appendChild(svgEl('path', { 'class': 'ls-deck', d: d }));
        B.name.appendChild(svgEl('path', { 'class': 'ls-voll', d: d, 'clip-path': 'url(#' + id + ')' }));
        svg.appendChild(B.name);
        B.huelle = svgEl('g', { 'class': 'ls-huelle' });      // Hülle: Animation beim Verschwinden (Attribut-Transform)
        B.huelle.style.opacity = '0';
        B.zahl = svgEl('g', { 'class': 'ls-zahl' });          // darin: Lage und Größe der Zahl
        B.huelle.appendChild(B.zahl);
        svg.appendChild(B.huelle);
      } else {
        B.zahl = svgEl('g', { 'class': 'ls-zahl ls-gross' });
        svg.appendChild(B.zahl);
        B.wort = svgEl('path', { 'class': 'ls-wort', d: '' });
        svg.appendChild(B.wort);
      }
      el.appendChild(svg);
      document.body.appendChild(el);
      return B;
    }

    /** Zeigt den Ladebildschirm. vorrat = Versprechen (Bilder, Schriften). Löst auf, sobald die Galeriebilder
        auftauchen sollen (Variante 1: wenn der Name auszublenden beginnt; Variante 2: nach „studio“). */
    function zeigen(vorrat, variante) {
      if (!window.ARCH_SCHRIFTZUG) return Promise.resolve();
      laeuft = true;
      document.documentElement.classList.add('laedt');
      var T = zeiten();
      if (variante) T.variante = variante;
      var B = bauen(T), Z = B.Z, r = Z.rahmen, tw = r.x1 - r.x0 + 400;
      var n = vorrat.length, fertig = 0, start = performance.now(), letzteAenderung = start;
      vorrat.forEach(function (p) {
        var f = function () { fertig++; letzteAenderung = performance.now(); };
        Promise.resolve(p).then(f, f);
      });
      function echt(jetzt) {
        if (!n || jetzt - start > L.sicherung) return 1;
        var e = fertig / n;
        if (e >= 0.85 && jetzt - letzteAenderung > 4000) return 1;      // nie kurz vor Schluss hängen bleiben
        return e;
      }
      var api = G.ladeschirm;
      var stand = api._stand = { variante: T.variante, anzeige: 0, echt: 0, phase: 'start', start: start, n: n, zahl: '' };
      var blende = function (ms) { return G.blende(ms); };
      return new Promise(function (aufloesen) {
        var anzeige = 0, letzt = start, phase = T.variante === 1 ? 'einblenden' : 'fuellung', t1 = start, fuellStart = T.variante === 1 ? 0 : start;
        var zahlAlt = null, wortNr = -1, aufgeloest = false;
        stand.phase = phase;
        function freigeben() { if (!aufgeloest) { aufgeloest = true; laeuft = false; document.documentElement.classList.remove('laedt'); aufloesen(); } }
        function phaseSetzen(p, jetzt) { phase = p; t1 = jetzt; stand.phase = p; stand['ab_' + p] = Math.round(jetzt - start); }
        function zahlZeigen(V, prozent) {
          if (prozent === zahlAlt) return;
          zahlAlt = prozent;
          stand.zahl = prozent + ' %';
          var z = zahlPfad(Z, prozent), cx = (r.x0 + r.x1) / 2, k, ty;
          if (T.variante === 1) {
            // klein, mittig unter dem Namen: Ziffernhöhe ≈ config.js → ladeschirm.zahlGroesse (px)
            k = (L.zahlGroesse || 15) / V.s / Math.max(1, z.y1 - z.y0);
            ty = r.y1 + (L.zahlAbstand || 0.55) * (r.y1 - r.y0) - z.y0 * k;
          } else {
            k = L.gross || 1;                                // groß: Ziffern so groß wie die Buchstaben des Namens
            ty = (r.y0 + r.y1) / 2 - (z.y0 + z.y1) / 2 * k;
          }
          B.zahl.innerHTML = z.html;
          B.zahl.setAttribute('transform', 'translate(' + (cx - z.breite * k / 2).toFixed(1) + ' ' + ty.toFixed(1) + ') scale(' + k.toFixed(5) + ')');
          B.el.setAttribute('aria-valuenow', String(prozent));
        }
        function fortschritt(jetzt, dt) {
          var e = echt(jetzt);
          anzeige = G.fortschritt(anzeige, stand, e, (jetzt - fuellStart) / T.fuellung, dt);   // weich, nie voraus, Mindestdauer
          stand.anzeige = anzeige; stand.echt = e; stand.fertig = fertig;
          return anzeige;
        }
        function schritt(jetzt) {
          if (!B.el.isConnected) { freigeben(); return; }
          var V = ausgang(Z, window.innerWidth, window.innerHeight), dt = Math.max(0, jetzt - letzt), u;
          letzt = jetzt;
          setzeView(B.svg, V);
          if (T.variante === 1) {
            B.kontur.style.strokeWidth = (2 * (L.linie || 1.6)).toFixed(2) + 'px';
            if (phase === 'einblenden') {
              // die Zeit läuft erst ab dem ersten gezeichneten Bild, und Stockungen (der Browser baut gerade die Galerie)
              // zählen nicht mit – sonst wäre das Einblenden auf einem langsamen Gerät schon vorbei, bevor man es sieht
              if (!B.erstesBild) { B.erstesBild = true; t1 = jetzt; }
              else if (dt > 50) t1 += dt - 16;
              u = blende(T.einblenden) ? Math.max(0, Math.min(1, (jetzt - t1) / blende(T.einblenden))) : 1;
              B.name.style.opacity = String(G.kurveFn('rein')(u));
              zahlZeigen(V, 0);
              B.huelle.style.opacity = String(G.kurveFn('rein')(u));
              if (u >= 1) { phaseSetzen('fuellung', jetzt); fuellStart = jetzt; }
            } else if (phase === 'fuellung') {
              var a = fortschritt(jetzt, dt);
              B.rect.setAttribute('width', (a * tw).toFixed(1));
              zahlZeigen(V, Math.round(a * 100));
              if (a >= 1) { phaseSetzen('zahlWeg', jetzt); stand.vollAb = jetzt - start; }
            } else if (phase === 'zahlWeg') {
              // die Zahl verschwindet: blendet aus und sinkt ein wenig (beschleunigt)
              u = blende(T.zahlWeg) ? Math.min(1, (jetzt - t1) / blende(T.zahlWeg)) : 1;
              var uz = G.kurveFn('raus')(u);
              B.huelle.style.opacity = String(1 - uz);
              if (G.modus === 'voll') B.huelle.setAttribute('transform', 'translate(0 ' + (uz * 0.3 * (r.y1 - r.y0)).toFixed(1) + ')');
              if (u >= 1) { B.huelle.style.visibility = 'hidden'; phaseSetzen('pause', jetzt); }
            } else if (phase === 'pause') {
              if (jetzt - t1 >= T.pause) {
                phaseSetzen('ausblenden', jetzt);
                // Name und Bilder lösen sich ab: der Grund ist ohnehin der Seitenton – er wird durchsichtig, darunter
                // tauchen die Bilder auf, während der Name weich ausblendet
                B.el.classList.add('ls-durch');
                freigeben();
              }
            } else if (phase === 'ausblenden') {
              u = blende(T.ausblenden) ? Math.min(1, (jetzt - t1) / blende(T.ausblenden)) : 1;
              B.name.style.opacity = String(1 - G.kurveFn('raus')(u));
              if (u >= 1) { phaseSetzen('ende', jetzt); weg(B); return; }
            }
          } else {
            if (phase === 'fuellung') {
              var b = fortschritt(jetzt, dt);
              zahlZeigen(V, Math.round(b * 100));
              if (b >= 1) { B.zahl.style.visibility = 'hidden'; phaseSetzen('luecke', jetzt); stand.vollAb = jetzt - start; }   // harter Schnitt
            } else if (phase === 'luecke') {
              if (jetzt - t1 >= T.luecke) phaseSetzen('worte', jetzt);
            } else if (phase === 'worte') {
              var teile = Z.teile || [], i = Math.floor((jetzt - t1) / Math.max(1, T.wort));
              if (i !== wortNr) {
                wortNr = i;
                var t = teile[i];
                if (t) {                                   // hart geschnitten: jedes Wort steht für sich, mittig
                  var cy = (Z.teile[0].y0 + Z.teile[0].y1) / 2;   // gemeinsame Grundlinie (der Punkt sitzt unten)
                  B.wort.setAttribute('d', t.d);
                  B.wort.setAttribute('transform', 'translate(' + ((r.x0 + r.x1) / 2 - (t.x0 + t.x1) / 2).toFixed(1) + ' ' + ((r.y0 + r.y1) / 2 - cy).toFixed(1) + ')');
                  stand.wort = t.text; stand['wort_' + i] = Math.round(jetzt - start);
                } else {
                  B.wort.setAttribute('d', '');
                  phaseSetzen('ende', jetzt);
                  freigeben();
                  weg(B);
                  return;
                }
              }
            }
          }
          requestAnimationFrame(schritt);
        }
        requestAnimationFrame(schritt);
      });
    }
    /* =================== Variante 3: Logo über der gepixelten Galerie =================== */

    /** Sind die Stufen-Fassungen da (data/projekte.js, von „Bestätigen“)? */
    function stufenDa() { return !!(G.stufen.length && G.projekte.length && G.projekte[0].bilder[0].stufen); }
    /** Welche Variante läuft wirklich? 3 und 3a nur für 圖集 (sonst 1); 3a braucht die Stufen (sonst 3). Warum etwas
        anderes läuft als gewählt, sagt hinweise() – unten links und im Backend steht es deutlich da. */
    var zuletzt = null;            // { gewaehlt, laeuft, ansicht } – für die Hinweise
    function variante(ansicht) {
      var v0 = zeiten().variante, v = v0;
      if ((v === 3 || v === '3a') && ansicht !== 'galerie') v = 1;
      else if (v === '3a' && !stufenDa()) v = 3;
      zuletzt = { gewaehlt: v0, laeuft: v, ansicht: ansicht };
      return v;
    }
    /** Hinweise für die Werkzeuge: warum Ladebildschirm 3 nicht so läuft, wie er soll (leer = alles in Ordnung). */
    function hinweise() {
      var v = zeiten().variante, h = [];
      if (v !== 3 && v !== '3a') return h;
      if (!G.projekte.length) return h;
      if (!G.stufen.length) {
        h.push('Stufen-Fassungen fehlen (noch nicht „Bestätigen“ gedrückt). ' + (v === '3a' ? 'Statt 3a läuft 3; sie' : 'Ladebildschirm 3') +
          ' lädt dafür gleich die normalen Bilder – die groben Stufen warten darauf, bei schlechter Verbindung länger.');
      } else {
        var ohne = 0;
        G.projekte.forEach(function (p) { p.bilder.forEach(function (b) { if (!b.stufen) ohne++; }); });
        if (ohne) h.push(ohne + ' Bilder ohne Stufen-Fassung – einmal „Bestätigen“ drücken.');
        var soll = (L.stufen || []).join(',');
        if (soll && soll !== G.stufen.join(',')) h.push('Stufen in config.js (' + soll + ') ≠ erzeugte Stufen (' + G.stufen.join(',') + ') – einmal „Bestätigen“ drücken.');
      }
      var st = G.ladeschirm._stand;
      if (st && st.fehlend) h.push(st.fehlend + ' Stufen-Dateien nicht gefunden (media/stufen/ nicht hochgeladen?) – diese Bilder bleiben im Pixeln gröber, bis das echte Bild da ist.');
      if (zuletzt && zuletzt.ansicht !== 'galerie' && zuletzt.laeuft === 1) h.push('Die Seite begann nicht mit 圖集 – Ladebildschirm 3 gibt es nur dort, darum lief 1.');
      return h;
    }
    /** Bild laden und dekodieren → Versprechen (das Bild, null = Fehler). */
    function holen(url) {
      return new Promise(function (ok) {
        var im = new Image();
        im.decoding = 'async';
        im.onload = function () { (im.decode ? im.decode() : Promise.resolve()).then(function () { ok(im); }, function () { ok(im); }); };
        im.onerror = function () { ok(null); };
        im.src = url;
      });
    }

    /* =================== Variante 3: EIN Pixelraster über den ganzen Bildschirm =================== */

    /** Blockgrößen (px) aus G.wahl / config.js: absteigend, ohne Doppelte, ≥ 2 (danach kommt „scharf“). */
    function bloecke(v) {
      var a = Array.isArray(v) ? v : String(v == null ? '' : v).split(/[^\d.]+/);
      a = a.map(Number).filter(function (x) { return x >= 2 && x <= 400; }).map(Math.round);
      a = a.filter(function (x, i) { return a.indexOf(x) === i; }).sort(function (x, y) { return y - x; });
      return a.length ? a : (L.bloecke || [64, 32, 16, 8, 4]).slice();
    }

    /** Variante 3. Die Seite (Galerie mit Fugen, Leiste bzw. Menüknopf) steht sofort fertig darunter, wird aber in eine
        kleine Leinwand gezeichnet (Breite = Fensterbreite / Blockgröße) und mit harten Pixeln bildschirmfüllend gezeigt –
        EIN Raster aus gleich großen Quadraten über alles, unabhängig von den Bildgrenzen. Stufe für Stufe kleinere Blöcke
        (config.js → ladeschirm.bloecke), jede erst, wenn die dafür nötige Bildqualität wirklich geladen ist (grobe
        Blöcke: die winzigen Stufen-Fassungen; feinere: 32/64/160 px; scharf: die echten Bilder). Scharf: die Leinwand
        geht weg, darunter liegt genau dieselbe Seite; das Logo blendet aus. aufbauen(haken) wie bei 3a. */
    function zeigen3(aufbauen, schriften) {
      if (!window.ARCH_SCHRIFTZUG) return Promise.resolve();
      laeuft = true;
      document.documentElement.classList.add('laedt');
      var T = zeiten(), Z = window.ARCH_SCHRIFTZUG, r = Z.rahmen;
      var BL = T.bloecke, N = BL.length;                // Stufen 0 … N-1 = Blöcke, N = scharf
      var SW = G.stufen.slice(), S = SW.length;           // Quellen 0 … S-1 = Stufen-Fassungen, S = echtes Bild
      var start = performance.now(), letzteAenderung = start, zaehler = 0;

      // --- Kacheln: die echten Bilder der Seite; daneben die Stufen-Fassungen als eigene Bilder (nur für die Leinwand)
      var kacheln = [], angelegt = false;
      function haken(it, img, f) {
        if (img.getAnimations) img.getAnimations().forEach(function (a) { a.cancel(); });
        G.welle.heraus([img]);
        img.classList.remove('vor-aufstieg');
        img.classList.remove('ls-px');
        var k = { it: it, img: img, f: f, da: [], erl: [], vers: [], scharf: img.getAttribute('src') ? img.src : (img.dataset.gross ? f.gross : f.klein) };
        it.bereit = new Promise(function (ok) { k.fertig = ok; });
        kacheln.push(k);
        if (angelegt) laden(k, S);              // (später gebaut, z. B. nach einer Größenänderung: gleich das echte Bild)
        return true;
      }
      function laden(k, j) {
        if (j < S && !k.f.stufen) j = S;
        if (k.vers[j]) return k.vers[j];
        var p;
        if (j === S) {
          if (!k.img.getAttribute('src')) k.img.src = k.scharf;
          p = G.bildBereit(k.img).then(function (ok) { k.fertig(ok); return ok ? k.img : null; });
        } else p = holen(k.f.stufen[j]);
        k.vers[j] = p.then(function (im) {
          k.erl[j] = true; zaehler++; letzteAenderung = performance.now();
          if (im) k.da[j] = im; else if (j < S) stand.fehlend = (stand.fehlend || 0) + 1;
          return im;
        });
        return k.vers[j];
      }
      /** Welche Quelle braucht eine Kachel für Blöcke der Größe B? (genug Pixel: ein Quellpixel je Block) */
      function bedarf(k, B) {
        if (!k.f.stufen || !k.it.el) return S;
        var rc = k.it.el.getBoundingClientRect(), noetig = Math.max(rc.width, rc.height * k.f.v) / B;
        for (var j = 0; j < S; j++) if (SW[j] >= noetig - 0.5) return j;
        return S;
      }
      function besteQuelle(k) {
        for (var j = S; j >= 0; j--) if (k.da[j]) return k.da[j];
        return null;
      }

      var api = G.ladeschirm;
      var stand = api._stand = { variante: 3, anzeige: 0, echt: 0, phase: 'laden', start: start, n: 0, zahl: '', stufe: 0, stufen: N,
        bloecke: BL.slice(), block: BL[0], fehlend: 0, bereitAb: [], gezwungen: false };
      aufbauen(haken);
      var sicht = [];
      G.wand.jedeKachel(function (it, img, f, imFenster) {
        for (var i = 0; i < kacheln.length; i++) if (kacheln[i].it === it && imFenster) sicht.push(kacheln[i]);
      });

      // --- Laden in Gruppen, nacheinander: Gruppe i = was Stufe i braucht (Kacheln im Fenster); Gruppe N = scharf
      //     für alle + Schriften. Eine Stufe ist bereit, wenn ihre Gruppe (und alle davor) ganz geladen ist.
      var gruppen = [];
      for (var i = 0; i <= N; i++) {
        var g = { i: i, posten: [], gestartet: false, fertig: false };
        if (i < N) sicht.forEach(function (k) { g.posten.push({ k: k, j: bedarf(k, BL[i]) }); });
        else kacheln.forEach(function (k) { g.posten.push({ k: k, j: S }); });
        gruppen.push(g);
      }
      var schriftenFertig = false;
      Promise.resolve(schriften).then(null, function () {}).then(function () { schriftenFertig = true; zaehler++; letzteAenderung = performance.now(); });
      angelegt = true;
      stand.n = kacheln.length; stand.imFenster = sicht.length;
      stand.bedarf = gruppen.slice(0, N).map(function (g) { return g.posten.map(function (p) { return p.j; }); });
      function gruppeStarten(gi) {
        var g = gruppen[gi];
        if (!g || g.gestartet) return;
        g.gestartet = true; g.ab = performance.now();
        var vers = g.posten.map(function (p) { return laden(p.k, p.j); });
        Promise.all(vers).then(function () { gruppeStarten(gi + 1); });
        setTimeout(function () { gruppeStarten(gi + 1); }, 2500);       // eine hängende Datei hält die nächste Stufe nicht auf
      }
      function anteil(g) {
        if (g.i === N && !schriftenFertig) {
          var n0 = 0; g.posten.forEach(function (p) { if (p.k.erl[p.j]) n0++; });
          return Math.min(0.99, n0 / (g.posten.length + 1));
        }
        if (!g.posten.length) return 1;
        var n = 0;
        g.posten.forEach(function (p) { if (p.k.erl[p.j] || (p.j < S && !p.k.f.stufen && p.k.erl[S])) n++; });
        return n / g.posten.length;
      }
      gruppeStarten(0);
      /** echter Stand 0 … 1: (Zahl der bereiten Stufen + Anteil der nächsten) / N – die Anzeige kommt nie weiter. */
      function echt(jetzt) {
        var k = 0, a = 0;
        for (var i = 1; i <= N; i++) {
          a = anteil(gruppen[i]);
          if (a < 1) break;
          if (stand.bereitAb[i] == null) stand.bereitAb[i] = Math.round(jetzt - start);
          k = i; a = 0;
        }
        var e = Math.min(1, (k + a) / N);
        if (jetzt - start > L.sicherung) { stand.gezwungen = stand.gezwungen || (e < 1 && 'zeit'); return 1; }
        if (e >= 0.85 && e < 1 && jetzt - letzteAenderung > 4000) { stand.gezwungen = stand.gezwungen || 'still'; return 1; }
        return e;
      }

      // --- Bühne: Leinwand (die gepixelte Seite), darüber Abdunklung und Logo (eine Fläche, nur Füllung) ---
      var el = G.el('div', 'ladeschirm ls-v3');
      el.setAttribute('role', 'progressbar');
      el.setAttribute('aria-label', G.t('studio'));
      el.setAttribute('aria-valuemin', '0'); el.setAttribute('aria-valuemax', '100'); el.setAttribute('aria-valuenow', '0');
      var cv = document.createElement('canvas');
      cv.className = 'ls-leinwand';
      cv.setAttribute('aria-hidden', 'true');
      var ctx = cv.getContext('2d');
      el.appendChild(cv);
      var dunkel = G.el('div', 'ls-dunkel');
      dunkel.style.opacity = String(T.abdunkeln / 100);
      el.appendChild(dunkel);
      var box = G.el('div', 'ls-logo');
      var svg = svgEl('svg', { 'class': 'ls-svg3', viewBox: r.x0 + ' ' + r.y0 + ' ' + (r.x1 - r.x0) + ' ' + (r.y1 - r.y0), preserveAspectRatio: 'none', 'aria-hidden': 'true', focusable: 'false' });
      svg.appendChild(svgEl('path', { 'class': 'ls-flaeche', d: Z.d + (Z.punkt ? Z.punkt.d : '') }));
      var zahl = svgEl('g', { 'class': 'ls-zahl3' });
      svg.appendChild(zahl);
      box.appendChild(svg);
      box.style.opacity = '0';
      el.appendChild(box);
      document.body.appendChild(el);

      // --- Zeichnen: die Seite, wie sie gerade darunter steht, in die kleine Leinwand ---
      function alpha0(farbe) { return !farbe || farbe === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(farbe); }
      function textZeichnen(sp) {
        var t = sp.firstChild;
        if (!t || t.nodeType !== 3 || !t.data) return;
        var cs = getComputedStyle(sp);
        if (cs.visibility === 'hidden') return;
        ctx.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
        var m = ctx.measureText(t.data), asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
        if (asc == null) { asc = parseFloat(cs.fontSize) * 0.88; desc = parseFloat(cs.fontSize) * 0.12; }
        var fuell = cs.webkitTextFillColor || cs.color, strich = parseFloat(cs.webkitTextStrokeWidth) || 0, sfarbe = cs.webkitTextStrokeColor;
        ctx.globalAlpha = Number(cs.opacity) || 0;
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
        function malen(s, x, y) {
          if (strich > 0 && !alpha0(sfarbe)) { ctx.lineWidth = strich; ctx.strokeStyle = sfarbe; ctx.strokeText(s, x, y); }
          if (!alpha0(fuell)) { ctx.fillStyle = fuell; ctx.fillText(s, x, y); }
        }
        var rg = document.createRange();
        if (cs.writingMode.indexOf('vertical') === 0) {
          // senkrecht gedreht (Englisch in der Leiste): Oberseite der Buchstaben nach rechts
          rg.selectNodeContents(t);
          var q = rg.getBoundingClientRect();
          ctx.save();
          ctx.translate(q.right - q.width * asc / (asc + desc), q.top);
          ctx.rotate(Math.PI / 2);
          malen(t.data, 0, 0);
          ctx.restore();
        } else {
          for (var i = 0; i < t.data.length; i++) {         // Zeichen für Zeichen dort, wo der Browser es gesetzt hat
            rg.setStart(t, i); rg.setEnd(t, i + 1);
            var z = rg.getBoundingClientRect();
            if (!z.width && !z.height) continue;
            malen(t.data[i], z.left, z.top + z.height * asc / (asc + desc));
          }
        }
        ctx.globalAlpha = 1;
      }
      function feldZeichnen(e) {
        var cs = getComputedStyle(e);
        if (cs.display === 'none' || cs.visibility === 'hidden') return false;
        var q = e.getBoundingClientRect();
        if (!q.width || !q.height) return false;
        if (!alpha0(cs.backgroundColor)) { ctx.fillStyle = cs.backgroundColor; ctx.fillRect(q.left, q.top, q.width, q.height); }
        return true;
      }
      var gezeichnet = '';
      function zeichnen(stufe, jetzt) {
        var W = document.documentElement.clientWidth || window.innerWidth, H = window.innerHeight, B = BL[stufe];
        var sc = G.wand.element(), sig = [stufe, W, H, sc.scrollTop, zaehler, document.documentElement.getAttribute('data-ton'), G.ton.index(), G.sprache,
          document.fonts ? document.fonts.status : '', Math.floor(jetzt / 250)].join('|');
        if (sig === gezeichnet) return;
        gezeichnet = sig;
        var cw = Math.ceil(W / B), ch = Math.ceil(H / B);
        if (cv.width !== cw) cv.width = cw;
        if (cv.height !== ch) cv.height = ch;
        cv.style.width = (cw * B) + 'px'; cv.style.height = (ch * B) + 'px';
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 1;
        ctx.fillStyle = getComputedStyle(document.body).backgroundColor;
        ctx.fillRect(0, 0, cw, ch);
        ctx.imageSmoothingEnabled = true;
        if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
        ctx.setTransform(1 / B, 0, 0, 1 / B, 0, 0);          // ab hier in CSS-Pixeln der Seite
        G.wand.jedeKachel(function (it, img, f, imFenster) {
          if (!imFenster) return;
          var k = null;
          for (var i = 0; i < kacheln.length; i++) if (kacheln[i].it === it) { k = kacheln[i]; break; }
          var im = k ? besteQuelle(k) : (img.complete && img.naturalWidth ? img : null);
          if (!im) return;                                     // (noch nichts da: der Platz bleibt leer wie auf der Seite)
          var q = it.el.getBoundingClientRect(), iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
          if (!iw || !ih || !q.width || !q.height) return;
          var s = Math.max(q.width / iw, q.height / ih), sw = q.width / s, sh = q.height / s;   // object-fit: cover
          ctx.drawImage(im, (iw - sw) / 2, (ih - sh) / 2, sw, sh, q.left, q.top, q.width, q.height);
        });
        // Leiste (PC) bzw. Menüknopf (Handy) – gehören zur Ansicht und werden mit gepixelt
        var nav = G.leiste.element();
        if (nav && feldZeichnen(nav)) {
          Array.prototype.forEach.call(nav.querySelectorAll('.l-feld'), function (f) {
            if (!feldZeichnen(f)) return;
            textZeichnen(f.querySelector('.l-umriss'));
            textZeichnen(f.querySelector('.l-voll'));
          });
        }
        var kn = G.leiste.knopf();
        if (kn && feldZeichnen(kn)) textZeichnen(kn.querySelector('.m-zeichen'));
        stand.leinwand = { w: cw, h: ch, B: B, stufe: stufe };
      }

      var lage = null, zahlAlt = null;
      function setzeLage() {
        var R = G.raster(), sp = Math.max(1, Math.min(R.n, T.logoSpalten || 2));
        var w = Math.min(R.innen, sp * R.spaltenB + (sp - 1) * R.abstand), h = w * (r.y1 - r.y0) / (r.x1 - r.x0);
        var x = R.rand + R.innen / 2 - w / 2, y = window.innerHeight / 2 - h / 2;
        var neu = x.toFixed(2) + ' ' + y.toFixed(2) + ' ' + w.toFixed(2);
        if (neu === lage) return;
        lage = neu;
        box.style.left = x + 'px'; box.style.top = y + 'px'; box.style.width = w + 'px'; box.style.height = h + 'px';
        stand.logo = { x: x, y: y, w: w, h: h, spalte: R.spaltenB, abstand: R.abstand };
        zahlAlt = null;
      }
      function zahlZeigen(prozent) {
        if (!T.zahl3 || prozent === zahlAlt) return;
        zahlAlt = prozent;
        stand.zahl = prozent + ' %';
        var z = zahlPfad(Z, prozent), Zi = Z.ziffern || {}, pz = Zi['%'];
        var sEinheit = stand.logo.w / (r.x1 - r.x0);
        var k = (T.zahlGroesse3 || 12) / sEinheit / Math.max(1, z.y1 - z.y0);
        var rechts = z.breite - (pz ? pz.v - pz.x1 : 0);
        var ty = r.y1 + (L.zahlAbstand3 != null ? L.zahlAbstand3 : 0.45) * (r.y1 - r.y0) - z.y0 * k;
        zahl.innerHTML = z.html;
        zahl.setAttribute('transform', 'translate(' + (r.x1 - rechts * k).toFixed(2) + ' ' + ty.toFixed(2) + ') scale(' + k.toFixed(5) + ')');
      }
      setzeLage();
      zeichnen(0, start);

      var voll = G.modus === 'voll';
      function anim(frames, ms, kurve) { return box.animate(frames, { duration: G.blende(ms), easing: kurve, fill: 'forwards' }); }
      var ein = anim(voll ? [{ opacity: 0, transform: 'scale(' + T.logoEinGroesse / 100 + ')' }, { opacity: 1, transform: 'none' }]
        : [{ opacity: 0 }, { opacity: 1 }], T.logoEin, C.kurveRein);
      ein.onfinish = function () { box.style.opacity = '1'; ein.cancel(); stand.logoEinFertig = Math.round(performance.now() - start); };

      return new Promise(function (aufloesen) {
        var anzeige = 0, letzt = start, phase = 'laden', t1 = 0, aufgeloest = false, stufe = 0;
        stand.stufe_0 = 0;
        function freigeben() { if (!aufgeloest) { aufgeloest = true; laeuft = false; document.documentElement.classList.remove('laedt'); aufloesen(); } }
        function schritt(jetzt) {
          if (!el.isConnected) { G.wand.stufen(null); freigeben(); return; }
          var dt = Math.max(0, jetzt - letzt);
          letzt = jetzt;
          setzeLage();
          if (phase === 'laden') {
            var e = echt(jetzt);
            var ziel = (jetzt - start) / T.fuellung;
            anzeige = G.fortschritt(anzeige, stand, e, ziel, dt);   // weich, nie voraus, Mindestdauer
            var neu = Math.min(N, Math.floor(anzeige * N + 1e-9));
            if (neu > stufe) { stufe = neu; stand['stufe_' + neu] = Math.round(jetzt - start); }
            stand.anzeige = anzeige; stand.echt = e; stand.stufe = stufe; stand.block = stufe < N ? BL[stufe] : 0;
            dunkel.style.opacity = ((T.abdunkeln - (T.abdunkeln - T.abdunkelnSchluss) * anzeige) / 100).toFixed(4);
            var pr = Math.floor(anzeige * 100 + 1e-9);
            zahlZeigen(pr);
            el.setAttribute('aria-valuenow', String(pr));
            if (stufe < N) zeichnen(stufe, jetzt);
            else if (ein.playState !== 'running') {
              // scharf: die Leinwand geht weg – darunter steht genau dieselbe Seite; Logo und Abdunklung blenden aus
              phase = stand.phase = 'aus'; t1 = jetzt; stand.vollAb = Math.round(jetzt - start); stand.ab_aus = stand.vollAb;
              stand.ruhe = G.wand.element().scrollTop;
              G.wand.stufen(null);
              if (cv.parentNode) cv.parentNode.removeChild(cv);
              stand.leinwand = null;
              ein.cancel(); box.style.opacity = '1';
              anim(voll ? [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(' + T.logoAusGroesse / 100 + ')' }]
                : [{ opacity: 1 }, { opacity: 0 }], T.logoAus, C.kurveRaus);
              dunkel.animate([{ opacity: dunkel.style.opacity }, { opacity: 0 }], { duration: G.blende(T.logoAus), easing: G.kurve.raus, fill: 'forwards' });
              el.classList.add('ls-durch');
              freigeben();
            }
          } else if (phase === 'aus') {
            if (jetzt - t1 >= G.blende(T.logoAus) + 20) { phase = stand.phase = 'ende'; stand.ab_ende = Math.round(jetzt - start); weg({ el: el }); return; }
          }
          requestAnimationFrame(schritt);
        }
        requestAnimationFrame(schritt);
      });
    }

    /** Variante 3a (Pixeln je Bild). aufbauen(haken) baut die Galerie mit dem Haken (G.wand.stufen + zeigen bzw.
        jedeKachel); schriften = Versprechen. Löst auf, sobald das Logo ausblendet (dann blendet die Leiste ein). */
    function zeigen3a(aufbauen, schriften) {
      if (!window.ARCH_SCHRIFTZUG) return Promise.resolve();
      laeuft = true;
      document.documentElement.classList.add('laedt');
      var T = zeiten(), Z = window.ARCH_SCHRIFTZUG, r = Z.rahmen, S = G.stufen.length;   // Stufen 0 … S-1, S = scharf
      var start = performance.now(), letzteAenderung = start;

      // --- Kacheln: jede zeigt höchstens die Stufe, die die Anzeige erlaubt UND die für sie geladen ist ---
      var kacheln = [], stufe = 0, angelegt = false;
      function zeigeKachel(k) {
        var w = 0;
        for (var j = Math.min(stufe, S); j >= 0; j--) if (k.da[j]) { w = j; break; }
        if (w === k.gezeigt) return;
        k.gezeigt = w;
        if (w === S) {
          k.img.src = k.scharf;
          k.img.classList.remove('ls-px');
          k.img._dekodiert = true;
          k.fertig(true);
        } else k.img.src = k.f.stufen[w];
      }
      function haken(it, img, f) {
        if (!f.stufen) return false;
        var k = { it: it, img: img, f: f, da: [true], gezeigt: -1, scharf: img.dataset.gross ? f.gross : f.klein };
        if (img.getAnimations) img.getAnimations().forEach(function (a) { a.cancel(); });
        G.welle.heraus([img]);
        img.classList.remove('vor-aufstieg');
        img.classList.add('ls-px');
        it.bereit = new Promise(function (ok) { k.fertig = ok; });
        kacheln.push(k);
        zeigeKachel(k);
        if (angelegt) laden(k, S);              // (später gebaut, z. B. nach einer Größenänderung: nur die scharfe Fassung)
        return true;
      }
      function laden(k, j) {
        return holen(j === S ? k.scharf : k.f.stufen[j]).then(function (ok) {
          letzteAenderung = performance.now();
          if (ok) { k.da[j] = true; zeigeKachel(k); }
          return ok;
        });
      }

      var api = G.ladeschirm;
      var stand = api._stand = { variante: '3a', anzeige: 0, echt: 0, phase: 'laden', start: start, n: 0, zahl: '', stufe: 0, stufen: S };
      aufbauen(haken);
      var sicht = [];
      G.wand.jedeKachel(function (it, img, f, imFenster) {
        for (var i = 0; i < kacheln.length; i++) if (kacheln[i].it === it) { kacheln[i].sicht = imFenster; if (imFenster) sicht.push(kacheln[i]); }
      });

      // --- Laden in Gruppen, nacheinander: Gruppe j = Stufe j der Kacheln im Fenster; Gruppe S = scharf für alle + Schriften
      var gruppen = [];
      for (var j = 1; j <= S; j++) gruppen.push({ j: j, n: 0, fertig: 0, gestartet: false });
      angelegt = true;
      stand.n = kacheln.length; stand.imFenster = sicht.length;
      function gruppeStarten(gi) {
        var g = gruppen[gi];
        if (!g || g.gestartet) return;
        g.gestartet = true; g.ab = performance.now();
        var liste = g.j === S ? kacheln.slice() : sicht;
        var vers = liste.map(function (k) { return laden(k, g.j); });
        if (g.j === S) vers.push(Promise.resolve(schriften));
        g.n = vers.length;
        if (!g.n) { gruppeStarten(gi + 1); return; }
        vers.forEach(function (p) { p.then(null, function () {}).then(function () { g.fertig++; letzteAenderung = performance.now(); if (g.fertig === g.n) gruppeStarten(gi + 1); }); });
        setTimeout(function () { gruppeStarten(gi + 1); }, 2500);       // eine hängende Datei hält die nächste Stufe nicht auf
      }
      gruppeStarten(0);
      function echt(jetzt) {
        if (jetzt - start > L.sicherung) return 1;
        var e = 0;
        gruppen.forEach(function (g) { e += g.gestartet ? (g.n ? g.fertig / g.n : 1) : 0; });
        e /= gruppen.length;
        if (e >= 0.85 && jetzt - letzteAenderung > 4000) return 1;
        return e;
      }

      // --- Bühne: Abdunklung und Logo (eine Fläche, nur Füllung) ---
      var el = G.el('div', 'ladeschirm ls-v3');
      el.setAttribute('role', 'progressbar');
      el.setAttribute('aria-label', G.t('studio'));
      el.setAttribute('aria-valuemin', '0'); el.setAttribute('aria-valuemax', '100'); el.setAttribute('aria-valuenow', '0');
      var dunkel = G.el('div', 'ls-dunkel');
      dunkel.style.opacity = String(T.abdunkeln / 100);                   // vom ersten Bild an abgedunkelt
      el.appendChild(dunkel);
      var box = G.el('div', 'ls-logo');
      var svg = svgEl('svg', { 'class': 'ls-svg3', viewBox: r.x0 + ' ' + r.y0 + ' ' + (r.x1 - r.x0) + ' ' + (r.y1 - r.y0), preserveAspectRatio: 'none', 'aria-hidden': 'true', focusable: 'false' });
      svg.appendChild(svgEl('path', { 'class': 'ls-flaeche', d: Z.d + (Z.punkt ? Z.punkt.d : '') }));
      var zahl = svgEl('g', { 'class': 'ls-zahl3' });
      svg.appendChild(zahl);
      box.appendChild(svg);
      box.style.opacity = '0';
      el.appendChild(box);
      document.body.appendChild(el);

      var lage = null;
      function setzeLage() {
        var R = G.raster(), sp = Math.max(1, Math.min(R.n, T.logoSpalten || 2));
        var w = Math.min(R.innen, sp * R.spaltenB + (sp - 1) * R.abstand), h = w * (r.y1 - r.y0) / (r.x1 - r.x0);
        var x = R.rand + R.innen / 2 - w / 2, y = window.innerHeight / 2 - h / 2;
        var neu = x.toFixed(2) + ' ' + y.toFixed(2) + ' ' + w.toFixed(2);
        if (neu === lage) return;
        lage = neu;
        box.style.left = x + 'px'; box.style.top = y + 'px'; box.style.width = w + 'px'; box.style.height = h + 'px';
        stand.logo = { x: x, y: y, w: w, h: h, spalte: R.spaltenB, abstand: R.abstand };
        zahlAlt = null;
      }
      var zahlAlt = null;
      function zahlZeigen(prozent) {
        if (!T.zahl3 || prozent === zahlAlt) return;
        zahlAlt = prozent;
        stand.zahl = prozent + ' %';
        var z = zahlPfad(Z, prozent), Zi = Z.ziffern || {}, pz = Zi['%'];
        var sEinheit = stand.logo.w / (r.x1 - r.x0);                         // px je Schrift-Einheit des Logos
        var k = (T.zahlGroesse3 || 12) / sEinheit / Math.max(1, z.y1 - z.y0);
        var rechts = z.breite - (pz ? pz.v - pz.x1 : 0);                      // rechte Kante der Tinte des %
        var ty = r.y1 + (L.zahlAbstand3 != null ? L.zahlAbstand3 : 0.45) * (r.y1 - r.y0) - z.y0 * k;
        zahl.innerHTML = z.html;
        zahl.setAttribute('transform', 'translate(' + (r.x1 - rechts * k).toFixed(2) + ' ' + ty.toFixed(2) + ') scale(' + k.toFixed(5) + ')');
      }
      setzeLage();

      var voll = G.modus === 'voll';
      function anim(frames, ms, kurve) {
        return box.animate(frames, { duration: G.blende(ms), easing: kurve, fill: 'forwards' });
      }
      var ein = anim(voll ? [{ opacity: 0, transform: 'scale(' + T.logoEinGroesse / 100 + ')' }, { opacity: 1, transform: 'none' }]
        : [{ opacity: 0 }, { opacity: 1 }], T.logoEin, C.kurveRein);
      ein.onfinish = function () { box.style.opacity = '1'; ein.cancel(); stand.logoEinFertig = Math.round(performance.now() - start); };

      return new Promise(function (aufloesen) {
        var anzeige = 0, letzt = start, phase = 'laden', t1 = 0, aufgeloest = false;
        function freigeben() { if (!aufgeloest) { aufgeloest = true; laeuft = false; document.documentElement.classList.remove('laedt'); aufloesen(); } }
        function schritt(jetzt) {
          if (!el.isConnected) { G.wand.stufen(null); freigeben(); return; }
          var dt = Math.max(0, jetzt - letzt);
          letzt = jetzt;
          setzeLage();
          if (phase === 'laden') {
            var e = echt(jetzt);
            var ziel = (jetzt - start) / T.fuellung;
            anzeige = G.fortschritt(anzeige, stand, e, ziel, dt);   // weich, nie voraus, Mindestdauer
            var neu = Math.min(S, Math.floor(anzeige * S + 1e-9));
            if (neu !== stufe) { stufe = neu; stand['stufe_' + neu] = Math.round(jetzt - start); kacheln.forEach(zeigeKachel); }
            stand.anzeige = anzeige; stand.echt = e; stand.stufe = stufe;
            dunkel.style.opacity = ((T.abdunkeln - (T.abdunkeln - T.abdunkelnSchluss) * anzeige) / 100).toFixed(4);
            var pr = Math.floor(anzeige * 100 + 1e-9);
            zahlZeigen(pr);
            el.setAttribute('aria-valuenow', String(pr));
            if (anzeige >= 1 && ein.playState !== 'running') {
              phase = stand.phase = 'aus'; t1 = jetzt; stand.vollAb = Math.round(jetzt - start); stand.ab_aus = stand.vollAb;
              G.wand.stufen(null);
              ein.cancel(); box.style.opacity = '1';
              anim(voll ? [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(' + T.logoAusGroesse / 100 + ')' }]
                : [{ opacity: 1 }, { opacity: 0 }], T.logoAus, C.kurveRaus);
              dunkel.animate([{ opacity: dunkel.style.opacity }, { opacity: 0 }], { duration: G.blende(T.logoAus), easing: G.kurve.raus, fill: 'forwards' });
              el.classList.add('ls-durch');
              freigeben();
            }
          } else if (phase === 'aus') {
            if (jetzt - t1 >= G.blende(T.logoAus) + 20) { phase = stand.phase = 'ende'; stand.ab_ende = Math.round(jetzt - start); weg({ el: el }); return; }
          }
          requestAnimationFrame(schritt);
        }
        requestAnimationFrame(schritt);
      });
    }

    /* =================== Variante 4: das Menüquadrat wird zum Ladebalken =================== */

    /** Variante 4 (Standard). Grund im Seitenton, keine Bilder, kein Logo; unten rechts das Menüquadrat an seinem Platz,
        noch ohne 選. Mit dem echten Fortschritt wird es nach LINKS länger (rechte Kante fest, Höhe bleibt): 0 % = Quadrat,
        100 % = linke Kante so weit vom linken Rand wie das Quadrat vom rechten. Darin die Prozentzahl (Taipei Sans TC,
        Ziffern gleicher Breite), linksbündig an der wandernden linken Kante. Fertig: die Zahl blendet kurz aus, der Balken
        zieht sich weich auslaufend zurück aufs Quadrat, im Quadrat erscheint 選 und die Bilder tauchen auf (das Versprechen
        löst dann auf). Fortschritt wie 1 und 2: am echten Vorladen, nie rückwärts, nie voraus, Mindestdauer, Sicherungen. */
    function zeigen4(vorrat) {
      laeuft = true;
      document.documentElement.classList.add('laedt');
      var T = zeiten(), Z = window.ARCH_SCHRIFTZUG;
      var n = vorrat.length, fertig = 0, start = performance.now(), letzteAenderung = start;
      vorrat.forEach(function (p) {
        var f = function () { fertig++; letzteAenderung = performance.now(); };
        Promise.resolve(p).then(f, f);
      });
      function echt(jetzt) {
        if (!n || jetzt - start > L.sicherung) return 1;
        var e = fertig / n;
        if (e >= 0.85 && jetzt - letzteAenderung > 4000) return 1;
        return e;
      }
      var el = G.el('div', 'ladeschirm ls-v4');
      el.setAttribute('role', 'progressbar');
      el.setAttribute('aria-label', G.t('studio'));
      el.setAttribute('aria-valuemin', '0'); el.setAttribute('aria-valuemax', '100'); el.setAttribute('aria-valuenow', '0');
      var balken = G.el('div', 'ls4-balken'), mass = G.el('div', 'ls4-mass');
      var svg = svgEl('svg', { 'class': 'ls4-zahl', 'aria-hidden': 'true', focusable: 'false' });
      var zahl = svgEl('g', {});
      svg.appendChild(zahl);
      balken.appendChild(svg);
      el.appendChild(mass); el.appendChild(balken);
      document.body.appendChild(el);
      var api = G.ladeschirm;
      var stand = api._stand = { variante: 4, anzeige: 0, echt: 0, phase: 'fuellung', start: start, n: n, zahl: '', balken: null };
      return new Promise(function (aufloesen) {
        var anzeige = 0, letzt = start, phase = 'fuellung', t1 = start, zahlAlt = null, aufgeloest = false, breiteSchluss = 0;
        function freigeben() { if (!aufgeloest) { aufgeloest = true; laeuft = false; document.documentElement.classList.remove('laedt'); aufloesen(); } }
        function phaseSetzen(p, jetzt) { phase = p; t1 = jetzt; stand.phase = p; stand['ab_' + p] = Math.round(jetzt - start); }
        /** Maße jetzt: Kantenlänge, rechte Kante, Ziel der linken Kante (wie das Quadrat vom rechten Rand). */
        function masse() {
          var W = document.documentElement.clientWidth || window.innerWidth;
          var k = balken.offsetHeight, rechts = W - balken.getBoundingClientRect().right, links = mass.getBoundingClientRect().left;
          return { W: W, k: k, rechts: rechts, links: links, max: Math.max(k, W - rechts - links) };
        }
        function zahlZeigen(prozent, m) {
          if (prozent === zahlAlt && m.k === zahlAlt_k) return;
          zahlAlt = prozent; zahlAlt_k = m.k;
          stand.zahl = prozent + ' %';
          var z = zahlPfad(Z, prozent), h = m.k * (T.balkenZahlGroesse || 0.24), k = h / Math.max(1, z.y1 - z.y0);
          var pad = Math.round(m.k * 0.22);
          svg.setAttribute('width', String(Math.ceil(z.breite * k + 2)));
          svg.setAttribute('height', String(m.k));
          svg.style.left = pad + 'px';
          zahl.innerHTML = z.html;
          zahl.setAttribute('transform', 'translate(0 ' + (m.k / 2 - (z.y0 + z.y1) / 2 * k).toFixed(2) + ') scale(' + k.toFixed(5) + ')');
          el.setAttribute('aria-valuenow', String(prozent));
        }
        var zahlAlt_k = 0;
        function breite(b, m) { balken.style.width = b.toFixed(2) + 'px'; stand.balken = { breite: b, links: m.W - m.rechts - b, k: m.k, rechts: m.rechts, ziel: m.links }; }
        function schritt(jetzt) {
          if (!el.isConnected) { freigeben(); return; }
          var dt = Math.max(0, jetzt - letzt), m = masse(), u;
          letzt = jetzt;
          if (phase === 'fuellung') {
            var e = echt(jetzt);
            anzeige = G.fortschritt(anzeige, stand, e, (jetzt - start) / T.fuellung, dt);   // weich, nie voraus, Mindestdauer
            stand.anzeige = anzeige; stand.echt = e; stand.fertig = fertig;
            breite(m.k + anzeige * (m.max - m.k), m);
            zahlZeigen(Math.floor(anzeige * 100 + 1e-9), m);
            if (anzeige >= 1) { phaseSetzen('zahlAus', jetzt); stand.vollAb = Math.round(jetzt - start); }
          } else if (phase === 'zahlAus') {
            breite(m.max, m);
            u = G.blende(T.balkenZahlAus) ? Math.min(1, (jetzt - t1) / G.blende(T.balkenZahlAus)) : 1;
            svg.style.opacity = String(1 - G.kurveFn('raus')(u));
            if (u >= 1) { svg.style.visibility = 'hidden'; breiteSchluss = m.max; phaseSetzen('zurueck', jetzt); }
          } else if (phase === 'zurueck') {
            // rechte Kante fest, zügig, aber weich auslaufend (Zusammenziehen)
            var d = G.bewegung(T.balkenZurueck) || G.blende(T.balkenZurueck);
            u = d ? Math.min(1, (jetzt - t1) / d) : 1;
            var w = G.kurveFn('zusammen')(u);
            if (G.modus === 'reduziert') {                   // Bewegung reduzieren: nur blenden – darunter liegt schon das Quadrat
              balken.style.opacity = String(1 - G.kurveFn('raus')(u));
              if (u >= 1) breite(m.k, m);
            } else breite(breiteSchluss + (m.k - breiteSchluss) * w, m);
            if (u >= 1) {
              phaseSetzen('ende', jetzt);
              // 選 erscheint im Quadrat (das echte Quadrat liegt genau darunter), gleichzeitig tauchen die Bilder auf
              if (G.istQuadrat()) { G.leiste.zeichenAus(false); weg({ el: el }); }
              else {                                         // alte Leiste: das Quadrat blendet aus, die Leiste ein
                el.classList.add('ls-durch');
                G.animiere(balken, [{ opacity: 1 }, { opacity: 0 }], { duration: G.aus(G.blende(T.balkenZeichenEin || 250)), easing: G.kurve.raus, fill: 'forwards' })
                  .then(function () { weg({ el: el }); }, function () { weg({ el: el }); });
              }
              freigeben();
              return;
            }
          }
          requestAnimationFrame(schritt);
        }
        requestAnimationFrame(schritt);
      });
    }

    /* =================== Variante 5: Logo „unprofessional · ▪ · studio“ (Standard) =================== */

    /** Variante 5. Logo in Satoshi als Vektor (js/logo.js): oben „unprofessional“, genau in der Bildschirmmitte allein der
        Punkt (Quadrat bzw. Rechteck), unten „studio“ – beide Wörter gleich groß, gleich weit vom oberen bzw. unteren Rand.
        Nur zwei Farben (der gewählte Anthrazit-Ton und Weiß; im hellen Modus getauscht: Seitenton statt Weiß).
        Schalter 1 (schrift5): 'schreiben' = Zeichen nacheinander, hart · 'wirbeln' = jedes Zeichen hat von Anfang an
          seinen festen Platz (so breit wie der Endbuchstabe), dort wechseln zufällige Buchstaben, bis der richtige steht;
          die Plätze rasten nacheinander von links nach rechts ein.
        Schalter 2 (richtung5):
          'zoom' – weißer Grund, Schrift und Quadrat im Seitenton. Keine Zahl: das Erscheinen IST der Fortschritt (ehrlich,
            nie voraus, Mindestdauer, Sicherungen); erst wenn alles geladen ist, steht der Name ganz da. Dann zoomt das
            Quadrat auf (erst langsam, dann schneller), bis es den ganzen Bildschirm füllt = Seitenhintergrund. Danach
            tauchen die Bilder auf, gleichzeitig erscheint der Menüknopf mit 選.
          'rechteck' – Grund im Seitenton, Schrift weiß, der Punkt ein weißes Rechteck im Seitenverhältnis des Fensters.
            Die Schrift erscheint in ihrer Mindestzeit; dann wächst das Rechteck mittig im Takt des echten Ladens, bis es
            rundherum den Randabstand des Menüknopfs hat (= 100 %); die Prozentzahl steht in seiner rechten unteren Ecke
            (dort, wo der Knopf sitzt) und wird von ihm beschnitten. Bei 100 %: Zahl aus, die rechte untere Ecke bleibt
            fest, das Rechteck zieht sich auf den Menüknopf zusammen; dahinter tauchen die Bilder auf, im Knopf erscheint 選.
        Ohne js/logo.js läuft Variante 4. */
    function zeigen5(vorrat) {
      var LG = window.ARCH_LOGO;
      if (!LG || !LG.schnitte) return zeigen4(vorrat);
      laeuft = true;
      document.documentElement.classList.add('laedt');
      var T = zeiten(), richtung = T.richtung5, zoom = richtung !== 'rechteck', fenster = richtung === 'fenster';
      var art = T.schrift5, wirbeln = art === 'wirbeln', auftauchen = art === 'auftauchen', wirbelArt = T.wirbelArt5;
      var SN = LG.schnitte[T.schnitt5] || LG.schnitte.bold || LG.schnitte[Object.keys(LG.schnitte)[0]], GL = SN.glyphen;
      var Z = window.ARCH_SCHRIFTZUG;
      var n = vorrat.length, fertig = 0, start = performance.now(), letzteAenderung = start;
      vorrat.forEach(function (p) {
        var f = function () { fertig++; letzteAenderung = performance.now(); };
        Promise.resolve(p).then(f, f);
      });
      // KEINE Zeit-Obergrenze: das Quadrat geht erst auf, wenn der Vorrat (Kacheln im ersten Bildschirm + 2 Reihen, Schriften)
      // wirklich da ist – nie ein leerer oder halbleerer Bildschirm (ein Bild mit Fehler zählt als fertig)
      function echt() { return n ? fertig / n : 1; }
      var el = G.el('div', 'ladeschirm ls-v5 ls5-' + richtung);
      el.setAttribute('role', 'progressbar');
      el.setAttribute('aria-label', G.t('studio'));
      el.setAttribute('aria-valuemin', '0'); el.setAttribute('aria-valuemax', '100'); el.setAttribute('aria-valuenow', '0');
      var mass = G.el('div', 'ls5-mass');                      // misst den Randabstand des Menüknopfs (links/oben, mit sicherem Bereich)
      var svg = svgEl('svg', { 'class': 'ls5-schrift', 'aria-hidden': 'true', focusable: 'false' });
      var defs = svgEl('defs', {}), kennung = 'ls5c' + (++nr) + '-';
      svg.appendChild(defs);
      var punkt = G.el('div', 'ls5-punkt');
      // Auftrag v4: Knopf als Kreis → der Punkt im Logo ist ebenfalls ein Kreis, Zoom und Fenster wachsen aus ihm
      var kreis = zoom && G.istKreis();
      if (kreis) punkt.classList.add('ls5-kreis');
      var zsvg = svgEl('svg', { 'class': 'ls5-zahl', 'aria-hidden': 'true', focusable: 'false' }), zahl = svgEl('g', {});
      zsvg.appendChild(zahl);
      if (!zoom) punkt.appendChild(zsvg);
      el.appendChild(mass); el.appendChild(svg); el.appendChild(punkt);
      document.body.appendChild(el);

      // Plätze: jedes Zeichen ein fester Platz (Vorschub des Endbuchstabens); der Punkt ist Platz Nummer 14
      var plaetze = [], zeilen = LG.woerter.map(function (wort, zi) {
        var x = 0, z = { breite: 0, y0: Infinity, y1: -Infinity, x0: 0, x1: 0, plaetze: [] };
        Array.prototype.forEach.call(wort, function (ch, i) {
          var g = GL[ch];
          var pl = { ch: ch, x: x, v: g.v, zeile: zi, el: svgEl('path', { d: '' }), zeigt: null, versatz: null };
          z.plaetze.push(pl);
          z.y0 = Math.min(z.y0, g.y0); z.y1 = Math.max(z.y1, g.y1);
          if (i === 0) z.x0 = g.x0;
          if (i === wort.length - 1) z.x1 = x + g.x1;
          x += g.v;
        });
        return z;
      });
      zeilen[0].plaetze.forEach(function (p) { plaetze.push(p); });
      var PUNKT = plaetze.length; plaetze.push({ punkt: true });
      zeilen[1].plaetze.forEach(function (p) { plaetze.push(p); });
      // jeder Buchstabe in einer eigenen Gruppe; beim Auftauchen schneidet ihre Box (clipPath) unten ab
      plaetze.forEach(function (p, i) {
        if (!p.el) return;
        p.gruppe = svgEl('g', {});
        if (auftauchen) {
          var cp = svgEl('clipPath', { id: kennung + i, clipPathUnits: 'userSpaceOnUse' });
          p.box = svgEl('rect', { x: 0, y: 0, width: 0, height: 0 });
          cp.appendChild(p.box); defs.appendChild(cp);
          p.gruppe.setAttribute('clip-path', 'url(#' + kennung + i + ')');
        }
        p.gruppe.appendChild(p.el);
        svg.appendChild(p.gruppe);
      });
      // Wirbeln: zufällige Buchstaben, die in den Platz passen (nicht breiter als der Endbuchstabe – nichts ragt hinaus)
      var VORRAT = Object.keys(GL);
      plaetze.forEach(function (p) {
        if (p.punkt) return;
        p.pool = VORRAT.filter(function (c) { return GL[c].v <= p.v + 0.5 && c !== p.ch; });
        if (!p.pool.length) p.pool = [p.ch];
      });
      var N = plaetze.length;

      var api = G.ladeschirm;
      var stand = api._stand = { variante: 5, richtung: T.richtung5, schrift: T.schrift5, schnitt: T.schnitt5, wirbelArt: wirbelArt, kreis: kreis, anzeige: 0, echt: 0,
        phase: 'schrift', start: start, n: n, zahl: '', gezeigt: 0, plaetze: [], punkt: null, rechteck: null };

      /** Lage jetzt (px): Schriftgröße, Zeilen, Punkt, Ziel des Rechtecks (Randabstand des Knopfs), der Knopf selbst. */
      function lage() {
        var W = document.documentElement.clientWidth || window.innerWidth, H = window.innerHeight;
        var kn = G.leiste.knopf().getBoundingClientRect(), mr = mass.getBoundingClientRect();
        if (!kn.width) {                                   // alte Leiste: der Knopf ist nicht da – seine Maße aus G.mass
          var q = G.mass().q;
          kn = { left: W - q.rand - q.knopf, top: H - q.rand - q.knopf, right: W - q.rand, bottom: H - q.rand, width: q.knopf, height: q.knopf };
        }
        var re = W - kn.right, un = H - kn.bottom, li = mr.left, ob = mr.top;
        var z0 = zeilen[0], tw = z0.x1 - z0.x0;
        var px = G.istHandy() ? W - li - re : W * T.breite5;
        var s = px / tw;
        var a = Math.max(H * T.rand5, T.randMin5 * Math.max(re, un));
        var ip = SN.ipunkt, d = Math.max(2, (ip.y1 - ip.y0) * s * T.punkt5);
        var pw = d, ph = d;
        if (!zoom) { if (W >= H) pw = d * W / H; else ph = d * H / W; }
        var zy0 = zeilen.map(function (z) { return z.y0; }), zy1 = zeilen.map(function (z) { return z.y1; });
        var y = [a - z0.y0 * s, H - a - zeilen[1].y1 * s], pm = H / 2;   // PC: Tinte oben bei a, unten bei H − a, Punkt in der Mitte
        if (G.istHandy()) {
          // Handy: die Abstände richten sich nach der BREITE – ein kompakter Block, senkrecht mittig: Wort, Abstand, Punkt,
          // Abstand, Wort; Abstand je Ebene = ebenenHandy5 × Schriftgröße, der Punkt genau in der Mitte zwischen den Wörtern
          var em = 1000 * s, g = T.ebenenHandy5 * em, z1 = zeilen[1];
          var h0 = (z0.y1 - z0.y0) * s, h1 = (z1.y1 - z1.y0) * s, ganz = h0 + g + ph + g + h1, oben = (H - ganz) / 2;
          y = [oben - z0.y0 * s, oben + h0 + g + ph + g - z1.y0 * s];
          pm = oben + h0 + g + ph / 2;
          a = oben;
        }
        return { W: W, H: H, s: s, a: a, re: re, un: un, li: li, ob: ob, k: kn.width, kn: kn,
          y: y,
          x: zeilen.map(function (z) { return W / 2 - (z.x0 + z.x1) / 2 * s; }),
          zy0: zy0, zy1: zy1,
          punkt: { l: W / 2 - pw / 2, t: pm - ph / 2, r: W / 2 + pw / 2, b: pm + ph / 2 },
          ziel: { l: li, t: ob, r: W - re, b: H - un } };
      }
      var M = null, gross = '';
      function setzen(m) {
        var k = m.W + 'x' + m.H + ':' + m.s.toFixed(4);
        if (k === gross) return;
        gross = k;
        svg.setAttribute('width', String(m.W)); svg.setAttribute('height', String(m.H));
        svg.setAttribute('viewBox', '0 0 ' + m.W + ' ' + m.H);
        stand.plaetze = [];
        plaetze.forEach(function (p) {
          if (p.punkt) return;
          p.ox = m.x[p.zeile] + p.x * m.s; p.oy = m.y[p.zeile];
          // Box (Auftauchen): so breit wie der Platz (und die Tinte des Endbuchstabens), von der höchsten Oberlänge bis zur
          // tiefsten Unterlänge der Zeile; darunter ist der Buchstabe unsichtbar
          var g = GL[p.ch], rand = 0.02 * 1000 * m.s;
          p.bx = { l: p.ox + Math.min(0, g.x0) * m.s - rand, r: p.ox + Math.max(p.v, g.x1) * m.s + rand,
            t: p.oy + m.zy0[p.zeile] * m.s - rand, b: p.oy + m.zy1[p.zeile] * m.s + rand };
          if (p.box) { p.box.setAttribute('x', p.bx.l.toFixed(2)); p.box.setAttribute('y', p.bx.t.toFixed(2));
            p.box.setAttribute('width', (p.bx.r - p.bx.l).toFixed(2)); p.box.setAttribute('height', (p.bx.b - p.bx.t).toFixed(2)); }
          stand.plaetze.push({ ch: p.ch, x0: p.ox, x1: p.ox + p.v * m.s, zeile: p.zeile, y: p.oy, box: p.bx });
          p.zeigt = null; p.versatz = null;                  // neu zeichnen
        });
        stand.groesse = { s: m.s, a: m.a, schrift: 1000 * m.s, y: m.y.slice(), ziel: m.ziel, punkt: m.punkt };
      }
      function zeichen(p, ch, versatz) {
        versatz = versatz || 0;
        if (p.zeigt === ch && p.versatz === versatz) return;
        if (p.zeigt !== ch) p.el.setAttribute('d', ch ? GL[ch].d : '');
        p.zeigt = ch; p.versatz = versatz;
        if (!ch) return;
        var g = GL[ch], dx = (p.v - g.v) / 2;                // zufällige Buchstaben mittig im Platz
        p.el.setAttribute('transform', 'translate(' + (p.ox + dx * M.s).toFixed(2) + ' ' + (p.oy + versatz).toFixed(2) + ') scale(' + M.s.toFixed(5) + ')');
      }
      function rechteck(r) {
        punkt.style.left = r.l.toFixed(2) + 'px'; punkt.style.top = r.t.toFixed(2) + 'px';
        punkt.style.width = Math.max(0, r.r - r.l).toFixed(2) + 'px'; punkt.style.height = Math.max(0, r.b - r.t).toFixed(2) + 'px';
        stand.rechteck = { l: r.l, t: r.t, r: r.r, b: r.b };
      }
      /** Schrift – Taktung für alle drei Arten: wann das nächste Zeichen STARTET, hängt am Anteil f (Zoom/Fenster: echter
          Ladefortschritt; Rechteck: Mindestzeit): Zeichen i startet ab f ≥ i / (N − 1) – das letzte erst bei 100 %. Die
          Bewegung jedes Zeichens ist immer gleich (Auftauchen: auftauchen5 ms, ease-out; Wirbeln: wirbelDauer5 ms bis zum
          Einrasten, erst dann darf das nächste starten; Schreibmaschine: hart). → true, wenn der Name ganz steht. */
      var starts = [], naechstes = 0, takt = -1;
      function fest(i, jetzt) { return starts[i] != null && (!wirbeln || jetzt - starts[i] >= T.wirbelDauer5); }
      function schrift(f, jetzt) {
        while (naechstes < N && f + 1e-9 >= (N > 1 ? naechstes / (N - 1) : 1) && (!wirbeln || !naechstes || fest(naechstes - 1, jetzt))) {
          starts[naechstes] = jetzt; stand['start_' + naechstes] = Math.round(jetzt - start); naechstes++;
        }
        var tk = Math.floor((jetzt - start) / Math.max(16, T.wirbelTakt)), neuerTakt = tk !== takt;
        takt = tk;
        var dauer = Math.max(1, G.bewegung(T.auftauchen5) || 1), fertig = true, ersterOffen = naechstes;
        plaetze.forEach(function (p, i) {
          var los = starts[i] != null, u = los ? Math.min(1, (jetzt - starts[i]) / dauer) : 0;
          var off = 0;
          if (auftauchen) {
            var bh = p.punkt ? (M.punkt.b - M.punkt.t) : (p.bx.b - p.bx.t);
            off = los ? (1 - G.kurveFn('rein')(u)) * bh : bh;   // von unten aus dem Schlitz herauf, nur Bewegung
            if (los && u < 1) fertig = false;
          }
          var zeigen = los;
          if (wirbeln && los && !fest(i, jetzt)) fertig = false;
          if (p.punkt) {
            var sichtbar = auftauchen ? los : (wirbeln ? fest(i, jetzt) : los);
            punkt.style.visibility = sichtbar ? 'visible' : 'hidden';
            if (auftauchen) {
              punkt.style.transform = off > 0.01 ? 'translateY(' + off.toFixed(2) + 'px)' : '';
              punkt.style.clipPath = off > 0.01 ? 'inset(0 0 ' + off.toFixed(2) + 'px 0)' : '';
            }
            return;
          }
          if (wirbeln) {
            var dreht = (los && !fest(i, jetzt)) || (!los && (wirbelArt === 'alle' || (wirbelArt === 'naechster' && i === ersterOffen)));
            if (dreht) { if (neuerTakt || !p.zeigt || p.zeigt === p.ch) zeichen(p, p.pool[Math.floor(Math.random() * p.pool.length)]); }
            else zeichen(p, los ? p.ch : '');
            return;
          }
          zeichen(p, zeigen ? p.ch : '', off);
        });
        stand.gezeigt = naechstes;
        return naechstes >= N && fertig;
      }
      var zahlAlt = null;
      function zahlZeigen(prozent, m) {
        var bx = m.k, z = Z ? zahlPfad(Z, prozent) : null;
        if (!z) return;
        var h = bx * (T.zahlGroesse5 || 0.24), k = h / Math.max(1, z.y1 - z.y0), w = z.breite * k;
        // in einem Feld von der Größe des Knopfs in der rechten unteren Ecke des Rechtecks, mittig – bei 100 % genau dort,
        // wo der Knopf sitzt (das Rechteck beschneidet die Zahl)
        var r = stand.rechteck;
        zsvg.style.left = ((r.r - r.l) - bx / 2 - w / 2 - 1).toFixed(2) + 'px';   // (1 px Luft links und rechts im SVG)
        zsvg.style.top = ((r.b - r.t) - bx).toFixed(2) + 'px';
        if (prozent === zahlAlt && zsvg._k === bx) return;
        zahlAlt = prozent; zsvg._k = bx;
        stand.zahl = prozent + ' %';
        zsvg.setAttribute('width', String(Math.ceil(w + 2))); zsvg.setAttribute('height', String(Math.ceil(bx)));
        zahl.innerHTML = z.html;
        zahl.setAttribute('transform', 'translate(1 ' + (bx / 2 - (z.y0 + z.y1) / 2 * k).toFixed(2) + ') scale(' + k.toFixed(5) + ')');
        el.setAttribute('aria-valuenow', String(prozent));
      }

      /** Loch (Fenster) im Ladebildschirm: alles außer dem Rechteck r bleibt (evenodd). */
      function loch(r, m) {
        var W = m.W + 2, H = m.H + 2, f = function (v) { return v.toFixed(2) + 'px'; };
        var innen = f(r.l) + ' ' + f(r.t) + ', ' + f(r.r) + ' ' + f(r.t) + ', ' + f(r.r) + ' ' + f(r.b) + ', ' + f(r.l) + ' ' + f(r.b) + ', ' + f(r.l) + ' ' + f(r.t);
        if (kreis) {                                   // rundes Loch (Vieleck mit 72 Ecken – bei dieser Größe glatt)
          var cx = (r.l + r.r) / 2, cy = (r.t + r.b) / 2, rr = (r.r - r.l) / 2, pk = [];
          for (var i = 0; i <= 72; i++) { var w = -Math.PI / 2 + i * Math.PI * 2 / 72; pk.push(f(cx + rr * Math.cos(w)) + ' ' + f(cy + rr * Math.sin(w))); }
          innen = pk.join(', ');
        }
        el.style.clipPath = 'polygon(evenodd, -2px -2px, ' + W + 'px -2px, ' + W + 'px ' + H + 'px, -2px ' + H + 'px, -2px -2px, ' + innen + ')';
      }
      // Fenster: das Versprechen löst schon beim Öffnen des Fensters auf (die Bilder tauchen auf); api.nachher() löst auf,
      // wenn das Fenster alles füllt (dann erscheint der Menüknopf mit 選)
      api._nachher = new Promise(function (ok) { api._nachherFertig = ok; });
      if (!fenster) api._nachherFertig();

      return new Promise(function (aufloesen) {
        var anzeige = 0, letzt = start, phase = 'schrift', t1 = start, aufgeloest = false, schluss = null, start5 = null;
        function freigeben() { if (!aufgeloest) { aufgeloest = true; laeuft = false; document.documentElement.classList.remove('laedt'); aufloesen(); } }
        function phaseSetzen(p, jetzt) { phase = p; t1 = jetzt; stand.phase = p; stand['ab_' + p] = Math.round(jetzt - start); }
        function schritt(jetzt) {
          if (!el.isConnected) { freigeben(); return; }
          var dt = Math.max(0, jetzt - letzt), u, m = lage();
          letzt = jetzt; M = m;
          setzen(m);
          if (phase === 'schrift') {
            rechteck(m.punkt);
            if (zoom) {
              // das Erscheinen IST der Fortschritt: weich dem echten Stand hinterher (nie voraus, Mindestdauer)
              var e = echt(jetzt);
              anzeige = G.fortschritt(anzeige, stand, e, (jetzt - start) / T.fuellung, dt);
              stand.anzeige = anzeige; stand.echt = e; stand.fertig = fertig;
              el.setAttribute('aria-valuenow', String(Math.floor(anzeige * 100 + 1e-9)));
              if (schrift(anzeige, jetzt)) { stand.vollAb = Math.round(jetzt - start); phaseSetzen('halten', jetzt); }
            } else {
              u = T.schriftZeit5 ? (jetzt - start) / G.blende(T.schriftZeit5 || 1) : 1;
              if (schrift(Math.min(1, u), jetzt)) { phaseSetzen('wachsen', jetzt); zahlZeigen(0, m); }   // die Zahl steht ab dem ersten Bild des Wachsens
            }
          } else if (phase === 'halten') {
            schrift(1, jetzt); rechteck(m.punkt);
            if (jetzt - t1 >= G.blende(T.halten5)) {
              punkt.style.transform = ''; punkt.style.clipPath = '';
              // Start von Zoom/Fenster: das Quadrat genau dort messen, wo es im letzten Ladebild steht (Lage und Größe) –
              // die Bewegung beginnt exakt dort und wächst um seine Mitte (am Handy liegt der Punkt nicht in der
              // Bildschirmmitte, sondern zwischen den Wörtern)
              var qs = punkt.getBoundingClientRect(), qe = el.getBoundingClientRect();
              start5 = qs.width ? { l: qs.left - qe.left, t: qs.top - qe.top, r: qs.right - qe.left, b: qs.bottom - qe.top } : m.punkt;
              stand.start5 = start5;
              phaseSetzen(fenster ? 'fenster' : 'zoom', jetzt);
              if (fenster) freigeben();                     // Fenster: dahinter beginnen die Bilder schon jetzt aufzutauchen
            }
          } else if (phase === 'fenster') {
            // Das Quadrat wird zum FENSTER: seine Füllung blendet sofort weg, durch das Loch sieht man die echte Seite (sie
            // bewegt sich nicht); das Fenster wächst, bis es den ganzen Bildschirm füllt. Schrift außerhalb bleibt stehen,
            // bis das Fenster sie überdeckt (das Loch schneidet den ganzen Ladebildschirm aus).
            var df = G.bewegung(T.fenster5), fa = G.blende(T.fensterAus5);
            punkt.style.opacity = String(1 - G.kurveFn('raus')(fa ? Math.min(1, (jetzt - t1) / fa) : 1));
            var rf;
            if (!df) {                                       // Bewegung reduzieren: der Ladebildschirm blendet nur aus
              u = Math.min(1, (jetzt - t1) / Math.max(1, G.blende(T.fenster5)));
              el.style.opacity = String(1 - G.kurveFn('raus')(u));
              rf = start5;
            } else {
              u = Math.min(1, (jetzt - t1) / df);
              var cxf = (start5.l + start5.r) / 2, cyf = (start5.t + start5.b) / 2;
              var f0 = start5.r - start5.l, f1 = kreis ? 2 * Math.hypot(Math.max(cxf, m.W - cxf), Math.max(cyf, m.H - cyf)) + 4
                : 2 * Math.max(cxf, m.W - cxf, cyf, m.H - cyf) + 4;
              var ff = f0 + (f1 - f0) * G.kurveFn('wandel')(u);
              rf = { l: cxf - ff / 2, t: cyf - ff / 2, r: cxf + ff / 2, b: cyf + ff / 2 };
            }
            rechteck(rf);
            loch(rf, m);
            stand.fenster = { l: rf.l, t: rf.t, r: rf.r, b: rf.b };
            if (u >= 1) {
              phaseSetzen('ende', jetzt);
              weg({ el: el });                               // das Fenster füllt alles – darunter ist die Seite schon da
              if (api._nachherFertig) api._nachherFertig();
              return;
            }
          } else if (phase === 'zoom') {
            // das Quadrat zoomt auf, bis es den ganzen Bildschirm füllt (Breite/Höhe in px – immer scharf, keine Lücken)
            var dz = G.bewegung(T.zoom5);
            u = dz ? Math.min(1, (jetzt - t1) / dz) : 1;
            var cx = (start5.l + start5.r) / 2, cy = (start5.t + start5.b) / 2, d0 = start5.r - start5.l;
            var d1 = kreis ? 2 * Math.hypot(Math.max(cx, m.W - cx), Math.max(cy, m.H - cy)) + 4   // Kreis: bis zur fernsten Ecke
              : 2 * Math.max(cx, m.W - cx, cy, m.H - cy) + 4;   // um die gemessene Mitte, bis alles bedeckt ist
            if (!dz && G.modus === 'reduziert') {         // Bewegung reduzieren: nur blenden
              var tb = G.blende(T.zoom5);
              u = Math.min(1, (jetzt - t1) / tb);
              rechteck({ l: 0, t: 0, r: m.W, b: m.H });
              punkt.style.opacity = String(G.kurveFn('rein')(u));
            } else {
              var dd = d0 + (d1 - d0) * G.kurveFn('zoom')(u);
              rechteck({ l: cx - dd / 2, t: cy - dd / 2, r: cx + dd / 2, b: cy + dd / 2 });
            }
            if (u >= 1) {
              phaseSetzen('ende', jetzt);
              weg({ el: el });                               // der Grund ist jetzt überall der Seitenton – darunter dieselbe Farbe
              freigeben();
              return;
            }
          } else if (phase === 'wachsen') {
            var e2 = echt(jetzt);
            anzeige = G.fortschritt(anzeige, stand, e2, (jetzt - t1) / Math.max(1, T.wachsen5), dt, 'w');
            stand.anzeige = anzeige; stand.echt = e2; stand.fertig = fertig;
            var p0 = m.punkt, zz = m.ziel;
            rechteck({ l: p0.l + (zz.l - p0.l) * anzeige, t: p0.t + (zz.t - p0.t) * anzeige, r: p0.r + (zz.r - p0.r) * anzeige, b: p0.b + (zz.b - p0.b) * anzeige });
            zahlZeigen(Math.floor(anzeige * 100 + 1e-9), m);
            if (anzeige >= 1) { stand.vollAb = Math.round(jetzt - start); phaseSetzen('zahlAus', jetzt); }
          } else if (phase === 'zahlAus') {
            rechteck(m.ziel); zahlZeigen(100, m);
            u = G.blende(T.zahlAus5) ? Math.min(1, (jetzt - t1) / G.blende(T.zahlAus5)) : 1;
            zsvg.style.opacity = String(1 - G.kurveFn('raus')(u));
            if (u >= 1) {
              zsvg.style.visibility = 'hidden';
              schluss = m.ziel;
              phaseSetzen('zusammen', jetzt);
              el.classList.add('ls-durch');                   // dahinter tauchen die Bilder auf
              freigeben();
            }
          } else if (phase === 'zusammen') {
            // rechte untere Ecke fest; die anderen Ecken ziehen sich zügig, aber weich auf den Menüknopf zusammen
            var dzs = G.bewegung(T.zusammen5), kn = m.kn;
            u = dzs ? Math.min(1, (jetzt - t1) / dzs) : 1;
            if (!dzs && G.modus === 'reduziert') {
              u = Math.min(1, (jetzt - t1) / G.blende(T.zusammen5));
              rechteck(schluss);
              punkt.style.opacity = String(1 - G.kurveFn('raus')(u));
            } else {
              var w2 = G.kurveFn('zusammen')(u);
              rechteck({ l: schluss.l + (kn.left - schluss.l) * w2, t: schluss.t + (kn.top - schluss.t) * w2, r: schluss.r + (kn.right - schluss.r) * w2, b: schluss.b + (kn.bottom - schluss.b) * w2 });
            }
            if (u >= 1) {
              phaseSetzen('ende', jetzt);
              if (G.istQuadrat()) { G.leiste.zeichenAus(false); weg({ el: el }); }
              else G.animiere(punkt, [{ opacity: 1 }, { opacity: 0 }], { duration: G.aus(G.blende(T.zeichenEin5 || 250)), easing: G.kurve.raus, fill: 'forwards' })
                .then(function () { weg({ el: el }); }, function () { weg({ el: el }); });
              return;
            }
          }
          requestAnimationFrame(schritt);
        }
        requestAnimationFrame(schritt);
      });
    }

    function weg(B) {
      if (B.el.parentNode) B.el.parentNode.removeChild(B.el);
      document.documentElement.classList.remove('laedt');
    }

    return {
      /** Kommt der Ladebildschirm? (config.js → ladeschirm.an; ohne Animationen nie) */
      noetig: function () { return !!(L.an && window.ARCH_SCHRIFTZUG && G.modus !== 'aus'); },
      laeuft: function () { return laeuft || !!document.querySelector('.ladeschirm'); },
      zeigen: zeigen,
      zeigen3: zeigen3,
      zeigen3a: zeigen3a,
      zeigen4: zeigen4,
      zeigen5: zeigen5,
      /** Ladebildschirm 5 „Fenster“: löst auf, wenn das Fenster den ganzen Bildschirm füllt (sonst sofort). */
      nachher: function () { return G.ladeschirm._nachher || Promise.resolve(); },
      variante: variante,
      hinweise: hinweise,
      bloecke: bloecke,
      zeiten: zeiten,
      schluessel: SCHLUESSEL.concat(SCHALTER5)
    };
  })();
})();
