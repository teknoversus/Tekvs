// Karşılaştırma sayfası "Teknik Özellik Karşılaştırması" tablosu (14 Aralık 2026).
// - Her satır bir gruba ayrılır (Ekran, Performans, Kamera...): sayfadaki JS bunları sekme yapar.
// - "Üstün" rozeti YALNIZCA sayıyla ölçülebilen ve yönü belli satırlarda verilir.
//   Yön kuralları catalog-insights.js PAIR_SPECS ile aynıdır ("Rakamlarla farklar" ile çelişmesin);
//   ekran boyutu ve kamera megapikseli gibi yönü tartışmalı (hiBetter=null) satırlara rozet verilmez.
// Tablo sunucuda tam HTML olarak üretilir; JS yalnızca sekme/filtre ekler (SEO için).
const { PAIR_SPECS, nv } = require('./catalog-insights');
const { ayni } = require('./ozellik-normal');

const GROUPS = [
  ['genel', 'Genel', /^fiyat/i],
  ['performans', 'Performans', /işlemci|^ram\b|ram (hızı|türü|yükselt)|ekran kartı|gpu|npu|depolama|ssd|m\.2|flash bellek|dahili hafıza/i],
  ['kamera', 'Kamera', /kamera|sensör boyutu|lens|iso aralığı|^video|çözünürlük \(mp\)|webcam/i],
  ['ekran', 'Ekran', /ekran|çözünürlük|yenileme|piksel|parlaklık|hdr|renk gamı|panel|^vrr|g-sync|always-on/i],
  ['batarya', 'Batarya', /pil|şarj|adaptör/i],
  ['ses', 'Ses', /ses çıkış|gürültü|\(anc\)/i],
  ['saglik', 'Sağlık ve spor', /spo2|ecg|sensörler|uyku|stres|cilt sıcaklığı|bia|barometre|altimetre|pusula|dalış|navigasyon/i],
];
const DEFAULT_GROUP = ['diger', 'Tasarım ve bağlantı'];

function groupOf(key){
  // /i bayrağı Türkçe 'İ'yi eşlemez ('İşlemci'); anahtar tr-TR küçük harfe çevrilir, kalıplar küçük harftir.
  const k = String(key || '').toLocaleLowerCase('tr-TR');
  for(const [id, ad, re] of GROUPS) if(re.test(k)) return { id, ad };
  return { id: DEFAULT_GROUP[0], ad: DEFAULT_GROUP[1] };
}

// PAIR_SPECS'te olmayan, yönü net ek sayısal satırlar: [anahtar, büyük-iyi-mi, alt, üst]
const EXTRA = {
  'Telefon': [['Kalınlık (mm)', false, 4, 20]],
  'Tablet': [['Kalınlık (mm)', false, 3, 20]],
  'Dizüstü': [['Kalınlık (mm)', false, 8, 60]],
};
// Piksel sayısı karşılaştırılan çözünürlük satırı ("2622x1206", "1440 x 3120")
const PIXEL_CATS = new Set(['Telefon', 'Tablet', 'Dizüstü']);
function pixels(v){
  const m = String(v == null ? '' : v).match(/(\d{3,5})\s*[x×*]\s*(\d{3,5})/i);
  return m ? Number(m[1]) * Number(m[2]) : null;
}

// %2'den küçük farklar ölçüm/yuvarlama gürültüsü sayılır, rozet verilmez.
const MIN_REL = 0.02;
function pick(x, y, hiBetter){
  if(x == null || y == null || x === y) return null;
  if(Math.abs(x - y) / Math.min(Math.abs(x), Math.abs(y)) < MIN_REL) return null;
  return (x > y) === hiBetter ? 'a' : 'b';
}

