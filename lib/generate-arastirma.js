// Araştırma sayfaları (/arastirma/*.html), merkez sayfa (/arastirmalar.html) ve yazar profili (/yazar/sinan-tanri.html).
// Tablolar DONDURULMUŞ veriden gelir (lib/arastirma/veri-<tarih>.json, scripts/arastirma-uret.js), metin elle yazıldı.
// Yeni dönemde: yeni veri dosyası + metnin gözden geçirilmesi. Metin güncellenmeden veri dosyası değiştirilmez.
const fs = require('fs'), path = require('path');
const D = require('./arastirma/veri-2026-12-26.json'), D2 = require('./arastirma/veri-2026-12-29.json');
const SITE = 'https://teknoversus.com.tr', TARIH = D.tarih, TARIH_YAZI = '26 Aralık 2026';
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const tl = n => n == null ? 'yok' : Math.round(n).toLocaleString('tr-TR') + ' TL', sy = n => n == null ? 'yok' : Number(n).toLocaleString('tr-TR', { maximumFractionDigits: 1 });
const P = t => `  <p style="font-size:15px;line-height:1.75;">${t}</p>`, H2 = (t, id) => `  <h2${id ? ` id="${id}"` : ''} style="font-size:18px;margin:30px 0 10px;">${t}</h2>`;
const tablo = (baslik, kolon, satir) => `  <div style="overflow-x:auto;margin:12px 0 6px;"><table style="width:100%;border-collapse:collapse;font-size:14px;"><caption style="text-align:left;font-weight:600;padding:0 0 6px;">${esc(baslik)}</caption>
    <thead><tr>${kolon.map((k, i) => `<th scope="col" style="text-align:${i ? 'right' : 'left'};padding:7px 10px 7px 0;border-bottom:2px solid var(--line);">${esc(k)}</th>`).join('')}</tr></thead>
    <tbody>
${satir.map(r => `      <tr>${r.map((c, i) => i ? `<td style="text-align:right;padding:7px 10px 7px 0;border-bottom:1px solid var(--line);">${esc(c)}</td>` : `<th scope="row" style="text-align:left;font-weight:500;padding:7px 10px 7px 0;border-bottom:1px solid var(--line);">${esc(c)}</th>`).join('')}</tr>`).join('\n')}
    </tbody></table></div>`;
const bul = (l, ad) => l.find(x => x.ad === ad);
const SIRA = ["15.000 TL'ye kadar", '15.000 - 30.000 TL', '30.000 - 60.000 TL', '60.000 TL üstü'];
const FIYAT_YONTEM = 'Yalnızca kontrol tarihi kayıtlı ve son 30 gün içinde bakılmış fiyatlar sayıldı. Fiyatlar Epey ve Akakçe\'de listelenen en düşük sıfır ürün fiyatı ya da üreticinin kendi mağaza fiyatıdır, ikinci el ve yenilenmiş ilanlar ayıklandı.';

