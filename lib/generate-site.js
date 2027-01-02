const puan = require('./puan');
const { affiliateLink, affiliateLabel } = require('./affiliate');
// ============================================================
// TeknoVersus, ortak site üretim mantığı.
// Hem yerel/manuel üretim (gen_product_pages.js, SEED verisiyle) hem de
// otomatik build (build.js, canlı Supabase verisiyle) bu modülü kullanır.
// ============================================================
const fs = require('fs');
const path = require('path');
const pageTools = require('./page-tools');
const { kaynakBolumu } = require('./kaynak-satiri');
const { katalogAyi, ortaklikNotu } = require('./katalog-tarihi');
const { releaseLabel } = require('./release-label');
const { productIllustrationFor } = require('./product-illustrations');
const { editorialForProductPage, renderProductPageEditorial } = require('./editorial');
const { renderProductPosition } = require('./catalog-insights');
const { realSpecEntries, cleanSpecNumber, productIndexable, isDiscontinued, isAnnounced, priceOf: specPriceOf } = require('./spec-utils');
// Ürün sayfası için: satıştan kalkan ve verisi tam ürünler fiyatsız da indekslenebilir.
const productPageIndexable = p => productIndexable(p, { allowDiscontinued: true, allowAnnounced: true });
const ads = require('./ads');
const { generateUpcoming } = require('./generate-upcoming'); // lib/reklamlar.json kapalıyken hiçbir şey üretmez

const SLUG_MAP = {
  'Telefon':'telefon', 'Dizüstü':'dizustu', 'Kulaklık':'kulaklik',
  'Kamera':'kamera', 'Akıllı Saat':'akilli-saat', 'Tablet':'tablet',
  'Televizyon':'televizyon'
};

// Alt kategori adını (örn. "Kamera Telefonları") URL slug'ına çevirir —
// generate-subcategories.js'deki subSlugify ile birebir aynı, tutarlılık için.

// Ürün sayfasında "resmi üretici sayfası" dış bağlantısı için marka haritası.
// Dış otoriteye bağlanmak, iddiaların doğrulanabilirliğini artırır (AI motorları
// birincil kaynağı olan içeriği tercih ediyor). rel="nofollow" ile link gücü
// aktarılmıyor, sadece doğrulama amaçlı.
const BRAND_SITES = {
  'Apple':'https://www.apple.com/tr/', 'iPhone':'https://www.apple.com/tr/', 'MacBook':'https://www.apple.com/tr/',
  'AirPods':'https://www.apple.com/tr/', 'iPad':'https://www.apple.com/tr/',
  'Samsung':'https://www.samsung.com/tr/', 'Xiaomi':'https://www.mi.com/tr/', 'Huawei':'https://consumer.huawei.com/tr/',
  'Honor':'https://www.hihonor.com/tr/', 'Sony':'https://www.sony.com.tr/', 'Google':'https://store.google.com/',
  'Lenovo':'https://www.lenovo.com/tr/', 'Asus':'https://www.asus.com/tr/', 'Acer':'https://www.acer.com/tr-tr/',
  'HP':'https://www.hp.com/tr-tr/', 'Dell':'https://www.dell.com/tr-tr/', 'MSI':'https://tr.msi.com/',
  'Canon':'https://www.canon.com.tr/', 'Nikon':'https://www.nikon.com.tr/', 'Fujifilm':'https://www.fujifilm.com/tr/',
  'Panasonic':'https://www.panasonic.com/tr/', 'GoPro':'https://gopro.com/', 'DJI':'https://www.dji.com/',
  'Garmin':'https://www.garmin.com.tr/', 'Polar':'https://www.polar.com/tr', 'Fitbit':'https://www.fitbit.com/',
  'JBL':'https://tr.jbl.com/', 'Bose':'https://www.bose.com.tr/', 'Beats':'https://www.beatsbydre.com/',
  'LG':'https://www.lg.com/tr/', 'TCL':'https://www.tcl.com/tr/', 'Philips':'https://www.philips.com.tr/',
  'Vestel':'https://www.vestel.com.tr/', 'Casper':'https://www.casper.com.tr/', 'Hisense':'https://www.hisense.com.tr/',
  'Grundig':'https://www.grundig.com.tr/', 'Toshiba':'https://www.toshiba-tv.com/', 'Reeder':'https://www.reeder.com.tr/',
  'Nothing':'https://tr.nothing.tech/', 'OnePlus':'https://www.oneplus.com/tr', 'Oppo':'https://www.oppo.com/tr/',
  'Motorola':'https://www.motorola.com.tr/', 'Realme':'https://www.realme.com/tr/', 'Nubia':'https://www.nubia.com/',
  'ZTE':'https://www.zte.com.tr/', 'Amazfit':'https://www.amazfit.com/', 'Anker':'https://www.anker.com/',
  'Marshall':'https://www.marshallheadphones.com/', 'Edifier':'https://www.edifier.com/', 'Insta360':'https://www.insta360.com/',
};
// 13 Aralık 2026: tablodaki fiyat satırı ham sayı ("64518") yerine okunur biçimde ("64.518 ₺").
function fmtPriceCell(v){
  const t = String(v == null ? '' : v).trim();
  if(!/^\d+([.,]\d+)?$/.test(t)) return cleanSpecNumber(v);
  const n = parseFloat(/^\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, '') : t.replace(',', '.'));
  return isFinite(n) && n > 0 ? Math.round(n).toLocaleString('tr-TR') + ' ₺' : cleanSpecNumber(v);
}
function officialSiteFor(name){
  const first = name.split(' ')[0];
  return BRAND_SITES[first] || null;
}

function subSlugify(s){
  const trMap = {'ı':'i','İ':'i','ş':'s','Ş':'s','ğ':'g','Ğ':'g','ü':'u','Ü':'u','ö':'o','Ö':'o','ç':'c','Ç':'c'};
  return s.split('').map(ch => trMap[ch] !== undefined ? trMap[ch] : ch).join('')
    .toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
}

// ---- Renk yardımcıları (illüstrasyon gradyanları için) ----
function shade(hex, percent){
  const num = parseInt(hex.slice(1), 16);
  let r = (num >> 16) + Math.round(255 * percent);
  let g = ((num >> 8) & 0x00FF) + Math.round(255 * percent);
  let b = (num & 0x0000FF) + Math.round(255 * percent);
  r = Math.max(0, Math.min(255, r));
  g = Math.max(0, Math.min(255, g));
  b = Math.max(0, Math.min(255, b));
  return '#' + (0x1000000 + r*0x10000 + g*0x100 + b).toString(16).slice(1);
}

