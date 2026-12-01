# Doğrudan reklam altyapısı

Ayar dosyası: `lib/reklamlar.json`. Kod: `lib/ads.js`.

`aktif: false` iken sitede hiçbir reklam alanı, boşluk, stil ya da sayaç üretilmez. Sayfalar reklam altyapısı yokmuş gibi görünür.

## Alanlar

| Alan kimliği | Nerede | Önerilen görsel |
| --- | --- | --- |
| `haberler-ust` | haberler.html, başlığın altı | 1200×300 |
| `haberler-akis` | haberler.html, "Tümü" görünümünde akışın 2. sırası | 640×360 |
| `haber-ici` | haberler/*.html, 2. paragrafın ardı | 672×352 |
| `yakinda-ust` | yakinda-cikacak.html, başlığın altı | 1200×300 |
| `urun-vitrin` | yalnızca `vitrinMarkasi` ile başlayan ürünlerin sayfaları | görsel yok |

## Kampanya yayına alma

1. Görseli `assets/reklam/` altına koy (markanın kendi dosyası, yazılı kullanım izniyle).
2. `kampanyalar` listesine kampanyayı ekle. Gerekli alanlar: `id`, `marka`, `baslangic`, `bitis`, `alanlar`, `url`, `baslik`, `metin`, `gorsel`.
3. Kampanyada ve dosyanın en üstünde `aktif: true` yap, push et.

`bitis` tarihi geçince kampanya bir sonraki build'de kendiliğinden kalkar.

## Kurallar

- Her alan "Reklam" / "Sponsorlu" / "Marka iş birliği" etiketi taşır (Ticari Reklam ve Haksız Ticari Uygulamalar Yönetmeliği md. 6 ve 22).
- Bağlantılar `rel="sponsored noopener"` ile işaretlenir.
- Reklamlar puan, sıralama ve editör notlarına dokunmaz.

## Ölçüm

GA4 olayları: `reklam_gosterim` (alanın en az yarısı ekranda göründüğünde, sayfa başına bir kez) ve `reklam_tiklama`. Parametreler: `reklam_alani`, `kampanya`. Rapor için GA4 → Raporlar → Etkinlikler.
