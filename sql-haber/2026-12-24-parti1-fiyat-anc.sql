-- 24 Aralık 2026, 1. parti: JBL Wave Beam 2'de ANC var (global.jbl.com), FreeBuds SE 4 ANC ağırlığı (consumer.huawei.com), Akakçe fiyatları
begin;
update products set specs = specs || '{"Aktif Gürültü Engelleme (ANC)": "Var", "Fiyat (₺)": "2699", "Doğrulama Tarihi": "2026-12-24", "Doğrulama Kaynağı": "https://global.jbl.com/wireless-earbuds/WAVE-BEAM-2.html"}'::jsonb, blurb = 'JBL Wave Beam 2, JBL''in uygun fiyatlı Wave serisinin saplı ve aktif gürültü engellemeli TWS modeli. Sap tasarımı telefon görüşmelerinde mikrofonu ağza yaklaştırıyor. Tanesi 4,3 gram, IP54 korumalı ve Bluetooth 5.3 kullanıyor. Kulaklıkta 10, kutuyla 40 saate kadar kullanım var. JBL Headphones uygulamasıyla ekolayzır ayarlanabiliyor ve aynı anda iki cihaza bağlanabiliyor.', updated_at = now() where id = 'p10';
update products set specs = specs || '{"Fiyat (₺)": "2318", "Ağırlık (g)": "4.3", "Ürünün Ağırlığı (g)": "4.3"}'::jsonb, updated_at = now() where id = 'n51';
update products set specs = specs || '{"Fiyat (₺)": "1799"}'::jsonb, updated_at = now() where id = 'p08';
update products set specs = specs || '{"Fiyat (₺)": "22250.17"}'::jsonb, updated_at = now() where id = 'z4';
update products set specs = specs || '{"Fiyat (₺)": "53549"}'::jsonb, updated_at = now() where id = 'tv50';
update products set specs = specs || '{"Fiyat (₺)": "49771.08"}'::jsonb, updated_at = now() where id = 'tv35';
update products set specs = specs || '{"Fiyat (₺)": "28275"}'::jsonb, updated_at = now() where id = 'tv31';
update products set specs = specs || '{"Fiyat (₺)": "69999"}'::jsonb, updated_at = now() where id = 'poco-f9-pro-2026';
update products set specs = specs || '{"Fiyat (₺)": "84999"}'::jsonb, updated_at = now() where id = 'poco-f9-ultra-2026';
update products set specs = specs || '{"Fiyat (₺)": "17687"}'::jsonb, updated_at = now() where id = 'n13';
update products set specs = specs || '{"Fiyat (₺)": "26630.01"}'::jsonb, updated_at = now() where id = 'poco_pad_x1';
update products set specs = specs || '{"Fiyat (₺)": "31200"}'::jsonb, updated_at = now() where id = 'p_mid_04';
update products set specs = specs || '{"Fiyat (₺)": "35850"}'::jsonb, updated_at = now() where id = 'poco-x8-pro-2026';
commit;
select id, specs->>'Fiyat (₺)' as fiyat, specs->>'Aktif Gürültü Engelleme (ANC)' as anc from products where id in ('p10','n51','p08','z4','tv50','tv35','tv31','poco-f9-pro-2026','poco-f9-ultra-2026','n13','poco_pad_x1','p_mid_04','poco-x8-pro-2026');
