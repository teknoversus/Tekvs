// ============================================================
// TeknoVersus, "Türkiye'de En Çok Aranan Ürünler" sayfası (27 Kasım 2026).
//
// Veri: lib/turkiye-populer.json. Kaynak, Epey'in kategori sayfalarındaki "Popülerlik"
// sıralamasıdır (29 Aralık 2026'ya kadar Akakçe idi). Liste aylık elle güncellenir.
//
// Her kategoride: elle yazılmış kısa not, sıralı ürün listesi ve elle değerlendirmesi olan
// karşılaştırmalar. Katalogda bulunamayan ürün/çift atlanır. Görünüm: lib/populer-tasarim.js
// ============================================================
const puan = require('./puan');
const fs = require('fs');
const path = require('path');
const { comparisonFileName } = require('./generate-comparisons');
const { editorialForPair } = require('./editorial');
const { CSS, foto, tl, fiyat, CAT_SLUG, esc } = require('./populer-tasarim');
const bulucu = products => { const m = {}; products.forEach(p => { m[p.name] = p; }); products.forEach(p => { m[p.id] = p; }); return m; };


function readList(){
  try{ return JSON.parse(fs.readFileSync(path.join(__dirname, 'turkiye-populer.json'), 'utf8')); }
  catch(e){ console.warn('UYARI: turkiye-populer.json okunamadı:', e.message); return null; }
}

// Anasayfa kartı için: sıralı, karşılaştırma sayfası olan, verisi tam çiftler (kategori başına liste).
function turkiyePopulerCiftler({ products, rootDir }){
  const tp = readList();
  if(!tp) return [];
  const byName = bulucu(products);
  const out = [];
  (tp.kategoriler || []).forEach(k => {
    (k.ciftler || []).forEach(([n1, n2]) => {
      const a = byName[n1], b = byName[n2];
      if(!a || !b || a.upcoming || b.upcoming) return;
      const url = `karsilastir/${comparisonFileName(a, b)}`;
      if(!fs.existsSync(path.join(rootDir, url))) return;
      out.push({ cat: k.cat, a, b, url });
    });
  });
  return out;
}

