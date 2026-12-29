# TeknoVersus SEO + GEO V3 raporu

Tarih: 29 Aralık 2026. "Önce" sütunu V3'ten önceki son derleme, "Sonra" sütunu V3 kodu ve veri düzeltmeleriyle alınan test derlemesidir.
Ölçüm: `npm run kalite` (scripts/kalite-kontrol.js). Yedek: `yedek/v3-oncesi-2026-12-29` dalı.

## 1. Önce ve sonra

| Ölçü | Önce | Sonra |
|---|---|---|
| Toplam ürün (yakında çıkacaklar hariç) | 1.537 | 1.537 |
| Kontrol günü olan güncel fiyat | 709 | 709 |
| Fiyatı olan ama kontrol günü olmayan | 414 | 414 (artık "eski kayıt" etiketli) |
| Fiyatsız ürün | 414 (151 satıştan kalktı, 263 durumu bilinmiyor) | 414 |
| İndekslenebilir URL | 1.533 | 1.536 |
| Sitemap URL | 1.532 | 1.535 |
| Sitemap'te noindex ya da canonical'ı başka yere giden adres | 0 | 0 |
| Öne çıkarılan ama noindex olan karşılaştırma bağlantısı | 41 | 0 |
| Kategori sayfasının ilk HTML'indeki ürün bağlantısı | 24 | hepsi (telefon 286, saat 341, televizyon 277) |
| Yetim sayfa (indekslenebilir) | 0 | 0 |
| Yetim sayfa (noindex, hepsi marka karşılaştırması ya da filtre) | 965 | 965 |
| Kırık iç bağlantı | 0 | 0 |
| Yönlendirilen adrese giden iç bağlantı | 0 | 0 |
| İlgisiz kategori sayfasına giden 301 | 85 | 0 (410 oldu) |
| Pil süresi çelişen saat kaydı | 19 | 15 (hiçbiri sayfada çelişkili görünmüyor) |
| Yinelenen başlık / açıklama | 0 / 0 | 0 / 0 |
| Bozuk schema | 0 | 0 |

İndekslenebilir adresten eksilen yok. Eklenen üç adres: aylık fiyat raporu, tablet araştırması, kamera araştırması.

## 2. Noindex nedenleri

| Neden | Sayfa |
|---|---|
| Karşılaştırma: elle yazılmış değerlendirme yok | 9.891 |
| Rehber ("alınır mı", "fiyat performans"): ürün verisinden otomatik metin | 2.862 |
| İnceleme: editör metni ya da trafik yok | 1.325 |
| Marka karşılaştırması: elle yazılmış metin yok | 964 |
| Ürün: editör notu yok | 882 |
| Liste ve kategori sayfalarının 2. ve sonraki sayfaları | 159 |
| Marka, liste, kategori: az ürünlü filtre | 59 |
| Haber: tekrar ya da kaynağı zayıf | 18 |

Bu sayfalar bilerek kapalı. Toplu açmak AdSense'in "düşük değerli içerik" gerekçesini geri getirir. Bir sayfayı açmanın yolu ona elle değerlendirme yazmaktır.

## 3. Yapılanlar

**Veri tutarlılığı**
- Akıllı saatlerde pil süresinin tek alanı "Pil Süresi (Gün)" oldu. AOD açık ve kapalı süreler ayrı alanlarda, gün değeri AOD kapalı süreden hesaplanıyor. Kural `shared.js` içinde, derleme ve tarayıcı aynı kodu kullanıyor.
- Galaxy Watch9 44 mm: AOD kapalı 40 saat, AOD açık 30 saat, 1,7 gün. Ölçü, ağırlık ve Bluetooth sürümü de Samsung'un sayfasına göre düzeltildi. Galaxy Watch Ultra2, Apple Watch Series 10 ve Ultra 2 de resmî kaynaktan düzeltildi (`sql-haber/2026-12-29-saat-pil-duzeltme.sql`).
- Kalan 15 saatte belirsiz saat değeri sayfada gösterilmiyor, kayıtlar raporda bekliyor.
- Saat puanındaki pil payı artık 94 değil 184 üründe dolu olan gün değerinden geliyor, bu yüzden bazı saatlerin puanı değişti.
- Her yayında çalışan yeni denetimler: pil çelişkisi, olası çift kayıt, belirsiz pil alanı, görünür metinde bozuk değer, schema cevabı ile görünen metin farkı.

**Fiyat**
- Hakkımızda, kategori altbilgileri, ürün sayfaları ve llms.txt aynı politikayı anlatıyor: sıfır ürün, kontrol günü, eski kayıt uyarısı.
- Fiyat türleri ayrıldı: sıfır, ikinci el, yenilenmiş, tahmini, kontrol edilmemiş. İkinci el, yenilenmiş ve tahmini fiyat puana girmiyor.
- Kontrol günü olmayan fiyatın yanında "Eski kayıt, kontrol günü yok" yazıyor.

