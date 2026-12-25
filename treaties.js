/* Treaties & Legal Reference: builds the page from data/treaty-reference.json. Look lives in stream.css and treaties.css. */
const $=id=>document.getElementById(id);
const el=(t,c,txt)=>{const e=document.createElement(t);if(c)e.className=c;if(txt!=null)e.textContent=txt;return e};
if(/preview/i.test(location.pathname)||/preview/i.test(location.hostname)){$('previewTag').hidden=false;if(!/^PREVIEW/.test(document.title))document.title='PREVIEW · '+document.title}

// id (used in links such as treaties.html#legal-reference), era name in the data, color
const SECTIONS=[
  ['ukraine-nato','Ukraine, Russia and NATO','#8fb4e0'],
  ['founding','Founding era','#d0b376'],
  ['expansion','Expansion','#cb9269'],
  ['world-power','Becoming a world power','#b1a3d2'],
  ['world-war-and-cold-war','World War II and the Cold War','#98bdd0'],
  ['modern','Modern era','#a2c4a4'],
  ['beyond-us','Beyond the United States','#d69596'],
  ['legal-reference','Legal Reference','#e4bf77']
];
const sectionOf=r=>SECTIONS.find(s=>s[1]===r.era);
// Real scans already in the library. Everything else gets a typeset plate.
const SCANS={
  'treaty-of-paris-1783':{path:'./assets/documents/treaty-of-paris-1783-signed.webp',badge:'ORIGINAL DOCUMENT',alt:'Handwritten first page of the 1783 Treaty of Paris',credit:'First page, U.S. National Archives',source:'https://catalog.archives.gov/id/299805'},
  'blacks-law-1891':{path:'./assets/covers/blacks-law-1891-front.webp',badge:'ORIGINAL COVER',alt:'Brown cloth binding of the 1891 first edition',credit:'1891 first edition, Georgetown University Law Library',source:'https://archive.org/details/dictionaryof_blac_1891_00_20160211'},
  'bouvier-law-dictionary':{path:'./assets/law/bouvier-1856.webp',badge:'ORIGINAL TITLE PAGE',alt:'Original title page of Bouvier’s Law Dictionary',credit:'1856 title page, Internet Archive',source:'https://archive.org/details/alawdictionarya01bouvgoog'},
  'burrill-law-dictionary':{path:'./assets/law/burrill-1850-1.webp',badge:'ORIGINAL TITLE PAGE',alt:'Original title page of A New Law Dictionary and Glossary',credit:'1850 title page, Internet Archive',source:'https://archive.org/details/newlawdictio_burr_1851_01'},
  'wharton-law-lexicon':{path:'./assets/law/wharton-1883.webp',badge:'ORIGINAL TITLE PAGE',alt:'Original title page of The Law Lexicon, or Dictionary of Jurisprudence',credit:'1883 title page, Internet Archive',source:'https://archive.org/details/cu31924021688555'},
  'jacob-new-law-dictionary':{path:'./assets/law/jacob-1729.webp',badge:'ORIGINAL TITLE PAGE',alt:'Original title page of A New Law-Dictionary',credit:'1729 title page, Internet Archive',source:'https://archive.org/details/bim_eighteenth-century_a-new-law-dictionary-co_jacob-giles_1729'},
  'blackstone-commentaries-laws-of-england':{path:'./assets/law/30802.webp',badge:'ORIGINAL TITLE PAGE',alt:'Original title page of Commentaries on the Laws of England, Book 1',credit:'1765 title page, Internet Archive',source:'https://archive.org/details/bim_eighteenth-century_commentaries-on-the-laws_blackstone-william-sir_1765_1'},
  'kent-commentaries-on-american-law':{path:'./assets/law/kent-1832-1.webp',badge:'ORIGINAL TITLE PAGE',alt:'Original title page of Commentaries on American Law',credit:'1832 title page, Internet Archive',source:'https://archive.org/details/bub_gb_PffEK4zdaVEC'},
  'story-commentaries-on-the-constitution':{path:'./assets/law/story-1833-1.webp',badge:'ORIGINAL TITLE PAGE',alt:'Original title page of Commentaries on the Constitution of the United States',credit:'1833 title page, Internet Archive',source:'https://archive.org/details/commentariesonco01stor'}
};
const US_MAP=['treaty-of-paris-1783','louisiana-purchase-1803','adams-onis-treaty-1819','oregon-treaty-1846','guadalupe-hidalgo-1848','gadsden-purchase-1853','alaska-cession-1867'];

const norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,' ').trim();
const isLaw=r=>r.era==='Legal Reference';
const year=r=>String(r.display_year||r.year);
const who=r=>r.author||r.parties||'';
const isCurrent=r=>r.era==='Ukraine, Russia and NATO';
const when=r=>r.signed||r.dated||'';
const byYear=(a,b)=>a.year-b.year||(when(a)&&when(b)?when(a).localeCompare(when(b)):0)||a.title.localeCompare(b.title);
const countOf=l=>`${l.length} ${l.length===1?'entry':'entries'}`;
function date(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s||''))return s||'';const [y,m,d]=s.split('-').map(Number);return new Intl.DateTimeFormat('en-US',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(y,m-1,d)))}
function link(label,href,cls){
  try{const u=new URL(href,location.href);if(u.protocol!=='https:'&&u.origin!==location.origin)return null;
    const a=el('a',cls,label);a.href=u.href;if(u.origin!==location.origin){a.target='_blank';a.rel='noopener'}return a}catch{return null}
}

// New artwork for treaties: data/treaty-covers.json, files in assets/treaty-covers/.
let all=[],byId=new Map(),covers={};
const coverPath=r=>covers[r.id]?'./assets/treaty-covers/'+covers[r.id].file+(covers[r.id].jacket===true?'?v=jacket-1':''):'';

// ---- covers and cards
const SEAL='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="6"/><circle cx="12" cy="9" r="2.6"/><path d="m8.5 14-1.5 8 5-2.6 5 2.6-1.5-8"/></svg>';
const BOOK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M12 6C9.500 4.300 6 4 3 4.500v14c3-.5 6.500-.2 9 1.500 2.500-1.700 6-2 9-1.500v-14C18 4 14.500 4.300 12 6zm0 0v14"/></svg>';
function plate(r){
  const p=el('span','plate');p.style.setProperty('--tone',sectionOf(r)?.[2]||'#e2b45c');
  const title=r.title.replace(/\s*\([^)]*\d{4}[^)]*\)$/,''),mark=el('span');mark.innerHTML=isLaw(r)?BOOK:SEAL;
  if(covers[r.id]){const i=new Image();i.alt='';i.decoding='async';i.loading='lazy';i.className='pic';i.onerror=()=>{i.onerror=()=>{i.remove();p.classList.remove('has-pic','jacket')};i.src=coverPath(r)};i.src=coverPath(r).replace('./assets/','./assets/thumbs/');p.classList.add('has-pic');if(covers[r.id].jacket===true)p.classList.add('jacket');p.append(i)}
  p.append(el('span','yr',year(r)),el('b',title.length>44?'long':'',title),mark);return p;
}
function art(r,alt=''){
  const s=SCANS[r.id];if(!s)return plate(r);
  const i=new Image();i.alt=alt&&s.alt;i.decoding='async';i.onload=()=>i.classList.add('ok');i.onerror=()=>i.replaceWith(plate(r));i.src=s.path;return i;
}
const favKey=r=>'treaties:'+r.id,favInfo=r=>({t:r.title,a:who(r),y:year(r),c:SCANS[r.id]?.path||coverPath(r).split('?')[0]});
function card(r,{note,why}={}){
  const c=el('div','card');
  const p=el('div','poster');p.append(art(r));if(r.internal)readHere(p);
  if(r.voice)p.append(el('span','tag voice',r.voice));
  c.append(p,el('div','cap',SCANS[r.id]?r.title:who(r)));
  if(note)c.append(el('div','cap note',note));
  return FLFav.put(c,favKey(r),favInfo(r),()=>openEntry(r,why),`${r.title}, ${year(r)}, ${who(r)}`);
}
const PLAY='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>';
const INFO='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>';

// ---- hero: the one treaty here with an original page and the full text
function renderHero(){
  const r=byId.get('treaty-of-paris-1783')||all[0],s=SCANS[r.id],h=$('hero');h.replaceChildren();
  const bg=el('div','hero-bg'),inner=el('div','hero-inner'),cv=el('div','hero-cover'),t=el('div','hero-text');
  if(s)bg.style.backgroundImage=`url("${s.path}")`;cv.style.position='relative';cv.append(art(r,true),FLFav.box(favKey(r),favInfo(r)));
  const k=el('div','kicker');k.append(el('b',null,'F'),document.createTextNode('Treaties · Start here'));
  const m=el('div','meta');m.append(el('span',null,r.signed?'Signed '+date(r.signed):year(r)));if(s)m.append(el('span','badge gold',s.badge));
  const a=el('div','actions'),read=r.internal&&link('',r.internal,'btn btn-play');if(read){read.innerHTML=PLAY+'Read';a.append(read)}
  const more=el('button','btn btn-more');more.type='button';more.innerHTML=INFO+'More info';more.onclick=()=>openEntry(r);a.append(more);
  t.append(k,el('h1',null,r.title),m,el('p',null,r.synopsis),a);inner.append(cv,t);h.append(bg,inner);
}