// ---- Kategoriye göre orijinal, telifsiz illüstrasyon (gerçek ürün fotoğrafı değildir) ----
function illustrationFor(cat, color, uid){
  const dark = shade(color, -0.35);
  const light = shade(color, 0.25);

  if(cat === 'Telefon' || cat === 'Tablet'){
    const wide = cat === 'Tablet';
    const w = wide ? 125 : 110, h = wide ? 205 : 181; // 140:230 oranı korunur
    return `<svg width="${w}" height="${h}" viewBox="0 0 140 230">
      <defs>
        <linearGradient id="body${uid}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#3a3f47"/><stop offset="55%" stop-color="#181b20"/><stop offset="100%" stop-color="#2a2e35"/>
        </linearGradient>
        <linearGradient id="scr${uid}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${color}"/><stop offset="100%" stop-color="${dark}"/>
        </linearGradient>
        <radialGradient id="glow${uid}" cx="30%" cy="20%" r="70%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity=".35"/><stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect x="4" y="4" width="132" height="222" rx="22" fill="url(#body${uid})"/>
      <rect x="9" y="9" width="122" height="212" rx="17" fill="url(#scr${uid})"/>
      <rect x="9" y="9" width="122" height="212" rx="17" fill="url(#glow${uid})"/>
      <circle cx="70" cy="20" r="2.2" fill="#0a1420"/>
      <rect x="30" y="150" width="80" height="6" rx="3" fill="#ffffff" opacity=".85"/>
      <rect x="30" y="163" width="55" height="5" rx="2.5" fill="#ffffff" opacity=".5"/>
      <g opacity=".9">
        <rect x="30" y="40" width="30" height="30" rx="8" fill="#ffffff" opacity=".18"/>
        <rect x="66" y="40" width="30" height="30" rx="8" fill="#ffffff" opacity=".28"/>
        <rect x="30" y="76" width="30" height="30" rx="8" fill="#ffffff" opacity=".22"/>
        <rect x="66" y="76" width="30" height="30" rx="8" fill="#ffffff" opacity=".15"/>
      </g>
      <rect x="60" y="226" width="20" height="3" rx="1.5" fill="#0a1420" opacity=".4"/>
    </svg>`;
  }

  if(cat === 'Dizüstü'){
    return `<svg width="230" height="160" viewBox="0 0 260 180">
      <defs>
        <linearGradient id="lid${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#8a8f96"/><stop offset="100%" stop-color="#5c6067"/></linearGradient>
        <linearGradient id="scr${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${color}"/><stop offset="100%" stop-color="${dark}"/></linearGradient>
        <linearGradient id="base${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#c7ccd1"/><stop offset="100%" stop-color="#9aa0a6"/></linearGradient>
      </defs>
      <rect x="40" y="10" width="180" height="120" rx="8" fill="url(#lid${uid})"/>
      <rect x="48" y="17" width="164" height="106" rx="4" fill="url(#scr${uid})"/>
      <rect x="48" y="17" width="164" height="40" fill="#ffffff" opacity=".08"/>
      <rect x="60" y="90" width="60" height="5" rx="2.5" fill="#ffffff" opacity=".8"/>
      <rect x="60" y="100" width="40" height="4" rx="2" fill="#ffffff" opacity=".45"/>
      <path d="M20 130 L240 130 L225 160 L35 160 Z" fill="url(#base${uid})"/>
      <rect x="110" y="132" width="40" height="4" rx="2" fill="#70757b"/>
    </svg>`;
  }

  if(cat === 'Akıllı Saat'){
    return `<svg width="130" height="173" viewBox="0 0 150 200">
      <defs>
        <linearGradient id="band${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${light}"/><stop offset="100%" stop-color="${dark}"/></linearGradient>
        <linearGradient id="wscr${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${color}"/><stop offset="100%" stop-color="${dark}"/></linearGradient>
      </defs>
      <rect x="55" y="0" width="40" height="55" rx="10" fill="url(#band${uid})"/>
      <rect x="55" y="145" width="40" height="55" rx="10" fill="url(#band${uid})"/>
      <rect x="35" y="50" width="80" height="100" rx="24" fill="#222"/>
      <rect x="42" y="57" width="66" height="86" rx="18" fill="url(#wscr${uid})"/>
      <circle cx="75" cy="100" r="26" fill="none" stroke="#ffffff" stroke-width="3" opacity=".85"/>
      <circle cx="75" cy="100" r="26" fill="none" stroke="#ffffff" stroke-width="3" stroke-dasharray="80 200" opacity=".9" transform="rotate(-90 75 100)"/>
      <rect x="60" y="130" width="30" height="5" rx="2.5" fill="#ffffff" opacity=".7"/>
    </svg>`;
  }

  if(cat === 'Kulaklık'){
    return `<svg width="200" height="170" viewBox="0 0 200 170">
      <defs>
        <linearGradient id="band${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${color}"/><stop offset="100%" stop-color="${dark}"/></linearGradient>
        <radialGradient id="cup${uid}" cx="35%" cy="30%" r="80%"><stop offset="0%" stop-color="${light}"/><stop offset="100%" stop-color="${dark}"/></radialGradient>
      </defs>
      <path d="M30 95 Q30 20 100 20 Q170 20 170 95" fill="none" stroke="url(#band${uid})" stroke-width="14" stroke-linecap="round"/>
      <ellipse cx="30" cy="112" rx="26" ry="34" fill="url(#cup${uid})"/>
      <ellipse cx="170" cy="112" rx="26" ry="34" fill="url(#cup${uid})"/>
      <ellipse cx="30" cy="112" rx="15" ry="22" fill="#000000" opacity=".2"/>
      <ellipse cx="170" cy="112" rx="15" ry="22" fill="#000000" opacity=".2"/>
    </svg>`;
  }

  if(cat === 'Televizyon'){
    return `<svg width="230" height="155" viewBox="0 0 260 175">
      <defs>
        <linearGradient id="tvbody${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2c2f34"/><stop offset="100%" stop-color="#111214"/></linearGradient>
        <linearGradient id="tvscr${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${light}"/><stop offset="55%" stop-color="${color}"/><stop offset="100%" stop-color="${dark}"/></linearGradient>
        <linearGradient id="tvstand${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#8a8f96"/><stop offset="100%" stop-color="#5c6067"/></linearGradient>
      </defs>
      <rect x="10" y="10" width="240" height="130" rx="10" fill="url(#tvbody${uid})"/>
      <rect x="20" y="19" width="220" height="112" rx="4" fill="url(#tvscr${uid})"/>
      <rect x="20" y="19" width="220" height="40" fill="#ffffff" opacity=".08"/>
      <rect x="118" y="140" width="24" height="16" fill="url(#tvstand${uid})"/>
      <path d="M90 163 L170 163 L155 156 L105 156 Z" fill="url(#tvstand${uid})"/>
    </svg>`;
  }

  if(cat === 'Kamera'){
    return `<svg width="210" height="153" viewBox="0 0 220 160">
      <defs>
        <linearGradient id="body${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#3a3f47"/><stop offset="100%" stop-color="#1c1f24"/></linearGradient>
        <radialGradient id="lens${uid}" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="${light}"/><stop offset="45%" stop-color="${color}"/><stop offset="100%" stop-color="#0a0a0a"/></radialGradient>
      </defs>
      <rect x="20" y="40" width="160" height="90" rx="14" fill="url(#body${uid})"/>
      <rect x="70" y="18" width="50" height="26" rx="6" fill="url(#body${uid})"/>
      <circle cx="80" cy="85" r="38" fill="url(#lens${uid})"/>
      <circle cx="80" cy="85" r="38" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="2"/>
      <circle cx="80" cy="85" r="14" fill="#0a0a0a" opacity=".6"/>
      <circle cx="150" cy="55" r="7" fill="#e6e6e6" opacity=".8"/>
      <rect x="150" y="100" width="26" height="14" rx="4" fill="#000" opacity=".25"/>
    </svg>`;
  }

  // varsayılan (bilinmeyen kategori), Kamera ile aynı stil
  return `<svg width="210" height="153" viewBox="0 0 220 160">
    <defs>
      <linearGradient id="body${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#3a3f47"/><stop offset="100%" stop-color="#1c1f24"/></linearGradient>
      <radialGradient id="lens${uid}" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="${light}"/><stop offset="45%" stop-color="${color}"/><stop offset="100%" stop-color="#0a0a0a"/></radialGradient>
    </defs>
    <rect x="20" y="40" width="160" height="90" rx="14" fill="url(#body${uid})"/>
    <rect x="70" y="18" width="50" height="26" rx="6" fill="url(#body${uid})"/>
    <circle cx="80" cy="85" r="38" fill="url(#lens${uid})"/>
    <circle cx="80" cy="85" r="38" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="2"/>
    <circle cx="80" cy="85" r="14" fill="#0a0a0a" opacity=".6"/>
    <circle cx="150" cy="55" r="7" fill="#e6e6e6" opacity=".8"/>
    <rect x="150" y="100" width="26" height="14" rx="4" fill="#000" opacity=".25"/>
  </svg>`;
}

