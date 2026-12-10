-- Xiaomi 18 Pro / Pro Max Türkiye fiyatları (10 Aralık 2026) sonrası haber ve ürün özeti güncellemesi.
-- NOT: Bu güncelleme tarayıcıda canlı veriden üretilip çalıştırıldı; bu dosya yalnızca DEĞİŞEN alanların kaydıdır
-- (body için jsonb_set ile ilgili paragraf, table_data ve faq için ilgili satır). Fiyat kaynağı: Xiaomi Türkiye lansman duyurusu.

-- 1) Ürün özetleri (blurb): "TL fiyatı o gün açıklanacak" cümlesi yerine fiyat
update products set blurb = replace(blurb, $q$Türkiye'de ön satış 10 Aralık'ta başlıyor; TL fiyatı o gün açıklanacak.$q$, $q$Türkiye'de ön satış 10 Aralık'ta başladı; 12 GB + 256 GB sürümün fiyatı 119.999 TL.$q$) where id = 'xiaomi-18-pro';
update products set blurb = replace(blurb, $q$Türkiye'de ön satış 10 Aralık'ta başlıyor; TL fiyatı o gün açıklanacak.$q$, $q$Türkiye'de ön satış 10 Aralık'ta başladı; 12 GB + 256 GB sürümün fiyatı 139.999 TL.$q$) where id = 'xiaomi-18-pro-max';

-- 2) Haber: xiaomi-18-pro-serisi-turkiye-on-satis-10-aralik-kampanyalar (5 Aralık)
update news set
  summary = $q$Xiaomi Türkiye, 18 Pro serisinin ön satışını 10 Aralık saat 10:00'da açtı. Xiaomi 18 Pro 119.999 TL, 18 Pro Max 139.999 TL (12 GB + 256 GB); ön satışa özel indirim kuponu, 2.000 Mi Puanı ve iki yıllık değişim hakları var.$q$,
  tldr = $q$Xiaomi 18 Pro ve 18 Pro Max'in Türkiye ön satışı 10 Aralık 10:00'da başladı. Fiyatlar 12 GB + 256 GB için 119.999 TL ve 139.999 TL; Avrupa'da 1.400 ve 1.600 euro. Ön satışta indirim kuponu, 2.000 Mi Puanı ve iki yıllık ekran/arka kapak değişim hakkı var.$q$,
  conclusion = $q$Fiyatlar 119.999 TL'den başlıyor. 512 GB modelin ön satışta 256 GB fiyatına verilmesi ve iki yıllık ekran ile arka kapak değişim hakkı, arka yüzünde ekran olan bir telefon için ön satışı cazip kılıyor.$q$,
  body = jsonb_set(body, '{1}', to_jsonb($q$Türkiye fiyatları 10 Aralık'ta açıklandı. Xiaomi 18 Pro'nun 12 GB + 256 GB sürümü 119.999 TL, Xiaomi 18 Pro Max'in aynı bellek sürümü 139.999 TL. 512 GB sürümlerin liste fiyatı 134.999 TL ve 149.999 TL; ön satışta ise 256 GB fiyatına sunuluyorlar. Avrupa'daki resmî fiyatlar 18 Pro için 1.400 euro, 18 Pro Max için 1.600 euro. TL fiyatlarını bu rakamlarla doğrudan kıyaslarken vergi ve kur farkını hesaba katmak gerekiyor.$q$::text))
where id = 'xiaomi-18-pro-serisi-turkiye-on-satis-10-aralik-kampanyalar';
-- table_data "Türkiye fiyatı" satırı  -> "18 Pro: 119.999 TL, 18 Pro Max: 139.999 TL (12 GB + 256 GB)"
-- faq "Türkiye fiyatı ne kadar" cevabı -> "119.999 TL (12 GB + 256 GB). 512 GB sürümün liste fiyatı 134.999 TL; ön satışta 256 GB fiyatına sunuluyor. Avrupa'daki fiyatı 1.400 euro."

-- 3) Haber: xiaomi-18-pro-pro-max-turkiye-on-satis-10-aralik-ozellikler (8 Aralık)
update news set
  summary = $q$Xiaomi 18 Pro serisi Türkiye'de 10 Aralık'ta ön satışa çıktı. 12 GB + 256 GB sürümler Xiaomi 18 Pro için 119.999 TL, 18 Pro Max için 139.999 TL. Ön satışa özel yüzde 10'a varan indirim kuponu ve 2.000 Mi Puanı da var.$q$,
  tldr = $q$Xiaomi 18 Pro ve 18 Pro Max Türkiye'de ön satışta: 12 GB + 256 GB fiyatları 119.999 TL ve 139.999 TL. 512 GB sürümler ön satışta aynı fiyata sunuluyor (liste fiyatı 134.999 ve 149.999 TL). Arka ekran ve çift 200 MP kamera serinin öne çıkan yanları.$q$,
  conclusion = $q$Xiaomi 18 Pro serisi, arka ekran ve çift 200 MP kamerasıyla bu yılın en farklı amiral gemilerinden biri. Türkiye'de fiyatlar 119.999 TL ve 139.999 TL'den başlıyor; ön satışta 512 GB modelin 256 GB fiyatına verilmesi kampanyanın en dikkat çekici kısmı.$q$,
  body = jsonb_set(body, '{5}', to_jsonb($q$Fiyatlar Xiaomi Türkiye tarafından açıklandı. Xiaomi 18 Pro'nun 12 GB + 256 GB sürümü 119.999 TL, 512 GB sürümün liste fiyatı 134.999 TL. Xiaomi 18 Pro Max'te 256 GB sürüm 139.999 TL, 512 GB sürüm 149.999 TL. Ön satış döneminde 512 GB modeller 256 GB fiyatına satılıyor; Xiaomi Türkiye'nin sitesinden alışveriş yapanlar için bu kampanya 17 Ocak'a kadar sürüyor. Avrupa'daki fiyatlar (18 Pro için 1.400, Pro Max için 1.600 euro) vergi ve kur farkları nedeniyle doğrudan karşılaştırılamaz.$q$::text))
where id = 'xiaomi-18-pro-pro-max-turkiye-on-satis-10-aralik-ozellikler';
-- table_data "Türkiye fiyatı" satırı -> "18 Pro: 119.999 TL, 18 Pro Max: 139.999 TL (12 GB + 256 GB)"
-- faq "Türkiye fiyatı ne kadar" cevabı -> "119.999 TL. Bu fiyat 12 GB RAM + 256 GB sürüm için geçerli; 512 GB sürümün liste fiyatı 134.999 TL, ancak ön satışta 256 GB fiyatına sunuluyor."

-- 4) Haber: xiaomi-18-pro-ve-18-pro-max-global-pazarda-arka-ekran-200-mp-kameralar-ve-avrupa-fiyatlari (Kasım), body[7] içinde iki cümle:
--   "Türkiye için henüz resmî bir tarih ya da fiyat yok."   -> "Haber yayımlandığında Türkiye için resmî bir tarih ya da fiyat yoktu."
--   "Türkiye fiyatı açıklandığında bu haberi güncelleyeceğiz." -> "Güncelleme: Xiaomi 18 Pro 119.999 TL, 18 Pro Max 139.999 TL'den başlayan fiyatlarla 10 Aralık'ta Türkiye'de ön satışa çıktı."
