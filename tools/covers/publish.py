# usage: publish.py out.json  < lines "dir|id 0c;id 1t ..." : fetches full pages, checks them, writes webp into repo, saves records
import sys,json,re,os,subprocess,concurrent.futures as cf
from PIL import Image
R='/home/claude/forgotten-library';os.makedirs('cov/full',exist_ok=True)
cat={b['id']:b for b in json.load(open(R+'/catalog.json'))};P={};C={}
for l in sys.stdin:
    if '|' not in l: continue
    d,s=l.strip().split('|');C.setdefault(d,json.load(open(f'cov/{d}/cands.json')))
    for m in re.finditer(r'([\w-]+) (\d)([ct])(\*?)',s): P[m[1]]=(d,int(m[2]),m[3],m[4])
def meta(ia):
    r=subprocess.run(['curl','-s','-m','60',f'https://archive.org/metadata/{ia}/metadata'],capture_output=True,text=True).stdout
    try: m=json.loads(r)['result']
    except Exception: m={}
    g=lambda k:str(m.get(k,'')[0] if isinstance(m.get(k),list) else m.get(k,''))
    return re.sub(r'\s+',' ',g('publisher')).strip(' ;,'),(re.search(r'\d{4}',g('date'))or[''])[0],g('volume')
def job(i):
    d,k,p,star=P[i];ia=C[d][i]['cands'][k][0];f=f'cov/full/{i}.jpg'
    u=f'https://archive.org/download/{ia}/{ia}_itemimage.png' if ia.startswith('bim_') else f"https://archive.org/download/{ia}/page/{'n0' if p=='c' else 'title'}.jpg?scale=2"
    for t in range(3):
        subprocess.run(['curl','-s','-L','-m','180','-o',f,u])
        try:
            im=Image.open(f).convert('RGB')
            if im.width>200: break
        except Exception: im=None
    if im is None: return i,None
    pub,y,vol=meta(ia);im.thumbnail((520,820),Image.LANCZOS);path=f'assets/covers/pg{i}-historical.webp';im.save(f'{R}/{path}','WEBP',quality=80,method=6)
    kind='cover' if p=='c' and not ia.startswith('bim_') else 'title page'
    date=None if star else (int(y) if y else cat[i]['year'])
    ed=f"{pub or 'Publisher not recorded'}{', '+str(date) if date else ''}{', vol. '+vol if vol else ''} {kind}"
    r={"path":path,"width":im.width,"height":im.height}
    if date: r["date"]=date
    r.update({"credit":f"Internet Archive, {ia}","source":f"https://archive.org/details/{ia}","kind":"historical","rights":"Public domain in the U.S.","edition":ed});return i,r
with cf.ThreadPoolExecutor(8) as ex: res=dict(ex.map(job,P))
bad=[i for i in res if not res[i]];ok={i:r for i,r in res.items() if r}
out=json.load(open(sys.argv[1])) if os.path.exists(sys.argv[1]) else {};out.update(ok);json.dump(out,open(sys.argv[1],'w'),ensure_ascii=False,indent=1);print(len(ok),'saved; failed',bad,'; after 1930:',[i for i,r in ok.items() if (r.get('date') or 0)>1930])
