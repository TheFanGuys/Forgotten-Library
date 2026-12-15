# usage: find3.py books.json outdir "id,id,.." [extra.json {id:query}] : broader second look, scanned library copies only, shows more candidates
import json,sys,re,subprocess,urllib.parse,os,time,concurrent.futures as cf
B={b['id']:b for b in json.load(open(sys.argv[1]))};out=sys.argv[2];ids=sys.argv[3].split(',');X=json.load(open(sys.argv[4])) if len(sys.argv)>4 else {}
os.makedirs(out+'/prev',exist_ok=True)
NO=' AND mediatype:texts AND date:[1450-01-01 TO 1930-12-31] AND NOT collection:(opensource OR opensource_movies OR gutenberg OR community OR JaiGyan OR universallibrary OR additional_collections_x OR jstor_ejc)'
def q(s):
    u='https://archive.org/advancedsearch.php?'+urllib.parse.urlencode([('q',s+NO)]+[('fl[]',f) for f in('identifier','date','title','publisher','imagecount','creator','volume')]+[('rows',60),('output','json')])
    for k in range(3):
        r=subprocess.run(['curl','-s','-m','60',u],capture_output=True,text=True).stdout
        try: return json.loads(r)['response']['docs']
        except Exception: time.sleep(3)
    return []
def find(i):
    b=B[i]
    if i in X: docs=q(X[i])
    else:
        t=re.split(r'[:;(,]',b['title'])[0];w=[x for x in re.findall(r"[A-Za-z]+",t) if len(x)>2 and x.lower() not in('the','and','his','her','for','with')][:4]
        a=re.split(r'[;,(]| and ',b['author'])[0].strip().split();s=re.sub(r'\W','',a[-1]) if a else ''
        docs=q('title:('+' '.join(w)+')'+(f' AND creator:({s})' if s else '')) or q('title:('+' '.join(w)+')')
    def sc(d):
        n=d['identifier'];y=int((re.search(r'\d{4}',str(d.get('date','')))or['0'])[0]);s=-abs(y-max(b['year'],1800))*.6
        if 'goog' in n: s-=25
        if re.search('0000|^dli|ernet|bwb|isbn|gut$|^cihm|uoft$',n): s-=60 if not n.endswith('uoft') else 0
        return s-len(str(d.get('title','')))*.15-(15 if d.get('volume') else 0)
    docs.sort(key=sc,reverse=True);c=[]
    for d in docs[:8]: c.append([d['identifier'],(re.search(r'\d{4}',str(d.get('date','')))or[''])[0],str(d.get('title',''))[:60],str(d.get('publisher',''))[:40]])
    return i,{'title':b['title'][:80],'author':b['author'][:40],'year':b['year'],'cands':c}
with cf.ThreadPoolExecutor(6) as ex: R=dict(ex.map(find,ids))
f=out+'/cands.json';A=json.load(open(f)) if os.path.exists(f) else {};A.update(R);json.dump(A,open(f,'w'),indent=0)
J=[(i,k,p,c[0]) for i,r in R.items() for k,c in enumerate(r['cands']) for p in 'ct' if k<4 or p=='c']
def get(j):
    i,k,p,ia=j;g=f'{out}/prev/{i}_{k}{p}.jpg'
    if os.path.exists(g) and os.path.getsize(g)>500: return
    subprocess.run(['curl','-s','-L','-m','90','-o',g,f"https://archive.org/download/{ia}/page/{'n0' if p=='c' else 'title'}.jpg?scale=8"])
with cf.ThreadPoolExecutor(10) as ex: list(ex.map(get,J))
from PIL import Image,ImageDraw
W,H=120,170;rows=[i for i in ids if R[i]['cands']];n=8
for s in range(0,len(rows),n):
    S=Image.new('RGB',(12*W,n*(H+16)),'white');D=ImageDraw.Draw(S)
    for r,i in enumerate(rows[s:s+n]):
        y=r*(H+16);D.text((2,y+2),f"{i} {B[i]['title'][:60]} | {B[i]['author'][:30]} {B[i]['year']} | "+' '.join(f"{k}:{c[1]}" for k,c in enumerate(R[i]['cands'])),fill='red')
        L=[(0,'c'),(0,'t'),(1,'c'),(1,'t'),(2,'c'),(2,'t'),(3,'c'),(3,'t'),(4,'c'),(5,'c'),(6,'c'),(7,'c')]
        for x,(k,p) in enumerate(L):
            try: m=Image.open(f'{out}/prev/{i}_{k}{p}.jpg').convert('RGB');m.thumbnail((W-3,H));S.paste(m,(x*W,y+14))
            except Exception: D.rectangle((x*W,y+14,x*W+W-4,y+H+12),fill='#ddd')
    S.save(f'{out}/sheet{s//n:02d}.jpg',quality=85)
print(len(rows),'found; none:',[i for i in ids if not R[i]['cands']])
