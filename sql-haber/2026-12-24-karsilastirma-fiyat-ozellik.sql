-- 24 Aralık 2026: karşılaştırma yazıları için Akakçe fiyatları (n7: Cimri, son görülen 19 Aralık) ve HONOR Türkiye teknik sayfalarından iki tabletin eksik özellikleri.
begin;
update products set specs = specs || $j${"Fiyat (₺)": "16170", "İşlemci": "Snapdragon 6s 4G Gen 2", "Ekran Türü": "LCD", "Çözünürlük": "2500x1560", "Piksel Yoğunluğu (PPI)": "228", "Ürünün Ağırlığı (g)": "618", "Kalınlık (mm)": "6.72", "Arka Kamera (MP)": "5", "Ön Kamera (MP)": "5", "İşletim Sistemi": "Android 16 (MagicOS 10)", "Bağlantı Teknolojisi": "Wi-Fi 5", "Doğrulama Tarihi": "2026-12-24", "Doğrulama Kaynağı": "https://www.honor.com/tr/tablets/honor-pad-x9b-max/spec/"}$j$::jsonb, updated_at = now() where id = 'hon_pad_x9b_max';
update products set specs = specs || $j${"Fiyat (₺)": "17859.05", "Ürünün Ağırlığı (g)": "525", "Kalınlık (mm)": "6.29", "Arka Kamera (MP)": "8", "Ön Kamera (MP)": "8", "İşletim Sistemi": "Android 16 (MagicOS 10)", "Bağlantı Teknolojisi": "Wi-Fi 6", "Doğrulama Tarihi": "2026-12-24", "Doğrulama Kaynağı": "https://www.honor.com/tr/tablets/honor-pad-20/spec/"}$j$::jsonb, updated_at = now() where id = 'hon_pad20';
update products set specs = specs || $j${"Fiyat (₺)": "24999"}$j$::jsonb, updated_at = now() where id = 'hon_pad20_paper';
update products set specs = specs || $j${"Fiyat (₺)": "17699"}$j$::jsonb, updated_at = now() where id = 't32';
update products set specs = specs || $j${"Fiyat (₺)": "64565.77"}$j$::jsonb, updated_at = now() where id = 'n8';
update products set specs = specs || $j${"Fiyat (₺)": "64598.10"}$j$::jsonb, updated_at = now() where id = 'tv4';
update products set specs = specs || $j${"Fiyat (₺)": "59999"}$j$::jsonb, updated_at = now() where id = 'n7';
update products set specs = specs || $j${"Fiyat (₺)": "1975"}$j$::jsonb, updated_at = now() where id = 'n71';
update products set specs = specs || $j${"Fiyat (₺)": "1889.10"}$j$::jsonb, updated_at = now() where id = 'p04';
commit;
select id, specs->>'Fiyat (₺)' as fiyat, specs->>'İşlemci' as islemci, specs->>'Ürünün Ağırlığı (g)' as gr from products where id in ('hon_pad_x9b_max','hon_pad20','hon_pad20_paper','t32','n8','tv4','n7','n71','p04');
