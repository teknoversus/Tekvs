// "Çıkış: …" etiketi — shared.js içindeki releaseLabel() ile AYNI kural (3 Aralık 2026).
// products.added_at alanı eski kayıtlarda ürünün çıkış tarihi, ama Ağustos 2026'dan
// itibaren toplu içe aktarımlarda kataloğa EKLENME günü olarak doldu (ör. 2018 çıkışlı
// iPad 6 "2 Ekim 2026"). Bu yüzden o tarihten sonraki değerler çıkış tarihi diye
// gösterilmez; "-01-01" değerleri yalnızca yıl bilindiği için yıl olarak gösterilir.
const TOPLU_ICE_AKTARIM_BASLANGIC = '2026-08-01';
const AYLAR = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
function releaseLabel(iso){
  const s = String(iso || '').slice(0, 10);
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if(!m || s >= TOPLU_ICE_AKTARIM_BASLANGIC) return '';
  if(m[2] === '01' && m[3] === '01') return 'Çıkış yılı: ' + m[1];
  return `Çıkış: ${+m[3]} ${AYLAR[+m[2]-1]} ${m[1]}`;
}
module.exports = { releaseLabel, TOPLU_ICE_AKTARIM_BASLANGIC };
