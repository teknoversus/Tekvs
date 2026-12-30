// ============================================================
// İnceleme sayfalarına ürünle ilgili kullanım rehberleri ekler (30 Aralık 2026).
//
// Neden: Rehberlere yalnızca rehberler sayfasından ve birbirlerinden bağlantı
// vardı; okur ürün incelemesinden ilgili rehbere geçemiyordu.
// Kural: rehber, ürünün kategorisine ve özelliğine uymalı. Her üründe en fazla
// 3 bağlantı; sıra ürün id'sine göre döner, böylece hepsi eşit pay alır.
// ============================================================
const GR = require('./guide-render');

const iphone = p => /iphone/i.test(p.name);
const hz = p => parseInt(p.specs && p.specs['Yenileme Hızı (Hz)'], 10) || 0;
const ipVar = p => /IP\d/.test(String((p.specs && p.specs['Su Geçirmezlik']) || ''));

// [slug, bağlantı metni, koşul?]
const HAVUZ = {
  'Telefon': [
    ['telefon-suya-dustu-ne-yapilmali', 'Telefon suya düşerse ilk 10 dakika'],
    ['ekrani-kirik-telefondan-veri-alma', 'Ekranı kırık telefondan veri alma'],
    ['samsung-ekran-degisimi-fiyatlari', 'Samsung ekran ve batarya değişimi kaç TL?', p => /galaxy/i.test(p.name)],
    ['iphone-ekran-batarya-degisimi-fiyatlari', 'iPhone ekran ve batarya değişimi kaç TL?', iphone],
    ['tamir-mi-yeni-telefon-mu', 'Kırılırsa tamir mi, yeni telefon mu? Hesaplama aracı'],
    ['ip-koruma-sinifi-nedir', 'IP sınıfı neye karşı koruyor, neye karşı korumuyor?', ipVar],
    ['ekran-yenileme-hizi-hz-nedir', '90, 120 ve 144 Hz ekran arasındaki fark', p => hz(p) >= 90],
    ['esim-nedir-turkiyede-nasil-kullanilir', "Turkcell, Vodafone ve Türk Telekom'da eSIM'e geçiş"],
    ['yeni-telefona-veri-nasil-aktarilir', 'Eski telefondaki verileri yenisine aktarma'],
    ['telefonla-gece-cekimi-nasil-yapilir', 'Telefonla gece çekimi için ayarlar'],
    ['telefonu-tv-ye-nasil-yansitilir', 'Telefon ekranını televizyona yansıtma'],
    ['android-telefon-yedekleme-nasil-yapilir', 'Android telefonu yedekleme adımları', p => !iphone(p)],
    ['kayip-android-telefon-nasil-bulunur', 'Kaybolan Android telefonu bulma', p => !iphone(p)],
  ],
  'Tablet': [
    ['tablet-depolama-alani-nasil-bosaltilir', 'Tablette depolama alanı açma'],
    ['ekran-yenileme-hizi-hz-nedir', 'Tablette kaç Hz ekran gerekli?', p => hz(p) >= 90],
  ],
  'Dizüstü': [
    ['windows-11-format-atma', 'Windows 11 format atma ve sonrası'],
    ['laptop-termal-macun-degisimi', 'Termal macun ne zaman ve nasıl değişir?'],
    ['laptop-pil-sagligi-nasil-kontrol-edilir', 'Laptop pil sağlığını kontrol etme'],
    ['laptop-ram-nasil-takilir', 'Laptopa RAM takmadan önce bilinmesi gerekenler'],
    ['ekran-yenileme-hizi-hz-nedir', 'Dizüstünde yüksek Hz ne zaman işe yarar?', p => hz(p) >= 120],
  ],
  'Kulaklık': [
    ['bluetooth-kulaklik-nasil-baglanir', 'Bluetooth kulaklığı telefona ve bilgisayara bağlama'],
    ['ip-koruma-sinifi-nedir', 'IPX4, IP54 ve IP55 ne anlama geliyor?', ipVar],
    ['tv-bluetooth-hoparlore-nasil-baglanir', 'Kulaklığı ya da hoparlörü televizyona bağlama'],
  ],
  'Akıllı Saat': [
    ['akilli-saat-nasil-sarj-edilir-pil-omru', 'Akıllı saatin pil ömrünü uzatma'],
    ['akilli-saat-su-gecirmezlik-derecesi-nasil-anlasilir', '5 ATM ve IP68: saatle yüzülür mü?'],
    ['spo2-olcumu-nedir', 'Saatteki SpO2 ölçümü ne işe yarıyor?'],
    ['cocuklar-icin-akilli-saat-nasil-secilir', 'Çocuğa saat alırken bakılacaklar', p => /kid|çocuk|cocuk/i.test(p.name)],
  ],
  'Televizyon': [
    ['tv-sinyal-yok-hatasi', 'TV\'de "Sinyal yok" hatası nasıl çözülür?'],
    ['tv-ses-var-goruntu-yok', 'Ses var görüntü yok: panel mi, yeni TV mi?'],
    ['tv-ekran-boyutu-nasil-secilir', 'Koltuk mesafesine göre kaç inç TV?'],
    ['tv-bluetooth-hoparlore-nasil-baglanir', 'Televizyona Bluetooth hoparlör ve kulaklık bağlama'],
    ['tv-uzaktan-kumandasi-nasil-programlanir', 'Kumanda eşleştirme ve programlama'],
    ['telefonu-tv-ye-nasil-yansitilir', 'Telefonu televizyona yansıtma'],
    ['ekran-yenileme-hizi-hz-nedir', 'TV\'de 120 Hz ne zaman fark eder?', p => hz(p) >= 100],
  ],
};

function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function sira(id){ let h = 0; for(const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }

function ilgiliRehberler(p, adet = 3){
  const uygun = (HAVUZ[p.cat] || []).filter(([slug, , kosul]) => (!kosul || kosul(p)) && GR.loadGuideContent(slug));
  if(!uygun.length) return [];
  const bas = sira(p.id) % uygun.length;
  return uygun.map((_, i) => uygun[(bas + i) % uygun.length]).slice(0, adet).map(([slug, metin]) => ({ slug, metin }));
}

function ilgiliRehberHTML(p, onek = '../rehber/'){
  const L = ilgiliRehberler(p);
  if(!L.length) return '';
  return `<h2 style="font-size:15px;margin:24px 0 10px;">Kullanırken işinize yarayacaklar</h2>
  <ul style="line-height:1.9;padding-left:18px;margin:0 0 8px;font-size:14px;">
${L.map(x => `    <li><a href="${onek}${x.slug}.html">${esc(x.metin)}</a></li>`).join('\n')}
  </ul>`;
}

module.exports = { ilgiliRehberler, ilgiliRehberHTML, HAVUZ };
