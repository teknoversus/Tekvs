#!/usr/bin/env node
// Katalogdan DONDURULMUŞ araştırma verisi üretir: node scripts/arastirma-uret.js urunler.json 2026-12-26
// Çıktı lib/arastirma/veri-<tarih>.json. Sayfalar canlı katalogdan değil bu dosyadan beslenir;
// böylece metindeki yorum ile tablo hiç ayrışmaz. Yeni dönem için yeni dosya + yeni metin gerekir.
const fs = require('fs'), path = require('path'), vm = require('vm');
const kok = path.join(__dirname, '..');
const [,, girdi = path.join(kok, 'assets/urunler.json'), tarih = new Date().toISOString().slice(0, 10)] = process.argv;
const c = { console, document:{ documentElement:{}, getElementById:() => null }, getComputedStyle:() => ({ getPropertyValue:() => '' }), window:{} };
vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(kok, 'shared.js'), 'utf8'), c);
c.P = JSON.parse(fs.readFileSync(girdi, 'utf8')).filter(p => !p.deleted && !p.upcoming);
const P = vm.runInContext('prepareProducts(P)', c), fb = p => { c.p = p; c.t = tarih; return vm.runInContext('fiyatBilgisi(p, t + "T12:00:00+03:00")', c); };
const { sayi } = require('../lib/ozellik-normal');
const oz = (p, k) => { for(const a of [].concat(k)) if(p.specs[a] != null && p.specs[a] !== '') return p.specs[a]; return null; };
const med = a => { const s = [...a].sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };
const ist = a => ({ n: a.length, ortalama: a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10 : null, medyan: med(a), enAz: a.length ? Math.min(...a) : null, enCok: a.length ? Math.max(...a) : null });
const grup = (l, f, deger) => { const g = {}; l.forEach(p => { const k = f(p); if(k == null) return; (g[k] = g[k] || []).push(deger(p)); }); return Object.entries(g).map(([ad, a]) => ({ ad, ...ist(a.filter(x => x != null)), adet: a.length })).sort((x, y) => y.adet - x.adet); };
const kat = k => P.filter(p => p.cat === k), guncel = l => l.filter(p => fb(p).price_status === 'current'), fy = p => fb(p).price;
const bant = (s, ad) => n => { for(let i = 0; i < s.length; i++) if(n <= s[i]) return ad[i]; return ad[s.length]; };
const S = { tarih };
{ const t = kat('Telefon'), g = guncel(t), b = bant([15000, 30000, 60000], ["15.000 TL'ye kadar", '15.000 - 30.000 TL', '30.000 - 60.000 TL', '60.000 TL üstü']);
  S.telefonFiyat = { incelenen: t.length, gecerli: g.length, genel: ist(g.map(fy)), bant: grup(g, p => b(fy(p)), fy), marka: grup(g, p => { c.p = p; return vm.runInContext('brandFor(p)', c); }, fy).filter(x => x.adet >= 5) };
  const r = t.filter(p => sayi(oz(p, 'RAM (GB)')) && sayi(oz(p, 'Depolama (GB)')));
  S.ramDepolama = { incelenen: t.length, gecerli: r.length, ram: ist(r.map(p => sayi(p.specs['RAM (GB)']))), depolama: ist(r.map(p => sayi(p.specs['Depolama (GB)']))),
    ramDagilim: grup(r, p => sayi(p.specs['RAM (GB)']) + ' GB', () => null), depDagilim: grup(r, p => { const d = sayi(p.specs['Depolama (GB)']); return d >= 1024 ? d / 1024 + ' TB' : d + ' GB'; }, () => null),
    bant: ["15.000 TL'ye kadar", '15.000 - 30.000 TL', '30.000 - 60.000 TL', '60.000 TL üstü'].map(ad => { const l = g.filter(p => b(fy(p)) === ad && r.includes(p)); return { ad, adet: l.length, ram: med(l.map(p => sayi(p.specs['RAM (GB)']))), depolama: med(l.map(p => sayi(p.specs['Depolama (GB)']))), kart: l.filter(p => /TB|GB/.test(oz(p, 'Desteklenen Maksimum Flash Bellek Boyutu') || '')).length }; }) }; }
{ const t = kat('Dizüstü'), g = guncel(t), kart = p => { const e = String(oz(p, 'Ekran Kartı') || ''); const m = e.match(/RTX\s*(\d{4})/i); return m ? 'RTX ' + m[1] + (/ti/i.test(e.slice(m.index)) ? ' Ti' : '') : /RTX PRO|Quadro|Radeon RX/i.test(e) ? 'Diğer harici' : e ? 'Tümleşik' : null; };
  S.dizustu = { incelenen: t.length, gecerli: g.length, genel: ist(g.map(fy)), kart: grup(g, kart, fy), ram: grup(g, p => sayi(oz(p, 'RAM (GB)')) + ' GB', fy) }; }
{ const t = kat('Televizyon'), g = guncel(t), tur = p => { const e = String(oz(p, 'Ekran Türü') || ''); return /OLED/i.test(e) && !/QNED/i.test(e) ? 'OLED' : /mini/i.test(e) ? 'Mini LED' : /QLED|QNED|Quantum|NANO/i.test(e) ? 'QLED ve benzeri' : /LED|LCD/i.test(e) ? 'LED' : null; };
  const x = t.filter(tur); S.tv = { incelenen: t.length, gecerli: x.length, fiyatli: g.length, panel: grup(x, tur, () => null), fiyat: grup(g, tur, fy), boy55: grup(g.filter(p => { const i = sayi(oz(p, 'Ekran (inç)')); return i >= 54 && i <= 56; }), tur, fy), boy65: grup(g.filter(p => { const i = sayi(oz(p, 'Ekran (inç)')); return i >= 64 && i <= 66; }), tur, fy), hz: grup(x.filter(p => oz(p, 'Yenileme Hızı (Hz)')), p => tur(p) + '|' + (Math.max(...String(oz(p, 'Yenileme Hızı (Hz)')).match(/\d{2,3}/g).map(Number)) >= 100 ? '100 Hz ve üstü' : '60 Hz'), () => null) }; }
{ const t = kat('Akıllı Saat'), x = t.map(p => ({ p, g: sayi(oz(p, 'Pil Süresi (Gün)')) })).filter(o => o.g && o.g < 200), os = p => { const s = String(oz(p, 'İşletim Sistemi') || ''); return /wear os/i.test(s) ? 'Wear OS' : /watchos/i.test(s) ? 'watchOS' : /zepp/i.test(s) ? 'Zepp OS' : /harmony/i.test(s) ? 'HarmonyOS' : /garmin/i.test(s) ? 'Garmin' : /hyperos|mi ?ui/i.test(s) ? 'HyperOS' : /suunto/i.test(s) ? 'Suunto' : null; };
  S.saat = { incelenen: t.length, gecerli: x.length, genel: ist(x.map(o => o.g)), sistem: grup(x.map(o => o.p), os, p => sayi(oz(p, 'Pil Süresi (Gün)'))).filter(z => z.adet >= 5), enUzun: x.sort((a, b) => b.g - a.g).slice(0, 5).map(o => o.p.name + ': ' + o.g) }; }
{ const t = kat('Kulaklık'), g = guncel(t), anc = p => { const v = String(oz(p, 'Aktif Gürültü Engelleme (ANC)') || ''); return /^var/i.test(v) ? 'ANC var' : /^yok/i.test(v) ? 'ANC yok' : null; }, x = g.filter(anc), b = bant([2000, 5000, 10000], ["2.000 TL'ye kadar", '2.000 - 5.000 TL', '5.000 - 10.000 TL', '10.000 TL üstü']);
  S.kulaklik = { incelenen: t.length, gecerli: x.length, fiyat: grup(x, anc, fy), bant: ["2.000 TL'ye kadar", '2.000 - 5.000 TL', '5.000 - 10.000 TL', '10.000 TL üstü'].map(ad => { const l = x.filter(p => b(fy(p)) === ad); return { ad, adet: l.length, anc: l.filter(p => anc(p) === 'ANC var').length }; }), enUcuzAnc: x.filter(p => anc(p) === 'ANC var').sort((m, n) => fy(m) - fy(n)).slice(0, 4).map(p => p.name + ': ' + fy(p)) }; }
fs.writeFileSync(path.join(kok, 'lib/arastirma', `veri-${tarih}.json`), JSON.stringify(S, null, 1)); console.log(JSON.stringify(S));
