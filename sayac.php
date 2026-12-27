<?php
// Görüntülenme sayacı (27 Aralık 2026). Supabase'in yerine kendi sunucumuzda çalışır.
// GET  sayac.php?tur=urun|haber          -> {"kimlik": sayı, ...}
// POST sayac.php?tur=urun|haber  id=...  -> {"sayi": yeni sayı}
// Kişisel veri tutmaz: IP, çerez, tarih ya da tarayıcı bilgisi kaydedilmez, yalnızca toplam sayı yazılır.
// Veri sayac-veri/ klasöründe durur; bu klasör depoda olmadığı için yayınlar ona dokunmaz.
declare(strict_types=1);

function cevap(int $kod, $veri, string $onbellek = 'no-store'): void {
  http_response_code($kod);
  header('Content-Type: application/json; charset=utf-8');
  header('Cache-Control: ' . $onbellek);
  header('X-Robots-Tag: noindex');
  echo json_encode($veri, JSON_UNESCAPED_UNICODE);
  exit;
}

function jsonOku(string $yol): ?array {
  $ham = @file_get_contents($yol);
  $veri = is_string($ham) ? json_decode($ham, true) : null;
  return is_array($veri) ? $veri : null;
}

$tur = $_GET['tur'] ?? '';
if ($tur !== 'urun' && $tur !== 'haber') cevap(400, ['hata' => 'tur']);

$klasor = __DIR__ . '/sayac-veri';
$dosya = "$klasor/$tur.json";
// İlk kullanımda (ya da dosya bozulursa) eski veritabanından aktarılan sayılardan başlar.
$oku = fn(): array => jsonOku($dosya) ?? (jsonOku(__DIR__ . '/assets/sayac-baslangic.json')[$tur] ?? []);

$yontem = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($yontem === 'GET') cevap(200, (object) $oku(), 'public, max-age=300');
if ($yontem !== 'POST') cevap(405, ['hata' => 'yontem']);
if (!in_array($_SERVER['HTTP_SEC_FETCH_SITE'] ?? 'same-origin', ['same-origin', 'none'], true)) cevap(403, ['hata' => 'kaynak']);

$id = $_POST['id'] ?? '';
$kimlikler = jsonOku(__DIR__ . '/assets/sayac-kimlikler.json')[$tur] ?? [];
if (!is_string($id) || $id === '' || !in_array($id, $kimlikler, true)) cevap(404, ['sayi' => null]);

if (!is_dir($klasor)) {
  @mkdir($klasor, 0755);
  @file_put_contents("$klasor/.htaccess", "Require all denied\n");
}
$kilit = @fopen("$klasor/kilit", 'c');
if (!$kilit || !flock($kilit, LOCK_EX)) cevap(503, ['sayi' => null]);
$sayilar = $oku();
$sayilar[$id] = (int) ($sayilar[$id] ?? 0) + 1;
$gecici = "$dosya.yeni";
$tamam = @file_put_contents($gecici, json_encode($sayilar, JSON_UNESCAPED_UNICODE)) !== false && @rename($gecici, $dosya);
flock($kilit, LOCK_UN);
cevap($tamam ? 200 : 503, ['sayi' => $tamam ? $sayilar[$id] : null]);
