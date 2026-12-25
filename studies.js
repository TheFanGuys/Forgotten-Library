/* Studies That Changed Things: builds the page from data/studies.json. Look lives in stream.css and treaties.css. */
const $=id=>document.getElementById(id);
const el=(t,c,txt)=>{const e=document.createElement(t);if(c)e.className=c;if(txt!=null)e.textContent=txt;return e};
if(/preview/i.test(location.pathname)||/preview/i.test(location.hostname)){$('previewTag').hidden=false;if(!/^PREVIEW/.test(document.title))document.title='PREVIEW · '+document.title}

// id (used in links such as studies.html#health), shelf name in the data, color
const SECTIONS=[
  ['health','Health and medicine','#98bdd0'],
  ['work','Work and safety','#cb9269'],
  ['rights','Race and civil rights','#d69596'],
  ['money','Money and power','#e4bf77'],
  ['government','Government on the record','#b1a3d2'],
  ['land','Land, food and roads','#a2c4a4'],
  ['cities','Cities and poverty','#d0b376'],
  ['schools','Schools','#8fb4e0'],
  ['engineering','Energy and engineering','#a2c4a4'],
  ['harm','Studies that did harm','#c98080']
];
const sectionOf=r=>SECTIONS.find(s=>s[1]===r.shelf);
const START=['flexner-report','powell-arid-region','factory-commission','pecora-report','smoking-health-1964','assassination-plots','philadelphia-negro','bennett-soil-erosion','challenger-report','interregional-highways'];
const norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,' ').trim();
const harm=r=>r.shelf==='Studies that did harm';
const byYear=(a,b)=>a.year-b.year||a.title.localeCompare(b.title);
const countOf=l=>`${l.length} ${l.length===1?'study':'studies'}`;
const day=Math.floor(Date.now()/864e5);
function link(label,href,cls){
  try{const u=new URL(href,location.href);if(u.protocol!=='https:'&&u.origin!==location.origin)return null;
    const a=el('a',cls,label);a.href=u.href;if(u.origin!==location.origin){a.target='_blank';a.rel='noopener'}return a}catch{return null}
}

// New artwork for treaties: data/treaty-covers.json, files in assets/treaty-covers/.
let all=[],byId=new Map();

// ---- covers and cards
const PAGE='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 15.500h7M9 8.500h3"/></svg>';
function plate(r){
  const p=el('span','plate');p.style.setProperty('--tone',sectionOf(r)?.[2]||'#e2b45c');
  const mark=el('span');mark.innerHTML=PAGE;p.append(el('span','yr',String(r.year)),el('b',r.known.length>44?'long':'',r.known),mark);return p;
}
function art(r,alt=false){
  if(!r.cover)return plate(r);
  const i=new Image();i.alt=alt?`${r.cover.original?'Original':'Illustrated'} ${r.cover.kind||'cover'} of ${r.title}`:'';i.decoding='async';i.loading='lazy';i.onload=()=>i.classList.add('ok');i.onerror=()=>i.replaceWith(plate(r));i.src=r.cover.path;return i;
}
const favKey=r=>'studies:'+r.id,favInfo=r=>({t:r.known,a:r.author,y:r.year,c:r.cover?.path});
function card(r,{note,why}={}){
  const c=el('div','card');
  const p=el('div','poster');p.append(art(r));if(harm(r))p.append(el('span','tag','Discredited'));if(r.internal)readHere(p);
  const cap=el('div','cap');cap.append(r.known+' ',el('span',null,String(r.year)));c.append(p,cap);
  if(note)c.append(el('div','cap note',note));
  return FLFav.put(c,favKey(r),favInfo(r),()=>openEntry(r,why),`${r.known}, ${r.year}, ${r.author}`);
}
const PLAY='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>';
const INFO='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>';

const badge=r=>r.cover?.original?(r.cover.kind==='title page'?'ORIGINAL TITLE PAGE':'ORIGINAL COVER'):'';

