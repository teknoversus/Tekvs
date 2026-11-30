// ============================================================
// TeknoVersus — Fiyat/Performans İndeksi (Linkable Asset)
// generate-fiyat-performans-indeksi.js
//
// AMAÇ: Bu sayfa, dışarıdan (teknoloji siteleri, forumlar, gazeteciler)
// atıfta bulunulmak (backlink almak) için özel olarak tasarlanmış bir
// "linkable asset" — kataloğumuzdaki GERÇEK, hesaplanmış fiyat/performans
// skorlarına dayanan, kategori bazlı bir "En İyi 10" sıralaması sunar.
// Var olan generate-*.js dosyalarıyla aynı desen: dışarıdan products ve
// computeScores alır, hiçbir veri uydurmaz — sadece mevcut skorları
// yeniden düzenler ve sunar.
// ============================================================

const fs = require('fs');
const path = require('path');

function pfGetPrice(p){
  const raw = p.specs && p.specs['Fiyat (₺)'];
  if(raw == null) return null;
  const n = parseFloat(String(raw).replace(/[^\d.]/g, ''));
  return Number.isFinite(n) ? n : null;
}

function esc(s){
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function generateFiyatPerformansIndeksi({ products, computeScores, productSlug, rootDir }){
  const catalog = (products || []).filter(p => !p.upcoming);
  const scores = computeScores(catalog);
  const categories = [...new Set(catalog.map(p => p.cat))];
  // Kaynak doğrulaması olmayan tekrar eden "xxx999" fiyatlar tahmini sayılır (bkz. generate-site.js).
  const priceCount = {};
  catalog.forEach(q => { const n = pfGetPrice(q); if(n != null) priceCount[n] = (priceCount[n] || 0) + 1; });
  const isEst = (q) => { const n = pfGetPrice(q); return n != null && /999$/.test(String(Math.round(n))) && priceCount[n] >= 4; };

  const currentYear = new Date().getFullYear();
  const totalProducts = catalog.length;
  const lastUpdate = new Date().toISOString().slice(0, 10);

  // Her kategori için, GERÇEK fiyatı olan ürünler arasından skora göre
  // sıralanmış ilk 10 (fiyatı olmayan ürünler bu sıralamaya hiç girmez —
  // fiyat/performans skoru fiyatsız anlamlı değildir).
  const sections = categories.map(cat => {
    const inCat = catalog.filter(p => p.cat === cat && pfGetPrice(p) != null);
    const ranked = inCat
      .map(p => ({ p, score: scores[p.id] || 0, price: pfGetPrice(p) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);

    if(!ranked.length) return '';

    const rows = ranked.map((r, i) => {
      const slug = productSlug ? productSlug(r.p) : r.p.id;
      return `        <tr>
          <td>${i + 1}</td>
          <td><a href="urun/${esc(slug)}.html">${esc(r.p.name)}</a></td>
          <td>${r.score}/100</td>
          <td>${isEst(r.p) ? '~' : ''}${r.price.toLocaleString('tr-TR')} ₺</td>
        </tr>`;
    }).join('\n');

    return `
    <h2 id="${esc(cat.toLowerCase())}">${esc(cat)} — En İyi 10 Fiyat/Performans</h2>
    <table class="index-table">
      <thead><tr><th>#</th><th>Ürün</th><th>Skor</th><th>Fiyat</th></tr></thead>
      <tbody>
${rows}
      </tbody>
    </table>`;
  }).filter(Boolean).join('\n');

  const tocLinks = categories.map(cat =>
    `<a class="chip-filter" href="#${esc(cat.toLowerCase())}">${esc(cat)}</a>`
  ).join('\n      ');

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    "name": `TeknoVersus Fiyat/Performans İndeksi ${currentYear}`,
    "description": `${totalProducts} ürünün gerçek fiyat/performans skorlarına dayanan, kategori bazlı sıralama.`,
    "url": `https://teknoversus.com.tr/fiyat-performans-indeksi-${currentYear}.html`,
    "dateModified": lastUpdate,
    "creator": { "@type": "Organization", "name": "TeknoVersus" }
  };

  const html = `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>TeknoVersus Fiyat/Performans İndeksi ${currentYear} — ${totalProducts} Ürün Karşılaştırması</title>
<meta name="description" content="TeknoVersus'un ${totalProducts} ürünlük kataloğundan hesaplanan, kategori bazlı fiyat/performans sıralaması. Telefon, dizüstü, tablet ve daha fazlası için en iyi 10 ürün listesi." />
<meta name="robots" content="index, follow" />
<link rel="canonical" href="https://teknoversus.com.tr/fiyat-performans-indeksi-${currentYear}.html" />
<meta property="og:type" content="website" />
<meta property="og:title" content="TeknoVersus Fiyat/Performans İndeksi ${currentYear}" />
<meta property="og:description" content="${totalProducts} ürünün gerçek verilerine dayanan kategori bazlı fiyat/performans sıralaması." />
<link rel="stylesheet" href="styles.css" />
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
</head>
<body>
<main style="max-width:900px;margin:0 auto;padding:20px;">
  <a href="index.html">← Anasayfa</a>
  <h1>TeknoVersus Fiyat/Performans İndeksi ${currentYear}</h1>
  <p style="color:#666;">Son güncelleme: ${lastUpdate} · ${totalProducts} ürün · ${categories.length} kategori</p>
  <p>Bu sayfa, kataloğumuzdaki her ürün için hesapladığımız gerçek fiyat/performans skorlarına dayanır — hiçbir sıralama elle veya sübjektif olarak belirlenmemiştir. Fiyatın önünde "~" işareti bulunan ürünlerde fiyat tahminidir ve mağazada doğrulanmamıştır. Skor, ürünün fiyatına göre sunduğu donanım/özellik değerinin kategori içi karşılaştırmalı bir ölçüsüdür.</p>
  <div style="margin:16px 0;display:flex;flex-wrap:wrap;gap:8px;">
      ${tocLinks}
  </div>
${sections}
  <section style="margin-top:32px;line-height:1.75;">
    <h2>Skor nasıl hesaplanıyor?</h2>
    <p>Her ürün yalnızca kendi kategorisindeki ürünlerle kıyaslanır; bir telefonun skoru bir dizüstüyle karşılaştırılamaz. Hesap üç bileşenden oluşur.</p>
    <p><strong>1. Donanım puanı.</strong> Her kategori için ayrı bir özellik listesi ve ağırlık kullanıyoruz. Telefonda en yüksek ağırlık işlemcide; onu RAM, pil kapasitesi, depolama, ekran türü ve yenileme hızı, kamera, suya dayanıklılık ve 5G desteği izliyor. Dizüstüde işlemci ve ekran kartının yanında RAM, pil süresi, ekran ve ağırlık hesaba giriyor. Kulaklıkta ise aktif gürültü engelleme ve pil süresi belirleyici. Her özellik kategorideki en düşük ve en yüksek değere göre 0 ile 1 arasına ölçeklenir.</p>
    <p><strong>2. Fiyat etkisi.</strong> Ürünün fiyatı, kategorideki ucuz modellerin fiyat seviyesiyle (en ucuz yüzde 10'luk dilim) kıyaslanır. Ancak formülde donanım puanının ağırlığı fiyatın ağırlığından çok daha yüksek tutuldu. Böylece yalnızca ucuz olduğu için zayıf bir ürünün listenin tepesine çıkması engelleniyor. Fiyatı bilinmeyen ürünler sıralamaya girmez.</p>
    <p><strong>3. Güncellik.</strong> Kategorideki en yeni üründen bir yıldan daha eski modellerin puanı her yıl için az miktarda düşürülür (telefonda yılda yüzde 7, kamerada yüzde 3 gibi). Bu indirim hiçbir zaman yüzde 40'ı geçmez. Amaç, aynı fiyata satılan eski bir modelin yeni nesli gölgede bırakmasını önlemek.</p>
    <p>Sonuçta kategorideki en yüksek değerli ürün 100 puan alır, diğerleri ona göre ölçeklenir. Teknik verisi eksik ürünlerde bilinmeyen özellik için kategori ortalamasının altında bir değer varsayılır ve güven katsayısı düşürülür. Yani eksik veri hiçbir zaman ödüllendirilmez.</p>
    <h2>Bu sıralamayı nasıl kullanmalısınız?</h2>
    <p>Skor, "bu paraya ne kadar donanım alıyorum?" sorusunun cevabıdır; "en iyi ürün hangisi?" sorusunun değil. Kamera kalitesi, yazılım desteği süresi, ekran kalibrasyonu ve servis ağı gibi rakamla ifade edilemeyen konular skora girmez. Listeden iki üç aday seçtikten sonra karşılaştırma sayfalarımızda yan yana koymanızı ve varsa editör değerlendirmelerimizi okumanızı öneririz. Fiyatlar düzenli olarak güncellendiği için sıralama da zaman içinde değişir.</p>
    <p><a href="karsilastirmalar.html">Karşılaştırmalar</a> · <a href="telefon.html">Telefonlar</a> · <a href="dizustu.html">Dizüstüler</a> · <a href="televizyon.html">Televizyonlar</a> · <a href="hakkimizda.html">Hakkımızda ve yöntemimiz</a></p>
  </section>
  <p style="margin-top:30px;font-size:13px;color:#888;">Bu veri setine atıfta bulunurken lütfen <a href="https://teknoversus.com.tr/fiyat-performans-indeksi-${currentYear}.html">bu sayfaya</a> link verin. Sorularınız için: <a href="mailto:info@teknoversus.com.tr">info@teknoversus.com.tr</a></p>
</main>
<footer style="max-width:900px;margin:10px auto 30px;padding:16px 20px;border-top:1px solid #e7e5e4;font-size:13px;color:#888;text-align:center;">
  <a href="hakkimizda.html" style="color:inherit;">Hakkımızda</a> · <a href="iletisim.html" style="color:inherit;">İletişim</a> · <a href="gizlilik-politikasi.html" style="color:inherit;">Gizlilik Politikası</a> · <a href="kullanim-kosullari.html" style="color:inherit;">Kullanım Koşulları</a> · <a href="cerez-politikasi.html" style="color:inherit;">Çerez Politikası</a>
</footer>
</body>
</html>`;

  fs.writeFileSync(path.join(rootDir, `fiyat-performans-indeksi-${currentYear}.html`), html);
  console.log(`Fiyat/Performans İndeksi oluşturuldu -> fiyat-performans-indeksi-${currentYear}.html (${categories.length} kategori, ${totalProducts} ürün)`);
}

module.exports = { generateFiyatPerformansIndeksi };
