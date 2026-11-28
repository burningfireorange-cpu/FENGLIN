/* Navigation – zwei Fassungen (config.js → leiste.art, Werkzeug „Navigation“):

   Menüquadrat (Standard, PC und Handy gleich; html.nav-quadrat): das Raster geht über die volle Breite, unten rechts steht
   ein eigenes Quadrat mit 選 (dunkel: weiß, Zeichen Anthrazit; hell umgekehrt), sichtbar gleich weit vom rechten und vom
   unteren Fensterrand. Antippen: das Quadrat wächst nach oben zu einem hohen Balken (gleiche Breite, gleiche Farbe, kein
   anderes Feld), darin 圖集 · 作品 · 關於 · 聯絡 untereinander, die zwei Zeichen jedes Worts übereinander (Englisch
   senkrecht gedreht); der aktive Bereich nur als Umriss, die anderen gefüllt. Das Quadrat selbst wird zum X. Schließen:
   X, daneben tippen oder Esc; einen Bereich wählen führt hin, der Balken fährt zurück aufs Quadrat, X wird wieder 選.
   Kurz (config.js → leiste.menue.dauer), von unten nach oben, die Wörter leicht versetzt.

   Alte Leiste (nur PC, zum Vergleich): senkrecht am rechten Rand über die volle Fensterhöhe, vier gleiche Viertel, jedes
   Wort mittig, keine Abgrenzung; aktives Wort nur als Außenkontur (Nachtrag 3). */