// ---- rows
function addRow(title,list,{id,big=false,kick,tagline,notes=false,why}={}){
  if(!list.length)return;
  const s=el('section','row'+(big?' big':'')),hd=el('div','row-head'),tt=el('div','ttl'),h=el('h2',null,title),rail=el('div','rail'+(big?' big':''));
  if(id){s.id=id;h.id=id+'-heading';s.setAttribute('aria-labelledby',h.id)}
  if(kick)tt.append(el('span','kick',kick));tt.append(h);if(tagline)tt.append(el('span','tagline',tagline));hd.append(tt);
  rail.append(...list.map(r=>card(r,{note:notes?r.synopsis:big&&why?why.get(r.id):'',why:why?.get(r.id)})));s.append(hd,rail);$('rows').append(s);
}
const inSection=label=>all.filter(r=>r.era===label).sort(byYear);
function renderRows(){
  $('rows').replaceChildren();
  const map=()=>addRow('How the U.S. map was drawn',US_MAP.map(id=>byId.get(id)).filter(Boolean),{big:true,notes:true,kick:'In order',tagline:'Seven agreements that set or moved the nation’s borders.'});
  mixForgottenRows('treaties',SECTIONS.map(s=>()=>section(s)),pickedRow,[map]);
}
function section([id,label]){const l=inSection(label);addRow(label,l,id==='ukraine-nato'?{id,big:true,notes:true,kick:'Behind the news',tagline:'How it came to war, in both sides’ own documents and in date order. Each one says what is disputed.'}:{id,tagline:countOf(l)})}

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
const sourceName=r=>r.access==='scan'?'Open digitized scan':r.access==='record'?'Open source record':r.access==='news'?'Read the report':'Read source text';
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
  shell(r.title);history.replaceState(null,'','#'+r.id);
  const s=SCANS[r.id],head=el('div','d-head'),bg=el('div','bgimg'),cv=el('div','d-cover'),info=el('div'),m=el('div','meta');
  if(s)bg.style.backgroundImage=`url("${s.path}")`;else if(covers[r.id])bg.style.backgroundImage=`url("${coverPath(r)}")`;else bg.style.background=sectionOf(r)?.[2]||'';
  cv.append(art(r,true));m.append(el('span',null,year(r)));if(s)m.append(el('span','badge gold',s.badge));if(r.internal)m.append(el('span','badge','READ HERE'));
  info.append(el('h2',null,r.title),el('div','by',who(r)),m);head.append(bg,cv,info);sheet.append(head);

  const body=el('div','d-body'),a=el('div','actions');
  const read=r.internal&&link('',r.internal,'btn btn-play');if(read){read.innerHTML=PLAY+'Read now';a.append(read)}
  const src=r.source&&link(read?'Open archival source':sourceName(r),r.source,read?'btn btn-more':'btn btn-play');if(src)a.append(src);
  a.append(FLFav.wide(favKey(r),favInfo(r)));
  if(r.transcript_source&&r.transcript_source!==r.source){const t=link('Open transcription',r.transcript_source,'btn btn-more');if(t)a.append(t)}
  const save=offlineText(r.internal);if(save)a.append(save);
  a.append(offlineCard('treaties',r.id,r.title,who(r),r.year,r.synopsis));
  body.append(a);if(!r.internal)body.append(el('p','access-note','This opens the source’s own website. It is not stored in the library.'));
  if(why){const w=el('div','why');w.append(el('b',null,'Why it’s on this list'),document.createTextNode(why));body.append(w)}
  body.append(el('p','syn',r.synopsis),opinionsOn('treaties:'+r.id));
  for(const [label,text,cls] of [['Why it matters',r.why,'why'],['What is disputed',r.debate,'why debate']])if(text){const w=el('div',cls);w.append(el('b',null,label),document.createTextNode(text));body.append(w)}
  const f=el('dl','facts'),fact=(k,v)=>{if(!v)return;const d=el('dd');d.append(v);f.append(el('dt',null,k),d)};
  fact(isLaw(r)||/^my-/.test(r.id)?'Author':r.signed||!isCurrent(r)?'Between':'From',who(r));fact('Signed',date(r.signed));fact('Date',date(r.dated));fact('Whose words',r.voice);fact('In force',date(r.effective));
  fact('Edition',r.edition_note);fact('Publisher',r.publisher);
  const era=el('a',null,r.era),sec=sectionOf(r);if(sec){era.href='#'+sec[0];era.onclick=e=>{e.preventDefault();goSection(sec[0])};fact('Shelf',era)}
  if(s){const c=el('span',null,s.credit),l=link('See the scan',s.source);if(l)c.append(' · ',l);fact('Image',c)}else if(covers[r.id])fact('Image','New artwork for this library, not a historical document');
  body.append(f);
  const vols=(r.editions||[]).map(v=>link(v.label||v.title||v.volume||'View edition',v.url||v.source,'btn btn-more')).filter(Boolean);
  if(vols.length){const v=el('div','vols');v.append(...vols);body.append(el('h3',null,isCurrent(r)?'Also worth reading':'Volumes and editions'),v)}
  const near=inSection(r.era).filter(x=>x!==r).sort((p,q)=>Math.abs(p.year-r.year)-Math.abs(q.year-r.year)).slice(0,isCurrent(r)?20:12).sort(byYear);
  if(near.length){const g=el('div','grid');g.append(...near.map(x=>card(x)));body.append(el('h3',null,isLaw(r)?'More law books':isCurrent(r)?'The rest of the story':'From the same era'),g)}
  sheet.append(body);
}
function goSection(id){
  if($('search').classList.contains('open'))closeSearch();if(sheet.classList.contains('open'))closeSheet();
  const s=$(id);if(!s)return;history.replaceState(null,'','#'+id);shelfOrder.goTo(s);
}
function eraPills(){
  const w=el('div','pills eras');
  for(const [id,label] of SECTIONS){const c=el('button','chip',`${label} (${inSection(label).length})`);c.type='button';c.onclick=()=>goSection(id);w.append(c)}return w;
}
const go={
  surprise(){openEntry(all[Math.floor(Math.random()*all.length)]);sheet.querySelector('.d-cover')?.classList.add('surprise-spin')},
  eras(){shell('Eras');clearHash();const b=el('div','d-body');b.style.paddingTop='46px';b.append(el('h2','sh-title','Eras'),eraPills());sheet.append(b)},
  legal(){goSection('legal-reference')},
  current(){goSection('ukraine-nato')}
};

