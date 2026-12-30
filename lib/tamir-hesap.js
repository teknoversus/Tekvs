// ============================================================
// "Tamir mi, yeni telefon mu?" hesaplama aracı (30 Aralık 2026).
// Tamir ücretleri lib/tamir-ucretleri.json (Samsung Türkiye ve Apple Destek
// Türkiye sayfaları), satış fiyatı build sırasında katalogdan gelir.
// Sayfa JS'siz açılırsa rehber metni ve örnekler yine okunur.
// ============================================================
const fs = require('fs');
const path = require('path');

function veri(katalog){
  const f = path.join(__dirname, 'tamir-ucretleri.json');
  const d = JSON.parse(fs.readFileSync(f, 'utf8'));
  return d.modeller.map(m => {
    const p = m.id && katalog ? katalog.get(String(m.id)) : null;
    const ham = p && p.specs ? parseFloat(p.specs['Fiyat (₺)']) : NaN;
    return { a: m.ad, g: m.grup, e: m.ekran, d: m.dis || 0, p: m.pil, k: m.arka || 0, ea: m.ekranArka || 0, pd: m.pilDahil ? 1 : 0, f: ham > 1000 ? Math.round(ham) : 0 };
  });
}

function html(katalog){
  const M = veri(katalog);
  const gruplar = [...new Set(M.map(m => m.g))];
  const json = JSON.stringify(M).replace(/</g, '\\u003c');
  const st = 'width:100%;padding:11px 12px;border:1px solid var(--line);border-radius:8px;font-size:16px;background:var(--surface,#fff);color:inherit;box-sizing:border-box;';
  return `  <div id="tamirArac" style="border:1px solid var(--line);border-radius:12px;padding:16px;margin:0 0 18px;">
    <label for="thModel" style="display:block;font-weight:600;font-size:14px;margin-bottom:6px;">Telefonunuz</label>
    <select id="thModel" style="${st}">
      <option value="">Model seçin</option>
${gruplar.map(g => `      <optgroup label="${g}">${M.map((m, i) => m.g === g ? `<option value="${i}">${m.a}</option>` : '').join('')}</optgroup>`).join('\n')}
    </select>
    <fieldset style="border:0;padding:0;margin:14px 0 0;">
      <legend style="font-weight:600;font-size:14px;padding:0;margin-bottom:6px;">Ne bozuldu?</legend>
      <label style="display:block;padding:6px 0;font-size:15px;"><input type="checkbox" id="thE" checked> Ekran <span id="thEt"></span></label>
      <label style="display:block;padding:6px 0;font-size:15px;"><input type="checkbox" id="thP"> Batarya</label>
      <label style="display:block;padding:6px 0;font-size:15px;"><input type="checkbox" id="thK"> Arka cam ya da kapak</label>
    </fieldset>
    <label for="thF" style="display:block;font-weight:600;font-size:14px;margin:12px 0 6px;">Aynı telefonun yeni fiyatı (TL)</label>
    <input id="thF" type="text" inputmode="numeric" autocomplete="off" style="${st}">
    <div id="thS" role="status" aria-live="polite" style="margin-top:14px;font-size:15px;line-height:1.6;">Modelinizi seçince sonuç burada görünür.</div>
  </div>
  <script>
(function(){
  var M=${json};
  var $=function(i){return document.getElementById(i)};
  var tl=function(n){return n.toLocaleString('tr-TR')+' TL'};
  function hesapla(){
    var m=M[$('thModel').value], s=$('thS');
    if(!m){ s.textContent='Modelinizi seçince sonuç burada görünür.'; return; }
    $('thEt').textContent=m.d?'(iç ekran)':'';
    var e=$('thE').checked, p=$('thP').checked, k=$('thK').checked, t=0, not=[];
    var ikisi=e&&k&&m.ea; if(ikisi){ t+=m.ea; not.push('Ekran ve arka cam birlikte onarıldığında geçerli olan toplu ücreti kullandık.'); }
    if(e&&!ikisi) t+=m.e;
    if(p){ if(e&&m.pd) not.push('Bu modelde ekran modül onarımına batarya dahil, ayrıca eklemedik.'); else t+=m.p; }
    if(k&&!ikisi){ if(m.k) t+=m.k; else not.push('Arka cam için resmî ücret yayımlanmıyor, hesaba katmadık.'); }
    if(!t){ s.textContent='En az bir hasar seçin.'; return; }
    var f=parseInt($('thF').value.replace(/[^0-9]/g,''),10)||0;
    var b=document.createElement('strong'); b.textContent='Tahmini tamir: '+tl(t);
    s.textContent=''; s.appendChild(b);
    var satir=function(x){ var d=document.createElement('div'); d.textContent=x; s.appendChild(d); };
    if(f){
      var o=Math.round(t*100/f);
      satir('Yeni fiyatının yüzde '+o+' kadarı.');
      satir(o<30?'Önerimiz: Tamir ettirin.':o<=50?'Önerimiz: Telefon 3 yıldan yeniyse tamir ettirin, daha eskiyse yenisine bakın.':'Önerimiz: Tamir yerine yeni ya da yenilenmiş bir telefona bakın.');
    } else satir('Yeni fiyatını yazarsanız oranı da hesaplarız.');
    not.forEach(satir);
  }
  $('thModel').addEventListener('change',function(){ var m=M[this.value]; $('thF').value=m&&m.f?m.f.toLocaleString('tr-TR'):''; hesapla(); });
  ['thE','thP','thK'].forEach(function(i){ $(i).addEventListener('change',hesapla); });
  $('thF').addEventListener('input',hesapla);
})();
  </script>
  <p style="margin:0 0 14px;line-height:1.7;font-size:13px;color:var(--ink-soft);">Tamir ücretleri Samsung Türkiye'nin 27 Kasım 2026 listesinden ve Apple'ın 30 Aralık 2026'daki Türkiye sayfasından. Satış fiyatı kataloğumuzdaki son kayıttır.</p>`;
}

module.exports = { html, veri };
