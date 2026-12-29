// ============================================================
// Öne çıkarılan karşılaştırmaların TEK seçim yeri (29 Aralık 2026).
// Kategori sayfaları ve populer-karsilastirmalar.html eskiden puan farkına ya da en pahalı modele göre
// ikili seçiyordu; seçilenlerin hepsi noindex sayfaydı. Artık:
//   1) yalnızca elle yazılmış değerlendirmesi olan (Google'a açık) karşılaştırmalar aday olur,
//   2) sıra gerçek ziyaretçi davranışından gelir: Search Console tıklaması ve gösterimi
//      (lib/gsc-korunan-sayfalar.txt) + iki ürünün sayfa görüntülenmesi (sayac.php),
//   3) Türkiye'de en çok aranan listesindeki (lib/turkiye-populer.json) çift ve ürünler öne geçer.
// Hiçbir noindex sayfayı açmaz.
// ============================================================
const fs = require('fs'), path = require('path');
const { comparisonFileName } = require('./generate-comparisons');

let SAYAC = null;
// Canlı sayaç (build.js'te bir kez); ulaşılamazsa depodaki başlangıç sayıları kullanılır.
async function sayacYukle(rootDir){
  try{
    const r = await fetch('https://teknoversus.com.tr/sayac.php?tur=urun', { signal: AbortSignal.timeout(15000) });
    const j = r.ok ? await r.json() : null;
    if(j && Object.keys(j).length > 100){ SAYAC = j; return 'canlı'; }
  }catch(e){}
  SAYAC = null; sayac(rootDir); return 'depodaki başlangıç sayıları';
}
function sayac(rootDir){
  if(!SAYAC){ try{ SAYAC = JSON.parse(fs.readFileSync(path.join(rootDir, 'assets/sayac-baslangic.json'), 'utf8')).urun || {}; }catch(e){ SAYAC = {}; } }
  return SAYAC;
}
const satirlar = f => { try{ return fs.readFileSync(path.join(__dirname, f), 'utf8').split('\n').filter(l => l && !l.startsWith('#')); }catch(e){ return []; } };

// [{ cat, a, b, url, ilgi }] ilgiye göre azalan
function populerCiftler({ products, rootDir }){
  const byId = new Map(products.filter(p => !p.upcoming).map(p => [String(p.id), p])), g = sayac(rootDir);
  const gsc = new Map(satirlar('gsc-korunan-sayfalar.txt').map(l => { const [f, t, n] = l.split('\t'); return [f, { t: +t || 0, n: +n || 0 }]; }));
  // Eski adreste alınan tıklama, bugünkü karşılaştırmaya sayılır (karsilastir/.htaccess 301 kuralları).
  try{
    [...fs.readFileSync(path.join(rootDir, 'karsilastir/.htaccess'), 'utf8').matchAll(/^Redirect 301 \/karsilastir\/(\S+) \S*\/karsilastir\/(\S+)/gm)].forEach(([, eski, yeni]) => {
      const e = gsc.get(eski); if(!e || eski === yeni) return;
      const y = gsc.get(yeni) || { t: 0, n: 0 }; gsc.set(yeni, { t: y.t + e.t, n: y.n + e.n });
    });
  }catch(e){}
  const kapali = new Set(satirlar('zorla-noindex.txt'));
  const sira = new Map(), secili = new Map();
  try{
    (JSON.parse(fs.readFileSync(path.join(__dirname, 'turkiye-populer.json'), 'utf8')).kategoriler || []).forEach(k => {
      (k.urunler || []).forEach((u, i) => sira.set(u, 11 - i));
      (k.ciftler || []).forEach((c, i) => secili.set([...c].sort().join('|'), 5 - i));
    });
  }catch(e){}
  const ed = JSON.parse(fs.readFileSync(path.join(__dirname, 'editorial/karsilastir.json'), 'utf8')), out = [];
  Object.keys(ed).filter(k => k[0] !== '_').forEach(k => {
    const [a, b] = k.split('|').map(i => byId.get(i));
    if(!a || !b || a.cat !== b.cat) return;
    const dosya = comparisonFileName(a, b), url = `karsilastir/${dosya}`;
    if(kapali.has(url) || !fs.existsSync(path.join(rootDir, url))) return;
    const s = gsc.get(dosya) || { t: 0, n: 0 };
    // Tıklama en güçlü işaret; gösterim ve iki ürünün ortak ilgisi ardından gelir.
    const talep = Math.sqrt((sira.get(a.id) || 0) * (sira.get(b.id) || 0)) * 10 + (secili.get([a.id, b.id].sort().join('|')) || 0) * 30;
    const ilgi = s.t * 10 + s.n / 10 + Math.sqrt((g[a.id] || 0) * (g[b.id] || 0)) + talep;
    out.push({ cat: a.cat, a, b, url, ilgi, talep });
  });
  return out.sort((x, y) => y.ilgi - x.ilgi || x.url.localeCompare(y.url));
}
module.exports = { populerCiftler, sayacYukle };
