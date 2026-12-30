// ============================================================
// TeknoVersus, "X vs Y" karşılaştırma sayfası üretimi.
// generate-site.js ile aynı tasarım/şablon dilini kullanır.
//
// ÖNEMLİ TASARIM KARARI: Kategorideki HER ürünü birbiriyle eşleştirmez
// (n*(n-1)/2 patlaması + anlamsız eşleşmeler + Google'da "thin content"
// riski). Bunun yerine her ürünü sadece fiyat/performans skoruna göre
// EN YAKIN `neighborCount` komşusuyla eşleştirir, gerçekten "hangisini
// alsam" diye aranabilecek, anlamlı çiftler üretir.
// ============================================================
const puan = require('./puan');
const { tabloyaBol } = require('./kamera-ayristir');
const fs = require('fs');
const { specValueMissing, comparisonIndexable } = require('./spec-utils');
const path = require('path');
const pageTools = require('./page-tools');
const specTable = require('./spec-table');
const { ortaklikNotu } = require('./katalog-tarihi');
// Fotoğraf yüklenemezse SVG yedeğine düşen küçük betik (lib/generate-site.js).
const { IMG_FALLBACK_SCRIPT } = require('./page-tools');
const crypto = require('crypto');

const SLUG_MAP = {
  'Telefon':'telefon', 'Dizüstü':'dizustu', 'Kulaklık':'kulaklik',
  'Kamera':'kamera', 'Akıllı Saat':'akilli-saat', 'Tablet':'tablet',
  'Televizyon':'televizyon'
};

// BUG DÜZELTMESİ (27 Eylül 2026): Bu esc() sadece " işaretini kaçırıyordu;
// kod tabanındaki diğer 11 esc() implementasyonu (refresh-category-cards.js,
// generate-reviews.js, vb.) &, <, > karakterlerini de kaçırıyor. Supabase'den
// gelen serbest metinde (ürün adı/blurb) < veya > geçerse bu, karşılaştırma
// sayfalarında HTML enjeksiyonuna yol açabilirdi, artık diğerleriyle tutarlı.
function esc(s){ return (s||'').toString().replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

// ============================================================
// ÇİFT SEÇİMİ İÇİN ESKİ (LEGACY) SKOR, URL kalıcılığı
// 5 Ekim 2026'da fiyat/performans skoru ağırlıklı yönteme geçti (shared.js →
// computeScores). Karşılaştırma ÇİFTLERİ ise skor komşuluğuna göre seçildiği
// için, çift seçiminde yeni skor kullanılsaydı neredeyse TÜM komşu çiftleri
// değişir, bugüne kadar üretilmiş ve Google'ın indekslediği karşılaştırma
// URL'lerinin çoğu bir gecede silinip 404 verirdi (bkz. aşağıdaki LEGACY_PAIRS
// notu, fiyat güncellemesinde bile 84 sayfa birden kırılmıştı).
//
// Bu yüzden HANGİ çiftlerin sayfası olacağı, 5 Ekim 2026 öncesi formülün
// birebir kopyasıyla belirlenmeye devam ediyor. Sayfalarda GÖSTERİLEN skor,
// kazanan ve noindex kararı ise yeni computeScores'tan geliyor.
// Bu fonksiyon bilerek "düzeltilmedi" (ör. /ağırlık/ deseni "Ağırlığı"
// anahtarını yakalamıyor), amaç doğru skor değil, AYNI çift kümesi.
// Çift seçimini yeni skora taşımak ayrı bir SEO işi (301 planı gerektirir).
// ============================================================
function legacyPairScores(products){
  // Ham (temizlenmemiş) özellikler varsa onları kullan, bkz. shared.js prepareProduct.
  const specsOf = p => p.rawSpecs || p.specs || {};
  const scored = products.filter(p => !p.upcoming);
  const byCat = {};
  scored.forEach(p => { (byCat[p.cat] = byCat[p.cat] || []).push(p); });
  const scores = {};
  Object.values(byCat).forEach(list => {
    const priceOf = {};
    list.forEach(p => {
      const specs = specsOf(p);
      const priceKey = Object.keys(specs).find(k => /fiyat/i.test(k));
      const raw = priceKey ? specs[priceKey] : null;
      const num = raw ? parseFloat(raw.toString().replace(/[^\d.,]/g,'').replace(',','.')) : NaN;
      priceOf[p.id] = (isNaN(num) || num <= 0) ? null : num;
    });
    const prices = list.map(p => priceOf[p.id]).filter(v => v != null);
    const minPrice = prices.length ? Math.min(...prices) : null;
    const perfKeys = new Set();
    list.forEach(p => Object.keys(specsOf(p)).forEach(k => {
      if(/fiyat/i.test(k)) return;
      if(/genişlik \(mm\)|uzunluk \(mm\)/i.test(k)) return;
      const v = parseFloat((specsOf(p)[k]||'').toString().replace(',','.'));
      if(!isNaN(v)) perfKeys.add(k);
    }));
    const ranges = {};
    perfKeys.forEach(k => {
      const vals = list.map(p => parseFloat((specsOf(p)[k]||'').toString().replace(',','.'))).filter(v => !isNaN(v));
      if(vals.length) ranges[k] = { min: Math.min(...vals), max: Math.max(...vals) };
    });
    const rawOf = {};
    list.forEach(p => {
      let sum = 0, count = 0;
      perfKeys.forEach(k => {
        const raw = specsOf(p)[k];
        if(raw === undefined) return;
        const v = parseFloat(raw.toString().replace(',', '.'));
        if(isNaN(v)) return;
        const { min, max } = ranges[k];
        let norm = max === min ? 1 : (v - min) / (max - min);
        if(/ağırlık|kalınlık/i.test(k)) norm = 1 - norm;
        sum += norm; count++;
      });
      const perfAvg = count ? sum / count : 0.5;
      let priceFactor = 1;
      if(minPrice != null) priceFactor = priceOf[p.id] ? (minPrice / priceOf[p.id]) : 0;
      rawOf[p.id] = perfAvg * priceFactor;
    });
    // Fiyatsız ürün puanlanmaz (shared.js computeScores ile aynı kural, Faz 2).
    const rated = list.filter(p => minPrice == null || priceOf[p.id]);
    const maxRaw = Math.max(...rated.map(p => rawOf[p.id]), 0.0001);
    rated.forEach(p => { scores[p.id] = Math.round((rawOf[p.id] / maxRaw) * 100); });
  });
  return scores;
}

function slugify(text){
  return text.toString().toLowerCase()
    .replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ş/g,'s')
    .replace(/ı/g,'i').replace(/ö/g,'o').replace(/ç/g,'c')
    .replace(/[^a-z0-9]/g,'-').replace(/-+/g,'-').replace(/^-|-$/g,'');
}

// Ürün sayfası ve görsel dosya adları (urun/*.html, assets/products/*) aksanlı harfleri (ē, é, ô...)
// sadeleştirir; bağlantılar da aynı kuralı izlemeli. Karşılaştırma dosya adları için yukarıdaki
// slugify bilerek DEĞİŞMEDİ (mevcut URL'ler ve ana sayfadaki hash kuralı buna bağlı).
function productPageSlug(name){
  const trMap = {'ı':'i','İ':'i','ş':'s','Ş':'s','ğ':'g','Ğ':'g','ü':'u','Ü':'u','ö':'o','Ö':'o','ç':'c','Ç':'c'};
  return String(name).split('').map(ch => trMap[ch] !== undefined ? trMap[ch] : ch).join('')
    .toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
}

// Karşılaştırma dosya adları: ürün adının tamamını fiziksel filename'e yazma.
// Deterministik, kısa ve çakışmaya dayanıklı. ENAMETOOLONG'u önlemek için
// filename 120 UTF-8 byte sınırında tutulur; hash ürün ID çiftinden üretilir.
const MAX_COMPARISON_FILENAME_BYTES = 120;
function comparisonFileName(first, second){
  const ordered = [first, second].sort((a, b) => String(a.id).localeCompare(String(b.id)));
  const ids = ordered.map(p => String(p.id));
  const pairKey = ids.join('|');
  const hash = crypto.createHash('sha256').update(pairKey, 'utf8').digest('hex').slice(0, 12);

  const shortSlug = (name) => {
    let s = slugify(name).slice(0, 34).replace(/-+$/,'');
    return s || 'urun';
  };

  let filename = `${shortSlug(ordered[0].name)}-vs-${shortSlug(ordered[1].name)}-${hash}.html`;

  // UTF-8 byte sınırını garanti et. ASCII slug kullandığımız için normalde
  // bu dal çalışmaz; yine de gelecekte slugify değişirse güvenlik katmanı olarak kalır.
  if(Buffer.byteLength(filename, 'utf8') > MAX_COMPARISON_FILENAME_BYTES){
    filename = `cmp-${hash}.html`;
  }
  return filename;
}