(function () {
  'use strict';
  var G = window.G, C = G.C;
  var IDS = ['galerie', 'werke', 'ueber', 'kontakt'];

  G.leiste = (function () {
    var nav, felder = {}, aktiv = null;
    var knopf, balken, menueOffen = false, rahmen = null;

    function feld(id) {
      var b = G.el('button', 'l-feld l-' + id);
      b.type = 'button';
      // zwei gleiche Lagen übereinander: hinten ein kräftiger Umriss, vorn die Füllung. Beim aktiven Wort ist die
      // vordere Füllung im Seitenton – sie deckt alle Linien im Inneren ab, sichtbar bleibt nur die Außenkontur des
      // ganzen Zeichens (die Striche überkreuzen sich nicht mehr).
      var w = G.el('span', 'l-wort');
      var u = G.el('span', 'l-umriss'), v = G.el('span', 'l-voll');
      u.setAttribute('aria-hidden', 'true');
      w.appendChild(u); w.appendChild(v);
      b.appendChild(w);
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        if (menueOffen) menue(false);              // Bereich gewählt → hin, der Balken fährt zurück aufs Quadrat
        G.app.kopfKlick(id);
      });
      nav.appendChild(b);
      felder[id] = { el: b, w: w, u: u, v: v };
    }
    function texte() {
      nav.setAttribute('data-sprache', G.sprache);
      nav.setAttribute('data-zeichen', G.einZeichen() ? '1' : '2');
      nav.setAttribute('aria-label', G.t('navigation'));
      IDS.forEach(function (id) {
        var wort = G.kopfZeichen(id), f = felder[id];      // Modus 中 mit „1 Zeichen“: 圖 · 案 · 人 · 聯
        f.u.textContent = wort; f.v.textContent = wort;
        f.el.setAttribute('aria-label', G.kopfWort(id));   // Vorleseprogramme: immer das ganze Wort
        f.w.lang = G.sprache === 'en' ? 'en' : 'zh-Hant-TW';
      });
      if (knopf) {
        knopf.querySelector('.m-zeichen').textContent = G.t('menue');
        knopf.setAttribute('data-sprache', G.sprache);
        knopf.setAttribute('aria-label', menueOffen || bildX ? G.t('schliessen') : G.t('menueAuf'));
      }
    }

    /* ---------------- Handy-Menü ---------------- */
    function menue(an) {
      an = !!an && G.istQuadrat();
      if (an === menueOffen) return;
      menueOffen = an;
      document.body.classList.toggle('menue-offen', an);
      knopf.setAttribute('aria-expanded', an ? 'true' : 'false');
      knopf.setAttribute('aria-label', an ? G.t('schliessen') : G.t('menueAuf'));
      if (G.modus === 'aus') return;
      // Der Balken wächst bzw. zieht sich zusammen (CSS: clip-path); die Bereiche liegen IM Balken und werden mit
      // derselben Kante beschnitten (CSS .leiste). Auf: die Wörter blenden von unten nach oben versetzt ein (ease-out).
      // Zu: in den ersten ~0,1 s blenden sie leicht aus (ease-in) – den Rest nimmt die Kante des Balkens.
      var M = C.leiste.menue, t = G.blende(M.dauer), voll = G.modus === 'voll';
      var rest = M.zuRest != null ? M.zuRest : 0.4, tzu = Math.min(t, G.blende(M.zuBlende != null ? M.zuBlende : 100));
      IDS.slice().reverse().forEach(function (id, i) {
        var el = felder[id].w;
        if (el.getAnimations) el.getAnimations().forEach(function (a) { a.cancel(); });
        if (!t) return;
        if (!an) {
          var a = el.animate([{ opacity: 1 }, { opacity: rest }], { duration: Math.max(1, tzu), easing: G.kurve.raus, fill: 'forwards' });
          // nach dem Zuklappen wieder weg (sonst stünden die Wörter z. B. nach dem Umschalten auf die alte Leiste gedämpft da)
          setTimeout(function () { if (!menueOffen) a.cancel(); }, t + 60);
          return;
        }
        el.animate([{ opacity: rest, transform: (el.style.transform || '') + (voll ? ' translateY(' + Math.round(M.versatz / 3 + 4) + 'px)' : '') },
          { opacity: 1, transform: el.style.transform || 'none' }],
          { duration: Math.max(1, t * 0.7), delay: t * 0.25 + G.versatz(i, voll ? M.versatz : 0), easing: G.kurve.rein, fill: 'backwards' });
      });
    }
    /* ---------------- Versteckter Wechsel (config.js → ladeschirm.geheim5) ----------------
       Dreimal schnell aufs Menüquadrat (innerhalb von „fenster“ ms) → Countdown 3 · 2 · 1 mittig → die Seite lädt neu und
       spielt die NÄCHSTE Variante (V1 → V2 → V3 → V1). Damit das Menü dabei nicht sichtbar auf- und zuklappt, wartet der
       erste Klick „warten“ ms auf einen zweiten; erst dann öffnet sich das Menü. Zwei Klicks = nichts. Tastatur (Enter,
       Leertaste: e.detail 0) und offenes Menü: wie immer sofort. Keine Anzeige der Variante. */
    var tipps = [], tippUhr = null, zaehlt = false, bildX = false;
    function geheimKlick(e) {
      var GH = C.ladeschirm && C.ladeschirm.geheim5;
      if (zaehlt) return;
      // Großansicht offen: das Quadrat ist ihr X – sofort schließen (kein Menü, kein Warten aufs Dreifachtippen)
      if (bildX) { tipps = []; clearTimeout(tippUhr); G.app.zurueck(); return; }
      if (!GH || menueOffen || !e || e.detail === 0) { tipps = []; clearTimeout(tippUhr); menue(!menueOffen); return; }
      var jetzt = performance.now();
      tipps = tipps.filter(function (t) { return jetzt - t <= GH.fenster; });
      tipps.push(jetzt);
      clearTimeout(tippUhr);
      if (tipps.length >= 3) { tipps = []; countdown(GH); return; }
      if (tipps.length === 1) tippUhr = setTimeout(function () { tipps = []; menue(true); }, GH.warten);
      else tippUhr = setTimeout(function () { tipps = []; }, Math.max(0, GH.fenster - (jetzt - tipps[0])));   // zwei = nichts
    }
    /** Index der Variante, die gerade läuft (Werte wie in G.wahl), sonst −1. */
    function jetzigeVariante(V) {
      for (var i = 0; i < V.length; i++) {
        var ok = true;
        for (var k in V[i]) if (String(G.wahl.get(k)) !== String(V[i][k])) { ok = false; break; }
        if (ok) return i;
      }
      return -1;
    }
    function countdown(GH) {
      zaehlt = true;
      var V = GH.varianten || [], naechste = (jetzigeVariante(V) + 1) % Math.max(1, V.length);
      var P = G.ton.palette(), dunkel = document.documentElement.getAttribute('data-ton') !== 'hell';
      var el = G.el('div', 'geheim-zahl');
      el.setAttribute('aria-hidden', 'true');
      el.style.color = dunkel ? P.hell : P.dunkel;             // die helle Farbe (im hellen Modus die Schriftfarbe, sonst unsichtbar)
      el.style.fontSize = Math.round(Math.min(window.innerWidth, window.innerHeight) * (GH.groesse || 0.22)) + 'px';
      document.body.appendChild(el);
      var voll = G.modus === 'voll', ein = G.blende(GH.ein || 200), aus = G.aus(G.blende(GH.ein || 200)), dauer = GH.ziffer || 500;
      function ziffer(n) {
        if (n < 1) {
          try { sessionStorage.setItem('arch-neustart5', String(naechste)); } catch (e) {}
          window.location.reload();
          return;
        }
        el.textContent = String(n);
        G.animiere(el, [{ opacity: 0, transform: voll ? 'scale(0.92)' : 'none' }, { opacity: 1, transform: 'none' }], { duration: ein, easing: G.kurve.rein, fill: 'both' });
        setTimeout(function () {
          G.animiere(el, [{ opacity: 1 }, { opacity: 0 }], { duration: aus, easing: G.kurve.raus, fill: 'both' });
        }, Math.max(0, dauer - aus));
        setTimeout(function () { ziffer(n - 1); }, dauer);
      }
      ziffer(3);
    }
    function menueBauen() {
      knopf = G.el('button', 'm-knopf');
      knopf.type = 'button';
      knopf.setAttribute('aria-expanded', 'false');
      knopf.innerHTML = '<span class="m-zeichen"></span><span class="m-x" aria-hidden="true"></span>';
      knopf.addEventListener('click', function (e) { e.stopPropagation(); geheimKlick(e); });
      balken = G.el('div', 'm-balken');
      balken.setAttribute('aria-hidden', 'true');
      // Daneben tippen schließt – ohne Fläche über der Seite (die hätte das Scrollen geschluckt): ein Klick außerhalb von
      // Knopf und Balken wird abgefangen (er löst darunter nichts aus) und schließt das Menü. Scrollen mit Mausrad,
      // Trackpad oder Wischen erzeugt keinen Klick – die Seite scrollt, das Menü bleibt offen und steht fest.
      document.addEventListener('click', function (e) {
        if (!menueOffen) return;
        var t = e.target;
        if (t && t.closest && (t.closest('.m-knopf') || t.closest('.m-balken') || t.closest('#leiste') || t.closest('.werkzeug'))) return;
        e.stopPropagation(); e.preventDefault();
        menue(false);
      }, true);
      balken.addEventListener('wheel', rad, { passive: false });      // Mausrad über dem Balken scrollt die Seite daneben
      document.body.appendChild(balken);
      knopf.addEventListener('wheel', rad, { passive: false });
      document.body.appendChild(knopf);
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menueOffen) { e.stopPropagation(); e.preventDefault(); menue(false); knopf.focus(); } }, true);
      window.addEventListener('resize', function () { if (menueOffen && !G.istQuadrat()) menue(false); });
    }
    /** Exakt mittig (Nachtrag 3): Die Tinte eines Worts liegt nicht genau in der Mitte seines Schriftfelds (chinesische
        Zeichen sitzen etwas links, gedrehtes Englisch hängt an der Grundlinie, Unterlängen wie in „Gallery“). Darum wird
        die Tinte mit einem Canvas ausgemessen und das Wort so verschoben, dass Raster → Tinte = Tinte → Fensterrand. */
    var messer = null;
    function zentrieren() {
      if (!nav) return;
      if (!messer) { try { messer = document.createElement('canvas').getContext('2d'); } catch (e) { return; } }
      if (!messer) return;
      IDS.forEach(function (id) {
        var f = felder[id], s = getComputedStyle(f.v), groesse = parseFloat(s.fontSize) || 0, text = f.v.textContent, dx = 0, dy = 0;
        messer.font = s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily;
        if (G.sprache === 'en') {
          // gedreht (Oberseite der Buchstaben zeigt nach rechts): Tintenmitte gegenüber der Mitte der Zeile
          var m = messer.measureText(text);
          if (m.fontBoundingBoxAscent == null) return;
          dx = -(m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
          // gedreht: Tinte waagerecht = Höhe der Buchstaben, senkrecht = Länge des Worts
          f.tinte = { w: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, h: m.actualBoundingBoxLeft + m.actualBoundingBoxRight };
        } else {
          // aufrecht übereinander: waagerechte Tinte aller Zeichen gegenüber der Mitte des Schriftfelds (1 em) – und
          // senkrecht: Tinte vom ersten bis zum letzten Zeichen gegenüber der Mitte der Zeilen (wie 選 im Quadrat)
          var l = Infinity, r = -Infinity, o = Infinity, u = -Infinity;
          var lh = parseFloat(s.lineHeight) || groesse, zeilen = text.length;
          Array.prototype.forEach.call(text, function (ch, i) {
            var m = messer.measureText(ch);
            l = Math.min(l, -m.actualBoundingBoxLeft + (groesse - m.width) / 2);
            r = Math.max(r, m.actualBoundingBoxRight + (groesse - m.width) / 2);
            if (m.fontBoundingBoxAscent != null) {
              var asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
              var grund = i * lh + (lh - (asc + desc)) / 2 + asc;          // Grundlinie dieser Zeile ab Oberkante
              o = Math.min(o, grund - m.actualBoundingBoxAscent);
              u = Math.max(u, grund + m.actualBoundingBoxDescent);
            }
          });
          if (isFinite(l)) dx = (l + r) / 2 - groesse / 2;
          if (isFinite(o)) dy = (o + u) / 2 - zeilen * lh / 2;
          if (isFinite(l) && isFinite(o)) f.tinte = { w: r - l, h: u - o };
        }
        var tf = (Math.abs(dx) > 0.2 ? 'translateX(' + (-dx).toFixed(2) + 'px)' : '') + (Math.abs(dy) > 0.2 ? ' translateY(' + (-dy).toFixed(2) + 'px)' : '');
        f.w.style.transform = tf.trim();
      });
      rahmenSetzen(true);
    }
    /** Rahmen um den aktiven Bereich (Werkzeug „aktiv: Rahmen / Umriss“, config.js → leiste.aktiv): ein hohles Rechteck als
        feine Linie in der Farbe der Zeichen, um die Tinte des Worts – rundum gleich weit von ihr entfernt, links und rechts
        um `einrueckung` px vom Feldrand eingerückt (nie bündig mit dem Balken). Die Zeichen sind dabei alle gleich gefüllt.
        Beim Wechsel gleitet der Rahmen weich zum neuen Bereich (sofort = ohne Bewegung). */
    function rahmenArt() { return G.wahl.get('aktivArt') === 'umriss' ? 'umriss' : 'rahmen'; }
    function rahmenSetzen(sofort) {
      if (!nav || !rahmen) return;
      var an = rahmenArt() === 'rahmen' && aktiv && felder[aktiv];
      nav.classList.toggle('aktiv-rahmen', rahmenArt() === 'rahmen');
      rahmen.hidden = !an;
      if (!an) return;
      var f = felder[aktiv], fe = f.el, A = C.leiste.aktiv || {};
      var ein = Number(G.wahl.get('rahmenEin')), lin = Number(G.wahl.get('rahmenLinie'));
      if (!(ein >= 0)) ein = A.einrueckung != null ? A.einrueckung : 6;
      if (!(lin > 0)) lin = A.linie || 2;
      var fs = parseFloat(getComputedStyle(f.v).fontSize) || 20;
      var t = f.tinte || { w: fs, h: fs * (G.sprache === 'en' ? 3 : f.v.textContent.length) };
      // Breite des Bezugsfelds: im Menübalken das Feld selbst; in der alten Leiste (breites Feld) so breit wie im Balken
      // (zwei Schriftgrößen), damit der Rahmen dort genauso eng um das Wort sitzt
      var fw = G.istQuadrat() ? fe.offsetWidth : Math.min(fe.offsetWidth, 2 * fs);
      var abstand = Math.max(1, (fw - t.w) / 2 - ein - lin);          // Rahmen (Innenkante) ↔ Tinte, rundum gleich
      var w = t.w + 2 * (abstand + lin), h = t.h + 2 * (abstand + lin);
      var cx = fe.offsetLeft + fe.offsetWidth / 2, cy = fe.offsetTop + fe.offsetHeight / 2;
      if (sofort) rahmen.classList.add('ohne-bewegung');
      rahmen.style.borderWidth = lin + 'px';
      rahmen.style.left = (cx - w / 2).toFixed(2) + 'px'; rahmen.style.top = (cy - h / 2).toFixed(2) + 'px';
      rahmen.style.width = w.toFixed(2) + 'px'; rahmen.style.height = h.toFixed(2) + 'px';
      if (sofort) { rahmen.getBoundingClientRect(); rahmen.classList.remove('ohne-bewegung'); }
      rahmen._mass = { abstand: abstand, linie: lin, einrueckung: ein };
    }
    /** Mausrad über der Leiste scrollt die Ansicht daneben (die Leiste gehört nicht zum Scrollbereich). */
    function rad(e) {
      var s = G.app && G.app.scroller();
      if (!s || e.ctrlKey) return;
      if (G.weich.rad(s, e)) return;               // Mausrad: weich (js/scroll.js); Trackpad: wie bisher direkt
      var f = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? s.clientHeight : 1;
      if (G.werke.hand) G.werke.hand();
      s.scrollTop += e.deltaY * f;
      e.preventDefault();
    }

    return {
      init: function () {
        nav = G.el('nav', 'leiste');
        nav.id = 'leiste';
        IDS.forEach(feld);
        rahmen = G.el('div', 'l-rahmen');
        rahmen.setAttribute('aria-hidden', 'true');
        rahmen.hidden = true;
        nav.appendChild(rahmen);
        nav.addEventListener('wheel', rad, { passive: false });
        document.body.appendChild(nav);
        menueBauen();
        knopf.setAttribute('aria-controls', 'leiste');
        texte();
        zentrieren();
        if (document.fonts) {
          if (document.fonts.ready) document.fonts.ready.then(zentrieren);
          if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', zentrieren);
        }
        window.addEventListener('resize', zentrieren);
        G.wahl.bei('abstand', zentrieren);
        ['aktivArt', 'rahmenEin', 'rahmenLinie'].forEach(function (k) { G.wahl.bei(k, function () { rahmenSetzen(true); }); });
        G.wahl.bei('navigation', function () { setTimeout(zentrieren, 0); });
      },
      /** Bereich id aktiv: nur noch als Umrisslinie (die Füllung blendet weich). sofort = ohne Übergang. */
      setzen: function (id, sofort) {
        if (IDS.indexOf(id) < 0 || id === aktiv) return;
        if (sofort) nav.classList.add('ohne-bewegung');
        IDS.forEach(function (k) {
          var an = k === id;
          felder[k].el.classList.toggle('aktiv', an);
          if (an) felder[k].el.setAttribute('aria-current', 'page');
          else felder[k].el.removeAttribute('aria-current');
        });
        if (sofort) { nav.getBoundingClientRect(); nav.classList.remove('ohne-bewegung'); }
        aktiv = id;
        rahmenSetzen(sofort || !G.istQuadrat() ? !!sofort : !menueOffen);   // (zu: ohne Bewegung – man sieht ihn nicht)
      },
      aktiv: function () { return aktiv; },
      /** Ladebildschirm: Leiste bzw. Menüquadrat noch nicht zeigen. */
      verbergen: function () { menue(false); nav.classList.add('verborgen'); knopf.classList.add('verborgen'); },
      /** Die Leiste (am Handy der Menüknopf) blendet ein. */
      erscheinen: function (dauer) {
        nav.classList.remove('verborgen');
        knopf.classList.remove('verborgen');
        var t = G.blende(dauer);
        if (!t) return Promise.resolve();
        G.animiere(knopf, [{ opacity: 0 }, { opacity: 1 }], { duration: t, easing: G.kurve.rein });
        return G.animiere(nav, [{ opacity: 0 }, { opacity: 1 }], { duration: t, easing: G.kurve.rein });
      },
      /** Menü (im Quadrat) auf / zu (ohne Argument: Zustand). */
      menue: function (an) { if (an == null) return menueOffen; menue(an); },
      /** Großansicht auf/zu (js/bild.js): das Menüquadrat wird zu ihrem X – 選 verwandelt sich wie beim Aufklappen des
          Menüs (CSS body.bild-x, gleiche Übergänge); zu: wieder 選. Ein Klick darauf schließt sofort (geheimKlick). */
      bildX: function (an) {
        if (an == null) return bildX;
        bildX = !!an;
        tipps = []; clearTimeout(tippUhr);
        if (bildX && menueOffen) menue(false);
        document.body.classList.toggle('bild-x', bildX);
        if (knopf) knopf.setAttribute('aria-label', menueOffen || bildX ? G.t('schliessen') : G.t('menueAuf'));
      },
      /** Das Menüquadrat (für den Fokus der Großansicht). */
      knopf: function () { return knopf; },
      knopf: function () { return knopf; },
      /** Ladebildschirm 4: 選 im Quadrat noch nicht zeigen (an = true) bzw. weich erscheinen lassen. */
      zeichenAus: function (an) {
        if (an) { knopf.classList.add('ohne-zeichen'); return; }
        if (!knopf.classList.contains('ohne-zeichen')) return;
        knopf.classList.remove('ohne-zeichen');
        var z = knopf.querySelector('.m-zeichen'), t = G.blende(C.ladeschirm.balkenZeichenEin || 250);
        if (t) G.animiere(z, [{ opacity: 0 }, { opacity: 1 }], { duration: t, easing: G.kurve.rein });
      },
      element: function () { return nav; },
      sprachen: function () { texte(); zentrieren(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(zentrieren); }
    };
  })();
})();
