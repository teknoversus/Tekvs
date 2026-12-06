-- TeknoVersus — Faz 1 / A: RLS sıkılaştırma + güvenli sayaç/fiyat RPC'leri (6 Aralık 2026)
-- Supabase SQL Editor'de tek seferde çalıştırılır. Tekrar çalıştırılabilir (idempotent).
-- Anonim yorum gönderme ve ürün talebi akışları KORUNUR; sadece kötüye kullanım kapanır.
begin;

-- 1) ratings: "Herkes yorum gönderebilir" (WITH CHECK true) politikası, approved=false
--    şartlı politikayla VEYA'lanıyordu → ziyaretçi approved=true gönderip moderasyonu
--    atlayabiliyordu. Kaldırılır; tek insert politikası kalır.
drop policy if exists "Herkes yorum gönderebilir" on ratings;
drop policy if exists "ratings_public_insert" on ratings;
create policy "ratings_public_insert" on ratings for insert
  with check (
    approved = false
    and stars between 1 and 5
    and (name is null or char_length(name) <= 40)
    and (comment is null or char_length(comment) <= 400)
    and exists (select 1 from products p where p.id = product_id and p.deleted = false)
  );

-- 2) search_logs: okuma/silme "giriş yapmış herhangi biri" yerine sadece admin.
drop policy if exists "search_logs_admin_select" on search_logs;
create policy "search_logs_admin_select" on search_logs for select using (is_admin());
drop policy if exists "search_logs_admin_delete" on search_logs;
create policy "search_logs_admin_delete" on search_logs for delete using (is_admin());

-- 3) product_requests: iki ayrı "true" insert politikası → tek, sınırlı politika.
drop policy if exists "Herkes arama talebi kaydedebilir" on product_requests;
drop policy if exists "requests_public_insert" on product_requests;
create policy "requests_public_insert" on product_requests for insert
  with check (resolved = false and char_length(coalesce(query,'')) between 1 and 200);

-- 4) is_admin(): SECURITY DEFINER fonksiyona sabit search_path.
alter function public.is_admin() set search_path = public;

-- 5) Görüntülenme sayaçları: atomik +1 RPC'leri (sadece var olan ürün/haber için).
create or replace function public.increment_product_view(pid text)
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not exists (select 1 from products where id = pid and deleted = false) then return null; end if;
  insert into views(product_id, count) values (pid, 1)
  on conflict (product_id) do update set count = views.count + 1
  returning count into n;
  return n;
end $$;

create or replace function public.increment_news_view(nid text)
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not exists (select 1 from news where id = nid and deleted = false and pending_review = false) then return null; end if;
  insert into news_views(news_id, count) values (nid, 1)
  on conflict (news_id) do update set count = news_views.count + 1
  returning count into n;
  return n;
end $$;

-- 6) Fiyat geçmişi: fiyat sunucuda products'tan okunur; dışarıdan değer alınmaz.
--    Aynı gün tekrar çağrılırsa aynı satırı günceller (mükerrer olmaz).
create or replace function public.record_price_snapshot()
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  insert into price_history(product_id, price, recorded_at)
  select id, price, current_date from (
    select p.id,
      nullif(substring(
        regexp_replace(regexp_replace(p.specs->>'Fiyat (₺)', '[^0-9.,]', '', 'g'), ',', '.')
        from '^[0-9]*\.?[0-9]+'), '')::numeric as price
    from products p
    where p.deleted = false and p.upcoming = false and p.specs ? 'Fiyat (₺)'
  ) s
  where price is not null and price > 0
  on conflict (product_id, recorded_at) do update set price = excluded.price;
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function public.increment_product_view(text) from public;
revoke all on function public.increment_news_view(text) from public;
revoke all on function public.record_price_snapshot() from public;
grant execute on function public.increment_product_view(text) to anon, authenticated;
grant execute on function public.increment_news_view(text) to anon, authenticated;
grant execute on function public.record_price_snapshot() to anon, authenticated;

commit;
