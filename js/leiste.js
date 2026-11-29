/* Navigation – zwei Fassungen (config.js → leiste.art, Werkzeug „Navigation“):

   Menüquadrat (Standard, PC und Handy gleich; html.nav-quadrat): das Raster geht über die volle Breite, unten rechts steht
   ein eigenes Quadrat mit 選 (dunkel: weiß, Zeichen Anthrazit; hell umgekehrt), sichtbar gleich weit vom rechten und vom
   unteren Fensterrand. Antippen: das Quadrat wächst nach oben zu einem hohen Balken (gleiche Breite, gleiche Farbe, kein
   anderes Feld), darin 圖集 · 作品 · 關於 · 聯絡 untereinander, die zwei Zeichen jedes Worts übereinander (Englisch
   senkrecht gedreht); der aktive Bereich nur als Umriss, die anderen gefüllt. Das Quadrat selbst wird zum X. Schließen:
   X, daneben tippen oder Esc; einen Bereich wählen führt hin, der Balken fährt zurück aufs Quadrat, X wird wieder 選.
   Kurz (config.js → leiste.menue.dauer), von unten nach oben, die Wörter leicht versetzt.

   Alte Leiste (nur PC, zum Vergleich): senkrecht am rechten Rand über die volle Fensterhöhe, vier gleiche Viertel, jedes
   Wort mittig, keine Abgrenzung; aktives Wort nur als Außenkontur (Nachtrag 3).

   Auftrag v4 – Kreis (Standard, config.js → leiste.form) und Navigation neu (leiste.nav):
   Der Knopf ist ein deckender Kreis (helle Farbe der Palette) mit einem Symbol aus drei feinen Strichen, die sich
   ineinander verwandeln (ease-in-out): Menü = drei Striche (in der Galerie), X überall sonst (Menü offen, 作品-Liste,
   關於, 聯絡, Projektansicht, Großansicht). Hinter dem Kreis eine Pille (Glas wie bei gauge, oder
   deckend): Menü = sie fährt nach oben aus, darin untereinander 作品 · 關於 · 聯絡 (bei „alt“ dazu 圖集) SENKRECHT, groß,
   mit haarfeinen Linien dazwischen; die Wörter liegen IN ihr und werden von ihrer Kante beschnitten; gewählt: das Feld
   leuchtet kurz auf, dann fährt die Leiste zusammen (keine aktive Markierung). Korrektur v4: Form Quadrat/Rechteck
   (Standard) oder Kreis/Pille, X statt Pfeil. Projektansicht: eine Pille fährt nach links aus und zeigt den Projektnamen
   (lange Namen: kleiner, notfalls zweizeilig – nie abgeschnitten). Klick auf den Kreis: Menü auf/zu, sonst eine Stufe
   zurück (X: Ebene zu, Pfeil: zur Galerie an dieselbe Stelle). Dreifachtippen (versteckter Wechsel) nur beim Menü. */
