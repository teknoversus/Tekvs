// ============================================================
// TeknoVersus — otomatik build script'i
// ------------------------------------------------------------
// Bu script Netlify (veya başka bir hosting'in build adımı) tarafından
// HER DEPLOY'DA çalıştırılır. Yaptığı iş:
//   1. Supabase'deki 'products' tablosundan GÜNCEL ürün listesini çeker
//   2. Her ürün için urun/*.html SEO sayfasını üretir/günceller
//   3. sitemap.xml'i güncel URL listesiyle yeniden yazar
// Admin panelinden yeni bir ürün eklendiğinde, Supabase Database Webhook
// bu build'i otomatik tetikler (kurulum adımları için AUTOMATION.md'e bakın).
// ============================================================
const vm = require('vm');
const fs = require('fs');
const path = require('path');
const { generateSite, illustrationFor, productImageFor, setProductPhotos, productPhotoFor } = require('./lib/generate-site');
const { buildProductPhotos } = require('./lib/product-photos');
const { generateComparisons } = require('./lib/generate-comparisons');
const { linkHeroComparisons } = require('./lib/link-hero-comparisons');
const { generateNews } = require('./lib/generate-news');
const { updateHomeBlocks } = require('./lib/home-blocks');
const { generateSubcategories, buildSubcatMap } = require('./lib/generate-subcategories');
const { generateBuyingGuides } = require('./lib/generate-buying-guides');
const { generateTopicalGuides } = require('./lib/generate-topical-guides');
const { generateReviews } = require('./lib/generate-reviews');
const { generateBrandPages } = require('./lib/generate-brand-pages');
const { generateBrandVsBrandPages } = require('./lib/generate-brand-vs-brand');
const { generateClusterArticles } = require('./lib/generate-cluster-articles');
const { refreshCategoryCards } = require('./lib/refresh-category-cards');
const { generatePopulerKarsilastirmalar } = require('./lib/generate-populer-karsilastirmalar');
const { generateTurkiyePopuler } = require('./lib/generate-turkiye-populer');
const { generateLandingPages } = require('./lib/generate-landing-pages');
const { generateFiyatPerformansIndeksi } = require('./lib/generate-fiyat-performans-indeksi');
const { generatePuanlama } = require('./lib/generate-puanlama');
const { applyTitleLimit } = require('./lib/baslik-kisalt');
const { applyOrphanLinks } = require('./lib/yetim-baglanti');
const { injectPwaTags } = require('./lib/pwa-inject');
const { planFromRegistry, writeRegistry } = require('./lib/pair-registry');
const { writeDeletedProductRedirects } = require('./lib/deleted-redirects');
const { writeDirIndexRedirects } = require('./lib/dir-redirects');
const { applyRedirectImprovements } = require('./lib/yonlendirme-iyilestir');
const { writeLegacyPageRedirects } = require('./lib/legacy-pages');
const { splitSitemap } = require('./lib/split-sitemap');
const { applySocialLinks, applyAdLink } = require('./lib/social-links');
const { applySiteQuality } = require('./lib/site-quality');
const { applyTrafficNoindex } = require('./lib/trafik-noindex');
const { stripAdsFromNoindexPages } = require('./lib/ads-noindex-strip');
const { applyContentLastmod } = require('./lib/sitemap-lastmod');
const { applySiteChrome } = require('./lib/site-chrome');
const { applySocialTags } = require('./lib/social-tags');
const { applyTableHeaders } = require('./lib/table-headers');
const { applyA11y } = require('./lib/a11y-pass');

// Faz 2/3 hedef ürün listeleri artık main() içinde, o an gelen canlı
// ürün verisine göre dinamik hesaplanıyor (bkz. aşağıda).

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://qsetmleywkhjcntajphx.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_KEY || 'sb_publishable_z74ZnvDgMWR7JzQDezgdqg_G_eh3e5B';

const rootDir = __dirname;

