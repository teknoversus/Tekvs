// ============================================================
// TeknoVersus, Özellik ve Fiyat landing sayfaları (Programmatic SEO).
//
// Türkçe pazarda arama niyeti en net sorgular bunlar:
//   "20.000 TL altı telefonlar", "120Hz telefonlar", "5000 mAh üstü telefon"
// Marka kombinasyonlarından farklı olarak bu sorgular satın alma niyeti
// taşıyor ve kataloğumuzda karşılığı var.
//
// Sayfa üretim kararı lib/pseo-rules.js'e devrediliyor: ince içerik üretilmez,
// 2-3 ürünlü sayfalar noindex kalır, sadece 4+ ürünlü olanlar sitemap'e girer.
// ============================================================
const puan = require('./puan');
const fs = require('fs');
const path = require('path');
const RULES = require('./pseo-rules');
// Elle yazılmış liste notları (lib/editorial/liste.json, anahtar: sayfa slug'ı, ör. "10000-alti-telefon").
const LISTE_EDITORIAL = (() => { try { return require('./editorial/liste.json'); } catch(e){ return {}; } })();
// Kısa cevabı, metni ve soruları elle yazılmış liste 3 ürünle de açık kalır (fiyat artınca bant daralabiliyor).
const etkinSayi = (slug, n) => (n === 3 && (LISTE_EDITORIAL[slug] || {}).kisa ? 4 : n);
function listeEditorHTML(e){
  if(!e || !Array.isArray(e.metin)) return '';
  const h = t => String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  return `
  <section class="editor-review" style="margin:24px 0;padding:16px 18px;border:1px solid var(--line);border-radius:12px;background:#fff;">
    <h2 style="font-size:16px;margin:0 0 10px;">Editörün Notu</h2>
${e.metin.map(p => `    <p style="font-size:14.5px;line-height:1.75;margin:0 0 10px;">${h(p)}</p>`).join('\n')}
    <p style="font-size:12.5px;color:var(--ink-soft);margin:6px 0 0;">Sinan Tanrı · ${h(e.tarih || '')}</p>
  </section>`;
}

const SLUG_MAP = {
  'Telefon':'telefon', 'Dizüstü':'dizustu', 'Kulaklık':'kulaklik',
  'Kamera':'kamera', 'Akıllı Saat':'akilli-saat', 'Tablet':'tablet',
  'Televizyon':'televizyon'
};

