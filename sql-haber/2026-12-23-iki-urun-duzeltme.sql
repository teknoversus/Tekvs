-- 23 Aralık 2026: iPhone 17e tek arka kameralı (apple.com); Redmi Note 14 Pro+ global sürüm değerleri (mi.com).
begin;
update products set specs = specs || $j${"Arkaya Bakan Kamera Sayısı": "1", "Doğrulama Tarihi": "2026-12-23", "Doğrulama Kaynağı": "https://www.apple.com/iphone-17e/specs/"}$j$::jsonb, updated_at = now() where id = 'iphone-17e-2026';
update products set specs = specs || $j${"Kamera (MP)": "200 MP + 8 MP + 2 MP", "Pil (mAh)": "5110", "Uzunluk (mm)": "162.53", "Genişlik (mm)": "74.67", "Kalınlık (mm)": "8.75", "Ürünün Ağırlığı (g)": "210", "Doğrulama Tarihi": "2026-12-23", "Doğrulama Kaynağı": "https://www.mi.com/global/product/redmi-note-14-pro-plus-5g/specs/"}$j$::jsonb, updated_at = now() where id = 'p_mid_03';
commit;