const SAYFA = [
{ slug: 'telefon-fiyatlari', d: D.telefonFiyat, seo: 'Türkiye\'de Telefon Fiyatları Araştırması, Aralık 2026', h1: 'Türkiye\'de telefon fiyatları: Aralık 2026 durumu',
  desc: 'Fiyatını kontrol ettiğimiz 120 telefonun ortancası 39.024 TL. Hangi bütçede kaç model var, markaların fiyat seviyesi ne, tablolarla yazdık.',
  kisa: 'Fiyatı son 30 günde kontrol edilen 120 telefonun tam ortasındaki fiyat 39.024 TL. 15.000 TL\'nin altında yalnız 13 model kaldı. En kalabalık bant 15.000 ile 30.000 TL arası.',
  filtre: 'Satıştan kalkmış ve henüz çıkmamış modeller dışarıda bırakıldı. Bir modelin en ucuz sürümü sayıldı.', yontem: FIYAT_YONTEM, kat: ['telefon', 'Telefonlar'], ilgili: [['liste/10000-alti-telefon.html', '10.000 TL altı telefonlar'], ['liste/10000-30000-telefon.html', '10.000 - 30.000 TL telefonlar']],
  govde: d => [
    P('"Ortalama telefon kaç lira?" sorusunun iki cevabı var ve aralarında 9.000 TL fark çıkıyor. Ortalama 48.228 TL, ortanca ise 39.024 TL. Ortalamayı yukarı çeken şey 200.000 TL\'ye dayanan katlanabilir modeller. Alışveriş yaparken ortancaya bakın: baktığımız telefonların yarısı bundan ucuz, yarısı pahalı.'),
    tablo('Fiyat bantlarına göre model sayısı', ['Fiyat bandı', 'Model', 'Payı', 'Banttaki ortanca'], SIRA.map(a => bul(d.bant, a)).map(b => [b.ad, b.adet, '%' + Math.round(b.adet / d.gecerli * 100), tl(b.medyan)])),
    H2('Ucuz telefon neredeyse bitti'),
    P('15.000 TL\'ye kadar 13 model saydık, bu bütün listenin yaklaşık onda biri. En ucuzu 7.680 TL. Bu bütçeyle mağazaya giren birinin önünde gerçekten seçilecek üç beş telefon var, gerisi eski işlemcili modeller. Birkaç bin lira ekleyip 15.000 TL\'yi geçmek seçenek sayısını üçe katlıyor.'),
    P('60.000 TL\'nin üstünde ise 35 model var. Yani pahalı telefon çeşidi, orta segmentle aynı kalabalıkta. Üreticiler Türkiye\'ye üst modellerini getirmeye istekli, giriş seviyesinde o kadar değil.'),
    H2('Markaların fiyat seviyesi'),
    tablo('En az beş güncel fiyatı olan markalar', ['Marka', 'Model', 'En ucuz', 'Ortanca', 'En pahalı'], d.marka.sort((a, b) => a.medyan - b.medyan).map(m => [m.ad, m.adet, tl(m.enAz), tl(m.medyan), tl(m.enCok)])),
    P('Redmi 17.300 TL ortancayla listenin en ulaşılabilir markası. Samsung\'un aralığı çok geniş: 12.576 TL\'den 116.999 TL\'ye kadar her bütçeye bir modeli var. Apple\'da giriş kapısı 37.799 TL, ortanca 75.952 TL. OPPO\'nun ortancasının bu kadar yüksek çıkması markanın pahalı olmasından çok, fiyatını doğrulayabildiğimiz beş modelin çoğunun amiral gemisi olmasından geliyor. Az modelli satırları bu gözle okuyun.')
  ], sinir: 'Kataloğumuz Türkiye\'de satılan bütün telefonları içermiyor. 286 modelin 120 tanesinde güncel fiyat vardı; kalanların çoğu artık sıfır satılmayan eski modeller. Bu yüzden tablo piyasanın satış adedini değil, seçenek dağılımını anlatır.' },
{ slug: 'telefon-ram-depolama', d: D.ramDepolama, seo: 'Telefonlarda Ortalama RAM ve Depolama, Aralık 2026', h1: 'Telefonlarda RAM ve depolama: kaç GB normal?',
  desc: '282 telefonda ortanca RAM 8 GB, depolama 128 GB. Güncel fiyatlı modellerde bütçeye göre kaç GB beklenir, hafıza kartı yuvası kimde kaldı?',
  kisa: '15.000 TL\'yi geçen bir telefondan 8 GB RAM ve 256 GB depolama beklemelisiniz. 60.000 TL üstünde ortanca RAM 12 GB. Hafıza kartı yuvası ise 30.000 TL\'den sonra neredeyse yok.',
  filtre: 'Bir modelin birden çok sürümü varsa en düşük RAM ve depolama sayıldı. Bütçe tablosunda yalnız güncel fiyatlı modeller var.', yontem: 'RAM ve depolama değerleri katalog kayıtlarından alındı, fiyat bantları için son 30 günde kontrol edilmiş fiyatlar kullanıldı.', kat: ['telefon', 'Telefonlar'], ilgili: [['liste/12gb-ram-telefon.html', '12 GB RAM\'li telefonlar'], ['arastirma/telefon-fiyatlari.html', 'Telefon fiyatları araştırması']],
  govde: d => [
    P('Bütün katalogda ortanca RAM 8 GB, ortanca depolama 128 GB. Bu rakam yanıltıcı, çünkü içinde on yıl önceki telefonlar da var. Bugün satın alacak birine yarayan tablo aşağıda: güncel fiyatı olan modellerde, ödediğiniz paraya göre ne kadar bellek geliyor?'),
    tablo('Bütçeye göre ortanca bellek', ['Fiyat bandı', 'Model', 'RAM', 'Depolama', 'Kart yuvalı'], d.bant.map(b => [b.ad, b.adet, sy(b.ram) + ' GB', sy(b.depolama) + ' GB', `${b.kart} / ${b.adet}`])),
    H2('4 GB RAM\'li telefon alınır mı?'),
    P('15.000 TL\'ye kadar olan 13 modelin ortancası 4 GB. Mesajlaşma ve arama için idare eder, ama iki uygulama arasında gidip gelirken önceki sayfa baştan yüklenir. Bu bütçede 6 GB\'lık bir model bulursanız kamerasına bakmadan onu tercih edin. Çocuğa ya da yedek telefona 4 GB olur.'),
    P('RAM\'de asıl sıçrama 15.000 TL\'de yaşanıyor: ortanca bir anda 8 GB\'a, depolama 256 GB\'a çıkıyor. Bundan sonra 60.000 TL\'ye kadar iki rakam da yerinde sayıyor. 25.000 TL\'lik telefonla 50.000 TL\'lik telefon arasında bellek farkı aramayın, para işlemciye ve kameraya gidiyor.'),
    H2('Hafıza kartı yuvası kaybolurken'),
    P('15.000 TL\'nin altındaki 13 modelin 10 tanesinde kart yuvası var. 30.000 TL\'nin üstündeki 66 modelde ise yalnız 4 tanesinde. Pahalı telefon alıyorsanız depolamayı baştan doğru seçmeniz gerekiyor, sonradan ekleme şansınız yok. Çok video çekenler 512 GB\'a baksın.'),
    tablo('Katalogdaki 282 telefonun RAM dağılımı', ['RAM', 'Model'], d.ramDagilim.map(r => [r.ad.replace('.', ','), r.adet]))
  ], sinir: 'Bazı modellerin yüksek RAM\'li sürümü daha çok satıyor olabilir, biz satış adedini bilmiyoruz. "Sanal RAM" adıyla eklenen depolama alanı hesaba katılmadı.' },
{ slug: 'dizustu-fiyatlari', d: D.dizustu, seo: 'Dizüstü Bilgisayar Fiyat Analizi, Aralık 2026', h1: 'Dizüstü bilgisayar fiyatları ekran kartına göre nasıl değişiyor?',
  desc: '119 dizüstünün güncel fiyatını inceledik. RTX 5050, 5060 ve 5070 basamakları arasında kaç TL var, tümleşik ekran kartlı modeller nereden başlıyor?',
  kisa: 'Tümleşik ekran kartlı bir dizüstünün ortanca fiyatı 48.068 TL. RTX 5050\'li modeller 71.971 TL, RTX 5060\'lılar 100.046 TL, RTX 5070\'liler 133.399 TL. Her basamak yaklaşık 30.000 TL.',
  filtre: 'Yalnız kontrol tarihi olan fiyatlar kullanıldı. Aynı modelin farklı donanımlı sürümleri ayrı sayıldı.', yontem: FIYAT_YONTEM, kat: ['dizustu', 'Dizüstü bilgisayarlar'], ilgili: [['marka/lenovo-dizustu.html', 'Lenovo dizüstüler'], ['marka/msi-dizustu.html', 'MSI dizüstüler']],
  govde: d => [
    P('Dizüstü alırken fiyatı en çok belirleyen parça işlemci değil, ekran kartı. Bunu kanıtlamak için güncel fiyatını bildiğimiz 119 dizüstüyü ekran kartına göre ayırdık. Çıkan basamaklar şaşırtıcı derecede düzenli.'),
    tablo('Ekran kartına göre fiyat', ['Ekran kartı', 'Model', 'En ucuz', 'Ortanca', 'En pahalı'], ['Tümleşik', 'RTX 3050', 'RTX 4050', 'RTX 5050', 'RTX 5060', 'RTX 5070', 'RTX 5070 Ti', 'RTX 5080', 'RTX 5090'].map(a => bul(d.kart, a)).filter(Boolean).map(k => [k.ad, k.adet, tl(k.enAz), tl(k.medyan), tl(k.enCok)])),
    H2('Oyun oynamayacaksanız basamağı çıkmayın'),
    P('Ders, ofis, video ve tarayıcı için tümleşik ekran kartı yetiyor. Bu grupta 39 model var ve en ucuzu 23.999 TL. RTX 5050\'ye geçmek ortancada 24.000 TL ekliyor. O parayı RAM\'e ya da daha iyi bir ekrana vermek günlük işte daha çok fark ettirir.'),
    H2('Oyuncular için mantıklı durak: RTX 5060'),
    P('RTX 5060\'lı 24 model bulduk, en kalabalık oyuncu grubu bu. Fiyatlar 73.489 TL\'den başlayıp 179.444 TL\'ye çıkıyor. Aynı kartı taşıyan iki dizüstü arasında 100.000 TL olması kartın değil ekranın, soğutmanın ve markanın fiyatı. En ucuz 5060\'lı model, ortanca 5050\'liden yalnız 1.500 TL pahalı. Sıkı arayan bir üst karta geçebiliyor.'),
    P('RTX 5070\'te ise tersini görüyoruz. Ortanca 5060\'a göre 33.000 TL daha istiyor. 1080p ekranda oynayacaksanız bu farkı gözünüzle görmeniz zor. RTX 5080 ve 5090 satırları işini bununla yapanlara ait, oralarda fiyat 250.000 TL\'den başlıyor.'),
    H2('RAM fiyatı nasıl etkiliyor?'),
    tablo('RAM miktarına göre fiyat', ['RAM', 'Model', 'Ortanca'], ['8 GB', '16 GB', '24 GB', '32 GB', '64 GB'].map(a => bul(d.ram, a)).filter(Boolean).map(r => [r.ad, r.adet, tl(r.medyan)])),
    P('8 GB\'lık modellerin ortancası 34.000 TL, 16 GB\'lıklarınki 73.137 TL. Aradaki farkın tamamı RAM\'den gelmiyor, 16 GB\'lık modellerin çoğunda ayrıca oyuncu kartı var. Yine de 8 GB\'lık bir dizüstü alacaksanız belleğinin sonradan yükseltilip yükseltilemediğini sorun.')
  ], sinir: 'RTX 3050, 5070 Ti ve 5080 satırlarında üçer model var, bu ortancalar tek bir kampanyayla değişebilir. Aynı ekran kartının farklı güç sınırıyla (TGP) çalışan sürümleri ayrılmadı.' },
{ slug: 'tablet-fiyatlari', d: D2.tablet, tarih: D2.tarih, tarihYazi: '29 Aralık 2026', seo: 'Türkiye\'de Tablet Fiyatları Araştırması, Aralık 2026', h1: 'Türkiye\'de tablet fiyatları: boyut ve ekran türü ne kadar fark yaratıyor?',
  desc: 'Fiyatını kontrol ettiğimiz 55 tabletin ortancası 25.999 TL. OLED ekran 47.499 TL\'den başlıyor. Boyut, ekran türü ve markaya göre tablolar.',
  kisa: 'Güncel fiyatlı 55 tabletin ortancası 25.999 TL. 10.000 TL\'nin altında yalnızca altı model var. OLED ekran istiyorsanız bugün en az 47.499 TL ayırmanız gerekiyor.',
  filtre: 'Satıştan kalkmış ve henüz çıkmamış modeller dışarıda bırakıldı. Bir modelin en ucuz sürümü sayıldı.', yontem: FIYAT_YONTEM, kat: ['tablet', 'Tabletler'], ilgili: [['marka/samsung-tablet.html', 'Samsung tabletler'], ['marka/apple-tablet.html', 'iPad modelleri'], ['marka/huawei-tablet.html', 'Huawei tabletler']],
  govde: d => [
    P('Tablet alırken insanlar genelde ekran boyutundan başlıyor. Fiyat tarafında ise asıl sıçramayı ekranın türü yaratıyor. LCD ekranlı tabletlerin ortancası 21.199 TL, OLED olanlarınki 61.749 TL. Arada neredeyse üç kat var.'),
    tablo('Fiyat bantlarına göre tablet sayısı', ['Fiyat bandı', 'Model', 'Payı', 'Banttaki ortanca'], ["10.000 TL'ye kadar", '10.000 - 20.000 TL', '20.000 - 40.000 TL', '40.000 TL üstü'].map(a => bul(d.bant, a)).map(b => [b.ad, b.adet, '%' + Math.round(b.adet / d.gecerli * 100), tl(b.medyan)])),
    H2('10.000 TL altı: altı model'),
    P('Bu bütçede Galaxy Tab A7 Lite, Tab A9, Tab A11, Huawei MatePad SE 11, Lenovo Idea Tab ve TCL Tab 11 Gen2 kalıyor. Hepsi ders videosu, e-kitap ve çocuk kullanımı için yeterli, not alma ya da oyun için dar. 10.000 ile 20.000 TL arasına çıkınca model sayısı 15\'e yükseliyor ve ortanca RAM 8 GB oluyor. Birkaç yıl kullanılacak bir tablet için makul başlangıç burası.'),
    H2('Ekran büyüdükçe fiyat düz artmıyor'),
    tablo('Ekran boyutuna göre fiyat', ['Ekran boyutu', 'Model', 'En ucuz', 'Ortanca', 'En pahalı'], ['10 inçten küçük', '10 - 11,4 inç', '11,5 - 12,4 inç', '12,5 inç ve üstü'].map(a => bul(d.boy, a)).map(b => [b.ad, b.adet, tl(b.enAz), tl(b.medyan), tl(b.enCok)])),
    P('11,5 ile 12,4 inç arasındaki tabletlerin ortancası, bir küçük gruptakilerden biraz daha düşük. Nedeni basit: 11 inç civarında iPad ve Galaxy Tab S gibi pahalı modeller toplanmış, 12 inç bandında ise HONOR ve Huawei gibi uygun fiyatlı seçenekler var. Büyük ekran istiyorsanız fiyatı görmeden vazgeçmeyin. 12,5 inçin üstüne geçince durum değişiyor, ortanca 59.999 TL\'ye fırlıyor.'),
    H2('OLED nereden başlıyor?'),
    tablo('Ekran türüne göre fiyat', ['Ekran türü', 'Model', 'En ucuz', 'Ortanca'], d.panel.map(b => [b.ad, b.adet, tl(b.enAz), tl(b.medyan)])),
    P('Güncel fiyatlı on OLED tablet saydık. En ucuzu 47.499 TL\'lik Huawei MatePad Pro 12.2 (2025), ardından 51.749 TL ile Galaxy Tab S11 geliyor. Karanlık odada film izleyenler farkı görür. Ağırlıklı olarak gündüz ders çalışan biri için aynı parayla iyi bir LCD tablet, kalem ve klavye almak daha mantıklı olabilir.'),
    H2('Markaların fiyat seviyesi'),
    tablo('En az beş güncel fiyatı olan markalar', ['Marka', 'Model', 'En ucuz', 'Ortanca', 'En pahalı'], d.marka.sort((a, b) => a.medyan - b.medyan).map(m => [m.ad, m.adet, tl(m.enAz), tl(m.medyan), tl(m.enCok)])),
    P('Lenovo 13.200 TL ortancayla listenin en uygun markası. Apple\'da giriş kapısı 26.312 TL. Samsung ise 21 modelle her bütçede var, bu yüzden ortancası tek başına bir şey anlatmıyor. HONOR ve Lenovo satırlarında beş altı model bulunduğunu, bir ürünün eklenmesiyle ortancanın oynayacağını unutmayın.')
  ], sinir: 'Kataloğumuzdaki 134 tabletin 55 tanesinde güncel fiyat vardı. Kalanların 21\'i satıştan kalkmış, bir bölümünün fiyatı ise henüz yenilenmedi. Klavye ve kalem gibi aksesuarlar fiyata dahil değil.' },
{ slug: 'kamera-fiyatlari', d: D2.kamera, tarih: D2.tarih, tarihYazi: '29 Aralık 2026', seo: 'Türkiye\'de Kamera Fiyatları Araştırması, Aralık 2026', h1: 'Türkiye\'de kamera fiyatları sensör türüne göre nasıl değişiyor?',
  desc: '82 kameranın güncel fiyatı: APS-C ortancası 67.617 TL, tam kare 124.720 TL, aksiyon kameraları 22.464 TL. Tür ve markaya göre tablolar.',
  kisa: 'Değiştirilebilir lensli kameraya giriş 26.899 TL, tam kareye giriş 63.949 TL. Aksiyon ve 360 derece kameraların ortancası 22.464 TL. Bu fiyatların çoğunda lens yok.',
  filtre: 'Satıştan kalkmış ve henüz çıkmamış modeller dışarıda bırakıldı. Fiyat çoğu modelde yalnız gövde içindir.', yontem: FIYAT_YONTEM, kat: ['kamera', 'Kameralar'], ilgili: [['marka/sony-kamera.html', 'Sony kameralar'], ['marka/canon-kamera.html', 'Canon kameralar'], ['marka/dji-kamera.html', 'DJI kameralar']],
  govde: d => [
    P('Kamera fiyatlarının ortalamasını almak pek işe yaramıyor. 82 modelin ortalaması 87.568 TL çıkıyor ama bu rakam, 6.000 TL\'lik bir aksiyon kamerasıyla 421.189 TL\'lik orta format bir gövdeyi aynı torbaya koyuyor. O yüzden önce türlere ayırdık.'),
    tablo('Kamera türüne göre fiyat', ['Tür', 'Model', 'En ucuz', 'Ortanca', 'En pahalı'], d.tur.filter(t => t.adet >= 4).sort((a, b) => a.medyan - b.medyan).map(t => [t.ad, t.adet, tl(t.enAz), tl(t.medyan), tl(t.enCok)])),
    H2('Tam kareye geçmenin bedeli'),
    P('APS-C gövdelerin ortancası 67.617 TL, tam karelerinki 124.720 TL. Yine de sınırlar üst üste biniyor. Canon EOS R8 63.949 TL\'ye tam kare sensör sunuyor, bu da APS-C grubunun ortancasından ucuz. Tam kare istiyorsanız Nikon Z5 II (81.999 TL) ve Canon EOS R6 Mark II (83.000 TL) sıradaki basamaklar. Hesaba lensi katmayı unutmayın, tam kare lensler genelde daha büyük ve daha pahalı.'),
    P('Değiştirilebilir lensli dünyaya en ucuz giriş 26.899 TL ile Sony ZV-E10. Ardından gelen Canon EOS R50 V 36.687 TL. Yani telefon kamerasından adım atmak isteyen biri için kapı 30.000 TL civarında, lensle birlikte biraz üstünde açılıyor.'),
    H2('Aksiyon kameraları en öngörülebilir grup'),
    P('DJI, Insta360, GoPro ve benzerlerinden 23 model saydık. Fiyatlar 5.999 ile 42.119 TL arasında ve ortalama ile ortanca neredeyse aynı. Bu, uçta fiyatı bozan bir model olmadığını gösteriyor. 20.000 ile 25.000 TL arası bu grubun olağan fiyatı.'),
    H2('Markaların fiyat seviyesi'),
    tablo('En az beş güncel fiyatı olan markalar', ['Marka', 'Model', 'En ucuz', 'Ortanca', 'En pahalı'], d.marka.sort((a, b) => a.medyan - b.medyan).map(m => [m.ad, m.adet, tl(m.enAz), tl(m.medyan), tl(m.enCok)])),
    P('Canon, büyük kamera markaları içinde en düşük ortancaya sahip, çünkü giriş seviyesinde çok modeli var. Panasonic\'te yalnız beş model bulunduğu için ortancayı tam kare gövdeler belirliyor. Fujifilm satırındaki 5.399 TL ise bir aynasız değil, Instax Mini 13 şipşak kamera.')
  ], sinir: 'Kataloğumuzdaki 111 kameranın 82 tanesinde güncel fiyat vardı. Bazı modeller lensli kit olarak satılıyor, bu durumda fiyat kitin fiyatıdır. Dört modelden az olan orta format ve şipşak grupları tabloya alınmadı.' },
{ slug: 'televizyon-panel-turleri', d: D.tv, seo: 'Televizyon Panel Analizi: LED, QLED, Mini LED ve OLED', h1: 'LED, QLED, Mini LED ve OLED televizyonların fiyat farkı',
  desc: '269 televizyonu panel türüne göre ayırdık. 55 ve 65 inçte LED, QLED, Mini LED ve OLED arasında kaç TL var, 120 Hz hangi panelde geliyor?',
  kisa: '55 inçte QLED ortancası 27.285 TL, OLED 74.699 TL. 65 inçte Mini LED 62.499 TL ile QLED ve OLED\'in tam ortasında. 55 inçte LED\'e para vermeyin, QLED aynı fiyata geliyor.',
  filtre: 'NanoCell ve QNED modeller QLED ile aynı grupta sayıldı. Boy karşılaştırmasında 55 ve 65 inç ayrı ele alındı.', yontem: 'Panel türü üreticinin model adından ve özellik kaydından okundu. ' + FIYAT_YONTEM, kat: ['televizyon', 'Televizyonlar'], ilgili: [['rehber/televizyon-nasil-secilir.html', 'Televizyon nasıl seçilir?'], ['marka/tcl-televizyon.html', 'TCL televizyonlar']],
  govde: d => [
    P('Televizyon reyonunda dört kısaltma var ve hangisinin kaç lira ettiğini kimse söylemiyor. Kataloğumuzdaki 269 televizyonu panel türüne ayırdık. LED 98 modelle hâlâ en kalabalık grup, ardından 77 modelle QLED ve benzerleri geliyor. Mini LED ile OLED 47\'şer modelle eşit.'),
    P('Bütün boyları karıştırıp ortalama almak burada işe yaramaz, çünkü OLED\'ler genelde büyük boyda satılıyor. O yüzden iki popüler boya ayrı baktık.'),
    tablo('55 inç televizyonlar', ['Panel', 'Model', 'En ucuz', 'Ortanca'], ['LED', 'QLED ve benzeri', 'Mini LED', 'OLED'].map(a => bul(d.boy55, a)).map(k => [k.ad, k.adet, tl(k.enAz), tl(k.medyan)])),
    P('55 inçte LED ile QLED aynı paradan başlıyor, 21.399 TL. Ortancada QLED daha bile ucuz çıkıyor. Bu boyda sıradan LED almak için sebep kalmamış. Mini LED\'e geçmek ortancada yaklaşık 19.000 TL istiyor, karşılığında karanlık sahnede daha derin siyah alıyorsunuz.'),
    tablo('65 inç televizyonlar', ['Panel', 'Model', 'En ucuz', 'Ortanca'], ['LED', 'QLED ve benzeri', 'Mini LED', 'OLED'].map(a => bul(d.boy65, a)).map(k => [k.ad, k.adet, tl(k.enAz), tl(k.medyan)])),
    P('65 inçte OLED 74.587 TL\'den başlıyor. İlginç olan şu: en ucuz 65 inç OLED ile 55 inç OLED\'lerin ortancası aynı seviyede. OLED\'e karar verdiyseniz ve duvarınız uygunsa büyük boyu fiyatına bakmadan elemeyin.'),
    H2('120 Hz isteyen neye bakmalı?'),
    P('Yenileme hızı kayıtlı modellerde OLED\'in tamamı 100 Hz ve üstünde. Mini LED\'de 26 modelin 23\'ü bu seviyede. LED\'de ise yenileme hızını bildiğimiz 8 modelin hepsi 60 Hz. Yeni nesil konsol bağlayacaksanız arama kutusuna LED yazmayın.')
  ], sinir: 'Televizyonların 70\'ten azında yenileme hızı kayıtlı, bu bölüm bütün piyasayı temsil etmez. 55 inç OLED satırında üç, Mini LED satırında dört fiyat var. "LED" etiketi bazı markalarda yerel karartmalı panelleri de kapsıyor olabilir.' },
{ slug: 'akilli-saat-pil-suresi', d: D.saat, seo: 'Akıllı Saat Pil Süresi Analizi: Hangi Sistem Kaç Gün?', h1: 'Akıllı saatler kaç gün gidiyor? 186 modelin pil süresi',
  desc: '186 akıllı saatin üretici pil süresini karşılaştırdık. Wear OS ortancası 1,7 gün, HyperOS 18 gün. İşletim sistemine göre tablo ve seçim önerisi.',
  kisa: 'Pil süresini belirleyen şey marka değil işletim sistemi. watchOS ve Wear OS\'lu saatler bir iki gün gidiyor. Zepp OS, HyperOS ve Garmin\'de ortanca iki haftaya yakın ya da üstünde.',
  filtre: 'Üreticinin "tipik kullanım" değeri alındı. Pil süresi yazmayan 157 saat dışarıda kaldı.', yontem: 'Değerler üreticilerin açıkladığı sürelerdir, saatleri biz ölçmedik.', kat: ['akilli-saat', 'Akıllı saatler'], ilgili: [['liste/oled-akilli-saat.html', 'AMOLED ekranlı saatler'], ['marka/huawei-akilli-saat.html', 'Huawei saatler']],
  govde: d => [
    P('Akıllı saat alanların en sık pişmanlığı şarj. Kutudan çıkarınca heves güzel, ikinci hafta "bunu her gece mi takacağım" başlıyor. Pil süresi kayıtlı 186 saate baktık. Ortanca 10 gün, ama bu sayı kimseyi anlatmıyor, çünkü saatler iki ayrı kampa bölünmüş.'),
    tablo('İşletim sistemine göre pil süresi (gün)', ['İşletim sistemi', 'Model', 'En az', 'Ortanca', 'En çok'], d.sistem.sort((a, b) => a.medyan - b.medyan).map(s => [s.ad, s.adet, sy(s.enAz), sy(s.medyan), sy(s.enCok)])),
    H2('Uygulama mı, pil mi?'),
    P('Apple Watch\'ta ortanca bir günü bulmuyor, Wear OS\'ta 1,7 gün. Bu saatlere harita, mesajlaşma ve ödeme uygulaması kuruluyor, bedeli de pil. Karşı kampta Zepp OS, HyperOS ve Garmin var. Bildirimi gösterip sporu kaydediyor, haftalarca prize gitmiyorlar. İkisini birden isteyen kullanıcıya bugün önerebileceğimiz bir saat yok, hangisinden vazgeçeceğinize karar verin.'),
    P('HarmonyOS\'lu Huawei saatler arada duruyor: ortanca 7,5 gün, en uzunu 21 gün. Aynı markanın iki modeli arasında üç kat fark olabildiği için burada marka adına güvenmeyin, model sayfasındaki güne bakın.'),
    H2('Kataloğun en uzun gidenleri'),
    P(`Üretici verisine göre ilk beş şöyle: ${d.enUzun.map(x => esc(x.replace(/: (.*)$/, ' ($1 gün)'))).join(', ')}. Hepsi spor saati ve hiçbiri küçük değil. Bileğiniz inceyse pil için bu boyutu göze almanız gerekir.`),
    H2('Kutudaki gün sayısını ikiye bölün'),
    P('Üreticiler süreyi genelde ekranın sürekli açık kalmadığı, günde kısa bir egzersiz yapılan senaryoya göre veriyor. Her zaman açık ekranı kullanıyor ya da her gün GPS\'le koşuyorsanız yazan sürenin yarısını beklemek daha gerçekçi.')
  ], sinir: 'Üreticilerin test koşulları aynı değil, iki markanın "14 gün"ü birebir kıyaslanamaz. Garmin satırı yalnız işletim sistemi kayıtlı modelleri içeriyor.' },
{ slug: 'kulaklik-anc-fiyat', d: D.kulaklik, seo: 'Gürültü Engelleyen Kulaklık Kaç TL? ANC Fiyat Analizi', h1: 'Kulaklıkta gürültü engelleme kaç liradan başlıyor?',
  desc: '111 kulaklığın güncel fiyatına baktık. ANC 1.499 TL\'den başlıyor, 5.000 TL\'den sonra kural haline geliyor. Bütçeye göre oranlar tabloda.',
  kisa: 'Güncel fiyatlı en ucuz gürültü engelleyen kulaklık 1.499 TL. 2.000 ile 5.000 TL arasında her iki modelden birinde ANC var, 5.000 TL\'yi geçince üç modelden ikisinde.',
  filtre: 'ANC bilgisi "var" ya da "yok" olarak kayıtlı modeller sayıldı, bilgisi olmayanlar atıldı.', yontem: FIYAT_YONTEM, kat: ['kulaklik', 'Kulaklıklar'], ilgili: [['liste/anc-kulaklik.html', 'ANC\'li kulaklıklar'], ['liste/10000-alti-kulaklik.html', '10.000 TL altı kulaklıklar']],
  govde: d => [
    P('Aktif gürültü engelleme (ANC) birkaç yıl önce pahalı kulaklıkların işiydi. Bugün nereden başladığını görmek için güncel fiyatını bildiğimiz 111 kulaklığı ayırdık: 61 tanesinde ANC var, 50 tanesinde yok.'),
    tablo('Bütçeye göre ANC oranı', ['Fiyat bandı', 'Model', 'ANC\'li', 'Oran'], d.bant.map(b => [b.ad, b.adet, b.anc, '%' + Math.round(b.anc / b.adet * 100)])),
    H2('2.000 TL\'nin altında ne var?'),
    P(`En ucuz dört ANC'li model: ${d.enUcuzAnc.map(x => { const [a, f] = x.split(': '); return esc(a) + ' (' + tl(+f) + ')'; }).join(', ')}. Bu fiyata klima ve motor uğultusu azalır, yan masadaki konuşma azalmaz. Metroda müziğin sesini biraz kısabilmek size yetiyorsa mantıklı alışveriş.`),
    P('Bu bantta 16 modelin yalnız 3 tanesinde ANC olduğunu da unutmayın. Kutunun üstünde "gürültü önleyici" yazan bazı modeller aslında ENC kullanıyor. O, karşı tarafın sizi duymasını iyileştirir, sizin duyduğunuz sesi değiştirmez.'),
    H2('Pahalı ama ANC\'siz kulaklıklar neden var?'),
    P('10.000 TL\'nin üstündeki 31 modelin 9 tanesinde ANC yok. Bunların çoğu oyuncu kulaklığı ya da kulağı kapatmayan spor modeli. Oyuncuda para sürücüye ve mikrofona, sporda dışarıyı duymanıza gidiyor. Yani ANC\'nin yokluğu tek başına kötü işaret değil, kulaklığı nerede takacağınıza bağlı.'),
    tablo('ANC\'li ve ANC\'siz modellerin fiyatı', ['Grup', 'Model', 'En ucuz', 'Ortanca'], d.fiyat.map(f => [f.ad, f.adet, tl(f.enAz), tl(f.medyan)])),
    P('ANC\'li modellerin ortancası 7.998 TL, ANC\'sizlerin 3.939 TL. Aradaki 4.000 TL\'nin tamamını gürültü engellemeye yazmayın. ANC\'li modeller genelde daha yeni, daha uzun pilli ve daha iyi mikrofonlu oluyor.')
  ], sinir: 'ANC\'nin var olması ne kadar iyi çalıştığını söylemez. Gürültü engelleme miktarını ölçmedik, üreticilerin verdiği desibel değerlerini de aynı koşulda ölçülmediği için tabloya koymadık.' }
];

