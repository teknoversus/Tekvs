// Yazar sayfasındaki "Son yazıları": yalnız elle yazılmış ve yayında (noindex olmayan) içerik.
const fs = require('fs'), path = require('path');
const oku = f => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'editorial', f + '.json'), 'utf8')); } catch(e){ return {}; } };
function acik(rootDir, u){ const p = path.join(rootDir, u); if(!fs.existsSync(p)) return null; const h = fs.readFileSync(p, 'utf8'); if(/<meta\s+name="robots"[^>]*noindex/i.test(h)) return null; return ((h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim() || null; }
function sonYazilar({ rootDir, news }){
  const tar = o => Object.entries(o).filter(([, v]) => v && v.tarih).sort((a, b) => b[1].tarih.localeCompare(a[1].tarih) || a[0].localeCompare(b[0]));
  const sec = (o, yol, n) => { const l = []; for(const [k, v] of tar(o)){ const u = yol(k); if(!u) continue; const ad = acik(rootDir, u); if(ad) l.push({ url: u, ad: v.seoTitle && v.seoTitle.length < 70 ? v.seoTitle : ad }); if(l.length >= n) break; } return l; };
  const inc = fs.existsSync(path.join(rootDir, 'inceleme')) ? fs.readdirSync(path.join(rootDir, 'inceleme')) : [];
  return [
    { ad: 'Karşılaştırmalar', liste: sec(oku('marka-karsilastir'), k => `marka-karsilastir/${k}.html`, 6) },
    { ad: 'İncelemeler', liste: sec(oku('inceleme'), k => { const f = inc.find(x => x.endsWith(`-${k}-inceleme.html`)); return f && 'inceleme/' + f; }, 6) },
    { ad: 'Haberler', liste: (news || []).filter(n => n.sources && n.sources.length).slice(0, 6).map(n => ({ url: `haberler/${n.id}.html`, ad: n.title })).filter(x => fs.existsSync(path.join(rootDir, x.url))) }
  ].filter(g => g.liste.length);
}
module.exports = { sonYazilar };
