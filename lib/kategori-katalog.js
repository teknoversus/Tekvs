// assets/urunler.json'dan kategori başına ayrı katalog (assets/urunler-telefon.json ...) ve
// "Son gezdiklerin" şeridi için ad listesi (assets/urunler-ad.json: [id, ad, kategori]) üretir.
// Dosyalar eksikse category.js tüm kataloğa (urunler.json) döner.
const fs = require('fs');
const path = require('path');
const SLUG = { 'Telefon':'telefon', 'Dizüstü':'dizustu', 'Kulaklık':'kulaklik', 'Kamera':'kamera',
  'Akıllı Saat':'akilli-saat', 'Tablet':'tablet', 'Televizyon':'televizyon' };

function kategoriKatalogYaz(rootDir){
  const klasor = path.join(rootDir, 'assets');
  const hepsi = JSON.parse(fs.readFileSync(path.join(klasor, 'urunler.json'), 'utf8'));
  Object.keys(SLUG).forEach(cat => {
    fs.writeFileSync(path.join(klasor, `urunler-${SLUG[cat]}.json`), JSON.stringify(hepsi.filter(p => p.cat === cat)));
  });
  fs.writeFileSync(path.join(klasor, 'urunler-ad.json'), JSON.stringify(hepsi.map(p => [p.id, p.name, p.cat])));
}
module.exports = { kategoriKatalogYaz, SLUG };
