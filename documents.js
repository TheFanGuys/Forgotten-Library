// The Documents page, built from data/documents.json. "news" is current documents; "documents" is the collection by subject.
import {thumb,fillRail} from './library.js?v=1';
const $=id=>document.getElementById(id);
const el=(t,c,s)=>{const e=document.createElement(t);if(c)e.className=c;if(s!=null)e.textContent=s;return e};
if(/preview/i.test(location.pathname)){$('previewTag').hidden=false;if(!/^PREVIEW/.test(document.title))document.title='PREVIEW · '+document.title}
// id, name, color, one line about it
const SHELVES=[
  ['sept11','9/11','#c9a0a0','The official reports, and the independent groups that question them.'],
  ['covid','COVID and the pandemic drills','#9fc3a6','The practice runs before 2020, and the fight over what happened.'],
  ['global','Global plans and big meetings','#a5b4d8','The UN, the World Economic Forum and others, in their own words.'],
  ['found','Foundations and private power','#c2a878','Rockefeller, Carnegie, Ford, Gates, Soros: what they paid for, and who pushed back.'],
  ['spy','Spying and secret programs','#b1a3d2','What agencies did when no one was looking.'],
  ['wikileaks','WikiLeaks','#c9a56b','What the site published, what it showed, and what people dispute.'],
  ['war','War and foreign policy','#cb9269','How the decisions were really made.'],
  ['russia','The Russian Revolution','#c98a6b','From every side: the Tsar’s family, the Bolsheviks, the generals, the spies and the prisoners.'],
  ['zion','Zionism and Palestine','#8fc1bd','The arguments from 1885 to 1930, from Jews, Arabs, Britain and Congress.'],
  ['faiths','Christians and Jews: the old debate','#c4b08a','Both sides, from the 100s to the 1600s.'],
  ['jewish-writings','Writings about Jews, 1543 to 1945','#a98f8f','In the order they came out: what each one says, and what happened after.'],
  ['epstein','The Epstein case','#b59ac0','The deal, the jail, the files, and what each side says about them.'],
  ['hunter','Hunter Biden','#89b0a8','The reports, the court cases and the testimony, from both parties.'],
  ['wh','Presidents and Congress','#8fb4e0','Scandals and investigations, with how each one ended.'],
  ['body','Experiments on people','#d69596','And the rules that came out of them.'],
  ['med','Medicine and drugs','#98bdd0','What was found, and what was left out.'],
  ['corp','Companies and what they knew','#e4bf77','Their own papers, mostly released by courts.'],
  ['money','Money and banks','#a2c4a4','Warnings, crashes and hidden accounts.'],
  ['safe','Disasters and safety','#c98080','Most had warnings.'],
  ['rights','Rights, police and justice','#d0b376','Official findings on people who were failed.'],
  ['atro','Atrocities on the record','#a9a4a0','Evidence gathered so no one could deny it.'],
  ['mind','Famous studies, tested again','#9cc7bd','Some held up. Some did not.'],
  ['ufo','UFO files','#8fd0c8','What the government has released.']
];
const START=['doc-1','doc-3','doc-2','doc-4','doc-10','doc-101','doc-31','doc-125','sept11-nist7','sept11-uaf7','global-21','global-2030','covid-event201'];
const shelfOf=d=>SHELVES.find(s=>s[0]===d.shelf),norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,' ').trim();
const count=n=>n+(n===1?' document':' documents'),longDate=s=>new Date(s+'T12:00').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'});
let docs=[],news=[],byId=new Map();