(function () {
  'use strict';
  var G = window.G, C = G.C;
  var IDS = ['galerie', 'werke', 'ueber', 'kontakt'];

  G.leiste = (function () {
    var nav, felder = {}, aktiv = null;
    var knopf, balken, menueOffen = false, rahmen = null;
    // Knopf mit Symbolen (v4): Menü-Leiste mit Einträgen, Namens-Pille; Symbol im Knopf; was die Seite gerade zeigt
    var pille, pListe, eintraege = {}, namePille, nameText, sym = 'menue', ansichtZ = null, waehlt = false;
    var PC = C.leiste.pille || {};
    function eintragIds() { return G.navNeu() ? ['werke', 'ueber', 'kontakt'] : IDS; }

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
        knopfBeschriften();
      }
      if (pille) {
        pille.lang = G.sprache === 'en' ? 'en' : 'zh-Hant-TW';
        IDS.forEach(function (id) {
          var e = eintraege[id];
          e.wort.textContent = G.kopfWort(id);              // immer das ganze Wort (keine Einzelzeichen)
          e.el.hidden = eintragIds().indexOf(id) < 0;
        });
        if (ansichtZ) nameAktualisieren(true);
      }
    }
    function knopfBeschriften() {
      if (!knopf) return;
      knopf.setAttribute('aria-label', sym === 'x' ? G.t('schliessen') : G.t('menueAuf'));
    }

    /* ---------------- Kreis: Symbol, Pille, Name (Auftrag v4) ---------------- */
    /** Welches Symbol der Knopf zeigt und ob die Namens-Pille draußen ist – aus Menü, Großansicht und Ansicht. */
    function symbolSetzen() {
      var z = ansichtZ || { v: 'galerie' }, neu = G.navNeu();
      // Regel (Korrektur v4): Galerie = Menü-Symbol, ALLES andere = X und einen Schritt zurück (auch die Projektansicht)
      var s1 = bildX || menueOffen || (neu && (z.f || z.v === 'werke')) ? 'x' : 'menue';
      if (s1 !== sym) { sym = s1; tipps = []; clearTimeout(tippUhr); }
      if (knopf) knopf.setAttribute('data-sym', sym);
      document.body.classList.toggle('knopf-x', sym === 'x');
      document.body.classList.toggle('knopf-zurueck', sym === 'zurueck');
      knopfBeschriften();
      nameAktualisieren();
    }
    function zahlVar(n, std) { var v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(n)); return v > 0 ? v : std; }
    /** Maße der Menü-Leiste: genau so breit wie der Knopf + Ring rundum (der Knopf sitzt pixelgenau mittig, auch beim
        Aus- und Einfahren – es wächst nur die Höhe). Darin die Wörter SENKRECHT (je Wort eine kleine Säule, Zeichen
        untereinander), Zeichen fast so breit wie der Knopf (config.js → leiste.pille.zeichen), enge Abstände, dazwischen
        haarfeine Linien. Niedriges Fenster: die Zeichen werden kleiner, die Leiste passt immer. */
    var zeichenJetzt = 0, tinteMesser = null;
    /** Tinte senkrechter Wörter (Feinschliff 2, Teil 2): wie viel mehr Luft (px) über dem ersten Zeichen nötig ist, damit
        der Abstand Leistenkante → Tinte des obersten Zeichens gleich dem Abstand Tinte des untersten Zeichens → Knopf ist.
        Zeichenfelder per Range (senkrecht aufrecht: Feld = Ober- bis Unterlänge der Schrift, samt Sperrung; Oberkante =
        Oberlänge), Tinte darin per Leinwand an der Grundlinie (fontBoundingBoxAscent − actualBoundingBoxAscent). */
    function tinteKorrektur(oben, unten, z) {
      try {
        if (!tinteMesser) tinteMesser = document.createElement('canvas').getContext('2d');
        var ta = oben.firstChild, tb = unten.firstChild;
        if (!ta || !tb || !ta.length || !tb.length) return 0;
        var s = getComputedStyle(oben);
        tinteMesser.font = s.fontWeight + ' ' + z + 'px ' + s.fontFamily;
        tinteMesser.textBaseline = 'alphabetic';
        var ma = tinteMesser.measureText(ta.data.charAt(0)), mb = tinteMesser.measureText(tb.data.charAt(tb.length - 1));
        if (ma.fontBoundingBoxAscent == null) return 0;
        var r = document.createRange();
        r.setStart(ta, 0); r.setEnd(ta, 1);
        var fa = r.getBoundingClientRect(), wa = oben.getBoundingClientRect();
        r.setStart(tb, tb.length - 1); r.setEnd(tb, tb.length);
        var fb = r.getBoundingClientRect(), wb = unten.getBoundingClientRect();
        if (!fa.height || !fb.height) return 0;
        var obenLuft = (fa.top - wa.top) + (ma.fontBoundingBoxAscent - ma.actualBoundingBoxAscent);                       // Wort → Tinte
        var untenLuft = (wb.bottom - fb.bottom) + (fb.height - mb.fontBoundingBoxAscent - mb.actualBoundingBoxDescent);    // Tinte → Wort
        var d = untenLuft - obenLuft;
        return Math.abs(d) < z * 0.4 ? Math.round(d * 2) / 2 : 0;
      } catch (e) { return 0; }
    }
    function pilleMessen() {
      if (!pille) return;
      var q = G.mass().q, ring = zahlVar('--k-ring', 4), k = q.knopf, en = G.sprache === 'en';
      var ids = eintragIds(), n = ids.length;
      var platz = window.innerHeight - 2 * q.rand - k - 2 * ring;
      var z = Math.round(k * (en ? (PC.zeichenEn || 0.34) : (PC.zeichen || 0.7))), luft = PC.luft != null ? PC.luft : 0.32;
      var B = k + 2 * ring, hs, summe;
      function messen() {
        hs = []; summe = 0;
        ids.forEach(function (id) {
          var e = eintraege[id];
          e.wort.style.fontSize = z + 'px';
          var h = Math.ceil(e.wort.offsetHeight + 2 * Math.round(z * luft));
          hs.push(h); summe += h;
        });
      }
      messen();
      for (var i = 0; i < 12 && summe > platz && z > 10; i++) { z = Math.max(10, Math.floor(z * platz / summe)); messen(); }
      var oben = 0;                 // (Kreis: die Rundung schneidet die Zeichen bei dieser Luft nicht – keine Extra-Luft mehr)
      // Feinschliff 2, Teil 2: oben über dem ersten Wort dieselbe Luft wie unter dem letzten bis zum Knopf (luft + Tinte):
      // die Leiste endet genau an der Oberkante des ersten Felds (kein zusätzlicher Ring oben), dazu der Unterschied der
      // Tinte (Abstand der Tinte von 作 zur Oberkante ihres Felds ↔ von 絡 zur Unterkante)
      var erstes = eintraege[ids[0]].wort, letztes = eintraege[ids[n - 1]].wort;
      var korr = en ? 0 : tinteKorrektur(erstes, letztes, z);
      var H = summe + oben + korr + k + 2 * ring - ring;
      pille.style.setProperty('--p-y-ziel', Math.max(0, H - B) + 'px');   // Phase 2: so weit fährt sie über Knopf + Ring nach oben aus
      zeichenJetzt = z;
      pille.style.setProperty('--p-zeichen', z + 'px');
      pListe.style.width = B + 'px';
      // fest zum Knopf, auch während der Ring wächst (--p-r: 0 → Ring, Feinschliff Teil 3)
      pListe.style.right = 'calc(var(--p-r) - ' + ring + 'px)';
      pListe.style.bottom = 'calc(var(--p-r) + ' + k + 'px)';
      ids.forEach(function (id, i) { eintraege[id].el.style.height = hs[i] + 'px'; });
    }
    /** Eintrag gewählt (Korrektur v4): keine aktive Markierung – nur ein kurzes Aufleuchten des angetippten Felds als
        Rückmeldung (config.js → leiste.pille.blitz, ca. 0,15 s), dann fährt die Leiste zusammen und die Ebene öffnet. */
    function eintragKlick(id) {
      if (!menueOffen || waehlt) return;
      waehlt = true;
      var el = eintraege[id].el;
      el.classList.add('blitz');
      setTimeout(function () {
        waehlt = false; menue(false); G.app.kopfKlick(id);
        setTimeout(function () { el.classList.remove('blitz'); }, G.blende(PC.dauer || 300));
      }, G.blende(PC.blitz || 150));
    }
    /** Namens-Pille: in der Projektansicht (neu) links am Kreis den Projektnamen zeigen, sonst einfahren. */
    var nameJetzt = null;
    function nameAktualisieren(neuMessen) {
      if (!namePille) return;
      var z = ansichtZ || {}, p = z.p != null ? G.projekte[z.p] : null;
      var an = G.navNeu() && z.v === 'werke' && !z.f && !bildX && !menueOffen && !!p;
      var text = p ? G.projektName(p) : '';
      if (an && (text !== nameJetzt || neuMessen)) { nameText.textContent = text; nameJetzt = text; nameMessen(); }
      namePille.setAttribute('aria-hidden', an ? 'false' : 'true');
      document.body.classList.toggle('name-offen', an);
    }
    /** Name als Titel (Korrektur v4): eigene Größe --n-schrift (config.js → leiste.pille.nameSchrift), unabhängig vom
        Menü; die Pille passt sich an. Zu lang: kleiner bis nameMin, sonst zweizeilig – nie abgeschnitten. Höher als der
        Knopf (zweizeilig): die Pille wächst nach oben und unten gleich, der Knopf bleibt mittig.
        Feinschliff Teil 5: Abstand links vor dem Namen = Abstand Name ↔ Knopf = Glasrand um den Knopf (--k-ring); der
        Name sitzt optisch genau mittig zum Knopf (an der Tinte gemessen, nicht am Schriftfeld). */
    var nameMesser = null;
    function nameTinte(fs) {
      // senkrechte Lage der Tinte gegenüber der Mitte der Zeile (px; + = Tinte liegt zu tief)
      if (!nameMesser) { try { nameMesser = document.createElement('canvas').getContext('2d'); } catch (e) { return 0; } }
      if (!nameMesser) return 0;
      var s = getComputedStyle(nameText), text = nameText.textContent || '';
      nameMesser.font = s.fontWeight + ' ' + fs + 'px ' + s.fontFamily;
      var m = nameMesser.measureText(text);
      if (m.fontBoundingBoxAscent == null || !text) return 0;
      var lh = parseFloat(s.lineHeight) || fs * 1.25, asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
      var grund = (lh - (asc + desc)) / 2 + asc;                 // Grundlinie ab Oberkante der Zeile
      var mitteTinte = grund + (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2;
      return mitteTinte - lh / 2;
    }
    /** Luft um den Namen (px): senkrecht = Abstand Tinte ↔ Ober-/Unterkante der Leiste (Höhe h); zurück die Abstände der
        Textbox links und rechts (ohne die Vorbreite/Laufweite der Zeichen), damit die Tinte waagerecht mindestens so viel
        Luft hat – nie weniger als der Ring. */
    function nameLuft(fs, h, zwei) {
      var ring = zahlVar('--k-ring', 4), aus = { links: ring, rechts: ring, senkrecht: ring };
      if (!nameMesser) { try { nameMesser = document.createElement('canvas').getContext('2d'); } catch (e) { return aus; } }
      var text = nameText.textContent || '';
      if (!nameMesser || !text) return aus;
      var s = getComputedStyle(nameText);
      nameMesser.font = s.fontWeight + ' ' + fs + 'px ' + s.fontFamily;
      var m = nameMesser.measureText(text);
      if (m.actualBoundingBoxAscent == null) return aus;
      var inkH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, lh = parseFloat(s.lineHeight) || fs * 1.25;
      var senk = zwei ? (h - nameText.offsetHeight) / 2 + (lh - inkH) / 2 : (h - inkH) / 2;
      var ls = (parseFloat(s.letterSpacing) || 0) / (parseFloat(s.fontSize) || fs) * fs, n = Array.from ? Array.from(text).length : text.length;
      var vorL = Math.max(0, -m.actualBoundingBoxLeft);                       // Luft in der Box vor der ersten Tinte
      var vorR = Math.max(0, m.width + ls * n - m.actualBoundingBoxRight - ls * Math.max(0, n - 1));   // nach der letzten
      aus.senkrecht = senk;
      aus.links = Math.max(ring, Math.ceil(senk - vorL));
      aus.rechts = Math.max(ring, Math.ceil(senk - vorR));
      return aus;
    }
    function nameMessen() {
      if (!zeichenJetzt) pilleMessen();
      // Feinschliff 2, Teil 2: Name exakt so groß (und so kräftig, CSS) wie die Menüzeichen
      var q = G.mass().q, ring = zahlVar('--k-ring', 4), k = q.knopf, fs = zeichenJetzt || zahlVar('--n-schrift', 26);
      var padY = Math.round(fs * 0.3), h0 = k + 2 * ring;
      // Runde 29.11.2026: links vom Namen und zwischen Name und Knopf mindestens so viel Luft wie über/unter dem Namen
      // (an der Tinte gemessen); die Leiste wird dafür breiter, die Schriftgröße bleibt
      var luft = nameLuft(fs, h0, false), padL = luft.links, gap = luft.rechts;
      var W = document.documentElement.clientWidth || window.innerWidth;
      var maxB = W - 2 * q.rand + ring;                       // links derselbe Abstand zum Fensterrand wie rechts
      var textMax = Math.max(60, maxB - (padL + gap + k + ring));
      var st = nameText.style;
      st.whiteSpace = 'nowrap'; st.width = 'auto'; st.fontSize = fs + 'px';
      var w = nameText.offsetWidth, f = fs;
      if (w > textMax) {                                      // zu lang: kleiner (bis nameMin) …
        f = Math.max(PC.nameMin || 15, Math.floor(fs * textMax / w));
        st.fontSize = f + 'px'; w = nameText.offsetWidth;
      }
      var zwei = false;
      if (w > textMax) { st.whiteSpace = 'normal'; st.width = Math.floor(textMax) + 'px'; w = textMax; zwei = true; }   // … sonst zweizeilig
      else st.width = Math.ceil(w) + 'px';
      var h = Math.max(h0, Math.ceil(nameText.offsetHeight + 2 * padY));
      if ((h - h0) % 2) h++;                                  // gerade Differenz → Knopf pixelgenau mittig
      luft = nameLuft(f, h, zwei); padL = luft.links; gap = luft.rechts;
      if (padL + w + gap + k + ring > maxB) {                 // sehr lang: Luft nie größer, als das Fenster hergibt
        var zuviel = padL + w + gap + k + ring - maxB, nl = Math.max(ring, padL - zuviel / 2), ng = Math.max(ring, gap - zuviel / 2);
        padL = nl; gap = ng;
      }
      nameText._luft = luft;
      namePille.style.setProperty('--n-x-ziel', (Math.ceil(padL + w + gap + k + ring) - h0) + 'px');   // Phase 2: nach links
      namePille.style.setProperty('--n-y-ziel', (h - h0) + 'px');
      namePille.style.setProperty('--n-ueber', ((h - h0) / 2) + 'px');
      // fest zum Knopf (auch während die Pille wächst): rechts Ring + Knopf + Abstand, senkrecht Mitte = Knopfmitte
      var dy = zwei ? 0 : nameTinte(f);
      st.right = 'calc(var(--p-r) + ' + (k + gap) + 'px)';
      st.bottom = 'calc(var(--p-r) + var(--p-u) + ' + (k / 2) + 'px)';
      st.transform = 'translateY(50%)' + (Math.abs(dy) > 0.2 ? ' translateY(' + (-dy).toFixed(2) + 'px)' : '');
      nameText._dy = dy;
    }
    function pilleBauen() {
      pille = G.el('div', 'm-pille');
      pille.id = 'm-pille';
      pListe = G.el('div', 'm-p-liste');
      IDS.forEach(function (id) {
        var b = G.el('button', 'm-p-eintrag m-p-' + id);
        b.type = 'button';
        var w = G.el('span', 'm-p-wort');
        b.appendChild(w);
        b.addEventListener('click', function (e) { e.stopPropagation(); eintragKlick(id); });
        pListe.appendChild(b);
        eintraege[id] = { el: b, wort: w };
      });
      pille.appendChild(pListe);
      pille.addEventListener('wheel', rad, { passive: false });
      document.body.appendChild(pille);
      namePille = G.el('div', 'm-name');
      namePille.setAttribute('aria-hidden', 'true');
      nameText = G.el('span', 'm-name-text');
      namePille.appendChild(nameText);
      namePille.addEventListener('wheel', rad, { passive: false });
      document.body.appendChild(namePille);
      window.addEventListener('resize', function () { pilleMessen(); if (ansichtZ) nameAktualisieren(true); });
      ['nav', 'knopfForm', 'kreisAbstand'].forEach(function (k) { G.wahl.bei(k, function () { texte(); pilleMessen(); symbolSetzen(); if (ansichtZ) nameAktualisieren(true); }); });
    }

    /* ---------------- Handy-Menü ---------------- */
    function menue(an) {
      an = !!an && G.istQuadrat();
      if (an === menueOffen) return;
      if (an && pille) pilleMessen();
      menueOffen = an;
      document.body.classList.toggle('menue-offen', an);
      knopf.setAttribute('aria-expanded', an ? 'true' : 'false');
      symbolSetzen();
      if (G.modus === 'aus') return;
      if (G.mitPille()) { eintraegeBewegen(an); return; }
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
    /** Leiste (Feinschliff 2, Teil 1): die Wörter stehen fest zum Knopf und werden von der Kante der Leiste aufgedeckt
        bzw. wieder verdeckt – kein eigenes Ein- oder Ausblenden (nur etwaige alte Animationen abbrechen). */
    function eintraegeBewegen() {
      eintragIds().forEach(function (id) {
        var el = eintraege[id].wort;
        if (el.getAnimations) el.getAnimations().forEach(function (a) { a.cancel(); });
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
      // Großansicht offen: das Quadrat ist ihr X – sofort schließen (kein Menü, kein Warten aufs Dreifachtippen);
      // ebenso (Navigation neu) X auf 作品/關於/聯絡 und in der Projektansicht: eine Stufe zurück
      if (bildX || (!menueOffen && sym !== 'menue')) { tipps = []; clearTimeout(tippUhr); G.app.zurueck(); return; }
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
      knopf.innerHTML = '<span class="m-zeichen"></span><span class="m-x" aria-hidden="true"></span>' +
        '<span class="m-sym" aria-hidden="true"><i class="m-s1"></i><i class="m-s2"></i><i class="m-s3"></i></span>';
      knopf.setAttribute('data-sym', 'menue');
      knopf.addEventListener('click', function (e) { e.stopPropagation(); geheimKlick(e); });
      balken = G.el('div', 'm-balken');
      balken.setAttribute('aria-hidden', 'true');
      // Daneben tippen schließt – ohne Fläche über der Seite (die hätte das Scrollen geschluckt): ein Klick außerhalb von
      // Knopf und Balken wird abgefangen (er löst darunter nichts aus) und schließt das Menü. Scrollen mit Mausrad,
      // Trackpad oder Wischen erzeugt keinen Klick – die Seite scrollt, das Menü bleibt offen und steht fest.
      document.addEventListener('click', function (e) {
        if (!menueOffen) return;
        var t = e.target;
        if (t && t.closest && (t.closest('.m-knopf') || t.closest('.m-balken') || t.closest('#leiste') || t.closest('.m-pille') || t.closest('.werkzeug'))) return;
        // Feinschliff Teil 2: Klick auf ein Bild schließt das Menü UND öffnet das Projekt in einem Zug (der Klick geht
        // weiter an die Galerie); leere Fläche schließt nur
        var bildKlick = t && t.closest && (t.closest('.w-foto') || t.closest('.wk-foto') || t.closest('.wk-kachel'));
        if (!bildKlick) { e.stopPropagation(); e.preventDefault(); }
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
        pilleBauen();
        knopf.setAttribute('aria-controls', G.mitPille() ? 'm-pille' : 'leiste');
        texte();
        zentrieren();
        if (document.fonts) {
          var neuMessen = function () { zentrieren(); pilleMessen(); if (ansichtZ) nameAktualisieren(true); };
          if (document.fonts.ready) document.fonts.ready.then(neuMessen);
          if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', neuMessen);
        }
        symbolSetzen();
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
      verbergen: function () { menue(false); nav.classList.add('verborgen'); knopf.classList.add('verborgen'); if (namePille) namePille.classList.add('verborgen'); },
      /** Die Leiste (am Handy der Menüknopf) blendet ein. */
      erscheinen: function (dauer) {
        nav.classList.remove('verborgen');
        knopf.classList.remove('verborgen');
        if (namePille) namePille.classList.remove('verborgen');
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
        symbolSetzen();
      },
      /** Was die Seite gerade zeigt (js/app.js, Zustand {v, p, b, f}) – Symbol im Knopf und Namens-Pille folgen. */
      ansicht: function (z) { ansichtZ = z; if (z && z.f && menueOffen) menue(false); symbolSetzen(); },
      /** Symbol im Knopf: 'menue' | 'x' | 'zurueck'. */
      symbol: function () { return sym; },
      /** Das Menüquadrat (für den Fokus der Großansicht). */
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