function sayfaYaz({ rootDir, yol, seo, desc, main, ld }){
  const der = yol.includes('/') ? '../' : '', url = `${SITE}/${yol}`;
  let h = fs.readFileSync(path.join(rootDir, 'iletisim.html'), 'utf8');
  h = h.replace(/<main[\s\S]*?<\/main>/, () => '<main id="icerik" tabindex="-1" class="detail-wrap" style="max-width:820px;">\n' + main + '\n</main>')
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${esc(seo)}</title>`).replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${esc(desc)}" />`)
    .replace(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${url}" />`).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\s*/g, '')
    .replace(/(<meta property="og:url" content=")[^"]*/, `$1${url}`).replace(/(<meta (?:property="og:title"|name="twitter:title") content=")[^"]*/g, (m, a) => a + esc(seo))
    .replace(/(<meta (?:property="og:description"|name="twitter:description") content=")[^"]*/g, (m, a) => a + esc(desc))
    .replace('</head>', () => ld.map(x => `<script type="application/ld+json">\n${JSON.stringify(x)}\n</script>`).join('\n') + '\n</head>');
  if(der) h = h.replace(/\b(href|src|srcset)="(?!https?:|\/|#|mailto:|data:|tel:)([^"]+)"/g, `$1="${der}$2"`);
  fs.mkdirSync(path.dirname(path.join(rootDir, yol)), { recursive: true });
  fs.writeFileSync(path.join(rootDir, yol), h);
  return yol;
}
const YAZAR_ID = `${SITE}/yazar/sinan-tanri.html#sinan-tanri`;
const kirinti = l => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: l.map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE}/${u}` })) });
const kisaKutu = t => `  <div class="product-notice" style="background:#F0F7FF;border-color:#B8D4F0;margin:0 0 18px;"><strong>Kısa cevap:</strong> ${esc(t)}</div>`;

// ---- AYLIK FİYAT RAPORLARI ----
// Veri scripts/aylik-fiyat.js ile dondurulur. Elle yazılmış <ay>.metin.json yoksa ya da yeterli örneklemi olan
// kategori sayısı dörtten azsa ay YAYIMLANMAZ. Eski aylar aynı adreste kalır (arşiv).
const AYLIK_DIR = path.join(__dirname, 'arastirma/aylik'), KAT_SAYFA = { 'Telefon': 'telefon', 'Dizüstü': 'dizustu', 'Tablet': 'tablet', 'Televizyon': 'televizyon', 'Kulaklık': 'kulaklik', 'Akıllı Saat': 'akilli-saat', 'Kamera': 'kamera' };
function aylikRaporlar(){
  if(!fs.existsSync(AYLIK_DIR)) return [];
  return fs.readdirSync(AYLIK_DIR).filter(f => /^\d{4}-\d{2}\.json$/.test(f)).sort().reverse().map(f => {
    const v = JSON.parse(fs.readFileSync(path.join(AYLIK_DIR, f), 'utf8')), m = path.join(AYLIK_DIR, f.replace('.json', '.metin.json'));
    if(!fs.existsSync(m) || Object.values(v.kategoriler).filter(k => !k.yetersiz).length < 4){ console.log(`Aylık rapor ${v.ay}: metin ya da yeterli veri yok, yayımlanmadı.`); return null; }
    return { v, m: JSON.parse(fs.readFileSync(m, 'utf8')), yol: `arastirma/turkiye-teknoloji-fiyatlari-${v.ay}.html` };
  }).filter(Boolean);
}
const gunYaz = t => { const { AYLAR } = require('./page-tools'); return `${+t.slice(8, 10)} ${AYLAR[+t.slice(5, 7) - 1]} ${t.slice(0, 4)}`; };
function aylikGovde({ v, m }, hepsi, varMi){
  const dolu = Object.entries(v.kategoriler).filter(([, k]) => !k.yetersiz), az = Object.entries(v.kategoriler).filter(([, k]) => k.yetersiz);
  const toplam = dolu.reduce((a, [, k]) => a + k.orneklem, 0), incelenen = Object.values(v.kategoriler).reduce((a, k) => a + k.incelenen, 0);
  const dg = v.degisim ? Object.entries(v.degisim).filter(([, d]) => !d.yetersiz) : [];
  const yuzde = n => (n > 0 ? '+' : '') + sy(n) + '%';
  return [
    ...m.giris.map(P),
    tablo(`${m.ayAdi}: kategorilere göre fiyat seviyesi`, ['Kategori', 'Örneklem', 'Ortalama', 'Ortanca (medyan)', 'En ucuz', 'En pahalı'], dolu.map(([k, x]) => [k, x.orneklem, tl(x.ortalama), tl(x.medyan), tl(x.enAz), tl(x.enCok)])),
    tablo('Ürünlerin ortadaki yarısı hangi aralıkta?', ['Kategori', 'Alt çeyrek', 'Üst çeyrek'], dolu.map(([k, x]) => [k, tl(x.altCeyrek), tl(x.ustCeyrek)])),
    ...(dg.length ? [H2('Geçen aya göre değişim', 'degisim'), P(`Yalnızca iki ayda da güncel fiyatı olan aynı ürünler sayıldı. Oran, ürünlerin tek tek değişiminin ortancasıdır.`),
      tablo('Aynı ürünlerde fiyat değişimi', ['Kategori', 'Ortak ürün', 'Ortanca değişim', 'Artan', 'Düşen', 'Aynı kalan'], dg.map(([k, d]) => [k, d.ortak, yuzde(d.medyanYuzde), d.artan, d.dusen, d.ayni]))] : []),
    ...m.bolum.flatMap(([b, p]) => [H2(b), ...p.map(P)]),
    H2('Bu rapor nasıl hazırlandı?', 'yontem'),
    `  <ul style="font-size:14.5px;line-height:1.8;padding-left:20px;">
    <li><strong>Kapsam:</strong> kataloğumuzdaki ${sy(incelenen)} üründen, Türkiye'de satılan ve fiyatı son 30 günde kontrol edilmiş ${sy(toplam)} tanesi. Satıştan kalkan ve henüz çıkmayan ürünler sayılmadı.</li>
    <li><strong>Veri tarihi:</strong> fiyatlar ${gunYaz(v.ilkKontrol)} ile ${gunYaz(v.sonKontrol)} arasında kontrol edildi, hesaplama ${gunYaz(v.tarih)} günü yapıldı.</li>
    <li><strong>Hesaplama:</strong> ortalama, fiyatların toplamının ürün sayısına bölümüdür. Ortanca, fiyatlar sıralandığında tam ortadaki değerdir. Alt ve üst çeyrek, ürünlerin ortadaki yarısını sınırlar. Bir modelin en ucuz sürümü alınır, satış adedine göre ağırlık verilmez.</li>
    <li><strong>Fiyat kaynağı:</strong> ${esc(FIYAT_YONTEM.split('. ').slice(1).join('. '))}</li>
    <li><strong>Yayın şartı:</strong> bir kategoride en az 30 güncel fiyat yoksa o kategori tabloya girmez.${az.length ? ' Bu ay yeterli veri olmayanlar: ' + az.map(([k]) => k).join(', ') + '.' : ' Bu ay yedi kategorinin hepsi bu şartı geçti.'} Aylar arası değişim için iki ayda da fiyatı olan en az 20 aynı ürün aranır.</li>
    <li><strong>Sınırlar:</strong> rapor kataloğumuzdaki modelleri anlatır, Türkiye'deki toplam satışı değil. Kataloğa giren ve çıkan modeller aylık ortancayı oynatabilir, bu yüzden zam oranı yalnızca aynı ürünlerle hesaplanır.</li>
  </ul>`,
    P(`Tabloyu <a href="arastirma/turkiye-teknoloji-fiyatlari-${v.ay}.csv" download>CSV olarak indirebilir</a>, kaynak göstererek kullanabilirsiniz.`),
    H2('Kategori araştırmaları'),
    `  <ul style="font-size:14.5px;line-height:1.8;padding-left:20px;">\n${SAYFA.map(s => `    <li><a href="arastirma/${s.slug}.html">${esc(s.h1)}</a></li>`).join('\n')}\n  </ul>`,
    ...(hepsi.length > 1 ? [H2('Arşiv'), `  <ul style="font-size:14.5px;line-height:1.8;padding-left:20px;">\n${hepsi.filter(r => r.v.ay !== v.ay).map(r => `    <li><a href="${r.yol}">${esc(r.m.ayAdi)} raporu</a></li>`).join('\n')}\n  </ul>`] : []),
    `  <div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 0;">${dolu.map(([k]) => `<a class="chip-filter" href="${KAT_SAYFA[k]}.html">${esc(k)} fiyatları</a>`).join('')}<a class="chip-filter" href="arastirmalar.html">Bütün araştırmalar</a></div>`,
  ].join('\n');
}

