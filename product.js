// ============================================================
// TeknoVersus — ürün detay sayfası motoru
// Her ürün sayfası (urun/*.html) bu dosyayı shared.js'den SONRA yükler ve
// öncesinde şu değişkeni tanımlar:
//   const PRODUCT_ID = 's4';
// Sayfadaki statik (SEO için önceden oluşturulmuş) içeriği değiştirmez;
// sadece görüntülenme sayısı, favori durumu ve fiyat grafiğini canlandırır.
// ============================================================

let pdFavorites = [];
let pdChart = null;

function pdScoreColor(s){
  const css = getComputedStyle(document.documentElement);
  if(s>=70) return css.getPropertyValue('--good').trim();
  if(s>=40) return css.getPropertyValue('--mid').trim();
  return css.getPropertyValue('--bad').trim();
}

function pdHeartIcon(filled){
  return filled
    ? `<svg viewBox="0 0 24 24" fill="#B23A5C" style="width:16px;height:16px;vertical-align:-3px;margin-right:5px;"><path d="M12 21s-7.2-4.6-10-9.1C.4 8.6 1.8 5 5.4 4.2 7.7 3.7 10 4.8 12 7c2-2.2 4.3-3.3 6.6-2.8C22.2 5 23.6 8.6 22 11.9 19.2 16.4 12 21 12 21z"/></svg>`
    : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" style="width:16px;height:16px;vertical-align:-3px;margin-right:5px;"><path d="M12 21s-7.2-4.6-10-9.1C.4 8.6 1.8 5 5.4 4.2 7.7 3.7 10 4.8 12 7c2-2.2 4.3-3.3 6.6-2.8C22.2 5 23.6 8.6 22 11.9 19.2 16.4 12 21 12 21z"/></svg>`;
}

function pdUpdateFavBtn(btn, isFav){
  btn.innerHTML = pdHeartIcon(isFav) + (isFav ? 'Favorilerde' : 'Favorilere Ekle');
  btn.classList.toggle('btn-dark', isFav);
  btn.classList.toggle('btn-outline', !isFav);
}

// Grafik kütüphanesi (200 KB) yalnızca fiyat geçmişi varsa ve grafik ekrana yaklaşınca yüklenir (29 Aralık 2026).
function grafikHazir(kutu){
  const yukle = () => window.Chart ? Promise.resolve(true) : new Promise(r => {
    const s = document.createElement('script'); s.src = '/assets/vendor/chart-4.4.1.min.js';
    s.onload = () => r(!!window.Chart); s.onerror = () => { if(kutu) kutu.style.display = 'none'; r(false); }; document.head.appendChild(s);
  });
  if(!('IntersectionObserver' in window) || !kutu) return yukle();
  return new Promise(r => { const g = new IntersectionObserver(e => { if(e.some(x => x.isIntersecting)){ g.disconnect(); yukle().then(r); } }, { rootMargin: '300px' }); g.observe(kutu); });
}

