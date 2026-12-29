// ============================================================
// Ana sayfanın üst bölümü: "Bütçe çubuğu" (29 Aralık 2026).
// Ziyaretçi kategori ve bütçe seçer; başlık, model sayısı ve bütçeye sığan
// en yüksek teknik performans puanlı üç ürün buna göre değişir.
// Yalnızca güncel fiyatlı (fiyatBilgisi: current) ve puanı hesaplanmış ürünler sayılır.
// İlk görünüm HTML'de hazır gelir; JS kapalıyken de üç ürün ve bağlantıları durur.
// kart() hem burada hem tarayıcıda aynı kaynaktan çalışır (toString ile sayfaya yazılır).
// ============================================================
const puan = require('./puan');

// adim: bir çubuğun TL genişliği (12 çubuk), ilk: açılışta seçili çubuk (0'dan başlar)
const KATEGORILER = [
  { cat: 'Telefon', ad: 'Telefon', cumle: 'telefon', url: 'telefon.html', cok: 'telefonları', adim: 10000, ilk: 3 },
  { cat: 'Televizyon', ad: 'Televizyon', cumle: 'televizyon', url: 'televizyon.html', cok: 'televizyonları', adim: 10000, ilk: 4 },
  { cat: 'Dizüstü', ad: 'Dizüstü', cumle: 'laptop', url: 'dizustu.html', cok: 'laptopları', adim: 15000, ilk: 4 },
  { cat: 'Tablet', ad: 'Tablet', cumle: 'tablet', url: 'tablet.html', cok: 'tabletleri', adim: 5000, ilk: 4 },
  { cat: 'Kulaklık', ad: 'Kulaklık', cumle: 'kulaklık', url: 'kulaklik.html', cok: 'kulaklıkları', adim: 2000, ilk: 2 },
  { cat: 'Akıllı Saat', ad: 'Akıllı saat', cumle: 'akıllı saat', url: 'akilli-saat.html', cok: 'akıllı saatleri', adim: 4000, ilk: 3 },
  { cat: 'Kamera', ad: 'Kamera', cumle: 'kamera', url: 'kamera.html', cok: 'kameraları', adim: 15000, ilk: 3 },
];
const CUBUK = 12;

const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const tl = n => Math.round(n).toLocaleString('tr-TR') + ' TL';

// u = [ad, adres, fiyat, teknik performans, fiyat/performans, görsel, genişlik, yükseklik]
function kart(u, sira, ilkCizim, esc, tl){
  return '<a class="bt-u" href="' + esc(u[1]) + '"><span class="bt-g">' + (u[5] ? '<img src="' + esc(u[5]) + '" alt="" width="' + u[6] + '" height="' + u[7] + '"' + (ilkCizim && sira === 0 ? ' fetchpriority="high"' : '') + ' decoding="async">' : '') + '</span>'
    + '<span class="bt-t">' + (sira === 0 ? '<span class="bt-e">Bütçedeki en yüksek puan</span>' : '')
    + '<b>' + esc(u[0]) + '</b><strong>' + tl(u[2]) + '</strong>'
    + '<span class="bt-p">Teknik performans <i>' + u[3] + '</i></span><span class="bt-p bt-fp">Fiyat/performans <i>' + u[4] + '</i></span></span></a>';
}

// Aynı ürünün iki kaydı ya da neredeyse aynı adı ilk üçte iki kez görünmesin.
const adAnahtari = ad => ad.toLocaleLowerCase('tr-TR').replace(/\b(samsung|xiaomi|apple|honor|redmi|edition|papermatte)\b/g, '').replace(/[^a-z0-9ğüşıöç+]+/g, ' ').trim();

