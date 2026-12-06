-- TeknoVersus — 7 Aralık 2026: record_price_snapshot() günde tek kayıt koruması.
-- Supabase SQL Editor'de UYGULANDI (bu dosya kayıt amaçlıdır; deploy'a gitmez).
-- Neden: fiyat betiği anonim anahtarla çağırdığı için fonksiyonu herkes tetikleyebiliyordu;
-- aynı gün tekrar çağrı o günün satırlarını üzerine yazıyordu. Artık o gün (UTC) için
-- kayıt varsa hiçbir şey yazılmaz ve 0 döner. Sahte fiyat girilemez (fiyat products'tan okunur).
-- create or replace mevcut EXECUTE yetkilerini korur.
create or replace function public.record_price_snapshot()
returns integer language plpgsql security definer set search_path = public as $f$
declare n integer;
begin
  if exists (select 1 from price_history where recorded_at = current_date) then
    return 0;
  end if;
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
  on conflict (product_id, recorded_at) do nothing;
  get diagnostics n = row_count;
  return n;
end $f$;
