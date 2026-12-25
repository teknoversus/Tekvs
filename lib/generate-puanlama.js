// TeknoVersus: "Puanlar nasıl hesaplanır" sayfası (25 Aralık 2026).
// Ağırlık tabloları shared.js SCORE_FEATURES'tan, örnekler güncel katalogdan üretilir;
// ağırlık değişince sayfa da kendiliğinden değişir. Metin elle yazılmıştır.
const fs = require('fs');
const path = require('path');
const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

// SCORE_FEATURES sırasıyla birebir aynı olmalı; uzunluk tutmazsa o tablo atlanır.
const AD = {
  'Telefon': ['İşlemci (sınıfı ve yılı)','RAM','Depolama','Pil kapasitesi','Şarj gücü','Ana kamera çözünürlüğü','Arka kamera sayısı','Ön kamera','Yenileme hızı','Ekran paneli','Ekran çözünürlüğü','Su direnci','5G / 4G'],
  'Dizüstü': ['İşlemci','Ekran kartı','RAM','Depolama','Pil','Yenileme hızı','Ekran paneli','Ekran çözünürlüğü','Ağırlık (hafif olan iyi)'],
  'Tablet': ['İşlemci','RAM','Depolama','Pil kapasitesi','Yenileme hızı','Ekran paneli','Ekran çözünürlüğü','Arka kamera','Ön kamera','Kalem desteği'],
  'Kulaklık': ['Aktif gürültü engelleme','Pil süresi','Bluetooth sürümü','Su ve ter direnci','Kablosuz şarj','Hızlı şarj'],
  'Akıllı Saat': ['Pil süresi','İşletim sistemi','GPS','Sensörler','Su direnci','Ekran paneli','Kasa malzemesi'],
  'Televizyon': ['Panel türü','Yenileme hızı','Ekran boyutu','HDR desteği','Ses gücü'],
  'Kamera': ['Sensör boyutu','Çözünürlük','Video','ISO aralığı','Su ve toz direnci']
};
const NOT = {
  'Telefon': 'Telefonda günlük hızı ve kullanım ömrünü en çok işlemci belirliyor, bu yüzden tek başına en ağır kalem o. Megapikselin payı bilerek küçük: 200 MP yazan ucuz bir telefon, 48 MP kameralı bir amiral gemisini geçmemeli.',
  'Dizüstü': 'Pil süresi üreticilerin farklı testlerine dayandığı için saat ya da watt saat değerinden hangisi varsa o kullanılır. Hafiflik puan kazandırır, çünkü dizüstü taşınmak için alınır.',
  'Tablet': 'Kameranın payı küçük, ekran ve işlemcinin payı büyük. Kalem desteği küçük bir artı olarak sayılır.',
  'Kulaklık': 'Ses karakterini teknik tablodan okumak mümkün değil. Puan yalnızca ölçülebilen özellikleri karşılaştırır, sesin kulağınıza nasıl geleceğini söylemez. Alırken bunu aklınızda tutun.',
  'Akıllı Saat': 'Uygulama yüklenebilen sistemler ve dahili GPS puanı yükseltir. Uzun pil ömrü logaritmik ölçülür, yani 10 günden 20 güne çıkmak 1 günden 2 güne çıkmak kadar değerli sayılır.',
  'Televizyon': 'En ağır kalem panel türü. Ekran boyutunun payı küçük tutuldu, büyük televizyon daha iyi televizyon demek değildir.',
  'Kamera': 'Lens seçimi ve otomatik netleme başarısı puana girmez, çünkü bunları karşılaştıracak ortak bir rakam yok. Kamera alırken bu iki konuyu incelemelerden okuyun.'
};
const SLUG = { 'Telefon':'telefon','Dizüstü':'dizustu','Tablet':'tablet','Kulaklık':'kulaklik','Akıllı Saat':'akilli-saat','Televizyon':'televizyon','Kamera':'kamera' };

