/* TeknoVersus: çerez onayı (Google Consent Mode v2 + tercih paneli)
 * Her sayfada, reklam (adsbygoogle) scriptinden ÖNCE yüklenir.
 * - Varsayılan: istatistik ve reklam izinleri "denied".
 * - İstatistik ve reklam ayrı ayrı seçilir; seçenekler kapalı başlar, üç düğme aynı görünür (KVKK Çerez Rehberi).
 * - Google Analytics betiği HTML'de yoktur (lib/olcum-onay.js çıkarır); yalnızca istatistik onayı varsa buradan yüklenir.
 * - Reklam onayı yoksa AdSense'e kişiselleştirilmemiş reklam istenir.
 * - Tercih 12 ay saklanır, sonra yeniden sorulur. Altbilgideki "Çerez ayarları" ile her an değiştirilir.
 * Kayıt: tv_cookie_consent = '1' (ikisi) | '0' (hiçbiri) | 'a' (yalnız istatistik) | 'r' (yalnız reklam)
 */
(function(){
  if(window.tvConsent) return;
  var KEY = 'tv_cookie_consent', KEY_T = 'tv_cookie_consent_t', YIL = 365 * 864e5;
  var GA_ID = 'G-Q14VG0SB56';
  window.dataLayer = window.dataLayer || [];
  function gtag(){ window.dataLayer.push(arguments); }
  if(typeof window.gtag !== 'function') window.gtag = gtag;

  function get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function put(k, v){ try{ if(v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); }catch(e){} }
  function read(){
    var v = get(KEY);
    if(v !== '1' && v !== '0' && v !== 'a' && v !== 'r') return null;
    var t = Number(get(KEY_T));
    if(!t){ put(KEY_T, String(Date.now())); return v; } // eski kayıt: süre bugünden başlar
    if(Date.now() - t > YIL){ put(KEY, null); put(KEY_T, null); return null; }
    return v;
  }
  function write(v){ put(KEY, v); put(KEY_T, v == null ? null : String(Date.now())); }
  function istatistik(v){ return v === '1' || v === 'a'; }
  function reklam(v){ return v === '1' || v === 'r'; }
  function izinler(v){
    var r = reklam(v) ? 'granted' : 'denied';
    return { ad_storage:r, ad_user_data:r, ad_personalization:r, analytics_storage:istatistik(v) ? 'granted' : 'denied' };
  }

  var gaYuklendi = false;
  function gaYukle(){
    window['ga-disable-' + GA_ID] = false;
    if(gaYuklendi) return;
    gaYuklendi = true;
    var s = document.createElement('script');
    s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
  }
  // Onay geri alınınca birinci taraf ölçüm/reklam çerezlerini sil.
  function cerezSil(re){
    try{
      var h = location.hostname, alan = ['', '; domain=' + h, '; domain=.' + h.replace(/^www\./, '')];
      document.cookie.split(';').forEach(function(c){
        var ad = c.split('=')[0].trim();
        if(re.test(ad)) alan.forEach(function(d){ document.cookie = ad + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d; });
      });
    }catch(e){}
  }
  function uygula(v){
    // null = seçim yok. AB/BK ziyaretçisinde reklam iznini Google'ın kendi mesajı yönetir.
    (window.adsbygoogle = window.adsbygoogle || []).requestNonPersonalizedAds = reklam(v) ? 0 : 1;
    if(istatistik(v)) gaYukle();
    else { window['ga-disable-' + GA_ID] = true; cerezSil(/^_ga/); }
    if(v !== null && !reklam(v)) cerezSil(/^(__gads|__gpi|__eoi|_gcl)/);
  }

  var ilk = read();
  var def = izinler(null); def.wait_for_update = 500;
  gtag('consent', 'default', def);
  if(ilk !== null) gtag('consent', 'update', izinler(ilk));
  uygula(ilk);

  function removeBanner(){
    var el = document.querySelector('.cookie-banner');
    if(el && el.parentNode) el.parentNode.removeChild(el);
    release();
  }
  function set(v){
    write(v);
    gtag('consent', 'update', izinler(v));
    uygula(v);
    removeBanner();
  }

  function kok(){
    var d = (location.pathname.match(/\//g) || []).length - 1, p = '';
    for(var i = 0; i < d; i++) p += '../';
    return p;
  }

  function show(panelAcik){
    removeBanner();
    var simdi = read();
    var el = document.createElement('div');
    el.className = 'cookie-banner';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Çerez tercihleri');
    // z-index 75: karşılaştırma penceresinin (80) ve toast'un (100) altında kalır.
    el.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:75;max-width:820px;margin:0 auto;' +
      'background:#1c1917;color:#f5f5f4;border-radius:12px;padding:14px 16px;box-shadow:0 8px 30px rgba(0,0,0,.35);' +
      'display:flex;flex-direction:row;gap:12px;align-items:center;justify-content:flex-start;flex-wrap:wrap;text-align:left;font:14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;' +
      'max-height:calc(100vh - 24px);overflow:auto;';
    var bag = 'style="color:#fbbf24;text-decoration:underline;"';
    var txt = document.createElement('span');
    txt.style.cssText = 'flex:1 1 300px;';
    txt.innerHTML = 'İstatistik (Google Analytics) ve kişiselleştirilmiş reklam (Google AdSense) çerezlerini yalnızca onayınızla kullanırız. ' +
      'Onay verirseniz verileriniz Google aracılığıyla yurt dışında işlenebilir. Seçiminizi altbilgideki "Çerez ayarları" ile değiştirebilirsiniz. ' +
      '<a href="' + kok() + 'cerez-politikasi.html" ' + bag + '>Çerez Politikası</a> · ' +
      '<a href="' + kok() + 'gizlilik-politikasi.html" ' + bag + '>Aydınlatma Metni</a>';

    var panel = document.createElement('div');
    panel.id = 'cerezPanel';
    panel.style.cssText = 'flex:1 1 100%;display:none;border-top:1px solid #44403c;padding-top:10px;';
    function satir(id, ad, aciklama, secili, kilitli){
      return '<label for="' + id + '" style="display:flex;gap:10px;align-items:flex-start;padding:6px 0;cursor:' + (kilitli ? 'default' : 'pointer') + ';">' +
        '<input type="checkbox" id="' + id + '"' + (secili ? ' checked' : '') + (kilitli ? ' disabled' : '') + ' style="width:18px;height:18px;margin-top:2px;flex:0 0 auto;" />' +
        '<span><b>' + ad + '</b><br>' + aciklama + '</span></label>';
    }
    panel.innerHTML =
      satir('czZorunlu', 'Zorunlu', 'Çerez tercihiniz, favoriler ve son gezilen ürünler. Yalnızca tarayıcınızda durur.', true, true) +
      satir('czIstatistik', 'İstatistik', 'Google Analytics: hangi sayfaların okunduğunu ölçer.', istatistik(simdi), false) +
      satir('czReklam', 'Kişiselleştirilmiş reklam', 'Google AdSense: ilgi alanınıza göre reklam. Kapalıyken kişiselleştirilmemiş reklam görürsünüz.', reklam(simdi), false);

    var wrap = document.createElement('span');
    wrap.style.cssText = 'display:flex;gap:8px;flex:0 1 auto;flex-wrap:wrap;';
    function btn(label, fn){
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = label;
      b.style.cssText = 'cursor:pointer;border-radius:8px;padding:8px 14px;min-height:40px;font:inherit;font-weight:600;border:1px solid #fbbf24;background:#fbbf24;color:#1c1917;';
      b.addEventListener('click', fn);
      wrap.appendChild(b);
      return b;
    }
    btn('Reddet', function(){ set('0'); });
    var ter = btn('Tercihler', function(){
      if(panel.style.display === 'none') return ac();
      var a = document.getElementById('czIstatistik').checked, r = document.getElementById('czReklam').checked;
      set(a && r ? '1' : a ? 'a' : r ? 'r' : '0');
    });
    btn('Kabul Et', function(){ set('1'); });
    function ac(){ panel.style.display = 'block'; ter.textContent = 'Seçimi Kaydet'; }
    ter.setAttribute('aria-controls', 'cerezPanel');

    el.appendChild(txt); el.appendChild(panel); el.appendChild(wrap);
    document.body.appendChild(el);
    if(panelAcik) ac();
    reserve(el);
  }

  // Banner görünürken yüksekliğini --cookie-h olarak yayınla; sayfa sonu ve alt çubuk onun altında kalmasın.
  var ro = null;
  function reserve(el){
    var root = document.documentElement;
    function upd(){ root.style.setProperty('--cookie-h', el.isConnected ? (el.offsetHeight + 24) + 'px' : '0px'); }
    upd();
    if(window.ResizeObserver){ ro = new ResizeObserver(upd); ro.observe(el); }
    else window.addEventListener('resize', upd);
  }
  function release(){
    if(ro){ ro.disconnect(); ro = null; }
    document.documentElement.style.removeProperty('--cookie-h');
  }

  // Altbilgiye kalıcı "Çerez ayarları" düğmesi: onay verildiği kadar kolay geri alınabilsin.
  function altbilgi(){
    var f = document.querySelector('footer');
    if(!f || f.querySelector('.cerez-ayar')) return;
    var p = document.createElement('p');
    p.style.cssText = 'text-align:center;margin:10px 0 0;';
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'cerez-ayar'; b.textContent = 'Çerez ayarları';
    b.style.cssText = 'cursor:pointer;background:none;border:0;padding:8px;font:inherit;color:inherit;text-decoration:underline;';
    b.addEventListener('click', function(){ show(true); });
    p.appendChild(b); f.appendChild(p);
  }

  // AB/BK/İsviçre ziyaretçileri için Google'ın sertifikalı mesajı yayında (AdSense > Gizlilik ve mesajlaşma).
  // __tcfapi bu ziyaretçide GDPR uyguluyorsa kendi bildirimimizi göstermeyiz; Google betiği yanıt vermezse gösteririz.
  function avrupaOlabilir(){
    var z = '';
    try{ z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; }catch(e){}
    if(z === 'Europe/Istanbul' || z === 'Asia/Istanbul' || z === 'Turkey') return false;
    // Bilinmeyen ya da UTC: emin değiliz, eskisi gibi bekle.
    return !z || !/^(America|Asia|Africa|Australia|Pacific|Indian)\//.test(z) || /Nicosia|Famagusta|Ceuta/.test(z);
  }
  function googleCmpHandles(cb){
    var done = false, tries = 0;
    function fin(v){ if(done) return; done = true; cb(v); }
    // 30 Aralık 2026: Avrupa dışındaki saat diliminde (Türkiye dahil) bekletme, bildirim hemen çıksın.
    // Yine de sorgu sürer: ziyaretçi aslında AB'deyse (Google mesajı devreye girerse) bizimki kapanır.
    if(!avrupaOlabilir()) cb(false);
    setTimeout(function(){ fin(false); }, 3500);
    (function poll(){
      if(done) return;
      if(typeof window.__tcfapi === 'function'){
        try{ window.__tcfapi('getTCData', 2, function(d, ok){ fin(!!(ok && d && d.gdprApplies === true)); }); }
        catch(e){ fin(false); }
        return;
      }
      if(++tries >= 12) return fin(false);
      setTimeout(poll, 250);
    })();
  }

  function boot(){
    altbilgi();
    if(read() !== null) return;
    googleCmpHandles(function(handled){
      if(read() !== null) return;
      if(!handled){ if(!document.querySelector('.cookie-banner')) show(); return; }
      removeBanner();
      // Google'ın mesajı yönetiyor: reklam tercihine karışma.
      try{ delete window.adsbygoogle.requestNonPersonalizedAds; }catch(e){}
    });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  window.tvConsent = {
    accept: function(){ set('1'); },
    reject: function(){ set('0'); },
    reset: function(){ show(true); },
    status: function(){ var v = read(); return v === '1' ? 'accepted' : v === '0' ? 'rejected' : v === null ? 'unset' : 'partial'; }
  };
})();
