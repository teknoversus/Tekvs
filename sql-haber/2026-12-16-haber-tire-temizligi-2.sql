-- 16 Aralık 2026 (2. kısım): bitişik yazılmış sayı aralıklarındaki (15.0–15.4 gibi) en/em dash karakterlerini kısa çizgiye çevirir.
update news set
  summary = regexp_replace(summary, '(\d)[–—](\d)', '\1-\2', 'g'),
  tldr = regexp_replace(tldr, '(\d)[–—](\d)', '\1-\2', 'g')
where deleted = false
  and (coalesce(summary,'') ~ '[–—]' or coalesce(tldr,'') ~ '[–—]');
