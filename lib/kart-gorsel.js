// Kategori kartlarının görseli: üreticinin fotoğrafı varsa o, yoksa sitenin kendi çizimi (26 Aralık 2026).
// Aynı çizim tek dosyaya yazılır (ad = içerik hash'i), böylece 1.000+ ürün için birkaç düzine küçük SVG yeter.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { productIllustrationFor } = require('./product-illustrations');
function kartGorselleri({ products, illustrationFor, productPhotoFor, colorFor, rootDir }){
  const dir = path.join(rootDir, 'assets', 'cizim'), yazilan = new Set(), out = {};
  fs.mkdirSync(dir, { recursive: true });
  products.forEach(p => {
    const f = productPhotoFor(p);
    if(f && f.thumb){ out[p.id] = { u: f.thumb.replace(/^\//, ''), w: f.tw || 600, h: f.th || 600, f: 1 }; return; }
    const renk = colorFor(p.cat);
    let svg = productIllustrationFor(p.id, renk, 'k') || illustrationFor(p.cat, renk, 'k');
    if(!svg) return;
    svg = svg.trim(); if(!/xmlns=/.test(svg)) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    const ad = `k-${crypto.createHash('sha1').update(svg).digest('hex').slice(0, 10)}.svg`;
    if(!yazilan.has(ad)){ fs.writeFileSync(path.join(dir, ad), svg); yazilan.add(ad); }
    const o = svg.match(/<svg[^>]*?\bwidth="(\d+)[^>]*?\bheight="(\d+)/) || [0, 160, 180];
    out[p.id] = { u: `assets/cizim/${ad}`, w: +o[1], h: +o[2] };
  });
  console.log(`→ Kategori kartı görselleri: ${Object.values(out).filter(x => x.f).length} fotoğraf, ${yazilan.size} ayrı çizim`);
  return out;
}
module.exports = { kartGorselleri };
