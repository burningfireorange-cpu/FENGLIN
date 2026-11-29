/* Ablauf der Seite. Zustand: Ansicht (圖集 'galerie' | 作品 'werke'), Projekt (in 作品: wo die Ansicht beginnt),
   Seite der Großansicht (Bild oder Textseite) und die Überlagerung 關於 / 聯絡.
     圖集 ──Klick auf ein Bild──▶ 作品 (beim Block dieses Projekts) ──Klick auf ein Bild──▶ Großansicht
   Kopfzeile: 圖集 = zufällige Mischung (dieselbe Stelle wie vorher), 作品 = Anfang der Projektliste, 關於 / 聯絡 = Seite.
   Esc / X führen eine Stufe zurück. Jede Stufe hat einen Eintrag im Browserverlauf; geht es zu einem Zustand, der im
   Verlauf schon hinter uns liegt, geht die Seite dorthin zurück (so stimmt auch die Zurück-Taste des Browsers).
   Adresse: #/projects, #/projects/<Projekt>, #/projects/<Projekt>/<Seite> (bzw. …/text) – frühere #/p/… gelten weiter.

   Navigation neu (Auftrag v4, config.js → leiste.nav): Es gibt nur EINE Seite, die Galerie. Alles andere liegt als
   Ebene darüber, der Knopf unten rechts führt immer zurück:
     圖集 (Menü: 作品 · 關於 · 聯絡) ──作品──▶ Projektliste (f 'liste', Adresse #/projects) ──Projekt──▶ Projektansicht
     圖集 ──Bildklick──▶ Projektansicht (v 'werke', NUR dieses Projekt) ──Bild──▶ Großansicht
   Projektansicht → Pfeil: immer zurück zur Galerie an dieselbe Stelle (aus der Liste geöffnet, ersetzt das Projekt den
   Listeneintrag im Verlauf – Browser-Zurück führt also ebenfalls zur Galerie). Großansicht → X: zurück ins Projekt. */
