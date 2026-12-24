-- 24 Aralık 2026, 10 inceleme (2. grup): Zephyrus GU606AW RTX 5080 düzeltmesi, LOQ 15ARP10E ve Vivobook S14 resmî özellikler, Akakçe fiyatları
begin;
update products set specs = specs || '{"Fiyat (₺)": "3989"}'::jsonb, updated_at = now() where id = 'p09';
update products set specs = specs || '{"Ağırlık (g)": "4.5", "Ürünün Ağırlığı (g)": "4.5"}'::jsonb, updated_at = now() where id = 'p08';
update products set specs = specs || '{"Fiyat (₺)": "5819.03"}'::jsonb, updated_at = now() where id = 'g06';
update products set specs = specs || '{"Fiyat (₺)": "10583.02"}'::jsonb, updated_at = now() where id = 'g05';
update products set specs = specs || '{"Fiyat (₺)": "4990"}'::jsonb, updated_at = now() where id = 'rz01';
update products set specs = specs || '{"Fiyat (₺)": "70209", "Depolama (GB)": "1024", "GPU TGP (W)": "65", "GPU Belleği (GB)": "6", "RAM Yükseltilebilir": "Evet", "SSD Yükseltilebilir": "Evet", "Ekran Parlaklığı (nit)": "300", "Renk Gamı": "100% sRGB", "Ekran Türü": "IPS", "Adaptör Gücü (W)": "135", "M.2 Slot Sayısı": "2", "Yeni Alanlar Notu": "24 Aralık 2026: Lenovo PSREF ile doğrulandı; fiyat Akakçe 83S00030TR (1 TB)."}'::jsonb, updated_at = now() where id = 'amazon_20260924_020';
update products set specs = specs || '{"Fiyat (₺)": "69999"}'::jsonb, updated_at = now() where id = 'comp_20260924_13';
update products set specs = specs || '{"Fiyat (₺)": "89300", "GPU TGP (W)": "Belirtilmemiş", "Ekran Türü": "OLED", "RAM Türü": "LPDDR5X", "RAM Yükseltilebilir": "Hayır", "SSD Yükseltilebilir": "Evet", "USB-C Şarj": "Evet", "Adaptör Gücü (W)": "65", "NPU (TOPS)": "47"}'::jsonb, updated_at = now() where id = 'amazon_20260924_013';
update products set specs = specs || '{"Fiyat (₺)": "167999"}'::jsonb, updated_at = now() where id = 'trend_2026090501';
update products set specs = specs || '{"Fiyat (₺)": "400899", "Ekran Kartı": "NVIDIA GeForce RTX 5080", "GPU Belleği (GB)": "16", "GPU TGP (W)": "160", "RAM Türü": "LPDDR5X", "RAM Yükseltilebilir": "Hayır", "SSD Yükseltilebilir": "Evet", "USB-C Şarj": "Evet", "MUX / Advanced Optimus": "MUX + Advanced Optimus", "Ürünün Ağırlığı (g)": "1950"}'::jsonb, updated_at = now() where id = 'laptop_20260924_008';
update products set specs = specs || '{"Fiyat (₺)": "104999", "Fiyat Kaynağı": "Akakçe en düşük fiyat, 24 Aralık 2026 (Xiaomi Türkiye liste fiyatı 119.999 TL)"}'::jsonb, updated_at = now() where id = 'xiaomi-18-pro';
update products set specs = specs || '{"Fiyat (₺)": "118999"}'::jsonb, updated_at = now() where id = 'xiaomi-18-pro-max';
update products set blurb = 'ASUS ROG Zephyrus G16 GU606AW-TB026W, Core Ultra 9 386H işlemci ve RTX 5080 ekran kartını 1,95 kilogramlık ince gövdede birleştiriyor. 2560x1600 çözünürlüklü 240 Hz OLED ekran hem oyunda hem içerik üretiminde güçlü. 32 GB bellek anakarta lehimli olduğu için sonradan artırılamıyor.' where id = 'laptop_20260924_008';
commit;
