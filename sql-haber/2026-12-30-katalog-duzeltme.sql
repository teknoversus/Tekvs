-- 30 Aralık 2026: resmî sayfalarla doğrulanan katalog düzeltmeleri + JBL Tune 770NC fiyatı.
begin;
update products set specs = specs || '{"Fiyat (₺)": "6850", "Fiyat Kaynağı": "Epey en düşük fiyat, 30 Aralık 2026"}'::jsonb, updated_at = now() where id = 'n58';
update products set specs = specs || '{"Kablosuz Şarj": "Var", "Su/Ter Direnci": "IP55", "Su Geçirmezlik": "IP55", "Pil (saat)": "9.5", "Pil Ömrü (Kulaklık)": "9.5 saat", "Pil Ömrü (Kutu ile Toplam)": "40 saat"}'::jsonb, updated_at = now() where id = 'p16';
update products set specs = specs || '{"Kamera (MP)": "8.0", "Uzunluk (mm)": "211.0"}'::jsonb, updated_at = now() where id = 't36';
update products set specs = specs || '{"Bağlantı Teknolojisi": "Wi-Fi 5", "Ön Kamera (MP)": "5.0", "İşletim Sistemi": "Android 15", "Kalınlık (mm)": "6.99", "Ağırlık (g)": "480.0", "Ürünün Ağırlığı (g)": "480.0", "Uzunluk (mm)": "254.6", "Genişlik (mm)": "166.2"}'::jsonb, updated_at = now() where id = 't51';
update products set specs = specs || '{"Su/Ter Direnci": "IP57"}'::jsonb, updated_at = now() where id = 'p14';
update products set specs = specs || '{"Konektör Türü": "Lightning"}'::jsonb, updated_at = now() where id = 'apple-ipad-mini-5-nesil';
update products set specs = specs || '{"Ağırlık (g)": "5.5", "Ürünün Ağırlığı (g)": "5.5"}'::jsonb, updated_at = now() where id = 'n49';
update products set specs = specs || '{"Ağırlık (g)": "5.1", "Ürünün Ağırlığı (g)": "5.1"}'::jsonb, updated_at = now() where id = 'n48';
update products set specs = specs || '{"Yenileme Hızı (Hz)": "144"}'::jsonb, updated_at = now() where id = 'tv10';
update products set specs = specs || '{"Bağlantı Teknolojisi": "Wi-Fi 7"}'::jsonb, updated_at = now() where id = 't39';
update products set specs = specs || '{"Pil (saat)": "8", "Pil Ömrü (Kulaklık)": "8 saat", "Pil Ömrü (Kutu ile Toplam)": "33 saat"}'::jsonb, updated_at = now() where id = 'p01';
update products set specs = specs || '{"Kamera (MP)": "8.0", "Ön Kamera (MP)": "5.0"}'::jsonb, updated_at = now() where id = 'sam_a9plus';
update products set specs = specs || '{"Su/Ter Direnci": "IP68"}'::jsonb, updated_at = now() where id = 'n12';
update products set specs = specs || '{"Genişlik (mm)": "168.7"}'::jsonb, updated_at = now() where id = 't26';
commit;
