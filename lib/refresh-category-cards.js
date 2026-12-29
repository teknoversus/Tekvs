const { releaseLabel } = require('./release-label');
// ============================================================
// TeknoVersus, kategori sayfalarındaki STATİK SEO kartlarını tazeler.
//
// SORUN: telefon.html, dizustu.html gibi kategori sayfaları generator
// tarafından üretilmiyor (elle bakımı yapılan statik dosyalar). İçlerindeki
// ürün kartları da statik HTML olarak gömülüydü ve aylar önceki veriyi
// taşıyordu: dolar cinsinden fiyatlar, eski skorlar, eksik ürünler.
//
// Gerçek kullanıcılar bunu görmüyordu çünkü category.js sayfa yüklenince
// mainGrid'i canlı veriyle değiştiriyor. Ama JS çalıştırmayan tarayıcılar ve
// bazı arama motoru botları statik hali görüyordu, yani SEO temeli bayattı.
//
// ÇÖZÜM: Bu modül <!-- KARTLAR_START --> ve <!-- KARTLAR_END --> işaretçileri
// arasını her build'de canlı veriyle yeniden yazar. İşaretçi tabanlı olduğu
// için tekrar tekrar çalıştırılabilir (idempotent).
// ============================================================
const { katalogAyi, telefonDurumu, ortaklikNotu } = require('./katalog-tarihi');
const fs = require('fs');
const path = require('path');

const SLUG_MAP = {
  'Telefon':'telefon', 'Dizüstü':'dizustu', 'Kulaklık':'kulaklik',
  'Kamera':'kamera', 'Akıllı Saat':'akilli-saat', 'Tablet':'tablet',
  'Televizyon':'televizyon'
};

