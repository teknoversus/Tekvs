const test = require('node:test'), assert = require('node:assert');
const puan = require('../lib/puan'), { butceVerisi, butceHtml } = require('../lib/home-butce');
const bilgi = p => ({ price: p.fiyat, price_status: p.eski ? 'outdated' : 'current' });
const kur = products => puan.kur({ computeScoreDetails: l => Object.fromEntries(l.map(p => [p.id, { perf: p.perf, value: 50 }])), fiyatBilgisi: bilgi }, products);
const urunler = Array.from({ length: 30 }, (_, i) => ({ id: 'u' + i, name: 'Model ' + i, cat: 'Telefon', fiyat: 5000 + i * 4000, perf: i * 3 }));
const ctx = products => { kur(products); return { products, productSlug: p => p.id, exists: () => true }; };
test('bütçe çubuğu: seçilenler bütçeyi aşmaz, puana göre sıralıdır, sayılar tutar', () => {
  const V = butceVerisi(ctx(urunler)), K = V.k[0];
  K.r.forEach((r, i) => {
    r.forEach(u => assert.ok(V.u[u][2] <= (i + 1) * K.s));
    for(let j = 1; j < r.length; j++) assert.ok(V.u[r[j - 1]][3] >= V.u[r[j]][3]);
    assert.equal(K.n[i], urunler.filter(p => p.fiyat <= (i + 1) * K.s).length);
    const enIyi = Math.max(...urunler.filter(p => p.fiyat <= (i + 1) * K.s).map(p => p.perf));
    assert.equal(V.u[r[0]][3], enIyi);
  });
});
test('bütçe çubuğu: fiyatı eski ürün sayılmaz', () => {
  const V = butceVerisi(ctx([...urunler, { id: 'eski', name: 'Eski', cat: 'Telefon', fiyat: 9000, perf: 100, eski: true }]));
  assert.ok(!V.u.some(u => u[0] === 'Eski'));
});
test('bütçe çubuğu: fiyatlı ürün yoksa başlık ve arama kalır, JSON güvenli gömülür', () => {
  assert.match(butceHtml(ctx([])).html, /homeSearchInput/);
  const h = butceHtml(ctx(urunler.map(p => ({ ...p, name: p.name + ' </script>' })))).html;
  assert.equal((h.match(/<\/script>/g) || []).length, 2);
});