// shared.js'ten sadece SAF YARDIMCI FONKSİYONLARI çıkar (SEED'i DEĞİL —
// ürün verisi artık Supabase'den geliyor, bu sadece render mantığı için).
function loadHelpers(){
  const sharedSrc = fs.readFileSync(path.join(rootDir, 'shared.js'), 'utf8');
  const PALETTE_MAP = {'--c1':'#2B6CB0','--c2':'#B23A5C','--c3':'#B8790F','--c4':'#1F7A6C','--c5':'#6B4C9A','--c6':'#4A5568','--c7':'#9A4B2F'};
  const context = {
    console,
    document: { documentElement: {}, getElementById: () => null },
    getComputedStyle: () => ({ getPropertyValue: (v) => PALETTE_MAP[v] || '' }),
    window: {},
  };
  vm.createContext(context);
  vm.runInContext(sharedSrc, context);
  vm.runInContext(fs.readFileSync(path.join(rootDir, 'kategori-kart.js'), 'utf8'), context);
  return {
    CATS: vm.runInContext('CATS', context),
    ICONS: vm.runInContext('ICONS', context),
    colorFor: vm.runInContext('colorFor', context),
    fmtDate: vm.runInContext('fmtDate', context),
    computeScores: vm.runInContext('computeScores', context),
    scoreFeatures: vm.runInContext('SCORE_FEATURES', context),
    computePerfScores: vm.runInContext('computePerfScores', context),
    ...vm.runInContext('({ computeScoreDetails, puanSatirlari, veriYeterliligi, kazananOlabilir, fiyatBilgisi, fiyatDurumMetni, markaBilgisi, FIYAT_ESIK, TEMEL_ALANLAR, TV_MARKALAR })', context),
    productSlug: vm.runInContext('productSlug', context),
    kategoriKart: vm.runInContext('({ kart: kategoriKartHTML, butce: (cat, l) => kkButceHTML(cat, l, null), ozet: kkOzet, bantlar: kkBantlar })', context),
    // 23 Aralık 2026: megapiksel artı/eksi sayılmaz. Ortalamayı 108-200 MP'lik uygun fiyatlı telefonlar
    // yükselttiği için 50 MP'lik amiral gemilerine "kamera ortalamanın altında" yazılıyordu.
    prosConsFor: (() => {
      const asil = vm.runInContext('prosConsFor', context);
      return (p, liste) => asil({ ...p, specs: Object.fromEntries(Object.entries(p.specs || {}).filter(([k]) => !/kamera.*\(mp\)/i.test(k))) }, liste);
    })(),
    cardSpecEntries: vm.runInContext('cardSpecEntries', context),
    // Gösterim öncesi veri hijyeni (yer tutucular, iç notlar, bozuk hücreler,
    // şablon açıklamalar) — tarayıcıdaki ile AYNI fonksiyon (bkz. shared.js).
    prepareProducts: vm.runInContext('prepareProducts', context),
  };
}

function rowToProduct(row){
  return {
    id: row.id, name: row.name, cat: row.cat, blurb: row.blurb || '',
    addedAt: row.added_at, link: row.link || '', upcoming: !!row.upcoming,
    updatedAt: row.updated_at || null,
    specs: row.specs || {},
    // Kaynak ve son kontrol tarihi: prepareProducts bu iç alanları specs'ten ayıklamadan önce alınır.
    kontrol: { tarih: (row.specs || {})['Doğrulama Tarihi'] || '', kaynak: (row.specs || {})['Doğrulama Kaynağı'] || '',
      link: (row.specs || {})['Resmî Özellik Linki'] || '', alan: String((row.specs || {})['Doğrulanan Alanlar'] || '').split(/\s*;\s*/).filter(Boolean).length },
    // GSC hızlı-kazanç pilotu: bu iki alan Supabase'den select=* ile
    // geliyordu ama burada hiç çıkarılmadığı için generate-site.js'e
    // hiç ulaşmıyordu — title/description hep otomatik şablona düşüyordu.
    custom_title: row.custom_title || null,
    custom_description: row.custom_description || null,
  };
}

