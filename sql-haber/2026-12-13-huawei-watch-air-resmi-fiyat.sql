-- 13 Aralık 2026: 1 Aralık tarihli Huawei Watch Air haberi güncelleniyor.
-- Türkiye fiyatı İstanbul lansmanında açıklandı (EasyCross 22.999 TL, Milano 25.999 TL; satış 16 Aralık).
-- Kaynaklar, 12 Aralık'ta doğrulanan Huawei haberiyle aynıdır.
update news set
  summary = $q$Huawei'nin bugüne kadarki en ince akıllı saati Watch Air, Türkiye'de 16 Aralık'ta satışa çıkıyor. Fiyatı İstanbul lansmanında açıklandı: EasyCross kordonlu sürüm 22.999 TL, Milano kordonlu sürüm 25.999 TL.$q$,
  tldr = $q$Huawei Watch Air 16 Aralık'ta Türkiye'de satışa çıkıyor. Fiyat 22.999 TL (EasyCross) ve 25.999 TL (Milano) olarak açıklandı. 6,9 mm kalınlık ve 27 gram ağırlıkla markanın en ince saati; karşılığında pil ömrü beş güne iniyor.$q$,
  conclusion = replace(replace(conclusion, 'asıl kararı Türkiye fiyatı verecek', 'asıl soru 22.999 TL''den başlayan fiyatın bu inceliğe değip değmeyeceği'), 'Fiyat açıklandığında Apple Watch', 'Apple Watch'),
  body = jsonb_set(
           jsonb_set(body, '{0}', to_jsonb(replace(body->>0, 'Fiyat ise henüz paylaşılmadı.', 'Fiyat İstanbul lansmanında açıklandı: EasyCross kordonlu sürüm 22.999 TL, Milano kordonlu sürüm 25.999 TL.'))),
           '{4}', to_jsonb(replace(body->>4, 'Fiyat açıklandığında haberi güncelleyeceğiz.', 'Yuan fiyatları yalnızca Çin içindir; Türkiye fiyatları İstanbul lansmanında açıklandı.'))),
  table_data = (select jsonb_agg(case when e->>'k' = 'Türkiye fiyatı'
                      then jsonb_build_object('k', 'Türkiye fiyatı', 'v', '22.999 TL (EasyCross), 25.999 TL (Milano)')
                      else e end order by ord)
                from jsonb_array_elements(table_data) with ordinality as t(e, ord)),
  faq = (select jsonb_agg(case when e->>'q' like '%Türkiye fiyatı ne kadar%'
                    then jsonb_build_object('q', e->>'q', 'a', $a$Huawei Türkiye, İstanbul lansmanında fiyatı açıkladı: EasyCross kordonlu sürüm 22.999 TL, Milano kordonlu sürüm 25.999 TL. Çin'de kordona göre 2.499 ile 2.999 yuan arasında satılıyor.$a$)
                    else e end order by ord)
         from jsonb_array_elements(faq) with ordinality as t(e, ord)),
  sources = $j$[{"title": "AA: Huawei Küresel İnovatif Ürün Lansmanı'na ilişkin yeni detaylar", "url": "https://www.aa.com.tr/tr/isdunyasi/teknoloji/huawei-kuresel-inovatif-urun-lansmanina-iliskin-yeni-detaylar-paylasti/705998"}, {"title": "Teknoblog: Huawei İstanbul'da sekiz ürün tanıttı, Watch Air ve Mesh X2 Pro'nun Türkiye fiyatları belli oldu", "url": "https://www.teknoblog.com/huawei-istanbul-lansmani-sekiz-urun-turkiye-fiyatlari/"}, {"title": "ShiftDelete: Huawei Pura X Max Goes Global in Istanbul, Watch Air Priced in Turkey", "url": "https://shiftdelete.net/en/huawei-pura-x-max-global-launch-istanbul-turkey-prices"}]$j$::jsonb
where id = 'huawei-watch-air-turkiye-16-aralik-6-9-mm-titanyum'
  and body->>0 like '%Fiyat ise henüz paylaşılmadı.%';
