-- 24 Aralık 2026: inceleme yazarken üretici sayfalarıyla karşılaştırılan beş ürünün düzeltmesi.
begin;
update products set specs = specs || $j${"İşlemci": "Snapdragon 8 Elite", "Ağırlık (g)": "485", "Ürünün Ağırlığı (g)": "485", "Doğrulama Tarihi": "2026-12-24", "Doğrulama Kaynağı": "https://www.mi.com/global/product/xiaomi-pad-8-pro/specs/"}$j$::jsonb, blurb = replace(blurb, $a$Snapdragon 8 Elite Gen 5$a$, $b$Snapdragon 8 Elite$b$), updated_at = now() where id = 't30';
update products set specs = specs || $j${"Ağırlık (g)": "270", "Ürünün Ağırlığı (g)": "270"}$j$::jsonb, blurb = replace(blurb, $a$280 gram$a$, $b$270 gram$b$), updated_at = now() where id = 'rz01';
update products set specs = specs || $j${"RAM Yükseltilebilir": "Hayır (lehimli)", "Doğrulama Tarihi": "2026-12-24", "Doğrulama Kaynağı": "https://psref.lenovo.com/syspool/Sys/PDF/IdeaPad/IdeaPad_Slim_3_15IRU8/IdeaPad_Slim_3_15IRU8_Spec.html"}$j$::jsonb, updated_at = now() where id = 'x37';
update products set specs = specs || $j${"Ürünün Ağırlığı (g)": "337", "Doğrulama Tarihi": "2026-12-24", "Doğrulama Kaynağı": "https://www.panasonic.com/nz/consumer/cameras-camcorders/lumix-digital-cameras/compact-cameras/dc-tz300gn.specs.html"}$j$::jsonb, updated_at = now() where id = 'add25';
update products set specs = specs || $j${"Yenileme Hızı (Hz)": "165", "Doğrulama Tarihi": "2026-12-24", "Doğrulama Kaynağı": "https://www.samsung.com/uk/support/tv-audio-video/what-are-the-differences-between-the-2026-micro-rgb-tv-models/"}$j$::jsonb, updated_at = now() where id = 'tv124';
commit;
select id, specs->>'İşlemci' as islemci, specs->>'Ürünün Ağırlığı (g)' as agirlik, specs->>'RAM Yükseltilebilir' as ram, specs->>'Yenileme Hızı (Hz)' as hz, left(blurb,60) from products where id in ('t30','rz01','x37','add25','tv124');
