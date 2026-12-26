-- 26 Aralık 2026: 2 yeni haber (Samsung Display QD-OLED, Hollanda Meta gözlük kararı)
begin;
insert into news (id,title,cat,date,summary,body,related_product_id,deleted,pending_review,tldr,table_data,faq,conclusion,image_url,image_alt,image_credit,published_at,updated_at,claim_status,sources) values (
  $v$samsung-display-5200-nit-qd-oled-83-inc-televizyon-paneli$v$,
  $v$Samsung Display 5.200 nitlik QD-OLED'i duyurdu: İlk kez 83 inç de var$v$,
  $v$Televizyon$v$,
  '2026-12-26',
  $v$Yeni QD-OLED panel 4.500 nitten 5.200 nite çıkıyor ve ilk kez 83 inç boyutta üretilecek. Bu panelli televizyonlar 2027'nin ilk yarısında bekleniyor.$v$,
  $j$["Samsung Display, televizyonlar için hazırladığı yeni QD-OLED paneli 23 Aralık'ta duyurdu. Tepe parlaklığı 5.200 nit, 2026 panelinde bu değer 4.500 nitti. Şirket ilk kez 83 inçlik bir QD-OLED de üretecek. Seri üretim Ocak'ta başlıyor, bu panelleri kullanan televizyonların 2027'nin ilk yarısında satışa çıkması bekleniyor.", "Artışın arkasında Nano Gap adı verilen bir üretim değişikliği var. QD-OLED'de mavi OLED ışığı kuantum nokta katmanından geçerek kırmızı ve yeşile dönüşüyor. Samsung Display bu iki katmanın arasındaki boşluğu daraltmış, böylece yolda kaybolan ışık azalmış. Şirkete göre verim en fazla yüzde 20 artıyor. Televizyonda bu, güneş yansıması ya da patlama gibi küçük ve parlak ayrıntıların daha canlı görünmesi demek.", "Yine de 5.200 sayısını tek başına bir ölçü gibi okumayın. Samsung Display bu parlaklığın ekranın ne kadarında elde edildiğini yazmıyor. OLED'lerde tepe değer genellikle çok küçük bir alanda ölçülüyor. Gündüz aydınlık salonda işinize yarayan ise bütün ekranın parlaklığı ve o rakam açıklanmadı. Güç tüketimi ve panel ömrü hakkında da bilgi yok.", "Boyut tarafındaki yenilik belki daha somut. QD-OLED televizyonlar bugüne kadar 55, 65 ve 77 inçte kalıyordu, 83 inç isteyen başka bir panel türüne gitmek zorundaydı. Hangi markaların hangi modellerde bu paneli kullanacağı söylenmedi. Ayrıntılar büyük ihtimalle 6 Ocak'ta başlayan CES 2027'de netleşecek. Televizyonunuz bozulmadıysa ve üst sınıf bir OLED düşünüyorsanız, iki hafta beklemenin zararı yok."]$j$::jsonb,
  null,
  false,
  false,
  $v$["Yeni QD-OLED panelin tepe parlaklığı 5.200 nit, önceki nesil 4.500 nitti.", "İlk 83 inç QD-OLED geliyor, seri üretim Ocak 2027'de başlıyor.", "Televizyon markaları, fiyat ve tam ekran parlaklığı açıklanmadı."]$v$,
  $j$[{"k": "Tepe parlaklık", "v": "5.200 nit (2026 paneli 4.500 nit)"}, {"k": "Artış", "v": "Yaklaşık yüzde 16"}, {"k": "Boyutlar", "v": "55, 65, 77 ve ilk kez 83 inç"}, {"k": "Yeni yapı", "v": "Nano Gap, yüzde 20'ye kadar daha verimli (üretici verisi)"}, {"k": "Seri üretim", "v": "Ocak 2027"}, {"k": "Televizyonlarda", "v": "2027'nin ilk yarısı"}, {"k": "Fiyat", "v": "Açıklanmadı"}]$j$::jsonb,
  $j$[{"q": "QD-OLED ile normal OLED arasındaki fark ne?", "a": "Klasik beyaz OLED'de renk filtreyle elde edilir. QD-OLED'de mavi ışık kuantum noktalarla renge dönüşür. Bu yüzden QD-OLED parlak sahnelerde rengi daha doygun gösterebilir."}, {"q": "Bu panel Türkiye'de ne zaman satılacak?", "a": "Panel tek başına satılmıyor, televizyonların içinde gelecek. Samsung Display bu televizyonlar için 2027'nin ilk yarısını işaret ediyor. Türkiye için tarih ya da fiyat yok."}, {"q": "Şu an OLED televizyon almak mantıksız mı?", "a": "Hayır. 2026 modelleri de çok parlak ve yeni nesil çıkınca fiyatları gevşeyebilir. Acelesi olmayanların CES duyurularını görmesi yeterli."}]$j$::jsonb,
  $v$QD-OLED daha parlak ve daha büyük oluyor. Asıl karşılaştırmayı, televizyonlar bağımsız testlere girip tam ekran parlaklığı ölçüldüğünde yapabileceğiz.$v$,
  $v$https://global.samsungdisplay.com/upload/editor/20260211/v9_XMMkRGr_20260211210538.jpg$v$,
  $v$Samsung Display'in Penta Tandem yapılı QD-OLED monitör panelleri, Şubat 2026 tanıtım görseli$v$,
  $v$Samsung Display (Şubat 2026, monitör panelleri)$v$,
  now(),
  now(),
  $v$resmi$v$,
  $j$[{"url": "https://global.samsungdisplay.com/31507", "title": "Samsung Display, 5.200 nit QD-OLED duyurusu"}, {"url": "https://tftcentral.co.uk/news/samsung-display-announce-5200-nits-qd-oled-tv-panels-for-ces-2027", "title": "TFTCentral, yeni QD-OLED televizyon panelleri"}, {"url": "https://www.koreatimes.co.kr/business/companies/20261223/samsung-display-to-unveil-5200-nit-qd-oled-panel-at-ces-2027", "title": "The Korea Times, CES 2027 öncesi QD-OLED"}]$j$::jsonb
) on conflict (id) do nothing;
insert into news (id,title,cat,date,summary,body,related_product_id,deleted,pending_review,tldr,table_data,faq,conclusion,image_url,image_alt,image_credit,published_at,updated_at,claim_status,sources) values (
  $v$hollanda-meta-yapay-zeka-gozlugu-satis-yasagi$v$,
  $v$Hollanda'da mahkeme Meta'nın yapay zekâ gözlüğünün satışını yasakladı$v$,
  $v$Teknoloji$v$,
  '2026-12-26',
  $v$Amsterdam mahkemesi Meta'nın kameralı gözlüklerinin Hollanda'da satışını durdurdu ve kayıtların yapay zekâ eğitiminde kullanılmasını yasakladı. Meta kararı temyize götürüyor.$v$,
  $j$["Amsterdam Bölge Mahkemesi, 24 Aralık'ta Meta'nın kameralı yapay zekâ gözlüklerinin Hollanda'da satışını hemen durdurdu. Yasak Ray-Ban ve Oakley ortaklığıyla çıkan modelleri de kapsıyor. Mahkeme ayrıca Meta'nın Hollanda'da yaşayan kişilerin kayıtlarını yapay zekâ modellerini eğitmek için kullanmasını yasakladı. Karar geçici, asıl dava ayrıca açılabilir.", "Hâkimin gerekçesi gözlüğün neye benzediğiyle ilgili. Sıradan bir gözlükten ayırt edilmiyor ve kayıt sırasında yanan ışık zayıf kalıyor. Mahkemeye göre bu durumda insanlar karşılarındaki her gözlüğün kamera olabileceğini düşünmek zorunda kalıyor. Gizlice çekim yapan kullanıcı da sorumlu, ama yeterli önlem almadan bu ürünü satan Meta'nın payı ayrıca var.", "İkinci sorun veriler. Gözlükle çekilip Instagram ya da Facebook'a yüklenen veya Meta AI'a sorulan görüntülerde başka insanlar da var. Mahkeme, Meta'nın bu kişilerin verisini hangi hukuki dayanakla işlediğini açıklayamadığını belirtti. Yasağa uyulmazsa 18 Ocak'tan itibaren günlük 100 bin euro ceza işleyecek, üst sınır 10 milyon euro. Davayı iki dijital haklar vakfı ile Hollanda tüketici birliği açmıştı.", "Meta temyize gideceğini söyledi. Şirkete göre karar, ürünün ve gizlilik korumalarının nasıl çalıştığını yanlış değerlendiriyor. Gözlüklerin telefonlardan daha sıkı önlemler içerdiğini savunuyor. Konu Hollanda'yla sınırlı değil: Norveç hükümeti Ekim'de okul, hastane ve soyunma odası gibi yerlerde akıllı gözlüğü geçici olarak yasaklamayı önermişti. AP'ye göre Meta geçen yıl yedi milyondan fazla gözlük sattı. Meta'nın ürün sayfasındaki satış ülkeleri arasında Türkiye yok, yani karar buradaki rafları etkilemiyor. Yurt dışından getirip kullananlar için hatırlatma: Türkiye'de de bir kişiyi haberi olmadan kaydetmek suç oluşturabilir."]$j$::jsonb,
  null,
  false,
  false,
  $v$["Hollanda'da Meta'nın kameralı gözlükleri, Ray-Ban ve Oakley sürümleri dahil, satılamayacak.", "Hollanda'da yaşayanların kayıtları yapay zekâ eğitiminde kullanılamayacak.", "Uymazsa Meta 18 Ocak'tan itibaren günde 100 bin euro ödeyecek, şirket temyize gidiyor."]$v$,
  $j$[{"k": "Karar tarihi", "v": "24 Aralık 2026"}, {"k": "Mahkeme", "v": "Amsterdam Bölge Mahkemesi, geçici karar"}, {"k": "Kapsam", "v": "Meta, Ray-Ban Meta ve Oakley Meta gözlükler"}, {"k": "Yapay zekâ yasağı", "v": "Hollanda'da yaşayanların kayıtlarıyla eğitim yapılamaz"}, {"k": "Ceza", "v": "Günlük 100.000 euro, en fazla 10 milyon euro"}, {"k": "Cezanın başlangıcı", "v": "18 Ocak 2027"}, {"k": "Meta'nın yanıtı", "v": "Temyize gidecek"}]$j$::jsonb,
  $j$[{"q": "Gözlüğü olanlar kullanmaya devam edebilir mi?", "a": "Mahkemenin açıklaması satışı ve Meta'nın veri işlemesini konu alıyor. Daha önce satın alınmış gözlükler için bir kullanım yasağı yazmıyor."}, {"q": "Karar bütün Avrupa'da geçerli mi?", "a": "Hayır, yalnızca Hollanda'yı kapsıyor. Yine de gerekçe Avrupa'nın ortak veri koruma kurallarına dayandığı için diğer ülkelerdeki davalarda örnek gösterilebilir."}, {"q": "Ray-Ban Meta Türkiye'de satılıyor mu?", "a": "Meta'nın ürün sayfasında listelenen ülkeler arasında Türkiye yok. Yurt dışından alanlar garanti ve uygulama desteğini önceden kontrol etmeli."}]$j$::jsonb,
  $v$Tartışma gözlüğün ne kadar akıllı olduğundan çok, karşıdaki insanın kayda alındığını anlayıp anlamadığı üzerine. Temyizden çıkacak karar kameralı gözlük hazırlayan bütün markaları ilgilendiriyor.$v$,
  $v$https://about.fb.com/wp-content/uploads/2026/03/Introducing-Our-First-AI-Glasses-Built-For-Prescriptions_Social-Share.jpg$v$,
  $v$Meta'nın kameralı yapay zekâ gözlüğü, siyah çerçeveli numaralı model$v$,
  $v$Meta$v$,
  now(),
  now(),
  $v$resmi$v$,
  $j$[{"url": "https://www.rechtspraak.nl/organisatie-en-contact/organisatie/rechtbanken/rechtbank-amsterdam/nieuws/2026/12/verkoop-meta-bril-in-nederland-verboden", "title": "Amsterdam Bölge Mahkemesi, karar açıklaması"}, {"url": "https://www.aljazeera.com/news/2026/12/24/dutch-court-orders-meta-to-halt-sales-of-smart-glasses-over-privacy-fears", "title": "Al Jazeera, Meta'nın yanıtı ve kararın gerekçesi"}, {"url": "https://www.abc.net.au/news/2026-12-24/dutch-court-bans-sale-of-meta-glasses/107536098", "title": "ABC News, Hollanda'daki satış yasağı"}]$j$::jsonb
) on conflict (id) do nothing;
commit;
