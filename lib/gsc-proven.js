// ============================================================
// TeknoVersus — Search Console'da trafik aldığı kanıtlanmış sayfalar (5 Aralık 2026).
//
// lib/gsc-trafik-sayfalar.txt: son 3 ayda en az 1 tıklama veya en az 20 gösterim
// alan /inceleme/, /urun/, /marka-karsilastir/ sayfaları. trafik-noindex.js bu
// sayfalara zaten dokunmuyordu; ama sayfa üreticilerinin kendi kalite eşikleri
// (inceleme: artı/eksi sayısı, marka-vs-marka: en az 4 model) bazılarını yine
// noindex yapıyordu. 5 Aralık GSC analizi: önceki 28 günde tıklama alan birkaç
// sayfa bu yüzden aramadan düşmüştü. Google'ın aradığı ve tıklandığı kanıtlanmış
// bir sayfa okura faydalıdır; üreticiler bu listeyle eşiği atlayabilir.
// ============================================================
const fs = require('fs');
const path = require('path');

let SET = null;
function provenSet(){
  if(SET) return SET;
  SET = new Set();
  try{
    fs.readFileSync(path.join(__dirname, 'gsc-trafik-sayfalar.txt'), 'utf8').split('\n')
      .map(l => l.trim()).filter(l => l && !l.startsWith('#')).forEach(l => SET.add(l.replace(/^\//, '')));
  }catch(e){}
  return SET;
}
// rel: "inceleme/xxx.html" gibi kökten göreli yol
function isProven(rel){ return provenSet().has(String(rel).replace(/^\//, '')); }

module.exports = { isProven };
