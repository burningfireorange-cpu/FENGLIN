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
    listeKopf: '作品年表',          // Kopf der Projektliste 作品 (Nachtrag C)
    schliessen: '關閉',
    zurueckGalerie: '返回圖集',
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
        'unprofessional.studio 是一間建築與室內設計事務所，2016 年成立於柏林，2020 年於台灣設立。',
        '我們的工作涵蓋各種尺度——從家具、室內到建築。我們不套用固定風格，而是從每個場所與使用者的生活出發，讓每個作品都獨一無二。',
        '從整體概念、空間規劃到門把，我們把每個細節都視為整體的一部分，並從設計、施工圖一路陪伴到現場監造。',
        '結合歐洲的嚴謹規劃與在地工藝，我們重視真實的材料、精準的施工與與職人之間的合作，追求能長久使用的品質。'
      ],
      team: { bez: '創始合夥人', namen: ['林俊旭', 'Martin Binder'] },
      kontaktLink: '聯絡我們'
    },
    kontaktSeite: {
      titel: '聯絡',
      telefon: '電話', line: 'LINE', email: '電子郵件', taiwan: '台灣', deutschland: '德國',
      fuss: 'unprofessional.studio 為風林有限公司旗下品牌'
    }
  },
  en: {
    studio: 'unprofessional.studio',
    seitenTitel: 'unprofessional.studio · Architecture & Interior Design',
    untertitel: 'Architecture & Interior Design',
    navigation: 'Main menu',
    menue: 'Menu',
    menueAuf: 'Open menu',
    listeKopf: 'Works by year',
    schliessen: 'Close',
    zurueckGalerie: 'Back to the gallery',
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
        'unprofessional.studio is an architecture and interior design practice, founded in Berlin in 2016 and established in Taiwan in 2020.',
        'Our work spans every scale – from furniture and interiors to buildings. Rather than applying a fixed style, we start from each place and the lives of the people who use it, so that every project is one of a kind.',
        'From the overall concept and the spatial planning down to the door handle, we treat every detail as part of the whole, and we stay with each project from design and construction drawings through to site supervision.',
        'Combining careful European planning with local craftsmanship, we value honest materials, precise construction and close collaboration with craftspeople – for quality that lasts.'
      ],
      team: { bez: 'Founding partners', namen: ['Lin Chun-Hsu', 'Martin Binder'] },
      kontaktLink: 'Contact us'
    },
    kontaktSeite: {
      titel: 'Contact',
      telefon: 'Phone', line: 'LINE', email: 'Email', taiwan: 'Taiwan', deutschland: 'Germany',
      fuss: 'unprofessional.studio is a brand of Feng Lin Co., Ltd.'
    }
  },

  /* 聯絡 (Auftrag v4): wie eine Visitenkarte – links klein die Bezeichnung (kontaktSeite), rechts der Wert; jede Zeile mit
     Link (anrufen, LINE öffnen, Mail schreiben, Karte öffnen). zh/en = was dasteht, link = was beim Klick passiert. */
  kontakt: {
    telefon:     { zh: '+886 988 194 055', en: '+886 988 194 055', link: 'tel:+886988194055' },
    line:        { zh: 'shiu810223', en: 'shiu810223', link: 'https://line.me/ti/p/~shiu810223' },
    email:       { zh: 'mb@unprofessional.studio', en: 'mb@unprofessional.studio', link: 'mailto:mb@unprofessional.studio' },
    taiwan:      { zh: '臺北市中山區松江路122號11樓', en: '11F, No. 122, Songjiang Rd., Zhongshan Dist., Taipei City',
                   link: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('臺北市中山區松江路122號11樓') },
    deutschland: { zh: '德國柏林 10559 Stendaler Str. 1', en: 'Stendaler Str. 1, 10559 Berlin, Germany',
                   link: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Stendaler Str. 1, 10559 Berlin') }
  }
};