const { affiliateLink: amazonHref, affiliateLabel } = require('./affiliate');
const { editorialForPair, renderPairEditorial, editorialPairKeys } = require('./editorial');
const { renderSenaryolar } = require('./kullanim-senaryolari');
const { kaynakBolumu } = require('./kaynak-satiri');
const ACIK_KARSILASTIRMALAR = new Set(require('fs').readFileSync(require('path').join(__dirname, 'acik-karsilastirma.txt'), 'utf8')
  .split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#')));

// Fiyatı specs'ten ayıklar (generate-site.js'deki mantıkla aynı)
function priceOf(p){
  const specs = p.specs || {};
  const key = Object.keys(specs).find(k => /fiyat/i.test(k));
  if(!key) return null;
  const num = parseFloat(specs[key].toString().replace(/[^\d.,]/g,'').replace(',','.'));
  return isNaN(num) ? null : num;
}

function generateComparisons({ products, colorFor, computeScores, computePerfScores = null, categories, neighborCount = 2, rootDir, illustrationFor, productImageFor, prosConsFor, productPhotoFor = null, stickyPairs = [], registryRedirects = [], onGenerated = null }){
  // GSC hızlı-kazanç pilotu: yüksek gösterim/düşük CTR alan belirli comparison
  // sayfaları için elle yazılmış, daha çekici title/description. İsim bazlı
  // eşleştirme kullanılıyor (dosya adındaki ID değişse/farklı olsa bile çalışır).
  // Bu ürün çiftleri ayrıca noindex kuralından İSTİSNA tutulur, çünkü GSC
  // verisi bu sayfaların, skorlarından bağımsız olarak GERÇEK arama trafiği
  // aldığını kanıtlıyor (örn. iPhone 15 vs 17: 141 gösterim, pozisyon 12.11).
  function normPair(a, b){ return [a,b].sort().join('|'); }
  const COMPARISON_OVERRIDES = {
    [normPair('iPhone 15','iPhone 17')]: {
      title: 'iPhone 15 mi iPhone 17 mi? 2026 Fiyat/Performans Karşılaştırması',
      description: 'iPhone 15 ile iPhone 17 arasında kalanlar için: fiyat farkı, kamera, performans ve pil ömrü karşılaştırması. Hangisi paranıza değer?'
    },
    [normPair('Samsung Galaxy S25 Ultra','Samsung Galaxy S26 Ultra')]: {
      title: 'Galaxy S25 Ultra mı S26 Ultra mı? Fark Bu Kadar mı?',
      description: 'Samsung Galaxy S25 Ultra ve S26 Ultra arasındaki gerçek farklar: kamera, performans, fiyat. Yeni modele geçmeye değer mi?'
    },
    [normPair('Apple Watch Series 8','Apple Watch Series 9')]: {
      title: 'Apple Watch Series 8 mi 9 mu? Yükseltmeye Değer mi?',
      description: 'Apple Watch Series 8 ve Series 9 karşılaştırması: yeni özellikler neler, fiyat farkı ne kadar, hangisini almalısınız?'
    },
    [normPair('iFFALCON 65U95A','TCL 65C6K')]: {
      title: 'iFFALCON 65U95A mı TCL 65C6K mı? 65 İnç TV Karşılaştırması',
      description: '65 inç TV ararken iFFALCON 65U95A ve TCL 65C6K arasında kalanlar için fiyat, görüntü kalitesi ve özellik karşılaştırması.'
    },
    [normPair('Samsung Galaxy S24 Ultra','Samsung Galaxy S26 Ultra')]: {
      title: 'Galaxy S24 Ultra mı S26 Ultra mı? İki Nesil Arasındaki Fark',
      description: 'Samsung Galaxy S24 Ultra ile S26 Ultra arasındaki gerçek performans ve kamera farkları. İki nesil atlamaya değer mi?'
    },
    [normPair('Apple Watch Series 10','Apple Watch Series 11 (42mm)')]: {
      title: 'Apple Watch Series 10 mu 11 mi? Yükseltmeye Değer mi?',
      description: 'Apple Watch Series 10 ve Series 11 arasındaki yenilikler, fiyat farkı ve hangisini seçmeniz gerektiği.'
    },
    [normPair('iPhone 14 Pro','iPhone 15 Pro')]: {
      title: 'iPhone 14 Pro mu 15 Pro mu? Fiyat Farkına Değer mi?',
      description: 'iPhone 14 Pro ile 15 Pro arasındaki kamera, performans ve fiyat farkları. Bir nesil atlamaya gerçekten değer mi?'
    },
    [normPair('iPhone 11','iPhone 17')]: {
      title: 'iPhone 11 Kullanıcıları için iPhone 17 Ne Kadar Fark Yaratıyor?',
      description: 'iPhone 11 kullanıcıları için iPhone 17 geçişinin getirdiği fark: kamera, performans, pil ömrü karşılaştırması.'
    },
    [normPair('Honor 600 Pro','Samsung Galaxy S24 Ultra')]: {
      title: 'Honor 600 Pro mu Samsung S24 Ultra mı? Amiral Gemisi Kıyaslaması',
      description: 'Honor 600 Pro ve Samsung Galaxy S24 Ultra arasında kalanlar için kamera, performans ve fiyat/performans karşılaştırması.'
    },
    [normPair('iPhone 14','iPhone 17')]: {
      title: 'iPhone 14 mü iPhone 17 mi? 3 Nesil Arasındaki Fark',
      description: 'iPhone 14 ile iPhone 17 arasındaki fark neler? Kamera, performans ve fiyat farkına göre değerlendirme.'
    },
    [normPair('iPhone 13','iPhone 13 Pro')]: {
      title: 'iPhone 13 mü 13 Pro mu? Standart ve Pro Arasındaki Fark',
      description: 'iPhone 13 ve 13 Pro arasındaki kamera ve performans farkları. Pro versiyonun fiyat farkına değip değmediği.'
    },
    [normPair('Apple iPhone 17 Pro Max','iPhone 15 Pro')]: {
      title: 'iPhone 17 Pro Max mı 15 Pro mu? İki Nesil Farkı',
      description: 'iPhone 17 Pro Max ile 15 Pro arasındaki kamera, performans ve fiyat farkı. İki nesil atlamaya değer mi?'
    },
    [normPair('iPhone 14 Pro','Samsung Galaxy S26 Ultra')]: {
      title: 'iPhone 14 Pro mu Samsung S26 Ultra mı? Marka Karşılaştırması',
      description: 'iPhone 14 Pro ve Samsung Galaxy S26 Ultra arasında kalanlar için kamera, performans ve fiyat karşılaştırması.'
    },
    [normPair('Apple Watch SE (2. Nesil)','Apple Watch Series 11 (42mm)')]: {
      title: 'Apple Watch SE mi Series 11 mi? Fiyat Farkına Değer mi?',
      description: 'Apple Watch SE (2. Nesil) ve Series 11 arasındaki özellik ve fiyat farkı. Hangisi ihtiyacınıza uygun?'
    },
    [normPair('iFFALCON 65U95A','TCL 65C655')]: {
      title: 'iFFALCON 65U95A mı TCL 65C655 mi? 65 İnç TV Kıyaslaması',
      description: '65 inç TV ararken iFFALCON 65U95A ve TCL 65C655 arasındaki fiyat ve görüntü kalitesi farkları.'
    },
    [normPair('Honor 600 Pro','Honor Magic8 Pro')]: {
      title: 'Honor 600 Pro mu Magic8 Pro mu? Aynı Markanın Modelleri',
      description: 'Honor 600 Pro ve Honor Magic8 Pro arasındaki kamera, performans ve fiyat farkı karşılaştırması.'
    },
    [normPair('Apple Watch Series 11 (42mm)','Apple Watch Series 9')]: {
      title: 'Apple Watch Series 11 mi 9 mu? Yükseltmeye Değer mi?',
      description: 'Apple Watch Series 11 ve Series 9 arasındaki fark, yeni özellikler ve fiyat karşılaştırması.'
    },
    [normPair('iPhone 15 Pro','iPhone 16 Pro')]: {
      title: 'iPhone 15 Pro mu 16 Pro mu? Fiyat Farkına Değer mi?',
      description: 'iPhone 15 Pro ve 16 Pro arasındaki kamera, performans ve fiyat farkı. Bir nesil atlamaya değer mi?'
    },
    [normPair('Samsung Galaxy S23 Ultra','Samsung Galaxy S25 Ultra')]: {
      title: 'Galaxy S23 Ultra mı S25 Ultra mı? İki Nesil Arasındaki Fark',
      description: 'Samsung Galaxy S23 Ultra ve S25 Ultra arasındaki performans ve kamera farkları karşılaştırması.'
    },
    [normPair('Apple Watch Series 10','Apple Watch Series 9')]: {
      title: 'Apple Watch Series 10 mu 9 mu? Yükseltmeye Değer mi?',
      description: 'Apple Watch Series 10 ve Series 9 arasındaki yenilikler ve fiyat farkı karşılaştırması.'
    },
    [normPair('AirPods Pro (2. Nesil)','Apple AirPods 4')]: {
      title: 'AirPods Pro 2 vs AirPods 4: Hangisini Almalısınız?',
      description: 'AirPods Pro (2. Nesil) ve AirPods 4 arasındaki gürültü önleme ve fiyat farkı karşılaştırması.'
    },
    [normPair('Samsung Galaxy S23 Ultra','Samsung Galaxy S24 Ultra')]: {
      title: 'Galaxy S23 Ultra mı S24 Ultra mı? Yükseltmeye Değer mi?',
      description: 'Samsung Galaxy S23 Ultra ve S24 Ultra arasındaki performans, kamera ve fiyat farkı karşılaştırması.'
    },
    [normPair('Apple iPad Air (4. Nesil)','Apple iPad Pro (M4, 11")')]: {
      title: 'iPad Air mi iPad Pro M4 mü? Fiyat Farkına Değer mi?',
      description: 'iPad Air (4. Nesil) ve iPad Pro M4 arasındaki performans farkı. Pro modelin fiyat farkına değip değmediği.'
    },
    [normPair('Apple MacBook Air (M5, 13")','Lenovo ThinkPad E14')]: {
      title: 'MacBook Air M5 mi ThinkPad E14 mü? Marka Karşılaştırması',
      description: 'MacBook Air M5 ve Lenovo ThinkPad E14 arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Apple MacBook Air (M5, 13")','MacBook Air (M2, 13")')]: {
      title: 'MacBook Air M5 mi M2 mi? Yükseltmeye Değer mi?',
      description: 'MacBook Air M5 ve M2 arasındaki performans farkı. Yeni çipe geçmeye gerçekten değer mi?'
    },
    [normPair('Canon EOS R50','Sony ZV-E10')]: {
      title: 'Canon EOS R50 mü Sony ZV-E10 mu? Vlog Kamerası Kıyaslaması',
      description: 'Canon EOS R50 ve Sony ZV-E10 arasında kalan içerik üreticileri için görüntü kalitesi ve fiyat karşılaştırması.'
    },
    [normPair('Apple iPad Pro (M4, 11")','Apple iPad Pro (M5, 11")')]: {
      title: 'iPad Pro M4 mü M5 mi? Yükseltmeye Değer mi?',
      description: 'iPad Pro M4 ve M5 arasındaki performans farkı. Bir nesil atlamaya gerçekten değer mi?'
    },
    [normPair('Casper VIA A40','Casper VIA X40')]: {
      title: 'Casper VIA A40 mı X40 mı? Aynı Serinin Modelleri',
      description: 'Casper VIA A40 ve VIA X40 arasındaki özellik ve fiyat farkı. Hangisi bütçenize daha uygun?'
    },
    [normPair('Apple iPad Pro (M2, 11")','Apple iPad Pro (M5, 11")')]: {
      title: 'iPad Pro M2 mi M5 mi? Fiyat Farkına Değer mi?',
      description: 'iPad Pro M2 ve M5 arasındaki performans farkı. Üç nesil atlamaya gerçekten değer mi?'
    },
    [normPair('iPhone 14','iPhone 16')]: {
      title: 'iPhone 14 mü 16 mı? İki Nesil Arasındaki Fark',
      description: 'iPhone 14 ve iPhone 16 arasındaki kamera, performans ve fiyat farkı karşılaştırması.'
    },
    [normPair('Samsung Galaxy S22 Ultra','Samsung Galaxy S24')]: {
      title: 'Galaxy S22 Ultra mı S24 mü? Ultra ve Standart Karşılaştırması',
      description: 'Samsung Galaxy S22 Ultra ve S24 arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Canon EOS R6 Mark II','Sony A7 IV')]: {
      title: 'Canon EOS R6 Mark II mi Sony A7 IV mü? Amiral Gemisi Kıyaslaması',
      description: 'Canon EOS R6 Mark II ve Sony A7 IV arasında kalan fotoğrafçılar için görüntü kalitesi ve fiyat karşılaştırması.'
    },
    [normPair('iPhone 13 Pro','Samsung Galaxy S23 Ultra')]: {
      title: 'iPhone 13 Pro mu Samsung S23 Ultra mı? Marka Karşılaştırması',
      description: 'iPhone 13 Pro ve Samsung Galaxy S23 Ultra arasında kalanlar için kamera ve performans karşılaştırması.'
    },
    [normPair('iPhone 14 Pro','Samsung Galaxy S25 Ultra')]: {
      title: 'iPhone 14 Pro mu Samsung S25 Ultra mı? Amiral Gemisi Kıyaslaması',
      description: 'iPhone 14 Pro ve Samsung Galaxy S25 Ultra arasında kalanlar için kamera ve performans karşılaştırması.'
    },
    [normPair('Apple iPhone SE (2022)','iPhone 11')]: {
      title: 'iPhone SE mi iPhone 11 mi? Kompakt ve Standart Karşılaştırması',
      description: 'iPhone SE (2022) ve iPhone 11 arasındaki performans ve fiyat farkı. Hangisi ihtiyacınıza uygun?'
    },
    [normPair('AirPods Pro (2. Nesil)','Apple AirPods Pro 3')]: {
      title: 'AirPods Pro 2 mi Pro 3 mü? Yükseltmeye Değer mi?',
      description: 'AirPods Pro (2. Nesil) ve AirPods Pro 3 arasındaki gürültü önleme ve fiyat farkı karşılaştırması.'
    },
    [normPair('iPhone 11','iPhone 14')]: {
      title: 'iPhone 11 mi iPhone 14 mü? Fiyat Farkına Değer mi?',
      description: 'iPhone 11 ve iPhone 14 arasındaki kamera, performans ve fiyat farkı karşılaştırması.'
    },
    [normPair('Apple iPad Mini (7. Nesil)','Apple iPad Pro (M4, 11")')]: {
      title: 'iPad Mini mi iPad Pro M4 mü? Kompakt ve Güçlü Karşılaştırması',
      description: 'iPad Mini (7. Nesil) ve iPad Pro M4 arasındaki performans farkı ve fiyat karşılaştırması.'
    },
    [normPair('Apple Watch Series 7','Apple Watch Series 8')]: {
      title: 'Apple Watch Series 7 mi 8 mi? Yükseltmeye Değer mi?',
      description: 'Apple Watch Series 7 ve Series 8 arasındaki yenilikler ve fiyat farkı karşılaştırması.'
    },
    [normPair('Samsung Galaxy Tab S10 FE','Xiaomi Redmi Pad 2 Pro')]: {
      title: 'Galaxy Tab S10 FE mi Redmi Pad 2 Pro mu? Marka Karşılaştırması',
      description: 'Samsung Galaxy Tab S10 FE ve Xiaomi Redmi Pad 2 Pro arasında kalanlar için tablet karşılaştırması.'
    },
    [normPair('iPhone 13','iPhone 14')]: {
      title: 'iPhone 13 mü 14 mü? Yükseltmeye Değer mi?',
      description: 'iPhone 13 ve iPhone 14 arasındaki kamera, performans ve fiyat farkı karşılaştırması.'
    },
    [normPair('Apple MacBook Air (M5, 13")','MacBook Air (M1, 13")')]: {
      title: 'MacBook Air M5 mi M1 mi? Üç Nesil Arasındaki Fark',
      description: 'MacBook Air M5 ve M1 arasındaki performans farkı. Üç nesil atlamaya gerçekten değer mi?'
    },
    [normPair('Samsung Galaxy S22 Ultra','Samsung Galaxy S23 Ultra')]: {
      title: 'Galaxy S22 Ultra mı S23 Ultra mı? Yükseltmeye Değer mi?',
      description: 'Samsung Galaxy S22 Ultra ve S23 Ultra arasındaki performans ve fiyat farkı karşılaştırması.'
    },
    [normPair('Huawei MatePad Pro 13.2','Samsung Galaxy Tab S11 Ultra')]: {
      title: 'Huawei MatePad Pro mu Galaxy Tab S11 Ultra mı? Marka Karşılaştırması',
      description: 'Huawei MatePad Pro 13.2 ve Samsung Galaxy Tab S11 Ultra arasında kalanlar için tablet karşılaştırması.'
    },
    [normPair('Samsung Galaxy S24','Samsung Galaxy S24 Ultra')]: {
      title: 'Galaxy S24 mü S24 Ultra mı? Standart ve Ultra Farkı',
      description: 'Samsung Galaxy S24 ve S24 Ultra arasındaki kamera ve performans farkı. Ultra modeline değer mi?'
    },
    [normPair('iPhone 13','iPhone 15')]: {
      title: 'iPhone 13 mü 15 mi? İki Nesil Arasındaki Fark',
      description: 'iPhone 13 ve iPhone 15 arasındaki kamera, performans ve fiyat farkı karşılaştırması.'
    },
    [normPair('Apple iPad (10. Nesil)','Samsung Galaxy Tab S10 FE')]: {
      title: 'iPad 10. Nesil mi Galaxy Tab S10 FE mi? Marka Karşılaştırması',
      description: 'Apple iPad (10. Nesil) ve Samsung Galaxy Tab S10 FE arasında kalanlar için tablet karşılaştırması.'
    },
    [normPair('iPhone 15','iPhone 16')]: {
      title: 'iPhone 15 mi 16 mı? Yükseltmeye Değer mi?',
      description: 'iPhone 15 ve iPhone 16 arasındaki kamera, performans ve fiyat farkı karşılaştırması.'
    },
    [normPair('Samsung Galaxy S21 Ultra','Samsung Galaxy S23 Ultra')]: {
      title: 'Galaxy S21 Ultra mı S23 Ultra mı? İki Nesil Arasındaki Fark',
      description: 'Samsung Galaxy S21 Ultra ve S23 Ultra arasındaki performans ve kamera farkları karşılaştırması.'
    },
    [normPair('iPhone 13','Samsung Galaxy S26 Ultra')]: {
      title: 'iPhone 13 mü Samsung S26 Ultra mı? Marka Karşılaştırması',
      description: 'iPhone 13 ve Samsung Galaxy S26 Ultra arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Samsung Galaxy Tab S10 FE','Samsung Galaxy Tab S9 FE')]: {
      title: 'Galaxy Tab S10 FE mi S9 FE mi? Yükseltmeye Değer mi?',
      description: 'Samsung Galaxy Tab S10 FE ve S9 FE arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('Samsung Galaxy S24 Ultra','Samsung Galaxy S25 Ultra')]: {
      title: 'Galaxy S24 Ultra mı S25 Ultra mı? Yükseltmeye Değer mi?',
      description: 'Samsung Galaxy S24 Ultra ve S25 Ultra arasındaki performans ve kamera farkı karşılaştırması.'
    },
    [normPair('iPhone 13 Pro','Samsung Galaxy S22 Ultra')]: {
      title: 'iPhone 13 Pro mu Samsung S22 Ultra mı? Marka Karşılaştırması',
      description: 'iPhone 13 Pro ve Samsung Galaxy S22 Ultra arasında kalanlar için kamera ve performans karşılaştırması.'
    },
    [normPair('Canon EOS R50','Sony Alpha a6400')]: {
      title: 'Canon EOS R50 mü Sony Alpha a6400 mü? Vlog Kamerası Kıyaslaması',
      description: 'Canon EOS R50 ve Sony Alpha a6400 arasında kalan içerik üreticileri için görüntü kalitesi karşılaştırması.'
    },
    [normPair('iPhone 14','iPhone 14 Pro')]: {
      title: 'iPhone 14 mü 14 Pro mu? Standart ve Pro Arasındaki Fark',
      description: 'iPhone 14 ve 14 Pro arasındaki kamera ve performans farkları. Pro versiyonun fiyat farkına değip değmediği.'
    },
    [normPair('AirPods Pro (2. Nesil)','Sony WH-1000XM5')]: {
      title: 'AirPods Pro 2 mi Sony WH-1000XM5 mi? Marka Karşılaştırması',
      description: 'AirPods Pro (2. Nesil) ve Sony WH-1000XM5 arasında kalanlar için gürültü önleme karşılaştırması.'
    },
    [normPair('Samsung Galaxy A56 5G','Samsung Galaxy S24')]: {
      title: 'Galaxy A56 5G mi S24 mü? Orta Segment ve Amiral Gemisi Farkı',
      description: 'Samsung Galaxy A56 5G ve S24 arasında kalanlar için performans ve fiyat farkı karşılaştırması.'
    },
    [normPair('Samsung Galaxy A56 5G','Samsung Galaxy S22 Ultra')]: {
      title: 'Galaxy A56 5G mi S22 Ultra mı? Yeni ve Eski Amiral Gemisi',
      description: 'Samsung Galaxy A56 5G ve S22 Ultra arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Samsung Galaxy A55','Samsung Galaxy S24')]: {
      title: 'Galaxy A55 mi S24 mü? Orta Segment ve Amiral Gemisi Farkı',
      description: 'Samsung Galaxy A55 ve S24 arasında kalanlar için performans ve fiyat farkı karşılaştırması.'
    },
    [normPair('Apple iPad Pro (M2, 11")','Samsung Galaxy Tab S11 Ultra')]: {
      title: 'iPad Pro M2 mi Galaxy Tab S11 Ultra mı? Marka Karşılaştırması',
      description: 'iPad Pro M2 ve Samsung Galaxy Tab S11 Ultra arasında kalanlar için tablet karşılaştırması.'
    },
    [normPair('General Mobile GM 26 Pro 5G','POCO X6 Pro')]: {
      title: 'GM 26 Pro 5G mi POCO X6 Pro mu? Bütçe Telefon Kıyaslaması',
      description: 'General Mobile GM 26 Pro 5G ve POCO X6 Pro arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('iFFALCON 65U95A','Toshiba 50UA2263DG')]: {
      title: 'iFFALCON 65U95A mı Toshiba 50UA2263DG mi? TV Kıyaslaması',
      description: 'iFFALCON 65U95A ve Toshiba 50UA2263DG arasında kalanlar için görüntü kalitesi ve fiyat karşılaştırması.'
    },
    [normPair('TCL 65C655','TCL 65C6K')]: {
      title: 'TCL 65C655 mi 65C6K mı? Aynı Serinin Modelleri',
      description: 'TCL 65C655 ve 65C6K arasındaki özellik ve fiyat farkı. Hangisi bütçenize daha uygun?'
    },
    [normPair('MacBook Pro 14" (M1 Pro)','MacBook Pro 14" (M4)')]: {
      title: 'MacBook Pro 14 M1 Pro mu M4 mü? Üç Nesil Arasındaki Fark',
      description: 'MacBook Pro 14 M1 Pro ve M4 arasındaki performans farkı. Üç nesil atlamaya değer mi?'
    },
    [normPair('iPhone 14','iPhone 15')]: {
      title: 'iPhone 14 mü 15 mi? Yükseltmeye Değer mi?',
      description: 'iPhone 14 ve iPhone 15 arasındaki kamera, performans ve fiyat farkı karşılaştırması.'
    },
    [normPair('Apple iPad (10. Nesil)','Samsung Galaxy Tab S9 FE')]: {
      title: 'iPad 10. Nesil mi Galaxy Tab S9 FE mi? Marka Karşılaştırması',
      description: 'Apple iPad (10. Nesil) ve Samsung Galaxy Tab S9 FE arasında kalanlar için tablet karşılaştırması.'
    },
    [normPair('Apple Watch Series 7','Apple Watch Series 9')]: {
      title: 'Apple Watch Series 7 mi 9 mu? İki Nesil Arasındaki Fark',
      description: 'Apple Watch Series 7 ve Series 9 arasındaki yenilikler ve fiyat farkı karşılaştırması.'
    },
    [normPair('Apple iPad Air (4. Nesil)','Apple iPad Pro (M2, 11")')]: {
      title: 'iPad Air mi iPad Pro M2 mi? Fiyat Farkına Değer mi?',
      description: 'iPad Air (4. Nesil) ve iPad Pro M2 arasındaki performans farkı. Pro modelin fiyat farkına değip değmediği.'
    },
    [normPair('iPhone 15 Pro','iPhone 17')]: {
      title: 'iPhone 15 Pro mu iPhone 17 mi? İki Nesil Arasındaki Fark',
      description: 'iPhone 15 Pro ve iPhone 17 arasındaki kamera, performans ve fiyat farkı karşılaştırması.'
    },
    [normPair('iPhone 15 Pro','Samsung Galaxy S24 Ultra')]: {
      title: 'iPhone 15 Pro mu Samsung S24 Ultra mı? Amiral Gemisi Kıyaslaması',
      description: 'iPhone 15 Pro ve Samsung Galaxy S24 Ultra arasında kalanlar için kamera ve performans karşılaştırması.'
    },
    [normPair('Apple Watch Series 10','Apple Watch Series 8')]: {
      title: 'Apple Watch Series 10 mu 8 mi? İki Nesil Arasındaki Fark',
      description: 'Apple Watch Series 10 ve Series 8 arasındaki yenilikler ve fiyat farkı karşılaştırması.'
    },
    [normPair('iPhone 11','iPhone 13')]: {
      title: 'iPhone 11 mi iPhone 13 mü? İki Nesil Arasındaki Fark',
      description: 'iPhone 11 ve iPhone 13 arasındaki kamera, performans ve fiyat farkı karşılaştırması.'
    },
    [normPair('Apple iPhone SE (2022)','iPhone 14')]: {
      title: 'iPhone SE mi iPhone 14 mü? Kompakt ve Standart Karşılaştırması',
      description: 'iPhone SE (2022) ve iPhone 14 arasındaki performans ve fiyat farkı karşılaştırması.'
    },
    [normPair('Casper VIA X40','General Mobile GM Era 50')]: {
      title: 'Casper VIA X40 mı GM Era 50 mi? Bütçe Telefon Kıyaslaması',
      description: 'Casper VIA X40 ve General Mobile GM Era 50 arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('Honor 600 Pro','iPhone 12')]: {
      title: 'Honor 600 Pro mu iPhone 12 mi? Marka Karşılaştırması',
      description: 'Honor 600 Pro ve iPhone 12 arasında kalanlar için kamera ve performans karşılaştırması.'
    },
    [normPair('Apple Watch Series 11 (42mm)','Samsung Galaxy Watch7')]: {
      title: 'Apple Watch Series 11 mi Galaxy Watch7 mi? Marka Karşılaştırması',
      description: 'Apple Watch Series 11 ve Samsung Galaxy Watch7 arasında kalanlar için akıllı saat karşılaştırması.'
    },
    [normPair('General Mobile GM Fenix II Pro 5G','Samsung Galaxy S23 Ultra')]: {
      title: 'GM Fenix II Pro mu Samsung S23 Ultra mı? Marka Karşılaştırması',
      description: 'General Mobile GM Fenix II Pro 5G ve Samsung Galaxy S23 Ultra arasındaki fiyat/performans farkı.'
    },
    [normPair('General Mobile GM 26 Pro 5G','Samsung Galaxy S21 Ultra')]: {
      title: 'GM 26 Pro 5G mi Samsung S21 Ultra mı? Marka Karşılaştırması',
      description: 'General Mobile GM 26 Pro 5G ve Samsung Galaxy S21 Ultra arasındaki fiyat/performans farkı.'
    },
    [normPair('Apple MacBook Air (M5, 13")','MacBook Air (M3, 13")')]: {
      title: 'MacBook Air M5 mi M3 mü? Yükseltmeye Değer mi?',
      description: 'MacBook Air M5 ve M3 arasındaki performans farkı. Bir nesil atlamaya gerçekten değer mi?'
    },
    [normPair('Reeder P13 Blue Max','Xiaomi Redmi 13C')]: {
      title: 'Reeder P13 Blue Max mı Redmi 13C mi? Bütçe Telefon Kıyaslaması',
      description: 'Reeder P13 Blue Max ve Xiaomi Redmi 13C arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('Apple AirPods 4','Huawei FreeBuds Pro 3')]: {
      title: 'AirPods 4 mü Huawei FreeBuds Pro 3 mü? Marka Karşılaştırması',
      description: 'Apple AirPods 4 ve Huawei FreeBuds Pro 3 arasında kalanlar için ses kalitesi karşılaştırması.'
    },
    [normPair('iPhone 12','iPhone 14')]: {
      title: 'iPhone 12 mi iPhone 14 mü? İki Nesil Arasındaki Fark',
      description: 'iPhone 12 ve iPhone 14 arasındaki kamera, performans ve fiyat farkı karşılaştırması.'
    },
    [normPair('Apple iPad Pro (M1, 11")','Apple iPad Pro (M4, 11")')]: {
      title: 'iPad Pro M1 mi M4 mü? Üç Nesil Arasındaki Fark',
      description: 'iPad Pro M1 ve M4 arasındaki performans farkı. Üç nesil atlamaya gerçekten değer mi?'
    },
    [normPair('Huawei MatePad 11.5','Lenovo Yoga Tab 11')]: {
      title: 'Huawei MatePad 11.5 mi Lenovo Yoga Tab 11 mi? Marka Karşılaştırması',
      description: 'Huawei MatePad 11.5 ve Lenovo Yoga Tab 11 arasında kalanlar için tablet karşılaştırması.'
    },
    [normPair('Sony WF-1000XM5','Sony WH-1000XM5')]: {
      title: 'Sony WF-1000XM5 mi WH-1000XM5 mi? Kulak İçi ve Kulak Üstü',
      description: 'Sony WF-1000XM5 ve WH-1000XM5 arasındaki fark. Hangi form faktörü size daha uygun?'
    },
    [normPair('Samsung Galaxy Tab S10 FE','Xiaomi Pad 6')]: {
      title: 'Galaxy Tab S10 FE mi Xiaomi Pad 6 mı? Marka Karşılaştırması',
      description: 'Samsung Galaxy Tab S10 FE ve Xiaomi Pad 6 arasında kalanlar için tablet karşılaştırması.'
    },
    [normPair('Nubia Z80 Ultra','Samsung Galaxy S25 Ultra')]: {
      title: 'Nubia Z80 Ultra mı Samsung S25 Ultra mı? Amiral Gemisi Kıyaslaması',
      description: 'Nubia Z80 Ultra ve Samsung Galaxy S25 Ultra arasında kalanlar için kamera ve performans karşılaştırması.'
    },
    [normPair('Apple MacBook Pro 16" (M3 Pro)','MacBook Pro 14" (M4)')]: {
      title: 'MacBook Pro 16 M3 Pro mu 14 M4 mü? Boyut ve Performans Farkı',
      description: 'MacBook Pro 16 M3 Pro ve 14 M4 arasındaki performans ve taşınabilirlik karşılaştırması.'
    },
    [normPair('iPhone 12','iPhone 13')]: {
      title: 'iPhone 12 mi iPhone 13 mü? Yükseltmeye Değer mi?',
      description: 'iPhone 12 ve iPhone 13 arasındaki kamera, performans ve fiyat farkı karşılaştırması.'
    },
    [normPair('TCL 55C655','Xiaomi TV A Pro 55')]: {
      title: 'TCL 55C655 mi Xiaomi TV A Pro 55 mi? Marka Karşılaştırması',
      description: 'TCL 55C655 ve Xiaomi TV A Pro 55 arasında kalanlar için görüntü kalitesi karşılaştırması.'
    },
    [normPair('Samsung Galaxy A56 5G','Samsung Galaxy S21 Ultra')]: {
      title: 'Galaxy A56 5G mi S21 Ultra mı? Yeni ve Eski Amiral Gemisi',
      description: 'Samsung Galaxy A56 5G ve S21 Ultra arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Honor Magic8 Pro','Samsung Galaxy S26 Ultra')]: {
      title: 'Honor Magic8 Pro mu Samsung S26 Ultra mı? Amiral Gemisi Kıyaslaması',
      description: 'Honor Magic8 Pro ve Samsung Galaxy S26 Ultra arasında kalanlar için kamera ve performans karşılaştırması.'
    },
    [normPair('Apple Watch SE (2. Nesil)','Huawei Watch GT 5')]: {
      title: 'Apple Watch SE mi Huawei Watch GT 5 mi? Marka Karşılaştırması',
      description: 'Apple Watch SE (2. Nesil) ve Huawei Watch GT 5 arasında kalanlar için akıllı saat karşılaştırması.'
    },
    [normPair('Apple iPad (10. Nesil)','Apple iPad Pro (M2, 11")')]: {
      title: 'iPad 10. Nesil mi iPad Pro M2 mi? Fiyat Farkına Değer mi?',
      description: 'iPad 10. Nesil ve iPad Pro M2 arasındaki performans farkı. Pro modelin fiyat farkına değip değmediği.'
    },
    [normPair('Apple iPad Mini (7. Nesil)','Apple iPad Pro (M5, 11")')]: {
      title: 'iPad Mini mi iPad Pro M5 mi? Kompakt ve Güçlü Karşılaştırması',
      description: 'iPad Mini (7. Nesil) ve iPad Pro M5 arasındaki performans farkı ve fiyat karşılaştırması.'
    },
    [normPair('iPhone 15','Samsung Galaxy S26 Ultra')]: {
      title: 'iPhone 15 mi Samsung S26 Ultra mı? Marka Karşılaştırması',
      description: 'iPhone 15 ve Samsung Galaxy S26 Ultra arasında kalanlar için kamera ve performans karşılaştırması.'
    },
    [normPair('Apple iPad Mini (7. Nesil)','Apple iPad Pro (M2, 11")')]: {
      title: 'iPad Mini mi iPad Pro M2 mi? Kompakt ve Güçlü Karşılaştırması',
      description: 'iPad Mini (7. Nesil) ve iPad Pro M2 arasındaki performans farkı ve fiyat karşılaştırması.'
    },
    [normPair('Honor 600 Pro','Huawei P60 Pro')]: {
      title: 'Honor 600 Pro mu Huawei P60 Pro mu? Aynı Ekosistem Karşılaştırması',
      description: 'Honor 600 Pro ve Huawei P60 Pro arasında kalanlar için kamera ve performans karşılaştırması.'
    },
    [normPair('Asus ROG Strix G16','MacBook Pro 14" (M1 Pro)')]: {
      title: 'ROG Strix G16 mı MacBook Pro 14 mü? Oyun ve Üretkenlik Farkı',
      description: 'Asus ROG Strix G16 ve MacBook Pro 14 M1 Pro arasında kalanlar için performans karşılaştırması.'
    },
    [normPair('AirPods Pro (2. Nesil)','Sony WF-1000XM5')]: {
      title: 'AirPods Pro 2 mi Sony WF-1000XM5 mi? Marka Karşılaştırması',
      description: 'AirPods Pro (2. Nesil) ve Sony WF-1000XM5 arasında kalanlar için gürültü önleme karşılaştırması.'
    },
    [normPair('Xiaomi Pad 6','Xiaomi Redmi Pad 2 Pro')]: {
      title: 'Xiaomi Pad 6 mı Redmi Pad 2 Pro mu? Aynı Markanın Modelleri',
      description: 'Xiaomi Pad 6 ve Xiaomi Redmi Pad 2 Pro arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('Nikon Z6 III','Sony A7 IV')]: {
      title: 'Nikon Z6 III mü Sony A7 IV mü? Amiral Gemisi Kıyaslaması',
      description: 'Nikon Z6 III ve Sony A7 IV arasında kalan fotoğrafçılar için görüntü kalitesi ve fiyat karşılaştırması.'
    },
    [normPair('Anker Soundcore R50i NC','JBL Live Pro 2')]: {
      title: 'Anker Soundcore R50i NC mi JBL Live Pro 2 mi? Marka Karşılaştırması',
      description: 'Anker Soundcore R50i NC ve JBL Live Pro 2 arasında kalanlar için ses kalitesi karşılaştırması.'
    },
    [normPair('Bose QuietComfort Ultra Earbuds','Sony WH-1000XM5')]: {
      title: 'Bose QC Ultra Earbuds mü Sony WH-1000XM5 mi? Marka Karşılaştırması',
      description: 'Bose QuietComfort Ultra Earbuds ve Sony WH-1000XM5 arasında kalanlar için gürültü önleme karşılaştırması.'
    },
    [normPair('Apple iPhone 17 Pro Max','iPhone 16 Pro')]: {
      title: 'iPhone 17 Pro Max mı 16 Pro mu? Yükseltmeye Değer mi?',
      description: 'iPhone 17 Pro Max ve iPhone 16 Pro arasındaki kamera, performans ve fiyat farkı karşılaştırması.'
    },
    [normPair('iPhone 11','iPhone 16')]: {
      title: 'iPhone 11 mi iPhone 16 mı? Beş Nesil Arasındaki Fark',
      description: 'iPhone 11 ve iPhone 16 arasındaki kamera, performans ve fiyat farkı karşılaştırması.'
    },
    [normPair('Samsung Galaxy S26 Ultra','Samsung Galaxy Z Flip6')]: {
      title: 'Galaxy S26 Ultra mı Z Flip6 mı? Standart ve Katlanabilir Farkı',
      description: 'Samsung Galaxy S26 Ultra ve Z Flip6 arasında kalanlar için form faktörü ve performans karşılaştırması.'
    },
    [normPair('Canon PowerShot G7X Mark III','Fujifilm X-T5')]: {
      title: 'Canon PowerShot G7X mi Fujifilm X-T5 mi? Kompakt ve Aynasız',
      description: 'Canon PowerShot G7X Mark III ve Fujifilm X-T5 arasında kalanlar için görüntü kalitesi karşılaştırması.'
    },
    [normPair('Bose QuietComfort Ultra Earbuds','Sony WF-1000XM5')]: {
      title: 'Bose QC Ultra Earbuds mü Sony WF-1000XM5 mi? Marka Karşılaştırması',
      description: 'Bose QuietComfort Ultra Earbuds ve Sony WF-1000XM5 arasında kalanlar için gürültü önleme karşılaştırması.'
    },
    [normPair('Lenovo Legion 5 Pro','MacBook Pro 14" (M4)')]: {
      title: 'Legion 5 Pro mu MacBook Pro 14 mü? Oyun ve Üretkenlik Farkı',
      description: 'Lenovo Legion 5 Pro ve MacBook Pro 14 M4 arasında kalanlar için performans karşılaştırması.'
    },
    [normPair('iPhone 13 Pro','iPhone 14 Pro')]: {
      title: 'iPhone 13 Pro mu 14 Pro mu? Yükseltmeye Değer mi?',
      description: 'iPhone 13 Pro ve 14 Pro arasındaki kamera, performans ve fiyat farkı karşılaştırması.'
    },
    [normPair('iPhone 13 Pro','iPhone 15 Pro')]: {
      title: 'iPhone 13 Pro mu 15 Pro mu? İki Nesil Arasındaki Fark',
      description: 'iPhone 13 Pro ve 15 Pro arasındaki kamera, performans ve fiyat farkı karşılaştırması.'
    },
    [normPair('Apple AirPods Pro 3','Bose QuietComfort Ultra Earbuds')]: {
      title: 'AirPods Pro 3 mü Bose QC Ultra mı? Marka Karşılaştırması',
      description: 'Apple AirPods Pro 3 ve Bose QuietComfort Ultra Earbuds arasında kalanlar için gürültü önleme karşılaştırması.'
    },
    [normPair('iPhone 13 Pro','iPhone 14')]: {
      title: 'iPhone 13 Pro mu iPhone 14 mü? Pro ve Standart Karşılaştırması',
      description: 'iPhone 13 Pro ve iPhone 14 arasındaki kamera, performans ve fiyat farkı karşılaştırması.'
    },
    [normPair('Canon EOS R50','Canon PowerShot G7X Mark III')]: {
      title: 'Canon EOS R50 mü PowerShot G7X mi? Aynasız ve Kompakt Farkı',
      description: 'Canon EOS R50 ve Canon PowerShot G7X Mark III arasındaki form faktörü ve görüntü kalitesi karşılaştırması.'
    },
    [normPair('Fujifilm X-T5','Fujifilm X100VI')]: {
      title: 'Fujifilm X-T5 mi X100VI mı? Aynı Markanın Modelleri',
      description: 'Fujifilm X-T5 ve X100VI arasındaki özellik ve fiyat farkı. Hangisi ihtiyacınıza uygun?'
    },
    [normPair('Apple AirPods Pro 3','Sony WF-1000XM5')]: {
      title: 'AirPods Pro 3 mü Sony WF-1000XM5 mi? Marka Karşılaştırması',
      description: 'Apple AirPods Pro 3 ve Sony WF-1000XM5 arasında kalanlar için gürültü önleme karşılaştırması.'
    },
    [normPair('General Mobile GM 26 Pro 5G','iPhone 12')]: {
      title: 'GM 26 Pro 5G mi iPhone 12 mi? Bütçe ve Amiral Gemisi Farkı',
      description: 'General Mobile GM 26 Pro 5G ve iPhone 12 arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('iPhone 16','Samsung Galaxy S24')]: {
      title: 'iPhone 16 mı Samsung S24 mü? Marka Karşılaştırması',
      description: 'iPhone 16 ve Samsung Galaxy S24 arasında kalanlar için kamera ve performans karşılaştırması.'
    },
    [normPair('Reeder P13 Blue Max','Xiaomi Redmi Note 13 Pro')]: {
      title: 'Reeder P13 Blue Max mı Redmi Note 13 Pro mu? Bütçe Kıyaslaması',
      description: 'Reeder P13 Blue Max ve Xiaomi Redmi Note 13 Pro arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('Honor Magic8 Lite','Samsung Galaxy A36 5G')]: {
      title: 'Honor Magic8 Lite mı Galaxy A36 5G mi? Orta Segment Kıyaslaması',
      description: 'Honor Magic8 Lite ve Samsung Galaxy A36 5G arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('General Mobile GM Era 50','Xiaomi Redmi Note 13 Pro')]: {
      title: 'GM Era 50 mi Redmi Note 13 Pro mu? Bütçe Telefon Kıyaslaması',
      description: 'General Mobile GM Era 50 ve Xiaomi Redmi Note 13 Pro arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('Apple iPad Air (4. Nesil)','Apple iPad Pro (M5, 11")')]: {
      title: 'iPad Air mi iPad Pro M5 mi? Fiyat Farkına Değer mi?',
      description: 'iPad Air (4. Nesil) ve iPad Pro M5 arasındaki performans farkı. Pro modelin fiyat farkına değip değmediği.'
    },
    [normPair('Apple iPad Mini (7. Nesil)','Samsung Galaxy Tab A9')]: {
      title: 'iPad Mini mi Galaxy Tab A9 mu? Marka Karşılaştırması',
      description: 'iPad Mini (7. Nesil) ve Samsung Galaxy Tab A9 arasında kalanlar için tablet karşılaştırması.'
    },
    [normPair('Apple Watch Series 6','Apple Watch Series 8')]: {
      title: 'Apple Watch Series 6 mı 8 mi? İki Nesil Arasındaki Fark',
      description: 'Apple Watch Series 6 ve Series 8 arasındaki yenilikler ve fiyat farkı karşılaştırması.'
    },
    [normPair('AirPods Pro (2. Nesil)','Samsung Galaxy Buds3')]: {
      title: 'AirPods Pro 2 mi Galaxy Buds3 mü? Marka Karşılaştırması',
      description: 'AirPods Pro (2. Nesil) ve Samsung Galaxy Buds3 arasında kalanlar için ses kalitesi karşılaştırması.'
    },
    [normPair('Apple iPhone 17 Pro Max','Apple iPhone SE (2022)')]: {
      title: 'iPhone 17 Pro Max mı iPhone SE mi? Amiral Gemisi ve Kompakt Farkı',
      description: 'iPhone 17 Pro Max ve iPhone SE arasındaki performans ve fiyat farkı karşılaştırması.'
    },
    [normPair('Samsung Galaxy A55','Samsung Galaxy S22 Ultra')]: {
      title: 'Galaxy A55 mi S22 Ultra mı? Yeni Orta Segment ve Eski Ultra',
      description: 'Samsung Galaxy A55 ve S22 Ultra arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Canon PowerShot G7X Mark III','Sony ZV-E10')]: {
      title: 'Canon PowerShot G7X mi Sony ZV-E10 mu? Vlog Kamerası Kıyaslaması',
      description: 'Canon PowerShot G7X Mark III ve Sony ZV-E10 arasında kalan içerik üreticileri için karşılaştırma.'
    },
    [normPair('Casper VIA A40','Casper VIA M40')]: {
      title: 'Casper VIA A40 mı M40 mı? Aynı Serinin Modelleri',
      description: 'Casper VIA A40 ve VIA M40 arasındaki özellik ve fiyat farkı. Hangisi bütçenize daha uygun?'
    },
    [normPair('Grundig 55 GUA 9200','Xiaomi TV A Pro 55')]: {
      title: 'Grundig 55 GUA 9200 mü Xiaomi TV A Pro 55 mi? Marka Karşılaştırması',
      description: 'Grundig 55 GUA 9200 ve Xiaomi TV A Pro 55 arasında kalanlar için görüntü kalitesi karşılaştırması.'
    },
    [normPair('Apple AirPods 4','Samsung Galaxy Buds3')]: {
      title: 'AirPods 4 mü Galaxy Buds3 mü? Marka Karşılaştırması',
      description: 'Apple AirPods 4 ve Samsung Galaxy Buds3 arasında kalanlar için ses kalitesi karşılaştırması.'
    },
    [normPair('General Mobile GM 26 Pro 5G','Samsung Galaxy A56 5G')]: {
      title: 'GM 26 Pro 5G mi Galaxy A56 5G mi? Bütçe Telefon Kıyaslaması',
      description: 'General Mobile GM 26 Pro 5G ve Samsung Galaxy A56 5G arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('General Mobile GM Fenix II Pro 5G','iPhone 13 Pro')]: {
      title: 'GM Fenix II Pro mu iPhone 13 Pro mu? Marka Karşılaştırması',
      description: 'General Mobile GM Fenix II Pro 5G ve iPhone 13 Pro arasındaki fiyat/performans farkı.'
    },
    [normPair('MacBook Air (M1, 13")','MacBook Air (M2, 13")')]: {
      title: 'MacBook Air M1 mi M2 mi? Yükseltmeye Değer mi?',
      description: 'MacBook Air M1 ve M2 arasındaki performans farkı. Bir nesil atlamaya gerçekten değer mi?'
    },
    [normPair('Canon EOS R6 Mark II','Nikon Z6 III')]: {
      title: 'Canon EOS R6 Mark II mi Nikon Z6 III mü? Amiral Gemisi Kıyaslaması',
      description: 'Canon EOS R6 Mark II ve Nikon Z6 III arasında kalan fotoğrafçılar için görüntü kalitesi karşılaştırması.'
    },
    [normPair('MacBook Pro 14" (M3)','MacBook Pro 14" (M4)')]: {
      title: 'MacBook Pro 14 M3 mü M4 mü? Yükseltmeye Değer mi?',
      description: 'MacBook Pro 14 M3 ve M4 arasındaki performans farkı. Bir nesil atlamaya gerçekten değer mi?'
    },
    [normPair('Casper VIA M40','Casper VIA X40')]: {
      title: 'Casper VIA M40 mı X40 mı? Aynı Serinin Modelleri',
      description: 'Casper VIA M40 ve VIA X40 arasındaki özellik ve fiyat farkı. Hangisi bütçenize daha uygun?'
    },
    [normPair('MacBook Air (M2, 13")','MacBook Air (M3, 13")')]: {
      title: 'MacBook Air (M2, 13") vs MacBook Air (M3, 13") Karşılaştırması',
      description: 'MacBook Air (M2, 13") ve MacBook Air (M3, 13") arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('Apple iPad mini (7. Nesil)','Honor MagicPad 4')]: {
      title: 'Apple iPad mini (7. Nesil) vs Honor MagicPad 4: Hangisini Almalısınız?',
      description: 'Apple iPad mini (7. Nesil) ve Honor MagicPad 4 arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('MacBook Air (M1, 13")','MacBook Air (M3, 13")')]: {
      title: 'MacBook Air (M1, 13") vs MacBook Air (M3, 13"): Fiyat/Performans Kıyaslaması',
      description: 'MacBook Air (M1, 13") ve MacBook Air (M3, 13") arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Huawei MatePad 11.5','Xiaomi Pad 6')]: {
      title: 'Huawei MatePad 11.5 ile Xiaomi Pad 6 Karşılaştırması: Hangisi Daha İyi?',
      description: 'Huawei MatePad 11.5 ve Xiaomi Pad 6 arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('Apple Watch SE (2. Nesil)','Apple Watch Ultra')]: {
      title: 'Apple Watch SE (2. Nesil) vs Apple Watch Ultra Karşılaştırması',
      description: 'Apple Watch SE (2. Nesil) ve Apple Watch Ultra arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('Samsung Galaxy S26 Ultra','Samsung Galaxy Z Fold6')]: {
      title: 'Samsung Galaxy S26 Ultra vs Samsung Galaxy Z Fold6: Hangisini Almalısınız?',
      description: 'Samsung Galaxy S26 Ultra ve Samsung Galaxy Z Fold6 arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('Nubia Z80 Ultra','Samsung Galaxy S23 Ultra')]: {
      title: 'Nubia Z80 Ultra vs Samsung Galaxy S23 Ultra: Fiyat/Performans Kıyaslaması',
      description: 'Nubia Z80 Ultra ve Samsung Galaxy S23 Ultra arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Apple iPad Pro (M4, 11")','Samsung Galaxy Tab S9 FE')]: {
      title: 'Apple iPad Pro (M4, 11") ile Samsung Galaxy Tab S9 FE Karşılaştırması: Hangisi Daha İyi?',
      description: 'Apple iPad Pro (M4, 11") ve Samsung Galaxy Tab S9 FE arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('Apple iPad (10. Nesil)','Samsung Galaxy Tab A9')]: {
      title: 'Apple iPad (10. Nesil) vs Samsung Galaxy Tab A9 Karşılaştırması',
      description: 'Apple iPad (10. Nesil) ve Samsung Galaxy Tab A9 arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('POCO X6 Pro','Samsung Galaxy A55')]: {
      title: 'POCO X6 Pro vs Samsung Galaxy A55: Hangisini Almalısınız?',
      description: 'POCO X6 Pro ve Samsung Galaxy A55 arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('Honor Magic8 Lite','Samsung Galaxy A55')]: {
      title: 'Honor Magic8 Lite vs Samsung Galaxy A55: Fiyat/Performans Kıyaslaması',
      description: 'Honor Magic8 Lite ve Samsung Galaxy A55 arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Reeder P13 Blue Max','Vivo V29')]: {
      title: 'Reeder P13 Blue Max ile Vivo V29 Karşılaştırması: Hangisi Daha İyi?',
      description: 'Reeder P13 Blue Max ve Vivo V29 arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('MacBook Air (M3, 13")','MacBook Pro 14" (M4)')]: {
      title: 'MacBook Air (M3, 13") vs MacBook Pro 14" (M4) Karşılaştırması',
      description: 'MacBook Air (M3, 13") ve MacBook Pro 14" (M4) arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('HP Omen 16','Lenovo Legion 5 Pro')]: {
      title: 'HP Omen 16 vs Lenovo Legion 5 Pro: Hangisini Almalısınız?',
      description: 'HP Omen 16 ve Lenovo Legion 5 Pro arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('Apple iPhone SE (2022)','iPhone 15 Pro')]: {
      title: 'Apple iPhone SE (2022) vs iPhone 15 Pro: Fiyat/Performans Kıyaslaması',
      description: 'Apple iPhone SE (2022) ve iPhone 15 Pro arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Casper VIA M40','Vivo V29')]: {
      title: 'Casper VIA M40 ile Vivo V29 Karşılaştırması: Hangisi Daha İyi?',
      description: 'Casper VIA M40 ve Vivo V29 arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('Samsung Galaxy S25 Ultra','Samsung Galaxy Z Flip6')]: {
      title: 'Samsung Galaxy S25 Ultra vs Samsung Galaxy Z Flip6 Karşılaştırması',
      description: 'Samsung Galaxy S25 Ultra ve Samsung Galaxy Z Flip6 arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('iPhone 15','Samsung Galaxy S24')]: {
      title: 'iPhone 15 vs Samsung Galaxy S24: Hangisini Almalısınız?',
      description: 'iPhone 15 ve Samsung Galaxy S24 arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('Huawei MateBook D14','MacBook Pro 14" (M1 Pro)')]: {
      title: 'Huawei MateBook D14 vs MacBook Pro 14" (M1 Pro): Fiyat/Performans Kıyaslaması',
      description: 'Huawei MateBook D14 ve MacBook Pro 14" (M1 Pro) arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('HP Omen 16','Monster Abra A5 V21')]: {
      title: 'HP Omen 16 ile Monster Abra A5 V21 Karşılaştırması: Hangisi Daha İyi?',
      description: 'HP Omen 16 ve Monster Abra A5 V21 arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('Hisense 55U7','TCL 65C655')]: {
      title: 'Hisense 55U7 vs TCL 65C655 Karşılaştırması',
      description: 'Hisense 55U7 ve TCL 65C655 arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('Apple Watch Series 6','Apple Watch Series 9')]: {
      title: 'Apple Watch Series 6 vs Apple Watch Series 9: Hangisini Almalısınız?',
      description: 'Apple Watch Series 6 ve Apple Watch Series 9 arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('Samsung Galaxy S25 Ultra','Xiaomi 15')]: {
      title: 'Samsung Galaxy S25 Ultra vs Xiaomi 15: Fiyat/Performans Kıyaslaması',
      description: 'Samsung Galaxy S25 Ultra ve Xiaomi 15 arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('AirPods Pro (2. Nesil)','Huawei FreeBuds Pro 3')]: {
      title: 'AirPods Pro (2. Nesil) ile Huawei FreeBuds Pro 3 Karşılaştırması: Hangisi Daha İyi?',
      description: 'AirPods Pro (2. Nesil) ve Huawei FreeBuds Pro 3 arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('Honor Magic8 Pro','Samsung Galaxy S25 Ultra')]: {
      title: 'Honor Magic8 Pro vs Samsung Galaxy S25 Ultra Karşılaştırması',
      description: 'Honor Magic8 Pro ve Samsung Galaxy S25 Ultra arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('Apple AirPods 4','Beats Studio Buds+')]: {
      title: 'Apple AirPods 4 vs Beats Studio Buds+: Hangisini Almalısınız?',
      description: 'Apple AirPods 4 ve Beats Studio Buds+ arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('General Mobile GM Fenix II Pro 5G','Samsung Galaxy S22 Ultra')]: {
      title: 'General Mobile GM Fenix II Pro 5G vs Samsung Galaxy S22 Ultra: Fiyat/Performans Kıyaslaması',
      description: 'General Mobile GM Fenix II Pro 5G ve Samsung Galaxy S22 Ultra arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Infinix Note 40','Reeder P13 Blue Max')]: {
      title: 'Infinix Note 40 ile Reeder P13 Blue Max Karşılaştırması: Hangisi Daha İyi?',
      description: 'Infinix Note 40 ve Reeder P13 Blue Max arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('TCL 55C655','TCL 65C655')]: {
      title: 'TCL 55C655 vs TCL 65C655 Karşılaştırması',
      description: 'TCL 55C655 ve TCL 65C655 arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('Huawei P60 Pro','Samsung Galaxy S24 Ultra')]: {
      title: 'Huawei P60 Pro vs Samsung Galaxy S24 Ultra: Hangisini Almalısınız?',
      description: 'Huawei P60 Pro ve Samsung Galaxy S24 Ultra arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('Asus ROG Strix G16','Casper Excalibur G915')]: {
      title: 'Asus ROG Strix G16 vs Casper Excalibur G915: Fiyat/Performans Kıyaslaması',
      description: 'Asus ROG Strix G16 ve Casper Excalibur G915 arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('JBL Live Pro 2','Xiaomi Redmi Buds 5')]: {
      title: 'JBL Live Pro 2 ile Xiaomi Redmi Buds 5 Karşılaştırması: Hangisi Daha İyi?',
      description: 'JBL Live Pro 2 ve Xiaomi Redmi Buds 5 arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('General Mobile GM Era 50','Xiaomi Redmi 13C')]: {
      title: 'General Mobile GM Era 50 vs Xiaomi Redmi 13C Karşılaştırması',
      description: 'General Mobile GM Era 50 ve Xiaomi Redmi 13C arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('Apple Watch Series 11 (42mm)','Huawei Watch GT 5')]: {
      title: 'Apple Watch Series 11 (42mm) vs Huawei Watch GT 5: Hangisini Almalısınız?',
      description: 'Apple Watch Series 11 (42mm) ve Huawei Watch GT 5 arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('Sony WH-1000XM4','Sony WH-1000XM5')]: {
      title: 'Sony WH-1000XM4 vs Sony WH-1000XM5: Fiyat/Performans Kıyaslaması',
      description: 'Sony WH-1000XM4 ve Sony WH-1000XM5 arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Apple Watch Series 6','Apple Watch Series 7')]: {
      title: 'Apple Watch Series 6 ile Apple Watch Series 7 Karşılaştırması: Hangisi Daha İyi?',
      description: 'Apple Watch Series 6 ve Apple Watch Series 7 arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('Apple AirPods Pro 3','Sony WH-1000XM5')]: {
      title: 'Apple AirPods Pro 3 vs Sony WH-1000XM5 Karşılaştırması',
      description: 'Apple AirPods Pro 3 ve Sony WH-1000XM5 arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('iPhone 11','iPhone 15')]: {
      title: 'iPhone 11 vs iPhone 15: Hangisini Almalısınız?',
      description: 'iPhone 11 ve iPhone 15 arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('TCL 55C655','TCL 65C6K')]: {
      title: 'TCL 55C655 vs TCL 65C6K: Fiyat/Performans Kıyaslaması',
      description: 'TCL 55C655 ve TCL 65C6K arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Apple Watch Series 8','Honor Watch GS 4')]: {
      title: 'Apple Watch Series 8 ile Honor Watch GS 4 Karşılaştırması: Hangisi Daha İyi?',
      description: 'Apple Watch Series 8 ve Honor Watch GS 4 arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('POCO X6 Pro','Samsung Galaxy S22 Ultra')]: {
      title: 'POCO X6 Pro vs Samsung Galaxy S22 Ultra Karşılaştırması',
      description: 'POCO X6 Pro ve Samsung Galaxy S22 Ultra arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('Lenovo Legion 5 Pro','MSI Katana 15')]: {
      title: 'Lenovo Legion 5 Pro vs MSI Katana 15: Hangisini Almalısınız?',
      description: 'Lenovo Legion 5 Pro ve MSI Katana 15 arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('Apple iPad Pro (M4, 11")','Huawei MatePad Pro 13.2')]: {
      title: 'Apple iPad Pro (M4, 11") vs Huawei MatePad Pro 13.2: Fiyat/Performans Kıyaslaması',
      description: 'Apple iPad Pro (M4, 11") ve Huawei MatePad Pro 13.2 arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Apple Watch Ultra','Polar Vantage V3')]: {
      title: 'Apple Watch Ultra ile Polar Vantage V3 Karşılaştırması: Hangisi Daha İyi?',
      description: 'Apple Watch Ultra ve Polar Vantage V3 arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('iPhone 14','Samsung Galaxy S26 Ultra')]: {
      title: 'iPhone 14 vs Samsung Galaxy S26 Ultra Karşılaştırması',
      description: 'iPhone 14 ve Samsung Galaxy S26 Ultra arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('Casper VIA A40','Tecno Camon 30')]: {
      title: 'Casper VIA A40 vs Tecno Camon 30: Hangisini Almalısınız?',
      description: 'Casper VIA A40 ve Tecno Camon 30 arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('iPhone 13 Pro','iPhone 16')]: {
      title: 'iPhone 13 Pro vs iPhone 16: Fiyat/Performans Kıyaslaması',
      description: 'iPhone 13 Pro ve iPhone 16 arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('iPhone 14 Pro','Samsung Galaxy S24 Ultra')]: {
      title: 'iPhone 14 Pro ile Samsung Galaxy S24 Ultra Karşılaştırması: Hangisi Daha İyi?',
      description: 'iPhone 14 Pro ve Samsung Galaxy S24 Ultra arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('Anker Soundcore R50i NC','JBL Tune 510BT')]: {
      title: 'Anker Soundcore R50i NC vs JBL Tune 510BT Karşılaştırması',
      description: 'Anker Soundcore R50i NC ve JBL Tune 510BT arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('Hisense 55U7','TCL 65C6K')]: {
      title: 'Hisense 55U7 vs TCL 65C6K: Hangisini Almalısınız?',
      description: 'Hisense 55U7 ve TCL 65C6K arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('iPhone 14 Pro','iPhone 16 Pro')]: {
      title: 'iPhone 14 Pro vs iPhone 16 Pro: Fiyat/Performans Kıyaslaması',
      description: 'iPhone 14 Pro ve iPhone 16 Pro arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('iPhone 15 Pro','iPhone 16')]: {
      title: 'iPhone 15 Pro ile iPhone 16 Karşılaştırması: Hangisi Daha İyi?',
      description: 'iPhone 15 Pro ve iPhone 16 arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('Samsung Galaxy Buds3','Xiaomi Buds 4')]: {
      title: 'Samsung Galaxy Buds3 vs Xiaomi Buds 4 Karşılaştırması',
      description: 'Samsung Galaxy Buds3 ve Xiaomi Buds 4 arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('Acer Nitro Lite 16','Casper Nirvana X500')]: {
      title: 'Acer Nitro Lite 16 vs Casper Nirvana X500: Hangisini Almalısınız?',
      description: 'Acer Nitro Lite 16 ve Casper Nirvana X500 arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('Fujifilm X-T5','Sony ZV-E10')]: {
      title: 'Fujifilm X-T5 vs Sony ZV-E10: Fiyat/Performans Kıyaslaması',
      description: 'Fujifilm X-T5 ve Sony ZV-E10 arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('TCL 65C6K','Xiaomi TV A Pro 55')]: {
      title: 'TCL 65C6K ile Xiaomi TV A Pro 55 Karşılaştırması: Hangisi Daha İyi?',
      description: 'TCL 65C6K ve Xiaomi TV A Pro 55 arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('Apple AirPods Pro 3','Samsung Galaxy Buds3')]: {
      title: 'Apple AirPods Pro 3 vs Samsung Galaxy Buds3 Karşılaştırması',
      description: 'Apple AirPods Pro 3 ve Samsung Galaxy Buds3 arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('Casper VIA A40','Vivo V29')]: {
      title: 'Casper VIA A40 vs Vivo V29: Hangisini Almalısınız?',
      description: 'Casper VIA A40 ve Vivo V29 arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('Lenovo Tab M10 Plus','Xiaomi Redmi Pad 2 Pro')]: {
      title: 'Lenovo Tab M10 Plus vs Xiaomi Redmi Pad 2 Pro: Fiyat/Performans Kıyaslaması',
      description: 'Lenovo Tab M10 Plus ve Xiaomi Redmi Pad 2 Pro arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Hisense 55U7','TCL 55C655')]: {
      title: 'Hisense 55U7 ile TCL 55C655 Karşılaştırması: Hangisi Daha İyi?',
      description: 'Hisense 55U7 ve TCL 55C655 arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('iFFALCON 65U95A','Philips 55PUS8118')]: {
      title: 'iFFALCON 65U95A vs Philips 55PUS8118 Karşılaştırması',
      description: 'iFFALCON 65U95A ve Philips 55PUS8118 arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('Apple Watch Series 11 (42mm)','Garmin Forerunner 165')]: {
      title: 'Apple Watch Series 11 (42mm) vs Garmin Forerunner 165: Hangisini Almalısınız?',
      description: 'Apple Watch Series 11 (42mm) ve Garmin Forerunner 165 arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('Honor 600 Pro','Samsung Galaxy Z Flip6')]: {
      title: 'Honor 600 Pro vs Samsung Galaxy Z Flip6: Fiyat/Performans Kıyaslaması',
      description: 'Honor 600 Pro ve Samsung Galaxy Z Flip6 arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Regal 55R8UB','TCL 65C655')]: {
      title: 'Regal 55R8UB ile TCL 65C655 Karşılaştırması: Hangisi Daha İyi?',
      description: 'Regal 55R8UB ve TCL 65C655 arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('General Mobile GM 26 Pro 5G','OnePlus 12')]: {
      title: 'General Mobile GM 26 Pro 5G vs OnePlus 12 Karşılaştırması',
      description: 'General Mobile GM 26 Pro 5G ve OnePlus 12 arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('iPhone 12','Samsung Galaxy S26 Ultra')]: {
      title: 'iPhone 12 vs Samsung Galaxy S26 Ultra: Hangisini Almalısınız?',
      description: 'iPhone 12 ve Samsung Galaxy S26 Ultra arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('General Mobile GM Fenix II Pro 5G','Xiaomi 14')]: {
      title: 'General Mobile GM Fenix II Pro 5G vs Xiaomi 14: Fiyat/Performans Kıyaslaması',
      description: 'General Mobile GM Fenix II Pro 5G ve Xiaomi 14 arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Apple AirPods Pro 3','Sony WH-1000XM4')]: {
      title: 'Apple AirPods Pro 3 ile Sony WH-1000XM4 Karşılaştırması: Hangisi Daha İyi?',
      description: 'Apple AirPods Pro 3 ve Sony WH-1000XM4 arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('Apple iPad Pro (M2, 11")','Huawei MatePad Pro 13.2')]: {
      title: 'Apple iPad Pro (M2, 11") vs Huawei MatePad Pro 13.2 Karşılaştırması',
      description: 'Apple iPad Pro (M2, 11") ve Huawei MatePad Pro 13.2 arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('Regal 55R8UB','TCL 55C655')]: {
      title: 'Regal 55R8UB vs TCL 55C655: Hangisini Almalısınız?',
      description: 'Regal 55R8UB ve TCL 55C655 arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('Honor Magic8 Pro','iPhone 13')]: {
      title: 'Honor Magic8 Pro vs iPhone 13: Fiyat/Performans Kıyaslaması',
      description: 'Honor Magic8 Pro ve iPhone 13 arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Honor 200 Pro','Samsung Galaxy A55')]: {
      title: 'Honor 200 Pro ile Samsung Galaxy A55 Karşılaştırması: Hangisi Daha İyi?',
      description: 'Honor 200 Pro ve Samsung Galaxy A55 arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('General Mobile GM Era 50','POCO X6 Pro')]: {
      title: 'General Mobile GM Era 50 vs POCO X6 Pro Karşılaştırması',
      description: 'General Mobile GM Era 50 ve POCO X6 Pro arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('Casper VIA M40','Tecno Camon 30')]: {
      title: 'Casper VIA M40 vs Tecno Camon 30: Hangisini Almalısınız?',
      description: 'Casper VIA M40 ve Tecno Camon 30 arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('iPhone 11','Samsung Galaxy S26 Ultra')]: {
      title: 'iPhone 11 vs Samsung Galaxy S26 Ultra: Fiyat/Performans Kıyaslaması',
      description: 'iPhone 11 ve Samsung Galaxy S26 Ultra arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Amazon Fire HD 10','Apple iPad Pro (M1, 11")')]: {
      title: 'Amazon Fire HD 10 ile Apple iPad Pro (M1, 11") Karşılaştırması: Hangisi Daha İyi?',
      description: 'Amazon Fire HD 10 ve Apple iPad Pro (M1, 11") arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('Sony A7 IV','Sony Alpha a6400')]: {
      title: 'Sony A7 IV vs Sony Alpha a6400 Karşılaştırması',
      description: 'Sony A7 IV ve Sony Alpha a6400 arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('Huawei MatePad 11.5','Lenovo Tab M10 Plus')]: {
      title: 'Huawei MatePad 11.5 vs Lenovo Tab M10 Plus: Hangisini Almalısınız?',
      description: 'Huawei MatePad 11.5 ve Lenovo Tab M10 Plus arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('Huawei FreeBuds Pro 3','Samsung Galaxy Buds3')]: {
      title: 'Huawei FreeBuds Pro 3 vs Samsung Galaxy Buds3: Fiyat/Performans Kıyaslaması',
      description: 'Huawei FreeBuds Pro 3 ve Samsung Galaxy Buds3 arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Nubia Z80 Ultra','Samsung Galaxy S24 Ultra')]: {
      title: 'Nubia Z80 Ultra ile Samsung Galaxy S24 Ultra Karşılaştırması: Hangisi Daha İyi?',
      description: 'Nubia Z80 Ultra ve Samsung Galaxy S24 Ultra arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('Google Pixel Watch 2','Samsung Galaxy Watch7')]: {
      title: 'Google Pixel Watch 2 vs Samsung Galaxy Watch7 Karşılaştırması',
      description: 'Google Pixel Watch 2 ve Samsung Galaxy Watch7 arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('DJI Osmo Pocket 3','Sony A7 IV')]: {
      title: 'DJI Osmo Pocket 3 vs Sony A7 IV: Hangisini Almalısınız?',
      description: 'DJI Osmo Pocket 3 ve Sony A7 IV arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('Casper VIA X40','Infinix Note 40')]: {
      title: 'Casper VIA X40 vs Infinix Note 40: Fiyat/Performans Kıyaslaması',
      description: 'Casper VIA X40 ve Infinix Note 40 arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('General Mobile GM 26 Pro 5G','Samsung Galaxy S22 Ultra')]: {
      title: 'General Mobile GM 26 Pro 5G ile Samsung Galaxy S22 Ultra Karşılaştırması: Hangisi Daha İyi?',
      description: 'General Mobile GM 26 Pro 5G ve Samsung Galaxy S22 Ultra arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('Samsung Galaxy Tab A9','Samsung Galaxy Tab S9 FE')]: {
      title: 'Samsung Galaxy Tab A9 vs Samsung Galaxy Tab S9 FE Karşılaştırması',
      description: 'Samsung Galaxy Tab A9 ve Samsung Galaxy Tab S9 FE arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('MacBook Pro 14" (M4)','MSI Modern 14')]: {
      title: 'MacBook Pro 14" (M4) vs MSI Modern 14: Hangisini Almalısınız?',
      description: 'MacBook Pro 14" (M4) ve MSI Modern 14 arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('DJI Osmo Pocket 3','Fujifilm X-T5')]: {
      title: 'DJI Osmo Pocket 3 vs Fujifilm X-T5: Fiyat/Performans Kıyaslaması',
      description: 'DJI Osmo Pocket 3 ve Fujifilm X-T5 arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Apple iPad Air (4. Nesil)','Samsung Galaxy Tab S11 Ultra')]: {
      title: 'Apple iPad Air (4. Nesil) ile Samsung Galaxy Tab S11 Ultra Karşılaştırması: Hangisi Daha İyi?',
      description: 'Apple iPad Air (4. Nesil) ve Samsung Galaxy Tab S11 Ultra arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('Casper VIA X40','Vivo V29')]: {
      title: 'Casper VIA X40 vs Vivo V29 Karşılaştırması',
      description: 'Casper VIA X40 ve Vivo V29 arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('Apple Watch Series 6','Honor Watch GS 4')]: {
      title: 'Apple Watch Series 6 vs Honor Watch GS 4: Hangisini Almalısınız?',
      description: 'Apple Watch Series 6 ve Honor Watch GS 4 arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('Honor Magic8 Lite','iPhone 12')]: {
      title: 'Honor Magic8 Lite vs iPhone 12: Fiyat/Performans Kıyaslaması',
      description: 'Honor Magic8 Lite ve iPhone 12 arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Apple MacBook Air (M5, 13")','Dell XPS 13 9340')]: {
      title: 'Apple MacBook Air (M5, 13") ile Dell XPS 13 9340 Karşılaştırması: Hangisi Daha İyi?',
      description: 'Apple MacBook Air (M5, 13") ve Dell XPS 13 9340 arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('Huawei P60 Pro','iPhone 13 Pro')]: {
      title: 'Huawei P60 Pro vs iPhone 13 Pro Karşılaştırması',
      description: 'Huawei P60 Pro ve iPhone 13 Pro arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('Hisense 55U7','Vestel 65UA9500')]: {
      title: 'Hisense 55U7 vs Vestel 65UA9500: Hangisini Almalısınız?',
      description: 'Hisense 55U7 ve Vestel 65UA9500 arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('iPhone 17','Samsung Galaxy S26 Ultra')]: {
      title: 'iPhone 17 vs Samsung Galaxy S26 Ultra: Fiyat/Performans Kıyaslaması',
      description: 'iPhone 17 ve Samsung Galaxy S26 Ultra arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('iPhone 15 Pro','Samsung Galaxy Z Fold6')]: {
      title: 'iPhone 15 Pro ile Samsung Galaxy Z Fold6 Karşılaştırması: Hangisi Daha İyi?',
      description: 'iPhone 15 Pro ve Samsung Galaxy Z Fold6 arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('Casper VIA M40','Xiaomi Redmi Note 13 Pro')]: {
      title: 'Casper VIA M40 vs Xiaomi Redmi Note 13 Pro Karşılaştırması',
      description: 'Casper VIA M40 ve Xiaomi Redmi Note 13 Pro arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('DJI Osmo Pocket 3','Nikon Z50')]: {
      title: 'DJI Osmo Pocket 3 vs Nikon Z50: Hangisini Almalısınız?',
      description: 'DJI Osmo Pocket 3 ve Nikon Z50 arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('Apple Watch Ultra','Samsung Galaxy Watch7')]: {
      title: 'Apple Watch Ultra vs Samsung Galaxy Watch7: Fiyat/Performans Kıyaslaması',
      description: 'Apple Watch Ultra ve Samsung Galaxy Watch7 arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Casper VIA A40','Infinix Note 40')]: {
      title: 'Casper VIA A40 ile Infinix Note 40 Karşılaştırması: Hangisi Daha İyi?',
      description: 'Casper VIA A40 ve Infinix Note 40 arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('Casper VIA A40','Realme 12 Pro+')]: {
      title: 'Casper VIA A40 vs Realme 12 Pro+ Karşılaştırması',
      description: 'Casper VIA A40 ve Realme 12 Pro+ arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('Casper VIA X40','Reeder P13 Blue Max')]: {
      title: 'Casper VIA X40 vs Reeder P13 Blue Max: Hangisini Almalısınız?',
      description: 'Casper VIA X40 ve Reeder P13 Blue Max arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('Anker Soundcore R50i NC','Marshall Minor III')]: {
      title: 'Anker Soundcore R50i NC vs Marshall Minor III: Fiyat/Performans Kıyaslaması',
      description: 'Anker Soundcore R50i NC ve Marshall Minor III arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Casper VIA M40','POCO X6 Pro')]: {
      title: 'Casper VIA M40 ile POCO X6 Pro Karşılaştırması: Hangisi Daha İyi?',
      description: 'Casper VIA M40 ve POCO X6 Pro arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('General Mobile GM Era 50','Infinix Note 40')]: {
      title: 'General Mobile GM Era 50 vs Infinix Note 40 Karşılaştırması',
      description: 'General Mobile GM Era 50 ve Infinix Note 40 arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('Lenovo Yoga Tab 11','Xiaomi Redmi Pad 2 Pro')]: {
      title: 'Lenovo Yoga Tab 11 vs Xiaomi Redmi Pad 2 Pro: Hangisini Almalısınız?',
      description: 'Lenovo Yoga Tab 11 ve Xiaomi Redmi Pad 2 Pro arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('Reeder S19 Max Pro S','Samsung Galaxy A26 5G')]: {
      title: 'Reeder S19 Max Pro S vs Samsung Galaxy A26 5G: Fiyat/Performans Kıyaslaması',
      description: 'Reeder S19 Max Pro S ve Samsung Galaxy A26 5G arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Dell XPS 13 9340','MacBook Air (M2, 13")')]: {
      title: 'Dell XPS 13 9340 ile MacBook Air (M2, 13") Karşılaştırması: Hangisi Daha İyi?',
      description: 'Dell XPS 13 9340 ve MacBook Air (M2, 13") arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('Huawei MateBook D14','MSI Modern 14')]: {
      title: 'Huawei MateBook D14 vs MSI Modern 14 Karşılaştırması',
      description: 'Huawei MateBook D14 ve MSI Modern 14 arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('Casper VIA X40','Tecno Camon 30')]: {
      title: 'Casper VIA X40 vs Tecno Camon 30: Hangisini Almalısınız?',
      description: 'Casper VIA X40 ve Tecno Camon 30 arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('General Mobile GM Fenix II Pro 5G','Nubia Z80 Ultra')]: {
      title: 'General Mobile GM Fenix II Pro 5G vs Nubia Z80 Ultra: Fiyat/Performans Kıyaslaması',
      description: 'General Mobile GM Fenix II Pro 5G ve Nubia Z80 Ultra arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Lenovo ThinkPad E14','MacBook Air (M3, 13")')]: {
      title: 'Lenovo ThinkPad E14 ile MacBook Air (M3, 13") Karşılaştırması: Hangisi Daha İyi?',
      description: 'Lenovo ThinkPad E14 ve MacBook Air (M3, 13") arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('Casper Excalibur G870','HP Omen 16')]: {
      title: 'Casper Excalibur G870 vs HP Omen 16 Karşılaştırması',
      description: 'Casper Excalibur G870 ve HP Omen 16 arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('iPhone 13 Pro','iPhone 16 Pro')]: {
      title: 'iPhone 13 Pro vs iPhone 16 Pro: Hangisini Almalısınız?',
      description: 'iPhone 13 Pro ve iPhone 16 Pro arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('JBL Live Pro 2','Sony WF-C510')]: {
      title: 'JBL Live Pro 2 vs Sony WF-C510: Fiyat/Performans Kıyaslaması',
      description: 'JBL Live Pro 2 ve Sony WF-C510 arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Reeder P13 Blue Max','Tecno Camon 30')]: {
      title: 'Reeder P13 Blue Max ile Tecno Camon 30 Karşılaştırması: Hangisi Daha İyi?',
      description: 'Reeder P13 Blue Max ve Tecno Camon 30 arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('Acer Nitro Lite 16','Dell Inspiron 15 3520')]: {
      title: 'Acer Nitro Lite 16 vs Dell Inspiron 15 3520 Karşılaştırması',
      description: 'Acer Nitro Lite 16 ve Dell Inspiron 15 3520 arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('Casper Excalibur G915','MacBook Pro 14" (M3)')]: {
      title: 'Casper Excalibur G915 vs MacBook Pro 14" (M3): Hangisini Almalısınız?',
      description: 'Casper Excalibur G915 ve MacBook Pro 14" (M3) arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('JBL Live Pro 2','Marshall Minor III')]: {
      title: 'JBL Live Pro 2 vs Marshall Minor III: Fiyat/Performans Kıyaslaması',
      description: 'JBL Live Pro 2 ve Marshall Minor III arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Honor 200 Pro','Honor Magic8 Lite')]: {
      title: 'Honor 200 Pro ile Honor Magic8 Lite Karşılaştırması: Hangisi Daha İyi?',
      description: 'Honor 200 Pro ve Honor Magic8 Lite arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('Canon PowerShot G7X Mark III','Nikon Z50')]: {
      title: 'Canon PowerShot G7X Mark III vs Nikon Z50 Karşılaştırması',
      description: 'Canon PowerShot G7X Mark III ve Nikon Z50 arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('Philips 55PUS8118','Samsung 55QN80F')]: {
      title: 'Philips 55PUS8118 vs Samsung 55QN80F: Hangisini Almalısınız?',
      description: 'Philips 55PUS8118 ve Samsung 55QN80F arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('DJI Osmo Pocket 3','Fujifilm X100VI')]: {
      title: 'DJI Osmo Pocket 3 vs Fujifilm X100VI: Fiyat/Performans Kıyaslaması',
      description: 'DJI Osmo Pocket 3 ve Fujifilm X100VI arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Honor MagicPad 4','Samsung Galaxy Tab A9')]: {
      title: 'Honor MagicPad 4 ile Samsung Galaxy Tab A9 Karşılaştırması: Hangisi Daha İyi?',
      description: 'Honor MagicPad 4 ve Samsung Galaxy Tab A9 arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('Casper VIA A40','POCO X6 Pro')]: {
      title: 'Casper VIA A40 vs POCO X6 Pro Karşılaştırması',
      description: 'Casper VIA A40 ve POCO X6 Pro arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('Huawei MateBook D14','Samsung Galaxy Book4')]: {
      title: 'Huawei MateBook D14 vs Samsung Galaxy Book4: Hangisini Almalısınız?',
      description: 'Huawei MateBook D14 ve Samsung Galaxy Book4 arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('iPhone 13 Pro','Nubia Z80 Ultra')]: {
      title: 'iPhone 13 Pro vs Nubia Z80 Ultra: Fiyat/Performans Kıyaslaması',
      description: 'iPhone 13 Pro ve Nubia Z80 Ultra arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Infinix Note 40','Xiaomi Redmi Note 13 Pro')]: {
      title: 'Infinix Note 40 ile Xiaomi Redmi Note 13 Pro Karşılaştırması: Hangisi Daha İyi?',
      description: 'Infinix Note 40 ve Xiaomi Redmi Note 13 Pro arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('Vivo V29','Xiaomi Redmi Note 13 Pro')]: {
      title: 'Vivo V29 vs Xiaomi Redmi Note 13 Pro Karşılaştırması',
      description: 'Vivo V29 ve Xiaomi Redmi Note 13 Pro arasında kalanlar için fiyat/performans karşılaştırması.'
    },
    [normPair('OnePlus 12','Samsung Galaxy S21 Ultra')]: {
      title: 'OnePlus 12 vs Samsung Galaxy S21 Ultra: Hangisini Almalısınız?',
      description: 'OnePlus 12 ve Samsung Galaxy S21 Ultra arasındaki fark neler? Detaylı karşılaştırma.'
    },
    [normPair('Apple MacBook Pro 16" (M3 Pro)','MacBook Pro 14" (M1 Pro)')]: {
      title: 'Apple MacBook Pro 16" (M3 Pro) vs MacBook Pro 14" (M1 Pro): Fiyat/Performans Kıyaslaması',
      description: 'Apple MacBook Pro 16" (M3 Pro) ve MacBook Pro 14" (M1 Pro) arasında kalanlar için performans ve fiyat karşılaştırması.'
    },
    [normPair('Apple Watch Series 10','Garmin Forerunner 165')]: {
      title: 'Apple Watch Series 10 ile Garmin Forerunner 165 Karşılaştırması: Hangisi Daha İyi?',
      description: 'Apple Watch Series 10 ve Garmin Forerunner 165 arasındaki özellik ve fiyat farkı karşılaştırması.'
    },
    [normPair('iFFALCON 65U95A','Toshiba 50UA2263DG')]: {
      title: 'iFFALCON 65U95A vs Toshiba 50UA2263DG Karşılaştırması',
      description: 'iFFALCON 65U95A ve Toshiba 50UA2263DG arasında kalanlar için fiyat/performans karşılaştırması.'
    },
  };

  const outDir = path.join(rootDir, 'karsilastir');
  // Klasörü ÖNCE temizle, eski/geçersiz kombinasyonlardan kalan yetim
  // (orphan) dosyalar birikmesin (ürün verisi değiştikçe eski dosyalar
  // hiç silinmiyordu, bu da canlıda kullanılmayan sayfalara yol açıyordu).
  if(fs.existsSync(outDir)) fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  const scores = computeScores(products);
  // 15 Aralık 2026: fiyattan bağımsız Performans puanı (shared.js computePerfScores)
  const perfScores = computePerfScores ? computePerfScores(products) : {};
  const catalog = products.filter(p => !p.upcoming);
  // AdSense içerik kalitesi: her kategori için skor bazlı yüzdelik dilim
  // haritası, en alt %20'deki ürünlerden oluşan comparison'lar noindex
  // olacak (çok düşük skorlu ürün ikilileri gerçek kullanıcı değeri
  // taşımıyor, Google'ın "low value content" örneklemesini kirletiyor).
  // 5 Ekim 2026: Skor formülü değişti ama hangi sayfanın noindex olacağı ve
  // hangi çiftlerin üretileceği BİLEREK eski skor sıralamasına (pairScores)
  // bağlı bırakıldı, aksi halde tek deploy'da ~130 karşılaştırma sayfasının
  // index/noindex durumu değişiyordu (yerel build ile ölçüldü). Bu kuralı yeni
  // skora taşımak ayrı, bilinçli bir SEO kararı olmalı.
  const pairScores = legacyPairScores(products);
  const percentileById = {};
  [...new Set(catalog.map(p => p.cat))].forEach(cat => {
    const catItems = catalog.filter(p => p.cat === cat)
      .map(p => ({ id: p.id, score: pairScores[p.id] ?? 0 }))
      .sort((a,b) => b.score - a.score);
    catItems.forEach((item, i) => {
      percentileById[item.id] = catItems.length > 1 ? i / (catItems.length - 1) : 0;
    });
  });
  // id -> [{url, otherName}], Faz 11B: ürün detay sayfalarına comparison linki eklemek için
  const productComparisons = {};

  // --- Akıllı çift üretimi: kategori içinde skora göre sırala, ---
  // --- her ürünü en yakın `neighborCount` komşusuyla eşleştir.  ---
  const pairs = [];
  const seen = new Set();

  // curated: elle seçilmiş çift (nesil zinciri / rakip markalar). Bu çiftler
  // indeksleme kararında fiyat yakınlığı şartından muaftır (bkz. spec-utils.js
  // comparisonIndexable), skor komşuluğuyla otomatik eşleşenler muaf değildir.
  const curatedKeys = new Set();
  function addPair(a, b, curated = false){
    if(!a || !b || a.id === b.id) return;
    const key = [a.id, b.id].sort().join('|');
    if(curated) curatedKeys.add(key);
    if(seen.has(key)) return;
    seen.add(key);
    pairs.push([a, b]);
  }

  // Çift seçimi ESKİ skorla yapılır (URL kalıcılığı, bkz. legacyPairScores).
  categories.forEach(cat => {
    const list = catalog.filter(p => p.cat === cat && pairScores[p.id] != null)
      .sort((a,b) => (pairScores[a.id]||0) - (pairScores[b.id]||0));

    list.forEach((p, i) => {
      for(let d = 1; d <= neighborCount; d++){
        const j = i + d;
        if(j >= list.length) break;
        addPair(p, list[j]);
      }
    });
  });

  // --- EK KURAL 1: Nesil zincirleri ---
  // Search Console verisi gösterdi ki insanlar skoru yakın ürünleri değil,
  // AYNI SERİNİN ARDIŞIK NESİLLERİNİ arıyor ("S23 Ultra vs S24 Ultra" tek
  // başına 5 farklı sorguda geçmiş). Skor bazlı eşleştirme bunları
  // kaçırıyordu çünkü nesiller arası skor farkı büyük olabiliyor.
  const GENERATION_CHAINS = [
    ['iPhone 12','iPhone 13 Pro','iPhone 14 Pro','iPhone 15 Pro','iPhone 16 Pro','Apple iPhone 17 Pro Max'],
    ['iPhone 11','iPhone 12','iPhone 13','iPhone 14','iPhone 15','iPhone 16','iPhone 17'],
    ['iPhone 13','iPhone 13 Pro'],
    ['iPhone 14','iPhone 14 Pro'],
    ['iPhone 15','iPhone 15 Pro'],
    ['iPhone 16','iPhone 16 Pro'],
    ['TCL 65C6K','iFFALCON 65U95A'],
    ['TCL 65C655','TCL 65C6K'],
    ['Samsung Galaxy S21 Ultra','Samsung Galaxy S22 Ultra','Samsung Galaxy S23 Ultra','Samsung Galaxy S24 Ultra','Samsung Galaxy S25 Ultra','Samsung Galaxy S26 Ultra'],
    ['Samsung Galaxy S24','Samsung Galaxy S24 Ultra'],
    ['MacBook Air (M1, 13")','MacBook Air (M2, 13")','MacBook Air (M3, 13")','Apple MacBook Air (M5, 13")'],
    ['MacBook Pro 14" (M1 Pro)','MacBook Pro 14" (M3)','MacBook Pro 14" (M4)'],
    ['Apple Watch Series 6','Apple Watch Series 7','Apple Watch Series 8','Apple Watch Series 9','Apple Watch Series 10','Apple Watch Series 11 (42mm)'],
    ['Apple Watch SE (2. Nesil)','Apple Watch Series 11 (42mm)'],
    ['Apple Watch SE (2. Nesil)','Apple Watch Series 10'],
    ['Apple iPad Pro (M1, 11")','Apple iPad Pro (M2, 11")','Apple iPad Pro (M4, 11")','Apple iPad Pro (M5, 11")'],
    ['Apple iPad Air (4. Nesil)','Apple iPad Pro (M2, 11")'],
    ['Sony WH-1000XM4','Sony WH-1000XM5'],
    ['AirPods Pro (2. Nesil)','Apple AirPods Pro 3'],
  ];
  const byName = {};
  catalog.forEach(p => { byName[p.name] = p; });
  GENERATION_CHAINS.forEach(chain => {
    for(let i = 0; i < chain.length - 1; i++){
      // Ardışık nesiller + bir atlamalı (S23 vs S25 gibi de aranıyor)
      addPair(byName[chain[i]], byName[chain[i+1]], true);
      if(i + 2 < chain.length) addPair(byName[chain[i]], byName[chain[i+2]], true);
    }
  });

  // --- EK KURAL 2: Marka rekabeti (aynı kategoride farklı markaların amiral gemileri) ---
  // "iPhone 13 Pro vs Samsung S23 Ultra", "ThinkPad vs MacBook Air" gibi
  // marka karşılaştırmaları da sık aranıyor ama skor bazlı eşleştirme
  // bunları çoğu zaman kaçırıyor.
  const RIVAL_PAIRS = [
    ['iPhone 16','Samsung Galaxy S24'],
    ['iPhone 15','Samsung Galaxy S24'],
    ['iPhone 17','Samsung Galaxy S26 Ultra'],
    ['iPhone 13','Samsung Galaxy S22 Ultra'],
    ['iPhone 11','Apple iPhone SE (2022)'],
    ['iPhone 13 Pro','Samsung Galaxy S23 Ultra'],
    ['iPhone 14 Pro','Samsung Galaxy S24 Ultra'],
    ['iPhone 14 Pro','Samsung Galaxy S26 Ultra'],
    ['iPhone 15 Pro','Samsung Galaxy S24 Ultra'],
    ['iPhone 16 Pro','Samsung Galaxy S25 Ultra'],
    ['Apple iPhone 17 Pro Max','Samsung Galaxy S26 Ultra'],
    ['iPhone 16 Pro','Google Pixel 8'],
    ['Samsung Galaxy Z Flip6','Samsung Galaxy S25 Ultra'],
    ['Samsung Galaxy Z Fold6','Samsung Galaxy S26 Ultra'],
    ['Lenovo ThinkPad E14','Apple MacBook Air (M5, 13")'],
    ['Lenovo ThinkPad E14','MacBook Air (M3, 13")'],
    ['Lenovo Legion 5 Pro','MacBook Pro 14" (M4)'],
    ['Canon EOS R50','Canon PowerShot G7X Mark III'],
    ['Canon EOS R6 Mark II','Sony A7 IV'],
    ['Sony WH-1000XM5','Apple AirPods Pro 3'],
    ['Sony WH-1000XM5','Bose QuietComfort Ultra Earbuds'],
    ['Samsung Galaxy Buds3','Apple AirPods Pro 3'],
    ['Huawei FreeBuds Pro 3','Samsung Galaxy Buds3'],
    ['Google Pixel Watch 2','Samsung Galaxy Watch7'],
    ['Apple Watch Series 11 (42mm)','Samsung Galaxy Watch7'],
    ['Garmin Forerunner 165','Apple Watch Ultra'],
    ['Apple iPad Pro (M4, 11")','Samsung Galaxy Tab S9 FE'],
    ['Apple iPad Pro (M4, 11")','Huawei MatePad Pro 13.2'],
    ['Huawei MatePad 11.5','Xiaomi Pad 6'],
  ];
  RIVAL_PAIRS.forEach(([n1, n2]) => addPair(byName[n1], byName[n2], true));

  // --- EK KURAL 2a: "Türkiye'de en çok aranan" listesindeki çiftler (lib/turkiye-populer.json) ---
  // Bu çiftlerin sayfası her build'de üretilir (anasayfa kartı ve /turkiye-populer.html bunlara bağlanır).
  try{
    const tp = JSON.parse(fs.readFileSync(path.join(__dirname, 'turkiye-populer.json'), 'utf8'));
    (tp.kategoriler || []).forEach(k => (k.ciftler || []).forEach(([n1, n2]) => {
      const bul = x => products.find(p => p.id === x) || byName[x];
      if(!bul(n1) || !bul(n2)) console.warn(`UYARI: turkiye-populer.json çifti katalogda bulunamadı: ${n1} | ${n2}`);
      addPair(bul(n1), bul(n2), true);
    }));
  }catch(e){ console.warn('UYARI: turkiye-populer.json okunamadı:', e.message); }

  // --- EK KURAL 2b: Editör değerlendirmesi yazılmış ikililer her zaman üretilir ---
  // (lib/editorial/karsilastir.json). Skor komşuluğu fiyatla değiştiği için
  // bu ikililer aksi halde bazı derlemelerde hiç oluşmayabiliyordu.
  {
    const byIdCat = {};
    catalog.forEach(p => { byIdCat[String(p.id)] = p; });
    editorialPairKeys().forEach(key => {
      const [x, y] = key.split('|');
      addPair(byIdCat[x], byIdCat[y], true);
    });
    // --- EK KURAL 2c: Daha önce YAYINLANMIŞ ikililer de üretilir (lib/pair-registry.js) ---
    // Böylece skor komşuluğu kaysa bile yayındaki adresler 404 olmaz. "curated"
    // DEĞİL: indeksleme kuralları aynen uygulanır, zayıf ikili noindex kalır.
    (stickyPairs || []).forEach(([x, y]) => addPair(byIdCat[String(x)], byIdCat[String(y)], false));
    // --- EK KURAL 2d: Search Console'da tıklama alan eski adreslerin ikilileri ---
    // (lib/gsc-korunan-sayfalar.txt). Bu ikili artık skor komşuluğuyla üretilmiyorsa
    // eski adres 301 ile tek bir ÜRÜN sayfasına düşüyordu (ör. tcl-55c6k-tv50-vs-
    // tcl-55q6c-tv35.html, 11 tıklama). Çift her zaman üretilsin ki yönlendirme
    // doğru karşılaştırma sayfasına gitsin.
    {
      const resolveIds = makeLegacyResolver(catalog, rootDir);
      let gscSticky = 0;
      readGscProtected(rootDir).forEach(([f, clicks]) => {
        if(clicks <= 0) return;
        const r = resolveIds(f);
        if(!r || !r.pair || r.pair[0].cat !== r.pair[1].cat) return;
        const before = pairs.length;
        addPair(r.pair[0], r.pair[1], false);
        if(pairs.length > before) gscSticky++;
      });
      if(gscSticky) console.log(`Search Console'da tıklama alan ${gscSticky} eski ikili yeniden üretildi (301 ürün yerine karşılaştırmaya gitsin).`);
    }
  }

  // --- EK KURAL 3: ESKİ (LEGACY) ÇİFTLER, URL kalıcılığı ---
  // Karşılaştırma çiftleri skor yakınlığına göre seçiliyor. Fiyatlar
  // güncellendiğinde skorlar değişiyor ve TAMAMEN FARKLI çiftler oluşuyor;
  // eski sayfalar siliniyor. Google o URL'leri zaten taramış olduğu için
  // 404 veriyorlar (bir seferinde 84 sayfa birden).
  //
  // Bu liste, daha önce üretilmiş ve dışarıdan linklenmiş/indekslenmiş
  // çiftleri kalıcı kılar. Fiyat güncellemeleri artık URL kırmıyor.
  // Yeni 404'ler çıkarsa buraya eklenmeli.
  const LEGACY_PAIRS = [
    ['iPhone 13','Samsung Galaxy S25 Ultra'],
    ['Samsung Galaxy Buds3','Sony WF-1000XM5'],
    ['Casper Excalibur G915','Huawei MateBook D14'],
    ['Realme 12 Pro+','Vivo V29'],
    ['Apple iPad Air (4. Nesil)','Apple iPad mini (7. Nesil)'],
    ['Apple iPad (10. Nesil)','Xiaomi Pad 6'],
    ['Fujifilm X100VI','Nikon Z6 III'],
    ['Apple iPad Pro (M5, 11")','Samsung Galaxy Tab A9'],
    ['Hisense 55U7','Xiaomi TV A Pro 55'],
    ['iPhone 15 Pro','Samsung Galaxy Z Flip6'],
    ['Apple iPad Air (4. Nesil)','Apple iPad Pro (M1, 11")'],
    ['Apple iPad Air (4. Nesil)','Samsung Galaxy Tab A9'],
    ['Apple iPhone 17 Pro Max','Samsung Galaxy Z Fold6'],
    ['Casper VIA A40','Xiaomi Redmi Note 13 Pro'],
    ['Samsung 43Q60D','Vestel 65UA9500'],
    ['Samsung Galaxy S24 Ultra','Samsung Galaxy Z Flip6'],
    ['Huawei Nova 12','Reeder P13 Blue Max'],
    ['iPhone 15 Pro','Samsung Galaxy S26 Ultra'],
    ['Casper VIA M40','General Mobile GM Era 50'],
    ['Nubia Z80 Ultra','Samsung Galaxy S22 Ultra'],
    ['Infinix Note 40','Tecno Camon 30'],
    ['OnePlus Watch 2','Polar Vantage V3'],
    ['Huawei P60 Pro','Samsung Galaxy S22 Ultra'],
    ['iPhone 12','ZTE Red Magic 11 Air'],
    ['General Mobile GM 26 Pro 5G','Samsung Galaxy A55'],
    ['Casper Nirvana X500','HP Pavilion 15-eg2002nt'],
    ['Casper VIA M40','TCL 50 SE'],
    ['Honor Magic8 Lite','POCO X6 Pro'],
    ['HP EliteBook 840 G10','MacBook Air (M3, 13")'],
    ['Apple MacBook Pro 16" (M3 Pro)','MacBook Pro 14" (M4)'],
    ['Google Pixel 8','Huawei P60 Pro'],
    ['Amazon Fire HD 10','Samsung Galaxy Tab A9'],
    ['Oppo Reno11','Vivo V29'],
    ['MacBook Air (M2, 13")','MacBook Pro 14" (M4)'],
    ['Casper Excalibur G870','Monster Tulpar T5 V22.1'],
    ['Amazfit GTS 4','Garmin Forerunner 165'],
    ['Canon EOS R50','Fujifilm X100VI'],
    ['Lenovo IdeaPad Slim 3','Monster Abra A5 V21'],
    ['LG OLED55B4 (OLED55B46LA)','Samsung 55QN80F'],
    ['Grundig 55 GUA 9200','Hisense 55U7'],
    ['iPhone 16 Pro','Samsung Galaxy Z Fold6'],
    ['Lenovo Legion 5 Pro','LG Gram 16'],
    ['Apple MacBook Pro 16" (M3 Pro)','MacBook Air (M3, 13")'],
    ['TCL 65C655','Toshiba 50UA2263DG'],
    ['Google Pixel 8','Samsung Galaxy S21 Ultra'],
    ['Acer Aspire 5','HP Pavilion 15-eg2002nt'],
    ['Motorola Edge 50 Pro','OnePlus 12'],
    ['Oppo Reno11','Xiaomi Redmi Note 13 Pro'],
    ['Apple MacBook Pro 16" (M3 Pro)','HP EliteBook 840 G10'],
    ['Huawei MatePad Pro 13.2','Lenovo Tab M10 Plus'],
    ['Beats Studio Buds+','Marshall Minor III'],
    ['Apple iPhone SE (2022)','iPhone 16 Pro'],
    ['POCO X6 Pro','Samsung Galaxy S21 Ultra'],
    ['Huawei Nova 12','Realme 12 Pro+'],
    ['Acer Nitro Lite 16','Casper Excalibur G870'],
    ['OnePlus Watch 2','Samsung Galaxy Watch7'],
    ['iPhone 13 Pro','Xiaomi 14'],
    ['LG OLED55B4 (OLED55B46LA)','Vestel 55UA9540'],
    ['Samsung 43Q60D','Vestel 55UA9540'],
    ['Anker Soundcore R50i NC','Xiaomi Redmi Buds 5'],
    ['Hisense 55U7','TCL 65C6K'],
    ['HP EliteBook 840 G10','MacBook Air (M2, 13")'],
    ['iPhone 13 Pro','Samsung Galaxy S24 Ultra'],
    ['Apple iPad (10. Nesil)','Apple iPad mini (7. Nesil)'],
    ['Hisense 55U7','Regal 55R8UB'],
    ['Google Pixel 8','Samsung Galaxy S22 Ultra'],
    ['Huawei MateBook D14','MacBook Pro 14" (M3)'],
    ['OnePlus 12','Samsung Galaxy A55'],
    ['Apple AirPods 4','Skullcandy Indy'],
    ['Realme 12 Pro+','Reeder P13 Blue Max'],
    ['Tecno Camon 30','Xiaomi Redmi 13C'],
    ['Fujifilm X100VI','Panasonic Lumix G100'],
    ['Apple iPad (10. Nesil)','Apple iPad Pro (M4, 11")'],
    ['Lenovo Tab M10 Plus','Samsung Galaxy Tab S9 FE'],
    ['Nothing Phone (2)','Reeder P13 Blue Max'],
    ['Samsung Galaxy S25 Ultra','Xiaomi 14'],
    ['Apple iPad (10. Nesil)','Lenovo Tab M10 Plus'],
    ['Asus Vivobook 15','LG Gram 16'],
    ['Philips 55PUS8118','TCL 65C655'],
    ['TCL 50 SE','Xiaomi Redmi 13C'],
    ['Lenovo Legion 5 Pro','MacBook Pro 14" (M1 Pro)'],
    ['JBL Tune 510BT','Xiaomi Redmi Buds 5'],
    ['Canon PowerShot G7X Mark III','Fujifilm X100VI'],
    ['Samsung Galaxy S22 Ultra','Xiaomi 14']
  ];
  LEGACY_PAIRS.forEach(([n1, n2]) => addPair(byName[n1], byName[n2]));


  let count = 0;
  const comparisonUrls = [];
  const byCategory = {}; // cat -> [{url, title}]
  // Kart küçük resmi: yalnızca dosya gerçekten varsa (assets/products/*.png yalnızca
  // seed-data'daki ürünler için üretiliyor; sonradan eklenenler için yok → 404 üretmesin).
  const cardThumb = (p) => {
    const ph = productPhotoFor ? productPhotoFor(p) : null;
    if(ph && ph.thumb) return ph.thumb.replace(/^\//, '');
    const rel = `assets/products/${productPageSlug(p.name)}-${p.id}.png`;
    return fs.existsSync(path.join(rootDir, rel)) ? rel : null;
  };

  const generatedPairs = [];
  pairs.forEach(([ham1, ham2]) => {
    // Telefonda tek "Kamera (MP)" satırı ana / ultra geniş / telefoto satırlarına ayrılır (lib/kamera-ayristir.js).
    const p1 = tabloyaBol(ham1), p2 = tabloyaBol(ham2);
    // Faz 8 GÜVENLİK KONTROLÜ: aynı ürün kendisiyle asla karşılaştırılmaz
    // (id bazlı, isim eşleşmesi değil, teorik olarak pairs listesi bunu
    // hiç üretmemeli ama ek bir güvenlik katmanı olarak açıkça engelleniyor).
    if(p1.id === p2.id) return;

    // Alfabetik sıraya göre sabit slug, P1-vs-P2 ve P2-vs-P1 için
    // iki ayrı sayfa üretip birbirini kopyalayan (duplicate content) bir
    // durum yaratmamak için tek yön seçilir.
    const [first, second] = [p1, p2].sort((a,b) => a.name.localeCompare(b.name, 'tr'));
    // Fiziksel HTML filename kısa tutulur. Tam ürün adı URL dosya adına
    // yazılmaz; ürün ID çiftinden deterministik hash ile çakışma önlenir.
    const fileName = comparisonFileName(first, second);
    const canonical = `https://teknoversus.com.tr/karsilastir/${fileName}`;
    const catSlug = SLUG_MAP[first.cat] || slugify(first.cat);
    const color = colorFor(first.cat);

    const s1 = scores[first.id], s2 = scores[second.id];
    const price1 = priceOf(first), price2 = priceOf(second);

    // ---- İndeksleme kararı (tek yerde) ----
    // (1) Eski kural: eski skor sıralamasının en alt %20'sindeki ürün içeren
    //     çiftler noindex (GSC ile trafik aldığı bilinen çiftler hariç).
    // (2) 7 Ekim 2026, AdSense "düşük değerli içerik" reddi sonrası EK kural:
    //     iki ürün de kalite eşiğini geçmeli, tabloda iki tarafta da dolu en az
    //     6 ortak satır olmalı, adları aynı olmamalı ve (skor komşuluğuyla
    //     otomatik eşleşmişlerse) fiyatları birbirinin en fazla 2 katı olmalı.
    //     87.999 ₺'lik bir iş bilgisayarı ile 41.999 ₺'lik bir giriş modelinin
    //     "skorları yakın" diye karşılaştırılması kimsenin aradığı bir sayfa
    //     değil. Kural yalnızca DARALTIR: daha önce noindex olan hiçbir sayfa
    //     bu değişiklikle indekslenebilir hale gelmez.
    const isOverridePair = !!COMPARISON_OVERRIDES[normPair(first.name,second.name)];
    const pairIsCurated = isOverridePair || curatedKeys.has([first.id, second.id].sort().join('|'));
    const pairEditorial = editorialForPair(first.id, second.id);
    // Elle yazılmış editör değerlendirmesi olan ikililer her zaman indekslenir.
    // lib/acik-karsilastirma.txt: elle açılan ikililer (bkz. trafik-noindex.js, aynı liste).
    const isNoindex = !ACIK_KARSILASTIRMALAR.has(fileName) && !pairEditorial && ((!isOverridePair && (percentileById[first.id] >= 0.8 || percentileById[second.id] >= 0.8))
      || !comparisonIndexable(first, second, { curated: pairIsCurated }));

    let verdict = 'İkisi de fiyat/performans açısından birbirine yakın konumda.';
    let tldrPlain = `${first.name} ile ${second.name} fiyat/performans açısından birbirine yakın konumda.`;
    let winnerId = null;
    if(s1 != null && s2 != null && s1 !== s2){
      const winner = s1 > s2 ? first : second;
      winnerId = winner.id;
      const diff = Math.abs(s1 - s2);
      verdict = `Fiyat/performans skoruna göre <strong>${esc(winner.name)}</strong> bu ikilide ${diff} puan önde.`;
      tldrPlain = `Fiyat/performans skoruna göre ${winner.name}, ${first.name} ile ${second.name} ikilisinde ${diff} puan önde.`;
    }
    // 15 Aralık 2026: Performans (fiyatsız) ve Fiyat/Performans ayrı puanlar. İkisi farklı ürünü
    // gösterebilir (güçlü ama pahalı / zayıf ama fiyatına göre iyi); kısa cevap bunu açıkça söyler.
    const pf1 = perfScores[first.id], pf2 = perfScores[second.id];
    if(pf1 != null && pf2 != null && s1 != null && s2 != null){
      const perfW = Math.abs(pf1 - pf2) >= 3 ? (pf1 > pf2 ? first : second) : null;
      const valW = Math.abs(s1 - s2) >= 3 ? (s1 > s2 ? first : second) : null;
      const pv = x => x === first ? `${pf1} ve ${pf2}` : `${pf2} ve ${pf1}`;
      const vv = x => x === first ? `${s1} ve ${s2}` : `${s2} ve ${s1}`;
      if(perfW && valW && perfW === valW){
        verdict = `<strong>${esc(perfW.name)}</strong> hem performansta (${pv(perfW)}) hem de fiyatına göre sunduğu değerde (fiyat/performans ${vv(valW)}) önde.`;
        tldrPlain = `${perfW.name}, ${first.name} ile ${second.name} ikilisinde hem performansta hem fiyat/performansta önde.`;
      } else if(perfW && valW){
        verdict = `<strong>${esc(perfW.name)}</strong> performansta önde (${pv(perfW)}), <strong>${esc(valW.name)}</strong> ise fiyatına göre daha iyi değer sunuyor (fiyat/performans ${vv(valW)}). En güçlüsünü istiyorsan ${esc(perfW.name)}, bütçe öncelikliyse ${esc(valW.name)}.`;
        tldrPlain = `${perfW.name} performansta, ${valW.name} fiyat/performansta önde.`;
      } else if(perfW){
        verdict = `<strong>${esc(perfW.name)}</strong> performansta önde (${pv(perfW)}); fiyatlarına göre sundukları değer ise birbirine yakın (fiyat/performans ${s1} ve ${s2}).`;
        tldrPlain = `${perfW.name} performansta önde, fiyat/performansları birbirine yakın.`;
      } else if(valW){
        verdict = `Performansları birbirine yakın (${pf1} ve ${pf2}); fiyatına göre daha iyi değer sunan <strong>${esc(valW.name)}</strong> (fiyat/performans ${vv(valW)}).`;
        tldrPlain = `Performansları yakın, ${valW.name} fiyat/performansta önde.`;
      } else {
        verdict = `İki ürün hem performansta (${pf1} ve ${pf2}) hem de fiyat/performansta (${s1} ve ${s2}) birbirine çok yakın; seçimi fiyat farkı ve aşağıdaki özellik farkları belirler.`;
        tldrPlain = `${first.name} ile ${second.name} performans ve fiyat/performans açısından birbirine çok yakın.`;
        winnerId = null;
      }
    }

    // 25 Aralık 2026: temel verisi eksik üründe kesin kazanan ilan edilmez.
    const zayif = [first, second].filter(x => !puan.kazananOlabilir(x));
    if(zayif.length){
      winnerId = null;
      const ad = zayif.map(x => x.name).join(' ve ');
      verdict = `<strong>${esc(ad)}</strong> için üreticinin açıklamadığı ya da henüz doğrulayamadığımız temel özellikler var, bu yüzden kesin bir kazanan göstermiyoruz. Tabloda bilinen değerleri karşılaştırabilirsin.`;
      tldrPlain = `${ad} için temel özelliklerin bir kısmı bilinmediğinden bu karşılaştırmada kesin kazanan gösterilmiyor.`;
    }

    // Ürün detay sayfasında zaten kanıtlanmış prosConsFor mantığı, aynı
    // şekilde comparison sayfasında da kullanılıyor, yeni bir sistem değil,
    // mevcut, doğrulanmış bir bileşenin yeniden kullanımı.
    function prosConsHTML(product){
      if(!prosConsFor) return '';
      const catItems = catalog.filter(p => p.cat === product.cat);
      const { pros: pl, cons: cl } = prosConsFor(product, catItems);
      if(!pl.length && !cl.length) return '';
      const clean = (s) => s.split(':')[0].replace(/\s*\([^)]*\)\s*$/, '').trim();
      return `
      <div class="proscons" style="grid-template-columns:1fr 1fr;margin-top:10px;">
        <div class="col pros"><h3 style="font-size:12.5px;">Artılar</h3><ul style="font-size:12px;">${pl.map(x=>`<li>${esc(clean(x))}</li>`).join('') || '<li>Kategori ortalamasının belirgin üzerinde olduğu bir özellik yok.</li>'}</ul></div>
        <div class="col cons"><h3 style="font-size:12.5px;">Eksiler</h3><ul style="font-size:12px;">${cl.map(x=>`<li>${esc(clean(x))}</li>`).join('') || '<li>Kategori ortalamasının belirgin altında kaldığı bir özellik yok.</li>'}</ul></div>
      </div>`;
    }


    // 24 Aralık 2026: editör metninde "kisa" varsa kısa cevap skor cümlesi yerine onu kullanır.
    // "kisa" yoksa ve veri eksikliği yüzünden puana dayalı kazanan çıkmıyorsa editörün sonuç cümlesi geçer.
    const editorKisa = pairEditorial && (pairEditorial.kisa || (zayif.length && pairEditorial.sonuc));
    if(editorKisa){ verdict = esc(editorKisa); tldrPlain = editorKisa; }

    const geoFaq = [
      { q: `${first.name} ve ${second.name} karşılaştırmasında hangisi daha iyi?`, a: tldrPlain },
      { q: `${first.name} ve ${second.name} arasındaki fiyat farkı ne kadar?`, a: (price1 && price2) ? `${first.name} ${Math.round(price1).toLocaleString('tr-TR')} ₺, ${second.name} ${Math.round(price2).toLocaleString('tr-TR')} ₺, aradaki fark ${Math.round(Math.abs(price1-price2)).toLocaleString('tr-TR')} ₺.` : `Güncel fiyatlar için her iki ürünün kendi sayfasına bakabilirsiniz.` },
    ];
    const geoFaqSchema = { "@context":"https://schema.org", "@type":"FAQPage", "mainEntity": geoFaq.map(f => ({ "@type":"Question", "name":f.q, "acceptedAnswer": { "@type":"Answer", "text":f.a } })) };

    // Karşılaştırılan iki ürünü makineye açıkça bildiren ItemList şeması.
    // Not: schema.org'da "ComparisonPage" diye resmi bir tip YOK, yaygın bir
    // yanılgı. Karşılaştırma sayfaları için doğru yapı, sıralı bir ItemList
    // içinde ürün sayfalarına bağlantı vermek. Sıralama fiyat/performans skoruna göre.
    const rankedForList = [first, second].sort((a,b) => (scores[b.id]||0) - (scores[a.id]||0));
    const itemListSchema = {
      "@context": "https://schema.org",
      "@type": "ItemList",
      "name": `${first.name} ve ${second.name} karşılaştırması`,
      "description": tldrPlain,
      "numberOfItems": 2,
      "itemListOrder": "https://schema.org/ItemListOrderDescending",
      "itemListElement": rankedForList.map((p, i) => {
        // 22 Aralık 2026: Algoritmik puan "Review" olarak işaretlenmiyor (kullanıcı ya da
        // editör puanı değil) ve satış teklifi olmadığı için Product da kullanılmıyor;
        // Google puansız Product'ı "alan eksik" sayar. Sade sıralı liste yeterli.
        return { "@type": "ListItem", "position": i + 1, "name": p.name,
          "url": `https://teknoversus.com.tr/urun/${productPageSlug(p.name)}-${p.id}.html` };
      })
    };

    // Tüm spec anahtarlarının birleşimi (iki üründe de olmayan alan boş gösterilir)
    // 6 Ekim 2026: İki üründe de değeri olmayan ("Belirtilmemiş") satırlar gösterilmez;
    // yalnızca birinde olanın boş tarafı "—" görünür.
    const allKeys = [...new Set([
      ...Object.keys(first.specs || {}),
      ...Object.keys(second.specs || {})
    ])].filter(k => !specValueMissing((first.specs||{})[k]) || !specValueMissing((second.specs||{})[k]));

    const cellOf = (v, k) => {
      if(specValueMissing(v)) return '—';
      // Fiyat satırı ham sayı ("139999.0") yerine okunur biçimde: "139.999 ₺"
      if(/fiyat/i.test(k) && /^\d+(\.\d+)?$/.test(String(v).trim())) return Math.round(parseFloat(v)).toLocaleString('tr-TR') + ' ₺';
      return v;
    };
    // 24 Kasım 2026 denetimi: tabloda yalnızca İKİ üründe de bilinen özellikler satır olur;
    // sadece birinde bilinenler tablonun altında ayrı listelenir (tabloda "—" yığını olmasın).
    const shared = allKeys.filter(k => !specValueMissing((first.specs||{})[k]) && !specValueMissing((second.specs||{})[k]));
    // 15 Aralık 2026 denetimi: yalnızca birinde kayıtlı satır azsa (Pil, NFC, Wi-Fi 7 gibi kritik veriler) tabloda
    // kalır, eksik tarafta "Belirtilmemiş" yazar; çok fazlaysa eski davranış (alta ayrı liste) sürer.
    const oneSided = allKeys.filter(k => !shared.includes(k));
    const tableKeys = shared.length >= 4 ? (oneSided.length <= 6 ? allKeys : shared) : allKeys;
    const onlyOf = prod => allKeys.filter(k => !tableKeys.includes(k) && !specValueMissing((prod.specs||{})[k]))
      .map(k => `${esc(k)}: ${esc(cellOf(prod.specs[k], k))}`);
    // 14 Aralık 2026: gruplu tablo (sekmeler), "Üstün" rozeti yalnızca ölçülebilir satırlarda (lib/spec-table.js).
    const specWin = specTable.pairWinners(first, second);
    // 15 Aralık 2026 denetimi: artı/eksi kutuları iki ürünü KATEGORİ ortalamasına göre değerlendirdiği için
    // aynı seviyedeki iki üründe (ör. iki amiral gemisi) birebir aynı maddeler çıkıyordu. Artık ikiliye özel:
    // artı = rakibe göre üstün olduğu ölçülebilir özellikler (sayfadaki "Üstün" rozetleriyle aynı veri),
    // eksi = rakibin üstün olduğu özellikler. İkisinde de fark yoksa eski kategori mantığına dönülür.
    const pairLines = (me, other, side) => {
      const pm = side === 'a' ? price1 : price2, po = side === 'a' ? price2 : price1;
      const mine = [], theirs = [];
      Object.keys(specWin).forEach(k => {
        if(/^sil$/i.test(k)) return;
        const mv = cellOf((me.specs||{})[k], k), ov = cellOf((other.specs||{})[k], k);
        if(specWin[k] === side) mine.push(`${k}: ${mv} (rakipte ${ov})`);
        else theirs.push(`${k}: ${mv} (rakipte ${ov})`);
      });
      if(pm && po && Math.abs(pm - po) / Math.max(pm, po) >= 0.05){
        const line = `Fiyat: ${Math.round(pm).toLocaleString('tr-TR')} ₺ (rakipte ${Math.round(po).toLocaleString('tr-TR')} ₺)`;
        (pm < po ? mine : theirs).push(line);
      }
      return { pros: mine.slice(0, 4), cons: theirs.slice(0, 4) };
    };
    const pairProsConsHTML = (me, other, side) => {
      const { pros: pl, cons: cl } = pairLines(me, other, side);
      if(!pl.length && !cl.length) return prosConsHTML(me);
      // Bir ürünün eksisi diğerinin artısıyla aynı satırdı; yalnızca artılar yazılır (23 Aralık 2026).
      return `
      <div class="col pros" style="margin-top:10px;"><h3 style="font-size:12.5px;">Öne çıktığı yerler</h3><ul style="font-size:12px;">${pl.map(x=>`<li>${esc(x)}</li>`).join('') || '<li>Ölçülebilir bir özellikte rakibinin önüne geçmiyor.</li>'}</ul></div>`;
    };
    const firstProsCons = pairProsConsHTML(first, second, 'a');
    const secondProsCons = pairProsConsHTML(second, first, 'b');
    const specTabs = specTable.groupTabs(tableKeys);
    const winCell = (v, k, side) => {
      const w = specWin[k] === side;
      return `<td role="cell"${w ? ' class="win"' : ''}>${esc(specValueMissing(v) ? 'Belirtilmemiş' : cellOf(v, k))}${w ? ' <span class="win-badge">Üstün</span>' : ''}</td>`;
    };
    // role= bildirimleri: mobilde tablo display:block/grid olunca bazı ekran okuyucular tablo rolünü düşürür.
    const rows = specTable.sortKeys(tableKeys).map(k => `<tr role="row" data-g="${specTable.groupOf(k).id}"${pageTools.sameValue((first.specs||{})[k], (second.specs||{})[k], k) ? ' class="same"' : ''}>
      <th scope="row" role="rowheader">${esc(k)}</th>
      ${winCell((first.specs||{})[k], k, 'a')}
      ${winCell((second.specs||{})[k], k, 'b')}
    </tr>`).join('');
    const specTabsHTML = specTabs.length ? `<div class="spec-tabs" id="specTabs" role="group" aria-label="Özellik grupları" hidden><button type="button" data-g="all" aria-pressed="true">Tümü <span class="n"></span></button>${specTabs.map(g => `<button type="button" data-g="${g.id}" aria-pressed="false">${esc(g.ad)} <span class="n"></span></button>`).join('')}</div>` : '';
    const onlyFirst = onlyOf(first), onlySecond = onlyOf(second);
    const onlyHTML = (onlyFirst.length || onlySecond.length) ? `
  <p style="font-size:13px;color:var(--ink-soft);line-height:1.6;margin:8px 0 0;">Yalnızca bir ürün için açıklanan özellikler, ${onlyFirst.length ? `<strong>${esc(first.name)}:</strong> ${onlyFirst.join(' · ')}` : ''}${onlyFirst.length && onlySecond.length ? '; ' : ''}${onlySecond.length ? `<strong>${esc(second.name)}:</strong> ${onlySecond.join(' · ')}` : ''}.</p>` : '';

    // AI/arama özeti: "Kısa cevap" kutusuna fiyat farkı ve iki ürünün gerçekten ayrıştığı
    // en fazla 3 ortak özellik eklenir (yalnızca sayfadaki gerçek veriden; uydurma yok).
    const ozetFarklar = shared
      .filter(k => !/fiyat|price|çin|^sil$|^renk/i.test(k))
      .map(k => [k, String(first.specs[k]).trim().replace(/^(\d+)\.0$/, '$1'), String(second.specs[k]).trim().replace(/^(\d+)\.0$/, '$1')])
      .filter(([k, a, b]) => !pageTools.sameValue(a, b, k) && a.length <= 28 && b.length <= 28)
      .slice(0, 3);
    const ozetParcalar = [];
    // Elle yazılmış kısa cevabın yanına, kontrol günü bilinmeyen fiyatla "daha ucuz" cümlesi eklenmez (ürün stokta olmayabilir).
    const gunluFiyat = p => /20\d{2}/.test(String((p.specs || {})['Fiyat Kaynağı'] || ''));
    if(price1 && price2 && (!editorKisa || (gunluFiyat(first) && gunluFiyat(second)))){
      const fark = Math.round(Math.abs(price1 - price2));
      ozetParcalar.push(fark >= 50
        ? `Güncel referans fiyatlarla ${price1 < price2 ? first.name : second.name}, ${fark.toLocaleString('tr-TR')} ₺ daha ucuz.`
        : 'İki modelin referans fiyatları birbirine çok yakın.');
    }
    if(ozetFarklar.length){
      ozetParcalar.push('Öne çıkan farklar: ' + ozetFarklar.map(([k, a, b]) => `${k} ${a} / ${b}`).join('; ') + '.');
    }
    const ozetEk = ozetParcalar.join(' ');
    if(ozetEk){
      tldrPlain = `${tldrPlain} ${ozetEk}`; // yalnızca ItemList açıklamasında; SSS yanıtı kısa kalır
    }

    let description = `${first.name} ile ${second.name} karşılaştırması: fiyat, teknik özellikler ve fiyat/performans skoruna göre hangisini almalısınız.`.slice(0,160);
    // 15 Aralık 2026 GSC: "X vs Y" aramalarında 3-10. sırada görünüp tıklanmıyorduk.
    // Başlık aranan kalıbı ("X vs Y") birebir korur, değer cümlesi ekler; açıklama sayfadaki gerçek
    // veriden (ayrışan özellik sayısı, fiyat farkı, ilk ayrışan özellik) beslenir. Uydurma bilgi yok.
    let genelTitle = null;
    {
      const farkSayisi = shared.filter(k => !/fiyat|price|çin|^sil$/i.test(k)
        && !pageTools.sameValue((first.specs||{})[k], (second.specs||{})[k], k)).length;
      let fiyatCumle = null;
      if(price1 && price2){
        const fark = Math.round(Math.abs(price1 - price2));
        fiyatCumle = fark >= 50 ? `${price1 < price2 ? first.name : second.name} ${fark.toLocaleString('tr-TR')} ₺ daha ucuz` : 'fiyatlar birbirine yakın';
      }
      const farkCumle = farkSayisi >= 2 ? `${farkSayisi} özellikte fark var` : null;
      const ozel = ozetFarklar[0] ? `${ozetFarklar[0][0]}: ${ozetFarklar[0][1]} / ${ozetFarklar[0][2]}` : null;
      const bas = `${first.name} ve ${second.name} karşılaştırması:`;
      const sonlar = [' Özellik tablosu ve fiyat/performans skoruyla hangisini alacağına karar ver.', ' Özellik tablosu ve skorla hangisini alacağına karar ver.', ' Tabloda tüm özellikler yan yana.', ''];
      const govdeler = [
        [farkCumle, fiyatCumle, ozel], [farkCumle, fiyatCumle], [fiyatCumle, ozel], [farkCumle, ozel], [fiyatCumle], [farkCumle]
      ].map(a => a.filter(Boolean)).filter(a => a.length);
      const adaylar = [];
      govdeler.forEach(g => sonlar.forEach(son => adaylar.push(`${bas} ${g.join(', ')}.${son}`)));
      const uygun = adaylar.filter(d => d.length <= 160);
      const ideal = uygun.find(d => d.length >= 140);
      const secilen = ideal || uygun.sort((x, y) => y.length - x.length)[0];
      if(secilen && (govdeler.length)) description = secilen;
      const t1 = `${first.name} vs ${second.name}: Fark, Özellik ve Fiyat | TeknoVersus`;
      const t2 = `${first.name} vs ${second.name}: Farklar ve Fiyat`;
      const t3 = `${first.name} vs ${second.name} Karşılaştırması`;
      genelTitle = t1.length <= 62 ? t1 : (t2.length <= 62 ? t2 : t3);
    }

    // Kulaklık: Search Console'da gösterim var, tıklama yok (konum 6-10). Başlık ve açıklamaya
    // gerçek karşılaştırma verisini (ANC, pil, fiyat farkı) koyarak tıklanma oranını artırır.
    let kulaklikTitle = null;
    if(first.cat === 'Kulaklık'){
      const sp = (p, keys) => { for(const k of keys){ const v = (p.specs||{})[k]; if(!specValueMissing(v)) return String(v).trim(); } return null; };
      const ancK = ['Aktif Gürültü Engelleme (ANC)'], pilK = ['Pil Ömrü (Kulaklık)', 'Pil (saat)'];
      const a1 = sp(first, ancK), a2 = sp(second, ancK), b1 = sp(first, pilK), b2 = sp(second, pilK);
      const bits = [];
      if(price1 && price2){
        const fark = Math.round(Math.abs(price1 - price2));
        bits.push(fark >= 50 ? `fiyat farkı ${fark.toLocaleString('tr-TR')} ₺` : 'fiyatlar birbirine yakın');
      }
      if(a1 && a2 && a1 !== a2) bits.push(`ANC: ${a1} / ${a2}`);
      if(b1 && b2 && b1 !== b2) bits.push(`pil: ${b1} / ${b2}`);
      if(bits.length >= 2){
        description = `${first.name} ve ${second.name} karşılaştırması: ${bits.join(', ')}. Ses, ANC, pil ve fiyat/performans skoruyla hangisini almalısın.`;
        if(description.length > 158) description = `${first.name} ve ${second.name} karşılaştırması: ${bits.slice(0,2).join(', ')}. Hangisini almalısın?`;
        description = description.slice(0,160);
      }
      kulaklikTitle = `${first.name} vs ${second.name}: ANC, Pil ve Fiyat Karşılaştırması`;
      if(kulaklikTitle.length > 70) kulaklikTitle = `${first.name} vs ${second.name}: Hangisi Daha İyi?`;
    }

    const breadcrumbSchema = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Anasayfa", "item": "https://teknoversus.com.tr/" },
        { "@type": "ListItem", "position": 2, "name": first.cat, "item": `https://teknoversus.com.tr/${catSlug}.html` },
        { "@type": "ListItem", "position": 3, "name": `${first.name} vs ${second.name}`, "item": canonical }
      ]
    };

    const senaryoHTML = renderSenaryolar({ a: first, b: second, pa: perfScores[first.id], pb: perfScores[second.id] });
    const html = `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${(pairEditorial && pairEditorial.seoTitle && esc(pairEditorial.seoTitle)) || (COMPARISON_OVERRIDES[normPair(first.name,second.name)] && COMPARISON_OVERRIDES[normPair(first.name,second.name)].title) || (kulaklikTitle ? esc(kulaklikTitle) + (kulaklikTitle.length > 48 ? '' : ' | TeknoVersus') : esc(genelTitle))}</title>
<meta name="description" content="${(pairEditorial && pairEditorial.seoDescription && esc(pairEditorial.seoDescription)) || (COMPARISON_OVERRIDES[normPair(first.name,second.name)] && esc(COMPARISON_OVERRIDES[normPair(first.name,second.name)].description)) || esc(description)}" />
${isNoindex ? '<meta name="robots" content="noindex, follow" />\n' : ''}<link rel="canonical" href="${canonical}" />
<meta property="og:type" content="website" />
<meta property="og:url" content="${canonical}" />
<meta property="og:title" content="${esc(first.name)} vs ${esc(second.name)} - TeknoVersus" />
<meta property="og:description" content="${esc((pairEditorial && pairEditorial.seoDescription) || description)}" />
<meta property="og:locale" content="tr_TR" />
<meta name="twitter:card" content="summary" />
<link rel="stylesheet" href="../styles.css" />
${specTable.STYLE}
<script type="application/ld+json">
${JSON.stringify(breadcrumbSchema, null, 2)}
</script>
<script type="application/ld+json">
${JSON.stringify(geoFaqSchema, null, 2)}
</script>
<script type="application/ld+json">
${JSON.stringify(itemListSchema, null, 2)}
</script>
<link rel="icon" href="/favicon.ico" sizes="any" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
<link rel="manifest" href="/manifest.json" />
<meta name="theme-color" content="#2B6CB0" />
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
    <div class="brand"><a href="../index.html"><picture><source srcset="../assets/logo-header.webp" type="image/webp"/><img src="../assets/logo-header.png" class="brand-logo" alt="TeknoVersus logo" width="144" height="60" decoding="async"/></picture><span class="brand-text"><span class="tekno">TEKNO</span><span class="versus">VERSUS</span></span></a></div>
    <nav class="nav-links" id="navLinks">
      <a href="../index.html">Anasayfa</a>
      <a href="../haberler.html">Haberler</a>
      <a href="../yakinda-cikacak.html">Yakında Çıkacak</a>
      <a href="../karsilastirmalar.html">Karşılaştırmalar</a>
      <a href="../index.html#kategoriler">Tüm Kategoriler</a>
    </nav>
    <button class="burger" id="burgerBtn">☰</button>
  </div>
</header>

<main class="detail-wrap">
  <div class="breadcrumb">
    <a href="../index.html">Anasayfa</a> / <a href="../${catSlug}.html">${esc(first.cat)}</a> / ${esc(first.name)} vs ${esc(second.name)}
  </div>
  <a class="back-link" href="../${catSlug}.html">← ${esc(first.cat)} kategorisine dön</a>

  <h1 class="product-page-h1" style="margin:14px 0 6px;">${esc(first.name)} vs ${esc(second.name)}</h1>

  ${(perfScores[first.id] != null || perfScores[second.id] != null) ? `
  <div class="cmp-score-hero">
    <div class="cmp-score-side${winnerId===first.id ? ' is-winner' : ''}">
      <div class="cmp-score-num" style="color:${winnerId===first.id ? color : 'var(--ink-soft)'};">${s1 != null ? s1 : 'yok'}</div>
      <div class="cmp-score-lbl" style="font-size:11.5px;color:var(--ink-soft);margin-top:-2px;">Fiyat/Performans</div>
      <div class="cmp-score-name">${esc(first.name)}</div>${perfScores[first.id] != null ? `
      <div style="font-size:12.5px;margin-top:4px;color:var(--ink);">Teknik performans: <strong>${perfScores[first.id]}</strong>/100</div>` : ''}
      <div style="font-size:12.5px;margin-top:2px;color:var(--ink-soft);">Veri yeterliliği: %${puan.veri(first).data_completeness}</div>
    </div>
    <div class="cmp-score-vs">VS</div>
    <div class="cmp-score-side${winnerId===second.id ? ' is-winner' : ''}">
      <div class="cmp-score-num" style="color:${winnerId===second.id ? color : 'var(--ink-soft)'};">${s2 != null ? s2 : 'yok'}</div>
      <div class="cmp-score-lbl" style="font-size:11.5px;color:var(--ink-soft);margin-top:-2px;">Fiyat/Performans</div>
      <div class="cmp-score-name">${esc(second.name)}</div>${perfScores[second.id] != null ? `
      <div style="font-size:12.5px;margin-top:4px;color:var(--ink);">Teknik performans: <strong>${perfScores[second.id]}</strong>/100</div>` : ''}
      <div style="font-size:12.5px;margin-top:2px;color:var(--ink-soft);">Veri yeterliliği: %${puan.veri(second).data_completeness}</div>
    </div>
  </div>
  <p style="font-size:12px;color:var(--ink-soft);line-height:1.6;margin:-4px 0 10px;text-align:center;">Teknik performans yalnızca özelliklerden hesaplanır. Fiyat/performans, ürünü aynı fiyattaki modellerle kıyaslar: 50 fiyatına göre tipik, 70 üstü fiyatına göre güçlü demektir. Veri yeterliliği, temel özelliklerin kaçını bildiğimizi gösterir. <a href="../hakkimizda.html#skor">Nasıl hesaplanıyor?</a></p>` : ''}

  ${pageTools.jumpNav([['ozet','Kısa cevap'], pairEditorial ? ['degerlendirme','Değerlendirme'] : null, senaryoHTML ? ['senaryo','Kullanıma göre'] : null, ['teknik','Teknik özellikler'], geoFaq.length ? ['sss','Sık sorulanlar'] : null, ['kaynak','Kaynaklar']])}
  <div class="product-notice" id="ozet" style="background:#F0F7FF;border-color:#B8D4F0;margin:14px 0;">
    <strong>Kısa cevap:</strong> ${verdict}${ozetEk ? ' ' + esc(ozetEk) : ''}
  </div>

  <div class="proscons">
    <div class="col">
      ${illustrationFor ? `<div class="cmp-visual" style="background:linear-gradient(160deg,${color}14,${color}05);">${productImageFor ? productImageFor(first, first.cat, color, ('a'+first.id).replace(/[^a-z0-9]/g,''), { eager: true, width: 200, height: 200 }) : illustrationFor(first.cat, color, ('a'+first.id).replace(/[^a-z0-9]/g,''))}</div>` : ''}
      <h2 style="font-size:15px;margin:0 0 8px;">${esc(first.name)}</h2>
      ${price1 ? `<p style="font-size:14px;margin:0 0 6px;"><strong>${price1.toLocaleString('tr-TR')} ₺</strong>${puan.fiyatDurum(first) ? ` <small class="fiyat-durum">${esc(puan.fiyatDurum(first))}</small>` : ''}</p>` : ''}
      <p style="color:var(--ink-soft);font-size:13.5px;margin:0 0 12px;">${esc(first.blurb||'')}</p>
      <a class="btn btn-dark btn-sm" style="display:inline-block;text-decoration:none;" href="${amazonHref(first)}" target="_blank" rel="noopener sponsored">${affiliateLabel(first)}</a>
      <div style="margin-top:8px;"><a href="../urun/${productPageSlug(first.name)}-${first.id}.html" style="font-size:12.5px;color:var(--c1);">Ürün detayına git →</a></div>
      ${firstProsCons}
    </div>
    <div class="col">
      ${illustrationFor ? `<div class="cmp-visual" style="background:linear-gradient(160deg,${color}14,${color}05);">${productImageFor ? productImageFor(second, second.cat, color, ('b'+second.id).replace(/[^a-z0-9]/g,''), { eager: true, width: 200, height: 200 }) : illustrationFor(second.cat, color, ('b'+second.id).replace(/[^a-z0-9]/g,''))}</div>` : ''}
      <h2 style="font-size:15px;margin:0 0 8px;">${esc(second.name)}</h2>
      ${price2 ? `<p style="font-size:14px;margin:0 0 6px;"><strong>${price2.toLocaleString('tr-TR')} ₺</strong>${puan.fiyatDurum(second) ? ` <small class="fiyat-durum">${esc(puan.fiyatDurum(second))}</small>` : ''}</p>` : ''}
      <p style="color:var(--ink-soft);font-size:13.5px;margin:0 0 12px;">${esc(second.blurb||'')}</p>
      <a class="btn btn-dark btn-sm" style="display:inline-block;text-decoration:none;" href="${amazonHref(second)}" target="_blank" rel="noopener sponsored">${affiliateLabel(second)}</a>
      <div style="margin-top:8px;"><a href="../urun/${productPageSlug(second.name)}-${second.id}.html" style="font-size:12.5px;color:var(--c1);">Ürün detayına git →</a></div>
      ${secondProsCons}
    </div>
  </div>
  ${ortaklikNotu('0 0 14px')}

${pairEditorial ? '<div id="degerlendirme"></div>' + renderPairEditorial(pairEditorial, id => (String(id)===String(first.id) ? first.name : String(id)===String(second.id) ? second.name : '')) : ''}
${senaryoHTML}
  <h2 id="teknik" style="font-size:15px;margin:20px 0 8px;">Teknik Özellik Karşılaştırması</h2>
  <div class="spec-tools">${specTabsHTML}${/class="same"/.test(rows) ? pageTools.DIFF_TOGGLE : ''}</div>
  <table class="cmp-specs" id="teknikTablo" role="table" aria-label="${esc(first.name)} ve ${esc(second.name)} teknik özellikleri">
    <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">Özellik</th><th scope="col" role="columnheader"><span class="dot dot-a" aria-hidden="true"></span>${esc(first.name)}${price1 ? `<small>${price1.toLocaleString('tr-TR')} ₺</small>` : ''}</th><th scope="col" role="columnheader"><span class="dot dot-b" aria-hidden="true"></span>${esc(second.name)}${price2 ? `<small>${price2.toLocaleString('tr-TR')} ₺</small>` : ''}</th></tr></thead>
    <tbody role="rowgroup">${rows}</tbody>
  </table>
  <p class="spec-empty" id="specEmpty" hidden>Bu grupta iki model arasında fark yok.</p>
  <p class="spec-live" id="specLive" role="status" aria-live="polite"></p>
  ${Object.keys(specWin).length ? '<p class="spec-note">Üstün rozeti yalnızca sayıyla ölçülebilen ve yönü belli özelliklerde gösterilir (ör. pil, RAM, ağırlık). Ekran boyutu ve kamera megapikseli gibi satırlarda sayının büyüklüğü tek başına daha iyi sonuç anlamına gelmediği için hüküm verilmez.</p>' : ''}${onlyHTML}

  <h2 id="sss" style="font-size:15px;margin:20px 0 10px;">Sıkça Sorulan Sorular</h2>
${geoFaq.map(f => `  <div style="margin-bottom:14px;">
    <div style="font-weight:600;font-size:14px;margin-bottom:4px;">${esc(f.q)}</div>
    <div style="font-size:13.5px;color:var(--ink-soft);line-height:1.6;">${esc(f.a)}</div>
  </div>`).join('\n')}

  <p class="product-notice">
    Fiyat/performans skoru, kategori içindeki ürünlerin göreli karşılaştırmasıyla otomatik hesaplanır; bağımsız
    bir laboratuvar testi değildir. Fiyatlar bir anlık görüntüdür ve canlı güncellenmez.
  </p>
  ${kaynakBolumu([first, second], { tur: 'karşılaştırma', editorlu: !!pairEditorial })}
</main>

<footer>
  <div class="wrap" style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-bottom:16px;">
    <a class="chip-filter" href="../telefon.html">Telefon</a>
    <a class="chip-filter" href="../dizustu.html">Dizüstü</a>
    <a class="chip-filter" href="../kulaklik.html">Kulaklık</a>
    <a class="chip-filter" href="../kamera.html">Kamera</a>
    <a class="chip-filter" href="../akilli-saat.html">Akıllı Saat</a>
    <a class="chip-filter" href="../tablet.html">Tablet</a>
    <a class="chip-filter" href="../televizyon.html">Televizyon</a>
  </div>
  TeknoVersus, gerçek ürünlerle çalışan karşılaştırma kataloğu.
  <div style="margin-top:10px;"><a href="../hakkimizda.html" style="color:inherit;">Hakkımızda</a> · <a href="../iletisim.html" style="color:inherit;">İletişim</a> · <a href="../gizlilik-politikasi.html" style="color:inherit;">Gizlilik Politikası</a> · <a href="../kullanim-kosullari.html" style="color:inherit;">Kullanım Koşulları</a> · <a href="../cerez-politikasi.html" style="color:inherit;">Çerez Politikası</a></div>
</footer>

<script>document.getElementById('burgerBtn').addEventListener('click', ()=> document.getElementById('navLinks').classList.toggle('open'));</script>
${specTable.SCRIPT}
${IMG_FALLBACK_SCRIPT}
</body>
</html>
`;

    fs.writeFileSync(path.join(outDir, fileName), html);
    generatedPairs.push([first, second, fileName]);
    if(!isNoindex) comparisonUrls.push(`karsilastir/${fileName}`);
    (productComparisons[first.id] = productComparisons[first.id] || []).push({ url: `karsilastir/${fileName}`, otherName: second.name });
    (productComparisons[second.id] = productComparisons[second.id] || []).push({ url: `karsilastir/${fileName}`, otherName: first.name });
    (byCategory[first.cat] = byCategory[first.cat] || []).push({
      url: `karsilastir/${fileName}`,
      title: `${first.name} vs ${second.name}`,
      scoreDiff: (s1 != null && s2 != null) ? Math.abs(s1 - s2) : 999,
      file: fileName,
      a: { id: first.id, name: first.name, img: cardThumb(first), score: s1, p: first },
      b: { id: second.id, name: second.name, img: cardThumb(second), score: s2, p: second }
    });
    count++;
  });

  console.log(`${count} karşılaştırma sayfası oluşturuldu -> karsilastir/`);

  writeLegacyRedirects({ outDir, rootDir, catalog, generatedPairs, registryRedirects });
  if(typeof onGenerated === 'function') onGenerated(generatedPairs);

  // --- Faz 11B: ürün detay sayfalarına gerçek comparison linkleri ekle ---
  // Ürün sayfaları bu fonksiyondan ÖNCE (generate-site.js'te) üretildiği için
  // comparison URL'leri o an bilinmiyordu. Şimdi, gerçekten üretilmiş
  // dosyaları okuyup içine (varsa) bu bölümü tek seferlik ekliyoruz.
  // Uydurma/tahmini URL yok, sadece yukarıda gerçekten yazılan dosyalar kullanılıyor.
  const urunDir = path.join(rootDir, 'urun');
  let linkedCount = 0;
  for(const p of catalog){
    const items = productComparisons[p.id];
    if(!items || !items.length) continue;
    const productFile = path.join(urunDir, `${slugify(p.name)}-${p.id}.html`);
    if(!fs.existsSync(productFile)) continue;
    let html = fs.readFileSync(productFile, 'utf8');
    if(html.includes('id="cmpLinksBox"')) continue; // idempotent: build tekrar çalışırsa iki kez eklenmesin
    const top = items.slice(0, 5);
    const cmpHTML = `
  <h2 style="font-size:15px;margin:20px 0 8px;" id="cmpLinksBox">Karşılaştırmalar</h2>
  <div class="similar-row">${top.map(it => `<a class="similar-card" href="../${it.url}"><div class="n">vs ${esc(it.otherName)}</div></a>`).join('')}</div>
`;
    const marker = '<div id="ratingsBox"></div>';
    if(html.includes(marker)){
      html = html.replace(marker, cmpHTML + marker);
      fs.writeFileSync(productFile, html);
      linkedCount++;
    }
  }
  console.log(`${linkedCount} ürün sayfasına karşılaştırma linki eklendi.`);

  // --- sitemap.xml'e ekle ---
  // generate-site.js sitemap.xml'i baştan (ürün+statik sayfalarla) üretir;
  // bu fonksiyon HER ZAMAN ondan SONRA çalışmalı. Önceki çalıştırmadan kalan
  // karsilastir/ girdilerini temizleyip güncel listeyle yeniden ekler (idempotent).
  const sitemapPath = path.join(rootDir, 'sitemap.xml');
  if(fs.existsSync(sitemapPath)){
    let xml = fs.readFileSync(sitemapPath, 'utf8');
    xml = xml.replace(/\s*<url>\s*<loc>[^<]*\/karsilastir\/[^<]*<\/loc>[\s\S]*?<\/url>/g, '');
    const today = new Date().toISOString().slice(0,10);
    const entries = comparisonUrls.map(loc => `  <url>
    <loc>https://teknoversus.com.tr/${loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.5</priority>
  </url>`).join('\n');
    xml = xml.replace('</urlset>', `${entries}\n</urlset>`);
    fs.writeFileSync(sitemapPath, xml);
    console.log(`sitemap.xml güncellendi, +${comparisonUrls.length} karşılaştırma URL'si eklendi.`);
  } else {
    console.warn('UYARI: sitemap.xml bulunamadı — önce generateSite (gen_product_pages.js / build.js) çalıştırılmalı.');
  }

  // --- Kategori sayfalarına "Popüler Karşılaştırmalar" bloğu ekle ---
  // Skor farkı en küçük (en "kafa kafaya") 4 eşleşme seçilir.
  // Marker yorumlarıyla sarılı, yeniden çalıştırmada eski blok temizlenip
  // güncellenir (idempotent), sayfanın geri kalanına dokunulmaz.
  const populer = require('./populer-ciftler').populerCiftler({ products, rootDir });
  Object.entries(byCategory).forEach(([cat]) => {
    const catSlug = SLUG_MAP[cat];
    if(!catSlug) return;
    const catPagePath = path.join(rootDir, `${catSlug}.html`);
    if(!fs.existsSync(catPagePath)) return;

    // 29 Aralık 2026: yalnızca Google'a açık karşılaştırmalar, ziyaretçi ilgisine göre (lib/populer-ciftler.js).
    const top = populer.filter(c => c.cat === cat).slice(0, 8).map(c => ({ url: c.url, title: `${c.a.name} vs ${c.b.name}` }));
    if(!top.length) return;
    const linksHTML = top.map(c =>
      `<a class="chip-filter" href="${c.url.replace('karsilastir/','karsilastir/')}">${esc(c.title)}</a>`
    ).join('\n        ');

    const block = `<!-- POPULER_KARSILASTIRMALAR_START -->
    <div style="margin:6px 0 22px;">
      <h2 style="font-size:15px;margin:0 0 10px;">Bu kategoride en çok bakılan karşılaştırmalar</h2>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        ${linksHTML}
        <a class="chip-filter" href="populer-karsilastirmalar.html" style="font-weight:600;">Bütün popüler karşılaştırmalar</a>
      </div>
    </div>
    <!-- POPULER_KARSILASTIRMALAR_END -->`;

    let pageHtml = fs.readFileSync(catPagePath, 'utf8');
    const markerRe = /<!-- POPULER_KARSILASTIRMALAR_START -->[\s\S]*?<!-- POPULER_KARSILASTIRMALAR_END -->/;
    if(markerRe.test(pageHtml)){
      pageHtml = pageHtml.replace(markerRe, block);
    } else if(pageHtml.includes('</main>')){
      pageHtml = pageHtml.replace('</main>', `  ${block}\n</main>`);
    }
    fs.writeFileSync(catPagePath, pageHtml);
  });
  console.log(`Kategori sayfalarına "Popüler Karşılaştırmalar" bloğu eklendi (${Object.keys(byCategory).length} kategori).`);

  // --- Anasayfaya da ekle: her kategoriden en "kafa kafaya" 1 eşleşme ---
  const indexPath = path.join(rootDir, 'index.html');
  if(fs.existsSync(indexPath)){
    const homeTop = Object.entries(byCategory).map(([cat, list]) => {
      const best = [...list].sort((a,b) => a.scoreDiff - b.scoreDiff)[0];
      return best ? { ...best, cat } : null;
    }).filter(Boolean).slice(0, 3);
    // Not: anasayfa artik SADECE 3 chip gosteriyor (once 7'ydi). Kalan
    // kategoriler icin linkler KAYBOLMUYOR - bu sayfalar zaten sitemap.xml'de,
    // karsilastirmalar.html'de VE ilgili urun sayfalarinda linklenmis durumda.
    // Sadece anasayfadaki GORSEL yogunluk azaliyor, SEO/erisilebilirlik
    // etkilenmiyor.

    const homeLinksHTML = homeTop.map(c =>
      `<a class="chip-filter" href="${c.url}">${esc(c.title)}</a>`
    ).join('\n      ');

    const homeBlock = `<!-- POPULER_KARSILASTIRMALAR_START -->
  <section class="section" id="karsilastirmalar">
    <div class="section-head">
      <div>
        <div class="section-label">Kafa Kafaya</div>
        <h2 class="section-title">Hangi Ürünler Birbiriyle Karşılaştırılıyor?</h2>
      </div>
    </div>
    <div class="wrap" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
      ${homeLinksHTML}
      <a class="chip-filter" href="populer-karsilastirmalar.html" style="font-weight:600;color:var(--c1);">Tümünü gör →</a>
    </div>
  </section>
  <!-- POPULER_KARSILASTIRMALAR_END -->`;

    let homeHtml = fs.readFileSync(indexPath, 'utf8');
    const markerRe = /<!-- POPULER_KARSILASTIRMALAR_START -->[\s\S]*?<!-- POPULER_KARSILASTIRMALAR_END -->/;
    if(markerRe.test(homeHtml)){
      homeHtml = homeHtml.replace(markerRe, homeBlock);
    } else {
      homeHtml = homeHtml.replace('<section class="section" id="katalog">', `${homeBlock}\n\n  <section class="section" id="katalog">`);
    }
    fs.writeFileSync(indexPath, homeHtml);
    console.log(`Anasayfaya "Popüler Karşılaştırmalar" bölümü eklendi (${homeTop.length} kategori temsil ediliyor).`);
  }

  // --- "Tüm Karşılaştırmalar" statik liste sayfası (SAYFALANMIŞ) ----
  // Anasayfa/kategori sayfalarında sadece en "kafa kafaya" birkaç eşleşme
  // linkleniyor, geri kalan yüzlerce karşılaştırma sayfası sadece sitemap
  // üzerinden bulunabiliyordu. Bu sayfa hepsini kategoriye göre gruplayıp
  // tek bir yerden linkler; hem kullanıcı gezinmesi hem iç link akışı için.
  // Ayrıca: canlı arama kutusu + "iki ürün seç karşılaştır" aracı + her
  // satırda iki ürünün küçük illüstrasyonu (tıklanma oranı için).
  //
  // 28 Eylül 2026 kök neden analizi: hosting'in WAF'ı büyük HTTP yanıtlarını
  // belirsiz bir noktada (gözlemlenen ~90-190KB aralığında) kesiyor ve bu
  // limit esnetilemiyor (Alastyr desteği doğruladı). ~2000 kartlık TEK bir
  // dev sayfa bu eşiği kolayca aşıyordu, Googlebot da dahil hiçbir istemci
  // sayfanın tamamını göremiyordu. Çözüm: sayfayı, her biri eşiğin ÇOK
  // altında kalacak küçük parçalara (karsilastirmalar.html, -2, -3, ...) bölmek.
  {
    const catOrder = Object.keys(byCategory).sort((a,b) => (byCategory[b].length - byCategory[a].length));
    const totalCount = Object.values(byCategory).reduce((s, l) => s + l.length, 0);

    // 15 Aralık 2026: görseli olmayan taraf boş kalıp kartı asimetrik yapıyordu; aynı boyda boş kutu konur.
    // Görsel tarayıcıda yüklenemezse de (onerror yerine) CSS arka planı aynı kutuyu gösterir.
    const thumbOrBox = (img) => img ? `<img src="${img}" alt="" loading="lazy" width="28" height="28" />` : '<span class="kars-thumb" aria-hidden="true"></span>';
    const renderCard = (c) => {
      const searchKey = `${c.a.name} ${c.b.name}`.toLowerCase();
      return `        <a class="kars-card" href="${c.url}" data-search="${esc(searchKey)}">
          ${thumbOrBox(c.a.img)}
          <span class="kars-vs">vs</span>
          ${thumbOrBox(c.b.img)}
          <span class="kars-title">${esc(c.a.name)} <em>vs</em> ${esc(c.b.name)}</span>
        </a>`;
    };

    // Kategoriye göre gruplu, düz (sıralı) kart listesi, sayfalara bölerken
    // aynı kategori mümkün olduğunca ardışık kalsın diye.
    const flatItems = [];
    catOrder.forEach(cat => {
      const list = [...byCategory[cat]].sort((a,b) => a.title.localeCompare(b.title, 'tr'));
      list.forEach(item => flatItems.push({ cat, item }));
    });

    const PAGE_SIZE = 100; // sayfa başına kart sayısı, WAF eşiğinin güvenle altında kalacak şekilde seçildi
    const totalPages = Math.max(1, Math.ceil(flatItems.length / PAGE_SIZE));
    const pageFileName = (n) => n === 1 ? 'karsilastirmalar.html' : `karsilastirmalar-${n}.html`;

    const buildSectionsHTMLForPage = (pageFlat) => {
      const sections = [];
      pageFlat.forEach(({ cat, item }) => {
        let last = sections[sections.length - 1];
        if(!last || last.cat !== cat){
          last = { cat, items: [] };
          sections.push(last);
        }
        last.items.push(item);
      });
      return sections.map(sec => {
        const catSlug = SLUG_MAP[sec.cat] || slugify(sec.cat);
        const totalInCat = byCategory[sec.cat].length;
        const items = sec.items.map(renderCard).join('\n');
        return `    <section class="kars-section" style="margin-bottom:28px;">
      <h2 style="font-size:16px;margin:0 0 10px;"><a href="${catSlug}.html" style="color:inherit;">${esc(sec.cat)}</a> <span style="color:var(--ink-soft);font-weight:400;font-size:13px;">(${totalInCat} karşılaştırma)</span></h2>
      <div class="kars-grid">
${items}
      </div>
    </section>`;
      }).join('\n');
    };

    const buildPaginationHTML = (pageNum) => {
      if(totalPages <= 1) return '';
      const parts = [];
      if(pageNum > 1) parts.push(`<a href="${pageFileName(pageNum - 1)}" rel="prev">← Önceki</a>`);
      parts.push(`<span class="kars-page-cur">Sayfa ${pageNum} / ${totalPages}</span>`);
      if(pageNum < totalPages) parts.push(`<a href="${pageFileName(pageNum + 1)}" rel="next">Sonraki →</a>`);
      return `<nav class="kars-pagination" aria-label="Sayfalar" style="display:flex;gap:14px;align-items:center;justify-content:center;margin:24px 0;font-size:14px;">${parts.join('\n      ')}</nav>`;
    };

    // ===== İlk sayfa: vitrin (Aralık 2026) =====
    // karsilastirmalar.html artık düz alfabetik listeyle açılmıyor: arama/araç,
    // kategori kutuları, en çok okunanlar (Search Console tıklamasına göre),
    // editör değerlendirmeleri ve kategori başına 4 öne çıkan kart. Eski 100
    // kartlık liste + sayfalama kapalı bir <details> içinde HTML'de duruyor
    // (Google görmeye devam ediyor). 2..N sayfaları DEĞİŞMEDİ, URL'ler aynı.
    // Boyut: WAF ~90KB'ta kesiyor, vitrin sabit sayıda kart üretir, çizimler
    // inline SVG değil assets/cizim/*.svg dosyası olarak verilir.
    const pairKey = (x, y) => [String(x), String(y)].sort().join('|');
    const allItems = flatItems.map(f => f.item);
    const itemByKey = new Map(allItems.map(it => [pairKey(it.a.id, it.b.id), it]));
    const itemByFile = new Map(allItems.map(it => [it.file, it]));
    const editorialKeys = new Set(editorialPairKeys().filter(k => k.includes('|')));
    const trNum = n => Number(n).toLocaleString('tr-TR');
    const catStart = {};   // kategori -> A-Z listesinde başladığı sayfa
    flatItems.forEach(({ cat }, i) => { if(catStart[cat] == null) catStart[cat] = Math.floor(i / PAGE_SIZE) + 1; });

    const { productIllustrationFor } = require('./product-illustrations');
    const cizimDir = path.join(rootDir, 'assets', 'cizim');
    const cizimWritten = new Set();
    // Yalnızca gerçek ürün fotoğrafı (lib/product-photos.js). assets/products/*.png
    // eski şablon görselleri geniş boşluklu olduğu için kartta minicik kalıyordu.
    const visualFor = (side) => {
      const ph = productPhotoFor ? productPhotoFor(side.p) : null;
      if(ph && ph.thumb) return { src: ph.thumb.replace(/^\//, ''), photo: true };
      const p = side.p, safe = String(p.id).replace(/[^a-zA-Z0-9_-]/g, '_');
      const rel = `assets/cizim/${safe}.svg`;
      if(!cizimWritten.has(safe)){
        const color = colorFor(p.cat), uid = ('v' + safe).replace(/[^a-z0-9]/gi, '');
        let svg = productIllustrationFor(p.id, color, uid) || (illustrationFor ? illustrationFor(p.cat, color, uid) : '');
        if(svg){
          if(!/xmlns=/.test(svg)) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
          if(!fs.existsSync(cizimDir)) fs.mkdirSync(cizimDir, { recursive: true });
          fs.writeFileSync(path.join(rootDir, rel), svg.trim());
        }
        cizimWritten.add(safe);
      }
      return { src: rel, photo: false };
    };

    // Search Console tıklamaları -> bugünkü karşılaştırma sayfaları (eski adresler
    // yönlendirmeyle aynı ikiliye çözülür; aynı ikiliye düşen tıklamalar toplanır).
    const clicksByItem = new Map();
    {
      const resolveIds = makeLegacyResolver(catalog, rootDir);
      readGscProtected(rootDir).forEach(([f, clicks]) => {
        let it = itemByFile.get(f);
        if(!it){ const r = resolveIds(f); if(r && r.pair) it = itemByKey.get(pairKey(r.pair[0].id, r.pair[1].id)); }
        if(it) clicksByItem.set(it, (clicksByItem.get(it) || 0) + clicks);
      });
    }
    const isEd = it => editorialKeys.has(pairKey(it.a.id, it.b.id));
    const hasPhoto = it => [it.a, it.b].filter(x => productPhotoFor && productPhotoFor(x.p)).length;
    // Tıklama/editör yoksa: fotoğraflı ve puanı yüksek (amiral gemisi) ikililer öne.
    const sum = it => (it.a.score || 0) + (it.b.score || 0) - (it.scoreDiff > 30 ? 60 : 0);
    const rankItems = list => [...list].sort((x, y) =>
      (clicksByItem.get(y) || 0) - (clicksByItem.get(x) || 0) || (isEd(y) - isEd(x)) ||
      (hasPhoto(y) - hasPhoto(x)) || (sum(y) - sum(x)) || (x.scoreDiff - y.scoreDiff) || x.title.localeCompare(y.title, 'tr'));

    const vsCard = (it) => {
      const A = visualFor(it.a), B = visualFor(it.b);
      const sa = it.a.score, sb = it.b.score;
      const win = (sa != null && sb != null && sa !== sb) ? (sa > sb ? 'a' : 'b') : '';
      const sc = (v, side) => v == null ? '' : `<b${win === side ? ' class="w"' : ''}>${v}</b>`;
      const im = (V) => `<img src="${V.src}" alt="" width="64" height="64" loading="lazy"${V.photo ? '' : ' class="il"'} />`;
      return `<a class="kv-card" href="${it.url}">${isEd(it) ? '<span class="kv-ed">Editör yorumu</span>' : ''}<span class="kv-pics">${im(A)}<i>VS</i>${im(B)}</span><span class="kv-t">${esc(it.a.name)} <em>vs</em> ${esc(it.b.name)}</span><span class="kv-s">${sc(sa, 'a')}<span>puan</span>${sc(sb, 'b')}</span></a>`;
    };

    const buildShowcaseHTML = () => {
      const used = new Set();
      // 1) Kategori kutuları
      const catBoxes = catOrder.map(cat => {
        const slug = SLUG_MAP[cat] || slugify(cat);
        return `<a class="kv-cat" href="#kat-${slug}"><b>${esc(cat)}</b><span>${trNum(byCategory[cat].length)} karşılaştırma</span></a>`;
      }).join('');
      // 2) En çok okunanlar (8)
      const top = [...clicksByItem.entries()].sort((x, y) => y[1] - x[1]).map(e => e[0]).slice(0, 8);
      top.forEach(it => used.add(it));
      // 3) Editörün değerlendirdikleri
      // Üstte en yeni 4 değerlendirme (kart + alıntı), altında kategori sekmeli liste.
      const MONTHS_TR = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
      const trDateShort = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? `${+m[3]} ${MONTHS_TR[+m[2]-1]} ${m[1]}` : ''; };
      const edItems = [...editorialKeys].map(k => {
        const it = itemByKey.get(k); if(!it) return null;
        const ed = editorialForPair(it.a.id, it.b.id) || {};
        const t = String(ed.baslik || `${it.a.name} mı, ${it.b.name} mı?`).replace(/^Editör Değerlendirmesi:\s*/i, '');
        let ex = String((ed.metin || [])[0] || '');
        if(ex.length > 125) ex = ex.slice(0, 125).replace(/\s+\S*$/, '') + '…';
        return { t, it, cat: it.a.p.cat, tarih: ed.tarih || '', ex };
      }).filter(Boolean).sort((x, y) => x.t.localeCompare(y.t, 'tr'));
      let edHTML = '';
      if(edItems.length){
        const recent = [...edItems].sort((x, y) => y.tarih.localeCompare(x.tarih) || x.t.localeCompare(y.t, 'tr')).slice(0, 4);
        const im = V => `<img src="${V.src}" alt="" width="56" height="56" loading="lazy"${V.photo ? '' : ' class="il"'} />`;
        const cards = recent.map(e => `<a class="kv-edc" href="${e.it.url}"><span class="kv-pics">${im(visualFor(e.it.a))}<i>VS</i>${im(visualFor(e.it.b))}</span><span class="kv-edm">${esc(e.cat)}${e.tarih ? ' · ' + trDateShort(e.tarih) : ''}</span><span class="kv-edt">${esc(e.t)}</span><span class="kv-edx">${esc(e.ex)}</span></a>`).join('');
        const edCats = [...new Set(edItems.map(e => e.cat))].sort((x, y) =>
          edItems.filter(e => e.cat === y).length - edItems.filter(e => e.cat === x).length);
        const tabs = edCats.map((c, i) => `<button type="button" data-edcat="${esc(c)}"${i ? '' : ' class="on"'}>${esc(c)} <span>${edItems.filter(e => e.cat === c).length}</span></button>`).join('');
        const chips = edItems.map(e => `<a href="${e.it.url}" data-edcat="${esc(e.cat)}"${e.cat === edCats[0] ? '' : ' hidden'}>${esc(e.t)}</a>`).join('');
        edHTML = `<section class="kv-block"><div class="kv-bh"><h2>Editörün değerlendirdikleri</h2><a href="#editor-liste">Tüm değerlendirmeler (${edItems.length}) →</a></div><div class="kv-edgrid">${cards}</div><div id="editor-liste" class="kv-edall"><div class="kv-edtabs" role="tablist">${tabs}</div><div class="kv-edchips">${chips}</div></div></section>`;
      }
      // 4) Kategori blokları (4 kart)
      const blocks = catOrder.map(cat => {
        const slug = SLUG_MAP[cat] || slugify(cat);
        const pick = rankItems(byCategory[cat]).filter(it => !used.has(it)).slice(0, 4);
        pick.forEach(it => used.add(it));
        const startPage = catStart[cat] || 1;
        const allHref = startPage === 1 ? '#tum-liste' : pageFileName(startPage);
        return `<section class="kv-block" id="kat-${slug}"><div class="kv-bh"><h2>${esc(cat)}</h2><a href="${allHref}"${startPage === 1 ? ' data-open-list' : ''}>Tüm ${esc(cat)} karşılaştırmaları (${trNum(byCategory[cat].length)}) →</a></div><div class="kv-grid">${pick.map(vsCard).join('')}</div></section>`;
      }).join('\n');
      return `<div id="kvVitrin">
  <nav class="kv-cats" aria-label="Kategoriler">${catBoxes}</nav>
  ${top.length ? `<section class="kv-block"><div class="kv-bh"><h2>En çok okunanlar</h2></div><div class="kv-grid">${top.map(vsCard).join('')}</div></section>` : ''}
  ${edHTML}
${blocks}
  </div>`;
    };
    const SHOWCASE_CSS = `
  .kv-h1{font-size:30px;margin:0 0 6px;}
  .kv-lead{color:var(--ink-soft);font-size:15px;margin:0 0 20px;}
  .kv-cats{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:10px;margin:0 0 34px;}
  .kv-cat{display:block;border:1px solid var(--line);border-radius:12px;padding:12px 14px;background:#fff;text-decoration:none;color:inherit;transition:transform .15s,border-color .15s,box-shadow .15s;}
  .kv-cat b{display:block;font-size:15px;}
  .kv-cat span{font-size:12.5px;color:var(--ink-soft);}
  .kv-cat:hover,.kv-card:hover{transform:translateY(-3px);border-color:var(--accent);box-shadow:0 6px 18px rgba(0,0,0,.06);}
  .kv-block{margin:0 0 36px;scroll-margin-top:80px;}
  .kv-bh{display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:0 0 14px;}
  .kv-bh h2{font-size:20px;margin:0;border-left:5px solid var(--accent);padding-left:10px;line-height:1.2;}
  .kv-bh a{font-size:13.5px;font-weight:600;color:var(--accent-dark);text-decoration:none;}
  .kv-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px;}
  .kv-card{position:relative;display:flex;flex-direction:column;gap:8px;border:1px solid var(--line);border-radius:14px;padding:14px;background:#fff;text-decoration:none;color:inherit;transition:transform .15s,border-color .15s,box-shadow .15s;}
  .kv-pics{display:flex;align-items:center;justify-content:center;gap:10px;}
  .kv-pics img{width:64px;height:64px;object-fit:contain;border-radius:10px;background:var(--bg-soft,#F7F7F5);}
  .kv-pics img.il{padding:6px;box-sizing:border-box;}
  .kv-pics i{font-style:normal;font-size:12px;font-weight:800;color:#fff;background:var(--accent);border-radius:20px;padding:3px 7px;}
  .kv-t{font-size:14px;font-weight:600;line-height:1.35;text-align:center;}
  .kv-t em{font-style:normal;font-weight:400;color:var(--ink-soft);}
  .kv-s{display:flex;justify-content:center;align-items:baseline;gap:10px;font-size:12px;color:var(--ink-soft);}
  .kv-s b{font-size:17px;color:#6b7280;}
  .kv-s b.w{color:#1F7A6C;}
  .kv-ed{position:absolute;top:8px;right:8px;font-size:12px;font-weight:700;color:var(--accent-dark);background:var(--accent-soft);border-radius:20px;padding:2px 8px;}
  .kv-edgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:0 0 18px;}
  .kv-edc{display:flex;flex-direction:column;gap:7px;border:1px solid var(--line);border-radius:14px;background:#fff;padding:14px;text-decoration:none;color:inherit;transition:transform .15s,border-color .15s,box-shadow .15s;}
  .kv-edc:hover{transform:translateY(-3px);border-color:var(--accent);box-shadow:0 6px 18px rgba(0,0,0,.06);}
  .kv-edc .kv-pics{background:var(--bg-soft,#F7F7F5);border-radius:10px;padding:8px;}
  .kv-edc .kv-pics img{width:56px;height:56px;background:none;}
  .kv-edm{font-size:12px;font-weight:700;color:var(--accent-dark);}
  .kv-edt{font-size:14.5px;font-weight:700;line-height:1.3;}
  .kv-edx{font-size:13px;line-height:1.45;color:var(--ink-soft);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;}
  .kv-edall{scroll-margin-top:80px;}
  .kv-edtabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px;}
  .kv-edtabs button{border:1px solid var(--line);background:#fff;border-radius:20px;padding:6px 14px;font:600 13px Inter,sans-serif;cursor:pointer;color:inherit;}
  .kv-edtabs button span{opacity:.65;}
  .kv-edtabs button.on{background:var(--accent);border-color:var(--accent);color:#fff;}
  .kv-edchips{display:flex;flex-wrap:wrap;gap:8px;}
  .kv-edchips a{border:1px solid var(--line);background:#fff;border-radius:10px;padding:8px 12px;font-size:13.5px;color:inherit;text-decoration:none;}
  .kv-edchips a:hover{border-color:var(--accent);color:var(--accent-dark);}
  .kv-edchips a[hidden]{display:none;}
  .kv-all{border-top:1px solid var(--line);padding-top:18px;}
  .kv-all summary{cursor:pointer;font-size:18px;font-weight:700;margin:0 0 16px;}
  @media(max-width:640px){.kv-h1{font-size:24px;}.kv-edgrid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;}.kv-edc{padding:10px;}.kv-edc .kv-pics img{width:44px;height:44px;}.kv-edt{font-size:13px;}.kv-edx{display:none;}.kv-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;}.kv-card{padding:10px;}.kv-pics img{width:48px;height:48px;}.kv-t{font-size:12.5px;}.kv-ed{position:static;align-self:center;}}`;

    // Hızlı karşılaştırma aracı: seçim kutuları (dropdown) ARTIK sunucu tarafında
    // TÜM kataloğu <option> olarak gömmüyor (bkz. 28 Eylül 2026: bu, her sayfalanmış
    // karsilastirmalar-N.html'i tek başına ~150KB+ şişiriyordu, kart sayısını
    // düşürmek işe yaramamıştı çünkü asıl ağırlık buradaydı). Bunun yerine, sayfa zaten
    // hızlı-karşılaştırma modalı için loadSharedProducts() ile ürün verisini çalışma
    // anında (client-side) çekiyor, dropdown seçenekleri de O veriden, JS ile
    // dolduruluyor. Böylece HTML boyutu katalog büyüklüğünden bağımsız, sabit kalıyor.

    const buildListHtml = (pageNum, sectionsHTML) => {
    const fileName = pageFileName(pageNum);
    const titlePageSuffix = pageNum > 1 ? ` (Sayfa ${pageNum})` : '';
    const descPageSuffix = pageNum > 1 ? ` Sayfa ${pageNum}.` : '';
    return `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${pageNum === 1 ? 'Karşılaştırmalar: En Çok Okunan Ürün Karşılaştırmaları' : `Tüm Ürün Karşılaştırmaları${titlePageSuffix}`} - Hangisini Almalısın? | TeknoVersus</title>
<meta name="description" content="Telefon, dizüstü, kulaklık ve daha fazlasında ${totalCount}+ yan yana ürün karşılaştırması. Fiyat/performans skoruna göre hangisini almalısın, tek bakışta gör.${descPageSuffix}" />
<link rel="canonical" href="https://teknoversus.com.tr/${fileName}" />
${pageNum > 1 ? `<link rel="prev" href="https://teknoversus.com.tr/${pageFileName(pageNum - 1)}" />\n` : ''}${pageNum < totalPages ? `<link rel="next" href="https://teknoversus.com.tr/${pageFileName(pageNum + 1)}" />\n` : ''}<link rel="stylesheet" href="styles.css" />
<link rel="icon" href="/favicon.ico" sizes="any" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
<link rel="manifest" href="/manifest.json" />
<meta name="theme-color" content="#2B6CB0" />
<script src="/consent.js"></script>
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3653440823878417" crossorigin="anonymous"></script>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-Q14VG0SB56"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag("js", new Date());
  gtag("config", "G-Q14VG0SB56");
</script>
<style>
  .kars-tools{background:var(--bg-soft,#F7F7F5);border:1px solid var(--line);border-radius:14px;padding:18px 20px;margin-bottom:28px;}
  .kars-search{width:100%;box-sizing:border-box;border:1.5px solid var(--line-strong);border-radius:8px;padding:11px 14px;font-size:14.5px;font-family:inherit;margin-bottom:16px;}
  .kars-picker{display:flex;gap:10px;flex-wrap:wrap;align-items:center;}
  .kars-picker select{flex:1;min-width:160px;border:1.5px solid var(--line-strong);border-radius:8px;padding:9px 10px;font-size:14px;font-family:inherit;background:#fff;}
  .kars-picker .kars-x{color:var(--ink-soft);font-size:13px;font-weight:600;}
  .kars-picker button{border:none;border-radius:8px;padding:10px 18px;background:var(--ink,#181818);color:#fff;font-size:14px;font-weight:600;cursor:pointer;white-space:nowrap;}
  .kars-picker button:hover{opacity:0.9;}
  #karsPickerMsg{margin-top:10px;font-size:13px;color:var(--ink-soft);}
  #karsPickerMsg a{color:var(--c1);font-weight:600;}
  .kars-grid{display:flex;flex-wrap:wrap;gap:10px;}
  .kars-card{display:flex;align-items:center;gap:6px;text-decoration:none;color:inherit;border:1px solid var(--line);border-radius:10px;padding:6px 12px 6px 6px;background:#fff;transition:border-color .15s,transform .15s;}
  .kars-card:hover{border-color:var(--c1);transform:translateY(-1px);}
  .kars-card img,.kars-card .kars-thumb{width:28px;height:28px;object-fit:contain;border-radius:6px;background:var(--bg-soft,#F7F7F5);flex-shrink:0;display:inline-block;}
  .kars-card .kars-vs{font-size:12px;color:var(--ink-soft);font-weight:700;flex-shrink:0;}
  .kars-card .kars-title{font-size:13px;margin-left:4px;}
  .kars-card .kars-title em{font-style:normal;color:var(--ink-soft);}
  .kars-section[hidden]{display:none;}
  .kars-pagination a{color:var(--c1);font-weight:600;text-decoration:none;}
  .kars-pagination a:hover{text-decoration:underline;}
  .kars-page-cur{color:var(--ink-soft);}${pageNum === 1 ? SHOWCASE_CSS : ''}
</style>
</head>
<body>

<header class="site">
  <div class="wrap nav">
    <div class="brand"><a href="index.html"><picture><source srcset="assets/logo-header.webp" type="image/webp"/><img src="assets/logo-header.png" class="brand-logo" alt="TeknoVersus logo" width="144" height="60" decoding="async"/></picture><span class="brand-text"><span class="tekno">TEKNO</span><span class="versus">VERSUS</span></span></a></div>
    <nav class="nav-links" id="navLinks">
      <a href="index.html">Anasayfa</a>
      <a href="haberler.html">Haberler</a>
      <a href="yakinda-cikacak.html">Yakında Çıkacak</a>
      <a href="karsilastirmalar.html">Karşılaştırmalar</a>
      <a href="index.html#kategoriler">Katalog</a>
    </nav>
    <button class="burger" id="burgerBtn">☰</button>
  </div>
</header>

<main class="wrap" style="padding-top:32px;padding-bottom:48px;">
${pageNum === 1 ? `  <h1 class="kv-h1">Karşılaştırmalar</h1>
  <p class="kv-lead">${trNum(totalCount)} karşılaştırma var. En çok okunanlardan başla ya da kategorini seç.</p>
  <div class="kars-tools">
    <input type="text" class="kars-search" id="karsSearch" aria-label="Karşılaştırmalarda ara" placeholder="Ürün ara… (örn. iPhone, Galaxy S26, MacBook)" oninput="karsFilter(this.value)" />
    <div class="kars-picker">
      <select id="karsA" aria-label="Birinci ürünü seç"><option value="">Ürünler yükleniyor…</option></select>
      <span class="kars-x">×</span>
      <select id="karsB" aria-label="İkinci ürünü seç"><option value="">Ürünler yükleniyor…</option></select>
      <button onclick="karsCompare()">Karşılaştır →</button>
    </div>
    <div id="karsPickerMsg"></div>
  </div>

  ${buildShowcaseHTML()}
  <details class="kv-all" id="tum-liste">
  <summary>Tüm liste (A-Z)</summary>
  ${buildPaginationHTML(pageNum)}
  <div id="karsResults">
${sectionsHTML}
  </div>
  <p id="karsNoResult" style="display:none;color:var(--ink-soft);font-size:14px;">Aramanla eşleşen bir karşılaştırma bulunamadı.</p>
  ${buildPaginationHTML(pageNum)}
  </details>` : `  <h1 class="product-page-h1">Tüm Ürün Karşılaştırmaları${titlePageSuffix}</h1>
  <p style="color:var(--ink-soft);font-size:14px;max-width:640px;margin-bottom:20px;">
    Toplam ${totalCount} karşılaştırma, kategoriye göre gruplandı. Her eşleşme fiyat/performans
    skoruna göre birbirine en yakın ürünler arasından seçildi.${totalPages > 1 ? ` Bu sayfada ${pageNum}/${totalPages}. bölüm gösteriliyor.` : ''}
  </p>
  ${buildPaginationHTML(pageNum)}

  <div class="kars-tools">
    <input type="text" class="kars-search" id="karsSearch" aria-label="Karşılaştırmalarda ara" placeholder="Ürün ara… (örn. iPhone, Galaxy S26, MacBook)" oninput="karsFilter(this.value)" />
    <div class="kars-picker">
      <select id="karsA" aria-label="Birinci ürünü seç"><option value="">Ürünler yükleniyor…</option></select>
      <span class="kars-x">×</span>
      <select id="karsB" aria-label="İkinci ürünü seç"><option value="">Ürünler yükleniyor…</option></select>
      <button onclick="karsCompare()">Karşılaştır →</button>
    </div>
    <div id="karsPickerMsg"></div>
  </div>

  <div id="karsResults">
${sectionsHTML}
  </div>
  <p id="karsNoResult" style="display:none;color:var(--ink-soft);font-size:14px;">Aramanla eşleşen bir karşılaştırma bulunamadı.</p>
  ${buildPaginationHTML(pageNum)}
`}
</main>

<!-- Canlı karşılaştırma modalı (statik sayfa olmasa bile herhangi iki ürünü anında kıyaslar) -->
<div class="modal-overlay" id="cmpOverlay">
  <div class="modal" style="max-width:820px;">
    <div class="modal-head">
      <h3 id="cmpOverlayTitle">Karşılaştırma</h3>
      <button type="button" class="modal-close" aria-label="Kapat" onclick="closeCompare()">×</button>
    </div>
    <div class="cmp-winner" id="cmpWinner"></div>
    <div class="cmp-legend" id="cmpLegend"></div>
    <div id="cmpBody"></div>
  </div>
</div>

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

<script src="shared.js"></script>
<script>
document.getElementById('burgerBtn').addEventListener('click', ()=> document.getElementById('navLinks').classList.toggle('open'));

// Arama kutusu: kart isimlerinde canlı filtre
function karsFilter(qRaw){
  const q = qRaw.trim().toLowerCase();
  const cards = document.querySelectorAll('.kars-card');
  let anyVisible = false;
  cards.forEach(c => {
    const match = !q || c.dataset.search.includes(q);
    c.style.display = match ? '' : 'none';
    if(match) anyVisible = true;
  });
  document.querySelectorAll('.kars-section').forEach(sec => {
    const hasVisible = [...sec.querySelectorAll('.kars-card')].some(c => c.style.display !== 'none');
    sec.hidden = q && !hasVisible;
  });
  document.getElementById('karsNoResult').style.display = (q && !anyVisible) ? '' : 'none';
  const vit = document.getElementById('kvVitrin'), all = document.getElementById('tum-liste');
  if(vit){ vit.hidden = !!q; if(q && all) all.open = true; }
}
document.querySelectorAll('.kv-edtabs button').forEach(b => b.addEventListener('click', () => {
  const c = b.dataset.edcat;
  document.querySelectorAll('.kv-edtabs button').forEach(x => x.classList.toggle('on', x === b));
  document.querySelectorAll('.kv-edchips a').forEach(a => { a.hidden = a.dataset.edcat !== c; });
}));
document.querySelectorAll('[data-open-list]').forEach(a => a.addEventListener('click', () => { const d = document.getElementById('tum-liste'); if(d) d.open = true; }));
if(location.hash === '#tum-liste'){ const d = document.getElementById('tum-liste'); if(d) d.open = true; }

// Hızlı karşılaştırma aracı: statik sayfa var mı diye bakmak yerine, anasayfadaki
// gibi seçilen iki ürünü CANLI olarak (yeni sayfa üretmeden) modal içinde kıyaslar.
let karsProducts = null;
let karsScores = null;

function karsEscHtml(s){ return (s==null?'':s.toString()).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

// Seçim kutularını (dropdown) sunucudan gömülü HTML olarak DEĞİL, çalışma anında
// yüklenen ürün verisinden doldurur (bkz. yukarıdaki not, sayfa boyutunu küçük
// tutmak için).
function karsPopulateSelects(products){
  const byCat = {};
  products.forEach(p => { (byCat[p.cat] = byCat[p.cat] || []).push(p); });
  const optionsHtml = '<option value="">Ürün seç…</option>' + Object.keys(byCat).sort().map(cat => {
    const opts = [...byCat[cat]].sort((a,b) => a.name.localeCompare(b.name,'tr'))
      .map(p => \`<option value="\${p.id}">\${karsEscHtml(p.name)}</option>\`).join('');
    return \`<optgroup label="\${karsEscHtml(cat)}">\${opts}</optgroup>\`;
  }).join('');
  const selA = document.getElementById('karsA');
  const selB = document.getElementById('karsB');
  const curA = selA.value, curB = selB.value;
  selA.innerHTML = optionsHtml;
  selB.innerHTML = optionsHtml;
  if(curA) selA.value = curA;
  if(curB) selB.value = curB;
}

async function karsEnsureProductsLoaded(){
  if(karsProducts) return karsProducts;
  const msg = document.getElementById('karsPickerMsg');
  msg.textContent = 'Ürünler yükleniyor…';
  karsProducts = await loadSharedProducts();
  karsScores = computeScores(karsProducts);
  karsPopulateSelects(karsProducts);
  msg.textContent = '';
  return karsProducts;
}
// Sayfa açılır açılmaz arka planda yükle (buton tıklanınca beklemesin)
karsEnsureProductsLoaded();

function karsCompare(){
  const aId = document.getElementById('karsA').value;
  const bId = document.getElementById('karsB').value;
  const msg = document.getElementById('karsPickerMsg');
  if(!aId || !bId){ msg.textContent = 'Lütfen iki ürün de seç.'; return; }
  if(aId === bId){ msg.textContent = 'Aynı ürünü iki kere seçemezsin.'; return; }

  karsEnsureProductsLoaded().then(products => {
    const a = products.find(p => p.id === aId);
    const b = products.find(p => p.id === bId);
    if(!a || !b){ msg.textContent = 'Ürünler yüklenemedi, sayfayı yenileyip tekrar dene.'; return; }
    if(a.cat !== b.cat){
      msg.textContent = 'Farklı kategorideki ürünler karşılaştırılamaz (örn. telefon ile televizyon kıyaslanamaz).';
      return;
    }
    msg.textContent = '';
    karsOpenCompare(a, b, karsScores);
  });
}

// index.html'deki openCompare() ile aynı render mantığı, burada sabit 2 ürün için.
function karsOpenCompare(pA, pB, scores){
  const list = [pA, pB];
  const palette = getPalette();
  const colorMap = { [pA.id]: palette[0], [pB.id]: palette[1 % palette.length] };

  document.getElementById('cmpLegend').innerHTML = list.map(p =>
    \`<span><span class="dot" style="background:\${colorMap[p.id]}"></span>\${karsEsc(p.name)}</span>\`
  ).join('');

  const winnerBox = document.getElementById('cmpWinner');
  const scored = list.filter(p => scores[p.id] != null);
  if(scored.length >= 2){
    const winner = scored.reduce((best,p) => (scores[p.id] > scores[best.id] ? p : best), scored[0]);
    const wColor = colorMap[winner.id];
    const sameScore = scored.filter(p => scores[p.id] === scores[winner.id]).length > 1;
    winnerBox.style.background = wColor + '14';
    winnerBox.style.border = \`1px solid \${wColor}40\`;
    winnerBox.innerHTML = sameScore
      ? \`<span class="trophy">🏆</span><div class="txt">Bu karşılaştırmada <b>birden fazla ürün</b> aynı skora sahip, aşağıdaki tabloya göz at.<span class="note">Fiyat/performans skoruna göre</span></div>\`
      : \`<span class="trophy">🏆</span><div class="txt">Bu karşılaştırmada en iyisi: <b>\${karsEsc(winner.name)}</b> (Fiyat/Performans: \${scores[winner.id]})<span class="note">Fiyat/performans skoruna göre, kategori içi göreli hesaplamadır, mutlak bir "en iyi ürün" garantisi değildir.</span></div>\`;
    winnerBox.style.display = '';
  } else {
    winnerBox.style.display = 'none';
  }

  const miss = v => { const t = String(v == null ? '' : v).trim().toLowerCase(); return !t || /^(belirtilmemiş|belirtilmemis|bilinmiyor|bilgi yok|-|—|–|n\\/a|null|undefined)$/.test(t); };
  const allKeys = [...new Set(list.flatMap(p => Object.keys(p.specs||{})))].filter(key => list.some(p => !miss(p.specs[key])));
  // 15 Aralık 2026: category.js ile aynı: sıfırdan başlayan ölçek, ürün başına bir satır, kaçışlı metin.
  document.getElementById('cmpBody').innerHTML = allKeys.map(key => {
    const neutral = /boyut|ekran\\s*\\(in[çc]\\)/i.test(key);
    const lowerBetter = !neutral && /fiyat|ağırlık|kalınlık/i.test(key);
    const rows = list.map(p => {
      const raw = (p.specs||{})[key];
      const missing = miss(raw);
      const px = missing ? null : String(raw).match(/(\\d{3,5})\\s*[x×*]\\s*(\\d{3,5})/i);
      const v = missing ? NaN : (px ? Number(px[1]) * Number(px[2]) : parseFloat(String(raw).replace(',','.')));
      return { p, raw, missing, v, num: !missing && isFinite(v) };
    });
    const nums = rows.filter(r => r.num).map(r => r.v);
    const max = nums.length ? Math.max(...nums) : 0;
    let best = null;
    if(!neutral && nums.length >= 2){ const b = lowerBetter ? Math.min(...nums) : Math.max(...nums); if(nums.some(v => v !== b)) best = b; }
    const hint = lowerBetter ? '<span style="font-size:11.5px;font-weight:400;color:var(--ink-soft);margin-left:6px;">(düşük olan daha iyi)</span>' : '';
    const bars = rows.map(r => {
      const color = colorMap[r.p.id];
      const isBest = best != null && r.num && r.v === best;
      const nameCell = '<span style="font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"><span class="dot" style="display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;background:' + color + '"></span>' + karsEsc(r.p.name) + '</span>';
      const valText = r.missing ? '—' : (/fiyat/i.test(key) && r.num ? karsEsc(Math.round(r.v).toLocaleString('tr-TR') + ' ₺') : karsEsc(r.raw));
      if(!r.num) return '<div class="cmp-bar-row" style="display:grid;grid-template-columns:minmax(90px,32%) 1fr;align-items:center;gap:8px;">' + nameCell + '<span style="font-size:12.5px;color:var(--ink-soft);">' + valText + '</span></div>';
      let pct = max > 0 ? (Math.max(r.v, 0) / max) * 100 : 0;
      if(r.v > 0 && pct < 2) pct = 2;
      const opacity = best == null ? 0.75 : (isBest ? 1 : 0.45);
      const mark = isBest ? ' <span style="color:' + color + ';font-weight:700;" title="Bu özellikte önde">✓</span>' : '';
      return '<div class="cmp-bar-row" style="display:grid;grid-template-columns:minmax(90px,32%) 1fr auto;align-items:center;gap:8px;">' + nameCell + '<div class="cmp-track" style="margin-top:0;" aria-hidden="true"><div class="cmp-seg" style="flex:0 0 ' + pct.toFixed(1) + '%;background:' + color + ';opacity:' + opacity + '"></div></div><span style="font-size:12.5px;white-space:nowrap;' + (isBest ? 'font-weight:700;color:var(--ink);' : 'color:var(--ink-soft);') + '">' + valText + mark + '</span></div>';
    }).join('');
    return '<div class="cmp-row"><strong style="font-size:13.5px;">' + karsEsc(key) + '</strong>' + hint + '<div class="cmp-bars" style="display:flex;flex-direction:column;gap:6px;margin-top:6px;">' + bars + '</div></div>';
  }).join('');

  karsOpenDialog();
}
function karsEsc(v){ return String(v == null ? '' : v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
// Pencere: role=dialog, odak içeri, Tab içeride, Esc ve karartmaya tıklama kapatır, odak açana döner.
let karsOpener = null, karsDown = false;
function karsOpenDialog(){
  const ov = document.getElementById('cmpOverlay'), box = ov.querySelector('.modal');
  if(ov.classList.contains('show')) return;
  box.setAttribute('role','dialog'); box.setAttribute('aria-modal','true'); box.setAttribute('aria-labelledby','cmpOverlayTitle');
  karsOpener = document.activeElement;
  ov.classList.add('show'); document.body.style.overflow = 'hidden';
  const c = box.querySelector('.modal-close'); if(c) c.focus();
}
function closeCompare(){
  const ov = document.getElementById('cmpOverlay');
  if(!ov.classList.contains('show')) return;
  ov.classList.remove('show'); document.body.style.overflow = '';
  if(karsOpener && karsOpener !== document.body && document.contains(karsOpener)) try{ karsOpener.focus(); }catch(e){}
}
(function(){
  const ov = document.getElementById('cmpOverlay'); if(!ov) return;
  ov.addEventListener('mousedown', e => { karsDown = e.target === ov; });
  ov.addEventListener('click', e => { if(e.target === ov && karsDown) closeCompare(); });
  document.addEventListener('keydown', e => {
    if(!ov.classList.contains('show')) return;
    if(e.key === 'Escape'){ e.preventDefault(); closeCompare(); return; }
    if(e.key !== 'Tab') return;
    const items = [...ov.querySelectorAll('a[href],button:not([disabled]),input,select,textarea')].filter(el => el.getClientRects().length);
    if(!items.length) return;
    const first = items[0], last = items[items.length-1], act = document.activeElement;
    if(e.shiftKey ? (act === first || !ov.contains(act)) : (act === last || !ov.contains(act))){ e.preventDefault(); (e.shiftKey ? last : first).focus(); }
  });
})();
</script>
</body>
</html>
`;
    };

    // Önceki çalıştırmadan kalan fazla sayfa dosyalarını temizle, idempotent
    // (toplam karşılaştırma sayısı azalırsa eski fazla "-N" dosyaları öksüz kalmasın).
    fs.readdirSync(rootDir)
      .filter(f => /^karsilastirmalar-\d+\.html$/.test(f))
      .forEach(f => { try{ fs.unlinkSync(path.join(rootDir, f)); }catch(e){} });

    const pageFiles = [];
    for(let pageNum = 1; pageNum <= totalPages; pageNum++){
      const startIdx = (pageNum - 1) * PAGE_SIZE;
      const pageFlat = flatItems.slice(startIdx, startIdx + PAGE_SIZE);
      const sectionsHTML = buildSectionsHTMLForPage(pageFlat);
      const pageHtml = buildListHtml(pageNum, sectionsHTML);
      const fileName = pageFileName(pageNum);
      fs.writeFileSync(path.join(rootDir, fileName), pageHtml);
      pageFiles.push(fileName);
    }
    console.log(`karsilastirmalar.html ${totalPages} sayfaya bölünerek oluşturuldu (sayfa başına en fazla ${PAGE_SIZE} kart — hosting WAF'ının büyük yanıtları kesmesini önlemek için). Toplam ${totalCount} karşılaştırma, ${catOrder.length} kategori, arama + hızlı karşılaştırma aracı her sayfada dahil.`);

    // --- Sayfalama URL'lerini de sitemap.xml'e ekle (karsilastirmalar.html zaten
    // generate-site.js'in statik listesinde var, burada sadece -2, -3, ... eklenir) ---
    if(totalPages > 1){
      const sitemapPathForPagination = path.join(rootDir, 'sitemap.xml');
      if(fs.existsSync(sitemapPathForPagination)){
        let xmlP = fs.readFileSync(sitemapPathForPagination, 'utf8');
        xmlP = xmlP.replace(/\s*<url>\s*<loc>[^<]*\/karsilastirmalar-\d+\.html<\/loc>[\s\S]*?<\/url>/g, '');
        const todayP = new Date().toISOString().slice(0,10);
        const pageEntries = pageFiles.filter(f => f !== 'karsilastirmalar.html').map(f => `  <url>
    <loc>https://teknoversus.com.tr/${f}</loc>
    <lastmod>${todayP}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.5</priority>
  </url>`).join('\n');
        xmlP = xmlP.replace('</urlset>', `${pageEntries}\n</urlset>`);
        fs.writeFileSync(sitemapPathForPagination, xmlP);
        console.log(`sitemap.xml güncellendi, +${pageFiles.length - 1} karsilastirmalar sayfası eklendi.`);
      }
    }
  }

  return comparisonUrls;
}

