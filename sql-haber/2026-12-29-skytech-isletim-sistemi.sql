-- 29 Aralık 2026: Skytech'in resmî ürün sayfaları iki modelde de Whale TV yazıyor (Q50 kaydında Android TV vardı).
update products set specs = specs || '{"İşletim Sistemi": "Whale TV"}'::jsonb, updated_at = now() where id in ('tvsearch100','tvsearch097');