const PAGE='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 15.500h7M9 8.500h3"/></svg>';
const favKey=d=>'documents:'+d.id,favInfo=d=>({t:d.title,y:d.year||d.date.slice(0,4),c:d.cover});
function card(d,{note,big}={}){
  const c=el('div','card'),p=el('div','poster'),plate=el('span','plate'),mark=el('span'),cap=el('div','cap');
  plate.style.setProperty('--tone',shelfOf(d)?.[2]||'#e2b45c');mark.innerHTML=PAGE;plate.append(el('span','yr',String(d.year||d.date.slice(0,4))),el('b',d.title.length>30?'long':'',d.title),mark);
  p.append(plate);if(d.cover){const i=new Image();i.alt='';i.loading='lazy';i.decoding='async';i.onload=()=>i.classList.add('ok');i.onerror=()=>{i.onerror=()=>i.remove();i.src='./'+d.cover};i.src=thumb(d.cover);p.append(i)}
  if(d.read)readHere(p);cap.append(d.title+' ',el('span',null,String(d.year||d.date.slice(0,4))));c.append(p,cap);if(note&&big)c.append(el('div','cap note',note));return FLFav.put(c,favKey(d),favInfo(d),()=>openDoc(d,note),d.title+', '+(d.year||longDate(d.date)));
}
function addRow(id,title,list,tagline,opts={}){
  const s=el('section','row'+(opts.big?' big':'')),hd=el('div','row-head'),tt=el('div','ttl'),h=el('h2',null,title),rail=el('div','rail'+(opts.big?' big':''));
  s.id=id;h.id=id+'-heading';s.setAttribute('aria-labelledby',h.id);if(opts.kick)tt.append(el('span','kick',opts.kick));tt.append(h,el('span','tagline',tagline));hd.append(tt);fillRail(rail,list.map(x=>()=>Array.isArray(x)?card(x[0],{note:x[1],big:opts.big}):card(x)));s.append(hd,rail);$('rows').append(s);
}
function newsArt(d){
  const img=el('img','news-art');img.alt='';img.src='./'+d.cover;img.onerror=()=>img.remove();return img;
}
function addNews(){
  const s=el('section','row'),hd=el('div','row-head'),tt=el('div','ttl'),grid=el('div','news');s.id='news';
  tt.append(el('span','kick','Right now'),el('h2',null,'In the News'),el('span','tagline','The actual documents behind the headlines.'));hd.append(tt);
  for(const d of news){const c=el('button','news-card');c.type='button';if(d.cover)c.append(newsArt(d));c.append(el('span','status',d.status),el('h3',null,d.title),el('p',null,d.shows),el('span','go','What’s in it ›'));c.onclick=()=>openDoc(d);const w=el('div','news-host');w.append(c,FLFav.box(favKey(d),favInfo(d)));grid.append(w)}
  s.append(hd,grid);$('rows').append(s);
}
const inShelf=id=>docs.filter(d=>d.shelf===id).sort((a,b)=>a.year-b.year);

// ---- sheets
const scrim=$('scrim'),sheet=$('sheet');let lastFocus=null;
const clearHash=()=>{if(location.hash)history.replaceState(null,'',location.pathname+location.search)};
function closeSheet(){sheet.classList.remove('open');scrim.classList.remove('open');if(!$('search').classList.contains('open'))document.body.classList.remove('locked');clearHash();if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true})}
scrim.onclick=closeSheet;
addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(sheet.classList.contains('open'))closeSheet();else if($('search').classList.contains('open'))closeSearch()});
function shell(label){
  if(!sheet.classList.contains('open'))lastFocus=document.activeElement;
  const x=el('button','close'),body=el('div','d-body doc-sheet');x.type='button';x.setAttribute('aria-label','Close');x.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';x.onclick=closeSheet;
  sheet.replaceChildren(el('div','grab'),x,body);sheet.scrollTop=0;sheet.setAttribute('aria-label',label);sheet.classList.add('open');scrim.classList.add('open');document.body.classList.add('locked');setTimeout(()=>x.focus({preventScroll:true}),50);return body;
}
function source(label,href,inside){const a=el('a','btn '+(inside?'btn-play in':'btn-more'),label);a.href=href;if(!inside){a.target='_blank';a.rel='noopener'}return a}
const part=(title,text)=>{const w=el('div','why');w.append(el('b',null,title),document.createTextNode(text));return w};
function openDoc(d,note){
  const body=shell(d.title);history.replaceState(null,'','#'+d.id);
  if(d.status&&d.cover)body.append(newsArt(d));
  if(d.status)body.append(el('span','status',d.status));
  body.append(el('h2',null,d.title),el('div','by',d.official||[d.year,shelfOf(d)[1]].join(' · ')),el('p',null,d.shows),opinionsOn('documents:'+d.id));
  const offline=el('div','sources');offline.append(FLFav.wide(favKey(d),favInfo(d)));
  const snapshot=el('a','btn btn-more','Save card offline');snapshot.href='./offline.html?record='+encodeURIComponent(d.id);offline.append(snapshot);
  for(const r of d.read||[]){const save=el('a','btn btn-more',(d.read.length===1?'Save full text offline':'Save offline: '+r.label));save.href='./offline.html?book='+encodeURIComponent(r.id);offline.append(save);}
  body.insertBefore(offline,body.querySelector('p'));
  if(note)body.append(part('Why it’s on this list',note));
  if(d.by){const w=el('p','wrote');w.append(el('b',null,'Who wrote it: '),d.by+'.');body.append(w)}
  const box=el('div','sources');
  for(const r of d.read||[]) {
    box.append(source(r.label,'./read.html#read/'+r.id+'/1',true));
  }


  for(const l of d.links)box.append(source(l.label,l.url));
  if(box.children.length&&!d.status)body.append(box);
  if(d.status&&box.children.length){const jump=el('button','status','Jump to sources ↓');jump.type='button';jump.onclick=()=>{box.scrollIntoView({block:'start'});box.firstChild.focus({preventScroll:true})};body.append(jump)}
  if(d.missing)body.append(el('p','missing',d.missing));else if(!box.children.length)body.append(el('p','missing',/do not host/.test(d.mind||'')?'No link here on purpose.':'We are still looking for a good source for this one.'));
  if(d.points)body.append(el('h3',null,'What’s in it'),Object.assign(el('ul'),{innerHTML:''}));
  if(d.points)body.lastChild.append(...d.points.map(t=>el('li',null,t)));
  if(d.where)body.append(part('Where it stands',d.where));
  if(d.mind)body.append(part(d.status?'What people disagree about':'Also worth knowing',d.mind));
  if(d.status&&box.children.length)body.append(el('h3',null,'Read the sources'),box);
  if(d.checked)body.append(el('span','dated','Last checked '+longDate(d.checked)+'.'));
  const also=(d.also||[]).map(i=>byId.get(i)).filter(Boolean),near=also.length?also:d.shelf?inShelf(d.shelf).filter(x=>x!==d).slice(0,6):[];
  if(near.length){const g=el('div','grid');g.append(...near.map(x=>card(x)));body.append(el('h3',null,also.length?'Goes with this':'More like this'),g)}
}
function goTo(id){if($('search').classList.contains('open'))closeSearch();if(sheet.classList.contains('open'))closeSheet();const s=$(id);if(!s)return;history.replaceState(null,'','#'+id);shelfOrder.goTo(s)}
function pills(){const w=el('div','pills eras');for(const [id,name] of SHELVES){const c=el('button','chip',name+' ('+inShelf(id).length+')');c.type='button';c.onclick=()=>goTo(id);w.append(c)}return w}
const go={news:()=>goTo('news'),subjects(){const b=shell('Subjects');clearHash();b.append(el('h2','sh-title','Subjects'),pills())}};

