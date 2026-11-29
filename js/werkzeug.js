/* Werkzeuge unten links – klein und unaufdringlich, nur zum Ausprobieren (config.js → werkzeuge.an = false blendet
   sie komplett aus). Ein kleiner Knopf öffnet die Tafel:
     Ton        hell · 1 · 2 · 3 · 4 (dunkle Töne; mit Palette „bisher“ der Anthrazit-Ton)
     Palette    Fontshare · bisher, dazu beide Farben der aktiven Palette (gilt überall)
     Sprache    中 · EN
     Abstand    10 · 20 · 30 · 40 px (Bildabstand, Seitenrand, Abstand zwischen den Projektblöcken)
     Navigation neu (Galerie als Zuhause, Standard) · alt (4 Reiter); Knopf unten · alte Leiste rechts (nur alt, PC)
     關於 Satz  Zeilenabstand, Zeichenabstand, Größe der Einleitung (live)
     Übergang   Einblenden (Standard) · Umsortieren (bisher) – Galerie ↔ Projekt
     Form       Quadrat/Rechteck (Standard) · Kreis/Pille – Knopf samt Leiste, beide mit Symbolen; Kreis: Randabstand, Schatten
     Pille      Glas (Standard, wie gauge) · deckend; Unschärfe und Deckkraft des Glases live
     Schrift    je Bereich (Menü/Pille, Projektnamen, Texte) Noto Sans TC · Noto Serif TC · Taipei, Light/Regular/Medium
     Scrollen   Mausrad weich an/aus (Anzeige: zuletzt erkannt Mausrad oder Trackpad)
     Laden      Ladebildschirm 5 / 4 / 1 / 2 / 3 / 3a, Schalter von 5 (Schrift, Richtung, Schnitt), Zeiten, Größen, Blöcke und die Abdunklung (3), Zahl an/aus (3),
                Hinweis, wenn 3 nicht wie gewählt laufen kann (z. B. Stufen-Fassungen fehlen), „erneut abspielen“
     Handy      Vorschau im Handyrahmen: Größe, 2 oder 3 Bildspalten
   Alles wirkt sofort, ohne Neuladen, und bleibt beim Neuladen erhalten (js/kern.js → G.wahl, G.ton, Sprache).
   Die Beschriftung ist deutsch: die Werkzeuge sind für die Gestaltung, nicht für Besucher. */
