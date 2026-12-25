// ============================================================
// TeknoVersus, "{Marka} vs {Marka}" sayfaları
// (PROGRAMMATIC_SEO.md: "{marka} vs {marka}" şablonu, örn. "Samsung vs Xiaomi")
// Aynı kategoride en az 2 modeli olan marka çiftleri için üretilir.
// ============================================================
const { isProven } = require('./gsc-proven');
const fs = require('fs');

// Elle yazılmış marka karşılaştırma notları (lib/editorial/marka-karsilastir.json, anahtar: sayfa slug'ı).
const { renderBrandVsInsights } = require('./catalog-insights');
// Aranmayan ve metni zayıf sayfalar (24 Aralık 2026).
const KAPALI = new Set((() => { try { return require('fs').readFileSync(require('path').join(__dirname, 'marka-karsilastir-kapali.txt'), 'utf8').split('\n').map(x => x.trim()).filter(x => x && !x.startsWith('#')); } catch(e){ return []; } })());
const EDITORIAL = (() => { try { return require('./editorial/marka-karsilastir.json'); } catch(e){ return {}; } })();
function editorHTML(e){
  if(!e || !Array.isArray(e.metin)) return '';
  const h = t => String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  return `  <section class="editor-review" style="margin:0 0 24px;padding:16px 18px;border:1px solid var(--line);border-radius:12px;background:#fff;">
    <h2 style="font-size:16px;margin:0 0 10px;">Editör Değerlendirmesi</h2>
${e.metin.map(p => `    <p style="font-size:14.5px;line-height:1.75;margin:0 0 10px;">${h(p)}</p>`).join('\n')}${e.sonuc ? `
    <p style="font-size:14.5px;line-height:1.75;margin:0;"><strong>Sonuç:</strong> ${h(e.sonuc)}</p>` : ''}
    <p style="font-size:12.5px;color:var(--ink-soft);margin:10px 0 0;"><a href="../yazar/sinan-tanri.html" rel="author" style="color:inherit;">Sinan Tanrı</a> · ${h(e.tarih || '')}</p>
  </section>`;
}
const path = require('path');
const RULES = require('./pseo-rules');
const { brandCanonicalizer } = require('./spec-utils');
const puan = require('./puan');

const SLUG_MAP = {
  'Telefon':'telefon', 'Dizüstü':'dizustu', 'Kulaklık':'kulaklik',
  'Kamera':'kamera', 'Akıllı Saat':'akilli-saat', 'Tablet':'tablet',
  'Televizyon':'televizyon'
};
const CAT_PLURAL = {
  'Telefon':'Telefonları', 'Dizüstü':'Dizüstü Bilgisayarları', 'Kulaklık':'Kulaklıkları',
  'Kamera':'Kameraları', 'Akıllı Saat':'Akıllı Saatleri', 'Tablet':'Tabletleri',
  'Televizyon':'Televizyonları'
};
const BRAND_FOLD = { 'MacBook': 'Apple', 'iPhone': 'Apple', 'AirPods': 'Apple', 'iPad': 'Apple', 'General': 'General Mobile' };

