// turkiye-populer.html ve populer-karsilastirmalar.html için ortak görünüm (29 Aralık 2026).
// Ana sayfanın üst bölümüyle aynı dil: beyaz zemin, kalın üst çizgi, turuncu yalnızca vurgu.
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fiyat = p => parseFloat(String((p.specs || {})['Fiyat (₺)'] || 0).replace(/[^\d.]/g, '')) || 0;
const tl = n => Math.round(n).toLocaleString('tr-TR') + ' TL';
const CAT_SLUG = { 'Telefon': 'telefon', 'Televizyon': 'televizyon', 'Akıllı Saat': 'akilli-saat', 'Kulaklık': 'kulaklik', 'Tablet': 'tablet', 'Dizüstü': 'dizustu', 'Kamera': 'kamera' };
const foto = p => p.gorsel ? `<img src="${esc(p.gorsel.u)}" alt="" width="${p.gorsel.w}" height="${p.gorsel.h}" loading="lazy" decoding="async">` : '';
const CSS = `<style>
body{background:#fff;}
.pp{max-width:1080px;margin:0 auto;padding:20px 20px 64px;}
.pp h1{font-family:'Inter',sans-serif;margin:14px 0 10px;font-size:40px;line-height:1.08;font-weight:800;letter-spacing:-0.03em;text-wrap:balance;}
.pp-lead{margin:0;max-width:66ch;font-size:16.5px;line-height:1.6;color:var(--ink-soft);}
.pp-lead b{color:var(--ink);}
.pp-atla{display:flex;gap:22px;margin-top:20px;border-bottom:1px solid var(--line);overflow-x:auto;scrollbar-width:none;}
.pp-atla::-webkit-scrollbar{display:none;}
.pp-atla a{flex:none;display:flex;align-items:center;min-height:44px;font-size:15px;font-weight:600;color:var(--ink-soft);text-decoration:none;white-space:nowrap;}
.pp-atla a:hover{color:var(--ink);}
.pp-b{padding-top:44px;scroll-margin-top:60px;}
.pp h2{font-family:'Inter',sans-serif;margin:0 0 6px;font-size:26px;line-height:1.2;font-weight:700;letter-spacing:-0.02em;}
.pp-not{margin:0 0 18px;max-width:72ch;font-size:15.5px;line-height:1.6;color:var(--ink-soft);}
.pp-iki{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);gap:44px;align-items:start;}
.pp-l{list-style:none;margin:0;padding:0;border-top:2px solid var(--ink);}
.pp-l a{display:grid;grid-template-columns:26px 58px minmax(0,1fr) auto;gap:14px;align-items:center;min-height:76px;padding:8px 0;border-bottom:1px solid var(--line);color:var(--ink);text-decoration:none;}
.pp-l a:hover b,.pp-k a:hover b,.pp-c:hover b{color:#c2410c;}
.pp-l .s{font-size:16px;font-weight:700;color:var(--ink-soft);font-variant-numeric:tabular-nums;}
.pp-g{display:flex;align-items:center;justify-content:center;height:58px;}
.pp-g img{max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain;}
.pp-l b{display:block;font-size:16px;line-height:1.3;font-weight:600;overflow-wrap:anywhere;}
.pp-l small{display:block;margin-top:3px;font-size:13.5px;color:var(--ink-soft);}
.pp-l strong{font-size:16px;font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums;}
.pp-k h3{font-family:'Inter',sans-serif;margin:0;padding:0 0 11px;font-size:16px;font-weight:700;}
.pp-k a{display:block;padding:14px 0;border-top:1px solid var(--line);color:var(--ink);text-decoration:none;}
.pp-k h3+a{border-top:2px solid var(--ink);}
.pp-k b{display:block;font-size:15.5px;line-height:1.35;font-weight:600;}
.pp-k span{display:block;margin-top:5px;font-size:14px;line-height:1.55;color:var(--ink-soft);}
.pp-tum{display:inline-flex;align-items:center;min-height:44px;margin-top:6px;font-size:15px;font-weight:700;color:#c2410c;text-decoration:underline;text-underline-offset:4px;}
.pp-cg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 40px;border-top:2px solid var(--ink);}
.pp-c{display:flex;flex-direction:column;gap:14px;padding:20px 0 22px;border-bottom:1px solid var(--line);color:var(--ink);text-decoration:none;}
.pp-d{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:12px;align-items:start;}
.pp-d .pp-g{height:104px;margin-bottom:10px;}
.pp-d b{display:block;font-size:16px;line-height:1.3;font-weight:600;overflow-wrap:anywhere;}
.pp-d strong{display:block;margin-top:4px;font-size:15px;font-weight:700;font-variant-numeric:tabular-nums;}
.pp-d small{display:block;margin-top:3px;font-size:13px;color:var(--ink-soft);}
.pp-d i{align-self:center;font-style:normal;font-size:14px;font-weight:600;color:var(--ink-soft);}
.pp-s{margin:0;font-size:15px;line-height:1.55;color:var(--ink-soft);}
.pp-s em{font-style:normal;font-weight:600;color:var(--ink);}
.pp details{border-bottom:1px solid var(--line);padding:14px 0;max-width:76ch;}
.pp summary{cursor:pointer;font-size:16px;font-weight:600;}
.pp details p{margin:8px 0 0;font-size:15px;line-height:1.6;color:var(--ink-soft);}
.pp-son{display:flex;flex-wrap:wrap;gap:6px 24px;margin-top:28px;}
@media (max-width:820px){.pp-iki{grid-template-columns:minmax(0,1fr);gap:26px;}.pp-cg{grid-template-columns:minmax(0,1fr);}}
@media (max-width:640px){.pp h1{font-size:30px;}.pp h2{font-size:22px;}.pp-b{padding-top:34px;}.pp-l a{grid-template-columns:20px 50px minmax(0,1fr) auto;gap:10px;}.pp-l b,.pp-l strong{font-size:15px;}.pp-d .pp-g{height:84px;}}
</style>`;
module.exports = { esc, fiyat, tl, CAT_SLUG, foto, CSS };
