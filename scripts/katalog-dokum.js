// Supabase'deki ürün ve haber kayıtlarını salt okunur olarak indirip dokum/ klasörüne yazar.
// .github/workflows/katalog-dokum.yml tarafından çalıştırılır; siteye ve veritabanına yazmaz.
const fs = require('fs');
const URL = process.env.SUPABASE_URL || 'https://qsetmleywkhjcntajphx.supabase.co';
const KEY = process.env.SUPABASE_KEY || 'sb_publishable_z74ZnvDgMWR7JzQDezgdqg_G_eh3e5B';
const H = { apikey: KEY, Authorization: 'Bearer ' + KEY };
async function all(table, select, extra = '') {
  const out = [];
  for (let o = 0; ; o += 1000) {
    const r = await fetch(`${URL}/rest/v1/${table}?select=${select}${extra}&order=id&offset=${o}&limit=1000`, { headers: H });
    if (!r.ok) throw new Error(table + ' ' + r.status + ' ' + await r.text());
    const rows = await r.json(); out.push(...rows);
    if (rows.length < 1000) break;
  }
  return out;
}
(async () => {
  fs.mkdirSync('dokum', { recursive: true });
  const products = await all('products', '*');
  fs.writeFileSync('dokum/products.json', JSON.stringify(products));
  const news = await all('news', 'id,title,cat,date,related_product_id,deleted,claim_status,published_at');
  fs.writeFileSync('dokum/news.json', JSON.stringify(news));
  fs.writeFileSync('dokum/zaman.txt', new Date().toISOString() + `\nproducts=${products.length} news=${news.length}\n`);
  console.log('ürün', products.length, 'haber', news.length);
})().catch(e => { console.error(e); process.exit(1); });
