-- 26 Aralık 2026: ikinci grup 7 sayfa için veri düzeltmesi.
-- Özellikler: apple.com, samsung.com, psref.lenovo.com, razer.com, mi.com. Fiyatlar: Akakçe.
begin;
update products set specs = specs || '{"RAM (GB)": "3", "Depolama (GB)": "32", "Fiyat (₺)": "17999", "Fiyat Kaynağı": "Akakçe en düşük fiyat, 26 Aralık 2026 (LTE, 3 GB + 32 GB)"}'::jsonb where id='sam_a8';
update products set specs = specs || '{"Fiyat (₺)": "26725", "Fiyat Kaynağı": "Akakçe en düşük fiyat, 26 Aralık 2026"}'::jsonb where id='t21';
update products set specs = specs || '{"RAM (GB)": "6", "Depolama (GB)": "128", "Fiyat (₺)": "10599", "Fiyat Kaynağı": "Akakçe en düşük fiyat, 26 Aralık 2026"}'::jsonb where id='t26';
update products set specs = specs || '{"RAM (GB)": "8", "Depolama (GB)": "128", "Fiyat (₺)": "7799", "Fiyat Kaynağı": "Akakçe en düşük fiyat, 26 Aralık 2026"}'::jsonb where id='t36';
update products set specs = specs || '{"Fiyat (₺)": "8999", "Fiyat Kaynağı": "Akakçe en düşük fiyat, 26 Aralık 2026"}'::jsonb where id='t51';
update products set specs = specs || '{"Depolama (GB)": "128", "Fiyat (₺)": "21199", "Fiyat Kaynağı": "Akakçe en düşük fiyat, 26 Aralık 2026"}'::jsonb where id='t52';
update products set specs = specs || '{"İşlemci": "MediaTek Dimensity 6300", "Çözünürlük": "2560x1600", "Piksel Yoğunluğu (PPI)": "274", "Doğrulama Tarihi": "2026-12-26", "Doğrulama Kaynağı": "https://psref.lenovo.com/syspool/Sys/PDF/Lenovo_Tablets/Tab_K11_Gen_2/Tab_K11_Gen_2_Spec.html", "Fiyat (₺)": "12599", "Fiyat Kaynağı": "Akakçe en düşük fiyat, 26 Aralık 2026"}'::jsonb where id='t53';
update products set specs = specs || '{"Fiyat (₺)": "5319", "Fiyat Kaynağı": "Akakçe en düşük fiyat, 26 Aralık 2026"}'::jsonb where id='rz05';
update products set specs = specs || '{"Pil (saat)": "40", "Pil Ömrü (Kulaklık)": "40 saat", "Pil Ömrü (Kutu ile Toplam)": "40 saat"}'::jsonb where id='rz07';
update products set specs = specs || '{"Ağırlık (g)": "367", "Ürünün Ağırlığı (g)": "367"}'::jsonb where id='g05';
update products set specs = specs || '{"Depolama (GB)": "512", "Fiyat (₺)": "53499", "Fiyat Kaynağı": "Akakçe en düşük fiyat, 26 Aralık 2026"}'::jsonb where id='x_17t_pro';
update products set specs = specs || '{"Fiyat (₺)": "45759", "Fiyat Kaynağı": "Akakçe en düşük fiyat, 26 Aralık 2026"}'::jsonb where id='x_17t';
update products set specs = specs || '{"Fiyat (₺)": "57750", "Fiyat Kaynağı": "Akakçe en düşük fiyat, 26 Aralık 2026"}'::jsonb where id='xiaomi-15t-pro-2025';
update products set blurb = replace(blurb,'1920x1200 ekranı','2560x1600 ekranı') where id='t53';
update products set blurb = replace(blurb,'Helio G88 hafif kullanıma','Dimensity 6300 günlük kullanıma') where id='t53';
update products set blurb = replace(blurb,'8 GB RAM / 256 GB depolama ile A serisinin geniş ve bol hafızalı üyesi','128 GB ve 256 GB seçenekleriyle A serisinin geniş ekranlı üyesi') where id='t26';
update products set blurb = replace(blurb,'4 GB RAM ve 64 GB depolama temel işleri görüyor','128 GB depolama temel işlere yetiyor') where id='t36';
update products set blurb = replace(blurb,'Android 14 ve','Android 15 ve') where id='t51';
update products set blurb = replace(blurb,'günlük işlere yeterli; LTE modeli de mevcut','hafif işler içindi. Güvenlik güncellemeleri Şubat 2026''da bitti, sıfır olarak yalnızca LTE sürümünün son stokları var') where id='sam_a8';
commit;
