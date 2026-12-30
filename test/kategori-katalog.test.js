// Kategori kataloğundan hesaplanan puanlar, tüm katalogdan hesaplananla aynı olmalı.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const kok = path.join(__dirname, '..');
const { kategoriKatalogYaz, SLUG } = require('../lib/kategori-katalog');

function yukle(){
  const c = { console, window: {}, document: { documentElement: {}, getElementById: () => null }, getComputedStyle: () => ({ getPropertyValue: () => '' }) };
  vm.createContext(c);
  vm.runInContext(fs.readFileSync(path.join(kok, 'shared.js'), 'utf8'), c);
  return l => { c.__l = JSON.stringify(l); return JSON.parse(vm.runInContext('JSON.stringify(computeScoreDetails(prepareProducts(JSON.parse(__l))))', c)); };
}
const KAYNAK = process.env.KATALOG || '';
const ornek = () => Object.keys(SLUG).flatMap((cat, k) => Array.from({ length: 8 }, (_, i) => ({ id: `u${k}_${i}`, name: `Ürün ${k} ${i}`, cat, addedAt: `2026-0${1 + i % 7}-01`, upcoming: false,
  specs: { 'Fiyat (₺)': String(9000 + i * 3500), 'RAM (GB)': String(4 + i * 2), 'Depolama (GB)': '256', 'Pil (mAh)': String(4000 + i * 200), 'İşlemci': 'Snapdragon 8 Elite', 'Ekran (inç)': '6.7' } })));

test('kategori kataloğu: bölme eksiksiz, puanlar tüm katalogla aynı', () => {
  const l = KAYNAK ? JSON.parse(fs.readFileSync(KAYNAK, 'utf8')) : ornek();
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'katalog-'));
  fs.mkdirSync(path.join(d, 'assets'));
  fs.writeFileSync(path.join(d, 'assets', 'urunler.json'), JSON.stringify(l));
  kategoriKatalogYaz(d);
  const tum = yukle()(l);
  let n = 0;
  for(const cat of Object.keys(SLUG)){
    const p = JSON.parse(fs.readFileSync(path.join(d, 'assets', `urunler-${SLUG[cat]}.json`), 'utf8'));
    n += p.length;
    const ayri = yukle()(p);
    for(const u of p) assert.deepEqual(ayri[u.id], tum[u.id], `${cat}: ${u.name}`);
  }
  assert.equal(n, l.length);
});
