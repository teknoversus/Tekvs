// ============================================================
// TeknoVersus, tek kategori sayfası motoru
// Her kategori sayfası (telefon.html, dizustu.html, ...) bu dosyayı
// shared.js'den SONRA yükler ve öncesinde şu değişkeni tanımlar:
//   const CATEGORY_FIXED = 'Telefon';
// ============================================================

const SLUG_MAP = {
  'Telefon':'telefon', 'Dizüstü':'dizustu', 'Kulaklık':'kulaklik',
  'Kamera':'kamera', 'Akıllı Saat':'akilli-saat', 'Tablet':'tablet',
  'Televizyon':'televizyon'
};

let products = [];
let scores = {};
let favorites = [];
let viewCounts = {};
let selected = new Set();
let favOnly = false;
let sortMode = 'date_desc';
let searchIds = null;
let currentPage = 1;
const PAGE_SIZE = 24;
let lastSearchCriteria = null; // Faz 6B: gerekçe motoru için, index.html ile aynı mekanizma
let detailChart = null;

// Faz 14: fiyat aralığı + marka filtreleri. HTML'deki #priceMinInput,
// #priceMaxInput, #brandFilterChips, applyPriceFilter()/clearAllFilters()
// onclick'leri zaten vardı ama arkalarında hiçbir implementasyon yoktu
// (çağrıldıklarında sessizce "function is not defined" hatası veriyorlardı) —
// burada gerçek işlevleri eklendi.
let priceMin = null;
let priceMax = null;
let activeBrands = new Set();

// Faz 14: kart/tablo görünüm anahtarı. Tablo, aynı filtrelenmiş/sıralanmış
// veriyi (mevcut sortSelect + fiyat/marka filtreleri) tablo halinde gösterir —
// ayrı bir sıralama/filtre motoru YOK, tek kaynak (`render()`daki `base`)
// korunuyor.
let viewMode = 'grid';
// 26 Aralık 2026: bütçe düğmeleri + hızlı süzgeçler (kategori-kart.js). Eski HTML'de öğeler yoksa sessizce atlanır.
let aktifButce = null;
let hizli = new Set();
let butunMarkalar = false;
const KK_VAR = typeof kategoriKartHTML === 'function';
function puanDetay(p){ return (SCORE_DETAILS_CACHE && SCORE_DETAILS_CACHE.out[p.id]) || {}; }

// 30 Aralık 2026: yalnızca bu kategorinin kataloğu indirilir. Paylaşılan karşılaştırma bağlantısında
// başka kategoriden ürün varsa ya da dosya yoksa tüm katalog kullanılır.
async function kategoriUrunleri(){
  try{
    const r = await fetch(`/assets/urunler-${SLUG_MAP[CATEGORY_FIXED]}.json`);
    const l = r.ok ? await r.json() : null;
    if(Array.isArray(l) && l.length){
      const istenen = (new URLSearchParams(location.search).get('compare') || '').split(',').filter(Boolean);
      const var_ = new Set(l.map(p => p.id));
      if(istenen.every(id => var_.has(id))) return prepareProducts(l);
    }
  }catch(e){ /* tüm kataloğa düş */ }
  return loadSharedProducts();
}
// "Son gezdiklerin" başka kategorilerden ürün de gösterir; yalnızca gerekince ad listesi indirilir.
async function sonGezilenler(){
  let liste = products;
  const var_ = new Set(products.map(p => p.id));
  if((await getRecentlyViewed()).some(id => !var_.has(id))){
    try{
      const r = await fetch('/assets/urunler-ad.json');
      if(r.ok) liste = products.concat((await r.json()).filter(x => !var_.has(x[0])).map(x => ({ id: x[0], name: x[1], cat: x[2] })));
    }catch(e){}
  }
  return renderRecentlyViewedInto('recentlyViewedStrip', liste, null);
}

async function init(){
  // 2 Ekim 2026: HER adım kendi try/catch'inde, veri yükleme adımları da
  // dahil. Hosting WAF'ı bu sayfanın bağımlı scriptlerinden birini (shared.js,
  // product-filter.js, ...) ara sıra kesiyor; kesinti NEREYE denk gelirse
  // gelsin (brandFor, cardHTML, computeScores, getFavorites, hangisi
  // tanımsız kalırsa), o fonksiyonu çağıran adım artık SADECE kendini
  // durduruyor, diğer BAĞIMSIZ adımlar yine de çalışıyor. Önceden TEK bir
  // yakalanmamış hata init()'in TAMAMINI durduruyordu.
  try{ products = await kategoriUrunleri(); }catch(e){ console.error('kategoriUrunleri() başarısız:', e); products = products || []; }
  // Uzun işi parçalara böl: tarayıcı aralarda dokunuşa ve çizime yanıt verebilsin (29 Aralık 2026).
  const nefes = () => new Promise(r => setTimeout(r));
  await nefes();
  try{ scores = computeScores(products); }catch(e){ console.error('computeScores() başarısız:', e); scores = scores || {}; }
  await nefes();
  try{ favorites = await getFavorites(); }catch(e){ console.error('getFavorites() başarısız:', e); favorites = favorites || []; }
  try{ handleShareLinkFromURL(); }catch(e){ console.error('handleShareLinkFromURL() başarısız:', e); }
  // Varsayılan sıralama HTML'deki seçimden gelir; tarayıcının hatırladığı eski seçim de geçerlidir.
  try{ const ss = document.getElementById('sortSelect'); if(ss && ss.value) sortMode = ss.value; }catch(e){}
  try{ renderButce(); renderHizli(); }catch(e){ console.error('bütçe/süzgeç başarısız:', e); }
  try{ renderCatNav(); }catch(e){ console.error('renderCatNav() başarısız:', e); }
  try{ renderBrandChips(); }catch(e){ console.error('renderBrandChips() başarısız:', e); }
  try{ injectViewToggle(); }catch(e){ console.error('injectViewToggle() başarısız:', e); }
  try{ injectFinder(); }catch(e){ console.error('injectFinder() başarısız:', e); }
  // 15 Aralık 2026: menüdeki "Bulucu" artık aynı sayfaya `?finder=1` ile dönüyor;
  // JS bağlantıyı yakalayamadan tıklanırsa sayfa bu parametreyle yeniden açılır.
  try{ if(new URLSearchParams(location.search).get('finder') === '1'){ openFinder(); try{ history.replaceState(null, '', location.pathname + location.hash); }catch(e){} } }catch(e){ console.error('finder=1 otomatik açılış başarısız:', e); }
  await nefes();
  try{ render(); }catch(e){ console.error('render() başarısız:', e); }
  sonGezilenler().catch(e => console.error('sonGezilenler() başarısız:', e));
}

