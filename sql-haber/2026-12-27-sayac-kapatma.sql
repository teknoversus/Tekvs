-- 27 Aralık 2026: görüntülenme sayaçları sayac.php'ye taşındı. sayac.php canlıda doğrulandıktan SONRA çalıştırılır.
begin;
revoke execute on function public.increment_product_view(text) from public, anon, authenticated;
revoke execute on function public.increment_news_view(text) from public, anon, authenticated;
commit;
