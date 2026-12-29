#!/usr/bin/env node
// ============================================================
// KALİTE KONTROL (npm run kalite)
//   node scripts/kalite-kontrol.js [derleme klasörü] [--veri dosya.json] [--cikti rapor] [--kritik]
// Derlenmiş siteyi + ürün verisini denetler; rapor/kalite-ozet.json ve rapor/kalite-bulgular.csv yazar.
// --kritik: kritik bulgu varsa çıkış kodu 1 (deploy.yml bununla hatalı sayfanın yüklenmesini durdurur).
// Her kural TEK işlevdir; yeni kural eklemek için KURALLAR'a satır eklemek yeterli.
// ============================================================
const fs = require('fs'), path = require('path'), vm = require('vm');
const arg = process.argv.slice(2), secenek = (k, v) => { const i = arg.indexOf(k); return i >= 0 ? arg[i + 1] : v; };
const kok = path.join(__dirname, '..'), site = path.resolve(arg[0] && !arg[0].startsWith('--') ? arg[0] : kok);
const veriYol = secenek('--veri', path.join(site, 'assets/urunler.json')), cikti = path.resolve(secenek('--cikti', path.join(kok, 'rapor')));
const URL0 = 'https://teknoversus.com.tr/';
const c = { console, document:{ documentElement:{}, getElementById:() => null }, getComputedStyle:() => ({ getPropertyValue:() => '' }), window:{} };
vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(kok, 'shared.js'), 'utf8'), c);
const V = s => vm.runInContext(s, c);
c.HAM = JSON.parse(fs.readFileSync(veriYol, 'utf8')).filter(p => !p.deleted).map(p => ({ ...p, addedAt: p.addedAt || p.added_at }));
V('var U = prepareProducts(HAM); var SK = computeScoreDetails(U);');
const U = c.U, SK = c.SK, bul = [], ekle = (kural, onem, nerede, mesaj) => bul.push({ kural, onem, nerede, mesaj });
const f1 = (ad, p) => { c.__p = p; return V(`${ad}(__p)`); };
const { sayi } = require('../lib/ozellik-normal');

// ---- 1) VERİ ----
const aktif = U.filter(p => !p.upcoming), ad = p => `${p.name} [${p.id}]`;
{ const g = {}; aktif.forEach(p => { const k = p.cat + '|' + V('markaAnahtar')(p.name).replace(/[^a-z0-9+]/g, '') + '|' + (sayi(p.specs['RAM (GB)']) || '') + '|' + (sayi(p.specs['Depolama (GB)']) || ''); (g[k] = g[k] || []).push(p); });
  Object.values(g).filter(l => l.length > 1).forEach(l => ekle('mukerrer-urun', 'uyari', l.map(ad).join(' = '), 'Aynı ad, RAM ve depolama')); }
{ const g = {}; aktif.forEach(p => { const b = f1('brandFor', p), k = p.cat + '|' + V('markaAnahtar')(b); (g[k] = g[k] || new Set()).add(b); });
  Object.entries(g).filter(([, s]) => s.size > 1).forEach(([k, s]) => ekle('mukerrer-marka', 'kritik', k, [...s].join(' / '))); }
// Aynı ürünün ikinci kaydı: marka adı ve kasa ölçüsü atılınca aynı kalan adlar ("Galaxy Watch9" = "Samsung Galaxy Watch9 44mm").
{ const g = {}; aktif.forEach(p => { const m = f1('brandFor', p) || '', k = p.cat + '|' + V('markaAnahtar')(m) + '|' + p.name.toLocaleLowerCase('tr-TR').replace(m.toLocaleLowerCase('tr-TR'), '').replace(/\(?\b\d{2}\s?mm\b\)?/g, '').replace(/[^a-z0-9+]/g, ''); (g[k] = g[k] || []).push(p); });
  Object.values(g).filter(l => l.length > 1 && new Set(l.map(p => p.name)).size > 1 && l.some(p => !/\d{2}\s?mm/i.test(p.name)) && l[0].cat === 'Akıllı Saat').forEach(l => ekle('olasi-cift-kayit', 'uyari', l.map(ad).join(' = '), 'Kasa ölçüsü dışında aynı ad; biri ölçüsüz')); }
