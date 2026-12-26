-- 26 Aralık 2026: gösterim alıp tıklama almayan 12 sayfa için veri düzeltmesi.
-- Özellikler: mi.com, honor.com/tr, coros.com, samsung.com. Fiyatlar: Akakçe, 26 Aralık 2026.
begin;
update products set name = name || ')' where id in ('h12','h14','h16') and name in ('MacBook Air (M1','MacBook Air (M2','MacBook Air (M3');
update products set specs = specs || '{"Harita/Navigasyon":"Rota çizgisi ve dönüş uyarısı (harita görüntüsü yok)"}'::jsonb where id='p_new_045';
update products set specs = specs || '{"Çözünürlük":"2510x1156","Piksel Yoğunluğu (PPI)":"419"}'::jsonb where id='poco_f8_pro';
update products set specs = specs || '{"Su Geçirmezlik":"IP68","Çözünürlük":"2510x1156","Doğrulama Tarihi":"2026-12-26","Doğrulama Kaynağı":"https://www.mi.com/global/product/poco-f9-pro/specs/","Fiyat (₺)":"69999","Fiyat Kaynağı":"Akakçe en düşük fiyat, 26 Aralık 2026"}'::jsonb,
  blurb = replace(blurb,'Suya dayanıklılık sertifikası belirtilmemiş ve yazılım desteği','IP68 sertifikalı, 100 W kablolu ve 50 W kablosuz şarj destekliyor. Yazılım desteği') where id='poco-f9-pro-2026';
update products set specs = specs || '{"Pil (mAh)":"6400","Doğrulama Tarihi":"2026-12-26","Doğrulama Kaynağı":"https://www.honor.com/tr/phones/comparison/","Fiyat (₺)":"64767","Fiyat Kaynağı":"Akakçe en düşük fiyat, 26 Aralık 2026"}'::jsonb,
  blurb = replace(blurb,'7.000 mAh pil','6.400 mAh pil (Türkiye sürümü)') where id='z2';
update products set specs = specs || '{"Su/Ter Direnci":"IP68"}'::jsonb where id='n11';
update products set specs = specs || '{"Ürünün Ağırlığı (g)":"537","Kalınlık (mm)":"6.29","Doğrulama Tarihi":"2026-12-26","Doğrulama Kaynağı":"https://www.honor.com/tr/tablets/honor-pad-20-pro-paperlike-edition/","Fiyat (₺)":"33320","Fiyat Kaynağı":"Akakçe en düşük fiyat, 26 Aralık 2026"}'::jsonb where id='hon_pad20_pro_paper';
update products set specs = specs || jsonb_build_object('Fiyat (₺)',v.f,'Fiyat Kaynağı','Akakçe en düşük fiyat, 26 Aralık 2026')
  from (values ('hon_pad20','17499'),('t30','33504'),('poco_pad_m1','16149'),('h17','12999'),('poco-x8-pro-2026','35499'),('p_mid_03','31719'),('samsung-galaxy-a37-5g','25547')) v(id,f) where products.id=v.id;
commit;
