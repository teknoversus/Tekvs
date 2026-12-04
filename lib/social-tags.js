// ============================================================
// TeknoVersus — eksik Open Graph / Twitter Card etiketlerini tamamlar
// (4 Aralık 2026, seoanalizi.com denetimi).
//
// Sayfa üreticilerinin çoğu (rehber, inceleme, liste, marka, kategori…) kendi
// <head> bölümünü yazarken og:* ve twitter:* etiketlerini atlamıştı. Bu adım
// build'in sonunda, bütün HTML üretildikten sonra çalışır ve YALNIZCA EKSİK
// olan etiketleri ekler; var olanlara dokunmaz. Değerler sayfanın kendi
// <title>, meta description ve canonical bağlantısından türetilir; görsel
// yoksa site görseli (assets/og-image.png, 1200x630) kullanılır. og:image
// boyutları görsel dosyasının gerçek boyutundan okunur.
// ============================================================
const fs = require('fs');
const path = require('path');

const SITE = 'https://teknoversus.com.tr';
const DEFAULT_IMG = SITE + '/assets/og-image.png';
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

// PNG / JPEG / WebP başlığından boyut okur (bağımlılık yok).
function imageSize(file){
  let fd;
  try{
    fd = fs.openSync(file, 'r');
    const b = Buffer.alloc(65536);
    const n = fs.readSync(fd, b, 0, b.length, 0);
    if(n > 24 && b.readUInt32BE(0) === 0x89504e47) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
    if(n > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP'){
      const t = b.toString('ascii', 12, 16);
      if(t === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
      if(t === 'VP8L'){ const v = b.readUInt32LE(21); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1 }; }
      if(t === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
    }
    if(n > 4 && b[0] === 0xff && b[1] === 0xd8){
      let i = 2;
      while(i + 9 < n){
        if(b[i] !== 0xff){ i++; continue; }
        const m = b[i + 1];
        if(m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
        i += 2 + b.readUInt16BE(i + 2);
      }
    }
  }catch(e){ /* boyut okunamadı */ }
  finally{ if(fd !== undefined) try{ fs.closeSync(fd); }catch(e){} }
  return null;
}

const attr = (html, re) => { const m = html.match(re); return m ? m[1] : ''; };
const has = (html, key) => new RegExp(`<meta[^>]+(?:property|name)="${key.replace(/[:.]/g, '\\$&')}"`).test(html);

function applySocialTags({ rootDir }){
  const files = walk(rootDir, rootDir, []);
  const sizeCache = new Map();
  let touched = 0, added = 0;
  for(const f of files){
    let html = fs.readFileSync(f, 'utf8');
    if(!/<\/head>/.test(html)) continue;
    const canonical = attr(html, /<link rel="canonical" href="([^"]+)"/);
    const q = v => String(v).replace(/"/g, '&quot;'); // <title> içindeki çıplak tırnak öznitelik değerini bozmasın
    const title = q(attr(html, /<meta property="og:title" content="([^"]*)"/) || attr(html, /<title>([^<]*)<\/title>/));
    const desc = q(attr(html, /<meta property="og:description" content="([^"]*)"/) || attr(html, /<meta name="description" content="([^"]*)"/));
    if(!title || !canonical) continue; // kimliği belirsiz sayfaya etiket uydurma

    const img = attr(html, /<meta property="og:image" content="([^"]+)"/) || DEFAULT_IMG;
    let size = null;
    if(img.startsWith(SITE + '/')){
      const rel = decodeURIComponent(img.slice(SITE.length + 1).split('?')[0]);
      if(!sizeCache.has(rel)) sizeCache.set(rel, imageSize(path.join(rootDir, rel)));
      size = sizeCache.get(rel);
    }
    const twDesc = desc.length > 200 ? desc.slice(0, 197).replace(/\s+\S*$/, '') + '…' : desc;
    const large = size && size.w / size.h >= 1.6;

    const add = [];
    const want = (key, tag) => { if(!has(html, key)) add.push(tag); };
    want('og:type', `<meta property="og:type" content="website" />`);
    want('og:site_name', `<meta property="og:site_name" content="TeknoVersus" />`);
    want('og:locale', `<meta property="og:locale" content="tr_TR" />`);
    want('og:title', `<meta property="og:title" content="${title}" />`);
    if(desc) want('og:description', `<meta property="og:description" content="${desc}" />`);
    want('og:url', `<meta property="og:url" content="${canonical}" />`);
    want('og:image', `<meta property="og:image" content="${img}" />`);
    if(size){
      want('og:image:width', `<meta property="og:image:width" content="${size.w}" />`);
      want('og:image:height', `<meta property="og:image:height" content="${size.h}" />`);
    }
    want('twitter:card', `<meta name="twitter:card" content="${large ? 'summary_large_image' : 'summary'}" />`);
    want('twitter:title', `<meta name="twitter:title" content="${title}" />`);
    if(twDesc) want('twitter:description', `<meta name="twitter:description" content="${twDesc}" />`);
    want('twitter:image', `<meta name="twitter:image" content="${img}" />`);
    if(!add.length) continue;
    html = html.replace(/<\/head>/, `${add.join('\n')}\n</head>`);
    fs.writeFileSync(f, html);
    touched++; added += add.length;
  }
  console.log(`→ OG/Twitter etiketleri: ${touched} sayfaya ${added} eksik etiket eklendi.`);
}

module.exports = { applySocialTags, imageSize };
