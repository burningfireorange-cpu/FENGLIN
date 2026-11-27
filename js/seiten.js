/* 關於 und 聯絡 (Nachtrag 3, Punkt 8; ohne Scrollen: 關於 passt am PC ganz ins Fenster, das Foto richtet sich nach der Fensterhöhe): Überlagerung links der Leiste, alles mittig, viel Luft. Kein X mehr – gewechselt
   wird über die Leiste (nochmal tippen schließt), Esc schließt, ebenso ein Klick neben den Inhalt.
     關於: oben mittig ein großes Foto (3 : 2, etwa 2½ Bildspalten breit; bis ein echtes da ist, ein ruhiger Platzhalter
           in genau dieser Größe – austauschbar im Backend), darunter unprofessional.studio, 建築與室內設計 bzw.
           „Architecture & Interior Design“, ein kurzer Absatz, Namen mit Rolle.
     聯絡: Telefon, LINE und E-Mail groß und fett untereinander in der Schrift der Leiste, wie ein Schild; jede Zeile ist
           ein Link (anrufen, LINE öffnen, Mail schreiben). Darunter klein die Adresse. Keine Trennlinien.
   Texte: js/sprache.js (ueberSeite, kontaktSeite, kontakt). Foto: data/projekte.js → seiten.ueber (vom Backend).
   Die Teile blenden einzeln (nie das Elternelement – der Grund hat einen Weichzeichner). */
(function () {
  'use strict';
  var G = window.G, C = G.C;

  G.seiten = (function () {
    var ub, grund, inhalt, art = null;

    /** Das Foto für 關於 (vom Backend) oder null (dann der Platzhalter). */
    function foto() {
      var s = window.ARCH_DATEN && window.ARCH_DATEN.seiten, u = s && s.ueber;
      return u && u.name ? { url: 'media/seiten/' + encodeURIComponent(u.name) + '.jpg', b: u.b, h: u.h } : null;
    }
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

    function fuellen(a) {
      inhalt.textContent = '';
      inhalt.className = 's-inhalt s-' + a;
      inhalt.lang = G.sprache === 'en' ? 'en' : 'zh-Hant-TW';
      var tafel = G.el('div', 's-tafel');
      inhalt.appendChild(tafel);
      if (a === 'ueber') {
        var d = G.t('ueberSeite') || {}, f = foto();
        var rahmen = G.el('div', 's-foto' + (f ? '' : ' s-foto-leer'));
        if (f) {
          var img = new Image();
          img.alt = d.fotoAlt || '';
          img.decoding = 'async';
          img.src = f.url;
          rahmen.appendChild(img);
        } else rahmen.setAttribute('aria-hidden', 'true');
        tafel.appendChild(rahmen);
        tafel.appendChild(G.el('h1', 's-studio', G.t('studio')));
        // nur in der eingestellten Sprache (nie gemischt) – der Studioname ist die einzige Ausnahme
        tafel.appendChild(G.el('p', 's-untertitel', G.t('untertitel')));
        var text = G.el('div', 's-text');
        (d.absaetze || []).forEach(function (x) { text.appendChild(G.el('p', null, x)); });
        tafel.appendChild(text);
        if (d.team && d.team.length) {
          var team = G.el('ul', 's-team');
          d.team.forEach(function (p) {
            var li = G.el('li');
            li.appendChild(G.el('span', 's-name', p.name));
            li.appendChild(G.el('span', 's-rolle', p.rolle));
            team.appendChild(li);
          });
          tafel.appendChild(team);
        }
        ub.setAttribute('aria-label', d.titel || '');
      } else {
        var k = G.t('kontaktSeite') || {}, K = (window.ARCH_TEXTE || {}).kontakt || {}, sp = G.sprache === 'en' ? 'en' : 'zh';
        var schild = G.el('ul', 's-schild');
        ['telefon', 'line', 'email'].forEach(function (id) {
          var z = K[id];
          if (!z || !z.link) return;
          var li = G.el('li'), a = G.el('a', 's-zeile s-' + id, z[sp] || z.zh || '');
          a.href = z.link;
          a.setAttribute('aria-label', (k[id] || id) + ': ' + (z[sp] || z.zh || ''));
          if (/^https?:/.test(z.link)) { a.target = '_blank'; a.rel = 'noopener'; }
          li.appendChild(a);
          schild.appendChild(li);
        });
        tafel.appendChild(schild);
        if (k.adresse) tafel.appendChild(G.el('p', 's-adresse', k.adresse));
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