function esc(s){ return (s||'').toString().replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function slugify(name){
  const trMap = {'ı':'i','İ':'i','ş':'s','Ş':'s','ğ':'g','Ğ':'g','ü':'u','Ü':'u','ö':'o','Ö':'o','ç':'c','Ç':'c'};
  return name.split('').map(ch => trMap[ch] !== undefined ? trMap[ch] : ch).join('')
    .toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
}
function productSlug(p){ return `${slugify(p.name)}-${p.id}`; }
function brandOf(p){ const first = p.name.split(' ')[0]; return BRAND_FOLD[first] || first; }
function priceOf(p){
  const key = Object.keys(p.specs||{}).find(k => /fiyat/i.test(k));
  if(!key) return null;
  const n = parseFloat(String(p.specs[key]).replace(/[^\d.,]/g,'').replace(',','.'));
  return isNaN(n) ? null : n;
}

const GA_BLOCK = `<script src="/consent.js"></script>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-Q14VG0SB56"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag("js", new Date());
  gtag("config", "G-Q14VG0SB56");
</script>
<script src="/consent.js"></script>
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3653440823878417" crossorigin="anonymous"></script>`;
function navHTML(root){
  return `    <nav class="nav-links" id="navLinks">
      <a href="${root}index.html">Anasayfa</a>
      <a href="${root}haberler.html">Haberler</a>
      <a href="${root}yakinda-cikacak.html">Yakında Çıkacak</a>
      <a href="${root}karsilastirmalar.html">Karşılaştırmalar</a>
      <a href="${root}index.html#kategoriler">Katalog</a>
    </nav>`;
}
function footerHTML(root){
  return `<footer>
  <div class="wrap" style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-bottom:16px;">
    <a class="chip-filter" href="${root}telefon.html">Telefon</a>
    <a class="chip-filter" href="${root}dizustu.html">Dizüstü</a>
    <a class="chip-filter" href="${root}kulaklik.html">Kulaklık</a>
    <a class="chip-filter" href="${root}kamera.html">Kamera</a>
    <a class="chip-filter" href="${root}akilli-saat.html">Akıllı Saat</a>
    <a class="chip-filter" href="${root}tablet.html">Tablet</a>
    <a class="chip-filter" href="${root}televizyon.html">Televizyon</a>
  </div>
  <div class="wrap" style="text-align:center;margin-bottom:10px;font-size:12.5px;">
    <a href="${root}hakkimizda.html" style="color:inherit;">Hakkımızda</a> · <a href="${root}iletisim.html" style="color:inherit;">İletişim</a> · <a href="${root}gizlilik-politikasi.html" style="color:inherit;">Gizlilik Politikası</a> · <a href="${root}kullanim-kosullari.html" style="color:inherit;">Kullanım Koşulları</a> · <a href="${root}cerez-politikasi.html" style="color:inherit;">Çerez Politikası</a>
  </div>
  TeknoVersus, gerçek ürünlerle çalışan karşılaştırma kataloğu.
</footer>`;
}

function generateBrandVsBrandPages({ products, computeScores, rootDir }){
  const outDir = path.join(rootDir, 'marka-karsilastir');
  if(fs.existsSync(outDir)) fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  const catalog = products.filter(p => !p.upcoming);
  const scores = computeScores(catalog);

  // (kategori, marka) -> ürünler
  const groups = {};
  const canonBrand = brandCanonicalizer(catalog, brandOf); // "ASUS" / "Asus" tek marka
  catalog.forEach(p => {
    const key = `${p.cat}|||${canonBrand(brandOf(p))}`;
    (groups[key] = groups[key] || []).push(p);
  });
  // kategori -> [marka, marka, ...] (>=2 ürünlü)
  const catBrands = {};
  Object.entries(groups).forEach(([key, items]) => {
    if(items.length < 2) return;
    const [cat, brand] = key.split('|||');
    (catBrands[cat] = catBrands[cat] || []).push(brand);
  });

  // Aynı marka çifti birden çok kategoride varsa (ör. Huawei vs Xiaomi: telefon VE tablet)
  // başlıklar çakışmasın diye kategori adı başlığa eklenir.
  const pairCount = {};
  Object.values(catBrands).forEach(bs => { for(let i=0;i<bs.length;i++) for(let j=i+1;j<bs.length;j++){ const k=[slugify(bs[i]),slugify(bs[j])].sort().join('|'); pairCount[k]=(pairCount[k]||0)+1; } });
  const pages = []; // yalnızca indekslenebilir olanlar (sitemap'e girecekler)
  let generated = 0;
  Object.entries(catBrands).forEach(([cat, brands]) => {
    const mainSlug = SLUG_MAP[cat];
    for(let i = 0; i < brands.length; i++){
      for(let j = i+1; j < brands.length; j++){
        const b1 = brands[i], b2 = brands[j];
        const items1 = groups[`${cat}|||${b1}`];
        const items2 = groups[`${cat}|||${b2}`];
        // URL KALICILIĞI: marka adlarını ALFABETİK sıraya koyarak slug üret.
        // Aksi halde markaların katalogdaki sırası değiştiğinde (yeni ürün
        // eklenince, skorlar güncellenince) "tcl-vs-lg" bir gün "lg-vs-tcl"
        // olabiliyor ve Google'ın indekslediği eski URL 404'e düşüyor.
        // Alfabetik sıra girdi verisinden bağımsız, bu yüzden stabil.
        const [sA, sB] = [slugify(b1), slugify(b2)].sort();
        if(sA === sB) continue; // aynı slug'a düşen iki "marka" = aynı marka; kendisiyle karşılaştırılmaz
        const slug = `${sA}-vs-${sB}-${mainSlug}`;
        // İnce içerik kuralı (bkz. lib/pseo-rules.js): marka sayfalarındaki eşikle
        // aynı, iki markanın da bu kategoride en az 4 modeli yoksa "ortalama
        // skorda X önde" demek 2-3 ürüne dayanan, anlamsız bir genellemedir.
        // Sayfa üretilir ve linklenir ama noindex kalır, sitemap'e girmez.
        // Search Console'da trafik aldığı kanıtlanmış sayfa (lib/gsc-proven.js), iki markanın da en az 2 modeli olduğu sürece indekste kalır.
        const indexable = !KAPALI.has(slug) && (RULES.shouldIndex(Math.min(items1.length, items2.length)) || (Math.min(items1.length, items2.length) >= 2 && (isProven(`marka-karsilastir/${slug}.html`) || (EDITORIAL[slug] || {}).sss)));

        const avg = items => items.reduce((s,p) => s + (scores[p.id]||0), 0) / items.length;
        const avg1 = Math.round(avg(items1)), avg2 = Math.round(avg(items2));
        const prices1 = items1.map(priceOf).filter(x=>x!=null);
        const prices2 = items2.map(priceOf).filter(x=>x!=null);
        const winner = avg1 === avg2 ? null : (avg1 > avg2 ? b1 : b2);

        // Elle yazılmış sayfalarda kısa cevap, başlık ve açıklama editör dosyasından gelir (kisa, seoTitle, seoDescription).
        const ed = EDITORIAL[slug] || {};
        const tldr = ed.kisa ? ed.kisa : winner
          ? `${cat} kategorisinde ${b1} (ortalama skor ${avg1}) ve ${b2} (ortalama skor ${avg2}) karşılaştırıldığında, kataloğumuzdaki modellere göre ${winner} ortalama fiyat/performans skorunda önde.`
          : `${cat} kategorisinde ${b1} ve ${b2}, kataloğumuzdaki modellere göre birbirine çok yakın ortalama fiyat/performans skoruna sahip.`;

        const rows1 = [...items1].sort((a,b)=>(scores[b.id]||0)-(scores[a.id]||0))
          .map(p => `      <tr><td><a href="../urun/${productSlug(p)}.html">${esc(p.name)}</a></td><td>${puan.detay(p).perf ?? 'yok'}</td><td>${priceOf(p) ? (scores[p.id]??'yok') : 'yok'}</td><td>${priceOf(p)?Math.round(priceOf(p)).toLocaleString('tr-TR')+' ₺':'Satışta değil'}</td></tr>`).join('\n');
        const rows2 = [...items2].sort((a,b)=>(scores[b.id]||0)-(scores[a.id]||0))
          .map(p => `      <tr><td><a href="../urun/${productSlug(p)}.html">${esc(p.name)}</a></td><td>${puan.detay(p).perf ?? 'yok'}</td><td>${priceOf(p) ? (scores[p.id]??'yok') : 'yok'}</td><td>${priceOf(p)?Math.round(priceOf(p)).toLocaleString('tr-TR')+' ₺':'Satışta değil'}</td></tr>`).join('\n');

        const faq = [
          { q: `${b1} mi ${b2} mi daha iyi?`, a: tldr },
          ...(ed.sss || []),
          ...(ed.sss ? [] : [{ q: `${cat} kategorisinde ${b1}'in kaç modeli var?`, a: `Kataloğumuzda ${b1} markasının ${cat.toLowerCase()} kategorisinde ${items1.length} modeli bulunuyor.` },
          { q: `${cat} kategorisinde ${b2}'nin kaç modeli var?`, a: `Kataloğumuzda ${b2} markasının ${cat.toLowerCase()} kategorisinde ${items2.length} modeli bulunuyor.` }]),
        ];
        const faqSchema = { "@context":"https://schema.org", "@type":"FAQPage", "mainEntity": faq.map(f => ({ "@type":"Question", "name":f.q, "acceptedAnswer": { "@type":"Answer", "text":f.a } })) };

        const currentYear = new Date().getFullYear();
        // 15 Aralık 2026 GSC: "X vs Y" marka aramalarında 3-10. sırada ama tıklama yok.
        // Başlık aranan kalıbı birebir korur (çakışma varsa kategori eklenir), açıklama sayfadaki gerçek veriden
        // (model sayıları, ortalama skorlar, kazanan, katalogdaki fiyat aralığı) beslenir; 160 karakteri aşmaz.
        const catEk = pairCount[[slugify(b1),slugify(b2)].sort().join('|')] > 1 ? ' ' + cat : '';
        const tCands = [
          `${b1} vs ${b2}${catEk}: Hangisi Daha İyi? (${currentYear}) | TeknoVersus`,
          `${b1} vs ${b2}${catEk}: Hangisi Daha İyi? (${currentYear})`,
          `${b1} vs ${b2}${catEk} Karşılaştırması`
        ];
        const pageTitle = esc(ed.seoTitle || tCands.find(t => t.length <= 66) || tCands[2]);
        const fmtTL = n => Math.round(n).toLocaleString('tr-TR');
        const aralik = (ps) => ps.length ? (Math.min(...ps) === Math.max(...ps) ? `${fmtTL(Math.min(...ps))} ₺` : `${fmtTL(Math.min(...ps))} - ${fmtTL(Math.max(...ps))} ₺`) : null;
        const bas = `${b1} vs ${b2}: ${cat} kategorisinde ${items1.length} ve ${items2.length} modelin ortalama fiyat/performans skoru`;
        const skorC = `${b1} ${avg1}, ${b2} ${avg2}`;
        const kazC = winner ? `${winner} önde` : 'skorlar birbirine yakın';
        const r1 = aralik(prices1), r2 = aralik(prices2);
        const fiyatC = (r1 && r2) ? ` Fiyat aralığı: ${b1} ${r1}, ${b2} ${r2}.` : '';
        const dCands = [
          `${bas}: ${skorC}, ${kazC}.${fiyatC} Tüm modeller tabloda.`,
          `${bas}: ${skorC}, ${kazC}.${fiyatC}`,
          `${bas}: ${skorC}, ${kazC}. Modeller ve fiyatlar tabloda.`,
          `${b1} vs ${b2} ${cat}: ortalama skor ${b1} ${avg1}, ${b2} ${avg2}, ${kazC}. Modeller ve fiyatlar tabloda.`,
          `${b1} vs ${b2} ${cat}: ortalama skor ${b1} ${avg1}, ${b2} ${avg2}, ${kazC}.`
        ];
        const pageDesc = ed.seoDescription || dCands.find(d => d.length <= 160) || dCands[dCands.length - 1].slice(0, 160);

        const html = `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${pageTitle}</title>
<meta name="description" content="${esc(pageDesc)}" />
<meta name="robots" content="${indexable ? 'index, follow' : 'noindex, follow'}" />
<link rel="canonical" href="https://teknoversus.com.tr/marka-karsilastir/${slug}.html" />
<link rel="stylesheet" href="../styles.css" />
<script type="application/ld+json">
${JSON.stringify(faqSchema, null, 2)}
</script>
<link rel="icon" href="/favicon.ico" sizes="any" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
<link rel="manifest" href="/manifest.json" />
<meta name="theme-color" content="#2B6CB0" />
${GA_BLOCK}
</head>
<body>

<header class="site">
  <div class="wrap nav">
    <div class="brand"><a href="../index.html"><picture><source srcset="../assets/logo-header.webp" type="image/webp"/><img src="../assets/logo-header.png" class="brand-logo" alt="TeknoVersus logo" width="144" height="60" decoding="async"/></picture><span class="brand-text"><span class="tekno">TEKNO</span><span class="versus">VERSUS</span></span></a></div>
${navHTML('../')}
    <button class="burger" id="burgerBtn">☰</button>
  </div>
</header>

<main class="wrap" style="padding-top:32px;padding-bottom:48px;max-width:760px;">
  <div class="breadcrumb">
    <a href="../index.html">Anasayfa</a> / <a href="../${mainSlug}.html">${esc(cat)}</a> / ${esc(b1)} vs ${esc(b2)}
  </div>
  <h1 class="product-page-h1" style="margin-top:12px;">${esc(b1)} vs ${esc(b2)}: ${esc(cat)} Karşılaştırması</h1>

  <div class="product-notice" style="background:#F0F7FF;border-color:#B8D4F0;margin:14px 0 24px;">
    <strong>Kısa cevap:</strong> ${esc(tldr)}
  </div>

${editorHTML(EDITORIAL[slug])}
${renderBrandVsInsights({ b1, b2, cat, items1, items2, productSlug })}
  <div style="display:flex;gap:20px;flex-wrap:wrap;margin-bottom:24px;">
    <div style="flex:1;min-width:200px;background:var(--bg-soft,#F7F7F5);border-radius:10px;padding:14px 16px;">
      <div style="font-weight:700;font-size:15px;margin-bottom:4px;">${esc(b1)}</div>
      <div style="font-size:13px;color:var(--ink-soft);">Ortalama skor: <b>${avg1}</b></div>
      <div style="font-size:13px;color:var(--ink-soft);">Model sayısı: ${items1.length}</div>
      ${prices1.length ? `<div style="font-size:13px;color:var(--ink-soft);">Fiyat aralığı: ${Math.min(...prices1).toLocaleString('tr-TR')}, ${Math.max(...prices1).toLocaleString('tr-TR')} ₺</div>` : ''}
    </div>
    <div style="flex:1;min-width:200px;background:var(--bg-soft,#F7F7F5);border-radius:10px;padding:14px 16px;">
      <div style="font-weight:700;font-size:15px;margin-bottom:4px;">${esc(b2)}</div>
      <div style="font-size:13px;color:var(--ink-soft);">Ortalama skor: <b>${avg2}</b></div>
      <div style="font-size:13px;color:var(--ink-soft);">Model sayısı: ${items2.length}</div>
      ${prices2.length ? `<div style="font-size:13px;color:var(--ink-soft);">Fiyat aralığı: ${Math.min(...prices2).toLocaleString('tr-TR')}, ${Math.max(...prices2).toLocaleString('tr-TR')} ₺</div>` : ''}
    </div>
  </div>

  <h2 style="font-size:15px;margin:20px 0 10px;">${esc(b1)} Modelleri</h2>
  <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:20px;">
    <thead><tr style="border-bottom:2px solid var(--line);"><th style="text-align:left;padding:6px 10px 6px 0;">Model</th><th style="text-align:left;padding:6px 10px;">Teknik performans</th><th style="text-align:left;padding:6px 10px;">Fiyat/performans</th><th style="text-align:left;padding:6px 0;">Fiyat</th></tr></thead>
    <tbody>
${rows1}
    </tbody>
  </table>

  <h2 style="font-size:15px;margin:20px 0 10px;">${esc(b2)} Modelleri</h2>
  <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:20px;">
    <thead><tr style="border-bottom:2px solid var(--line);"><th style="text-align:left;padding:6px 10px 6px 0;">Model</th><th style="text-align:left;padding:6px 10px;">Teknik performans</th><th style="text-align:left;padding:6px 10px;">Fiyat/performans</th><th style="text-align:left;padding:6px 0;">Fiyat</th></tr></thead>
    <tbody>
${rows2}
    </tbody>
  </table>

  <h2 style="font-size:15px;margin:24px 0 10px;">Sıkça Sorulan Sorular</h2>
${faq.map(f => `  <div style="margin-bottom:14px;">
    <div style="font-weight:600;font-size:14px;margin-bottom:4px;">${esc(f.q)}</div>
    <div style="font-size:13.5px;color:var(--ink-soft);line-height:1.6;">${esc(f.a)}</div>
  </div>`).join('\n')}

  <p class="product-notice" style="margin-top:24px;">
    Bu karşılaştırma, her iki markanın kataloğumuzdaki ${esc(cat.toLowerCase())} modellerinin ortalama
    fiyat/performans skoruna dayanır, markanın genel/global ürün yelpazesinin tam bir temsili değildir.
  </p>

  <div style="margin-top:24px;display:flex;gap:8px;flex-wrap:wrap;">
    <a class="chip-filter" href="../marka/${slugify(b1)}-${mainSlug}.html">${esc(b1)} ${esc(CAT_PLURAL[cat]||cat)}</a>
    <a class="chip-filter" href="../marka/${slugify(b2)}-${mainSlug}.html">${esc(b2)} ${esc(CAT_PLURAL[cat]||cat)}</a>
    <a class="chip-filter" href="../${mainSlug}.html">Tüm ${esc(cat)} Kataloğu</a>
    <a class="chip-filter" href="../karsilastirmalar.html">Karşılaştırmalar</a>
  </div>
</main>

${footerHTML('../')}
<script>document.getElementById('burgerBtn').addEventListener('click', ()=> document.getElementById('navLinks').classList.toggle('open'));</script>
</body>
</html>
`;
        fs.writeFileSync(path.join(outDir, `${slug}.html`), html);
        generated++;
        if(indexable) pages.push(`marka-karsilastir/${slug}.html`);
      }
    }
  });

  console.log(`${generated} marka vs marka sayfası oluşturuldu (${pages.length} indekslenebilir, ${generated - pages.length} noindex) -> marka-karsilastir/`);

  const sitemapPath = path.join(rootDir, 'sitemap.xml');
  if(fs.existsSync(sitemapPath)){
    let xml = fs.readFileSync(sitemapPath, 'utf8');
    xml = xml.replace(/\s*<url>\s*<loc>[^<]*\/marka-karsilastir\/[^<]*<\/loc>[\s\S]*?<\/url>/g, '');
    const today = new Date().toISOString().slice(0,10);
    const entries = pages.map(p => `  <url>
    <loc>https://teknoversus.com.tr/${p}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.6</priority>
  </url>`).join('\n');
    xml = xml.replace('</urlset>', `${entries}\n</urlset>`);
    fs.writeFileSync(sitemapPath, xml);
    console.log(`sitemap.xml güncellendi, +${pages.length} marka-karşılaştırma URL'si eklendi.`);
  }

  return pages;
}

module.exports = { generateBrandVsBrandPages };
