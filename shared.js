// ============================================================
// TeknoVersus — ortak veri ve yardımcı fonksiyonlar
// Bu dosya hem index.html hem de admin.html tarafından <script src="shared.js">
// ile paylaşılır. Ürün verisi, depolama yardımcıları, skor hesaplama ve
// basit yardımcı fonksiyonlar burada tanımlanır.
//
// 3 Ekim 2026 kök neden notu: canlıdaki shared.js, 28 Eylül'deki deploy'dan
// (commit 8151290) sonra FTP yüklemesi sırasında YARIM kalmış (41198 byte
// yerine 31784 byte) ve bu dosya o tarihten beri git'te değişmediği için
// FTP-Deploy-Action'ın fark tabanlı senkronu onu BİR DAHA ASLA yeniden
// yüklememiş — yani "ara sıra WAF kesiyor" sorunuymuş gibi görünen durumun
// gerçek sebebi, cardHTML/brandFor gibi dosya sonuna yakın tüm tanımların
// ayLARCA canlıda tamamen eksik olmasıydı. Bu satır dosya içeriğini
// değiştirerek bir sonraki deploy'un bu dosyayı eksiksiz yeniden
// yüklemesini zorluyor; deploy.yml'e eklenen boyut kontrolü de bunun bir
// daha fark edilmeden tekrarlanmasını önlüyor.
// ============================================================

const CATS = ['Telefon','Dizüstü','Kulaklık','Kamera','Akıllı Saat','Tablet','Televizyon'];
// Haberler SADECE bu listeyi kullanır — "Teknoloji" bir ÜRÜN kategorisi değil
// (kendi kataloğu/kategori sayfası/karşılaştırması yok), sadece genel teknoloji
// haberlerini (örn. NVIDIA'nın yapay zeka platformu) sınıflandırmak için var.
// Bu yüzden CATS'e EKLENMEDİ — eklenirse ürün ekleme formunda da (fCat) seçenek
// olarak çıkardı, anasayfa/katalog kategori filtrelerine de sızardı.
const NEWS_CATS = [...CATS, 'Teknoloji'];

const ICONS = {
  'Telefon':'<rect x="7" y="2" width="10" height="20" rx="2" stroke="currentColor" stroke-width="1.6" fill="none"/><circle cx="12" cy="18.3" r="0.8" fill="currentColor"/>',
  'Dizüstü':'<rect x="3" y="4" width="18" height="12" rx="1.2" stroke="currentColor" stroke-width="1.6" fill="none"/><path d="M1 19h22l-2 2H3z" stroke="currentColor" stroke-width="1.4" fill="none"/>',
  'Kulaklık':'<path d="M4 13v-1a8 8 0 0116 0v1" stroke="currentColor" stroke-width="1.6" fill="none"/><rect x="2.5" y="13" width="4.5" height="7" rx="1.4" stroke="currentColor" stroke-width="1.6" fill="none"/><rect x="17" y="13" width="4.5" height="7" rx="1.4" stroke="currentColor" stroke-width="1.6" fill="none"/>',
  'Kamera':'<rect x="2" y="7" width="20" height="13" rx="2" stroke="currentColor" stroke-width="1.6" fill="none"/><circle cx="12" cy="13.5" r="4" stroke="currentColor" stroke-width="1.6" fill="none"/><path d="M8 7l1.5-3h5L16 7" stroke="currentColor" stroke-width="1.6" fill="none"/>',
  'Akıllı Saat':'<rect x="7" y="6" width="10" height="12" rx="3" stroke="currentColor" stroke-width="1.6" fill="none"/><path d="M9 3h6M9 21h6" stroke="currentColor" stroke-width="1.6"/>',
  'Tablet':'<rect x="5" y="2" width="14" height="20" rx="2" stroke="currentColor" stroke-width="1.6" fill="none"/><circle cx="12" cy="19" r="0.8" fill="currentColor"/>',
  'Televizyon':'<rect x="2" y="4" width="20" height="13" rx="1.5" stroke="currentColor" stroke-width="1.6" fill="none"/><path d="M8 21h8M12 17v4" stroke="currentColor" stroke-width="1.6"/>'
};

function logoSVG(){
  return `<svg width="26" height="26" viewBox="0 0 30 30" fill="none">
    <line x1="15" y1="3" x2="15" y2="24" stroke="#1c1917" stroke-width="2"/>
    <line x1="4" y1="8" x2="26" y2="8" stroke="#1c1917" stroke-width="2"/>
    <path d="M4 8 L1 15 A4 4 0 0 0 9 15 Z" stroke="#1F7A6C" stroke-width="1.6" fill="none"/>
    <path d="M26 8 L23 15 A4 4 0 0 0 31 15 Z" stroke="#B23A5C" stroke-width="1.6" fill="none"/>
    <rect x="10" y="24" width="10" height="2.4" rx="1" fill="#1c1917"/>
  </svg>`;
}

// Gerçek ürünler. 2025-2026 modelleri: güncel çıkış tarihi ve Türkiye'deki en düşük piyasa fiyatı (₺).
// 2020-2024 modelleri: bilinen resmi çıkış tarihi; fiyat, bilinen orijinal ABD lansman fiyatının
// (bu modeller artık üretimde/satışta olmadığı için) GÜNCEL DÖVİZ KURUYLA TL'ye çevrilmiş temsili
// değeridir — gerçek bir ikinci el/güncel piyasa fiyatı değildir, ilgili sayfalarda bu belirtilir.
// "upcoming: true" olan ürünler henüz piyasaya çıkmamış, beklenen/duyurulmamış modellerdir; bunlar
// ana katalogda değil "Beklenenler" sekmesinde gösterilir ve skor hesaplamasına dahil edilmez.
// SEED ve NEWS_SEED artık seed-data.js'de — gerekince dinamik yüklenir (bkz. loadSeedDataIfNeeded()).

// ============================================================
// Haberler (haber/blog) örnek verisi — admin panelinden veya
// Supabase'den veri gelmezse bu liste kullanılır. Yapı products'a
// benzer: id aynı zamanda URL slug'ıdır, body paragraf dizisidir.
// ============================================================


// ============================================================
// Supabase yapılandırması
// ------------------------------------------------------------
// Ürünler, görüntülenmeler ve yorumlar artık Supabase'deki gerçek
// paylaşılan veritabanında tutulur — tüm ziyaretçiler için anlık senkron.
// Favoriler ve "son gezdiklerin" ise kişisel kalmaya devam eder (localStorage).
// ============================================================

const SUPABASE_URL = 'https://qsetmleywkhjcntajphx.supabase.co';
const SUPABASE_KEY = 'sb_publishable_z74ZnvDgMWR7JzQDezgdqg_G_eh3e5B';

// Admin oturumu varsa (giriş yapılmışsa) onun access_token'ı ile,
// yoksa herkese açık anahtar ile istek atar.
function getAdminAccessToken(){
  try{
    const raw = localStorage.getItem('tv_admin_session');
    if(!raw) return null;
    const s = JSON.parse(raw);
    if(!s.access_token || !s.expires_at || Date.now() > s.expires_at) return null;
    return s.access_token;
  }catch(e){ return null; }
}

function sbHeaders(extra){
  return Object.assign({
    'apikey': SUPABASE_KEY,
    'Authorization': 'Bearer ' + (getAdminAccessToken() || SUPABASE_KEY),
    'Content-Type': 'application/json'
  }, extra || {});
}

async function sbFetch(path, options){
  try{
    const res = await fetch(SUPABASE_URL + path, Object.assign({}, options, { headers: sbHeaders(options && options.headers) }));
    const text = await res.text();
    const data = text ? JSON.parse(text) : null;
    if(!res.ok) console.warn('Supabase isteği başarısız:', res.status, data);
    return { ok: res.ok, status: res.status, data };
  }catch(e){
    console.warn('Supabase isteğinde ağ hatası (internet yok ya da CORS):', e);
    return { ok: false, status: 0, data: null };
  }
}

function rowToProduct(row){
  return {
    id: row.id, name: row.name, cat: row.cat, blurb: row.blurb || '',
    addedAt: row.added_at, link: row.link || '', upcoming: !!row.upcoming,
    specs: row.specs || {}
  };
}

function productToRow(p){
  return {
    id: p.id, name: p.name, cat: p.cat, blurb: p.blurb || '',
    added_at: p.addedAt || null, link: p.link || '', upcoming: !!p.upcoming,
    specs: p.specs || {}, deleted: false
  };
}

// ---- Ürünler ----
// seed-data.js (SEED + NEWS_SEED, ~130KB) normalde HİÇ yüklenmez — sadece
// Supabase'e ulaşılamadığı nadir durumda dinamik olarak eklenir. Bu, her
// sayfada gereksiz yere büyük bir dosya indirilmesini önlüyor.
let _seedDataPromise = null;
function loadSeedDataScript(){
  if(typeof SEED !== 'undefined') return Promise.resolve(); // zaten yüklü
  if(_seedDataPromise) return _seedDataPromise; // eşzamanlı çağrılar tek indirme paylaşsın
  _seedDataPromise = new Promise((resolve, reject) => {
    const sharedTag = [...document.getElementsByTagName('script')].find(s => s.src && s.src.includes('shared.js'));
    const prefix = sharedTag ? sharedTag.src.replace(/shared\.js.*$/, '') : '';
    const script = document.createElement('script');
    script.src = prefix + 'seed-data.js';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('seed-data.js yüklenemedi'));
    document.head.appendChild(script);
  });
  return _seedDataPromise;
}

const TV_IS_ADMIN_PAGE = typeof location !== 'undefined' && /admin/i.test(location.pathname || '');

async function loadSharedProducts(){
  // 3 Ekim 2026 kök neden notu: PostgREST (Supabase'in REST katmanı)
  // varsayılan olarak TEK istekte en fazla 1000 satır döndürür (db
  // max_rows ayarı) — Range header'ı olmadan yapılan bu sorgu, katalog
  // 1000 ürünü geçtiği anda en ESKİ eklenen ürünleri (added_at.desc
  // sıralamasında 1000. satırdan sonra kalanları) SESSİZCE kesiyordu.
  // "Kamera bölümündeki tüm ürünler kayboldu" şikayetinin asıl sebebi
  // buydu: kataloğa yeni bir telefon eklenip toplam ürün sayısı 1000'i
  // geçtiğinde, kataloğun en eski eklenen kategorisi olan Kamera'nın
  // TAMAMI bu sınırın dışında kaldı. CSV import'un ya da bir render
  // hatasının hiçbir ilgisi yoktu; veri Supabase'de hep sağlamdı. Artık
  // Range header'ıyla sayfalayarak TÜM ürünleri (kaç tane olursa olsun)
  // çekiyoruz.
  // 12 Aralık 2026 (Supabase egress): tarayıcıda (admin hariç) önce build'in
  // yazdığı statik katalog okunur; Supabase'e hiç gidilmez. Dosya yoksa ya da
  // bozuksa aşağıdaki canlı sorguya düşer.
  if(!TV_IS_ADMIN_PAGE && typeof location !== 'undefined' && /^https?:/.test(location.protocol || '') && typeof fetch === 'function'){
    try{
      const sr = await fetch('/assets/urunler.json');
      if(sr.ok){
        const sl = await sr.json();
        if(Array.isArray(sl) && sl.length) return prepareProducts(sl);
      }
    }catch(e){ /* statik dosya yok — canlı sorguya düş */ }
  }
  const PAGE_SIZE = 1000;
  let all = [];
  let offset = 0;
  for(let guard = 0; guard < 50; guard++){ // 50 sayfa (50.000 ürün) güvenlik sınırı
    const r = await sbFetch('/rest/v1/products?deleted=eq.false&select=*&order=added_at.desc', {
      headers: { 'Range-Unit': 'items', 'Range': `${offset}-${offset + PAGE_SIZE - 1}` }
    });
    if(!r.ok || !r.data){
      break; // bu sayfa başarısız oldu — elimizdeki önceki sayfalarla devam
    }
    all = all.concat(r.data);
    if(r.data.length < PAGE_SIZE) break; // son sayfaya ulaşıldı
    offset += PAGE_SIZE;
  }
  if(!all.length){
    await loadSeedDataScript(); // veritabanı boşsa/erişilemezse örnek katalog
    return TV_IS_ADMIN_PAGE ? [...SEED] : prepareProducts(SEED);
  }
  // Admin paneli HAM veriyi görür (düzenleyip geri kaydettiği için); diğer
  // tüm sayfalar gösterime hazırlanmış (yer tutucusuz, iç notsuz) veriyi alır.
  const list = all.map(rowToProduct);
  return TV_IS_ADMIN_PAGE ? list : prepareProducts(list);
}

