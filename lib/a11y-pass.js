// ============================================================
// TeknoVersus — erişilebilirlik ve bağlantı ön ısıtma geçişi (5 Aralık 2026).
//
// Build'in sonunda, bütün HTML üretildikten sonra çalışır (applySiteChrome gibi).
// Sayfa üreticilerinin hepsini tek tek değiştirmek yerine çıktıyı düzeltir:
//   1) "İçeriğe atla" bağlantısı: klavye ve ekran okuyucu kullanıcıları menüyü
//      her sayfada tekrar dolaşmadan doğrudan ana içeriğe geçebilsin.
//      <main> etiketine id yoksa id="icerik" verilir.
//   2) Mobil menü düğmesi (☰): görünür metni olmadığı için ekran okuyucuya
//      "Menü" diye okunması için aria-label ve aria-controls eklenir.
//   3) Google etiketi ve AdSense için preconnect: bu alan adlarına bağlantı
//      erkenden açılır, ilk yükleme kısalır. Yalnızca sayfada o script varsa eklenir.
// Her adım "zaten varsa dokunma" mantığıyla çalışır; tekrar çalıştırmak zararsız.
// ============================================================
const fs = require('fs');
const path = require('path');

const SKIP_DIRS = new Set(['lib', 'node_modules', 'scripts', 'docs', 'assets', '.git', '.github']);
const SKIP_FILES = new Set(['admin.html', 'offline.html']);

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

const PRECONNECT = [
  { test: /googletagmanager\.com\/gtag\/js/, href: 'https://www.googletagmanager.com' },
  { test: /pagead2\.googlesyndication\.com/, href: 'https://pagead2.googlesyndication.com' },
];

function fixHtml(html){
  let out = html;

  // 1) İçeriğe atla
  if(!out.includes('class="skip-link"')){
    const mainTag = out.match(/<main\b[^>]*>/);
    if(mainTag){
      let id = (mainTag[0].match(/\sid="([^"]+)"/) || [])[1];
      if(!id){
        id = 'icerik';
        out = out.replace(mainTag[0], mainTag[0].replace(/^<main/, '<main id="icerik"'));
      }
      // tabindex="-1": bağlantıya basınca odak da ana içeriğe geçsin (ekran okuyucu oradan devam eder).
      const cur = out.match(/<main\b[^>]*>/)[0];
      if(!/\stabindex=/.test(cur)) out = out.replace(cur, cur.replace(/^<main/, '<main tabindex="-1"'));
      // Gizleme kuralı sayfanın içinde de durur: deploy sırasında HTML styles.css'ten önce
      // yüklenirse ya da tarayıcı eski CSS'i önbellekten getirirse bağlantı görünür kalmasın.
      if(!out.includes('id="skip-link-css"')) out = out.replace(/<\/head>/, `<style id="skip-link-css">.skip-link{position:absolute;left:12px;top:-60px;z-index:1000}.skip-link:focus{top:12px}</style>\n</head>`);
      out = out.replace(/<body\b[^>]*>/, m => `${m}\n<a class="skip-link" href="#${id}">İçeriğe atla</a>`);
    }
  }

  // 2) Menü düğmesi
  out = out.replace(/<button class="burger" id="burgerBtn"(?![^>]*aria-label)([^>]*)>/g,
    '<button class="burger" id="burgerBtn" type="button" aria-label="Menüyü aç" aria-controls="navLinks"$1>');

  // 3) preconnect
  for(const p of PRECONNECT){
    if(p.test.test(out) && !out.includes(`rel="preconnect" href="${p.href}"`)){
      out = out.replace(/<head>/, `<head>\n<link rel="preconnect" href="${p.href}" crossorigin />`);
    }
  }
  return out;
}

function applyA11y({ rootDir }){
  const files = walk(rootDir, rootDir, []);
  let n = 0;
  for(const f of files){
    const html = fs.readFileSync(f, 'utf8');
    const next = fixHtml(html);
    if(next !== html){ fs.writeFileSync(f, next); n++; }
  }
  console.log(`→ Erişilebilirlik/preconnect geçişi: ${n} sayfa güncellendi.`);
}

module.exports = { applyA11y, fixHtml };