// ---- Özellik tanımları ----
// Her biri: ürünün gerçek spec'inden hesaplanan bir test + sayfa metni.
const FEATURES = [
  { id:'120hz', ad:'120Hz Ekran', baslik:'120Hz ve Üzeri Ekranlı',
    test:p => num(p,'Yenileme Hızı (Hz)') >= 120,
    aciklama:'Yüksek yenileme hızı, kaydırma ve oyunlarda gözle görülür akıcılık sağlar. 120Hz bir ekran saniyede 120 kez tazelenir; 60Hz\'e göre hareket çok daha yumuşak görünür. Bunun bedeli daha fazla pil tüketimidir, bu yüzden çoğu cihaz içeriğe göre hızı otomatik düşüren adaptif yenileme kullanır.' },
  { id:'uzun-pil', ad:'5000 mAh+ Batarya', baslik:'5000 mAh ve Üzeri Bataryalı',
    test:p => num(p,'Pil (mAh)') >= 5000,
    aciklama:'5000 mAh ve üzeri batarya, yoğun kullanıcıların gün sonuna şarj aramadan ulaşmasını kolaylaştırır. Ancak gerçek pil ömrü sadece kapasiteye bağlı değildir: ekran boyutu, yenileme hızı ve işlemcinin verimliliği de belirleyicidir. Aynı kapasitede iki cihazdan daha verimli işlemciye sahip olan belirgin şekilde uzun dayanabilir.' },
  { id:'yuksek-mp', ad:'100MP+ Kamera', baslik:'100MP ve Üzeri Kameralı',
    test:p => num(p,'Kamera (MP)') >= 100,
    aciklama:'Yüksek megapiksel, daha fazla detay yakalama ve kırpma esnekliği sunar. Ancak megapiksel tek başına kamera kalitesini belirlemez; sensör boyutu, diyafram açıklığı ve görüntü işleme yazılımı en az onun kadar önemlidir. Küçük sensörlü 200MP bir kamera, büyük sensörlü 50MP bir kameranın gerisinde kalabilir.' },
  { id:'su-gecirmez', ad:'IP68 Su Direnci', baslik:'IP68 ve Üzeri Su Dirençli',
    test:p => /IP6[89]/i.test(p.specs['Su Geçirmezlik']||''),
    aciklama:'IP68, cihazın toza tamamen dayanıklı ve üreticinin belirttiği derinlik/süre koşullarında suya dirençli olduğunu gösterir. Bu bir "su geçirmez" garantisi değildir: tuzlu su, basınçlı su ve uzun süreli daldırma genellikle kapsam dışıdır ve çoğu üretici sıvı temasını garanti dışı sayar.' },
  { id:'12gb-ram', ad:'12GB+ RAM', baslik:'12GB ve Üzeri RAM\'li',
    test:p => num(p,'RAM (GB)') >= 12,
    // Elle yazılmış, kategoriye özel başlık, açıklama ve giriş (24 Aralık 2026 fiyatları).
    ozel:{ Telefon:{
      seoTitle:'12 GB RAM\'li Telefonlar: Hangisi Alınır, Kime Gerekli?',
      seoDesc:'12 GB RAM\'li telefonları fiyatıyla sıraladık. 8 GB kime yeter, sanal RAM neden aynı şey değil ve en ucuz mantıklı seçenek hangisi?',
      metin:[
        'Kısa cevap: oyun oynuyor ya da telefonu dört yıl ve üzeri kullanmayı düşünüyorsanız 12 GB RAM alın. Mesajlaşma, sosyal medya ve video için 8 GB yeter, aradaki parayı daha iyi kameraya ya da daha büyük depolamaya ayırmak daha doğru.',
        '24 Aralık 2026\'da Akakçe\'de yeni nesil ve 12 GB RAM\'li telefonlar arasında POCO X7 Pro 512 GB 31.200 TL\'den, bir üst nesli POCO X8 Pro 512 GB 35.850 TL\'den listeleniyordu. Oyun önceliğinizse ikisi de iyi bir başlangıç noktası.',
        'İlanlardaki "12 GB + 12 GB" ya da "24 GB\'a varan RAM" ifadesine dikkat edin. İkinci rakam sanal RAM\'dir, depolamanın bir bölümünü bellek gibi kullanır ve gerçek RAM kadar hızlı değildir. Karşılaştırırken yalnızca ilk rakama bakın.',
        'Aynı modelin 8 ve 12 GB sürümleri farklı fiyata satılıyor. Sepete eklemeden önce ilan başlığındaki RAM değerini ürünün kutu etiketiyle aynı mı diye sorun, çünkü en ucuz görünen ilan çoğu zaman düşük bellekli sürüme ait.' ] } },
    aciklama:'12GB ve üzeri bellek, çok sayıda uygulamayı arka planda açık tutmayı ve ağır oyunlarda takılma yaşamamayı kolaylaştırır. Günlük kullanım için 8GB çoğu kullanıcıya yeterken, yoğun çoklu görev ve uzun vadeli kullanım düşünülüyorsa 12GB anlamlı bir fark yaratır.' },
  { id:'oled', ad:'OLED Ekran', baslik:'OLED / AMOLED Ekranlı',
    test:p => /OLED|AMOLED/i.test(p.specs['Ekran Türü']||''),
    aciklama:'OLED panellerde her piksel kendi ışığını üretir; siyah gösterilirken piksel tamamen kapanır. Bu, LCD\'de elde edilemeyen gerçek siyah ve çok yüksek kontrast anlamına gelir. Koyu temalarda pil tasarrufu da sağlar. Karşılığında uzun süre sabit görüntü kalırsa kalıcı iz (burn-in) riski taşır.' },
  { id:'5g', ad:'5G Desteği', baslik:'5G Destekleyen',
    test:p => /5G/i.test(p.specs['Hücresel Teknoloji']||''),
    aciklama:'5G, uygun kapsama alanında 4G\'ye göre belirgin şekilde yüksek indirme hızı ve düşük gecikme sunar. Türkiye\'de 5G altyapısı yaygınlaşma sürecinde olduğundan, cihazın 5G desteklemesi bugünden çok yakın gelecek için bir yatırımdır.' },
  { id:'kalem', ad:'Kalem Desteği', baslik:'Kalem (Stylus) Destekleyen',
    test:p => /Var/i.test(p.specs['Kalem Desteği']||''),
    aciklama:'Aktif kalem desteği, not alma ve dijital çizim için gereklidir. Kalemin basınç hassasiyeti ve ekranın gecikme süresi (latency) deneyimi doğrudan etkiler. Bazı modellerde kalem kutudan çıkar, bazılarında ayrı satılır, toplam maliyeti hesaplarken bu farkı gözetmek gerekir.' },
  { id:'anc', ad:'Aktif Gürültü Engelleme', baslik:'ANC (Gürültü Engelleyici)',
    test:p => /Var/i.test(p.specs['Aktif Gürültü Engelleme (ANC)']||''),
    aciklama:'Aktif gürültü engelleme, mikrofonla algılanan ortam sesinin tersini üreterek gürültüyü sessizleştirir. Uçak, otobüs ve klima gibi sabit düşük frekanslı seslerde çok etkilidir; ani ve yüksek frekanslı sesleri ise tamamen değil kısmen azaltır. ANC açıkken pil tüketimi artar.' },
  // GPU modeli sayfaları: Google Trends "yükselen aramalar" verisinde (TR,
  // dizüstü kategorisi) en çok artış gösteren sorgular arasındaydı (RTX 4050-5090
  // arası, %20-40 artış). Sadece Dizüstü kategorisinde anlamlı olduğu için
  // test fonksiyonuna kategori kısıtı eklendi, diğer kategorilerde hiç eşleşmez.
  { id:'rtx-3050', ad:'RTX 3050', baslik:'RTX 3050 Ekran Kartlı',
    test:p => p.cat === 'Dizüstü' && /RTX\s*3050/i.test(p.specs['Ekran Kartı']||''),
    aciklama:'RTX 3050, NVIDIA firmasının 30 serisinin (Ampere mimarisi) giriş seviyesi dizüstü ekran kartıdır. Güncel oyunları orta ayarlarda akıcı çalıştırabilir ve DLSS (yapay zeka destekli görüntü yükseltme) desteği sunar, ancak üst segment RTX modellerine göre ray tracing performansı sınırlıdır.' },
  { id:'rtx-4050', ad:'RTX 4050', baslik:'RTX 4050 Ekran Kartlı',
    test:p => p.cat === 'Dizüstü' && /RTX\s*4050/i.test(p.specs['Ekran Kartı']||''),
    aciklama:'RTX 4050, NVIDIA firmasının 40 serisinin (Ada Lovelace mimarisi) giriş seviyesi dizüstü ekran kartıdır. 30 serisi eşdeğerlerine göre daha verimli çalışır ve DLSS 3 (kare üretimi dahil) desteği sunar; günümüz oyunlarını orta-yüksek ayarlarda çalıştırabilir.' },
  { id:'rtx-4060', ad:'RTX 4060', baslik:'RTX 4060 Ekran Kartlı',
    test:p => p.cat === 'Dizüstü' && /RTX\s*4060/i.test(p.specs['Ekran Kartı']||''),
    aciklama:'RTX 4060, 40 serisinin giriş-orta seviye dizüstü modelidir ve genellikle bu serinin en çok tercih edilen ekran kartlarından biridir. Güncel oyunları yüksek ayarlarda, DLSS 3 açıkken akıcı şekilde çalıştırabilecek performans sunar.' },
  { id:'rtx-5050', ad:'RTX 5050', baslik:'RTX 5050 Ekran Kartlı',
    test:p => p.cat === 'Dizüstü' && /RTX\s*5050/i.test(p.specs['Ekran Kartı']||''),
    aciklama:'RTX 5050, NVIDIA firmasının 50 serisinin (Blackwell mimarisi) giriş seviyesi dizüstü ekran kartıdır. Yeni nesil DLSS ve görüntü işleme teknolojilerinden faydalanır; bir önceki neslin giriş modellerine göre verimlilik artışı sunar.' },
  { id:'rtx-5060', ad:'RTX 5060', baslik:'RTX 5060 Ekran Kartlı',
    test:p => p.cat === 'Dizüstü' && /RTX\s*5060/i.test(p.specs['Ekran Kartı']||''),
    aciklama:'RTX 5060, 50 serisinin giriş-orta seviye dizüstü modelidir. Blackwell mimarisinin getirdiği verimlilik iyileştirmeleriyle, önceki neslin eşdeğer modellerine göre daha iyi performans/güç dengesi sunması beklenir.' },
  { id:'rtx-5070', ad:'RTX 5070', baslik:'RTX 5070 Ekran Kartlı',
    test:p => p.cat === 'Dizüstü' && /RTX\s*5070/i.test(p.specs['Ekran Kartı']||''),
    aciklama:'RTX 5070, 50 serisinin orta-üst seviye dizüstü ekran kartıdır. Güncel oyunları yüksek/ultra ayarlarda ve yeni nesil DLSS özellikleriyle çalıştırabilecek performans sunar; hem oyun hem içerik üretimi için dengeli bir seçenektir.' },
  { id:'rtx-5080', ad:'RTX 5080', baslik:'RTX 5080 Ekran Kartlı',
    test:p => p.cat === 'Dizüstü' && /RTX\s*5080/i.test(p.specs['Ekran Kartı']||''),
    aciklama:'RTX 5080, 50 serisinin üst segment dizüstü ekran kartlarından biridir. Yüksek çözünürlüklü oyun ve profesyonel içerik üretimi (video/3D render) için güçlü bir performans sunar, genellikle üst segment fiyat aralığındaki modellerde bulunur.' },
  { id:'rtx-5090', ad:'RTX 5090', baslik:'RTX 5090 Ekran Kartlı',
    test:p => p.cat === 'Dizüstü' && /RTX\s*5090/i.test(p.specs['Ekran Kartı']||''),
    aciklama:'RTX 5090, dizüstü segmentinde NVIDIA firmasının sunduğu en üst düzey ekran kartıdır. En yüksek çözünürlük ve ayarlarda oyun performansı ile profesyonel içerik üretimi (video render, 3D modelleme) için tasarlanmıştır; genellikle amiral gemisi fiyat segmentindeki modellerde yer alır.' },
  // Çocuk/SIM kartlı akıllı saat: Google Trends "yükselen aramalar" verisinde
  // (TR, akıllı saat kategorisi) en yüksek arama skoruna (96/100) sahip
  // sorgulardan biriydi. Sadece Akıllı Saat kategorisinde anlamlı olduğu
  // için test fonksiyonuna kategori kısıtı eklendi.
  { id:'cocuk-saati', ad:'Çocuk Akıllı Saati', baslik:'Çocuk/SIM Kartlı Akıllı Saatler',
    test:p => p.cat === 'Akıllı Saat' && /Evet/i.test(p.specs['Akıllı Çocuk Saati']||''),
    aciklama:'SIM kartlı çocuk akıllı saatleri, çocuğun ayrı bir telefonu olmadan arama/mesajlaşma yapabilmesini ve ebeveynin GPS üzerinden konumunu takip edebilmesini sağlar. Genelde ebeveyn kontrol uygulaması, güvenli bölge bildirimleri ve kısıtlı kişi listesi gibi ek güvenlik özellikleri sunar.' },
  // 4K Televizyon: Google Trends "yükselen aramalar" verisinde (TR,
  // televizyon kategorisi) "best budget 4k tvs" sorgusu (%300 artış) tespit
  // edilmişti. Gerçek katalog verisinde (seed-data.js) doğrulanmış alan
  // adları kullanılıyor, "Çözünürlük" (örn. "3840x2160") VEYA "Ekran Türü"
  // içinde "4K" geçmesi (örn. "4K QD-Mini LED") kontrol ediliyor; ikisinden
  // biri yeterli, çünkü bazı ürünlerde çözünürlük sayısal, bazılarında panel
  // tipiyle birlikte metinsel olarak belirtilmiş olabilir.
  { id:'4k-tv', ad:'4K Televizyon', baslik:'4K Çözünürlüklü Televizyonlar',
    test:p => p.cat === 'Televizyon' && (/3840\s*[x×]\s*2160/i.test(p.specs['Çözünürlük']||'') || /4K/i.test(p.specs['Ekran Türü']||'')),
    aciklama:'4K (3840x2160) çözünürlük, Full HD\'ye göre dört kat daha fazla piksel sunarak özellikle büyük ekranlarda çok daha net ve detaylı bir görüntü sağlar. Günümüzde çoğu yeni film/dizi içeriği ve oyun konsolu 4K çözünürlüğü destekler, bu da bu çözünürlükteki bir TV\'yi güncel içerik için avantajlı kılar.' },
];

