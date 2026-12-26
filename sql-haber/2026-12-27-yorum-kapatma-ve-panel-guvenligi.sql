-- 27 Aralık 2026: yorum formu kapatıldı (KVKK 9), panelde iki adımlı doğrulama zorunluluğu.
begin;
drop policy if exists "ratings_public_insert" on public.ratings;
revoke insert, update, delete, truncate on public.ratings from anon;
delete from public.ratings;
-- Onaylanmamış, hiç giriş yapmamış, yönetici olmayan hesap.
delete from auth.users u
 where u.email_confirmed_at is null and u.last_sign_in_at is null and u.created_at::date = '2026-11-10'
   and not exists (select 1 from public.admins a where a.user_id = u.id);
-- Doğrulama kurulu hesapta kodsuz (aal1) oturum yönetici sayılmaz.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path to 'public' as $f$
  select exists (select 1 from admins where user_id = auth.uid())
     and (coalesce(auth.jwt()->>'aal','aal1') = 'aal2'
          or not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified'));
$f$;
commit;
