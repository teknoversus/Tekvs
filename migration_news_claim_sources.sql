-- TeknoVersus — Haberlerde doğruluk durumu (resmî / sızıntı / söylenti) + kaynak listesi
-- Supabase → SQL Editor'de BİR KEZ çalıştır. Tekrar çalıştırmak zararsızdır.
-- Sadece kolon ekler ve tetikleyiciyi günceller; hiçbir satırı değiştirmez, deploy tetiklemez.
-- Kod bu kolonlar olmadan da çalışır (alanlar boşsa gönderilmez), ama yeni alanları
-- kullanabilmek için bu dosyanın çalıştırılmış olması gerekir.

-- 1) Yeni kolonlar
alter table news add column if not exists claim_status text;
alter table news add column if not exists sources jsonb default '[]'::jsonb;

-- Sadece izin verilen değerler (boş = belirtilmedi)
alter table news drop constraint if exists news_claim_status_check;
alter table news add constraint news_claim_status_check
  check (claim_status is null or claim_status in ('resmi', 'sizinti', 'soylenti'));

-- 2) updated_at tetikleyicisi: doğruluk durumu veya kaynak değişince de
--    "güncellendi" sayılsın (dateModified doğru olsun).
create or replace function news_touch_updated_at() returns trigger
language plpgsql as $$
begin
  if (new.title, new.summary, new.body, new.cat, new.image_url, new.image_alt, new.image_credit,
      new.tldr, new.table_data, new.faq, new.conclusion, new.related_product_id,
      new.claim_status, new.sources)
     is distinct from
     (old.title, old.summary, old.body, old.cat, old.image_url, old.image_alt, old.image_credit,
      old.tldr, old.table_data, old.faq, old.conclusion, old.related_product_id,
      old.claim_status, old.sources) then
    new.updated_at := now();
  end if;
  return new;
end $$;

-- Kontrol: aşağıdaki sorgu 2 satır döndürmeli.
select column_name, data_type from information_schema.columns
 where table_name = 'news' and column_name in ('claim_status','sources');
