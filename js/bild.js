/* Großansicht: ein Klick auf ein Bild in 作品 öffnet es groß (es wächst aus seinem Platz). Blättern immer innerhalb des
   Projekts in der festgelegten Reihenfolge; als letzte Seite die Textseite (falls es einen Text gibt) – lesbar groß,
   langer Text scrollt. Deutliche Pfeile, Pfeiltasten, Esc, großes X, Klick daneben schließt. Unten klein Projektname
   und Position (z. B. 3 / 12). */
(function () {
  'use strict';
  var G = window.G, C = G.C, B = C.bild;

  G.bild = (function () {
    var el, grund, buehne, knZurueck, knVor, knZu, schild, schildName, schildZahl;
    var offen = false, pi = -1, idx = 0, aktuell = null;

    function seiten() {
      if (pi < 0) return [];
      var p = G.projekte[pi], l = p.bilder.map(function (f) { return { art: 'bild', f: f }; });
      if (G.hatText(p)) l.push({ art: 'text', p: p });
      return l;
    }
    function rahmen() {
      var W = window.innerWidth, H = window.innerHeight, handy = G.istHandy();
      var seite = handy ? 10 : Math.max(112, Math.round(W * 0.075));
      var oben = handy ? 70 : 36, unten = handy ? 92 : 96;
      return { W: W, H: H, seite: seite, oben: oben, maxB: W - 2 * seite, maxH: H - oben - unten };
    }
    function masse(s) {
      var R = rahmen(), b, h;
      if (s.art === 'text') { b = Math.min(R.maxB, 860); h = R.maxH; }
      else { b = Math.min(R.maxB, R.maxH * s.f.v); h = b / s.f.v; }
      return { width: Math.round(b), height: Math.round(h), left: Math.round((R.W - b) / 2), top: Math.round(R.oben + (R.maxH - h) / 2) };
    }
    function platzieren(fig) {
      var m = masse(fig._s);
      fig.style.left = m.left + 'px'; fig.style.top = m.top + 'px';
      fig.style.width = m.width + 'px'; fig.style.height = m.height + 'px';
      return m;
    }
    function figur(s) {
      var fig;
      if (s.art === 'text') {
        fig = G.el('div', 'b-text');
        fig._s = s;
        var inhalt = G.el('div', 'b-text-inhalt');
        inhalt.tabIndex = 0;                         // mit Tastatur scrollbar
        G.textBauen(s.p, inhalt, true);
        fig.appendChild(inhalt);
        platzieren(fig);
        return fig;
      }
      var f = s.f;
      fig = G.el('div', 'b-bild');
      fig._s = s;
      platzieren(fig);
      var zoomEl = G.el('div', 'b-zoom');          // nur diese Ebene wird beim Zoomen vergrößert (nie die Seite)
      fig.appendChild(zoomEl);
      fig._zoom = zoomEl;
      var klein = new Image();
      klein.className = 'b-klein'; klein.alt = ''; klein.src = f.klein;
      zoomEl.appendChild(klein);
      var gross = new Image();
      gross.className = 'b-gross'; gross.alt = G.projektName(G.projekte[f.pi]) + ' – ' + G.t('bild') + ' ' + (f.bi + 1);
      gross.decoding = 'async';
      zoomEl.appendChild(gross);
      // Ladeanzeige: ist das große Bild nach ladeVerzoegerung ms noch nicht da, steht die kleine Fassung weich (Milchglas,
      // abgedunkelt) und darüber ein feines Quadrat, das sich mit dem echten Fortschritt (Bytes) von unten füllt
      var anzeige = G.el('div', 'b-lade'), fuell = G.el('div', 'b-lade-fuell');
      anzeige.setAttribute('aria-hidden', 'true');
      anzeige.appendChild(fuell);
      fig.appendChild(anzeige);
      var L = laden(f.gross), start = performance.now(), wert = 0, letzt = start;
      fig._laden = L;
      L.fertig.then(function (url) {
        gross.src = url;
        return G.bildBereit(gross);
      }).then(function (ok) {
        fig.classList.add('scharf');                    // an Ort und Stelle scharf (Überblenden), das Quadrat blendet aus
        fig.classList.remove('laedt');
      });
      setTimeout(function () { if (!fig.classList.contains('scharf') && fig.isConnected) { fig.classList.add('laedt'); schritt(performance.now()); } }, B.ladeVerzoegerung != null ? B.ladeVerzoegerung : 150);
      function schritt(jetzt) {
        if (!fig.isConnected || fig.classList.contains('scharf')) return;
        wert = G.folgen(wert, L.anteil(), Math.max(0, jetzt - letzt));    // weich gedämpft, nie voraus
        letzt = jetzt;
        fuell.style.height = (wert * 100).toFixed(2) + '%';
        fig._ladeWert = wert;
        requestAnimationFrame(schritt);
      }
      return fig;
    }
    /** Großes Bild laden – über fetch, damit der echte Fortschritt (Bytes) bekannt ist; einmal je Adresse (Vorladen ±2 und
        die Großansicht teilen sich den Download). → { fertig: Versprechen (Bildadresse), anteil(): 0…1 }. Ohne fetch/Streams
        (z. B. file://) lädt das Bild ganz normal, der Anteil springt dann erst am Ende auf 1. */
    var ladeliste = {};
    function laden(url) {
      if (ladeliste[url]) return ladeliste[url];
      var L = { geladen: 0, gesamt: 0, voll: false };
      L.anteil = function () { return L.voll ? 1 : L.gesamt ? Math.min(0.99, L.geladen / L.gesamt) : 0; };
      // ohne Strom (oder Fehler): als Bild laden; scheitert eine AVIF-Fassung, die JPEG (Rückfall)
      var normal = function () { return new Promise(function (ok) {
        var im = new Image(), u = url;
        im.onload = function () { L.voll = true; ok(u); };
        im.onerror = function () { if (/\.avif$/.test(u)) { u = u.replace(/\.avif$/, '.jpg'); im.src = u; } else { L.voll = true; ok(u); } };
        im.src = u;
      }); };
      if (!window.fetch || location.protocol === 'file:' || !window.ReadableStream) L.fertig = normal();
      else {
        L.fertig = fetch(url).then(function (r) {
          if (!r.ok || !r.body || !r.body.getReader) throw new Error('kein Strom');
          L.gesamt = Number(r.headers.get('content-length')) || 0;
          var leser = r.body.getReader(), teile = [];
          function lesen() {
            return leser.read().then(function (x) {
              if (x.done) return;
              teile.push(x.value); L.geladen += x.value.length;
              return lesen();
            });
          }
          return lesen().then(function () {
            L.voll = true;
            return URL.createObjectURL(new Blob(teile, { type: r.headers.get('content-type') || 'image/jpeg' }));
          });
        }).catch(normal);
      }
      ladeliste[url] = L;
      return L;
    }

    /* ---------- Zoom und Gesten (vor allem Handy) ----------
       Zwei Finger zoomen NUR das Bild (die Seite selbst nie – touch-action: none, dazu gesperrter Browser-Zoom, solange
       die Großansicht offen ist). Doppeltippen zoomt hinein bzw. wieder heraus. Gezoomt verschiebt ein Finger das Bild.
       Wischen blättert erst, wenn das Bild nicht gezoomt ist. */
    var Z = { s: 1, x: 0, y: 0 }, finger = {}, geste = null, letzterTipp = null, klickSperre = 0;
    /* Handy: nach unten wischen schließt – das Bild folgt dem Finger (etwas kleiner, der Grund wird durchsichtiger); ab
       B.runterSchwelle (20 %) der Höhe oder schnellem Wisch schließen (von dort aus zurück an den Platz), sonst federt es
       zurück. runterStand = Lage beim Loslassen (schliessen() startet dort). */
    var runterStand = null;
    function runterLage(dy) {
      var H = window.innerHeight || 1, d = Math.max(0, dy), s = 1 - Math.min(0.25, d / H * 0.4);
      return { t: 'translate(0px,' + d + 'px) scale(' + s + ')', g: 1 - Math.min(0.7, d / H * 1.2) };
    }
    function runterZiehen(dy) {
      var L = runterLage(dy);
      aktuell.style.transform = L.t; grund.style.opacity = String(L.g);
      return L;
    }
    function runterZurueck(dy) {
      var L = runterLage(dy), d = G.bewegung(G.strecke(260, Math.abs(dy))) || 1, fig = aktuell;
      fig.style.transform = ''; grund.style.opacity = '';
      G.animiere(fig, [{ transform: L.t }, { transform: 'translate(0px,0px) scale(1)' }], { duration: d, easing: G.kurve.zusammen });
      G.animiere(grund, [{ opacity: L.g }, { opacity: 1 }], { duration: d, easing: G.kurve.rein });
    }
    function zoomSetzen(s, x, y, weich) {
      var fig = aktuell;
      if (!fig || !fig._zoom) return;
      Z.s = s; Z.x = x; Z.y = y;
      var z = fig._zoom;
      z.style.transition = weich && G.modus === 'voll' ? 'transform .28s cubic-bezier(.2, .7, .2, 1)' : '';
      z.style.transform = s === 1 && !x && !y ? '' : 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + s.toFixed(4) + ')';
      fig.classList.toggle('gezoomt', s > 1.001);
      el.classList.toggle('gezoomt', s > 1.001);
    }
    function zoomZurueck(weich) { zoomSetzen(1, 0, 0, weich); }
    /** Verschiebung so begrenzen, dass das vergrößerte Bild den Bildschirm nicht freigibt (bzw. mittig bleibt). */
    function begrenzt(s, x, y) {
      var fig = aktuell, L = fig.offsetLeft, T = fig.offsetTop, w = fig.offsetWidth, h = fig.offsetHeight;
      var VW = window.innerWidth, VH = window.innerHeight;
      function achse(v, a, gr, platz) {
        var g = gr * s;
        if (g <= platz) return (platz - g) / 2 - a;
        return G.klemmen(v, platz - a - g, -a);
      }
      return { x: s <= 1 ? 0 : achse(x, L, w, VW), y: s <= 1 ? 0 : achse(y, T, h, VH) };
    }
    function zoomAuf(s, px, py, weich) {             // um den Bildschirmpunkt (px, py) auf Stufe s
      var fig = aktuell, L = fig.offsetLeft, T = fig.offsetTop;
      var cx = (px - L - Z.x) / Z.s, cy = (py - T - Z.y) / Z.s;   // Bildpunkt unter dem Finger
      var b = begrenzt(s, px - L - cx * s, py - T - cy * s);
      zoomSetzen(s, b.x, b.y, weich);
    }
    function zoombar() { return offen && aktuell && aktuell._s.art === 'bild'; }
    function abstand2(a, b) { return Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)); }
    function mitte(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
    function liste() { return Object.keys(finger).map(function (k) { return finger[k]; }); }

    function runter(e) {
      if (!offen || e.target.closest('.b-knopf')) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      finger[e.pointerId] = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now(), typ: e.pointerType };
      var l = liste();
      if (l.length === 2 && zoombar()) {
        geste = { art: 'pinch', d0: abstand2(l[0], l[1]) || 1, m0: mitte(l[0], l[1]), s0: Z.s, x0: Z.x, y0: Z.y };
        if (aktuell) aktuell.style.transform = '';
      } else if (l.length === 1) {
        geste = { art: Z.s > 1.001 ? 'schieben' : 'start', x0: Z.x, y0: Z.y };
      }
    }
    function bewegen(e) {
      var f = finger[e.pointerId];
      if (!f || !geste) return;
      f.x = e.clientX; f.y = e.clientY;
      var l = liste();
      if (geste.art === 'pinch' && l.length >= 2) {
        var d = abstand2(l[0], l[1]), m = mitte(l[0], l[1]), fig = aktuell, L = fig.offsetLeft, T = fig.offsetTop;
        var s = G.klemmen(geste.s0 * d / geste.d0, 0.85, B.zoomMax * 1.25);
        var cx = (geste.m0.x - L - geste.x0) / geste.s0, cy = (geste.m0.y - T - geste.y0) / geste.s0;
        zoomSetzen(s, m.x - L - cx * s, m.y - T - cy * s, false);
        e.preventDefault();
        return;
      }
      var dx = f.x - f.x0, dy = f.y - f.y0;
      if (geste.art === 'schieben') {
        var b = begrenzt(Z.s, geste.x0 + dx, geste.y0 + dy);
        zoomSetzen(Z.s, b.x, b.y, false);
        e.preventDefault();
      } else if (geste.art === 'start' && f.typ !== 'mouse' && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        geste.art = 'wischen';
      } else if (geste.art === 'start' && f.typ !== 'mouse' && dy > 12 && dy > Math.abs(dx) * 1.2 && aktuell && aktuell._s.art === 'bild') {
        geste.art = 'runter';
        if (laufend.length) anhalten();
      }
      if (geste.art === 'runter' && aktuell) {
        runterZiehen(dy);                                 // das Bild folgt dem Finger nach unten
        e.preventDefault();
        return;
      }
      if (geste.art === 'wischen' && aktuell) {
        ziehen(dx);                                       // das Bild folgt 1:1 dem Finger, der Nachbar kommt mit herein
        e.preventDefault();
      }
    }
    function hoch(e) {
      var f = finger[e.pointerId];
      delete finger[e.pointerId];
      if (!f || !geste) return;
      var dx = f.x - f.x0, dy = f.y - f.y0, dt = performance.now() - f.t0, l = liste();
      if (geste.art === 'pinch') {
        // Stufe in die Grenzen zurückführen (um die Mitte zwischen den Fingern)
        var m = l.length ? mitte(l[0], f) : f, s = G.klemmen(Z.s, 1, B.zoomMax);
        if (s < 1.05) zoomZurueck(true);
        else zoomAuf(s, m.x, m.y, true);
        klickSperre = performance.now() + 400;
        // liegt noch ein Finger, verschiebt er von hier aus weiter
        if (l.length && Z.s > 1.001) { l[0].x0 = l[0].x; l[0].y0 = l[0].y; geste = { art: 'schieben', x0: Z.x, y0: Z.y }; }
        else geste = null;
        return;
      }
      if (geste.art === 'runter') {
        geste = null; klickSperre = performance.now() + 400; letzterTipp = null;
        var H = window.innerHeight || 1, v = dy / Math.max(1, dt);
        if (dy > (B.runterSchwelle != null ? B.runterSchwelle : 0.2) * H || (v > 0.5 && dy > 30)) {
          runterStand = runterLage(dy);
          G.app.zurueck();                                // schließen – von der jetzigen Lage aus
        } else runterZurueck(dy);
        return;
      }
      if (geste.art === 'wischen') {
        loslassen(zugX, Math.abs(dx) / Math.max(1, dt));
        geste = null; klickSperre = performance.now() + 400;
        return;
      }
      if (geste.art === 'schieben' && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) { geste = null; klickSperre = performance.now() + 400; letzterTipp = null; return; }
      geste = null;
      // Tippen: zweimal kurz hintereinander auf das Bild = hinein- bzw. herauszoomen
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10 && dt < 350 && zoombar() && aktuell.contains(e.target)) {
        var jetzt = performance.now();
        if (letzterTipp && jetzt - letzterTipp.t < 320 && abstand2(letzterTipp, f) < 40) {
          if (Z.s > 1.001) zoomZurueck(true); else zoomAuf(B.zoomDoppel, f.x, f.y, true);
          letzterTipp = null; klickSperre = jetzt + 400;
        } else letzterTipp = { t: jetzt, x: f.x, y: f.y };
      }
    }
    /* solange die Großansicht offen ist: Browser-Zoom der Seite unterbinden (Android: viewport; Safari: gesture*) */
    var viewportAlt = null;
    function seitenZoomSperren(an) {
      var m = document.querySelector('meta[name="viewport"]');
      if (an) {
        if (m && viewportAlt == null) { viewportAlt = m.getAttribute('content'); m.setAttribute('content', viewportAlt + ', maximum-scale=1, user-scalable=no'); }
      } else if (m && viewportAlt != null) { m.setAttribute('content', viewportAlt); viewportAlt = null; }
    }
    function gesteSperren(e) { if (offen) e.preventDefault(); }
    function beschriften() {
      var l = seiten(), p = G.projekte[pi];
      schildName.textContent = G.projektName(p);
      schildZahl.textContent = (idx + 1) + ' / ' + l.length;
      knZurueck.disabled = idx <= 0;
      knVor.disabled = idx >= l.length - 1;
      knZurueck.setAttribute('aria-label', G.t('vorher'));
      knVor.setAttribute('aria-label', G.t('weiter'));
      knZu.setAttribute('aria-label', G.t('schliessen'));
      knZurueck.title = G.t('vorher'); knVor.title = G.t('weiter'); knZu.title = G.t('schliessen');
      el.setAttribute('aria-label', G.projektName(p) + ' ' + (idx + 1) + ' / ' + l.length);
    }
    /** Nachbarbilder ±2 sofort vorladen (beim Öffnen und bei jedem Blättern) – die Bewegung wartet nie darauf. */
    function vorladen() {
      var l = seiten();
      [idx + 1, idx - 1, idx + 2, idx - 2].forEach(function (k) { if (l[k] && l[k].art === 'bild') laden(l[k].f.gross); });
    }

    /* ---------- Blättern wie die Fotos-App: die Bilder liegen als Streifen nebeneinander (mit Abstand) ----------
       Wischen/Trackpad: das Bild folgt der Geste, der Nachbar kommt sichtbar mit herein; loslassen ab ~20 % Weg oder bei
       schnellem Wisch → die Bewegung läuft in DIESELBE Richtung weiter bis zum neuen Bild (ease-out), sonst federt es weich
       zurück. Pfeile/Tasten: altes Bild raus, neues gleichzeitig herein (ease-in-out). Schnelles Mehrfachblättern: das Ziel
       springt mit – die nächste Bewegung beginnt dort, wo die Bilder gerade stehen (keine Warteschlange, nie zurück). */
    var nachbarn = {}, zugX = 0, zugR = 0, laufend = [];
    function streifen() { return window.innerWidth + (B.luecke != null ? B.luecke : 40); }
    function lage(fig, x) { fig._x = x; fig.style.transform = Math.abs(x) < 0.01 ? '' : 'translateX(' + x.toFixed(2) + 'px)'; }
    function jetztX(fig) {
      if (!fig) return 0;
      var m = getComputedStyle(fig).transform;
      if (!m || m === 'none') return 0;
      var t = m.match(/matrix\(([^)]+)\)/);
      return t ? Number(t[1].split(',')[4]) : (fig._x || 0);
    }
    function anhalten() {
      laufend.forEach(function (a) { var x = jetztX(a.fig); a.anim.cancel(); lage(a.fig, x); });
      laufend = [];
    }
    function nachbar(r) {
      var l = seiten(), k = idx + r;
      if (!l[k]) return null;
      if (!nachbarn[k] || !nachbarn[k].isConnected) { nachbarn[k] = figur(l[k]); buehne.appendChild(nachbarn[k]); }
      return nachbarn[k];
    }
    function nachbarnWeg(ausser) {
      Object.keys(nachbarn).forEach(function (k) { var f = nachbarn[k]; if (f !== ausser && f !== aktuell && f.parentNode) f.parentNode.removeChild(f); });
      nachbarn = {};
    }
    /** Ziehen um dx (Finger oder Trackpad): aktuelles Bild und Nachbar nebeneinander; am Ende des Projekts mit Widerstand. */
    function ziehen(dx) {
      if (!aktuell || Z.s > 1.001) return;
      if (laufend.length) anhalten();
      var r = dx < 0 ? 1 : -1, n = nachbar(r), D = streifen();
      if (!n) dx = dx * 0.3;                                  // kein Bild mehr: nur ein wenig (Widerstand)
      zugX = dx; zugR = r;
      lage(aktuell, dx);
      if (n) lage(n, dx + r * D);
      var anderer = nachbarn[idx - r];
      if (anderer && anderer !== n) lage(anderer, dx - r * D);
    }
    /** Loslassen nach dem Ziehen: weiter bis zum neuen Bild oder weich zurück. v = Geschwindigkeit (px/ms). */
    function loslassen(dx, v) {
      var r = dx < 0 ? 1 : -1, l = seiten(), W = window.innerWidth;
      if (Math.abs(dx) > 2 && l[idx + r] && (Math.abs(dx) > (B.schwelle != null ? B.schwelle : 0.2) * W || (v > 0.45 && Math.abs(dx) > 25))) {
        G.app.blaettern(r);                                   // → wechseln(): läuft von der jetzigen Lage aus weiter
        return;
      }
      // zurückfedern (weich, zügig)
      var D = streifen(), d = G.bewegung(G.strecke(260, Math.abs(dx))) || 1;
      [[aktuell, 0], [nachbarn[idx + r], r * D], [nachbarn[idx - r], -r * D]].forEach(function (x) {
        var fig = x[0];
        if (!fig) return;
        var von = jetztX(fig);
        lage(fig, x[1]);
        var a = fig.animate([{ transform: 'translateX(' + von + 'px)' }, { transform: 'translateX(' + x[1] + 'px)' }], { duration: d, easing: G.kurve.zusammen });
        laufend.push({ fig: fig, anim: a });
      });
      zugX = 0;
    }
    function wechseln(i, richtung) {
      var l = seiten();
      if (!l[i]) return;
      var alt = aktuell, D = streifen(), vonGeste = zugX && zugR === richtung;
      // wo stehen die Bilder gerade? (mitten in einer Bewegung oder Geste: von dort aus weiter – nie zurück)
      var x0 = alt ? (vonGeste ? zugX : jetztX(alt)) : 0;
      anhalten();
      var neu = nachbarn[i] && nachbarn[i].isConnected && Math.abs(i - idx) === 1 ? nachbarn[i] : null;
      idx = i;
      if (alt) { if (alt._zoom) alt._zoom.style.transform = ''; alt.classList.remove('gezoomt'); }
      Z = { s: 1, x: 0, y: 0 }; el.classList.remove('gezoomt');
      if (!neu) { neu = figur(l[i]); buehne.appendChild(neu); }
      nachbarnWeg(neu);
      // alles außer dem alten und dem neuen Bild weg (nie zwei Bilder übereinander)
      Array.prototype.slice.call(buehne.children).forEach(function (c) { if (c !== alt && c !== neu) buehne.removeChild(c); });
      aktuell = neu;
      zugX = 0;
      if (alt && alt !== neu) {
        if (G.modus !== 'voll') {                              // Bewegung reduzieren: nur blenden
          var t = G.blende(B.wechsel);
          lage(neu, 0); lage(alt, 0);
          alt.style.opacity = '0';
          G.animiere(alt, [{ opacity: 1 }, { opacity: 0 }], { duration: G.aus(t), easing: G.kurve.raus }).then(function () { if (alt.parentNode && alt !== aktuell) alt.parentNode.removeChild(alt); });
          G.animiere(neu, [{ opacity: 0 }, { opacity: 1 }], { duration: t, easing: G.kurve.rein });
        } else {
          var start = x0 + richtung * D, rest = Math.abs(start) / D;
          // nach einer Geste: weiter mit Schwung, weich auslaufend (ease-out), so lange wie der Rest des Wegs braucht;
          // Pfeile/Tasten: beide gleichzeitig, ease-in-out
          var dauer = vonGeste ? Math.max(160, B.wechsel * rest) : B.wechsel * Math.max(0.55, rest);
          var kurve = vonGeste ? G.kurve.rein : G.kurve.wandel;
          lage(alt, -richtung * D); lage(neu, 0);
          var a1 = alt.animate([{ transform: 'translateX(' + x0 + 'px)' }, { transform: 'translateX(' + (-richtung * D) + 'px)' }], { duration: dauer, easing: kurve });
          var a2 = neu.animate([{ transform: 'translateX(' + start + 'px)' }, { transform: 'translateX(0px)' }], { duration: dauer, easing: kurve });
          laufend = [{ fig: alt, anim: a1 }, { fig: neu, anim: a2 }];
          a1.onfinish = function () { laufend = laufend.filter(function (x) { return x.anim !== a1; }); if (alt.parentNode && alt !== aktuell) alt.parentNode.removeChild(alt); };
          a2.onfinish = function () { laufend = laufend.filter(function (x) { return x.anim !== a2; }); };
        }
      } else lage(neu, 0);
      beschriften();
      vorladen();
    }
    /* Trackpad: waagerecht wischen = Ziehen; Ruhe = Loslassen */
    var pad = null, padSperre = 0;
    function rad(e) {
      if (!offen || Z.s > 1.001 || Math.abs(e.deltaX) <= Math.abs(e.deltaY) || e.ctrlKey) return;
      e.preventDefault();
      var jetzt = performance.now();
      // nach dem Loslassen schickt ein Trackpad noch Schwung-Ereignisse – die blättern nicht noch einmal (erst nach Ruhe)
      if (jetzt < padSperre) { padSperre = jetzt + 250; return; }
      if (!pad) pad = { dx: 0, t0: jetzt, letzt: jetzt, v: 0 };
      var d = -e.deltaX * (e.deltaMode === 1 ? 20 : 1);
      pad.v = Math.abs(d) / Math.max(8, jetzt - pad.letzt);
      pad.dx += d; pad.letzt = jetzt;
      ziehen(pad.dx);
      clearTimeout(pad.uhr);
      pad.uhr = setTimeout(function () { var p = pad; pad = null; padSperre = performance.now() + 250; loslassen(zugX, p.v); }, 120);
    }
    function knopf(cls, icon, fn) {
      var b = G.el('button', 'b-knopf ' + cls);
      b.type = 'button';
      b.appendChild(G.icon(icon, 36, 1.8));
      b.addEventListener('click', function (e) { e.stopPropagation(); fn(); });
      el.appendChild(b);
      return b;
    }
    function steuerung(an, dauer) {
      [knZurueck, knVor, knZu, schild].forEach(function (k) {
        k.style.opacity = an ? '' : '0';
        if (dauer) G.animiere(k, an ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }],
          { duration: an ? dauer : G.aus(dauer), easing: an ? G.kurve.rein : G.kurve.raus });
      });
    }
    /** Wachsen aus bzw. Schrumpfen zu einem Platz nur bei Bildern (Text würde verzerrt) – Text blendet. */
    function verwandeln(fig, quelle) { return quelle && fig && fig._s.art === 'bild' && G.modus === 'voll' && quelle.classList.contains('wk-foto'); }

    return {
      init: function () {
        el = G.el('div', 'b-ebene');
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-modal', 'true');
        el.setAttribute('aria-hidden', 'true');
        grund = G.el('div', 'b-grund');
        el.appendChild(grund);
        buehne = G.el('div', 'b-buehne');
        el.appendChild(buehne);
        knZurueck = knopf('b-zurueck', 'links', function () { G.app.blaettern(-1); });
        knVor = knopf('b-vor', 'rechts', function () { G.app.blaettern(1); });
        knZu = knopf('b-zu', 'zu', function () { G.app.zurueck(); });
        schild = G.el('div', 'b-schild');
        schildName = G.el('span', 'b-name');
        schildZahl = G.el('span', 'b-zahl');
        schild.appendChild(schildName); schild.appendChild(schildZahl);
        el.appendChild(schild);
        // Klick neben das Bild schließt ebenfalls
        el.addEventListener('click', function (e) {
          if (performance.now() < klickSperre) return;                // (nach einer Geste kein Schließen)
          if (offen && (e.target === el || e.target === buehne || e.target === grund)) G.app.zurueck();
        });
        el.addEventListener('pointerdown', runter);
        el.addEventListener('pointermove', bewegen, { passive: false });
        el.addEventListener('pointerup', hoch);
        el.addEventListener('pointercancel', function (e) {
          var f = finger[e.pointerId]; delete finger[e.pointerId];
          if (geste && geste.art === 'wischen' && aktuell) loslassen(0, 0);
          if (geste && geste.art === 'runter' && aktuell && f) runterZurueck(f.y - f.y0);
          geste = null;
        });
        el.addEventListener('wheel', rad, { passive: false });
        el.addEventListener('touchmove', function (e) { if (offen && e.touches.length > 1) e.preventDefault(); }, { passive: false });
        document.addEventListener('gesturestart', gesteSperren);
        document.addEventListener('gesturechange', gesteSperren);
        document.body.appendChild(el);
        window.addEventListener('resize', function () { if (offen && aktuell) { zoomZurueck(false); platzieren(aktuell); } });
      },
      offen: function () { return offen; },
      /** (für Tests) Ladezustand der großen Fassungen und Lage der Bilder auf der Bühne */
      _laden: function () { var o = {}; Object.keys(ladeliste).forEach(function (u) { o[u] = ladeliste[u].anteil(); }); return o; },
      zoom: function () { return { s: Z.s, x: Z.x, y: Z.y }; },
      index: function () { return idx; },
      projekt: function () { return pi; },
      seitenZahl: function () { return seiten().length; },
      /** Öffnet Seite bi von Projekt p; quelle = ihr Platz in 作品 (das Bild wächst daraus). */
      oeffnen: function (p, bi, quelle) {
        pi = p; idx = G.klemmen(bi, 0, seiten().length - 1);
        offen = true;
        buehne.textContent = '';
        aktuell = null; nachbarn = {}; laufend = []; zugX = 0;
        wechseln(idx, 0);
        el.setAttribute('aria-hidden', 'false');
        el.classList.add('offen');
        document.body.classList.add('bild-offen');
        seitenZoomSperren(true);
        var auf = G.blende(B.auf);
        grund.style.opacity = '';
        if (auf) G.animiere(grund, [{ opacity: 0 }, { opacity: 1 }], { duration: auf, easing: G.kurve.rein });
        steuerung(true, auf);
        runterStand = null;
        var quadrat = G.istQuadrat() && G.leiste && G.leiste.bildX;
        if (quadrat) G.leiste.bildX(true);              // 選 verwandelt sich ins X (wie beim Aufklappen des Menüs)
        var fig = aktuell, warten = G.warte(auf);
        if (verwandeln(fig, quelle)) {
          var r0 = quelle.getBoundingClientRect(), m = masse(fig._s);
          var weg0 = Math.max(Math.abs(r0.left - m.left), Math.abs(r0.top - m.top), Math.abs(m.width - r0.width), Math.abs(m.height - r0.height));
          quelle.style.visibility = 'hidden';
          warten = G.animiere(fig, [
            { transform: 'translate(' + (r0.left - m.left) + 'px,' + (r0.top - m.top) + 'px) scale(' + (r0.width / m.width) + ',' + (r0.height / m.height) + ')' },
            { transform: 'none' }
          ], { duration: G.bewegung(G.strecke(B.auf, weg0)), easing: G.kurve.wandel }).then(function () { quelle.style.visibility = ''; });
        } else if (auf) {
          G.animiere(fig, [{ opacity: 0, transform: G.modus === 'voll' ? 'translateY(14px)' : 'none' }, { opacity: 1, transform: 'none' }], { duration: auf, easing: G.kurve.rein });
        }
        try { (quadrat ? G.leiste.knopf() : knZu).focus({ preventScroll: true }); } catch (e) {}
        return warten;
      },
      /** Blättern (richtung −1 / +1) – bleibt an den Enden stehen. */
      blaettern: function (i, richtung) { if (offen && i !== idx && seiten()[i]) wechseln(i, richtung); },
      /** Schrumpft an seinen Platz zurück (ziel = Element in 作品 oder null). */
      schliessen: function (ziel) {
        if (!offen) return Promise.resolve();
        offen = false;
        finger = {}; geste = null;
        if (G.leiste && G.leiste.bildX) G.leiste.bildX(false);     // X → 選
        var st = runterStand; runterStand = null;      // nach unten gewischt: von dort aus
        if (Z.s > 1.001) zoomZurueck(false);
        seitenZoomSperren(false);
        var fig = aktuell, zu = G.blende(B.zu), g0 = st ? st.g : 1, t0 = st ? st.t : 'translate(0px,0px) scale(1)';
        grund.style.opacity = '0';
        if (fig && st) fig.style.transform = '';
        var warten = [G.warte(zu)];
        if (zu) warten.push(G.animiere(grund, [{ opacity: g0 }, { opacity: 0 }], { duration: zu, easing: G.kurve.raus }));
        steuerung(false, zu);
        if (verwandeln(fig, ziel)) {
          var r1 = ziel.getBoundingClientRect(), m = masse(fig._s);
          var weg1 = Math.max(Math.abs(r1.left - m.left), Math.abs(r1.top - m.top), Math.abs(m.width - r1.width), Math.abs(m.height - r1.height));
          ziel.style.visibility = 'hidden';
          warten.push(G.animiere(fig, [
            { transform: t0 },
            { transform: 'translate(' + (r1.left - m.left) + 'px,' + (r1.top - m.top) + 'px) scale(' + (r1.width / m.width) + ',' + (r1.height / m.height) + ')' }
          ], { duration: G.bewegung(G.strecke(B.zu, weg1)), easing: G.kurve.zusammen, fill: 'forwards' }));
        } else if (fig) {
          warten.push(G.animiere(fig, [{ opacity: 1, transform: t0 }, { opacity: 0, transform: t0 }], { duration: zu, easing: G.kurve.raus, fill: 'forwards' }));
        }
        return Promise.all(warten).then(function () {
          if (ziel) ziel.style.visibility = '';
          if (offen) return;
          el.classList.remove('offen');
          el.setAttribute('aria-hidden', 'true');
          document.body.classList.remove('bild-offen');
          buehne.textContent = '';
          aktuell = null;
        });
      },
      sprachen: function () {
        if (!offen) {
          // geschlossen: auch die verborgenen Beschriftungen in die neue Sprache (keine Mischung für Vorleseprogramme)
          if (pi == null || !G.projekte[pi]) return;
          idx = Math.min(idx, seiten().length - 1);
          beschriften();
          var g = aktuell && aktuell.querySelector('.b-gross');
          if (g && aktuell._s.art === 'bild') g.alt = G.projektName(G.projekte[pi]) + ' – ' + G.t('bild') + ' ' + (aktuell._s.f.bi + 1);
          return;
        }
        beschriften();
        if (aktuell && aktuell._s.art === 'text') G.textBauen(aktuell._s.p, aktuell.firstChild, true);
      }
    };
  })();
})();