function generateTurkiyePopuler({ products, computeScores, productSlug, rootDir, productPhotoFor }){
  const tp = readList();
  if(!tp || !(tp.kategoriler || []).length) return;
  const catalog = products.filter(p => !p.upcoming);
  const byName = bulucu(catalog);
  const satir = (p, i) => {
    const d = puan.detay(p), f = fiyat(p);
    const ek = [d.perf != null ? `Teknik performans ${d.perf}` : '', d.value != null ? `Fiyat/performans ${d.value}` : ''].filter(Boolean).join(', ');
    return `
        <li><a href="urun/${productSlug(p)}.html"><span class="s">${i + 1}</span><span class="pp-g">${foto(p)}</span><span><b>${esc(p.name)}</b>${ek ? `<small>${ek}</small>` : ''}</span><strong>${f ? tl(f) : 'Fiyat yok'}</strong></a></li>`;
  };
  const sections = [], itemList = [];
  let toplamUrun = 0, toplamCift = 0;
  tp.kategoriler.forEach(k => {
    const urunler = (k.urunler || []).map(n => byName[n]).filter(Boolean);
    const ciftler = (k.ciftler || []).map(([n1, n2]) => {
      const a = byName[n1], b = byName[n2];
      if(!a || !b) return null;
      const url = `karsilastir/${comparisonFileName(a, b)}`;
      return fs.existsSync(path.join(rootDir, url)) ? { a, b, url, ed: editorialForPair(a.id, b.id) } : null;
    }).filter(Boolean);
    if(!urunler.length) return;
    toplamUrun += urunler.length; toplamCift += ciftler.length;
    urunler.forEach(p => itemList.push(`https://teknoversus.com.tr/urun/${productSlug(p)}.html`));
    const slug = CAT_SLUG[k.cat];
    sections.push(`
  <section class="pp-b" id="${slug}" aria-labelledby="${slug}-b">
    <h2 id="${slug}-b">${esc(k.cat)}</h2>
    ${k.not ? `<p class="pp-not">${esc(k.not)}</p>` : ''}
    <div class="pp-iki">
      <div>
        <ol class="pp-l">${urunler.map(satir).join('')}
        </ol>
        <a class="pp-tum" href="${slug}.html">${esc(k.cat)} kategorisinin tamamı</a>
      </div>${ciftler.length ? `
      <div class="pp-k">
        <h3>Karar veremeyenler için</h3>${ciftler.map(c => `
        <a href="${c.url}"><b>${esc(c.a.name)} ile ${esc(c.b.name)}</b>${c.ed && c.ed.sonuc ? `<span>${esc(c.ed.sonuc)}</span>` : ''}</a>`).join('')}
      </div>` : ''}
    </div>
  </section>`);
  });
  if(!sections.length) return;

  const faq = {
    "@context":"https://schema.org","@type":"FAQPage",
    "mainEntity":[
      { "@type":"Question","name":"Bu liste nasıl hazırlanıyor?",
        "acceptedAnswer":{ "@type":"Answer","text":"Sıra, Türkiye'nin fiyat karşılaştırma sitelerinden Epey'in kategori sayfalarındaki popülerlik sıralamasından alınır. Renk ve hafıza seçenekleri tek model sayılır, kataloğumuzda olmayan modeller atlanır. Resmî bir arama hacmi verisi değildir. Liste ayda bir güncellenir, son güncelleme "+tp.tarih+"." } },
      { "@type":"Question","name":"Listedeki ürünlerin fiyatları güncel mi?",
        "acceptedAnswer":{ "@type":"Answer","text":"Fiyatlar kataloğumuzdaki son doğrulanmış fiyatlardır ve kampanya dönemlerinde değişebilir. Satın almadan önce mağazadaki güncel fiyatı kontrol edin." } }
    ]
  };
  const itemListSchema = {
    "@context":"https://schema.org","@type":"ItemList",
    "name":"Türkiye'de En Çok İlgi Gören Teknoloji Ürünleri",
    "numberOfItems": itemList.length,
    "itemListElement": itemList.map((u, i) => ({ "@type":"ListItem","position":i+1,"url":u }))
  };

  const html = `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Türkiye'de En Çok Aranan Ürünler ve Karşılaştırmalar | TeknoVersus</title>
<meta name="description" content="Türkiye'de en çok bakılan telefon, televizyon, saat, kulaklık, tablet, laptop ve kameralar, fiyatları ve karşılaştırmalarıyla. ${esc(tp.tarih)} listesi." />
<link rel="canonical" href="https://teknoversus.com.tr/turkiye-populer.html" />
<link rel="stylesheet" href="styles.css" />
<link rel="icon" href="/favicon.ico" sizes="any" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
<link rel="manifest" href="/manifest.json" />
<meta name="theme-color" content="#2B6CB0" />
<script type="application/ld+json">
${JSON.stringify(faq, null, 2)}
</script>
<script type="application/ld+json">
${JSON.stringify(itemListSchema, null, 2)}
</script>
${CSS}
<script src="/consent.js"></script>
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3653440823878417" crossorigin="anonymous"></script>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-Q14VG0SB56"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag("js", new Date());
  gtag("config", "G-Q14VG0SB56");
</script>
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
  <div class="breadcrumb"><a href="index.html">Anasayfa</a> / Türkiye'de en çok arananlar</div>
  <h1>Türkiye'de en çok aranan ürünler</h1>
  <p class="pp-lead">${sections.length} kategoride en çok bakılan <b>${toplamUrun} model</b>, fiyatları ve puanlarıyla. Yanlarında elle yazdığımız <b>${toplamCift} karşılaştırma</b> var. Sıra, Epey'in popülerlik listesinden geliyor. Son güncelleme: <b>${esc(tp.tarih)}</b>.</p>
  <nav class="pp-atla" aria-label="Kategoriler">${tp.kategoriler.filter(k => sections.some(x => x.includes(`id="${CAT_SLUG[k.cat]}"`))).map(k => `<a href="#${CAT_SLUG[k.cat]}">${esc(k.cat)}</a>`).join('')}</nav>
${sections.join('\n')}

  <section class="pp-b" aria-labelledby="sss-b">
    <h2 id="sss-b">Sık sorulanlar</h2>
    ${faq.mainEntity.map(q => `<details><summary>${esc(q.name)}</summary><p>${esc(q.acceptedAnswer.text)}</p></details>`).join('\n    ')}
    <div class="pp-son"><a class="pp-tum" href="populer-karsilastirmalar.html">Popüler karşılaştırmalar</a><a class="pp-tum" href="karsilastirmalar.html">Tüm karşılaştırmalar</a><a class="pp-tum" href="puanlama-yontemi.html">Puanlar nasıl hesaplanıyor?</a></div>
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
    <a href="hakkimizda.html" style="color:inherit;">Hakkımızda</a> · <a href="iletisim.html" style="color:inherit;">İletişim</a> · <a href="gizlilik-politikasi.html" style="color:inherit;">Gizlilik Politikası</a> · <a href="cerez-politikasi.html" style="color:inherit;">Çerez Politikası</a>
  </div>
  TeknoVersus, gerçek ürünlerle çalışan karşılaştırma kataloğu.
</footer>
<script>document.getElementById('burgerBtn').addEventListener('click', ()=> document.getElementById('navLinks').classList.toggle('open'));</script>
</body>
</html>
`;

  fs.writeFileSync(path.join(rootDir, 'turkiye-populer.html'), html);
  console.log(`Türkiye'de en çok aranan sayfası üretildi: ${toplamUrun} ürün, ${toplamCift} çift.`);

  const sitemapPath = path.join(rootDir, 'sitemap.xml');
  if(fs.existsSync(sitemapPath)){
    let xml = fs.readFileSync(sitemapPath, 'utf8');
    xml = xml.replace(/\s*<url>\s*<loc>[^<]*turkiye-populer\.html<\/loc>[\s\S]*?<\/url>/g, '');
    const today = new Date().toISOString().slice(0,10);
    const entry = `  <url>
    <loc>https://teknoversus.com.tr/turkiye-populer.html</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`;
    xml = xml.replace('</urlset>', `${entry}\n</urlset>`);
    fs.writeFileSync(sitemapPath, xml);
  }
}

module.exports = { generateTurkiyePopuler, turkiyePopulerCiftler };
