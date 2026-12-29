-- 29 Aralık 2026: 15 saatin pil süresi resmî sayfalardan doğrulandı (tipik kullanım; Redmi Watch 6 ve Band 10 en uzun kullanım). 'Pil (saat)' alanında mAh, GPS ve en uzun kullanım değerleri karışmıştı.
-- Watch S5 46mm, AirPods 4 ve FreeClip 2 fiyatı Akakçe'den yenilendi.
begin;
update products set specs = (specs - 'Pil (saat)') || '{"Pil Süresi (Gün)": "7", "Doğrulama Tarihi": "2026-12-29"}'::jsonb, updated_at = now() where id = 'p_huawei_2026_huawei_watch_gt_runner_2';
update products set specs = (specs - 'Pil (saat)') || '{"Pil Süresi (Gün)": "7", "Pil Süresi, AOD Açık (saat)": "96", "Doğrulama Tarihi": "2026-12-29"}'::jsonb, updated_at = now() where id = 'p_new_014';
update products set specs = (specs - 'Pil (saat)') || '{"Pil Süresi (Gün)": "4.5", "Pil Süresi, AOD Açık (saat)": "72", "Doğrulama Tarihi": "2026-12-29"}'::jsonb, updated_at = now() where id = 'p_new_016';
update products set specs = (specs - 'Pil (saat)') || '{"Pil Süresi (Gün)": "9", "Pil Süresi, AOD Açık (saat)": "120", "Doğrulama Tarihi": "2026-12-29"}'::jsonb, updated_at = now() where id = 'x32';
update products set specs = (specs - 'Pil (saat)') || '{"Pil Süresi (Gün)": "24", "Pil (mAh)": "550", "Doğrulama Tarihi": "2026-12-29"}'::jsonb, updated_at = now() where id = 'p_new_027';
update products set specs = (specs - 'Pil (saat)') || '{"Pil Süresi (Gün)": "21", "Pil (mAh)": "233", "Doğrulama Tarihi": "2026-12-29"}'::jsonb, updated_at = now() where id = 'p_new_026';
update products set specs = (specs - 'Pil (saat)') || '{"Pil Süresi (Gün)": "12", "Pil Süresi, AOD Açık (saat)": "96", "Pil (mAh)": "365", "Doğrulama Tarihi": "2026-12-29"}'::jsonb, updated_at = now() where id = 'p_new_076';
update products set specs = (specs - 'Pil (saat)') || '{"Pil Süresi (Gün)": "14", "Pil (mAh)": "340", "Doğrulama Tarihi": "2026-12-29"}'::jsonb, updated_at = now() where id = 'p_new_023';
update products set specs = (specs - 'Pil (saat)') || '{"Pil Süresi (Gün)": "10", "Doğrulama Tarihi": "2026-12-29"}'::jsonb, updated_at = now() where id = 'p_new_022';
update products set specs = (specs - 'Pil (saat)') || '{"Pil Süresi (Gün)": "11", "Doğrulama Tarihi": "2026-12-29"}'::jsonb, updated_at = now() where id = 'p_new_018';
update products set specs = (specs - 'Pil (saat)') || '{"Pil Süresi (Gün)": "36", "Doğrulama Tarihi": "2026-12-29"}'::jsonb, updated_at = now() where id = 'p_new_038';
update products set specs = (specs - 'Pil (saat)') || '{"Pil Süresi (Gün)": "40", "Doğrulama Tarihi": "2026-12-29"}'::jsonb, updated_at = now() where id = 'p_new_048';
update products set specs = (specs - 'Pil (saat)') || '{"Pil Süresi (Gün)": "24", "Doğrulama Tarihi": "2026-12-29"}'::jsonb, updated_at = now() where id = 'p_new_047';
update products set specs = (specs - 'Pil (saat)') || '{"Pil Süresi (Gün)": "13", "Pil Süresi, AOD Açık (saat)": "84", "Pil (mAh)": "208", "Doğrulama Tarihi": "2026-12-29"}'::jsonb, updated_at = now() where id = 'p_new_080';
update products set specs = (specs - 'Pil (saat)') || '{"Pil Süresi (Gün)": "14", "Pil Süresi, AOD Açık (saat)": "168", "Doğrulama Tarihi": "2026-12-29"}'::jsonb, updated_at = now() where id = 'p_new_053';
update products set specs = (specs - 'Pil (saat)') || '{"Pil Süresi (Gün)": "14", "Pil Süresi, AOD Açık (saat)": "216", "Pil (mAh)": "815", "Fiyat (₺)": "8349", "Fiyat Kaynağı": "Akakçe en düşük fiyat, 29 Aralık 2026", "Doğrulama Tarihi": "2026-12-29"}'::jsonb, updated_at = now() where id = 'p_xiaomi_015';
update products set specs = specs || '{"Fiyat (₺)": "6648.35", "Fiyat Kaynağı": "Akakçe en düşük fiyat, 29 Aralık 2026"}'::jsonb, updated_at = now() where id = 'y28';
update products set specs = specs || '{"Fiyat (₺)": "8552.20", "Fiyat Kaynağı": "Akakçe en düşük fiyat, 29 Aralık 2026"}'::jsonb, updated_at = now() where id = 'n50';
commit;