// Pil süresi çelişkileri veritabanındaki HAM değerlere bakar (sitede çelişen alan gösterilmez, kaydın düzeltilmesi gerekir).
c.HAM.filter(p => !p.upcoming).forEach(p => { const s = p.specs || {}, h = sayi(s['Pil (saat)']), g = sayi(s['Pil Süresi (Gün)']), k = sayi(s['Pil Süresi, AOD Kapalı (saat)']), a = sayi(s['Pil Süresi, AOD Açık (saat)']), kulak = sayi(s['Pil Ömrü (Kulaklık)']);
  if(p.cat === 'Akıllı Saat' && h && g && Math.abs(h / 24 - g) / Math.max(h / 24, g) > 0.12) ekle('pil-celiskisi', 'uyari', ad(p), `Pil (saat) ${s['Pil (saat)']}, Pil Süresi (Gün) ${s['Pil Süresi (Gün)']}; resmî değer teyit edilmeli`);
  if(k && a && a > k) ekle('pil-celiskisi', 'kritik', ad(p), `AOD açık (${a} saat) kapalıdan (${k} saat) uzun olamaz`);
  if(p.cat === 'Kulaklık' && h && kulak && h !== kulak && !s['Pil Ömrü (Kutu ile Toplam)']) ekle('pil-alani-belirsiz', 'bilgi', ad(p), `Pil (saat) ${s['Pil (saat)']}, kulaklık ${s['Pil Ömrü (Kulaklık)']}; hangisinin kutu dahil olduğu yazmıyor`); });