// ------------------------------------------------------------
// Eski bir karşılaştırma dosya adını (v1 isim / v2 isim-id) katalogdaki iki
// ürüne çözer. writeLegacyRedirects ve "En çok okunanlar"/yapışkan GSC
// ikilileri aynı mantığı kullanır.
//   resolve(eskiAd) -> { pair:[a,b] } | { one:p } | null
// ------------------------------------------------------------
function makeLegacyResolver(catalog, rootDir){
  const bySlugId = new Map(), byName = new Map();
  // Şimdiki biçimin kısaltılmış adları (comparisonFileName: ilk 34 karakter + 12 haneli hash).
  // Üretimden kalkan ikililerin adresi de bu biçimde kalıyor (23 Aralık 2026).
  const byShort = new Map();
  catalog.forEach(p => {
    bySlugId.set(`${slugify(p.name)}-${p.id}`, p);
    const n = slugify(p.name);
    byName.set(n, byName.has(n) ? null : p);   // isim çakışırsa belirsiz
    const k = n.slice(0, 34).replace(/-+$/, '');
    byShort.set(k, byShort.has(k) ? null : p);
  });
  // Silinen çift kayıt ürünlerin eski adresleri (slug-id) yerine geçen ürüne çözülsün.
  try{
    const byIdMap = new Map(catalog.map(p => [String(p.id), p]));
    (JSON.parse(fs.readFileSync(path.join(rootDir, 'lib', 'silinen-urunler.json'), 'utf8')).urunler || []).forEach(d => {
      const k = byIdMap.get(String(d.yerine));
      if(d && d.id && d.name && k && !byIdMap.has(String(d.id))) bySlugId.set(`${slugify(d.name)}-${d.id}`, k);
    });
  }catch(e){}
  // Adı sonradan değişen ürün: "…-{id}" sonundaki kimlik katalogdaysa ve eski adın
  // kelimelerinin en az yarısı bugünkü adda geçiyorsa (kısa kimlikler zamanla başka
  // ürünlere verildi, bkz. legacy-pages.js nameMatches).
  const byId = new Map(catalog.map(p => [String(p.id), p]));
  // Marka öneki farkı: adres "apple-airpods-4", katalog adı "AirPods 4" (ya da tersi).
  // Yalnızca tek tarafta önek varsa ve sonuç tek ürüne iniyorsa eşleşir (23 Aralık 2026).
  const MARKA = /^(apple|sony|samsung|xiaomi|huawei|google|jbl|beats|bose|marshall|sennheiser|soundcore|anker|razer|logitech|asus|lenovo|dell|hp|msi|acer|casper|nubia|zte)-/;
  const byOneksiz = new Map();
  catalog.forEach(p => {
    const n = slugify(p.name), k = n.replace(MARKA, '');
    if(k !== n && k.length >= 5 && /[a-z]{2}/.test(k)) byOneksiz.set(k, byOneksiz.has(k) ? null : p);
  });
  const markasiz = x => {
    const k = x.replace(MARKA, '');
    if(k.length < 5 || !/[a-z]/.test(k)) return null;
    return k !== x ? (byName.get(k) || null) : (byOneksiz.get(x) || null);
  };
  const kimlikten = x => {
    const t = x.split('-');
    for(let k = Math.min(7, t.length - 1); k >= 1; k--){
      const p = byId.get(t.slice(-k).join('-'));
      if(!p) continue;
      const eski = t.slice(0, -k).filter(w => w.length > 1);
      const yeni = new Set(slugify(p.name).split('-'));
      return eski.length && eski.filter(w => yeni.has(w)).length / eski.length >= 0.5 ? p : null;
    }
    return null;
  };
  return oldName => {
    const tam = String(oldName).replace(/\.html$/, '');
    const hashli = /-[0-9a-f]{12}$/.test(tam);
    const base = hashli ? tam.slice(0, -13) : tam;
    const bul = x => bySlugId.get(x) || byName.get(x) || (hashli && byShort.get(x)) || (!hashli && kimlikten(x)) || markasiz(x) || null;
    let partial = null;
    let idx = base.indexOf('-vs-');
    while(idx !== -1){
      const l = base.slice(0, idx), r = base.slice(idx + 4);
      const a = bul(l), b = bul(r);
      if(a && b && a.id !== b.id) return { pair: [a, b] };
      if(!partial && (a || b)) partial = a || b;   // tek taraf biliniyorsa / "X vs X" ise o ürüne
      idx = base.indexOf('-vs-', idx + 1);
    }
    return partial ? { one: partial } : null;
  };
}

