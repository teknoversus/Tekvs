// ============================================================
// TeknoVersus, "Popüler Karşılaştırmalar" vitrin sayfası.
//
// Anasayfadaki hero'ya eklenen "Anlık Karşılaştırma" kartı ("iPhone vs
// Galaxy" tarzı) çok olumlu bulundu ama anasayfayı görsel olarak
// yoğunlaştırdığı için oradan kaldırıldı. Bunun yerine, AYNI kompakt
// kart tasarımıyla, her kategorinin en çok bakılan karşılaştırmalarını
// gösteren ayrı bir vitrin sayfası kuruldu.
//
// 29 Aralık 2026: seçim lib/populer-ciftler.js'ten gelir (yalnız açık sayfalar, ziyaretçi ilgisine göre).
// ============================================================
const puan = require('./puan');
const fs = require('fs');
const path = require('path');

const { editorialForPair } = require('./editorial');
const { CSS, foto, tl, fiyat, CAT_SLUG, esc } = require('./populer-tasarim');
const GA_BLOCK = `<script src="/consent.js"></script>
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3653440823878417" crossorigin="anonymous"></script>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-Q14VG0SB56"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag("js", new Date());
  gtag("config", "G-Q14VG0SB56");
</script>`;

const yan = p => { const d = puan.detay(p); return `<span><span class="pp-g">${foto(p)}</span><b>${esc(p.name)}</b><strong>${tl(fiyat(p))}</strong>${d.perf != null ? `<small>Teknik performans ${d.perf}</small>` : ''}${d.value != null ? `<small>Fiyat/performans ${d.value}</small>` : ''}</span>`; };
const kart = c => `
      <a class="pp-c" href="${c.url}" onclick="if(window.gtag) gtag('event','populer_kars_click',{event_category:'engagement',event_label:'${esc(c.a.id)}_vs_${esc(c.b.id)}'});">
        <span class="pp-d">${yan(c.a)}<i>ile</i>${yan(c.b)}</span>
        ${c.ed && c.ed.sonuc ? `<p class="pp-s"><em>Kararımız:</em> ${esc(c.ed.sonuc)}</p>` : ''}
      </a>`;