// ============================================================
// Faz 14: Ürün Bulucu (mini anket). index.html'deki "Bana Uygun Ürünü Bul"
// akışıyla AYNI mantık (bütçe terzili + öncelik sıralaması), kategori
// sayfasında kategori zaten sabit olduğu için 1. adım (kategori seçimi)
// atlanıyor, doğrudan bütçe sorusuyla başlıyor. Önceden kategori
// sayfalarındaki "Bulucu" linki kullanıcıyı index.html'e yönlendirip
// kategori bağlamını kaybettiriyordu (index.html?finder=1 kategori
// bilgisi taşımıyordu), artık sayfadan hiç çıkmadan, doğrudan bu
// kategorinin ürünleri arasında çalışıyor.
// ============================================================
let finderState = { budget: null, priority: null };

// ============================================================
// 15 Aralık 2026: ortak pencere (dialog) yardımcıları, Karşılaştırma
// (#cmpOverlay) ve Bulucu (#finderOverlay) için. Açılışta role="dialog",
// aria-modal, aria-labelledby; odak içeri taşınır, Tab içeride tutulur,
// Esc / karartmaya tıklama kapatır, kapanınca odak açan öğeye döner, arka
// sayfa kaydırması kilitlenir. Kategori HTML'leri DEĞİŞTİRİLMEDEN, JS ile.
// ============================================================
function tvEsc(v){
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const TV_FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
let tvDialogStack = []; // [{overlay, box, opener, onClose}], en üstteki son eleman
let tvBodyOverflowPrev = '';

function tvVisibleFocusables(box){
  return [...box.querySelectorAll(TV_FOCUSABLE)].filter(el => el.getClientRects().length > 0);
}

function tvOpenDialog(overlay, onClose){
  if(!overlay) return;
  if(tvDialogStack.some(d => d.overlay === overlay)) return; // zaten açık: açanı yeniden kaydetme
  const box = overlay.querySelector('.modal, .finder-box') || overlay.firstElementChild || overlay;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  const title = box.querySelector('h1, h2, h3, h4');
  if(title){
    if(!title.id) title.id = (overlay.id || 'tvDialog') + 'Title';
    box.setAttribute('aria-labelledby', title.id);
  }
  if(!box.hasAttribute('tabindex')) box.setAttribute('tabindex', '-1'); // odaklanacak öğe yoksa yedek
  box.querySelectorAll('.modal-close').forEach(b => {
    if(!b.hasAttribute('aria-label')) b.setAttribute('aria-label', 'Kapat');
    if(!b.hasAttribute('type')) b.setAttribute('type', 'button');
  });
  if(!overlay.dataset.tvDialogBound){
    overlay.dataset.tvDialogBound = '1';
    // Basış da karartmada başlamış olmalı: pencerede metin seçip fareyi dışarıda bırakmak kapatmasın.
    let downOnOverlay = false;
    overlay.addEventListener('mousedown', e => { downOnOverlay = e.target === overlay; });
    overlay.addEventListener('click', e => {
      if(e.target !== overlay || !downOnOverlay) return;
      const d = tvDialogStack.find(x => x.overlay === overlay);
      if(d) d.onClose();
    });
  }
  if(!tvDialogStack.length){
    tvBodyOverflowPrev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  tvDialogStack.push({ overlay, box, opener: document.activeElement, onClose });
  const first = box.querySelector('.modal-close') || tvVisibleFocusables(box)[0] || box;
  try{ first.focus(); }catch(e){}
}

function tvCloseDialog(overlay){
  const i = tvDialogStack.findIndex(d => d.overlay === overlay);
  if(i < 0) return;
  const d = tvDialogStack.splice(i, 1)[0];
  if(!tvDialogStack.length) document.body.style.overflow = tvBodyOverflowPrev;
  const op = d.opener;
  if(op && op !== document.body && document.contains(op) && typeof op.focus === 'function'){
    try{ op.focus(); }catch(e){}
  }
}

document.addEventListener('keydown', e => {
  if(!tvDialogStack.length) return; // pencere kapalıyken hiçbir şey yapma
  const top = tvDialogStack[tvDialogStack.length - 1];
  if(e.key === 'Escape' || e.key === 'Esc'){
    e.preventDefault();
    top.onClose();
    return;
  }
  if(e.key !== 'Tab') return;
  const items = tvVisibleFocusables(top.box);
  if(!items.length){ e.preventDefault(); top.box.focus(); return; }
  const first = items[0], last = items[items.length - 1];
  const act = document.activeElement;
  const inside = top.box.contains(act);
  if(e.shiftKey){
    if(!inside || act === first || act === top.box){ e.preventDefault(); last.focus(); }
  } else {
    if(!inside || act === last){ e.preventDefault(); first.focus(); }
  }
});

function injectFinder(){
  if(document.getElementById('finderOverlay')) return;
  const overlay = document.createElement('div');
  overlay.className = 'finder-overlay';
  overlay.id = 'finderOverlay';
  overlay.innerHTML = `
  <div class="finder-box">
    <div class="modal-head" style="margin-bottom:10px;">
      <h3 id="finderTitle">${tvEsc(CATEGORY_FIXED)}, Bana Uygun Ürünü Bul</h3>
      <button type="button" class="modal-close" aria-label="Kapat" onclick="closeFinder()">×</button>
    </div>
    <div class="finder-step active" data-step="2" tabindex="-1">
      <p style="font-size:13.5px;color:var(--ink-soft);margin-bottom:14px;">Bütçen nasıl?</p>
      <button class="finder-opt" onclick="finderSetBudget('low')">Uygun fiyatlı, bütçe öncelikli</button>
      <button class="finder-opt" onclick="finderSetBudget('mid')">Orta seviye, dengeli</button>
      <button class="finder-opt" onclick="finderSetBudget('high')">Bütçe önemli değil, en iyisi</button>
    </div>
    <div class="finder-step" data-step="3" tabindex="-1">
      <p style="font-size:13.5px;color:var(--ink-soft);margin-bottom:14px;">Senin için en önemlisi ne?</p>
      <button class="finder-opt" onclick="finderSetPriority('score')">Genel fiyat/performans</button>
      <button class="finder-opt" onclick="finderSetPriority('new')">En güncel model</button>
      <button class="finder-opt" onclick="finderSetPriority('popular')">En çok tercih edilen</button>
    </div>
    <div class="finder-step" data-step="4" tabindex="-1">
      <p style="font-size:13.5px;color:var(--ink-soft);margin-bottom:14px;">Sana en uygun olanlar:</p>
      <div id="finderResults"></div>
      <button class="btn btn-outline" style="margin-top:6px;" onclick="resetFinder()">Baştan başla</button>
    </div>
  </div>`;
  document.body.appendChild(overlay);

  // Sayfadaki "Bulucu" linkini yakalayıp yerinde açılan bu anketle değiştir —
  // kategori bağlamı korunur. Yeni href `?finder=1` (lib/site-chrome.js), eski
  // `index.html?finder=1` de henüz yeniden üretilmemiş sayfalar için yakalanıyor.
  document.querySelectorAll('a[href="index.html?finder=1"], a[href="?finder=1"]').forEach(a => {
    if(!a.hasAttribute('aria-haspopup')) a.setAttribute('aria-haspopup', 'dialog');
    a.addEventListener('click', e => { e.preventDefault(); openFinder(); });
  });
}

function openFinder(){
  const overlay = document.getElementById('finderOverlay');
  if(!overlay) return;
  finderState = { budget: null, priority: null };
  goToFinderStep(2);
  overlay.classList.add('open');
  tvOpenDialog(overlay, closeFinder);
}
function closeFinder(){
  const overlay = document.getElementById('finderOverlay');
  if(!overlay) return;
  overlay.classList.remove('open');
  tvCloseDialog(overlay);
}
function resetFinder(){
  openFinder();
  // Bulucu zaten açıkken "Baştan başla": odağı 1. adıma taşı (gizlenen düğmede kalmasın).
  const step = document.querySelector('#finderOverlay .finder-step.active');
  if(step) step.focus();
}

function goToFinderStep(n){
  let active = null;
  document.querySelectorAll('.finder-step').forEach(el => {
    const on = el.getAttribute('data-step') == n;
    el.classList.toggle('active', on);
    if(on) active = el;
  });
  // Adım değişince tıklanan düğme gizlenir ve odak body'ye düşerdi; açık
  // pencerede odağı yeni adımın kendisine taşı (ekran okuyucu soruyu okur).
  const overlay = document.getElementById('finderOverlay');
  if(active && overlay && overlay.classList.contains('open') && overlay.contains(document.activeElement)) active.focus();
}

function finderSetBudget(b){ finderState.budget = b; goToFinderStep(3); }

async function finderSetPriority(p){
  finderState.priority = p;
  goToFinderStep(4);

  let pool = categoryProducts();

  if(finderState.budget && pool.length >= 3){
    const withPrice = pool.map(prod => ({ p: prod, val: parsePrice(prod) }))
      .filter(x => x.val != null).sort((a,b) => a.val - b.val);
    if(withPrice.length >= 3){
      const third = Math.ceil(withPrice.length/3);
      let slice;
      if(finderState.budget === 'low') slice = withPrice.slice(0, third);
      else if(finderState.budget === 'high') slice = withPrice.slice(-third);
      else slice = withPrice.slice(third, withPrice.length-third).length ? withPrice.slice(third, withPrice.length-third) : withPrice;
      pool = slice.map(x => x.p);
    }
  }

  let sorted;
  if(finderState.priority === 'new'){
    sorted = [...pool].sort((a,b) => new Date(b.addedAt)-new Date(a.addedAt));
  } else if(finderState.priority === 'popular'){
    const counts = await getAllViewCounts(pool);
    sorted = [...pool].sort((a,b) => (counts[b.id]||0)-(counts[a.id]||0));
  } else {
    sorted = [...pool].sort((a,b) => (scores[b.id]||0)-(scores[a.id]||0));
  }

  const results = sorted.slice(0,3);
  const box = document.getElementById('finderResults');
  if(!results.length){
    box.innerHTML = '<p style="font-size:13px;color:var(--ink-soft);">Bu kritere uyan ürün bulunamadı, biraz daha geniş seçim dene.</p>';
    return;
  }
  box.innerHTML = results.map(p => `
    <a class="finder-result-card" href="${tvEsc(productUrl(p))}">
      <div style="font-weight:700;font-size:14.5px;">${tvEsc(p.name)}</div>
      <div style="font-size:12px;color:var(--ink-soft);margin-top:2px;">${tvEsc(p.cat)}${scores[p.id]!=null ? ' · Fiyat/Performans: '+tvEsc(scores[p.id]) : ''}</div>
    </a>`).join('');
}

function categoryProducts(){
  return products.filter(p => !p.upcoming && p.cat === CATEGORY_FIXED);
}

function renderBrandChips(){
  const el = document.getElementById('brandFilterChips');
  if(!el) return;
  const say = {};
  categoryProducts().forEach(p => { const b = brandFor(p); say[b] = (say[b] || 0) + 1; });
  if(el.dataset.liste){
    // Çok modelli markalar üstte; seçili markalar her zaman görünür.
    const hepsi = Object.keys(say).sort((a,b) => say[b] - say[a] || a.localeCompare(b,'tr'));
    const gor = butunMarkalar ? hepsi : hepsi.filter((b,i) => i < 8 || activeBrands.has(b));
    el.innerHTML = gor.map(b => `<label class="s"><input type="checkbox" value="${tvEsc(b)}"${activeBrands.has(b)?' checked':''} onchange="toggleBrand(this.value)"/>${tvEsc(b)}<span>${say[b]}</span></label>`).join('')
      + (hepsi.length > 8 ? `<button type="button" class="hep" aria-expanded="${butunMarkalar}" onclick="butunMarkalar=!butunMarkalar;renderBrandChips()">${butunMarkalar ? 'Daha az göster' : `Bütün markalar (${hepsi.length})`}</button>` : '');
    return;
  }
  const brands = Object.keys(say).sort((a,b)=>a.localeCompare(b,'tr'));
  el.innerHTML = brands.map(b => `<button type="button" class="chip-filter${activeBrands.has(b)?' active':''}" onclick="toggleBrand('${b.replace(/'/g,"\\'")}')">${b}</button>`).join('');
}

function renderButce(){
  const el = document.getElementById('butceSecim');
  if(el && KK_VAR) el.innerHTML = kkButceHTML(CATEGORY_FIXED, categoryProducts(), aktifButce);
}
// Aynı düğmeye ikinci kez basmak seçimi kaldırır.
function butceSec(i){
  const b = KK_VAR ? kkBantlar(CATEGORY_FIXED, categoryProducts())[i] : null;
  if(!b) return;
  aktifButce = aktifButce === i ? null : i;
  priceMin = aktifButce == null || !b.min ? null : b.min + 0.01;
  priceMax = aktifButce == null ? null : b.max;
  const mn = document.getElementById('priceMinInput'), mx = document.getElementById('priceMaxInput');
  if(mn) mn.value = aktifButce == null || !b.min ? '' : b.min;
  if(mx) mx.value = aktifButce == null || b.max == null ? '' : b.max;
  currentPage = 1;
  renderButce();
  const d = document.querySelectorAll('#butceSecim button')[i]; if(d) d.focus();
  render();
}
function renderHizli(){
  const el = document.getElementById('hizliSuzgec');
  if(!el || !KK_VAR) return;
  const l = categoryProducts();
  el.innerHTML = '<legend>Ne önemli?</legend>' + (KK_HIZLI[CATEGORY_FIXED] || []).map(([ad, sina], i) => `<label class="s"><input type="checkbox"${hizli.has(i)?' checked':''} onchange="hizliSec(${i})"/>${tvEsc(ad)}<span>${l.filter(sina).length}</span></label>`).join('');
}
function hizliSec(i){ if(hizli.has(i)) hizli.delete(i); else hizli.add(i); currentPage = 1; render(); }
function suzgecAc(btn){
  const el = document.getElementById('suzgecler'); if(!el) return;
  const acik = el.classList.toggle('acik'); btn.setAttribute('aria-expanded', acik); btn.textContent = acik ? 'Filtreleri kapat' : 'Filtrele';
}

function toggleBrand(brand){
  if(activeBrands.has(brand)) activeBrands.delete(brand); else activeBrands.add(brand);
  currentPage = 1;
  renderBrandChips();
  render();
}

function applyPriceFilter(){
  const minV = parseFloat(document.getElementById('priceMinInput').value);
  const maxV = parseFloat(document.getElementById('priceMaxInput').value);
  priceMin = isNaN(minV) ? null : minV;
  priceMax = isNaN(maxV) ? null : maxV;
  aktifButce = null; renderButce();
  currentPage = 1;
  render();
}

function clearAllFilters(){
  priceMin = null; priceMax = null; aktifButce = null; hizli.clear();
  activeBrands.clear();
  favOnly = false;
  searchIds = null;
  lastSearchCriteria = null;
  currentPage = 1;
  const minEl = document.getElementById('priceMinInput'); if(minEl) minEl.value = '';
  const maxEl = document.getElementById('priceMaxInput'); if(maxEl) maxEl.value = '';
  const favBtn = document.getElementById('favToggle'); if(favBtn){ favBtn.classList.remove('active'); if('checked' in favBtn) favBtn.checked = false; }
  const searchInput = document.getElementById('searchInput'); if(searchInput) searchInput.value = '';
  const statusEl = document.getElementById('searchStatus'); if(statusEl) statusEl.innerHTML = '';
  renderButce(); renderHizli();
  renderBrandChips();
  render();
}

// Kart gridinin hemen üstüne "Kart / Tablo" görünüm anahtarı ve tablonun
// kendi konteynerini ekler, 7 kategori sayfasının statik HTML'i elle
// DEĞİŞTİRİLMEDEN (her sayfada birebir aynı olduğu için tek noktadan,
// JS'ten) enjekte edilir.
function injectViewToggle(){
  const grid = document.getElementById('mainGrid');
  if(!grid || document.getElementById('viewToggle')) return;
  const toggle = document.createElement('div');
  toggle.id = 'viewToggle';
  toggle.style.cssText = 'display:flex;gap:6px;margin:10px 0;';
  toggle.innerHTML = `
    <button type="button" class="btn btn-outline btn-sm active" id="viewToggleGrid" onclick="setViewMode('grid')">▦ Kart</button>
    <button type="button" class="btn btn-outline btn-sm" id="viewToggleTable" onclick="setViewMode('table')">☰ Tablo</button>
  `;
  grid.parentNode.insertBefore(toggle, grid);
  const tableWrap = document.createElement('div');
  tableWrap.id = 'tableView';
  tableWrap.style.display = 'none';
  tableWrap.style.overflowX = 'auto';
  grid.parentNode.insertBefore(tableWrap, grid.nextSibling);
}

function setViewMode(mode){
  viewMode = mode;
  document.getElementById('viewToggleGrid').classList.toggle('active', mode==='grid');
  document.getElementById('viewToggleTable').classList.toggle('active', mode==='table');
  document.getElementById('viewToggleGrid').setAttribute('aria-pressed', mode==='grid');
  document.getElementById('viewToggleTable').setAttribute('aria-pressed', mode==='table');
  document.getElementById('mainGrid').style.display = mode==='grid' ? '' : 'none';
  document.getElementById('tableView').style.display = mode==='table' ? '' : 'none';
  render();
}

// Tablodaki tüm ürünlerin spec sütunlarının birleşimini değil, kategori
// genelinde en yaygın (en çok üründe dolu) ilk birkaç spec'i seçer, aksi
// halde tablo çok geniş/boş hücre dolu olurdu.
function topSpecKeys(list, n){
  const counts = {};
  list.forEach(p => Object.keys(p.specs||{}).forEach(k => {
    if(/fiyat/i.test(k)) return;
    counts[k] = (counts[k]||0) + 1;
  }));
  return Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,n).map(x=>x[0]);
}

// Liste görünümü: sütun başlığı sıralama seçimini değiştirir (ayrı bir sıralama motoru yok).
function kkTablo(list){
  const bas = (ad, mod, ters) => { const a = sortMode === mod || sortMode === ters; return `<th scope="col"${a ? ` aria-sort="${sortMode === 'price_asc' ? 'ascending' : 'descending'}"` : ''}><button type="button" onclick="siralaBaslik('${mod}','${ters || ''}')">${ad}${a ? (sortMode === 'price_asc' ? ' ↑' : ' ↓') : ''}</button></th>`; };
  const sut = KK_SUTUN[CATEGORY_FIXED] || [], hucre = (n, t) => `<td class="pu"><strong>${n == null ? 'yok' : Math.round(n)}</strong><span class="kk-cubuk" aria-hidden="true"><b class="${t}" style="width:${n == null ? 0 : Math.round(n)}%"></b></span></td>`;
  return `<table class="kk-tablo"><thead><tr><th scope="col">Model</th>${bas('Fiyat', 'price_asc', 'price_desc')}${sut.map(([ad]) => `<th scope="col">${ad}</th>`).join('')}${bas('Performans', 'perf_desc')}${bas('Fiyat/performans', 'score_desc')}</tr></thead><tbody>${list.map(p => {
    const f = parsePrice(p);
    return `<tr><th scope="row"><div class="m"><input type="checkbox" aria-label="${tvEsc(p.name)} ürününü karşılaştırmaya ekle"${selected.has(p.id) ? ' checked' : ''} onchange="toggleSelect('${p.id}')"/><span class="kk-kucuk">${kkGorsel(p, false, true)}</span><span><a href="${productUrl(p)}">${tvEsc(p.name)}</a><small>${tvEsc(kkOzet(p))}</small></span></div></th><td class="fiy">${f != null ? kkBin(f) + ' TL' : 'Yok'}</td>${sut.map(([, al]) => `<td>${tvEsc(al(p)) || 'Bilinmiyor'}</td>`).join('')}${hucre(puanDetay(p).perf, 'p')}${hucre(scores[p.id], 'f')}</tr>`; }).join('')}</tbody></table>`;
}
function siralaBaslik(mod, ters){
  sortMode = sortMode === mod && ters ? ters : mod;
  const s = document.getElementById('sortSelect'); if(s) s.value = sortMode;
  currentPage = 1; render();
}

function renderTable(list){
  const el = document.getElementById('tableView');
  if(!el) return;
  if(!list.length){ el.innerHTML = ''; return; }
  if(KK_VAR){ el.innerHTML = kkTablo(list); return; }
  const specKeys = topSpecKeys(list, 3);
  const rows = list.map(p => {
    const price = parsePrice(p);
    return `<tr onclick="openDetail('${p.id}')" style="cursor:pointer;">
      <td style="padding:8px 10px 8px 0;font-weight:600;">${p.name}</td>
      <td style="padding:8px 10px;font-family:'Inter',sans-serif;white-space:nowrap;">${price ? price.toLocaleString('tr-TR')+' ₺' : '—'}</td>
      <td style="padding:8px 10px;font-family:'Inter',sans-serif;color:${scoreColor(scores[p.id]||0)};">${scores[p.id] ?? '—'}</td>
      ${specKeys.map(k => `<td style="padding:8px 10px;font-size:12.5px;color:var(--ink-soft);">${(p.specs||{})[k] ?? '—'}</td>`).join('')}
    </tr>`;
  }).join('');
  el.innerHTML = `<table class="detail-specs-table" style="width:100%;min-width:520px;">
    <thead><tr style="text-align:left;border-bottom:1.5px solid var(--line-strong);">
      <th style="padding:8px 10px 8px 0;">Ürün</th>
      <th style="padding:8px 10px;">Fiyat</th>
      <th style="padding:8px 10px;">Skor</th>
      ${specKeys.map(k => `<th style="padding:8px 10px;">${k}</th>`).join('')}
    </tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}

function renderCatNav(){
  const el = document.getElementById('catChipsNav');
  if(!el) return;
  const all = `<a class="chip-filter" href="index.html#kategoriler">Tümü</a>`;
  const rest = CATS.map(c => `<a class="chip-filter ${c===CATEGORY_FIXED?'active':''}" href="${SLUG_MAP[c]}.html">${c}</a>`).join('');
  el.innerHTML = all + rest;
}

async function runSmartSearch(){
  const q = document.getElementById('searchInput').value.trim();
  const statusEl = document.getElementById('searchStatus');
  if(!q){ searchIds = null; lastSearchCriteria = null; currentPage = 1; statusEl.innerHTML = ''; render(); return; }

  // ============================================================
  // Faz 6B: index.html'deki Faz 2-6A ücretsiz/yerel mimarisiyle
  // BİREBİR AYNI akış. Eski davranış (bu dosyaya özgü) doğrudan
  // tarayıcıdan api.anthropic.com'a fetch atıyordu, CSP tarafından
  // engelleniyordu, hiç çalışmıyordu. Artık nlp-parser.js +
  // product-filter.js + performance-data.js + recommendation-reason.js
  // kullanılıyor, hiçbir ağ isteği yok.
  //
  // KATEGORİ BAĞLAMI KORUMASI: kullanıcı ne yazarsa yazsın (örn.
  // "laptop" kelimesi geçse bile), kriterin category alanı HER ZAMAN
  // bu sayfanın CATEGORY_FIXED'ine zorlanıyor, kategori sayfasının
  // bağlamı asla kırılmıyor, kategori dışı ürün hiç gösterilmiyor.
  // ============================================================
  try{
    const criteria = extractCriteriaLocally(q);
    criteria.category = CATEGORY_FIXED;
    lastSearchCriteria = criteria;
    const results = filterAndRankProducts(criteria, products, scores);
    searchIds = results.map(p => p.id);
    currentPage = 1;
    if(searchIds.length){
      statusEl.innerHTML = `"${q}" için ${searchIds.length} sonuç bulundu. <button onclick="clearSmartSearch()">Aramayı temizle</button>`;
    } else {
      statusEl.innerHTML = `Aradığınız kriterlere uygun ürün bulunamadı. <button onclick="clearSmartSearch()">Aramayı temizle</button>`;
    }
  }catch(e){
    // Ham JS/teknik hata kullanıcıya ASLA gösterilmez, temiz bir
    // mesajla, arama öncesi duruma güvenle dönülür (index.html ile
    // birebir aynı davranış).
    searchIds = null;
    lastSearchCriteria = null;
    currentPage = 1;
    statusEl.innerHTML = `Arama sırasında bir sorun oluştu, lütfen farklı bir ifadeyle tekrar dene. <button onclick="clearSmartSearch()">Aramayı temizle</button>`;
  }
  render();
}

function clearSmartSearch(){
  searchIds = null;
  lastSearchCriteria = null;
  currentPage = 1;
  document.getElementById('searchInput').value = '';
  document.getElementById('searchStatus').innerHTML = '';
  render();
}

function onSortChange(){ sortMode = document.getElementById('sortSelect').value; currentPage = 1; render(); }

function toggleFavOnly(){
  favOnly = !favOnly;
  currentPage = 1;
  document.getElementById('favToggle').classList.toggle('active', favOnly);
  render();
}

// parsePrice/sortProducts/scoreColor/heartIcon artık shared.js'te (Faz 13,
// 27 Eylül 2026), index.html ile birebir aynı kopya buradaydı, tekilleştirildi.

// cardHTML() artık shared.js'te (Faz 13, 27 Eylül 2026), index.html ile aynı,
// tek bir kart tasarımı kullanılıyor. Bu sayfadaki çağrılar akıllı arama
// gerekçelerini `{reasons}` opts nesnesiyle iletiyor.

let ilkCizim = true;
function hazirKartlarAyni(grid, urunler){
  const d = [...grid.querySelectorAll('.kk > .fav-btn')];
  return d.length > 0 && d.length === urunler.length && d.every((b, i) => b.getAttribute('onclick') === `toggleFavorite('${urunler[i].id}')`);
}
function hazirFavorileriIsle(grid, urunler){
  grid.querySelectorAll('.kk > .fav-btn').forEach((b, i) => {
    if(!favorites.includes(urunler[i].id)) return;
    b.setAttribute('aria-pressed', 'true'); b.innerHTML = heartIcon(true);
  });
}

function render(){
  let base = products.filter(p => !p.upcoming && p.cat === CATEGORY_FIXED);
  if(searchIds){
    const rankMap = new Map(searchIds.map((id,i)=>[id,i]));
    base = base.filter(p=>rankMap.has(p.id)).sort((a,b)=> rankMap.get(a.id)-rankMap.get(b.id));
  } else {
    base = sortProducts(base);
  }
  if(favOnly) base = base.filter(p => favorites.includes(p.id));
  if(priceMin != null) base = base.filter(p => { const v = parsePrice(p); return v != null && v >= priceMin; });
  if(priceMax != null) base = base.filter(p => { const v = parsePrice(p); return v != null && v <= priceMax; });
  if(activeBrands.size) base = base.filter(p => activeBrands.has(brandFor(p)));
  if(hizli.size && KK_VAR) hizli.forEach(i => { base = base.filter(KK_HIZLI[CATEGORY_FIXED][i][1]); });
  const sayiEl = document.getElementById('sonucSayisi'); if(sayiEl) sayiEl.textContent = `${base.length} model`;

  // Faz 11C: filtrele/sırala TAMAMLANDIKTAN sonra sayfala, DOM'a hiçbir
  // zaman tüm kategori değil, sadece aktif sayfanın PAGE_SIZE kadar
  // ürünü yazılır (önceki davranış: 200+ ürün aynı anda DOM'daydı).
  const totalPages = Math.max(1, Math.ceil(base.length / PAGE_SIZE));
  if(currentPage > totalPages) currentPage = totalPages;
  if(currentPage < 1) currentPage = 1;
  const pageItems = base.slice((currentPage-1)*PAGE_SIZE, currentPage*PAGE_SIZE);

  // 30 Aralık 2026: ilk çizimde HTML'de hazır gelen kartlar aynı ürün ve aynı sıradaysa yeniden yazma;
  // yalnızca favori işaretlerini güncelle (telefonda uzun iş ve görsellerin yeniden çözülmesi önlenir).
  const grid = document.getElementById('mainGrid'), hazir = ilkCizim && KK_VAR && !searchIds && !selected.size;
  ilkCizim = false;
  if(hazir && hazirKartlarAyni(grid, pageItems)) hazirFavorileriIsle(grid, pageItems);
  else grid.innerHTML = pageItems.length
    ? pageItems.map((p, i) => KK_VAR ? kategoriKartHTML(p, { perf: puanDetay(p).perf, fp: scores[p.id], fav: favorites.includes(p.id), secili: selected.has(p.id), onde: i < 3, reasons: searchIds ? generateRecommendationReasons(p, lastSearchCriteria, scores[p.id]) : null }) : cardHTML(
        p,
        // Faz 6B: gerekçeler SADECE akıllı arama sonuçlarında (index.html
        // ile birebir aynı mantık), normal kategori gezinmesinde hiç
        // hesaplanmaz, mevcut görünüm korunur.
        { reasons: searchIds ? generateRecommendationReasons(p, lastSearchCriteria, scores[p.id]) : null }
      )).join('')
    : '<p style="color:var(--ink-soft);font-size:14px;">Bu aramaya veya filtreye uygun ürün bulunamadı.</p>';

  if(viewMode === 'table') renderTable(pageItems);

  renderPagination(totalPages, base.length);
  updateCompareBar();
}

function renderPagination(totalPages, totalCount){
  const el = document.getElementById('paginationBox');
  if(!el) return;
  if(totalPages <= 1){ el.innerHTML = ''; return; }

  function pageBtn(n){
    return `<button class="page-btn${n===currentPage?' active':''}" onclick="goToPage(${n})" ${n===currentPage?'aria-current="page"':''}>${n}</button>`;
  }
  // 50+ sayfa olabileceği için numaraları kısalt: 1 2 3 … 8 9
  let nums = [];
  const windowSize = 1;
  for(let i=1;i<=totalPages;i++){
    if(i===1 || i===totalPages || Math.abs(i-currentPage)<=windowSize) nums.push(i);
    else if(nums[nums.length-1] !== '…') nums.push('…');
  }
  const numsHTML = nums.map(n => n==='…' ? `<span class="page-ellipsis">…</span>` : pageBtn(n)).join('');

  el.innerHTML = `
    <button class="page-btn page-nav" onclick="goToPage(${currentPage-1})" ${currentPage<=1?'disabled':''} aria-label="Önceki sayfa">‹ Önceki</button>
    ${numsHTML}
    <button class="page-btn page-nav" onclick="goToPage(${currentPage+1})" ${currentPage>=totalPages?'disabled':''} aria-label="Sonraki sayfa">Sonraki ›</button>
  `;
}

function goToPage(n){
  if(n < 1 || n === currentPage) return;
  currentPage = n;
  render();
  const grid = document.getElementById('mainGrid');
  if(grid) grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function toggleFavorite(id){
  if(favorites.includes(id)) favorites = favorites.filter(x=>x!==id);
  else favorites.push(id);
  render();
  await saveFavorites(favorites);
}

function toggleSelect(id){
  if(selected.has(id)){
    selected.delete(id);
  } else {
    const p = products.find(x=>x.id===id);
    if(selected.size>0 && p){
      const firstP = products.find(x=>x.id===[...selected][0]);
      if(firstP && firstP.cat !== p.cat){
        showToast(`Sadece aynı kategorideki ürünler karşılaştırılabilir, önce "${firstP.cat}" seçimini temizle.`);
        render();
        return;
      }
    }
    selected.add(id);
  }
  updateCompareBar();
  render();
}
function clearCompare(){ selected.clear(); render(); }
function updateCompareBar(){
  const bar = document.getElementById('compareBar');
  if(selected.size>0){ bar.classList.add('show'); document.getElementById('compareCount').textContent = selected.size+' ürün seçildi'; }
  else bar.classList.remove('show');
}

function handleShareLinkFromURL(){
  const params = new URLSearchParams(location.search);
  const cmp = params.get('compare');
  if(cmp){
    cmp.split(',').filter(Boolean).forEach(id=>selected.add(id));
    if(selected.size>=2) setTimeout(openCompare, 200);
  }
}
function copyCompareLink(){
  const ids = [...selected].join(',');
  const url = `${location.origin}${location.pathname}?compare=${encodeURIComponent(ids)}`;
  navigator.clipboard.writeText(url).then(()=> showToast('Karşılaştırma linki kopyalandı'))
    .catch(()=> showToast('Link kopyalanamadı, tarayıcı izin vermiyor olabilir'));
}
function showToast(msg){
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(()=>t.classList.remove('show'), 2200);
}

function openCompare(){
  const list = products.filter(p=>selected.has(p.id));
  if(list.length<2){ alert('Karşılaştırmak için en az 2 ürün seç.'); return; }

  const cats = [...new Set(list.map(p=>p.cat))];
  if(cats.length>1){
    showToast('Farklı kategorideki ürünler karşılaştırılamaz, lütfen sadece tek bir kategoriden ürün seç.');
    selected = new Set(list.filter(p=>p.cat===cats[0]).map(p=>p.id));
    updateCompareBar();
    render();
    return;
  }

  const palette = getPalette();
  const colorMap = {};
  list.forEach((p,i)=> colorMap[p.id] = palette[i % palette.length]);

  const legend = document.getElementById('cmpLegend');
  legend.innerHTML = list.map(p=>`<span><span class="dot" style="background:${colorMap[p.id]}"></span>${tvEsc(p.name)}</span>`).join('');

  // En yüksek fiyat/performans skoruna sahip ürünü öne çıkar
  const winnerBox = document.getElementById('cmpWinner');
  const scored = list.filter(p => scores[p.id] != null);
  if(scored.length >= 2){
    const winner = scored.reduce((best,p) => (scores[p.id] > scores[best.id] ? p : best), scored[0]);
    const wColor = colorMap[winner.id];
    const sameScore = scored.filter(p => scores[p.id] === scores[winner.id]).length > 1;
    winnerBox.style.background = wColor + '14';
    winnerBox.style.border = `1px solid ${wColor}40`;
    winnerBox.innerHTML = sameScore
      ? `<span class="trophy">🏆</span><div class="txt">Bu karşılaştırmada <b>birden fazla ürün</b> aynı skora sahip, aşağıdaki tabloya göz at.<span class="note">Fiyat/performans skoruna göre</span></div>`
      : `<span class="trophy">🏆</span><div class="txt">Bu karşılaştırmada en iyisi: <b>${tvEsc(winner.name)}</b> (Fiyat/Performans: ${tvEsc(scores[winner.id])})<span class="note">Fiyat/performans skoruna göre, kategori içi göreli hesaplamadır, mutlak bir "en iyi ürün" garantisi değildir.</span></div>`;
    winnerBox.style.display = '';
  } else {
    winnerBox.style.display = 'none';
  }

  const allKeys = [...new Set(list.flatMap(p=>Object.keys(p.specs||{})))].filter(key => list.some(p => !specValueMissing((p.specs||{})[key])));
  const body = document.getElementById('cmpBody');
  // 15 Aralık 2026: özellik çubukları sıfırdan başlayan ölçekte. Eski hâli
  // min-max normalize edip segmentleri tek kutuda yan yana diziyordu (8 GB vs
  // 8,5 GB → 6:100). Artık her ürün kendi satırında, uzunluk = değer / satırdaki
  // en büyük değer * 100. Yön: lowerBetter satırlarında kazanan en düşük değer,
  // yön belirsiz satırlarda (ekran boyutu vb.) kazanan vurgusu yok.
  body.innerHTML = allKeys.map(key=>{
    const neutral = /boyut|ekran\s*\(in[çc]\)/i.test(key);
    const lowerBetter = !neutral && /fiyat|ağırlık|kalınlık/i.test(key);
    const rows = list.map(p=>{
      const raw = (p.specs||{})[key];
      const missing = specValueMissing(raw);
      const px = missing ? null : String(raw).match(/(\d{3,5})\s*[x×*]\s*(\d{3,5})/i); // çözünürlük: piksel sayısı
      const v = missing ? NaN : (px ? Number(px[1]) * Number(px[2]) : parseFloat(String(raw).replace(',','.')));
      return { p, raw, missing, v, num: !missing && isFinite(v) };
    });
    const nums = rows.filter(r=>r.num).map(r=>r.v);
    const max = nums.length ? Math.max(...nums) : 0;
    let best = null;
    if(!neutral && nums.length >= 2){
      const b = lowerBetter ? Math.min(...nums) : Math.max(...nums);
      if(nums.some(v => v !== b)) best = b; // hepsi eşitse kazanan yok
    }
    const hint = lowerBetter ? `<span style="font-size:11.5px;font-weight:400;color:var(--ink-soft);margin-left:6px;">(düşük olan daha iyi)</span>` : '';
    const bars = rows.map(r=>{
      const color = colorMap[r.p.id];
      const isBest = best != null && r.num && r.v === best;
      const nameCell = `<span style="font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"><span class="dot" style="display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;background:${color}"></span>${tvEsc(r.p.name)}</span>`;
      const valText = r.missing ? '—' : (/fiyat/i.test(key) && r.num ? tvEsc(Math.round(r.v).toLocaleString('tr-TR') + ' ₺') : tvEsc(r.raw));
      if(!r.num){
        // Sayısal değil (veya eksik): çubuk yok, değer metin olarak.
        return `<div class="cmp-bar-row" style="display:grid;grid-template-columns:minmax(90px,32%) 1fr;align-items:center;gap:8px;">${nameCell}<span style="font-family:'Inter',sans-serif;font-size:12.5px;color:var(--ink-soft);">${valText}</span></div>`;
      }
      let pct = max > 0 ? (Math.max(r.v, 0) / max) * 100 : 0;
      if(r.v > 0 && pct < 2) pct = 2; // çok küçük pozitif değer görünür kalsın
      const opacity = best == null ? 0.75 : (isBest ? 1 : 0.45);
      const mark = isBest ? ` <span style="color:${color};font-weight:700;" aria-label="bu özellikte önde" title="Bu özellikte önde">✓</span>` : '';
      return `<div class="cmp-bar-row" style="display:grid;grid-template-columns:minmax(90px,32%) 1fr auto;align-items:center;gap:8px;">${nameCell}<div class="cmp-track" style="margin-top:0;" aria-hidden="true"><div class="cmp-seg" style="flex:0 0 ${pct.toFixed(1)}%;background:${color};opacity:${opacity}"></div></div><span style="font-family:'Inter',sans-serif;font-size:12.5px;white-space:nowrap;${isBest ? 'font-weight:700;color:var(--ink);' : 'color:var(--ink-soft);'}">${valText}${mark}</span></div>`;
    }).join('');
    return `<div class="cmp-row"><strong style="font-size:13.5px;">${tvEsc(key)}</strong>${hint}<div class="cmp-bars" style="display:flex;flex-direction:column;gap:6px;margin-top:6px;">${bars}</div></div>`;
  }).join('');

  const overlay = document.getElementById('cmpOverlay');
  overlay.classList.add('show');
  tvOpenDialog(overlay, closeCompare);
}
function closeCompare(){
  const overlay = document.getElementById('cmpOverlay');
  if(!overlay) return;
  overlay.classList.remove('show');
  tvCloseDialog(overlay);
}

async function openDetail(id){
  const p = products.find(x=>x.id===id);
  if(!p) return;
  const count = await incrementViews(id);
  if(count!=null) viewCounts[id] = count; else viewCounts[id] = (viewCounts[id]||0)+1;

  const color = colorFor(p.cat);
  const s = scores[id];
  const specRows = Object.entries(p.specs||{}).filter(([,v])=>!specValueMissing(v)).map(([k,v])=>`<tr><td>${k}</td><td>${v}</td></tr>`).join('');

  const similar = products.filter(x=>!x.upcoming && x.cat===p.cat && x.id!==p.id)
    .sort((a,b)=> Math.abs((scores[a.id]||0)-(s||0)) - Math.abs((scores[b.id]||0)-(s||0)))
    .slice(0,3);

  document.getElementById('detailBody').innerHTML = `
    <div class="detail-head">
      <div class="detail-icon" style="background:${color}22;color:${color};"><svg width="30" height="30" viewBox="0 0 24 24">${ICONS[p.cat]||''}</svg></div>
      <div>
        <div class="detail-meta">${p.cat}${releaseLabel(p.addedAt) ? ' · ' + releaseLabel(p.addedAt) : ''} · ${viewCounts[id]||0} görüntülenme</div>
        <h3 style="font-size:20px;">${p.name}</h3>
        ${s!=null ? `<span class="score-pill" style="background:${scoreColor(s)}22;color:${scoreColor(s)};margin-top:6px;">Fiyat/Performans Skoru: ${s}</span>` : ''}
      </div>
    </div>
    <p style="color:var(--ink-soft);font-size:14px;margin:12px 0;">${p.blurb||''}</p>
    <table class="detail-specs-table">${specRows}</table>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:4px;">
      <a class="btn btn-dark" style="display:inline-block;text-decoration:none;" href="${affiliateLink(p)}" target="_blank" rel="noopener sponsored">${affiliateLabel(p)}</a>
      <a class="btn btn-outline" style="display:inline-block;text-decoration:none;" href="${productUrl(p)}">Tam sayfayı görüntüle →</a>
    </div>
    <div class="chart-wrap" id="priceChartWrap" style="display:none;">
      <canvas id="priceChart" height="140"></canvas>
      <div class="chart-note" id="chartNote">Gerçek fiyat geçmişi, TeknoVersus tarafından haftalık kaydedilen fiyat verisine dayanır.</div>
    </div>
    <h4 style="font-size:14px;margin-bottom:4px;">Bunlara da bak</h4>
    <div class="similar-row">
      ${similar.map(x=>`<div class="similar-card" onclick="openDetail('${x.id}')"><div class="n">${x.name}</div><div class="s">Performans ${(computePerfScores(products)[x.id])??'yok'} · F/P ${scores[x.id]??'yok'}</div></div>`).join('') || '<p style="font-size:12.5px;color:var(--ink-soft);">Bu kategoride başka ürün yok.</p>'}
    </div>
  `;
  document.getElementById('detailOverlay').classList.add('show');
  render();

  const hist = await getPriceHistory(p);
  if(detailChart){ detailChart.destroy(); detailChart = null; }
  const chartWrap = document.getElementById('priceChartWrap');
  if(chartWrap) chartWrap.style.display = hist ? '' : 'none';
  if(hist && window.Chart){
    const ctx = document.getElementById('priceChart').getContext('2d');
    detailChart = new Chart(ctx, {
      type: 'line',
      data: { labels: hist.labels, datasets: [{ label: `Fiyat (${hist.currency})`, data: hist.data, borderColor: color, backgroundColor: color+'22', fill:true, tension:.3 }] },
      options: { plugins:{ legend:{ display:false } }, scales:{ y:{ ticks:{ callback:v=>hist.currency+v } } } }
    });
  }
}
function closeDetail(){
  document.getElementById('detailOverlay').classList.remove('show');
  if(detailChart){ detailChart.destroy(); detailChart = null; }
}

document.getElementById('burgerBtn').addEventListener('click', ()=> document.getElementById('navLinks').classList.toggle('open'));

// 28 Eylül 2026: init() çağrısı artık BURADA değil, bu dosyayı yükleyen HTML
// sayfasının kendi inline <script>'inde (category.js'ten SONRA) yapılıyor —
// bkz. o script'teki bütünlük kontrolü. Neden: hosting WAF'ı bu dosyanın
// kendisini ara sıra keserse, kontrol kodu da BU dosyanın içinde olsaydı o da
// hiç çalışmazdı. Kontrol kodunun ayrı bir kaynakta (HTML'in kendi inline
// script'i) olması, category.js kesilse bile devreye girebilmesini sağlıyor.
if(typeof window !== 'undefined'){
  window.__tvLoaded = window.__tvLoaded || {};
  window.__tvLoaded.category = true;
}
