// ============================================================
// TeknoVersus, Faz 5: Konu kümesi (Topical Authority) rehberleri.
// Her ana kategori için "nasıl seçilir" tarzı temel bir rehber —
// TOPICAL_AUTHORITY_RULES.md'deki pillar/cluster modelinin çekirdeği.
// ============================================================
const fs = require('fs');
const path = require('path');
const { CLUSTER_TITLES, ARTICLES: CLUSTER_ARTICLES } = require('./generate-cluster-articles');
const GR = require('./guide-render');
const { specValueMissing } = require('./spec-utils');

// ============================================================
// "Katalogdan güncel rakamlar", ana rehberlere eklenen, sitenin KENDİ
// verisinden her build'de yeniden hesaplanan bölüm (8 Ekim 2026).
// Rehber metni genel tavsiye verir ve bilerek fiyat yazmaz; güncel fiyat
// aralığı, özellik yaygınlığı ve segment başına en yüksek skorlu model bu
// tablodan gelir. Bu, rehberi başka sitelerde bulunmayan, sitenin
// karşılaştırma verisine dayanan özgün bir içerik haline getirir.
// ============================================================
function numOf(v){
  if(specValueMissing(v)) return null;
  const m = String(v).match(/\d+(?:[.,]\d+)?/);
  return m ? parseFloat(m[0].replace(',', '.')) : null;
}
function specOf(p, re){
  const k = Object.keys(p.specs || {}).find(k => re.test(k) && !specValueMissing(p.specs[k]));
  return k ? String(p.specs[k]) : null;
}
function priceNum(p){
  const v = specOf(p, /fiyat/i);
  if(!v) return null;
  const n = parseFloat(v.replace(/[^\d.,]/g, '').replace(',', '.'));
  return isNaN(n) || n <= 0 ? null : n;
}
function quantile(sorted, q){
  if(!sorted.length) return null;
  const pos = (sorted.length - 1) * q, lo = Math.floor(pos), hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}
const tl = n => Math.round(n).toLocaleString('tr-TR') + ' ₺';
// Bir özelliğin yaygınlığı: { label, test(p) -> true/false/null(veri yok) }
function share(items, label, test){
  const known = items.map(test).filter(x => x !== null);
  if(known.length < 5) return null;
  const yes = known.filter(Boolean).length;
  return { k: label, v: `%${Math.round(yes / known.length * 100)} (${yes}/${known.length} model)` };
}
function median(items, label, re, unit){
  const vals = items.map(p => numOf(specOf(p, re) || '')).filter(x => x != null).sort((a,b) => a-b);
  if(vals.length < 5) return null;
  const m = quantile(vals, 0.5);
  return { k: label, v: `${m.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} ${unit}` };
}
const CAT_FACTS = {
  'Telefon': items => [
    share(items, '8 GB ve üzeri RAM', p => { const n = numOf(specOf(p, /^RAM \(GB\)/i) || ''); return n == null ? null : n >= 8; }),
    share(items, '120 Hz ve üzeri ekran', p => { const n = numOf(specOf(p, /yenileme/i) || ''); return n == null ? null : n >= 120; }),
    share(items, 'IP68 suya/toza dayanıklılık', p => { const v = specOf(p, /su geçirmezlik|su\/toz/i); return v == null ? null : /ip68/i.test(v); }),
    share(items, '5000 mAh ve üzeri pil', p => { const n = numOf(specOf(p, /^Pil \(mAh\)/i) || ''); return n == null ? null : n >= 5000; }),
  ],
  'Dizüstü': items => [
    share(items, '16 GB ve üzeri RAM', p => { const n = numOf(specOf(p, /^RAM \(GB\)/i) || ''); return n == null ? null : n >= 16; }),
    share(items, 'Harici (ayrık) ekran kartı', p => { const v = specOf(p, /^Ekran Kartı/i); return v == null ? null : /rtx|gtx|geforce|radeon rx|\barc a\d/i.test(v); }),
    share(items, '120 Hz ve üzeri ekran', p => { const n = numOf(specOf(p, /yenileme/i) || ''); return n == null ? null : n >= 120; }),
    share(items, 'OLED ekran', p => { const v = specOf(p, /^Ekran Türü/i); return v == null ? null : /oled/i.test(v); }),
    median(items, 'Ortanca ağırlık', /ağırlı[kğ].*\(g\)/i, 'g'),
  ],
  'Tablet': items => [
    share(items, '8 GB ve üzeri RAM', p => { const n = numOf(specOf(p, /^RAM \(GB\)/i) || ''); return n == null ? null : n >= 8; }),
    share(items, '11 inç ve üzeri ekran', p => { const n = numOf(specOf(p, /^Ekran \(inç\)/i) || ''); return n == null ? null : n >= 11; }),
    share(items, '120 Hz ve üzeri ekran', p => { const n = numOf(specOf(p, /yenileme/i) || ''); return n == null ? null : n >= 120; }),
  ],
  'Kulaklık': items => [
    share(items, 'Aktif gürültü engelleme (ANC)', p => { const v = specOf(p, /gürültü engelleme|anc/i); return v == null ? null : !/^(yok|hayır)/i.test(v); }),
    median(items, 'Ortanca pil ömrü (kulaklık)', /^Pil (\(saat\)|Ömrü \(Kulaklık\))/i, 'saat'),
  ],
  'Akıllı Saat': items => [
    share(items, 'Dahili GPS', p => { const v = specOf(p, /^GPS/i); return v == null ? null : !/^(yok|hayır)/i.test(v); }),
    median(items, 'Ortanca pil ömrü', /^Pil \(saat\)/i, 'saat'),
  ],
  'Televizyon': items => [
    share(items, 'OLED ya da Mini LED panel', p => { const v = specOf(p, /^Ekran Türü/i); return v == null ? null : /oled|mini ?led/i.test(v); }),
    share(items, '120 Hz ve üzeri yenileme', p => { const n = numOf(specOf(p, /yenileme/i) || ''); return n == null ? null : n >= 120; }),
    median(items, 'Ortanca ekran boyutu', /^Ekran \(inç\)/i, 'inç'),
  ],
  'Kamera': items => [
    share(items, 'Tam kare (full frame) sensör', p => { const v = specOf(p, /sensör boyutu/i); return v == null ? null : /tam kare|full ?frame|35 ?mm/i.test(v); }),
    share(items, 'APS-C sensör', p => { const v = specOf(p, /sensör boyutu/i); return v == null ? null : /aps-?c/i.test(v); }),
    share(items, '4K ve üzeri video', p => { const v = specOf(p, /^Video/i); return v == null ? null : /\b(4k|5\.?\d?k|6k|8k)\b/i.test(v); }),
  ],
};
function catalogBlockHTML(g, products, scores, productSlug){
  if(!products || !products.length) return '';
  const items = products.filter(p => p.cat === g.cat && !p.upcoming && priceNum(p) != null);
  if(items.length < 5) return '';
  const prices = items.map(priceNum).sort((a,b) => a-b);
  const [q1, q2, q3] = [quantile(prices, 0.25), quantile(prices, 0.5), quantile(prices, 0.75)];
  const rows = [
    { k: 'Katalogdaki model sayısı', v: String(items.length) },
    { k: 'Fiyat aralığı', v: `${tl(prices[0])}, ${tl(prices[prices.length-1])}` },
    { k: 'Ortanca (medyan) fiyat', v: tl(q2) },
    { k: 'Modellerin yarısının fiyatı', v: `${tl(q1)}, ${tl(q3)} arasında` },
    ...((CAT_FACTS[g.cat] || (() => []))(items).filter(Boolean)),
  ];
  // Segment başına en yüksek fiyat/performans skorlu model
  const seg = (lo, hi) => items.filter(p => { const n = priceNum(p); return n >= lo && n < hi; });
  const segments = [
    { ad: 'Giriş segmenti', list: seg(-Infinity, quantile(prices, 1/3)) },
    { ad: 'Orta segment', list: seg(quantile(prices, 1/3), quantile(prices, 2/3)) },
    { ad: 'Üst segment', list: seg(quantile(prices, 2/3), Infinity) },
  ].map(s => {
    const best = [...s.list].filter(p => scores[p.id] != null).sort((a,b) => scores[b.id] - scores[a.id])[0];
    return best ? { ad: s.ad, p: best } : null;
  }).filter(Boolean);
  const esc = GR.esc;
  return `<h2 id="katalog-rakamlari" style="font-size:17px;margin:28px 0 10px;">Katalogdan güncel rakamlar</h2>
  <p style="margin:0 0 12px;line-height:1.75;font-size:14.5px;">Aşağıdaki tablo, TeknoVersus kataloğundaki ${items.length} ${esc(g.cat.toLowerCase())} modelinin kayıtlı fiyat ve teknik verisinden her güncellemede otomatik olarak hesaplanır. Rehberdeki genel önerileri bugünkü piyasa tablosuyla karşılaştırmak için kullanabilirsiniz.</p>
  <table style="width:100%;border-collapse:collapse;font-size:13.5px;margin-bottom:16px;">
    <tbody>
${rows.map(r => `      <tr style="border-bottom:1px solid var(--line);"><td style="padding:8px 10px 8px 0;color:var(--ink-soft);">${esc(r.k)}</td><td style="padding:8px 0;font-weight:600;">${esc(r.v)}</td></tr>`).join('\n')}
    </tbody>
  </table>
${segments.length ? `  <p style="margin:0 0 8px;line-height:1.75;font-size:14.5px;">Fiyata göre üç eşit gruba ayrıldığında, her grupta fiyat/performans skoru en yüksek model:</p>
  <ul style="font-size:14.5px;line-height:1.8;padding-left:20px;margin:0 0 12px;">
${segments.map(s => `    <li><strong>${esc(s.ad)}:</strong> <a href="../urun/${productSlug(s.p)}.html">${esc(s.p.name)}</a>, ${tl(priceNum(s.p))}, skor ${scores[s.p.id]}/100</li>`).join('\n')}
  </ul>` : ''}
  <p style="font-size:12.5px;color:var(--ink-soft);margin:0 0 16px;">Fiyatlar katalogdaki son kayıtlı değerlerdir, canlı güncellenmez. Skorun nasıl hesaplandığı <a href="../hakkimizda.html">Hakkımızda</a> sayfasında açıklanır.</p>`;
}


