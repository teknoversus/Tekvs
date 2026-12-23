// ============================================================
// "Yakında Çıkacak Ürünler" sayfası (Aralık 2026 yenilemesi).
// - Durum rozetleri ve tarih ifadeleri: lib/yakinda-durum.json
// - Elle yazılan kartlar (özet, "beklemeli mi?" notu, bağlı haberler): lib/yakinda-kartlar.json
// - Geri sayım yalnızca kartta üreticinin açıkladığı `resmiTarih` varsa çıkar; söylentiye geri sayım yok
// - İki grup: resmen duyurulanlar / yalnızca sızıntı olanlar
// - Reklam alanı yalnızca lib/reklamlar.json'da aktif kampanya varsa çıkar
// ============================================================
const fs = require('fs');
const { IMG_FALLBACK_SCRIPT } = require('./page-tools');
const path = require('path');
const ads = require('./ads');

const AYLAR = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];

function loadStatus(){
  try{ return JSON.parse(fs.readFileSync(path.join(__dirname, 'yakinda-durum.json'), 'utf8')); }
  catch(e){ return {}; }
}
function loadCards(){
  try{ return JSON.parse(fs.readFileSync(path.join(__dirname, 'yakinda-kartlar.json'), 'utf8')); }
  catch(e){ console.warn('UYARI: yakinda-kartlar.json okunamadı (' + e.message + ')'); return {}; }
}
function esc(s){ return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
const slugCat = c => String(c||'').toLocaleLowerCase('tr').replace(/ı/g,'i').replace(/ü/g,'u').replace(/ö/g,'o').replace(/ş/g,'s').replace(/ç/g,'c').replace(/ğ/g,'g').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function brandOf(name){
  const n = String(name||'').toLocaleLowerCase('tr').trim();
  if(/iphone/.test(n)) return 'iphone';
  if(/^(galaxy|samsung)/.test(n)) return 'samsung';
  return n.replace(/^apple\s+/, '').split(/\s+/)[0];
}
// "Samsung Galaxy S27+" -> {words:['galaxy','s','plus'], num:27}
function nameParts(name){
  const n = String(name||'').toLocaleLowerCase('tr').replace(/\+/g,' plus ').replace(/^apple\s+/,'');
  const toks = n.split(/[^a-z0-9ğüşıöç]+/).filter(Boolean).flatMap(t => t.match(/[a-zğüşıöç]+|\d+/g) || []);
  const brand = toks[0];
  const nums = toks.filter(t => /^\d+$/.test(t)).map(Number);
  return { words: new Set(toks.slice(1).filter(t => !/^\d+$/.test(t))), num: nums.length ? nums[0] : null, brand };
}
// Aynı marka ve kategorideki çıkmış modeller içinden adı/serisi en yakın olanı seçer.
function nearestReleased(p, pool){
  const a = nameParts(p.name), b0 = brandOf(p.name);
  let best = null, bestScore = -Infinity;
  pool.forEach(x => {
    if(x.cat !== p.cat || brandOf(x.name) !== b0) return;
    const b = nameParts(x.name);
    let shared = 0; a.words.forEach(w => { if(b.words.has(w)) shared++; });
    const extra = [...b.words].filter(w => !a.words.has(w)).length;
    let numScore = 0;
    if(a.num != null && b.num != null && b.num <= a.num){
      const d = a.num - b.num, scale = a.num >= 100 ? 100 : 1;
      numScore = Math.max(0, 6 - d / scale);
    }
    const score = shared * 4 - extra * 2 + numScore + (String(x.addedAt||'').slice(0,4) / 10000);
    if(score > bestScore){ bestScore = score; best = x; }
  });
  return best;
}
function dayDiff(iso, todayIso){ return Math.round((new Date(iso+'T00:00:00Z') - new Date(todayIso+'T00:00:00Z')) / 86400000); }
function trDay(iso){ const d = new Date(iso+'T00:00:00Z'); return `${d.getUTCDate()} ${AYLAR[d.getUTCMonth()]} ${d.getUTCFullYear()}`; }
function trMonth(iso){ const d = new Date(iso+'T00:00:00Z'); return `${AYLAR[d.getUTCMonth()]} ${d.getUTCFullYear()}`; }

function generateUpcoming({ products, colorFor, productSlug, productImageFor, productIndexable, rootDir, news = [] }){
  // Ürün id → o ürüne bağlı en yeni haberler (haberin "İlgili ürün" alanı).
  // Ürün sayfası noindex olduğu için ürün adıyla yapılan aramaları indekslenen haber karşılar.
  const newsByProduct = {};
  [...(news || [])].sort((a,b) => String(b.publishedAt || b.date || '').localeCompare(String(a.publishedAt || a.date || '')))
    .forEach(n => { if(!n || !n.relatedProductId || !n.id) return; (newsByProduct[n.relatedProductId] = newsByProduct[n.relatedProductId] || []).push(n); });
  const STATUS = loadStatus();
  const todayIso = new Date().toISOString().slice(0,10);
  const all = products.filter(p => p.upcoming);
  const released = products.filter(p => !p.upcoming && (!productIndexable || productIndexable(p)));

  const byId = {};
  products.forEach(p => { byId[String(p.id)] = p; });
  const newsById = {};
  (news || []).forEach(n => { if(n && n.id) newsById[n.id] = n; });
  const indexable = p => !!p && !p.upcoming && (!productIndexable || productIndexable(p));

  // 1) Elle yazılan kartlar. Karttaki ürünlerin hepsi satışa çıktıysa kart kendiliğinden düşer.
  const KART = loadCards();
  const covered = new Set();
  const info = [];
  (KART.kartlar || []).forEach(k => {
    const ids = (k.urunler || []).map(String);
    const waiting = ids.map(id => byId[id]).filter(p => p && p.upcoming);
    ids.forEach(id => covered.add(id));
    if(ids.length && !waiting.length) return;
    const altP = k.alternatif ? byId[String(k.alternatif)] : null;
    info.push(Object.assign({}, k, {
      models: waiting, altP: indexable(altP) ? altP : null,
      news: (k.haberler || []).map(id => newsById[id]).filter(Boolean),
    }));
  });
  // 2) Kartı henüz yazılmamış ürünler: durum kaydı ve ürün açıklamasıyla sade kart.
  all.filter(p => !covered.has(String(p.id))).forEach(p => {
    const st = STATUS[p.id] || {};
    const altP = (st.alternatif && byId[String(st.alternatif)]) || nearestReleased(p, released);
    info.push({
      id: String(p.id), baslik: p.name, kategori: p.cat, grup: (st.ton === 'ok' || st.ton === 'info') ? 'resmi' : 'beklenen',
      durum: st.durum || 'Bekleniyor', ton: st.ton || 'wait', zaman: st.tarihMetni || 'Tarih belli değil', turkiye: st.turkiye || '',
      ozet: p.blurb || '', models: [p], altP: indexable(altP) ? altP : null, news: (newsByProduct[p.id] || []).slice(0, 2),
    });
  });

  const groups = [
    { key: 'resmi', title: 'Resmen duyurulanlar', not: "Üreticisi tanıttı ama Türkiye'de henüz satılmıyor.", items: info.filter(x => x.grup !== 'beklenen') },
    { key: 'beklenen', title: 'Henüz söylenti olanlar', not: 'Üretici tarafından doğrulanmadı. Bilgiler sızıntılara dayanıyor ve değişebilir.', items: info.filter(x => x.grup === 'beklenen') },
  ].filter(g => g.items.length);

  // Geri sayım: yalnızca üreticinin kendi açıkladığı gün.
  const next = info.filter(x => x.resmiTarih && x.resmiTarih >= todayIso).sort((a,b) => a.resmiTarih.localeCompare(b.resmiTarih))[0] || null;

  const cats = {};
  info.forEach(x => { cats[x.kategori] = (cats[x.kategori]||0) + 1; });
  const catList = Object.keys(cats).sort((a,b) => cats[b]-cats[a] || a.localeCompare(b,'tr'));

  let uid = 0;
  const shortTitle = t => t.length > 80 ? t.slice(0, 79).replace(/\s+\S*$/, '') + '…' : t;
  const hrefOf = x => x.news.length ? `haberler/${esc(x.news[0].id)}.html` : x.models.length ? `urun/${productSlug(x.models[0])}.html` : '';
  // Görsel: önce bağlı haberin fotoğrafı, yoksa ürün fotoğrafı ya da çizimi.
  const visual = (x, eager) => {
    const n = x.news.find(n => n.cover && n.cover.isPhoto && n.cover.thumb);
    if(n){
      const c = n.cover[eager ? '16x9' : 'thumb'] || n.cover.thumb;
      return `<img class="yk-ph" src="${c.path}" alt="${esc(n.cover.alt || x.baslik)}" width="${c.w}" height="${c.h}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" />${x.gorselNotu ? `<span class="yk-cap">${esc(x.gorselNotu)}</span>` : ''}`;
    }
    const p = x.models[0] || { id: x.id, name: x.baslik, cat: x.kategori };
    return `<div class="yk-imgin">${productImageFor(p, p.cat, colorFor(p.cat), 'yk' + (uid++), { width: 400 })}</div>`;
  };
  const card = x => {
    const href = hrefOf(x);
    const models = x.models.length > 1 ? `<div class="yk-models">${x.models.map(p => `<a href="urun/${productSlug(p)}.html">${esc(p.name.replace(/^(Samsung|Apple)\s+/, ''))}</a>`).join('')}</div>` : '';
    const newsHtml = x.news.length ? `<div class="yk-news"><span>İlgili haber${x.news.length > 1 ? 'ler' : ''}</span>${x.news.slice(0, 2).map(n => `<a href="haberler/${esc(n.id)}.html">${esc(shortTitle(n.title))}</a>`).join('')}</div>` : '';
    return `      <article class="yk-card" id="${slugCat(x.id)}" data-cat="${slugCat(x.kategori)}">
        <div class="yk-img">
          <span class="yk-st yk-${esc(x.ton)}">${esc(x.durum)}</span>
          ${visual(x, false)}
        </div>
        <div class="yk-body">
          <div class="card-cat">${esc(x.kategori)} · ${esc(x.zaman)}</div>
          <h3 class="yk-name">${href ? `<a href="${href}">${esc(x.baslik)}</a>` : esc(x.baslik)}</h3>
          ${x.turkiye ? `<div class="yk-tr">${esc(x.turkiye)}</div>` : ''}
          <p class="yk-blurb">${esc(x.ozet)}</p>
          ${models}
          ${x.bekle ? `<div class="yk-wait-box"><strong>Beklemeli mi? ${esc(x.karar)}</strong><p>${esc(x.bekle)}</p></div>` : ''}
          ${newsHtml}
          ${x.altP ? `<div class="yk-alt">Türkiye'de bugün en yakın: <a href="urun/${productSlug(x.altP)}.html">${esc(x.altP.name)}</a></div>` : ''}
        </div>
      </article>`;
  };

  const spotlight = next ? `  <section class="yk-next" aria-label="Sıradaki resmî tarih">
    <div class="yk-next-txt">
      <div class="yk-kick">Sıradaki resmî tarih · ${trDay(next.resmiTarih)}</div>
      <h2>${hrefOf(next) ? `<a href="${hrefOf(next)}">${esc(next.baslik)}</a>` : esc(next.baslik)}</h2>
      <p>${esc(next.resmiTarihNotu || next.durum)}</p>
      <div class="yk-cd" data-date="${next.resmiTarih}"><b>${Math.max(0, dayDiff(next.resmiTarih, todayIso))}</b><span>gün kaldı</span></div>
      ${hrefOf(next) ? `<a class="yk-next-btn" href="${hrefOf(next)}">Bilinenlerin tamamı →</a>` : ''}
    </div>
    <div class="yk-next-img">${visual(next, true)}</div>
  </section>` : '';

  const updated = trDay(KART.guncelleme || todayIso);

  const listLd = {
    '@context': 'https://schema.org', '@type': 'ItemList', name: 'Yakında Çıkacak Ürünler',
    itemListElement: groups.flatMap(g => g.items).map((x, i) => ({ '@type': 'ListItem', position: i+1, name: x.baslik, url: `https://teknoversus.com.tr/yakinda-cikacak.html#${slugCat(x.id)}` })),
  };

  const CSS = `
.yk{padding-top:32px;padding-bottom:56px;}
.yk-head{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap;margin-bottom:22px;}
.yk-head p{color:var(--ink-soft);font-size:14px;max-width:640px;margin:6px 0 0;line-height:1.55;}
.yk-upd{font-size:12px;color:var(--ink-soft);}
.yk-next{display:grid;grid-template-columns:1.3fr 1fr;gap:0;border-radius:18px;overflow:hidden;margin:0 0 26px;background:#111827;color:#fff;}
.yk-next-txt{padding:30px 34px;}
.yk-kick{font:700 12px/1 Inter,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#fdba74;}
.yk-next h2{font-size:32px;line-height:1.1;margin:12px 0 8px;}
.yk-next h2 a{color:#fff;text-decoration:none;}
.yk-next p{color:#cbd5e1;font-size:14.5px;margin:0;}
.yk-cd{display:inline-flex;align-items:baseline;gap:8px;margin:18px 0;padding:10px 16px;border-radius:12px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);}
.yk-cd b{font:800 30px/1 Inter,sans-serif;}.yk-cd span{font-size:12.5px;color:#94a3b8;}
.yk-next-btn{display:block;width:max-content;background:var(--accent);color:#fff;font-weight:700;font-size:14px;padding:11px 16px;border-radius:999px;text-decoration:none;}
.yk-next-img{position:relative;min-height:240px;background:#fff;display:flex;align-items:center;justify-content:center;}
.yk-cap{position:absolute;right:8px;bottom:8px;z-index:2;font-size:11.5px;line-height:1;color:#fff;background:rgba(17,24,39,.78);padding:5px 8px;border-radius:6px;}
.yk-ph{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}
.yk-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 6px;}
.yk-tabs button{font:600 13px/1 Inter,sans-serif;padding:9px 14px;border-radius:999px;border:1px solid var(--line-strong);background:var(--surface);color:var(--ink-soft);cursor:pointer;}
.yk-tabs button i{font-style:normal;opacity:.6;margin-left:3px;}
.yk-tabs button.on{background:var(--ink);border-color:var(--ink);color:#fff;}
.yk-group h2{font-size:15px;text-transform:uppercase;letter-spacing:.06em;color:var(--ink-soft);margin:28px 0 14px;padding-bottom:8px;border-bottom:1px solid var(--line);}
.yk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:18px;}
.yk-card{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);overflow:hidden;display:flex;flex-direction:column;transition:box-shadow .2s var(--ease),transform .2s var(--ease);}
.yk-card:hover{box-shadow:var(--shadow-md);transform:translateY(-2px);}
.yk-img{position:relative;height:180px;background:var(--bg,#f4f6f9);overflow:hidden;display:flex;align-items:center;justify-content:center;}
.yk-imgin{height:120px;display:flex;align-items:center;justify-content:center;}
.yk-imgin svg,.yk-imgin img{max-height:120px;width:auto;}
.yk-st{z-index:2;position:absolute;top:10px;left:10px;font:700 12px/1 Inter,sans-serif;padding:6px 9px;border-radius:999px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.08);}
.yk-ok{color:var(--good);}.yk-info{color:var(--c1);}.yk-wait{color:var(--mid);}
.yk-body{padding:14px 16px 16px;display:flex;flex-direction:column;gap:6px;flex:1;}
.yk-name{font-size:16.5px;margin:0;}
.yk-name a{color:inherit;text-decoration:none;}
.yk-name a::after{content:"";position:absolute;inset:0;}
.yk-card{position:relative;}
.yk-name a:hover{color:var(--accent-dark);}
.yk-tr{font-size:12.5px;font-weight:600;color:var(--ink);}
.yk-blurb{font-size:13px;color:var(--ink-soft);margin:0;line-height:1.55;}
.yk-models{display:flex;flex-wrap:wrap;gap:6px;position:relative;z-index:1;}
.yk-models a{font-size:12px;font-weight:600;padding:5px 9px;border:1px solid var(--line-strong);border-radius:999px;color:var(--ink);text-decoration:none;}
.yk-wait-box{background:var(--accent-soft,#fff4ea);border-radius:10px;padding:10px 12px;font-size:13px;line-height:1.55;}
.yk-wait-box strong{display:block;margin-bottom:3px;}
.yk-wait-box p{margin:0;}
.yk-gnote{font-size:13.5px;color:var(--ink-soft);margin:-4px 0 14px;}
.yk-text{max-width:760px;margin-top:40px;line-height:1.7;font-size:15px;}
.yk-text h2{font-size:20px;margin:26px 0 8px;}
.yk-text p{margin:0 0 12px;}
.yk-alt{margin-top:auto;padding-top:10px;border-top:1px dashed var(--line);font-size:12.5px;color:var(--ink-soft);position:relative;z-index:1;}
.yk-alt a{color:var(--accent-dark);font-weight:600;}
.yk-news{display:flex;flex-direction:column;gap:4px;font-size:12.5px;position:relative;z-index:1;padding-top:8px;border-top:1px solid var(--line);}
.yk-news span{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--ink-soft);}
.yk-news a{color:var(--accent-dark);font-weight:600;line-height:1.4;text-decoration:none;}
.yk-news a:hover{text-decoration:underline;}
.yk-hide{display:none!important;}
@media(max-width:760px){.yk-next{grid-template-columns:1fr;}.yk-next-img{order:-1;min-height:170px;}.yk-next-txt{padding:22px 20px;}.yk-next h2{font-size:26px;}}`;

  const JS = `(function(){
var t=document.getElementById('ykTabs');if(!t)return;
function apply(c){document.querySelectorAll('.yk-card').forEach(function(e){e.classList.toggle('yk-hide',!!c&&e.getAttribute('data-cat')!==c);});
document.querySelectorAll('.yk-group').forEach(function(g){g.classList.toggle('yk-hide',!g.querySelector('.yk-card:not(.yk-hide)'));});}
t.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;[].forEach.call(t.children,function(x){x.classList.toggle('on',x===b);});apply(b.getAttribute('data-c'));});
var cd=document.querySelector('.yk-cd[data-date]');if(cd){var d=Math.round((new Date(cd.getAttribute('data-date')+'T00:00:00')-new Date(new Date().toDateString()))/864e5);
if(d>0){cd.querySelector('b').textContent=d;}else{cd.querySelector('b').textContent=d===0?'Bugün':'Geçti';cd.querySelector('span').textContent=d===0?'etkinlik günü':'sayfa yakında güncellenecek';}}
})();`;

  const html = `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Yakında Çıkacak Telefonlar ve Teknolojik Ürünler: Beklemeli mi? | TeknoVersus</title>
<meta name="description" content="Galaxy S27, iPhone 18, HONOR 700 ve duyurulan diğer ürünler ne zaman çıkacak? Türkiye durumu, resmî bilgi ile söylenti ayrımı ve beklemeli mi notu." />
<link rel="canonical" href="https://teknoversus.com.tr/yakinda-cikacak.html" />
<link rel="stylesheet" href="styles.css" />
<link rel="icon" href="/favicon.ico" sizes="any" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
<link rel="manifest" href="/manifest.json" />
<meta name="theme-color" content="#2B6CB0" />
<script type="application/ld+json">${JSON.stringify(listLd)}</script>
<style>${CSS}</style>
<!-- Google Analytics -->
<script src="/consent.js"></script>
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3653440823878417" crossorigin="anonymous"></script>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-Q14VG0SB56"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag("js", new Date());
  gtag("config", "G-Q14VG0SB56");
</script>
${ads.adHead()}
</head>
<body>

<header class="site">
  <div class="wrap nav">
    <div class="brand"><a href="index.html"><picture><source srcset="assets/logo-header.webp" type="image/webp"/><img src="assets/logo-header.png" class="brand-logo" alt="TeknoVersus logo" width="144" height="60" decoding="async"/></picture><span class="brand-text"><span class="tekno">TEKNO</span><span class="versus">VERSUS</span></span></a></div>
    <nav class="nav-links" id="navLinks">
      <a href="index.html">Anasayfa</a>
      <a href="haberler.html">Haberler</a>
      <a href="yakinda-cikacak.html">Yakında Çıkacak</a>
      <a href="karsilastirmalar.html" title="Tüm Karşılaştırmalar">Karşılaştırmalar</a>
      <a href="index.html#kategoriler">Katalog</a>
    </nav>
    <button class="burger" id="burgerBtn">☰</button>
  </div>
</header>

<main class="wrap yk">
  <div class="yk-head">
    <div>
      <h1 class="product-page-h1">Yakında Çıkacak Ürünler</h1>
      <p>Türkiye'de henüz satışa çıkmayan ama gündemde olan ürünler. Üreticinin duyurdukları ile söylentileri ayrı tuttuk ve her biri için beklemeye değer mi, yoksa bugün başka bir modele mi bakmalı, kısaca yazdık.</p>
    </div>
    <span class="yk-upd">Son güncelleme: ${updated}</span>
  </div>
${ads.adBanner('yakinda-ust')}
${spotlight}
${info.length ? `  <div class="yk-tabs" id="ykTabs" role="tablist" aria-label="Kategoriler">
    <button type="button" class="on" data-c="">Tümü <i>${info.length}</i></button>
${catList.map(c => `    <button type="button" data-c="${slugCat(c)}">${esc(c)} <i>${cats[c]}</i></button>`).join('\n')}
  </div>
${groups.map(g => `  <section class="yk-group">
    <h2>${esc(g.title)}</h2>
    <p class="yk-gnote">${esc(g.not)}</p>
    <div class="yk-grid">
${g.items.map(card).join('\n')}
    </div>
  </section>`).join('\n')}` : '  <p style="color:var(--ink-soft);">Şu an beklenen ürün yok. Yakında tekrar kontrol et.</p>'}
  <section class="yk-text">
    <h2>Yeni modeli beklemek ne zaman mantıklı?</h2>
    <p>Elindeki cihaz iş görüyorsa ve üretici tarihi açıkladıysa beklemek genelde kazandırır. Yeni modeli almasan bile bir önceki nesilde kampanya görme ihtimalin artar. Ortada yalnızca söylenti varsa alışverişi ona göre planlama, tarihler aylarca kayabiliyor.</p>
    <p>Cihazın bozulduysa ya da artık güncelleme almıyorsa beklemek yerine bugün satılan modellere bak. İlk çıkış haftasında fiyat çoğunlukla en yüksek seviyededir ve bağımsız incelemeler henüz yayımlanmamıştır.</p>
    <h2>Yurt dışında satılan ürünü getirtmek</h2>
    <p>Bir ürünün Çin'de ya da Avrupa'da satılıyor olması Türkiye'ye geleceği anlamına gelmez. Yurt dışından alınan telefonun burada kullanılması için IMEI kaydı ve harç gerekir. Türkiye distribütörünün garantisi de çoğu zaman bu cihazları kapsamaz. Çin sürümlerinde Türkçe dil desteği ve Google servisleri eksik olabilir.</p>
    <h2>Bu listeyi nasıl hazırlıyoruz?</h2>
    <p>Resmen duyurulanlar bölümüne yalnızca üreticinin kendisinin tanıttığı ürünleri alıyoruz. Diğer bölümdekiler sızıntı ve analist tahminlerine dayanıyor. Geri sayımı da sadece üreticinin açıkladığı günler için gösteriyoruz. Ürün Türkiye'de satışa çıktığında karttan kaldırıp kataloğa taşıyoruz.</p>
  </section>
</main>

<footer>
  <div class="wrap" style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-bottom:16px;">
    <a class="chip-filter" href="telefon.html" title="Telefon Karşılaştırma ve Fiyatları">Telefon</a>
    <a class="chip-filter" href="dizustu.html" title="Dizüstü Bilgisayar Karşılaştırma ve Fiyatları">Dizüstü</a>
    <a class="chip-filter" href="kulaklik.html" title="Kulaklık Karşılaştırma ve Fiyatları">Kulaklık</a>
    <a class="chip-filter" href="kamera.html" title="Kamera Karşılaştırma ve Fiyatları">Kamera</a>
    <a class="chip-filter" href="akilli-saat.html" title="Akıllı Saat Karşılaştırma ve Fiyatları">Akıllı Saat</a>
    <a class="chip-filter" href="tablet.html" title="Tablet Karşılaştırma ve Fiyatları">Tablet</a>
    <a class="chip-filter" href="televizyon.html" title="Televizyon Karşılaştırma ve Fiyatları">Televizyon</a>
  </div>
  <div class="wrap" style="text-align:center;margin-bottom:10px;font-size:12.5px;">
    <a href="hakkimizda.html" style="color:inherit;" title="Hakkımızda">Hakkımızda</a> · <a href="iletisim.html" style="color:inherit;">İletişim</a> · <a href="gizlilik-politikasi.html" style="color:inherit;" title="Gizlilik Politikası">Gizlilik Politikası</a> · <a href="kullanim-kosullari.html" style="color:inherit;">Kullanım Koşulları</a> · <a href="cerez-politikasi.html" style="color:inherit;">Çerez Politikası</a>
  </div>
  TeknoVersus, gerçek ürünlerle çalışan karşılaştırma kataloğu.
</footer>

<script>document.getElementById('burgerBtn').addEventListener('click', ()=> document.getElementById('navLinks').classList.toggle('open'));</script>
<script>${JS}</script>
${IMG_FALLBACK_SCRIPT}
</body>
</html>
`;
  fs.writeFileSync(path.join(rootDir, 'yakinda-cikacak.html'), html);
  console.log(`yakinda-cikacak.html oluşturuldu (${info.length} beklenen ürün, ${groups.length} grup).`);
}

module.exports = { generateUpcoming };
