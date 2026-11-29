/* =====================================================================
   EINSTELLUNGEN der Website – alles, was sich bewegt, blendet oder umschaltbar ist.
   Zeiten in Millisekunden, Kurven als CSS-Easing. Wert ändern, speichern, Seite neu laden.
   Mit eingeschalteten Werkzeugen (unten links) lassen sich einige Werte auch live ausprobieren; was dort gewählt
   wird, merkt sich der Browser und hat dann Vorrang vor den Werten hier.
   ===================================================================== */
window.ARCH_CONFIG = {

  /* ---------- Schalter ---------- */
  animationen: true,               // false = alles schaltet sofort um
  reduzierteBewegungBeachten: true,// System-Einstellung „Bewegung reduzieren“ → nur weiche Blenden
  reduziertDauer: 220,             // Blende im reduzierten Modus
  sprache: 'zh',                   // Startsprache: 'zh' oder 'en' (Texte: js/sprache.js)

  /* ---------- Werkzeuge unten links (hell/dunkel, Töne, Sprache, Abstand, Ladebildschirm, Handy-Vorschau) ---------- */
  werkzeuge: {
    an: false,                      // false = komplett ausgeblendet; dann gelten nur die Werte in dieser Datei (+ „export“)
    stand: 2                       // Versionsnummer der Standards: gespeicherte Werkzeug-Werte gelten nur, solange sie und alle
                                   //    Standards dieser Datei gleich bleiben (js/kern.js, „arch-standard“) – ändert sich ein
                                   //    Standard, verwirft der Browser die alten Werte. Hochzählen = alle von Hand verwerfen.
  },

  /* ---------- EXPORT („fuer-github“, bau/export.py) – feste Standards an EINER Stelle ----------
     Im Export gibt es keine Werkzeug-Tafel (werkzeuge.an = false). Dann gelten diese Werte und ersetzen die gleichnamigen
     weiter unten (Schlüssel = Pfad in dieser Datei). Im Arbeitsordner (Werkzeuge an) bleibt alles wie unten und wie gewählt.
     Alles, was hier nicht steht, hat im Export den Standardwert von unten. */
  export: {
    'palette.standard': 'bisher',        // Anthrazit (gewählter Ton) + Reinweiß, nicht Fontshare
    'werke.titel': false,                // Projektnamen in 作品: aus
    'werke.blockabstandHandy': 15,       // × Abstand (wie der Regler „ohne: Blockabstand“) – zwischen den Projektblöcken in
    'werke.blockabstandPc': 20,          //    作品: Handy 15 × 5 = 75 px, PC 20 × 10 = 200 px (Bildabstand 10, Handy × 0,5)
    'scrollen.weich': true,              // Mausrad weich
    'ladeschirm.variante': 5,            // Ladebildschirm 5 …
    'ladeschirm.richtung5': 'zoom',      // … Richtung Zoom …
    'ladeschirm.schrift5': 'wirbeln',    // … Erscheinungsart Wirbeln „aktueller + nächster“ (= V1 des versteckten Wechsels) …
    'ladeschirm.wirbelArt5': 'naechster',
    'ladeschirm.schnitt5': 'bold',       // Logo-Schnitt (Satoshi): Bold
    'galerie.spaltenHandy': 3,           // Handy: 3 Spalten
    'werke.uebergang': 'einblenden',     // Übergang Galerie ↔ Projekt: Einblenden (nur das angeklickte Bild gleitet)
    'leiste.nav': 'neu',                 // Navigation neu (Galerie als Zuhause)
    'leiste.form': 'quadrat',            // Knopf samt Leiste: Quadrat/Rechteck mit Symbolen (Korrektur v4)
    'leiste.pille.art': 'glas',          // Pille aus Glas
    'schriften.menue': { familie: 'genyo', gewicht: 500 },  // 源樣明體 GenYoMin: Menü + Projektname am Knopf Medium …
    'schriften.name': { familie: 'genyo', gewicht: 400 },   //    (Name am Knopf: Familie „name“, Strichstärke „menue“)
    'schriften.text': { familie: 'genyo', gewicht: 400 }    // … Fließtext (關於, 聯絡, Projektliste) Regular
  },

  /* ---------- Bewegung / Easing – EINE Handschrift für alles (feste Regel, CLAUDE.md) ----------
     Nie linear (außer reine Zeitanzeigen). Erscheinen = rein, Verschwinden = raus (etwas kürzer), Bewegen/Wachsen/
     Zusammenziehen = wandel. Alle Animationen der Seite holen Kurven und Dauern von hier (js/kern.js → G.kurve,
     G.aus, G.strecke, G.folgen, G.versatz). Bei „Bewegung reduzieren“ nur Blenden (reduziertDauer). */
  bewegung: {
    rein: 'cubic-bezier(0.22, 1, 0.36, 1)',     // Erscheinen: schnell starten, sanft abbremsen (ease-out)
    raus: 'cubic-bezier(0.64, 0, 0.78, 0)',     // Verschwinden: langsam starten, schneller werden (ease-in)
    wandel: 'cubic-bezier(0.65, 0, 0.35, 1)',   // Bewegen, Wachsen, Gleiten (ease-in-out)
    zusammen: 'cubic-bezier(0.45, 0, 0.15, 1)', // Zusammenziehen: zügig, mit weichem Ende (ease-in-out, früher am Ziel)
    rausAnteil: 0.75,              // Verschwinden dauert so viel wie das passende Erscheinen × Wert
    versatz: 40,                   // ms – mehrere Elemente starten so weit versetzt (Stagger)
    folgen: 140,                   // ms – Ladefortschritt: Zeitkonstante, mit der die Anzeige dem echten Wert weich
                                   //    hinterhergleitet (gedämpft, nie voraus)
    strecke: { bezug: 600, min: 0.75, max: 1.3 },  // Dauer passend zur Strecke: Dauer × √(Weg / bezug px), in diesen Grenzen
    zoom: 'cubic-bezier(0.7, 0, 0.84, 0)'          // Ladebildschirm 5: das Quadrat zoomt auf – erst langsam, dann schneller
  },

  /* ---------- Ladebildschirm (fünf Varianten, unten links umschaltbar) – js/ladeschirm.js ----------
     4 (Standard): Grund im Seitenton, nur das Menüquadrat unten rechts (noch ohne 選); es wird mit dem echten Laden nach
        links länger (rechte Kante fest) bis zum linken Rand (gleicher Abstand wie rechts), die Prozentzahl wandert an der
        linken Kante mit → Zahl aus, der Balken zieht sich zurück aufs Quadrat, 選 erscheint, die Bilder tauchen auf.
     3: „unprofessional.studio“ voll weiß über der echten Seite; die GANZE Ansicht (Galerie mit Fugen, Leiste
        bzw. Menüknopf) ist EIN Pixelraster aus gleich großen Quadraten – erst grob, mit dem echten Laden Stufe für Stufe
        feiner (Blöcke 64 → 32 → 16 → 8 → 4 → scharf; das Pixeln IST der Fortschritt) → Leinwand weg, Logo blendet aus.
     3a: wie 3, aber jedes Bild für sich gepixelt (die frühere Fassung).
     1: „unprofessional.studio“ als Umriss → füllt sich mit dem Ladefortschritt, darunter klein „63 %“ → Name blendet aus,
        die Bilder tauchen auf.   2: große Prozentzahl → „unprofessional“ → „.“ → „studio“ (hart geschnitten) → Bilder. */
  ladeschirm: {
    an: true,                      // false = ohne Ladebildschirm direkt in die Galerie
    variante: 5,                   // 5, 4, 1, 2, 3 oder '3a'
    fuellung: 2000,                // alle: der Fortschritt läuft mindestens so lange (folgt dem echten Laden)
    // --- Variante 5 (Standard): Logo „unprofessional · ▪ · studio“ in Satoshi (js/logo.js, bau/logo.py), zwei Schalter ---
    schrift5: 'wirbeln',           // 5, Schalter 1 (Standard 'wirbeln' + wirbelArt5 'naechster' = V1): 'auftauchen' = jeder Buchstabe schiebt sich aus einer unsichtbaren Box (unten
                                   //    abgeschnitten) von unten an seinen Platz, nur Bewegung · 'schreiben' = Schreibmaschine (hart) ·
                                   //    'wirbeln' = Fluganzeige (feste Plätze; der Platz, der dran ist, wechselt zufällige Buchstaben)
                                   //    Bei allen: wann das nächste Zeichen startet, hängt am echten Laden; jede Bewegung gleich.
    wirbelArt5: 'naechster',       // 5 (Wirbeln, Standard = V1): 'aktuell' = nur der Platz, der dran ist · 'naechster' = dazu der nächste · 'alle'
    richtung5: 'zoom',             // 5, Schalter 2 (Standard 'zoom' = V1, Wirbeln „aktueller + nächster“): 'fenster' = das Quadrat wird zum Fenster auf die echte Seite und wächst, bis es
                                   //    alles füllt (die Bilder tauchen schon dabei auf) · 'zoom' = Quadrat füllt sich zum Seitengrund ·
                                   //    'rechteck' = Rechteck wächst mit dem Laden und zieht sich auf den Menüknopf zusammen
    auftauchen5: 450,              // 5 (Auftauchen): so lange schiebt sich ein Buchstabe herauf (ms, ease-out)
    wirbelDauer5: 110,             // 5 (Wirbeln): so lange wirbelt ein Platz mindestens, bevor er einrastet (ms)
    fensterAus5: 150,              // 5 (Fenster): die Füllung des Quadrats blendet so schnell weg (ms) …
    fenster5: 1100,                // … und das Fenster wächst so lange, bis es den ganzen Bildschirm füllt (ms, ease-in-out)
    schnitt5: 'bold',              // 5: Satoshi-Schnitt: 'regular' · 'medium' · 'bold' · 'black'
    breite5: 0.5,                  // 5: PC: „unprofessional“ so breit wie dieser Anteil des Fensters (Handy: von Rand zu Rand,
                                   //    mit dem Randabstand des Menüknopfs)
    ebenenHandy5: 0.55,            // 5, Handy: kompakter Block, senkrecht mittig – Abstand je Ebene (Wort ↔ Punkt) = Schriftgröße × Wert
                                   //    (Wort zu Wort damit etwa eine Zeilenhöhe); am PC gelten rand5/randMin5
    rand5: 0.09,                   // 5 (PC): Abstand der Wörter zum oberen bzw. unteren Fensterrand (× Fensterhöhe) …
    randMin5: 2,                   // … mindestens so oft der Randabstand des Menüknopfs
    punkt5: 1,                     // 5: der quadratische Punkt = Größe des i-Punkts × Wert
    wirbelTakt: 55,                // 5 (Wirbeln): so oft (ms) wechselt der Buchstabe an einem Platz
    schriftZeit5: 1400,            // 5 (Rechteck): die Schrift erscheint in dieser Zeit (ohne Bezug zum Laden) …
    wachsen5: 1600,                // … dann wächst das Rechteck mindestens so lange (im Takt des echten Ladens)
    zahlGroesse5: 0.24,            // 5 (Rechteck): Ziffernhöhe = Kantenlänge des Menüknopfs × Wert
    zahlAus5: 160,                 // 5 (Rechteck): bei 100 % blendet die Zahl so lange aus …
    zusammen5: 450,                // … dann zieht sich das Rechteck auf den Menüknopf zusammen (rechte untere Ecke fest)
    zeichenEin5: 250,              // … und 選 erscheint
    halten5: 250,                  // 5 (Zoom): der fertige Name steht so lange …
    zoom5: 950,                    // … dann zoomt das Quadrat auf, bis es den ganzen Bildschirm füllt (erst langsam, dann schneller)
    // --- versteckter Wechsel (auch im Export): dreimal schnell aufs Menüquadrat → Countdown 3 · 2 · 1 → die Seite lädt neu
    //     und spielt die NÄCHSTE Variante (V1 → V2 → V3 → V1). Nur für genau diesen Neustart (sessionStorage, sofort gelöscht);
    //     normales Öffnen/Neuladen = Standard = V1 (Wirbeln „aktueller + nächster“ / Zoom). Keine Anzeige der Variante. js/leiste.js, js/kern.js (G.wahl) ---
    geheim5: {
      varianten: [
        { variante: 5, schrift5: 'wirbeln', wirbelArt5: 'naechster', richtung5: 'zoom' },   // V1 (Standard)
        { variante: 5, schrift5: 'auftauchen', richtung5: 'zoom' },                         // V2
        { variante: 5, schrift5: 'schreiben', richtung5: 'zoom' }                           // V3
      ],
      fenster: 600,                // ms – drei Klicks/Tipps innerhalb dieser Zeit
      warten: 220,                 // ms – so lange wartet der erste Klick auf einen zweiten, bevor sich das Menü öffnet
                                   //    (sonst klappte es beim Dreifachtippen sichtbar auf und zu); Tastatur öffnet sofort
      ziffer: 500,                 // ms – je Ziffer 3 · 2 · 1 (mittig, helle Farbe) …
      ein: 200,                    // … erscheint so schnell (ease-out), verschwindet mit G.aus (ease-in) am Ende der Ziffer
      groesse: 0.22                // Ziffernhöhe = kleinere Fensterseite × Wert
    },
    // --- Variante 4 (das Menüquadrat wird zum Ladebalken) ---
    balkenZahlGroesse: 0.24,       // 4: Höhe der Ziffern = Kantenlänge des Quadrats × Wert
    balkenZahlAus: 160,            // 4: bei 100 % blendet die Zahl so lange aus …
    balkenZurueck: 450,            // 4: … dann zieht sich der Balken zurück aufs Quadrat (ms, weich auslaufend) …
    balkenZeichenEin: 250,         // 4: … und im Quadrat erscheint 選 (gleichzeitig tauchen die Bilder auf)
    // --- Variante 3 ---
    logoSpalten: 2,                // 3: Logo genau so breit wie so viele Bildspalten des Rasters (mit den Abständen dazwischen)
    logoEin: 300,                  // 3: Logo blendet ein (ms) …
    logoEinGroesse: 108,           // … von dieser Größe (%) auf 100 %, gleichzeitig von 0 auf voll deckend
    logoAus: 300,                  // 3: wenn alles scharf ist, blendet das Logo aus (ms) …
    logoAusGroesse: 94,            // … von 100 % auf diese Größe (%), gleichzeitig auf 0
    bloecke: [64, 32, 16, 8, 4],   // 3: Blockgrößen der Stufen in px (gleich große Quadrate über den ganzen Bildschirm), danach
                                   //    scharf. Zahl und Größe frei wählbar (auch unten links); jede Stufe kommt erst, wenn die
                                   //    Bilder dafür genug Pixel haben (ein Bildpixel je Block).
    stufen: [16, 32, 64, 160],     // 3 und 3a: Breiten der Stufen-Fassungen in px, danach scharf. Erzeugt beim „Bestätigen“ (bau/stufen.py);
                                   //    nach einer Änderung hier einmal „Bestätigen“ drücken. Die kleinste steht direkt in data/projekte.js.
    abdunkeln: 55,                 // 3: so stark (%) ist die Galerie anfangs abgedunkelt (weißes Logo auch vor hellen Bildern lesbar) …
    abdunkelnSchluss: 20,          // … und noch so stark (%), wenn alles scharf ist; geht mit dem Logo auf 0
    zahl3: false,                  // 3: Prozentzahl zeigen (klein, rechtsbündig unter dem Logo)
    zahlGroesse3: 12,              // 3: Höhe der Ziffern in px
    zahlAbstand3: 0.45,            // 3: Abstand Logo → Zahl (× Höhe des Logos)
    // --- Varianten 1 und 2 ---
    einblenden: 700,               // 1: der Umriss des Namens blendet weich ein
    zahlWeg: 350,                  // 1: bei 100 % verschwindet die Zahl (blendet aus und sinkt ein wenig)
    pause: 250,                    // 1: kurz danach …
    ausblenden: 900,               // 1: … blendet der Name weich aus, im selben Moment tauchen die Bilder auf
    luecke: 120,                   // 2: nach dem harten Schnitt der Zahl kurz nichts
    wort: 350,                     // 2: „unprofessional“, „.“, „studio“ stehen je so lange
    sicherung: 15000,              // spätestens nach so langer Zeit geht es trotzdem weiter
    linie: 1.6,                    // 1: sichtbare Breite der Umrisslinie in px
    zahlGroesse: 15,               // 1: Höhe der Ziffern in px
    zahlAbstand: 0.55,             // 1: Abstand Name → Zahl (× Höhe des Namens)
    gross: 1,                      // 2: Zahl so groß wie die Buchstaben des Namens × Wert
    breite: 0.62,                  // Name so breit wie dieser Anteil des Fensters (PC) …
    breiteHandy: 0.84,             // … bzw. am Handy
    maxBreite: 1240,               // … aber höchstens so viele px
    bildDauer: 1100,               // danach blendet jedes Bild der Galerie so lange ein (reines Einblenden, kein Zoom)
    gesamt: 2200,                  // alle Bilder zusammen ungefähr so lange (zufällige Reihenfolge)
    versatzMin: 30, versatzMax: 140,
    leisteEin: 700                 // die Leiste rechts blendet dazu ein
  },

  /* ---------- Weiches Scrollen (nur Mausrad; Trackpad und Touch bleiben nativ) – js/scroll.js ---------- */
  scrollen: {
    weich: true,                   // false = Mausrad wie im Browser (Werkzeug unten links: „Mausrad weich“)
    zeit: 110,                     // ms – Zeitkonstante: so schnell holt die Ansicht das Ziel ein (größer = weicher, träger)
    faktor: 1,                     // Weg je Rastschritt × Wert (1 = wie im Browser)
    gesteRuhe: 250                 // ms – so lange Ruhe, dann wird die nächste Eingabe neu erkannt (Mausrad oder Trackpad)
  },

  /* ---------- Chinesische Schriften (Auftrag v4) – Teilmengen von bau/schriften.py (beim „Bestätigen“/Export neu erzeugt,
     nur die Zeichen, die auf der Seite vorkommen). familie: 'sans' = Noto Sans TC · 'serif' = Noto Serif TC ·
     'taipei' = Taipei Sans TC Beta (nur Bold) · 'genyo' = 源樣明體 GenYoMin TW · 'genwan' = 源雲明體 GenWanMin TW
     (Nachtrag A); gewicht: 300 Light · 400 Regular · 500 Medium. Je Bereich getrennt
     (Werkzeug „Schrift“): menue = Menü und Pillen (auch der Projektname am Knopf), name = Projektnamen (Liste,
     Großansicht, Textseite), text = Texte auf 關於 / 聯絡 / Projektliste. Das Logo bleibt Satoshi Bold. ---------- */
  schriften: {
    menue: { familie: 'genyo', gewicht: 500 },   // 源樣明體 Medium (Menü, Projektname am Knopf)
    name:  { familie: 'genyo', gewicht: 400 },   // Projektnamen in Liste/Großansicht Regular
    text:  { familie: 'genyo', gewicht: 400 }    // Fließtext Regular
  },

  /* ---------- Navigation: Menüquadrat (Standard) oder die alte Leiste rechts – js/leiste.js ---------- */
  leiste: {
    /* Auftrag v4: Die Galerie ist das Zuhause (nur EINE Seite, alles andere liegt als Ebene darüber).
       'neu' = Knopf unten rechts führt immer mit einem Klick zurück zur Galerie: Galerie = Menü (作品 · 關於 · 聯絡),
               作品 (Projektliste) / 關於 / 聯絡 = X, Projektansicht (nur das eine Projekt) = X + Pille mit dem Namen,
               Großansicht = X (zurück ins Projekt). Regel: Galerie = Menü-Symbol, alles andere = X, einen Schritt zurück.
       'alt' = die bisherigen 4 Reiter (圖集 · 作品 · 關於 · 聯絡, 作品 = alle Projekte untereinander). Werkzeug „Navigation“. */
    nav: 'neu',
    /* Form des GANZEN Knopfs samt ausfahrender Leiste (Korrektur v4, Werkzeug „Form“): 'quadrat' (Standard) =
       Quadrat/Rechteck · 'kreis' = Kreis/Pille. Beide deckend (helle Farbe der Palette) mit Symbolen aus feinen Strichen
       (Menü = drei Striche, X; sie verwandeln sich ineinander) und der Glas-Leiste. Die Blätter-Knöpfe der Großansicht
       folgen der Form. Das alte Quadrat mit 選 (und „1 Zeichen“, Rahmen) gibt es nur noch mit Navigation alt. */
    form: 'quadrat',
    kreis: {
      symbol: 0.4,                 // Breite der Symbole = Kantenlänge/Durchmesser × Wert
      strich: 0.034,               // Strichstärke = Kantenlänge/Durchmesser × Wert (mindestens 1,5 px)
      dauer: 250,                  // ms – Verwandlung der Striche (ease-in-out)
      ring: 0.08,                  // die Leiste ragt so weit (× Kantenlänge) rings um den Knopf hinaus (rundum gleich)
      abstand: 2,                  // nur Kreis: Abstand zum Fensterrand = bisheriger Abstand (Quadrat) × Wert – er schwebt
      schatten: 0.22               // nur Kreis: Deckkraft des sehr weichen Schattens (0–1; Werkzeug „Form“, live)
    },
    /* Pille hinter dem Kreis (Vorlage: die gläserne Leiste von gauge – Werte von dort): Menü = nach oben, darin
       untereinander die Einträge; Projektansicht = nach links, darin der Projektname. 'glas' (Standard) = milchig,
       halbtransparent, der Hintergrund scheint unscharf durch, feine Kante · 'deckend' = in der Farbe des Knopfs.
       Regel: deckend = Knopf, helles Glas = wo du bist (Innen-Pille), Glas = Rest. Werkzeug „Pille“. */
    pille: {
      art: 'glas',
      unschaerfe: 18,              // px – gauge: --blur 18px (dazu saturate 1.5)
      deckkraft: 0.4,              // 0–1 – Glas in der hellen Farbe der Palette (gauge 0,52; Feinschliff 2: durchsichtiger, damit
                                   //    es auch über dunklem Grund nach Glas aussieht)
      schrift: 0.3,                // (Navigation alt, Kreis) Schriftgröße = Durchmesser × Wert …
      schriftMin: 17, schriftMax: 24,  // … in diesen Grenzen (px)
      zeile: 0.84,                 // (alt) Höhe je Eintrag
      zeichen: 0.63,               // Menüwörter SENKRECHT: Zeichengröße = Kantenlänge × Wert (Feinschliff 2: 10 % kleiner als 0,7);
                                   //    der Projektname in der Leiste hat genau diese Größe (und die Strichstärke des Menüs)
      zeichenEn: 0.34,             // Englisch (gedreht, nur Werkzeug): Schriftgröße = Kantenlänge × Wert
      luft: 0.32,                  // Abstand über und unter jedem Wort = Zeichengröße × Wert (eng); dazwischen haarfeine Linien
      dauer: 300,                  // ms – (alt) Aus-/Einfahren; Rückmeldung nach dem Antippen
      wachsen: 150,                // ms – Leiste Phase 1: wächst um die Knopfmitte rundum bis zum Rand (ease-out)
      ausfahren: 350,              // ms – Leiste Phase 2: fährt nach oben (Menü) bzw. links (Name) aus (ease-in-out);
                                   //    zu: erst Phase 2 zurück, dann Phase 1 (je × bewegung.rausAnteil)
      blitz: 150,                  // ms – angetipptes Feld leuchtet kurz auf, dann fährt die Leiste zu und die Ebene öffnet
      nameSchrift: 0.46,           // (nur noch Rückfall) Projektname: seit Feinschliff 2 = Größe der Menüzeichen; höchstens
      nameMax: 34,                 //    nameMax px (passt er nicht: kleiner bis nameMin, dann zweizeilig – nie abgeschnitten;
      nameMin: 15                  //    die Leiste passt sich an)
    },
    aktiv: {                       // Markierung des aktiven Bereichs (Werkzeug „aktiv: Rahmen / Umriss“)
      art: 'rahmen',               // 'rahmen' = alle Zeichen gefüllt, der aktive mit hohlem Rahmen · 'umriss' = aktiver nur als Umriss
      einrueckung: 6,              // px – Rahmen vom Feldrand nach innen gerückt (links/rechts; rundum gleicher Abstand zur Tinte)
      linie: 2,                    // px – Linienstärke des Rahmens
      dauer: 300                   // ms – beim Wechsel gleitet der Rahmen zum neuen Bereich (ease-in-out)
    },
    zeichenZahl: 1,                // Modus 中: 1 = ein Zeichen je Bereich (圖 · 案 · 人 · 聯, wie 選 im Quadrat) · 2 = ganze Wörter
                                   //    (圖集 · 作品 · 關於 · 聯絡). EN immer ganze Wörter. Werkzeug „Menü“.
    art: 'quadrat',                // 'quadrat' = Menüquadrat unten rechts (PC und Handy gleich, Raster über die volle Breite)
                                   // 'leiste' = alte senkrechte Leiste rechts (nur PC; am Handy immer das Quadrat). Werkzeug „Navigation“.
    /* Menüquadrat: weißes Quadrat mit 選 (im hellen Modus Anthrazit mit weißem Zeichen), sichtbar gleich weit vom rechten
       und vom unteren Fensterrand. Antippen: es wächst nach oben zu einem hohen Balken, darin 圖集 · 作品 · 關於 · 聯絡
       (zwei Zeichen übereinander, aktiver Bereich als Umriss), das Quadrat selbst wird zum X. */
    menue: {
      knopf: 52,                   // Handy: px Kantenlänge des Quadrats (Tippfläche mindestens 48)
      knopfAnteil: 0.068,          // PC: Kantenlänge = kleinere Fensterseite × Wert …
      knopfMin: 56, knopfMax: 84,  // … in diesen Grenzen (px)
      randAnteil: 0.36,            // Abstand zum rechten UND unteren sichtbaren Fensterrand = Kantenlänge × Wert …
      randMin: 16, randMax: 32,    // … in diesen Grenzen (px); unten zählt ab der Safari-Leiste bzw. dem sicheren Bereich
      randPc: 40,                  // PC (Feinschliff): Abstand fest so viele px (beide Formen; null = wie Handy aus randAnteil)
      zeichenAnteil: 0.5,          // Menü: Schriftgröße der Bereiche = Kantenlänge × Wert (zwei Zeichen übereinander) …
      zeileAnteil: 2.9,            // … Höhe je Bereich = Schriftgröße × Wert (mindestens 44 px; niedriges Fenster: kleiner, der
                                   //    Balken passt immer ins Fenster)
      enGroesse: 0.62,             // Englisch (senkrecht gedreht) im Verhältnis zur chinesischen Größe
      zeichenKnopf: 0.5,           // 選 im Quadrat = Kantenlänge × Wert
      dauer: 250,                  // ms – Aufklappen/Zuklappen (von unten nach oben), 選 ↔ X
      versatz: 30,                 // ms – die Wörter erscheinen so viel nacheinander (von unten nach oben)
      zuBlende: 100,               // ms – Zuklappen: die Wörter blenden in dieser Zeit leicht aus …
      zuRest: 0.4                  // … auf diese Deckkraft; den Rest nimmt die Kante des Balkens (sie liegen IM Balken)
    },
    // --- alte Leiste rechts (Vergleich) ---
    zeichen: 0.34,                 // PC: Schriftgröße = ein Viertel der Fensterhöhe × Wert …
    min: 30, max: 100,             // … in diesen Grenzen (px)
    enGroesse: 0.62,               // Englisch (senkrecht gedreht) im Verhältnis zur chinesischen Größe
    luecke: 3,                     // Lücke Raster → Zeichen (= Zeichen → rechter Fensterrand): mindestens Bildabstand × Wert …
    lueckeZeichen: 0.7,            // … und mindestens Schriftgröße × Wert
    strich: 0.034,                 // Umrisslinie des aktiven Worts (× Schriftgröße; nur die Außenkontur)
    fuellung: 420,                 // beim Wechsel blendet die Füllung so lange
    handyAbstand: 0.5              // Handy: Bildabstand und Rand = gewählter Abstand × Wert
  },

  /* ---------- Aufsteigen der Bilder beim Scrollen (wie bei gauge) ---------- */
  welle: {
    dauer: 500,                    // ein Bild steigt auf und blendet ein
    hub: 16,                       // px – so weit steigt es von unten auf
    gesamt: 1100,                  // die ganze Welle dauert ungefähr so lange
    versatzMin: 35,                // Versatz zwischen zwei Bildern mindestens …
    versatzMax: 90,                // … und höchstens
    warten: 1500                   // ein Bild, das noch lädt, hält die Welle höchstens so lange auf
  },

  /* ---------- 圖集 – Galerie (alle Bilder aller Projekte gemischt, endlos) ---------- */
  galerie: {
    spalten: [                     // erste passende Regel gilt (ab Fensterbreite in px → Spalten); gilt auch für 作品
      { ab: 1440, spalten: 5 },
      { ab: 1080, spalten: 4 },
      { ab: 761,  spalten: 3 }
    ],
    spaltenHandy: 3,               // Handy: 3 Spalten über die volle Breite (Werkzeug Handy-Vorschau: 2 oder 3)
    abstand: 10,                   // px – Bildabstand, Seitenrand und Abstand zwischen den Projektblöcken (Werkzeug: 10/20/30/40)
    fugenAbstand: 28,              // px – Fugen, die näher beieinander liegen, gelten als „gleiche Höhe“ (vermieden)
    vorladenBildschirme: 1.5,      // nach oben und unten so viele Bildschirmhöhen bereithalten (geladen und dekodiert)
    platzhalter: { scharf: 300 },  // Kachel lädt noch: winzige Fassung stark unscharf (data/projekte.js → pixel); ist sie da,
                                   //    blendet das Bild in dieser Zeit an Ort und Stelle scharf über (ms, ease-out)
    vorratReihenOben: 0,           // … und so viele Reihen darüber (0 = nur darunter; die Kacheln darüber kommen danach zuerst)
    vorratReihen: 2,               // Ladebildschirm wartet NUR auf die Kacheln im ersten Bildschirm + so viele Reihen darunter
                                   //    (bzw. darüber) und die Schriften – keine großen Fassungen, keine Zeit-Obergrenze; der Rest
                                   //    lädt danach im Hintergrund (erst Kacheln in Scrollrichtung, dann die großen Fassungen)
    wiederholen: 3,                // dasselbe Bild erst wieder, wenn sein voriges Vorkommen so viele Fensterhöhen entfernt ist
                                   //    (in jeder Spalte; nie zweimal im Fenster samt Vorrat; mit wenigen Bildern entsprechend weniger)
    entfernenBildschirme: 4,       // weiter entfernte Bilder aus der Seite nehmen
    grossNachladen: true           // danach unbemerkt die großen Fassungen nachladen (schärfer auf hochauflösenden Schirmen)
  },

  /* ---------- 作品 – alle Projekte als Blöcke (Reihenfolge wie im Backend) ---------- */
  werke: {
    titel: false,                  // (wie im Export) Projektnamen über den Blöcken (Werkzeug „Projektnamen in 作品“: an / aus)
    abstandOhneTitel: 3,           // ohne Projektnamen: Abstand zwischen den Blöcken = Bildabstand × Wert …
    blockabstandHandy: 15,       // … Handy und PC getrennt, gleiche Einheit (× Bildabstand; Werkzeug „Blockabstand
    blockabstandPc: 20,            //    Handy / PC“); null = abstandOhneTitel
    vorladenUm: 6,                 // nach dem Ladebildschirm: Kacheln von 作品 vorladen – zuerst je so viele Nachbarn jedes
                                   //    sichtbaren Bildes im 圖集 (Sprungziele per Bildklick), dann alle Projekte von oben
    /* Übergang Galerie ↔ Projekt (Korrektur v4, Werkzeug „Übergang“): 'einblenden' (Standard) = alle anderen Bilder
       blenden aus, DANACH gleitet NUR das angeklickte an seinen Platz (nie über andere Bilder), dann blenden die übrigen
       nacheinander ein (zurück umgekehrt) · 'umsortieren' = bisher (alle sichtbaren Bilder gleiten an ihren Platz). */
    uebergang: 'einblenden',
    einDauer: 450,                 // ms – Einblenden: jedes übrige Projektbild blendet so lange ein (zurück: × rausAnteil aus) …
    einVersatz: 70,                // ms – … so weit versetzt nacheinander (zurück: halb so weit)
    einAus: 200,                   // ms – Einblenden hin: zuerst blenden ALLE anderen Galeriebilder so lange aus (ease-in),
                                   //    erst dann gleitet das angeklickte allein (flug) über leere Fläche an seinen Platz
    einZurueck: 400,               // ms – zurück: das Bild gleitet allein so lange (passend zur Strecke) an seinen Galerieplatz,
                                   //    ERST DANACH blendet die Galerie drumherum ein (einblenden)
    flug: 900,                     // 圖集 → 作品: die Bilder gleiten an ihren Platz im Block
    ausblenden: 520,               // die übrigen Bilder der Galerie blenden aus
    aufsteigenNach: 380,           // danach steigen die restlichen Bilder auf
    zurueckFlug: 760,              // 作品 → 圖集: die Bilder gleiten an ihren alten Platz
    einblenden: 560,               // … und die Galerie blendet wieder ein
    scrollen: 650,                 // innerhalb von 作品 zum Anfang / zu einem Projekt gleiten
    einrasten: {                   // Einrasten auf Projektanfänge (eingebaut ins weiche Scrollen, js/scroll.js)
      an: true,
      bereich: 0.5,                // nach unten: ein Projekttitel in der oberen Bildschirmhälfte (Anteil der Fensterhöhe) …
      darueber: 0.1,               // … oder höchstens so weit schon über den oberen Rand hinaus
      zurueck: 0.22,               // nach oben: knapp über einen Titel hinaus (er steht höchstens so weit unter dem Rand)
      ruhe: 150,                   // ms Ruhe, dann wird geprüft
      dauer: 900                   // ms – weiche Bewegung mit Schwung (kurze Wege etwas schneller, lange etwas länger)
    }
  },

  /* ---------- Textkachel (letzte Kachel eines Projekts, nur wenn ein Text in der eingestellten Sprache da ist) ---------- */
  textKachel: {
    seitenverhaeltnis: 0.8         // Breite : Höhe (0.8 = 4 : 5, hochkant wie eine Bildkachel)
  },

  /* ---------- Großansicht ---------- */
  bild: {
    auf: 460,                      // das Bild wächst aus seinem Platz
    zu: 400,                       // … und schrumpft zurück
    wechsel: 350,                  // Blättern (Pfeile/Tasten): altes Bild raus, neues gleichzeitig herein (ms, ease-in-out);
                                   //    nach einer Geste läuft der Rest des Wegs mit Schwung weiter (ease-out)
    luecke: 40,                    // px – Abstand zwischen zwei Bildern im Streifen (beim Wischen sichtbar)
    schwelle: 0.2,                 // Wischen: ab diesem Anteil der Fensterbreite (oder schnell) zum nächsten Bild
    runterSchwelle: 0.2,           // Handy: nach unten wischen schließt ab diesem Anteil der Fensterhöhe (oder schnell)
    ladeVerzoegerung: 150,         // ms – erst wenn das große Bild länger lädt: weiche Vorschau + Ladequadrat
    ladeQuadrat: 1,                // Größe des Ladequadrats × Kantenlänge des Menüknopfs
    unschaerfe: 18,                // px – Milchglas der kleinen Fassung, solange das große Bild lädt
    scharf: 300,                   // ms – geladen: von unscharf zu scharf überblenden (an Ort und Stelle)
    zoomMax: 4,                    // Handy: so weit lässt sich ein Bild mit zwei Fingern vergrößern
    zoomDoppel: 2.5                // Doppeltippen vergrößert so weit (nochmal: zurück)
  },

  /* ---------- 關於 / 聯絡 ---------- */
  seiten: {
    ueberblendung: 380,            // blenden neben der Leiste ein und aus
    ueber: {                       // 關於 – Satz des Texts (Korrektur v4; Werkzeug „關於“, live): Blocksatz, keine Trennung
      zeile: 1.9,                  //    innerhalb von Wörtern, kein einzelnes Zeichen in der letzten Zeile. Zeilenabstand …
      zeichen: 0.04,               //    … Zeichenabstand (em) …
      einleitung: 1.12             //    … erster Absatz (Einleitung) so viel größer
    }
  },

  /* ---------- Farbpalette – gilt ÜBERALL (Seite, Ladebildschirm, Menüknopf, Menübalken, alle Schriften, Projekttitel,
     關於, 聯絡): immer nur zwei Farben. Dunkel: Grund = dunkle Farbe, alles andere hell; hell umgekehrt.
     Werkzeug „Palette“ unten links (Umschalten und beide Farben live). ---------- */
  palette: {
    standard: 'bisher',            // 'fontshare' | 'bisher' (Standard wie im Export)
    fontshare: { dunkel: '#111110', hell: '#ffffdf' },   // aus dem Referenz-Screenshot (_Import/Referenz/) ausgelesen
    bisher: { dunkel: null, hell: '#ffffff' }            // dunkel: null = der gewählte Anthrazit-Ton (dunkel.toene)
  },

  /* ---------- Dunkler Hintergrund ---------- */
  dunkel: {
    start: true,                   // true = die Seite beginnt dunkel (Standard seit Nachtrag 3: Ton 1 Graphit)
    toene: [                       // Anthrazit-Töne (Hintergrund). Platzhalter usw. werden daraus abgeleitet.
      { name: 'Graphit',   grund: '#2b2a28' },   // 1 – warm, nah am hellen Ton der Seite
      { name: 'Anthrazit', grund: '#2e3032' },   // 2 – neutral, ganz leicht kühl
      { name: 'Schiefer',  grund: '#36393c' },   // 3 – heller, kühler (Richtung RAL 7016)
      { name: 'Tief',      grund: '#111111' }    // 4 – fast schwarz (wie herzogdemeuron.com)
    ],
    standard: 0,                   // dieser Ton gilt, solange keiner gewählt wurde (0 = erster)
    wechsel: 450                   // hell ↔ dunkel blendet so lange
  },

  handy: { breite: 760 }           // bis zu dieser Fensterbreite gilt die Handy-Fassung
};
