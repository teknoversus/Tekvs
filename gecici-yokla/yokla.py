import re,json,sys,os,urllib.request,urllib.parse,io,html
from PIL import Image,ImageDraw
UA={'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36','Accept-Language':'en,tr;q=0.8','Accept':'text/html,application/xhtml+xml,image/*,*/*'}
def get(u,t=30):
  r=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=t); return r.read(), r.geturl()
os.makedirs('out',exist_ok=True); rep=[]; tiles=[]
for LN,line in enumerate(open('liste.txt')):
  line=line.strip()
  if not line: continue
  pid,kind,u=line.split('|',2); cands=[]
  try:
    if kind=='img': cands=[u]
    else:
      body,final=get(u); h=body.decode('utf8','ignore')
      metas=re.findall(r'<meta[^>]+(?:property|name)=["\'](?:og:image|twitter:image)(?::src)?["\'][^>]*content=["\']([^"\']+)',h,re.I)+re.findall(r'<meta[^>]+content=["\']([^"\']+)["\'][^>]*(?:property|name)=["\'](?:og:image|twitter:image)',h,re.I)
      cands+= [html.unescape(m) for m in metas]
      if kind.startswith('scan:'):
        kw=kind.split(':',1)[1]; cands=[c for c in re.findall(r'https?:[^"\'\s)]+\.(?:png|jpg|jpeg|webp)',h) if kw.lower() in c.lower()][:4]
      if kind=='psref': cands+= ['https://psref.lenovo.com'+m if m.startswith('/') else m for m in re.findall(r'(/syspool/Sys/Image/[^"\'\s]+\.(?:png|jpg))',h)][:3]
      ld=re.findall(r'"image"\s*:\s*\[?\s*"([^"]+)"',h); cands+=ld[:2]
      cands=[urllib.parse.urljoin(final,c) for c in cands]
  except Exception as e:
    rep.append(f'{pid}|SAYFA HATA {e}'); continue
  seen=[]; 
  for c in cands:
    if c in seen: continue
    seen.append(c)
    if len(seen)>3: break
    try:
      b,_=get(c,40); im=Image.open(io.BytesIO(b)); im.load()
      n=f'{LN}.{pid}-{len(seen)}'; rep.append(f'{n}|{im.size[0]}x{im.size[1]}|{len(b)//1024}KB|{c}')
      im=im.convert('RGBA'); bg=Image.new('RGBA',im.size,'white'); bg.alpha_composite(im); im=bg.convert('RGB'); im.thumbnail((300,300)); tiles.append((n,im))
    except Exception as e:
      rep.append(f'{pid}-{len(seen)}|HATA {e}|{c}')
cols=6; W=310; H=330
sheet=Image.new('RGB',(cols*W,((len(tiles)+cols-1)//cols)*H),'white'); d=ImageDraw.Draw(sheet)
for i,(n,im) in enumerate(tiles):
  x=(i%cols)*W; y=(i//cols)*H; sheet.paste(im,(x+5,y+5)); d.text((x+5,y+310),n,fill='red')
sheet.save('out/sheet.jpg',quality=80)
open('out/rapor.txt','w').write('\n'.join(rep))
print('\n'.join(rep))
