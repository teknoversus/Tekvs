-- 29 Aralık 2026: Epey'den ikinci grup fiyat (en az iki mağaza).
-- 2021 ve öncesinde çıkmış, fiyatı olmayan telefonlar (ve iPhone SE 2022) satıştan kalktı olarak işaretlendi.
begin;
update products set specs = specs || '{"Fiyat (₺)": "211826", "Fiyat Kaynağı": "Epey en düşük fiyat, 29 Aralık 2026"}'::jsonb, updated_at = now() where id = 'trend_2026090555';
update products set specs = specs || '{"Fiyat (₺)": "181544", "Fiyat Kaynağı": "Epey en düşük fiyat, 29 Aralık 2026"}'::jsonb, updated_at = now() where id = 'laptop_20260924_019';
update products set specs = specs || '{"Fiyat (₺)": "196364", "Fiyat Kaynağı": "Epey en düşük fiyat, 29 Aralık 2026"}'::jsonb, updated_at = now() where id = 'trend_2026090542';
update products set specs = specs || '{"Fiyat (₺)": "164634", "Fiyat Kaynağı": "Epey en düşük fiyat, 29 Aralık 2026"}'::jsonb, updated_at = now() where id = 'laptop_20260924_020';
update products set specs = specs || '{"Fiyat (₺)": "179169", "Fiyat Kaynağı": "Epey en düşük fiyat, 29 Aralık 2026"}'::jsonb, updated_at = now() where id = 'trend_2026090543';
update products set specs = specs || '{"Fiyat (₺)": "18298", "Fiyat Kaynağı": "Epey en düşük fiyat, 29 Aralık 2026"}'::jsonb, updated_at = now() where id = 'act07';
update products set specs = specs || '{"Fiyat (₺)": "4723", "Fiyat Kaynağı": "Epey en düşük fiyat, 29 Aralık 2026"}'::jsonb, updated_at = now() where id = 'add21';
update products set specs = specs || '{"Fiyat (₺)": "367018", "Fiyat Kaynağı": "Epey en düşük fiyat, 29 Aralık 2026"}'::jsonb, updated_at = now() where id = 'c16';
update products set specs = specs || '{"Fiyat (₺)": "158603", "Fiyat Kaynağı": "Epey en düşük fiyat, 29 Aralık 2026"}'::jsonb, updated_at = now() where id = 'add33';
update products set specs = specs || '{"Fiyat (₺)": "3371", "Fiyat Kaynağı": "Epey en düşük fiyat, 29 Aralık 2026"}'::jsonb, updated_at = now() where id = 'p18';
update products set specs = specs || '{"Fiyat (₺)": "1950", "Fiyat Kaynağı": "Epey en düşük fiyat, 29 Aralık 2026"}'::jsonb, updated_at = now() where id = 'g46';
update products set specs = specs || '{"Satış Durumu":"Satıştan kalktı"}'::jsonb, updated_at = now() where id in ('apple-iphone-se-2020','h9','huawei-nova-9','huawei-p30','huawei-p30-pro','poco-f3-gt','poco-m2-pro','redmi-1','redmi-2','redmi-4','redmi-5','redmi-5-plus','redmi-6a','redmi-9a','redmi-note','redmi-note-5','redmi-note-5-pro','redmi-note-6-pro','redmi-note-7','redmi-note-9-pro','samsung-galaxy-a10s','samsung-galaxy-a20s','samsung-galaxy-a30','samsung-galaxy-a5-2016','samsung-galaxy-a7-2016','samsung-galaxy-a8-2015','samsung-galaxy-grand-prime','samsung-galaxy-j2-prime','samsung-galaxy-j3-2016','samsung-galaxy-j4-plus','samsung-galaxy-j5','samsung-galaxy-j5-prime','samsung-galaxy-j7','samsung-galaxy-m20','samsung-galaxy-m51','samsung-galaxy-note-10','samsung-galaxy-note-2','samsung-galaxy-note-3-neo','samsung-galaxy-s3','samsung-galaxy-s3-mini','samsung-galaxy-s5','samsung-galaxy-s6','xiaomi-mi-4','xiaomi-mi-5','xiaomi-pocophone-f1','xiaomi-redmi-8','xiaomi-redmi-9','xiaomi-redmi-note-8','y1');
commit;