(function () {
  'use strict';
  var G = window.G, C = G.C;

  G.app = (function () {
    function zustand(v, p, b, f) { return { v: v || 'galerie', p: p == null ? null : p, b: b == null ? null : b, f: f || null }; }
    var GALERIE = zustand('galerie');
    var soll = GALERIE;                 // zuletzt angeforderter Zustand (Übergänge laufen nacheinander)
    var jetzt = GALERIE;                // Zustand, den die Seite gerade zeigt bzw. ansteuert
    var sitzung = Math.random().toString(36).slice(2);
    var stapel = [GALERIE], tiefe = 0;  // eigene Einträge im Browserverlauf
    var kette = Promise.resolve();
    var gestartet = false;

    function gleich(a, b) { return a.v === b.v && a.p === b.p && a.b === b.b && a.f === b.f; }
    function adresse(z) {
      var basis = location.pathname + location.search;
      if (z.v === 'galerie') return z.f === 'liste' ? basis + '#/projects' : basis;
      if (z.p == null || !G.projekte[z.p]) return basis + '#/projects';
      var p = G.projekte[z.p], id = '#/projects/' + encodeURIComponent(p.id);
      if (z.b == null) return basis + id;
      return basis + id + '/' + (z.b >= p.bilder.length ? 'text' : String(z.b + 1));
    }
    function ausAdresse() {
      var m = /^#\/(projects|p)(?:\/([^/]+)(?:\/(\d+|text))?)?\/?$/.exec(location.hash || '');
      if (!m) return GALERIE;
      var liste = G.navNeu() ? zustand('galerie', null, null, 'liste') : zustand('werke');   // neu: #/projects = Projektliste
      if (!m[2]) return liste;
      var pi = G.projektIndex(decodeURIComponent(m[2]));
      if (pi < 0) return liste;
      var p = G.projekte[pi], b = null;
      if (m[3] === 'text') b = G.hatText(p) ? p.bilder.length : null;
      else if (m[3]) { b = Number(m[3]) - 1; if (!(b >= 0 && b < G.seitenZahl(p))) b = null; }
      return zustand('werke', pi, b);
    }
    function eintragen(z, art) {
      if (art === 'push') {
        stapel.length = tiefe + 1;
        stapel.push(z);
        tiefe++;
        history.pushState({ s: sitzung, t: tiefe }, '', adresse(z));
      } else if (art === 'replace') {
        stapel[tiefe] = z;
        history.replaceState({ s: sitzung, t: tiefe }, '', adresse(z));
      }
    }

    /** Neuer Zustand. art: 'push' (neue Stufe), 'replace' (gleiche Stufe), 'pop' (Browser-Zurück/Vor). */
    function gehe(neu, art, opt) {
      if (art !== 'pop') eintragen(neu, art);
      soll = neu;
      kette = kette.then(function () { return ausfuehren(neu, opt || {}); }).catch(function (e) { console.error(e); });
      return kette;
    }
    /** Zu einem Zustand: liegt er im Verlauf schon hinter uns, dorthin zurück; sonst ein neuer Eintrag. */
    function navigieren(z, art, opt) {
      for (var j = tiefe - 1; j >= 0; j--) if (gleich(stapel[j], z)) { history.go(j - tiefe); return; }
      gehe(z, art || 'push', opt);
    }

    function ausfuehren(neu, opt) {
      var alt = jetzt;
      jetzt = neu;
      G.leiste.setzen(neu.f || neu.v);
      G.leiste.ansicht(neu);                            // Symbol im Knopf (Menü / X / Pfeil) und Namens-Pille
      var p = Promise.resolve();
      // 1. 關於 / 聯絡 schließt
      if (alt.f && !neu.f) p = p.then(function () { return G.seiten.ueberblendung(null); });
      // 2. Großansicht schließt – zurück an ihren Platz in 作品
      if (alt.b != null && (neu.b == null || neu.p !== alt.p || neu.v !== 'werke')) {
        p = p.then(function () {
          var it = neu.v === 'werke' && neu.p === alt.p ? G.werke.zeigeSeite(alt.p, G.bild.index()) : null;
          return G.bild.schliessen(it && it.el);
        });
      }
      // 3. Ansicht wechselt (Umsortieren) – oder 作品 gleitet zu einem anderen Projekt / an den Anfang
      if (neu.v !== alt.v) {
        p = p.then(function () {
          return neu.v === 'werke' ? G.wechsel.galerieZuWerke(neu.p, opt.anker) : G.wechsel.werkeZuGalerie();
        });
      } else if (neu.v === 'werke' && neu.p !== alt.p && G.navNeu()) {
        // neu: ein anderes Projekt (nur über den Verlauf möglich) – über die Galerie dorthin
        p = p.then(function () { return G.wechsel.werkeZuGalerie(); }).then(function () { return G.wechsel.galerieZuWerke(neu.p, null); });
      } else if (neu.v === 'werke' && neu.p !== alt.p && neu.b == null && alt.b == null) {
        p = p.then(function () { G.werke.scrollen(G.werke.zielScroll(neu.p), true); });
      }
      // 4. Großansicht öffnet oder blättert
      if (neu.b != null) {
        p = p.then(function () {
          if (!G.bild.offen() || G.bild.projekt() !== neu.p) {
            var it = G.werke.zeigeSeite(neu.p, neu.b);
            return G.bild.oeffnen(neu.p, neu.b, it && it.el);
          }
          if (neu.b !== G.bild.index()) G.bild.blaettern(neu.b, neu.b > G.bild.index() ? 1 : -1);
        });
      }
      // 5. 關於 / 聯絡 öffnet (oder wechselt)
      if (neu.f && neu.f !== alt.f) p = p.then(function () { return G.seiten.ueberblendung(neu.f); });
      return p;
    }
    function eltern(z) {
      if (z.f) return zustand(z.v, z.p, z.b, null);
      if (z.b != null) return zustand(z.v, z.p, null, null);
      if (z.v === 'werke') return GALERIE;
      return null;
    }

    /** Eine Stufe zurück (X, Esc, Klick daneben). */
    function zurueck() {
      if (!gestartet) return;
      var e = eltern(soll);
      if (e) navigieren(e, 'replace');
    }

    window.addEventListener('popstate', function (e) {
      var st = e.state, neu;
      if (st && st.s === sitzung && stapel[st.t]) { tiefe = st.t; neu = stapel[tiefe]; }
      else {
        neu = ausAdresse();                    // (Adresse von Hand geändert oder Eintrag aus einem früheren Besuch)
        stapel = [neu]; tiefe = 0;
        history.replaceState({ s: sitzung, t: 0 }, '', adresse(neu));
      }
      if (!gleich(neu, soll)) gehe(neu, 'pop');
    });

    document.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey || !gestartet) return;
      if (e.key === 'Escape') { e.preventDefault(); zurueck(); return; }
      if (soll.b != null && !soll.f && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        e.preventDefault();
        blaettern(e.key === 'ArrowRight' ? 1 : -1);
      }
    });

    function blaettern(r) {
      if (soll.b == null) return;
      var b = soll.b + r;
      if (b < 0 || b >= G.seitenZahl(G.projekte[soll.p])) return;
      gehe(zustand('werke', soll.p, b), 'replace');
    }

    function leerHinweis() {
      document.getElementById('buehne').appendChild(G.el('div', 'leer-hinweis', G.t('leer')));
    }

    function start() {
      document.title = G.t('seitenTitel');
      G.wand.init();
      G.werke.init();
      G.bild.init();
      G.seiten.init();
      G.leiste.init();
      G.werkzeug.init();
      G.vorschau.init();
      if (!G.projekte.length) leerHinweis();
      var ziel = ausAdresse();
      var basis = zustand(ziel.v, ziel.p, null, null);
      stapel = [basis]; tiefe = 0;
      history.replaceState({ s: sitzung, t: 0 }, '', adresse(basis));
      jetzt = soll = basis;
      G.leiste.setzen(basis.v, true);
      G.leiste.ansicht(basis);

      function weiter() {
        gestartet = true;
        setTimeout(function () {                      // danach unbemerkt: Kacheln von 作品, dann die großen Fassungen
          G.wand.werkeVorladen();
          G.nachladen.start();
        }, 600);
        if (ziel.b != null || ziel.f) setTimeout(function () { gehe(ziel, 'push'); }, 200);
      }
      if (!(G.ladeschirm && G.ladeschirm.noetig())) {
        var erste = basis.v === 'galerie' ? G.wand.zeigen() : G.wechsel.werkeDirekt(basis.p, ziel.b);
        if (ziel.b != null) Promise.race([Promise.all(erste), G.warte(1200)]).then(weiter); else weiter();
        return;
      }
      // mit Ladebildschirm: die Ansicht wird schon gebaut und lädt ihren Vorrat, zeigt aber noch nichts
      G.werkzeug.verbergen(true);
      var variante = G.ladeschirm.variante(basis.v);
      if (variante === 3) {
        // Variante 3: die ganze Seite (mit Leiste) steht sofort darunter, gezeigt als EIN Pixelraster, mit dem Laden
        // immer feiner; scharf = die Leinwand geht weg, die Seite ist schon da (die Leiste blendet nicht extra ein)
        G.ladeschirm.zeigen3(function (haken) { G.wand.stufen(haken); G.wand.zeigen(); }, schriftenBereit()).then(function () {
          G.werkzeug.verbergen(false);
          weiter();
        });
        return;
      }
      if (variante === '3a') {
        G.leiste.verbergen();
        // Variante 3a: die Galerie steht sofort da – jedes Bild gepixelt, mit dem Laden immer feiner; danach die Leiste
        G.ladeschirm.zeigen3a(function (haken) { G.wand.stufen(haken); G.wand.zeigen(); }, schriftenBereit()).then(function () {
          G.leiste.erscheinen(C.ladeschirm.leisteEin);
          G.werkzeug.verbergen(false);
          weiter();
        });
        return;
      }
      var quadratLader = variante === 4 || (variante === 5 && G.wahl.get('richtung5') === 'rechteck');
      if (quadratLader) G.leiste.zeichenAus(true);          // 4 / 5 Rechteck: der Ladebalken wird zum Quadrat – 選 kommt erst danach
      else G.leiste.verbergen();
      var vorrat, freigeben;
      if (basis.v === 'galerie') { G.wand.halten(); G.wand.zeigen(); vorrat = G.wand.vorrat(); }
      else { freigeben = G.wechsel.werkeDirekt(basis.p, ziel.b, true); vorrat = G.werke.vorrat(); }
      vorrat.push(schriftenBereit());
      (variante === 5 ? G.ladeschirm.zeigen5(vorrat) : variante === 4 ? G.ladeschirm.zeigen4(vorrat) : G.ladeschirm.zeigen(vorrat, variante)).then(function () {
        auftauchen(basis.v, freigeben, quadratLader && G.istQuadrat(), variante === 5 ? G.ladeschirm.nachher() : null);
        weiter();
      });
    }

    /** Die Schriften der Leiste und der Seite (Studio TC, Heros) – zählen beim Laden mit. */
    function schriftenBereit() {
      if (!document.fonts || !document.fonts.load) return Promise.resolve();
      var w = ['galerie', 'werke', 'ueber', 'kontakt'].map(function (k) { return G.kopfWort(k); }).join('');
      var rollen = ['menue', 'name', 'text'].map(function (b) { var f = G.schrift(b); return document.fonts.load(f.gewicht + ' 18px "' + f.name + '"', w); });
      return Promise.race([Promise.all([document.fonts.load('700 64px "Studio TC"', w), document.fonts.load('700 32px Heros', 'Gallery'),
        document.fonts.load('400 17px Heros', 'Projects')].concat(rollen)).then(null, function () {}), G.warte(6000)]);
    }
    /** Nach dem Flug in den Punkt: die Bilder tauchen einzeln in zufälliger Reihenfolge auf, die Leiste blendet ein. */
    function auftauchen(v, freigeben, quadratSteht, spaeter) {
      var L = C.ladeschirm, opt = G.auftauchenOpt();
      if (quadratSteht) G.leiste.erscheinen(0);             // (4: das Quadrat stand schon da, 選 blendet ein)
      else if (spaeter) spaeter.then(function () { G.leiste.erscheinen(L.leisteEin); });   // 5 Fenster: erst wenn es alles füllt
      else G.leiste.erscheinen(L.leisteEin);
      G.werkzeug.verbergen(false);
      if (v === 'galerie') G.wand.freigeben(opt);
      else if (freigeben) freigeben(opt);
    }
    /** Werkzeug „Ladebildschirm erneut abspielen“: alles ist schon geladen – die Füllung läuft die Mindestzeit, dann
        der Flug, dann tauchen die Bilder der gerade gezeigten Ansicht wieder einzeln auf. */
    function ladeschirmNochmal() {
      if (!gestartet || G.ladeschirm.laeuft() || document.body.classList.contains('im-wechsel')) return;
      if (soll.b != null || soll.f) gehe(zustand(soll.v, soll.p, null, null), 'replace');
      kette.then(function () {
        var v = soll.v, variante = G.ladeschirm.variante(v);
        G.werkzeug.verbergen(true);
        if (variante === 3) {                                // die ganze Ansicht springt zurück auf die gröbsten Blöcke
          G.leiste.menue(false);
          G.ladeschirm.zeigen3(function (haken) { G.wand.stufen(haken); G.wand.jedeKachel(haken); }, G.warte(0)).then(function () {
            G.werkzeug.verbergen(false);
          });
          return;
        }
        G.leiste.verbergen();
        if (variante === '3a') {                             // die Kacheln springen zurück auf die gröbste Stufe
          G.ladeschirm.zeigen3a(function (haken) { G.wand.stufen(haken); G.wand.jedeKachel(haken); }, G.warte(0)).then(function () {
            G.leiste.erscheinen(C.ladeschirm.leisteEin);
            G.werkzeug.verbergen(false);
          });
          return;
        }
        G.leiste.menue(false);
        var quadratLader = variante === 4 || (variante === 5 && G.wahl.get('richtung5') === 'rechteck');
        var fertig = variante === 5 ? G.ladeschirm.zeigen5([G.warte(0)]) : variante === 4 ? G.ladeschirm.zeigen4([G.warte(0)]) : G.ladeschirm.zeigen([G.warte(0)], variante);   // deckt sofort alles ab …
        if (quadratLader) G.leiste.zeichenAus(true); else G.leiste.verbergen();
        G.werkzeug.verbergen(true);
        var freigeben = v === 'galerie' ? G.wand.nochmal() : G.werke.nochmal();   // … darunter verschwinden die Bilder
        fertig.then(function () { auftauchen(v, freigeben, quadratLader && G.istQuadrat(), variante === 5 ? G.ladeschirm.nachher() : null); });
      });
    }

    return {
      start: start,
      ladeschirmNochmal: ladeschirmNochmal,
      zurueck: zurueck,
      blaettern: blaettern,
      /** Klick auf ein Feld der Kopfzeile. */
      kopfKlick: function (id) {
        if (!gestartet) return;
        if (G.navNeu()) {
          // neu: das Menü gibt es nur in der Galerie – 作品 öffnet die Projektliste, 關於 / 聯絡 ihre Ebene
          var f = id === 'werke' ? 'liste' : (id === 'ueber' || id === 'kontakt') ? id : null;
          if (!f) { if (soll.v !== 'galerie' || soll.f || soll.b != null) navigieren(GALERIE, 'push'); return; }
          if (soll.f === f) return;
          gehe(zustand('galerie', null, null, f), soll.f ? 'replace' : 'push');
          return;
        }
        if (id === 'ueber' || id === 'kontakt') {
          if (soll.f === id) { zurueck(); return; }                 // nochmal tippen schließt
          gehe(zustand(soll.v, soll.p, null, id), soll.f ? 'replace' : 'push');
          return;
        }
        if (soll.f && soll.v === (id === 'galerie' ? 'galerie' : 'werke')) { zurueck(); return; }   // Seite schließen
        if (id === 'galerie') { if (soll.v !== 'galerie') navigieren(GALERIE, 'push'); return; }
        // 作品: an den Anfang der Projektliste
        if (soll.v === 'werke') {
          G.werke.scrollen(0, true);
          if (soll.p != null) { soll = jetzt = zustand('werke'); eintragen(soll, 'replace'); }
          return;
        }
        navigieren(zustand('werke'), 'push');
      },
      /** Projektliste (neu): Projekt pi öffnen – die Liste schließt, die Bilder des Projekts ordnen sich an. */
      projektOeffnen: function (pi) {
        if (!gestartet || !G.projekte[pi]) return;
        gehe(zustand('werke', pi), soll.f === 'liste' ? 'replace' : 'push');
      },
      /** Klick auf ein Bild in 圖集: die Galerie sortiert sich zu 作品 um, beim Block dieses Projekts. */
      galerieKlick: function (pi, anker) {
        if (!gestartet || soll.v !== 'galerie' || soll.f) return;
        gehe(zustand('werke', pi), 'push', { anker: anker });
      },
      /** Klick auf ein Bild (oder die Textkachel) in 作品: Großansicht. */
      bildOeffnen: function (pi, bi) {
        if (!gestartet || soll.v !== 'werke' || soll.b != null || soll.f) return;
        gehe(zustand('werke', pi, bi), 'push');
      },
      spracheSetzen: function (s) {
        if (s === G.sprache) return;
        G.spracheSetzen(s);
        G.leiste.sprachen(); G.werkzeug.zeichnen(); G.wand.sprachen(); G.werke.sprachen(); G.seiten.sprachen();
        // Großansicht auf der Textseite, aber in der neuen Sprache gibt es keinen Text: auf die letzte Bildseite
        if (soll.b != null && soll.b >= G.seitenZahl(G.projekte[soll.p])) gehe(zustand('werke', soll.p, G.seitenZahl(G.projekte[soll.p]) - 1, soll.f), 'replace');
        G.bild.sprachen();
        G.vorschau.sprachen();
      },
      seite: function (art) { this.kopfKlick(art); },
      /** Der Scrollbereich der gerade gezeigten Ansicht (null, solange 關於 / 聯絡 oder die Großansicht offen ist). */
      scroller: function () {
        if (!gestartet || soll.f || soll.b != null || document.body.classList.contains('im-wechsel')) return null;
        return soll.v === 'werke' ? G.werke.element() : G.wand.element();
      },
      _zustand: function () { return { soll: soll, jetzt: jetzt, tiefe: tiefe, stapel: stapel.slice(), verlauf: history.state, gestartet: gestartet }; }
    };
  })();

  // erst wissen, ob der Browser AVIF kann (index.html, wenige ms; höchstens 400 ms, sonst JPEG)
  var gestartet0 = false, los = function () { if (!gestartet0) { gestartet0 = true; G.app.start(); } };
  if (window.ARCH_AVIF_P && window.ARCH_AVIF == null) { window.ARCH_AVIF_P.then(los); setTimeout(los, 400); } else los();
})();
