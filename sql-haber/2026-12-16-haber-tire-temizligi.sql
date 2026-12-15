-- 16 Aralık 2026: haber metinlerinde kalan em/en dash karakterlerini temizler (site yazım kuralı: tire yok).
-- Sayı aralıkları kısa çizgiye, diğer aralıklı tireler virgüle (tablo hücrelerinde " / " işaretine) çevrilir.
create or replace function pg_temp.fixd(t text) returns text language sql as $f$
  select regexp_replace(regexp_replace(t, '(\d)\s[–—]\s(\d)', '\1-\2', 'g'), '\s[–—]\s', ', ', 'g')
$f$;
create or replace function pg_temp.fixt(t text) returns text language sql as $f$
  select regexp_replace(regexp_replace(t, '(\d)\s[–—]\s(\d)', '\1-\2', 'g'), '\s[–—]\s', ' / ', 'g')
$f$;
update news set
  summary = pg_temp.fixd(summary),
  tldr = pg_temp.fixd(tldr),
  body = pg_temp.fixd(body::text)::jsonb,
  table_data = case when table_data is null then null else pg_temp.fixt(table_data::text)::jsonb end
where deleted = false
  and (coalesce(summary,'') ~ '[–—]' or coalesce(tldr,'') ~ '[–—]' or coalesce(body::text,'') ~ '[–—]' or coalesce(table_data::text,'') ~ '[–—]');
