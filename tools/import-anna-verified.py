import json, pathlib, hashlib, gzip, urllib.request, time, re, os
root=pathlib.Path('.')
sources=json.loads((root/'data/anna-verified-sources.json').read_text())
catalog_path=root/'catalog.json'
catalog=json.loads(catalog_path.read_text())
byid={str(b['id']):b for b in catalog}
books=root/'books'
books.mkdir(exist_ok=True)
def identity(title):
 return re.sub(r'\W+','',title.casefold())
verified=[]
for x in sources:
 id=x['id']; dest=books/x['filename']
 if id in byid:
  print('Already cataloged:',id); continue
 if any(identity(b['title'])==identity(x['title']) and identity(b.get('author',''))==identity(x['author']) for b in catalog):
  print('Already cataloged under a different id:',x['title']); continue
 if os.environ.get('LOCAL_VERIFIED'):
  data=gzip.decompress((pathlib.Path(os.environ['LOCAL_VERIFIED'])/x['filename']).read_bytes())
 else:
  for attempt in range(3):
   try:
    req=urllib.request.Request(x['download'],headers={'User-Agent':'ForgottenLibrary/1.0'})
    with urllib.request.urlopen(req,timeout=90) as r: raw=r.read(10_000_000)
    assert hashlib.sha256(raw).hexdigest()==x.get('source_sha256',x['sha256']), 'Source bytes changed; do not import'
    break
   except Exception:
    if attempt==2: raise
    time.sleep(5*(attempt+1))
  if 'source_sha256' in x:
   data=('*** START OF THE FORGOTTEN LIBRARY SOURCE TEXT ***\n\n'+raw.decode('utf-8-sig',errors='replace').strip()+'\n\n*** END OF THE FORGOTTEN LIBRARY SOURCE TEXT ***\n').encode()
  else: data=raw
 assert hashlib.sha256(data).hexdigest()==x['sha256'],x['id']
 assert len(data)==x['bytes']
 text=data.decode('utf-8')
 assert re.search(r'^\*\*\* START OF ',text,re.M) and re.search(r'^\*\*\* END OF ',text,re.M)
 row={k:x[k] for k in ('id','title','author','year','subject','source','rights','sha256','bytes','words','qa')}
 row.update(download='./books/'+x['filename'],note='',read=False,edition_source=x['source'],edition_check=x['qa'],edition_year=x.get('edition_year',x['year']),kind='document' if id=='vignaud-columbus-1913' else 'book',aliases=x.get('aliases',[]),synopsis=x['synopsis'])
 if dest.exists(): assert gzip.decompress(dest.read_bytes())==data, 'Existing file differs: '+str(dest)
 verified.append((dest,data,row))
for dest,data,row in verified:
 dest.write_bytes(gzip.compress(data,mtime=0))
 catalog.append(row);print('Imported',row['title'])
if verified: catalog_path.write_text(json.dumps(catalog,indent=2,ensure_ascii=False)+'\n')
