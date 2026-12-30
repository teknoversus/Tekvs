// Otomatik artı/eksi maddelerinin okunur ve adil olması (30 Aralık 2026).
// - Kulaklık yalnızca kendi yapısındaki modellerle kıyaslanır (kulak içi 5 g ile kulak üstü 250 g'ın ortalaması anlamsız).
// - Aynı bilginin iki alanı ("Ağırlık (g)" / "Ürünün Ağırlığı (g)") tek madde olur.
// - "Pil Ömrü (Kulaklık)" gibi parantezi birim olmayan alanlarda değer "10 saat" yazılır ("10 Kulaklık" değil).
const agirlik = p => { const s = (p && p.specs) || {}; const n = parseFloat(String(s['Ürünün Ağırlığı (g)'] || s['Ağırlık (g)'] || '').replace(',', '.')); return n > 0 ? n : null; };
const KULAK_ICI_UST_SINIR = 25; // gram; TWS teki 3-15 g, kulak üstü modeller 100 g üzeri
function kulaklikYapisi(p){
  const n = p && p.cat === 'Kulaklık' ? agirlik(p) : null;
  return n == null ? null : n < KULAK_ICI_UST_SINIR ? 'ici' : 'ustu';
}
const YAPI_ADI = { ici: 'kulak içi modellerin', ustu: 'kulak üstü modellerin' };
// Ürünün adil kıyas grubu. Yapısı bilinmeyen kulaklıkta grup yoktur (kıyas yapılmaz).
function kiyasGrubu(p, liste){
  if(!p || p.cat !== 'Kulaklık') return liste;
  const y = kulaklikYapisi(p);
  return y ? liste.filter(x => kulaklikYapisi(x) === y) : [];
}
function alanlariAyikla(p){
  const s = { ...(p.specs || {}) };
  Object.keys(s).forEach(k => { if(/kamera.*\(mp\)/i.test(k)) delete s[k]; });
  if(s['Ürünün Ağırlığı (g)'] && s['Ağırlık (g)']) delete s['Ağırlık (g)'];
  if(s['Pil Ömrü (Kulaklık)'] && s['Pil (saat)']) delete s['Pil (saat)'];
  if(s['Pil Ömrü (Kulaklık)'] && s['Pil Ömrü (Kutu ile Toplam)'] && parseFloat(s['Pil Ömrü (Kulaklık)']) === parseFloat(s['Pil Ömrü (Kutu ile Toplam)'])) delete s['Pil Ömrü (Kutu ile Toplam)'];
  return { ...p, specs: s };
}
function maddeDuzelt(t, yapi){
  let m = String(t);
  if(/\(\s*[\d.,]+ Kulaklık\)/.test(m)) m = m.replace(/^Pil ömrü/, 'Tek şarjla pil ömrü').replace(/ Kulaklık\)/, ' saat)');
  if(/\(\s*[\d.,]+ Kutu ile Toplam\)/.test(m)) m = m.replace(/^Pil ömrü/, 'Kutuyla toplam pil ömrü').replace(/ Kutu ile Toplam\)/, ' saat)');
  if(yapi) m = m.replace(/kategori ortalama/i, (x, i) => { const y = `${YAPI_ADI[yapi]} ortalama`; return i === 0 ? y.charAt(0).toLocaleUpperCase('tr-TR') + y.slice(1) : y; });
  return m;
}
const tekil = l => { const g = new Set(); return l.filter(x => { const k = x.toLocaleLowerCase('tr-TR'); return !g.has(k) && g.add(k); }); };
// asil: shared.js'teki prosConsFor
function artiEksiKur(asil){
  return (p, liste) => {
    const r = asil(alanlariAyikla(p), kiyasGrubu(p, liste)), y = kulaklikYapisi(p);
    return { pros: tekil((r.pros || []).map(t => maddeDuzelt(t, y))), cons: tekil((r.cons || []).map(t => maddeDuzelt(t, y))) };
  };
}
module.exports = { artiEksiKur, kiyasGrubu, kulaklikYapisi, YAPI_ADI };
