// ============================================================
// TeknoVersus — Fiyat geçmişi anlık görüntüsü.
// GitHub Actions'ta haftalık zamanlanmış çalışır (bkz. price-snapshot.yml).
// Her ürünün O ANKİ fiyatını price_history tablosuna bir satır olarak
// kaydeder. Aynı gün tekrar çalışırsa (unique constraint sayesinde)
// sessizce günceller, mükerrer satır oluşturmaz.
// ============================================================
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://qsetmleywkhjcntajphx.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_KEY || 'sb_publishable_z74ZnvDgMWR7JzQDezgdqg_G_eh3e5B';

async function sbFetch(path, options = {}) {
  const res = await fetch(`${SUPABASE_URL}${path}`, {
    ...options,
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, 'Content-Type': 'application/json', ...(options.headers || {}) }
  });
  return res;
}

// 6 Aralık 2026: price_history'ye artık doğrudan (anonim anahtarla) yazılmıyor.
// Fiyatlar sunucuda, products tablosundaki "Fiyat (₺)" alanından okunup
// record_price_snapshot() RPC'si ile kaydediliyor. Böylece kimse fiyat
// geçmişine uydurma bir değer ekleyemiyor.
async function main(){
  console.log('→ Fiyat anlık görüntüsü alınıyor (record_price_snapshot)...');
  const res = await sbFetch('/rest/v1/rpc/record_price_snapshot', { method: 'POST', body: '{}' });
  const text = await res.text().catch(() => '');
  if(!res.ok){
    console.error(`HATA: Kayıt başarısız (HTTP ${res.status}): ${text}`);
    process.exit(1);
  }
  console.log(`✓ ${text} ürün için fiyat anlık görüntüsü kaydedildi (${new Date().toISOString().slice(0,10)}).`);
}

main().catch(err => { console.error('HATA:', err.message); process.exit(1); });