async function saveProductShared(product){
  const r = await sbFetch('/rest/v1/products', {
    method: 'POST',
    headers: { 'Prefer': 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify(productToRow(product))
  });
  return r.ok;
}

async function deleteProductShared(id){
  const r = await sbFetch('/rest/v1/products?id=eq.'+encodeURIComponent(id), {
    method: 'PATCH',
    headers: { 'Prefer': 'return=minimal' },
    body: JSON.stringify({ deleted: true })
  });
  return r.ok;
}

// ---- Haberler ----
function rowToNews(row){
  return {
    id: row.id, title: row.title, cat: row.cat || 'Telefon',
    date: row.date, summary: row.summary || '',
    body: Array.isArray(row.body) ? row.body : [],
    relatedProductId: row.related_product_id || null,
    pendingReview: !!row.pending_review,
    // GEO alanları (Kısa Cevap/Tablo/SSS/Özet) — admin formu bunları
    // göstermiyor ama var olan bir haberi düzenleyip kaydederken bu
    // alanların YANLIŞLIKLA silinmemesi için yükleyip geri gönderiyoruz.
    tldr: row.tldr || '',
    table: Array.isArray(row.table_data) ? row.table_data : [],
    faq: Array.isArray(row.faq) ? row.faq : [],
    conclusion: row.conclusion || ''
  };
}

function newsToRow(n){
  const row = {
    id: n.id, title: n.title, cat: n.cat || 'Telefon',
    date: n.date || null, summary: n.summary || '',
    body: n.body || [], related_product_id: n.relatedProductId || null,
    pending_review: !!n.pendingReview,
    deleted: false
  };
  // Sadece obje üzerinde GERÇEKTEN varsa gönder — yoksa (örn. admin
  // formundan yeni eklenen bir haberde) alanı hiç göndermeyip Supabase'in
  // mevcut değeri korumasını/varsayılanı kullanmasını sağlıyoruz.
  if(n.tldr !== undefined) row.tldr = n.tldr;
  if(n.table !== undefined) row.table_data = n.table;
  if(n.faq !== undefined) row.faq = n.faq;
  if(n.conclusion !== undefined) row.conclusion = n.conclusion;
  return row;
}

async function loadSharedNews(){
  const r = await sbFetch('/rest/v1/news?deleted=eq.false&pending_review=eq.false&select=*&order=date.desc');
  if(!r.ok || !r.data){
    await loadSeedDataScript(); // veritabanı boşsa/erişilemezse örnek haberler
    return [...NEWS_SEED];
  }
  return r.data.map(rowToNews);
}

// Admin panelindeki onay kuyruğu — sadece giriş yapmış kullanıcı görebilir (RLS).
async function loadPendingNews(){
  const r = await sbFetch('/rest/v1/news?deleted=eq.false&pending_review=eq.true&select=*&order=created_at.desc');
  if(!r.ok || !r.data) return [];
  return r.data.map(rowToNews);
}

async function saveNewsShared(newsItem){
  const r = await sbFetch('/rest/v1/news', {
    method: 'POST',
    headers: { 'Prefer': 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify(newsToRow(newsItem))
  });
  return r.ok;
}

// Onay kuyruğundaki bir taslağı yayına al (pending_review'ı false yapar,
// bu da webhook'u tetikleyip otomatik build+deploy başlatır).
async function approveNewsShared(id){
  const r = await sbFetch('/rest/v1/news?id=eq.'+encodeURIComponent(id), {
    method: 'PATCH',
    headers: { 'Prefer': 'return=minimal' },
    body: JSON.stringify({ pending_review: false })
  });
  return r.ok;
}

// Onay kuyruğundaki bir taslağı reddet — asla yayına çıkmaz.
async function rejectNewsShared(id){
  return deleteNewsShared(id);
}

async function deleteNewsShared(id){
  const r = await sbFetch('/rest/v1/news?id=eq.'+encodeURIComponent(id), {
    method: 'PATCH',
    headers: { 'Prefer': 'return=minimal' },
    body: JSON.stringify({ deleted: true })
  });
  return r.ok;
}

// ---- Görüntülenmeler ----
async function getViews(id){
  const r = await sbFetch('/rest/v1/views?product_id=eq.'+encodeURIComponent(id)+'&select=count');
  return (r.ok && r.data && r.data.length) ? r.data[0].count : 0;
}

// Sayaç sunucuda atomik artırılır (increment_product_view RPC'si, 6 Aralık 2026).
// Ziyaretçi artık sayaca keyfi bir değer yazamaz; sadece +1 isteyebilir.
async function incrementViews(id){
  const r = await sbFetch('/rest/v1/rpc/increment_product_view', {
    method: 'POST',
    body: JSON.stringify({ pid: id })
  });
  return (r.ok && typeof r.data === 'number') ? r.data : null;
}

// ---- Haber görüntülenmeleri (ürünlerdeki 'views' ile aynı desen, ayrı tablo) ----
async function getNewsViews(newsId){
  const r = await sbFetch('/rest/v1/news_views?news_id=eq.'+encodeURIComponent(newsId)+'&select=count');
  return (r.ok && r.data && r.data.length) ? r.data[0].count : 0;
}

async function incrementNewsViews(newsId){
  const r = await sbFetch('/rest/v1/rpc/increment_news_view', {
    method: 'POST',
    body: JSON.stringify({ nid: newsId })
  });
  return (r.ok && typeof r.data === 'number') ? r.data : null;
}

async function getAllNewsViewCounts(){
  const out = {};
  const r = await sbFetch('/rest/v1/news_views?select=news_id,count');
  if(r.ok && r.data) r.data.forEach(row => { out[row.news_id] = row.count; });
  Object.defineProperty(out, '_ok', { value: r.ok, enumerable: false });
  return out;
}

async function getAllViewCounts(products){
  const out = {};
  products.forEach(p => out[p.id] = 0);
  const r = await sbFetch('/rest/v1/views?select=product_id,count');
  if(r.ok && r.data) r.data.forEach(row => { out[row.product_id] = row.count; });
  Object.defineProperty(out, '_ok', { value: r.ok, enumerable: false });
  return out;
}

// ---- Puan / yorum ----
// Tüm ürünlerin puan özetini TEK sorguda çeker (kart rozetleri için —
// her kart için ayrı sorgu atmak yerine, tek seferde tüm onaylı yorumları
// çekip ürün bazında grupluyoruz).
async function getAllRatingsSummary(){
  const r = await sbFetch('/rest/v1/ratings?approved=eq.true&select=product_id,stars');
  if(!r.ok || !r.data) return {};
  const byProduct = {};
  r.data.forEach(row => {
    if(!byProduct[row.product_id]) byProduct[row.product_id] = [];
    byProduct[row.product_id].push(row.stars);
  });
  const summary = {};
  Object.entries(byProduct).forEach(([pid, stars]) => {
    const count = stars.length;
    const avg = stars.reduce((a,b) => a+b, 0) / count;
    summary[pid] = { count, average: Math.round(avg * 10) / 10 };
  });
  return summary;
}

async function getRatings(id){
  // Halka açık sayfalarda sadece ONAYLANMIŞ yorumlar gösterilir.
  const r = await sbFetch('/rest/v1/ratings?product_id=eq.'+encodeURIComponent(id)+'&approved=eq.true&select=*&order=created_at.asc');
  if(r.ok && r.data) return r.data.map(row => ({ stars: row.stars, name: row.name, comment: row.comment, date: row.created_at }));
  return [];
}

async function addRating(id, stars, name, comment){
  await sbFetch('/rest/v1/ratings', {
    method: 'POST',
    headers: { 'Prefer': 'return=minimal' },
    body: JSON.stringify({
      product_id: id,
      stars: Math.max(1, Math.min(5, stars|0)),
      name: (name||'Anonim').slice(0,40),
      comment: (comment||'').slice(0,400)
      // approved sütunu veritabanında varsayılan olarak false — admin onaylamadan görünmez.
    })
  });
  return await getRatings(id); // sadece onaylı olanları döndürür (yenisi henüz onaysızdır)
}

// ---- Admin — yorum moderasyonu (sadece giriş yapmış admin görebilir/işlem yapabilir) ----
// ============================================================
// Kataloğa girmeyen ("bulunamadı") arama talepleri
// ============================================================
// Site içi arama kaydı (21 Kasım 2026): admin paneldeki "En çok arananlar" için.
// Sadece aranan kelime, sonuç sayısı ve sayfa türü yazılır; kişiyi tanıtan bilgi yok.
// search_logs tablosu yoksa (arama-kayitlari.sql çalıştırılmadıysa) sessizce geçer.
async function logSiteSearch(query, results, page){
  try{
    const q = (query||'').trim().slice(0,200);
    if(!q) return;
    await sbFetch('/rest/v1/search_logs', {
      method: 'POST',
      headers: { 'Prefer': 'return=minimal' },
      body: JSON.stringify({ query: q, results: Math.max(0, results|0), page: (page||'anasayfa').slice(0,40) })
    });
  }catch(e){}
}
async function logMissedSearch(query){
  try{
    await sbFetch('/rest/v1/product_requests', {
      method: 'POST',
      headers: { 'Prefer': 'return=minimal' },
      body: JSON.stringify({ query: (query||'').slice(0,200) })
    });
  }catch(e){}
}

async function getProductRequests(){
  const r = await sbFetch('/rest/v1/product_requests?resolved=eq.false&select=*&order=created_at.desc');
  return (r.ok && r.data) ? r.data : [];
}

async function resolveProductRequest(id){
  const r = await sbFetch('/rest/v1/product_requests?id=eq.'+id, {
    method: 'PATCH', headers: { 'Prefer': 'return=minimal' }, body: JSON.stringify({ resolved: true })
  });
  return r.ok;
}

async function deleteProductRequest(id){
  const r = await sbFetch('/rest/v1/product_requests?id=eq.'+id, { method: 'DELETE', headers: { 'Prefer': 'return=minimal' } });
  return r.ok;
}

// Arama hiçbir şey bulamazsa, en azından alakalı olabilecek ürünleri öner.
// Sorguda bir kategori adı geçiyorsa o kategoriden, geçmiyorsa genel en yüksek skorlulardan seçer.
function suggestFallbackProducts(query, products, scores){
  const q = (query||'').toLowerCase();
  const catMatch = CATS.find(c => q.includes(c.toLowerCase()));
  let pool = products.filter(p => !p.upcoming);
  if(catMatch) pool = pool.filter(p => p.cat === catMatch);
  return pool.sort((a,b) => (scores[b.id]||0) - (scores[a.id]||0)).slice(0,4);
}

async function getAllRatingsForAdmin(){
  const r = await sbFetch('/rest/v1/ratings?select=*&order=created_at.desc');
  return (r.ok && r.data) ? r.data : [];
}

async function approveRating(ratingId){
  const r = await sbFetch('/rest/v1/ratings?id=eq.'+ratingId, {
    method: 'PATCH',
    headers: { 'Prefer': 'return=minimal' },
    body: JSON.stringify({ approved: true })
  });
  return r.ok;
}

async function deleteRating(ratingId){
  const r = await sbFetch('/rest/v1/ratings?id=eq.'+ratingId, {
    method: 'DELETE',
    headers: { 'Prefer': 'return=minimal' }
  });
  return r.ok;
}

// ============================================================
// Kişisel depolama (favoriler, son gezilenler) — sadece bu tarayıcıda
// window.storage (Claude artifact önizlemesi) varsa onu, yoksa localStorage'ı kullanır.
// ============================================================

function hasClaudeStorage(){
  return typeof window !== 'undefined' && !!window.storage && typeof window.storage.get === 'function';
}

const LS_PREFIX = { true: 'tv_shared:', false: 'tv_personal:' };

async function storageGet(key, shared){
  if(hasClaudeStorage()){
    try{ return await window.storage.get(key, shared); }catch(e){ return null; }
  }
  try{
    const raw = localStorage.getItem(LS_PREFIX[shared]+key);
    return raw != null ? { key, value: raw, shared } : null;
  }catch(e){ return null; }
}

async function storageSet(key, value, shared){
  if(hasClaudeStorage()){
    try{ return await window.storage.set(key, value, shared); }catch(e){ return null; }
  }
  try{ localStorage.setItem(LS_PREFIX[shared]+key, value); return { key, value, shared }; }
  catch(e){ return null; }
}

// ============================================================
// Çerez onayı / KVKK bildirimi
// ============================================================
function hasCookieConsent(){
  try{ return localStorage.getItem('tv_cookie_consent') === '1'; }catch(e){ return false; }
}

function renderCookieBanner(privacyHref){
  // consent.js (her sayfada reklam/analytics scriptlerinden önce yüklenir) bannerı kendisi yönetir.
  if(window.tvConsent) return;
  if(hasCookieConsent()) return;
  const el = document.createElement('div');
  el.className = 'cookie-banner';
  el.innerHTML = `
    <span>Bu site, deneyiminizi iyileştirmek, istatistik toplamak ve iş ortaklığı/reklam bağlantılarını
    yönetmek için çerezler kullanır. Devam ederek çerez kullanımını kabul etmiş olursunuz.
    <a href="${privacyHref}">Gizlilik Politikası</a></span>
    <button class="btn btn-dark btn-sm" onclick="acceptCookies()">Kabul Et</button>
  `;
  document.body.appendChild(el);
}

function acceptCookies(){
  if(window.tvConsent){ window.tvConsent.accept(); return; }
  try{ localStorage.setItem('tv_cookie_consent', '1'); }catch(e){}
  const el = document.querySelector('.cookie-banner');
  if(el) el.remove();
}

async function getFavorites(){
  const r = await storageGet('favorites', false);
  return r ? JSON.parse(r.value) : [];
}

async function saveFavorites(idsArray){
  const r = await storageSet('favorites', JSON.stringify(idsArray), false);
  return !!r;
}

function ratingSummary(list){
  if(!list || !list.length) return { avg: null, count: 0 };
  const sum = list.reduce((a,r) => a + r.stars, 0);
  return { avg: Math.round((sum/list.length)*10)/10, count: list.length };
}

// ============================================================
// Son gezilenler (kişisel — sadece bu tarayıcıda)
// ============================================================
async function trackRecentlyViewed(id){
  const r = await storageGet('recentlyViewed', false);
  let list = r ? JSON.parse(r.value) : [];
  list = [id, ...list.filter(x => x !== id)].slice(0, 8);
  await storageSet('recentlyViewed', JSON.stringify(list), false);
  return list;
}

async function getRecentlyViewed(){
  const r = await storageGet('recentlyViewed', false);
  return r ? JSON.parse(r.value) : [];
}

// ============================================================
// Artı / eksi analizi — kategori ortalamasına göre veriden türetilir.
// Not: Pazarlama iddiası değildir; sadece girilen sayısal özelliklerin
// kategori içi göreli karşılaştırmasıdır.
// ============================================================
// Artı/eksi maddesinin okunur Türkçe metni. Etiketteki birim ("RAM (GB)")
// değere taşınır ("16 GB"); "düşük olan iyi" özelliklerde (ağırlık, kalınlık,
// tepki süresi) "ortalamanın üzerinde" yerine doğru yönü söyleyen ifade kullanılır.
function prosConsLabel(key){
  const m = String(key).match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  const rawLabel = (m ? m[1] : String(key)).replace(/^Ürünün\s+/i, '').trim();
  // Cümle düzeni: "Pil Kapasitesi" → "Pil kapasitesi"; kısaltmalar ("RAM", "GPU TGP") korunur.
  const label = rawLabel.split(' ').map((w, i) => (i === 0 || /^[A-ZÇĞİÖŞÜ0-9\/.-]{2,}$/.test(w)) ? w : w.charAt(0).toLocaleLowerCase('tr-TR') + w.slice(1)).join(' ');
  return { label, unit: m ? m[2].trim() : '' };
}
function prosConsValue(key, raw){
  const { unit } = prosConsLabel(key);
  const v = String(raw).trim();
  const lead = v.match(/^\d+(?:[.,]\d+)?/); // "19.5 (standlı)" → "19.5 kg"
  return (unit && lead) ? `${lead[0]} ${unit}` : v;
}
function prosConsFor(product, categoryProducts){
  const others = categoryProducts.filter(p => p.id !== product.id && !p.upcoming);
  const pros = [], cons = [];
  if(!others.length) return { pros, cons };

  // Kıyaslanması anlamlı olmayan alanlar: fiyat (ayrıca ele alınır), gövde
  // en/boy, ekran boyutu (büyük = iyi değil, farklı ürün sınıfı), adet/sayı
  // alanları ve aralık bildiren metinler.
  const SKIP = /fiyat|genişlik \(mm\)|uzunluk \(mm\)|^ekran \(inç\)|sayısı|adaptör|iso aralığı|notu$/i;
  const specKeys = Object.keys(product.specs || {}).filter(k => !SKIP.test(k));
  specKeys.forEach(key => {
    if(specValueMissing(product.specs[key])) return;
    // Televizyonda ağırlık/kalınlık ekran boyutuna bağlıdır; artı ya da eksi sayılmaz.
    if(product.cat === 'Televizyon' && /ağırlı[kğ]|kalınlık/i.test(key)) return;
    // 13 Aralık 2026: "3120x1440" gibi çözünürlükler piksel sayısı (en x boy) olarak karşılaştırılır.
    // Eskiden yalnızca İLK sayı alınıyordu; yönlendirme farkı (3120x1440 / 1440x3200) amiral gemisine
    // "çözünürlük ortalamanın altında" yazdırıyordu.
    const numOf = v => {
      const t = String(v == null ? '' : v).trim().replace(',', '.');
      const m = t.match(/^(\d+)\s*[x×]\s*(\d+)$/i);
      return m ? Number(m[1]) * Number(m[2]) : parseFloat(t);
    };
    const myVal = numOf(product.specs[key]);
    if(isNaN(myVal)) return;
    const otherVals = others.map(p => numOf((p.specs||{})[key] || '')).filter(v => !isNaN(v));
    if(otherVals.length < 2) return;
    const avg = otherVals.reduce((a,b)=>a+b,0) / otherVals.length;
    if(avg === 0) return;
    const diffPct = (myVal - avg) / avg;
    const lowerIsBetter = /ağırlı[kğ]|gram|kalınlık|tepki süresi/i.test(key);
    const better = lowerIsBetter ? diffPct < -0.08 : diffPct > 0.08;
    const worse = lowerIsBetter ? diffPct > 0.08 : diffPct < -0.08;
    if(!better && !worse) return;
    const { label } = prosConsLabel(key);
    const val = prosConsValue(key, product.specs[key]);
    let text;
    if(/ağırlı[kğ]|gram/i.test(key)) text = `Kategori ortalamasından daha ${better ? 'hafif' : 'ağır'} (${val})`;
    else if(/kalınlık/i.test(key)) text = `Kategori ortalamasından daha ${better ? 'ince' : 'kalın'} (${val})`;
    else if(lowerIsBetter) text = `${label} kategori ortalamasından ${better ? 'düşük' : 'yüksek'} (${val})`;
    else text = `${label} kategori ortalamasının ${better ? 'üzerinde' : 'altında'} (${val})`;
    (better ? pros : cons).push(text);
  });

  // Fiyat konumu
  const priceKey = Object.keys(product.specs||{}).find(k => /fiyat/i.test(k));
  if(priceKey){
    const myPrice = parseFloat(String(product.specs[priceKey]).replace(/[^\d.,]/g,'').replace(',', '.'));
    const otherPrices = others.map(p => {
      const pk = Object.keys(p.specs||{}).find(k => /fiyat/i.test(k));
      return pk ? parseFloat(String(p.specs[pk]).replace(/[^\d.,]/g,'').replace(',', '.')) : NaN;
    }).filter(v => !isNaN(v) && v > 0);
    if(!isNaN(myPrice) && myPrice > 0 && otherPrices.length >= 2){
      const avgPrice = otherPrices.reduce((a,b)=>a+b,0)/otherPrices.length;
      if(myPrice < avgPrice * 0.9) pros.push('Kategori ortalamasına göre daha uygun fiyatlı');
      else if(myPrice > avgPrice * 1.15) cons.push('Kategori ortalamasına göre daha yüksek fiyatlı');
    }
  }

  return { pros: pros.slice(0,4), cons: cons.slice(0,4) };
}

// ============================================================
// Skor hesaplama — kategori içi göreli "fiyat/performans" skoru (0-100)
// Not: Bu, girilen özellik değerlerinin ürünler arasında göreli normalizasyonuyla
// otomatik hesaplanan yaklaşık bir gösterge niteliğindedir; bağımsız bir laboratuvar
// benchmark'ı ya da nesnel bir performans testi DEĞİLDİR.
//
// 5 Ekim 2026 — AĞIRLIKLI SKOR REVİZYONU
// Eski yöntem "sayıya çevrilebilen her özelliği" eşit ağırlıkla ortalıyor ve
// (kategorinin en ucuz ürününün fiyatı ÷ ürün fiyatı) ile DOĞRUSAL çarpıyordu.
// Sonuçlar: (1) kategorinin en ucuz, genelde yıllar önce çıkmış ürünü 100 alıyor,
// amiral gemileri tek haneli skorlarda kalıyordu; (2) "Webcam: 12MP / 1080p",
// "Bağlantı Noktaları: 2x ...", "Çözünürlük: 2560x1664" gibi metinlerin İLK sayısı
// performans sanılıyordu; (3) işlemci, ekran paneli, ANC gibi asıl belirleyici
// özellikler metin olduğu için HİÇ sayılmıyordu; (4) /ağırlık/ deseni "Ürünün
// Ağırlığı (g)" anahtarını yakalamadığı için AĞIR ürün daha iyi sayılıyordu.
//
// Yeni yöntem:
//   performans = kategoriye özel, AĞIRLIKLI özellik ortalaması (aşağıdaki tablo)
//   ham skor   = performans^1.5 × (referans fiyat ÷ fiyat)^0.35 × güncellik
//   skor       = ham ÷ kategorinin en yüksek hamı × 100
// - Referans fiyat: kategorideki fiyatların alt %10'luk dilimi (tek bir çok ucuz
//   ürün kategoriyi ezemesin diye), oran en fazla 1.
// - Güncellik: çıkış tarihi (addedAt) kategorinin en yeni ürününe göre 1 yıldan
//   eskiyse yıl başına küçük bir indirim, en fazla %40.
// - İşlemci / ekran kartı için BENCHMARK PUANI UYDURULMAZ; üreticinin KENDİ
//   segment sınıflandırması kullanılır (ör. Snapdragon 8 = amiral, 7 = üst-orta,
//   6 = orta, 4 = giriş). Nesil farkını güncellik çarpanı karşılar.
// - Eksik ("Belirtilmemiş") özellik, kategori ortalamasının %70'i varsayılır;
//   özelliklerinin ağırlıkça %60'ından azı bilinen ürünün performansı ayrıca
//   kademeli düşürülür (verisi olmayan ürün ortalama sayılıp öne çıkmasın).
// - Sayısal özelliklerde %5-%95 dilimleri sınır alınır ve akla yatkın aralık
//   dışındaki değerler (veri hatası) yok sayılır.
// - Tabloda olmayan (ileride eklenecek) bir kategori için eski genel yönteme
//   (tüm sayısal özellikler, eşit ağırlık) düşülür.
// ============================================================
const SCORE_PERF_EXP = 1.5;
const SCORE_PRICE_EXP = 0.35;
const SCORE_AGE_FLOOR = 0.6;
// Yıl başına güncellik indirimi (ilk 1 yıl indirimsiz)
const SCORE_AGE_RATE = { 'Telefon':0.07, 'Tablet':0.06, 'Dizüstü':0.06, 'Akıllı Saat':0.06, 'Televizyon':0.05, 'Kulaklık':0.04, 'Kamera':0.03 };

function scoreNum(v){
  if(v === undefined || v === null) return null;
  const n = parseFloat(String(v).replace(',', '.'));
  return isNaN(n) ? null : n;
}
function scoreYesNo(v){
  const t = String(v||'').trim().toLowerCase();
  if(/^var/.test(t)) return 1;
  if(/^yok/.test(t)) return 0;
  return null;
}
// Mobil işlemci — üreticinin kendi segment sınıfı (0-1)
function scoreCpuMobile(v){
  const t = String(v||'').toLowerCase();
  if(!t) return null;
  if(/apple\s*a\d+/.test(t)) return 1;
  if(/apple\s*m\d+/.test(t)) return 1;
  if(/snapdragon/.test(t)){
    if(/8\s*elite/.test(t)) return 1;
    if(/8s\s*gen/.test(t)) return 0.85;
    if(/8\+?\s*gen/.test(t)) return 1;
    if(/7\+\s*gen/.test(t)) return 0.75;
    if(/7s\s*gen/.test(t)) return 0.55;
    if(/7\s*gen/.test(t)) return 0.65;
    if(/6s?\s*gen/.test(t)) return 0.4;
    if(/4s?\s*gen/.test(t)) return 0.2;
    const m = t.match(/snapdragon\s*(\d)\d{2}/);
    if(m){ const s = +m[1]; return s >= 8 ? 1 : s === 7 ? 0.6 : s === 6 ? 0.35 : s === 4 ? 0.15 : 0.05; }
    return null;
  }
  let m = t.match(/dimensity\s*(\d+)/);
  if(m){ const n = +m[1]; return n >= 9000 ? 1 : n >= 8000 ? 0.75 : n >= 7000 ? 0.55 : n >= 6000 ? 0.35 : n >= 1000 ? 0.7 : n >= 900 ? 0.5 : 0.4; }
  m = t.match(/(?:helio|mediatek)\s*g(\d+)/);
  if(m){ const n = +m[1]; return n >= 90 ? 0.3 : n >= 70 ? 0.25 : 0.15; }
  if(/helio/.test(t)) return 0.15;
  m = t.match(/exynos\s*(\d+)/);
  if(m){ const n = +m[1]; if((n >= 2000 && n < 3000) || n >= 9000 || (n >= 980 && n < 1000)) return 1; if(n >= 1000 && n < 2000) return (n % 100) >= 80 ? 0.55 : 0.4; return 0.2; }
  if(/tensor/.test(t)) return 0.9;
  m = t.match(/kirin\s*(\d+)/);
  if(m){ const n = +m[1]; return (n >= 9000 || (n >= 950 && n < 1000)) ? 1 : n >= 800 ? 0.5 : n >= 700 ? 0.35 : 0.2; }
  if(/unisoc|spreadtrum|tiger|sc98/.test(t)) return /t[78]\d\d/.test(t) ? 0.25 : 0.15;
  return null;
}
// Tablet: Apple M masaüstü sınıfı çip (1), A-serisi bir alt sınıf
function scoreCpuTablet(v){
  const t = String(v||'').toLowerCase();
  if(/apple\s*m\d+/.test(t)) return 1;
  if(/apple\s*a\d+/.test(t)) return 0.85;
  return scoreCpuMobile(v);
}
// Dizüstü işlemci — seri (i5/i7/Ryzen 7...) × güç sınıfı (U/P/H/HX)
function scoreCpuLaptop(v){
  const t = String(v||'').toLowerCase();
  if(!t) return null;
  if(/apple\s*m\d+/.test(t)) return /max|ultra/.test(t) ? 1 : /pro/.test(t) ? 0.9 : 0.75;
  if(/snapdragon\s*x/.test(t)) return /elite/.test(t) ? 0.75 : 0.6;
  let base = null;
  if(/celeron|pentium|athlon|\bn\d{2,3}\b/.test(t)) return 0.1;
  if(/ryzen\s*(?:ai\s*)?(\d)/.test(t)){ const s = +t.match(/ryzen\s*(?:ai\s*)?(\d)/)[1]; base = s >= 9 ? 1 : s === 7 ? 0.75 : s === 5 ? 0.5 : 0.3; }
  else if(/i9|ultra\s*9|core\s*9/.test(t)) base = 1;
  else if(/i7|ultra\s*7|core\s*7/.test(t)) base = 0.75;
  else if(/i5|ultra\s*5|core\s*5/.test(t)) base = 0.5;
  else if(/i3|core\s*3/.test(t)) base = 0.3;
  if(base == null) return null;
  const sm = t.match(/\d{3,5}([a-z]{1,2})\d?\b/);
  const suf = sm ? sm[1] : '';
  const mult = suf === 'hx' ? 1.1 : /^h/.test(suf) ? 1 : suf === 'p' ? 0.9 : (/^u/.test(suf) || /^g/.test(suf)) ? 0.8 : 0.9;
  return Math.min(1, base * mult);
}
// Dizüstü ekran kartı — NVIDIA'nın kendi model segmenti; entegre ayrı sınıf
function scoreGpuLaptop(v){
  const t = String(v||'').toLowerCase();
  if(!t) return null;
  let m = t.match(/rtx\s*(\d)0(\d)0/);
  if(m){
    const gen = +m[1], cls = +m[2];
    const c = cls >= 9 ? 1 : cls === 8 ? 0.97 : cls === 7 ? 0.9 : cls === 6 ? 0.8 : 0.68;
    return Math.max(0.5, Math.min(1, c + (gen - 4) * 0.03));
  }
  if(/gtx/.test(t)) return 0.5;
  if(/radeon\s*rx/.test(t)) return 0.75;
  if(/arc\s*a\d{3}/.test(t)) return 0.55;
  if(/apple/.test(t)) return /max|ultra/.test(t) ? 0.7 : /pro/.test(t) ? 0.6 : 0.45;
  if(/uhd/.test(t)) return 0.12;
  if(/iris|radeon|arc|entegre|integrated|dahili/.test(t)) return 0.25;
  return null;
}
// Ağırlık (g). 20'den küçük değer kg girilmiş sayılır (ör. "2.6" → 2600 g).
function scoreWeightGrams(v){
  const n = scoreNum(v);
  if(n == null || n <= 0) return null;
  return n < 20 ? n * 1000 : n;
}
function scoreIp(v){
  const t = String(v||'').toUpperCase();
  if(!t.trim()) return null;
  let best = null;
  const re = /IP[0-9X]([0-9X])/g; let m;
  while((m = re.exec(t))){ const d = m[1] === 'X' ? 0 : +m[1]; best = Math.max(best == null ? 0 : best, d); }
  if(best == null) return (/^YOK/.test(t.trim()) || t.trim() === '-') ? 0 : null;
  return best >= 8 ? 1 : best === 7 ? 0.85 : best === 6 ? 0.6 : best === 5 ? 0.5 : best === 4 ? 0.35 : 0.2;
}
function scorePanelMobile(v){
  const t = String(v||'').toLowerCase();
  if(/ltpo/.test(t)) return 1;
  if(/oled/.test(t)) return 0.9;
  if(/mini.?led/.test(t)) return 0.8;
  if(/lcd|ips|tft|pls/.test(t)) return 0.4;
  return null;
}
function scorePanelLaptop(v){
  const t = String(v||'').toLowerCase();
  if(/oled/.test(t)) return 1;
  if(/mini.?led/.test(t)) return 0.9;
  if(/ips|retina/.test(t)) return 0.6;
  if(/\btn\b|\bva\b/.test(t)) return 0.3;
  return null;
}
function scorePanelTv(v){
  const t = String(v||'').toLowerCase();
  if(/oled/.test(t)) return 1;
  if(/mini.?led|neo\s*qled/.test(t)) return 0.85;
  if(/qled|qned|uled/.test(t)) return 0.6;
  if(/nanocell/.test(t)) return 0.5;
  if(/led|lcd/.test(t)) return 0.3;
  return null;
}
function scorePixels(v){
  const m = String(v||'').match(/(\d{3,5})\s*[x×]\s*(\d{3,5})/i);
  return m ? (+m[1]) * (+m[2]) : null;
}
function scoreCellular(v){
  const t = String(v||'').toLowerCase();
  if(/5g/.test(t)) return 1;
  if(/4g|lte/.test(t)) return 0.3;
  return null;
}
function scoreHdr(v){
  const t = String(v||'').toLowerCase();
  if(!t.trim()) return null;
  const dv = /dolby\s*vision/.test(t), hp = /hdr10\+/.test(t);
  return dv && hp ? 1 : dv ? 0.8 : hp ? 0.6 : /hdr|hlg/.test(t) ? 0.3 : 0;
}
function scoreSensorSize(v){
  const t = String(v||'').toLowerCase().trim();
  if(/full\s*frame|tam\s*kare|orta\s*format/.test(t)) return 1;
  if(/aps-?c/.test(t)) return 0.7;
  if(/four\s*thirds|4\/3/.test(t)) return 0.55;
  if(/^1\s*("|''|inç|inch)/.test(t)) return 0.4;
  if(/^1\/\d/.test(t)) return 0.2;
  return null;
}
function scoreVideo(v){
  const t = String(v||'').toLowerCase();
  const m = t.match(/(\d)\s*k\s*(\d{2,3})?/);
  if(m) return (+m[1]) + (m[2] ? Math.min(120, +m[2]) / 60 : 0.5);
  if(/1080/.test(t)) return 2.5;
  return null;
}
function scoreIsoMax(v){
  const nums = (String(v||'').split('(')[0].match(/\d+/g) || []).map(Number);
  return nums.length ? Math.max(...nums) : null;
}
function scoreGps(v){
  const t = String(v||'').toLowerCase();
  if(/çift/.test(t)) return 1;
  if(/^\s*var/.test(t)) return 0.7;
  if(/^\s*yok/.test(t)) return 0;
  return null;
}
function scoreSensors(v){
  const t = String(v||'').toLowerCase();
  if(!t.trim()) return null;
  const groups = [/kalp/, /spo2/, /ekg/, /sıcaklık/, /stres|iletkenli/, /empedans|bia/];
  return Math.min(1, groups.filter(r => r.test(t)).length / 4);
}
function scoreWaterMeters(v){
  const t = String(v||'').toLowerCase();
  let best = null;
  let m = t.match(/(\d+)\s*atm/); if(m) best = +m[1] * 10;
  m = t.match(/(\d+)\s*m\b/); if(m) best = Math.max(best || 0, +m[1]);
  return best;
}
// Akıllı saat platformu: uygulama mağazalı tam akıllı saat sistemi mi, kapalı sistem mi
function scoreWatchOs(v){
  const t = String(v||'').toLowerCase();
  if(!t.trim()) return null;
  if(/watchos|wear\s*os/.test(t)) return 1;
  if(/harmony|zepp|garmin|polar|tizen|one\s*ui/.test(t)) return 0.6;
  return 0.3;
}
function scoreCaseMaterial(v){
  const t = String(v||'').toLowerCase();
  if(/titanyum/.test(t)) return 1;
  if(/çelik|seramik|safir/.test(t)) return 0.8;
  if(/alüminyum/.test(t)) return 0.5;
  if(/polimer|plastik|reçine/.test(t)) return 0.2;
  return null;
}
function scoreFastCharge(v){
  const m = String(v||'').replace(/,/g, '.').match(/([\d.]+)\s*dk\s*=\s*([\d.]+)\s*saat/i);
  return m && +m[1] > 0 ? (+m[2] * 60) / (+m[1]) : null;
}
function scorePen(v){
  const t = String(v||'').toLowerCase();
  if(/^\s*var/.test(t)) return /dahil/.test(t) ? 1 : 0.7;
  if(/^\s*yok/.test(t)) return 0;
  return null;
}
function scoreWeather(v){
  const t = String(v||'').toLowerCase();
  if(!t.trim()) return null;
  if(/^\s*yok/.test(t) || t.trim() === '-') return 0;
  if(/korumalı|dayanıklı|geçirmez|ip\d/.test(t)) return 1;
  return null;
}

// Kategoriye özel özellik tablosu.
//   k: özellik anahtarı deseni · w: ağırlık · x: değer çıkarıcı (varsayılan: sayı)
//   s: 'log' | 'lin' (kategori içi min-max) | 'abs' (çıkarıcı zaten 0-1 veriyor)
//   inv: düşük olan daha iyi
const SCORE_FEATURES = {
  'Telefon': [
    { k:/^İşlemci/i, w:3, x:scoreCpuMobile, s:'abs' },
    { k:/^RAM \(GB\)/i, w:1.5, s:'log', ok:[1,32] },
    { k:/^Depolama/i, w:1, s:'log', ok:[8,2048] },
    { k:/^Pil \(mAh\)/i, w:1.5, s:'lin', ok:[1000,15000] },
    { k:/^(Arka )?Kamera \(MP\)/i, w:1, s:'log', ok:[2,250] },
    { k:/^Ön Kamera \(MP\)/i, w:0.5, s:'log', ok:[1,100] },
    { k:/^Yenileme Hızı/i, w:1, s:'lin', ok:[30,240] },
    { k:/^Ekran Türü/i, w:1, x:scorePanelMobile, s:'abs' },
    { k:/^Piksel Yoğunluğu/i, w:0.5, s:'lin', ok:[100,900] },
    { k:/^Su Geçirmezlik/i, w:0.5, x:scoreIp, s:'abs' },
    { k:/^Hücresel Teknoloji/i, w:0.5, x:scoreCellular, s:'abs' }
  ],
  'Dizüstü': [
    { k:/^İşlemci/i, w:3, x:scoreCpuLaptop, s:'abs' },
    { k:/^Ekran Kartı/i, w:1.5, x:scoreGpuLaptop, s:'abs' },
    { k:/^RAM \(GB\)/i, w:2, s:'log', ok:[2,256] },
    { k:/^Depolama/i, w:1, s:'log', ok:[32,16384] },
    { w:1.5, any:[
      { k:/^Pil \(saat\)/i, s:'lin', ok:[1,40] },
      { k:/^Pil Kapasitesi \(Wh\)/i, s:'lin', ok:[20,130] }
    ] },
    { k:/^Yenileme Hızı/i, w:0.75, s:'lin', ok:[30,600] },
    { k:/^Ekran Türü/i, w:0.5, x:scorePanelLaptop, s:'abs' },
    { k:/^Çözünürlük/i, w:0.75, x:scorePixels, s:'log' },
    { k:/Ağırlı[kğ]/i, w:0.75, x:scoreWeightGrams, s:'lin', inv:true, ok:[500,6000] }
  ],
  'Tablet': [
    { k:/^İşlemci/i, w:2.5, x:scoreCpuTablet, s:'abs' },
    { k:/^RAM \(GB\)/i, w:1.5, s:'log', ok:[1,32] },
    { k:/^Depolama/i, w:1, s:'log', ok:[8,2048] },
    { k:/^Pil \(mAh\)/i, w:1, s:'lin', ok:[2000,20000] },
    { k:/^Yenileme Hızı/i, w:1, s:'lin', ok:[30,240] },
    { k:/^Ekran Türü/i, w:1, x:scorePanelMobile, s:'abs' },
    { k:/^Çözünürlük/i, w:0.75, x:scorePixels, s:'log' },
    { k:/^(Arka )?Kamera \(MP\)/i, w:0.25, s:'log' },
    { k:/^Ön Kamera \(MP\)/i, w:0.25, s:'log' },
    { k:/^Kalem Desteği/i, w:0.5, x:scorePen, s:'abs' }
  ],
  'Kulaklık': [
    { k:/Gürültü Engelleme|ANC/i, w:3, x:scoreYesNo, s:'abs' },
    { k:/^Pil \(saat\)/i, w:1.5, s:'log' },
    { k:/^Bluetooth( Versiyonu)?$/i, w:0.75, s:'lin' },
    { k:/^Su\/Ter Direnci|^Su Geçirmezlik/i, w:0.75, x:scoreIp, s:'abs' },
    { k:/^Kablosuz Şarj/i, w:0.5, x:scoreYesNo, s:'abs' },
    { k:/^Hızlı Şarj/i, w:0.5, x:scoreFastCharge, s:'log' }
  ],
  'Akıllı Saat': [
    { k:/^Pil \(saat\)/i, w:1.5, s:'log' },
    { k:/^İşletim Sistemi/i, w:1.5, x:scoreWatchOs, s:'abs' },
    { k:/^GPS/i, w:1.5, x:scoreGps, s:'abs' },
    { k:/^Sensörler/i, w:1.5, x:scoreSensors, s:'abs' },
    { k:/^Su Geçirmezlik/i, w:0.75, x:scoreWaterMeters, s:'lin' },
    { k:/^Ekran Türü/i, w:0.75, x:scorePanelMobile, s:'abs' },
    { k:/^Kasa Malzemesi/i, w:0.5, x:scoreCaseMaterial, s:'abs' }
  ],
  'Televizyon': [
    { k:/^Ekran Türü/i, w:3, x:scorePanelTv, s:'abs' },
    { k:/^Yenileme Hızı/i, w:2, s:'lin' },
    { k:/^Ekran \(inç\)/i, w:2, s:'lin' },
    { k:/^HDR/i, w:1, x:scoreHdr, s:'abs' },
    { k:/^Ses Çıkış Gücü/i, w:0.75, s:'lin' }
  ],
  'Kamera': [
    { k:/^Sensör Boyutu/i, w:3, x:scoreSensorSize, s:'abs' },
    { k:/^Çözünürlük \(MP\)/i, w:1.5, s:'log' },
    { k:/^Video/i, w:1.5, x:scoreVideo, s:'lin' },
    { k:/^ISO/i, w:0.75, x:scoreIsoMax, s:'log' },
    { k:/^Su\/Toz Direnci/i, w:0.5, x:scoreWeather, s:'abs' }
  ]
};

// "Belirtilmemiş", "-", boş vb. → veri yok. (6 Ekim 2026: toplu içe aktarılan
// ürünlerde alanların çoğu "Belirtilmemiş" metniyle geliyor.)
function specValueMissing(v){
  const t = String(v == null ? '' : v).trim().toLowerCase();
  return !t || /^(belirtilmemiş|belirtilmemis|henüz doğrulanmadı|henuz dogrulanmadi|bilinmiyor|bilgi yok|yok bilgi|-|—|–|n\/a|null|undefined)$/.test(t);
}

// Bir ürünün, tablodaki bir özellik için ham değerini bulur (yoksa null).
// f.ok = [alt, üst]: akla yatkın aralık. Dışındaki değer (ör. "Depolama: 8 GB"
// olarak yanlış ayrıştırılmış ekran kartı belleği) veri hatası sayılıp yok kabul edilir.
function scoreFeatureRaw(p, f){
  const specs = p.specs || {};
  const keys = Object.keys(specs);
  for(let i = 0; i < keys.length; i++){
    if(!f.k.test(keys[i])) continue;
    if(specValueMissing(specs[keys[i]])) continue;
    const val = f.x ? f.x(specs[keys[i]]) : scoreNum(specs[keys[i]]);
    if(val == null || isNaN(val)) continue;
    if(f.ok && (val < f.ok[0] || val > f.ok[1])) continue;
    return val;
  }
  return null;
}

function scoreQuantile(sorted, q){
  const pos = (sorted.length - 1) * q, lo = Math.floor(pos), hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

// Tek bir özelliğin kategori içi 0-1 sütunu (ürün sırasıyla); ayırt edici değilse null
function scoreColumn(list, f){
  let vals = list.map(p => scoreFeatureRaw(p, f));
  if(f.s === 'log') vals = vals.map(v => (v != null && v > 0) ? Math.log(v) : null);
  const present = vals.filter(v => v != null);
  if(!present.length) return null; // bu kategoride bu özellik hiç girilmemiş
  let norm;
  if(f.s === 'abs'){
    norm = vals.map(v => v == null ? null : Math.max(0, Math.min(1, v)));
  } else {
    // Uç değerler (çoğu zaman veri hatası) tüm kategorinin ölçeğini bozmasın diye
    // yeterli ürün varsa %5-%95 dilimleri sınır alınır, dışı kırpılır.
    const sorted = [...present].sort((x,y) => x-y);
    let lo = sorted[0], hi = sorted[sorted.length-1];
    if(sorted.length >= 10){
      const qlo = scoreQuantile(sorted, 0.05), qhi = scoreQuantile(sorted, 0.95);
      if(qhi > qlo){ lo = qlo; hi = qhi; }
    }
    if(hi === lo) return null; // herkes aynı → ayırt edici değil
    norm = vals.map(v => v == null ? null : Math.max(0, Math.min(1, (v - lo) / (hi - lo))));
  }
  if(f.inv) norm = norm.map(v => v == null ? null : 1 - v);
  return norm;
}

// Bilinmeyen özellik: kategori ortalamasının bu kadarı varsayılır (eksik veri ödül olmasın)
const SCORE_MISSING_FACTOR = 0.7;
// Ağırlıkça en az bu oranda özellik biliniyorsa güven tamdır; altı kademeli düşürülür
const SCORE_FULL_COVERAGE = 0.6;

// Kategoriye özel ağırlıklı performans (0-1). Dönüş: { id: perf }
// Yan etki: p.__scoreCoverage = bilinen özelliklerin ağırlıkça oranı (0-1).
function scoreWeightedPerf(list, features){
  const cols = features.map(f => {
    let norm;
    if(f.any){
      // Aynı şeyin alternatif gösterimleri (ör. pil: saat VEYA Wh) — hangisi varsa o
      const subs = f.any.map(sf => scoreColumn(list, sf)).filter(Boolean);
      if(!subs.length) return null;
      norm = list.map((_, i) => { for(let j = 0; j < subs.length; j++){ if(subs[j][i] != null) return subs[j][i]; } return null; });
    } else {
      norm = scoreColumn(list, f);
    }
    if(!norm) return null;
    const have = norm.filter(v => v != null);
    if(!have.length) return null;
    const mean = have.reduce((a,b) => a+b, 0) / have.length;
    return { w: f.w, norm, mean };
  }).filter(Boolean);

  const totalW = cols.reduce((a,c) => a + c.w, 0);
  const out = {};
  list.forEach((p, i) => {
    let sum = 0, known = 0;
    cols.forEach(c => {
      if(c.norm[i] == null) sum += c.mean * SCORE_MISSING_FACTOR * c.w;
      else { sum += c.norm[i] * c.w; known += c.w; }
    });
    const coverage = totalW ? known / totalW : 0;
    const confidence = 0.5 + 0.5 * Math.min(1, coverage / SCORE_FULL_COVERAGE);
    p.__scoreCoverage = coverage;
    out[p.id] = totalW ? (sum / totalW) * confidence : 0.5;
  });
  return out;
}

// Tabloda olmayan kategoriler için eski genel yöntem (eşit ağırlık)
function scoreGenericPerf(list){
  const perfKeys = new Set();
  list.forEach(p => Object.keys(p.specs || {}).forEach(k => {
    if(/fiyat/i.test(k)) return;
    if(/genişlik \(mm\)|uzunluk \(mm\)/i.test(k)) return;
    if(scoreNum(p.specs[k]) != null) perfKeys.add(k);
  }));
  const ranges = {};
  perfKeys.forEach(k => {
    const vals = list.map(p => scoreNum((p.specs||{})[k])).filter(v => v != null);
    if(vals.length) ranges[k] = { min: Math.min(...vals), max: Math.max(...vals) };
  });
  const out = {};
  list.forEach(p => {
    let sum = 0, count = 0;
    perfKeys.forEach(k => {
      const v = scoreNum((p.specs||{})[k]);
      if(v == null) return;
      const { min, max } = ranges[k];
      let norm = max === min ? 1 : (v - min) / (max - min);
      if(/ağırlı[kğ]|kalınlık/i.test(k)) norm = 1 - norm; // düşük olan daha iyi
      sum += norm; count++;
    });
    out[p.id] = count ? sum / count : 0.5;
  });
  return out;
}

function computeScores(products){
  const scored = products.filter(p => !p.upcoming);
  const byCat = {};
  scored.forEach(p => { (byCat[p.cat] = byCat[p.cat] || []).push(p); });

  const scores = {};
  Object.keys(byCat).forEach(cat => {
    const list = byCat[cat];
    // fiyatı bul ve ayıkla. 0 ve altı fiyat "bilinmiyor" sayılır (27 Eylül 2026
    // düzeltmesi: tek bir 0 ₺'lik kayıt tüm kategoriyi sıfırlıyordu).
    list.forEach(p => {
      const specs = p.specs || {};
      const priceKey = Object.keys(specs).find(k => /fiyat/i.test(k));
      const raw = priceKey ? specs[priceKey] : null;
      const num = raw ? parseFloat(raw.toString().replace(/[^\d.,]/g,'').replace(',','.')) : NaN;
      p.__price = (isNaN(num) || num <= 0) ? null : num;
    });
    const prices = list.map(p => p.__price).filter(v => v != null).sort((x,y) => x-y);
    const refPrice = prices.length ? prices[Math.floor(prices.length * 0.1)] : null;

    const perf = SCORE_FEATURES[cat] ? scoreWeightedPerf(list, SCORE_FEATURES[cat]) : scoreGenericPerf(list);

    // Güncellik: kategorinin en yeni ürününe göre yaş (build ve tarayıcı aynı
    // sonucu versin diye "bugün" değil, verinin kendisi referans alınır).
    const times = list.map(p => p.addedAt ? new Date(p.addedAt).getTime() : NaN).filter(t => !isNaN(t));
    const newest = times.length ? Math.max(...times) : null;
    const ageRate = SCORE_AGE_RATE[cat] != null ? SCORE_AGE_RATE[cat] : 0.05;

    list.forEach(p => {
      // Fiyatı bilinmeyen ürün "fiyat/performans değerlendirilemez" → 0 (Faz 7C).
      let priceFactor = 1;
      if(refPrice != null) priceFactor = p.__price ? Math.min(1, refPrice / p.__price) : 0;
      let ageFactor = 1;
      const t = p.addedAt ? new Date(p.addedAt).getTime() : NaN;
      if(newest != null && !isNaN(t)){
        const years = (newest - t) / (365.25 * 24 * 3600 * 1000);
        ageFactor = Math.max(SCORE_AGE_FLOOR, 1 - ageRate * Math.max(0, years - 1));
      }
      p.__rawScore = Math.pow(perf[p.id], SCORE_PERF_EXP) * Math.pow(priceFactor, SCORE_PRICE_EXP) * ageFactor;
    });

    // 6 Aralık 2026 (Faz 2): Kategoride fiyatlı ürünler varken fiyatı olmayan ürüne
    // "0/100" yazmak yanıltıcıydı (fiyat/performans DEĞERLENDİRİLEMEZ ≠ kötü). Bu
    // ürünler puanlanmaz: scores[id] tanımsız kalır, sayfalar puanı hiç göstermez
    // ve ürün kategori sıralamasına/en iyi seçimlere girmez.
    const rated = list.filter(p => refPrice == null || p.__price);
    const maxRaw = Math.max(...rated.map(p => p.__rawScore), 0.0001);
    rated.forEach(p => { scores[p.id] = Math.round((p.__rawScore / maxRaw) * 100); });
  });

  return scores;
}

// ============================================================
// Fiyat geçmişi
// ============================================================
// Gerçek fiyat geçmişini Supabase'den çeker (price_history tablosu,
// haftalık kaydedilir — bkz. scripts/record-price-snapshots.js).
// Yeterli veri yoksa (2'den az kayıt) null döner; grafik alanı gösterilmez.
async function loadRealPriceHistory(productId){
  const r = await sbFetch('/rest/v1/price_history?product_id=eq.'+encodeURIComponent(productId)+'&select=price,recorded_at&order=recorded_at.asc');
  if(!r.ok || !r.data || r.data.length < 2) return null;
  const shortDate = iso => { try{ return new Date(iso).toLocaleDateString('tr-TR', {day:'numeric', month:'short'}); } catch(e){ return iso; } };
  return {
    labels: r.data.map(row => shortDate(row.recorded_at)),
    data: r.data.map(row => Math.round(row.price)),
    currency: '₺',
    isReal: true
  };
}

// Fiyat geçmişi grafiği için tek giriş noktası.
// 7 Ekim 2026: SİMÜLASYON KALDIRILDI. Gerçek veri yokken mevcut fiyattan geriye
// doğru üretilmiş "temsili" bir eğri göstermek, altına not düşülse bile, bir fiyat
// karşılaştırma sitesinde güveni zedeliyor (AdSense "düşük değerli içerik" reddi
// sonrası gözden geçirme). Artık yalnızca kaydedilmiş gerçek fiyat geçmişi
// döner; yoksa null döner ve çağıran taraf grafik alanını hiç göstermez.
async function getPriceHistory(product){
  return await loadRealPriceHistory(product.id);
}


function getPalette(){
  return ['--c1','--c2','--c3','--c4','--c5','--c6','--c7'].map(v => getComputedStyle(document.documentElement).getPropertyValue(v).trim());
}

function colorFor(cat){
  const idx = CATS.indexOf(cat);
  const PALETTE = getPalette();
  return PALETTE[idx >= 0 ? idx % PALETTE.length : 0];
}

// "Çıkış: …" etiketi — lib/release-label.js ile AYNI kural (3 Aralık 2026).
// added_at, Ağustos 2026'dan sonraki toplu içe aktarımlarda kataloğa eklenme günü
// olarak doldu; bu değerler çıkış tarihi diye gösterilmez. "-01-01" = yalnızca yıl.
function releaseLabel(iso){
  const s = String(iso || '').slice(0, 10);
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if(!m || s >= '2026-08-01') return '';
  if(m[2] === '01' && m[3] === '01') return 'Çıkış yılı: ' + m[1];
  return 'Çıkış: ' + fmtDate(s);
}
function fmtDate(iso){
  try{ return new Date(iso).toLocaleDateString('tr-TR', {day:'numeric', month:'long', year:'numeric'}); }
  catch(e){ return ''; }
}

// ============================================================
// Kart render yardımcıları — 27 Eylül 2026 (Faz 13) öncesinde index.html
// ve category.js'in her ikisinde de BİREBİR AYNI kopyalanmış haldeydi
// (kopyala-yapıştır); biri değişince diğerinin unutulması riski vardı.
// Artık tek kaynak burası. sortProducts() bilerek çağıran sayfanın kendi
// üst-seviye `sortMode`/`scores`/`viewCounts` değişkenlerine bakıyor —
// hem index.html hem category.js bu isimlerle aynı state'i tutuyor, bu
// yüzden davranış değişmedi (diğer paylaşılan fonksiyonlar da — cardHTML
// içindeki `scores`/`favorites` gibi — aynı örtük paylaşılan-global
// deseniyle çalışıyor).
// ============================================================
// Marka çıkarımı — lib/generate-site.js'teki sunucu tarafı mantığıyla
// BİREBİR AYNI (tek istisna listesi burada tutulur, kart/tablo/filtre
// gibi istemci tarafı kullanımlar için).
const BRAND_EXCEPTIONS = { 'iphone':'Apple', 'macbook':'Apple', 'airpods':'Apple' };
function brandFor(p){
  const firstWord = (p.name.split(' ')[0] || '').toLowerCase();
  return BRAND_EXCEPTIONS[firstWord] || p.name.split(' ')[0];
}

function parsePrice(p){
  const specs = p.specs || {};
  const key = Object.keys(specs).find(k=>/fiyat/i.test(k));
  if(!key) return null;
  const n = parseFloat((specs[key]||'').toString().replace(/[^\d.,]/g,'').replace(',','.'));
  return isNaN(n) ? null : n;
}

function sortProducts(list){
  const arr = [...list];
  switch(sortMode){
    case 'date_desc': return arr.sort((a,b)=> new Date(b.addedAt)-new Date(a.addedAt));
    case 'date_asc': return arr.sort((a,b)=> new Date(a.addedAt)-new Date(b.addedAt));
    case 'price_asc': return arr.sort((a,b)=> (parsePrice(a)??Infinity) - (parsePrice(b)??Infinity));
    case 'price_desc': return arr.sort((a,b)=> (parsePrice(b)??-Infinity) - (parsePrice(a)??-Infinity));
    case 'views_desc': return arr.sort((a,b)=> (viewCounts[b.id]||0) - (viewCounts[a.id]||0));
    case 'score_desc':
    default: return arr.sort((a,b)=> (scores[b.id]||0) - (scores[a.id]||0));
  }
}

function scoreColor(s){
  if(s>=70) return 'var(--good)';
  if(s>=40) return 'var(--mid)';
  return 'var(--bad)';
}

function heartIcon(filled){
  return filled
    ? `<svg viewBox="0 0 24 24" fill="#B23A5C"><path d="M12 21s-7.2-4.6-10-9.1C.4 8.6 1.8 5 5.4 4.2 7.7 3.7 10 4.8 12 7c2-2.2 4.3-3.3 6.6-2.8C22.2 5 23.6 8.6 22 11.9 19.2 16.4 12 21 12 21z"/></svg>`
    : `<svg viewBox="0 0 24 24" fill="none" stroke="#57534e" stroke-width="1.6"><path d="M12 21s-7.2-4.6-10-9.1C.4 8.6 1.8 5 5.4 4.2 7.7 3.7 10 4.8 12 7c2-2.2 4.3-3.3 6.6-2.8C22.2 5 23.6 8.6 22 11.9 19.2 16.4 12 21 12 21z"/></svg>`;
}

// ============================================================
// cardHTML() — 27 Eylül 2026 (Faz 13, gelişim raporu madde "kart
// tasarımının birleştirilmesi"): index.html ve category.js'de GÖRSEL
// OLARAK FARKLI iki ayrı kart tasarımı vardı (index.html: "score-pill" +
// tıklayınca açılan hızlı önizleme modalı; category.js: "card-score-price"
// bloğu + doğrudan ürün sayfasına giden linkler, "Satın Al" linkli).
// Kategori sayfalarının tasarımı standart seçildi: daha güçlü skor
// gösterimi (büyük puan + fiyat aynı blokta), net bir "İncele" CTA'sı ve
// zaten iki yerde (canlı kategori render + statik SEO kartları) kullanılan
// tasarım. Ana sayfanın "karta tıkla → modal aç" davranışı bilinçli olarak
// kaldırıldı — artık her yerde ürün adı/"İncele" linkine tıklamak doğrudan
// ürün sayfasına götürüyor, siteye tek bir tutarlı etkileşim modeli geldi.
// `opts`: { newIds: Set (ana sayfa "YENİ" rozeti), reasons: string[]
// (akıllı arama gerekçeleri, sadece category.js'te kullanılıyor) }.
// ============================================================
// Kartın altındaki 3 özellik etiketi. 6 Ekim 2026'ya kadar "ilk 3 özellik"
// gösteriliyordu; toplu içe aktarılan ürünlerde bu "VRR / Renk / Wi-Fi:
// Belirtilmemiş" çıkıyordu. Artık kategoriye göre en anlamlı özellikler
// öncelik sırasıyla seçilir, değeri girilmemiş olanlar atlanır.
const CARD_SPEC_PRIORITY = {
  'Dizüstü': [/^İşlemci/i, /^RAM \(GB\)/i, /^Ekran Kartı/i, /^Depolama/i, /^Ekran \(inç\)/i, /^Yenileme Hızı/i],
  'Telefon': [/^İşlemci/i, /^RAM \(GB\)/i, /^Depolama/i, /^Pil \(mAh\)/i, /^(Arka )?Kamera \(MP\)/i, /^Ekran \(inç\)/i],
  'Tablet': [/^İşlemci/i, /^RAM \(GB\)/i, /^Depolama/i, /^Ekran \(inç\)/i, /^Pil \(mAh\)/i],
  'Kulaklık': [/Gürültü Engelleme|ANC/i, /^Pil \(saat\)/i, /^Bluetooth Versiyonu/i, /^Bluetooth$/i, /^Su\/Ter Direnci|^Su Geçirmezlik/i],
  'Akıllı Saat': [/^Pil \(saat\)/i, /^GPS/i, /^Su Geçirmezlik/i, /^Ekran Türü/i],
  'Televizyon': [/^Ekran \(inç\)/i, /^Ekran Türü/i, /^Yenileme Hızı/i, /^HDR/i],
  'Kamera': [/^Sensör Boyutu/i, /^Çözünürlük \(MP\)/i, /^Video/i]
};
function cardSpecEntries(p, limit){
  limit = limit || 3;
  const entries = Object.entries((p && p.specs) || {})
    .filter(([k, v]) => !/fiyat/i.test(k) && !specValueMissing(v));
  const picked = [];
  (CARD_SPEC_PRIORITY[p.cat] || []).forEach(re => {
    if(picked.length >= limit) return;
    const hit = entries.find(e => re.test(e[0]) && picked.indexOf(e) === -1);
    if(hit) picked.push(hit);
  });
  if(picked.length < limit){
    const noise = /genişlik|uzunluk|kalınlık|piksel|renk|konektör|güvenlik|bağlantı|hücresel|sim |flash|webcam|klavye|kamera sayısı|notu|ağırlı/i;
    entries.forEach(e => {
      if(picked.length >= limit || picked.indexOf(e) !== -1) return;
      if(noise.test(e[0]) || String(e[1]).length > 40) return;
      picked.push(e);
    });
  }
  return picked;
}

// ============================================================
// VERİ HİJYENİ (7 Ekim 2026) — AdSense "düşük değerli içerik" reddi sonrası.
//
// Toplu içe aktarılan ürünlerde veritabanındaki ham kayıt, ziyaretçiye
// gösterilmemesi gereken şeyler içeriyor:
//   - "Belirtilmemiş" / "Henüz doğrulanmadı" yer tutucuları (özellik değeri,
//     açıklama cümlesi ve hatta satın alma linki olarak),
//   - "Yeni Alanlar Notu" gibi editör içi not sütunları (ASIN, kaynak notu),
//   - yanlış sütuna kaymış paragraflar (ör. "Pil Kapasitesi (Wh)" hücresinde
//     ürün açıklaması, "İşlemci" hücresinde ürün başlığının tamamı),
//   - "kaynak listede belirtilen yapılandırmayı tanımlar" gibi, içe aktarma
//     betiğinin ürettiği şablon açıklama cümleleri.
// prepareProduct() bunları GÖSTERİM ÖNCESİNDE ayıklar. Veritabanındaki kayıt
// DEĞİŞMEZ; admin paneli ham veriyi görmeye devam eder (bkz. loadSharedProducts).
// Hem tarayıcıda hem build.js'te aynı fonksiyon çalışır — statik HTML ile
// tarayıcıda çizilen kartlar birbirini tutar.
// ============================================================
// 15 Aralık 2026: 'Doğrulama Durumu/Tarihi/Kaynağı' (628 üründe, iç kayıt alanı) ürün ve karşılaştırma tablolarında görünüyordu.
// Skor bu alanları kullanmaz (SCORE_FEATURES regex'leri ^ ile başlar); ham veri admin panelinde kalır.
const INTERNAL_SPEC_KEY_RE = /^(yeni alanlar notu|kaynak|kaynak notu|not|notlar|doğrulama notu|doğrulama durumu|doğrulama tarihi|doğrulama kayna[gğ][ıi]|asin)$/i;
const NUMERIC_UNIT_KEY_RE = /\((gb|tb|mb|wh|mah|w|mp|nit|mm|g|kg|hz|inç|ms|tops|ppi|saat)\)\s*$/i;

// Değer, bulunduğu sütuna ait olamayacak kadar bozuk mu? (hücre kayması)
function specValueBroken(key, value){
  const k = String(key || '').trim();
  const v = String(value == null ? '' : value).trim();
  if(!v) return false;
  // Sayısal birimli sütunda sayıyla başlamayan uzun metin ya da her hâlükârda paragraf
  if(NUMERIC_UNIT_KEY_RE.test(k) && ((v.length > 40 && !/^[\d~≈<>]/.test(v)) || v.length > 90)) return true;
  // İşlemci / ekran kartı sütununa ürün başlığının tamamı yazılmış
  if(/^([iİ]şlemci|ekran kartı)$/i.test(k) && (v.length > 70 || /dizüstü bilgisayar|taşınabilir bilgisayar|\bnotebook\b|\bssd\b/i.test(v))) return true;
  // Liste niteliğinde olmayan bir sütunda paragraf
  if(!/bağlantı noktaları|sensörler|video|güvenlik|kamera/i.test(k) && v.length > 180) return true;
  return false;
}

// Gösterime hazır özellik nesnesi: iç notlar, yer tutucular ve bozuk hücreler yok.
function sanitizeSpecs(specs){
  const out = {};
  Object.keys(specs || {}).forEach(k => {
    const v = specs[k];
    if(INTERNAL_SPEC_KEY_RE.test(String(k).trim())) return;
    if(specValueMissing(v)) return;
    if(specValueBroken(k, v)) return;
    // Gösterim: "12.0" / "256.00" → "12" / "256" (7 Aralık 2026). Yalnızca tam
    // sayı biçimindeki değerler; "6.7" gibi gerçek ondalıklar korunur. Admin paneli
    // ham veriyi gördüğü için veritabanındaki değer değişmez.
    if(typeof v === 'string' && /^\s*\d+\.0+\s*$/.test(v)){ out[k] = v.trim().replace(/\.0+$/, ''); return; }
    out[k] = v;
  });
  return out;
}

const BLURB_PLACEHOLDER_RE = /belirtilmemiş|henüz doğrulanmadı|bilinmiyor\b/i;
// İçe aktarma betiğinin ürettiği, bilgi taşımayan şablon cümlelerin izleri.
const BLURB_TEMPLATE_RE = /kaynak (liste|bilgi)|çok satanlar|yeni çıkanlar|listede (verildiği|yer aldığı)|bilgisi öne çıkıyor|belirgin teknik özellikleri|üzerinden değerlendirilebilir|değerlendirilebilecek bir|bilgisi sunuluyor|teknik ayrıntı|kullanım karakterini|olarak belirtiliyor|sistem belleğini belirliy|ana ekran bil|birlikte ele alındığında|bilgileri (kaynak|listede)|iletişim altyapısını|teknoversus'ta model adı/i;

function splitSentences(text){
  const t = String(text || '');
  const out = [];
  const re = /[.!?…]+["”')]*\s+(?=[A-ZÇĞİÖŞÜ0-9"“(])/g;
  let start = 0, m;
  while((m = re.exec(t))){
    // "12. Nesil", "2. Nesil" gibi sıra sayıları cümle sonu değildir.
    if(m[0].charAt(0) === '.' && /\d/.test(t.charAt(m.index - 1))) continue;
    out.push(t.slice(start, m.index + m[0].length).trim());
    start = m.index + m[0].length;
  }
  const rest = t.slice(start).trim();
  if(rest) out.push(rest);
  return out;
}

// "RAM (GB)": "16" → "16 GB RAM"; "İşlemci": "Apple M3" → "Apple M3 işlemci".
// Yalnızca ürünün KAYITLI özelliklerini cümleye döker; yeni bilgi üretmez.
function specPhrase(key, value){
  const k = String(key || '').trim();
  const v = String(value == null ? '' : value).trim();
  if(!v || /^(yok|hayır)$/i.test(v)) return '';
  const m = k.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  const label = (m ? m[1] : k).trim();
  const unit = m ? m[2].trim() : '';
  const isNum = /^[\d.,]+$/.test(v);
  let val = (unit && isNum) ? `${v} ${unit}` : v;
  if(/^depolama$/i.test(label) && isNum){
    const n = parseFloat(v.replace(',', '.'));
    val = (n >= 1024 && n % 1024 === 0) ? `${n / 1024} TB` : `${v} GB`;
  }
  if(/^(var|evet)$/i.test(v)) return label;
  if(/^[iİ]şlemci$/i.test(label)) return `${val} işlemci`;
  if(/^ekran kartı$/i.test(label)) return /graphics|grafik|entegre|paylaşımlı/i.test(val) ? val : `${val} ekran kartı`;
  if(/^ram$/i.test(label)) return `${val} RAM`;
  if(/^ekran türü$/i.test(label)) return `${val} ekran`;
  if(/^ekran$/i.test(label)) return `${val} ekran`;
  if(/^sensör boyutu$/i.test(label)) return `${val} sensör`;
  if(/^pil( kapasitesi)?$/i.test(label)) return `${val} pil`;
  // Genel durum: değer + (kısaltma değilse küçük harfle başlayan) etiket
  const lowered = label.split(' ').map(w => /^[A-ZÇĞİÖŞÜ0-9\/.-]{2,}$/.test(w) ? w : w.charAt(0).toLocaleLowerCase('tr-TR') + w.slice(1)).join(' ');
  return `${val} ${lowered}`;
}

// Ürünün öne çıkan (kategoriye göre öncelikli) özelliklerinden tek cümlelik özet.
function specSummary(p){
  const parts = cardSpecEntries(p, 5).map(e => specPhrase(e[0], e[1])).filter(Boolean);
  if(parts.length < 2) return '';
  const s = parts.join(', ');
  return s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1) + '.';
}

// Açıklama (blurb) temizliği:
// - Yer tutucu ya da içe aktarma şablonu izi taşıyan açıklama, ürünün kayıtlı
//   özelliklerinden üretilen kısa özetle değiştirilir (özet kurulamıyorsa
//   sorunlu cümleler atılır).
// - 500 karakter sınırında yarıda kesilmiş son cümle atılır.
function cleanBlurb(p){
  const raw = String((p && p.blurb) || '').replace(/\s+/g, ' ').trim();
  if(!raw) return '';
  if(BLURB_PLACEHOLDER_RE.test(raw) || BLURB_TEMPLATE_RE.test(raw)){
    const sum = specSummary(p);
    if(sum) return sum;
  }
  const sentences = splitSentences(raw).filter(s => !BLURB_PLACEHOLDER_RE.test(s) && !BLURB_TEMPLATE_RE.test(s));
  if(sentences.length > 1 && raw.length >= 400){
    const last = sentences[sentences.length - 1];
    if(!/[.!?]["”')]*$/.test(last) || /(\.\.\.|…|,\.)$/.test(last)) sentences.pop();
  }
  return sentences.join(' ').trim();
}

function prepareProduct(p){
  if(!p) return p;
  const q = Object.assign({}, p);
  q.specs = sanitizeSpecs(p.specs);
  // Fiyat anahtarı her zaman ilk sırada: kodun birçok yeri "adında fiyat geçen ilk
  // anahtarı" kullanıyor. jsonb anahtarları uzunluğa göre sıraladığı için 'Fiyat Notu'
  // ('12 GB + 512 GB … 134.999 TL' gibi sayı içeren metin) 'Fiyat (₺)'nin önüne geçip
  // fiyatı 12.512.135 ₺ gibi bozuyordu (12 Aralık 2026).
  if(q.specs && Object.prototype.hasOwnProperty.call(q.specs, 'Fiyat (₺)')){
    const ordered = { 'Fiyat (₺)': q.specs['Fiyat (₺)'] };
    Object.keys(q.specs).forEach(k => { if(k !== 'Fiyat (₺)') ordered[k] = q.specs[k]; });
    q.specs = ordered;
  }
  // Ham özellikler (numaralandırılamaz): YALNIZCA karşılaştırma çiftlerinin
  // seçimi için saklanır. Çift seçimi URL kalıcılığı gereği eski skor
  // formülüne ve o formülün gördüğü ham veriye bağlı (bkz.
  // lib/generate-comparisons.js legacyPairScores) — temizlenmiş veriyle
  // hesaplansaydı farklı çiftler çıkar, mevcut /karsilastir/ adresleri 404 olurdu.
  Object.defineProperty(q, 'rawSpecs', { value: p.rawSpecs || p.specs || {}, enumerable: false });
  const link = String(p.link || '').trim();
  q.link = /^https?:\/\//i.test(link) ? link : ''; // "Belirtilmemiş" gibi değerler link değildir
  q.blurb = cleanBlurb(q);
  return q;
}
function prepareProducts(list){ return (list || []).map(prepareProduct); }

function formatCardPrice(v){const s=String(v==null?'':v).trim();if(!/^[\d.,]+$/.test(s))return s;const t=/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)?s.replace(/\./g,'').replace(',','.'):s.replace(',','.');const n=parseFloat(t);if(!isFinite(n)||n<=0)return s;return Math.round(n).toLocaleString('tr-TR')+' TL';}
function cardHTML(p, opts){
  opts = opts || {};
  const newIds = opts.newIds instanceof Set ? opts.newIds : new Set(Array.isArray(opts.newIds) ? opts.newIds : []);
  const reasons = opts.reasons;
  const color = colorFor(p.cat);
  const priceEntries = Object.entries(p.specs || {}).filter(([k]) => /fiyat/i.test(k));
  const otherSpecs = cardSpecEntries(p, 3);
  const isFav = favorites.includes(p.id);
  const s = scores[p.id];
  const priceText = priceEntries.length ? formatCardPrice(priceEntries[0][1]) : 'Fiyat bilgisi yok';
  const rating = (typeof ratingsSummary !== 'undefined' && ratingsSummary[p.id]) ? ratingsSummary[p.id] : null;
  const reasonsHTML = (Array.isArray(reasons) && reasons.length)
    ? `<div class="card-reasons" onclick="event.stopPropagation()">
        <div class="card-reasons-title">Neden öneriyoruz?</div>
        ${reasons.map(r => `<div class="card-reason-item">✓ ${r}</div>`).join('')}
      </div>`
    : '';
  return `
  <div class="card">
    ${newIds.has(p.id) ? '<span class="badge-new">YENİ</span>' : ''}
    <button class="fav-btn" onclick="event.stopPropagation(); toggleFavorite('${p.id}')" aria-label="${p.name} ürününü favorilere ekle" title="Favorilere ekle">${heartIcon(isFav)}</button>
    <div class="card-icon" style="background:${color}22;color:${color};">
      <svg width="24" height="24" viewBox="0 0 24 24">${ICONS[p.cat]||''}</svg>
    </div>
    <div class="card-cat">${p.cat}${releaseLabel(p.addedAt) ? ' · ' + releaseLabel(p.addedAt) : ''}</div>
    <a class="card-name" href="${productUrl(p)}">${p.name}</a>
    <div class="card-score-price">
      ${s!=null ? `<span class="card-score" style="color:${scoreColor(s)};">${s}<small>/100</small></span>` : `<span class="card-score card-score-empty">—</span>`}
      <span class="card-price${priceEntries.length?'':' card-price-empty'}">${priceText}</span>
    </div>
    ${rating ? `<div class="card-rating" style="font-size:12px;color:var(--ink-soft);margin:-2px 0 4px;">★ ${rating.average} (${rating.count})</div>` : ''}
    <div class="card-blurb">${p.blurb||''}</div>
    <div class="card-specs">${otherSpecs.map(([k,v])=>`<span class="spec-pill">${k}: ${v}</span>`).join('')}</div>
    ${reasonsHTML}
    <div class="card-actions">
      <a class="btn-card-primary" href="${productUrl(p)}">İncele →</a>
      <label class="compare-check" onclick="event.stopPropagation()">
        <input type="checkbox" aria-label="${p.name} ürününü karşılaştırmaya ekle" ${selected.has(p.id)?'checked':''} onchange="toggleSelect('${p.id}')" />
        Karşılaştır
      </label>
    </div>
    <div class="card-foot">
      <span class="view-count">${viewCounts[p.id] ? viewCounts[p.id]+' görüntülenme' : ''}</span>
      <a class="buy-link" href="${affiliateLink(p)}" target="_blank" rel="noopener noreferrer sponsored" onclick="event.stopPropagation()">Satın Al →</a>
    </div>
  </div>`;
}

// ============================================================
// Ürün detay sayfaları (urun/*.html) için slug/URL yardımcıları
// ============================================================
function slugify(name){
  const trMap = {'ı':'i','İ':'i','ş':'s','Ş':'s','ğ':'g','Ğ':'g','ü':'u','Ü':'u','ö':'o','Ö':'o','ç':'c','Ç':'c'};
  return name
    .split('').map(ch => trMap[ch] !== undefined ? trMap[ch] : ch).join('')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/[^a-z0-9]+/g,'-')
    .replace(/^-+|-+$/g,'');
}

function productSlug(p){
  return `${slugify(p.name)}-${p.id}`;
}

function productUrl(p){
  return `urun/${productSlug(p)}.html`;
}

// Amazon Ortaklık (Associates) affiliate linki üretir — StoreID: teknoversus-21.
// Ürünün gerçek Amazon ürün linki (p.link) varsa ona ?/&tag= ekler;
// yoksa ürün adıyla Amazon arama sonucuna affiliate tag'i ekleyerek yönlendirir.
// urun/*.html (generate-site.js) ve karsilastir/*.html (generate-comparisons.js)
// sayfaları bu mantığın aynısını build sırasında zaten uyguluyor — bu fonksiyon
// index.html / category.js gibi istemci tarafında canlı render edilen kartlar içindir.
const AMAZON_AFFILIATE_TAG = 'teknoversus-21';
function amazonProductUrl(p){
  const raw = (p && p.link ? String(p.link) : '').trim();
  if(!raw) return null;
  try{
    const u = new URL(raw);
    if(/(^|\.)amazon\.com\.tr$/i.test(u.hostname)){
      u.searchParams.set('tag', AMAZON_AFFILIATE_TAG);
      return u.toString();
    }
  }catch(e){}
  return null;
}

function affiliateLink(p){
  if(!p) return '';
  return amazonProductUrl(p)
    || `https://www.amazon.com.tr/s?k=${encodeURIComponent(p.name)}&tag=${AMAZON_AFFILIATE_TAG}`;
}

function affiliateLabel(p){
  return amazonProductUrl(p) ? "Amazon'da Satın Al →" : "Amazon'da Fiyatını Gör →";
}

// Son gezilenler şeridini verilen container'a basar.
// Ürün detay sayfaları (urun/ altında) ile kök sayfalar farklı göreli yol
// gerektirdiği için location.pathname'e bakarak "urun/" ön ekini ayarlar.
async function renderRecentlyViewedInto(containerId, allProducts, excludeId){
  const container = document.getElementById(containerId);
  if(!container) return;
  const insideUrunFolder = location.pathname.includes('/urun/');
  const ids = (await getRecentlyViewed()).filter(id => id !== excludeId);
  const byId = {}; allProducts.forEach(p => byId[p.id] = p);
  const items = ids.map(id => byId[id]).filter(Boolean).slice(0,6);
  if(!items.length){ container.innerHTML = ''; return; }
  container.innerHTML = '<h2 style="font-size:14px;margin:14px 0 8px;color:var(--ink-soft);">Son gezdiklerin</h2>' +
    '<div class="recent-strip">' +
    items.map(p => {
      const href = insideUrunFolder ? productSlug(p) + '.html' : productUrl(p);
      return `<a href="${href}"><div style="font-weight:700;margin-bottom:3px;">${p.name}</div><div style="color:var(--ink-soft);">${p.cat}</div></a>`;
    }).join('') +
    '</div>';
}

// ---- PWA: Service Worker kaydı ----
// typeof kontrolleri: shared.js hem tarayıcıda hem build.js'nin Node.js VM
// ortamında (helpers çıkarmak için) çalıştırılıyor — o ortamda navigator/
// window gerçek tarayıcı nesneleri değil, bu yüzden koşulsuz çağrı build'i
// bozar.
// Service worker kaydı artık pwa.js'te (tüm sayfalara build sırasında eklenir,
// kökten '/sw.js' olarak kaydeder — eski göreli yol /karsilastir/ ve
// /haberler/ altında yanlış adrese gidiyordu).

// ============================================================
// 28 Eylül 2026: hosting WAF'ı bazı yanıtları (dosya boyutundan bağımsız,
// büyük ihtimalle sayfa yüklenirken oluşan eşzamanlı istek yoğunluğuna bağlı
// olarak) ARA SIRA KESİYOR — bu da shared.js'in yarım inmesine ve
// cardHTML/CATS gibi dosya sonuna yakın tanımların hiç çalışmamasına yol
// açabiliyor. Bu satıra ulaşıldıysa dosya SONUNA KADAR eksiksiz çalıştı
// demektir — sayfa sonundaki bütünlük kontrolü bunu kullanır.
if(typeof window !== 'undefined'){
  window.__tvLoaded = window.__tvLoaded || {};
  window.__tvLoaded.shared = true;
}