function butceVerisi({ products, productSlug, exists }){
  const urunler = [], sira = new Map(), kategoriler = [];
  for(const k of KATEGORILER){
    const list = products.filter(p => p.cat === k.cat && !p.upcoming).map(p => {
      const f = puan.fiyat(p), d = puan.detay(p);
      return { p, f: f.price, ok: f.price && f.price_status === 'current' && d.perf != null && d.value != null, perf: d.perf, val: d.value };
    }).filter(x => x.ok && exists(`urun/${productSlug(x.p)}.html`));
    if(list.length < 12 || !exists(k.url)) continue;
    list.sort((a, b) => b.perf - a.perf || a.f - b.f || String(a.p.id).localeCompare(String(b.p.id)));
    const h = [], n = [], r = [];
    for(let i = 0; i < CUBUK; i++){
      const ust = (i + 1) * k.adim;
      h.push(list.filter(x => x.f > i * k.adim && x.f <= ust).length);
      n.push(list.filter(x => x.f <= ust).length);
      const secilen = [], adlar = new Set();
      for(const x of list){
        if(x.f > ust) continue;
        const ad = adAnahtari(x.p.name);
        if(adlar.has(ad)) continue;
        adlar.add(ad);
        if(!sira.has(x.p.id)){
          const g = x.p.gorsel;
          sira.set(x.p.id, urunler.length);
          urunler.push([x.p.name, `urun/${productSlug(x.p)}.html`, Math.round(x.f), Math.round(x.perf), Math.round(x.val), g ? g.u : '', g ? g.w : 0, g ? g.h : 0]);
        }
        secilen.push(sira.get(x.p.id));
        if(secilen.length === 3) break;
      }
      r.push(secilen);
    }
    kategoriler.push({ ad: k.ad, c: k.cumle, url: k.url, cok: k.cok, s: k.adim, i: k.ilk, h, n, r });
  }
  return { u: urunler, k: kategoriler };
}

// Tarayıcıda çalışır. Kendi başına yeterli olmalı: dışarıdan yalnızca kart, esc ve tl alır.
function istemci(kart, esc, tl){
  var kok = document.getElementById('butce'), V = JSON.parse(document.getElementById('butceVeri').textContent);
  var $ = function(s){ return kok.querySelector(s); }, hepsi = function(s){ return [].slice.call(kok.querySelectorAll(s)); };
  var aralik = $('#btAralik'), sekmeler = hepsi('.bt-kat button'), cubuklar = hepsi('.bt-c span'), etiketler = hepsi('.bt-x span'), k = 0, olcum = null;
  function bin(x){ return (x / 1000).toLocaleString('tr-TR'); }
  function ciz(olc){
    var K = V.k[k], b = +aralik.value, mx = Math.max.apply(null, K.h), butce = tl((b + 1) * K.s);
    $('#btTutar').textContent = butce; $('#btAd').textContent = K.c; $('#btSayi').textContent = K.n[b] + ' model';
    aralik.setAttribute('aria-valuetext', butce + ', ' + K.n[b] + ' model');
    cubuklar.forEach(function(c, i){ c.style.height = (K.h[i] ? Math.max(5, Math.round(K.h[i] / mx * 100)) : 1.5) + '%'; c.className = i <= b ? 'on' : ''; });
    etiketler.forEach(function(e, i){ e.textContent = bin((i + 1) * K.s); e.className = i === b ? 'on' : ''; });
    $('#btListe').innerHTML = K.r[b].length ? K.r[b].map(function(u, i){ return kart(V.u[u], i, false, esc, tl); }).join('') : '<p class="bt-bos">Bu bütçede fiyatı güncel ürün yok. Çubuğu sağa kaydır.</p>';
    var t = $('#btTum'); t.href = K.url; t.textContent = 'Bütün ' + K.cok + ' gör';
    if(olc){ clearTimeout(olcum); olcum = setTimeout(function(){ try{ if(typeof gtag === 'function') gtag('event', 'home_budget', { category: K.ad, budget: (b + 1) * K.s }); }catch(e){} }, 1200); }
  }
  sekmeler.forEach(function(s, i){ s.addEventListener('click', function(){ k = i; sekmeler.forEach(function(x, j){ x.setAttribute('aria-pressed', i === j ? 'true' : 'false'); }); aralik.value = V.k[i].i; ciz(true); }); });
  aralik.addEventListener('input', function(){ ciz(true); });
  hepsi('.bt-c>i').forEach(function(c, i){ c.addEventListener('click', function(){ aralik.value = i; ciz(true); }); });
  if(+aralik.value !== V.k[0].i) ciz(false); // geri tuşunda tarayıcının hatırladığı değer
}

