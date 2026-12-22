// ============================================================
// TeknoVersus — yetim sayfa bağlantıları (22 Aralık 2026).
//
// Sorun: Sitemap'teki 1.907 adresin 335'ine, indekslenen hiçbir sayfadan link
// gelmiyordu (tüm marka karşılaştırmaları, 91 karşılaştırma, 61 inceleme ve
// Fiyat/Performans İndeksi). Google bunları yalnızca sitemap'ten buluyordu.
//
// Çözüm: Bütün noindex kararları verildikten SONRA çalışır, sitemap'teki
// (= indekslenebilir) sayfaların linklerini sayar ve link almayan her sayfayı
// konu olarak en yakın indekslenebilir sayfaya ekler:
//   marka-karsilastir → iki markanın marka sayfası, yoksa kategori sayfası
//   karsilastir       → iki ürünün sayfası, yoksa marka, yoksa kategori sayfası
//   inceleme          → ürün sayfası, yoksa marka, yoksa kategori sayfası
//   fiyat-performans  → 7 kategori sayfası
// Yalnızca indekslenen adreslere link verir. Menüye ve altbilgiye dokunmaz.
//
// Ayrıca indekslenen sayfalardaki "index.html" linklerini "/" yapar
// (.htaccess'te /index.html → / 301 var). noindex sayfalara bilerek dokunulmaz:
// ~14.000 dosyanın yeniden FTP'lenmesine yol açardı, 301 onları zaten karşılıyor.
// ============================================================
const fs = require('fs');
const path = require('path');
const { brandOf, slugify, SLUG_MAP } = require('./generate-brand-pages');

const SITE = 'https://teknoversus.com.tr/';
const START = '<!-- IC_BAGLANTI_START -->', END = '<!-- IC_BAGLANTI_END -->';
const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const kokeGore = rel => '../'.repeat(rel.split('/').length - 1);

function sitemapYollari(rootDir){
  const f = path.join(rootDir, 'sitemap.xml');
  if(!fs.existsSync(f)) return [];
  return [...fs.readFileSync(f, 'utf8').matchAll(/<loc>([^<]*)<\/loc>/g)]
    .map(m => m[1]).filter(u => u.startsWith(SITE)).map(u => u.slice(SITE.length) || 'index.html');
}
function linkler(html, rel){
  const out = new Set();
  for(const m of html.matchAll(/<a\b[^>]*?\shref="([^"#?]+)/g)){
    let u; try{ u = new URL(m[1], SITE + rel); }catch(e){ continue; }
    if(u.href.startsWith(SITE)) out.add(u.pathname.slice(1) || 'index.html');
  }
  return out;
}

function applyOrphanLinks({ rootDir, products, productSlug }){
  const indeks = [...new Set(sitemapYollari(rootDir))].filter(r => fs.existsSync(path.join(rootDir, r)));
  const acik = new Set(indeks);
  const html = new Map(indeks.map(r => [r, fs.readFileSync(path.join(rootDir, r), 'utf8')]));
  const gelen = new Map(indeks.map(r => [r, 0]));
  html.forEach((h, r) => linkler(h, r).forEach(t => { if(t !== r && gelen.has(t)) gelen.set(t, gelen.get(t) + 1); }));

  const urunler = new Map(products.map(p => [`urun/${productSlug(p)}.html`, p]));
  const kategori = cat => SLUG_MAP[cat] ? `${SLUG_MAP[cat]}.html` : null;
  const marka = p => `marka/${slugify(brandOf(p))}-${SLUG_MAP[p.cat]}.html`;
  const kategoriSlug = Object.values(SLUG_MAP);
  const anaUrunler = (h, r) => {
    const ana = h.slice(Math.max(0, h.indexOf('<main')));
    return [...linkler(ana, r)].filter(t => urunler.has(t));
  };

  const ekler = new Map(); // hedef sayfa → [{ url, ad }]
  const ekle = (sayfa, url, ad) => {
    if(!ekler.has(sayfa)) ekler.set(sayfa, []);
    ekler.get(sayfa).push({ url, ad });
  };
  const adOf = r => {
    const m = html.get(r).match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
    const t = m ? m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : '';
    return t || r; // h1 metni zaten HTML kaçışlı
  };

  let yetim = 0; const cozulmeyen = [];
  for(const r of indeks){
    if(r === 'index.html' || gelen.get(r) > 0) continue;
    yetim++;
    const tur = r.includes('/') ? r.split('/')[0] : '';
    let adaylar = [], yedek = null;
    if(tur === 'marka-karsilastir'){
      const m = r.match(new RegExp(`^marka-karsilastir/(.+)-vs-(.+)-(${kategoriSlug.join('|')})\\.html$`));
      if(m){ adaylar = [`marka/${m[1]}-${m[3]}.html`, `marka/${m[2]}-${m[3]}.html`]; yedek = `${m[3]}.html`; }
    }else if(tur === 'karsilastir' || tur === 'inceleme'){
      const ps = anaUrunler(html.get(r), r).slice(0, tur === 'karsilastir' ? 2 : 1);
      if(ps.length){
        const urunSayfa = ps.filter(u => acik.has(u));
        const markaSayfa = [...new Set(ps.map(u => marka(urunler.get(u))))].filter(u => acik.has(u));
        adaylar = urunSayfa.length ? urunSayfa : markaSayfa;
        yedek = kategori(urunler.get(ps[0]).cat);
      }
    }else if(/^fiyat-performans-indeksi-\d{4}\.html$/.test(r)){
      adaylar = kategoriSlug.map(s => `${s}.html`);
    }
    adaylar = adaylar.filter(u => acik.has(u));
    if(!adaylar.length && yedek && acik.has(yedek)) adaylar = [yedek];
    if(!adaylar.length){ cozulmeyen.push(r); continue; }
    adaylar.forEach(s => ekle(s, r, adOf(r)));
  }

  let kok = 0;
  for(const [r, eski] of html){
    let h = eski.replace(new RegExp(`\\s*${START}[\\s\\S]*?${END}`), '');
    const liste = (ekler.get(r) || []).sort((a, b) => a.url.localeCompare(b.url));
    if(liste.length && h.includes('</main>')){
      const i = h.lastIndexOf('</main>');
      const blok = `  ${START}
  <section style="margin:24px 0 0;">
    <h2 style="font-size:15px;margin:0 0 10px;">İlgili karşılaştırma ve incelemeler</h2>
    <div style="display:flex;gap:8px;flex-wrap:wrap;">
${liste.map(x => `      <a class="chip-filter" href="${kokeGore(r)}${x.url}">${x.ad}</a>`).join('\n')}
    </div>
  </section>
  ${END}
`;
      h = h.slice(0, i) + blok + h.slice(i);
    }
    const once = h;
    h = h.replace(/(<a\b[^>]*?\shref=")(?:\.\.\/)*index\.html(?=["#])/g, '$1/');
    if(h !== once) kok++;
    if(h !== eski) fs.writeFileSync(path.join(rootDir, r), h);
  }
  console.log(`→ Yetim sayfalar: ${yetim} bulundu, ${yetim - cozulmeyen.length} tanesine ${ekler.size} sayfadan link verildi${cozulmeyen.length ? `; bağlanamayan: ${cozulmeyen.slice(0, 5).join(', ')}` : ''}. index.html linkleri düzeltilen sayfa: ${kok}.`);
}

module.exports = { applyOrphanLinks };
