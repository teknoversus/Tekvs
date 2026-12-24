// ============================================================
// 24 Aralık 2026: Yönlendirmeleri Google'a AÇIK sayfalara bağlar.
//
// ADSENSE KURALI: Bu modül hiçbir noindex sayfayı açmaz, robots etiketine dokunmaz.
// Yalnızca adresleri, elle yazılmış ve zaten açık olan sayfalara yönlendirir.
//
//  1) rehber/X-alinir-mi.html: X'in incelemesi açıksa sayfa kaldırılır, incelemeye 301.
//     Site içi bağlantılar da incelemeye çevrilir. İncelemesi kapalı ürünlerde sayfa
//     eskisi gibi kalır (noindex, ziyaretçiye açık).
//  2) rehber/, inceleme/, urun/ .htaccess'inde hedefi noindex ya da silinmiş olan kurallar aynı
//     ürünün açık incelemesine, o yoksa açık ürün sayfasına çevrilir. Karşılaştırmalarda
//     bu yalnızca trafik almış adreslerde yapılır (lib/trafikli-karsilastirma-301.txt),
//     diğerlerinde ziyaretçi karşılaştırmanın kendisini görmeye devam eder.
//  3) Silinen markaların sayfaları (lib/silinen-markalar.json): karşılaştırmanın öbür
//     markası sitede kaldıysa onun açık marka sayfasına 301. İkisi de silindiyse 404 kalır.
//
// build.js'te TÜM noindex kararlarından sonra, sitemap-lastmod'dan önce çağrılır.
// ============================================================
const fs = require('fs');
const path = require('path');

const SITE = 'https://teknoversus.com.tr';
const MARK = '# OTOMATIK URETILIR (lib/yonlendirme-iyilestir.js)';
const END = '# SON yonlendirme-iyilestir';

