/* 關於 und 聯絡 (Nachtrag 3, Punkt 8; ohne Scrollen: 關於 passt am PC ganz ins Fenster, das Foto richtet sich nach der Fensterhöhe): Überlagerung links der Leiste, alles mittig, viel Luft. Kein X mehr – gewechselt
   wird über die Leiste (nochmal tippen schließt), Esc schließt, ebenso ein Klick neben den Inhalt.
     關於: oben mittig ein großes Foto (3 : 2, etwa 2½ Bildspalten breit; bis ein echtes da ist, ein ruhiger Platzhalter
           in genau dieser Größe – austauschbar im Backend), darunter unprofessional.studio, 建築與室內設計 bzw.
           „Architecture & Interior Design“, ein kurzer Absatz, Namen mit Rolle.
     聯絡: Telefon, LINE und E-Mail groß und fett untereinander in der Schrift der Leiste, wie ein Schild; jede Zeile ist
           ein Link (anrufen, LINE öffnen, Mail schreiben). Darunter klein die Adresse. Keine Trennlinien.
   Texte: js/sprache.js (ueberSeite, kontaktSeite, kontakt). Foto: data/projekte.js → seiten.ueber (vom Backend).
   Die Teile blenden einzeln (nie das Elternelement – der Grund hat einen Weichzeichner).
   Auftrag v4: 關於 und 聯絡 ruhig wie eine Visitenkarte (linksbündiger Block, mittig auf der abgedunkelten Galerie,
   Bezeichnung klein und blass | Wert in normaler Schrift, haarfeine Linien); dazu die Projektliste 作品 ('liste'). */