// Search Console korumalı listesi: [dosya, tıklama] (tıklamaya göre sıralı).
function readGscProtected(rootDir){
  const out = [];
  try{
    fs.readFileSync(path.join(rootDir, 'lib', 'gsc-korunan-sayfalar.txt'), 'utf8').split('\n').forEach(l => {
      l = l.trim(); if(!l || l.startsWith('#')) return;
      const [f, c] = l.split('\t');
      out.push([f.split('?')[0].split('/').pop(), parseInt(c, 10) || 0]);
    });
  }catch(e){}
  return out;
}

// ------------------------------------------------------------
// Eski karşılaştırma adresleri için 301 yönlendirmeleri.
// Dosya adı biçimi iki kez değişti:
//   v1 (Ağu 2026):        {slug(ad1)}-vs-{slug(ad2)}.html
//   v2 (31 Ağu-25 Eyl):   {slug(ad1)}-{id1}-vs-{slug(ad2)}-{id2}.html
//   şimdiki:              {kısa-slug}-vs-{kısa-slug}-{hash}.html
// Google trafiğinin büyük kısmı hâlâ eski adreslere gidiyordu ve bu
// adresler 404 veriyordu. Her build'de karsilastir/.htaccess yeniden
// üretilir (yalnızca mod_alias "Redirect 301" satırları, kök .htaccess'teki
// kurallara dokunmaz).
// ------------------------------------------------------------
function writeLegacyRedirects({ outDir, rootDir, catalog, generatedPairs, registryRedirects = [] }){
  const SITE = 'https://teknoversus.com.tr';
  const current = new Set(generatedPairs.map(g => g[2]));
  const map = new Map();               // eski dosya adı -> hedef yol
  const add = (oldName, target) => {
    if(!oldName || current.has(oldName) || map.has(oldName)) return;
    if(!/^[a-z0-9_.+-]+\.html$/.test(oldName)) return;
    map.set(oldName, target);
  };
  const pairTarget = new Map();        // "idA|idB" -> /karsilastir/yeni.html
  const key = (a, b) => [String(a), String(b)].sort().join('|');

  generatedPairs.forEach(([first, second, fileName]) => {
    const target = `/karsilastir/${fileName}`;
    pairTarget.set(key(first.id, second.id), target);
    add(`${slugify(first.name)}-${first.id}-vs-${slugify(second.name)}-${second.id}.html`, target);
    add(`${slugify(second.name)}-${second.id}-vs-${slugify(first.name)}-${first.id}.html`, target);
  });
  // v1 (yalnızca isim), iki farklı ikili aynı v1 adına düşüyorsa belirsizdir, atla.
  const v1Count = new Map();
  generatedPairs.forEach(([a, b]) => {
    [[a, b], [b, a]].forEach(([x, y]) => {
      const n = `${slugify(x.name)}-vs-${slugify(y.name)}.html`;
      v1Count.set(n, (v1Count.get(n) || 0) + 1);
    });
  });
  generatedPairs.forEach(([a, b, fileName]) => {
    [[a, b], [b, a]].forEach(([x, y]) => {
      const n = `${slugify(x.name)}-vs-${slugify(y.name)}.html`;
      if(v1Count.get(n) === 1) add(n, `/karsilastir/${fileName}`);
    });
  });

  // Search Console'da görünen ama artık üretilmeyen ikililer.
  const productTarget = p => `/urun/${productPageSlug(p.name)}-${p.id}.html`;
  const resolveIds = makeLegacyResolver(catalog, rootDir);
  // Eski bir dosya adını (v1/v2) bugünkü hedefe çöz: çift varsa çift, tek taraf biliniyorsa ürün.
  // (GSC'de tıklama alan çiftler generateComparisons'ta yapışkan üretildiği için
  // onların hedefi her zaman karşılaştırma sayfasıdır.)
  const resolveName = oldName => {
    const r = resolveIds(oldName);
    if(r && r.pair) return pairTarget.get(key(r.pair[0].id, r.pair[1].id)) || productTarget(r.pair[0]);
    if(r && r.one) return productTarget(r.one);
    return null;
  };
  const listFile = path.join(rootDir, 'lib', 'legacy-karsilastir-urls.txt');
  let fromList = 0, unresolved = 0;
  if(fs.existsSync(listFile)){
    fs.readFileSync(listFile, 'utf8').split('\n').map(s => s.trim())
      .filter(s => s && !s.startsWith('#')).forEach(oldName => {
        if(map.has(oldName) || current.has(oldName)) return;
        const t = resolveName(oldName);
        if(t){ add(oldName, t); fromList++; } else unresolved++;
      });
  }

  // Kök .htaccess'teki elle yazılmış eski kurallar (v1 -> v2) artık var olmayan v2 adreslerine
  // gidiyor (zincir sonunda 404). Hedefi bugünkü sayfaya çevir; çözülemeyen satıra dokunma.
  let rootFixed = 0, rootUnresolved = 0;
  try{
    const rf = path.join(rootDir, '.htaccess');
    const re = /^Redirect 301 \/karsilastir\/(\S+\.html)\s+(?:https:\/\/teknoversus\.com\.tr)?\/karsilastir\/(\S+\.html)\s*$/;
    const out = fs.readFileSync(rf, 'utf8').split('\n').map(line => {
      const m = line.match(re);
      if(!m || current.has(m[2])) return line;
      const t = map.get(m[2]) || resolveName(m[2]) || resolveName(m[1]);
      if(!t){ rootUnresolved++; return line; }
      rootFixed++;
      return `Redirect 301 /karsilastir/${m[1]} ${SITE}${t}`;
    }).join('\n');
    if(rootFixed) fs.writeFileSync(rf, out);
  }catch(e){}
  console.log(`Kök .htaccess zincir düzeltmesi: ${rootFixed} satır güncellendi, ${rootUnresolved} çözülemedi`);

  // Kayıttaki (pair-registry) artık üretilemeyen sayfalar: silinen ürün vb.
  let fromRegistry = 0;
  (registryRedirects || []).forEach(([oldName, t]) => {
    let target = null;
    if(t && t.pair){
      const f = comparisonFileName(t.pair[0], t.pair[1]);
      target = current.has(f) ? `/karsilastir/${f}` : productTarget(t.pair[0]);
    } else if(t && t.url){
      target = t.url.startsWith('/') ? t.url : '/' + t.url;
    }
    if(target){ const before = map.size; add(oldName, target); if(map.size > before) fromRegistry++; }
  });

  // Sunucu 3,3 MB / 17 bin satırlık .htaccess'i hiç uygulamıyordu (18 Kas 2026 testleri:
  // 1,9 MB / 10 bin satır çalışıyor, 17,5 bin satır çalışmıyor). Bu yüzden satır sayısı
  // sınırlanır; Google'ın bildiği adresler (Search Console listeleri) ve hedefi korunan
  // sayfa olanlar önce alınır, kalan yer diğer eski adreslerle doldurulur.
  const MAX_LINES = 9500;
  const readNames = (file, col) => {
    const out = [];
    try{
      fs.readFileSync(path.join(rootDir, file), 'utf8').split('\n').forEach(l => {
        l = l.trim(); if(!l || l.startsWith('#')) return;
        out.push((col ? l.split('\t')[0] : l).split('?')[0].split('/').pop());
      });
    }catch(e){}
    return out;
  };
  const protectedPages = new Set(readNames('lib/gsc-korunan-sayfalar.txt', true));
  const priority = new Set([...protectedPages, ...readNames('lib/gsc-404-urller.txt', false),
    ...readNames('lib/legacy-karsilastir-urls.txt', false), ...(registryRedirects || []).map(r => r[0])]);
  const entries = [...map.entries()].sort((x, y) => x[0].localeCompare(y[0]));
  const isPri = ([o, t]) => priority.has(o) || protectedPages.has(t.split('/').pop());
  let chosen = entries.filter(isPri);
  const nPri = chosen.length;
  if(chosen.length < MAX_LINES) chosen = chosen.concat(entries.filter(e => !isPri(e)).slice(0, MAX_LINES - chosen.length));
  chosen = chosen.slice(0, MAX_LINES).sort((x, y) => x[0].localeCompare(y[0]));
  console.log(`Eski karşılaştırma adresleri: toplam ${entries.length}, öncelikli ${nPri}, yazılacak ${chosen.length} (sınır ${MAX_LINES})`);
  const lines = chosen.map(([o, t]) => `Redirect 301 /karsilastir/${o} ${SITE}${t}`);
  const body = `# OTOMATIK URETILIR (lib/generate-comparisons.js) - elle duzenlemeyin.\n# Eski karsilastirma adreslerini yeni adreslere kalici olarak yonlendirir.\n${lines.join('\n')}\n`;
  fs.writeFileSync(path.join(outDir, '.htaccess'), body);
  console.log(`Eski karşılaştırma adresleri: ${lines.length} adet 301 yazıldı (listeden ${fromList}, kayıttan ${fromRegistry}, çözülemeyen ${unresolved}) -> karsilastir/.htaccess`);
}

module.exports = { generateComparisons, comparisonFileName };