function esc(s){ return (s||'').toString().replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

const GA_BLOCK = `<script src="/consent.js"></script>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-Q14VG0SB56"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag("js", new Date());
  gtag("config", "G-Q14VG0SB56");
</script>
<script src="/consent.js"></script>
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3653440823878417" crossorigin="anonymous"></script>`;

function navHTML(root){
  return `    <nav class="nav-links" id="navLinks">
      <a href="${root}index.html">Anasayfa</a>
      <a href="${root}haberler.html">Haberler</a>
      <a href="${root}yakinda-cikacak.html">Yakında Çıkacak</a>
      <a href="${root}karsilastirmalar.html">Karşılaştırmalar</a>
      <a href="${root}index.html#kategoriler">Katalog</a>
    </nav>`;
}
function footerHTML(root){
  return `<footer>
  <div class="wrap" style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-bottom:16px;">
    <a class="chip-filter" href="${root}telefon.html">Telefon</a>
    <a class="chip-filter" href="${root}dizustu.html">Dizüstü</a>
    <a class="chip-filter" href="${root}kulaklik.html">Kulaklık</a>
    <a class="chip-filter" href="${root}kamera.html">Kamera</a>
    <a class="chip-filter" href="${root}akilli-saat.html">Akıllı Saat</a>
    <a class="chip-filter" href="${root}tablet.html">Tablet</a>
    <a class="chip-filter" href="${root}televizyon.html">Televizyon</a>
  </div>
  <div class="wrap" style="text-align:center;margin-bottom:10px;font-size:12.5px;">
    <a href="${root}hakkimizda.html" style="color:inherit;">Hakkımızda</a> · <a href="${root}iletisim.html" style="color:inherit;">İletişim</a> · <a href="${root}gizlilik-politikasi.html" style="color:inherit;">Gizlilik Politikası</a> · <a href="${root}kullanim-kosullari.html" style="color:inherit;">Kullanım Koşulları</a> · <a href="${root}cerez-politikasi.html" style="color:inherit;">Çerez Politikası</a>
  </div>
  TeknoVersus, gerçek ürünlerle çalışan karşılaştırma kataloğu.
</footer>`;
}

// Her rehber: slug, kategori, başlık, tldr, gövde paragrafları, tablo, faq, alt kategori linkleri
const GUIDES = [
  {
    slug: 'telefon-nasil-secilir',
    cat: 'Telefon', mainSlug: 'telefon',
    title: 'Telefon Nasıl Seçilir? Dikkat Edilmesi Gereken 6 Nokta',
    tldr: 'Telefon seçerken sırasıyla bütçe, kamera ihtiyacı, ekran/pil dengesi, işlemci-RAM yeterliliği, yazılım güncelleme süresi ve su geçirmezlik/dayanıklılığa bakmak en isabetli sonucu verir.',
    body: [
      'Telefon almadan önce ilk soru bütçe olmalı. 10.000 ₺ altı, 10-25.000 ₺ arası ve 25.000 ₺ üzeri segmentlerde beklentiler tamamen farklılaşıyor; giriş segmentinde 120Hz ekran veya çoklu telefoto lens beklemek gerçekçi değil.',
      'Kamera önceliğiyse tek başına megapiksel sayısına bakmak yanıltıcı. Sensör boyutu, OIS (optik görüntü sabitleyici) varlığı ve gece çekim performansı, ham MP rakamından daha belirleyici. 200MP bir sensör küçükse, 50MP büyük sensörlü bir rakibin gerisinde kalabilir.',
      'Ekran ve pil birbirine bağlı iki karar. Yüksek yenileme hızlı (120Hz) büyük bir AMOLED ekran, aynı pil kapasitesinde daha hızlı tükenir. Yoğun kullanıcılar için 5000 mAh üzeri bir batarya, ekran kalitesinden ödün vermeden gün sonuna ulaşmayı kolaylaştırır.',
      'RAM ve işlemci seçimi kullanım alışkanlığına göre değişir. Günlük sosyal medya/mesajlaşma için 6-8GB RAM yeterliyken, ağır oyun veya çoklu uygulama kullanımı 12GB ve üzeri ile daha rahat çalışır.',
      'Yazılım güncelleme süresi çoğu zaman göz ardı edilir ama uzun vadeli değeri doğrudan etkiler. Bazı üreticiler 2 yıl, bazıları 5-7 yıl güncelleme garantisi veriyor, bu fark, telefonun kaç yıl güncel kalacağını belirliyor.',
      'Su geçirmezlik (IP derecesi) ve gövde dayanıklılığı, özellikle uzun süre kullanmayı planlıyorsanız önemli. IP68 bir telefon, dereceli olmayan bir modele göre kaza sonucu hasar riskini belirgin şekilde azaltır.',
    ],
    table: [
      {k:'Bütçe önceliği', v:'Segment belirler (giriş/orta/üst)'},
      {k:'Kamera', v:'Sensör boyutu + OIS, sadece MP değil'},
      {k:'Pil', v:'5000mAh+ yoğun kullanıcı için önerilir'},
      {k:'RAM', v:'6-8GB günlük, 12GB+ ağır kullanım'},
      {k:'Güncelleme süresi', v:'Markaya göre 2-7 yıl arası değişir'},
    ],
    faq: [
      {q:'Telefonda kaç MP kamera yeterli?', a:'MP tek başına yeterli değil; 50MP büyük sensörlü bir kamera, 200MP küçük sensörlü bir kameradan genelde daha iyi sonuç verir. Sensör boyutu ve OIS varlığına bakmak daha isabetli.'},
      {q:'Telefon alırken RAM ne kadar önemli?', a:'Günlük kullanım için 6-8GB yeterlidir. Ağır oyun oynayan veya çok sayıda uygulamayı arka planda açık tutan kullanıcılar için 12GB ve üzeri daha rahat bir deneyim sunar.'},
      {q:'IP68 su geçirmezlik ne anlama gelir?', a:'IP68, telefonun toza tamamen dayanıklı ve belirli derinlik/süre koşullarında suya dayanıklı olduğu anlamına gelir. Kaza sonucu suya düşme gibi durumlarda hasar riskini azaltır.'},
    ],
    subLinks: ['android-telefonlar','iphone','kamera-telefonlari','oyuncu-telefonlari','katlanabilir-telefonlar','butce-dostu-telefonlar'],
    clusterLinks: ['ois-nedir', 'eis-nedir', 'telefonla-gece-cekimi-nasil-yapilir', 'ekran-yenileme-hizi-hz-nedir', 'ip-koruma-sinifi-nedir', 'ram-ne-kadar-yeterli', 'amoled-vs-lcd-fark', 'telefon-asiri-isinma-nasil-onlenir', 'yeni-telefona-veri-nasil-aktarilir', 'sarj-olmayan-telefon-nasil-duzeltilir', 'kayip-android-telefon-nasil-bulunur', 'android-telefon-yedekleme-nasil-yapilir', 'mobil-hotspot-nedir'],
  },
  {
    slug: 'dizustu-bilgisayar-nasil-secilir',
    cat: 'Dizüstü', mainSlug: 'dizustu',
    title: 'Dizüstü Bilgisayar Nasıl Seçilir? Kullanım Amacına Göre Rehber',
    tldr: 'Dizüstü seçimi öncelikle kullanım amacına (ofis işi, öğrenci, oyun, taşınabilirlik) göre yapılmalı; işlemci/RAM ihtiyacı ve ekran-ağırlık dengesi bu amaca göre şekillenir.',
    body: [
      'Ofis ve günlük kullanım için ağır bir işlemciye gerek yok, 8GB RAM ve orta seviye bir işlemci (Intel Core i5 / Ryzen 5 sınıfı) çoğu görevi rahatça karşılar. Buradaki asıl öncelik pil ömrü ve taşınabilirlik olmalı.',
      'Oyun için ayrı ekran kartı (GPU) şart. Entegre grafik birimiyle güncel oyunlar akıcı çalışmaz; en azından orta seviye bir NVIDIA RTX veya AMD Radeon serisi GPU aranmalı, soğutma sistemi de performansı doğrudan etkiler.',
      'Öğrenciler için denge önemli, çok ağır olmayan bir gövde, yeterli pil ömrü (8 saat üzeri) ve orta seviye donanım genelde ihtiyacı karşılar. Bütçe kısıtlıysa SSD depolama, HDD\'ye göre kesinlikle önceliklendirilmeli.',
      'Video/foto düzenleme gibi profesyonel iş yükleri için 16GB+ RAM ve güçlü bir işlemci gerekiyor; renk doğruluğu yüksek bir ekran (özellikle Apple\'ın MacBook serisi bu alanda tercih ediliyor) da işi kolaylaştırıyor.',
      'Taşınabilirlik önceliğiyse "ultrabook" sınıfı modellere bakmak mantıklı, bunlar genelde 1.5 kg altı ağırlıkta, ince gövdeli ve uzun pil ömürlü olacak şekilde tasarlanıyor, ama bu hafiflik genelde daha yüksek fiyatla geliyor.',
    ],
    table: [
      {k:'Ofis/günlük kullanım', v:'i5/Ryzen 5, 8GB RAM yeterli'},
      {k:'Oyun', v:'Ayrı GPU (RTX/Radeon) şart'},
      {k:'Profesyonel iş (foto/video)', v:'16GB+ RAM, renk doğru ekran'},
      {k:'Taşınabilirlik', v:'Ultrabook sınıfı, 1.5kg altı'},
      {k:'Depolama', v:'SSD, HDD\'ye kesin önceliklidir'},
    ],
    faq: [
      {q:'Oyun için dizüstünde ayrı ekran kartı şart mı?', a:'Evet, entegre grafik birimiyle güncel oyunlar akıcı çalışmaz. En azından orta seviye bir ayrı GPU (RTX veya Radeon serisi) gerekiyor.'},
      {q:'Öğrenci dizüstüsünde kaç GB RAM yeterli?', a:'Genel kullanım için 8GB RAM çoğu öğrenci ihtiyacını karşılar. Ağır yazılımlar (video düzenleme, 3D modelleme) kullanılacaksa 16GB önerilir.'},
      {q:'SSD mi HDD mi tercih edilmeli?', a:'SSD, HDD\'ye göre çok daha hızlı açılış ve dosya erişimi sağlar. Bütçe izin verdiği sürece SSD\'li bir model tercih edilmeli.'},
    ],
    subLinks: ['oyun-laptoplari','is-laptoplari','ogrenci-laptoplari','ultrabook','macbook'],
    clusterLinks: ['ram-ne-kadar-yeterli', 'ssd-vs-hdd-farki', 'islemci-nesli-nasil-anlasilir', 'laptop-pil-sagligi-nasil-kontrol-edilir', 'laptop-ram-nasil-takilir', 'yavas-laptop-nasil-hizlandirilir', 'laptop-harici-ekrana-nasil-baglanir', 'laptop-fan-sesi-nasil-azaltilir', 'laptop-nasil-temizlenir', 'oyun-laptopu-nasil-secilir-tgp-mux'],
  },
  {
    slug: 'kulaklik-nasil-secilir',
    cat: 'Kulaklık', mainSlug: 'kulaklik',
    title: 'Kulaklık Nasıl Seçilir? ANC, TWS ve Pil Ömrü Rehberi',
    tldr: 'Kulaklık seçerken kullanım ortamına göre ANC (aktif gürültü engelleme) ihtiyacı, günlük taşınabilirlik için TWS (tam kablosuz) formu ve toplam pil ömrü (kulaklık + kutu) öncelikli kriterler olmalı.',
    body: [
      'Aktif Gürültü Engelleme (ANC), uçak/toplu taşıma gibi gürültülü ortamlarda sık kullananlar için değerli bir özellik; sessiz ev/ofis ortamında çalışanlar için ise ekstra maliyeti karşılamayabilir.',
      'TWS (tam kablosuz) kulaklıklar günlük taşınabilirlikte avantajlı ama pil ömrü kablolu/kulak üstü modellere göre sınırlı. Toplam pil ömrünü değerlendirirken sadece kulaklığın kendi pilini değil, şarj kutusuyla birlikte toplam kullanım süresini dikkate almak gerekir.',
      'Spor sırasında kullanım planlanıyorsa su/ter direnci (IPX derecesi) önemli bir filtre. IPX4 hafif ter direnci sağlarken, IPX7 gibi daha yüksek dereceler yağmur veya yoğun terlemeye karşı daha güvenli.',
      'Ses kalitesi sübjektif olsa da, sürücü (driver) boyutu ve desteklenen codec\'ler (aptX, LDAC gibi) genel bir fikir verir. Yüksek çözünürlüklü müzik dinlemeyi önemseyen kullanıcılar bu codec desteklerine bakmalı.',
      'Mikrofon kalitesi, sık sesli/görüntülü görüşme yapanlar için gözden kaçırılmamalı, bazı modeller müzik kalitesinde güçlüyken görüşme netliğinde zayıf kalabiliyor.',
    ],
    table: [
      {k:'Gürültülü ortam kullanıcısı', v:'ANC\'li model öncelikli'},
      {k:'Günlük taşınabilirlik', v:'TWS (tam kablosuz) form'},
      {k:'Spor kullanımı', v:'IPX4+ ter/su direnci'},
      {k:'Toplam pil ömrü', v:'Kulaklık + kutu birlikte değerlendirilmeli'},
    ],
    faq: [
      {q:'ANC kulaklık her ortamda gerekli mi?', a:'Hayır, ANC özellikle gürültülü ortamlarda (uçak, toplu taşıma) değer katıyor. Sessiz ortamda çalışan kullanıcılar için ekstra maliyeti gerekmeyebilir.'},
      {q:'TWS kulaklıkların pil ömrü yeterli mi?', a:'Kulaklığın kendisi genelde 4-8 saat çalışıyor, ama şarj kutusuyla toplam kullanım süresi 20-30 saate çıkabiliyor. Satın almadan önce toplam süreye bakmak gerekiyor.'},
      {q:'Spor için hangi su direnci yeterli?', a:'Hafif terleme için IPX4 yeterli olurken, yoğun antrenman veya yağmurlu koşu için IPX7 gibi daha yüksek bir derece tercih edilmeli.'},
    ],
    subLinks: ['tws','anc-kulaklik','bluetooth-kulaklik'],
    clusterLinks: ['anc-nedir', 'bluetooth-codec-nedir', 'bluetooth-kulaklik-nasil-sifirlanir', 'bluetooth-kulaklik-nasil-baglanir', 'bluetooth-kulaklik-iki-cihaza-baglanma', 'bluetooth-kulaklik-tek-taraf-calismiyor', 'bluetooth-kulaklik-ses-goruntu-gecikmesi', 'bluetooth-kulaklik-pil-omru-nasil-uzatilir', 'kulak-ici-mi-kulak-ustu-mu'],
  },
  {
    slug: 'kamera-nasil-secilir',
    cat: 'Kamera', mainSlug: 'kamera',
    title: 'Fotoğraf Makinesi Nasıl Seçilir? Aynasız, DSLR ve Aksiyon Kamera Farkı',
    tldr: 'Kamera seçimi kullanım amacına göre değişir: taşınabilirlik önceliğiyse aynasız (mirrorless), optik vizör ve pil ömrü önemliyse DSLR, sportif/su altı çekim için aksiyon kamera daha uygun.',
    body: [
      'Aynasız (mirrorless) kameralar, DSLR\'lere göre daha kompakt ve hafif gövdeleriyle günlük taşınabilirlikte avantajlı. Elektronik vizörleri sayesinde çekim öncesi pozlama önizlemesi de yapılabiliyor.',
      'DSLR\'ler optik vizör kullanır, bu, gecikmesiz ve pil tüketmeyen bir görüntüleme deneyimi sunar. Ayrıca genelde daha uzun pil ömrüne ve geniş lens seçeneklerine sahipler, ancak gövdeleri daha ağır.',
      'Vlog ve sosyal medya içeriği üretenler için döner ekran, iyi bir mikrofon girişi ve otomatik odaklama hızı, sensör çözünürlüğünden daha belirleyici olabilir.',
      'Aksiyon kameralar (GoPro tarzı) su altı, spor ve sarsıntılı çekimler için tasarlanmıştır, geniş açı lens ve güçlü görüntü sabitleme sunar, ama düşük ışıkta ve optik zoom konusunda geleneksel kameralara göre sınırlıdır.',
      'Sensör boyutu (APS-C, Full Frame gibi) düşük ışık performansını ve arka plan bulanıklaştırma (bokeh) kalitesini doğrudan etkiler, büyük sensör genelde daha iyi sonuç verir ama gövde/lens maliyetini de artırır.',
    ],
    table: [
      {k:'Taşınabilirlik önceliği', v:'Aynasız (mirrorless)'},
      {k:'Uzun pil ömrü, optik vizör', v:'DSLR'},
      {k:'Vlog/içerik üretimi', v:'Döner ekran + hızlı otomatik odak'},
      {k:'Spor/su altı çekim', v:'Aksiyon kamera'},
    ],
    faq: [
      {q:'Aynasız mı DSLR mi daha iyi?', a:'Kesin bir kazanan yok, aynasız daha kompakt ve modern otomatik odaklama sunarken, DSLR daha uzun pil ömrü ve optik vizör avantajına sahip. Seçim kullanım önceliğine bağlı.'},
      {q:'Vlog çekimi için hangi özellikler önemli?', a:'Döner/çevrilebilir ekran, kaliteli dahili mikrofon veya mikrofon girişi, ve hızlı otomatik yüz/göz takibi vlog içerik üreticileri için sensör çözünürlüğünden daha kritik olabilir.'},
      {q:'Aksiyon kamera hangi durumlarda tercih edilmeli?', a:'Su altı, spor, sarsıntılı veya ekstrem koşullardaki çekimler için aksiyon kameralar güçlü görüntü sabitleme ve dayanıklılık sunar.'},
    ],
    subLinks: ['aynasiz-kamera','dslr','aksiyon-kamerasi','vlog-kamerasi'],
    clusterLinks: ['kamera-sensor-boyutu-ne-ise-yarar', 'iso-nedir-fotografcilik', 'ois-nedir', 'eis-nedir', 'kamera-sensoru-nasil-temizlenir', 'aynasiz-kamerada-lens-nasil-degistirilir', 'hafiza-karti-formatlamasi-neden-onemli', 'vlog-icin-kamera-nasil-secilir', 'aksiyon-kamerasi-zorlu-kosul-ipuclari', 'kamera-pil-omru-nasil-uzatilir'],
  },
  {
    slug: 'akilli-saat-nasil-secilir',
    cat: 'Akıllı Saat', mainSlug: 'akilli-saat',
    title: 'Akıllı Saat Nasıl Seçilir? İşletim Sistemi ve Kullanım Amacına Göre',
    tldr: 'Akıllı saat seçimi öncelikle telefon işletim sistemine (iPhone kullanıcısı için Apple Watch, Android için geniş marka seçeneği) ve spor takibi ihtiyacına göre yapılmalı.',
    body: [
      'İşletim sistemi uyumu ilk filtre olmalı, Apple Watch sadece iPhone ile tam uyumlu çalışıyor, Android kullanıcıları için Wear OS veya marka-özel yazılımlı modeller daha geniş bir seçenek sunuyor.',
      'Spor takibi önceliğiyse GPS hassasiyeti, kalp atış hızı sensör doğruluğu ve desteklenen spor modu sayısına bakmak gerekiyor. Yarı-profesyonel koşucular için özel spor saatleri (Garmin, Polar gibi), genel amaçlı akıllı saatlere göre daha detaylı veri sunuyor.',
      'Pil ömrü, ekranın her zaman açık (always-on) olup olmamasına göre büyük fark gösteriyor, always-on ekranlı modeller genelde 1-2 gün, bu özelliği kapatılabilen veya e-kağıt benzeri ekranlı modeller ise günlerce dayanabiliyor.',
      'Çocuklar için tasarlanmış akıllı saatler, konum takibi ve ebeveyn kontrolü gibi güvenlik odaklı özelliklere sahip, genel tüketici saatlerinden farklı bir kategori olarak değerlendirilmeli.',
      'Ekran teknolojisi (AMOLED vs LCD) hem görsel kalite hem pil tüketimini etkiliyor, parlak AMOLED ekranlar daha canlı görünse de LCD\'ye göre daha fazla enerji tüketiyor.',
    ],
    table: [
      {k:'iPhone kullanıcısı', v:'Apple Watch (tam uyum)'},
      {k:'Android kullanıcısı', v:'Wear OS veya marka-özel yazılım'},
      {k:'Spor/koşu odaklı', v:'GPS hassasiyeti öncelikli (Garmin/Polar sınıfı)'},
      {k:'Pil ömrü önceliği', v:'Always-on kapatılabilir modeller'},
      {k:'Çocuk kullanımı', v:'Konum takibi + ebeveyn kontrolü olan modeller'},
    ],
    faq: [
      {q:'Apple Watch Android telefonla çalışır mı?', a:'Hayır, Apple Watch tam işlevsellik için iPhone gerektirir. Android kullanıcılarının Wear OS tabanlı veya marka-özel yazılımlı modellere yönelmesi gerekir.'},
      {q:'Akıllı saat pil ömrü neden bu kadar değişken?', a:'Always-on (her zaman açık) ekran özelliği pil tüketimini belirgin şekilde artırıyor. Bu özellik kapatıldığında veya olmayan modellerde pil ömrü günlerce uzayabiliyor.'},
      {q:'Koşu için hangi akıllı saat özellikleri önemli?', a:'Hassas GPS, doğru kalp atış hızı ölçümü ve detaylı koşu metrikleri (tempo, adım vuruş sıklığı gibi) sunan spor odaklı modeller (Garmin, Polar) tercih edilmeli.'},
    ],
    subLinks: ['android-saat','apple-watch','spor-saatleri','cocuk-saatleri'],
    clusterLinks: ['akilli-saatte-gps-ne-ise-yarar', 'spo2-olcumu-nedir', 'akilli-saat-su-gecirmezlik-derecesi-nasil-anlasilir', 'akilli-saat-nasil-sarj-edilir-pil-omru', 'akilli-saat-kordonu-nasil-degistirilir', 'akilli-saat-saglik-olcumleri-ne-kadar-dogru', 'akilli-saat-telefona-nasil-eslestirilir', 'akilli-saat-ekrani-cizilmelere-karsi-nasil-korunur', 'cocuklar-icin-akilli-saat-nasil-secilir'],
  },
  {
    slug: 'tablet-nasil-secilir',
    cat: 'Tablet', mainSlug: 'tablet',
    title: 'Tablet Nasıl Seçilir? Ekran Boyutu ve Kullanım Amacına Göre',
    tldr: 'Tablet seçimi öncelikle kullanım amacına göre yapılmalı: medya tüketimi için orta boy/uygun fiyatlı modeller, üretkenlik (not alma, çizim) için kalem desteği olan büyük ekranlı modeller tercih edilmeli.',
    body: [
      'Sadece video izleme ve web gezinme için 10 inç civarı, orta seviye donanımlı bir tablet genelde yeterli, bu kullanım için en pahalı modele yatırım yapmaya gerek yok.',
      'Not alma veya dijital çizim planlanıyorsa, aktif kalem (stylus) desteği olan bir model şart. Kalemin basınç hassasiyeti seviyesi, çizim kalitesini doğrudan etkiliyor.',
      'Üretkenlik (klavye ile yazı yazma, çoklu pencere kullanımı) için büyük ekran (11 inç üzeri) ve klavye aksesuar desteği olan modeller daha rahat bir deneyim sunuyor.',
      'Depolama kapasitesi genişletilebilir mi (microSD desteği) yoksa sabit mi, bu da önemli bir karar noktası, özellikle çok sayıda video/uygulama saklayacak kullanıcılar için genişletilebilir depolama avantaj sağlıyor.',
      'Ekran çözünürlüğü ve panel tipi (IPS vs AMOLED), özellikle görsel içerik tüketimi veya düzenlemesi yapan kullanıcılar için önemli, AMOLED daha canlı renkler ve derin siyahlar sunuyor.',
    ],
    table: [
      {k:'Medya tüketimi', v:'10" civarı, orta seviye donanım yeterli'},
      {k:'Not alma/çizim', v:'Aktif kalem desteği şart'},
      {k:'Üretkenlik', v:'11"+ ekran + klavye aksesuar desteği'},
      {k:'Çok içerik saklama', v:'microSD genişletme desteği aranmalı'},
    ],
    faq: [
      {q:'Tablette kalem desteği neden önemli?', a:'Not alma veya dijital çizim yapacaksanız, basınç hassasiyetine sahip aktif kalem desteği çizim/yazı kalitesini doğrudan etkiliyor. Pasif kalemler bu hassasiyeti sunmuyor.'},
      {q:'Tablet klavyeyle laptop yerine geçebilir mi?', a:'Hafif ofis işleri ve yazışmalar için klavye aksesuarlı bir tablet yeterli olabilir, ama ağır yazılımlar veya çoklu program kullanımı gerektiren işler için geleneksel dizüstü daha uygun kalıyor.'},
    ],
    clusterLinks: ['tablet-depolama-alani-nasil-bosaltilir', 'tablet-ekrani-nasil-temizlenir', 'yavas-tablet-nasil-hizlandirilir', 'tablet-kalemi-nasil-secilir', 'tablette-bolunmus-ekran-nasil-kullanilir', 'tablete-harici-klavye-mouse-nasil-baglanir', 'tablet-mi-laptop-mu'],
    subLinks: [],
  },
  {
    slug: 'televizyon-nasil-secilir',
    cat: 'Televizyon', mainSlug: 'televizyon',
    title: 'Televizyon Nasıl Seçilir? Panel Tipi ve Ekran Boyutu Rehberi',
    tldr: 'TV seçerken oda büyüklüğüne göre ekran boyutu, görüntü kalitesi için panel tipi (OLED/QLED/LED) ve ses sistemi ihtiyacı (dahili hoparlör mü ayrı soundbar mı) öncelikli kriterler olmalı.',
    body: [
      'Ekran boyutu, izleme mesafesine göre belirlenmeli, çok küçük bir odada aşırı büyük bir TV, görüntünün net algılanmasını zorlaştırabilir. Genel kural olarak izleme mesafesinin (cm) ekran boyutuna (inç) oranı 1.5-2 katı civarında olması öneriliyor.',
      'OLED panel, her pikselin kendi ışığını üretmesi sayesinde en derin siyahları ve en yüksek kontrastı sunuyor, ama parlak odalarda QLED\'e göre biraz daha sönük kalabiliyor. QLED ise daha yüksek parlaklığa ulaşabiliyor, özellikle güneş ışığı alan odalarda avantajlı.',
      'Yenileme hızı (Hz), özellikle oyun konsolu kullananlar için önemli, 120Hz destekli bir panel, hızlı hareket eden sahnelerde daha akıcı bir görüntü sunuyor.',
      'Dahili ses sistemi çoğu TV\'de sınırlı kalıyor; sinema kalitesinde ses deneyimi isteyenler için ayrı bir soundbar veya ev sinema sistemi neredeyse her zaman TV\'nin kendi hoparlörlerinden daha iyi sonuç veriyor.',
      'Akıllı TV yazılımı (WebOS, Tizen, Google TV gibi) günlük kullanım deneyimini doğrudan etkiliyor, uygulama desteği, arayüz hızı ve güncelleme sıklığı markadan markaya belirgin şekilde farklılaşabiliyor.',
    ],
    table: [
      {k:'Ekran boyutu kuralı', v:'İzleme mesafesi (cm) ÷ 1.5-2 ≈ ekran boyutu (inç)'},
      {k:'En yüksek kontrast', v:'OLED panel'},
      {k:'Parlak oda kullanımı', v:'QLED daha avantajlı'},
      {k:'Oyun konsolu kullanıcısı', v:'120Hz+ yenileme hızı önemli'},
      {k:'Kaliteli ses', v:'Ayrı soundbar neredeyse her zaman daha iyi'},
    ],
    faq: [
      {q:'OLED mi QLED mi daha iyi?', a:'OLED daha derin siyahlar ve yüksek kontrast sunar, karanlık oda kullanımında avantajlıdır. QLED ise daha yüksek parlaklığa ulaşabildiği için güneş ışığı alan parlak odalarda daha iyi performans gösterir.'},
      {q:'TV ekran boyutu nasıl hesaplanır?', a:'Genel kural, izleme mesafesinin (cm) ekran boyutuna (inç) oranının 1.5-2 katı civarında olmasıdır. Örneğin 3 metre mesafeden izleniyorsa 55-65 inç civarı bir ekran uygun olur.'},
      {q:'TV\'nin dahili hoparlörü yeterli mi?', a:'Çoğu TV\'nin dahili ses sistemi sınırlıdır. Sinema kalitesinde ses deneyimi için ayrı bir soundbar veya ev sinema sistemi neredeyse her zaman daha iyi sonuç verir.'},
    ],
    subLinks: [],
    clusterLinks: ['amoled-vs-lcd-fark', 'tv-kanal-frekans-arama-neden-onemli', 'tv-bluetooth-hoparlore-nasil-baglanir', 'telefonu-tv-ye-nasil-yansitilir', 'tv-uzaktan-kumandasi-nasil-programlanir', 'tv-duvara-nasil-monte-edilir', 'tv-wifiye-nasil-baglanir', 'smart-tv-nedir', 'tv-ekran-boyutu-nasil-secilir', 'oled-qled-mini-led-tv-farki', 'tv-120-hz-hdmi-2-1-oyun-konsolu', 'tv-hdr-nedir-hdr10-dolby-vision', 'soundbar-nasil-secilir-tvye-nasil-baglanir', 'tv-ekrani-nasil-temizlenir', 'google-tv-webos-tizen-farki', 'oyun-icin-tv-nasil-secilir'],
  },
];


// ------------------------------------------------------------
// Rehber hesaplayıcıları (6 Aralık 2026, Faz 6): rehbere özel, JS ile çalışan küçük araçlar.
//  - televizyon-nasil-secilir: ekran boyutu <-> koltuk mesafesi
//  - telefon-nasil-secilir: bütçeye göre katalogdan en yüksek F/P skorlu telefonlar
// Veri yalnızca build sırasında katalogdan gömülür; uydurma değer yok.
// ------------------------------------------------------------
function toolHTML(g, products, scores, productSlug){
  const wrap = (title, inner) => `<section style="margin:24px 0;padding:16px;border:1px solid var(--line);border-radius:12px;">
  <h2 style="font-size:16px;margin:0 0 10px;">${title}</h2>
${inner}
  </section>`;
  const inp = 'style="padding:8px 10px;border:1px solid var(--line);border-radius:8px;font-size:14px;width:130px;"';
  if(g.slug === 'televizyon-nasil-secilir'){
    return wrap('Televizyon mesafe hesaplayıcı', `  <p style="font-size:13.5px;line-height:1.7;margin:0 0 10px;color:var(--ink-soft);">Genel kural: 4K televizyonda koltuk mesafesi ekran köşegeninin yaklaşık 1-1,5 katı, Full HD'de 1,5-2,5 katıdır. Aşağıya birini girin.</p>
  <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:end;">
    <label style="font-size:13px;">Ekran (inç)<br><input id="tvInc" type="number" min="24" max="120" value="55" ${inp}></label>
    <label style="font-size:13px;">veya koltuk mesafesi (cm)<br><input id="tvCm" type="number" min="100" max="800" placeholder="örn. 300" ${inp}></label>
  </div>
  <p id="tvOut" style="font-size:14px;line-height:1.7;margin:12px 0 0;font-weight:600;"></p>
  <script>(function(){
var i=document.getElementById('tvInc'),c=document.getElementById('tvCm'),o=document.getElementById('tvOut');
function fmt(n){return (Math.round(n*10)/10).toLocaleString('tr-TR');}
function run(src){
  if(src==='cm'&&c.value){var d=parseFloat(c.value);var lo=d/(1.5*2.54),hi=d/(1*2.54);
    o.textContent=Math.round(d)+' cm mesafe için 4K televizyonda yaklaşık '+Math.round(lo)+'–'+Math.round(hi)+' inç uygundur.';return;}
  var n=parseFloat(i.value);if(!n){o.textContent='';return;}
  var cm=n*2.54;
  o.textContent=Math.round(n)+' inç için 4K: '+fmt(cm*1/100)+'–'+fmt(cm*1.5/100)+' m; Full HD: '+fmt(cm*1.5/100)+'–'+fmt(cm*2.5/100)+' m koltuk mesafesi.';
}
i.addEventListener('input',function(){c.value='';run('in');});
c.addEventListener('input',function(){run('cm');});
run('in');
})();</script>`);
  }
  if(g.slug === 'telefon-nasil-secilir' && productSlug){
    const list = products
      .filter(p => p.cat === 'Telefon' && !p.upcoming && scores[p.id] != null && priceNum(p))
      .sort((a, b) => scores[b.id] - scores[a.id])
      .slice(0, 150)
      .map(p => [p.name, `../urun/${productSlug(p)}.html`, Math.round(priceNum(p)), scores[p.id]]);
    if(list.length < 5) return '';
    const data = JSON.stringify(list).replace(/</g, '\\u003c');
    return wrap('Bütçene göre telefon bul', `  <p style="font-size:13.5px;line-height:1.7;margin:0 0 10px;color:var(--ink-soft);">Bütçenizi girin; kataloğumuzdaki fiyat/performans skoru en yüksek 5 telefonu gösterelim. Fiyatlar kataloğumuzdaki referans değerlerdir, güncel fiyat mağazada değişebilir.</p>
  <label style="font-size:13px;">Bütçe (₺)<br><input id="btIn" type="number" min="1000" step="500" value="20000" ${inp}></label>
  <ul id="btOut" style="font-size:14px;line-height:1.8;padding-left:20px;margin:12px 0 0;"></ul>
  <script>(function(){
var D=${data};var i=document.getElementById('btIn'),o=document.getElementById('btOut');
function run(){var b=parseFloat(i.value);o.textContent='';if(!b)return;
  var r=D.filter(function(x){return x[2]<=b;}).slice(0,5);
  if(!r.length){o.innerHTML='<li>Bu bütçeye uygun telefon kataloğumuzda bulunamadı.</li>';return;}
  r.forEach(function(x){var li=document.createElement('li');var a=document.createElement('a');a.href=x[1];a.textContent=x[0];li.appendChild(a);li.appendChild(document.createTextNode(', '+x[2].toLocaleString('tr-TR')+' ₺, skor '+x[3]+'/100'));o.appendChild(li);});
}
i.addEventListener('input',run);run();
})();</script>`);
  }
  return '';
}

function generateTopicalGuides({ rootDir, products = [], computeScores = null, productSlug = null }){
  const scores = (computeScores && products.length) ? computeScores(products.filter(p => !p.upcoming)) : {};
  let rewritten = 0;
  const outDir = path.join(rootDir, 'rehber');
  if(!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  const pages = [];
  GUIDES.forEach(g0 => {
    const c = GR.loadGuideContent(g0.slug);
    if(c) rewritten++;
    const g = c ? Object.assign({}, g0, { title: c.title || g0.title, tldr: c.tldr || g0.tldr, faq: c.faq || g0.faq }) : g0;
    const metaDesc = (c && c.description) || g.tldr;
    const pageUrl = `https://teknoversus.com.tr/rehber/${g.slug}.html`;
    const catalogHtml = productSlug ? catalogBlockHTML(g, products, scores, productSlug) : '';
    const bodyParas = c ? GR.bodyHTML(c) : g.body.map(p => `  <p style="margin:0 0 16px;line-height:1.7;font-size:14px;">${esc(p)}</p>`).join('\n');
    const tableHtml = (!c && g.table.length) ? `<h2 style="font-size:15px;margin:24px 0 10px;">Öne Çıkan Kriterler</h2>
  <table style="width:100%;border-collapse:collapse;font-size:13.5px;margin-bottom:20px;">
    <tbody>
${g.table.map(row => `      <tr style="border-bottom:1px solid var(--line);"><td style="padding:8px 10px 8px 0;color:var(--ink-soft);">${esc(row.k)}</td><td style="padding:8px 0;font-weight:600;">${esc(row.v)}</td></tr>`).join('\n')}
    </tbody>
  </table>` : '';
    const faqHtml = `<h2 style="font-size:15px;margin:24px 0 10px;">Sıkça Sorulan Sorular</h2>
${g.faq.map(f => `  <div style="margin-bottom:14px;">
    <div style="font-weight:600;font-size:14px;margin-bottom:4px;">${esc(f.q)}</div>
    <div style="font-size:13.5px;color:var(--ink-soft);line-height:1.6;">${esc(f.a)}</div>
  </div>`).join('\n')}`;
    const subLinksHtml = g.subLinks
      .filter(s => fs.existsSync(path.join(rootDir, 'kategori', `${s}.html`))) // sadece GERÇEKTEN üretilmiş alt kategori sayfalarına link ver (kırık link olmasın)
      .map(s => `<a class="chip-filter" href="../kategori/${s}.html">${esc(s.split('-').join(' '))}</a>`)
      .join('\n    ');

    // Destek makaleleri (cluster content), slug listesi elle doğrulanmış
    // (generate-cluster-articles.js ile birebir eşleşiyor), dosya varlık
    // kontrolü YAPMIYORUZ çünkü iki generator birbirine link veriyor ve
    // hangisi önce çalışırsa diğerinin çıktısı henüz diskte olmayabilir —
    // ikisi de aynı build içinde tamamlanınca sonuç tutarlı olur.
    // Elle listeye eklenmesi unutulan makaleler de kendi ana rehberinden bağlantı alsın.
    const clusterLinksHtml = [...new Set([...(g.clusterLinks || []), ...CLUSTER_ARTICLES.filter(a => a.pillar === g.slug).map(a => a.slug)])]
      .map(s => `<a class="chip-filter" href="${s}.html">${esc(CLUSTER_TITLES[s] || s.split('-').join(' '))}</a>`)
      .join('\n    ');

    const faqSchema = { "@context":"https://schema.org", "@type":"FAQPage", "mainEntity": g.faq.map(f => ({ "@type":"Question", "name":f.q, "acceptedAnswer": { "@type":"Answer", "text":f.a } })) };
    const ldBlocks = (c ? GR.schemas(c, pageUrl) : [faqSchema]).map(o => `<script type="application/ld+json">\n${JSON.stringify(o, null, 2)}\n</script>`).join('\n');

    const html = `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(g.title)} | TeknoVersus</title>
<meta name="description" content="${esc(metaDesc)}" />
<link rel="canonical" href="${pageUrl}" />
<link rel="stylesheet" href="../styles.css" />
${ldBlocks}
<link rel="icon" href="/favicon.ico" sizes="any" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
<link rel="manifest" href="/manifest.json" />
<meta name="theme-color" content="#2B6CB0" />
${GA_BLOCK}
</head>
<body>

<header class="site">
  <div class="wrap nav">
    <div class="brand"><a href="../index.html"><picture><source srcset="../assets/logo-header.webp" type="image/webp"/><img src="../assets/logo-header.png" class="brand-logo" alt="TeknoVersus logo" width="144" height="60" decoding="async"/></picture><span class="brand-text"><span class="tekno">TEKNO</span><span class="versus">VERSUS</span></span></a></div>
${navHTML('../')}
    <button class="burger" id="burgerBtn">☰</button>
  </div>
</header>

<main class="detail-wrap" style="max-width:760px;">
  <div class="breadcrumb">
    <a href="../index.html">Anasayfa</a> / <a href="../${g.mainSlug}.html">${esc(g.cat)}</a> / Rehber
  </div>
  <h1 class="product-page-h1" style="margin:12px 0 ${c ? '8px' : '18px'};">${esc(g.title)}</h1>

${c ? '' : `  <div class="product-notice" style="background:#F0F7FF;border-color:#B8D4F0;margin-bottom:20px;">
    <strong>Kısa cevap:</strong> ${esc(g.tldr)}
  </div>
`}
${bodyParas}

  ${tableHtml}

  ${toolHTML(g, products, scores, productSlug)}

  ${catalogHtml}

  ${faqHtml}

  ${c ? GR.sourcesHTML(c.sources) : ''}

  <h2 style="font-size:15px;margin:24px 0 10px;">İlgili Bağlantılar</h2>
  <div style="display:flex;gap:8px;flex-wrap:wrap;">
    <a class="chip-filter" href="../${g.mainSlug}.html">${esc(g.cat)} Kataloğu</a>
    <a class="chip-filter" href="../karsilastirmalar.html">${esc(g.cat)} Karşılaştırmaları</a>
    ${subLinksHtml}
  </div>

  ${clusterLinksHtml ? `<h2 style="font-size:15px;margin:20px 0 10px;">Terimler ve Nasıl Yapılır Rehberleri</h2>
  <div style="display:flex;gap:8px;flex-wrap:wrap;">
    ${clusterLinksHtml}
  </div>` : ''}
</main>

${footerHTML('../')}
<script>document.getElementById('burgerBtn').addEventListener('click', ()=> document.getElementById('navLinks').classList.toggle('open'));</script>
</body>
</html>
`;
    fs.writeFileSync(path.join(outDir, `${g.slug}.html`), html);
    pages.push(`rehber/${g.slug}.html`);
  });

  console.log(`${pages.length} konu kümesi rehberi oluşturuldu (${rewritten} tanesi bölümlü yeni içerikle) -> rehber/`);

  const sitemapPath = path.join(rootDir, 'sitemap.xml');
  if(fs.existsSync(sitemapPath)){
    let xml = fs.readFileSync(sitemapPath, 'utf8');
    GUIDES.forEach(g => {
      xml = xml.replace(new RegExp(`\\s*<url>\\s*<loc>[^<]*\\/rehber\\/${g.slug}\\.html<\\/loc>[\\s\\S]*?<\\/url>`), '');
    });
    const today = new Date().toISOString().slice(0,10);
    const entries = pages.map(p => `  <url>
    <loc>https://teknoversus.com.tr/${p}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>`).join('\n');
    xml = xml.replace('</urlset>', `${entries}\n</urlset>`);
    fs.writeFileSync(sitemapPath, xml);
    console.log(`sitemap.xml güncellendi, +${pages.length} rehber URL'si eklendi.`);
  }

  return pages;
}

module.exports = { generateTopicalGuides };
