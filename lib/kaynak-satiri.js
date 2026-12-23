// Ürün ve karşılaştırma sayfalarında "Kaynak ve son kontrol" bölümü (23 Aralık 2026).
// Kontrol tarihi yalnızca kayıtta gerçekten varsa yazılır ('Doğrulama Tarihi' / 'Doğrulama Kaynağı',
// build.js rowToProduct → p.kontrol). Yoksa yalnızca kaydın son değişim tarihi verilir.
const { AYLAR } = require('./page-tools');
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const gun = v => { const s = String(v || '').slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? `<time datetime="${s}">${+s.slice(8, 10)} ${AYLAR[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}</time>` : ''; };

function satir(p){
  const k = p.kontrol || {}, t = gun(k.tarih);
  if(t && k.kaynak){
    let kaynak = esc(k.kaynak);
    if(/^https?:\/\//.test(k.kaynak)){
      try{ kaynak = `<a href="${esc(k.kaynak)}" target="_blank" rel="nofollow noopener noreferrer">${esc(new URL(k.kaynak).hostname.replace(/^www\./, ''))}</a>`; }catch(e){}
    }
    const ne = p.cat === 'Telefon' ? 'ölçü ve ağırlık bilgileri' : 'model bilgileri';
    return `<strong>${esc(p.name)}:</strong> ${ne} ${kaynak} kaynağıyla karşılaştırıldı. Son kontrol: ${t}.`;
  }
  const d = gun(p.updatedAt);
  return `<strong>${esc(p.name)}:</strong> ${d ? `kayıt son olarak ${d} tarihinde değişti; ` : ''}kaynak kontrol tarihi henüz kayıtlı değil.`;
}
function kaynakBolumu(urunler, { baslik = true } = {}){
  return `<section id="kaynak" style="margin:20px 0;">
  ${baslik ? '<h2 style="font-size:15px;margin:0 0 8px;">Kaynak ve son kontrol</h2>\n  ' : ''}<ul class="data-date" style="line-height:1.7;margin:0 0 6px;padding-left:20px;">
${urunler.map(p => `    <li>${satir(p)}</li>`).join('\n')}
  </ul>
  <p class="data-date">Doğrulanamayan değerler tahminle doldurulmaz, boş bırakılır. Yanlış bir bilgi görürseniz <a href="../iletisim.html">bize yazın</a>.</p>
</section>`;
}
module.exports = { kaynakBolumu };
