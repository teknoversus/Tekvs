-- products.updated_at: ürün kaydının GERÇEK son değişim zamanı (3 Aralık 2026).
-- Ürün ve karşılaştırma sayfalarının altındaki "Son güncelleme: …" satırı bu sütundan
-- beslenir (lib/page-tools.js → dataDateLine). Sütun yoksa sayfada tarih yazılmaz.
-- Supabase → SQL Editor'da bir kez çalıştırın. Tekrar çalıştırmak güvenlidir.

alter table products add column if not exists updated_at timestamptz;

-- Canlı tabloda created_at sütunu YOK; mevcut kayıtların updated_at'i bilerek boş
-- bırakılır (uydurma tarih yazılmaz). Kayıt ilk değiştiğinde tetikleyici doldurur.
-- 3 Aralık 2026'da Supabase'de bu haliyle çalıştırıldı.

alter table products alter column updated_at set default now();

-- Her UPDATE'te, yalnızca içerik gerçekten değiştiyse zamanı yenile.
create or replace function products_touch_updated_at() returns trigger as $$
begin
  if (to_jsonb(new) - 'updated_at') is distinct from (to_jsonb(old) - 'updated_at') then
    new.updated_at := now();
  else
    new.updated_at := old.updated_at;
  end if;
  return new;
end;
$$ language plpgsql;

drop trigger if exists products_touch_updated_at on products;
create trigger products_touch_updated_at
  before update on products
  for each row execute function products_touch_updated_at();
