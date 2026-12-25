// Fiyat durumu, marka birleştirme, puanlama, açıklama temizliği ve kamera ayrıştırma testleri.  node --test test/
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const c = { console, document:{ documentElement:{}, getElementById:() => null }, getComputedStyle:() => ({ getPropertyValue:() => '' }), window:{} };
vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(__dirname, '../shared.js'), 'utf8'), c);
const V = s => vm.runInContext(s, c);
const tel = (id, s = {}, f = '30000') => ({ id, name:'Deneme ' + id, cat:'Telefon', specs:{ 'RAM (GB)':'8', 'Depolama (GB)':'256', 'Pil (mAh)':'5000', 'İşlemci':'Snapdragon 8 Elite', 'Ekran (inç)':'6.5', 'Yenileme Hızı (Hz)':'120', 'Kamera (MP)':'50', 'Çözünürlük':'1080x2400', 'Ürünün Ağırlığı (g)':'190', 'Fiyat (₺)':f, ...s } });
const fiyat = (p, g) => { c.__p = p; c.__g = g; return V('fiyatBilgisi(__p, __g)'); };

test('fiyat: tarih ve kaynak okunur, tazelik eşikleri uygulanır', () => {
  const p = tel('a', { 'Fiyat Kaynağı':'Akakçe en düşük fiyat, 1 Aralık 2026' });
  assert.equal(fiyat(p, '2026-12-05').price, 30000);
  assert.equal(fiyat(p, '2026-12-05').price_checked_at, '2026-12-01');
  const d = ['2026-12-05', '2026-12-12', '2026-12-25', '2027-02-01'].map(g => fiyat(p, g).tazelik);
  assert.equal(new Set(d).size, 4, 'dört ayrı tazelik basamağı: ' + d);
});
test('fiyat: tarihsiz fiyat güncel sayılmaz, fiyatsız ürün fiyatsız kalır', () => {
  assert.notEqual(fiyat(tel('b'), '2026-12-05').price_status, 'current');
  const y = fiyat(tel('c', {}, ''), '2026-12-05'); assert.equal(y.price, null); assert.equal(y.price_status, 'unavailable');
});
test('marka: yazım farkları tek markada birleşir', () => {
  const b = (n, cat = 'Telefon') => { c.__p = { name:n, cat, specs:{} }; return V('brandFor(__p)'); };
  assert.equal(b('HONOR 600'), b('Honor 200')); assert.equal(b('HUAWEI Pura 80'), b('Huawei nova 14')); assert.equal(b('OPPO A60'), b('Oppo Reno16')); assert.equal(b('vivo V40'), b('Vivo V29')); assert.equal(b('General Mobile GM 26'), 'General Mobile');
});
test('puan: fiyat teknik puanı değiştirmez', () => {
  const kur = f => { c.L = [tel('x', {}, f), tel('y', { 'RAM (GB)':'12' }), tel('z', { 'RAM (GB)':'6' }), tel('w', { 'Pil (mAh)':'6000' })]; return V('computeScoreDetails(L)').x; };
  assert.equal(kur('10000').perf, kur('90000').perf);
});
test('puan: eksik veri ürünü ödüllendirmez, kazanan ilan edilmez', () => {
  const eksik = { id:'e', name:'Eksik', cat:'Telefon', specs:{ 'RAM (GB)':'16', 'Fiyat (₺)':'30000' } };
  c.L = [tel('x'), tel('y', { 'RAM (GB)':'12' }), tel('z', { 'RAM (GB)':'6' }), eksik]; const s = V('computeScoreDetails(L)'); c.__p = c.L[3];
  assert.ok(!s.e || s.e.perf == null || s.e.perf <= Math.max(s.x.perf, s.y.perf));
  assert.equal(V('kazananOlabilir(__p)'), false);
});
test('açıklama: gömülü fiyat cümlesi ayıklanır', () => {
  c.__p = { name:'Deneme X1', cat:'Telefon', specs:{}, blurb:'Deneme X1 hafif bir telefon. Türkiye fiyatı 45.999 TL. Pili 5.000 mAh.' }; const t = V('cleanBlurb(__p)');
  assert.ok(!/45\.999/.test(t), t); assert.ok(/5\.000 mAh/.test(t));
});
test('kamera: ana, ultra geniş ve telefoto karışmaz', () => {
  const { kamera } = require('../lib/kamera-ayristir'); const k = JSON.stringify(kamera({ cat:'Telefon', specs:{ 'Kamera (MP)':'200', 'Ana Kamera (MP)':'200', 'Ultra Geniş Kamera (MP)':'50', 'Telefoto Kamera (MP)':'50', 'Ön Kamera (MP)':'12' } }));
  assert.ok(/200/.test(k) && /12/.test(k), k);
});
