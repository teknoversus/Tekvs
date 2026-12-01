// ============================================================
// Doğrudan satılan reklam altyapısı (Aralık 2026).
// Ayar: lib/reklamlar.json. 'aktif' false iken her fonksiyon boş string döner:
// sayfada boş kutu, yer tutucu, CSS ya da script OLUŞMAZ.
// Tüm reklamlar "Reklam"/"Sponsorlu" etiketi taşır (Ticari Reklam Yönetmeliği
// md. 6: reklam editoryal içerikten açıkça ayırt edilmeli) ve bağlantılar
// rel="sponsored" ile işaretlenir. Reklamlar puan/sıralama üretimine hiç dokunmaz.
// ============================================================
const fs = require('fs');
const path = require('path');

let CFG = null;
function cfg(){
  if(CFG) return CFG;
  try{ CFG = JSON.parse(fs.readFileSync(path.join(__dirname, 'reklamlar.json'), 'utf8')); }
  catch(e){ CFG = { aktif: false, kampanyalar: [] }; }
  return CFG;
}
function esc(s){ return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function today(){ return new Date().toISOString().slice(0,10); }

// Verilen alan için yayında olan kampanya (yoksa null).
function campaignFor(slot, filter){
  const c = cfg();
  if(!c.aktif) return null;
  const d = today();
  return (c.kampanyalar || []).find(k => k && k.aktif && (k.alanlar||[]).includes(slot)
    && (!k.baslangic || k.baslangic <= d) && (!k.bitis || d <= k.bitis)
    && (!filter || filter(k))) || null;
}
function anyActive(){ const c = cfg(); return !!(c.aktif && (c.kampanyalar||[]).some(k => k && k.aktif)); }

const href = k => esc(k.url);
const rel = 'sponsored noopener';
const dataAttrs = (k, slot) => `data-ad="${esc(slot)}" data-kampanya="${esc(k.id)}"`;
const img = (k, base, w, h, eager) => k.gorsel
  ? `<img src="${esc(base + k.gorsel)}" alt="${esc(k.gorselAlt || k.baslik || k.marka)}" width="${w}" height="${h}" ${eager ? '' : 'loading="lazy" '}decoding="async" />` : '';

// Sayfa başına bir kez: stil + gösterim/tıklama sayacı (GA4). Kampanya yoksa boş.
function adHead(){
  if(!anyActive()) return '';
  return `<style id="tv-ad-css">
.tv-ad{position:relative;display:block;text-decoration:none;color:inherit;}
.tv-ad-tag{position:absolute;top:8px;left:8px;z-index:2;font:600 10px/1 Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#fff;background:rgba(0,0,0,.55);padding:4px 6px;border-radius:4px;}
.tv-ad-bb{border-radius:16px;overflow:hidden;margin:0 0 24px;background:#0f172a;}
.tv-ad-bb img{display:block;width:100%;height:auto;}
.tv-ad-tagline{display:block;font-size:11px;color:var(--ink-soft);margin:-18px 0 22px;text-align:right;}
.tv-ad-box{max-width:336px;margin:24px auto;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--surface);}
.tv-ad-box img{display:block;width:100%;height:auto;}
.tv-ad-box .tv-ad-b{padding:12px 14px;font-size:13.5px;line-height:1.45;}
.tv-ad-box .tv-ad-b b{display:block;font-size:15px;margin-bottom:4px;}
.tv-ad-spon{font:700 10px/1 Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-soft);background:#f5f5f4;border:1px solid var(--line);padding:3px 6px;border-radius:4px;margin-right:6px;}
.tv-ad-vitrin{position:relative;display:flex;align-items:center;gap:16px;border:1px solid #bfdbfe;background:linear-gradient(90deg,#eff6ff,#fff);border-radius:14px;padding:18px 18px 16px;margin:18px 0;}
.tv-ad-vitrin .t{flex:1;font-size:13.5px;line-height:1.5;}
.tv-ad-vitrin .t b{display:block;font-size:15px;margin-bottom:2px;}
.tv-ad-vitrin a{background:#1d4ed8;color:#fff;font-weight:700;font-size:14px;padding:11px 15px;border-radius:10px;text-decoration:none;white-space:nowrap;}
.tv-ad-vitrin .tv-ad-tag{top:-9px;left:14px;background:#f5f5f4;color:#57534e;}
@media(max-width:600px){.tv-ad-vitrin{flex-direction:column;align-items:flex-start;}}
</style>
<script>
document.addEventListener('DOMContentLoaded',function(){
  var els=document.querySelectorAll('[data-ad]'); if(!els.length) return;
  function ev(n,e){ try{ if(window.gtag) gtag('event',n,{reklam_alani:e.getAttribute('data-ad'),kampanya:e.getAttribute('data-kampanya')}); }catch(_){} }
  els.forEach(function(e){ e.addEventListener('click',function(){ ev('reklam_tiklama',e); }); });
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){ es.forEach(function(x){ if(x.isIntersecting && x.intersectionRatio>=0.5){ ev('reklam_gosterim',x.target); io.unobserve(x.target);} }); },{threshold:[0.5]});
    els.forEach(function(e){ io.observe(e); });
  }
});
</script>`;
}

// Haberler başlığının altı: geniş banner (görsel 1200x300 önerilir).
function adBanner(slot, base = ''){
  const k = campaignFor(slot); if(!k) return '';
  return `<a class="tv-ad tv-ad-bb" href="${href(k)}" rel="${rel}" target="_blank" ${dataAttrs(k, slot)}><span class="tv-ad-tag">Reklam</span>${img(k, base, 1200, 300, true)}</a>
  <span class="tv-ad-tagline">${esc(k.marka)} reklamıdır</span>`;
}

// Haber akışı: haber kartıyla aynı düzende "Sponsorlu" kart. cardClass = akıştaki kart sınıfı.
function adNativeCard(slot, base = '', cardClass = 'nw-card'){
  const k = campaignFor(slot); if(!k) return '';
  return `      <a class="${cardClass} tv-ad" href="${href(k)}" rel="${rel}" target="_blank" ${dataAttrs(k, slot)}>
        <span class="nw-cimg"><span class="tv-ad-tag">Sponsorlu</span>${img(k, base, 640, 360)}</span>
        <span class="nw-meta"><span class="tv-ad-spon">Sponsorlu</span><b>${esc(k.marka)}</b></span>
        <span class="nw-ct">${esc(k.baslik)}</span>
        <span class="nw-cs">${esc(k.metin)}</span>
      </a>`;
}

// Haber metni içi kutu (336 genişlik).
function adBox(slot, base = ''){
  const k = campaignFor(slot); if(!k) return '';
  return `<a class="tv-ad tv-ad-box" href="${href(k)}" rel="${rel}" target="_blank" ${dataAttrs(k, slot)}><span class="tv-ad-tag">Reklam</span>${img(k, base, 672, 352)}<span class="tv-ad-b"><b>${esc(k.baslik)}</b>${esc(k.metin)}</span></a>`;
}

// Ürün sayfası: yalnızca kampanyanın markasına ait ürünlerde "Marka iş birliği" kutusu.
function adVitrin(slot, product){
  const name = String(product && product.name || '').toLocaleLowerCase('tr');
  const k = campaignFor(slot, c => c.vitrinMarkasi && name.startsWith(String(c.vitrinMarkasi).toLocaleLowerCase('tr')));
  if(!k) return '';
  return `<div class="tv-ad-vitrin" ${dataAttrs(k, slot)}><span class="tv-ad-tag">Marka iş birliği</span><div class="t"><b>${esc(k.marka)} resmi bilgileri</b>${esc(k.vitrinMetni || '')}</div><a href="${href(k)}" rel="${rel}" target="_blank">${esc(k.vitrinCta || 'Resmi mağazada gör')} →</a></div>`;
}

module.exports = { adHead, adBanner, adNativeCard, adBox, adVitrin, campaignFor, anyActive };
