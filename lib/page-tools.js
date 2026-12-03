// Ürün ve karşılaştırma sayfalarındaki ortak küçük araçlar:
// sayfa içi hızlı geçiş menüsü, "yalnızca farklı özellikler" düğmesi ve
// veri tarihi satırı. (3 Aralık 2026)
const AYLAR = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];

// Build günü (İstanbul saatiyle). Sayfa her build'de canlı katalogdan yeniden
// üretildiği için bu tarih, sayfadaki verinin çekildiği gündür.
function buildDateParts(){
  const p = new Intl.DateTimeFormat('en-GB', { timeZone:'Europe/Istanbul', day:'numeric', month:'numeric', year:'numeric' })
    .formatToParts(new Date()).reduce((o,x)=>(o[x.type]=x.value,o),{});
  const iso = `${p.year}-${String(p.month).padStart(2,'0')}-${String(p.day).padStart(2,'0')}`;
  return { iso, text: `${+p.day} ${AYLAR[+p.month-1]} ${p.year}` };
}

function dataDateLine(){
  const d = buildDateParts();
  return `<p class="data-date">Veriler <time datetime="${d.iso}">${d.text}</time> itibarıyla katalogdan derlendi. Teknik özellikler üreticilerin resmi kaynaklarından alınır; doğrulanamayan değerler tahminle doldurulmaz, boş bırakılır.</p>`;
}

// items: [[id, etiket], ...] — yalnızca sayfada gerçekten bulunan bölümler verilmeli.
function jumpNav(items){
  const list = (items || []).filter(x => x && x[0] && x[1]);
  if(list.length < 2) return '';
  return `<nav class="jump-nav" aria-label="Sayfa içinde git">${list.map(([id, t]) => `<a href="#${id}">${t}</a>`).join('')}</nav>`;
}

// İki değer aynı mı? (biçim farklarını yok sayar: "8.0" = "8", büyük/küçük harf, boşluk)
function sameValue(a, b){
  const n = v => String(v == null ? '' : v).trim().toLowerCase().replace(/\s+/g,' ').replace(/^(\d+)\.0+$/, '$1');
  return n(a) !== '' && n(a) === n(b);
}

const DIFF_TOGGLE = `<label class="diff-toggle"><input type="checkbox" data-diff-toggle> Yalnızca farklı özellikleri göster</label>`;
const DIFF_SCRIPT = `<script>document.querySelectorAll('[data-diff-toggle]').forEach(function(cb){cb.addEventListener('change',function(){var t=document.getElementById('teknikTablo');if(t)t.classList.toggle('only-diff',cb.checked);});});</script>`;

module.exports = { buildDateParts, dataDateLine, jumpNav, sameValue, DIFF_TOGGLE, DIFF_SCRIPT };
