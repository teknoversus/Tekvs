// ============================================================
// TeknoVersus — trafik almayan otomatik sayfaları noindex yapma.
//
// 20 Kasım 2026 analizi: sitemap'teki 4.157 URL'nin ~%94'ü veriden otomatik
// üretilmiş sayfa (ürün, inceleme, karşılaştırma, marka-vs-marka). AdSense'in
// "düşük değerli içerik" reddinin en olası nedeni bu oran. Bu adım, son 3 ayda
// Google'dan hiç trafik almamış otomatik sayfaları "noindex, follow" yapıp
// sitemap'ten çıkarır. Sayfalar sitede kalır, linkler çalışır; yalnızca
// Google'a "bunları değerlendirme" denir.
//
// ASLA dokunulmayanlar:
//   - lib/gsc-trafik-sayfalar.txt (inceleme/urun/marka-karsilastir: ≥1 tıklama veya ≥20 gösterim)
//   - lib/gsc-korunan-sayfalar.txt (karşılaştırma: ilk 1000, gösterime göre)
//   - lib/acik-karsilastirma.txt (elle açılan karşılaştırmalar)
//   - Ana sayfadan link verilen karşılaştırmalar
//   - Editör değerlendirmesi olan sayfalar (class="editor-review")
//   - Son YENI_GUN gün içinde çıkmış (addedAt) ürünlere ait/link veren sayfalar
//     (henüz trafik birikmemiş olabilirler)
//
// build.js'te sitemap bölünmeden HEMEN ÖNCE çalışmalı.
// ============================================================
const fs = require('fs');
const path = require('path');
const { productIndexable } = require('./spec-utils');

// ============================================================
// 6 Aralık 2026 (Faz 5 / P1-3): KATEGORİ BAZLI KADEMELİ AÇILIŞ.
// Buradaki kategorilerde, kalite eşiğini (spec-utils.productIndexable: en az 8
// gerçek özellik + fiyat) geçen ÜRÜN sayfaları trafik şartı aranmadan indekste
// kalır. Yalnızca urun/ sayfaları — inceleme, karşılaştırma ve hub sayfalarında
// trafik şartı aynen sürer. Plan: önce Telefon; 4 hafta Search Console
// (indekslenen sayfa, gösterim, "taranıyor ama dizine eklenmedi" oranı) ve
// AdSense izlenir; sorun yoksa sıradaki kategori (Dizüstü, Tablet) eklenir.
// Geri almak için kategoriyi bu listeden çıkarmak yeter.
// ============================================================
const KALITE_ILE_ACIK_KATEGORILER = ['Telefon', 'Dizüstü', 'Kulaklık'];

const TURLER = ['urun', 'inceleme', 'marka-karsilastir', 'karsilastir', 'marka', 'liste', 'kategori'];
// Hub sayfaları (marka/liste/kategori) yalnızca trafiksiz VE az ürünlü ise kapatılır.
const HUB_TURLER = ['marka', 'liste', 'kategori'];
const HUB_MIN_URUN = 8;
const YENI_GUN = 30; // addedAt çoğu üründe katalog'a eklenme tarihi (Eylül-Ekim 2026 toplu içe aktarım); 120 gün neredeyse tüm kataloğu koruyordu.

function readList(file){
  if(!fs.existsSync(file)) return [];
  return fs.readFileSync(file, 'utf8').split('\n')
    .map(l => l.trim()).filter(l => l && !l.startsWith('#'))
    .map(l => l.split('\t')[0]);
}

function setRobotsNoindex(html){
  const tag = '<meta name="robots" content="noindex, follow" />';
  if(/<meta\s+name="robots"[^>]*>/i.test(html)) return html.replace(/<meta\s+name="robots"[^>]*>/i, tag);
  return html.replace(/<head([^>]*)>/i, m => `${m}\n${tag}`);
}

