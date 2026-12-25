// Ürün ve karşılaştırma sayfalarındaki ortak küçük araçlar:
// sayfa içi hızlı geçiş menüsü, "yalnızca farklı özellikler" düğmesi ve
// veri tarihi satırı. (3 Aralık 2026)
const AYLAR = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];

// (Artık sayfada kullanılmıyor: her yayında değişen derleme günü "sahte tazelik"
// olurdu. Bkz. dataDateLine.)
function buildDateParts(){
  const p = new Intl.DateTimeFormat('en-GB', { timeZone:'Europe/Istanbul', day:'numeric', month:'numeric', year:'numeric' })
    .formatToParts(new Date()).reduce((o,x)=>(o[x.type]=x.value,o),{});
  const iso = `${p.year}-${String(p.month).padStart(2,'0')}-${String(p.day).padStart(2,'0')}`;
  return { iso, text: `${+p.day} ${AYLAR[+p.month-1]} ${p.year}` };
}

// Sayfa sonu kaynak/güncelleme satırı. "Son güncelleme" yalnızca ürün kaydının
// GERÇEK değişim zamanı (products.updated_at — bkz. migration_products_updated_at.sql)
// varsa yazılır; karşılaştırmada iki üründen yenisi alınır. Sütun yoksa tarih yazılmaz.
function dataDateLine(updatedList){
  const iso = (updatedList || []).map(v => String(v || '').slice(0, 10))
    .filter(v => /^\d{4}-\d{2}-\d{2}$/.test(v)).sort().pop();
  const tarih = iso ? `Son güncelleme: <time datetime="${iso}">${+iso.slice(8,10)} ${AYLAR[+iso.slice(5,7)-1]} ${iso.slice(0,4)}</time>. ` : '';
  return `<p class="data-date">${tarih}Teknik özellikler üreticilerin resmi kaynaklarından alınır; doğrulanamayan değerler tahminle doldurulmaz, boş bırakılır.</p>`;
}

// items: [[id, etiket], ...] — yalnızca sayfada gerçekten bulunan bölümler verilmeli.
function jumpNav(items){
  const list = (items || []).filter(x => x && x[0] && x[1]);
  if(list.length < 2) return '';
  return `<nav class="jump-nav" aria-label="Sayfa içinde git">${list.map(([id, t]) => `<a href="#${id}">${t}</a>`).join('')}</nav>`;
}

// İki değer aynı anlama mı geliyor? Kurallar lib/ozellik-normal.js'te (tür, birim, eşdeğer yazımlar).
const { ayni } = require('./ozellik-normal');
const sameValue = (a, b, anahtar) => ayni(anahtar || '', a, b);

const DIFF_TOGGLE = `<label class="diff-toggle"><input type="checkbox" data-diff-toggle> Yalnızca farklı özellikleri göster</label>`;
const DIFF_SCRIPT = `<script>document.querySelectorAll('[data-diff-toggle]').forEach(function(cb){cb.addEventListener('change',function(){var t=document.getElementById('teknikTablo');if(t)t.classList.toggle('only-diff',cb.checked);});});</script>`;

// Fotoğraf <img data-fb> yüklenemezse hemen ardındaki <span data-img-fb> SVG yedeğini açar (15 Aralık 2026).
// 24 Aralık 2026: tembel yüklenen ve sırası gelmemiş fotoğraf bozuk sanılıp çizime dönüyordu (telefon görünümü);
// artık önce aynı adres ayrı bir Image() ile denenir, yalnızca o da hata verirse çizime geçilir.
const IMG_FALLBACK_SCRIPT = `<script>(function(){function fb(t){if(!t||t.tagName!=='IMG'||t.dataset.fb===undefined||t.dataset.fbk)return;t.dataset.fbk='1';var u=t.getAttribute('src');if(!u)return yd(t);var p=new Image();p.onload=function(){if(t.naturalWidth===0){t.removeAttribute('srcset');t.loading='eager';t.src=u;}};p.onerror=function(){yd(t);};p.src=u;}function yd(t){var f=t.nextElementSibling;if(f&&f.hasAttribute('data-img-fb')){f.hidden=false;f.style.display='contents';}t.remove();}document.addEventListener('error',function(e){fb(e.target);},true);function sw(){var l=document.querySelectorAll('img[data-fb]');for(var i=0;i<l.length;i++){var t=l[i];if(t.complete&&t.naturalWidth===0&&t.currentSrc)fb(t);}}sw();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',sw);})();</script>`;

// Arama sonucunda yarım cümle kalmasın: 160 karaktere sığan tam cümleler, sığmıyorsa son tam sözcük.
function metaOzet(t){
  t = String(t || '').replace(/\s+/g, ' ').trim();
  if(t.length <= 160) return t;
  let o = '';
  for(const c of t.split(/(?<=[a-zçğıöşü0-9'"”)][.!?])\s+(?=[A-ZÇĞİÖŞÜ"0-9])/)){ if((o + ' ' + c).trim().length > 160) break; o = (o + ' ' + c).trim(); }
  return o.length >= 110 ? o : t.slice(0, 157).replace(/[\s,;:]+\S*$/, '') + '...';
}
module.exports = { metaOzet, AYLAR, IMG_FALLBACK_SCRIPT, buildDateParts, dataDateLine, jumpNav, sameValue, DIFF_TOGGLE, DIFF_SCRIPT };
