// ============================================================
// Elle yazılmış editör değerlendirmeleri.
//   lib/editorial/karsilastir.json  -> anahtar: iki ürün id'si, sıralı, "|" ile (örn. "n7|n8")
//   lib/editorial/inceleme.json     -> anahtar: ürün id'si
// Bu metinler şablon değil; en çok trafik alan sayfalar için tek tek yazıldı.
// Bir sayfanın metni varsa ilgili generator onu kullanır, yoksa eski
// şablon metin aynen kalır.
// ============================================================
const fs = require('fs');
const path = require('path');

const cache = {};
function load(name){
  if(cache[name]) return cache[name];
  const f = path.join(__dirname, 'editorial', name + '.json');
  let data = {};
  try{ if(fs.existsSync(f)) data = JSON.parse(fs.readFileSync(f, 'utf8')); }
  catch(e){ console.warn(`UYARI: ${f} okunamadı: ${e.message}`); }
  delete data._aciklama;
  cache[name] = data;
  return data;
}

const esc = s => (s||'').toString().replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const MONTHS = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
function trDate(iso){
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? `${+m[3]} ${MONTHS[+m[2]-1]} ${m[1]}` : '';
}

function editorialForPair(idA, idB){
  return load('karsilastir')[[String(idA), String(idB)].sort().join('|')] || null;
}
function editorialPairKeys(){
  return Object.keys(load('karsilastir'));
}
function editorialForProduct(id){
  return load('inceleme')[String(id)] || null;
}

// Ürün sayfası (urun/*.html) kısa editör notu — inceleme sayfasındakinden ayrı metin.
function editorialForProductPage(id){
  return load('urun')[String(id)] || null;
}

function paragraphs(list){
  return (list || []).map(t => `  <p style="font-size:14px;line-height:1.75;margin:0 0 12px;">${esc(t)}</p>`).join('\n');
}

// Karşılaştırma sayfası bloğu. nameOf: id -> ürün adı
function renderPairEditorial(ed, nameOf){
  const secim = (ed.secim || []).map(s =>
    `    <li style="margin-bottom:8px;"><strong>${esc(nameOf(s.urun) || s.urun)} alın:</strong> ${esc(s.metin)}</li>`).join('\n');
  return `
  <section class="editor-review" style="border:1px solid var(--line);border-radius:12px;padding:18px 18px 8px;margin:22px 0;background:var(--surface,#fff);">
  <h2 style="font-size:17px;margin:0 0 4px;">${esc(ed.baslik || 'Editör Değerlendirmesi: Hangisini Almalısınız?')}</h2>
  <div style="font-size:12.5px;color:var(--ink-soft);margin:0 0 14px;"><a href="../yazar/sinan-tanri.html" rel="author" style="color:inherit;">Sinan Tanrı</a>${ed.tarih ? ` · ${trDate(ed.tarih)} tarihinde güncellendi` : ''}</div>
${paragraphs(ed.metin)}
${secim ? `  <ul style="font-size:14px;line-height:1.7;padding-left:18px;margin:4px 0 12px;">\n${secim}\n  </ul>` : ''}
${ed.sonuc ? `  <p style="font-size:14px;line-height:1.75;margin:0 0 12px;font-weight:600;">${esc(ed.sonuc)}</p>` : ''}
${ed.rehber ? `  <p style="font-size:14px;margin:0 0 12px;"><a href="${esc(ed.rehber.url)}">${esc(ed.rehber.ad)}</a></p>` : ''}
  </section>`;
}