const ARALIK = [[/^Pil \(mAh\)/, { Telefon:[800,12000], Tablet:[2000,20000] }], [/^RAM \(GB\)/, { '*':[0.25,256] }], [/^Ekran \(inç\)/, { Telefon:[2.5,9], Tablet:[6,20], 'Dizüstü':[10,19], Televizyon:[19,120] }], [/^Yenileme Hızı \(Hz\)/, { '*':[1,600] }], [/^Ürünün Ağırlığı \(g\)/, { Telefon:[90,450], Tablet:[200,1500], 'Dizüstü':[600,6000], 'Kulaklık':[2,700], 'Akıllı Saat':[8,160], Kamera:[30,3500] }], [/^Kalınlık \(mm\)/, { Telefon:[3.5,20], Tablet:[3.5,20], 'Dizüstü':[8,60] }], [/^Piksel Yoğunluğu \(PPI\)/, { '*':[90,900] }], [/^Fiyat \(₺\)/, { '*':[200,1500000] }]];
aktif.forEach(p => {
  Object.keys(p.specs).forEach(k => ARALIK.forEach(([re, a]) => { if(!re.test(k)) return; const r = a[p.cat] || a['*'], n = sayi(p.specs[k]); if(!r) return; if(n == null) ekle('gecersiz-deger', 'uyari', ad(p), `${k}: "${p.specs[k]}" sayı değil`); else if(n < r[0] || n > r[1]) ekle('olcu-birimi', 'uyari', ad(p), `${k}: ${p.specs[k]} (beklenen ${r[0]}-${r[1]})`); }));
  const cz = String(p.specs['Çözünürlük'] || '').match(/(\d{3,4})\s*[x×]\s*(\d{3,4})/), e = sayi(p.specs['Ekran (inç)']), ppi = sayi(p.specs['Piksel Yoğunluğu (PPI)']);
  if(cz && e && ppi){ const h = Math.hypot(+cz[1], +cz[2]) / e; if(Math.abs(h - ppi) / h > 0.06) ekle('gecersiz-deger', 'uyari', ad(p), `PPI ${ppi}, çözünürlük ve ekrandan hesaplanan ${Math.round(h)}`); }
  const v = f1('veriYeterliligi', p); if(v.data_completeness < 60) ekle('eksik-ozellik', 'bilgi', ad(p), `%${v.data_completeness}; eksik: ${v.eksik.join(', ')}`);
  const f = f1('fiyatBilgisi', p);
  if(f.price_status === 'unavailable') ekle('fiyatsiz-urun', 'bilgi', ad(p), 'Fiyat yok, satıştan kalktı işareti de yok');
  if(f.price != null && !f.price_checked_at) ekle('fiyat-tarihsiz', 'uyari', ad(p), `${f.price} TL, kontrol tarihi kayıtlı değil`);
  if(f.price != null && f.gun > V('FIYAT_ESIK').uyari) ekle('eski-fiyat', 'uyari', ad(p), `${f.price_checked_at} (${f.gun} gün)`);
  const ham = c.HAM.find(x => x.id === p.id), s = (ham && ham.specs) || {};
  if(!s['Resmî Özellik Linki'] && !/^https?:\/\/[^/]+\/.*[a-z0-9]{3,}.*(spec|teknik|\d{3,})/i.test(s['Doğrulama Kaynağı'] || '')) ekle('resmi-kaynak-yok', 'bilgi', ad(p), s['Doğrulama Kaynağı'] ? 'Yalnız genel sayfa: ' + s['Doğrulama Kaynağı'] : 'Kaynak yok');
  const d = SK[p.id]; if(d){ if(!(d.perf >= 1 && d.perf <= 100) || (d.value != null && !(d.value >= 1 && d.value <= 99))) ekle('yanlis-puan', 'kritik', ad(p), JSON.stringify(d)); if(d.value != null && f.price == null) ekle('yanlis-puan', 'kritik', ad(p), 'Fiyatı yok ama fiyat/performans puanı var'); }
  if(V('BLURB_FIYAT_RE').test(p.blurb || '')) ekle('fiyat-tutarsiz', 'kritik', ad(p), 'Açıklamada gömülü fiyat görünüyor');
});
// Fiyatı kaybolanlar: bir önceki çalıştırmanın fiyat listesiyle karşılaştırılır.
fs.mkdirSync(cikti, { recursive: true });
const onceki = path.join(cikti, 'fiyat-listesi.json'), simdi = Object.fromEntries(aktif.filter(p => f1('fiyatBilgisi', p).price).map(p => [p.id, { ad: p.name, kat: p.cat, fiyat: f1('fiyatBilgisi', p).price }]));
if(fs.existsSync(onceki)){ const e = JSON.parse(fs.readFileSync(onceki, 'utf8')); Object.keys(e).filter(id => !simdi[id]).forEach(id => { const p = aktif.find(x => x.id === id); if(p) ekle('fiyati-kaybolan', 'uyari', ad(p), `Önceki ${e[id].fiyat} TL, şimdi fiyat yok`); }); }
if(!arg.includes('--kritik')) fs.writeFileSync(onceki, JSON.stringify(simdi));