async function fetchProductsFromSupabase(){
  // PostgREST tek istekte en fazla 1000 satır döndürür. Tarayıcı tarafı
  // (shared.js loadSharedProducts) bunu 3 Ekim 2026'da sayfalayarak çözmüştü;
  // build tarafı tek istekle kalmıştı — katalog 1000'i geçtiği anda en eski
  // ürünlerin sayfaları sessizce üretilmeyecekti. Aynı sayfalama burada da var.
  const PAGE_SIZE = 1000;
  let rows = [];
  for(let offset = 0, guard = 0; guard < 50; guard++, offset += PAGE_SIZE){
    const res = await fetch(`${SUPABASE_URL}/rest/v1/products?deleted=eq.false&select=*&order=added_at.desc`, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, 'Range-Unit': 'items', Range: `${offset}-${offset + PAGE_SIZE - 1}` }
    });
    if(!res.ok){
      if(offset === 0){
        const text = await res.text().catch(() => '');
        throw new Error(`Supabase'den ürün çekilemedi (HTTP ${res.status}): ${text}`);
      }
      break; // sonraki sayfa yok (ör. 416) — elimizdeki satırlarla devam
    }
    const page = await res.json();
    rows = rows.concat(page);
    if(page.length < PAGE_SIZE) break;
  }
  return rows.map(rowToProduct);
}

// Admin'e erişilemediğinde elle verilen kapak görselleri (lib/haber-gorsel-ek.json).
// Supabase'deki image_url her zaman önceliklidir.
let HABER_GORSEL_EK = {};
try{ HABER_GORSEL_EK = JSON.parse(fs.readFileSync(path.join(__dirname, 'lib', 'haber-gorsel-ek.json'), 'utf8')); }catch(e){}
// tldr alanı düz metin ya da JSON dizisi ('["madde","madde"]') olabiliyor; dizi
// sayfada köşeli parantez ve tırnaklarla görünüyordu (22 Aralık 2026).
function kisaCevap(v){
  if(Array.isArray(v)) return v.map(x => String(x).trim()).filter(Boolean).join(' ');
  const s = String(v || '').trim();
  if(!s.startsWith('[')) return s;
  try{ const a = JSON.parse(s); return Array.isArray(a) ? kisaCevap(a) : s; }catch(e){ return s; }
}
function rowToNews(row){
  const ek = (!row.image_url && HABER_GORSEL_EK[row.id]) || null;
  if(ek) row = Object.assign({}, row, { image_url: ek.url, image_alt: ek.alt || '', image_credit: ek.credit || '' });
  return {
    id: row.id, title: row.title, cat: row.cat || 'Telefon',
    date: row.date, summary: row.summary || '',
    body: Array.isArray(row.body) ? row.body : [],
    relatedProductId: row.related_product_id || null,
    tldr: kisaCevap(row.tldr),
    table: Array.isArray(row.table_data) ? row.table_data : [],
    faq: Array.isArray(row.faq) ? row.faq : [],
    conclusion: row.conclusion || '',
    // Görsel + zaman alanları (migration_news_images.sql). Migration henüz
    // çalıştırılmadıysa undefined gelir; generate-news eski davranışa düşer.
    imageUrl: row.image_url || '',
    imageAlt: row.image_alt || '',
    imageCredit: row.image_credit || '',
    publishedAt: row.published_at || row.created_at || null,
    updatedAt: row.updated_at || null,
    // Doğruluk durumu + kaynaklar (migration_news_claim_sources.sql). Migration
    // çalıştırılmadıysa undefined gelir; haber sayfası rozetsiz/kaynaksız çıkar.
    claimStatus: row.claim_status || '',
    sources: Array.isArray(row.sources) ? row.sources : [],
  };
}