function butceHtml(ctx){
  const V = butceVerisi(ctx), K = V.k[0];
  const ara = `<form class="bt-ara" id="homeSearch" role="search" autocomplete="off">
        <label for="homeSearchInput" class="bt-gizli">Ürün ara</label>
        <input id="homeSearchInput" type="search" name="q" placeholder="Model ara: iPhone 17" />
        <button type="submit" aria-label="Ara"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="9" r="6"/><path d="M13.5 13.5 18 18"/></svg></button>
      </form>`;
  const sonuc = '<div class="tvh-results" id="homeResults" hidden aria-live="polite"></div>';
  const ust = '<span class="bt-h0">Telefon, televizyon ve laptop karşılaştırma</span>';
  // Güncel fiyatlı ürün kalmazsa bölüm boş çubuk göstermez, yalnızca başlık ve arama kalır.
  if(!K || !K.r[K.i].length) return { html: `
<section class="bt" id="butce"><div class="wrap"><div class="bt-ust">${ara}</div>${sonuc}
  <h1>${ust}Hangisini alsam?</h1></div></section>
`, urun: 0, kategori: 0 };
  const b = K.i, mx = Math.max(...K.h), butce = tl((b + 1) * K.s);
  const html = `
<section class="bt" id="butce" aria-labelledby="btBaslik">
  <div class="wrap">
    <div class="bt-ust">
      <div class="bt-kat" role="group" aria-label="Kategori">${V.k.map((x, i) => `<button type="button" aria-pressed="${i === 0}">${esc(x.ad)}</button>`).join('')}</div>
      ${ara}
    </div>
    ${sonuc}
    <div class="bt-orta">
      <div>
        <h1 id="btBaslik">${ust}<span id="btTutar">${butce}</span> ile alabileceğin en iyi <span id="btAd">${esc(K.c)}</span></h1>
        <p class="bt-lead">Bu bütçeye <b id="btSayi">${K.n[b]} model</b> sığıyor. Çubuğu kaydır, aşağıdaki üç ürün değişsin.</p>
      </div>
      <div class="bt-graf">
        <p id="btAcik">Hangi fiyatta kaç model var (bin TL)</p>
        <div class="bt-c" aria-hidden="true">${K.h.map((x, i) => `<i><span${i <= b ? ' class="on"' : ''} style="height:${x ? Math.max(5, Math.round(x / mx * 100)) : 1.5}%"></span></i>`).join('')}</div>
        <input type="range" id="btAralik" min="0" max="${CUBUK - 1}" step="1" value="${b}" aria-label="Bütçe" aria-describedby="btAcik" aria-valuetext="${butce}, ${K.n[b]} model">
        <div class="bt-x" aria-hidden="true">${K.h.map((x, i) => `<span${i === b ? ' class="on"' : ''}>${((i + 1) * K.s / 1000).toLocaleString('tr-TR')}</span>`).join('')}</div>
      </div>
    </div>
    <div class="bt-liste" id="btListe">${K.r[b].map((u, i) => kart(V.u[u], i, true, esc, tl)).join('')}</div>
    <p class="bt-not"><span>Sıralama <a href="puanlama-yontemi.html">teknik performans puanına</a> göre. Yalnızca fiyatını yakında kontrol ettiğimiz modeller sayılır.</span><a class="bt-tum" id="btTum" href="${K.url}">Bütün ${esc(K.cok)} gör</a></p>
  </div>
  <script type="application/json" id="butceVeri">${JSON.stringify(V).replace(/</g, '\\u003c')}</script>
  <script>(${istemci})(${kart},function(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');},function(n){return Math.round(n).toLocaleString('tr-TR')+' TL';});</script>
</section>
`;
  return { html, urun: V.u.length, kategori: V.k.length };
}

module.exports = { butceHtml, butceVerisi, KATEGORILER, CUBUK };