// İnceleme sayfası bloğu (Kısa cevap'ın hemen altına girer).
// Zengin biçim: ed.bolumler [{h, p[]}] varsa başlıklı bölümler; yoksa eski tek blok (ed.metin).
function renderProductEditorial(ed){
  const govde = (ed.bolumler || []).length
    ? ed.bolumler.map(b => `  <h2 style="font-size:17px;margin:24px 0 8px;">${esc(b.h)}</h2>\n${paragraphs(b.p)}`).join('\n')
    : `  <h2 style="font-size:17px;margin:20px 0 4px;">${esc(ed.baslik || 'Editör Değerlendirmesi')}</h2>
  <div style="font-size:12.5px;color:var(--ink-soft);margin:0 0 12px;"><a href="../yazar/sinan-tanri.html" rel="author" style="color:inherit;">Sinan Tanrı</a>${ed.tarih ? ` · ${trDate(ed.tarih)} tarihinde güncellendi` : ''}</div>
${paragraphs(ed.metin)}`;
  return `
  <section class="editor-review" style="margin:0 0 8px;">
${govde}
  </section>`;
}

// Zengin incelemede rakip tablosu: değerler katalogdan gelir, elle yazılmaz.
// p: incelenen ürün; rakipler: [{ product, url }]; alanlar: teknik alan adları.
function renderRivalTable(p, rakipler, alanlar, isMissing){
  if(!rakipler.length) return '';
  const cols = [{ product: p, url: '' }, ...rakipler];
  const fiyat = x => { const n = parseFloat(String((x.specs || {})['Fiyat (₺)'] || '').replace(',', '.')); return n > 0 ? `${Math.round(n).toLocaleString('tr-TR')} TL` : 'Fiyat bilgisi yok'; };
  const deger = (x, k) => { const v = (x.specs || {})[k]; return v === undefined || isMissing(v) ? 'Belirtilmemiş' : String(v).replace(/^(\d+)\.0+$/, '$1'); };
  const rows = [['Güncel fiyat', cols.map(c => fiyat(c.product))], ...alanlar.map(k => [k, cols.map(c => deger(c.product, k))])]
    .filter(([, v]) => v.some(x => x !== 'Belirtilmemiş'));
  const td = 'padding:9px 10px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top;';
  return `
  <h2 style="font-size:17px;margin:26px 0 8px;">Rakipleriyle karşılaştırma</h2>
  <div style="overflow-x:auto;margin:0 0 8px;"><table style="width:100%;min-width:560px;border-collapse:collapse;font-size:13px;">
    <thead><tr><th scope="col" style="${td}"></th>${cols.map(c => `<th scope="col" style="${td}">${c.url ? `<a href="${esc(c.url)}">${esc(c.product.name)}</a>` : esc(c.product.name)}</th>`).join('')}</tr></thead>
    <tbody>
${rows.map(([k, v]) => `      <tr><th scope="row" style="${td}font-weight:500;color:var(--ink-soft);">${esc(k)}</th>${v.map((x, n) => `<td style="${td}${n === 0 ? 'font-weight:600;' : ''}">${esc(x)}</td>`).join('')}</tr>`).join('\n')}
    </tbody>
  </table></div>
  <p style="font-size:12.5px;color:var(--ink-soft);margin:0 0 16px;">Fiyatlar kataloğumuzdaki son değerlerdir, mağazaya göre değişebilir.</p>`;
}

// Ürün sayfası bloğu (teknik tablonun ve satın alma düğmelerinin altına girer).
function renderProductPageEditorial(ed){
  return `
  <section class="editor-review" style="border:1px solid var(--line);border-radius:12px;padding:16px 18px 6px;margin:20px 0;background:var(--surface,#fff);">
  <h2 style="font-size:16px;margin:0 0 4px;">${esc(ed.baslik || 'Editörün Notu')}</h2>
  <div style="font-size:12.5px;color:var(--ink-soft);margin:0 0 12px;"><a href="../yazar/sinan-tanri.html" rel="author" style="color:inherit;">Sinan Tanrı</a>${ed.tarih ? ` · ${trDate(ed.tarih)}` : ''}</div>
${paragraphs(ed.metin)}
${ed.kimler ? `  <p style="font-size:14px;line-height:1.75;margin:0 0 12px;"><strong>Kimler için uygun?</strong> ${esc(ed.kimler)}</p>` : ''}
  </section>`;
}

module.exports = { renderRivalTable, trDate, editorialForProductPage, renderProductPageEditorial, editorialPairKeys, editorialForPair, editorialForProduct, renderPairEditorial, renderProductEditorial };
