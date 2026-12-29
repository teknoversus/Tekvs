-- 29 Aralık 2026: akıllı saat pil süreleri (SEO+GEO V3, madde 1). AOD açık ve kapalı süreler ayrı alanda.
-- Kaynaklar: samsung.com Galaxy Watch9 44 mm ve Galaxy Watch Ultra2 teknik özellikleri, support.apple.com/121202 (Series 10), support.apple.com/111832 (Ultra 2)
begin;
update products set specs = (specs - 'Pil (saat)') || '{"Pil Süresi, AOD Kapalı (saat)":"40","Pil Süresi, AOD Açık (saat)":"30","Pil Süresi (Gün)":"1.7","Pil (mAh)":"445","Uzunluk (mm)":"46","Genişlik (mm)":"43.7","Kalınlık (mm)":"8.6","Ürünün Ağırlığı (g)":"34","Bağlantı Teknolojisi":"Bluetooth 6.0, Wi-Fi, NFC","Doğrulama Tarihi":"2026-12-29"}'::jsonb, updated_at = now() where id = 'p_new_011';
update products set specs = specs || '{"Pil Süresi, AOD Kapalı (saat)":"40","Pil Süresi, AOD Açık (saat)":"30","Pil (mAh)":"445"}'::jsonb, updated_at = now() where id = 'p_recent_2026_003';
update products set specs = (specs - 'Pil (saat)') || '{"Pil Süresi, AOD Kapalı (saat)":"80","Pil Süresi, AOD Açık (saat)":"60","Pil Süresi (Gün)":"3.3","Pil (mAh)":"800","Uzunluk (mm)":"47.4","Genişlik (mm)":"47.1","Kalınlık (mm)":"10.7","Doğrulama Tarihi":"2026-12-29"}'::jsonb, updated_at = now() where id = 'p_new_012';
-- Apple normal kullanım ve düşük güç modunu ayrı veriyor; gün değeri normal kullanımdan
update products set specs = (specs - 'Pil (saat)') || '{"Pil Süresi (Gün)":"0.75","Pil Süresi, Düşük Güç Modu (saat)":"36","Doğrulama Tarihi":"2026-12-29"}'::jsonb, updated_at = now() where id = 'p_new_032';
update products set specs = (specs - 'Pil (saat)') || '{"Pil Süresi (Gün)":"1.5","Pil Süresi, Düşük Güç Modu (saat)":"72","Doğrulama Tarihi":"2026-12-29"}'::jsonb, updated_at = now() where id = 'p_new_033';
commit;
