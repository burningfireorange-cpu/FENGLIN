/* Handy-Vorschau am PC (Werkzeug unten links): zeigt die Seite mittig in einem Rahmen in Handygröße – als iframe,
   damit sie sich wie am Handy verhält (eigene Fensterbreite → Handy-Fassung). Größen 393 × 659 (iPhone Safari),
   390 × 844, 430 × 932, 375 × 548; dazu 2 oder 3 Bildspalten. Passt der Rahmen nicht ins Fenster, wird er als Ganzes
   verkleinert (die Seite darin behält ihre echte Größe).
   Die Seite im Rahmen erkennt sich an ?rahmen=1: dort keine Werkzeuge; was hier gewählt wird (Ton, Sprache, Abstand,
   Spalten, Zeiten, „erneut abspielen“), geht per postMessage sofort hinüber. */
(function () {
  'use strict';
  var G = window.G, C = G.C;
  var GROESSEN = [[393, 659], [390, 844], [430, 932], [375, 548]];
  G.imRahmen = /[?&]rahmen=1(&|$)/.test(location.search);

  G.vorschau = (function () {
    var el, rahmen, ifr, schild, an = false;

    function groesse() { var i = Number(G.wahl.get('vorschauGroesse')) || 0; return GROESSEN[i] || GROESSEN[0]; }
    function stand() {
      return { art: 'stand', sprache: G.sprache, dunkel: G.ton.dunkel(), ton: G.ton.index(),
        wahl: (function () {
          var w = { abstand: G.wahl.get('abstand'), spaltenHandy: G.wahl.get('spaltenHandy'), weich: G.wahl.get('weich') };
          G.ladeschirm.schluessel.forEach(function (k) { w[k] = G.wahl.get(k); });
          return w;
        })() };
    }
    function senden(n) { if (ifr && ifr.contentWindow) { try { ifr.contentWindow.postMessage(n, '*'); } catch (e) {} } }
    function anpassen() {
      if (!el) return;
      var g = groesse(), rand = 12;
      var platzB = window.innerWidth - 2 * 300, platzH = window.innerHeight - 70;   // links und rechts Platz für Werkzeuge
      var k = Math.min(1, platzB / (g[0] + 2 * rand), platzH / (g[1] + 2 * rand));
      ifr.style.width = g[0] + 'px'; ifr.style.height = g[1] + 'px';
      rahmen.style.transform = k < 1 ? 'scale(' + k.toFixed(4) + ')' : '';
      // die Verkleinerung soll auch im Platzbedarf gelten (sonst rutscht das Schild darunter aus dem Fenster)
      rahmen.style.margin = k < 1 ? (-(1 - k) * (g[1] + 2 * rand) / 2).toFixed(1) + 'px ' + (-(1 - k) * (g[0] + 2 * rand) / 2).toFixed(1) + 'px' : '';
      schild.textContent = g[0] + ' × ' + g[1] + ' · ' + G.wahl.get('spaltenHandy') + ' Spalten' + (k < 1 ? ' · verkleinert auf ' + Math.round(k * 100) + ' %' : '');
    }
    function oeffnen() {
      if (el) return;
      el = G.el('div', 'vorschau');
      rahmen = G.el('div', 'vs-rahmen');
      ifr = G.el('iframe', 'vs-seite');
      ifr.title = 'Handy-Vorschau';
      ifr.src = location.pathname + '?rahmen=1';
      rahmen.appendChild(ifr);
      el.appendChild(rahmen);
      schild = G.el('p', 'vs-schild');
      el.appendChild(schild);
      document.body.appendChild(el);
      document.body.classList.add('vorschau-offen');
      anpassen();
    }
    function schliessen() {
      if (!el) return;
      el.parentNode.removeChild(el);
      el = rahmen = ifr = schild = null;
      document.body.classList.remove('vorschau-offen');
    }
    function setzen(neu) {
      an = !!neu;
      G.wahl.set('vorschau', an);
      if (an) oeffnen(); else schliessen();
      G.werkzeug.zeichnen();
    }

    return {
      init: function () {
        if (G.imRahmen) {
          // Seite im Rahmen: Einstellungen von der Seite drumherum übernehmen
          window.addEventListener('message', function (e) {
            var d = e.data;
            if (e.source !== window.parent || !d || typeof d !== 'object') return;
            if (d.art === 'stand') {
              Object.keys(d.wahl || {}).forEach(function (k) { G.wahl.set(k, d.wahl[k]); });
              if (d.dunkel && (!G.ton.dunkel() || G.ton.index() !== d.ton)) G.ton.waehlen(d.ton);
              if (!d.dunkel && G.ton.dunkel()) G.ton.hell();
              if (G.app && d.sprache !== G.sprache) G.app.spracheSetzen(d.sprache);
            } else if (d.art === 'nochmal' && G.app) G.app.ladeschirmNochmal();
          });
          try { window.parent.postMessage({ art: 'bereit' }, '*'); } catch (e) {}
          return;
        }
        if (!G.werkzeugeAn()) return;
        window.addEventListener('message', function (e) { if (ifr && e.source === ifr.contentWindow && e.data && e.data.art === 'bereit') senden(stand()); });
        window.addEventListener('resize', anpassen);
        // jede Änderung der Werkzeuge sofort in den Rahmen
        G.wahl.bei('*', function (v, k) { if (k !== 'vorschau' && k !== 'vorschauGroesse') senden(stand()); if (k === 'spaltenHandy' || k === 'vorschauGroesse') anpassen(); });
        G.ton.beiWechsel(function () { senden(stand()); });
        var z = G.werkzeug.reihe('handy', 'Handy');
        G.werkzeug.gruppe(z, [[false, 'aus'], [true, 'Vorschau']], function () { return an; }, setzen);
        G.werkzeug.gruppe(z, GROESSEN.map(function (g, i) { return [i, g[0] + '×' + g[1]]; }),
          function () { return Number(G.wahl.get('vorschauGroesse')) || 0; },
          function (i) { G.wahl.set('vorschauGroesse', i); if (!an) setzen(true); }, 'wz-klein');
        G.werkzeug.gruppe(z, [[2, '2 Spalten'], [3, '3 Spalten']],
          function () { return Number(G.wahl.get('spaltenHandy')); },
          function (n) { G.wahl.set('spaltenHandy', n); });
        if (G.wahl.get('vorschau')) setzen(true);
        G.werkzeug.zeichnen();
      },
      offen: function () { return !!el; },
      senden: senden,
      /** nach einem Sprachwechsel hier: auch im Rahmen */
      sprachen: function () { senden(stand()); }
    };
  })();
})();
