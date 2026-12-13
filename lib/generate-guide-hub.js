// ============================================================
// TeknoVersus — "Tüm Rehberler" merkez sayfası (13 Aralık 2026): /rehberler.html
//
// Sitedeki editoryal rehberlerin (7 ana "nasıl seçilir" rehberi + destek
// makaleleri + karar rehberleri) tamamını kategoriye göre listeler.
// Kaynaklar: generate-cluster-articles.js (ARTICLES, her birinin 'pillar'ı var)
// ve lib/rehber-icerik/*.json (başlık/açıklama). "Alınır mı / Fiyat-performans"
// gibi ürün başına üretilen binlerce sayfa buraya EKLENMEZ.
// Yalnızca gerçekten üretilmiş (rehber/<slug>.html mevcut) sayfalar listelenir.
// ============================================================
const fs = require('fs');
const path = require('path');
const GR = require('./guide-render');
const { ARTICLES } = require('./generate-cluster-articles');

const esc = s => (s == null ? '' : String(s)).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

// Sıra, anasayfadaki kategori sırasıyla aynı.
const CATS = [
  { cat: 'Telefon',     id: 'telefon',     pillar: 'telefon-nasil-secilir',            blurb: 'Telefon seçimi, ekran ve pil bilgisi, yedekleme, eSIM, garanti ve ikinci el konuları.' },
  { cat: 'Dizüstü',     id: 'dizustu',     pillar: 'dizustu-bilgisayar-nasil-secilir', blurb: 'Dizüstü seçimi, oyun laptopları, ekran kartı farkları, bakım ve pil sağlığı.' },
  { cat: 'Kulaklık',    id: 'kulaklik',    pillar: 'kulaklik-nasil-secilir',           blurb: 'Kulaklık seçimi, ANC, Bluetooth codec, bağlantı sorunları ve pil ömrü.' },
  { cat: 'Akıllı Saat', id: 'akilli-saat', pillar: 'akilli-saat-nasil-secilir',        blurb: 'Akıllı saat seçimi, sağlık ölçümleri, su geçirmezlik, şarj ve eşleştirme.' },
  { cat: 'Kamera',      id: 'kamera',      pillar: 'kamera-nasil-secilir',             blurb: 'Kamera seçimi, sensör boyutu, ISO, lens ve bakım rehberleri.' },
  { cat: 'Tablet',      id: 'tablet',      pillar: 'tablet-nasil-secilir',             blurb: 'Tablet seçimi ve tablet mi laptop mu sorusu.' },
  { cat: 'Televizyon',  id: 'televizyon',  pillar: 'televizyon-nasil-secilir',         blurb: 'TV seçimi, panel türleri, oyun için TV, kurulum ve kanal sorunları.' },
];

// Başlık ve açıklama: önce JSON içeriği, yoksa koddaki makale kaydı.
function describe(slug, fallbackTitle, fallbackText){
  const c = GR.loadGuideContent(slug);
  return {
    title: (c && c.title) || fallbackTitle,
    desc: ((c && (c.description || c.tldr)) || fallbackText || '').replace(/\s+/g, ' ').trim(),
    updated: (c && c.updated) || '',
  };
}

