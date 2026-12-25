// ============================================================
// TEKNİK ÖZELLİK NORMALİZASYONU (25 Aralık 2026)
// Görünen metinden bağımsız karşılaştırma: "Yok (genişletilemez)" = "Harici Hafıza Yok",
// "USB Type-C" = "USB-C", "120.0" = "120 Hz", "3120x1440" = "1440 x 3120".
// normal(anahtar, değer) -> { tur, deger, birim } ya da null (bilinmiyor; ASLA false sayılmaz).
// Tablo metni değişmez, yalnız "aynı mı?" kararı ve sayısal okuma buradan yapılır.
// ============================================================
const { specValueMissing } = require('./spec-utils');
const kucuk = s => String(s == null ? '' : s).replace(/İ/g, 'i').replace(/I(?=[a-zçğıöşü ])/g, 'ı').toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ').trim();
const duz = s => kucuk(s).replace(/ı/g,'i').replace(/ş/g,'s').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ö/g,'o').replace(/ç/g,'c').replace(/â/g,'a').replace(/î/g,'i');

// [anahtar deseni, tür, birim, yön]  yön: 1 büyük iyi, -1 küçük iyi, 0 hüküm verilmez
const TIPLER = [
  [/^fiyat \(/, 'number', 'TRY', -1],
  [/^çözünürlük$/, 'resolution', 'px', 1],
  [/^boyutlar/, 'dimension', 'mm', 0],
  [/kamera.*\(mp\)$|^çözünürlük \(mp\)$/, 'camera', 'MP', 0],
  [/^(ekran|ekran boyutu) \((inç|cm)\)$/, 'number', 'inç', 0],
  [/ağırlı[kğ]|^kalınlık/, 'number', '', -1],
  [/^(genişlik|uzunluk)/, 'number', 'mm', 0],
  [/tepki süresi|^şarj süresi/, 'number', '', -1],
  [/^(ram|depolama|gpu belleği) \(|^dahili hafıza/, 'storage', 'GB', 1],
  [/^desteklenen maksimum flash/, 'storage', 'GB', 1],
  [/yenileme hızı/, 'number', 'Hz', 1],
  [/\((mah|wh|w|nit|ppi|tops|ay|gün|saat|gb)\)$|^gpu tgp|^npu|^pil ömrü|^bluetooth versiyonu/, 'number', '', 1],
  [/sayısı$/, 'number', '', 0],
  [/^su geçirmezlik|^su\/(ter|toz) direnci/, 'array', '', 1],
  [/^bağlantı teknolojisi|^hdr desteği|^ses kodekleri|^sensörler|^renk$|^güvenlik özelliği|^bağlantı noktaları|^gps türü/, 'array', '', 0],
  [/^konektör türü|^şarj portu|^uydu alıcısı|^saat türü|^doğrulama/, 'enum', '', 0],
  [/^(kulaklık girişi|aktif gürültü|kablosuz şarj|hızlı şarj|nfc|pusula|barometre|altimetre|ecg|spo2|uyku|stres|cilt|dokunmatik|parmak izi|numpad|ir kamera|sd kart|thunderbolt|klavye aydınlatması|ram yükselt|ssd yükselt|usb-c şarj|kalem desteği|klavye desteği|gps$|arama yapma|lte|sim kart desteği|harita|dalış|always-on|akıllı çocuk|çok bantlı|vrr|mux|dolby atmos|telefon olmadan)/, 'boolean', '', 0],
];
function tip(anahtar){
  const k = kucuk(anahtar);
  const t = TIPLER.find(x => x[0].test(k));
  return t ? { tur: t[1], birim: t[2], yon: t[3] } : { tur: 'text', birim: '', yon: 0 };
}

const YOK = /^(yok|hayir|false|desteklenmiyor|desteklemiyor|bulunmuyor|harici hafiza yok|su gecirmez degil|0)$/;
const VAR = /^(var|evet|true|destekleniyor|destekler|mevcut|standart)$/;
// Parantez içi ayrıntı atılmış gövdeye bakar: "Yok (genişletilemez)" -> yok, "Var (L1+L5)" -> var + ayrıntı
function boole(v){
  const t = duz(v), govde = t.replace(/\s*\([^)]*\)/g, '').trim(), ayrinti = (t.match(/\(([^)]*)\)/) || [])[1] || '';
  if(YOK.test(t) || YOK.test(govde) || /^(yok|hayir)\b/.test(t)) return { v: false, ayrinti: '' };
  if(VAR.test(t) || VAR.test(govde)) return { v: true, ayrinti };
  return null;
}
// "5.000" = 5000, "6,9" = 6.9, "120.0" = 120, "1.080p" karışmaz
function sayi(v){
  const m = String(v == null ? '' : v).replace(/\u00a0/g, ' ').match(/-?\d[\d.,]*/);
  if(!m) return null;
  let t = m[0].replace(/[.,]+$/, '');
  if(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
  else if(/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(t) && !/^\d,\d{3}$/.test(t)) t = t.replace(/,/g, '');
  else t = t.replace(',', '.');
  const n = parseFloat(t);
  return isFinite(n) ? n : null;
}
function depolama(v){
  const s = duz(v);
  const l = [...s.matchAll(/(\d[\d.,]*)\s*(tb|gb|mb)?/g)].filter(m => m[1]);
  if(!l.length) return null;
  const son = (l.slice().reverse().find(m => m[2]) || [])[2] || 'gb';
  return l.map(m => { const n = sayi(m[1]), b = m[2] || son; return b === 'tb' ? n * 1024 : b === 'mb' ? n / 1024 : n; });
}
const konektor = s => duz(s).replace(/usb[\s-]*(type|tip)[\s-]*c/g, 'usb-c').replace(/\btype-c\b/g, 'usb-c').replace(/micro[\s-]*usb/g, 'micro-usb').replace(/\s*\/\s*/g, ' / ');
function parcala(v){
  return konektor(v).replace(/\s*\([^)]*\)/g, m => ' ' + m.slice(2, -1)).split(/\s*[\/,;+]\s*|\s+ve\s+/).map(x => x.trim()
    .replace(/^bluetooth (\d+)\.0$/, 'bluetooth $1').replace(/^wi-?fi\s*/, 'wi-fi ').replace(/ekran (alti|ici)/, 'ekran ici')
    .replace(/\bparmak izi (okuyucu|sensoru)\b/, 'parmak izi').replace(/^(yanda|yandan|yandaki|yana monte|yan taraf)\b/, 'yan')
    .replace(/^(\d+)\s*(atm|m)$/, '$1 $2').trim()).filter(Boolean).sort();
}