// Editör metnindeki ürün adı + fiyat, katalogla tutuyor mu? ("X modeli 12.345 TL")
{ const adlar = aktif.filter(p => p.name.length >= 8 && simdi[p.id]).sort((a, b) => b.name.length - a.name.length);
  const kisa = n => n.replace(/^(Samsung|Huawei|Xiaomi|Apple|Canon|Nikon|Sony|Garmin|Suunto|HONOR|Honor|Panasonic|Razer|JBL|Havit|QCY|OPPO|Redmi|Lenovo|ASUS|Vestel)\s+/i, '');
  const gez = (yol, v) => { if(typeof v === 'string'){ v.split(/(?<=[.!?;])\s+/).forEach(cm => { const fy = [...cm.matchAll(/(\d{1,3}(?:\.\d{3})+)\s*TL/g)]; if(fy.length !== 1) return; const n = +fy[0][1].replace(/\./g, ''), once = cm.slice(0, fy[0].index + 1); const p = adlar.filter(x => { const k = kisa(x.name); return k.length >= 6 && cm.includes(k); }); if(p.length !== 1 || !cm.includes(kisa(p[0].name)) || Math.abs(cm.indexOf(kisa(p[0].name)) - fy[0].index) > 60 || /fark|fazla|ekle|artır|biriktir|ucuz|pahalı|cebiniz|arada|Arada|Aralarında|arasında|aşağı|daha ucuz|daha pahalı|altında|üstünde|başla|kadar|ayır|bütçe|geçti|sınır|lansman|liste fiyat|çıkış/i.test(cm)) return; const g = simdi[p[0].id].fiyat; const aile = kisa(p[0].name).split(' ').slice(0, 2).join(' '); if(Math.abs(n - g) / g > 0.08 && !adlar.some(x => x.cat === p[0].cat && x.name.includes(aile) && Math.abs(n - simdi[x.id].fiyat) / n < 0.06)) ekle('metin-fiyati', 'uyari', yol, `${p[0].name}: metinde ${n}, katalogda ${Math.round(g)} | ${cm.slice(0, 140)}`); }); } else if(v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => gez(yol + '.' + k, x)); };
  const ed = path.join(kok, 'lib/editorial'); fs.readdirSync(ed).filter(x => x.endsWith('.json')).forEach(x => Object.entries(JSON.parse(fs.readFileSync(path.join(ed, x), 'utf8'))).forEach(([k, v]) => gez(x.replace('.json', '') + ':' + k, v))); }

// Elle yazılan karşılaştırmalarda eskimiş fark ifadeleri ("dokuz bin liralık fark", "neredeyse iki katı").
{ const SOZ = { bir:1, iki:2, 'üç':3, 'dört':4, 'beş':5, 'altı':6, yedi:7, sekiz:8, dokuz:9, on:10, yirmi:20, otuz:30, 'kırk':40, elli:50 };
  Object.entries(JSON.parse(fs.readFileSync(path.join(kok, 'lib/editorial/karsilastir.json'), 'utf8'))).forEach(([k, e]) => { const [a, b] = k.split('|').map(i => simdi[i] && simdi[i].fiyat); if(!a || !b) return; const fark = Math.abs(a - b), oran = Math.max(a, b) / Math.min(a, b);
    [].concat(e.kisa || [], e.metin || [], (e.secim || []).map(s => s.metin), e.sonuc || []).join(' ').split(/(?<=[.!?])\s+/).forEach(cm => { if(/20\d\d|Aralık|Kasım|Ekim|en az/.test(cm)) return;
      const m = cm.match(/((?:[a-zçğıöşü]+ )?[a-zçğıöşü]+) bin lira/i); if(m){ const n = m[1].toLowerCase().split(' ').reduce((t, w) => t + (SOZ[w] || 0), 0) * 1000; if(n && Math.min(...[a, b, fark].map(z => Math.abs(n - z) / Math.max(z, 1))) > 0.35) ekle('metin-farki', 'uyari', 'karsilastir:' + k, `Gerçek fark ${Math.round(fark)} TL | ${cm.slice(0, 160)}`); }
      if(/fiyat/i.test(cm) && /iki kat|yarı fiyat|yarısı/i.test(cm) && !/iki kat depolama/i.test(cm.replace(/neredeyse iki katı/i, '')) && (oran < 1.55 || oran > 2.6)) ekle('metin-farki', 'uyari', 'karsilastir:' + k, `Gerçek oran ${oran.toFixed(2)} | ${cm.slice(0, 160)}`); }); }); }