async function initProductPage(){
  const products = await loadSharedProducts();
  const p = products.find(x => x.id === PRODUCT_ID);
  if(!p) return;

  const scores = computeScores(products);
  pdFavorites = await getFavorites();

  await trackRecentlyViewed(PRODUCT_ID);
  await renderRecentlyViewedInto('recentlyViewedStrip', products, PRODUCT_ID);

  const count = await incrementViews(PRODUCT_ID);
  const vEl = document.getElementById('viewCountLabel');
  if(vEl && count != null && count > 0) vEl.textContent = ' · ' + count + ' görüntülenme';

  const favBtn = document.getElementById('favBtn');
  if(favBtn){
    pdUpdateFavBtn(favBtn, pdFavorites.includes(PRODUCT_ID));
    favBtn.addEventListener('click', async () => {
      const idx = pdFavorites.indexOf(PRODUCT_ID);
      if(idx >= 0) pdFavorites.splice(idx, 1); else pdFavorites.push(PRODUCT_ID);
      await saveFavorites(pdFavorites);
      pdUpdateFavBtn(favBtn, pdFavorites.includes(PRODUCT_ID));
    });
  }

  const s = scores[PRODUCT_ID];
  // Performans puanı (fiyattan bağımsız) — statik sayfadaki değeri güncel veriyle tazeler
  try{
    const ps = typeof computePerfScores === 'function' ? computePerfScores(products)[PRODUCT_ID] : null;
    const perfEl = document.getElementById('perfPill');
    if(perfEl && ps != null){ perfEl.textContent = 'Teknik performans: ' + ps + '/100'; perfEl.style.background = pdScoreColor(ps) + '22'; perfEl.style.color = pdScoreColor(ps); }
  }catch(e){}
  const scoreEl = document.getElementById('scorePill');
  if(scoreEl && s != null){
    scoreEl.textContent = 'Fiyat/Performans: ' + s + '/100';
    scoreEl.style.background = pdScoreColor(s) + '22';
    scoreEl.style.color = pdScoreColor(s);
    scoreEl.style.display = 'inline-block';
  }

  // Yalnızca kaydedilmiş GERÇEK fiyat geçmişi varsa grafik gösterilir
  // (simüle edilmiş eğri 7 Ekim 2026'da kaldırıldı — bkz. shared.js getPriceHistory).
  const hist = await getPriceHistory(p);
  const canvas = document.getElementById('priceChart');
  const noteEl = document.getElementById('chartNote');
  const chartWrap = canvas ? canvas.closest('.chart-wrap') : null;
  if(chartWrap) chartWrap.style.display = hist ? '' : 'none';
  if(noteEl && hist) noteEl.textContent = 'Gerçek fiyat geçmişi — TeknoVersus tarafından haftalık kaydedilen fiyat verisine dayanır.';
  if(hist && canvas) grafikHazir(chartWrap).then(hazir => {
    if(!hazir) return;
    const color = colorFor(p.cat);
    const ctx = canvas.getContext('2d');
    pdChart = new Chart(ctx, {
      type: 'line',
      data: { labels: hist.labels, datasets: [{ label: `Fiyat (${hist.currency})`, data: hist.data, borderColor: color, backgroundColor: color + '22', fill: true, tension: .3, pointRadius: 2 }] },
      options: {
        maintainAspectRatio: false,
        responsive: true,
        plugins: { legend: { display: false } },
        scales: { y: { ticks: { callback: v => hist.currency + v, font: { size: 10 } } }, x: { ticks: { font: { size: 10 } } } }
      }
    });
  });

  // Artı / eksi kutusu — kategori ortalamasına göre veriden hesaplanır
  const catProducts = products.filter(x => x.cat === p.cat);
  const { pros, cons } = prosConsFor(p, catProducts);
  const pcEl = document.getElementById('prosConsBox');
  if(pcEl && (pros.length || cons.length)){
    pcEl.innerHTML = `<div class="proscons">
      <div class="col pros"><h4>Artılar</h4><ul>${pros.length ? pros.map(x=>`<li>${x}</li>`).join('') : '<li>Belirgin bir öne çıkan yön yok</li>'}</ul></div>
      <div class="col cons"><h4>Eksiler</h4><ul>${cons.length ? cons.map(x=>`<li>${x}</li>`).join('') : '<li>Belirgin bir zayıf yön yok</li>'}</ul></div>
    </div>`;
  }

  // Benzer ürünler kutucuklarındaki görüntülenme sayılarını canlandır
  document.querySelectorAll('.similar-card[data-id]').forEach(async el => {
    const id = el.getAttribute('data-id');
    const v = await getViews(id);
    const sEl = el.querySelector('.v');
    if(sEl) sEl.textContent = v ? v + ' görüntülenme' : '';
  });

}

// Yorum ve puan formu 27 Aralık 2026'da kapatıldı (KVKK 9: takma ad ve metin yurt dışına aktarılıyordu).

document.addEventListener('DOMContentLoaded', initProductPage);
document.addEventListener('DOMContentLoaded', () => renderCookieBanner('../gizlilik-politikasi.html'));