async function fetchNewsFromSupabase(){
  // Not: pending_review=eq.false burada iki kat güvenlik — RLS zaten anon
  // kullanıcıya onay bekleyen taslakları göstermiyor, ama açıkça filtrelemek
  // kodu okuyan biri için niyeti netleştiriyor.
  const res = await fetch(`${SUPABASE_URL}/rest/v1/news?deleted=eq.false&pending_review=eq.false&select=*&order=date.desc`, {
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` }
  });
  if(!res.ok){
    const text = await res.text().catch(() => '');
    console.warn(`UYARI: Supabase'den haber çekilemedi (HTTP ${res.status}): ${text} — haberler.html mevcut haliyle bırakılacak.`);
    return null; // 'news' tablosu henüz yoksa/erişilemezse build'i durdurma
  }
  const rows = await res.json();
  return rows.map(rowToNews);
}

// Fiyat grafiğinin verisi (27 Aralık 2026): ziyaretçi veritabanına bağlanmasın diye build sırasında
// tek dosyaya yazılır. Biçim shared.js loadRealPriceHistory'de anlatılıyor.
async function fiyatGecmisi(ids){
  const rows = [];
  for(let off = 0; off < 1e6; off += 1000){
    const res = await fetch(`${SUPABASE_URL}/rest/v1/price_history?select=product_id,price,recorded_at&order=recorded_at.asc,id.asc`, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, 'Range-Unit': 'items', Range: `${off}-${off + 999}` }
    });
    if(!res.ok) throw new Error('HTTP ' + res.status);
    const part = await res.json();
    rows.push(...part);
    if(part.length < 1000) break;
  }
  const g = [...new Set(rows.map(r => String(r.recorded_at).slice(0, 10)))].sort();
  const sira = Object.fromEntries(g.map((x, i) => [x, i]));
  const ham = {};
  rows.forEach(r => {
    const fiyat = Math.round(Number(r.price));
    if(!ids.has(r.product_id) || !(fiyat > 0)) return;
    (ham[r.product_id] = ham[r.product_id] || Array(g.length).fill(null))[sira[String(r.recorded_at).slice(0, 10)]] = fiyat;
  });
  const u = {};
  Object.keys(ham).sort().forEach(id => {
    if(ham[id].filter(v => v !== null).length < 2) return;
    let son = null;
    u[id] = ham[id].map(v => { if(v === null) return null; if(v === son) return 0; son = v; return v; });
  });
  return { g, u };
}

