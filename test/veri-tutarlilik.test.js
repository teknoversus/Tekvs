const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const c = { console, document:{ documentElement:{}, getElementById:() => null }, getComputedStyle:() => ({ getPropertyValue:() => '' }), window:{} };
vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'shared.js'), 'utf8'), c);
const hazir = (cat, specs) => { c.x = { id: 'x', name: 'Deneme', cat, specs }; return vm.runInContext('prepareProduct(x)', c).specs; };
const fiyat = specs => { c.x = { specs }; return vm.runInContext('fiyatBilgisi(x, "2026-12-29T12:00:00+03:00")', c); };
test('saat: gün varken belirsiz "Pil (saat)" gösterilmez', () => {
  const s = hazir('Akıllı Saat', { 'Pil (saat)': '32', 'Pil Süresi (Gün)': '1.67' });
  assert.equal(s['Pil (saat)'], undefined); assert.equal(s['Pil Süresi (Gün)'], '1.67');
});
test('saat: AOD açık/kapalı ayrı kalır, gün kapalıdan hesaplanır', () => {
  const s = hazir('Akıllı Saat', { 'Pil Süresi, AOD Kapalı (saat)': '40', 'Pil Süresi, AOD Açık (saat)': '30', 'Pil (saat)': '32', 'Pil Süresi (Gün)': '1.2' });
  assert.equal(s['Pil Süresi (Gün)'], '1.7'); assert.equal(s['Pil Süresi, AOD Açık (saat)'], '30'); assert.equal(s['Pil (saat)'], undefined);
});
test('saat: tek değer saatse korunur, başka kategoriye dokunulmaz', () => {
  assert.equal(hazir('Akıllı Saat', { 'Pil (saat)': '18' })['Pil (saat)'], '18');
  assert.equal(hazir('Kulaklık', { 'Pil (saat)': '30', 'Pil Süresi (Gün)': '2' })['Pil (saat)'], '30');
});
test('fiyat türleri ayrılır; günü olmayan fiyata sıfır denmez', () => {
  assert.equal(fiyat({ 'Fiyat (₺)': '1000', 'Fiyat Kaynağı': 'Akakçe en düşük fiyat, 25 Aralık 2026' }).price_type, 'Sıfır');
  assert.equal(fiyat({ 'Fiyat (₺)': '1000' }).price_type, 'Kontrol edilmemiş');
  assert.equal(fiyat({ 'Fiyat (₺)': '1000', 'Fiyat Türü': 'İkinci el' }).price_type, 'İkinci el');
  assert.equal(fiyat({ 'Fiyat (₺)': '1000', 'Fiyat Türü': 'Yenilenmiş' }).price_type, 'Yenilenmiş');
  assert.equal(fiyat({ 'Fiyat (₺)': '1000', 'Fiyat Kaynağı': 'Tahmini' }).price_status, 'estimated');
});
test('aylık rapor: yetersiz veri yayımlanmaz, değişim aynı ürünlerden hesaplanır', () => {
  const { ozet, degisim } = require('../scripts/aylik-fiyat');
  assert.ok(ozet({ Tablet: { a: 1, b: 2 } }, { Tablet: 5 }).Tablet.yetersiz);
  const o = {}, s = {}; for(let i = 0; i < 25; i++){ o['u' + i] = 100; s['u' + i] = 110; } s.yeni = 99999;
  const d = degisim({ Tablet: o }, { Tablet: s }).Tablet; assert.equal(d.ortak, 25); assert.equal(d.medyanYuzde, 10); assert.equal(d.artan, 25);
  assert.ok(degisim({ Kamera: { a: 1 } }, { Kamera: { a: 2 } }).Kamera.yetersiz);
});
