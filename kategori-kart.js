// ============================================================
// TeknoVersus, kategori sayfası kartı (26 Aralık 2026).
// Tarayıcı (category.js) ve build (lib/refresh-category-cards.js) AYNI dosyayı kullanır.
// shared.js'ten SONRA yüklenir. Yüklenemezse category.js eski cardHTML()'e düşer.
// ============================================================
const KK_BUTCE = {
  'Telefon':[15000, 30000, 60000], 'Dizüstü':[40000, 60000, 100000], 'Kulaklık':[2000, 5000, 10000], 'Kamera':[25000, 50000, 100000],
  'Akıllı Saat':[5000, 12000, 25000], 'Tablet':[10000, 20000, 40000], 'Televizyon':[30000, 60000, 100000]
};
const kkEsc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const kkBin = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
function kkOku(p, re){ const e = Object.entries((p && p.specs) || {}).find(([k, v]) => re.test(k) && !specValueMissing(v)); return e ? String(e[1]).trim() : ''; }
function kkSayi(p, re){ const m = kkOku(p, re).replace(',', '.').match(/\d+(?:\.\d+)?/); return m ? parseFloat(m[0]) : null; }
const kkVirgul = n => n == null ? '' : String(+n.toFixed(2)).replace('.', ',');

// Bütçe aralıkları: { ad, min, max, sayi }. min hariç, max dahil.
function kkBantlar(cat, liste){
  const s = KK_BUTCE[cat]; if(!s) return [];
  const f = liste.map(p => parsePrice(p)).filter(v => v != null && v > 0);
  return [0, ...s].map((min, i) => {
    const max = s[i] == null ? null : s[i];
    const ad = i === 0 ? `${kkBin(max)} TL'ye kadar` : max == null ? `${kkBin(min)} TL üstü` : `${kkBin(min)} - ${kkBin(max)} TL`;
    return { ad, min, max, sayi: f.filter(v => v > min && (max == null || v <= max)).length };
  });
}
function kkButceHTML(cat, liste, aktif){
  return kkBantlar(cat, liste).map((b, i) => `<button type="button" class="kk-butce" aria-pressed="${aktif === i}" onclick="butceSec(${i})"><strong>${b.ad}</strong><span>${b.sayi} model</span></button>`).join('\n      ');
}

// Karttaki tek satırlık özet. Bilinmeyen değer yazılmaz.
function kkOzet(p){
  const inc = kkSayi(p, /^Ekran( Boyutu)? \(inç\)/), ram = kkSayi(p, /^RAM \(GB\)/), dep = kkSayi(p, /^Depolama \(GB\)/), o = [];
  const depo = d => d >= 1000 ? `${kkVirgul(Math.round(d / 1000 * 10) / 10)} TB` : `${d} GB`;
  const bellek = ram && dep ? `${kkVirgul(ram)} GB RAM, ${depo(dep)}` : ram ? `${kkVirgul(ram)} GB RAM` : dep ? depo(dep) : '';
  if(p.cat === 'Telefon' || p.cat === 'Tablet'){
    const pil = kkSayi(p, /^Pil \(mAh\)/);
    if(inc) o.push(`${kkVirgul(inc)} inç`); if(pil) o.push(`${kkBin(pil)} mAh`); if(bellek) o.push(bellek);
  } else if(p.cat === 'Dizüstü'){
    if(inc) o.push(`${kkVirgul(inc)} inç`); const i = kkOku(p, /^İşlemci$/).replace(/^(Intel|AMD|Qualcomm)\s+/i, ''); if(i) o.push(i); if(bellek) o.push(bellek);
  } else if(p.cat === 'Kulaklık'){
    const a = kkOku(p, /ANC/), b = kkSayi(p, /^Pil \(saat\)|^Pil Ömrü \(Kulaklık\)/), g = kkOku(p, /^Bağlantı Teknolojisi/);
    if(a) o.push(/^var/i.test(a) ? 'Gürültü engelleme var' : /^yok/i.test(a) ? 'Gürültü engelleme yok' : ''); if(b) o.push(`${kkVirgul(b)} saat pil`); if(!b && g) o.push(g);
  } else if(p.cat === 'Kamera'){
    const mp = kkSayi(p, /^Çözünürlük \(MP\)/), v = kkOku(p, /^Video$/), g = kkSayi(p, /Ağırlığı \(g\)/);
    if(mp) o.push(`${kkVirgul(mp)} MP`); if(v && !/^yok/i.test(v)) o.push(`${v} video`); if(g) o.push(`${kkVirgul(g)} g`);
  } else if(p.cat === 'Akıllı Saat'){
    const g = kkSayi(p, /^Pil Süresi \(Gün\)/), s = kkOku(p, /^Su Geçirmezlik/), t = kkOku(p, /^Saat Türü/);
    if(inc) o.push(`${kkVirgul(inc)} inç`); if(g) o.push(`${kkVirgul(g)} gün pil`); if(s && !/^yok/i.test(s)) o.push(s); if(!o.length && t) o.push(t);
  } else if(p.cat === 'Televizyon'){
    const t = kkOku(p, /^Ekran Türü/), hz = kkSayi(p, /^Yenileme Hızı/), os = kkOku(p, /^İşletim Sistemi/);
    if(inc) o.push(`${kkVirgul(inc)} inç`); if(t) o.push(t); if(hz) o.push(`${hz} Hz`); else if(os) o.push(os);
  }
  const r = o.filter(Boolean).slice(0, 3).join(', '); return r.length > 74 ? r.slice(0, 72).replace(/[\s,]+\S*$/, '') : r;
}