function formatCardPrice(v){const s=String(v==null?'':v).trim();if(!/^[\d.,]+$/.test(s))return s;const t=/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)?s.replace(/\./g,'').replace(',','.'):s.replace(',','.');const n=parseFloat(t);if(!isFinite(n)||n<=0)return s;return Math.round(n).toLocaleString('tr-TR')+' TL';}
function esc(s){ return (s||'').toString().replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

// shared.js'teki affiliateLink() ile BİREBİR aynı mantık (27 Eylül 2026,
// Faz 13 kart birleştirme sırasında eklendi, statik SEO kartlarında
// "Satın Al" linki eksikti, bkz. kod denetimi bulguları).
const { affiliateLink } = require('./affiliate');
function slugify(name){
  const tr = {'ı':'i','İ':'i','ş':'s','Ş':'s','ğ':'g','Ğ':'g','ü':'u','Ü':'u','ö':'o','Ö':'o','ç':'c','Ç':'c'};
  return name.split('').map(ch => tr[ch] !== undefined ? tr[ch] : ch).join('')
    .toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
}

const puan = require('./puan');
// Markaya göre gruplanmış tam model listesi. Kapalı gelir (<details>), ama bağlantılar HTML'in içindedir.
function tumModeller(cat, items){
  const kac = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const { brandOf } = require('./generate-brand-pages'), g = new Map();
  items.forEach(p => { const m = brandOf(p) || 'Diğer'; if(!g.has(m)) g.set(m, []); g.get(m).push(p); });
  const sira = (a, b) => a.localeCompare(b, 'tr', { numeric: true });
  const grup = [...g.entries()].sort((a, b) => sira(a[0], b[0])).map(([m, l]) => `      <h3 style="font-size:14px;margin:14px 0 4px;">${kac(m)}</h3>
      <p style="font-size:13.5px;line-height:2;margin:0;">${l.sort((a, b) => sira(a.name, b.name)).map(p => `<a href="urun/${slugify(p.name)}-${p.id}.html">${kac(p.name)}</a>`).join(' · ')}</p>`).join('\n');
  return `  <!-- TUM_MODELLER_START -->
    <section id="tumModeller" style="margin:20px 0;">
      <h2 style="font-size:15px;margin:0 0 10px;">${kac(cat)} kategorisindeki bütün modeller</h2>
      <details>
        <summary style="cursor:pointer;font-size:14px;padding:6px 0;">Markaya göre ${items.length} modeli göster</summary>
${grup}
      </details>
    </section>
    <!-- TUM_MODELLER_END -->
`;
}

function refreshCategoryCards({ products, colorFor, fmtDate, computeScores, ICONS, rootDir, cardSpecEntries, kategoriKart }){
  const catalog = products.filter(p => !p.upcoming);
  const scores = computeScores(catalog);

  function scoreColor(s){
    if(s >= 70) return 'var(--good)';
    if(s >= 40) return 'var(--mid)';
    return 'var(--bad)';
  }

  function cardHTML(p, yeniMi){
    const color = colorFor(p.cat);
    const s = scores[p.id];
    const productHref = `urun/${slugify(p.name)}-${p.id}.html`;
    const entries = Object.entries(p.specs || {});
    const priceEntry = entries.find(([k]) => k === 'Fiyat (₺)');
    const priceText = priceEntry ? formatCardPrice(priceEntry[1]) : 'Fiyat bilgisi yok';
    // 6 Ekim 2026: shared.js'teki cardSpecEntries ile AYNI seçim (işlemci/RAM/ekran
    // kartı gibi öncelikli özellikler; "Belirtilmemiş" değerler atlanır). Fonksiyon
    // verilmediyse eski filtreye düşülür.
    const others = typeof cardSpecEntries === 'function'
      ? cardSpecEntries(p, 3)
      : entries.filter(([k,v]) => !/fiyat/i.test(k) && !/^\s*(belirtilmemiş|-|)\s*$/i.test(String(v)) && !/genişlik|uzunluk|kalınlık|piksel|çözünürlük|renk|konektör|güvenlik|bağlantı|hücresel|sim |flash|webcam|klavye|kamera sayısı/i.test(k)).slice(0,3);
    const specPills = others.map(([k,v]) => `<span class="spec-pill">${esc(k)}: ${esc(v)}</span>`).join('');

    return `  <div class="card">
    ${yeniMi ? '<span class="badge-new">YENİ</span>' : ''}
    <button class="fav-btn" onclick="event.stopPropagation(); toggleFavorite('${p.id}')" title="Favorilere ekle" aria-label="${esc(p.name)} ürününü favorilere ekle"><svg viewBox="0 0 24 24" fill="none" stroke="#57534e" stroke-width="1.6"><path d="M12 21s-7.2-4.6-10-9.1C.4 8.6 1.8 5 5.4 4.2 7.7 3.7 10 4.8 12 7c2-2.2 4.3-3.3 6.6-2.8C22.2 5 23.6 8.6 22 11.9 19.2 16.4 12 21 12 21z"/></svg></button>
    <div class="card-icon" style="background:${color}22;color:${color};">
      <svg width="24" height="24" viewBox="0 0 24 24">${ICONS[p.cat] || ''}</svg>
    </div>
    <div class="card-cat">${esc(p.cat)}${releaseLabel(p.addedAt) ? ' · ' + releaseLabel(p.addedAt) : ''}</div>
    <a class="card-name" href="${productHref}">${esc(p.name)}</a>
    ${puan.satir(p)}
    <div class="card-score-price">
      <span class="card-price${priceEntry?'':' card-price-empty'}">${esc(priceText)}</span>${puan.fiyatDurum(p) ? `<small class="fiyat-durum">${esc(puan.fiyatDurum(p))}</small>` : ''}
    </div>
    <div class="card-blurb">${esc(p.blurb || '')}</div>
    <div class="card-specs">${specPills}</div>
    <div class="card-actions">
      <a class="btn-card-primary" href="${productHref}">İncele →</a>
      <label class="compare-check" onclick="event.stopPropagation()">
        <input type="checkbox" aria-label="${esc(p.name)} ürününü karşılaştırmaya ekle" onchange="toggleSelect('${p.id}')" />
        Karşılaştır
      </label>
    </div>
    <div class="card-foot">
      <span class="view-count"></span>
      <a class="buy-link" href="${affiliateLink(p)}" target="_blank" rel="noopener sponsored" onclick="event.stopPropagation()">Satın Al →</a>
    </div>
  </div>`;
  }

  const PAGE_SIZE = 24;

  function paginationHTML(slug, page, totalPages){
    if(totalPages <= 1) return '';
    function pageUrl(n){ return n===1 ? `${slug}.html` : `${slug}-sayfa-${n}.html`; }
    function btn(n){
      return `<a class="page-btn${n===page?' active':''}" href="${pageUrl(n)}"${n===page?' aria-current="page"':''}>${n}</a>`;
    }
    let nums = [];
    for(let i=1;i<=totalPages;i++){
      if(i===1 || i===totalPages || Math.abs(i-page)<=1) nums.push(i);
      else if(nums[nums.length-1] !== '…') nums.push('…');
    }
    const numsHTML = nums.map(n => n==='…' ? `<span class="page-ellipsis">…</span>` : btn(n)).join('');
    const prevHTML = page > 1 ? `<a class="page-btn page-nav" href="${pageUrl(page-1)}" aria-label="Önceki sayfa">‹ Önceki</a>` : `<span class="page-btn page-nav" aria-disabled="true">‹ Önceki</span>`;
    const nextHTML = page < totalPages ? `<a class="page-btn page-nav" href="${pageUrl(page+1)}" aria-label="Sonraki sayfa">Sonraki ›</a>` : `<span class="page-btn page-nav" aria-disabled="true">Sonraki ›</span>`;
    return `${prevHTML}${numsHTML}${nextHTML}`;
  }

  let updated = 0;
  Object.entries(SLUG_MAP).forEach(([cat, slug]) => {
    const file = path.join(rootDir, `${slug}.html`);
    if(!fs.existsSync(file)) return;
    let baseHtml = fs.readFileSync(file, 'utf8');
    if(!baseHtml.includes('<!-- KARTLAR_START -->')) return; // işaretçi yoksa dokunma

    // Kategorinin ürünleri, skora göre azalan (kullanıcıya en alakalı sıra)
    const items = catalog.filter(p => p.cat === cat)
      .sort((a,b) => (scores[b.id] || 0) - (scores[a.id] || 0));

    const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
    const priceNote = `Fiyatlar ${katalogAyi(products)} itibarıyla`;

    // Faz 11C öncesinden kalan eski "sayfa-N" dosyalarını temizle (ürün
    // sayısı azalıp sayfa sayısı düştüyse orphan dosya kalmasın)
    let n = 2;
    while(fs.existsSync(path.join(rootDir, `${slug}-sayfa-${n}.html`))){
      fs.rmSync(path.join(rootDir, `${slug}-sayfa-${n}.html`));
      n++;
    }

    for(let page = 1; page <= totalPages; page++){
      const pageItems = items.slice((page-1)*PAGE_SIZE, page*PAGE_SIZE);
      // 26 Aralık 2026: kategori kartı tarayıcıyla aynı dosyadan (kategori-kart.js) üretilir.
      const cards = pageItems.map((p, i) => kategoriKart ? kategoriKart.kart(p, { perf: puan.detay(p).perf, fp: scores[p.id], onde: i < 3, url: `urun/${slugify(p.name)}-${p.id}.html` }) : cardHTML(p)).join('\n');
      if(kategoriKart){
        const yaz = (ad, ic) => { baseHtml = baseHtml.replace(new RegExp(`<!-- ${ad}_START -->[\\s\\S]*?<!-- ${ad}_END -->`), () => `<!-- ${ad}_START -->${ic}<!-- ${ad}_END -->`); };
        const fiyatli = items.filter(p => puan.fiyat(p).price != null).length;
        const css = fs.readFileSync(path.join(__dirname, 'kategori.css'), 'utf8').replace(/\n/g, '');
        yaz('KATEGORI_CSS', `<style>${css}</style>`);
        yaz('KAT_SAYI', `${items.length} model, ${fiyatli} tanesinin Türkiye fiyatı var.`);
        yaz('KAT_BUTCE', kategoriKart.butce(cat, items));
      }
      let html = baseHtml.replace(
        /<!-- KARTLAR_START -->[\s\S]*?<!-- KARTLAR_END -->/,
        `<!-- KARTLAR_START -->\n${cards}\n<!-- KARTLAR_END -->`
      );
      html = html.replace(/Fiyatlar [A-Za-zğüşıöçĞÜŞİÖÇ]+ \d{4} itibarıyla/, priceNote);
      html = html.replace(/<!-- KATALOG_DURUM_START -->[\s\S]*?<!-- KATALOG_DURUM_END -->/, m => {
        const blok = telefonDurumu(products);
        return blok ? `<!-- KATALOG_DURUM_START -->\n    ${blok}\n    <!-- KATALOG_DURUM_END -->` : m;
      });
      html = html.replace(/\n?[ \t]*<p class="ortaklik-notu"[\s\S]*?<\/p>/, '')
        .replace(/(\n[ \t]*)(<div class="grid" id="mainGrid">)/, (m, bosluk, grid) => `${bosluk}${ortaklikNotu('0 0 10px')}${bosluk}${grid}`);

      // Statik (JS'siz) pagination bağlantıları, client-side render bunun
      // üzerine yazar, ama JS çalışmayan tarayıcı/bot için erişilebilir kalır.
      html = html.replace(
        /<div id="paginationBox"[^>]*>[\s\S]*?<\/div>/,
        `<div id="paginationBox" class="pagination" role="navigation" aria-label="Sayfalama">${paginationHTML(slug, page, totalPages)}</div>`
      );

      if(page > 1){
        const pageUrl = `https://teknoversus.com.tr/${slug}-sayfa-${page}.html`;
        html = html.replace(/<link rel="canonical" href="[^"]*"\s*\/>/, `<link rel="canonical" href="${pageUrl}" />`);
        html = html.replace(/<title>([^<]*?)(\s*\|\s*TeknoVersus)?<\/title>/, (m, a, b) => `<title>${a} (Sayfa ${page})${b || ''}</title>`);
        html = html.replace(/(<meta name="description" content=")([^"]*)(")/, (m, a, d, c) => `${a}${d}${/[.!?]$/.test(d) ? '' : '.'} Sayfa ${page}.${c}`);
        fs.writeFileSync(path.join(rootDir, `${slug}-sayfa-${page}.html`), html);
      } else {
        // 29 Aralık 2026: kategorideki BÜTÜN modeller ilk HTML'de gerçek bağlantı olarak durur (kartların yalnız 24'ü sayfadaydı).
        html = html.replace(/\s*<!-- TUM_MODELLER_START -->[\s\S]*?<!-- TUM_MODELLER_END -->/, '');
        const k = html.lastIndexOf('</main>');
        if(k > 0) html = html.slice(0, k) + tumModeller(cat, items) + html.slice(k);
        fs.writeFileSync(file, html);
      }
    }
    updated++;
  });

  // ---- ANASAYFA (index.html) ----
  // Kategori sayfalarıyla aynı sorun burada da vardı: statik SEO kartları
  // aylar öncesinin verisini (dolar fiyatları, bozuk skorlar) taşıyordu.
  // Anasayfa sitenin en önemli sayfası olduğu için bu kartlar da her build'de
  // canlı veriyle tazeleniyor.
  const anaSayfa = path.join(rootDir, 'index.html');
  if(fs.existsSync(anaSayfa)){
    let html = fs.readFileSync(anaSayfa, 'utf8');
    let degisti = false;

    // "En Son Eklenen Yeni Ürünler" (anasayfanın en altı), en yeni 4 ürün
    if(html.includes('<!-- YENI_KARTLAR_START -->')){
      const yeniler = [...catalog]
        .sort((a,b) => String(b.addedAt||'').localeCompare(String(a.addedAt||'')))
        .slice(0, 4);
      html = html.replace(/<!-- YENI_KARTLAR_START -->[\s\S]*?<!-- YENI_KARTLAR_END -->/,
        `<!-- YENI_KARTLAR_START -->\n${yeniler.map(p => cardHTML(p, true)).join('\n')}\n<!-- YENI_KARTLAR_END -->`);
      degisti = true;
    }

    // Katalog, SADECE ilk sayfa kadar (PAGE_SIZE), skora göre azalan.
    // 27 Eylül 2026 düzeltmesi: önceden burada kataloğun TAMAMI (170+ ürün)
    // tek seferde statik HTML'e gömülüyordu, hem ilk sayfa boyutunu
    // şişiriyordu hem de anasayfanın kendi JS'inde (index.html <script>)
    // hiç sayfalama olmadığı için kullanıcı tarafında da aynı anda
    // yüzlerce kart DOM'a yazılıyordu. Artık anasayfanın kendi render()'ı
    // da (category.js'teki gibi) PAGE_SIZE kadarını gösterip geri kalanını
    // sayfa numaralarıyla sunuyor, bu yüzden statik SEO kopyası da aynı
    // ilk-sayfa görünümüyle sınırlı tutuluyor; eskiden burada bulunan
    // "Tümünü gör" (katalogFazlasi) gizli kart yığını ve butonu artık
    // gereksiz, bu yüzden üretilmiyor.
    if(html.includes('<!-- KATALOG_KARTLAR_START -->')){
      const hepsi = [...catalog].sort((a,b) => (scores[b.id]||0) - (scores[a.id]||0));
      const ilkSayfa = hepsi.slice(0, PAGE_SIZE);
      html = html.replace(/<!-- KATALOG_KARTLAR_START -->[\s\S]*?<!-- KATALOG_KARTLAR_END -->/,
        `<!-- KATALOG_KARTLAR_START -->\n${ilkSayfa.map(p => cardHTML(p, false)).join('\n')}\n<!-- KATALOG_KARTLAR_END -->`);
      degisti = true;
    }

    // "Katalogda Neler Var?" istatistik tablosu, kategori bazlı model
    // sayısı ve fiyat aralığı artık ELLE DEĞİL, gerçek katalogdan
    // hesaplanıyor. Önceki sabit "54" gibi rakamlar CSV/admin panelinden
    // yapılan her değişiklikte YANLIŞ kalıyordu; artık her build'de
    // otomatik güncelleniyor. SADECE normal (upcoming=false) ürünler
    // sayılıyor, "yakında çıkacak" ürünler henüz satılamadığı için
    // kategori sayfalarında da gösterilmiyor, aynı mantık burada da geçerli.
    if(html.includes('<!-- ISTATISTIK_TABLO_START -->')){
      const CAT_LINKS = {
        'Telefon':'telefon.html', 'Dizüstü':'dizustu.html', 'Tablet':'tablet.html',
        'Kulaklık':'kulaklik.html', 'Akıllı Saat':'akilli-saat.html',
        'Televizyon':'televizyon.html', 'Kamera':'kamera.html'
      };
      const catStats = Object.keys(CAT_LINKS).map(cat => {
        const urunler = catalog.filter(p => p.cat === cat);
        const fiyatlar = urunler
          .map(p => parseFloat(String(p.specs['Fiyat (₺)']||'').replace(/[^\d.]/g,'')))
          .filter(v => !isNaN(v) && v > 0);
        const min = fiyatlar.length ? Math.min(...fiyatlar) : 0;
        const max = fiyatlar.length ? Math.max(...fiyatlar) : 0;
        const tl = n => Math.round(n).toLocaleString('tr-TR');
        return { cat, href: CAT_LINKS[cat], sayi: urunler.length, aralik: fiyatlar.length ? `${tl(min)}, ${tl(max)} ₺` : '—' };
      }).sort((a,b) => b.sayi - a.sayi);

      const rows = catStats.map((s,i) => `    <tr${i===catStats.length-1?'':' style="border-bottom:1px solid var(--line);"'}><td style="padding:7px 10px 7px 0;"><a href="${s.href}">${s.cat === 'Dizüstü' ? 'Dizüstü Bilgisayar' : s.cat}</a></td><td style="padding:7px 10px;">${s.sayi}</td><td style="padding:7px 0;">${s.aralik}</td></tr>`).join('\n');
      const toplamUrun = catStats.reduce((a,s) => a+s.sayi, 0);

      // Toplam ürün sayısı: gövdedeki sayaç + meta/JSON-LD açıklamaları. Eskiden
      // yalnızca düz metin deseni aranıyordu; sayaç <span id="catalogTotalCount">
      // içine alındıktan sonra desen eşleşmiyor, meta açıklamalardaki sayı da
      // elle yazılmış eski değerde (816) kalıyordu, tablo ile toplam tutmuyordu.
      html = html.replace(
        /TeknoVersus kataloğunda 7 kategoride \d+ ürün bulunuyor\./,
        `TeknoVersus kataloğunda 7 kategoride ${toplamUrun} ürün bulunuyor.`
      );
      html = html.replace(/(<span id="catalogTotalCount">)\d+(<\/span>)/, `$1${toplamUrun}$2`);
      html = html.replace(/\b\d+ (teknoloji ürün(?:ünü|ü))/g, `${toplamUrun} $1`);
      html = html.replace(
        /<!-- ISTATISTIK_TABLO_START -->[\s\S]*?<tbody>[\s\S]*?<\/tbody>/,
        (m) => m.replace(/<tbody>[\s\S]*?<\/tbody>/, `<tbody>\n${rows}\n  </tbody>`)
      );
      degisti = true;
    }

    // Toplam ürün sayısı (meta, OG, Twitter, JSON-LD): anasayfa yeniden
    // tasarlandıktan sonra ISTATISTIK_TABLO işaretçisi kalmadı; bu yüzden
    // yukarıdaki blok çalışmıyor ve açıklamalar eski "816" değerinde takılıydı.
    // Sayı artık işaretçiden bağımsız olarak canlı kataloğdan yazılıyor.
    {
      const toplam = catalog.filter(p => !p.upcoming).length;
      const once = html;
      html = html.replace(/\b\d+( teknoloji ürün(?:ünü|ü))/g, `${toplam}$1`);
      if(html !== once) degisti = true;
    }

    if(degisti){
      html = html.replace(/Fiyatlar [A-Za-zğüşıöçĞÜŞİÖÇ]+ \d{4} itibarıyla/,
        `Fiyatlar ${katalogAyi(products)} itibarıyla`);
      fs.writeFileSync(anaSayfa, html);
      console.log('Anasayfanın statik SEO kartları ve istatistik tablosu canlı veriyle tazelendi.');
    }
  }

  console.log(`${updated} kategori sayfasının statik SEO kartları canlı veriyle tazelendi.`);

  // ============================================================
  // Faz 7E: llms.txt'deki DEĞİŞKEN sayıları (ürün sayısı, karşılaştırma
  // sayısı, ürün URL örneği) build zamanında GERÇEK verilerden günceller.
  // Sabit metin (rehber linkleri, açıklamalar, affiliate bilgisi) hiç
  // dokunulmadan kalır.
  //
  // Faz 7E-1 DÜZELTMESİ: Önceki tasarımda TEK bir "LLMS_STATS_START/END"
  // marker'ı 4 farklı yerde SIRAYLA dolduruluyordu, marker'ların
  // llms.txt içinde yer değiştirmesi/eklenmesi durumunda yanlış değerin
  // yanlış yere yazılması riski taşıyordu. Artık her veri türü kendi
  // BAĞIMSIZ, isme dayalı marker'ını kullanıyor, sıra önemli değil:
  //   - LLMS_PRODUCT_COUNT_START/END  → ürün sayısı (2 yerde geçer, hep aynı değer)
  //   - LLMS_COMPARISON_COUNT_START/END → karşılaştırma sayısı
  //   - LLMS_PRODUCT_URL_START/END → gerçek ürün URL örneği
  // ============================================================
  const llmsPath = path.join(rootDir, 'llms.txt');
  if(fs.existsSync(llmsPath)){
    let llmsHtml = fs.readFileSync(llmsPath, 'utf8');

    const toplamUrun = catalog.length;
    let karsSayisi = 0;
    const karsDir = path.join(rootDir, 'karsilastir');
    if(fs.existsSync(karsDir)){
      karsSayisi = fs.readdirSync(karsDir).filter(f => f.endsWith('.html')).length;
    }
    // Gerçek, çalışan bir ürün URL'si, mevcut productSlug mantığıyla
    // BİREBİR aynı (slugify(isim) + '-' + id), uydurma değil.
    // ÖNCELİKLE fiyatı olan VE gerçekten oluşturulmuş bir HTML dosyasına
    // karşılık gelen bir ürün seçiliyor.
    const urunDosyaVarMi = (urun) => {
      const yol = path.join(rootDir, 'urun', `${slugify(urun.name)}-${urun.id}.html`);
      return fs.existsSync(yol);
    };
    let ornekUrun = catalog.find(p => p.specs && p.specs['Fiyat (₺)'] && urunDosyaVarMi(p));
    if(!ornekUrun) ornekUrun = catalog.find(p => urunDosyaVarMi(p)); // fiyatlı yoksa, en azından dosyası var olan
    if(!ornekUrun) ornekUrun = catalog[0]; // hiçbiri yoksa (ör. izole testte urun/ klasörü hiç yoksa) son çare
    const ornekUrl = ornekUrun ? `${slugify(ornekUrun.name)}-${ornekUrun.id}.html` : '[ürün-slug].html';

    const degistir = (isim, deger) => {
      const re = new RegExp(`<!-- ${isim}_START -->[\\s\\S]*?<!-- ${isim}_END -->`, 'g');
      llmsHtml = llmsHtml.replace(re, `<!-- ${isim}_START -->${deger}<!-- ${isim}_END -->`);
    };
    degistir('LLMS_PRODUCT_COUNT', `${toplamUrun}+`);
    degistir('LLMS_COMPARISON_COUNT', `${karsSayisi}+`);
    degistir('LLMS_PRODUCT_URL', ornekUrl);

    // Encoding açıkça UTF-8 belirtiliyor (Node'un varsayılanıyla aynı,
    // ama niyeti netleştirmek ve ileride yanlışlıkla değişmesini
    // önlemek için açık yazım tercih edildi).
    fs.writeFileSync(llmsPath, llmsHtml, 'utf8');
    console.log(`llms.txt güncellendi: ${toplamUrun} ürün, ${karsSayisi} karşılaştırma, örnek URL: /urun/${ornekUrl}`);
  } else {
    console.log('llms.txt bulunamadı, atlandı (bu build\'e özgü olabilir).');
  }

  return updated;
}

module.exports = { refreshCategoryCards };