function normal(anahtar, deger){
  if(specValueMissing(deger)) return null;
  const { tur, birim } = tip(anahtar), ham = String(deger).trim();
  if(tur !== 'text'){
    const b = boole(ham);
    if(b && (tur === 'boolean' || b.v === false)) return { tur: 'boolean', deger: b.v, ayrinti: b.ayrinti, birim: '' };
  }
  if(tur === 'number'){ const n = sayi(ham); const kalan = duz(ham).replace(/[\d.,\s]/g, '').replace(/^(hz|mah|wh|w|g|gr|gram|kg|mm|inc|cm|nit|ppi|saat|gun|mp|tl|adet)$/, ''); return n == null ? { tur:'text', deger: duz(ham), birim } : kalan ? { tur: 'text', deger: duz(ham), sayi: n, birim } : { tur, deger: n, birim }; }
  if(tur === 'storage'){ const d = depolama(ham); return d ? { tur: 'array', deger: d.sort((x, y) => x - y), birim } : { tur: 'text', deger: duz(ham), birim }; }
  if(tur === 'resolution'){ const m = ham.match(/(\d{3,5})\s*[x×*]\s*(\d{3,5})/i); return m ? { tur, deger: [+m[1], +m[2]].sort((x, y) => y - x), birim } : { tur: 'text', deger: duz(ham), birim }; }
  if(tur === 'camera'){ const d = [...ham.matchAll(/(\d+(?:[.,]\d+)?)\s*(?:MP|$)/gi)].map(m => sayi(m[1])); return { tur: 'array', deger: d.length ? d : [sayi(ham)], birim }; }
  if(tur === 'dimension'){ const d = (ham.match(/\d+(?:[.,]\d+)?/g) || []).map(sayi); return { tur, deger: d, birim }; }
  if(tur === 'array') return { tur, deger: parcala(ham), birim };
  if(tur === 'enum') return { tur, deger: konektor(ham), birim };
  const b = boole(ham);
  if(b) return { tur: 'boolean', deger: b.v, ayrinti: b.ayrinti, birim: '' };
  const n = /^[\d.,]+$/.test(ham) ? sayi(ham) : null;
  return n != null ? { tur: 'number', deger: n, birim: '' } : { tur: 'text', deger: konektor(ham), birim: '' };
}
// İki değer aynı anlama mı geliyor? Biri bilinmiyorsa "aynı" DENMEZ (satır fark listesinde kalır).
function ayni(anahtar, a, b){
  const x = normal(anahtar, a), y = normal(anahtar, b);
  if(!x || !y) return false;
  if(x.tur === 'boolean' && y.tur === 'boolean') return x.deger === y.deger && (!x.ayrinti || !y.ayrinti || x.ayrinti === y.ayrinti);
  return x.tur === y.tur && JSON.stringify(x.deger) === JSON.stringify(y.deger);
}
module.exports = { tip, normal, ayni, sayi, TIPLER };
