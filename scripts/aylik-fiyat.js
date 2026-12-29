#!/usr/bin/env node
// AYLIK FİYAT ARAŞTIRMASI verisi: node scripts/aylik-fiyat.js [urunler.json] [2026-12-29]
// Çıktı lib/arastirma/aylik/<yıl-ay>.json (dondurulur; yayımlandıktan sonra değiştirilmez, arşivdir).
// Sayfa yalnızca aynı adda elle yazılmış <yıl-ay>.metin.json varsa üretilir (lib/generate-arastirma.js).
// Kurallar: yalnız "Sıfır" türünde ve son 30 günde kontrol edilmiş fiyat; kategoride en az EN_AZ_URUN ürün;
// aylar arası değişim yalnız İKİ ayda da fiyatı olan AYNI ürünlerle ve en az EN_AZ_ORTAK ürünle hesaplanır.
const fs = require('fs'), path = require('path'), vm = require('vm');
const EN_AZ_URUN = 30, EN_AZ_ORTAK = 20, KATLAR = ['Telefon', 'Dizüstü', 'Tablet', 'Televizyon', 'Kulaklık', 'Akıllı Saat', 'Kamera'];
const med = a => { const s = [...a].sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };
const dilim = (a, q) => { const s = [...a].sort((x, y) => x - y), k = (s.length - 1) * q, i = Math.floor(k); return Math.round(s[i] + ((s[i + 1] ?? s[i]) - s[i]) * (k - i)); };

function ozet(fiyatlar, incelenen){
  const g = {};
  KATLAR.forEach(k => { const l = Object.values(fiyatlar[k] || {}); g[k] = l.length < EN_AZ_URUN ? { incelenen: incelenen[k] || 0, orneklem: l.length, yetersiz: true }
    : { incelenen: incelenen[k], orneklem: l.length, ortalama: Math.round(l.reduce((a, b) => a + b, 0) / l.length), medyan: Math.round(med(l)), altCeyrek: dilim(l, .25), ustCeyrek: dilim(l, .75), enAz: Math.min(...l), enCok: Math.max(...l) }; });
  return g;
}
// Aynı ürünlerin iki ay arasındaki değişimi. Ürün başına yüzde alınır, ortancası raporlanır (tek pahalı ürün sonucu kaydıramaz).
function degisim(once, simdi){
  const g = {};
  KATLAR.forEach(k => { const a = once[k] || {}, b = simdi[k] || {}, ort = Object.keys(b).filter(i => a[i] > 0);
    if(ort.length < EN_AZ_ORTAK){ g[k] = { ortak: ort.length, yetersiz: true }; return; }
    const y = ort.map(i => (b[i] - a[i]) / a[i] * 100);
    g[k] = { ortak: ort.length, medyanYuzde: Math.round(med(y) * 10) / 10, artan: y.filter(x => x > 1).length, dusen: y.filter(x => x < -1).length, ayni: y.filter(x => Math.abs(x) <= 1).length, medyanOnce: Math.round(med(ort.map(i => a[i]))), medyanSimdi: Math.round(med(ort.map(i => b[i]))) }; });
  return g;
}
module.exports = { ozet, degisim, KATLAR, EN_AZ_URUN, EN_AZ_ORTAK };

if(require.main === module){
  const kok = path.join(__dirname, '..'), [,, girdi = path.join(kok, 'assets/urunler.json'), tarih = new Date().toISOString().slice(0, 10)] = process.argv;
  const c = { console, document:{ documentElement:{}, getElementById:() => null }, getComputedStyle:() => ({ getPropertyValue:() => '' }), window:{} };
  vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(kok, 'shared.js'), 'utf8'), c);
  c.H = JSON.parse(fs.readFileSync(girdi, 'utf8')).filter(p => !p.deleted && !p.upcoming); c.T = tarih + 'T12:00:00+03:00';
  const l = vm.runInContext('prepareProducts(H).map(p => ({ id: p.id, cat: p.cat, f: fiyatBilgisi(p, T) }))', c);
  const fiyatlar = {}, incelenen = {}, gunler = [];
  KATLAR.forEach(k => { fiyatlar[k] = {}; });
  l.sort((a, b) => String(a.id).localeCompare(String(b.id))).forEach(p => { incelenen[p.cat] = (incelenen[p.cat] || 0) + 1; if(p.f.price_status === 'current' && p.f.price_type === 'Sıfır'){ fiyatlar[p.cat][p.id] = p.f.price; gunler.push(p.f.price_checked_at); } });
  const ay = tarih.slice(0, 7), dir = path.join(kok, 'lib/arastirma/aylik'), hedef = path.join(dir, ay + '.json');
  if(fs.existsSync(hedef) && !process.argv.includes('--yenile')){ console.error(hedef + ' zaten var. Yayımlanmış ay değiştirilmez; yayımlanmadıysa --yenile ekleyin.'); process.exit(1); }
  gunler.sort();
  const onceki = fs.readdirSync(dir).filter(f => /^\d{4}-\d{2}\.json$/.test(f) && f < ay + '.json').sort().pop();
  const S = { ay, tarih, ilkKontrol: gunler[0], sonKontrol: gunler[gunler.length - 1], kategoriler: ozet(fiyatlar, incelenen), oncekiAy: onceki ? onceki.slice(0, 7) : null,
    degisim: onceki ? degisim(JSON.parse(fs.readFileSync(path.join(dir, onceki), 'utf8')).fiyatlar, fiyatlar) : null, fiyatlar };
  fs.writeFileSync(hedef, JSON.stringify(S));
  console.log(JSON.stringify({ ...S, fiyatlar: undefined }, null, 1));
}
