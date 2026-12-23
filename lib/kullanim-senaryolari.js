// Karşılaştırma sayfası: "Kullanımına göre hangisi?" bölümü (23 Aralık 2026).
// Eskiden aynı değerler sayfada dört kez geçiyordu (artı/eksi kutuları, "Rakamlarla farklar",
// "Hangisini seçmeli?" ve tablo). Rakamlar artık tabloda; bu bölüm onları kullanım ihtiyacına çevirir.
// Kural: verisi iki üründe de olmayan satır yazılmaz, küçük farkta kazanan ilan edilmez,
// kamera kalitesi için hüküm verilmez.
const { nv, priceOf } = require('./catalog-insights');

const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const sayi = n => Number(n).toLocaleString('tr-TR', { maximumFractionDigits: 2 });
const tl = n => Math.round(n).toLocaleString('tr-TR') + ' TL';
const metin = (p, k) => { const v = String((p.specs || {})[k] == null ? '' : (p.specs || {})[k]).trim(); return /^(|-|—|belirtilmemiş|bilinmiyor|yok\?)$/i.test(v) ? null : v; };

// Sayısal kural: buyuk=true ise büyük olan önde. esik: göreli fark eşiği.
function sayisal(ihtiyac, key, birim, buyuk, lo, hi, esik, neden){
  return ({ a, b }) => {
    const x = nv(a, key, lo, hi), y = nv(b, key, lo, hi);
    if(x == null || y == null) return null;
    if(Math.abs(x - y) / Math.min(x, y) < esik) return { ihtiyac, esit: true };
    const aKazanir = (x > y) === buyuk;
    const [w, l] = aKazanir ? [x, y] : [y, x];
    return { ihtiyac, kazanan: aKazanir ? 'a' : 'b', neden: neden(sayi(w) + birim, sayi(l) + birim) };
  };
}
// Var/yok kuralı: yalnızca birinde varsa satır yazılır, ikisinde de varsa "fark etmez".
function varYok(ihtiyac, key, neden, varMi = v => /^(var|true|evet)/i.test(v), yokMu = v => /^(yok|false|hayır)/i.test(v)){
  return ({ a, b }) => {
    const x = metin(a, key), y = metin(b, key);
    if(!x || !y) return null;
    const xv = varMi(x), yv = varMi(y);
    if(xv && yv) return { ihtiyac, esit: true };
    if(xv && yokMu(y)) return { ihtiyac, kazanan: 'a', neden };
    if(yv && yokMu(x)) return { ihtiyac, kazanan: 'b', neden };
    return null;
  };
}
// Sıralı metin kuralı: derece(v) sayısı büyük olan önde.
function dereceli(ihtiyac, key, derece, neden){
  return ({ a, b }) => {
    const x = metin(a, key), y = metin(b, key);
    if(!x || !y) return null;
    const dx = derece(x), dy = derece(y);
    if(dx == null || dy == null) return null;
    if(dx === dy) return { ihtiyac, esit: true };
    return { ihtiyac, kazanan: dx > dy ? 'a' : 'b', neden: dx > dy ? neden(x, y) : neden(y, x) };
  };
}
const guc = ihtiyac => ({ pa, pb }) => {
  if(pa == null || pb == null) return null;
  if(Math.abs(pa - pb) < 3) return { ihtiyac, esit: true };
  return { ihtiyac, kazanan: pa > pb ? 'a' : 'b', neden: `teknik özelliklerden hesaplanan performans puanı ${Math.max(pa, pb)}, rakibinin ${Math.min(pa, pb)}` };
};
const ipDerece = v => { const m = [...String(v).matchAll(/IP\s?[X\d](\d)/gi)].map(x => Math.min(8, +x[1])); return m.length ? Math.max(...m) : (/^yok/i.test(v) ? 0 : null); };
const suNeden = (w, l) => `${esc(w)} sınıfında, rakibi ${/^yok/i.test(l) ? 'için koruma sınıfı verilmiyor' : esc(l)}`;
const agirlik = (ihtiyac, lo, hi, esik) => sayisal(ihtiyac, 'Ürünün Ağırlığı (g)', ' g', false, lo, hi, esik, (w, l) => `${w}, rakibi ${l}`);
const depo = sayisal('Çok fotoğraf, video ve uygulama saklama', 'Depolama (GB)', ' GB', true, 16, 16384, 0.2, (w, l) => `${w} depolama, rakibinde ${l}`);
const ekran = (ihtiyac, lo, hi, esik) => sayisal(ihtiyac, 'Ekran (inç)', ' inç', true, lo, hi, esik, (w, l) => `${w} ekran, rakibinde ${l}`);
const hz = (ihtiyac, lo, hi) => sayisal(ihtiyac, 'Yenileme Hızı (Hz)', ' Hz', true, lo, hi, 0.1, (w, l) => `${w} ekran yenileme hızı, rakibinde ${l}`);