// ---- Ürüne özgü illüstrasyon varsa onu, yoksa kategori ikonuna düş ----
// `product-illustrations.js` yüzlerce ürün ID'si için elle tasarlanmış,
// ürüne özgü SVG çizimler tutuyor (ör. Samsung S25 Ultra'nın kamera
// düzeni, iPhone'un çentik/Dynamic Island şekli), ama bu dosya hiçbir
// yerde import edilmediği için hiç kullanılmıyordu. Bu fonksiyon o
// kütüphaneyi devreye sokan bağlayıcı katman: ürüne özel bir tasarım
// varsa onu döner, yoksa mevcut genel kategori illüstrasyonuna düşer.
// `opts` (eager/width/height) şu an SVG çıktısını etkilemiyor, ileride
// gerçek <img> tabanlı bir görsel motoruna geçilirse kullanılabilir diye
// çağıran taraflarda (generate-comparisons.js) zaten iletiliyordu.
// Gerçek ürün fotoğrafları (lib/product-photos.js, build.js'te generateSite'tan önce ayarlanır).
let PRODUCT_PHOTOS = {};
function setProductPhotos(map){ PRODUCT_PHOTOS = map || {}; }
function productPhotoFor(p){ return p && PRODUCT_PHOTOS[String(p.id)] || null; }
function productImageFor(p, cat, color, uid, opts){
  const ph = productPhotoFor(p);
  if(ph){
    const small = opts && opts.width && opts.width <= 600;
    const alt = String(p.name || '').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
    // Büyük görselde srcset: telefonlar 600 px'lik küçük dosyayı, geniş/yoğun ekranlar 1200 px'liği alır.
    // Yeni dosya üretilmez (iki boy zaten build'de var), FTP yükü değişmez.
    const srcset = (!small && ph.thumb && ph.tw && ph.w && ph.tw < ph.w) ? ` srcset="${ph.thumb} ${ph.tw}w, ${ph.src} ${ph.w}w" sizes="(max-width: 640px) 92vw, 600px"` : '';
    // Yükleme hatasında SVG'ye düşme: fotoğrafın hemen ardına ürünün SVG çizimi gizli olarak konur.
    // IMG_FALLBACK_SCRIPT (sayfada bir kez) img'nin error olayında yedeği açar ve img'yi kaldırır.
    // Global `svg{display:block}` kuralı `hidden`ı ezdiği için kabukta satır içi display:none var;
    // açılınca display:contents olur, böylece SVG mevcut `.kap svg` kurallarıyla aynı kutuyu doldurur.
    const fbSvg = productIllustrationFor(p.id, color, uid) || illustrationFor(cat, color, uid);
    const fb = fbSvg ? `<span data-img-fb hidden style="display:none">${fbSvg}</span>` : '';
    return `<img data-fb src="${small ? ph.thumb : ph.src}"${srcset} alt="${alt}" width="${small ? (ph.tw||600) : (ph.w||1200)}" height="${small ? (ph.th||600) : (ph.h||1200)}" ${opts && opts.eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" style="position:relative;z-index:1;height:100%;max-height:100%;width:auto;max-width:100%;object-fit:contain;border-radius:12px;" />${fb}`;
  }
  const specific = productIllustrationFor(p.id, color, uid);
  return specific || illustrationFor(cat, color, uid);
}

// Fotoğraf yüklenemezse SVG yedeğine düşüren küçük betik (event handler attribute'u yok, CSP 'unsafe-inline' ile uyumlu).
// error olayı kabarcıklanmaz, bu yüzden capture fazında dinlenir. Betikten önce hata almış görseller
// için `complete && naturalWidth===0` taraması yapılır (currentSrc boşsa henüz istenmemiş lazy görseldir, dokunulmaz).
const { IMG_FALLBACK_SCRIPT } = pageTools; // lib/page-tools.js (döngüsel require olmasın diye orada)

