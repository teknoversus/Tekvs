-- 30 Aralık 2026: 4 televizyon fiyatı (Epey, aynı gün aynı kaynak).
begin;
update products set specs = specs || '{"Fiyat (₺)": "67890", "Fiyat Kaynağı": "Epey en düşük fiyat, 30 Aralık 2026"}'::jsonb, updated_at = now() where id = 'n8';
update products set specs = specs || '{"Fiyat (₺)": "52999", "Fiyat Kaynağı": "Epey en düşük fiyat, 30 Aralık 2026"}'::jsonb, updated_at = now() where id = 'tv35';
update products set specs = specs || '{"Fiyat (₺)": "47999", "Fiyat Kaynağı": "Epey en düşük fiyat, 30 Aralık 2026"}'::jsonb, updated_at = now() where id = 'tv5';
update products set specs = specs || '{"Fiyat (₺)": "59956", "Fiyat Kaynağı": "Epey en düşük fiyat, 30 Aralık 2026"}'::jsonb, updated_at = now() where id = 'tv50';
commit;
