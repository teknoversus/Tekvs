-- TeknoVersus — Haberlere geriye dönük doğruluk etiketi ve kaynak: 1. parti (5 Aralık 2026)
-- Supabase → SQL Editor'de BİR KEZ çalıştır. Önce GitHub Actions'ta çalışan deploy olmadığından emin ol.
--
-- Tek bir UPDATE ifadesi. Supabase webhook'u satır başına tetiklenir, ama deploy.yml'deki
-- concurrency ayarı (teknoversus-deploy, cancel-in-progress: false) sayesinde sonuç
-- en fazla 1 çalışan + 1 kuyrukta deploy olur; fazlası otomatik olarak düşer.
--
-- Bu partide yalnızca başlığından türü açıkça belli olan 12 haber etiketlendi
-- (sızıntı: maket, Geekbench, sızan özellik; söylenti: "iddia", "konuşuluyor").
-- Türü kesin olmayan haberlere dokunulmadı; onlar eskisi gibi genel notla görünür.
-- Ayrıca kaynakları bilinen son 2 habere kaynak listesi eklendi.

update news as n
set claim_status = v.claim_status
from (values
  ('iphone-air-2-cift-kamera-maket-mart-2027', 'sizinti'),
  ('iphone-18-icin-planlar-altust-oluyor-katlanabilir-model-ve-cikis-tarihi-sizintisi', 'sizinti'),
  ('samsung-sessizligini-bozdu-galaxy-s26-fe-icin-tarih-verildi-iste-sizan-ozellikler', 'sizinti'),
  ('iphone-18-pro-max-kamera-sizintisi-degisken-diyafram', 'sizinti'),
  ('samsung-galaxy-s27-ultra-sizintilari-tasarim-degisiyor', 'sizinti'),
  ('samsung-galaxy-tab-s12-ultra-geekbench-sizintisi', 'sizinti'),
  ('galaxy-s27-ultra-lazer-otomatik-odaklama-sensoru-kaldiriliyor-iddiasi', 'soylenti'),
  ('galaxy-s27-pro-islemci-exynos-2700-mi-snapdragon-mi', 'soylenti'),
  ('iphone-18-ne-zaman-cikacak-standart-model-ve-iphone-18e-2027-ye-kaldi', 'soylenti'),
  ('galaxy-s27-ne-zaman-cikacak-ocak-2027-iddiasi-ve-su-ana-kadar-bilinenler', 'soylenti'),
  ('telefon-fiyatlarinda-yeni-zam-dalgasi-konusuluyor-sektor-yil-sonu-icin-yuzde-40-i-isaret-ediyor', 'soylenti'),
  ('apple-in-yeni-ev-merkezi-icin-tarih-ortaya-cikti-homepad-geliyor', 'soylenti'),
  ('huawei-watch-6-watch-6-pro-watch-d3-tansiyon-olcen-saat', 'resmi')
) as v(id, claim_status)
where n.id = v.id and n.claim_status is distinct from v.claim_status;

update news as n
set sources = v.sources::jsonb
from (values
  ('honor-x9e-pro-turkiye-on-kayit-5000-tl-indirim', '[
    {"title":"HONOR X9e Pro resmî ürün sayfası","url":"https://www.honor.com/global/phones/honor-x9e-pro/"},
    {"title":"LOG: HONOR X9e Pro Türkiye ön kayıt kampanyası","url":"https://www.log.com.tr/?p=1042163"}
  ]'),
  ('huawei-watch-6-watch-6-pro-watch-d3-tansiyon-olcen-saat', '[
    {"title":"HUAWEI WATCH 6 resmî ürün sayfası","url":"https://consumer.huawei.com/en/wearables/watch-6/"},
    {"title":"HUAWEI WATCH 6 Pro resmî ürün sayfası","url":"https://consumer.huawei.com/en/wearables/watch-6-pro/"},
    {"title":"HUAWEI WATCH D3 resmî ürün sayfası","url":"https://consumer.huawei.com/en/wearables/watch-d3/"},
    {"title":"Tech Advisor: Huawei Watch 6 İngiltere fiyatları","url":"https://www.techadvisor.com/article/3225480/huawei-watch-6-official-as-pixel-watch-5-rival.html"},
    {"title":"LOG: Watch D3 ve Watch 6 serisi tanıtıldı","url":"https://www.log.com.tr/tansiyon-olcebilen-huawei-watch-d3-watch-6-serisi-ve-fazlasi-tanitildi/"}
  ]')
) as v(id, sources)
where n.id = v.id;

-- Yakında çıkacak ürünlerle ilgili olup "İlgili ürün" alanı boş kalmış 10 habere ürün bağlantısı.
-- Böylece bu haberler Yakında Çıkacak sayfasında ürün kartının altında listelenir.
update news as n
set related_product_id = v.pid
from (values
  ('huawei-mate-x8-tanitildi-fiyat-ozellikler','p_huawei_2026_mate_x8'),
  ('huawei-mate-x8-24-kasimda-tanitiliyor-bilinenler','p_huawei_2026_mate_x8'),
  ('iphone-air-2-cift-kamera-maket-mart-2027','apple-iphone-air-2'),
  ('iphone-18-ne-zaman-cikacak-standart-model-ve-iphone-18e-2027-ye-kaldi','apple-iphone-18'),
  ('honor-700-serisi-tanitildi-arka-ekran-9000-mah','honor-700'),
  ('galaxy-s27-pro-islemci-exynos-2700-mi-snapdragon-mi','p_s27_pro'),
  ('galaxy-s27-ne-zaman-cikacak-ocak-2027-iddiasi-ve-su-ana-kadar-bilinenler','p_s27'),
  ('xiaomi-18-pro-ve-18-pro-max-global-pazarda-arka-ekran-200-mp-kameralar-ve-avrupa-fiyatlari','xiaomi-18-pro'),
  ('xiaomi-18-pro-ve-18-pro-max-yarin-kuresel-pazara-aciliyor-arka-ekran-ve-leica-kameralar-one-cikiyor','xiaomi-18-pro'),
  ('motorola-signature-27-bugun-tanitiliyor-200-mp-periskop-kamera-ve-yeni-snapdragon-islemci','motorola-signature-27')
) as v(id, pid)
where n.id = v.id and n.related_product_id is null;

-- Kontrol: 13 satır etiketli, 2 satır kaynaklı görünmeli.
select count(*) filter (where claim_status is not null) as etiketli,
       count(*) filter (where jsonb_array_length(coalesce(sources,'[]'::jsonb)) > 0) as kaynakli
from news;