// ---- hero: a different study each day, starting from the well-covered ones
function renderHero(){
  const pool=START.map(id=>byId.get(id)).filter(r=>r?.cover),r=pool[day%pool.length]||all[0],h=$('hero');h.replaceChildren();
  const bg=el('div','hero-bg'),inner=el('div','hero-inner'),cv=el('div','hero-cover'),t=el('div','hero-text');
  if(r.cover)bg.style.backgroundImage=`url("${r.cover.path}")`;cv.style.position='relative';cv.append(art(r,true),FLFav.box(favKey(r),favInfo(r)));
  const k=el('div','kicker');k.append(el('b',null,'F'),document.createTextNode('Studies · Today’s pick'));
  const m=el('div','meta');m.append(el('span',null,String(r.year)));if(badge(r))m.append(el('span','badge gold',badge(r)));
  const a=el('div','actions'),read=link('',r.internal||r.source,'btn btn-play');if(read){read.innerHTML=PLAY+'Read';a.append(read)}
  const more=el('button','btn btn-more');more.type='button';more.innerHTML=INFO+'More info';more.onclick=()=>openEntry(r);a.append(more);
  t.append(k,el('h1',null,r.known),m,el('p',null,r.found),a);inner.append(cv,t);h.append(bg,inner);
}

// ---- rows
function addRow(title,list,{id,big=false,kick,tagline,notes=false,why}={}){
  if(!list.length)return;
  const s=el('section','row'+(big?' big':'')),hd=el('div','row-head'),tt=el('div','ttl'),h=el('h2',null,title),rail=el('div','rail'+(big?' big':''));
  if(id){s.id=id;h.id=id+'-heading';s.setAttribute('aria-labelledby',h.id)}
  if(kick)tt.append(el('span','kick',kick));tt.append(h);if(tagline)tt.append(el('span','tagline',tagline));hd.append(tt);
  rail.append(...list.map(r=>card(r,{note:notes?r.changed:big&&why?why.get(r.id):'',why:why?.get(r.id)})));s.append(hd,rail);$('rows').append(s);
}
const inSection=label=>all.filter(r=>r.shelf===label).sort(byYear);
const little=()=>all.filter(r=>r.lesser&&!harm(r)).sort(byYear);
function renderRows(){
  $('rows').replaceChildren();
  const start=()=>addRow('Reports that changed the rules',START.map(id=>byId.get(id)).filter(Boolean),{id:'start',big:true,notes:true,kick:'Start here',tagline:'One study, and what was different afterward.'});
  const few=()=>addRow('Powerful, but not well known',little(),{id:'little-known',tagline:countOf(little())+' most people have never heard of.'});
  mixForgottenRows('studies',SECTIONS.map(([id,label])=>()=>{const l=inSection(label);addRow(label,l,{id,tagline:id==='harm'?'Historical examples of discredited claims and prejudice.':countOf(l)})}),pickedRow,[start,few]);
}