const NVIDIA = /NVIDIA|GeForce|Quadro|RTX|GTX|Radeon\s?(RX|Pro)|RX\s?\d{4}|Arc\s?[AB]\d/i;
const sensor = v => /orta format|medium format/i.test(v) ? 5 : /full.?frame|tam kare/i.test(v) ? 4 : /aps-?c/i.test(v) ? 3 : /micro|four thirds|m4\/3/i.test(v) ? 2 : /^1 ?inç|^1"/i.test(v) ? 1 : /^1\/\d/.test(v) ? 0 : null;

const KURALLAR = {
  'Telefon': [
    guc('Oyun ve ağır uygulamalar'),
    sayisal('Şarjdan uzak geçen uzun günler', 'Pil (mAh)', ' mAh', true, 1000, 12000, 0.05, (w, l) => `${w} pil, rakibinde ${l}`),
    ekran('Film izleme ve okuma', 4, 9, 0.03),
    sayisal('Tek elle kullanım', 'Genişlik (mm)', ' mm', false, 55, 90, 0.02, (w, l) => `gövde genişliği ${w}, rakibinin ${l}`),
    agirlik('Cepte ve elde hafiflik', 90, 400, 0.04), depo,
    dereceli('Yağmur ve suya düşme riski', 'Su Geçirmezlik', ipDerece, suNeden),
  ],
  'Tablet': [
    guc('Oyun ve çoklu görev'),
    varYok('Not alma ve çizim', 'Kalem Desteği', 'kalem desteği var, rakibinde yok'),
    ekran('Film izleme ve iki uygulamayı yan yana açma', 7, 16, 0.04), agirlik('Çantada taşıma ve elde okuma', 200, 1200, 0.05),
    sayisal('Yolculukta uzun kullanım', 'Pil (mAh)', ' mAh', true, 3000, 20000, 0.05, (w, l) => `${w} pil, rakibinde ${l}`), depo,
  ],
  'Dizüstü': [
    dereceli('Oyun, 3B ve video düzenleme', 'Ekran Kartı', v => NVIDIA.test(v) ? 1 : 0, (w, l) => `ayrı ekran kartı var (${esc(w)}), rakibi ${esc(l)} kullanıyor`),
    sayisal('Çok sekme ve ağır programlar', 'RAM (GB)', ' GB', true, 4, 256, 0.2, (w, l) => `${w} RAM, rakibinde ${l}`),
    agirlik('Her gün okula ya da işe taşıma', 700, 5000, 0.05),
    sayisal('Prizden uzakta çalışma', 'Pil Kapasitesi (Wh)', ' Wh', true, 20, 120, 0.08, (w, l) => `${w} batarya, rakibinde ${l}`),
    ekran('Masaüstü yerine kullanma', 11, 19, 0.04),
    sayisal('Büyük dosya arşivi', 'Depolama (GB)', ' GB', true, 64, 16384, 0.2, (w, l) => `${w} depolama, rakibinde ${l}`),
    hz('Akıcı görüntü ve hızlı oyunlar', 50, 500),
  ],
  'Akıllı Saat': [
    sayisal('Sık şarj etmek istemeyenler', 'Pil Süresi (Gün)', ' gün', true, 0.5, 120, 0.1, (w, l) => `üreticinin verdiği pil süresi ${w}, rakibinin ${l}`),
    varYok('Telefonsuz arama', 'SIM Kart Desteği', 'SIM/eSIM desteği var, rakibinde yok'),
    varYok('Telefonsuz koşu ve rota kaydı', 'GPS', 'kendi GPS\'i var, rakibinde yok'),
    agirlik('Uyurken takma ve küçük bilek', 10, 150, 0.08),
  ],
  'Kulaklık': [
    varYok('Uçak, metro ve gürültülü ofis', 'Aktif Gürültü Engelleme (ANC)', 'aktif gürültü engelleme var, rakibinde yok'),
    sayisal('Kesintisiz uzun dinleme', 'Pil Ömrü (Kulaklık)', ' saat', true, 2, 120, 0.1, (w, l) => `tek şarjla ${w}, rakibi ${l}`),
    sayisal('Şarj kutusuyla günlerce kullanım', 'Pil Ömrü (Kutu ile Toplam)', ' saat', true, 3, 200, 0.1, (w, l) => `kutuyla toplam ${w}, rakibi ${l}`),
    dereceli('Spor ve ter', 'Su Geçirmezlik', ipDerece, suNeden),
    agirlik('Kulakta hafiflik', 3, 600, 0.08),
  ],
  'Televizyon': [
    ekran('Geniş salon ve uzak oturma', 20, 120, 0.04), hz('Oyun konsolu ve maç izleme', 50, 300),
    sayisal('Ayrı ses sistemi almayacaklar', 'Ses Çıkış Gücü (W)', ' W', true, 5, 200, 0.15, (w, l) => `${w} ses çıkışı, rakibinde ${l}`),
  ],
  'Kamera': [
    dereceli('Az ışıkta çekim', 'Sensör Boyutu', sensor, (w, l) => `daha büyük sensör (${esc(w)}), rakibinde ${esc(l)}`),
    agirlik('Gezi ve uzun yürüyüş', 30, 3000, 0.08),
  ],
};