(function () {
  'use strict';
  var G = window.G, C = G.C;

  G.seiten = (function () {
    var ub, grund, inhalt, art = null;

    /** Das Foto für 關於 (vom Backend) oder null (dann der Platzhalter). */
    function foto() {
      var s = window.ARCH_DATEN && window.ARCH_DATEN.seiten, u = s && s.ueber;
      if (!fotoAn()) return null;
      return u && u.name ? { url: 'media/seiten/' + encodeURIComponent(u.name) + '.jpg', b: u.b, h: u.h } : null;
    }
    /** Nachtrag B: Foto auf 關於 zeigen? (Backend-Schalter „Foto auf der Website zeigen“, data/projekte.js →
        seiten.fotoZeigen; Standard vorerst aus). Aus: weder Foto noch Platzhalter – der Block steht senkrecht mittig. */
    function fotoAn() { var s = window.ARCH_DATEN && window.ARCH_DATEN.seiten; return !!(s && s.fotoZeigen); }
    /** Breite des Fotos: etwa 2½ Bildspalten (am Handy die volle Breite des Rasters). */
    function fotoBreite() {
      var m = G.raster ? G.raster() : null;
      if (!m) return 640;
      if (m.handy) return Math.round(m.innen);
      return Math.round(Math.min(m.innen, 2.5 * m.spaltenB + 2 * m.abstand));
    }
    var FOTO_MIN = 240;     // px – kleiner wird das Foto nie (dann darf die Seite ausnahmsweise scrollen, ohne sichtbare Leiste)
    /** Maße setzen. 關於 am PC: alles passt ohne Scrollen ins Fenster – das Foto (3 : 2) richtet sich nach der
        Fensterhöhe (höchstens 2½ Bildspalten breit), Name, Untertitel, Absatz und Team behalten ihre Größe. */
    function masse() {
      if (!ub) return;
      var soll = fotoBreite();
      ub.style.setProperty('--s-foto-b', soll + 'px');
      if (!ub.hidden && art === 'liste') { listeMasse(); return; }
      if (ub.hidden || art !== 'ueber' || G.istHandy()) return;
      var foto = inhalt.querySelector('.s-foto'), tafel = inhalt.querySelector('.s-tafel');
      if (!foto || !tafel) return;
      var cs = getComputedStyle(ub), platz = ub.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      var b = soll;
      for (var i = 0; i < 4; i++) {                    // (die Textbreite hängt an der Fotobreite – zwei, drei Runden genügen)
        var rest = tafel.offsetHeight - foto.offsetHeight;
        var neu = Math.max(FOTO_MIN, Math.min(soll, Math.floor((platz - rest) * 1.5)));
        if (neu === b && i) break;
        b = neu;
        ub.style.setProperty('--s-foto-b', b + 'px');
      }
    }

    /** Projektliste (Nachtrag C): am PC passt die ganze Liste ohne Scrollen ins Fenster (Luft oben und unten = Rand der
        Seite) – dafür werden die Zeilen enger gesetzt (Innenabstand je Zeile bis hinunter auf LISTE_MIN px). Reicht das
        nicht (oder am Handy, wo die Zeilen Tippflächen bleiben), scrollt die Liste selbst – mit weichem Ausblenden oben
        und unten, nur dort, wo noch etwas kommt (Maske an der Liste, nie an einem Elternteil des Glases). */
    var LISTE_MIN = 3;
    function listeMasse() {
      var ul = inhalt.querySelector('ul.s-liste'), kopf = inhalt.querySelector('.s-kopf');
      if (!ul) return;
      ul.style.removeProperty('--l-pad'); ul.style.maxHeight = ''; ul.classList.remove('s-l-scroll', 's-l-eng');
      var cs = getComputedStyle(ub), platz = ub.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      var ks = kopf ? getComputedStyle(kopf) : null;
      var listePlatz = Math.floor(platz - (kopf ? kopf.offsetHeight + parseFloat(ks.marginTop) + parseFloat(ks.marginBottom) : 0));
      var zeilen = ul.querySelectorAll('.s-l-zeile'), n = zeilen.length;
      if (!n) return;
      if (!G.istHandy() && ul.offsetHeight > listePlatz) {
        var pad0 = parseFloat(getComputedStyle(zeilen[0]).paddingTop);
        ul.classList.add('s-l-eng');
        var z = zeilen[0], zs = getComputedStyle(z), innen = z.offsetHeight - parseFloat(zs.paddingTop) - parseFloat(zs.paddingBottom);
        var linien = n + 1;                                       // haarfeine Linien (1 px) zwischen und um die Zeilen
        var pad = Math.floor(((listePlatz - linien) / n - innen) / 2);
        ul.style.setProperty('--l-pad', Math.max(LISTE_MIN, Math.min(pad, pad0)) + 'px');
      }
      if (ul.offsetHeight > listePlatz) {
        ul.style.maxHeight = Math.max(120, listePlatz) + 'px';
        ul.classList.add('s-l-scroll');
      }
      listeRaender();
    }
    function listeRaender() {
      var ul = inhalt && inhalt.querySelector('ul.s-liste');
      if (!ul) return;
      var scroll = ul.classList.contains('s-l-scroll');
      ul.classList.toggle('s-l-oben', scroll && ul.scrollTop > 1);
      ul.classList.toggle('s-l-unten', scroll && ul.scrollTop + ul.clientHeight < ul.scrollHeight - 1);
    }

    /** Satz für 關於 (Korrektur v4): keine Trennung innerhalb von Wörtern (設計 nie auf zwei Zeilen) und kein einzelnes
        Zeichen allein in der letzten Zeile. Chinesisch: Wörter per Intl.Segmenter; aufeinanderfolgende Einzelzeichen
        (z. B. 涵|蓋, 門|把) werden zu einer Einheit, Satzzeichen hängen am Wort davor; jede Einheit bricht nicht um
        (span.s-w, nowrap). Die letzten zwei Einheiten bleiben zusammen. Englisch: das letzte Leerzeichen geschützt.
        Ohne Intl.Segmenter: Text unverändert. */
    function satz(p, text) {
      if (G.sprache === 'en' || !window.Intl || !Intl.Segmenter) {
        p.textContent = G.sprache === 'en' ? text.replace(/ (\S+)$/, '\u00a0$1') : text;
        return;
      }
      var teile = [];
      Array.prototype.forEach.call(Array.from(new Intl.Segmenter('zh-Hant', { granularity: 'word' }).segment(text)), function (g) {
        var x = g.segment, letzt = teile[teile.length - 1];
        if (!g.isWordLike && /^\s+$/.test(x)) { teile.push({ t: x, leer: true }); return; }
        if (!g.isWordLike && letzt && !letzt.leer) { letzt.t += x; letzt.satz = true; return; }   // Satzzeichen ans Wort davor
        var eins = g.isWordLike && x.length === 1 && /[\u3400-\u9fff]/.test(x);
        if (eins && letzt && letzt.eins && !letzt.satz) { letzt.t += x; return; }               // Einzelzeichen zusammen
        teile.push({ t: x, eins: eins });
      });
      // Feinschliff Teil 8: KEINE dehnbaren Leerzeichen im Blocksatz – Safari/WebKit dehnt sonst fast nur die paar
      // Leerzeichen um lateinische Wörter und Zahlen („，2016 年“ → riesige Lücken). Ein Leerzeichen zwischen zwei Einheiten
      // verbindet beide zu EINER (bricht nicht um) und wird ein fester Abstand (span.s-sp, inline-block, nie gedehnt);
      // der Ausgleich verteilt sich so auf die Zeichenabstände.
      for (var j = 1; j < teile.length - 1; j++) {
        if (!teile[j].leer || teile[j - 1].leer || teile[j + 1].leer) continue;
        teile[j - 1].t += '\u0001' + teile[j + 1].t;
        teile[j - 1].satz = teile[j + 1].satz; teile[j - 1].eins = false;
        teile.splice(j, 2); j--;
      }
      var w = teile.filter(function (t) { return !t.leer; });
      if (w.length >= 2) {                                            // die letzten zwei Einheiten zusammen
        var a = w[w.length - 2], b = w[w.length - 1], ia = teile.indexOf(a), ib = teile.indexOf(b);
        a.t = teile.slice(ia, ib + 1).map(function (t) { return t.t; }).join('');
        teile.splice(ia + 1, ib - ia);
      }
      p.textContent = '';
      teile.forEach(function (t) {
        if (t.leer) { p.appendChild(document.createTextNode(t.t)); return; }
        var sp = G.el('span', 's-w');
        t.t.split('\u0001').forEach(function (x, i) { if (i) sp.appendChild(G.el('span', 's-sp')); sp.appendChild(document.createTextNode(x)); });
        p.appendChild(sp);
      });
    }
    /** Werte für den Satz von 關於 (live, Werkzeug „關於“): Zeilenabstand, Zeichenabstand, Größe der Einleitung. */
    function satzWerte() {
      var r = document.documentElement.style, U = (C.seiten && C.seiten.ueber) || {};
      var z = Number(G.wahl.get('ueberZeile')), a = Number(G.wahl.get('ueberZeichen')), e = Number(G.wahl.get('ueberEinleitung'));
      r.setProperty('--ue-zeile', String(z > 0 ? z : (U.zeile || 1.9)));
      r.setProperty('--ue-zeichen', (a >= 0 ? a : (U.zeichen != null ? U.zeichen : 0.04)) + 'em');
      r.setProperty('--ue-einleitung', String(e > 0 ? e : (U.einleitung || 1.12)));
      masse();
    }

    /** 聯絡 – Kopf des Blocks (Feinschliff Teil 7): „unprofessional.studio“ in der Logo-Schrift (Satoshi Bold, Umrisse aus
        js/logo.js – die Schriftdatei wird nicht ausgeliefert), mittig über der obersten Linie wie auf einer Visitenkarte.
        Der Punkt wie im Logo: so groß wie der i-Punkt, quadratisch (Form Kreis: rund). Farbe = Schrift (currentColor). */
    var SVGNS = 'http://www.w3.org/2000/svg';
    function logoKopf() {
      var LG = window.ARCH_LOGO, SN = LG && LG.schnitte && (LG.schnitte.bold || LG.schnitte[Object.keys(LG.schnitte)[0]]);
      var kopf = G.el('div', 's-logo');
      kopf.setAttribute('role', 'img');
      kopf.setAttribute('aria-label', 'unprofessional.studio');
      if (!SN) { kopf.textContent = 'unprofessional.studio'; return kopf; }
      var GL = SN.glyphen, ip = SN.ipunkt, d = ip.x1 - ip.x0, x = 0, y0 = Infinity, y1 = -Infinity, x0 = null, x1 = 0;
      var svg = document.createElementNS(SVGNS, 'svg');
      svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
      function teil(el, links, rechts, oben, unten) {
        if (x0 == null) x0 = links;
        x1 = rechts; y0 = Math.min(y0, oben); y1 = Math.max(y1, unten);
        svg.appendChild(el);
      }
      Array.prototype.forEach.call('unprofessional.studio', function (ch) {
        if (ch === '.') {                                        // Punkt: Seitenabstand wie beim i-Punkt
          var r = document.createElementNS(SVGNS, G.istKreis() ? 'circle' : 'rect');
          if (G.istKreis()) { r.setAttribute('cx', x + ip.x0 + d / 2); r.setAttribute('cy', -d / 2); r.setAttribute('r', d / 2); }
          else { r.setAttribute('x', x + ip.x0); r.setAttribute('y', -d); r.setAttribute('width', d); r.setAttribute('height', d); }
          teil(r, x + ip.x0, x + ip.x0 + d, -d, 0);
          x += 2 * ip.x0 + d;
          return;
        }
        var g = GL[ch];
        if (!g) return;
        var pfad = document.createElementNS(SVGNS, 'path');
        pfad.setAttribute('d', g.d);
        pfad.setAttribute('transform', 'translate(' + x + ' 0)');
        teil(pfad, x + g.x0, x + g.x1, g.y0, g.y1);
        x += g.v;
      });
      svg.setAttribute('viewBox', x0 + ' ' + y0 + ' ' + (x1 - x0) + ' ' + (y1 - y0));
      // Höhe aus der Schriftgröße (--s-logo, CSS) × Höhe der Tinte in Schrift-Einheiten
      kopf.style.setProperty('--s-logo-h', ((y1 - y0) / (LG.einheit || 1000)).toFixed(4));
      kopf.style.setProperty('--s-logo-b', ((x1 - x0) / (LG.einheit || 1000)).toFixed(4));
      kopf.appendChild(svg);
      return kopf;
    }

    function fuellen(a) {
      inhalt.textContent = '';
      inhalt.className = 's-inhalt s-' + a;
      inhalt.lang = G.sprache === 'en' ? 'en' : 'zh-Hant-TW';
      var tafel = G.el('div', 's-tafel');
      inhalt.appendChild(tafel);
      if (a === 'ueber') {
        // 關於 (Auftrag v4): oben das Foto (3 : 2, aus dem Backend; sonst ein ruhiger Platzhalter), darunter der Text
        // (vier Absätze), darunter eine Zeile: links leise „聯絡我們“, rechts die Gründer als Unterschrift
        var d = G.t('ueberSeite') || {}, f = foto();
        inhalt.classList.toggle('s-ohne-foto', !fotoAn());
        if (fotoAn()) {
          var rahmen = G.el('div', 's-foto' + (f ? '' : ' s-foto-leer'));
          if (f) {
            var img = new Image();
            img.alt = d.fotoAlt || '';
            img.decoding = 'async';
            img.src = f.url;
            rahmen.appendChild(img);
          } else rahmen.setAttribute('aria-hidden', 'true');
          tafel.appendChild(rahmen);
        }
        var text = G.el('div', 's-text');
        (d.absaetze || []).forEach(function (x, i) { var p = G.el('p', i === 0 ? 's-einleitung' : null); satz(p, x); text.appendChild(p); });
        tafel.appendChild(text);
        // Feinschliff 2, Teil 5: Gründer als Unterschrift – direkt unter dem letzten Absatz, RECHTSbündig an der rechten
        // Textkante (klein und blass 創始合夥人, dahinter die Namen); auf derselben Höhe LINKSbündig 聯絡我們
        var zeile = G.el('div', 's-unterschrift');
        if (d.kontaktLink) {
          var zu = G.el('button', 's-zu-kontakt', d.kontaktLink);
          zu.type = 'button';
          zu.addEventListener('click', function (e) { e.stopPropagation(); G.app.kopfKlick('kontakt'); });
          zeile.appendChild(zu);
        }
        if (d.team && d.team.namen) {
          var sig = G.el('p', 's-sig');
          sig.appendChild(G.el('span', 's-sig-bez', d.team.bez));
          sig.appendChild(G.el('span', 's-sig-namen', d.team.namen.join(G.sprache === 'en' ? ', ' : '、')));
          zeile.appendChild(sig);
        }
        if (zeile.childNodes.length) tafel.appendChild(zeile);
        ub.setAttribute('aria-label', d.titel || '');
      } else if (a === 'liste') {
        // 作品 = Projektliste: je Zeile der Name (Modus 中 nur der chinesische), rechts das Jahr; haarfeine Linien.
        // Mit Bildern: hell, anklickbar → Projektansicht. Nur Liste: blass, nicht anklickbar.
        // Nachtrag C: Kopf über der obersten Linie, mittig, im Stil des Kopfs von 聯絡
        tafel.appendChild(G.el('h2', 's-kopf', G.t('listeKopf')));
        var ul = G.el('ul', 's-liste');
        G.liste().forEach(function (e) {
          var li = G.el('li'), mit = e.pi >= 0;
          var z = G.el(mit ? 'button' : 'div', 's-l-zeile' + (mit ? '' : ' s-l-blass'));
          if (mit) { z.type = 'button'; z.addEventListener('click', function (ev) { ev.stopPropagation(); G.app.projektOeffnen(e.pi); }); }
          var nm = G.sprache === 'en' ? (e.name.en || e.name.zh) : (e.name.zh || e.name.en);
          z.appendChild(G.el('span', 's-l-name', nm || e.id));
          z.appendChild(G.el('span', 's-l-jahr', e.jahr || ''));
          li.appendChild(z);
          ul.appendChild(li);
        });
        tafel.appendChild(ul);
        ul.addEventListener('scroll', listeRaender, { passive: true });
        ub.setAttribute('aria-label', G.kopfWort('werke'));
      } else {
        // 聯絡 (Auftrag v4): wie eine Visitenkarte / ein Impressum – links klein und blass die Bezeichnung, rechts der Wert
        // in normaler Schrift, haarfeine Linien; darunter klein und blass die Firma
        var k = G.t('kontaktSeite') || {}, K = (window.ARCH_TEXTE || {}).kontakt || {}, sp = G.sprache === 'en' ? 'en' : 'zh';
        tafel.appendChild(logoKopf());
        var karte2 = G.el('dl', 's-karte');
        ['telefon', 'line', 'email', 'taiwan', 'deutschland'].forEach(function (id) {
          var z = K[id];
          if (!z) return;
          var zeile2 = G.el('div', 's-k-zeile s-k-' + id);
          zeile2.appendChild(G.el('dt', 's-k-bez', k[id] || id));
          var dd2 = G.el('dd', 's-k-wert'), wert = z[sp] || z.zh || '';
          if (z.link) {
            var a2 = G.el('a', null, wert);
            a2.href = z.link;
            if (/^https?:/.test(z.link)) { a2.target = '_blank'; a2.rel = 'noopener'; }
            dd2.appendChild(a2);
          } else dd2.textContent = wert;
          zeile2.appendChild(dd2);
          karte2.appendChild(zeile2);
        });
        tafel.appendChild(karte2);
        if (k.fuss) tafel.appendChild(G.el('p', 's-fuss', k.fuss));
        ub.setAttribute('aria-label', k.titel || '');
      }
    }
    function blende(an, t) {
      var teile = [grund, inhalt];
      teile.forEach(function (x) { x.style.opacity = an ? '' : '0'; });
      return Promise.all(teile.map(function (x) {
        return G.animiere(x, an ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }],
          { duration: an ? t : G.aus(t), easing: an ? G.kurve.rein : G.kurve.raus });
      }));
    }

    return {
      init: function () {
        ub = G.el('div', 'seite');
        ub.setAttribute('role', 'dialog');
        ub.hidden = true;
        grund = G.el('div', 's-grund');
        ub.appendChild(grund);
        inhalt = G.el('div', 's-inhalt');
        inhalt.tabIndex = -1;
        ub.appendChild(inhalt);
        // Klick neben den Inhalt schließt (wie Esc); gewechselt wird über die Leiste
        ub.addEventListener('click', function (e) { if (!e.target.closest('.s-tafel')) G.app.zurueck(); });
        document.body.appendChild(ub);
        masse();
        satzWerte();
        ['ueberZeile', 'ueberZeichen', 'ueberEinleitung'].forEach(function (k) { G.wahl.bei(k, satzWerte); });
        window.addEventListener('resize', masse);
        G.wahl.bei('abstand', masse);
      },
      /** Öffnet 'ueber' / 'kontakt', wechselt zwischen beiden oder schließt (null). */
      ueberblendung: function (neu) {
        if (neu === art) return Promise.resolve();
        var t = G.blende(C.seiten.ueberblendung);
        if (neu && art) {             // von einer Seite direkt zur anderen: nur der Inhalt blendet
          art = neu;
          inhalt.style.opacity = '0';
          return G.animiere(inhalt, [{ opacity: 1 }, { opacity: 0 }], { duration: G.aus(t / 2), easing: G.kurve.raus }).then(function () {
            fuellen(neu);
            masse();
            ub.scrollTop = 0;
            inhalt.style.opacity = '';
            return G.animiere(inhalt, [{ opacity: 0 }, { opacity: 1 }], { duration: t / 2, easing: G.kurve.rein });
          });
        }
        art = neu;
        if (neu) {
          fuellen(neu);
          ub.hidden = false;
          masse();
          ub.scrollTop = 0;
          document.body.classList.add('seite-offen');
          var a = blende(true, t);
          if (G.modus === 'voll') G.animiere(inhalt, [{ transform: 'translateY(14px)' }, { transform: 'none' }], { duration: t, easing: G.kurve.rein });
          try { inhalt.focus({ preventScroll: true }); } catch (e) {}
          return a;
        }
        document.body.classList.remove('seite-offen');
        return blende(false, t).then(function () { if (!art) ub.hidden = true; });
      },
      offen: function () { return art; },
      sprachen: function () { if (art) { fuellen(art); masse(); } }
    };
  })();
})();