// { anahtar: 'a' | 'b' } — rozet alacak taraf. Kategoriler farklıysa boş.
function pairWinners(a, b){
  const out = {};
  if(!a || !b || a.cat !== b.cat) return out;
  const cat = a.cat;
  const rules = [];
  ((PAIR_SPECS[cat] || {}).num || []).forEach(([key, , , hiBetter, lo, hi]) => { if(hiBetter !== null) rules.push([key, hiBetter, lo, hi]); });
  (EXTRA[cat] || []).forEach(r => { if(!rules.some(x => x[0] === r[0])) rules.push(r); });
  rules.forEach(([key, hiBetter, lo, hi]) => {
    const w = pick(nv(a, key, lo, hi), nv(b, key, lo, hi), hiBetter);
    if(w && !ayni(key, (a.specs || {})[key], (b.specs || {})[key])) out[key] = w;
  });
  if(PIXEL_CATS.has(cat)){
    const w = pick(pixels((a.specs || {})['Çözünürlük']), pixels((b.specs || {})['Çözünürlük']), true);
    if(w) out['Çözünürlük'] = w;
  }
  return out;
}

// Sekmeler yalnızca tablo yeterince uzunsa ve en az 2 gerçek grup varsa anlamlı.
function groupTabs(keys){
  const seen = new Map();
  keys.forEach(k => { const g = groupOf(k); if(g.id !== 'genel') seen.set(g.id, g.ad); });
  if(keys.length < 8 || seen.size < 2) return [];
  if(keys.some(k => groupOf(k).id === 'genel')) seen.set('genel', 'Fiyat');
  const order = GROUPS.map(g => g[0]).concat(DEFAULT_GROUP[0]);
  return [...seen.entries()].sort((x, y) => order.indexOf(x[0]) - order.indexOf(y[0])).map(([id, ad]) => ({ id, ad }));
}

// Satırları gruplara göre sırala (Fiyat en üstte, sonra GROUPS sırası); grup içi sıra korunur.
function sortKeys(keys){
  const order = GROUPS.map(g => g[0]).concat(DEFAULT_GROUP[0]);
  return keys.map((k, i) => ({ k, i, g: order.indexOf(groupOf(k).id) }))
    .sort((x, y) => x.g - y.g || x.i - y.i).map(o => o.k);
}

// Sayfaya bir kez eklenen küçük betik: sekmeler + "yalnızca farklar" + sayaçlar.
const SCRIPT = `<script>(function(){var t=document.getElementById('teknikTablo');if(!t)return;
var tabs=document.getElementById('specTabs'),cb=document.querySelector('[data-diff-toggle]'),cur='all';
var h=document.querySelector('header.site'),live=document.getElementById('specLive'),user=false;
function hdr(){if(h)t.style.setProperty('--hdr',h.offsetHeight+'px');}hdr();window.addEventListener('resize',hdr);
function rows(){return t.tBodies[0].rows;}
function apply(){var only=cb&&cb.checked,n={all:0},vis=0;
for(var i=0;i<rows().length;i++){var r=rows()[i],g=r.getAttribute('data-g'),same=r.classList.contains('same');
if(!(only&&same)){n.all++;n[g]=(n[g]||0)+1;}
var show=(cur==='all'||g===cur||g==='genel')&&!(only&&same);r.hidden=!show;if(show&&g!=='genel')vis++;}
if(tabs){var b=tabs.querySelectorAll('button');for(var j=0;j<b.length;j++){var id=b[j].getAttribute('data-g');var c=b[j].querySelector('.n');if(c)c.textContent=id==='all'?n.all:(n[id]||0);b[j].setAttribute('aria-pressed',id===cur?'true':'false');}}
var e=document.getElementById('specEmpty');if(e)e.hidden=!(cur!=='all'&&vis===0);
if(live&&user)live.textContent=vis===0?'Bu grupta fark yok.':vis+' özellik gösteriliyor.';}
if(tabs){tabs.hidden=false;tabs.addEventListener('click',function(ev){var b=ev.target.closest('button');if(!b)return;cur=b.getAttribute('data-g');user=true;apply();});}
if(cb)cb.addEventListener('change',function(){user=true;apply();});apply();})();</script>`;

