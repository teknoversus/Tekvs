-- 29 Aralık 2026: kullanılmayan, telefon doğrulaması kurulu olmayan ikinci yönetici hesabının yetkisi kaldırıldı.
delete from public.admins a
 where not exists (select 1 from auth.mfa_factors f where f.user_id = a.user_id and f.status = 'verified')
   and exists (select 1 from public.admins b join auth.mfa_factors f on f.user_id = b.user_id and f.status = 'verified' where b.user_id <> a.user_id);