// ---- Fiyat dilimleri ----
const TIERS = [
  { id:'10000-alti',  ad:'10.000 TL Altı',      min:0,      max:10000 },
  { id:'10000-30000', ad:'10.000 - 30.000 TL',  min:10000,  max:30000 },
  { id:'30000-60000', ad:'30.000 - 60.000 TL',  min:30000,  max:60000 },
  { id:'60000-ustu',  ad:'60.000 TL Üzeri',     min:60000,  max:Infinity },
];

function num(p, key){ return parseFloat(String(p.specs[key]||'').replace(',','.')) || 0; }
function priceOf(p){ return parseFloat(String(p.specs['Fiyat (₺)']||0).replace(/[^\d.]/g,'')) || 0; }
function esc(s){ return (s||'').toString().replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function slugify(name){
  const tr = {'ı':'i','İ':'i','ş':'s','Ş':'s','ğ':'g','Ğ':'g','ü':'u','Ü':'u','ö':'o','Ö':'o','ç':'c','Ç':'c'};
  return name.split('').map(ch => tr[ch] !== undefined ? tr[ch] : ch).join('')
    .toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
}
function productSlug(p){ return `${slugify(p.name)}-${p.id}`; }
function tl(n){ return Math.round(n).toLocaleString('tr-TR'); }

const GA = `<script src="/consent.js"></script>
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3653440823878417" crossorigin="anonymous"></script>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-Q14VG0SB56"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag("js", new Date());
  gtag("config", "G-Q14VG0SB56");
</script>`;

function nav(root){
  return `    <nav class="nav-links" id="navLinks">
      <a href="${root}index.html">Anasayfa</a>
      <a href="${root}haberler.html">Haberler</a>
      <a href="${root}yakinda-cikacak.html">Yakında Çıkacak</a>
      <a href="${root}karsilastirmalar.html">Karşılaştırmalar</a>
      <a href="${root}index.html#kategoriler">Katalog</a>
    </nav>`;
}
function footer(root){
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

function generateLandingPages({ products, computeScores, rootDir }){
  const outDir = path.join(rootDir, 'liste');
  if(fs.existsSync(outDir)) fs.rmSync(outDir, { recursive:true, force:true });
  fs.mkdirSync(outDir, { recursive:true });

  const catalog = products.filter(p => !p.upcoming);
  const scores = computeScores(catalog);
  const cats = [...new Set(catalog.map(p => p.cat))];
  const pages = [];       // sitemap'e girecekler
  let uretilen = 0;

  // ---- ortak sayfa şablonu ----
  function buildPage({ slug, cat, h1, title, desc, intro, items, faq, ilgili }){
    // Elle yazılmış başlık, açıklama, kısa cevap ve sorular (lib/editorial/liste.json).
    const ed = LISTE_EDITORIAL[slug] || {};
    title = ed.seoTitle || title; desc = ed.seoDesc || desc; faq = ed.sss ? [...ed.sss, faq[faq.length - 1]] : faq;
    const mainSlug = SLUG_MAP[cat];
    const sorted = [...items].sort((a,b) => (scores[b.id]||0) - (scores[a.id]||0));
    const selfUrl = `https://teknoversus.com.tr/liste/${slug}.html`;
    const dir = RULES.headDirectives(etkinSayi(slug, items.length), selfUrl, `https://teknoversus.com.tr/${mainSlug}.html`);

    const prices = sorted.map(priceOf).filter(x => x > 0);
    const enUcuz = prices.length ? Math.min(...prices) : null;
    const enPahali = prices.length ? Math.max(...prices) : null;
    const enIyi = sorted[0];

    // Kısa cevap (AI Summary), sayfanın özünü tek paragrafta verir
    const tldr = ed.kisa || `${cat} kategorisinde ${h1.toLowerCase()} ${items.length} model listelendi.` +
      (enUcuz ? ` Fiyatlar ${tl(enUcuz)} TL ile ${tl(enPahali)} TL arasında değişiyor.` : '') +
      (enIyi && scores[enIyi.id] != null ? ` Fiyat/performans skoruna göre en önde: ${enIyi.name} (${scores[enIyi.id]} puan).` : '');

    const tablo = sorted.map((p,i) => `      <tr style="border-bottom:1px solid var(--line);">
        <td style="padding:8px 10px 8px 0;">${i+1}</td>
        <td style="padding:8px 10px 8px 0;"><a href="../urun/${productSlug(p)}.html">${esc(p.name)}</a></td>
        <td style="padding:8px 10px;font-family:'Inter',sans-serif;">${priceOf(p) ? tl(priceOf(p))+' ₺' : 'Satışta değil'}</td>
        <td style="padding:8px 10px 8px 0;font-family:'Inter',sans-serif;">${puan.detay(p).perf ?? 'yok'}</td>
        <td style="padding:8px 10px 8px 0;font-family:'Inter',sans-serif;">${scores[p.id] ?? 'yok'}</td>
        <td style="padding:8px 0;font-family:'Inter',sans-serif;">%${puan.veri(p).data_completeness}</td>
      </tr>`).join('\n');

    const faqSchema = { "@context":"https://schema.org", "@type":"FAQPage",
      "mainEntity": faq.map(f => ({ "@type":"Question", "name":f.q,
        "acceptedAnswer":{ "@type":"Answer", "text":f.a } })) };

    const itemListSchema = { "@context":"https://schema.org", "@type":"ItemList",
      "name": h1, "description": tldr, "numberOfItems": items.length,
      "itemListOrder":"https://schema.org/ItemListOrderDescending",
      // Algoritmik puan Review/Product olarak işaretlenmez (bkz. generate-comparisons.js).
      "itemListElement": sorted.slice(0,10).map((p,i) => ({ "@type":"ListItem", "position":i+1,
        "name":p.name, "url":`https://teknoversus.com.tr/urun/${productSlug(p)}.html` })) };

    return `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}" />
${dir.robots}
${dir.canonical}
<link rel="stylesheet" href="../styles.css" />
<script type="application/ld+json">
${JSON.stringify(faqSchema, null, 2)}
</script>
<script type="application/ld+json">
${JSON.stringify(itemListSchema, null, 2)}
</script>
<link rel="icon" href="/favicon.ico" sizes="any" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
<link rel="manifest" href="/manifest.json" />
<meta name="theme-color" content="#2B6CB0" />
${GA}
</head>
<body>

<header class="site">
  <div class="wrap nav">
    <div class="brand"><a href="../index.html"><picture><source srcset="../assets/logo-header.webp" type="image/webp"/><img src="../assets/logo-header.png" class="brand-logo" alt="TeknoVersus logo" width="144" height="60" decoding="async"/></picture><span class="brand-text"><span class="tekno">TEKNO</span><span class="versus">VERSUS</span></span></a></div>
${nav('../')}
    <button class="burger" id="burgerBtn">☰</button>
  </div>
</header>

<main class="detail-wrap" style="max-width:820px;">
  <div class="breadcrumb">
    <a href="../index.html">Anasayfa</a> / <a href="../${mainSlug}.html">${esc(cat)}</a> / ${esc(h1)}
  </div>
  <h1 class="product-page-h1" style="margin:12px 0 18px;">${esc(h1)}</h1>

  <div class="product-notice" style="background:#F0F7FF;border-color:#B8D4F0;margin-bottom:20px;">
    <strong>Kısa cevap:</strong> ${esc(tldr)}
  </div>

${ed.kisa ? listeEditorHTML(ed) + '\n' + intro : intro + '\n' + listeEditorHTML(ed)}
  <h2 style="font-size:15px;margin:24px 0 10px;">Fiyat/Performans Sıralaması</h2>
  <table style="width:100%;border-collapse:collapse;font-size:13.5px;margin-bottom:20px;">
    <thead><tr style="border-bottom:2px solid var(--line);">
      <th style="text-align:left;padding:6px 10px 6px 0;">#</th>
      <th style="text-align:left;padding:6px 10px 6px 0;">Ürün</th>
      <th style="text-align:left;padding:6px 10px;">Fiyat</th>
      <th style="text-align:left;padding:6px 10px 6px 0;">Teknik performans</th><th style="text-align:left;padding:6px 10px 6px 0;">Fiyat/performans</th><th style="text-align:left;padding:6px 0;">Veri</th>
    </tr></thead>
    <tbody>
${tablo}
    </tbody>
  </table>

  <h2 style="font-size:15px;margin:24px 0 10px;">Sıkça Sorulan Sorular</h2>
${faq.map(f => `  <div style="margin-bottom:14px;">
    <div style="font-weight:600;font-size:14px;margin-bottom:4px;">${esc(f.q)}</div>
    <div style="font-size:13.5px;color:var(--ink-soft);line-height:1.6;">${esc(f.a)}</div>
  </div>`).join('\n')}

  <p class="product-notice" style="margin-top:24px;">
    Bu liste, kataloğumuzdaki ürünlerin teknik verilerinden otomatik oluşturulur ve her güncellemede
    yeniden hesaplanır. Fiyat/performans skoru kategori içi göreli bir karşılaştırmadır;
    hesaplamayı <a href="../puanlama-yontemi.html">puanlama yöntemi</a> sayfasında açıkladık.
  </p>

  <h2 style="font-size:15px;margin:24px 0 10px;">İlgili Listeler</h2>
  <div style="display:flex;gap:8px;flex-wrap:wrap;">
    <a class="chip-filter" href="../${mainSlug}.html">Tüm ${esc(cat)} Kataloğu</a>
    <a class="chip-filter" href="../karsilastirmalar.html">Karşılaştırmalar</a>
    ${ilgili}
  </div>
</main>

${footer('../')}
<script>document.getElementById('burgerBtn').addEventListener('click', ()=> document.getElementById('navLinks').classList.toggle('open'));</script>
</body>
</html>
`;
  }

  // ---- 1) ÖZELLİK landing sayfaları ----
  cats.forEach(cat => {
    const catItems = catalog.filter(p => p.cat === cat);
    FEATURES.forEach(f => {
      const items = catItems.filter(f.test);
      if(!RULES.shouldGenerate(items.length)) return;

      const slug = `${f.id}-${SLUG_MAP[cat]}`;
      const h1 = `${f.baslik} ${cat}lar`;
      const prices = items.map(priceOf).filter(x=>x>0);
      const ort = prices.length ? Math.round(prices.reduce((a,b)=>a+b,0)/prices.length) : null;
      const oran = Math.round(items.length / catItems.length * 100);

      const ozel = (f.ozel || {})[cat] || {};
      const intro = `${(ozel.metin || []).map(x => `  <p style="font-size:14px;line-height:1.7;">${esc(x)}</p>\n`).join('')}  <p style="font-size:14px;line-height:1.7;">${esc(f.aciklama)}</p>
  <p style="font-size:14px;line-height:1.7;">Kataloğumuzdaki ${catItems.length} ${cat.toLowerCase()} modelinden ${items.length} tanesi bu özelliği taşıyor (yaklaşık %${oran}).${ort ? ` Bu modellerin ortalama fiyatı ${tl(ort)} TL.` : ''} Aşağıdaki liste fiyat/performans skoruna göre sıralanmıştır: skor, ürünün teknik özelliklerinin fiyatına oranını kategori içinde göreli olarak ölçer, yani üstteki modeller "paranın karşılığını en iyi veren" seçeneklerdir.</p>
  <p style="font-size:14px;line-height:1.7;">Listedeki her ürünün kendi sayfasında tam teknik özellik tablosu, alım rehberi ve incelemesi bulunuyor. İki modeli doğrudan yan yana kıyaslamak isterseniz karşılaştırma aracını kullanabilirsiniz.</p>`;

      const faq = [
        { q:`${cat} kategorisinde kaç model ${f.ad.toLowerCase()} sunuyor?`,
          a:`Kataloğumuzdaki ${catItems.length} ${cat.toLowerCase()} modelinden ${items.length} tanesi ${f.ad.toLowerCase()} özelliğine sahip.` },
        { q:`${f.ad} olan en iyi fiyat/performanslı ${cat.toLowerCase()} hangisi?`,
          a: items.length ? `Fiyat/performans skoruna göre ${[...items].sort((a,b)=>(scores[b.id]||0)-(scores[a.id]||0))[0].name} bu listenin başında yer alıyor.` : 'Bu kategoride uygun model bulunamadı.' },
        { q:`${f.ad} neden önemli?`, a: f.aciklama.split('.')[0] + '.' },
      ];

      const ilgili = FEATURES.filter(x => x.id !== f.id)
        .filter(x => RULES.shouldGenerate(catItems.filter(x.test).length))
        .slice(0,3)
        .map(x => `<a class="chip-filter" href="${x.id}-${SLUG_MAP[cat]}.html">${esc(x.baslik)} ${esc(cat)}lar</a>`).join('\n    ');

      const html = buildPage({ slug, cat, h1,
        title: ozel.seoTitle || `${h1}, Fiyat ve Karşılaştırma ${new Date().getFullYear()} | TeknoVersus`,
        desc: ozel.seoDesc || `${cat} kategorisinde ${f.ad.toLowerCase()} sunan ${items.length} model. Fiyat/performans skoruna göre sıralı liste, güncel fiyatlar ve karşılaştırma.`,
        intro, items, faq, ilgili });

      fs.writeFileSync(path.join(outDir, `${slug}.html`), html);
      uretilen++;
      if(RULES.shouldIndex(etkinSayi(slug, items.length))) pages.push({ url:`liste/${slug}.html`, priority:RULES.sitemapPriority(items.length) });
    });
  });

  // ---- 2) FİYAT landing sayfaları ----
  cats.forEach(cat => {
    const catItems = catalog.filter(p => p.cat === cat);
    TIERS.forEach(t => {
      const items = catItems.filter(p => { const v = priceOf(p); return v > 0 && v >= t.min && v < t.max; });
      if(!RULES.shouldGenerate(items.length)) return;

      const slug = `${t.id}-${SLUG_MAP[cat]}`;
      const h1 = `${t.ad} ${cat}lar`;
      const prices = items.map(priceOf);
      const enUcuz = Math.min(...prices), enPahali = Math.max(...prices);
      const enIyi = [...items].sort((a,b)=>(scores[b.id]||0)-(scores[a.id]||0))[0];

      const intro = `  <p style="font-size:14px;line-height:1.7;">${t.ad} fiyat aralığındaki ${cat.toLowerCase()} modellerini bir arada listeledik. Bu aralıkta kataloğumuzda ${items.length} model bulunuyor; fiyatlar ${tl(enUcuz)} TL ile ${tl(enPahali)} TL arasında değişiyor.</p>
  <p style="font-size:14px;line-height:1.7;">Liste, fiyat/performans skoruna göre sıralanmıştır. Bu skor, ürünün teknik özelliklerini kategori içindeki en düşük ve en yüksek değerlere göre normalize edip fiyatına oranlayarak hesaplanır. Yani listenin üst sıraları "en pahalı" ya da "en güçlü" modeller değil, <strong>ödediğiniz paranın karşılığını en iyi veren</strong> modellerdir. Bu aralıkta öne çıkan model ${enIyi ? esc(enIyi.name) : '—'}.</p>
  <p style="font-size:14px;line-height:1.7;">Bütçe belirlerken şunu göz önünde bulundurmakta fayda var: aynı fiyat aralığındaki iki ürün çok farklı önceliklere hitap edebilir. Biri kameraya, diğeri pil ömrüne ağırlık vermiş olabilir. Aşağıdaki listeden ilgilendiğiniz modele girip tam özellik tablosunu incelemenizi, gerekirse iki modeli yan yana karşılaştırmanızı öneririz.</p>`;

      const faq = [
        { q:`${t.ad} bütçeyle hangi ${cat.toLowerCase()} alınır?`,
          a:`Bu aralıkta kataloğumuzda ${items.length} model var. Fiyat/performans skoruna göre en önde ${enIyi ? enIyi.name : '—'} yer alıyor.` },
        { q:`${t.ad} ${cat.toLowerCase()} fiyatları ne kadar?`,
          a:`Bu listedeki modellerin fiyatları ${tl(enUcuz)} TL ile ${tl(enPahali)} TL arasında değişiyor. Fiyatlar düzenli olarak güncellenir ancak anlık piyasa değişimlerini yansıtmayabilir.` },
        { q:`Fiyat/performans skoru nasıl hesaplanıyor?`,
          a:`Kategorinin belirleyici özellikleri (işlemci sınıfı, pil, ekran paneli gibi) önem derecesine göre ağırlıklandırılarak bir performans puanı çıkarılır; bu puan yumuşatılmış bir fiyat oranı ve ürünün güncelliğiyle birleştirilir. Detaylı yöntem Hakkımızda sayfasında açıklanmıştır.` },
      ];

      const ilgili = TIERS.filter(x => x.id !== t.id)
        .filter(x => RULES.shouldGenerate(catItems.filter(p => { const v=priceOf(p); return v>0 && v>=x.min && v<x.max; }).length))
        .map(x => `<a class="chip-filter" href="${x.id}-${SLUG_MAP[cat]}.html">${esc(x.ad)} ${esc(cat)}lar</a>`).join('\n    ');

      const html = buildPage({ slug, cat, h1,
        title:`${h1}, En İyi Modeller ve Fiyatları ${new Date().getFullYear()} | TeknoVersus`,
        desc:`${t.ad} ${cat.toLowerCase()} modelleri: ${items.length} seçenek, fiyat/performans skoruna göre sıralı. Güncel fiyatlar ve karşılaştırma.`,
        intro, items, faq, ilgili });

      fs.writeFileSync(path.join(outDir, `${slug}.html`), html);
      uretilen++;
      if(RULES.shouldIndex(etkinSayi(slug, items.length))) pages.push({ url:`liste/${slug}.html`, priority:RULES.sitemapPriority(items.length) });
    });
  });

  // ---- HUB: kategori sayfalarına "Popüler Listeler" bloğu (idempotent) ----
  // Bu blok olmadan landing sayfaları yetim (orphan) kalır: kullanıcı
  // ulaşamaz, arama motoru iç link sinyali göremez. 8+ ürünlü (yüksek
  // öncelikli) sayfalar önce, sonra 4-7 ürünlüler listelenir; noindex olan
  // ince sayfalara HUB'dan link verilmez.
  const MS = '<!-- LISTELER_START -->', ME = '<!-- LISTELER_END -->';
  cats.forEach(cat => {
    const catItems = catalog.filter(p => p.cat === cat);
    const mainSlug = SLUG_MAP[cat];
    const file = path.join(rootDir, `${mainSlug}.html`);
    if(!fs.existsSync(file)) return;

    const linkler = [];
    TIERS.forEach(t => {
      const n = catItems.filter(p => { const v = priceOf(p); return v>0 && v>=t.min && v<t.max; }).length;
      if(RULES.shouldIndex(n)) linkler.push({ n, href:`liste/${t.id}-${mainSlug}.html`, ad:`${t.ad} ${cat}lar` });
    });
    FEATURES.forEach(f => {
      const n = catItems.filter(f.test).length;
      if(RULES.shouldIndex(n)) linkler.push({ n, href:`liste/${f.id}-${mainSlug}.html`, ad:`${f.baslik} ${cat}lar` });
    });
    if(!linkler.length) return;

    linkler.sort((a,b) => b.n - a.n); // en çok ürünlü (en güçlü) sayfa önce
    const chips = linkler.map(l => `<a class="chip-filter" href="${l.href}">${esc(l.ad)} (${l.n})</a>`).join('\n      ');
    const blok = `${MS}
    <section style="margin:20px 0;">
      <h2 style="font-size:15px;margin:0 0 10px;">Bütçene ve İhtiyacına Göre ${esc(cat)} Listeleri</h2>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
      ${chips}
      </div>
    </section>
    ${ME}`;

    let html = fs.readFileSync(file, 'utf8');
    const rx = new RegExp(MS + '[\\s\\S]*?' + ME);
    html = rx.test(html) ? html.replace(rx, blok) : html.replace('</main>', `  ${blok}\n</main>`);
    fs.writeFileSync(file, html);
  });
  console.log('Kategori sayfalarına "Popüler Listeler" hub bloğu eklendi.');

  console.log(`${uretilen} özellik/fiyat landing sayfası oluşturuldu (${pages.length} tanesi indekslenebilir) -> liste/`);

  // ---- sitemap: SADECE indekslenebilir olanlar ----
  const sitemapPath = path.join(rootDir, 'sitemap.xml');
  if(fs.existsSync(sitemapPath)){
    let xml = fs.readFileSync(sitemapPath, 'utf8');
    xml = xml.replace(/\s*<url>\s*<loc>[^<]*\/liste\/[^<]*<\/loc>[\s\S]*?<\/url>/g, '');
    const today = new Date().toISOString().slice(0,10);
    const entries = pages.map(p => `  <url>
    <loc>https://teknoversus.com.tr/${p.url}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${p.priority}</priority>
  </url>`).join('\n');
    if(entries) xml = xml.replace('</urlset>', `${entries}\n</urlset>`);
    fs.writeFileSync(sitemapPath, xml);
    console.log(`sitemap.xml güncellendi, +${pages.length} landing URL'si eklendi (ince sayfalar hariç).`);
  }

  return { pages, FEATURES, TIERS };
}

module.exports = { generateLandingPages, FEATURES, TIERS, SLUG_MAP };
