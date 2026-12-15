// ============================================================
// TeknoVersus — bütün sayfalarda aynı üst menü (21 Kasım 2026).
//
// Sayfa üreticilerinin her biri kendi menü bağlantılarını yazıyordu (12+
// farklı kopya, bazıları kaldırılan "#katalog" bölümüne gidiyordu). Bu adım
// build'in sonunda, bütün HTML üretildikten sonra çalışır ve her sayfadaki
// <nav class="nav-links" id="navLinks"> içeriğini aynı bağlantılarla
// değiştirir. Bağlantılar sayfanın klasör derinliğine göre göreli yazılır.
// Görünüm (renk, yazı tipi, footer) styles.css'ten gelir.
// ============================================================
const fs = require('fs');
const path = require('path');

const SKIP_DIRS = new Set(['lib', 'node_modules', 'scripts', 'docs', 'assets', '.git', '.github']);
const SKIP_FILES = new Set(['admin.html', 'offline.html']);

function navLinks(root, isHome, hasFinder){
  const links = [
    [isHome ? '#kategoriler' : `${root}index.html#kategoriler`, 'Kategoriler'],
    [`${root}karsilastirmalar.html`, 'Karşılaştırmalar'],
    [`${root}haberler.html`, 'Haberler'],
    [`${root}yakinda-cikacak.html`, 'Yakında Çıkacak'],
  ];
  // Kategori sayfalarındaki ürün bulucu: category.js bu bağlantıyı yakalayıp sayfa içinde açar.
  // href göreli `?finder=1` = aynı kategori sayfası; JS gecikirse/yüklenmezse sayfa kendini
  // ?finder=1 ile yeniden açar ve category.js init'te Bulucu'yu otomatik açar (bağlam kaybolmaz).
  if(hasFinder && !root) links.push(['?finder=1', 'Bulucu', ' aria-haspopup="dialog"']);
  return links.map(([h, t, attrs = '']) => `      <a href="${h}"${attrs}>${t}</a>`).join('\n');
}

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

// llms.txt keşfi (4 Aralık 2026): dosya kökte var ama sayfalardan ona bağlantı
// yoktu; yapay zekâ araçları <link rel="alternate"> ile bulabilir.
const LLMS_LINK = '<link rel="alternate" type="text/plain" href="/llms.txt" title="llms.txt" />';

function applySiteChrome({ rootDir }){
  const files = walk(rootDir, rootDir, []);
  const re = /(<nav class="nav-links" id="navLinks">)[\s\S]*?(<\/nav>)/;
  let n = 0, m2 = 0;
  for(const f of files){
    let html = fs.readFileSync(f, 'utf8');
    if(!html.includes('rel="alternate" type="text/plain"') && /<\/head>/.test(html)){
      html = html.replace(/<\/head>/, `${LLMS_LINK}\n</head>`);
      fs.writeFileSync(f, html); m2++;
    }
    if(!re.test(html)) continue;
    const rel = path.relative(rootDir, f);
    const depth = rel.split(path.sep).length - 1;
    const root = depth ? '../'.repeat(depth) : '';
    const next = html.replace(re, (m, a, b) => `${a}\n${navLinks(root, rel === 'index.html', /'category\.js'/.test(html))}\n    ${b}`);
    if(next !== html){ fs.writeFileSync(f, next); n++; }
  }
  console.log(`→ Ortak üst menü: ${n} sayfa güncellendi; llms.txt bağlantısı: ${m2} sayfa.`);
}

module.exports = { applySiteChrome };
