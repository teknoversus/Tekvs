const test = require('node:test'), assert = require('node:assert');
const { ayni, normal, sayi, tip } = require('../lib/ozellik-normal');
const F = 'Desteklenen Maksimum Flash Bellek Boyutu';
test('aynı anlama gelen değerler eşit', () => {
  for(const [k, a, b] of [
    [F, 'Yok (genişletilemez)', 'Harici Hafıza Yok'], [F, '1 TB', '1024 GB'], [F, '1 TB', '1 TB (MicroSD ile)'],
    ['Kulaklık Girişi', 'Yok', 'Hayır'], ['Kulaklık Girişi', 'Var', 'Var (3.5mm)'], ['RAM Yükseltilebilir', 'Evet', 'Var'], ['RAM Yükseltilebilir', 'Hayır (lehimli)', 'Yok'],
    ['Kablosuz Şarj', 'Destekleniyor', 'True'], ['Konektör Türü', 'USB Type-C', 'USB-C'], ['Konektör Türü', 'Micro USB', 'Micro-USB'],
    ['Yenileme Hızı (Hz)', '120Hz', '120 Hz'], ['Yenileme Hızı (Hz)', '120.0', '120'], ['Pil (mAh)', '5000 mAh', '5.000 mAh'], ['Pil (mAh)', '5000.0', '5000'],
    ['Ekran (inç)', '6.9', '6,9'], ['Çözünürlük', '3120x1440', '1440 x 3120'], ['Su Geçirmezlik', 'IP68 / IP69', 'IP69, IP68'],
    ['Bağlantı Teknolojisi', 'Wi-Fi 7 / Bluetooth 6.0 / NFC', 'Wi-Fi 7, Bluetooth 6, NFC'], ['Güvenlik Özelliği', 'Ekran altı parmak izi', 'Ekran İçi Parmak İzi Okuyucu'],
    ['Depolama (GB)', '256 / 512', '256 GB / 512 GB'], ['Kamera (MP)', '48.0', '48'], ['İşlemci', 'Apple A19 Pro', 'apple a19 pro'] ])
    assert.ok(ayni(k, a, b), `${k}: ${a} = ${b}`);
});
test('farklı değerler farklı kalır', () => {
  for(const [k, a, b] of [ ['Kulaklık Girişi', 'Var', 'Yok'], [F, '1 TB', '2 TB'], ['Konektör Türü', 'USB Type-C', 'Lightning'], ['Ekran (inç)', '6.9', '6.7'],
    ['Kamera (MP)', '48', '200 MP + 50 MP'], ['Su Geçirmezlik', 'IP68', 'IP67'], ['GPS', 'Var (çift bantlı)', 'Var (çok bantlı)'], ['Çözünürlük', '2400x1080', '2340x1080'] ])
    assert.ok(!ayni(k, a, b), `${k}: ${a} ≠ ${b}`);
});
test('bilinmeyen değer false sayılmaz ve eşit çıkmaz', () => {
  for(const v of ['', '-', 'Belirtilmemiş', null, undefined]) assert.strictEqual(normal('Kablosuz Şarj', v), null);
  assert.ok(!ayni('Kablosuz Şarj', 'Belirtilmemiş', 'Yok')); assert.ok(!ayni('Kablosuz Şarj', '', ''));
});
test('Türkçe sayı biçimi', () => { assert.equal(sayi('5.000 mAh'), 5000); assert.equal(sayi('6,9'), 6.9); assert.equal(sayi('8.75'), 8.75); assert.equal(sayi('1.234.567,5'), 1234567.5); });
test('megapikselde üstünlük yönü yok', () => { assert.equal(tip('Kamera (MP)').yon, 0); assert.equal(tip('Ürünün Ağırlığı (g)').yon, -1); });
