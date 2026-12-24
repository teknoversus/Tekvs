-- 24 Aralık 2026, 12 inceleme: Akakçe fiyatları, resmî yenileme hızı ve ağırlık; Xiaomi Watch 5 yalnızca Android
begin;
update products set specs = specs || '{"Fiyat (₺)": "204819.07", "Yenileme Hızı (Hz)": "100/120/144/165"}'::jsonb, updated_at = now() where id = 'tv119';
update products set specs = specs || '{"Fiyat (₺)": "84548.10", "Yenileme Hızı (Hz)": "100/120/144"}'::jsonb, updated_at = now() where id = 'tv11';
update products set specs = specs || '{"Fiyat (₺)": "77519.09"}'::jsonb, updated_at = now() where id = 'tv12';
update products set specs = specs || '{"Fiyat (₺)": "219607.03", "Yenileme Hızı (Hz)": "100/120/144/165", "Ürünün Ağırlığı (kg)": "39.4 (standlı)"}'::jsonb, updated_at = now() where id = 'tv121';
update products set specs = specs || '{"Fiyat (₺)": "74520"}'::jsonb, updated_at = now() where id = 'tv8';
update products set specs = specs || '{"Fiyat (₺)": "97754.07"}'::jsonb, updated_at = now() where id = 'tv44';
update products set specs = specs || '{"Fiyat (₺)": "45999"}'::jsonb, updated_at = now() where id = 'tv14';
update products set specs = specs || '{"Fiyat (₺)": "87499"}'::jsonb, updated_at = now() where id = 'tr_tcl_65c7l';
update products set specs = specs || '{"Ürünün Ağırlığı (kg)": "19.8 (standlı)"}'::jsonb, updated_at = now() where id = 'tv28';
update products set specs = specs || '{"Fiyat (₺)": "55860"}'::jsonb, updated_at = now() where id = 't45';
update products set specs = specs || '{"Fiyat (₺)": "19698"}'::jsonb, updated_at = now() where id = 't34';
update products set specs = specs || '{"iPhone Uyumluluğu": "Yok"}'::jsonb, updated_at = now() where id = 'p_new_005';
update products set specs = specs || '{"Fiyat (₺)": "4337.57"}'::jsonb, updated_at = now() where id = 'p_new_052';
commit;