function generatePuanlama({ products, computeScores, computePerfScores, scoreFeatures, productSlug, rootDir }){
  const kaynak = path.join(rootDir, 'iletisim.html');
  if(!fs.existsSync(kaynak) || !scoreFeatures) return null;
  const k = fs.readFileSync(kaynak, 'utf8');
  const url = 'https://teknoversus.com.tr/puanlama-yontemi.html';
  const perf = computePerfScores(products), fp = computeScores(products);
  const fiyat = p => parseFloat(String((p.specs || {})['Fiyat (₺)'] || '').replace(',', '.')) || 0;
  const tl = n => Math.round(n).toLocaleString('tr-TR');

  const tablolar = Object.keys(AD).map(cat => {
    const f = scoreFeatures[cat];
    if(!f || f.length !== AD[cat].length) return '';
    const top = f.reduce((a, x) => a + x.w, 0);
    const satir = f.map((x, i) => ({ ad: AD[cat][i], y: x.w / top * 100 })).sort((a, b) => b.y - a.y);
    return `
  <h3 style="font-size:16px;margin:26px 0 8px;">${esc(cat)}</h3>
  <p style="font-size:14.5px;line-height:1.75;">${esc(NOT[cat])}</p>
  <table style="width:100%;border-collapse:collapse;font-size:14px;margin:0 0 8px;">
    <thead><tr><th scope="col" style="text-align:left;padding:7px 10px 7px 0;border-bottom:2px solid var(--line);">Özellik</th><th scope="col" style="text-align:right;padding:7px 0;border-bottom:2px solid var(--line);">Puandaki payı</th></tr></thead>
    <tbody>
${satir.map(s => `      <tr><td style="padding:7px 10px 7px 0;border-bottom:1px solid var(--line);">${esc(s.ad)}</td><td style="padding:7px 0;border-bottom:1px solid var(--line);text-align:right;font-weight:600;">%${s.y.toFixed(s.y < 10 ? 1 : 0).replace('.', ',')}</td></tr>`).join('\n')}
    </tbody>
  </table>
  <p style="font-size:13px;margin:0;"><a href="${SLUG[cat]}.html">${esc(cat)} listesini puana göre gör</a></p>`;
  }).join('\n');

  // Örnek: fiyatı bilinen telefonlardan performansı en yüksek 1 ve F/P'si en yüksek 1 model.
  const tel = products.filter(p => p.cat === 'Telefon' && !p.upcoming && fiyat(p) > 0 && fp[p.id] != null);
  const a = tel.filter(p => fp[p.id] < 60).sort((x, y) => perf[y.id] - perf[x.id])[0];
  const b = tel.sort((x, y) => fp[y.id] - fp[x.id])[0];
  const kart = p => `<li><a href="urun/${productSlug(p)}.html">${esc(p.name)}</a>, ${tl(fiyat(p))} TL. Performans <strong>${perf[p.id]}</strong>, fiyat/performans <strong>${fp[p.id]}</strong>.</li>`;
  const ornek = a && b && a.id !== b.id ? `
  <h2 style="font-size:18px;margin:32px 0 10px;">İki puan neden farklı çıkar?</h2>
  <p style="font-size:14.5px;line-height:1.75;">Kataloğumuzdan bugünkü değerlerle iki telefon:</p>
  <ul style="font-size:14.5px;line-height:1.9;padding-left:20px;">${kart(a)}${kart(b)}</ul>
  <p style="font-size:14.5px;line-height:1.75;">İlki daha güçlü bir telefon, ikincisi parasına göre daha çok şey veriyor. En iyisini isteyen birinci sütuna, bütçesini zorlamak istemeyen ikinci sütuna bakmalı. Yüksek fiyat/performans puanı "en iyi telefon" demek değildir.</p>` : '';

  const sss = [
    ['Puanlar elle değiştiriliyor mu?', 'Hayır. Puanlar kataloğa girilen teknik özellik ve fiyatlardan otomatik hesaplanıyor. Bir markanın ödeme yaparak puanını yükseltmesi mümkün değil.'],
    ['Aynı ürünün puanı neden değişti?', 'Fiyatı değiştiyse, kategoriye yeni ürün eklendiyse ya da eksik bir özelliği tamamlandıysa puan yeniden hesaplanır. Ürünler birbirine göre ölçüldüğü için yeni bir model eskileri biraz aşağı itebilir.'],
    ['Bir üründe neden fiyat/performans puanı yok?', 'Güncel Türkiye fiyatını bilmediğimiz ürüne bu puanı vermiyoruz. Performans puanı yine gösterilir.'],
    ['Bir telefonun puanı ile tabletin puanı karşılaştırılır mı?', 'Karşılaştırılmaz. Her ürün yalnızca kendi kategorisindekilerle ölçülür. 80 puanlık tablet ile 80 puanlık telefon aynı güçte demek değildir.']
  ];
  const p = t => `  <p style="font-size:14.5px;line-height:1.75;">${t}</p>`;
  const main = `<main class="detail-wrap" style="max-width:820px;">
  <div class="breadcrumb"><a href="index.html">Anasayfa</a> / <a href="hakkimizda.html">Hakkımızda</a> / Puanlama yöntemi</div>
  <h1 class="product-page-h1" style="margin:12px 0 14px;">Puanlar Nasıl Hesaplanır?</h1>
  <div class="product-notice" style="background:#F0F7FF;border-color:#B8D4F0;margin-bottom:20px;"><strong>Kısa cevap:</strong> Her ürünün iki puanı var. Teknik performans puanı ürünün ne kadar güçlü olduğunu, fiyat/performans puanı fiyatına göre ne kadar iyi olduğunu gösterir. İkisi de teknik verilerden otomatik hesaplanır, ürünler elimizde test edilmez.</div>
${p('TeknoVersus\'ta gördüğünüz rakamların nereden geldiğini bilmenizi istiyoruz. Bu sayfada kullandığımız bütün ağırlıklar açık. Tablolar sitenin hesap yaptığı aynı veriden üretiliyor, ağırlık değişirse burası da değişir.')}
  <h2 style="font-size:18px;margin:28px 0 10px;">Performans puanı</h2>
${p('Fiyata hiç bakmaz. Ürünün her özelliği, kendi kategorisindeki diğer ürünlerle karşılaştırılıp 0 ile 1 arasında bir değer alır. Bu değerler aşağıdaki paylarla çarpılıp toplanır.')}
${p('RAM ve depolama gibi katlanarak büyüyen değerlerde logaritmik ölçek kullanırız. 8 GB\'tan 16 GB\'a çıkmak hissedilir, 32\'den 40\'a çıkmak hissedilmez, puan da bunu yansıtır. Mobil işlemcilerde çipin sınıfına ve çıktığı yıla bakarız, benchmark puanı uydurmayız.')}
${p('Kategorideki uç değerler çoğu zaman veri hatasıdır. Bu yüzden en düşük ve en yüksek yüzde 5\'lik dilim ölçeğin sınırı kabul edilir, akla yatkın aralığın dışındaki değer hiç sayılmaz.')}
  <h2 style="font-size:18px;margin:28px 0 10px;">Fiyat/performans puanı</h2>
${p('Önce kategorideki fiyatlı ürünlerden bir eğri çıkarırız: şu fiyata genelde ne kadar performans alınıyor? Sonra ürünün bu beklentinin üstünde mi altında mı kaldığına bakarız.')}
  <ul style="font-size:14.5px;line-height:1.9;padding-left:20px;"><li><strong>70 ve üstü:</strong> fiyatına göre belirgin güçlü.</li><li><strong>50 civarı:</strong> fiyatının tipik karşılığı.</li><li><strong>30 ve altı:</strong> aynı paraya daha iyisi bulunur.</li></ul>
${p('Yalnızca ucuz olduğu için zayıf bir ürünün en tepeye çıkmasını engelleyen bir sınır var: fiyat/performans puanı, performans puanını en çok 40 geçebilir.')}
${ornek}
  <h2 style="font-size:18px;margin:32px 0 10px;">Kategorilere göre ağırlıklar</h2>
${tablolar}
  <h2 style="font-size:18px;margin:32px 0 10px;">Eksik bilgi olunca ne yapıyoruz?</h2>
${p('Üç durumu birbirinden ayırıyoruz. "Yok" bilinen bir değerdir ve düşük puan alır. Sıfır da öyle. "Bilinmiyor" ise ürünün aleyhine yazılmaz: bilinen özelliklerin ağırlığı yeniden dağıtılır ve eksik kalem ürünün kendi seviyesine göre doldurulur.')}
${p('Eksik bilgi avantaja da dönüşmesin diye, bilinen veri azaldıkça puanı kategori ortalamasına yaklaştırıyoruz. Belirleyici ağırlığın yüzde 60\'ından azı biliniyorsa puan ortalamayı geçemez, yüzde 40\'ından azı biliniyorsa hiç puan vermiyoruz. İşlemci, panel türü ya da sensör boyutu gibi temel bir özellik eksikse ürün hiçbir karşılaştırmada kesin kazanan gösterilmez.')}
  <h2 style="font-size:18px;margin:28px 0 10px;">Veri yeterliliği ne demek?</h2>
${p('Her kategoride temel saydığımız 8 ile 16 özellik var. Veri yeterliliği, bunların kaçını bildiğimizi yüzde olarak gösterir. Bir üründe %96, diğerinde %55 yazıyorsa ikinci ürünün puanına daha temkinli bakın.')}
  <ul style="font-size:14.5px;line-height:1.9;padding-left:20px;"><li><strong>%90 - 100:</strong> yüksek.</li><li><strong>%75 - 89:</strong> iyi.</li><li><strong>%60 - 74:</strong> sınırlı.</li><li><strong>%60 altı:</strong> yetersiz, kesin hüküm vermeyiz.</li></ul>
  <h2 style="font-size:18px;margin:28px 0 10px;">Mobil işlemcide yıllık indirim neden %16?</h2>
${p('Çipler her yıl hızlandığı için eski bir amiral gemisi çipine yeni çiple aynı puanı veremeyiz. Oranı kafadan seçmedik. 2023 ile 2026 arasında yayımlanan Geekbench 6 sonuçlarında Apple\'ın Pro çipleri yılda yaklaşık yüzde 19, Snapdragon 8 serisi yaklaşık yüzde 20 hızlanmış. Her yıl geriye gidişte çarpan bu yüzden 0,84. Bu sonuçları yalnız oranı bulmak için kullandık, hiçbir telefona test puanı yazmıyoruz.')}
  <h2 style="font-size:18px;margin:28px 0 10px;">Fiyatlar ne kadar güncel?</h2>
${p('Fiyatın altında son kontrol gününü yazıyoruz. İki haftayı geçen fiyatta "kontrol edin", 30 günü geçende "güncel olmayabilir" uyarısı çıkar. 30 günü geçen ya da tarihi kayıtlı olmayan fiyatlar, fiyata göre sıralamada güncel olanların arkasına düşer. Tahmini fiyatla fiyat/performans puanı hesaplamıyoruz.')}
  <h2 style="font-size:18px;margin:28px 0 10px;">Bu puanların söyleyemediği şeyler</h2>
${p('Puan, malzeme kalitesini, ekran renk doğruluğunu, yazılımın ne kadar akıcı olduğunu, servis kalitesini ve kullanıcı memnuniyetini ölçmez. Bunları tek bir rakama sığdırmaya çalışmak sizi yanıltırdı. Kararınızı puanla başlatın, inceleme ve karşılaştırma metinleriyle bitirin.')}
${p('Bir üründe yanlış özellik ya da eski fiyat görürseniz <a href="iletisim.html">bize yazın</a>. Düzeltme yapıldığında puan bir sonraki güncellemede kendiliğinden yenilenir.')}
  <h2 style="font-size:18px;margin:32px 0 10px;">Sıkça sorulan sorular</h2>
${sss.map(([q, c]) => `  <div style="margin-bottom:14px;"><div style="font-weight:600;font-size:14.5px;margin-bottom:4px;">${esc(q)}</div><div style="font-size:14px;color:var(--ink-soft);line-height:1.65;">${esc(c)}</div></div>`).join('\n')}
  <p style="font-size:12.5px;color:var(--ink-soft);margin:20px 0 0;"><a href="yazar/sinan-tanri.html" rel="author" style="color:inherit;">Sinan Tanrı</a> · TeknoVersus</p>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px;"><a class="chip-filter" href="hakkimizda.html">Hakkımızda</a><a class="chip-filter" href="karsilastirmalar.html">Karşılaştırmalar</a><a class="chip-filter" href="iletisim.html">Hata bildir</a></div>
</main>`;
  let h = k.replace(/<main[\s\S]*?<\/main>/, () => main)
    .replace(/<title>[\s\S]*?<\/title>/, '<title>Puanlar Nasıl Hesaplanır? Puanlama Yöntemimiz | TeknoVersus</title>')
    .replace(/<meta name="description"[^>]*>/, '<meta name="description" content="TeknoVersus performans ve fiyat/performans puanları nasıl hesaplanıyor? Yedi kategoride hangi özelliğin puandaki payı ne kadar, tablolarla açıkladık." />')
    .replace(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${url}" />`)
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\s*/g, '')
    .replace(/(<meta property="og:url" content=")[^"]*/, `$1${url}`)
    .replace(/(<meta (?:property="og:title"|name="twitter:title") content=")[^"]*/g, '$1Puanlar Nasıl Hesaplanır? Puanlama Yöntemimiz')
    .replace(/(<meta (?:property="og:description"|name="twitter:description") content=")[^"]*/g, '$1Performans ve fiyat/performans puanlarında hangi özelliğin payı ne kadar, tablolarla açıkladık.');
  const ld = { '@context':'https://schema.org', '@type':'FAQPage', mainEntity: sss.map(([q, c]) => ({ '@type':'Question', name:q, acceptedAnswer:{ '@type':'Answer', text:c } })) };
  h = h.replace('</head>', () => `<script type="application/ld+json">\n${JSON.stringify(ld)}\n</script>\n</head>`);
  fs.writeFileSync(path.join(rootDir, 'puanlama-yontemi.html'), h);
  console.log('Puanlama yöntemi sayfası oluşturuldu -> puanlama-yontemi.html');
  return 'puanlama-yontemi.html';
}
module.exports = { generatePuanlama };