// Fotoğraf varsa üreticinin görseli, yoksa sitenin kategori çizimi (build yazar: p.gorsel = { u, w, h, f }).
function kkGorsel(p, onde, kucuk){
  const g = p.gorsel;
  if(!g || !g.u) return `<span class="kk-simge" style="color:${colorFor(p.cat)};"><svg width="${kucuk ? 24 : 56}" height="${kucuk ? 24 : 56}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[p.cat] || ''}</svg></span>`;
  return `<img src="/${kkEsc(g.u)}" alt="${g.f && !kucuk ? kkEsc(p.name) : ''}" width="${g.w}" height="${g.h}" ${onde ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"${g.f ? '' : ' class="kk-cizim"'}/>`;
}
const kkPuan = (ad, n, acik, tur) => `<div title="${acik}">${ad}<strong>${n == null ? 'yok' : Math.round(n)}</strong><i aria-hidden="true"><b class="${tur}" style="width:${n == null ? 0 : Math.round(n)}%"></b></i></div>`;

function kategoriKartHTML(p, o){
  o = o || {};
  const f = parsePrice(p), durum = fiyatDurumMetni(p), url = o.url || productUrl(p), ad = kkEsc(p.name), v = veriYeterliligi(p).data_completeness;
  const neden = (o.reasons || []).length ? `<ul class="kk-neden">${o.reasons.map(r => `<li>${r}</li>`).join('')}</ul>` : '';
  return `<article class="kk">
    <button type="button" class="fav-btn" onclick="toggleFavorite('${p.id}')" aria-label="${ad} ürününü favorilere ekle" aria-pressed="${!!o.fav}">${heartIcon(!!o.fav)}</button>
    <a class="kk-foto${p.gorsel && p.gorsel.f ? ' foto' : ''}" href="${url}" tabindex="-1" aria-hidden="true">${kkGorsel(p, o.onde)}</a>
    <div class="kk-ic">
      <h3 class="kk-ad"><a href="${url}">${ad}</a></h3>
      <p class="kk-ozet">${kkEsc(kkOzet(p))}</p>
      <p class="kk-fiyat">${f != null ? `<strong>${kkBin(f)} TL</strong>` : '<strong class="yok">Fiyat bilgisi yok</strong>'}${durum ? `<span>${kkEsc(durum)}</span>` : ''}</p>
      <div class="kk-puan">${kkPuan('Performans', o.perf, PUAN_ACIKLAMA.perf, 'p')}${kkPuan('Fiyat/performans', o.fp, PUAN_ACIKLAMA.fp, 'f')}</div>
      ${neden}<div class="kk-dugme"><a class="kk-incele" href="${url}">İncele</a><label class="kk-kars"><input type="checkbox" aria-label="${ad} ürününü karşılaştırmaya ekle"${o.secili ? ' checked' : ''} onchange="toggleSelect('${p.id}')"/>Karşılaştır</label></div>
      <p class="kk-alt"><span title="${PUAN_ACIKLAMA.veri}">Veri yeterliliği: %${v}</span><a href="${kkEsc(affiliateLink(p))}" target="_blank" rel="noopener noreferrer sponsored">Satın Al</a></p>
    </div>
  </article>`;
}