// ---- sheets
const scrim=$('scrim'),sheet=$('sheet');let lastFocus=null;
const X='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const clearHash=()=>{if(location.hash)history.replaceState(null,'',location.pathname+location.search)};
function closeSheet(){
  sheet.classList.remove('open');scrim.classList.remove('open');if(!$('search').classList.contains('open'))document.body.classList.remove('locked');clearHash();
  if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});
}
scrim.onclick=closeSheet;
addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(sheet.classList.contains('open'))closeSheet();else if($('search').classList.contains('open'))closeSearch()});
function shell(label){
  if(!sheet.classList.contains('open'))lastFocus=document.activeElement;
  sheet.replaceChildren(el('div','grab'));sheet.scrollTop=0;sheet.setAttribute('aria-label',label);
  const x=el('button','close');x.type='button';x.setAttribute('aria-label','Close');x.innerHTML=X;x.onclick=closeSheet;sheet.append(x);
  sheet.classList.add('open');scrim.classList.add('open');document.body.classList.add('locked');setTimeout(()=>x.focus({preventScroll:true}),50);
}
// Hand-picked rows, from section-rows.js. Each card carries the reason it was picked.
function pickedRow(r){const reasons=new Map(r.picks);addRow(r.title,r.picks.map(([id])=>byId.get(id)).filter(Boolean),{big:r.big,kick:r.big?'Hand-picked':undefined,tagline:r.tagline,why:reasons})}
function offlineCard(type,id,title,author,year,summary){
  const p=new URLSearchParams({entry:type+':'+id,title:String(title||'').slice(0,400),author:String(author||'').slice(0,300),year:String(year||'').slice(0,30),summary:String(summary||'').slice(0,1250)});
  const a=el('a','btn btn-more','Save card offline');a.href='./offline.html?'+p;return a;
}
function offlineText(href,label='Save full text offline'){
  if(!href)return null;
  const u=new URL(href,location.href), id=u.hash.match(/^#read\/([\w-]+)(?:\/|$)/)?.[1];
  if(!id||u.origin!==location.origin)return null;
  const a=el('a','btn btn-more',label);a.href='./offline.html?book='+encodeURIComponent(id);return a;
}
function openEntry(r,why){
  shell(r.known);history.replaceState(null,'','#'+r.id);
  const head=el('div','d-head'),bg=el('div','bgimg'),cv=el('div','d-cover'),info=el('div'),m=el('div','meta');
  if(r.cover)bg.style.backgroundImage=`url("${r.cover.path}")`;else bg.style.background=sectionOf(r)?.[2]||'';
  cv.append(art(r,true));m.append(el('span',null,String(r.year)));if(badge(r))m.append(el('span','badge gold',badge(r)));if(r.internal)m.append(el('span','badge','FULL TEXT'));if(harm(r))m.append(el('span','badge','DISCREDITED'));
  info.append(el('h2',null,r.known),el('div','by',r.author),m);head.append(bg,cv,info);sheet.append(head);
  const body=el('div','d-body'),a=el('div','actions');
  const gut=/gutenberg\.org/.test(r.source);
  if(r.internal){const n=link('',r.internal,'btn btn-play');n.innerHTML=PLAY+'Read now';a.append(n)}
  const src=r.source&&link(r.internal&&r.licenseUrl?'Original source':r.sourceName?'Read the full PDF':r.internal?(gut?'Open at Project Gutenberg':'See the original scan'):gut?'Read at Project Gutenberg':'Read the full scan',r.source,r.internal?'btn btn-more':'btn btn-play');if(src)a.append(src);
  a.append(FLFav.wide(favKey(r),favInfo(r)));
    const pdf=r.pdf&&link('Original PDF',r.pdf,'btn btn-more');if(pdf)a.append(pdf);
    const save=offlineText(r.internal);if(save)a.append(save);
  a.append(offlineCard('studies',r.id,r.known||r.title,r.author,r.year,[r.found,r.changed].filter(Boolean).join(" ")));
  body.append(a);if(!r.internal)body.append(el('p','access-note',`Free to read. It opens at ${r.sourceName||(gut?'Project Gutenberg':'the Internet Archive')}.`));
  if(why){const w=el('div','why');w.append(el('b',null,'Why it’s on this list'),document.createTextNode(why));body.append(w)}
  for(const [label,text,cls] of [['What it found',r.found,'why'],['What it changed',r.changed,'why changed'],['What critics say',r.debate,'why debate']])if(text){const w=el('div',cls);w.append(el('b',null,label==='What it found'&&harm(r)?'What it claimed':label),document.createTextNode(text));body.append(w)}
  body.append(opinionsOn('studies:'+r.id));
  const f=el('dl','facts'),fact=(k,v)=>{if(!v)return;const d=el('dd');d.append(v);f.append(el('dt',null,k),d)};
  if(r.title!==r.known)fact('Full title',r.title);fact('By',r.author);fact('Year',String(r.year));
  const sec=sectionOf(r);if(sec){const s=el('a',null,r.shelf);s.href='#'+sec[0];s.onclick=e=>{e.preventDefault();goSection(sec[0])};fact('Shelf',s)}
  if(r.licenseUrl){fact('Edition',r.license);fact('License',link(r.licenseName||'CC BY-NC-ND 4.0',r.licenseUrl,''))}
  body.append(f);
  const near=inSection(r.shelf).filter(x=>x!==r);
  if(near.length){const g=el('div','grid');g.append(...near.map(x=>card(x)));body.append(el('h3',null,'More like this'),g)}
  sheet.append(body);
}
function goSection(id){
  if($('search').classList.contains('open'))closeSearch();if(sheet.classList.contains('open'))closeSheet();
  const s=$(id);if(!s)return;history.replaceState(null,'','#'+id);shelfOrder.goTo(s);
}
function subjectPills(){
  const w=el('div','pills eras');
  for(const [id,label] of SECTIONS){const c=el('button','chip',`${label} (${inSection(label).length})`);c.type='button';c.onclick=()=>goSection(id);w.append(c)}return w;
}
const go={
  surprise(){const pool=all.filter(r=>!harm(r));openEntry(pool[Math.floor(Math.random()*pool.length)]);sheet.querySelector('.d-cover')?.classList.add('surprise-spin')},
  subjects(){shell('Subjects');clearHash();const b=el('div','d-body');b.style.paddingTop='46px';b.append(el('h2','sh-title','Subjects'),subjectPills());sheet.append(b)},
  little(){goSection('little-known')},
  harm(){goSection('harm')}
};

// ---- search
function openSearch(){$('search').classList.add('open');document.body.classList.add('locked');$('q').focus();runSearch()}
function closeSearch(){$('search').classList.remove('open');if(!sheet.classList.contains('open'))document.body.classList.remove('locked')}
let tmr;
function runSearch(){
  const raw=$('q').value.trim(),words=norm(raw).split(' ').filter(Boolean),out=$('results');out.replaceChildren();
  if(!words.length){out.append(el('h3',null,'Browse by subject'),subjectPills());return}
  const hits=all.map(r=>{let s=0;for(const w of words){if(r._t.includes(w))s+=4;else if(r._x.includes(w))s+=1;else return null}return{r,s}}).filter(Boolean).sort((a,b)=>b.s-a.s||byYear(a.r,b.r)).map(h=>h.r);
  const lib=link(`Search the whole library for “${raw}” ›`,'./home.html#search?'+new URLSearchParams({q:raw}),'s-inside');
  if(!hits.length){const e=el('div','empty','No matches. Try a title, person or subject.');e.setAttribute('role','status');out.append(lib,e);return}
  const h=el('h3',null,countOf(hits)),g=el('div','grid');h.setAttribute('role','status');g.append(...hits.map(r=>card(r)));g.style.marginBottom='22px';out.append(h,g,lib);
}

// ---- header, links to one section or entry (studies.html#id)
const top=$('top'),onScroll=()=>top.classList.toggle('solid',scrollY>40);addEventListener('scroll',onScroll,{passive:true});onScroll();
function fromHash(){
  let id='';try{id=decodeURIComponent(location.hash.slice(1))}catch{}
  if(SECTIONS.some(s=>s[0]===id)||['start','little-known'].includes(id))goSection(id);
  else if(byId.has(id)){if($('search').classList.contains('open'))closeSearch();openEntry(byId.get(id))}
}
try{
  const res=await fetch('./data/studies.json',{cache:'no-cache'});if(!res.ok)throw Error('studies');
  all=await res.json();byId=new Map(all.map(r=>[r.id,r]));
  for(const r of all){r._t=norm(r.title+' '+r.known);r._x=norm([r.author,r.year,r.shelf,r.found,r.changed].join(' '))}
  renderHero();renderRows();
  document.querySelectorAll('[data-go]').forEach(n=>n.onclick=()=>go[n.dataset.go]());
  $('openSearch').onclick=openSearch;$('closeSearch').onclick=closeSearch;$('q').oninput=()=>{clearTimeout(tmr);tmr=setTimeout(runSearch,120)};
  addEventListener('hashchange',fromHash);fromHash();
}catch(e){console.error(e);$('rows').replaceChildren(el('p','empty','The list could not load. Refresh to try again.'));}
