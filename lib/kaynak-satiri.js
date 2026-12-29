// Ürün ve karşılaştırma sayfalarında "Kaynak ve son kontrol" bölümü (23 Aralık 2026).
// Kontrol tarihi yalnızca kayıtta gerçekten varsa yazılır ('Doğrulama Tarihi' / 'Doğrulama Kaynağı',
// build.js rowToProduct → p.kontrol). Yoksa yalnızca kaydın son değişim tarihi verilir.
const { AYLAR } = require('./page-tools');
const puan = require('./puan');
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const gun = v => { const s = String(v || '').slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? `<time datetime="${s}">${+s.slice(8, 10)} ${AYLAR[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}</time>` : ''; };

function satir(p){
  const k = p.kontrol || {}, t = gun(k.tarih);
  const f = puan.fiyat(p), ft = gun(f.price_checked_at);
  const fiyat = f.price == null ? '' : ft ? ` Fiyat ${ft} tarihinde kontrol edildi${f.price_source ? ` (${esc(f.price_source)})` : ''}.` : ' Fiyatın kontrol tarihi kayıtlı değil, satın almadan önce güncel fiyata bakın.';
  if(t && k.link && k.alan) return `<strong>${esc(p.name)}:</strong> ${k.alan} özellik üreticinin <a href="${esc(k.link)}" target="_blank" rel="nofollow noopener noreferrer">resmî teknik özellik sayfasıyla</a> karşılaştırıldı. Son kontrol: ${t}.${fiyat}`;
  if(t && k.kaynak){
    let kaynak = esc(k.kaynak);
    if(/^https?:\/\//.test(k.kaynak)){
      try{
        // Bağlantı ürünün kendi sayfasına gidiyorsa bunu yaz; yalnızca markanın ana sayfası kayıtlıysa bağlantı verilmez.
        const u = new URL(k.kaynak), site = u.hostname.replace(/^www\./, '');
        const derin = u.pathname.split('/').filter(x => x && !/^[a-z]{2}(-[a-z]{2})?$/i.test(x)).length > 0;
        kaynak = derin ? `<a href="${esc(k.kaynak)}" target="_blank" rel="nofollow noopener noreferrer">${esc(site)} ürün sayfası</a>` : esc(site);
      }catch(e){}
    }
    const ne = p.cat === 'Telefon' ? 'ölçü ve ağırlık bilgileri' : 'model bilgileri';
    return `<strong>${esc(p.name)}:</strong> ${ne} ${kaynak} kaynağıyla karşılaştırıldı. Son kontrol: ${t}.${fiyat}`;
  }
  const d = gun(p.updatedAt);
  return `<strong>${esc(p.name)}:</strong> ${d ? `kayıt son olarak ${d} tarihinde değişti; ` : ''}kaynak kontrol tarihi henüz kayıtlı değil.${fiyat}`;
}
function kaynakBolumu(urunler, { baslik = true, editorlu = null, tur = '' } = {}){
  // tur: 'karşılaştırma' | 'inceleme'. Ürünler elde test edilmediği için bu her sayfada açıkça yazılır.
  const turSatiri = !tur ? '' : `
  <p class="data-date">İçerik türü: ${editorlu ? `teknik veriye dayalı ${tur}, editör yorumlu. Editör: <a href="../yazar/sinan-tanri.html">Sinan Tanrı</a>` : `ürün verisinden otomatik hazırlanan ${tur}`}. Ürünler elde test edilmedi.</p>`;
  return `<section id="kaynak" style="margin:20px 0;">
  ${baslik ? '<h2 style="font-size:15px;margin:0 0 8px;">Kaynak ve son kontrol</h2>\n  ' : ''}<ul class="data-date" style="line-height:1.7;margin:0 0 6px;padding-left:20px;">
${urunler.map(p => `    <li>${satir(p)}</li>`).join('\n')}
  </ul>${turSatiri}
  <p class="data-date">Doğrulanamayan değerler tahminle doldurulmaz, boş bırakılır. Bir yanlış mı gördünüz? <a href="../iletisim.html#hata">Hata bildirin</a>, düzeltme politikamız <a href="../yazar/sinan-tanri.html#duzeltme">yazar sayfasında</a>.</p>
</section>`;
}
module.exports = { kaynakBolumu };
