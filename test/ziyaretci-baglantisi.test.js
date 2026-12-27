// Ziyaretçi sayfaları veritabanına ya da üçüncü taraf dosya sunucularına bağlanmamalı (KVKK 9, 27 Aralık 2026).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const kok = path.join(__dirname, '..');
const oku = f => fs.readFileSync(path.join(kok, f), 'utf8');

test('sbFetch yönetim paneli dışında istek atmaz', () => {
  assert.match(oku('shared.js'), /async function sbFetch\(path, options\)\{\s*if\(!TV_IS_ADMIN_PAGE\) return/);
});
test('CSP: Supabase izni yalnızca admin.html kuralında', () => {
  const satir = oku('.htaccess').split('\n').filter(s => s.includes('Header always set Content-Security-Policy'));
  assert.equal(satir.length, 2);
  assert.ok(!satir[0].includes('supabase.co'));
  assert.ok(satir[1].includes('supabase.co'));
});
test('yazı tipi ve betikler kendi sunucumuzdan', () => {
  for(const f of ['styles.css', 'admin.html', 'index.html', 'lib/generate-site.js'])
    assert.doesNotMatch(oku(f), /fonts\.googleapis\.com|cdnjs\.cloudflare\.com/, f);
});
