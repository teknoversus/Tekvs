-- 27 Aralık 2026: site içi arama kaydı kapatıldı (KVKK 9). Yayından önce çalıştırılır, yayın tetiklemez.
begin;
drop policy if exists "search_logs_public_insert" on public.search_logs;
drop policy if exists "requests_public_insert" on public.product_requests;
revoke insert, update, delete, truncate on public.search_logs, public.product_requests from anon;
delete from public.search_logs;
delete from public.product_requests;
commit;
