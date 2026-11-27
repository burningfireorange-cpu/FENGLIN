/* Weiches Scrollen – nur für das Mausrad (Nachtrag 3, Punkt 6). Ein Rastschritt des Mausrads springt nicht mehr,
   sondern gleitet: das Ziel springt um den Schritt weiter, die Ansicht folgt ihm in jedem Bild ein Stück (Abstand
   nimmt exponentiell ab – gleichmäßig, ohne Zacken, unabhängig von der Bildrate). Gesamtweg und damit Geschwindigkeit
   bleiben wie beim normalen Scrollen. Trackpad und Touch bleiben nativ (der Browser scrollt selbst).

   Mausrad oder Trackpad? Der Browser sagt es nicht direkt. Erkennung:
     - deltaMode Zeilen/Seiten (Firefox)                                  → Mausrad
     - waagerechter Anteil                                                → Trackpad (für die ganze Geste)
     - Chrome/Edge unter Windows: Schritte zu 120 „wheelDelta“, die nicht
       genau −3 × deltaY sind (so meldet Chrome jedes Trackpad unter macOS) → Mausrad
     - Chrome unter macOS: Mausrad in Vielfachen von 4,000244 px           → Mausrad
     - alles andere (kleine, dichte, fließende Werte)                     → Trackpad
   Eine Geste behält ihre Art, bis 250 ms Ruhe ist (der Schwung eines Trackpads kommt nie ins Gleiten).

   Für 作品 und das Einrasten (Punkt 7): G.weich.gleiten(el, ziel, dauer) – eine weiche Bewegung, die mit der
   aktuellen Geschwindigkeit beginnt und sanft am Ziel ankommt (wie Schwung). Jede neue Eingabe übernimmt sofort.
   Die endlose Galerie verschiebt ihre Fläche ab und zu (still neu zentrieren): G.weich.verschoben(el, delta).
   Einstellungen: config.js → scrollen. */