function renderSenaryolar({ a, b, pa, pb }){
  const kurallar = KURALLAR[a.cat];
  if(!kurallar || a.cat !== b.cat) return '';
  const ad = { a: esc(a.name), b: esc(b.name) };
  const satir = kurallar.map(k => k({ a, b, pa, pb })).filter(Boolean);
  const net = satir.filter(s => s.kazanan), esit = satir.filter(s => s.esit);
  const fa = priceOf(a), fb = priceOf(b);
  let butce = '';
  if(fa && fb){
    const fark = Math.abs(fa - fb), ucuz = fa < fb ? 'a' : 'b', pahali = ucuz === 'a' ? 'b' : 'a';
    if(fark / Math.min(fa, fb) >= 0.03){
      const n = net.filter(s => s.kazanan === pahali).length;
      const sonuc = !net.length ? '' : n
        ? (n === net.length
          ? ` ${ad[pahali]} ${n === 1 ? 'yukarıdaki kullanımda' : 'yukarıdaki kullanımların hepsinde'} önde; bu sizin için önemliyse fark karşılığını veriyor.`
          : ` ${ad[pahali]} yukarıdaki ${net.length} kullanımdan ${n} tanesinde önde.`)
        : ` ${ad[pahali]} yukarıdaki kullanım${net.length === 1 ? 'da' : 'ların hiçbirinde'} öne geçmiyor; farkı marka ya da yazılım tercihi için ödersiniz.`;
      butce = `<li><strong>Bütçe öncelikliyse:</strong> ${ad[ucuz]}. ${tl(fark)} daha az ödersiniz.${sonuc}</li>`;
    }
  }
  if(!net.length && !(esit.length && butce)) return '';
  const esitCumle = esit.length ? `<p style="font-size:13.5px;line-height:1.6;margin:0 0 6px;"><strong>Fark yaratmayan kullanımlar:</strong> ${esit.map((s, i) => i ? s.ihtiyac.charAt(0).toLocaleLowerCase('tr-TR') + s.ihtiyac.slice(1) : s.ihtiyac).join('; ')}. Bu başlıklarda iki model aynı ya da çok yakın.</p>` : '';
  const dip = /^(Telefon|Tablet)$/.test(a.cat) ? 'Kamera kalitesi teknik tablodan okunamadığı için bu listede kazanan göstermiyoruz.' : a.cat === 'Kulaklık' ? 'Ses kalitesi teknik tablodan okunamadığı için bu listede kazanan göstermiyoruz.' : a.cat === 'Televizyon' ? 'Görüntü kalitesi teknik tablodan okunamadığı için bu listede kazanan göstermiyoruz.' : '';
  return `
  <section style="margin:20px 0;" id="senaryo">
  <h2 style="font-size:15px;margin:0 0 8px;">Kullanımına göre hangisi?</h2>
  <ul style="font-size:14px;line-height:1.7;margin:0 0 8px;padding-left:20px;">
${net.map(s => `<li><strong>${s.ihtiyac}:</strong> ${ad[s.kazanan]}, ${s.neden}.</li>`).join('\n')}${butce ? '\n' + butce : ''}
  </ul>
  ${esitCumle}${dip ? `<p style="font-size:12.5px;color:var(--ink-soft);margin:0;">${dip}</p>` : ''}
  </section>`;
}
module.exports = { renderSenaryolar };