function applyTrafficNoindex({ rootDir, products, productSlug }){
  const sitemapPath = path.join(rootDir, 'sitemap.xml');
  if(!fs.existsSync(sitemapPath)){ console.warn('UYARI: trafik-noindex — sitemap.xml yok, atlanıyor.'); return; }

  const korunan = new Set(readList(path.join(__dirname, 'gsc-trafik-sayfalar.txt')));
  readList(path.join(__dirname, 'gsc-korunan-sayfalar.txt')).forEach(n => korunan.add('karsilastir/' + n));
  readList(path.join(__dirname, 'acik-karsilastirma.txt')).forEach(n => korunan.add('karsilastir/' + n));
  // 22 Aralık 2026: ana sayfada öne çıkarılan karşılaştırmalar trafik şartından muaf
  // (iPhone 17 Pro vs S26 Ultra ana sayfadan linkliyken noindex'ti). Kalite eşiğini
  // geçemeyen sayfa zaten sitemap'te olmadığı için bu koruma onu indekse açmaz.
  const anaSayfa = path.join(rootDir, 'index.html');
  if(fs.existsSync(anaSayfa)){
    for(const m of fs.readFileSync(anaSayfa, 'utf8').matchAll(/href="\/?(karsilastir\/[^"#?]+\.html)"/g)) korunan.add(m[1]);
  }
  // Elle noindex listesi: korumaların hepsinden önce uygulanır.
  const zorla = new Set(readList(path.join(__dirname, 'zorla-noindex.txt')));
  let zorlaSayac = 0;

  const sinir = Date.now() - YENI_GUN * 864e5;
  const yeniSluglar = new Set(products
    .filter(p => !p.upcoming && p.addedAt && new Date(p.addedAt).getTime() >= sinir)
    .map(p => productSlug(p)));

  // urun/<slug>.html -> ürün (kategori açılışı ve resmî duyurulu yakında ürünler için)
  const urunBySlug = new Map(products.map(p => [productSlug(p), p]));
  let kategoriAcik = 0, duyuruAcik = 0;

  const xml = fs.readFileSync(sitemapPath, 'utf8');
  const sayac = {};
  TURLER.forEach(t => sayac[t] = { toplam: 0, noindex: 0 });

  const yeniXml = xml.replace(/<url>[\s\S]*?<\/url>\s*/g, block => {
    const loc = (block.match(/<loc>([^<]*)<\/loc>/) || [])[1] || '';
    const rel = loc.replace(/^https?:\/\/[^/]+\//, '');
    if(zorla.has(rel)){
      const zf = path.join(rootDir, rel);
      if(fs.existsSync(zf)){ fs.writeFileSync(zf, setRobotsNoindex(fs.readFileSync(zf, 'utf8'))); zorlaSayac++; }
      return '';
    }
    const tur = rel.split('/')[0];
    if(!TURLER.includes(tur) || rel.split('/').length !== 2) return block;
    sayac[tur].toplam++;
    const file = path.join(rootDir, rel);
    if(!fs.existsSync(file)) return block;
    const html = fs.readFileSync(file, 'utf8');
    if(html.includes('class="editor-review')) return block;
    // 23 Aralık 2026 (AdSense "düşük değerli içerik"): elle yazılmış değerlendirmesi olmayan
    // karşılaştırma, trafik koruma listesinde olsa bile noindex. Açmak için lib/editorial/
    // karsilastir.json ya da marka-karsilastir.json'a metin yazmak yeterli.
    if(tur === 'karsilastir' || tur === 'marka-karsilastir'){
      fs.writeFileSync(file, setRobotsNoindex(html));
      sayac[tur].noindex++;
      return '';
    }
    if(korunan.has(rel)) return block;

    if(HUB_TURLER.includes(tur)){
      const ana = html.slice(Math.max(0, html.indexOf('<main')));
      const urunSayisi = new Set([...ana.matchAll(/urun\/([^"'#?/]+)\.html/g)].map(m => m[1])).size;
      if(urunSayisi >= HUB_MIN_URUN) return block;
    }
    const ad = rel.split('/')[1].replace(/\.html$/, '');
    if(tur === 'urun' && yeniSluglar.has(ad)) return block;
    if(tur === 'urun'){
      const up = urunBySlug.get(ad);
      // Resmî duyurulu "yakında" ürün: lansman dönemi, trafik henüz birikmemiştir.
      if(up && up.upcoming && productIndexable(up, { allowAnnounced: true })){ duyuruAcik++; return block; }
      if(up && !up.upcoming && KALITE_ILE_ACIK_KATEGORILER.includes(up.cat) && productIndexable(up)){ kategoriAcik++; return block; }
    }
    if(tur === 'inceleme' && yeniSluglar.has(ad.replace(/-inceleme$/, ''))) return block;

    fs.writeFileSync(file, setRobotsNoindex(html));
    sayac[tur].noindex++;
    return '';
  });

  fs.writeFileSync(sitemapPath, yeniXml);
  // Sitemap'te olmayan ama elle listelenen sayfalar da noindex olsun.
  zorla.forEach(rel => {
    const zf = path.join(rootDir, rel);
    if(!fs.existsSync(zf)) return;
    const h = fs.readFileSync(zf, 'utf8');
    if(/<meta\s+name="robots"\s+content="noindex/i.test(h)) return;
    fs.writeFileSync(zf, setRobotsNoindex(h)); zorlaSayac++;
  });
  const ozet = TURLER.map(t => `${t}: ${sayac[t].noindex}/${sayac[t].toplam}`).join(', ');
  console.log(`→ Trafiksiz otomatik sayfalar noindex yapıldı ve sitemap'ten çıkarıldı (${ozet}). Yeni ürün sınırı: ${YENI_GUN} gün, ${yeniSluglar.size} yeni ürün korundu. Elle noindex: ${zorlaSayac}. Kalite eşiğiyle açık (${KALITE_ILE_ACIK_KATEGORILER.join(', ')}): ${kategoriAcik} ürün; resmî duyurulu yakında: ${duyuruAcik}.`);
}

module.exports = { applyTrafficNoindex };