async function main(){
  console.log('→ Supabase\'den canlı ürün verisi çekiliyor...');
  const rawProducts = await fetchProductsFromSupabase();
  console.log(`→ ${rawProducts.length} ürün bulundu.`);

  if(!rawProducts.length){
    console.warn('UYARI: Supabase\'de hiç ürün bulunamadı — sitemap/urun sayfaları boş kalabilir. seed_products.sql çalıştırıldı mı?');
  }

  // 12 Aralık 2026 (egress): tarayıcıdaki loadSharedProducts() her kategori /
  // karşılaştırma sayfası açılışında ~0,9 MB'lık tüm kataloğu Supabase'ten
  // çekiyordu; 10 Aralık'ta tek günde ~6,9 GB egress yaptı ve ücretsiz kota
  // (5 GB) aşıldı. Katalog artık build sırasında statik dosyaya yazılıyor;
  // tarayıcı önce bunu okur (Supabase'e hiç gitmez), yalnızca dosya yoksa
  // eski yola düşer. Her DB yazısı zaten deploy tetiklediği için dosya güncel.
  try{
    fs.mkdirSync(path.join(rootDir, 'assets'), { recursive: true });
    fs.writeFileSync(path.join(rootDir, 'assets', 'urunler.json'), JSON.stringify(rawProducts.map(p => ({
      id: p.id, name: p.name, cat: p.cat, blurb: p.blurb, addedAt: p.addedAt,
      link: p.link, upcoming: p.upcoming, specs: p.specs
    }))));
  }catch(e){ console.warn('assets/urunler.json yazılamadı:', e.message); }

  const helpers = loadHelpers();
  // Tüm üreticiler ham veritabanı kaydını değil, gösterime hazırlanmış ürünü alır.
  const products = helpers.prepareProducts(rawProducts);
  require('./lib/puan').kur(helpers, products);
  // Rehber/inceleme sayfaları artık TÜM (upcoming olmayan) kataloğu kapsıyor —
  // yeni ürün eklendiğinde otomatik dahil olur, elle liste güncellemeye gerek yok.
  const FAZ2_TARGET_IDS = products.filter(p => !p.upcoming).map(p => p.id);
  const FAZ3_TARGET_IDS = FAZ2_TARGET_IDS;
  const subcatMap = buildSubcatMap(products);
  setProductPhotos(await buildProductPhotos({ products, rootDir }));
  // Kategori kartı görselleri ürüne ve tarayıcının okuduğu kataloğa eklenir.
  try{
    const kg = require('./lib/kart-gorsel').kartGorselleri({ products, illustrationFor, productPhotoFor, colorFor: helpers.colorFor, rootDir });
    products.forEach(p => { if(kg[p.id]) p.gorsel = kg[p.id]; });
    const yol = path.join(rootDir, 'assets', 'urunler.json');
    fs.writeFileSync(yol, JSON.stringify(JSON.parse(fs.readFileSync(yol, 'utf8')).map(p => kg[p.id] ? { ...p, gorsel: kg[p.id] } : p)));
  }catch(e){ console.warn('Kategori kartı görselleri hazırlanamadı:', e.message); }
  // 30 Aralık 2026: kategori sayfası yalnızca kendi ürünlerini indirir (önceden 2 MB'lık tüm katalog).
  try{ require('./lib/kategori-katalog').kategoriKatalogYaz(rootDir); }
  catch(e){ console.warn('Kategori katalogları yazılamadı:', e.message); }
  // Haberler, Yakında Çıkacak sayfasındaki "ilgili haberler" bağlantıları için
  // ürün sayfalarından ÖNCE çekilir (sayfaların kendisi yine aşağıda üretilir).
  console.log('→ Supabase\'den haber verisi çekiliyor...');
  const news = await fetchNewsFromSupabase();
  try{
    const f = await fiyatGecmisi(new Set(products.map(p => p.id)));
    fs.writeFileSync(path.join(rootDir, 'assets', 'fiyat-gecmisi.json'), JSON.stringify(f));
    console.log(`→ Fiyat geçmişi: ${Object.keys(f.u).length} ürün, ${f.g.length} tarih`);
  }catch(e){ console.warn('UYARI: fiyat geçmişi yazılamadı:', e.message); }
  // sayac.php yalnızca bu listedeki kimlikleri sayar (uydurma kimlikle dosya şişirilemesin).
  fs.writeFileSync(path.join(rootDir, 'assets', 'sayac-kimlikler.json'), JSON.stringify({
    urun: products.map(p => p.id).sort(), haber: (news || []).map(n => n.id).sort() }));
  generateSite({ products, ...helpers, rootDir,
    reviewedIds: new Set(FAZ3_TARGET_IDS), guidedIds: new Set(FAZ2_TARGET_IDS), subcatMap, news: news || [] });
  // Not: helpers içinde prosConsFor zaten var (loadHelpers'ta çıkarılıyor),
  // spread ile generateSite'a otomatik geçiyor.

  const categories = [...new Set(products.filter(p => !p.upcoming).map(p => p.cat))];
  // Daha önce yayınlanmış karşılaştırmalar korunur / yönlendirilir (lib/pair-registry.js).
  console.log('→ Görüntülenme sayıları:', await require('./lib/populer-ciftler').sayacYukle(rootDir));
  const pairPlan = planFromRegistry({ rootDir, catalog: products.filter(p => !p.upcoming),
    productUrl: p => `/urun/${helpers.productSlug(p)}.html` });
  let lastGeneratedPairs = [];
  generateComparisons({
    products, colorFor: helpers.colorFor, computeScores: helpers.computeScores, computePerfScores: helpers.computePerfScores,
    categories, neighborCount: 2, rootDir, illustrationFor, productImageFor, productPhotoFor, prosConsFor: helpers.prosConsFor,
    stickyPairs: pairPlan.sticky, registryRedirects: pairPlan.redirects,
    onGenerated: gp => { lastGeneratedPairs = gp; },
  });
  writeRegistry({ rootDir, resolved: pairPlan.resolved, generatedPairs: lastGeneratedPairs });
  linkHeroComparisons({ rootDir });

  if(news !== null){
    console.log(`→ ${news.length} haber bulundu.`);
    await generateNews({ news, products, productSlug: helpers.productSlug, rootDir });
  }
  generateSite.writeUpcoming(); // haber görselleri hazır olduktan sonra
  const homeNews = news || [];

  console.log('→ Alt kategori sayfaları üretiliyor...');
  generateSubcategories({ products, productSlug: helpers.productSlug, computeScores: helpers.computeScores, rootDir });

  generatePopulerKarsilastirmalar({ products, computeScores: helpers.computeScores, rootDir, productPhotoFor });
  generateTurkiyePopuler({ products, computeScores: helpers.computeScores, productSlug: helpers.productSlug, rootDir, productPhotoFor });

  refreshCategoryCards({ products, colorFor: helpers.colorFor, fmtDate: helpers.fmtDate, computeScores: helpers.computeScores, ICONS: helpers.ICONS, rootDir, cardSpecEntries: helpers.cardSpecEntries, kategoriKart: helpers.kategoriKart });

  console.log('→ "Alınır mı" / "Fiyat-performans" rehber sayfaları üretiliyor...');
  generateBuyingGuides({ products, prosConsFor: helpers.prosConsFor, computeScores: helpers.computeScores, targetIds: FAZ2_TARGET_IDS, rootDir });

  console.log('→ Konu kümesi (topical authority) rehberleri üretiliyor...');
  require('./lib/guide-render').setCatalog(products, helpers.productSlug);
  generateTopicalGuides({ rootDir, products, computeScores: helpers.computeScores, productSlug: helpers.productSlug });

  console.log('→ Konu kümesi destek makaleleri üretiliyor...');
  generateClusterArticles({ rootDir });
  require('./lib/generate-guide-hub').generateGuideHub({ rootDir }); // /rehberler.html: tüm rehberlerin merkezi


  console.log('→ İnceleme sayfaları üretiliyor...');
  generateReviews({ products, prosConsFor: helpers.prosConsFor, computeScores: helpers.computeScores, targetIds: FAZ3_TARGET_IDS, rootDir, productImageFor, productPhotoFor });

  console.log('→ Marka sayfaları üretiliyor...');
  generateBrandPages({ products, computeScores: helpers.computeScores, rootDir });

  console.log('→ Marka vs marka sayfaları üretiliyor...');
  generateBrandVsBrandPages({ products, computeScores: helpers.computeScores, rootDir });

  generateLandingPages({ products, computeScores: helpers.computeScores, rootDir });

  console.log('→ Fiyat/Performans İndeksi (linkable asset) üretiliyor...');
  generatePuanlama({ products, computeScores: helpers.computeScores, computePerfScores: helpers.computePerfScores, scoreFeatures: helpers.scoreFeatures, productSlug: helpers.productSlug, rootDir });
  generateFiyatPerformansIndeksi({ products, computeScores: helpers.computeScores, productSlug: helpers.productSlug, rootDir });

  // Anasayfa blokları en sonda: inceleme, liste ve rehber sayfaları artık üretilmiş olduğu için
  // bağlantılar yalnızca gerçekten var olan sayfalara verilir.
  updateHomeBlocks({ rootDir, news: homeNews, products, computeScores: helpers.computeScores, computePerfScores: helpers.computePerfScores,
    productSlug: helpers.productSlug, colorFor: helpers.colorFor, productImageFor });

  // ---- sitemap.xml'i WAF limiti altında kalacak parçalara böl ----
  // TÜM generate-*.js modülleri sitemap.xml'i tamamladıktan sonra, en son adım
  // olarak çalışmalı (bkz. lib/split-sitemap.js'teki kök neden açıklaması).
  // ---- PWA: manifest + pwa.js etiketlerini TÜM sayfalara ekle (en son, tüm HTML üretildikten sonra) ----
  // ---- Silinen çift kayıt ürünlerin eski sayfaları -> 301 (lib/silinen-urunler.json) ----
  writeDeletedProductRedirects({ rootDir, products });
  writeLegacyPageRedirects({ rootDir, products });
  writeDirIndexRedirects({ rootDir });

  applySiteChrome({ rootDir });
  applySocialTags({ rootDir });
  applyTableHeaders({ rootDir });
  applyA11y({ rootDir });
  injectPwaTags({ rootDir });

  // ---- Trafik almayan otomatik sayfalar: noindex + sitemap dışı (lib/trafik-noindex.js) ----
  applyTrafficNoindex({ rootDir, products, productSlug: helpers.productSlug });

  // ---- Sayfalama + tekrar haber noindex, kırık liste linkleri (lib/site-quality.js) ----
  applySiteQuality({ rootDir, news: news || [] });

  // ---- Araştırmalar + yazar profili (iletisim.html şablonu; noindex kararlarından sonra, yalnız açık yazılar listelensin) ----
  require('./lib/generate-arastirma').generateArastirma({ rootDir, news: news || [] });

  // ---- Link almayan indeksli sayfalar + index.html linkleri (lib/yetim-baglanti.js; tüm noindex kararlarından sonra) ----
  applyOrphanLinks({ rootDir, products, productSlug: helpers.productSlug });

  // ---- Yönlendirmeler açık sayfalara; açık incelemesi olan "alınır mı" -> inceleme (hiçbir noindex sayfa açılmaz) ----
  applyRedirectImprovements({ rootDir, products, productSlug: helpers.productSlug });

  // ---- 65 karakteri aşan başlıklar (lib/baslik-kisalt.js) ----
  applyTitleLimit({ rootDir });

  // ---- Sitemap lastmod: build tarihi yerine gerçek içerik değişikliği (lib/sitemap-lastmod.js) ----
  await applyContentLastmod({ rootDir });

  applySocialLinks({ rootDir });
  applyAdLink({ rootDir });

  // ---- noindex sayfalardan AdSense script'i çıkar (lib/ads-noindex-strip.js; en son, tüm noindex kararlarından sonra) ----
  stripAdsFromNoindexPages({ rootDir });

  // ---- Google Analytics yalnızca istatistik onayından sonra yüklenir (lib/olcum-onay.js + consent.js) ----
  require('./lib/olcum-onay').applyOlcumOnay({ rootDir });

  console.log('→ sitemap.xml parçalara bölünüyor (hosting WAF limiti için)...');
  splitSitemap({ rootDir });

  // ---- IndexNow bildirimi ----
  // 22 Aralık 2026: Bildirim artık burada DEĞİL, FTP yüklemesi bittikten sonra
  // (deploy.yml → scripts/indexnow-ping.js). Yalnızca eklenen, değişen ve
  // silinen adresler gider; listeyi lib/sitemap-lastmod.js çıkarır.

  console.log('✓ Build tamamlandı.');
}

main().catch(err => {
  console.error('BUILD HATASI:', err.message);
  process.exit(1); // Netlify build'i başarısız işaretlesin, yarım/hatalı bir site yayınlanmasın
});
