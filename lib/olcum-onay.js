// ============================================================
// 26 Aralık 2026: Google Analytics, ziyaretçi istatistik onayı vermeden yüklenmesin (KVKK Çerez Rehberi).
// Şablonlardaki gtag.js etiketi ve ona ait preconnect çıktı HTML'lerinden çıkarılır; betiği onaydan
// sonra consent.js yükler. Satır içi gtag('config') kalır: dataLayer'da bekler, onay yoksa hiç gönderilmez.
// ============================================================
const fs = require('fs');
const path = require('path');

const SKIP = new Set(['node_modules', '.git', '.github', 'docs', 'scripts', 'lib', 'assets']);
const GTAG = /[ \t]*<script\b[^>]*src="https:\/\/www\.googletagmanager\.com\/gtag\/js[^"]*"[^>]*>\s*<\/script>[ \t]*\r?\n?/gi;
const PRE = /[ \t]*<link\b[^>]*href="https:\/\/www\.googletagmanager\.com"[^>]*>[ \t]*\r?\n?/gi;

function walk(dir, out){
  for(const e of fs.readdirSync(dir, { withFileTypes: true })){
    if(SKIP.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if(e.isDirectory()) walk(p, out);
    else if(e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

const olcumTemizle = html => html.includes('/consent.js') ? html.replace(GTAG, '').replace(PRE, '') : html;

function applyOlcumOnay({ rootDir }){
  let n = 0;
  for(const f of walk(rootDir, [])){
    const html = fs.readFileSync(f, 'utf8');
    const out = olcumTemizle(html);
    if(out !== html){ fs.writeFileSync(f, out); n++; }
  }
  console.log(`→ Analytics etiketi onaya bağlandı: ${n} sayfa.`);
}
module.exports = { applyOlcumOnay, olcumTemizle };