(function () {
  'use strict';
  var G = window.G, C = G.C;

  G.werkzeug = (function () {
    var el, knopf, tafel, reihen = {}, aktualisierer = [];
    var SYM_REGLER = '<line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/>';

    function reihe(name, titel) {
      var r = G.el('div', 'wz-reihe wz-' + name);
      r.appendChild(G.el('span', 'wz-titel', titel));
      var k = G.el('div', 'wz-knoepfe');
      r.appendChild(k);
      tafel.appendChild(r);
      reihen[name] = k;
      return k;
    }
    /** Knopfgruppe: werte = [[wert, beschriftung]], ist() = aktueller Wert, setzen(wert). */
    function gruppe(ziel, werte, ist, setzen, cls) {
      var bs = werte.map(function (w) {
        var b = G.el('button', 'wz-knopf' + (cls ? ' ' + cls : ''), w[1]);
        b.type = 'button';
        b.addEventListener('click', function (e) { e.stopPropagation(); setzen(w[0]); zeichnen(); });
        ziel.appendChild(b);
        return { b: b, w: w[0] };
      });
      aktualisierer.push(function () {
        var jetzt = ist();
        bs.forEach(function (x) { var an = x.w === jetzt; x.b.classList.toggle('an', an); x.b.setAttribute('aria-pressed', an ? 'true' : 'false'); });
      });
    }
    /** Zahlenfeld für einen Wert aus G.wahl (Standard: ms; opt = { einheit, schritt, max }). */
    function zahl(ziel, schluessel, titel, opt) {
      opt = opt || {};
      var lab = G.el('label', 'wz-zahl');
      lab.appendChild(G.el('span', null, titel));
      var inp = G.el('input');
      inp.type = 'number'; inp.min = '0'; inp.max = String(opt.max || 20000); inp.step = String(opt.schritt || 50);
      inp.addEventListener('input', function () {
        var v = Number(inp.value);
        if (!(opt.schritt < 1)) v = Math.round(v);
        if (v >= 0 && inp.value !== '') G.wahl.set(schluessel, v);
        else if (opt.leer && inp.value === '') G.wahl.set(schluessel, null);
      });
      inp.addEventListener('click', function (e) { e.stopPropagation(); });
      lab.appendChild(inp);
      lab.appendChild(G.el('span', 'wz-einheit', opt.einheit != null ? opt.einheit : 'ms'));
      ziel.appendChild(lab);
      aktualisierer.push(function () { if (document.activeElement !== inp) { var w = G.wahl.get(schluessel); inp.value = w == null ? '' : w; } });
    }
    /** Textfeld für einen Wert aus G.wahl (z. B. die Blockgrößen „64 32 16 8 4“): zeigen(wert) → Text, lesen(text) → Wert. */
    function text(ziel, schluessel, titel, einheit, zeigen, lesen) {
      var lab = G.el('label', 'wz-zahl wz-text');
      lab.appendChild(G.el('span', null, titel));
      var inp = G.el('input');
      inp.type = 'text'; inp.spellcheck = false; inp.autocomplete = 'off';
      inp.addEventListener('change', function () { G.wahl.set(schluessel, lesen(inp.value)); inp.value = zeigen(G.wahl.get(schluessel)); });
      inp.addEventListener('click', function (e) { e.stopPropagation(); });
      lab.appendChild(inp);
      lab.appendChild(G.el('span', 'wz-einheit', einheit));
      ziel.appendChild(lab);
      aktualisierer.push(function () { if (document.activeElement !== inp) inp.value = zeigen(G.wahl.get(schluessel)); });
    }
    function zeichnen() { aktualisierer.forEach(function (f) { f(); }); }
    function offen(an) {
      el.classList.toggle('offen', an);
      knopf.setAttribute('aria-expanded', an ? 'true' : 'false');
      tafel.hidden = !an;
      try { localStorage.setItem('arch-werkzeuge-offen', an ? '1' : ''); } catch (e) {}
      if (an) zeichnen();
    }

    function bauen() {
      el = G.el('div', 'werkzeug');
      el.setAttribute('role', 'region');
      el.setAttribute('aria-label', 'Werkzeuge');
      tafel = G.el('div', 'wz-tafel');
      tafel.hidden = true;
      el.appendChild(tafel);
      knopf = G.el('button', 'wz-auf');
      knopf.type = 'button';
      knopf.title = 'Werkzeuge';
      knopf.setAttribute('aria-label', 'Werkzeuge');
      knopf.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true" focusable="false">' + SYM_REGLER + '</svg>';
      knopf.addEventListener('click', function (e) { e.stopPropagation(); offen(tafel.hidden); });
      el.appendChild(knopf);
      el.addEventListener('click', function (e) { e.stopPropagation(); });
      el.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !tafel.hidden) { e.stopPropagation(); offen(false); knopf.focus(); } });

      // Ton
      var tw = [['hell', 'hell']];
      for (var i = 0; i < G.ton.anzahl(); i++) tw.push([i, String(i + 1)]);
      gruppe(reihe('ton', 'Ton'), tw,
        function () { return G.ton.dunkel() ? G.ton.index() : 'hell'; },
        function (w) { if (w === 'hell') { if (G.ton.dunkel()) G.ton.hell(); } else G.ton.waehlen(w); });
      // Palette: Fontshare (Standard) oder bisher – und ihre beiden Farben live (gilt überall)
      var pr = reihe('palette', 'Palette');
      gruppe(pr, [['fontshare', 'Fontshare'], ['bisher', 'bisher']],
        function () { return G.ton.palette().name; },
        function (w) { G.wahl.set('palette', w); });
      [['Dunkel', 'dunkel'], ['Hell', 'hell']].forEach(function (x) {
        var lab = G.el('label', 'wz-zahl wz-farbe');
        lab.appendChild(G.el('span', null, x[1]));
        var inp = G.el('input');
        inp.type = 'color';
        var schl = function () { return 'farbe' + (G.ton.palette().name === 'bisher' ? 'Bisher' : 'Fontshare') + x[0]; };
        inp.addEventListener('input', function () { G.wahl.set(schl(), inp.value); });
        inp.addEventListener('click', function (e) { e.stopPropagation(); });
        lab.appendChild(inp);
        var zurueck = G.el('button', 'wz-knopf wz-klein', '↺');
        zurueck.type = 'button'; zurueck.title = 'Farbe aus config.js';
        zurueck.addEventListener('click', function (e) { e.stopPropagation(); G.wahl.set(schl(), ''); zeichnen(); });
        lab.appendChild(zurueck);
        pr.appendChild(lab);
        aktualisierer.push(function () { if (document.activeElement !== inp) inp.value = G.ton.palette()[x[1]]; });
      });

      // Sprache
      gruppe(reihe('sprache', 'Sprache'), [['zh', '中'], ['en', 'EN']],
        function () { return G.sprache; },
        function (w) { G.app.spracheSetzen(w); });
      // Abstand
      gruppe(reihe('abstand', 'Abstand'), [[10, '10'], [20, '20'], [30, '30'], [40, '40']],
        function () { return Number(G.wahl.get('abstand')); },
        function (w) { G.wahl.set('abstand', w); });

      // Navigation (Auftrag v4): neu = die Galerie ist das Zuhause (Menü 作品 · 關於 · 聯絡, Projektansicht nur ein Projekt);
      // alt = die 4 Reiter wie bisher (作品 = alle Projekte untereinander) – dort auch die alte Leiste rechts
      var nr = reihe('nav', 'Navigation');
      gruppe(nr, [['neu', 'neu'], ['alt', 'alt (4 Reiter)']],
        function () { return G.navNeu() ? 'neu' : 'alt'; },
        function (w) { if (w === G.wahl.get('nav')) return; G.leiste.menue(false); G.wahl.set('nav', w); navNeuLaden(); });
      gruppe(nr, [['quadrat', 'Knopf unten'], ['leiste', 'alte Leiste (nur alt)']],
        function () { return G.wahl.get('navigation') === 'leiste' ? 'leiste' : 'quadrat'; },
        function (w) { G.leiste.menue(false); G.wahl.set('navigation', w); });
      // 關於 – Satz (Korrektur v4): Zeilenabstand, Zeichenabstand, Größe der Einleitung
      var ur = reihe('ueberSatz', '關於 Satz');
      zahl(ur, 'ueberZeile', 'Zeilenabstand', { einheit: '× Schrift', schritt: 0.05, max: 4 });
      zahl(ur, 'ueberZeichen', 'Zeichenabstand', { einheit: 'em', schritt: 0.01, max: 0.5 });
      zahl(ur, 'ueberEinleitung', 'Einleitung', { einheit: '× Schrift', schritt: 0.02, max: 2 });
      // Übergang Galerie ↔ Projekt (Korrektur v4): Einblenden (nur das angeklickte Bild gleitet) oder Umsortieren (bisher)
      gruppe(reihe('uebergang', 'Übergang'), [['einblenden', 'Einblenden'], ['umsortieren', 'Umsortieren']],
        function () { return G.wahl.get('uebergang') === 'umsortieren' ? 'umsortieren' : 'einblenden'; },
        function (w) { G.wahl.set('uebergang', w); });
      // Knopf: Kreis mit Symbolen (Standard) oder das bisherige Quadrat mit 選; Pille: Glas (wie gauge) oder deckend
      var fr = reihe('form', 'Form');
      gruppe(fr, [['quadrat', 'Quadrat/Rechteck'], ['kreis', 'Kreis/Pille']],
        function () { return G.istKreis() ? 'kreis' : 'quadrat'; },
        function (w) { G.leiste.menue(false); G.wahl.set('knopfForm', w); });
      zahl(fr, 'kreisAbstand', 'Kreis: Randabstand', { einheit: '× bisher', schritt: 0.1, max: 5 });
      zahl(fr, 'kreisSchatten', 'Kreis: Schatten', { einheit: '0–1', schritt: 0.02, max: 1 });
      var pr2 = reihe('pille', 'Pille');
      gruppe(pr2, [['glas', 'Glas'], ['deckend', 'deckend']],
        function () { return G.wahl.get('pille') === 'deckend' ? 'deckend' : 'glas'; },
        function (w) { G.wahl.set('pille', w); });
      zahl(pr2, 'glasUnschaerfe', 'Unschärfe', { einheit: 'px', schritt: 1, max: 60 });
      zahl(pr2, 'glasDeckkraft', 'Deckkraft', { einheit: '0–1', schritt: 0.02, max: 1 });
      // Schrift (Auftrag v4, Nachtrag A): je Bereich Noto Sans TC / Noto Serif TC / Taipei Sans TC / 源樣明體 GenYoMin /
      // 源雲明體 GenWanMin (TW), dazu die Strichstärke
      var sr2 = reihe('schrift', 'Schrift');
      [['fMenue', 'Menü'], ['fName', 'Projektnamen (auch am Knopf)'], ['fText', 'Texte (關於/聯絡/Liste)']].forEach(function (x) {
        var r = G.el('div', 'wz-knoepfe-innen');
        r.appendChild(G.el('span', 'wz-beschr', x[1]));
        sr2.appendChild(r);
        gruppe(sr2, [['sans', 'Noto Sans'], ['serif', 'Noto Serif'], ['taipei', 'Taipei'], ['genyo', '源樣明體'], ['genwan', '源雲明體']],
          function () { return G.wahl.get(x[0]); }, function (w) { G.wahl.set(x[0], w); }, 'wz-klein');
        gruppe(sr2, [[300, 'Light'], [400, 'Regular'], [500, 'Medium']],
          function () { return Number(G.wahl.get(x[0] + 'W')); }, function (w) { G.wahl.set(x[0] + 'W', w); }, 'wz-klein');
      });
      sr2.appendChild(G.el('span', 'wz-unter', 'Taipei gibt es nur in Bold. Logo bleibt Satoshi Bold.'));
      /** Navigation umgeschaltet: neu laden (Ansichten und Adressen sind je Fassung anders gebaut) – an derselben Stelle
          wäre es unnötig kompliziert; die Wahl bleibt gemerkt. */
      function navNeuLaden() { setTimeout(function () { location.href = location.pathname + location.search; }, 60); }

      // Menü: ein Zeichen je Bereich (圖 · 案 · 人 · 聯) oder zwei (圖集 · 作品 · 關於 · 聯絡) – nur Modus 中
      gruppe(reihe('menuezeichen', 'Menü'), [[1, '1 Zeichen'], [2, '2 Zeichen']],
        function () { return Number(G.wahl.get('menueZeichen')) === 2 ? 2 : 1; },
        function (w) { G.wahl.set('menueZeichen', w); });
      // aktiver Bereich: Rahmen (Standard) oder Umriss (bisher); Einrückung und Linie des Rahmens live
      var ar = reihe('aktiv', 'aktiv');
      gruppe(ar, [['rahmen', 'Rahmen'], ['umriss', 'Umriss']],
        function () { return G.wahl.get('aktivArt') === 'umriss' ? 'umriss' : 'rahmen'; },
        function (w) { G.wahl.set('aktivArt', w); });
      zahl(ar, 'rahmenEin', 'Einrückung', { einheit: 'px', schritt: 1, max: 30 });
      zahl(ar, 'rahmenLinie', 'Linie', { einheit: 'px', schritt: 0.5, max: 10 });

      // 作品: Projektnamen über den Blöcken an/aus; ohne Namen etwas größerer Abstand zwischen den Blöcken
      var wr = reihe('projektnamen', 'Projektnamen in 作品');
      gruppe(wr, [[true, 'an'], [false, 'aus']],
        function () { return G.wahl.get('projektnamen') !== false; },
        function (w) { G.wahl.set('projektnamen', w); });
      zahl(wr, 'abstandOhneTitel', 'ohne: Blockabstand', { einheit: '× Abstand', schritt: 0.5, max: 20 });
      // … Handy und PC getrennt, gleiche Einheit (leer = Wert darüber; im Export 15 / 20 aus config.js → export)
      zahl(wr, 'blockabstandHandy', 'Blockabstand Handy', { einheit: '× Abstand (leer = wie oben)', schritt: 0.5, max: 40, leer: true });
      zahl(wr, 'blockabstandPc', 'Blockabstand PC', { einheit: '× Abstand (leer = wie oben)', schritt: 0.5, max: 40, leer: true });

      // Großansicht: Größe des Ladequadrats (erscheint, wenn ein großes Bild länger als ~0,15 s lädt)
      var gr = reihe('grossansicht', 'Großansicht');
      zahl(gr, 'ladeQuadrat', 'Ladequadrat', { einheit: '× Knopf', schritt: 0.05, max: 4 });

      // Scrollen: Mausrad weich an/aus; dazu, was zuletzt erkannt wurde (Mausrad oder Trackpad) – zum Prüfen am eigenen Gerät
      var sr = reihe('scrollen', 'Scrollen');
      gruppe(sr, [[true, 'Mausrad weich'], [false, 'aus']],
        function () { return G.wahl.get('weich') !== false; },
        function (w) { G.wahl.set('weich', w); });
      var erkannt = G.el('span', 'wz-erkannt');
      sr.appendChild(erkannt);
      var erkannt0 = null;
      setInterval(function () {
        var a = G.weich && G.weich.letzteArt;
        if (a === erkannt0 || tafel.hidden) return;
        erkannt0 = a;
        erkannt.textContent = a ? 'zuletzt: ' + (a === 'rad' ? 'Mausrad' : 'Trackpad') : '';
      }, 300);

      // Ladebildschirm: Zeiten (wirken beim nächsten Abspielen) und „erneut abspielen“
      var lz = reihe('laden', 'Laden');
      gruppe(lz, [[5, 'Ladebildschirm 5'], [4, '4'], [1, '1'], [2, '2'], [3, '3'], ['3a', '3a']],
        function () { return G.ladeschirm.zeiten().variante; },
        function (w) { G.wahl.set('variante', w); });
      // Warum Ladebildschirm 3 nicht so läuft wie gewählt (z. B. Stufen-Fassungen fehlen) – deutlich, nie stillschweigend
      var hinweis = G.el('div', 'wz-hinweis');
      hinweis.setAttribute('role', 'status');
      lz.appendChild(hinweis);
      var hinweis0 = null;
      function hinweisZeigen() {
        var h = G.ladeschirm.hinweise(), t = h.join('\n');
        if (t === hinweis0) return;
        hinweis0 = t;
        hinweis.textContent = '';
        h.forEach(function (x) { hinweis.appendChild(G.el('p', null, '⚠ ' + x)); });
        hinweis.hidden = !h.length;
        knopf.classList.toggle('wz-warnung', !!h.length);
      }
      aktualisierer.push(hinweisZeigen);
      setInterval(hinweisZeigen, 1000);
      zahl(lz, 'fuellung', 'Laden mindestens');
      lz.appendChild(G.el('span', 'wz-unter', '5 · unprofessional ▪ studio (Satoshi)'));
      function schalter(titel, schl, werte) {
        var r = G.el('div', 'wz-knoepfe-innen');
        r.appendChild(G.el('span', 'wz-beschr', titel));
        lz.appendChild(r);
        gruppe(r, werte, function () { return G.ladeschirm.zeiten()[schl]; }, function (w) { G.wahl.set(schl, w); });
      }
      schalter('Schrift', 'schrift5', [['auftauchen', 'Auftauchen'], ['schreiben', 'Schreibm.'], ['wirbeln', 'Wirbeln']]);
      schalter('Wirbeln', 'wirbelArt5', [['aktuell', 'nur aktueller'], ['naechster', '+ nächster'], ['alle', 'alle']]);
      schalter('Richtung', 'richtung5', [['fenster', 'Fenster'], ['zoom', 'Zoom'], ['rechteck', 'Rechteck']]);
      schalter('Schnitt', 'schnitt5', [['regular', 'Regular'], ['medium', 'Medium'], ['bold', 'Bold'], ['black', 'Black']]);
      zahl(lz, 'breite5', 'unprofessional (PC)', { einheit: '× Fenster', schritt: 0.01, max: 1 });
      zahl(lz, 'ebenenHandy5', 'Handy: Ebenenabstand', { einheit: '× Schrift', schritt: 0.05, max: 3 });
      zahl(lz, 'rand5', 'PC: Abstand oben/unten', { einheit: '× Höhe', schritt: 0.01, max: 0.4 });
      zahl(lz, 'randMin5', '… mindestens', { einheit: '× Knopfrand', schritt: 0.25, max: 10 });
      zahl(lz, 'punkt5', 'Punkt', { einheit: '× i-Punkt', schritt: 0.05, max: 5 });
      zahl(lz, 'auftauchen5', 'Auftauchen: je Buchstabe');
      zahl(lz, 'wirbelTakt', 'Wirbeln: Wechsel alle');
      zahl(lz, 'wirbelDauer5', 'Wirbeln: je Platz mind.');
      zahl(lz, 'fensterAus5', 'Fenster: Füllung weg');
      zahl(lz, 'fenster5', 'Fenster: wächst');
      zahl(lz, 'halten5', 'Zoom: Name steht');
      zahl(lz, 'zoom5', 'Zoom: Quadrat zoomt auf');
      zahl(lz, 'schriftZeit5', 'Rechteck: Schrift in');
      zahl(lz, 'wachsen5', 'Rechteck: wächst mindestens');
      zahl(lz, 'zahlGroesse5', 'Zahl Höhe', { einheit: '× Knopf', schritt: 0.01, max: 0.6 });
      zahl(lz, 'zahlAus5', 'Zahl blendet aus');
      zahl(lz, 'zusammen5', 'Zusammenziehen');
      zahl(lz, 'zeichenEin5', '選 erscheint');
      lz.appendChild(G.el('span', 'wz-unter', '4 · das Menüquadrat wird zum Ladebalken'));
      zahl(lz, 'balkenZahlAus', 'Zahl blendet aus');
      zahl(lz, 'balkenZurueck', 'Balken zurück aufs Quadrat');
      zahl(lz, 'balkenZeichenEin', '選 erscheint');
      zahl(lz, 'balkenZahlGroesse', 'Zahl Höhe', { einheit: '× Quadrat', schritt: 0.01, max: 0.6 });
      lz.appendChild(G.el('span', 'wz-unter', '3 · Logo über der ganzen Ansicht als EIN Pixelraster'));
      text(lz, 'bloecke', 'Blöcke', 'px', function (v) { return G.ladeschirm.bloecke(v).join(' '); }, function (t) { return G.ladeschirm.bloecke(t); });
      lz.appendChild(G.el('span', 'wz-unter', '3 und 3a · Logo'));
      zahl(lz, 'logoEin', 'Logo blendet ein');
      zahl(lz, 'logoEinGroesse', '… von Größe', { einheit: '%', schritt: 1, max: 300 });
      zahl(lz, 'logoAus', 'Logo blendet aus');
      zahl(lz, 'logoAusGroesse', '… auf Größe', { einheit: '%', schritt: 1, max: 300 });
      zahl(lz, 'logoSpalten', 'Logo so breit wie', { einheit: 'Spalten', schritt: 0.25, max: 5 });
      zahl(lz, 'abdunkeln', 'Abdunkeln am Anfang', { einheit: '%', schritt: 1, max: 100 });
      zahl(lz, 'abdunkelnSchluss', 'Abdunkeln bei 100 %', { einheit: '%', schritt: 1, max: 100 });
      var zr = G.el('div', 'wz-knoepfe-innen');
      zr.appendChild(G.el('span', 'wz-beschr', 'Prozentzahl'));
      lz.appendChild(zr);
      gruppe(zr, [[false, 'aus'], [true, 'an']],
        function () { return G.wahl.get('zahl3') === true; },
        function (w) { G.wahl.set('zahl3', w); });
      zahl(lz, 'zahlGroesse3', 'Zahl Höhe', { einheit: 'px', schritt: 1, max: 80 });
      lz.appendChild(G.el('span', 'wz-unter', '3a · jedes Bild für sich gepixelt (frühere Fassung)'));
      lz.appendChild(G.el('span', 'wz-unter', '1 · Umriss, Füllung, kleine Zahl'));
      zahl(lz, 'einblenden', 'Name blendet ein');
      zahl(lz, 'zahlWeg', 'Zahl verschwindet');
      zahl(lz, 'pause', 'Pause danach');
      zahl(lz, 'ausblenden', 'Name blendet aus');
      lz.appendChild(G.el('span', 'wz-unter', '2 · große Zahl, dann die Wörter'));
      zahl(lz, 'luecke', 'Lücke nach der Zahl');
      zahl(lz, 'wort', 'je Wort');
      var nochmal = G.el('button', 'wz-knopf breit wz-nochmal', 'Ladebildschirm erneut abspielen');
      nochmal.type = 'button';
      nochmal.addEventListener('click', function (e) {
        e.stopPropagation();
        if (G.vorschau && G.vorschau.offen()) G.vorschau.senden({ art: 'nochmal' });
        else G.app.ladeschirmNochmal();
      });
      lz.appendChild(nochmal);
      var std = G.el('button', 'wz-knopf breit', 'Werte zurück auf config.js');
      std.type = 'button';
      std.addEventListener('click', function (e) {
        e.stopPropagation();
        G.ladeschirm.schluessel.forEach(function (k) { G.wahl.set(k, G.wahl.standard(k)); });
        zeichnen();
      });
      lz.appendChild(std);

      G.ton.beiWechsel(zeichnen);
      document.body.appendChild(el);
      var war = false;
      try { war = localStorage.getItem('arch-werkzeuge-offen') === '1'; } catch (e) {}
      offen(war);
    }

    return {
      init: function () { if (G.werkzeugeAn() && !G.imRahmen) bauen(); },
      /** weitere Reihen (Ladebildschirm, Handy-Vorschau) hängen sich hier an */
      reihe: function (name, titel) { return el ? reihe(name, titel) : null; },
      gruppe: function (ziel, werte, ist, setzen, cls) { if (ziel) gruppe(ziel, werte, ist, setzen, cls); },
      zahl: function (ziel, k, t) { if (ziel) zahl(ziel, k, t); },
      zeichnen: function () { if (el) zeichnen(); },
      verbergen: function (an) { if (el) el.classList.toggle('verborgen', !!an); },
      element: function () { return el; }
    };
  })();
})();
