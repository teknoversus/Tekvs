#!/usr/bin/env node
// SUNUCU LOGUNDA ARAMA BOTU DENETİMİ: node scripts/bot-log-denetimi.js erisim.log[.gz] [...]
// Alastyr cPanel > "Ham Erişim / Raw Access" bölümünden indirilen dosyayla çalışır. Log dosyası depoya EKLENMEZ (IP adresi içerir).
// Adında "Googlebot" yazan her istek gerçek değildir: Google ve Bing için IP'nin ters DNS adı ve o adın yeniden aynı IP'ye
// çözülmesi, OpenAI için yayımlanan IP listesi (openai.com/searchbot.json, gptbot.json, chatgpt-user.json) aranır.
const fs = require('fs'), zlib = require('zlib'), dns = require('dns').promises;
const BOT = [
  { ad: 'Googlebot', re: /Googlebot/i, dns: /\.(googlebot|google)\.com$/ },
  { ad: 'Bingbot', re: /bingbot/i, dns: /\.search\.msn\.com$/ },
  { ad: 'OAI-SearchBot', re: /OAI-SearchBot/i, liste: 'https://openai.com/searchbot.json' },
  { ad: 'GPTBot', re: /GPTBot/i, liste: 'https://openai.com/gptbot.json' },
  { ad: 'ChatGPT-User', re: /ChatGPT-User/i, liste: 'https://openai.com/chatgpt-user.json' },
];
const SATIR = /^(\S+) \S+ \S+ \[([^\]]+)\] "(\S+) (\S+)[^"]*" (\d{3}) (\S+) "[^"]*" "([^"]*)"/;
const ipSayi = ip => ip.split('.').reduce((a, x) => a * 256 + +x, 0);
const icinde = (ip, blok) => { const [t, n] = blok.split('/'); if(ip.includes(':') || t.includes(':')) return false; const k = 2 ** (32 - n); return Math.floor(ipSayi(ip) / k) === Math.floor(ipSayi(t) / k); };
let dnsVar = null; // ters DNS bu bilgisayarda hiç çalışmıyorsa "sahte" deme
async function dogrula(b, ip, listeler){
  if(b.dns){ if(dnsVar === null) dnsVar = await dns.reverse('66.249.66.1').then(x => x.length > 0, () => false); if(!dnsVar) return 'doğrulanamadı'; }
  if(b.liste) return listeler[b.ad] ? (listeler[b.ad].some(x => icinde(ip, x)) ? 'gerçek' : 'sahte') : 'doğrulanamadı';
  try{ const adlar = await dns.reverse(ip); const ad = adlar.find(x => b.dns.test(x)); if(!ad) return 'sahte'; const geri = (await dns.lookup(ad, { all: true })).map(x => x.address); return geri.includes(ip) ? 'gerçek' : 'sahte'; }
  catch(e){ return /ENOTFOUND|ENODATA/.test(e.code) ? 'sahte' : 'doğrulanamadı'; }
}
module.exports = { SATIR, icinde, BOT };
if(require.main === module) (async () => {
  const dosyalar = process.argv.slice(2); if(!dosyalar.length){ console.error('Log dosyası verin.'); process.exit(1); }
  const listeler = {}; for(const b of BOT.filter(x => x.liste)) try{ const r = await fetch(b.liste); if(r.ok) listeler[b.ad] = (await r.json()).prefixes.map(x => x.ipv4Prefix).filter(Boolean); }catch(e){}
  const say = {}, onbellek = {};
  for(const f of dosyalar){ const ham = fs.readFileSync(f), metin = (f.endsWith('.gz') ? zlib.gunzipSync(ham) : ham).toString('utf8');
    for(const l of metin.split('\n')){ const m = SATIR.exec(l); if(!m) continue; const b = BOT.find(x => x.re.test(m[7])); if(!b) continue;
      const k = b.ad + '|' + m[1]; const d = onbellek[k] || (onbellek[k] = await dogrula(b, m[1], listeler)); const s = say[b.ad + ' (' + d + ')'] = say[b.ad + ' (' + d + ')'] || { istek: 0, durum: {}, hatali: {} };
      s.istek++; s.durum[m[5]] = (s.durum[m[5]] || 0) + 1; if(+m[5] >= 400 && +m[5] !== 410) s.hatali[m[5] + ' ' + m[4]] = (s.hatali[m[5] + ' ' + m[4]] || 0) + 1; } }
  if(!Object.keys(say).length) return console.log('Bu logda aranan botlardan istek yok.');
  Object.entries(say).sort().forEach(([k, s]) => { console.log(`${k}: ${s.istek} istek, durum kodları ${JSON.stringify(s.durum)}`); Object.entries(s.hatali).sort((a, b) => b[1] - a[1]).slice(0, 10).forEach(([u, n]) => console.log(`   ${n} x ${u}`)); });
})();