(function () {
  'use strict';
  var G = window.G, C = G.C;
  var S = C.scrollen || {};
  var MAC_SCHRITT = 4.000244140625;

  G.weich = (function () {
    var liste = [];

    function zustand(el) { for (var i = 0; i < liste.length; i++) if (liste[i].el === el) return liste[i]; return null; }
    function an() { return S.weich !== false && G.modus === 'voll' && G.wahl.get('weich') !== false; }
    function maxScroll(el) { return Math.max(0, el.scrollHeight - el.clientHeight); }

    /* ---------- Mausrad oder Trackpad ---------- */
    var geste = { art: null, zuletzt: 0 };
    function istMacRad(d) {
      var a = Math.abs(d), k = Math.round(a / MAC_SCHRITT);
      return k >= 1 && Math.abs(a - k * MAC_SCHRITT) < 0.01 && Math.abs(a - Math.round(a)) > 0.0001;
    }
    function art(e) {
      var jetzt = performance.now();
      if (geste.art && jetzt - geste.zuletzt < (S.gesteRuhe || 250)) { geste.zuletzt = jetzt; if (e.deltaX) geste.art = 'pad'; return geste.art; }
      var a;
      if (e.deltaMode === 1 || e.deltaMode === 2) a = 'rad';
      else if (e.deltaX) a = 'pad';
      else if (istMacRad(e.deltaY)) a = 'rad';
      else {
        var wd = e.wheelDeltaY;
        a = (wd && Math.abs(wd) % 120 === 0 && wd !== -3 * e.deltaY && Math.abs(e.deltaY) >= 20) ? 'rad' : 'pad';
      }
      geste.art = a; geste.zuletzt = jetzt;
      G.weich.letzteArt = a;
      return a;
    }

    /* ---------- eine Bildfolge je Element ---------- */
    function setzen(st, y) {
      st.el.scrollTop = y;
      st.letzt = st.el.scrollTop;            // (der Browser rundet auf Gerätepixel)
    }
    function schritt(st) {
      return function (jetzt) {
        st.raf = 0;
        if (!st.laeuft) return;
        // hat jemand anderes gescrollt (Tasten, Bildlaufleiste, eigenes scrollTo)? Dann übernimmt er.
        if (Math.abs(st.el.scrollTop - st.letzt) > 2) { stopp(st); return; }
        var dt = Math.min(64, Math.max(1, jetzt - (st.t || jetzt - 16)));
        st.t = jetzt;
        var alt = st.pos, mx = maxScroll(st.el);
        if (st.gleit) {
          var g = st.gleit, u = Math.min(1, (jetzt - g.t0) / g.T);
          // Hermite: Start mit der aktuellen Geschwindigkeit, Ankunft mit Geschwindigkeit 0 (monoton, kein Überschießen)
          var h00 = 2 * u * u * u - 3 * u * u + 1, h10 = u * u * u - 2 * u * u + u, h01 = -2 * u * u * u + 3 * u * u;
          st.pos = h00 * g.p0 + h10 * g.T * g.v0 + h01 * g.p1;
          st.ziel = g.p1;
          if (u >= 1) { st.pos = g.p1; st.gleit = null; }
        } else {
          var k = 1 - Math.exp(-dt / (S.zeit || 110));
          st.pos += (st.ziel - st.pos) * k;
          if (Math.abs(st.ziel - st.pos) < 0.4) st.pos = st.ziel;
        }
        st.pos = G.klemmen(st.pos, 0, mx);
        st.v = (st.pos - alt) / dt;
        setzen(st, st.pos);
        if (st.pos === st.ziel && !st.gleit) { st.laeuft = false; st.v = 0; if (st.opt.fertig) st.opt.fertig(); return; }
        st.raf = requestAnimationFrame(schritt(st));
      };
    }
    function starten(st) {
      if (!st.laeuft) { st.laeuft = true; st.t = 0; st.pos = st.el.scrollTop; st.letzt = st.pos; }
      if (!st.raf) st.raf = requestAnimationFrame(schritt(st));
    }
    function stopp(st) {
      if (!st) return;
      if (st.raf) cancelAnimationFrame(st.raf);
      st.raf = 0; st.laeuft = false; st.gleit = null; st.v = 0;
    }

    /** Ein Mausrad-Ereignis auf (oder für) el. → true, wenn es hier weich gescrollt wird. */
    function rad(el, e) {
      var st = zustand(el);
      if (!st || e.ctrlKey) return false;
      if (art(e) !== 'rad' || !an()) {
        if (st.laeuft) stopp(st);                // Trackpad übernimmt
        if (st.opt.eingabe) st.opt.eingabe('pad');
        return false;
      }
      var f = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? el.clientHeight : 1;
      var dy = e.deltaY * f * (S.faktor || 1);
      if (st.gleit) { st.gleit = null; st.ziel = st.pos; }      // Einrasten läuft: die Hand übernimmt sofort
      if (!st.laeuft) { starten(st); st.ziel = st.pos; }
      st.ziel = G.klemmen(st.ziel + dy, 0, maxScroll(el));
      e.preventDefault();
      if (st.opt.eingabe) st.opt.eingabe('rad');
      return true;
    }

    return {
      letzteArt: null,
      /** el weich scrollbar machen. opt.eingabe(art): nach jeder Mausrad-/Trackpad-Eingabe ('rad' | 'pad'),
          opt.fertig(): wenn eine Bewegung zur Ruhe kommt. */
      anmelden: function (el, opt) {
        if (zustand(el)) return;
        var st = { el: el, opt: opt || {}, laeuft: false, raf: 0, pos: 0, ziel: 0, letzt: 0, v: 0, gleit: null, t: 0 };
        liste.push(st);
        el.addEventListener('wheel', function (e) { rad(el, e); }, { passive: false });
      },
      /** Mausrad von woanders (z. B. über der Leiste) für el. → true, wenn weich gescrollt wird. */
      rad: rad,
      /** Weich nach ziel gleiten, Dauer in ms – beginnt mit der aktuellen Geschwindigkeit (Schwung), kommt sanft an. */
      gleiten: function (el, ziel, dauer) {
        var st = zustand(el);
        if (!st) return;
        ziel = G.klemmen(ziel, 0, maxScroll(el));
        var p0 = st.laeuft ? st.pos : el.scrollTop, d = ziel - p0, v0 = st.laeuft ? st.v : 0;
        if (v0 * d <= 0) v0 = 0;                                     // nur Schwung in Richtung des Ziels
        if (dauer > 0 && Math.abs(v0 * dauer) > 3 * Math.abs(d)) v0 = 3 * d / dauer;   // sonst schösse es übers Ziel
        if (!dauer || Math.abs(d) < 0.5) { stopp(st); setzen(st, ziel); return; }
        if (!st.laeuft) { starten(st); }
        st.pos = p0;
        st.gleit = { p0: p0, p1: ziel, v0: v0, t0: performance.now(), T: dauer };
        st.ziel = ziel;
      },
      /** Wohin die Ansicht gerade unterwegs ist (ohne Bewegung: wo sie steht). */
      ziel: function (el) { var st = zustand(el); return st && st.laeuft ? st.ziel : el.scrollTop; },
      /** Bewegt sich el gerade durch dieses Modul? */
      laeuft: function (el) { var st = zustand(el); return !!(st && st.laeuft); },
      /** Gleitet el gerade zu einem festen Ziel (Einrasten)? */
      gleitet: function (el) { var st = zustand(el); return !!(st && st.laeuft && st.gleit); },
      /** Kommt die aktuelle Scrollstelle von diesem Modul (und nicht von der Hand / dem Browser)? */
      eigen: function (el) { var st = zustand(el); return !!(st && st.laeuft && Math.abs(el.scrollTop - st.letzt) <= 2); },
      geschwindigkeit: function (el) { var st = zustand(el); return st && st.laeuft ? st.v : 0; },
      stopp: function (el) { stopp(zustand(el)); },
      /** Die Fläche wurde um delta verschoben (endlose Galerie neu zentriert) – laufende Bewegung mitnehmen. */
      verschoben: function (el, delta) {
        var st = zustand(el);
        if (!st || !st.laeuft) return;
        st.pos += delta; st.ziel += delta; st.letzt = el.scrollTop;
        if (st.gleit) { st.gleit.p0 += delta; st.gleit.p1 += delta; }
      }
    };
  })();
})();