// ---- search
function openSearch(){$('search').classList.add('open');document.body.classList.add('locked');$('q').focus();runSearch()}
function closeSearch(){$('search').classList.remove('open');if(!sheet.classList.contains('open'))document.body.classList.remove('locked')}
function runSearch(){
  const raw=$('q').value.trim(),terms=norm(raw).split(' ').filter(Boolean),out=$('results');out.replaceChildren();
  if(!terms.length){out.append(el('h3',null,'Browse by subject'),pills());return}
  const hits=[...news,...docs].map(d=>{let n=0;for(const t of terms){if(d._t.includes(t))n+=4;else if(d._x.includes(t))n+=1;else return null}return{d,n}}).filter(Boolean).sort((a,b)=>b.n-a.n).map(h=>h.d),lib=el('a','s-inside',`Search the whole library for “${raw}” ›`);lib.href='./home.html#search?'+new URLSearchParams({q:raw});
  const h=hits.length?el('h3',null,count(hits.length)):el('div','empty','No matches. Try a name, an agency or a year.');h.setAttribute('role','status');const g=el('div','grid');g.style.marginBottom='22px';g.append(...hits.map(x=>card(x)));out.append(h,g,lib);
}
let wait;$('q').oninput=()=>{clearTimeout(wait);wait=setTimeout(runSearch,120)};$('q').onkeydown=e=>{if(e.key==='Enter')$('q').blur()};$('openSearch').onclick=openSearch;$('closeSearch').onclick=closeSearch;
const top_=$('top'),onScroll=()=>top_.classList.toggle('solid',scrollY>20);addEventListener('scroll',onScroll,{passive:true});onScroll();
function fromHash(){const h=location.hash.slice(1),id=h==='hatred'?'jewish-writings':h;if(!id)return;if(byId.has(id))openDoc(byId.get(id));else if($(id)?.matches('.row'))goTo(id)}
try{
  const res=await fetch('./data/documents.json',{cache:'no-cache'});if(!res.ok)throw Error('documents');({news,documents:docs}=await res.json());
  byId=new Map([...news,...docs].map(d=>[d.id,d]));for(const d of byId.values()){d._t=norm(d.title+' '+(d.official||''));d._x=norm([d.year||d.date,d.by,d.independent?'independent':'',d.shows,d.mind,d.where,d.status,d.id==='farm-bill-2026'?'Chinese farm land AFIDA CFIUS':'',shelfOf(d)?.[1],...(d.points||[])].join(' '))}
  $('rows').replaceChildren();addNews();const start=()=>addRow('start','Start with these',START.map(i=>byId.get(i)).filter(Boolean),'Some of the most asked about.',{big:true,kick:'The collection'});
  mixForgottenRows('documents',SHELVES.map(([id,name,,line])=>()=>addRow(id,name,inShelf(id),line)),r=>addRow('picked-'+norm(r.title).replace(/ /g,'-'),r.title,r.picks.map(([id,note])=>[byId.get(id),note]).filter(([d])=>d),r.tagline,{big:r.big,kick:r.big?'Hand-picked':undefined}),[start]);
  document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go[b.dataset.go]());fromHash();addEventListener('hashchange',fromHash);
}catch(e){console.error(e);$('rows').replaceChildren(el('p','empty','The documents could not load. Check your connection and reload.'))}
