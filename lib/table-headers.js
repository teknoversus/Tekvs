// ============================================================
// TeknoVersus — tablo başlıkları (4 Aralık 2026, seoanalizi.com denetimi).
//
// Birçok üretici tablo başlığını <td> ile yazmıştı (karşılaştırma tablosunun
// <thead>'i, ürün/inceleme/rehber özellik tabloları). Ekran okuyucular ve
// arama motorları başlık hücrelerini <th> ile ayırt eder. Bu adım build'in
// sonunda çalışır:
//   • <thead> içindeki <td>  → <th scope="col">
//   • <th> içermeyen gövde satırlarının ilk hücresi (etiket sütunu) → <th scope="row">
// Görünüm styles.css'teki "th[scope=row]" sıfırlamasıyla aynı kalır.
// ============================================================
const fs = require('fs');
const path = require('path');

const SKIP_DIRS = new Set(['lib', 'node_modules', 'scripts', 'docs', '.git', '.github']);
const SKIP_FILES = new Set(['admin.html', 'offline.html', '404.html']);

function walk(dir, rootDir, out){
  for(const e of fs.readdirSync(dir, { withFileTypes: true })){
    if(e.isDirectory()){
      if(dir === rootDir && SKIP_DIRS.has(e.name)) continue;
      walk(path.join(dir, e.name), rootDir, out);
    }else if(e.name.endsWith('.html')){
      if(dir === rootDir && SKIP_FILES.has(e.name)) continue;
      out.push(path.join(dir, e.name));
    }
  }
  return out;
}

function fixTable(table){
  let t = table;
  // thead içindeki td'ler sütun başlığı olur
  t = t.replace(/<thead>([\s\S]*?)<\/thead>/, (m, inner) =>
    '<thead>' + inner.replace(/<td(\s[^>]*)?>([\s\S]*?)<\/td>/g, (mm, a, c) => `<th scope="col"${a || ''}>${c}</th>`) + '</thead>');
  // gövdede hiç <th> yoksa, her satırın ilk <td>'si satır başlığı olur
  const bodyStart = t.search(/<tbody|<tr/);
  const body = bodyStart >= 0 ? t.slice(bodyStart) : '';
  const bodyNoHead = body.replace(/<thead>[\s\S]*?<\/thead>/, '');
  if(/<th[\s>]/.test(bodyNoHead)) return t;
  return t.replace(/(<tr[^>]*>\s*)<td(\s[^>]*)?>([\s\S]*?)<\/td>/g, (m, tr, a, c) => {
    const text = c.replace(/<[^>]+>/g, '').trim();
    if(!text || /^[\d.,%\s#₺-]+$/.test(text)) return m; // sıra numarası / sayı sütunu: başlık değil
    return `${tr}<th scope="row"${a || ''}>${c}</th>`;
  });
}

function applyTableHeaders({ rootDir }){
  let pages = 0, tables = 0;
  for(const f of walk(rootDir, rootDir, [])){
    const html = fs.readFileSync(f, 'utf8');
    if(!html.includes('<table')) continue;
    let n = 0;
    const next = html.replace(/<table[\s\S]*?<\/table>/g, tb => { const r = fixTable(tb); if(r !== tb) n++; return r; });
    if(n){ fs.writeFileSync(f, next); pages++; tables += n; }
  }
  console.log(`→ Tablo başlıkları: ${pages} sayfada ${tables} tablo düzeltildi.`);
}

module.exports = { applyTableHeaders };
