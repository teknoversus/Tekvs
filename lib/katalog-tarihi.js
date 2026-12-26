// Katalogdaki tarih ve sayıların TEK kaynağı (23 Aralık 2026).
// Ay adı derleme gününden değil, kataloğun son gerçek değişikliğinden (products.updated_at) gelir;
// ürün sayfaları, kategori sayfaları ve anasayfa aynı değeri yazar.
const { AYLAR } = require('./page-tools');

function katalogAyi(products){
  const son = (products || []).filter(p => p && !p.deleted).map(p => String(p.updatedAt || p.updated_at || '').slice(0, 10))
    .filter(v => /^\d{4}-\d{2}-\d{2}$/.test(v)).sort().pop();
  const iso = son || new Date().toISOString().slice(0, 10);
  return `${AYLAR[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`;
}

const fiyatOf = p => { const n = parseFloat(String((p.specs || {})['Fiyat (₺)'] || '').replace(/[^\d.]/g, '')); return n > 0 ? n : null; };
const spec = (p, k) => String((p.specs || {})[k] || '').trim();
const yuzde = (a, b) => Math.round(a / b * 100);

// telefon.html rehber metnindeki "Kataloğumuzda telefonlar" bölümü: bütün sayılar katalogdan hesaplanır.
function telefonDurumu(products){
  const t = (products || []).filter(p => p.cat === 'Telefon' && !p.upcoming && !p.deleted);
  if(t.length < 20) return '';
  const iphone = t.filter(p => /iphone/i.test(p.name)).length;
  const f = t.map(fiyatOf).filter(Boolean);
  const say = (lo, hi) => f.filter(x => x > lo && x <= hi).length;
  const ortaPanel = t.filter(p => { const x = fiyatOf(p); return x > 15000 && x <= 30000 && spec(p, 'Ekran Türü'); });
  const oled = ortaPanel.filter(p => /oled/i.test(spec(p, 'Ekran Türü'))).length;
  const ip = t.filter(p => /IP\s?[X\d]\d/i.test(spec(p, 'Su Geçirmezlik')));
  const ip68 = ip.filter(p => /IP\s?6[89]/i.test(spec(p, 'Su Geçirmezlik'))).length;
  const cumle = [];
  if(ortaPanel.length >= 10) cumle.push(`15.000 ile 30.000 TL arasında ekran türü bilinen ${ortaPanel.length} telefonun ${oled} tanesinde (yüzde ${yuzde(oled, ortaPanel.length)}) OLED panel var.`);
  if(ip.length >= 10) cumle.push(`Suya dayanıklılık sınıfı açıklanan ${ip.length} telefonun ${ip68} tanesi (yüzde ${yuzde(ip68, ip.length)}) IP68 veya IP69 seviyesinde.`);
  return `<h3>Kataloğumuzda telefonlar: ${katalogAyi(products)} durumu</h3>
    <p>Sitemizde ${t.length} telefon listeleniyor: ${iphone} iPhone ve ${t.length - iphone} Android modeli. Fiyatı bilinen ${f.length} telefonun dağılımı şöyle: 15.000 TL'ye kadar ${say(0, 15000)} model, 15.000 ile 30.000 TL arasında ${say(15000, 30000)}, 30.000 ile 60.000 TL arasında ${say(30000, 60000)}, 60.000 TL üzerinde ${say(60000, 1e12)} model.</p>
    ${cumle.length ? `<p>${cumle.join(' ')} Aynı fiyat bandındaki iki model bu başlıklarda ayrışabildiği için karar vermeden önce ürün sayfasındaki teknik tabloya bakın.</p>` : ''}`;
}

// Amazon düğmelerinin yanındaki kısa açıklama.
const ORTAKLIK_NOTU = '<strong>Reklam:</strong> Amazon bağlantıları satış ortaklığı bağlantısıdır. Alışverişten komisyon kazanabiliriz; ödediğiniz fiyat ve puanlar değişmez.';
const ortaklikNotu = stil => `<p class="ortaklik-notu" style="font-size:12px;line-height:1.5;color:var(--ink-soft);margin:${stil || '6px 0 12px'};">${ORTAKLIK_NOTU}</p>`;

module.exports = { katalogAyi, telefonDurumu, ortaklikNotu };