**İndeksleme ve yönlendirme**
- Kategori sayfaları ve Popüler Karşılaştırmalar yalnızca Google'a açık karşılaştırmaları öne çıkarıyor. Kapalı bir karşılaştırma öne çıkarsa yayın duruyor.
- Eksilen 226 model: kaldırılması istenen marka kayıtları (yedi televizyon markası, on iki saat markası). Karşılığı olmayan kaldırılmış ürünler 410 yanıtı veriyor, aynı ürünün ikinci kaydı olanlar duran sayfaya 301 gidiyor (`lib/kaldirilan-urunler.txt`).

**İç bağlantı**
- Yedi kategori sayfasında markaya göre bütün modellerin listesi var.
- Popüler karşılaştırmaların sırası Search Console tıklaması, gösterimi ve sitenin kendi görüntülenme sayacından geliyor (`lib/populer-ciftler.js`).
- Kategori sayfaları aylık rapora ve kendi araştırmasına bağlanıyor.

**Araştırma ve GEO**
- Tablet ve kamera araştırmalarıyla yedi kategorinin hepsi tamamlandı.
- Aylık rapor sistemi: ortalama, medyan, örneklem, veri tarihi, kapsam, yöntem, CSV ve arşiv. İlk rapor Aralık 2026.
- 30'dan az güncel fiyatı olan kategori ve elle yazılmış metni olmayan ay yayımlanmıyor. Aylar arası değişim en az 20 aynı ürünle hesaplanıyor, ilk karşılaştırma ocak raporunda.
- "Kaynak ve son kontrol" bölümü doğrudan ürün sayfasına bağlanıyor. Yalnızca markanın ana sayfası kayıtlıysa bağlantı verilmiyor.

**Teknik**
- Fiyat grafiği kütüphanesi yalnızca grafik ekrana yaklaşınca yükleniyor. Kategori sayfasında uzun işlem parçalara bölündü, çerez kutusu ürün listesini beklemiyor.
- robots.txt, llms.txt ve sitemap canlıda 200 dönüyor. Googlebot, Bingbot, OAI-SearchBot, PerplexityBot ve ClaudeBot kimliğiyle yapılan isteklerin hepsi 200 aldı.

## 4. Lighthouse (canlı site)

Performans / erişilebilirlik / en iyi uygulamalar / SEO

V3'ten önce:

| Sayfa | Mobil | Masaüstü |
|---|---|---|
| Ana sayfa | 89 / 94 / 96 / 100 | 100 / 94 / 96 / 100 |
| Telefon kategorisi | 57 / 99 / 96 / 100 | 91 / 99 / 96 / 100 |
| Ürün | 71 / 95 / 96 / 100 | 90 / 95 / 96 / 100 |
| Karşılaştırma | 99 / 100 / 96 / 100 | 100 / 100 / 96 / 100 |
| Araştırma | 100 / 98 / 96 / 100 | 100 / 97 / 96 / 100 |

V3'ten sonra (29 Aralık 2026, 21.30):

| Sayfa | Mobil | Masaüstü |
|---|---|---|
| Ana sayfa | 98 / 97 / 96 / 100 | 100 / 97 / 96 / 100 |
| Telefon kategorisi | 67 / 100 / 96 / 100 | 97 / 100 / 96 / 100 |
| Ürün | 85 / 95 / 96 / 100 | 99 / 95 / 96 / 100 |
| Karşılaştırma | 100 / 100 / 96 / 100 | 100 / 100 / 96 / 100 |
| Araştırma | 100 / 100 / 96 / 100 | 100 / 100 / 96 / 100 |

Tek ölçümdür, birkaç puanlık oynama normaldir. En zayıf sayfa hâlâ mobil kategori: en büyük öğe 5,1 saniyede geliyor (LCP).

Reklam sunucusu test ortamından engelli olduğu için gerçek ziyaretçide performans biraz daha düşük olabilir.

## 5. Açık kalanlar

1. **Fiyat yenileme:** fiyatsız 263 ve kontrol günü olmayan 414 ürün `rapor/v3-fiyat-denetimi.csv` dosyasında. Akakçe kontrolü için bilgisayardaki Chrome gerekiyor.
2. **Sunucu logu:** bot erişimi yalnızca kimlik taklidiyle denendi. Gerçek kontrol için Alastyr panelinden "Ham Erişim" dosyası indirilip `node scripts/bot-log-denetimi.js dosya.gz` çalıştırılmalı. Betik IP adreslerini Google ve Bing'in ters DNS kayıtlarıyla, OpenAI'ı yayımladığı listeyle doğrular.
3. **Resmî kaynak:** 1.430 üründe doğrudan teknik özellik sayfası kayıtlı değil. Uydurma bağlantı eklenmedi.
4. **Çift kayıt şüphesi:** altı saat, örneğin "Galaxy Watch9" ile "Samsung Galaxy Watch9 44mm". Birleştirmek adres sileceği için onay bekliyor.
5. **Pil kaydı:** 15 saatin resmî değeri teyit edilecek.
6. **Yetim noindex:** 964 marka karşılaştırmasına bağlantı verilmedi, çünkü arama sonucuna girmeyen sayfalar.
