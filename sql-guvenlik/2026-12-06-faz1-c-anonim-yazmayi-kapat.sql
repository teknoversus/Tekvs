-- TeknoVersus — Faz 1 / C: yeni kod CANLIYA çıktıktan SONRA çalıştırılır (6 Aralık 2026).
-- Ön yüz artık sayaçları RPC ile artırıyor, fiyat betiği RPC kullanıyor; bu yüzden
-- ziyaretçinin sayaçlara keyfi değer yazmasına / fiyat geçmişine satır eklemesine gerek kalmadı.
begin;

drop policy if exists "Herkes görüntülenme artırabilir" on views;
drop policy if exists "views_public_upsert" on views;
drop policy if exists "Herkes görüntülenme güncelleyebilir" on views;
drop policy if exists "views_public_update" on views;

drop policy if exists "news_views_insert_update" on news_views;
drop policy if exists "news_views_update" on news_views;

drop policy if exists "price_history_insert_only" on price_history;

commit;