function generateArastirma({ rootDir, news = [] }){
  const yollar = [], cip = (l) => `  <div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 0;">${l.map(([u, a]) => `<a class="chip-filter" href="${u}">${esc(a)}</a>`).join('')}</div>`;
  const varMi = u => fs.existsSync(path.join(rootDir, u)) || /^arastirma/.test(u);
  SAYFA.forEach(s => {
    const yol = `arastirma/${s.slug}.html`;
    const main = `  <div class="breadcrumb"><a href="index.html">Anasayfa</a> / <a href="arastirmalar.html">Araştırmalar</a> / ${esc(s.h1)}</div>
  <h1 class="product-page-h1" style="margin:12px 0 8px;">${esc(s.h1)}</h1>
  <p style="font-size:13px;color:var(--ink-soft);margin:0 0 14px;"><a href="yazar/sinan-tanri.html" rel="author" style="color:inherit;">Sinan Tanrı</a> · Araştırma tarihi: <time datetime="${s.tarih || TARIH}">${s.tarihYazi || TARIH_YAZI}</time></p>
${kisaKutu(s.kisa)}
${s.govde(JSON.parse(JSON.stringify(s.d))).join('\n')}
${H2('Bu araştırma nasıl yapıldı?', 'yontem')}
  <ul style="font-size:14.5px;line-height:1.8;padding-left:20px;">
    <li><strong>İncelenen ürün:</strong> ${s.d.incelenen}, geçerli veri: ${s.d.gecerli}${s.d.fiyatli ? `, güncel fiyatlı: ${s.d.fiyatli}` : ''}.</li>
    <li><strong>Veri toplama:</strong> ${esc(s.yontem)}</li>
    <li><strong>Filtre:</strong> ${esc(s.filtre)}</li>
    <li><strong>Kaynak:</strong> TeknoVersus ürün kataloğu, ${s.tarihYazi || TARIH_YAZI} hali. Özellikler üreticilerin ürün sayfalarından, <a href="puanlama-yontemi.html">yöntem sayfamızda</a> anlatıldığı gibi derleniyor.</li>
    <li><strong>Sınırlar:</strong> ${esc(s.sinir)}</li>
  </ul>
${cip([[s.kat[0] + '.html', s.kat[1]], ...s.ilgili.filter(([u]) => varMi(u)), ['arastirmalar.html', 'Bütün araştırmalar'], ['iletisim.html#hata', 'Hata bildir']])}`;
    yollar.push(sayfaYaz({ rootDir, yol, seo: s.seo, desc: s.desc, main, ld: [
      { '@context': 'https://schema.org', '@type': 'Article', headline: s.h1, description: s.desc, datePublished: s.tarih || TARIH, dateModified: s.tarih || TARIH, inLanguage: 'tr', url: `${SITE}/${yol}`, mainEntityOfPage: `${SITE}/${yol}`, image: `${SITE}/assets/og-image.png`,
        author: { '@type': 'Person', '@id': YAZAR_ID, name: 'Sinan Tanrı', url: `${SITE}/yazar/sinan-tanri.html` }, publisher: { '@type': 'Organization', name: 'TeknoVersus', url: `${SITE}/`, logo: { '@type': 'ImageObject', url: `${SITE}/assets/logo.png` } } },
      kirinti([['Anasayfa', ''], ['Araştırmalar', 'arastirmalar.html'], [s.h1, yol]]) ] }));
  });
  const aylik = aylikRaporlar();
  aylik.forEach(r => {
    const { v, m, yol } = r;
    fs.mkdirSync(path.join(rootDir, 'arastirma'), { recursive: true });
    fs.writeFileSync(path.join(rootDir, yol.replace('.html', '.csv')), '\ufeffKategori;Örneklem;Ortalama (TL);Medyan (TL);Alt çeyrek (TL);Üst çeyrek (TL);En düşük (TL);En yüksek (TL);Veri tarihi\n' + Object.entries(v.kategoriler).filter(([, k]) => !k.yetersiz).map(([k, x]) => [k, x.orneklem, x.ortalama, x.medyan, x.altCeyrek, x.ustCeyrek, x.enAz, x.enCok, v.tarih].join(';')).join('\n') + '\n');
    yollar.push(sayfaYaz({ rootDir, yol, seo: m.seo, desc: m.desc, main: `  <div class="breadcrumb"><a href="index.html">Anasayfa</a> / <a href="arastirmalar.html">Araştırmalar</a> / ${esc(m.ayAdi)}</div>
  <h1 class="product-page-h1" style="margin:12px 0 8px;">${esc(m.h1)}</h1>
  <p style="font-size:13px;color:var(--ink-soft);margin:0 0 14px;"><a href="yazar/sinan-tanri.html" rel="author" style="color:inherit;">Sinan Tanrı</a> · Veri tarihi: <time datetime="${v.tarih}">${gunYaz(v.tarih)}</time></p>
${kisaKutu(m.kisa)}
${aylikGovde(r, aylik, varMi)}`, ld: [
      { '@context': 'https://schema.org', '@type': 'Article', headline: m.h1, description: m.desc, datePublished: v.tarih, dateModified: v.tarih, inLanguage: 'tr', url: `${SITE}/${yol}`, mainEntityOfPage: `${SITE}/${yol}`, image: `${SITE}/assets/og-image.png`,
        author: { '@type': 'Person', '@id': YAZAR_ID, name: 'Sinan Tanrı', url: `${SITE}/yazar/sinan-tanri.html` }, publisher: { '@type': 'Organization', name: 'TeknoVersus', url: `${SITE}/`, logo: { '@type': 'ImageObject', url: `${SITE}/assets/logo.png` } } },
      { '@context': 'https://schema.org', '@type': 'Dataset', name: m.h1, description: m.desc, url: `${SITE}/${yol}`, inLanguage: 'tr', dateModified: v.tarih, temporalCoverage: `${v.ilkKontrol}/${v.sonKontrol}`, spatialCoverage: 'Türkiye', isAccessibleForFree: true, license: `${SITE}/kullanim-kosullari.html`, creator: { '@type': 'Organization', name: 'TeknoVersus', url: `${SITE}/` },
        variableMeasured: ['Ortalama fiyat (TL)', 'Medyan fiyat (TL)', 'Örneklem sayısı'], distribution: [{ '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: `${SITE}/${yol.replace('.html', '.csv')}` }] },
      kirinti([['Anasayfa', ''], ['Araştırmalar', 'arastirmalar.html'], [m.h1, yol]]) ] }));
  });
  // Merkez
  yollar.push(sayfaYaz({ rootDir, yol: 'arastirmalar.html', seo: 'Teknoloji Fiyat ve Özellik Araştırmaları | TeknoVersus', desc: 'Kendi kataloğumuzdan çıkardığımız araştırmalar: yedi kategoride aylık fiyat raporu, tablet ve kamera fiyatları, saat pili ve ANC kulaklıklar.',
    main: `  <div class="breadcrumb"><a href="index.html">Anasayfa</a> / Araştırmalar</div>
  <h1 class="product-page-h1" style="margin:12px 0 14px;">Kendi verimizle yaptığımız araştırmalar</h1>
${P('Kataloğumuzda 1.500\'den fazla ürünün fiyatı ve teknik özelliği duruyor. Bu veriyi zaman zaman toplu olarak inceleyip çıkan sonucu burada yayımlıyoruz. Amaç tek bir ürünü övmek değil, "bu paraya ne beklemeliyim" sorusuna sayıyla cevap vermek.')}
${aylik.length ? H2('Aylık fiyat raporu') + '\n' + aylik.map((r, i) => i ? `  <p style="font-size:14.5px;margin:6px 0 0;"><a href="${r.yol}">${esc(r.m.ayAdi)} raporu</a></p>` : `  <h3 style="font-size:16px;margin:10px 0 4px;"><a href="${r.yol}">${esc(r.m.h1)}</a></h3>\n  <p style="font-size:14.5px;line-height:1.7;margin:0;">${esc(r.m.kisa)}</p>`).join('\n') : ''}
${SAYFA.map(s => `  <h2 style="font-size:17px;margin:22px 0 4px;"><a href="arastirma/${s.slug}.html">${esc(s.h1)}</a></h2>\n  <p style="font-size:14.5px;line-height:1.7;margin:0;">${esc(s.kisa)}</p>`).join('\n')}
${H2('Neyi yayımlamıyoruz?')}
${P('"Fiyatlar geçen aya göre şu kadar arttı" demek için iki ayda da aynı ürünlerin aynı yöntemle kontrol edilmiş olması gerekiyor. Eski kayıtların bir bölümü elle düzeltilmiş fiyatlardan oluştuğu için geçmişe dönük zam oranı yazmıyoruz. İlk karşılaştırma, aralık verisini esas alan ocak raporunda yer alacak. Yeterli ortak ürünü olmayan kategori o tabloya girmeyecek.')}
${P('Bir araştırmada geçerli veri sayısı düşükse bunu sayfanın altında yazıyoruz. Tablolarımızı kaynak göstererek kullanabilirsiniz, hata görürseniz <a href="iletisim.html#hata">bize bildirin</a>.')}`,
    ld: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'TeknoVersus araştırmaları', url: `${SITE}/arastirmalar.html`, inLanguage: 'tr', mainEntity: { '@type': 'ItemList', numberOfItems: SAYFA.length + aylik.length, itemListElement: [...aylik.map(r => [r.m.h1, r.yol]), ...SAYFA.map(s => [s.h1, `arastirma/${s.slug}.html`])].map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, url: `${SITE}/${u}` })) } }, kirinti([['Anasayfa', ''], ['Araştırmalar', 'arastirmalar.html']])] }));
  // Yazar profili
  const { sonYazilar } = require('./yazar-icerik');
  const son = sonYazilar({ rootDir, news });
  yollar.push(sayfaYaz({ rootDir, yol: 'yazar/sinan-tanri.html', seo: 'Sinan Tanrı: TeknoVersus Kurucusu ve Editörü', desc: 'TeknoVersus\'un kurucusu ve editörü Sinan Tanrı. İçerikler nasıl hazırlanıyor, teknik veri nasıl doğrulanıyor, hata bulunca ne yapılıyor?',
    main: `  <div class="breadcrumb"><a href="index.html">Anasayfa</a> / <a href="hakkimizda.html">Hakkımızda</a> / Sinan Tanrı</div>
  <h1 class="product-page-h1" style="margin:12px 0 4px;">Sinan Tanrı</h1>
  <p style="font-size:14px;color:var(--ink-soft);margin:0 0 16px;">TeknoVersus kurucusu ve baş editörü</p>
${P('TeknoVersus\'u kuran ve yayına hazırlayan kişi. Sitenin yazılımını, ürün kataloğunu ve yayımlanan yazıları kendisi yönetiyor. Karşılaştırma, inceleme, araştırma ve haberlerde yayın kararı ona ait, bir yazıda yanlış varsa sorumlusu da o.')}
${H2('Araştırma yöntemi', 'yontem')}
${P('Bir ürün yazılmadan önce üreticinin Türkiye sayfası açılıyor, model kodu ve sürüm eşleştiriliyor. Ardından aynı fiyattaki rakipleriyle yan yana konuyor. Yazılar bu tablonun üstüne kuruluyor: kime uygun, kime değil, farka para verilir mi?')}
${P('TeknoVersus\'ta ürünler elde test edilmiyor. Kamera kalitesi, oyun performansı ve gerçek pil süresi gibi deneyim isteyen konularda kesin hüküm vermiyor, üreticinin açıkladığı değeri ve kaynağını yazıyoruz. Veri derleme ve ilk taslakta yapay zekâ araçlarından yararlanılıyor. Ürün verisinden otomatik üretilen metinlerin altına yazar adı konmuyor.')}
${H2('Teknik veri nasıl doğrulanıyor?', 'dogrulama')}
${P('Öncelik üreticinin o modele ait teknik özellik sayfasında. Sayfa adresi ve kontrol tarihi ürünle birlikte saklanıyor, ürün sayfasının altındaki "Kaynak ve son kontrol" bölümünde görünüyor. Üreticinin açıklamadığı değer boş bırakılıyor. Her üründe bu kontrol tamamlanmış değil, tamamlanmayanlarda tarih görmezsiniz ve veri yeterliliği yüzdesi düşük çıkar.')}
${P('Fiyatlarda sıfır ürünün en düşük satış fiyatı alınıyor, ikinci el ve yenilenmiş ilanlar ayıklanıyor. Fiyatın altında son kontrol günü yazıyor. 30 günü geçen fiyat, güncel fiyat sıralamasında geriye düşüyor.')}
${H2('Editoryal sorumluluk', 'sorumluluk')}
${P('Hiçbir marka ödeme yaparak puanını, sıralamasını ya da bir yazının sonucunu değiştiremiyor. Site Amazon Ortaklık Programı\'ndan ve reklamdan gelir elde ediyor, bunlar sayfada açıkça belirtiliyor. Ayrıntılar <a href="hakkimizda.html#editoryal-ilkeler">editoryal ilkeler</a> ve <a href="puanlama-yontemi.html">puanlama yöntemi</a> sayfalarında.')}
${H2('Düzeltme politikası', 'duzeltme')}
${P('Hata bildirimi geldiğinde önce kaynağa dönülüyor. Yanlış doğrulanırsa değer düzeltiliyor, bağlı puanlar ve karşılaştırmalar bir sonraki yayında yenileniyor. Haberlerde sayfadaki "Güncellendi" tarihi değişiyor. Sonucu değiştiren bir hata ise yazının tavsiyesi de yeniden yazılıyor. Bildirim için <a href="iletisim.html#hata">iletişim sayfasını</a> ya da <a href="mailto:teknoversus@teknoversus.com.tr">teknoversus@teknoversus.com.tr</a> adresini kullanın.')}
${H2('Son yazıları', 'yazilar')}
${son.map(g => `  <h3 style="font-size:15px;margin:16px 0 6px;">${esc(g.ad)}</h3>\n  <ul style="font-size:14.5px;line-height:1.8;margin:0;padding-left:20px;">\n${g.liste.map(x => `    <li><a href="${x.url}">${esc(x.ad)}</a></li>`).join('\n')}\n  </ul>`).join('\n')}
${cip([['arastirmalar.html', 'Araştırmalar'], ['hakkimizda.html', 'Hakkımızda'], ['puanlama-yontemi.html', 'Puanlama yöntemi'], ['iletisim.html', 'İletişim']])}`,
    ld: [{ '@context': 'https://schema.org', '@type': 'ProfilePage', url: `${SITE}/yazar/sinan-tanri.html`, inLanguage: 'tr', mainEntity: { '@type': 'Person', '@id': YAZAR_ID, name: 'Sinan Tanrı', jobTitle: 'Kurucu ve Baş Editör', url: `${SITE}/yazar/sinan-tanri.html`, email: 'teknoversus@teknoversus.com.tr', worksFor: { '@type': 'Organization', name: 'TeknoVersus', url: `${SITE}/` } } }, kirinti([['Anasayfa', ''], ['Hakkımızda', 'hakkimizda.html'], ['Sinan Tanrı', 'yazar/sinan-tanri.html']])] }));
  // Kategori sayfalarından ilgili araştırmaya bağlantı (yetim kalmasın)
  const katg = {}; SAYFA.forEach(s => (katg[s.kat[0]] = katg[s.kat[0]] || []).push(s));
  Object.entries(katg).forEach(([k, l]) => {
    const f = path.join(rootDir, k + '.html'); if(!fs.existsSync(f)) return;
    let h = fs.readFileSync(f, 'utf8'); if(h.includes('id="arastirmaLink"')) return;
    h = h.replace(/(\n<footer)/, () => `\n<p id="arastirmaLink" class="wrap" style="font-size:14px;line-height:1.7;margin:18px auto;">Kendi verimizden: ${l.map(s => `<a href="arastirma/${s.slug}.html">${esc(s.h1)}</a>`).join(', ')}${aylik[0] ? `, <a href="${aylik[0].yol}">${esc(aylik[0].m.h1)}</a>` : ''}. <a href="arastirmalar.html">Bütün araştırmalar</a></p>\n<footer`);
    fs.writeFileSync(f, h);
  });
  // sitemap
  const sm = path.join(rootDir, 'sitemap.xml');
  if(fs.existsSync(sm)){
    let x = fs.readFileSync(sm, 'utf8').replace(/\s*<url>\s*<loc>[^<]*\/(?:arastirma\/|arastirmalar\.html|yazar\/)[^<]*<\/loc>[\s\S]*?<\/url>/g, '');
    x = x.replace('</urlset>', yollar.map(y => `  <url>\n    <loc>${SITE}/${y}</loc>\n    <lastmod>${TARIH}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`).join('\n') + '\n</urlset>');
    fs.writeFileSync(sm, x);
  }
  console.log(`${yollar.length} araştırma/yazar sayfası oluşturuldu.`);
  return yollar;
}
module.exports = { generateArastirma, SAYFA };
