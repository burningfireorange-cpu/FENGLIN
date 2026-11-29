/* 圖集 und 作品 – die zwei Sortierungen derselben Bilder – und das Umsortieren zwischen beiden.

   圖集 (Wand, Algorithmus aus gauge übernommen): alle Bilder aller Projekte zufällig gemischt, versetzt, endlos nach oben
   und unten. Jedes Bild bekommt eine Spalte und eine Höhe (auch negativ = oberhalb des Starts); zwei Fronten wachsen
   unabhängig nach unten und nach oben; jede Spalte ist eine eigene endlose Folge; ein Bild steht nie direkt neben oder
   über sich selbst, und die Fugen liegen nie in allen Spalten auf einer Höhe. Nur Bilder nahe am Bildschirm sind im DOM.

   作品: alle Projekte untereinander als Blöcke (Reihenfolge wie im Backend). Über jedem Block der Name (chinesisch, darunter
   klein englisch und Jahr), im Block die Bilder in der festgelegten Reihenfolge – alle Spalten oben bündig, jedes Bild in
   die kürzeste Spalte –, als letzte Kachel die Textkachel (nur wenn es einen Text gibt). Zwischen den Blöcken viel Platz.

   Umsortieren: 圖集 → 作品: die sichtbaren Bilder gleiten an ihren Platz in 作品, der Rest der Galerie blendet aus, die
   übrigen Bilder steigen auf. Nach einem Klick auf ein Bild landet 作品 beim Block dieses Projekts (Titel oben bündig unter
   der Kopfzeile), und das angeklickte Bild fliegt sichtbar an seinen Platz. 作品 → 圖集: dieselbe Mischung an derselben
   Stelle, die Bilder gleiten an ihren Platz in der Galerie zurück. */