function generateGuideHub({ rootDir }){
  const exists = slug => fs.existsSync(path.join(rootDir, 'rehber', slug + '.html'));
  const groups = CATS.map(g => ({ ...g, pillarItem: null, items: [] }));
  const byPillar = {}; groups.forEach(g => { byPillar[g.pillar] = g; });

  groups.forEach(g => {
    if(!exists(g.pillar)) return;
    const d = describe(g.pillar, g.cat + ' Nasıl Seçilir?', '');
    g.pillarItem = { slug: g.pillar, ...d };
  });
  ARTICLES.forEach(a => {
    const g = byPillar[a.pillar];
    if(!g || !exists(a.slug)) return;
    g.items.push({ slug: a.slug, ...describe(a.slug, a.title, a.tldr) });
  });

  const total = groups.reduce((n, g) => n + g.items.length + (g.pillarItem ? 1 : 0), 0);
  if(total < 10){ console.log(`Rehber merkezi: yalnızca ${total} rehber bulundu, sayfa üretilmedi.`); return; }

  const url = 'https://teknoversus.com.tr/rehberler.html';
  const title = `Tüm Rehberler: ${total} Satın Alma ve Kullanım Rehberi | TeknoVersus`;
  const metaDesc = `Telefon, dizüstü, kulaklık, akıllı saat, kamera, tablet ve televizyon için ${total} rehber: nasıl seçilir, hangisi alınır, nasıl kullanılır. Hepsi tek sayfada.`;

  const card = (it, pillar) => `      <a class="rh-card${pillar ? ' rh-main' : ''}" href="rehber/${it.slug}.html" data-q="${esc((it.title + ' ' + it.desc).toLocaleLowerCase('tr'))}">
        ${pillar ? '<span class="rh-tag">Ana rehber</span>' : ''}
        <b>${esc(it.title)}</b>
        <small>${esc(it.desc)}</small>
        <span class="rh-go" aria-hidden="true">Rehbere git →</span>
      </a>`;

  const sections = groups.filter(g => g.pillarItem || g.items.length).map(g => {
    const n = g.items.length + (g.pillarItem ? 1 : 0);
    return `  <section class="rh-sec" id="${g.id}" data-sec>
    <div class="rh-sh"><h2>${esc(g.cat)} rehberleri <span class="rh-n">${n}</span></h2><a href="${g.id}.html" class="rh-all">${esc(g.cat)} kataloğu →</a></div>
    <p class="rh-bl">${esc(g.blurb)}</p>
    <div class="rh-grid">
${[g.pillarItem && card(g.pillarItem, true), ...g.items.map(i => card(i, false))].filter(Boolean).join('\n')}
    </div>
  </section>`;
  }).join('\n');

  const chips = groups.filter(g => g.pillarItem || g.items.length).map(g =>
    `<a class="chip-filter" href="#${g.id}">${esc(g.cat)} <span class="rh-n">${g.items.length + (g.pillarItem ? 1 : 0)}</span></a>`).join('\n      ');

  const flat = groups.flatMap(g => [g.pillarItem, ...g.items].filter(Boolean));
  const schemas = [
    { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Tüm Rehberler', url, description: metaDesc, inLanguage: 'tr',
      isPartOf: { '@type': 'WebSite', name: 'TeknoVersus', url: 'https://teknoversus.com.tr/' } },
    { '@context': 'https://schema.org', '@type': 'ItemList', name: 'TeknoVersus rehberleri', numberOfItems: flat.length,
      itemListElement: flat.map((it, i) => ({ '@type': 'ListItem', position: i + 1, url: `https://teknoversus.com.tr/rehber/${it.slug}.html`, name: it.title })) },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Anasayfa', item: 'https://teknoversus.com.tr/' },
      { '@type': 'ListItem', position: 2, name: 'Rehberler', item: url } ] },
  ].map(o => `<script type="application/ld+json">\n${JSON.stringify(o, null, 2)}\n</script>`).join('\n');

  // Üst menü ve footer: site-chrome.js build sonunda menüyü zaten tek biçime getirir.
  const html = `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(metaDesc)}" />
<link rel="canonical" href="${url}" />
<link rel="stylesheet" href="styles.css" />
${schemas}
<link rel="icon" href="/favicon.ico" sizes="any" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
<link rel="manifest" href="/manifest.json" />
<meta name="theme-color" content="#2B6CB0" />
<script src="/consent.js"></script>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-Q14VG0SB56"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag("js", new Date());
  gtag("config", "G-Q14VG0SB56");
</script>
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3653440823878417" crossorigin="anonymous"></script>
<style>
.rh-hero{padding:34px 0 8px;}
.rh-hero h1{margin:0 0 10px;font-size:32px;letter-spacing:-0.02em;line-height:1.15;}
.rh-hero p{margin:0;max-width:680px;color:var(--ink-soft);font-size:15.5px;line-height:1.6;}
.rh-tools{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:22px 0 6px;}
.rh-search{flex:1 1 260px;max-width:420px;padding:11px 14px;border:1px solid var(--line);border-radius:12px;font:inherit;font-size:14.5px;background:#fff;}
.rh-search:focus{outline:2px solid #fdba74;outline-offset:1px;}
.rh-chips{display:flex;flex-wrap:wrap;gap:8px;}
.rh-n{display:inline-block;min-width:20px;padding:0 6px;border-radius:10px;background:#fff7ed;color:#c2410c;font-size:12px;font-weight:700;text-align:center;line-height:20px;}
.rh-sec{padding-top:40px;}
.rh-sh{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap;}
.rh-sh h2{margin:0;font-size:22px;letter-spacing:-0.01em;}
.rh-all{font-size:13.5px;color:#c2410c;text-decoration:none;font-weight:600;}
.rh-bl{margin:6px 0 16px;color:var(--ink-soft);font-size:14px;}
.rh-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:12px;}
.rh-card{position:relative;display:flex;flex-direction:column;gap:6px;padding:16px 16px 14px;background:#fff;border:1px solid var(--line);border-radius:14px;text-decoration:none;color:var(--ink);transition:border-color .15s,box-shadow .15s;}
.rh-card:hover{border-color:#fdba74;box-shadow:0 6px 18px rgba(28,25,23,.06);}
.rh-card b{font-size:15px;line-height:1.35;}
.rh-card small{font-size:13px;color:var(--ink-soft);line-height:1.5;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;}
.rh-go{margin-top:auto;padding-top:6px;font-size:12.5px;font-weight:700;color:#c2410c;}
.rh-main{background:#fffaf5;border-color:#fed7aa;grid-column:1/-1;}
.rh-main b{font-size:17px;}
.rh-tag{align-self:flex-start;font-size:11.5px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#c2410c;background:#ffedd5;border-radius:6px;padding:2px 8px;}
.rh-empty{display:none;margin:30px 0;padding:18px;border:1px dashed var(--line);border-radius:12px;color:var(--ink-soft);text-align:center;}
@media(max-width:560px){.rh-hero h1{font-size:26px;}}
</style>
</head>
<body>

<header class="site">
  <div class="wrap nav">
    <div class="brand"><a href="index.html"><picture><source srcset="assets/logo-header.webp" type="image/webp"/><img src="assets/logo-header.png" class="brand-logo" alt="TeknoVersus logo" width="144" height="60" decoding="async"/></picture><span class="brand-text"><span class="tekno">TEKNO</span><span class="versus">VERSUS</span></span></a></div>
    <nav class="nav-links" id="navLinks">
      <a href="index.html">Anasayfa</a>
    </nav>
    <button class="burger" id="burgerBtn">☰</button>
  </div>
</header>

<main class="detail-wrap" style="max-width:1080px;">
  <div class="breadcrumb"><a href="index.html">Anasayfa</a> / Rehberler</div>

  <div class="rh-hero">
    <h1>Tüm Rehberler</h1>
    <p>${total} rehber, yedi kategoride. Hangi ürünü seçmeli, bir özellik ne işe yarar, bir sorun nasıl çözülür sorularının yanıtları burada. Ana rehberlerdeki ürün önerileri, katalogdaki gerçek verilere dayanır.</p>
    <div class="rh-tools">
      <input id="rhQ" class="rh-search" type="search" placeholder="Rehberlerde ara (ör. ANC, eSIM, OLED)" aria-label="Rehberlerde ara" autocomplete="off" />
    </div>
    <div class="rh-chips">
      ${chips}
    </div>
  </div>

${sections}

  <div class="rh-empty" id="rhEmpty">Aramanızla eşleşen rehber bulunamadı. Başka bir kelime deneyin.</div>

  <h2 style="font-size:15px;margin:36px 0 10px;">İlgili Sayfalar</h2>
  <div style="display:flex;gap:8px;flex-wrap:wrap;">
    <a class="chip-filter" href="karsilastirmalar.html">Karşılaştırmalar</a>
    <a class="chip-filter" href="populer-karsilastirmalar.html">Popüler Karşılaştırmalar</a>
    <a class="chip-filter" href="haberler.html">Haberler</a>
    <a class="chip-filter" href="yakinda-cikacak.html">Yakında Çıkacak</a>
  </div>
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
    <a href="hakkimizda.html" style="color:inherit;">Hakkımızda</a> · <a href="iletisim.html" style="color:inherit;">İletişim</a> · <a href="gizlilik-politikasi.html" style="color:inherit;">Gizlilik</a>
  </div>
  TeknoVersus — gerçek ürünlerle çalışan karşılaştırma kataloğu.
</footer>
<script>
document.getElementById('burgerBtn').addEventListener('click', function(){ document.getElementById('navLinks').classList.toggle('open'); });
(function(){
  var q = document.getElementById('rhQ'), empty = document.getElementById('rhEmpty');
  var cards = [].slice.call(document.querySelectorAll('.rh-card')), secs = [].slice.call(document.querySelectorAll('[data-sec]'));
  function norm(s){ return (s || '').toLocaleLowerCase('tr'); }
  q.addEventListener('input', function(){
    var t = norm(q.value).trim(), shown = 0;
    cards.forEach(function(c){ var ok = !t || c.getAttribute('data-q').indexOf(t) !== -1; c.style.display = ok ? '' : 'none'; if(ok) shown++; });
    secs.forEach(function(s){ var any = [].some.call(s.querySelectorAll('.rh-card'), function(c){ return c.style.display !== 'none'; }); s.style.display = any ? '' : 'none'; });
    empty.style.display = shown ? 'none' : 'block';
  });
})();
</script>
</body>
</html>
`;
  fs.writeFileSync(path.join(rootDir, 'rehberler.html'), html);
  console.log(`Rehber merkezi üretildi: ${total} rehber -> rehberler.html`);

  const sitemapPath = path.join(rootDir, 'sitemap.xml');
  if(fs.existsSync(sitemapPath)){
    let xml = fs.readFileSync(sitemapPath, 'utf8');
    xml = xml.replace(/\s*<url>\s*<loc>[^<]*\/rehberler\.html<\/loc>[\s\S]*?<\/url>/g, '');
    const today = new Date().toISOString().slice(0, 10);
    xml = xml.replace('</urlset>', `  <url>
    <loc>${url}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>\n</urlset>`);
    fs.writeFileSync(sitemapPath, xml);
  }
  return { total };
}

module.exports = { generateGuideHub };
