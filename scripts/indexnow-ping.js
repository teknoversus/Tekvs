// ============================================================
// TeknoVersus — IndexNow bildirimi (Bing, Yandex, Seznam...).
//
// deploy.yml, FTP yüklemesi ve canlı doğrulama BİTTİKTEN sonra çalıştırır.
// Yalnızca önceki yayına göre eklenen, değişen veya silinen adresleri gönderir;
// listeyi build sırasında lib/sitemap-lastmod.js yazar (lib/indexnow-kuyruk.json).
// 22 Aralık 2026'ya kadar her build'de sitemap'in tamamı, üstelik dosyalar
// yüklenmeden önce gönderiliyordu. Google IndexNow kullanmaz.
// ============================================================
const fs = require('fs');
const path = require('path');

const HOST = 'teknoversus.com.tr';
const KEY = process.env.INDEXNOW_KEY || 'ff24f614b05803dd642f59025f1a75a2';
const EN_FAZLA = 10000; // protokolün istek başına sınırı

async function pingIndexNow(urls){
  if(!urls.length){ console.log('→ IndexNow: değişen adres yok, bildirim gönderilmedi.'); return; }
  const body = { host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList: urls.slice(0, EN_FAZLA) };
  try{
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(body)
    });
    if(res.ok) console.log(`✓ IndexNow: ${body.urlList.length} adres bildirildi (HTTP ${res.status}).`);
    else console.warn(`UYARI: IndexNow isteği başarısız (HTTP ${res.status}): ${await res.text().catch(() => '')}`);
  }catch(e){
    console.warn('UYARI: IndexNow isteği atılamadı:', e.message);
  }
}

if(require.main === module){
  const f = path.join(__dirname, '..', 'lib', 'indexnow-kuyruk.json');
  const rels = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : [];
  pingIndexNow(rels.map(r => `https://${HOST}/${r}`));
}

module.exports = { pingIndexNow };
