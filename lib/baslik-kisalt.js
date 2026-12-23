// İndekslenen sayfalarda 65 karakteri aşan <title> metnini kısaltır (23 Aralık 2026).
// Yalnızca <title> değişir; H1, og:title ve içerik aynı kalır. İki sayfanın başlığı aynı olacaksa
// uzun hâli korunur. Tüm noindex kararlarından sonra, lastmod hesabından önce çalışır.
const fs = require('fs');
const path = require('path');
const SINIR = 65;
const coz = s => s.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const uz = s => coz(s).length;

// Sırayla denenir; ilk sığan kazanır, hiçbiri sığmazsa en kısası alınır.
const KALIPLAR = [
  [/ Fiyatı [\d.]+ ₺ ve Özellikleri$/, [' Fiyatı ve Özellikleri', ' Fiyatı', '']],
  [/ Özellikleri ve Yerine Alınacak Modeller$/, [' Özellikleri ve Alternatifleri', ' Özellikleri', '']],
  [/ İncelemesi: Alınır mı\? Artılar ve Eksiler$/, [' İncelemesi: Alınır mı?', ' İncelemesi']],
  [/ - Fiyatları ve Karşılaştırması (\d{4})$/, [' ve Fiyatları $1', ' $1']],
  [/, Fiyat ve Karşılaştırma (\d{4})$/, [' ve Fiyatları $1', ' $1']],
  [/ Karşılaştırması$/, ['']],
  [/: Hangisi Daha İyi\?$/, ['']],
];
function adaylar(govde){
  const out = [];
  for(const [re, yeni] of KALIPLAR) if(re.test(govde)) yeni.forEach(y => out.push(govde.replace(re, y)));
  // "Konu - En İyi Konu 2026" gibi kendini tekrarlayan başlıklar ve iki parçalı haber başlıkları
  // anlamlı ilk parçada bitirilir (kelime ortasından kesilmez).
  for(const ayrac of [' - ', ': ', '? ', ', ']){
    const i = govde.indexOf(ayrac, ayrac === ' - ' ? 20 : 30);
    if(i < 0) continue;
    const parca = govde.slice(0, i);
    const soru = ayrac === '? ' || (/\?$/.test(govde) && /(^|\s)(Neden|Nasıl|Nedir|Hangi)/i.test(parca));
    out.push(parca + (soru ? '?' : ''));
  }
  return out;
}
function kisalt(title){
  if(uz(title) <= SINIR) return title;
  const m = title.match(/^([\s\S]*?)\s*\|\s*TeknoVersus(?: Haberler)?\s*$/);
  const govde = (m ? m[1] : title).trim();
  const marka = ' | TeknoVersus';
  if(uz(govde + marka) <= SINIR && m) return govde + marka;
  if(uz(govde) <= SINIR) return govde;
  const a = adaylar(govde).map(s => s.trim()).filter(s => uz(s) >= 12);
  const sigan = a.find(s => uz(s) <= SINIR);
  return sigan || a.sort((x, y) => uz(x) - uz(y))[0] || govde;
}
function applyTitleLimit({ rootDir }){
  const sayfalar = [];
  const gez = (dir, derin) => fs.readdirSync(dir, { withFileTypes: true }).forEach(e => {
    if(e.isDirectory()){ if(derin === 0 && !/^(\.|node_modules|lib|scripts|docs|assets|sql|supabase)/.test(e.name)) gez(path.join(dir, e.name), 1); return; }
    if(!e.name.endsWith('.html')) return;
    const f = path.join(dir, e.name), html = fs.readFileSync(f, 'utf8');
    if(/<meta name="robots" content="[^"]*noindex/i.test(html)) return;
    const m = html.match(/<title>([\s\S]*?)<\/title>/); if(m) sayfalar.push({ f, eski: m[1].trim() });
  });
  gez(rootDir, 0);
  sayfalar.forEach(s => { s.yeni = kisalt(s.eski); });
  const say = {}; sayfalar.forEach(s => { say[s.yeni] = (say[s.yeni] || 0) + 1; });
  let n = 0, uzun = 0, cakisma = 0;
  sayfalar.forEach(s => {
    if(s.yeni !== s.eski && say[s.yeni] > 1){ cakisma++; s.yeni = s.eski.replace(/\s*\|\s*TeknoVersus(?: Haberler)?\s*$/, ''); }
    if(uz(s.yeni) > SINIR) uzun++;
    if(s.yeni === s.eski) return;
    const html = fs.readFileSync(s.f, 'utf8');
    fs.writeFileSync(s.f, html.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${s.yeni}</title>`)); n++;
  });
  console.log(`→ Başlık uzunluğu: ${n} başlık kısaltıldı, ${cakisma} çakışma önlendi, ${uzun} başlık hâlâ ${SINIR} karakterin üstünde.`);
}
module.exports = { applyTitleLimit, kisalt };