(function () {
  'use strict';
  var G = window.G, C = G.C, K = C.galerie, W = C.werke;
  var HOEHE = 2000000;          // virtuelle Höhe der Wand
  var BUCKET = 800;             // px – räumlicher Index

  /* ---------------- gemeinsame Maße (圖集 und 作品 nutzen dieselben Spalten) ---------------- */
  function spaltenFuer(m) {
    if (m.handy) return Number(G.wahl.get('spaltenHandy')) || 2;
    for (var i = 0; i < K.spalten.length; i++) if (m.W >= K.spalten[i].ab) return K.spalten[i].spalten;
    return 2;
  }
  /** Raster: links der Seitenrand, rechts die Lücke zur Leiste (js/kern.js → G.mass). */
  function masse() {
    var m = G.mass(), n = spaltenFuer(m);
    return { breite: m.W, hoehe: m.H, n: n, abstand: m.abstand, rand: m.rand, innen: m.innen, handy: m.handy,
      spaltenB: (m.innen - m.abstand * (n - 1)) / n };
  }
  G.raster = masse;            // (auch für 關於: Breite des Fotos in Bildspalten)
  function gleich(a, b) { return a && b && a.n === b.n && Math.abs(a.breite - b.breite) < 1 && a.abstand === b.abstand && Math.abs(a.innen - b.innen) < 1; }
  /** Teil eines Bildes, der im Scrollbereich zu sehen ist. */
  function imBereichSichtbar(r, b) { return r.bottom > b.top + 1 && r.top < b.bottom - 1; }

  /* =====================================================================
     圖集 – Wand
     ===================================================================== */
  G.wand = (function () {
    var s, flaeche, gebaut = false, aktiv = false, schmutzig = false, halten = false, gehalten = [];
    var stufenHaken = null;     // Ladebildschirm 3: übernimmt neue Kacheln (gepixelt, Stufe für Stufe feiner)
    var fotos = [], M = null, n = 0, abstand = 12, spaltenB = 0;
    // Ladebildschirm: nur die Kacheln im ersten Bildschirm + vorratReihen Reihen darunter/darüber werden sofort angefragt
    // (darauf wartet er); die übrigen erst, wenn diese da sind (zurueck), in Scrollrichtung
    var vorratFertig = false, zurueck = [];
    var items = [], buckets = {}, gerendert = [];
    var unten, oben, versatz = HOEHE / 2, rafWartet = false;

    function datenLaden() {
      fotos = [];
      G.projekte.forEach(function (p) { p.bilder.forEach(function (f) { fotos.push(f); }); });
    }
    function messen() { M = masse(); n = M.n; abstand = M.abstand; spaltenB = M.spaltenB; }

    function fronten() {
      var h = [], perm = G.mischen(Array.apply(null, Array(n)).map(function (x, i) { return i; }));
      var schritt = spaltenB * 0.9 / Math.max(1, n);   // Startversätze unterscheiden sich mindestens so → keine gemeinsame Startlinie
      for (var i = 0; i < n; i++) h.push(Math.round(perm[i] * schritt + Math.random() * schritt * 0.4));
      // Feinschliff Teil 6: EIN gemeinsamer Vorrat je Richtung (früher je Spalte – dann stand dasselbe Bild leicht in zwei
      // Spalten nebeneinander); jedes Bild kommt erst wieder, wenn alle anderen dran waren
      unten = { h: h.slice(), pool: [] };
      oben = { h: h.slice(), pool: [] };
      sperreMessen();
    }
    function zuruecksetzen() {
      gerendert.forEach(function (it) { if (it.el) { if (beobachter) beobachter.unobserve(it.el); if (it.el.parentNode) it.el.parentNode.removeChild(it.el); } it.el = null; });
      items = []; buckets = {}; gerendert = []; gehalten = [];
      if (!fotos.length) return;
      fronten();
      versatz = HOEHE / 2;
      flaeche.style.height = HOEHE + 'px';
      // Start „in der Mitte“: ein wenig vom oberen Teil ist schon zu sehen
      s.scrollTop = versatz - Math.round(s.clientHeight * 0.08);
    }
    function eintragen(it) {
      items.push(it);
      var a = Math.floor(it.y / BUCKET), b = Math.floor((it.y + it.h) / BUCKET);
      for (var k = a; k <= b; k++) (buckets[k] || (buckets[k] = [])).push(it);
    }
    function imBereich(y0, y1, fn) {
      var a = Math.floor(y0 / BUCKET), b = Math.floor(y1 / BUCKET), gesehen = [];
      for (var k = a; k <= b; k++) {
        var l = buckets[k];
        if (!l) continue;
        for (var i = 0; i < l.length; i++) {
          var it = l[i];
          if (gesehen.indexOf(it) >= 0) continue;
          gesehen.push(it);
          if (it.y < y1 && it.y + it.h > y0) fn(it);
        }
      }
    }
    /** Stünde Bild fi direkt neben oder über/unter sich selbst? (nie erlaubt) */
    function konflikt(fi, c, y0, h) {
      var ja = false;
      imBereich(y0 - abstand - 2, y0 + h + abstand + 2, function (it) { if (it.fi === fi && Math.abs(it.c - c) <= 1) ja = true; });
      return ja;
    }
    /** Nahe bei sich selbst – zwei Spalten weiter oder etwas höher/tiefer? (vermieden, wenn genug Bilder da sind) */
    function nahe(fi, c, y0, h) {
      if (fotos.length < 2 * n) return false;
      var ja = false, rand = spaltenB * 0.6;
      imBereich(y0 - rand, y0 + h + rand, function (it) { if (it.fi === fi && Math.abs(it.c - c) <= 2) ja = true; });
      return ja;
    }
    /** Feinschliff Teil 6: dasselbe Bild nie zweimal im sichtbaren Bereich (+ Vorrat). Ein Bild darf erst wieder
        vorkommen, wenn sein voriges Vorkommen mindestens `sperre` px entfernt ist (senkrecht, in JEDER Spalte) – so weit
        außer Sicht, dass beide nie zusammen im Fenster samt Vorrat stehen. sperre = Fensterhöhe × galerie.wiederholen,
        aber nie mehr, als die Zahl der Bilder hergibt (sonst ginge es mit wenigen Fotos nicht auf); mindestens Fenster +
        Vorratsreihen, wenn die Bilder reichen. */
    var sperre = 0;
    function sperreMessen() {
      var vh = (s && s.clientHeight) || window.innerHeight, summe = 0;
      fotos.forEach(function (f) { summe += spaltenB / f.v; });
      var mittel = fotos.length ? summe / fotos.length : spaltenB;
      var reihe = mittel + abstand;
      var moeglich = 0.35 * fotos.length * reihe / Math.max(1, n);       // ≈ 70 % der Bilder in einem Band von ± sperre
      sperre = Math.min(vh * (K.wiederholen || 3), moeglich);
    }
    /** Kleinster senkrechter Abstand (px) von Bild fi an der Stelle y0…y0+h zum nächsten Vorkommen desselben Bilds. */
    function selbstAbstand(fi, y0, h) {
      var d = Infinity;
      if (!sperre) return d;
      imBereich(y0 - sperre, y0 + h + sperre, function (it) {
        if (it.fi !== fi) return;
        d = Math.min(d, Math.max(0, it.y - (y0 + h), y0 - (it.y + it.h)));
      });
      return d;
    }
    /** In wie vielen ANDEREN Spalten liegt eine Fuge nahe dieser Höhe? */
    function fugenNah(c, mitte) {
      var fa = 2 * K.fugenAbstand, spalten = {}, zahl = 0;
      imBereich(mitte - fa - abstand, mitte + fa + abstand, function (it) {
        if (it.c === c || spalten[it.c]) return;
        var o = it.y - abstand / 2, u = it.y + it.h + abstand / 2;
        if (Math.abs(o - mitte) < fa || Math.abs(u - mitte) < fa) { spalten[it.c] = true; zahl++; }
      });
      return zahl;
    }
    /** Nächstes Bild für Spalte c: nie neben/über sich selbst, nie Fugen über alle Spalten. */
    function waehlen(fr, c, y, runter) {
      var pool = fr.pool;
      var runde = function () { if (pool.length < 2 * fotos.length) Array.prototype.push.apply(pool, G.mischen(fotos.map(function (f, i) { return i; }))); };
      if (!pool.length) runde();
      var grenze = Math.max(1, Math.ceil((n - 1) * 0.6));
      function ausrichtung(fi, extra) {
        if (n < 2) return 0;
        var h = spaltenB / fotos[fi].v;
        var y0 = runter ? y + extra : y - extra - abstand - h;
        var k = fugenNah(c, runter ? y0 + h + abstand / 2 : y0 - abstand / 2);
        if (extra) k = Math.max(k, fugenNah(c, runter ? y0 - abstand / 2 : y0 + h + abstand / 2));
        return k;
      }
      function passt(fi, extra) {
        var h = spaltenB / fotos[fi].v;
        return !konflikt(fi, c, runter ? y + extra : y - extra - abstand - h, h);
      }
      var beste = null;
      var stufen = [0, 0];            // nie eine größere Fuge (früher als Notlösung: + fugenAbstand + Abstand) – jede Fuge = Bildabstand
      for (var st = 0; st < stufen.length; st++) {
        if (st === 1) runde();
        if (st === 2 && beste && beste.wert < 100) break;
        for (var i = 0; i < pool.length; i++) {
          var fi = pool[i];
          if (!passt(fi, stufen[st])) continue;
          var k = ausrichtung(fi, stufen[st]);
          var hf = spaltenB / fotos[fi].v;
          var y0 = runter ? y + stufen[st] : y - stufen[st] - abstand - hf;
          var weich = nahe(fi, c, y0, hf), sa = selbstAbstand(fi, y0, hf), zuNah = sa < sperre;
          if (k < grenze && !weich && !zuNah) { pool.splice(i, 1); return { fi: fi, extra: stufen[st] }; }
          // zu nah an sich selbst wiegt schwerer als eine Fuge (nur, wenn es gar nicht anders geht – dann so weit weg wie möglich)
          var wert = (zuNah ? 1000 + 100 * (1 - sa / sperre) : 0) + (k >= grenze ? 100 + k : 0) + (weich ? 10 : 0);
          if (!beste || wert < beste.wert) beste = { i: i, wert: wert, extra: stufen[st] };
        }
      }
      if (beste) return { fi: pool.splice(beste.i, 1)[0], extra: beste.extra };
      return { fi: pool.shift(), extra: 0 };   // nur bei sehr wenigen Bildern möglich
    }
    function platzierenUnten() {
      var c = 0;
      for (var i = 1; i < n; i++) if (unten.h[i] < unten.h[c]) c = i;
      var w = waehlen(unten, c, unten.h[c], true);
      var y = unten.h[c] + w.extra, h = spaltenB / fotos[w.fi].v;
      eintragen({ fi: w.fi, c: c, y: y, h: h, el: null });
      unten.h[c] = y + h + abstand;
    }
    function platzierenOben() {
      var c = 0;
      for (var i = 1; i < n; i++) if (oben.h[i] > oben.h[c]) c = i;
      var w = waehlen(oben, c, oben.h[c], false);
      var h = spaltenB / fotos[w.fi].v, y = oben.h[c] - w.extra - abstand - h;
      eintragen({ fi: w.fi, c: c, y: y, h: h, el: null });
      oben.h[c] = y;
    }
    function sichern(y0, y1) {
      var g = 0;
      while (Math.min.apply(null, unten.h) < y1 && g++ < 2000) platzierenUnten();
      g = 0;
      while (Math.max.apply(null, oben.h) > y0 && g++ < 2000) platzierenOben();
    }

    function elBauen(it) {
      var f = fotos[it.fi], p = G.projekte[f.pi];
      var b = G.el('button', 'w-foto');
      b.type = 'button';
      b.dataset.fi = it.fi;
      b.dataset.pi = f.pi;
      b.dataset.bi = f.bi;
      b.setAttribute('aria-label', G.projektName(p));
      b.style.left = (M.rand + it.c * (spaltenB + abstand)) + 'px';
      b.style.top = (versatz + it.y) + 'px';
      b.style.width = spaltenB + 'px';
      b.style.height = it.h + 'px';
      var img = new Image();
      img.decoding = 'async';
      img.alt = '';
      it.inhalt = img;
      if (!(stufenHaken && stufenHaken(it, img, f))) {
        it.bereit = G.bildBereit(img);
        if (halten && !vorratFertig && !imVorrat(it)) { it.zurueck = f.klein; zurueck.push(it); }   // kommt nach dem Vorrat
        else G.kachelLaden(img, f.klein);
        img.classList.add('vor-aufstieg');    // bis es aufsteigt: nur die ruhige Fläche seines Platzes
      }
      b.appendChild(img);
      if (!(img.complete && img.naturalWidth)) G.platzhalter(b, f.ph);   // unscharfe Fassung, bis die Kachel da ist
      it.el = b;
      flaeche.appendChild(b);
      gerendert.push(it);
      grossVormerken(it);
      if (!aktiv) return;
      if (beobachter) beobachter.observe(b); else aufsteigenLassen([it]);
    }

    /** Gehört die Kachel zum Vorrat des Ladebildschirms? Erster Bildschirm + vorratReihen Reihen darunter und darüber
        (eine Reihe = typische Kachelhöhe: Spaltenbreite / mittleres Seitenverhältnis + Bildabstand). */
    function imVorrat(it) {
      var vs = fotos.map(function (f) { return f.v; }).sort(function (a, b) { return a - b; });
      var reihe = spaltenB / (vs.length ? vs[vs.length >> 1] : 1) + abstand;
      var R = (K.vorratReihen != null ? K.vorratReihen : 2) * reihe;
      var RO = (K.vorratReihenOben != null ? K.vorratReihenOben : (K.vorratReihen != null ? K.vorratReihen : 2)) * reihe;
      var oben0 = s.scrollTop - versatz, vh = s.clientHeight;
      return it.y < oben0 + vh + R && it.y + it.h > oben0 - RO;
    }
    /** Der Vorrat ist da: die zurückgehaltenen Kacheln anfragen – zuerst in Scrollrichtung (nach unten, nach Abstand),
        dann darüber. Danach (G.kachelnOffen = 0) kommen die großen Fassungen (G.nachladen). */
    function zurueckLaden() {
      if (vorratFertig) return;
      vorratFertig = true;
      var oben0 = s.scrollTop - versatz, vh = s.clientHeight;
      // darüber zuerst (nicht im Vorrat, der nur nach unten reicht), nach Abstand; dann darunter nach Abstand
      var abst = function (it) { return it.y + it.h <= oben0 ? oben0 - it.y - it.h : 1e7 + Math.max(0, it.y - oben0); };
      zurueck.filter(function (it) { return it.el && it.el.isConnected && it.zurueck; })
        .sort(function (a, b) { return abst(a) - abst(b); })
        .forEach(function (it) { var u = it.zurueck; it.zurueck = null; G.kachelLaden(it.inhalt, u); });
      zurueck = [];
    }
    /** Große Fassung im Hintergrund nachladen (G.nachladen); braucht die Kachel mehr Pixel, still tauschen. */
    function grossVormerken(it) {
      var f = fotos[it.fi];
      G.nachladen.dazu(f.gross, G.nachladen.laeuft(), G.brauchtGross(spaltenB) ? function () { if (it.el) G.grossTauschen(it.inhalt, f.gross); } : null);
    }

    /* Aufsteigen: nach dem Ladebildschirm (und beim erneuten Abspielen) steigen die Bilder nacheinander in zufälliger
       Reihenfolge auf – solange er läuft, werden sie nur gesammelt (halten) und dann gemeinsam eingeblendet (freigeben).
       Beim Scrollen danach stehen vorgeladene Bilder sofort da (G.beimScrollenZeigen, Nachtrag 2 Punkt 4). */
    var beobachter = null, stapel = [];
    function aufsteigenLassen(liste, opt) {
      G.welle.einreihen(G.mischen(liste).map(function (it) { return { els: [it.inhalt], bereit: it.bereit }; }), opt);
    }
    function beobachten() {
      if (!window.IntersectionObserver || beobachter) return;
      beobachter = new IntersectionObserver(function (eintraege) {
        eintraege.forEach(function (e) {
          if (!e.isIntersecting) return;
          beobachter.unobserve(e.target);
          var it = null;
          for (var i = 0; i < gerendert.length; i++) if (gerendert[i].el === e.target) { it = gerendert[i]; break; }
          if (it && it.inhalt && it.inhalt.classList.contains('vor-aufstieg')) stapel.push(it);
        });
        // sofort, ohne Aufschub: ein Sammel-Zeitgeber würde beim durchgehenden Scrollen immer wieder neu gestellt und
        // die Bilder erst zeigen, wenn das Scrollen stockt
        if (stapel.length && aktiv) { if (halten) Array.prototype.push.apply(gehalten, stapel); else G.beimScrollenZeigen(stapel.map(function (it) { return it.inhalt; })); }
        stapel = [];
      }, { root: s, threshold: 0, rootMargin: '25% 0px 25% 0px' });   // etwas vor dem Fenster: steht schon da, wenn es hereinkommt
    }

    function aktualisieren() {
      rafWartet = false;
      if (!aktiv || !gebaut || !fotos.length) return;
      var vh = s.clientHeight;
      var oben0 = s.scrollTop - versatz;
      var vor = vh * K.vorladenBildschirme, weg = vh * K.entfernenBildschirme;
      sichern(oben0 - vor, oben0 + vh + vor);
      imBereich(oben0 - vor, oben0 + vh + vor, function (it) { if (!it.el) elBauen(it); });
      gerendert = gerendert.filter(function (it) {
        if (it.y + it.h < oben0 - weg || it.y > oben0 + vh + weg) {
          if (it.el && beobachter) beobachter.unobserve(it.el);
          if (it.el && it.el.parentNode) it.el.parentNode.removeChild(it.el);
          it.el = null;
          return false;
        }
        return true;
      });
      // weit weg von den Enden der virtuellen Fläche bleiben (still neu zentrieren)
      var st = s.scrollTop;
      if (st < HOEHE * 0.15 || st > HOEHE * 0.85) {
        var delta = Math.round(HOEHE / 2 - st);
        versatz += delta;
        gerendert.forEach(function (it) { it.el.style.top = (versatz + it.y) + 'px'; });
        s.scrollTop = st + delta;
        G.weich.verschoben(s, delta);
      }
    }
    function planen() { if (!rafWartet) { rafWartet = true; requestAnimationFrame(aktualisieren); } }
    function bauen() {
      datenLaden();
      flaeche.style.height = HOEHE + 'px';
      messen();
      zuruecksetzen();
      gebaut = true;
    }
    var resizeUhr = null;
    function beiResize() {
      clearTimeout(resizeUhr);
      resizeUhr = setTimeout(function () {
        if (!gebaut) return;
        if (!aktiv) { schmutzig = true; return; }
        var alt = M;
        messen();
        if (!gleich(alt, M)) { zuruecksetzen(); planen(); }
      }, 180);
    }

    return {
      init: function () {
        s = G.el('section', 'wand aus');
        s.setAttribute('aria-label', G.kopfWort('galerie'));
        flaeche = G.el('div', 'flaeche');
        s.appendChild(flaeche);
        document.getElementById('buehne').appendChild(s);
        s.addEventListener('scroll', planen, { passive: true });
        // ruht das Scrollen: 作品-Vorladen neu ordnen (Bilder rund um die jetzt sichtbaren zuerst)
        var vorUhr = null;
        s.addEventListener('scroll', function () {
          clearTimeout(vorUhr);
          vorUhr = setTimeout(function () { if (aktiv && G.nachladen.laeuft()) G.wand.werkeVorladen(); }, 400);
        }, { passive: true });
        G.weich.anmelden(s);                  // Mausrad weich (js/scroll.js)
        window.addEventListener('resize', beiResize);
        G.wahl.bei('abstand', beiResize);
        G.wahl.bei('spaltenHandy', beiResize);
        flaeche.addEventListener('click', function (e) {
          var t = e.target.closest ? e.target.closest('.w-foto') : null;
          if (!t || document.body.classList.contains('im-wechsel')) return;
          var f = fotos[Number(t.dataset.fi)];
          if (f) G.app.galerieKlick(f.pi, { el: t, bi: f.bi });
        });
      },
      /** 圖集 sichtbar und aktiv (beim ersten Mal wird sie gebaut). Gibt die „bereit“-Versprechen des ersten Bildschirms. */
      zeigen: function () {
        aktiv = true;
        s.classList.remove('aus');
        beobachten();
        if (!gebaut) bauen();
        else if (schmutzig) {
          schmutzig = false;
          var alt = M; messen();
          if (!gleich(alt, M)) zuruecksetzen();
        }
        aktualisieren();
        var vh = s.clientHeight, oben0 = s.scrollTop - versatz, liste = [];
        gerendert.forEach(function (it) { if (it.y < oben0 + vh && it.y + it.h > oben0 && it.bereit) liste.push(it.bereit); });
        return liste;
      },
      verstecken: function () {
        aktiv = false;
        s.classList.add('aus');
        s.style.opacity = '';
      },
      /** Einstieg: Bilder, die ins Bild kommen, noch nicht zeigen (sie laden aber schon). */
      halten: function () { halten = true; },
      /** Einstieg: alle gesammelten Bilder auf einmal (in zufälliger Reihenfolge, mit eigenen Zeiten) einblenden.
          Bis alle da sind, bleibt die Fläche leer (keine grauen Platzhalter) – jedes Bild erscheint für sich. */
      freigeben: function (opt) {
        halten = false;
        var b = s.getBoundingClientRect();
        var liste = [], daneben = [];
        gehalten.forEach(function (it) {
          if (!it.el || !it.el.isConnected || !it.inhalt.classList.contains('vor-aufstieg')) return;
          (imBereichSichtbar(it.el.getBoundingClientRect(), b) ? liste : daneben).push(it);
        });
        gehalten = [];
        // knapp außerhalb des Fensters (der Beobachter meldet etwas früher): ohne Aufsteigen bereitstellen
        G.beimScrollenZeigen(daneben.map(function (it) { return it.inhalt; }));
        aufsteigenLassen(liste, opt);
        return liste.length;
      },
      /** Ladebildschirm erneut: die sichtbaren Bilder verschwinden (unter dem Ladebildschirm) und werden gehalten. */
      nochmal: function () {
        halten = true;
        var b = s.getBoundingClientRect();
        gerendert.forEach(function (it) {
          if (!it.el || !it.inhalt) return;
          if (it.inhalt.getAnimations) it.inhalt.getAnimations().forEach(function (a) { a.cancel(); });
          G.welle.heraus([it.inhalt]);
          it.inhalt.classList.add('vor-aufstieg');
          if (imBereichSichtbar(it.el.getBoundingClientRect(), b)) gehalten.push(it);
          else if (beobachter) beobachter.observe(it.el);
        });
        return null;
      },
      element: function () { return s; },
      leer: function () { return !fotos.length; },
      /** Ladebildschirm 3: haken(it, img, foto) übernimmt jede neu gebaute Kachel (gibt true zurück); null = wieder normal. */
      stufen: function (haken) { stufenHaken = haken || null; },
      /** Jede Kachel im DOM: fn(it, img, foto, imFenster). */
      jedeKachel: function (fn) {
        var b = s.getBoundingClientRect();
        gerendert.slice().forEach(function (it) { if (it.el && it.inhalt) fn(it, it.inhalt, fotos[it.fi], imBereichSichtbar(it.el.getBoundingClientRect(), b)); });
      },
      /** Alles, was vorgehalten wird (Bildschirm und je 1,5 Bildschirme darüber und darunter): die bereit-Versprechen
          (geladen UND dekodiert) – der Ladebildschirm zeigt daran den echten Fortschritt. */
      vorrat: function () {
        var liste = gerendert.filter(function (it) { return it.bereit && !it.zurueck; }).map(function (it) { return it.bereit; });
        if (!vorratFertig) Promise.all(liste).then(zurueckLaden, zurueckLaden);
        return liste;
      },
      /** Kacheln von 作品 im Hintergrund vorladen (G.nachladen.vorab, vor den großen Fassungen, nie beim Scrollen):
          zuerst die Bilder rund um jedes sichtbare Bild in 圖集 (dorthin springt ein Bildklick; Nachbarn im Projekt nach
          Abstand), dann alle Projekte von oben nach unten. Wird neu geplant, wenn das Scrollen im 圖集 ruht. */
      werkeVorladen: function () {
        var urls = [], hat = {}, add = function (f) { if (f && !hat[f.klein]) { hat[f.klein] = 1; urls.push(f.klein); } };
        var ziele = aktiv ? this.sichtbareFotos() : [];
        var R = (C.werke.vorladenUm != null ? C.werke.vorladenUm : 6);
        for (var d = 0; d <= R; d++) ziele.forEach(function (q) {
          var bs = G.projekte[q.pi].bilder; add(bs[q.bi - d]); add(bs[q.bi + d]);
        });
        G.projekte.forEach(function (p) { p.bilder.forEach(add); });
        G.nachladen.vorab(urls);
      },
      /** Bilder der Wand, die gerade im Scrollbereich zu sehen sind (optional nur eines Projekts). */
      sichtbareFotos: function (pi) {
        var b = s.getBoundingClientRect(), out = [];
        gerendert.forEach(function (it) {
          if (!it.el) return;
          var f = fotos[it.fi];
          if (pi != null && f.pi !== pi) return;
          var r = it.el.getBoundingClientRect();
          if (imBereichSichtbar(r, b)) out.push({ el: it.el, pi: f.pi, bi: f.bi, rect: r, it: it, sichtbar: !it.inhalt.classList.contains('vor-aufstieg') });
        });
        return out;
      },
      /** Feinschliff 2, Teil 4: zurück aus dem Projekt – die Bilder im Fenster (außer ausser = Element, das gerade
          zurückgeglitten ist) tauchen wieder einzeln in zufälliger Reihenfolge auf: dieselbe Welle wie nach dem
          Ladebildschirm (G.auftauchenOpt). Knapp außerhalb des Fensters stehen sie einfach da. */
      wiederAuftauchen: function (ausser) {
        var b = s.getBoundingClientRect(), liste = [];
        gerendert.forEach(function (it) {
          if (!it.el || !it.inhalt || it.el === ausser || it.zurueck) return;
          if (!imBereichSichtbar(it.el.getBoundingClientRect(), b)) return;
          if (it.inhalt.getAnimations) it.inhalt.getAnimations().forEach(function (a) { a.cancel(); });
          G.welle.heraus([it.inhalt]);
          liste.push(it);
        });
        aufsteigenLassen(liste, G.auftauchenOpt());
        return liste.length;
      },
      /** Ein Bild der Wand sofort zeigen (es nimmt nicht mehr an der Welle teil). */
      sofortZeigen: function (it) {
        if (!it || !it.inhalt) return;
        G.welle.heraus([it.inhalt]);
        it.inhalt.classList.remove('vor-aufstieg');
        if (beobachter && it.el) beobachter.unobserve(it.el);
      },
      sprachen: function () {
        s.setAttribute('aria-label', G.kopfWort('galerie'));
        gerendert.forEach(function (it) {
          if (!it.el) return;
          var p = G.projekte[fotos[it.fi].pi];
          it.el.setAttribute('aria-label', G.projektName(p));
        });
      },
      /** zum Testen in der Konsole */
      _stand: function () { return { items: items.length, imDom: gerendert.length, spalten: n, scroll: s.scrollTop, versatz: versatz }; },
      _items: function () { return items.map(function (it) { return { c: it.c, y: it.y, h: it.h, fi: it.fi }; }); },
      _masse: function () { return M; }
    };
  })();

  /* =====================================================================
     作品 – alle Projekte als Blöcke
     ===================================================================== */
  G.werke = (function () {
    var s, flaeche, items = [], bloecke = [], M = null, hoehe = 0, gebaut = false, aktiv = false, schmutzig = true;
    // Navigation neu (Auftrag v4): Projektansicht = NUR dieses eine Projekt (pi), ohne Titel, darüber und darunter
    // nichts; null = alle Projekte untereinander (Navigation alt)
    var nur = null;
    // Feinschliff 2, Teil 3: { pi, bi, rect } – das angeklickte Bild und seine Lage in der Galerie (s. anordnen)
    var vorzug = null;
    var beobLaden = null, beobAuf = null, stapel = [];

    /** Abstand zwischen zwei Blöcken = Bildabstand (Werkzeug „Abstand“); dazu kommt der Titel des nächsten Blocks. */
    function blockAbstand() { return (M && M.abstand) || G.mass().abstand; }

    /** Titel über dem Block: nur Name und Jahr, in der eingestellten Sprache. */
    function titelFuellen(b) {
      var p = G.projekte[b.pi];
      b.name.textContent = G.projektName(p);
      b.name.lang = G.sprache === 'en' ? 'en' : 'zh-Hant-TW';
      b.jahr.textContent = p.info.jahr;
      b.jahr.hidden = !p.info.jahr;
    }
    function bauen() {
      G.projekte.forEach(function (p, pi) {
        var b = { pi: pi, items: [] };
        var t = G.el('div', 'wk-titel');
        b.name = G.el('h2', 'wk-name');
        b.jahr = G.el('span', 'wk-jahr');
        t.appendChild(b.name); t.appendChild(b.jahr);
        flaeche.appendChild(t);
        titelFuellen(b);
        b.titel = { art: 'titel', pi: pi, el: t, auf: t, bereit: Promise.resolve(true) };
        items.push(b.titel);
        p.bilder.forEach(function (f, bi) {
          var el = G.el('button', 'wk-foto');
          el.type = 'button';
          el.dataset.pi = pi; el.dataset.bi = bi;
          var img = new Image();
          img.decoding = 'async';
          img.alt = '';
          el.appendChild(img);
          G.platzhalter(el, f.ph);                 // unscharfe Fassung, bis die Kachel da ist
          flaeche.appendChild(el);
          var it = { art: 'bild', pi: pi, bi: bi, f: f, el: el, img: img, auf: img, bereit: G.bildBereit(img) };
          items.push(it); b.items.push(it);
        });
        if (p.hatText) {
          var k = G.el('button', 'wk-kachel');
          k.type = 'button';
          k.dataset.pi = pi; k.dataset.bi = p.bilder.length;
          var inhalt = G.el('div', 'wk-k-inhalt');
          G.textBauen(p, inhalt, false);
          k.appendChild(inhalt);
          flaeche.appendChild(k);
          var kt = { art: 'text', pi: pi, bi: p.bilder.length, el: k, auf: k, inhalt: inhalt, bereit: Promise.resolve(true) };
          items.push(kt); b.items.push(kt);
        }
        bloecke.push(b);
      });
      beschriften();
      gebaut = true;
    }
    function beschriften() {
      items.forEach(function (it) {
        var p = G.projekte[it.pi];
        if (it.art === 'bild') it.el.setAttribute('aria-label', G.projektName(p) + ' – ' + G.t('bild') + ' ' + (it.bi + 1));
        if (it.art === 'text') it.el.setAttribute('aria-label', G.projektName(p) + ' – ' + G.t('textSeite'));
      });
    }
    function setzen(it) {
      var e = it.el.style;
      e.left = it.x + 'px'; e.top = it.y + 'px'; e.width = it.w + 'px';
      if (it.art !== 'titel') e.height = it.h + 'px';
    }
    /** Alle Blöcke untereinander. In einem Block beginnen alle Spalten oben auf einer Linie; jedes Bild kommt in die
        kürzeste Spalte (die Reihenfolge aus projekt.json bleibt lesbar), die Textkachel zuletzt. Fugen laufen nie
        über alle Spalten durch. */
    function anordnen() {
      M = masse();
      // Projektnamen in 作品 an/aus (Werkzeug, config.js → werke.titel): aus = kein Titel über den Blöcken, dafür ein etwas
      // größerer Abstand zwischen den Blöcken (Bildabstand × werke.abstandOhneTitel); das Einrasten nimmt dann den Anfang
      // des Blocks (b.oben = Oberkante der ersten Bilder minus Seitenrand)
      var mitTitel = G.wahl.get('projektnamen') !== false && nur == null;
      // (Handy und PC getrennt, × Bildabstand wie der Regler: werke.blockabstandHandy / blockabstandPc – im Export 15 / 20)
      var faktor = Number(G.wahl.get('abstandOhneTitel')) || C.werke.abstandOhneTitel || 3;
      var eigen = G.wahl.get(G.istHandy() ? 'blockabstandHandy' : 'blockabstandPc');
      if (eigen != null && eigen !== '' && Number(eigen) >= 0) faktor = Number(eigen);
      var ohne = Math.round(M.abstand * faktor);
      var n = M.n, sb = M.spaltenB, ab = M.abstand, y = mitTitel ? 0 : M.rand, luecke = mitTitel ? blockAbstand() : ohne;
      bloecke.forEach(function (b, bnr) {
        if (nur != null && b.pi !== nur) {                // Projektansicht: die anderen Projekte gibt es hier nicht
          b.titel.el.hidden = true; b.titel.weg = true;
          b.items.forEach(function (it) { it.weg = true; it.el.hidden = true; });
          b.oben = b.unten = -1;
          return;
        }
        b.titel.weg = nur != null;
        b.oben = mitTitel ? y : Math.max(0, y - M.rand);
        var t = b.titel;
        t.el.hidden = !mitTitel;
        t.x = M.rand; t.y = y; t.w = M.innen;
        setzen(t);
        t.h = mitTitel ? t.el.offsetHeight : 0;
        y += t.h;
        // die Textkachel nur, wenn es einen Text in der eingestellten Sprache gibt
        var p = G.projekte[b.pi], da = b.items.filter(function (it) {
          it.weg = it.art === 'text' && !G.hatText(p);
          it.el.hidden = it.weg;
          return !it.weg;
        });
        var k = Math.min(n, da.length);
        // Mauerwerk für eine Reihenfolge (ohne etwas zu setzen): je Bild Spalte und Höhe in der Spalte
        var legen = function (liste) {
          var h = [], fugen = [], lage = [];
          for (var c0 = 0; c0 < k; c0++) { h.push(0); fugen.push([]); }
          var fugenNah = function (c, yy) {
            var zahl = 0;
            for (var i = 0; i < k; i++) {
              if (i === c) continue;
              for (var j = 0; j < fugen[i].length; j++) if (Math.abs(fugen[i][j] - yy) < K.fugenAbstand) { zahl++; break; }
            }
            return zahl;
          };
          liste.forEach(function (it) {
            // Spalte: die kürzeste – außer ihre neue Fuge läge in allen anderen Spalten auf gleicher Höhe (Fuge über die
            // ganze Breite); dann die nächstkürzere, bei der das nicht so ist. Nie eine größere Fuge: jede Fuge ist genau
            // der Bildabstand (Bug B: früher wurde das Bild dafür um fugenAbstand + Abstand tiefer gesetzt).
            var hh = it.art === 'text' ? sb / C.textKachel.seitenverhaeltnis : sb / it.f.v;
            var reihe = h.map(function (v, i) { return i; }).sort(function (a2, b2) { return (h[a2] - h[b2]) || (a2 - b2); });
            var c = reihe[0];
            if (k >= 3) {
              for (var r = 0; r < reihe.length; r++) {
                var cc = reihe[r];
                if (h[cc] > h[reihe[0]] + hh * 0.6) break;              // (nicht zu weit von der Lesefolge weg)
                if (!(h[cc] > 0 && fugenNah(cc, h[cc] + hh + ab / 2) >= k - 1)) { c = cc; break; }
              }
            }
            var yy = h[c];
            if (yy > 0) fugen[c].push(yy - ab / 2);
            fugen[c].push(yy + hh + ab / 2);
            lage.push({ it: it, c: c, yy: yy, hh: hh });
            h[c] = yy + hh + ab;
          });
          return { lage: lage, h: h };
        };
        // Feinschliff 2, Teil 3: das angeklickte Bild (vorzug) bekommt einen Platz im ersten Bildschirm, und zwar den, der
        // seiner jetzigen Lage am nächsten liegt; die übrigen füllen die restlichen Plätze in der Reihenfolge des Backends.
        // Gesucht wird über alle Stellen, an denen es in die Reihenfolge eingefügt werden kann.
        var plan = null;
        if (nur != null && vorzug && vorzug.pi === b.pi) {
          var anker = null;
          da.forEach(function (it) { if (it.bi === vorzug.bi && it.art === 'bild') anker = it; });
          if (anker) {
            var ohneA = da.filter(function (it) { return it !== anker; });
            var nBilder = ohneA.filter(function (it) { return it.art !== 'text'; }).length;
            var vh = s.clientHeight || window.innerHeight, sr = s.getBoundingClientRect(), r0 = vorzug.rect;
            var bester = null, bestD = Infinity, notD = Infinity, not = null;
            for (var j = 0; j <= nBilder; j++) {
              var folge = ohneA.slice(0, j).concat([anker], ohneA.slice(j));
              var pl = legen(folge), la = pl.lage[j];
              var top = y + la.yy, links = M.rand + la.c * (sb + ab);
              var dx = sr.left + links + sb / 2 - (r0.left + r0.width / 2), dy = sr.top + top + la.hh / 2 - (r0.top + r0.height / 2);
              var dd = dx * dx + dy * dy;
              if (top + la.hh <= vh - M.rand + 0.5) { if (dd < bestD) { bestD = dd; bester = pl; } }
              else if (top < vh && dd < notD) { notD = dd; not = pl; }      // (zu groß fürs Fenster: wenigstens oben drin)
            }
            plan = bester || not;
          }
        }
        if (!plan) plan = legen(da);
        plan.lage.forEach(function (la) {
          var it = la.it;
          it.c = la.c; it.x = M.rand + la.c * (sb + ab); it.y = y + la.yy; it.w = sb; it.h = la.hh;
          setzen(it);
        });
        var h = plan.h;
        b.unten = y + Math.max.apply(null, h.concat([0])) - ab;
        y = b.unten + (nur == null && bnr < bloecke.length - 1 ? luecke : 0);
      });
      hoehe = y;
      hoeheSetzen();
      schmutzig = false;
    }
    /** Höhe der Fläche: unten genug Platz, dass auch der letzte Block mit seinem Titel ganz oben stehen kann. */
    function hoeheSetzen() {
      var vh = s.clientHeight || window.innerHeight, letzter = bloecke[bloecke.length - 1];
      if (nur != null) {                                 // Projektansicht: genau das Projekt; unten Platz für den Knopf
        var q = G.mass().q;
        flaeche.style.height = Math.ceil(hoehe + M.rand + q.knopf + q.rand) + 'px';
        return;
      }
      var h = Math.max(hoehe + blockAbstand() * 0.6, letzter ? letzter.oben + vh : 0);
      flaeche.style.height = Math.ceil(h) + 'px';
    }
    function laden(it) {
      if (it.art === 'bild' && !it.img.getAttribute('src')) {
        G.kachelLaden(it.img, it.f.klein);
        G.nachladen.dazu(it.f.gross, G.nachladen.laeuft(), G.brauchtGross(it.w) ? function () { G.grossTauschen(it.img, it.f.gross); } : null);
      }
      return it.bereit;
    }
    function finden(el) { for (var i = 0; i < items.length; i++) if (items[i].el === el) return items[i]; return null; }

    function beobachterBauen() {
      if (!window.IntersectionObserver) return;
      beobLaden = new IntersectionObserver(function (ee) {
        ee.forEach(function (e) { if (e.isIntersecting) { beobLaden.unobserve(e.target); var it = finden(e.target); if (it) laden(it); } });
      }, { root: s, rootMargin: '150% 0px 150% 0px' });
      beobAuf = new IntersectionObserver(function (ee) {
        ee.forEach(function (e) {
          if (!e.isIntersecting) return;
          beobAuf.unobserve(e.target);
          var it = finden(e.target);
          if (it && it.auf.classList.contains('vor-aufstieg')) stapel.push(it);
        });
        // beim Scrollen: vorgeladene Bilder (und Titel) stehen sofort da – nie eine leere Stelle (Nachtrag 2, Punkt 4);
        // ohne Sammel-Zeitgeber (der würde beim durchgehenden Scrollen immer wieder neu gestellt)
        if (stapel.length && aktiv) { stapel.forEach(laden); G.beimScrollenZeigen(stapel.map(function (it) { return it.auf; })); }
        stapel = [];
      }, { root: s, threshold: 0, rootMargin: '25% 0px 25% 0px' });   // etwas vor dem Fenster: steht schon da, wenn es hereinkommt
    }
    /** Titel und Bilder steigen von oben nach unten auf (innerhalb einer Reihe von links nach rechts). */
    function aufsteigen(liste, opt) {
      liste = liste.slice().sort(function (a, b) { return (a.y - b.y) || (a.x - b.x); });
      liste.forEach(laden);
      G.welle.einreihen(liste.map(function (it) { return { els: [it.auf], bereit: it.bereit }; }), opt);
    }
    function sichtbar(it) { if (it.weg) return false; var t = it.y - s.scrollTop; return t < s.clientHeight && t + (it.h || 0) > 0; }
    function abbrechen(el) { if (el.getAnimations) el.getAnimations().forEach(function (a) { a.cancel(); }); }
    /** Alles auf „noch nicht gezeigt“ (vor dem Umsortieren und beim Verlassen). */
    function zuruecksetzen() {
      stapel = [];
      items.forEach(function (it) {
        if (beobLaden) beobLaden.unobserve(it.el);
        if (beobAuf) beobAuf.unobserve(it.el);
        G.welle.heraus([it.auf]);
        abbrechen(it.el); if (it.auf !== it.el) abbrechen(it.auf);
        it.el.style.opacity = ''; it.el.style.visibility = '';
        it.auf.classList.add('vor-aufstieg');
      });
    }

    /* Einrasten auf Projektanfänge (Nachtrag 3, Punkt 7; config.js → werke.einrasten) – eingebaut in das weiche
       Scrollen (js/scroll.js). Eine Geste = alle Eingaben (Mausrad, Trackpad, Finger, Tasten), bis 0,15 s Ruhe ist.
       Dann wird geprüft, wo die Ansicht ankommt (beim Mausrad: das Ziel des Gleitens), und in welche Richtung es ging:
         nach unten: ein Titel in der oberen Bildschirmhälfte → weich dorthin; sonst ein Titel knapp über dem oberen
                     Rand (gerade überfahren) → zurück zu ihm;
         nach oben:  ein Titel knapp über dem oberen Rand (er kommt gleich) oder knapp darunter (gerade überfahren)
                     → zum nächsten von beiden.
       Hat die Geste zwei oder mehr Projektanfänge überquert (schnelles Scrollen über mehrere Projekte), passiert nichts.
       Das Gleiten beginnt mit dem Schwung der Bewegung und läuft weich aus; jede neue Eingabe übernimmt sofort. */
    var rast = { uhr: null, finger: false, stillBis: 0, geste: null };
    function rastAbbrechen() { if (G.weich.gleitet(s)) G.weich.stopp(s); }
    function rastEingabe() {
      var E = W.einrasten;
      if (!E || !E.an || !aktiv || performance.now() < rast.stillBis) return;
      if (!rast.geste) rast.geste = { start: s.scrollTop };
      clearTimeout(rast.uhr);
      rast.uhr = setTimeout(rastPruefen, E.ruhe != null ? E.ruhe : 150);
    }
    /** Ziel des Einrastens für eine Geste von start nach ende (oder null). */
    function rastZiel(start, ende) {
      var E = W.einrasten, vh = s.clientHeight, richtung = ende - start;
      if (Math.abs(richtung) < 1) return null;
      var lo = Math.min(start, ende), hi = Math.max(start, ende), ueber = 0;
      bloecke.forEach(function (b) { if (b.oben > lo + 1 && b.oben < hi - 1) ueber++; });
      if (ueber >= 2) return null;                                   // schnell über mehrere Projekte: nie einrasten
      var vor = null, zurueck = null;
      bloecke.forEach(function (b) {
        var d = b.oben - ende;                                       // > 0: der Titel steht unter dem oberen Rand
        if (richtung > 0) {
          if (d >= 0 && d <= vh * E.bereich && (vor == null || d < vor)) vor = d;
          if (d < 0 && d >= -vh * E.darueber && (zurueck == null || d > zurueck)) zurueck = d;
        } else if (d >= -vh * E.darueber && d <= vh * E.zurueck && (vor == null || Math.abs(d) < Math.abs(vor))) vor = d;
      });
      var d = vor != null ? vor : zurueck;
      return d == null ? null : G.klemmen(ende + d, 0, Math.max(0, s.scrollHeight - vh));
    }
    function rastPruefen() {
      rast.uhr = null;
      var E = W.einrasten, g = rast.geste;
      if (!E || !E.an || !aktiv || rast.finger || G.modus !== 'voll' || nur != null) return;   // (Finger noch drauf: touchend prüft; Projektansicht: nichts einzurasten)
      rast.geste = null;
      if (!g || performance.now() < rast.stillBis || document.body.classList.contains('im-wechsel')) return;
      if ((G.bild && G.bild.offen()) || (G.seiten && G.seiten.offen())) return;
      var ende = G.weich.ziel(s), ziel = rastZiel(g.start, ende);
      rast.letzte = { start: g.start, ende: ende, ziel: ziel, zeit: performance.now() };
      if (ziel == null || Math.abs(ziel - ende) < 1.5) return;
      var weg = Math.abs(ziel - s.scrollTop), vh = s.clientHeight;
      G.weich.gleiten(s, ziel, Math.round(E.dauer * (0.7 + 0.6 * Math.min(1, weg / (vh * 0.5)))));
    }
    function rastBeiScroll() {
      if (G.weich.eigen(s)) return;                // eigene Bewegung (Mausrad weich, Einrasten) – keine neue Eingabe
      rastEingabe();
    }
    function rastHand() { rastAbbrechen(); }

    var resizeUhr = null;
    function beiResize() {
      clearTimeout(resizeUhr);
      resizeUhr = setTimeout(function () {
        if (!gebaut) return;
        if (!aktiv) { schmutzig = true; return; }
        // Anker beim Neuordnen: das oberste sichtbare Bild bleibt, wo es ist
        var anker = null;
        for (var i = 0; i < items.length; i++) if (items[i].art !== 'titel' && sichtbar(items[i])) { anker = items[i]; break; }
        var abstandOben = anker ? anker.y - s.scrollTop : 0;
        rast.stillBis = performance.now() + 400;
        anordnen();
        if (anker) s.scrollTop = anker.y - abstandOben;
      }, 180);
    }

    return {
      init: function () {
        s = G.el('section', 'werke aus');
        s.setAttribute('aria-label', G.kopfWort('werke'));
        flaeche = G.el('div', 'flaeche');
        s.appendChild(flaeche);
        document.getElementById('buehne').appendChild(s);
        beobachterBauen();
        window.addEventListener('resize', beiResize);
        G.wahl.bei('abstand', beiResize);
        G.wahl.bei('spaltenHandy', beiResize);
        G.wahl.bei('projektnamen', beiResize);
        G.wahl.bei('abstandOhneTitel', beiResize);
        G.wahl.bei('blockabstandHandy', beiResize); G.wahl.bei('blockabstandPc', beiResize);
        s.addEventListener('scroll', rastBeiScroll, { passive: true });
        G.weich.anmelden(s, { eingabe: rastEingabe });   // Mausrad weich + Einrasten (js/scroll.js)
        ['keydown', 'pointerdown'].forEach(function (t) { s.addEventListener(t, rastHand, { passive: true }); });
        s.addEventListener('touchstart', function () { rast.finger = true; rastAbbrechen(); rastEingabe(); }, { passive: true });
        s.addEventListener('touchend', function () { rast.finger = false; rastEingabe(); }, { passive: true });
        s.addEventListener('touchcancel', function () { rast.finger = false; }, { passive: true });
        flaeche.addEventListener('click', function (e) {
          var t = e.target.closest ? e.target.closest('.wk-foto, .wk-kachel') : null;
          if (!t || document.body.classList.contains('im-wechsel')) return;
          G.app.bildOeffnen(Number(t.dataset.pi), Number(t.dataset.bi));
        });
      },
      /** Navigation neu: nur Projekt pi zeigen (null = alle untereinander). Wirkt beim nächsten vorbereiten(). */
      einzeln: function (pi, vz) {
        pi = pi == null ? null : pi; vz = vz || null;
        if (pi !== nur) { nur = pi; schmutzig = true; }
        if (vz || vorzug) { vorzug = vz; schmutzig = true; }
      },
      nur: function () { return nur; },
      /** Sichtbar machen (alles noch verborgen) und – falls nötig – neu ordnen. */
      vorbereiten: function () {
        if (!gebaut) bauen();
        aktiv = true;
        s.classList.remove('aus');
        s.style.opacity = '';
        zuruecksetzen();
        if (schmutzig || !gleich(M, masse())) anordnen();
        else hoeheSetzen();
      },
      /** Ladebildschirm erneut: alles wieder „noch nicht gezeigt“; → Funktion, die die sichtbaren aufsteigen lässt. */
      nochmal: function () {
        zuruecksetzen();
        var self = this;
        return function (opt) { var l = items.filter(sichtbar); aufsteigen(l, opt); self.beobachten(l); };
      },
      verstecken: function () {
        aktiv = false;
        zuruecksetzen();
        s.classList.add('aus');
        s.style.opacity = '';
      },
      /** Bilder außerhalb (und die nicht genannten) laden und steigen beim Scrollen auf. */
      beobachten: function (ausser) {
        items.forEach(function (it) {
          if (ausser && ausser.indexOf(it) >= 0) return;
          if (!it.auf.classList.contains('vor-aufstieg')) return;
          if (beobLaden) beobLaden.observe(it.el); else laden(it);
          if (beobAuf) beobAuf.observe(it.el); else aufsteigen([it]);
        });
      },
      aufsteigen: aufsteigen,
      laden: laden,
      /** Sprung (Bildklick): die Kacheln rund um das Ziel zuerst laden – Fenster und je ein Bildschirm darüber/darunter,
          nach Abstand zum Ziel (sonst zur Fenstermitte). */
      ladenUm: function (ziel) {
        var st = s.scrollTop, vh = s.clientHeight, cy = ziel ? ziel.y + ziel.h / 2 : st + vh / 2;
        items.filter(function (it) { return it.art === 'bild' && !it.weg && it.y < st + 2 * vh && it.y + it.h > st - vh; })
          .sort(function (a, b) { return Math.abs(a.y + a.h / 2 - cy) - Math.abs(b.y + b.h / 2 - cy); })
          .forEach(laden);
      },
      /** Vorrat des Ladebildschirms: Bildschirm + vorratReihen Reihen darunter und darüber laden (eine Reihe = mittlere
          Kachelhöhe + Bildabstand); → bereit-Versprechen. Der Rest lädt danach beim Scrollen (beobLaden). */
      vorrat: function () {
        var hs = items.filter(function (it) { return it.art === 'bild'; }).map(function (it) { return it.h; }).sort(function (a, b) { return a - b; });
        var reihe = (hs.length ? hs[hs.length >> 1] : 200) + (M ? M.abstand : 10);
        var st = s.scrollTop, vh = s.clientHeight, v = (K.vorratReihen != null ? K.vorratReihen : 2) * reihe;
        var vo = (K.vorratReihenOben != null ? K.vorratReihenOben : (K.vorratReihen != null ? K.vorratReihen : 2)) * reihe;
        return items.filter(function (it) { return it.art === 'bild' && !it.weg && it.y < st + vh + v && it.y + it.h > st - vo; })
          .map(function (it) { laden(it); return it.bereit; });
      },
      /** Scrollstelle, an der 作品 für Projekt pi beginnt: Titel oben bündig unter der Kopfzeile. Wäre das Bild bi dann
          zu weniger als der Hälfte zu sehen (sehr großes Projekt), rückt die Ansicht so weit nach, dass es ganz im
          Fenster steht – sonst flöge es unsichtbar unten hinaus. */
      zielScroll: function (pi, bi) {
        if (pi == null || !bloecke[pi]) return 0;
        if (nur != null) return 0;                         // Feinschliff 2, Teil 3: die Projektansicht startet immer ganz oben
        var y = bloecke[pi].oben, vh = s.clientHeight;
        var it = bi != null ? this.item(pi, bi) : null;
        if (it && it.y + it.h / 2 > y + vh) y = it.y + it.h - vh + 2 * M.rand;
        return G.klemmen(Math.round(y), 0, Math.max(0, s.scrollHeight - vh));
      },
      scrollen: function (y, sanft) {
        rastAbbrechen();
        G.weich.stopp(s);
        rast.stillBis = performance.now() + (sanft ? W.scrollen + 400 : 300);   // eigenes Scrollen rastet nicht ein
        y = G.klemmen(Math.round(y), 0, Math.max(0, s.scrollHeight - s.clientHeight));
        if (sanft && G.modus === 'voll' && Math.abs(s.scrollTop - y) > 2) s.scrollTo({ top: y, behavior: 'smooth' });
        else s.scrollTop = y;
      },
      scrollStand: function () { return s.scrollTop; },
      /** Lage eines Elements auf dem Bildschirm (ohne laufende Animation). */
      rect: function (it) {
        var r = s.getBoundingClientRect();
        var top = r.top + it.y - s.scrollTop;
        return { left: r.left + it.x, top: top, width: it.w, height: it.h, right: r.left + it.x + it.w, bottom: top + it.h };
      },
      item: function (pi, bi) {
        var b = bloecke[pi];
        if (!b) return null;
        for (var i = 0; i < b.items.length; i++) if (b.items[i].bi === bi) return b.items[i];
        return null;
      },
      items: function () { return items; },
      sichtbare: function () { return items.filter(sichtbar); },
      blockOben: function (pi) { return bloecke[pi] ? bloecke[pi].oben : 0; },
      element: function () { return s; },
      aktiv: function () { return aktiv; },
      /** Ein Element sofort zeigen (es steigt nicht mehr auf). */
      sofortZeigen: function (it) {
        G.welle.heraus([it.auf]);
        it.auf.classList.remove('vor-aufstieg');
        if (beobAuf) beobAuf.unobserve(it.el);
        if (beobLaden) beobLaden.unobserve(it.el);
      },
      /** Seite bi von Projekt pi (Bild oder Textkachel) ganz ins Fenster holen – z. B. bevor die Großansicht dorthin
          zurückschrumpft. */
      zeigeSeite: function (pi, bi) {
        var it = this.item(pi, bi);
        if (!it) return null;
        var t = it.y - s.scrollTop, vh = s.clientHeight;
        if (t < M.rand || t + it.h > vh - M.rand) this.scrollen(it.y - Math.max(M.rand, (vh - it.h) / 2));
        if (it.auf.classList.contains('vor-aufstieg')) { laden(it); this.sofortZeigen(it); }
        return it;
      },
      sprachen: function () {
        s.setAttribute('aria-label', G.kopfWort('werke'));
        if (!gebaut) return;
        bloecke.forEach(titelFuellen);
        items.forEach(function (it) {
          if (it.art !== 'text') return;
          G.textBauen(G.projekte[it.pi], it.inhalt, false);
          // eine Kachel, die in der neuen Sprache erst dazukommt, soll gleich zu sehen sein
          if (aktiv && it.weg && G.hatText(G.projekte[it.pi])) { it.auf.classList.remove('vor-aufstieg'); }
        });
        beschriften();
        if (aktiv) {
          var y = s.scrollTop;
          anordnen();
          s.scrollTop = y;
        } else schmutzig = true;
      },
      /** Jemand scrollt von Hand (z. B. Mausrad über der Leiste): laufendes Einrasten abbrechen. */
      hand: rastHand,
      _rast: function () { return { gleitet: G.weich.gleitet(s), wartet: !!rast.uhr, letzte: rast.letzte || null }; },
      _rastZiel: rastZiel,
      _bloecke: function () { return bloecke.map(function (b) { return { pi: b.pi, oben: b.oben, unten: b.unten, n: b.items.length }; }); },
      _masse: function () { return M; }
    };
  })();

  /* =====================================================================
     Umsortieren
     ===================================================================== */
  function naechste(kandidaten, ziel, benutzt) {
    var beste = null, d0 = Infinity;
    var zx = ziel.left + ziel.width / 2, zy = ziel.top + ziel.height / 2;
    kandidaten.forEach(function (q) {
      if (benutzt.indexOf(q.el) >= 0) return;
      var dx = q.rect.left + q.rect.width / 2 - zx, dy = q.rect.top + q.rect.height / 2 - zy, d = dx * dx + dy * dy;
      if (d < d0) { d0 = d; beste = q; }
    });
    return beste;
  }
  function verschiebung(von, nach) {
    return 'translate(' + (von.left - nach.left) + 'px,' + (von.top - nach.top) + 'px) scale(' + (von.width / nach.width) + ',' + (von.height / nach.height) + ')';
  }
  /** Länge eines Flugs (px) – für die Dauer passend zur Strecke. */
  function weg(von, nach) { return Math.max(Math.hypot(von.left - nach.left, von.top - nach.top), Math.abs(von.width - nach.width)); }
  function wechselAn() { document.body.classList.add('im-wechsel'); }
  function wechselAus() { document.body.classList.remove('im-wechsel'); }

  /* ---------------------------------------------------------------------
     Übergang „Einblenden“ (Korrektur v4, Standard; config.js → werke.uebergang, Werkzeug „Übergang“):
     Galerie → Projekt: alle anderen Bilder blenden aus, NUR das angeklickte Bild gleitet an seinen Platz im Projekt,
     danach blenden die übrigen Projektbilder nacheinander ein. Bis dahin ist von der Projektansicht nichts zu sehen –
     auch nicht ihre unscharfen Platzhalter (sie waren die Ursache des Zuckens beim Umsortieren).
     Projekt → Galerie (umgekehrt): die übrigen blenden nacheinander aus, ein Bild (das angeklickte, sonst das mittigste
     sichtbare) gleitet an seinen Platz in der Galerie zurück, während die Galerie einblendet.
     --------------------------------------------------------------------- */
  var einLauf = 0, letzterAnker = null;
  function einblendenAn() { return G.wahl.get('uebergang') !== 'umsortieren'; }
  function nachEinander(liste, an, dauer, versatz) {
    var lauf = einLauf;
    liste.slice().sort(function (a, b) { return (a.y - b.y) || (a.x - b.x); }).forEach(function (it, i) {
      var start = function () {
        if (lauf !== einLauf) return;
        it.el.style.opacity = '';
        if (!dauer) { if (!an) it.el.style.opacity = '0'; return; }
        G.animiere(it.el, an ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }],
          { duration: dauer, easing: an ? G.kurve.rein : G.kurve.raus, fill: an ? 'backwards' : 'forwards' });
      };
      var t = G.versatz(i, G.modus === 'voll' ? versatz : 0);
      if (t) setTimeout(start, t); else start();
    });
    return liste.length ? G.versatz(liste.length - 1, G.modus === 'voll' ? versatz : 0) + dauer : 0;
  }
  /** Lage des gleitenden Bilds bei Fortschritt p (0 = Galerie, 1 = Ziel): verschiebung() mit Ursprung in der Mitte. */
  function flugRect(von, nach, p) {
    var sx = (von.width / nach.width) * (1 - p) + p, sy = (von.height / nach.height) * (1 - p) + p;
    var w = nach.width * sx, h = nach.height * sy;
    var cx = nach.left + nach.width / 2 + (von.left - nach.left) * (1 - p), cy = nach.top + nach.height / 2 + (von.top - nach.top) * (1 - p);
    return { left: cx - w / 2, top: cy - h / 2, right: cx + w / 2, bottom: cy + h / 2 };
  }
  /** Feinschliff 2, Teil 3: jedes übrige Bild blendet ein, sobald das gleitende Bild (von → nach in d ms, Kurve wandel)
      seinen Platz nicht mehr überdeckt; nacheinander (mindestens versatz ms auseinander), in der Reihenfolge des Freiwerdens. */
  function sobaldFrei(liste, von, nach, d, dauer, versatz, anim0) {
    var lauf = einLauf, kurve = G.kurveFn('wandel'), schritte = 120, vers = G.modus === 'voll' ? versatz : 0;
    var frei = liste.map(function (it) {
      var r = G.werke.rect(it), zuletzt = -1;
      for (var i = 0; i <= schritte; i++) {
        var f = flugRect(von, nach, kurve(i / schritte));
        if (f.left < r.right - 0.5 && f.right > r.left + 0.5 && f.top < r.bottom - 0.5 && f.bottom > r.top + 0.5) zuletzt = i;
      }
      return { it: it, t: zuletzt < 0 ? 0 : Math.min(d, (zuletzt + 1) / schritte * d) };
    }).sort(function (a, b) { return (a.t - b.t) || (a.it.y - b.it.y) || (a.it.x - b.it.x); });
    var naechst = 0;
    frei.forEach(function (x, i) { x.start = Math.max(x.t, i ? naechst : 0); naechst = x.start + G.versatz(1, vers); });
    // im Takt der Gleit-Animation (ihre eigene Zeit – stimmt auch, wenn Bilder ausfallen oder alles verlangsamt läuft)
    var anim = anim0 || null, t0 = performance.now(), offen = frei.slice();
    (function schritt() {
      if (lauf !== einLauf) return;
      var jetzt;
      if (anim && (anim.playState === 'finished' || anim.currentTime == null)) { anim = null; t0 = performance.now() - d; }   // danach: Uhr
      jetzt = anim ? anim.currentTime : performance.now() - t0;
      while (offen.length && offen[0].start <= jetzt) {
        var x = offen.shift();
        x.it.el.style.opacity = '';
        if (dauer) G.animiere(x.it.el, [{ opacity: 0 }, { opacity: 1 }], { duration: dauer, easing: G.kurve.rein, fill: 'backwards' });
      }
      if (!offen.length) return;
      requestAnimationFrame(schritt);
    })();
    return frei;
  }
  function galerieZuProjektEinblenden(pi, anker) {
    var wk = G.werke, wand = G.wand, wEl = wand.element(), lauf = ++einLauf;
    wechselAn();
    var r0 = anker && anker.el && anker.el.isConnected ? anker.el.getBoundingClientRect() : null;
    // Feinschliff 2, Teil 3: das Projekt startet ganz oben; das angeklickte Bild bekommt dort den nächsten Platz im ersten
    // Bildschirm (G.werke → anordnen, vorzug)
    wk.einzeln(G.navNeu() ? pi : null, G.navNeu() && r0 && pi != null ? { pi: pi, bi: anker.bi, rect: r0 } : null);
    wk.vorbereiten();
    wk.scrollen(wk.zielScroll(pi, anker ? anker.bi : null));
    var sichtbar = wk.sichtbare();
    sichtbar.forEach(function (it) { it.el.style.opacity = '0'; });          // nichts von der Projektansicht zeigt sich vorab
    var ankerIt = r0 && pi != null ? wk.item(pi, anker.bi) : null;
    if (ankerIt && sichtbar.indexOf(ankerIt) < 0) { ankerIt.el.style.opacity = '0'; sichtbar = sichtbar.concat([ankerIt]); }
    letzterAnker = ankerIt ? { pi: ankerIt.pi, bi: ankerIt.bi, el: anker.el } : null;
    var gleiten = G.modus === 'voll' && ankerIt && !wEl.classList.contains('aus');
    var bereit = gleiten ? wk.laden(ankerIt) : Promise.resolve();
    wk.ladenUm(ankerIt || null);
    var rest = sichtbar.filter(function (it) { return !(gleiten && it === ankerIt); });
    rest.forEach(function (it) { wk.sofortZeigen(it); wk.laden(it); });
    return Promise.race([bereit, G.warte(250)]).then(function () {
      if (lauf !== einLauf) return;
      // Feinschliff Teil 1 – kein Überlappen: (1) ALLE anderen Bilder der Galerie blenden aus (ease-in, kurz); das
      // angeklickte steht derweil still an seinem Platz (sein Gegenstück in der Projektansicht liegt genau darüber).
      // (2) Erst dann gleitet es allein über leere Fläche an seinen Platz. (3) Danach die übrigen nacheinander.
      var aus = G.blende(W.einAus != null ? W.einAus : 200), d = 0, ziel = null;
      if (gleiten) {
        ziel = wk.rect(ankerIt);
        d = G.bewegung(G.strecke(W.flug, weg(r0, ziel)));
        wk.sofortZeigen(ankerIt);
        ankerIt.el.style.opacity = '';
        ankerIt.el.style.transform = verschiebung(r0, ziel);             // steht genau über dem Galeriebild
        anker.el.style.visibility = 'hidden';
      }
      var galerieWeg = Promise.resolve();
      if (!wEl.classList.contains('aus')) {
        wEl.style.opacity = '0';
        if (aus) galerieWeg = G.animiere(wEl, [{ opacity: 1 }, { opacity: 0 }], { duration: aus, easing: G.kurve.raus });
      }
      wk.beobachten(sichtbar);
      return Promise.all([galerieWeg, G.warte(aus)]).then(function () {
        wand.verstecken();
        if (anker && anker.el) anker.el.style.visibility = '';
        if (lauf !== einLauf) return;
        var flugFertig = G.warte(0);
        if (gleiten) {
          ankerIt.el.style.transform = '';
          flugFertig = G.animiere(ankerIt.el, [{ transform: verschiebung(r0, ziel) }, { transform: 'none' }], { duration: d, easing: G.kurve.wandel });
          // Feinschliff 2, Teil 3: die übrigen blenden schon WÄHREND des Gleitens nacheinander ein – jedes, sobald das
          // gleitende Bild seinen Platz nicht mehr überdeckt (und auch später nicht mehr überdecken wird)
          var flugAnim = ankerIt.el.getAnimations ? ankerIt.el.getAnimations().slice(-1)[0] : null;
          sobaldFrei(rest, r0, ziel, d, G.blende(W.einDauer || 450), W.einVersatz != null ? W.einVersatz : 70, flugAnim);
          return Promise.all([flugFertig, G.warte(d)]).then(function () {
            if (lauf !== einLauf) return;
            return G.warte(120).then(wechselAus);
          });
        }
        return Promise.all([flugFertig, G.warte(d)]).then(function () {
          if (lauf !== einLauf) return;
          // die übrigen blenden nacheinander ein, erst wenn das Bild angekommen ist
          var t = nachEinander(rest, true, G.blende(W.einDauer || 450), W.einVersatz != null ? W.einVersatz : 70);
          return G.warte(Math.min(t, 120)).then(wechselAus);
        });
      });
    });
  }
  function projektZuGalerieEinblenden() {
    var wk = G.werke, wand = G.wand, wEl = wand.element(), lauf = ++einLauf;
    wechselAn();
    var vorher = wEl.classList.contains('aus');
    wEl.style.opacity = '0';
    var ersteBilder = wand.zeigen();
    var sichtbar = wk.sichtbare().filter(function (it) { return it.el.style.opacity !== '0'; });
    var flug = null;
    if (G.modus === 'voll' && vorher) {
      var ziele = wand.sichtbareFotos(), vh = window.innerHeight, kand = [];
      sichtbar.forEach(function (it) {
        if (it.art !== 'bild' || it.auf.classList.contains('vor-aufstieg')) return;
        var r = wk.rect(it);
        if (r.top < 0 || r.bottom > vh) return;                     // nur ganz sichtbare gleiten zurück
        var gleiche = ziele.filter(function (z) { return z.pi === it.pi && z.bi === it.bi; });
        // Feinschliff 2, Teil 4: das angeklickte Bild an genau die Stelle, von der es kam
        var her = letzterAnker && it.pi === letzterAnker.pi && it.bi === letzterAnker.bi ? gleiche.filter(function (z) { return z.el === letzterAnker.el; })[0] : null;
        var q = her || naechste(gleiche, r, []);
        if (q) kand.push({ it: it, q: q, d: Math.abs(r.top + r.height / 2 - vh / 2) });
      });
      kand.sort(function (a, b) { return a.d - b.d; });
      flug = kand.filter(function (k) { return letzterAnker && k.it.pi === letzterAnker.pi && k.it.bi === letzterAnker.bi; })[0] || kand[0] || null;
    }
    var rest = sichtbar.filter(function (it) { return !flug || it !== flug.it; });
    rest.forEach(function (it) { G.welle.heraus([it.auf]); });
    var ausD = G.blende(G.aus(W.einDauer || 450));
    var t1 = nachEinander(rest.slice().reverse(), false, ausD, (W.einVersatz != null ? W.einVersatz : 70) / 2);
    // Feinschliff Teil 1 – umgekehrt: (1) die übrigen Projektbilder blenden aus, (2) das Bild gleitet allein (zügiger,
    // config.js → werke.einZurueck) an seinen Platz in der Galerie, (3) ERST DANN taucht die Galerie drumherum auf –
    // das Bild bleibt dabei stehen (es liegt in der Projektansicht genau über seinem Galerieplatz).
    return G.warte(t1).then(function () {
      if (lauf !== einLauf) return ersteBilder;
      // (Uhr und Animationen laufen nicht ganz im Gleichschritt: was jetzt noch einen Hauch sichtbar ist, ist weg)
      rest.forEach(function (it) { if (it.el.getAnimations) it.el.getAnimations().forEach(function (a) { a.finish(); }); it.el.style.opacity = '0'; });
      var d = 0, zielR = null, flugZurueck = null;
      if (flug) {
        zielR = wk.rect(flug.it);
        d = G.bewegung(G.strecke(W.einZurueck || 400, weg(flug.q.rect, zielR)));
        wand.sofortZeigen(flug.q.it);
        flug.q.el.style.visibility = 'hidden';
        var flugZurueck = G.animiere(flug.it.el, [{ transform: 'none' }, { transform: verschiebung(flug.q.rect, zielR) }],
          { duration: d, easing: G.kurve.wandel, fill: 'forwards' });
      }
      return Promise.all([G.warte(d), flugZurueck]).then(function () {
        if (lauf !== einLauf) return ersteBilder;
        // Feinschliff 2, Teil 4: danach tauchen die Galeriebilder drumherum einzeln in zufälliger Reihenfolge auf –
        // genau die Welle wie nach dem Ladebildschirm (gleiche Art, gleiches Tempo); das zurückgeglittene Bild steht schon
        wand.wiederAuftauchen(flug ? flug.q.el : null);
        wEl.style.opacity = '';
        if (flug) flug.q.el.style.visibility = '';
        wk.verstecken();
        wechselAus();
        return ersteBilder;
      });
    });
  }

  G.wechsel = {
    _anker: function () { return letzterAnker; },
    /** 圖集 → 作品. pi = Projekt, bei dem 作品 beginnen soll (null = ganz oben); anker = { el, bi } (angeklicktes Bild).
        Standard „Einblenden“ (s. o.); „Umsortieren“ = bisher: alle sichtbaren Bilder gleiten an ihren Platz. */
    galerieZuWerke: function (pi, anker) {
      if (einblendenAn()) return galerieZuProjektEinblenden(pi, anker);
      var wk = G.werke, wand = G.wand, wEl = wand.element();
      wechselAn();
      wk.einzeln(G.navNeu() ? pi : null);            // neu: nur dieses Projekt
      wk.vorbereiten();
      wk.scrollen(wk.zielScroll(pi, anker ? anker.bi : null));
      var sichtbar = wk.sichtbare();
      var r0 = anker && anker.el && anker.el.isConnected ? anker.el.getBoundingClientRect() : null;
      var ankerIt = r0 && pi != null ? wk.item(pi, anker.bi) : null;
      var fluege = [], benutzt = [];
      if (G.modus === 'voll' && !wEl.classList.contains('aus')) {
        var quellen = wand.sichtbareFotos().filter(function (q) { return q.sichtbar; });
        // zuerst das angeklickte Bild (immer), dann alle übrigen sichtbaren Bilder aus der jeweils nächsten Kopie in 圖集
        if (ankerIt) { benutzt.push(anker.el); fluege.push({ it: ankerIt, q: { el: anker.el, rect: r0 } }); }
        sichtbar.forEach(function (it) {
          if (it.art !== 'bild' || it === ankerIt) return;
          var q = naechste(quellen.filter(function (x) { return x.pi === it.pi && x.bi === it.bi; }), wk.rect(it), benutzt);
          if (q) { benutzt.push(q.el); fluege.push({ it: it, q: q }); }
        });
      }
      var ohne = sichtbar.filter(function (it) { return !fluege.some(function (f) { return f.it === it; }); });
      if (ankerIt && sichtbar.indexOf(ankerIt) < 0) sichtbar = sichtbar.concat([ankerIt]);
      var bereit = Promise.all(fluege.map(function (f) { return wk.laden(f.it); }));
      wk.ladenUm(ankerIt || null);                     // die Kacheln rund um das Ziel zuerst (vor dem Beobachter)
      return Promise.race([bereit, G.warte(250)]).then(function () {
        var dauer = 0, aus = G.blende(W.ausblenden);
        fluege.forEach(function (f) {
          var ziel = wk.rect(f.it), d = G.bewegung(G.strecke(W.flug, weg(f.q.rect, ziel)));   // kurze Wege kürzer
          dauer = Math.max(dauer, d);
          f.q.el.style.visibility = 'hidden';
          wk.sofortZeigen(f.it);
          G.animiere(f.it.el, [{ transform: verschiebung(f.q.rect, ziel) }, { transform: 'none' }],
            { duration: d, easing: G.kurve.wandel });
        });
        // der Rest der Galerie blendet aus
        var warten = [G.warte(Math.max(dauer, aus))];
        if (!wEl.classList.contains('aus')) {
          wEl.style.opacity = '0';
          warten.push(G.animiere(wEl, [{ opacity: 1 }, { opacity: 0 }], { duration: aus, easing: G.kurve.raus }));
        }
        // Titel, Textkacheln und die übrigen Bilder steigen auf, sobald die Galerie weicht
        setTimeout(function () { wk.aufsteigen(ohne); }, fluege.length ? G.bewegung(W.aufsteigenNach) : Math.round(aus * 0.4));
        wk.beobachten(sichtbar);
        return Promise.all(warten).then(function () {
          wand.verstecken();
          benutzt.forEach(function (el) { el.style.visibility = ''; });
          wechselAus();
        });
      });
    },

    /** 作品 → 圖集: dieselbe Mischung an derselben Stelle; die Bilder gleiten an ihren Platz in der Galerie zurück. */
    werkeZuGalerie: function () {
      if (einblendenAn()) return projektZuGalerieEinblenden();
      var wk = G.werke, wand = G.wand, wEl = wand.element();
      wechselAn();
      var vorher = wEl.classList.contains('aus');
      wEl.style.opacity = '0';
      var ersteBilder = wand.zeigen();
      var fluege = [], benutzt = [];
      if (G.modus === 'voll' && vorher) {
        var ziele = wand.sichtbareFotos();
        var sichtbar = wk.sichtbare().filter(function (it) { return it.art === 'bild' && !it.auf.classList.contains('vor-aufstieg'); });
        sichtbar.forEach(function (it) {
          var q = naechste(ziele.filter(function (z) { return z.pi === it.pi && z.bi === it.bi; }), wk.rect(it), benutzt);
          if (q) { benutzt.push(q.el); fluege.push({ it: it, q: q }); }
        });
      }
      var dauer = 0, ein = G.blende(W.einblenden);
      fluege.forEach(function (f) {
        var d = G.bewegung(G.strecke(W.zurueckFlug, weg(f.q.rect, wk.rect(f.it))));
        dauer = Math.max(dauer, d);
        wand.sofortZeigen(f.q.it);
        f.q.el.style.visibility = 'hidden';
        G.animiere(f.it.el, [{ transform: 'none' }, { transform: verschiebung(f.q.rect, wk.rect(f.it)) }],
          { duration: d, easing: G.kurve.wandel, fill: 'forwards' });
      });
      // was nicht zurückgleitet (auch Titel und Textkacheln), blendet aus
      wk.sichtbare().forEach(function (it) {
        if (fluege.some(function (f) { return f.it === it; })) return;
        G.animiere(it.el, [{ opacity: 1 }, { opacity: 0 }], { duration: G.blende(G.aus(W.einblenden)), easing: G.kurve.raus, fill: 'forwards' });
      });
      wEl.style.opacity = '';
      var a = ein ? G.animiere(wEl, [{ opacity: 0 }, { opacity: 1 }], { duration: ein, easing: G.kurve.rein }) : Promise.resolve();
      return Promise.all([a, G.warte(Math.max(dauer, ein))]).then(function () {
        benutzt.forEach(function (el) { el.style.visibility = ''; });
        wk.verstecken();
        wechselAus();
        return ersteBilder;
      });
    },

    /** Direkt in 作品 (Adresse #/projects/…): ohne Galerie davor. halten = noch nichts zeigen (Ladebildschirm) –
        dann kommt eine Funktion zurück, die die sichtbaren Bilder aufsteigen lässt. */
    werkeDirekt: function (pi, bi, halten) {
      var wk = G.werke;
      wk.einzeln(G.navNeu() ? pi : null);
      wk.vorbereiten();
      wk.scrollen(wk.zielScroll(pi, bi));
      var sichtbar = wk.sichtbare();
      var los = function (opt) { wk.aufsteigen(sichtbar, opt); wk.beobachten(sichtbar); };
      if (halten) { sichtbar.forEach(wk.laden); return los; }
      los();
      return sichtbar.map(function (it) { return it.bereit; });
    }
  };
})();