// ---- 2) SAYFALAR ----
const html = {}; (function yuru(d){ for(const e of fs.readdirSync(d, { withFileTypes: true })){ if(e.name.startsWith('.') || ['node_modules','lib','scripts','docs','rapor','test','sql-haber'].includes(e.name)) continue; const p = path.join(d, e.name); if(e.isDirectory()) yuru(p); else if(e.name.endsWith('.html')) html[path.relative(site, p).split(path.sep).join('/')] = fs.readFileSync(p, 'utf8'); } })(site);
const gelenHer = {}, yonl = {}, ONE_CIKAN = new Set(['index.html', 'populer-karsilastirmalar.html', 'turkiyede-en-populer.html', ...['telefon','dizustu','tablet','kulaklik','akilli-saat','televizyon','kamera'].map(x => x + '.html')]);
const DIS = new Set(['admin.html', 'offline.html', '404.html']), gelen = {}, bas = {}, ack = {}, say = { sayfa: 0, indeksli: 0 };
const m1 = (h, re) => ((h.match(re) || [])[1] || '').trim(), noindex = h => /<meta\s+name="robots"[^>]*noindex/i.test(h);
const smler = fs.readdirSync(site).filter(f => /^sitemap.*\.xml$/.test(f)), sm = new Set(); smler.forEach(f => [...fs.readFileSync(path.join(site, f), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].forEach(m => { const u = m[1].replace(URL0, ''); if(!u.endsWith('.xml')) sm.add(u); }));
for(const [u, h] of Object.entries(html)){
  if(DIS.has(u)) continue; say.sayfa++;
  const idx = !noindex(h); if(idx) say.indeksli++;
  const t = m1(h, /<title>([\s\S]*?)<\/title>/i), d = m1(h, /<meta name="description" content="([^"]*)"/i), can = m1(h, /<link rel="canonical" href="([^"]*)"/i), h1 = (h.match(/<h1[\s>]/g) || []).length, kendi = URL0 + (u === 'index.html' ? '' : u);
  if(idx){
    { const b = h.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ').match(/.{0,40}\b(?:undefined|NaN)\b.{0,30}/); if(b) ekle('bozuk-metin', 'kritik', u, b[0]); }
    if(!t) ekle('baslik-yok', 'kritik', u, ''); else (bas[t] = bas[t] || []).push(u);
    if(!d) ekle('aciklama-yok', 'uyari', u, ''); else (ack[d] = ack[d] || []).push(u);
    const uz = x => x.replace(/&(amp|quot|#39|lt|gt);/g, "'").length;
    if(uz(t) > 70) ekle('uzun-baslik', 'bilgi', u, `${uz(t)} karakter: ${t}`);
    if(uz(d) > 165) ekle('uzun-aciklama', 'bilgi', u, `${uz(d)} karakter`);
    if(h1 !== 1) ekle('h1', 'uyari', u, `${h1} adet H1`);
    if(!can) ekle('canonical', 'kritik', u, 'Canonical yok'); else if(can !== kendi) ekle('canonical', html[can.replace(URL0, '') || 'index.html'] ? 'bilgi' : 'kritik', u, 'Başka adrese: ' + can);
    if(!/<meta property="og:title"/i.test(h)) ekle('open-graph', 'uyari', u, 'og:title yok');
    if(can === kendi && !sm.has(u === 'index.html' ? '' : u)) ekle('sitemap', 'uyari', u, 'İndekslenebilir ama sitemap\'te yok');
    const govde = h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>/g, ' ').split(/\s+/).length; if(govde < 180) ekle('bos-sayfa', 'uyari', u, govde + ' kelime');
  }
  let gorunen = null;
  for(const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)){ let j; try{ j = JSON.parse(m[1]); }catch(e){ ekle('schema', 'kritik', u, 'JSON-LD bozuk: ' + e.message.slice(0, 80)); continue; }
    [].concat(j['@graph'] || j).forEach(x => { if(x['@type'] === 'Product' && !(x.offers || x.review || x.aggregateRating)) ekle('schema', 'uyari', u, 'Product: offers/review/aggregateRating yok'); if(x['@type'] === 'Review') ekle('schema', 'kritik', u, 'Review işaretlemesi (gerçek yorum olmadan kullanılmaz)'); if(x['@type'] === 'FAQPage' && idx) (x.mainEntity || []).forEach(q => { const duz = s => String(s).replace(/<[^>]+>/g, '').replace(/&quot;|&#39;|["'’]/g, '').replace(/&amp;/g, '&').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/\s+/g, ' ').trim(); const govde = gorunen || (gorunen = duz(h.replace(/<(script|style)[\s\S]*?<\/\1>/g, ''))), cv = duz((q.acceptedAnswer || {}).text || ''); if(!govde.includes(duz(q.name).slice(0, 40))) ekle('schema', 'uyari', u, 'SSS işaretli ama sayfada görünmüyor: ' + q.name.slice(0, 60)); else if(cv && !govde.includes(cv.slice(0, 60))) ekle('schema-cevap', 'uyari', u, 'SSS cevabı görünür metinle aynı değil: ' + cv.slice(0, 80)); }); if(idx && /Article$/.test(x['@type']) && x.headline){ const b = s => String(s).replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;|[^\p{L}\p{N}]+/gu, '').toLowerCase(); if(b(m1(h, /<h1[^>]*>([\s\S]*?)<\/h1>/)).slice(0, 40) !== b(x.headline).slice(0, 40)) ekle('schema-baslik', 'uyari', u, 'Schema başlığı H1 ile aynı değil: ' + x.headline.slice(0, 70)); } }); }
  const dir = path.posix.dirname(u);
  const g2 = h.replace(/<script[\s\S]*?<\/script>/g, '');
  for(const m of g2.matchAll(/<a\b[^>]*?href="([^"#?]+)(?:[#?][^"]*)?"([^>]*)>/g)){ let x = m[1]; if(/^(mailto|tel|javascript):/i.test(x)) continue; if(/^https?:/i.test(x)){ if(/amazon\.com\.tr/.test(x) && !/rel="[^"]*sponsored/.test(m[0])) ekle('affiliate-rel', 'kritik', u, x.slice(0, 90)); if(!x.startsWith(URL0)) continue; x = '/' + x.slice(URL0.length); }
    let y = decodeURI(x.startsWith('/') ? x.slice(1) : path.posix.normalize(path.posix.join(dir, x))); if(y === '' || y === './') y = 'index.html'; if(y.endsWith('/')) y += 'index.html';
    if(!html[y] && !fs.existsSync(path.join(site, y))) ekle('kirik-baglanti', 'kritik', u, y); else if(y !== u && html[y]){ gelenHer[y] = (gelenHer[y] || 0) + 1; if(idx) gelen[y] = (gelen[y] || 0) + 1;
      // Öne çıkarılan karşılaştırma Google'a kapalı olamaz (ana sayfa, kategori sayfaları, popüler listeler).
      if(ONE_CIKAN.has(u) && /^karsilastir\//.test(y) && noindex(html[y])) ekle('one-cikan-noindex', 'kritik', u, y); }
    if(!html[y]) (yonl['/' + y] = yonl['/' + y] || new Set()).add(u); }
  for(const m of g2.matchAll(/<img\b[^>]*>/g)){ const src = (m[0].match(/\bsrc="([^"]*)"/) || [])[1] || ''; if(!/\balt="/.test(m[0])) ekle('gorsel-alt', 'uyari', u, src.slice(0, 90)); if(!/\bwidth="?\d/.test(m[0]) && !/style="[^"]*(width|aspect)/.test(m[0])) ekle('gorsel-boyut', 'uyari', u, src.slice(0, 90)); if(src && !/^(https?:|data:)/.test(src)){ const y = decodeURI(src.startsWith('/') ? src.slice(1) : path.posix.normalize(path.posix.join(dir, src))).split('?')[0]; if(!fs.existsSync(path.join(site, y))) ekle('eksik-gorsel', 'kritik', u, y); } }
}
Object.entries(bas).filter(([, l]) => l.length > 1).forEach(([t, l]) => ekle('yinelenen-baslik', 'uyari', l.slice(0, 5).join(' , '), t));
Object.entries(ack).filter(([, l]) => l.length > 1).forEach(([t, l]) => ekle('yinelenen-aciklama', 'uyari', l.slice(0, 5).join(' , '), t));
sm.forEach(u => { const k = u || 'index.html'; if(!html[k]) ekle('sitemap', 'kritik', k, 'Sitemap\'te var, dosya yok'); else if(noindex(html[k])) ekle('sitemap', 'kritik', k, 'Sitemap\'te ama noindex'); });
Object.entries(html).forEach(([u, h]) => { if(!DIS.has(u) && !noindex(h) && u !== 'index.html' && !gelen[u]) ekle('yetim-sayfa', 'uyari', u, 'İndeksli sayfalardan bağlantı almıyor'); else if(!DIS.has(u) && noindex(h) && !gelenHer[u]) ekle('yetim-noindex', 'bilgi', u, 'Hiçbir sayfadan bağlantı almıyor (noindex)'); });
// yönlendirme zinciri
{ const y = {}; (function gez(d){ for(const e of fs.readdirSync(d, { withFileTypes: true })){ const p = path.join(d, e.name); if(e.isDirectory() && !e.name.startsWith('.') && !['node_modules','lib','docs'].includes(e.name)) gez(p); else if(e.name === '.htaccess') [...fs.readFileSync(p, 'utf8').matchAll(/^Redirect 301 (\S+) (\S+)/gm)].forEach(m => { y[m[1]] = m[2].replace(URL0, '/'); }); } })(site);
  Object.keys(yonl).filter(a => y[a]).forEach(a => ekle('yonlendirilen-baglanti', 'uyari', [...yonl[a]].slice(0, 3).join(' , '), `${a} -> ${y[a]}`));
  say.yonlendirme = Object.keys(y).length; Object.entries(y).forEach(([a, b]) => { if(y[b] && y[b] !== b) ekle('yonlendirme-zinciri', 'uyari', a, `${b} -> ${y[b]}`); else if(b.startsWith('/') && b !== '/' && !html[b.slice(1).split('#')[0]] && !fs.existsSync(path.join(site, b.slice(1).split('#')[0]))) ekle('yonlendirme-hedefi', 'kritik', a, b); }); }

// ---- 3) RAPOR ----
const ozet = {}; bul.forEach(b => { (ozet[b.kural] = ozet[b.kural] || { onem: b.onem, adet: 0 }).adet++; if(b.onem === 'kritik') ozet[b.kural].onem = 'kritik'; });
const kritik = bul.filter(b => b.onem === 'kritik').length, q = s => '"' + String(s).replace(/"/g, '""').replace(/\s+/g, ' ') + '"';
fs.writeFileSync(path.join(cikti, 'kalite-bulgular.csv'), '\ufeffkural;onem;nerede;mesaj\n' + bul.map(b => [b.kural, b.onem, b.nerede, b.mesaj].map(q).join(';')).join('\n'));
fs.writeFileSync(path.join(cikti, 'kalite-ozet.json'), JSON.stringify({ calisma: new Date().toISOString(), urun: aktif.length, ...say, sitemap: sm.size, kritik, kurallar: ozet }, null, 1));
console.log(`Ürün ${aktif.length}, sayfa ${say.sayfa} (indeksli ${say.indeksli}), sitemap ${sm.size}, yönlendirme ${say.yonlendirme}`);
Object.entries(ozet).sort((a, b) => (a[1].onem === 'kritik' ? 0 : 1) - (b[1].onem === 'kritik' ? 0 : 1) || b[1].adet - a[1].adet).forEach(([k, v]) => console.log(`${v.onem.padEnd(7)} ${String(v.adet).padStart(6)}  ${k}`));
if(kritik && arg.includes('--kritik')){ console.error(`${kritik} kritik bulgu var, yayın durduruldu. Ayrıntı: ${cikti}/kalite-bulgular.csv`); process.exit(1); }
