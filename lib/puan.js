// Puan, veri yeterliliği ve fiyat durumu gösteriminin TEK sunucu kaynağı (25 Aralık 2026).
// Hesap shared.js'te yapılır; build.js bir kez kur() çağırır, sayfa üreticileri buradan sorar.
// Böylece ana sayfa, kategori, marka, liste, ürün ve karşılaştırma aynı üç satırı yazar.
let H = null, D = {};
function kur(helpers, products){ H = helpers; D = helpers.computeScoreDetails(products); }
const detay = p => (p && D[p.id]) || {};
const satir = p => H ? H.puanSatirlari(p, detay(p).perf, detay(p).value) : '';
// Tek satırlık düz metin: tablo ve küçük kartlar için.
function kisa(p){
  if(!H) return '';
  const d = detay(p), v = H.veriYeterliligi(p);
  return `Teknik performans: ${d.perf != null ? d.perf + '/100' : 'yok'} · Fiyat/performans: ${d.value != null ? d.value + '/100' : 'yok'} · Veri: %${v.data_completeness}`;
}
const veri = p => H ? H.veriYeterliligi(p) : null;
const fiyat = p => H ? H.fiyatBilgisi(p) : {};
const fiyatDurum = p => H ? H.fiyatDurumMetni(p) : '';
const kazananOlabilir = p => H ? H.kazananOlabilir(p) : true;
const marka = p => H ? H.markaBilgisi(p.name) : null;
module.exports = { kur, detay, satir, kisa, veri, fiyat, fiyatDurum, kazananOlabilir, marka };
