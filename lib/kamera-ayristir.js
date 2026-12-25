// Telefon kamera verisini tek MP satırından ayrı alanlara çevirir (25 Aralık 2026).
// Öncelik elle/resmî kaynaktan girilmiş alanlardadır ("Ultra Geniş Kamera (MP)" vb.).
// "Kamera (MP)" metni yalnızca rolleri AÇIKÇA yazıyorsa ("200 MP ana + 50 MP ultra geniş") ayrıştırılır;
// "50 MP + 8 MP + 2 MP" gibi rolsüz dizide ana kamera (ilk değer) alınır, diğerlerinin rolü TAHMİN EDİLMEZ.
const { sayi } = require('./ozellik-normal');
const { specValueMissing } = require('./spec-utils');
const ALAN = {
  main_camera_mp: 'Ana Kamera (MP)', ultrawide_camera_mp: 'Ultra Geniş Kamera (MP)', telephoto_camera_mp: 'Telefoto Kamera (MP)',
  second_telephoto_camera_mp: '2. Telefoto Kamera (MP)', macro_camera_mp: 'Makro Kamera (MP)', front_camera_mp: 'Ön Kamera (MP)',
  optical_zoom: 'Optik Yakınlaştırma', digital_zoom: 'Dijital Yakınlaştırma', sensor_size: 'Ana Kamera Sensörü', aperture: 'Ana Kamera Diyaframı',
  ois: 'Optik Sabitleme (OIS)', eis: 'Elektronik Sabitleme (EIS)', video_resolution: 'En Yüksek Video', video_fps: 'Video Kare Hızı (fps)', slow_motion: 'Ağır Çekim', camera_count: 'Arkaya Bakan Kamera Sayısı'
};
const SAYISAL = new Set(['main_camera_mp','ultrawide_camera_mp','telephoto_camera_mp','second_telephoto_camera_mp','macro_camera_mp','front_camera_mp','video_fps','camera_count']);
function kamera(p){
  const s = (p && p.specs) || {}, o = {};
  for(const a in ALAN){ const v = s[ALAN[a]]; o[a] = specValueMissing(v) ? null : SAYISAL.has(a) ? sayi(v) : v; }
  const ham = String(s['Kamera (MP)'] || ''), par = ham.split('+').map(x => x.trim()).filter(x => /\d/.test(x));
  if(par.length && o.main_camera_mp == null) o.main_camera_mp = sayi(par[0]);
  par.forEach(x => {
    const n = sayi(x), t = x.toLocaleLowerCase('tr-TR');
    if(/ultra ?geniş/.test(t)){ if(o.ultrawide_camera_mp == null) o.ultrawide_camera_mp = n; }
    else if(/telefoto|periskop/.test(t)){ if(o.telephoto_camera_mp == null) o.telephoto_camera_mp = n; else if(o.telephoto_camera_mp !== n && o.second_telephoto_camera_mp == null) o.second_telephoto_camera_mp = n; }
    else if(/makro/.test(t) && o.macro_camera_mp == null) o.macro_camera_mp = n;
  });
  const v = String(s['Video'] || '').match(/(\d+(?:[.,]\d)?K|\d{3,4}p)\s*(\d{2,3})?/i);
  if(v){ if(o.video_resolution == null) o.video_resolution = v[1]; if(o.video_fps == null && v[2]) o.video_fps = +v[2]; }
  o.parca = par.length; o.ham = ham;
  return o;
}
// Karşılaştırma tablosu için: iki telefondan birinde yalnız ana kamera, diğerinde bütün dizi yazıyorsa
// ikisi de aynı satırlara ("Ana Kamera (MP)", "Diğer Arka Kameralar") bölünür.
function tabloyaBol(p){
  if(!p || p.cat !== 'Telefon' || specValueMissing((p.specs || {})['Kamera (MP)'])) return p;
  const k = kamera(p), specs = {};
  Object.keys(p.specs).forEach(a => {
    if(a !== 'Kamera (MP)'){ specs[a] = p.specs[a]; return; }
    if(specValueMissing(p.specs['Ana Kamera (MP)']) && k.main_camera_mp != null) specs['Ana Kamera (MP)'] = String(k.main_camera_mp);
    if(k.ultrawide_camera_mp != null && !p.specs[ALAN.ultrawide_camera_mp]) specs[ALAN.ultrawide_camera_mp] = String(k.ultrawide_camera_mp);
    if(k.telephoto_camera_mp != null && !p.specs[ALAN.telephoto_camera_mp]) specs[ALAN.telephoto_camera_mp] = String(k.telephoto_camera_mp);
    const roluBelli = k.ultrawide_camera_mp != null || k.telephoto_camera_mp != null;
    if(k.parca > 1 && !roluBelli) specs['Diğer Arka Kameralar'] = k.ham.split('+').slice(1).map(x => x.trim()).join(' + ');
  });
  return Object.assign(Object.create(Object.getPrototypeOf(p)), p, { specs });
}
module.exports = { kamera, tabloyaBol, ALAN };
