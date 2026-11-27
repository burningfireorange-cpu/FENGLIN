/* =====================================================================
   ALLE TEXTE der Website – zentral an einer Stelle.
   zh = Chinesisch (traditionell, Taiwan), en = Englisch.
   Platzhaltertexte sind mit （示意）/ (placeholder) markiert.
   Nie gemischt: im Modus 中 steht alles chinesisch, im Modus EN alles englisch – einzige Ausnahme ist der Studioname.
   Nach einer Änderung hier: im Backend „Bestätigen“ drücken (oder python bau\schriften.py) –
   dann kommen neue chinesische Zeichen auch in die Schrift-Datei.
   ===================================================================== */
window.ARCH_TEXTE = {
  /* Menü (Menübalken, alte Leiste): nur das Wort der eingestellten Sprache (nie gemischt). zhKurz = EIN Zeichen je Bereich
     (Werkzeug „Menü: 1 Zeichen / 2 Zeichen“, Standard 1) – sitzt wie 選 im Quadrat. Vorleseprogramme bekommen immer das
     ganze Wort (zh). */
  kopf: {
    galerie: { zh: '圖集', zhKurz: '圖', en: 'Gallery' },
    werke:   { zh: '作品', zhKurz: '案', en: 'Projects' },
    ueber:   { zh: '關於', zhKurz: '人', en: 'About' },
    kontakt: { zh: '聯絡', zhKurz: '聯', en: 'Contact' }
  },
  zh: {
    studio: 'unprofessional.studio',
    seitenTitel: 'unprofessional.studio · 建築與室內設計',
    untertitel: '建築與室內設計',
    navigation: '主選單',
    menue: '選',                   // Handy: Menüknopf unten rechts
    menueAuf: '開啟選單',
    schliessen: '關閉',
    vorher: '上一頁',
    weiter: '下一頁',
    bild: '圖片',
    textSeite: '專案說明',
    leer: '目前尚無作品',
    eckdaten: { ort: '地點', flaeche: '面積', jahr: '年份', art: '類型' },
    ping: '坪',
    ueberSeite: {
      titel: '關於',
      fotoAlt: '工作室照片',
      absaetze: [
        '（示意）我們是一間位於台灣的建築與室內設計工作室，專注於住宅、商業空間與老屋改造。我們相信好的空間來自光線、材料與生活習慣的細心觀察——每一個案子，都從傾聽開始。'
      ],
      team: [
        { name: '（示意）王小明', rolle: '主持建築師' },
        { name: '（示意）林小華', rolle: '室內設計師' }
      ]
    },
    kontaktSeite: {
      titel: '聯絡',
      telefon: '電話', line: 'LINE', email: '電子郵件',
      adresse: '（示意）台北市大安區○○路○號'
    }
  },
  en: {
    studio: 'unprofessional.studio',
    seitenTitel: 'unprofessional.studio · Architecture & Interior Design',
    untertitel: 'Architecture & Interior Design',
    navigation: 'Main menu',
    menue: 'Menu',
    menueAuf: 'Open menu',
    schliessen: 'Close',
    vorher: 'Previous',
    weiter: 'Next',
    bild: 'Image',
    textSeite: 'About the project',
    leer: 'No projects yet',
    eckdaten: { ort: 'Location', flaeche: 'Area', jahr: 'Year', art: 'Type' },
    ping: 'ping',
    ueberSeite: {
      titel: 'About',
      fotoAlt: 'The studio',
      absaetze: [
        '(placeholder) We are an architecture and interior design studio based in Taiwan, working on homes, commercial spaces and the renovation of old houses. Good spaces come from careful attention to light, materials and the way people live – every project starts with listening.'
      ],
      team: [
        { name: '(placeholder) Wang Hsiao-ming', rolle: 'Principal Architect' },
        { name: '(placeholder) Lin Hsiao-hua', rolle: 'Interior Designer' }
      ]
    },
    kontaktSeite: {
      titel: 'Contact',
      telefon: 'Phone', line: 'LINE', email: 'Email',
      adresse: '(placeholder) Da’an District, Taipei'
    }
  },

  /* 聯絡: Telefon, LINE und E-Mail – groß wie ein Schild, jede Zeile direkt anklickbar (anrufen, LINE öffnen, Mail schreiben).
     anzeige = was dasteht (je Sprache), link = was beim Klick passiert. Platzhalter: bitte echte Angaben eintragen. */
  kontakt: {
    telefon: { zh: '02-0000-0000', en: '+886 2 0000 0000', link: 'tel:+886200000000' },
    line:    { zh: 'LINE @studio', en: 'LINE @studio', link: 'https://line.me/R/ti/p/@studio' },
    email:   { zh: 'hello@example.com', en: 'hello@example.com', link: 'mailto:hello@example.com' }
  }
};
