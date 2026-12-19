function offlineCard(type,id,title,author,year,summary){
  const p=new URLSearchParams({entry:type+':'+id,title:String(title||'').slice(0,400),author:String(author||'').slice(0,300),year:String(year||'').slice(0,30),summary:String(summary||'').slice(0,1250)});
  const a=el('a','btn btn-more','Save card offline');a.href='./offline.html?'+p;return a;
}
/* Censored & Controversial: builds the page from the entries in censored.html (#entries). Look lives in stream.css. */
(()=>{
const $=id=>document.getElementById(id);
const el=(t,c,txt)=>{const e=document.createElement(t);if(c)e.className=c;if(txt!=null)e.textContent=txt;return e};
if(/preview/i.test(location.pathname)||/preview/i.test(location.hostname)){$('previewTag').hidden=false;document.title='PREVIEW · '+document.title}
const ART=window.ForgottenCensoredOriginals||{};
const norm=s=>(s||'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
const day=Math.floor(Date.now()/864e5);
function rng(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function shuffle(a,seed){const r=rng(seed),x=a.slice();for(let i=x.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[x[i],x[j]]=[x[j],x[i]]}return x}
const shortTitle=t=>t.split(/[:;]|, or |; or /i)[0].trim();

// ---- entries
const all=[...document.querySelectorAll('#entries article[id]')].map(card=>{
  const by=card.querySelector('.byline'),byline=by?.textContent.trim()||'';
  const paras=[...card.children].filter(n=>n.tagName==='P'&&n!==by);
  const history=paras.find(p=>p.classList.contains('history'))?.textContent.trim()||'';
  const links=[...card.querySelectorAll(':scope > .links a')];
  const art=ART[card.id]||null,at=byline.lastIndexOf(' · ');
  return {id:card.id,card,title:card.querySelector('h2').textContent.trim(),room:card.dataset.room,sub:card.dataset.sub,access:card.querySelector('.links a[href*="#read/"]')?'onsite':card.dataset.access,
    author:at>0?byline.slice(0,at):byline,year:at>0?byline.slice(at+3):'',byline,
    desc:paras.filter(p=>!p.classList.contains('history')).map(p=>p.textContent.trim().replace(/^Summary:\s*/i,'')).filter(Boolean),history,links,
    read:links.filter(a=>/#read\//.test(a.getAttribute('href'))),buy:links.filter(a=>a.classList.contains('buy')),
    art,original:!!art&&!/^New artwork/.test(art.edition||''),
    removed:Number((card.textContent.match(/Removed by (\d+) school/)||[])[1])||0,
    text:norm(card.textContent+' '+card.dataset.room+' '+card.dataset.sub),nt:norm(card.querySelector('h2').textContent),na:norm(byline)};
});
const byId=new Map(all.map(b=>[b.id,b]));
// Entries kept as a record only (no shop link, nothing to read) go last and are never picked at random.
const recordOnly=b=>!b.buy.length&&b.access==='record';
const coversFirst=l=>[...l.filter(b=>b.original&&!recordOnly(b)),...l.filter(b=>!b.original&&!recordOnly(b)),...l.filter(recordOnly)];
const mix=(l,n)=>coversFirst(shuffle(l,day+n));
const artPath=b=>b.art?'./assets/censored-covers/'+b.art.file:'';
// Shelves show the small copies; an opened book shows the full cover.
const thumb=b=>artPath(b).replace('./assets/','./assets/thumbs/').replace(/\.(?:png|jpe?g)$/i,'.webp');

// ---- my list (same saved stars as before, on this device)
const FK='forgotten-library-special-favorites-v1';
const saved=()=>{try{const f=JSON.parse(localStorage.getItem(FK)||'[]');return Array.isArray(f)?f.filter(x=>typeof x==='string'):[]}catch{return[]}};
function toggle(id){const f=saved(),on=!f.includes(id);try{localStorage.setItem(FK,JSON.stringify(on?[...f,id]:f.filter(x=>x!==id)));$('say').textContent=on?'Added to My list.':'Removed from My list.'}catch{$('say').textContent='Could not save on this device.'}return saved().includes(id)}
const myList=()=>saved().map(id=>byId.get(id)).filter(Boolean).reverse();

// ---- cards
function plain(b){const p=el('span','poster plain');p.style.cssText=`position:absolute;inset:0;--j:${Array.from(b.title).reduce((v,c)=>v+c.charCodeAt(0),0)%360}`;p.append(el('small',null,b.room),el('b',null,b.title),el('small',null,b.author));return p}
function poster(b,lazy=true){
  const p=el('div','poster');if(!b.art){p.append(plain(b));return p}
  const i=new Image();i.alt='';if(lazy)i.loading='lazy';i.decoding='async';i.onload=()=>i.classList.add('ok');i.onerror=()=>{i.onerror=()=>i.replaceWith(plain(b));i.src=artPath(b)};i.src=thumb(b);p.append(i);return p;
}
function card(b,{note,why}={}){
  const c=el('button','card');c.type='button';c.setAttribute('aria-label',b.title+', '+b.byline);c.append(poster(b));if(b.read.length)readHere(c.firstChild);
  const cap=el('div','cap');cap.append(document.createTextNode(shortTitle(b.title)+' '),el('span',null,b.year));c.append(cap);
  if(note)c.append(el('div','cap note',note));
  c.onclick=()=>openBook(b,why);return c;
}
const PLAY='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4v16l13-8z"/></svg>';
const INFO='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>';
const coverBadge=b=>/title page|frontispiece/i.test(b.art?.kind||'')?'ORIGINAL TITLE PAGE':'ORIGINAL COVER';
const place={onsite:'READ HERE',free:'FREE ONLINE'};
function link(a,cls,text){const n=el('a',cls,text||a.textContent.trim());n.href=a.getAttribute('href');if(/^https?:/.test(n.getAttribute('href'))){n.target='_blank';n.rel='noopener'}return n}

// ---- hero
function renderHero(){
  const pool=['ulysses','darwin','flaubert-madame-bovary','twain-huckleberry-finn','stowe-uncle-toms-cabin','paine-age-of-reason','sinclair-jungle','zamyatin-we','remarque-all-quiet-western-front','thoreau-civil-disobedience','machiavelli-prince','bly-ten-days-mad-house','joyce-dubliners','tarbell-standard-oil','baudelaire-fleurs','walker-appeal','well-of-loneliness','wilde-dorian-gray','erasmus-praise-folly','whitman-leaves'].map(id=>byId.get(id)).filter(b=>b&&b.read.length&&b.art);
  const b=pool[day%pool.length]||all[0],h=$('hero');h.innerHTML='';
  const bg=el('div','hero-bg');bg.style.backgroundImage=`url("${thumb(b)}")`;
  const inner=el('div','hero-inner'),cv=el('div','hero-cover'),i=new Image();i.src=artPath(b);i.alt='';cv.append(i);
  const t=el('div','hero-text'),k=el('div','kicker');k.append(el('b',null,'F'),document.createTextNode('Censored · Today’s pick'));
  const m=el('div','meta');m.append(el('span',null,b.author),el('span',null,b.year));if(b.original)m.append(el('span','badge gold',coverBadge(b)));
  const a=el('div','actions');
  if(b.read[0]){const r=link(b.read[0],'btn btn-play','');r.innerHTML=PLAY+'Read';a.append(r)}
  const more=el('button','btn btn-more');more.innerHTML=INFO+'More info';more.onclick=()=>openBook(b);a.append(more);
  t.append(k,el('h1',null,shortTitle(b.title)),m,el('p',null,b.history||b.desc[0]),a);inner.append(cv,t);h.append(bg,inner);
}

// ---- rows
const rowsEl=$('rows');
const io='IntersectionObserver' in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){io.unobserve(e.target);e.target._fill()}}),{rootMargin:'700px 0px'}):null;
function addRow(title,list,{top10=false,big=false,notes=false,limit=24,tagline,kick,id,why}={}){
  if(!list.length)return;
  const s=el('section','row'+(big?' big':'')),hd=el('div','row-head'),tt=el('div','ttl');if(id)s.id=id;
  if(kick)tt.append(el('span','kick',kick));tt.append(el('h2',null,title));if(tagline)tt.append(el('span','tagline',tagline));hd.append(tt);
  if(list.length>limit){const a=el('button','see',`See all ${list.length} ›`);a.onclick=()=>openShelf(title,list);hd.append(a)}
  const r=el('div','rail'+(top10?' top10':'')+(big?' big':''));
  r._fill=()=>{
    list.slice(0,limit).forEach((b,i)=>{const c=card(b,{note:notes?b.history:big&&why?why.get(b.id):'',why:why?.get(b.id)});if(top10)c.prepend(el('span','rank',String(i+1)));r.append(c)});
    if(list.length>limit){const m=el('button','more-tile',`See all\n${list.length} books ›`);m.style.whiteSpace='pre-line';m.onclick=()=>openShelf(title,list);r.append(m)}
  };
  s.append(hd,r);rowsEl.append(s);s._fill=r._fill;if(io)io.observe(s);else r._fill();
}
function addBillboard(kick,title,text,list){
  const shown=list.filter(b=>b.art).slice(0,2);if(!shown.length)return;
  const s=el('section','billboard'),bg=el('div','bb-bg'),cs=el('div','bb-covers'),t=el('div');bg.style.backgroundImage=`url("${thumb(shown[0])}")`;
  shown.forEach(b=>cs.append(poster(b)));t.append(el('span','kick',kick),el('h2',null,title),el('p',null,text));
  const go=el('button','btn btn-play','See the books');go.onclick=()=>openShelf(title,list);t.append(go);s.append(bg,cs,t);rowsEl.append(s);
}
const rooms=new Map();for(const b of all){if(!rooms.has(b.room))rooms.set(b.room,[]);rooms.get(b.room).push(b)}
const school=all.filter(b=>/^school removals/i.test(b.sub));
function renderRows(){
  rowsEl.innerHTML='';
  addRow('My list',myList(),{id:'my-list'});
  const changed=()=>addRow('What changed between editions?',['doctor-zhivago','cia-cult-of-intelligence','snepp-decent-interval','wright-spycatcher','pentagon-papers','permanent-record','school-index-23484801'].map(id=>byId.get(id)).filter(Boolean),{id:'edition-changes',big:true,notes:true,kick:'Start here',tagline:'Some books were smuggled, some went to court, and some had pages cut before they reached the shelf.'});
  const rest=[];
  rest.push(()=>addRow('Read free, right here',mix(all.filter(b=>b.read.length),1),{tagline:'The full book opens in our reader.'}));
  rest.push(()=>addRow('Top 10 removed from schools',school.filter(b=>b.removed).sort((a,b)=>b.removed-a.removed||a.title.localeCompare(b.title)).slice(0,10),{top10:true,tagline:'By number of school systems that pulled them, from PEN America’s 2024–25 index. Ties are in title order.'}));
  rest.push(()=>addRow('Original covers and title pages',shuffle(all.filter(b=>b.original&&!recordOnly(b)),day+2)));
  const bans=rooms.get('Censorship records')||[];
  rest.push(()=>addRow('Censorship records',mix(bans.filter(b=>!school.includes(b)),3),{tagline:'Banned, seized, burned or taken to court.'}));
  rest.push(()=>addBillboard('School shelves',`${school.length} books pulled from schools`,'Titles removed during the 2024–25 school year, from PEN America’s index.',shuffle(school,day+4)));
  [...rooms].filter(([r])=>r!=='Censorship records').sort((a,b)=>b[1].length-a[1].length).forEach(([room,list],i)=>rest.push(()=>addRow(room,mix(list,10+i),{big:i%5===2,kick:i%5===2?'Shelf spotlight':undefined,tagline:i%5===2?`${list.length} books`:undefined})));
  mixForgottenRows('censored',rest,r=>addRow(r.title,r.picks.map(([id])=>byId.get(id)).filter(Boolean),{id:window.LibraryBrowse.pickedId('censored',r),big:r.big,kick:r.big?'Hand-picked':undefined,tagline:r.tagline,why:new Map(r.picks)}),[changed]);
}

// ---- sheets
const scrim=$('scrim'),sheet=$('sheet');let lastFocus=null,back=null,onShelf=false;
const X='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const clearHash=()=>{if(location.hash)history.replaceState(null,'',location.pathname+location.search)};
function closeSheet(){
  back=null;onShelf=false;sheet.classList.remove('open');scrim.classList.remove('open');if(!$('search').classList.contains('open'))document.body.classList.remove('locked');clearHash();
  const row=$('my-list');if(!!row!==!!myList().length||(row&&row.dataset.n!==undefined))renderRows();
  if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});
}
// Closing a book that was opened from a full shelf goes back to that shelf.
function closeTop(){if(!back)return closeSheet();const b=back;back=null;onShelf=true;sheet.replaceChildren(...b.nodes);sheet.scrollTop=b.y;sheet.setAttribute('aria-label',b.label);clearHash();if(b.focus?.isConnected)b.focus.focus({preventScroll:true})}
scrim.onclick=closeSheet;
addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(sheet.classList.contains('open'))closeTop();else if($('search').classList.contains('open'))closeSearch()});
function shell(label){
  if(!sheet.classList.contains('open'))lastFocus=document.activeElement;
  sheet.replaceChildren(el('div','grab'));sheet.scrollTop=0;sheet.setAttribute('aria-label',label);
  const x=el('button','close');x.setAttribute('aria-label','Close');x.innerHTML=X;x.onclick=closeTop;sheet.append(x);
  sheet.classList.add('open');scrim.classList.add('open');document.body.classList.add('locked');setTimeout(()=>x.focus({preventScroll:true}),50);
}
function openBook(b,why){
  if(onShelf){back={nodes:[...sheet.childNodes],y:sheet.scrollTop,label:sheet.getAttribute('aria-label'),focus:document.activeElement};onShelf=false}
  shell(b.title);history.replaceState(null,'','#'+b.id);
  const head=el('div','d-head'),bg=el('div','bgimg'),cv=el('div','d-cover');if(b.art)bg.style.backgroundImage=`url("${thumb(b)}")`;
  if(b.art){const i=new Image();i.src=artPath(b);i.alt='Cover of '+b.title;i.onerror=()=>i.replaceWith(plain(b));cv.append(i)}else cv.append(plain(b));
  const info=el('div'),m=el('div','meta');if(b.year)m.append(el('span',null,b.year));
  if(b.original)m.append(el('span','badge gold',coverBadge(b)));if(place[b.access])m.append(el('span','badge',place[b.access]));
  info.append(el('h2',null,b.title),el('div','by',b.author||'Author unknown'),m);head.append(bg,cv,info);sheet.append(head);

  const body=el('div','d-body'),a=el('div','actions'),used=new Set();
  const play=(n,txt)=>{const r=link(n,'btn btn-play','');r.innerHTML=PLAY;r.append(txt);used.add(n);return r};
  const outside=b.links.find(n=>!b.read.includes(n)&&/^read\b/i.test(n.textContent.trim())&&b.access!=='record');
  if(b.read.length===1)a.append(play(b.read[0],'Read now'));
  else if(!b.read.length&&outside)a.append(play(outside,'Read free'));
  else if(!b.read.length)b.buy.forEach(n=>{used.add(n);a.append(link(n,'btn btn-buy'))});
  const offlineIds=[...new Set(b.read.map(n=>{
    const u=new URL(n.href,location.href);
    return u.origin===location.origin && /^(?:read|index)\.html$/.test(u.pathname.split('/').pop()) ? u.hash.match(/^#read\/([\w-]+)(?:\/|$)/)?.[1] : '';
  }).filter(Boolean))];
  for(const id of offlineIds){
    const save=el('a','btn btn-more',offlineIds.length===1?'Save full text offline':'Save text '+(offlineIds.indexOf(id)+1)+' offline');
    save.href='./offline.html?book='+encodeURIComponent(id);a.append(save);
  }
  a.append(offlineCard('censored',b.id,b.title,b.author,b.year,b.desc.join(' ')));
  const star=el('button','btn btn-more btn-list');const paint=on=>{star.setAttribute('aria-pressed',String(on));star.textContent=on?'★ On my list':'☆ My list'};
  paint(saved().includes(b.id));star.onclick=()=>{paint(toggle(b.id));const row=$('my-list');if(row)row.dataset.n='1'};a.append(star);body.append(a);
  if(b.read.length>1){const v=el('div','vols');b.read.forEach(n=>v.append(play(n,n.textContent.trim().replace(/^Read /i,'').replace(/^./,c=>c.toUpperCase()))));body.append(v)}
  if(why){const w=el('div','why');w.append(el('b',null,'Why it’s on this list'),document.createTextNode(why));body.append(w)}
  if(b.history){const w=el('div','why');w.append(el('b',null,'What happened'),document.createTextNode(b.history));body.append(w)}
  b.desc.forEach(d=>body.append(el('p','syn',d)));body.append(opinionsOn('censored:'+b.id));
  const f=el('dl','facts'),fact=(k,v)=>{if(!v)return;f.append(el('dt',null,k));const d=el('dd');d.append(v);f.append(d)};
  fact('Author',b.author);fact('Year',b.year);
  const shelf=el('a',null,b.room);shelf.href='#';shelf.onclick=e=>{e.preventDefault();back=null;openShelf(b.room,mix(rooms.get(b.room),10))};fact('Category',shelf);fact('Topic',b.sub);
  if(b.original){
    const c=el('span',null,b.art.edition||'');if(/^https:/.test(b.art.source||'')){const l=el('a',null,'See the scan');l.href=b.art.source;l.target='_blank';l.rel='noopener';c.append(' · ',l)}fact('Cover',c);
  }
  body.append(f);
  const rest=b.links.filter(n=>!used.has(n));if(rest.length){const d=el('div','also');d.append(el('span',null,'Sources:'));rest.forEach(n=>d.append(link(n)));body.append(d)}
  for(const d of b.card.querySelectorAll(':scope > details')){
    const x=el('div','extra'),c=d.cloneNode(true),s=c.querySelector('summary');x.append(el('h3',null,s?.textContent.trim()||'More'));s?.remove();x.append(...c.childNodes);
    x.querySelectorAll('a[href^="http"]').forEach(n=>{n.target='_blank';n.rel='noopener'});body.append(x);
  }
  if(b.art?.backFile){const g=el('figure'),i=new Image();i.src='./assets/censored-covers/'+b.art.backFile;i.alt='Back cover of '+b.title;const x=el('div','extra');g.append(i,el('figcaption',null,'Back cover'));
    if(/^https:/.test(b.art.backSource||'')){const l=el('a',null,'See the scan');l.href=b.art.backSource;l.target='_blank';l.rel='noopener';g.lastChild.append(' · ',l)}x.append(g);body.append(x)}
  const same=all.filter(x=>x!==b&&x.author&&x.author===b.author).slice(0,12);
  if(same.length){body.append(el('h3',null,'More by '+b.author));const g=el('div','grid');same.forEach(x=>g.append(card(x)));body.append(g)}
  const near=all.filter(x=>x!==b&&x.room===b.room&&!same.includes(x)&&!recordOnly(x)),seed=Array.from(b.id).reduce((v,c)=>v*31+c.charCodeAt(0)>>>0,7);
  const like=[...shuffle(near.filter(x=>x.sub===b.sub),seed),...shuffle(near.filter(x=>x.sub!==b.sub),seed)].slice(0,12);
  if(like.length){body.append(el('h3',null,'More like this'));const g=el('div','grid');like.forEach(x=>g.append(card(x)));body.append(g)}
  sheet.append(body);
}
const ACCESS=[['','All'],['onsite','Read here'],['free','Free'],['record','Buy or borrow']];
const matches=(b,v)=>!v||(v==='free'?b.access!=='record':b.access===v);
function openShelf(title,books,access=''){
  back=null;shell(title);onShelf=true;clearHash();
  const body=el('div','d-body');body.style.paddingTop='46px';body.append(el('h2','sh-title',title));
  const count=el('div','meta');count.setAttribute('role','status');body.append(count);
  let sub="";const g=el('div','grid');
  const pills=(items,get,set)=>{const w=el('div','pills scroll');items.forEach(([v,l])=>{const c=el('button','chip',l);c.setAttribute('aria-pressed',String(get()===v));c.onclick=()=>{set(v);[...w.children].forEach((n,i)=>n.setAttribute('aria-pressed',String(items[i][0]===v)));draw()};w.append(c)});body.append(w)};
  const kinds=ACCESS.filter(([v])=>!v||books.some(b=>matches(b,v)));if(kinds.length>2)pills(kinds,()=>access,v=>access=v);
  const subs=new Map();books.forEach(b=>subs.set(b.sub,(subs.get(b.sub)||0)+1));
  if(subs.size>1&&new Set(books.map(b=>b.room)).size===1)pills([['','All topics'],...[...subs].sort((a,b)=>b[1]-a[1]).map(([s,n])=>[s,`${s} (${n})`])],()=>sub,v=>sub=v);
  let shown=[],n=0;const end=el('div');
  const more=()=>{shown.slice(n,n+48).forEach(b=>g.append(card(b)));n+=48};
  const io2=new IntersectionObserver(e=>{if(e[0].isIntersecting&&n<shown.length)more()},{root:sheet,rootMargin:'400px'});
  function draw(){shown=books.filter(b=>matches(b,access)&&(!sub||b.sub===sub));n=0;g.replaceChildren();count.textContent=`${shown.length} ${shown.length===1?'book':'books'}`;if(!shown.length)g.append(el('div','empty','No books match.'));more();io2.unobserve(end);io2.observe(end)}
  g.style.marginTop='16px';body.append(g,end);sheet.append(body);draw();
}
function openCategories(){
  back=null;shell('Categories');onShelf=false;clearHash();
  const body=el('div','d-body');body.style.paddingTop='46px';body.append(el('h2','sh-title','Categories'));
  const w=el('div','pills');[...rooms].sort((a,b)=>a[0].localeCompare(b[0])).forEach(([r,l])=>{const c=el('button','chip',`${r} (${l.length})`);c.style.cssText='font-size:15px;padding:10px 16px';c.onclick=()=>openShelf(r,mix(l,10));w.append(c)});
  body.append(w);sheet.append(body);
}
const go={
  surprise(){const pool=all.filter(b=>b.original&&!recordOnly(b));back=null;onShelf=false;openBook(pool[Math.floor(Math.random()*pool.length)]);sheet.querySelector('.d-cover')?.classList.add('surprise-spin')},
  free(){openShelf('Read free',mix(all.filter(b=>b.access!=='record'),1))},
  categories:openCategories,
  list(){const l=myList();openShelf('My list',l);if(!l.length)sheet.querySelector('.empty').textContent='Tap ☆ My list on any book to save it here.'}
};
document.querySelectorAll('[data-go]').forEach(n=>n.onclick=()=>go[n.dataset.go]());

// ---- search
function openSearch(){$('search').classList.add('open');document.body.classList.add('locked');$('q').focus();runSearch()}
function closeSearch(){$('search').classList.remove('open');if(!sheet.classList.contains('open'))document.body.classList.remove('locked')}
$('openSearch').onclick=openSearch;$('closeSearch').onclick=closeSearch;
let tmr;$('q').oninput=()=>{clearTimeout(tmr);tmr=setTimeout(runSearch,120)};
function runSearch(){
  const raw=$('q').value.trim(),words=norm(raw).split(/\s+/).filter(Boolean),out=$('results');out.innerHTML='';
  if(!words.length){
    out.append(el('h3',null,'Browse by category'));const w=el('div','pills');w.style.marginBottom='22px';
    [...rooms].sort((a,b)=>b[1].length-a[1].length).forEach(([r,l])=>{const c=el('button','chip',r);c.onclick=()=>{closeSearch();openShelf(r,mix(l,10))};w.append(c)});out.append(w);return;
  }
  const hits=all.map(b=>{let s=0;for(const w of words){if(b.nt.includes(w))s+=6;else if(b.na.includes(w))s+=4;else if(b.text.includes(w))s+=1;else return null}return{b,s:s-(recordOnly(b)?.5:0)}}).filter(Boolean).sort((a,b)=>b.s-a.s).map(h=>h.b);
  const lib=el('a','s-inside',`Search the whole library for “${raw}” ›`);lib.href='./home.html#search?'+new URLSearchParams({q:raw});
  if(!hits.length){out.append(lib,el('div','empty','Nothing in this collection matches.'));return}
  out.append(el('h3',null,`${hits.length} ${hits.length>1?'matches':'match'}`));
  const g=el('div','grid');hits.slice(0,60).forEach(b=>g.append(card(b)));out.append(g);
  if(hits.length>60){const m=el('button','btn btn-more',`See all ${hits.length}`);m.style.margin='18px 0';m.onclick=()=>{closeSearch();openShelf(`“${raw}”`,hits)};out.append(m)}
  out.append(el('div',null,' '),lib);
}

// ---- header, links to one entry (censored.html#id)
const top=$('top'),onScroll=()=>top.classList.toggle('solid',scrollY>40);addEventListener('scroll',onScroll,{passive:true});onScroll();
function fromHash(){
  const hash=location.hash.slice(1);
  if(hash.startsWith('category?')){
    const p=new URLSearchParams(hash.slice(9)),group=p.get('name'),topic=p.get('topic');
    const books=(rooms.get(group)||[]).filter(b=>!topic||b.sub===topic);
    if(books.length)openShelf(topic||group,mix(books,10));
    return;
  }
  if(hash==='read-free'){go.free();return}
  if(hash==='my-list'){go.list();return}
  if((hash.startsWith('picked-')||hash==='edition-changes')&&$(hash)?.matches('.row')){shelfOrder.goTo($(hash));return}
  let id;try{id=decodeURIComponent(hash)}catch{return}
  const b=byId.get(id);if(b){closeSearch();back=null;onShelf=false;openBook(b)}
}
addEventListener('hashchange',fromHash);
renderHero();renderRows();fromHash();
})();