// Karşılaştırma sayfasının <head>'ine satır içi eklenir: styles.css service worker'da
// cache-first tutulduğu için yeni kurallar oraya konmaz (eski ziyaretçi eski CSS görür).
const STYLE = `<style>.spec-tools{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin:4px 0 10px;} .spec-tabs{display:flex;flex-wrap:wrap;gap:6px;} .spec-tabs[hidden]{display:none;} .spec-tabs button{font-family:inherit;font-size:13px;font-weight:600;min-height:36px;padding:0 13px;border-radius:18px;border:1.5px solid var(--line-strong);background:var(--surface);color:var(--ink);cursor:pointer;} .spec-tabs button .n{font-weight:500;opacity:.7;margin-left:2px;} .spec-tabs button[aria-pressed="true"]{background:var(--ink);border-color:var(--ink);color:#fff;} .spec-tabs button:focus-visible{outline:2px solid var(--c1);outline-offset:2px;} .cmp-specs{width:100%;border-collapse:separate;border-spacing:0;font-size:13.5px;margin:0 0 8px;background:var(--surface);border:1px solid var(--line);border-radius:10px;} .cmp-specs th,.cmp-specs td{padding:9px 12px;border-bottom:1px solid var(--line);text-align:left;vertical-align:middle;} .cmp-specs tbody tr:last-child th,.cmp-specs tbody tr:last-child td{border-bottom:0;} .cmp-specs thead th{position:sticky;top:var(--hdr,62px);z-index:2;background:#F5F5F4;font-weight:700;font-size:13.5px;} .cmp-specs thead th:first-child{color:var(--ink-soft);font-weight:600;width:30%;border-top-left-radius:10px;} .cmp-specs thead th:last-child{border-top-right-radius:10px;} .cmp-specs thead small{display:block;font-weight:500;color:var(--ink-soft);font-size:12.5px;margin-top:2px;} .cmp-specs .dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:7px;vertical-align:middle;} .cmp-specs .dot-a{background:#2B59C3;} .cmp-specs .dot-b{background:#D9731A;} .cmp-specs tbody th{color:var(--ink-soft);font-weight:600;background:#FAFAF9;} .cmp-specs td.win{background:#EAF6EF;font-weight:600;} .win-badge{display:inline-block;font-size:11px;font-weight:700;color:#14613B;background:#CDEBD9;border-radius:999px;padding:1px 8px;margin-left:6px;vertical-align:1px;white-space:nowrap;} .cmp-specs tr[hidden]{display:none;} .spec-empty{font-size:13.5px;color:var(--ink-soft);background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:14px;margin:0 0 8px;} .spec-empty[hidden]{display:none;} .spec-live{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;} .spec-note{font-size:12px;color:var(--ink-soft);line-height:1.6;margin:4px 0 0;} @media (max-width:640px){ .cmp-specs,.cmp-specs thead,.cmp-specs tbody{display:block;} .cmp-specs thead{position:sticky;top:var(--hdr,56px);z-index:2;} .cmp-specs thead th{position:static;} .cmp-specs tr{display:grid;grid-template-columns:1fr 1fr;} .cmp-specs thead th:first-child{display:none;} .cmp-specs thead th:nth-child(2){border-top-left-radius:10px;} .cmp-specs tbody th{grid-column:1 / -1;font-size:12px;padding:7px 12px 2px;border-bottom:0;background:none;} .cmp-specs td{padding:2px 12px 9px;font-size:14px;border-bottom:0;} .cmp-specs tbody tr{border-bottom:1px solid var(--line);} .cmp-specs tbody tr:last-child{border-bottom:0;} .cmp-specs td.win .win-badge{margin-left:4px;} }</style>`;

module.exports = { STYLE, groupOf, pairWinners, groupTabs, sortKeys, pixels, SCRIPT };