function generateSite({ products, CATS, ICONS, colorFor, fmtDate, computeScores, computePerfScores = null, productSlug, prosConsFor, rootDir, reviewedIds = new Set(), guidedIds = new Set(), subcatMap = {}, ratingsSummary = {}, news = [] }){
  const outDir = path.join(rootDir, 'urun');
  if(!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  const scores = computeScores(products);
  // 15 Aralık 2026: fiyattan bağımsız Performans puanı (shared.js computePerfScores)
  const perfScores = computePerfScores ? computePerfScores(products) : {};

function scoreColor(s){
  if(s>=70) return 'var(--good)';
  if(s>=40) return 'var(--mid)';
  return 'var(--bad)';
}

// BUG DÜZELTMESİ (27 Eylül 2026): generate-comparisons.js ile aynı sorun —
// sadece " işaretini kaçırıyordu, &, <, > kaçırılmıyordu. Diğer 11 esc()
// implementasyonuyla tutarlı hale getirildi (HTML enjeksiyonu riski).
function esc(s){
  return (s||'').toString().replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}


const catalog = products.filter(p => !p.upcoming);
const fiyatAyi = katalogAyi(products);

// Tahmini fiyat tespiti (Kasım 2026): Katalogda 4'ten fazla üründe birebir tekrar eden
// "xxx999" biçimli yuvarlak fiyatlar kaynak doğrulaması yapılmamış kademe/tahmin değerleridir.
// Bunları kesin fiyat gibi sunmuyoruz: tabloda "(tahmini)" etiketi, metinde "yaklaşık" ifadesi
// ve sayfada uyarı notu gösterilir. Gerçek (doğrulanmış) fiyatlar etkilenmez.
const __priceCount = {};
const __priceOf = (q) => { const k = Object.entries(q.specs || {}).find(([kk]) => /^fiyat \(₺\)$/i.test(kk)); const n = k ? parseFloat(String(k[1]).replace(/[^\d.]/g, '')) : NaN; return Number.isFinite(n) ? n : null; };
catalog.forEach(q => { const n = __priceOf(q); if(n != null) __priceCount[n] = (__priceCount[n] || 0) + 1; });
// 8 Aralık 2026: specs["Fiyat Kaynağı"] üreticinin resmî mağazasını gösteriyorsa fiyat doğrulanmıştır;
// 99.999 gibi yuvarlak resmî fiyatlar "tahmini" etiketine düşmesin.
const officialPrice = (q) => /resm[iî]/i.test(String(((q && q.specs) || {})['Fiyat Kaynağı'] || ''));
const isEstimatedPrice = (q) => { const n = __priceOf(q); return n != null && !officialPrice(q) && /999$/.test(String(Math.round(n))) && __priceCount[n] >= 4; };

products.forEach(p => {
  const slug = productSlug(p);
  const url = `urun/${slug}.html`;
  const canonical = `https://teknoversus.com.tr/${url}`;
  const catSlug = SLUG_MAP[p.cat];
  const s = scores[p.id];

  const specEntries = Object.entries(p.specs || {});
  const priceKey = specEntries.find(([k]) => /fiyat/i.test(k));
  // Fiyatı specs'ten doğrudan sayıya çevir, önceki mantık hiçbir zaman
  // tanımlanmayan bir p.__price alanını kontrol ediyordu ve sadece 's'
  // önekli 6 üründe çalışıyordu (aslında hiç çalışmıyordu). Artık geçerli
  // bir fiyatı olan HER üründe gerçek Offer verisi üretiliyor.
  const priceNum = priceKey ? parseFloat(priceKey[1].toString().replace(/[^\d.,]/g,'').replace(',','.')) : null;

  // Değeri olmayan ("Belirtilmemiş") satırlar tabloda gösterilmez.
  const estPrice = !p.upcoming && isEstimatedPrice(p);
  const specRows = realSpecEntries(p.specs).map(([k,v]) => `<tr><td>${k}</td><td>${/^fiyat \(₺\)$/i.test(k) ? `${fmtPriceCell(v)}${estPrice ? ' <span style="color:#a16207;font-size:12px;">(tahmini)</span>' : ''}` : cleanSpecNumber(v)}</td></tr>`).join('');

  const similar = catalog
    .filter(x => x.cat === p.cat && x.id !== p.id)
    .sort((a,b) => Math.abs((scores[a.id]||0)-(s||0)) - Math.abs((scores[b.id]||0)-(s||0)))
    .slice(0,3);

  // ---- GEO alanları: Kısa Cevap + SSS (FAQPage) ----
  const catProductsForRank = catalog.filter(x => x.cat === p.cat);
  const catScoresForRank = catProductsForRank.map(x => scores[x.id]).filter(x => x != null);
  const rank = (s != null && catScoresForRank.length) ? [...catScoresForRank].sort((a,b)=>b-a).indexOf(s) + 1 : null;
  const priceVal = priceKey ? priceKey[1] : null;
  // Gösterim için binlik ayraçlı fiyat ("34999" → "34.999"); sayı değilse ham değer.
  const priceTL = (priceNum && !isNaN(priceNum)) ? Math.round(priceNum).toLocaleString('tr-TR') : priceVal;

  // Satıştan kalkan ürün: fiyat yerine durum, yerine bakılabilecek güncel modeller.
  const discontinued = !p.upcoming && isDiscontinued(p);
  // 2 Ocak 2027: "Satışta değil (...)" işaretli ürün üretimden kalkmış sayılmaz. Ya Türkiye'de yeni ürün
  // satıcısı görünmüyordur ya da üretici burada hiç satmıyordur; metin yalnızca bunu söyler.
  const satisDurumu = String((p.specs && p.specs['Satış Durumu']) || '');
  const saticiYok = discontinued && /satıcısı görünmüyor/i.test(satisDurumu);
  const trdeSatilmiyor = discontinued && /türkiye'de satmıyor/i.test(satisDurumu);
  const satisAciklama = trdeSatilmiyor ? 'Türkiye\'de resmî olarak satılmıyor'
    : saticiYok ? 'için Türkiye\'de yeni ürün satıcısı görünmüyor' : 'üreticinin resmî Türkiye satış kanallarında artık yer almıyor';
  const brandWord = String(p.name).split(' ')[0].toLocaleLowerCase('tr-TR');
  const successors = discontinued ? catalog
    .filter(x => x.cat === p.cat && x.id !== p.id && !x.upcoming && !isDiscontinued(x) && productIndexable(x))
    // Önce aynı markanın satıştaki modelleri (çoğunlukla doğrudan halefi), sonra diğerleri; her grupta skor yakınlığı.
    // 8 Aralık 2026: satıştan kalkan ürünün skoru yok (fiyat yok), skor yakınlığı en düşük skorluları seçiyordu
    // (65 inç OLED'e 43 inç LED öneriliyordu). Önce aynı ekran teknolojisi (OLED/QLED/Mini LED) ve en yakın ekran boyutu.
    .map(x => {
      const tech = v => { v = String(v || '').toLowerCase(); return /oled/.test(v) ? 'oled' : /mini/.test(v) ? 'mini' : /qled|neo/.test(v) ? 'qled' : v ? 'led' : ''; };
      const inch = q => parseFloat(((q.specs || {})['Ekran (inç)']) || '') || null;
      const sp = p.specs || {}, sx = x.specs || {};
      const techDiff = tech(sp['Ekran Türü']) && tech(sp['Ekran Türü']) !== tech(sx['Ekran Türü']) ? 1 : 0;
      const sizeDiff = !inch(p) ? 0 : inch(x) ? Math.abs(inch(p) - inch(x)) : 99;
      return { x, techDiff, sizeDiff, same: String(x.name).split(' ')[0].toLocaleLowerCase('tr-TR') === brandWord ? 0 : 1,
        d: s != null ? Math.abs((scores[x.id]||0) - s) : 0 };
    })
    .sort((a,b) => a.techDiff - b.techDiff || a.sizeDiff - b.sizeDiff || a.same - b.same || (s != null ? a.d - b.d : String(b.x.added_at || b.x.addedAt || '').localeCompare(String(a.x.added_at || a.x.addedAt || ''))))
    .slice(0, 3).map(o => o.x) : [];
  // 8 Aralık 2026: üretici tarafından resmen tanıtılmış ama Türkiye'de henüz satışa çıkmamış ürün
  // "beklenen model" diye anlatılmasın (özellikler zaten resmî).
  const tldr = p.upcoming && isAnnounced(p)
    ? `${p.name} resmî olarak tanıtıldı; bu sayfadaki teknik özellikler üreticinin resmî verilerine dayanıyor. Türkiye satış tarihi ve TL fiyatı açıklandığında sayfa güncellenecek.`
    : p.upcoming
    ? `${p.name}, henüz resmi olarak piyasaya çıkmamış, beklenen bir model. Kesin fiyat ve özellikler resmi tanıtımla netleşecek.`
    : discontinued
    ? `${p.name} ${(saticiYok || trdeSatilmiyor) ? satisAciklama : 'satıştan kalktı; üreticinin resmî Türkiye satış kanallarında artık yer almıyor ve yerine yeni modeller geldi'}. Bu sayfada teknik özelliklerini${successors.length ? ` ve bugün yerine bakabileceğin ${successors.length} güncel modeli` : ''} bulabilirsin.`
    : `${p.name}${priceTL ? `, ${estPrice ? 'yaklaşık ' : ''}${priceTL} ₺ fiyatıyla` : ''} ${p.cat.toLowerCase()} kategorisinde${rank ? ` ${catScoresForRank.length} model arasında fiyat/performans skoruna göre ${rank}. sırada` : ' yer alıyor'}.`;

  // Sezonluk indirim içgörüsü (Faz 14): TR e-ticaretinde fiyatların
  // belirgin şekilde düştüğü, bilinen/tekrar eden dönemler. Şimdilik
  // editöryel/genel bir gözlem, ürüne özel gerçek fiyat geçmişi verisi
  // (price_history) yeterince biriktiğinde bu, "bu ürün geçen yıl 11.11'de
  // %X indirimdeydi" gibi ürüne özgü, veriye dayalı bir içgörüye
  // otomatikleştirilebilir. Uydurma bir yüzde/tarih İDDİA EDİLMİYOR.
  const seasonalNote = `Türkiye'de elektronik fiyatları genellikle üç dönemde belirgin şekilde geriler: 11 Kasım (11.11) kampanyaları, Kasım sonundaki Black Friday indirimleri ve yılbaşı/ocak ayı satışları. Acil bir ihtiyacınız yoksa bu dönemleri beklemek genellikle daha uygun bir fiyat sağlar.`;

  const geoFaq = p.upcoming ? [] : discontinued ? [
    { q: `${p.name} hâlâ satılıyor mu?`, a: trdeSatilmiyor ? `Üretici bu modeli Türkiye'de resmî olarak satmıyor. Karşınıza çıkan ilanlar ithal üründür, garantiyi kimin verdiğini satın almadan önce sorun.`
      : saticiYok ? `Fiyat karşılaştırma sitelerinde yeni ürün satıcısı göremedik. Bazı mağazalarda stok fazlası olarak kalmış olabilir, bulursanız fatura ve garantiyi kontrol edin.`
      : `Üreticinin resmî Türkiye satış kanallarında artık yer almıyor. Bazı mağazalarda stok fazlası olarak kalmış olabilir, ama genellikle ikinci el olarak karşınıza çıkar. Bu yüzden sayfada güncel fiyat gösterilmiyor.` },
    ...(successors.length ? [{ q: `${p.name} yerine ne alınır?`, a: `Bugün satışta olan benzer modeller: ${successors.map(x => x.name).join(', ')}. Bu modeller ${p.cat.toLowerCase()} kategorisinde fiyat/performans skoru ${p.name}'e en yakın olanlar.` }] : []),
    { q: `${p.name}'in fiyat/performans skoru nedir?`, a: s != null ? `${p.name}, ${s} fiyat/performans skoruna sahip.` : `${p.name} ${(saticiYok || trdeSatilmiyor) ? 'için güncel fiyat göstermiyoruz;' : 'satıştan kalktığı için güncel fiyatı yok;'} fiyat/performans skoru fiyat gerektirdiğinden hesaplanmıyor. Güncel alternatifler için sayfadaki Yerine bölümüne bakabilirsiniz.` },
  ] : [
    { q: `${p.name} fiyatı ne kadar?`, a: priceTL ? (estPrice ? `${p.name} için kayıtlı fiyat yaklaşık ${priceTL} ₺'dir; bu değer tahminidir ve mağazalara göre değişir. Güncel fiyat için satın alma linkine bakın.` : `${p.name}'in fiyatı ${priceTL} ₺.`) : `Güncel fiyat için sayfadaki satın alma linkine bakabilirsiniz.` },
    { q: `${p.name}'in fiyat/performans skoru nedir?`, a: s != null ? `${p.name}, ${s} fiyat/performans skoruna sahip${rank ? `, kategorisinde ${catScoresForRank.length} model arasında ${rank}. sırada` : ''}.` : `Bu ürün için henüz yeterli karşılaştırma verisi bulunmuyor.` },
    { q: `${p.name} en ucuza ne zaman alınır?`, a: seasonalNote },
  ];
  const geoFaqSchema = geoFaq.length ? { "@context":"https://schema.org", "@type":"FAQPage", "mainEntity": geoFaq.map(f => ({ "@type":"Question", "name":f.q, "acceptedAnswer": { "@type":"Answer", "text":f.a } })) } : null;

  // ---- "Kim İçin Uygun / Sonuç" bölümü ----
  // AI motorlarının doğrudan alıntılayabileceği net bir yargı cümlesi üretir.
  // İnceleme sayfalarındaki mantığın aynısı, ama ürün sayfasının kendisinde.
  let verdictBlock = '';
  if(!p.upcoming && typeof prosConsFor === 'function'){
    const catProducts = catalog.filter(x => x.cat === p.cat);
    const { pros, cons } = prosConsFor(p, catProducts);
    const tierWord = rank == null ? 'kategori ortalamasında'
      : (rank <= Math.ceil(catScoresForRank.length*0.33) ? 'kategorisinin ilk üçte birlik bölümünde'
      : rank <= Math.ceil(catScoresForRank.length*0.66) ? 'kategori ortalamasında' : 'kategori ortalamasının altında');
    const forWho = pros.length
      ? `Öne çıkan yönleri: ${pros.slice(0,2).join('; ')}. Bunlar önceliğinizse ${p.name} makul bir seçim.`
      : `${p.name}, kategori ortalamasına yakın özellikleriyle genel kullanım için uygun.`;
    const notForWho = cons.length
      ? `Zayıf kaldığı noktalar: ${cons.slice(0,2).join('; ')}. Bunlar sizin için kritikse alternatiflere de bakın.`
      : `Kategori ortalamasına göre belirgin bir zayıf noktası öne çıkmıyor.`;
    const verdict = `${p.name}, fiyat/performans skoruna göre ${tierWord} yer alıyor.`;

    verdictBlock = `
  <h2 id="kimicin" style="font-size:15px;margin:24px 0 10px;">Kim İçin Uygun?</h2>
  <div style="display:flex;gap:20px;flex-wrap:wrap;margin-bottom:14px;">
    <div style="flex:1;min-width:220px;">
      <div style="font-weight:600;font-size:13px;color:#1D9E75;margin-bottom:4px;">Uygun</div>
      <p style="font-size:13.5px;line-height:1.6;margin:0;">${esc(forWho)}</p>
    </div>
    <div style="flex:1;min-width:220px;">
      <div style="font-weight:600;font-size:13px;color:#C0392B;margin-bottom:4px;">Uygun Değil</div>
      <p style="font-size:13.5px;line-height:1.6;margin:0;">${esc(notForWho)}</p>
    </div>
  </div>
  <h2 style="font-size:15px;margin:20px 0 8px;">Sonuç</h2>
  <p style="font-size:13.5px;line-height:1.7;font-weight:500;">${esc(verdict)}${reviewedIds.has(p.id) ? ` Detaylı değerlendirme için <a href="../inceleme/${slug}-inceleme.html" style="color:var(--c1);">tam incelemeye</a> bakabilirsiniz.` : ''}</p>`;
  }

  const similarHTML = similar.length
    ? similar.map(x => `<a class="similar-card" href="${productSlug(x)}.html" data-id="${x.id}" title="${esc(x.name)} - Fiyat ve Özellikler"><div class="n">${x.name}</div><div class="s">Performans ${puan.detay(x).perf ?? 'yok'} · F/P ${scores[x.id] ?? 'yok'} · Veri %${puan.veri(x).data_completeness}</div><div class="v" style="font-size:12px;color:var(--ink-soft);"></div></a>`).join('')
    : '<p style="font-size:12.5px;color:var(--ink-soft);">Bu kategoride başka ürün yok.</p>';

  const titlePriceRaw = p.specs && p.specs['Fiyat (₺)'] ? Number(p.specs['Fiyat (₺)']) : null;
  const titlePrice = titlePriceRaw && !isNaN(titlePriceRaw) ? Math.round(titlePriceRaw).toLocaleString('tr-TR') + ' ₺' : null;
  const currentYear = new Date().getFullYear();
  // 7 Aralık 2026: başlıklar 82 → ~55-65 karakter (Google ~60'ta kesiyor; "(2026)" ve "Karşılaştırma" atıldı,
  // aranan sorgu "<ürün> fiyat" başta kalıyor). Satıştan kalkan ürün: başlıkta "Fiyat" vaadi yok.
  const urunEd = editorialForProductPage(p.id) || {}; // elle yazılmış başlık ve açıklama (lib/editorial/urun.json)
  const pageTitle = urunEd.seoTitle || (discontinued
    ? `${p.name} Özellikleri ve Yerine Alınacak Modeller`
    : titlePrice
    ? (p.cat === 'Kulaklık' ? `${p.name} Fiyatı ${titlePrice}, ANC ve Pil Özellikleri` : `${p.name} Fiyatı ${titlePrice} ve Özellikleri`)
    : `${p.name} Fiyatı ve Özellikleri`);
  const descPriceVal = priceVal ? Math.round(Number(priceVal)).toLocaleString('tr-TR') : null;
  const description = urunEd.seoDescription || (discontinued
    ? (() => { // 160 karakteri aşmayacak kadar halef adı; kelime ortasında kesilmez
        for(let n = successors.length; n >= 0; n--){
          const d = `${p.name} ${(saticiYok || trdeSatilmiyor) ? satisAciklama : 'satıştan kalktı'}. Teknik özellikleri${n ? ` ve yerine bakabileceğin güncel modeller: ${successors.slice(0, n).map(x => x.name).join(', ')}` : ' ve yerine bakabileceğin güncel modeller'}.`;
          if(d.length <= 160) return d;
        }
        return `${p.name} ${(saticiYok || trdeSatilmiyor) ? satisAciklama : 'satıştan kalktı'}. Teknik özellikleri ve yerine alınabilecek modeller.`;
      })()
    : (!p.upcoming && s != null && rank != null)
    ? `${p.name}${descPriceVal ? `, ${descPriceVal} ₺` : ''}, ${p.cat.toLowerCase()} kategorisinde ${catScoresForRank.length} model arasında ${rank}. sırada, skor ${s}/100. Özellikleri ve karşılaştırmayı incele.`.slice(0,160)
    : `${p.name} ${p.upcoming ? '— beklenen özellikler, ' : 'fiyatı, '}${p.blurb || ''}`.trim().slice(0,160));
  const color = colorFor(p.cat);

  // Marka çıkarımı, schema.org "brand" alanı için. Ürün adının ilk
  // kelimesi çoğunlukla marka adı (ör. "Samsung Galaxy..."); Apple'ın bazı
  // ürün ailelerinde (iPhone/MacBook/AirPods) istisna var, elle eşleniyor.
  const BRAND_EXCEPTIONS = { 'iphone':'Apple', 'macbook':'Apple', 'airpods':'Apple' };
  const firstWord = (p.name.split(' ')[0] || '').toLowerCase();
  const brandName = BRAND_EXCEPTIONS[firstWord] || p.name.split(' ')[0];

  const hasImage = !p.upcoming; // beklenen/piyasaya çıkmamış ürünler için görsel üretilmiyor

  // 6 Aralık 2026 (Faz 3): dateModified artık her build'de bugünün tarihi DEĞİL;
  // ürünün gerçek değişim zamanı (products.updated_at). Sahte tazelik sinyali
  // veriyordu ve her gün tüm ürün sayfalarının içeriğini değiştirip FTP'ye yeniden
  // yüklettiriyordu. Tarih yoksa alan hiç yazılmaz (undefined JSON'da düşer).
  const buildDate = (p.updatedAt && !isNaN(new Date(p.updatedAt))) ? new Date(p.updatedAt).toISOString().slice(0,10) : undefined;
  // 22 Aralık 2026: Product işaretlemesi YALNIZCA onaylanmış gerçek kullanıcı yorumu
  // olan üründe kullanılır (aggregateRating ile). Google, Product'ta offers / review /
  // aggregateRating'den birini zorunlu tutuyor:
  //   - offers: ürünü biz satmıyoruz, satıcı bilgisi uydurulmaz;
  //   - review: Fiyat/Performans puanı algoritmik, kimsenin verdiği bir puan değil;
  //   - aggregateRating: gerçek yorum yoksa yazılmaz.
  // Kalan bütün ürün sayfaları (yakında çıkacaklar dahil) ürün hakkında WebPage'dir.
  const ratingInfo = ratingsSummary[p.id];
  const gercekYorum = !p.upcoming && ratingInfo && ratingInfo.count > 0;
  const schemaImage = productPhotoFor(p) ? productPhotoFor(p).abs
    : (hasImage ? `https://teknoversus.com.tr/assets/products/${slug}.png` : undefined);
  const productSchema = gercekYorum ? {
    "dateModified": buildDate,
    "@context": "https://schema.org",
    "@type": "Product",
    "name": p.name,
    "category": p.cat,
    "description": p.blurb || '',
    "url": canonical,
    "brand": { "@type": "Brand", "name": brandName },
    "image": schemaImage,
    "aggregateRating": {
      "@type": "AggregateRating",
      "ratingValue": String(ratingInfo.average),
      "reviewCount": String(ratingInfo.count),
      "bestRating": "5",
      "worstRating": "1"
    }
  } : {
    "dateModified": buildDate,
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": p.upcoming ? `${p.name} - Beklenen Özellikler` : `${p.name} Özellikleri ve Fiyatı`,
    "description": p.blurb || '',
    "url": canonical,
    "about": {
      "@type": "Thing",
      "name": p.name,
      "description": p.upcoming ? `${brandName} markasının ${p.cat.toLowerCase()} kategorisinde beklenen modeli` : `${brandName} markasının ${p.cat.toLowerCase()} modeli`,
      "image": schemaImage
    }
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {"@type":"ListItem","position":1,"name":"Anasayfa","item":"https://teknoversus.com.tr/"},
      {"@type":"ListItem","position":2,"name":p.cat,"item":`https://teknoversus.com.tr/${catSlug}.html`},
      {"@type":"ListItem","position":3,"name":p.name,"item":canonical}
    ]
  };

  const html = `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(pageTitle)} | TeknoVersus</title>
<meta name="description" content="${esc(description)}" />
<meta name="robots" content="${productPageIndexable(p) ? 'index, follow' : 'noindex, follow'}" />
<link rel="canonical" href="${canonical}" />
<meta property="og:type" content="product" />
<meta property="og:url" content="${canonical}" />
<meta property="og:title" content="${esc(p.name)} - TeknoVersus" />${productPhotoFor(p) ? `
<meta property="og:image" content="${productPhotoFor(p).abs}" />` : ''}
<meta property="og:description" content="${esc(description)}" />
<meta property="og:locale" content="tr_TR" />
<meta name="twitter:card" content="summary" />
<link rel="stylesheet" href="../styles.css" />
<script type="application/ld+json">
${JSON.stringify(productSchema, null, 2)}
</script>
<script type="application/ld+json">
${JSON.stringify(breadcrumbSchema, null, 2)}
</script>
${geoFaqSchema ? `<script type="application/ld+json">\n${JSON.stringify(geoFaqSchema, null, 2)}\n</script>` : ''}
<link rel="icon" href="/favicon.ico" sizes="any" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
<link rel="manifest" href="/manifest.json" />
<meta name="theme-color" content="#2B6CB0" />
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
    <div class="brand"><a href="../index.html"><picture><source srcset="../assets/logo-header.webp" type="image/webp"/><img src="../assets/logo-header.png" class="brand-logo" alt="TeknoVersus logo" width="144" height="60" decoding="async"/></picture><span class="brand-text"><span class="tekno">TEKNO</span><span class="versus">VERSUS</span></span></a></div>
    <nav class="nav-links" id="navLinks">
      <a href="../index.html">Anasayfa</a>
      <a href="../haberler.html">Haberler</a>
      <a href="../yakinda-cikacak.html">Yakında Çıkacak</a>
      <a href="../karsilastirmalar.html" title="Tüm Karşılaştırmalar">Karşılaştırmalar</a>
      <a href="../index.html#kategoriler">Tüm Kategoriler</a>
    </nav>
    <button class="burger" id="burgerBtn">☰</button>
  </div>
</header>

<main class="detail-wrap">
  <div class="breadcrumb">
    <a href="../index.html">Anasayfa</a> / <a href="../${catSlug}.html">${p.cat}</a> / ${esc(p.name)}
  </div>
  <a class="back-link" href="../${catSlug}.html">← ${p.cat} kategorisine dön</a>

  <div class="detail-head">
    <div class="detail-icon" style="background:${color}22;color:${color};">
      <svg width="30" height="30" viewBox="0 0 24 24">${ICONS[p.cat]||''}</svg>
    </div>
    <div>
      <div class="detail-meta">${p.cat}${p.upcoming ? (isAnnounced(p) ? ' · Resmî duyuruldu, Türkiye satışı bekleniyor' : ' · Bekleniyor') : (releaseLabel(p.addedAt) ? ' · ' + releaseLabel(p.addedAt) : '')}<span id="viewCountLabel"></span></div>
      <h1 class="product-page-h1">${p.name}</h1>
      ${perfScores[p.id] != null && !p.upcoming ? `<span class="score-pill" id="perfPill" title="Yalnızca teknik özelliklerden, fiyattan bağımsız hesaplanır" style="background:${scoreColor(perfScores[p.id])}22;color:${scoreColor(perfScores[p.id])};margin-right:6px;">Teknik performans: ${perfScores[p.id]}/100</span>` : ''}${s!=null ? `<span class="score-pill" id="scorePill" title="Aynı fiyattaki ürünlere göre performansı (50 = fiyatına göre tipik)" style="background:${scoreColor(s)}22;color:${scoreColor(s)};">Fiyat/Performans: ${s}/100</span>` : '<span class="score-pill" id="scorePill" style="display:none;"></span>'}${!p.upcoming ? `<span class="score-pill" title="Kategorinin ${puan.veri(p).total_applicable_spec_count} temel özelliğinden ${puan.veri(p).known_spec_count} tanesi kayıtlı" style="background:#F5F5F4;color:var(--ink);margin-left:6px;">Veri yeterliliği: %${puan.veri(p).data_completeness}</span>
      <details class="puan-bilgi"><summary>Bu puanlar ne anlatıyor?</summary><p><strong>Teknik performans</strong> yalnızca özelliklerden hesaplanır, fiyata bakmaz. <strong>Fiyat/performans</strong> ürünü aynı fiyattaki modellerle kıyaslar, 50 tipik demektir. <strong>Veri yeterliliği</strong> temel özelliklerin kaçını bildiğimizi gösterir${puan.veri(p).eksik.length ? `; bu üründe eksik olanlar: ${esc(puan.veri(p).eksik.join(', '))}` : ''}. Hiçbiri kullanıcı puanı ya da laboratuvar ölçümü değildir. <a href="../puanlama-yontemi.html">Yöntemin tamamı</a></p></details>` : ''}
      ${(reviewedIds.has(p.id) || guidedIds.has(p.id)) ? `<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;">
        ${reviewedIds.has(p.id) ? `<a class="chip-filter" href="../inceleme/${slug}-inceleme.html" title="${esc(p.name)} Tam İncelemesi">Tam İnceleme</a>` : ''}
        ${guidedIds.has(p.id) ? `<a class="chip-filter" href="../rehber/${slug}-alinir-mi.html" title="${esc(p.name)} Alınır mı?">Alınır mı?</a><a class="chip-filter" href="../rehber/${slug}-fiyat-performans.html" title="${esc(p.name)} Fiyat/Performans Analizi">Fiyat/Performans</a>` : ''}
      </div>` : ''}
      ${(subcatMap[p.id] || []).length ? `<div style="margin-top:6px;display:flex;gap:8px;flex-wrap:wrap;">
        ${(subcatMap[p.id]||[]).map(sub => `<a class="chip-filter" href="../kategori/${subSlugify(sub)}.html" title="${esc(sub)} Kategorisi">${sub}</a>`).join('')}
      </div>` : ''}
    </div>
  </div>

  ${productPhotoFor(p) ? IMG_FALLBACK_SCRIPT : ''}
  <div class="hero-visual" style="background:linear-gradient(160deg,${color}14,${color}05);">
    ${productImageFor(p, p.cat, color, slug.replace(/[^a-z0-9]/g,''), { eager: true })}
  </div>
  <div style="font-size:12px;color:var(--ink-soft);margin:-10px 0 14px;text-align:center;">${productPhotoFor(p) ? `Görsel: ${esc(productPhotoFor(p).credit || 'üretici')}` : 'Orijinal illüstrasyon, gerçek ürün fotoğrafı değildir.'}</div>

  ${p.blurb ? `<p style="color:var(--ink-soft);font-size:14.5px;margin:14px 0;">${esc(p.blurb)}</p>` : ''}
${ads.adVitrin('urun-vitrin', p)}
  ${pageTools.jumpNav([['ozellikler','Teknik özellikler'], editorialForProductPage(p.id) ? ['degerlendirme','Değerlendirme'] : null, verdictBlock ? ['kimicin','Kim için uygun?'] : null, geoFaq.length ? ['sss','Sık sorulanlar'] : null, ['yorumlar','Kullanıcı yorumları']])}
  <div class="product-notice" style="background:#F0F7FF;border-color:#B8D4F0;margin:14px 0;">
    <strong>Kısa cevap:</strong> ${esc(tldr)}
  </div>

  ${discontinued ? `<div class="product-notice disc-notice" role="note"><strong>${trdeSatilmiyor ? 'Türkiye\'de satılmıyor' : saticiYok ? 'Satıcısı görünmüyor' : 'Satıştan kalktı'}:</strong> ${esc(p.name)} ${satisAciklama}, bu yüzden güncel fiyat gösterilmiyor. Teknik özellikleri aşağıda; ikinci el bir ürüne bakıyorsan karşılaştırma için kullanabilirsin.${successors.length ? ` Yeni bir cihaz arıyorsan <a href="#yerine">yerine bakabileceğin güncel modellere</a> göz at.` : ''}</div>` : ''}
  ${estPrice ? `<div class="product-notice" style="margin:0 0 10px;"><strong>Fiyat notu:</strong> Bu ürün için gösterilen fiyat yaklaşık/tahmini bir değerdir ve kaynak mağazada doğrulanmamıştır. Güncel ve kesin fiyat için satın alma linkindeki mağaza sayfasına bakın.</div>` : ''}
  <table class="detail-specs-table" id="ozellikler">${specRows}</table>

  <div style="display:flex;gap:10px;flex-wrap:wrap;margin:14px 0 4px;">
    <a class="btn btn-dark" style="display:inline-block;text-decoration:none;" href="${affiliateLink(p)}" target="_blank" rel="noopener sponsored">${affiliateLabel(p)}</a>
    <button class="btn btn-outline" id="favBtn">Favorilere Ekle</button>
  </div>
  ${ortaklikNotu()}

  ${editorialForProductPage(p.id) ? '<div id="degerlendirme"></div>' + renderProductPageEditorial(editorialForProductPage(p.id)) : ''}

  ${renderProductPosition({ p, catalog, productSlug })}

  <div id="prosConsBox"></div>

  ${(p.upcoming || discontinued) ? '' : `
  <div class="chart-wrap" style="display:none;">
    <canvas id="priceChart"></canvas>
    <div class="chart-note" id="chartNote">Gerçek fiyat geçmişi, TeknoVersus tarafından haftalık kaydedilen fiyat verisine dayanır.</div>
  </div>
  <div class="product-notice" style="margin-top:10px;"><strong>Sezonluk ipucu:</strong> ${esc(seasonalNote)}</div>`}

  ${successors.length ? `<h2 id="yerine" style="font-size:15px;margin:22px 0 10px;">Yerine bakabileceğin güncel modeller</h2>
  <div class="alt-list">
${successors.map(x => { const pr = specPriceOf(x); return `    <a class="alt-item" href="${productSlug(x)}.html"><span class="alt-name">${esc(x.name)}</span><span class="alt-meta">${pr ? Math.round(pr).toLocaleString('tr-TR') + ' ₺' : ''}${scores[x.id] != null ? ` · skor ${scores[x.id]}` : ''}</span></a>`; }).join('\n')}
  </div>
  <p style="font-size:12.5px;color:var(--ink-soft);margin:6px 0 0;">Aynı kategoride satışta olan ve fiyat/performans skoru ${esc(p.name)}'e en yakın modeller; aynı markanın modelleri öne alınır.</p>` : ''}
  ${verdictBlock}
  ${officialSiteFor(p.name) ? `<p style="font-size:12.5px;color:var(--ink-soft);margin:14px 0;">Teknik özellikler üreticinin resmi verilerine dayanır: <a href="${officialSiteFor(p.name)}" target="_blank" rel="noopener noreferrer nofollow">${esc(p.name.split(' ')[0])} resmi sitesi</a></p>` : ''}

  ${geoFaq.length ? `<h2 id="sss" style="font-size:15px;margin:20px 0 10px;">Sıkça Sorulan Sorular</h2>
${geoFaq.map(f => `  <div style="margin-bottom:14px;">
    <div style="font-weight:600;font-size:14px;margin-bottom:4px;">${esc(f.q)}</div>
    <div style="font-size:13.5px;color:var(--ink-soft);line-height:1.6;">${esc(f.a)}</div>
  </div>`).join('\n')}` : ''}

  <h2 style="font-size:15px;margin:20px 0 8px;">Bunlara da bak</h2>
  <div class="similar-row">${similarHTML}</div>

  <div id="yorumlar"></div><div id="ratingsBox"></div>

  <div id="recentlyViewedStrip"></div>

  ${kaynakBolumu([p], { baslik: false })}
  <p class="product-notice">
    Bu sayfadaki fiyat/performans skoru, kategori içindeki ürünlerin göreli karşılaştırmasıyla otomatik hesaplanır;
    bağımsız bir laboratuvar testi değildir. Fiyatlar canlı güncellenmez, son kontrol günü fiyatın altında yazar.
  </p>
</main>

<footer>
  <div class="wrap" style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-bottom:16px;">
    <a class="chip-filter" href="../telefon.html" title="Telefon Karşılaştırma ve Fiyatları">Telefon</a>
    <a class="chip-filter" href="../dizustu.html" title="Dizüstü Bilgisayar Karşılaştırma ve Fiyatları">Dizüstü</a>
    <a class="chip-filter" href="../kulaklik.html" title="Kulaklık Karşılaştırma ve Fiyatları">Kulaklık</a>
    <a class="chip-filter" href="../kamera.html" title="Kamera Karşılaştırma ve Fiyatları">Kamera</a>
    <a class="chip-filter" href="../akilli-saat.html" title="Akıllı Saat Karşılaştırma ve Fiyatları">Akıllı Saat</a>
    <a class="chip-filter" href="../tablet.html" title="Tablet Karşılaştırma ve Fiyatları">Tablet</a>
    <a class="chip-filter" href="../televizyon.html" title="Televizyon Karşılaştırma ve Fiyatları">Televizyon</a>
  </div>
  TeknoVersus, gerçek ürünlerle çalışan karşılaştırma kataloğu. Fiyatlar sıfır ürünün fiyat karşılaştırma
  sitelerinde bulduğumuz en düşük fiyatıdır, canlı güncellenmez; son kontrol günü fiyatın altında yazar. İkinci el ve yenilenmiş ilanlar alınmaz. Kontrol günü yazmayan fiyatlar henüz yenilenmemiş eski kayıtlardır, bir kısmı satıştan kalkmış modellerin tahmini fiyatıdır. Skorlar otomatik hesaplanır
  ve bağımsız bir benchmark değildir.
  <div style="margin-top:10px;"><a href="../hakkimizda.html" style="color:inherit;">Hakkımızda</a> · <a href="../iletisim.html" style="color:inherit;">İletişim</a> · <a href="../gizlilik-politikasi.html" style="color:inherit;">Gizlilik Politikası</a> · <a href="../kullanim-kosullari.html" style="color:inherit;">Kullanım Koşulları</a> · <a href="../cerez-politikasi.html" style="color:inherit;">Çerez Politikası</a></div>
</footer>

<script src="../shared.js"></script>
<script>const PRODUCT_ID = '${p.id}';</script>
<script src="../product.js"></script>
<script>document.getElementById('burgerBtn').addEventListener('click', ()=> document.getElementById('navLinks').classList.toggle('open'));</script>
</body>
</html>
`;

  fs.writeFileSync(path.join(outDir, `${slug}.html`), html);
});

console.log(`${products.length} ürün sayfası oluşturuldu -> urun/`);

// ---- "Yakında Çıkacak Ürünler" sayfası: lib/generate-upcoming.js (Aralık 2026 yenilemesi) ----
// Haber kapak görselleri generateNews'te üretildiği için sayfa build.js'te haberlerden sonra yazılır.
generateSite.writeUpcoming = () => generateUpcoming({ products, colorFor, productSlug, productImageFor, productIndexable, rootDir, news });

// sitemap.xml'i baştan, tüm URL'lerle yeniden üret
const today = new Date().toISOString().slice(0,10);
const staticPages = [
  { loc: '', priority: '1.0' },
  { loc: 'yakinda-cikacak.html', priority: '0.7' },
  { loc: 'karsilastirmalar.html', priority: '0.7' },
  { loc: 'telefon.html', priority: '0.8' },
  { loc: 'dizustu.html', priority: '0.8' },
  { loc: 'kulaklik.html', priority: '0.8' },
  { loc: 'kamera.html', priority: '0.8' },
  { loc: 'akilli-saat.html', priority: '0.8' },
  { loc: 'tablet.html', priority: '0.8' },
  { loc: 'televizyon.html', priority: '0.8' },
  { loc: 'hakkimizda.html', priority: '0.6' },
  { loc: 'iletisim.html', priority: '0.4' },
  { loc: 'puanlama-yontemi.html', priority: '0.5' },
  { loc: 'reklam-ver.html', priority: '0.3' },
  { loc: 'kullanim-kosullari.html', priority: '0.3' },
  { loc: 'cerez-politikasi.html', priority: '0.3' },
  { loc: 'gizlilik-politikasi.html', priority: '0.3' },
  // Not: haberler.html ve haberler/*.html buraya SABİT eklenmiyor artık —
  // artık Supabase'deki 'news' tablosundan (admin panelinden) besleniyor ve
  // generate-news.js tarafından build sırasında dinamik olarak sitemap'e ekleniyor.
];
// Yalnızca indekslenebilir ürün sayfaları sitemap'e girer: "yakında çıkacak"
// ürünler ile kalite eşiğinin altındaki (fiyatsız ya da çok az verili) sayfalar
// noindex olduğu için sitemap'te yer almamalı (bkz. lib/spec-utils.js).
const productUrls = products.filter(productPageIndexable).map(p => ({ loc: `urun/${productSlug(p)}.html`, priority: '0.6' }));
console.log(`Ürün sayfaları: ${productUrls.length} indekslenebilir, ${products.length - productUrls.length} noindex (yakında çıkacak / kalite eşiği altı).`);
const allUrls = [...staticPages, ...productUrls];
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${allUrls.map(u => `  <url>
    <loc>https://teknoversus.com.tr/${u.loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${u.loc.startsWith('urun/') ? 'monthly' : 'weekly'}</changefreq>
    <priority>${u.priority}</priority>
  </url>`).join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(rootDir, 'sitemap.xml'), sitemapXml);
console.log('sitemap.xml güncellendi, toplam URL:', allUrls.length);

}

module.exports = { generateSite, illustrationFor, productImageFor, setProductPhotos, productPhotoFor, IMG_FALLBACK_SCRIPT };
