// ============================================================
// 12 Aralık 2026: noindex sayfalarda AdSense yüklenmesin.
//
// AdSense, sayfanın dizinde olup olmadığına bakmaksızın reklam gösterilen
// sayfaları inceler. Trafik almayan/ince otomatik sayfaları noindex yapıyoruz
// (lib/trafik-noindex.js, lib/site-quality.js); bu sayfalar reklam yükleyici
// script'ini taşımaya devam ederse "az değerli içerikte reklam" riski sürer.
// Bu adım TÜM noindex sayfalardan adsbygoogle.js script'ini çıkarır. Sayfalar
// zaten indekste olmadığı için gelir kaybı yoktur. Build'in EN SONUNDA, tüm
// noindex kararları verildikten sonra çalışır. Sayfa indekse geri açılırsa
// (noindex kalkarsa) script bir sonraki build'de üreticiden yeniden gelir.
// ============================================================
const fs = require('fs');
const path = require('path');

const NOINDEX_RE = /<meta\s+name="robots"\s+content="[^"]*noindex/i;
const AD_SCRIPT_RE = /[ \t]*<script\b[^>]*src="https:\/\/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js[^"]*"[^>]*>\s*<\/script>[ \t]*\r?\n?/gi;

function walk(dir, out){
  for(const e of fs.readdirSync(dir, { withFileTypes: true })){
    if(e.name.startsWith('.') || e.name === 'node_modules' || e.name === 'lib' || e.name === 'docs' || e.name === 'scripts' || e.name === 'assets') continue;
    const p = path.join(dir, e.name);
    if(e.isDirectory()) walk(p, out);
    else if(e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

function stripAdsFromNoindexPages({ rootDir }){
  let seen = 0, stripped = 0;
  for(const f of walk(rootDir, [])){
    seen++;
    let html;
    try{ html = fs.readFileSync(f, 'utf8'); }catch(e){ continue; }
    if(!NOINDEX_RE.test(html) || !/adsbygoogle\.js/.test(html)) continue;
    const out = html.replace(AD_SCRIPT_RE, '');
    if(out !== html){ fs.writeFileSync(f, out); stripped++; }
  }
  console.log(`→ noindex sayfalardan AdSense script'i çıkarıldı: ${stripped} sayfa (${seen} HTML tarandı).`);
  return stripped;
}

module.exports = { stripAdsFromNoindexPages };