function applyRedirectImprovements({ rootDir }){
  const abs = rel => path.join(rootDir, rel);
  const cache = new Map();
  const acik = rel => {
    if(!cache.has(rel)){
      let ok = false;
      if(fs.existsSync(abs(rel))) ok = !/<meta[^>]+name="robots"[^>]+noindex/i.test(fs.readFileSync(abs(rel), 'utf8'));
      cache.set(rel, ok);
    }
    return cache.get(rel);
  };
  // Aynı ürünün açık sayfası: önce inceleme, sonra ürün sayfası.
  const urunHedefi = slug => [`inceleme/${slug}-inceleme.html`, `urun/${slug}.html`].find(acik) || null;

  // ---- 1) alınır mı -> açık inceleme ----
  const kaldirilan = new Map();
  fs.readdirSync(abs('rehber')).forEach(f => {
    const m = /^(.+)-alinir-mi\.html$/.exec(f);
    if(!m || !acik(`inceleme/${m[1]}-inceleme.html`)) return;
    if(acik(`rehber/${f}`)) return; // elle açılmış sayfaya dokunma
    kaldirilan.set(m[1], `inceleme/${m[1]}-inceleme.html`);
  });
  kaldirilan.forEach((_, slug) => fs.unlinkSync(abs(`rehber/${slug}-alinir-mi.html`)));

  let degisen = 0;
  const gez = dir => fs.readdirSync(abs(dir), { withFileTypes: true }).forEach(e => {
    const rel = dir ? `${dir}/${e.name}` : e.name;
    if(e.isDirectory()){ if(!dir && !/^(node_modules|lib|docs|scripts|supabase|sql.*|\..*)$/.test(e.name)) gez(rel); return; }
    if(!e.name.endsWith('.html')) return;
    const html = fs.readFileSync(abs(rel), 'utf8');
    if(!html.includes('-alinir-mi.html')) return;
    const ust = dir ? '../'.repeat(dir.split('/').length) : '';
    let out = html;
    // İncelemenin kendi "Alınır mı?" düğmesi kendine bağlanmasın.
    const kendi = /^inceleme\/(.+)-inceleme\.html$/.exec(rel);
    if(kendi && kaldirilan.has(kendi[1])) out = out.replace(new RegExp(`\\s*<a [^>]*href="\\.\\./rehber/${kendi[1]}-alinir-mi\\.html"[^>]*>[^<]*</a>`, 'g'), '');
    // Ürün sayfasında "Tam İnceleme" ve "Alınır mı?" aynı incelemeye giderdi; ikincisi kaldırılır.
    const urun = /^urun\/(.+)\.html$/.exec(rel);
    if(urun && kaldirilan.has(urun[1])) out = out.replace(new RegExp(`<a class="chip-filter" href="\\.\\./rehber/${urun[1]}-alinir-mi\\.html"[^>]*>Alınır mı\\?</a>`, 'g'), '');
    out = out.replace(/href="([^"]*?)([^"\/]+)-alinir-mi\.html(#[^"]*)?"/g, (t, on, slug) => kaldirilan.has(slug)
      ? `href="${on.startsWith('http') ? SITE + '/' : ust}${kaldirilan.get(slug)}"` : t);
    if(out !== html){ fs.writeFileSync(abs(rel), out); degisen++; }
  });
  gez('');

  // ---- 2) Hedefi kapalı ya da silinmiş kurallar ----
  let trafikli = new Set();
  try{ trafikli = new Set(fs.readFileSync(path.join(__dirname, 'trafikli-karsilastirma-301.txt'), 'utf8').split(/\s+/).filter(Boolean)); }catch(e){}
  const karsilastirmaHedefi = rel => {
    if(!fs.existsSync(abs(rel))) return null;
    const html = fs.readFileSync(abs(rel), 'utf8');
    const slugs = [...new Set([...html.matchAll(/"url":\s*"https:\/\/teknoversus\.com\.tr\/urun\/([^"]+)\.html"/g)].map(m => m[1]))].slice(0, 2);
    // Dosya adındaki ilk ürün önce denenir.
    slugs.sort((a, b) => rel.indexOf(a.split('-').slice(0, 3).join('-')) - rel.indexOf(b.split('-').slice(0, 3).join('-')));
    return slugs.map(s => `inceleme/${s}-inceleme.html`).find(acik) || slugs.map(s => `urun/${s}.html`).find(acik) || null;
  };
  let cevrilen = 0;
  ['rehber', 'inceleme', 'urun', 'karsilastir'].forEach(dir => {
    const f = abs(`${dir}/.htaccess`);
    if(!fs.existsSync(f)) return;
    const once = fs.readFileSync(f, 'utf8');
    const sonra = once.replace(/^(Redirect 301 (\/\S+) )(\S+)$/gm, (t, bas, eski, hedef) => {
      const rel = hedef.replace(SITE, '').replace(/^\//, '').split('#')[0];
      if(!rel || acik(rel)) return t;
      let yeni = null;
      const m = /^(?:rehber\/(.+)-(?:alinir-mi|fiyat-performans)|inceleme\/(.+)-inceleme|urun\/(.+))\.html$/.exec(rel);
      if(m) yeni = urunHedefi(m[1] || m[2] || m[3]);
      else if(dir === 'karsilastir' && trafikli.has(path.basename(eski, '.html'))) yeni = karsilastirmaHedefi(rel);
      if(!yeni || `/${yeni}` === eski) return t;
      cevrilen++;
      return `${bas}${SITE}/${yeni}`;
    });
    if(sonra !== once) fs.writeFileSync(f, sonra);
  });

  // ---- 3) Silinen markalar + 1'in kuralları ----
  const kural = { rehber: [], 'marka-karsilastir': [] };
  kaldirilan.forEach((hedef, slug) => kural.rehber.push([`/rehber/${slug}-alinir-mi.html`, `/${hedef}`]));
  let markalar = {};
  try{ markalar = JSON.parse(fs.readFileSync(path.join(__dirname, 'silinen-markalar.json'), 'utf8')); }catch(e){}
  const tumMarka = fs.readdirSync(abs('marka')).filter(f => f.endsWith('.html') && acik(`marka/${f}`));
  Object.entries(markalar).filter(([k]) => k[0] !== '_').forEach(([kat, silinen]) => {
    const kalan = tumMarka.filter(f => f.endsWith(`-${kat}.html`)).map(f => f.slice(0, -(kat.length + 6)));
    silinen.forEach(s => {
      if(kalan.includes(s)) return; // marka geri gelmiş
      kalan.forEach(b => [`${s}-vs-${b}`, `${b}-vs-${s}`].forEach(c => {
        const eski = `marka-karsilastir/${c}-${kat}.html`;
        if(!fs.existsSync(abs(eski))) kural['marka-karsilastir'].push([`/${eski}`, `/marka/${b}-${kat}.html`]);
      }));
    });
  });
  Object.entries(kural).forEach(([dir, liste]) => {
    const f = abs(`${dir}/.htaccess`);
    let prev = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
    const i = prev.indexOf(MARK), j = prev.indexOf(END);
    if(i !== -1 && j > i) prev = prev.slice(0, i) + prev.slice(j + END.length).replace(/^\n/, '');
    const varolan = new Set([...prev.matchAll(/^Redirect 301 (\S+) /gm)].map(m => m[1]));
    const satir = liste.filter(([o]) => !varolan.has(o)).map(([o, t]) => `Redirect 301 ${o} ${SITE}${t}`);
    // En üste yazılır: diğer modüller kendi bloklarını dosyanın sonundan keser.
    fs.writeFileSync(f, `${MARK}\n${satir.join('\n')}\n${END}\n${prev}`);
  });
  console.log(`Yönlendirme iyileştirme: ${kaldirilan.size} "alınır mı" sayfası incelemeye, ${cevrilen} kural açık sayfaya, ${kural['marka-karsilastir'].length} silinen marka adresi; ${degisen} sayfada bağlantı güncellendi.`);
}

module.exports = { applyRedirectImprovements };