// ---- search
function openSearch(){$('search').classList.add('open');document.body.classList.add('locked');$('q').focus();runSearch()}
function closeSearch(){$('search').classList.remove('open');if(!sheet.classList.contains('open'))document.body.classList.remove('locked')}
let tmr;
function runSearch(){
  const raw=$('q').value.trim(),words=norm(raw).split(' ').filter(Boolean),out=$('results');out.replaceChildren();
  if(!words.length){out.append(el('h3',null,'Browse by era'),eraPills());return}
  const hits=all.map(r=>{let s=0;for(const w of words){if(r._t.includes(w))s+=4;else if(r._x.includes(w))s+=1;else return null}return{r,s}}).filter(Boolean).sort((a,b)=>b.s-a.s||byYear(a.r,b.r)).map(h=>h.r);
  const lib=link(`Search the whole library for “${raw}” ›`,'./home.html#search?'+new URLSearchParams({q:raw}),'s-inside');
  if(!hits.length){const e=el('div','empty','No matches. Try a title, year, or country.');e.setAttribute('role','status');out.append(lib,e);return}
  const h=el('h3',null,countOf(hits)),g=el('div','grid');h.setAttribute('role','status');g.append(...hits.map(r=>card(r)));g.style.marginBottom='22px';out.append(h,g,lib);
}

// ---- header, links to one section or entry (treaties.html#id)
const top=$('top'),onScroll=()=>top.classList.toggle('solid',scrollY>40);addEventListener('scroll',onScroll,{passive:true});onScroll();
function fromHash(){
  let id='';try{id=decodeURIComponent(location.hash.slice(1))}catch{}
  if(SECTIONS.some(s=>s[0]===id))goSection(id);
  else if(byId.has(id)){if($('search').classList.contains('open'))closeSearch();openEntry(byId.get(id))}
}
try{
  const res=await fetch('./data/treaty-reference.json?v=2');if(!res.ok)throw Error('catalog');
  covers=await fetch('./data/treaty-covers.json',{cache:'no-cache'}).then(x=>x.ok?x.json():{}).catch(()=>({}));
  all=await res.json();
  // Current-events documents live in their own file. The page still works without it.
  all=all.concat(await fetch('./data/current-events.json',{cache:'no-cache'}).then(x=>x.ok?x.json():[]).catch(()=>[]));byId=new Map(all.map(r=>[r.id,r]));
  for(const r of all){r._t=norm(r.title);r._x=norm([r.author,r.parties,r.voice,isCurrent(r)?'ukraine russia nato putin war crimea '+r.synopsis:'',r.year,r.display_year,...(r.aliases||[])].join(' '))}
  renderHero();renderRows();
  document.querySelectorAll('[data-go]').forEach(n=>n.onclick=()=>go[n.dataset.go]());
  $('openSearch').onclick=openSearch;$('closeSearch').onclick=closeSearch;$('q').oninput=()=>{clearTimeout(tmr);tmr=setTimeout(runSearch,120)};
  addEventListener('hashchange',fromHash);fromHash();
}catch(e){console.error(e);$('rows').replaceChildren(el('p','empty','The treaty list could not load. Refresh to try again.'));}