function generatePopulerKarsilastirmalar({ products, computeScores, rootDir, productPhotoFor }){
  const catalog = products.filter(p => !p.upcoming);
  const scores = computeScores(catalog);

  // Kategori başına en çok 4 karşılaştırma. Aynı ürün bir kategoride iki kez görünmez,
  // yer kalırsa (aday azsa) bu kural gevşer. Fiyatı olmayan ürün gösterilmez.
  const populer = require('./populer-ciftler').populerCiftler({ products, rootDir })
    .filter(c => scores[c.a.id] != null && scores[c.b.id] != null && fiyat(c.a) && fiyat(c.b));
  let tumCiftler = [];
  const bolumler = Object.keys(CAT_SLUG).map(cat => {
    const aday = populer.filter(c => c.cat === cat), sec = [], gorulen = new Set();
    aday.forEach(c => { if(sec.length < 4 && !gorulen.has(c.a.id) && !gorulen.has(c.b.id)){ sec.push(c); gorulen.add(c.a.id); gorulen.add(c.b.id); } });
    aday.forEach(c => { if(sec.length < 4 && !sec.includes(c)) sec.push(c); });
    sec.forEach(c => { c.ed = editorialForPair(c.a.id, c.b.id); });
    tumCiftler = tumCiftler.concat(sec);
    return { cat, sec };
  }).filter(b => b.sec.length);

  if(!tumCiftler.length){
    console.log('Popüler Karşılaştırmalar: hiç uygun çift bulunamadı, sayfa üretilmedi.');
    return;
  }

  const faqSchema = {
    "@context":"https://schema.org", "@type":"FAQPage",
    "mainEntity": [
      { "@type":"Question", "name":"Bu liste nasıl seçiliyor?",
        "acceptedAnswer": { "@type":"Answer", "text":"Yalnızca elle değerlendirme yazdığımız karşılaştırmalar aday olur. Sırayı Google aramalarındaki tıklama, ürünlerin sitemizdeki görüntülenme sayısı ve Türkiye'de en çok aranan ürünler listemizdeki yeri belirler. Ücretli yerleştirme yoktur." } },
      { "@type":"Question", "name":"Puanlar ne anlama geliyor?",
        "acceptedAnswer": { "@type":"Answer", "text":"Teknik performans yalnızca özelliklerden hesaplanır. Fiyat/performans, ürünün aynı fiyattaki rakiplerine göre ne kadar değer verdiğini gösterir. Kamera kalitesi ve yazılım desteği gibi ölçülemeyen konular puana girmez." } }
    ]
  };

  const itemListSchema = {
    "@context":"https://schema.org", "@type":"ItemList",
    "name":"Popüler Karşılaştırmalar",
    "numberOfItems": tumCiftler.length,
    "itemListElement": tumCiftler.map((c,i) => ({
      "@type":"ListItem", "position": i+1,
      "url": `https://teknoversus.com.tr/${c.url}`
    }))
  };

  const html = `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Popüler Karşılaştırmalar: Hangisi Alınmalı? | TeknoVersus</title>
<meta name="description" content="Telefon, televizyon, dizüstü, tablet, kulaklık, saat ve kamerada ziyaretçilerin en çok baktığı karşılaştırmalar, fiyat ve puanlarıyla yan yana." />
<link rel="canonical" href="https://teknoversus.com.tr/populer-karsilastirmalar.html" />
<link rel="stylesheet" href="styles.css" />
<link rel="icon" href="/favicon.ico" sizes="any" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
<link rel="manifest" href="/manifest.json" />
<meta name="theme-color" content="#2B6CB0" />
<script type="application/ld+json">
${JSON.stringify(faqSchema, null, 2)}
</script>
<script type="application/ld+json">
${JSON.stringify(itemListSchema, null, 2)}
</script>
${CSS}
${GA_BLOCK}
</head>
<body>

<header class="site">
  <div class="wrap nav">
    <div class="brand"><a href="index.html"><picture><source srcset="assets/logo-header.webp" type="image/webp"/><img src="assets/logo-header.png" class="brand-logo" alt="TeknoVersus logo" width="144" height="60" decoding="async"/></picture><span class="brand-text"><span class="tekno">TEKNO</span><span class="versus">VERSUS</span></span></a></div>
    <nav class="nav-links" id="navLinks">
      <a href="index.html">Anasayfa</a>
      <a href="haberler.html">Haberler</a>
      <a href="yakinda-cikacak.html">Yakında Çıkacak</a>
      <a href="karsilastirmalar.html">Tüm Karşılaştırmalar</a>
      <a href="index.html#kategoriler">Katalog</a>
    </nav>
    <button class="burger" id="burgerBtn">☰</button>
  </div>
</header>

<main class="pp">
  <div class="breadcrumb"><a href="index.html">Anasayfa</a> / Popüler karşılaştırmalar</div>
  <h1>Popüler karşılaştırmalar</h1>
  <p class="pp-lead">En çok merak edilen <b>${tumCiftler.length} karşılaştırma</b>. Her birinin altında elle yazdığımız kısa karar duruyor, ayrıntı ve özellik tablosu için karta dokunun.</p>
  <nav class="pp-atla" aria-label="Kategoriler">${bolumler.map(b => `<a href="#${CAT_SLUG[b.cat]}">${esc(b.cat)}</a>`).join('')}</nav>
${bolumler.map(b => `
  <section class="pp-b" id="${CAT_SLUG[b.cat]}" aria-labelledby="${CAT_SLUG[b.cat]}-b">
    <h2 id="${CAT_SLUG[b.cat]}-b">${esc(b.cat)}</h2>
    <div class="pp-cg">${b.sec.map(kart).join('')}
    </div>
  </section>`).join('\n')}

  <section class="pp-b" aria-labelledby="sss-b">
    <h2 id="sss-b">Sık sorulanlar</h2>
    ${faqSchema.mainEntity.map(q => `<details><summary>${esc(q.name)}</summary><p>${esc(q.acceptedAnswer.text)}</p></details>`).join('\n    ')}
    <div class="pp-son"><a class="pp-tum" href="turkiye-populer.html">Türkiye'de en çok aranan ürünler</a><a class="pp-tum" href="karsilastirmalar.html">Tüm karşılaştırmalar</a><a class="pp-tum" href="puanlama-yontemi.html">Puanlar nasıl hesaplanıyor?</a></div>
  </section>
</main>

<footer>
  <div class="wrap" style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-bottom:16px;">
    <a class="chip-filter" href="telefon.html">Telefon</a>
    <a class="chip-filter" href="dizustu.html">Dizüstü</a>
    <a class="chip-filter" href="kulaklik.html">Kulaklık</a>
    <a class="chip-filter" href="kamera.html">Kamera</a>
    <a class="chip-filter" href="akilli-saat.html">Akıllı Saat</a>
    <a class="chip-filter" href="tablet.html">Tablet</a>
    <a class="chip-filter" href="televizyon.html">Televizyon</a>
  </div>
  <div class="wrap" style="text-align:center;margin-bottom:10px;font-size:12.5px;">
    <a href="hakkimizda.html" style="color:inherit;">Hakkımızda</a> · <a href="iletisim.html" style="color:inherit;">İletişim</a> · <a href="gizlilik-politikasi.html" style="color:inherit;">Gizlilik Politikası</a> · <a href="kullanim-kosullari.html" style="color:inherit;">Kullanım Koşulları</a> · <a href="cerez-politikasi.html" style="color:inherit;">Çerez Politikası</a>
  </div>
  TeknoVersus, gerçek ürünlerle çalışan karşılaştırma kataloğu.
</footer>
<script>document.getElementById('burgerBtn').addEventListener('click', ()=> document.getElementById('navLinks').classList.toggle('open'));</script>
</body>
</html>
`;

  fs.writeFileSync(path.join(rootDir, 'populer-karsilastirmalar.html'), html);
  console.log(`Popüler Karşılaştırmalar sayfası üretildi: ${tumCiftler.length} çift.`);

  // Sitemap'e ekle
  const sitemapPath = path.join(rootDir, 'sitemap.xml');
  if(fs.existsSync(sitemapPath)){
    let xml = fs.readFileSync(sitemapPath, 'utf8');
    xml = xml.replace(/\s*<url>\s*<loc>[^<]*populer-karsilastirmalar\.html<\/loc>[\s\S]*?<\/url>/g, '');
    const today = new Date().toISOString().slice(0,10);
    const entry = `  <url>
    <loc>https://teknoversus.com.tr/populer-karsilastirmalar.html</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>`;
    xml = xml.replace('</urlset>', `${entry}\n</urlset>`);
    fs.writeFileSync(sitemapPath, xml);
  }
}

module.exports = { generatePopulerKarsilastirmalar };