// Kategoriye göre hızlı süzgeçler: [etiket, sınama]
const KK_HIZLI = {
  'Telefon':[['6.000 mAh+ pil', p => kkSayi(p, /^Pil \(mAh\)/) >= 6000], ['6,4 inç altı ekran', p => { const n = kkSayi(p, /^Ekran \(inç\)/); return n != null && n <= 6.4; }], ['IP68 ya da IP69', p => /IP6[89]/.test(kkOku(p, /^Su Geçirmezlik/))]],
  'Dizüstü':[['Ayrı ekran kartlı', p => /RTX|GTX|\bRX ?\d|Arc [AB]\d/i.test(kkOku(p, /^Ekran Kartı$/))], ['1,5 kg altı', p => { const n = kkSayi(p, /Ağırlığı \(g\)/); return n != null && n <= 1500; }], ['16 GB+ RAM', p => kkSayi(p, /^RAM \(GB\)/) >= 16]],
  'Kulaklık':[['Gürültü engelleme', p => /^var/i.test(kkOku(p, /ANC/))], ['30 saat+ pil', p => kkSayi(p, /^Pil \(saat\)|^Pil Ömrü \(Kulaklık\)/) >= 30], ['Suya, tere dayanıklı', p => /IP/i.test(kkOku(p, /^Su Geçirmezlik|^Su\/Ter/))]],
  'Kamera':[['4K60+ video', p => /4K ?(60|120)|[68]K/i.test(kkOku(p, /^Video$/))], ['Tam kare sensör', p => /full ?frame/i.test(kkOku(p, /^Sensör Boyutu/))], ['500 g altı', p => { const n = kkSayi(p, /Ağırlığı \(g\)/); return n != null && n <= 500; }]],
  'Akıllı Saat':[['7 gün+ pil', p => kkSayi(p, /^Pil Süresi \(Gün\)/) >= 7], ['GPS var', p => /^var/i.test(kkOku(p, /^GPS$/))], ['Temassız ödeme', p => /^var/i.test(kkOku(p, /^NFC/))]],
  'Tablet':[['12 inç+ ekran', p => kkSayi(p, /^Ekran \(inç\)/) >= 12], ['120 Hz+ ekran', p => kkSayi(p, /^Yenileme Hızı/) >= 120], ['256 GB+ depolama', p => kkSayi(p, /^Depolama \(GB\)/) >= 256]],
  'Televizyon':[['65 inç+', p => kkSayi(p, /^Ekran \(inç\)/) >= 65], ['OLED', p => /OLED/i.test(kkOku(p, /^Ekran Türü/))], ['Mini LED', p => /mini ?led/i.test(kkOku(p, /^Ekran Türü/))]]
};

// Liste görünümünün kategoriye göre iki sütunu: [başlık, değer]
const KK_SUTUN = {
  'Telefon':[['Ekran', p => { const n = kkSayi(p, /^Ekran \(inç\)/); return n ? kkVirgul(n) + ' inç' : ''; }], ['Pil', p => { const n = kkSayi(p, /^Pil \(mAh\)/); return n ? kkBin(n) + ' mAh' : ''; }]],
  'Dizüstü':[['Ekran kartı', p => kkOku(p, /^Ekran Kartı$/)], ['Ağırlık', p => { const n = kkSayi(p, /Ağırlığı \(g\)/); return n ? kkVirgul(n / 1000) + ' kg' : ''; }]],
  'Kulaklık':[['Gürültü engelleme', p => (kkOku(p, /ANC/).match(/^(var|yok)/i) || [''])[0]], ['Pil', p => { const n = kkSayi(p, /^Pil \(saat\)|^Pil Ömrü \(Kulaklık\)/); return n ? kkVirgul(n) + ' saat' : ''; }]],
  'Kamera':[['Çözünürlük', p => { const n = kkSayi(p, /^Çözünürlük \(MP\)/); return n ? kkVirgul(n) + ' MP' : ''; }], ['Video', p => kkOku(p, /^Video$/)]],
  'Akıllı Saat':[['Pil', p => { const n = kkSayi(p, /^Pil Süresi \(Gün\)/); return n ? kkVirgul(n) + ' gün' : ''; }], ['Suya dayanıklılık', p => kkOku(p, /^Su Geçirmezlik/)]],
  'Televizyon':[['Ekran', p => { const n = kkSayi(p, /^Ekran \(inç\)/); return n ? kkVirgul(n) + ' inç' : ''; }], ['Panel', p => kkOku(p, /^Ekran Türü/)]]
};
KK_SUTUN['Tablet'] = KK_SUTUN['Telefon'];
if(typeof window !== 'undefined'){ window.__tvLoaded = window.__tvLoaded || {}; window.__tvLoaded.kategoriKart = true; }
