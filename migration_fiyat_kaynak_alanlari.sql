-- 26 Aralık 2026 — İSTEĞE BAĞLI, HENÜZ ÇALIŞTIRILMADI.
-- Site fiyat/kaynak bilgisini products.specs içindeki anahtarlardan okur (shared.js → fiyatBilgisi).
-- Bu görünüm aynı bilgiyi ayrı sütunlar hâlinde verir; tabloya sütun eklemez, veriyi değiştirmez, geri alması: drop view.
create or replace view urun_fiyat_kaynak with (security_invoker = true) as
select p.id, p.name, p.cat,
  nullif(regexp_replace(coalesce(p.specs->>'Fiyat (₺)',''),'[^0-9.]','','g'),'')::numeric as price,
  'TRY'::text as price_currency,
  nullif(p.specs->>'Fiyat Kaynağı','') as price_source,
  nullif(p.specs->>'Fiyat Kaynak Linki','') as price_source_url,
  substring(p.specs->>'Fiyat Kaynağı' from '\d{1,2} \S+ 20\d{2}') as price_checked_at,
  coalesce(nullif(p.specs->>'Fiyat Türü',''),'Sıfır') as price_type,
  p.specs->>'Depolama (GB)' as storage_variant, p.specs->>'RAM (GB)' as ram_variant,
  p.specs->>'Garanti Türü' as warranty_type,
  nullif(p.specs->>'Lansman Fiyatı (₺)','')::numeric as launch_price,
  p.specs->>'Resmî Ürün Linki' as official_product_url, p.specs->>'Resmî Özellik Linki' as official_specs_url,
  p.specs->>'Doğrulama Kaynağı' as source_name, p.specs->>'Doğrulama Tarihi' as source_checked_at,
  p.specs->>'Doğrulama Durumu' as verification_status, p.specs->>'Model Kodu' as model_number, p.specs->>'Kaynak Bölgesi' as region
from products p where not coalesce(p.deleted,false);
