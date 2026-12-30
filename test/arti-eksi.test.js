const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const { artiEksiKur, kulaklikYapisi } = require('../lib/arti-eksi');
const c = { console, window: {}, document: { documentElement: {}, getElementById: () => null }, getComputedStyle: () => ({ getPropertyValue: () => '' }) };
vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'shared.js'), 'utf8'), c);
const f = artiEksiKur(vm.runInContext('prosConsFor', c));
const k = (id, g, saat, toplam) => ({ id, name: id, cat: 'Kulaklık', specs: { 'Ağırlık (g)': String(g), 'Ürünün Ağırlığı (g)': String(g), 'Pil (saat)': `${toplam} saat`, 'Pil Ömrü (Kulaklık)': `${saat} saat`, 'Pil Ömrü (Kutu ile Toplam)': `${toplam} saat` } });
const l = [k('a', 5.3, 10, 38), k('b', 5.2, 6, 30), k('c', 5.4, 7, 28), k('d', 4.4, 6, 24), k('e', 250, 60, 60), k('f', 260, 70, 70), k('g', 240, 50, 50)];

test('kulak içi model kulak üstüyle kıyaslanmaz, birim bozulmaz, madde tekrar etmez', () => {
  const r = f(l[0], l), h = [...r.pros, ...r.cons];
  assert.ok(!h.some(x => /hafif|ağır/.test(x)), 'benzer ağırlık artı/eksi sayılmaz: ' + h.join(' | '));
  assert.ok(h.some(x => /Tek şarjla pil ömrü kulak içi modellerin ortalamasının üzerinde \(10 saat\)/.test(x)), h.join(' | '));
  assert.ok(!h.some(x => /\d (Kulaklık|Kutu ile Toplam)\)/.test(x)), h.join(' | '));
  assert.equal(new Set(h).size, h.length);
});
test('ağırlığı bilinmeyen kulaklıkta kıyas yapılmaz', () => {
  const p = { id: 'z', name: 'z', cat: 'Kulaklık', specs: { 'Pil Ömrü (Kulaklık)': '10 saat' } };
  assert.equal(kulaklikYapisi(p), null);
  assert.deepEqual(f(p, l), { pros: [], cons: [] });
});
