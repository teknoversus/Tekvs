-- 25 Aralık 2026: 2 yeni haber (LG gram Pro 2027, OPPO Reno17)
begin;
insert into news (id,title,cat,date,summary,body,related_product_id,deleted,pending_review,tldr,table_data,faq,conclusion,image_url,image_alt,image_credit,published_at,updated_at,claim_status,sources) values (
  $v$lg-gram-pro-2027-16-inc-990-gram-26-saat-pil$v$,
  $v$LG gram Pro 2027 tanıtıldı: 16 inç dizüstü 990 grama indi$v$,
  $v$Dizüstü$v$,
  '2026-12-25',
  $v$LG, 16 inçlik gram Pro'nun ağırlığını 1.199 gramdan 990 grama düşürdü. OLED ekranlı model 5 Ocak'ta Güney Kore'de satışa çıkıyor, fiyatı henüz belli değil.$v$,
  $j$["LG, 2027 model gram Pro dizüstülerini 20 Aralık'ta duyurdu. 16 inçlik sürüm 990 gram geliyor, yani önceki modelden 209 gram hafif. Seride 14 inçlik bir model de var. İkisi de 5 Ocak'ta LG'nin Güney Kore mağazasında satışa çıkacak ve 6 Ocak'ta başlayan CES 2027'de sergilenecek. Fiyat ve Kore dışındaki satış planı açıklanmadı.", "Hafiflemenin kaynağı kasada kullanılan Aerocarbon adlı malzeme. LG, bunun aynı ağırlıktaki alüminyum alaşıma göre bükülmeye dört kattan fazla direndiğini söylüyor. Anakart, fan, klavye ve hoparlör de inceltilmiş. Şirket kasanın ABD askeri dayanıklılık standardındaki yedi testi geçtiğini belirtiyor. Bunlar üreticinin kendi verileri, bağımsız bir test henüz yok.", "Bir şeyden de kısılmış: pil 77 Wh'den 71,34 Wh'ye küçülmüş. LG yine de 16 inçlik modelde 26 saate, 14 inçlikte 34 saate kadar kullanım vadediyor. Hangi parlaklıkta ve hangi işte ölçüldüğü yazmıyor, bu yüzden günlük kullanımda daha kısa bir süre beklemek doğru olur. Ekran iki modelde de 2.880 x 1.800 piksel OLED ve yansıma azaltan kaplaması var. İşlemci ailesi Intel Core Ultra Series 3, ama hangi modellerin geleceği söylenmedi.", "Yapay zekâ tarafında gram Chat internet bağlantısı olmadan çalışıyor, bilgisayardaki belgeleri sesli komutla arayabiliyor. AI gram Note ise toplantı konuşmalarını yazıya döküp özetliyor. Türkçe desteği hakkında bilgi yok. 16 inç ekranı her gün çantada taşıyanlar için ilgi çekici bir model. Yine de RAM, depolama, bağlantı noktaları ve fiyat açıklanmadan bir satın alma kararı vermek erken."]$j$::jsonb,
  null,
  false,
  false,
  $v$["LG'nin 16 inçlik gram Pro 2027 modeli 990 gram, önceki nesil 1.199 gramdı.", "Pil 71,34 Wh, LG 26 saate kadar kullanım vadediyor ama test koşulunu açıklamıyor.", "Güney Kore'de satış 5 Ocak'ta başlıyor, fiyat ve Türkiye planı yok."]$v$,
  $j$[{"k": "Model", "v": "LG gram Pro AI 2027 (16Z99V)"}, {"k": "Ağırlık", "v": "990 g (önceki nesil 1.199 g)"}, {"k": "Ekran", "v": "16 inç OLED, 2.880 x 1.800"}, {"k": "Pil", "v": "71,34 Wh, 26 saate kadar (LG verisi)"}, {"k": "İşlemci", "v": "Intel Core Ultra Series 3"}, {"k": "Satış", "v": "5 Ocak 2027, Güney Kore"}, {"k": "Fiyat", "v": "Açıklanmadı"}]$j$::jsonb,
  $j$[{"q": "LG gram Pro 2027 Türkiye'ye gelecek mi?", "a": "LG'nin duyurusu yalnızca Güney Kore satışını kapsıyor. Türkiye için tarih ya da fiyat verilmedi."}, {"q": "26 saatlik pil ömrü gerçekçi mi?", "a": "Bu LG'nin en yüksek değeri ve ölçüm koşulu paylaşılmadı. Parlak ekranda ve yoğun işte sürenin kısalması beklenir. Bağımsız testleri görmek gerekiyor."}, {"q": "14 inçlik model kaç gram?", "a": "LG duyuruda yalnızca 16 inçlik modelin ağırlığını verdi. 14 inçlik için 34 saate kadar pil süresi yazıyor."}]$j$::jsonb,
  $v$16 inç ekranı 1 kilonun altına indirmek taşınabilirlik açısından ciddi bir adım. Değip değmediğini fiyat ve bağımsız pil testleri gösterecek.$v$,
  $v$https://static-store.lge.co.kr/editor/015/2612210041015.jpg$v$,
  $v$LG gram Pro 2027 dizüstü bilgisayarın önden ve arkadan görünümü, arka planı yapay zekâ ile oluşturulmuş$v$,
  $v$LG (arka plan yapay zekâ ile oluşturulmuş)$v$,
  now(),
  now(),
  $v$resmi$v$,
  $j$[{"url": "https://www.lge.co.kr/story/newsroom/236268", "title": "LG Kore, 2027 gram Pro duyurusu"}, {"url": "https://www.notebookcheck.net/Korean-brand-announces-ultra-lightweight-16-inch-OLED-laptop-with-up-to-26-hours-of-battery-life.1484578.0.html", "title": "Notebookcheck, gram Pro 2027 ve önceki nesille farkları"}, {"url": "https://www.ajupress.com/view/20261220103059716", "title": "AJP, 16 inçlik gram Pro 1 kilogramın altına indi"}]$j$::jsonb
) on conflict (id) do nothing;
insert into news (id,title,cat,date,summary,body,related_product_id,deleted,pending_review,tldr,table_data,faq,conclusion,image_url,image_alt,image_credit,published_at,updated_at,claim_status,sources) values (
  $v$oppo-reno17-cin-disinda-satista-8000-mah-reno17-f$v$,
  $v$OPPO Reno17 Çin dışında satışta: 8.000 mAh pil, aynı işlemci$v$,
  $v$Telefon$v$,
  '2026-12-25',
  $v$OPPO Reno17 ve Reno17 F, 23 Aralık'ta Endonezya'da satışa çıktı. Reno17'nin pili 8.000 mAh'ye yükseldi, işlemcisi ise Reno16 ile aynı kaldı. Türkiye için duyuru yok.$v$,
  $j$["OPPO, Reno17 serisini 23 Aralık'ta Endonezya'da satışa sundu. Kasım'da Çin'de tanıtılan telefon böylece ilk kez başka bir ülkede raflara çıktı. Reno17'nin pili 6.700 mAh'den 8.000 mAh'ye büyüdü. İşlemci ise Reno16'daki Snapdragon 7 Gen 4 olarak kaldı. Yani bu nesilde kazanç hızda değil, şarj aralığında.", "Büyük pile rağmen telefon iri değil: kahverengi sürüm 8,28 mm kalınlığında ve yaklaşık 206 gram. Ekran 6,56 inç AMOLED, 120 Hz ve 2.624 x 1.208 piksel. Arkada ana, ultra geniş ve 3,5x optik yakınlaştırmalı telefoto olmak üzere üç adet 50 MP kamera var. Ön kamera da 50 MP. Şarj gücü 80 W, toz ve su dayanıklılığı IP69K seviyesine kadar çıkıyor.", "Aynı gün gelen Reno17 F daha ucuz seçenek. Onda Dimensity 7360 MAX işlemci ve 7.000 mAh pil bulunuyor, ultra geniş kamera 8 MP'ye düşüyor ve kasa alüminyum değil. Ana kamera, telefoto ve ön kamera çözünürlüğü ise büyük kardeşiyle aynı. Yakınlaştırmayı seven ama bütçesi sınırlı biri için F modeli kâğıt üzerinde daha mantıklı duruyor.", "Endonezya'da Reno17'nin 8/256 GB sürümü normalde 13.999.000 rupi, yaklaşık 760 dolar. 3 Ocak'a kadar 1 milyon rupi indirim var. Hindistan için de ön kayıt açıldı. OPPO Türkiye'den bir duyuru görmedik, bu fiyatı TL'ye çevirip beklenti kurmak da yanıltıcı olur çünkü vergiler çok farklı. Reno16 kullanan birinin geçmesi için tek güçlü sebep pil."]$j$::jsonb,
  $v$oppo-reno16-pro-5g$v$,
  false,
  false,
  $v$["OPPO Reno17 ve Reno17 F, 23 Aralık'ta Endonezya'da satışa çıktı.", "Reno17'nin pili 8.000 mAh oldu, Snapdragon 7 Gen 4 işlemci Reno16 ile aynı.", "Hindistan'da ön kayıt açık, Türkiye için tarih ve fiyat açıklanmadı."]$v$,
  $j$[{"k": "Pil", "v": "8.000 mAh (Reno17 F: 7.000 mAh)"}, {"k": "İşlemci", "v": "Snapdragon 7 Gen 4 (F: Dimensity 7360 MAX)"}, {"k": "Ekran", "v": "6,56 inç AMOLED, 120 Hz"}, {"k": "Telefoto", "v": "50 MP, 3,5x optik (iki modelde de)"}, {"k": "Ağırlık", "v": "206 g kahverengi, 208 g mavi"}, {"k": "Endonezya fiyatı", "v": "13.999.000 rupi (8/256 GB)"}, {"k": "Türkiye", "v": "Açıklanmadı"}]$j$::jsonb,
  $j$[{"q": "OPPO Reno17 Türkiye'ye ne zaman gelecek?", "a": "OPPO Türkiye için bir tarih vermedi. Şu an satışta olduğu ülkeler Çin ve Endonezya, Hindistan'da ön kayıt alınıyor."}, {"q": "Reno17 ile Reno16 arasındaki fark ne?", "a": "En büyük fark pil: 6.700 mAh'den 8.000 mAh'ye çıktı. İkisi de Snapdragon 7 Gen 4 kullanıyor, bu yüzden hız tarafında büyük bir sıçrama beklemeyin."}, {"q": "Reno17 F'de telefoto kamera var mı?", "a": "Evet, 50 MP ve 3,5x optik yakınlaştırmalı. Eksildiği yer ultra geniş kamera, orada 8 MP sensör var."}]$j$::jsonb,
  $v$Reno17, pili büyüten ama gerisini büyük ölçüde koruyan bir güncelleme. Türkiye fiyatı belli olmadan Reno16'dan geçmek için acele etmeye gerek yok.$v$,
  $v$https://www.oppo.com/content/dam/oppo_com/common/mkt/v2-2/reno17-series-en/specs/reno17/brown-blue.png$v$,
  $v$OPPO Reno17 5G kahverengi ve mavi renkler, arka ve ön yüz$v$,
  $v$OPPO$v$,
  now(),
  now(),
  $v$resmi$v$,
  $j$[{"url": "https://www.oppo.com/id/smartphones/series-reno/reno17/specs/", "title": "OPPO Endonezya, Reno17 5G teknik özellikleri"}, {"url": "https://www.notebookcheck.net/Oppo-brings-8-000mAh-phone-to-global-market-with-Snapdragon-7-Gen-4.1487584.0.html", "title": "Notebookcheck, Reno17'nin küresel çıkışı"}, {"url": "https://jabar.antaranews.com/berita/726719/oppo-reno17-series-resmi-di-indonesia-harga-mulai-rp89-juta", "title": "ANTARA, Reno17 serisi Endonezya fiyatları"}, {"url": "https://arabhardware.net/en/news/oppo-reno17-f-indonesia-launch", "title": "ArabHardware, Reno17 ve Reno17 F karşılaştırması"}]$j$::jsonb
) on conflict (id) do nothing;
commit;
