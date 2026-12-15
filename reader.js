import {editionFigures} from './edition-figures.js?v=moths-1';
import {bookEditions} from './book-editions.js?v=law-1';
import {editionGallery} from './edition-gallery.js?v=plain-words-1';
import {bookCover, readerJacket} from './book-covers.js?v=law-1';
import {plates} from './research-plates.js?v=moths-1';

import {cards,coverage} from './research-cards.js?v=moths-1';
import {lineWidth,joinLines} from './book-text.js?v=1';
import {pdfButton} from './book-pdf.js?v=1';
import {bookUrls} from './book-shelves.js?v=shelves-4';
import {lookup,findInBook,findInSection,marked,forms,words} from './search.js?v=legal-reference-1';
const $=x=>document.getElementById(x), input=await fetch('./catalog.json',{cache:'no-cache'}).then(x=>{if(!x.ok)throw Error('Catalog unavailable');return x.json();}).catch(e=>{document.getElementById('summary').textContent='The catalog could not load. Reload to try again.';throw e;});
const catalog=ForgottenCatalog.data(input), {rows,subjects,eras,authors}=catalog;
const cache=new Map();
const maxCachedBooks=8;
function trimBooks(){while(cache.size>maxCachedBooks){const id=cache.keys().next().value;cache.delete(id);}}
function load(r){
 if(cache.has(r.id)){const v=cache.get(r.id);cache.delete(r.id);cache.set(r.id,v);return v;}
 cache.set(r.id,(async()=>{
  const files=r.parts||['pg'+r.id+'.txt.gz'];
  const partsData=[];
  for(const file of files){
   let f;
   for(const url of bookUrls(r.id,file)){try{f=await fetch(url);if(f.ok)break;}catch(e){f=undefined;}}
   if(!f||!f.ok)throw Error('Book not available');
   partsData.push(await f.blob());
  }
  const raw=await new Response(new Blob(partsData).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const s=new TextDecoder().decode(raw), a=s.match(/^\*\*\* START OF (?:(?:THE|THIS) PROJECT GUTENBERG|THE FORGOTTEN LIBRARY SOURCE TEXT).*\*\*\*\s*$/m),b=s.match(/^[ \t]*\*\*\* END OF (?:(?:THE|THIS) PROJECT GUTENBERG|THE FORGOTTEN LIBRARY SOURCE TEXT).*\*\*\*\s*$/m);
  if(!a||!b)throw Error('Missing book markers');
  const parts=s.slice(a.index+a[0].length,b.index).trim().split(/\r?\n\s*\r?\n/).filter(x=>x.trim());
  const chunks=[];for(let i=0;i<parts.length;i+=50)chunks.push(parts.slice(i,i+50).join('\n\n'));
  return {chunks,raw,width:lineWidth(parts)};
 })().catch(e=>{cache.delete(r.id);throw e}));
 return cache.get(r.id);
}
let searchEpoch=0,readEpoch=0, searchInside=false, mode='title', renderKey;
if('scrollRestoration' in history)history.scrollRestoration='manual';
const by=(tag,t)=>Object.assign(document.createElement(tag),{textContent:t});

let subject='', era='', author='', active, part=1;
const pretty={
 medicine:'Medicine & Health','botanical-medicine':'Herbal Remedies',nutrition:'Nutrition & Digestion',christianity:'Christianity & Theology',philosophy:'Philosophy & Wisdom',psychology:'Psychology & Human Nature','personal-development':'Personal Development','government-law':'Government & Law',economics:'Economics & Money',business:'Business & Industry',engineering:'Engineering & Inventions','physics-chemistry':'Science & Chemistry','astronomy-mathematics':'Astronomy & Mathematics',agriculture:'Agriculture & Soil',gardening:'Gardening & Plants',homesteading:'Homesteading & Self-Sufficiency',cooking:'Cooking & Preservation',construction:'Construction & Craftsmanship',strategy:'Warfare & Strategy','world-history':'World History','ancient-civilizations':'Ancient Civilizations',exploration:'Exploration & Geography',mythology:'Mythology & Folklore',literature:'Literature & Arts',reference:'Encyclopedias & Reference'
};
const marks={
 medicine:['#246467','M12 2v20M7 8c0-3 10-3 10 0 0 4-10 2-10 6 0 3 10 2 10 5M4 5h16M5 3l-3 2 3 2m14-4 3 2-3 2'],
 'botanical-medicine':['#437627','M3 21l13-13M5 17C1 8 12 7 20 4c-1 8-2 17-14 14M12 12l1-4m-3 7h5'],
 nutrition:['#9b3028','M12 7c-8-6-13 7-6 13 3 2 5 0 6 0s4 2 6 0c7-6 2-19-6-13m0-1c0-3 1-5 4-5m-4 5C10 4 8 3 7 4'],
 christianity:['#86501a','M10 2h4v6h6v4h-6v10h-4V12H4V8h6z'],
 philosophy:['#33564f','M2 7l10-5 10 5zM4 19h16m-17 3h18M6 8v9m4-9v9m4-9v9m4-9v9'],
 psychology:['#375f79','M14 22v-5h4v-5h3l-2-4c-.3-4-3-6-7-6a8 8 0 0 0-5 14v6m2-13c0-4 6-4 6 0 0 2-2 3-3 3'],
 'personal-development':['#78549a','M5 22V11m0 0c0-4 4-6 8-6 0 4-3 6-8 6m0 0c0-5-1-7-4-8 0 5 1 7 4 8m5 11h12m-9-4 3-4 2 2 4-6'],
 'government-law':['#294f85','M12 3v18m-6 0h12M3 7h18M5 7l-4 6h8L5 7m14 0-4 6h8l-4-6'],
 economics:['#966018','M3 10a5 2 0 1 0 10 0 5 2 0 1 0-10 0m0 0v8c0 3 10 3 10 0v-8M3 14c0 3 10 3 10 0m0-8a5 2 0 1 0 10 0 5 2 0 1 0-10 0m0 0v10c0 3 10 3 10 0V6m-10 4c0 3 10 3 10 0m-10 3c0 3 10 3 10 0'],
 business:['#32617e','M2 22h20V8l-6 4V7l-6 5V8l-5 3V2H2zM6 16h2m3 0h2m3 0h2'],
 engineering:['#315875','M8 9a5 5 0 1 0 8 6l4-6-2-2-3 2-2-2 2-3-2-2-6 4zm0 6-6 6 2 2 6-6'],
 'physics-chemistry':['#514780','M9 3h6m-5 0v7L4 20c0 1 1 2 2 2h12c1 0 2-1 2-2l-6-10V3M7 16h10m-7 3h1m3-5h1'],
 'astronomy-mathematics':['#285d67','m2 12 13-9 4 5-13 9zM14 3l2-2 6 7-3 2M6 17l-2 4-2-1 3-5m7-1 4 8m-7 0 3-8'],
 agriculture:['#557334','M2 19h20m-17 3 3-3m4 3 3-3m4 3 3-3m-10 0V9m0 4C6 13 4 10 4 6c4 0 8 2 8 7Zm0 2c6 0 8-4 8-8-5 0-8 4-8 8'],
 gardening:['#447437','M10 9h9v10H8v-5l-5-3-2 2 6 5m3-9c0-7 9-7 9 0m-2 3c8-2 8 7 2 7M4 22h18'],
 homesteading:['#4a6d38','m2 11 10-8 10 8M5 10v11h14V10m-10 11v-7h6v7M3 13v6m18-6v6'],
 cooking:['#7b4420','M3 11h18l-2 9H5zm0 3H1m20 0h2M4 8q8-5 16 0zm7-4h2'],
 construction:['#886129','M3 22l13-13 4-1 2-3-5-2-5 3 1 4L1 20zM4 4l4 1 11 13-3 3L5 9 2 8Z'],
 strategy:['#7b4931','M3 3l4 1 15 16-2 2L4 7zm19 0-4 1-7 8m-3 4-6 4 2 2 6-5m5 2 4-4m-15 1 4 3'],
 'world-history':['#246688','M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18m0 0c-5 5-5 13 0 18 5-5 5-13 0-18M3 12h18M5 7q7 3 14 0M5 17q7-3 14 0'],
 'ancient-civilizations':['#94702c','M1 21 10 4l9 17zm9-17 1 17m4-11 3-4 5 15h-4'],
 exploration:['#8b6331','M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18m4 5-2 6-6 2 2-6zM12 1v3m0 16v3'],
 mythology:['#826239','M12 22C5 20 2 13 4 4c4 3 5 5 4 8m-4-2c4 0 6 3 6 6m2 6c7-2 10-9 8-18-4 3-5 5-4 8m4-2c-4 0-6 3-6 6'],
 literature:['#884e36','M12 4C8 2 5 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-3-1-6-2-10 0v17m-7-13 4 1m6 0 4-1'],
 reference:['#98712d','m3 6 9-4 9 4-9 4zm0 0v4l9 4 9-4V6M3 12v3l9 4 9-4v-3M3 17v2l9 4 9-4v-2']
};
marks.science=marks['physics-chemistry'];
marks['natural-history']=marks.agriculture;
const svg=(id)=>{
 const [color,path]=marks[id]||marks.literature, ns='http://www.w3.org/2000/svg', s=document.createElementNS(ns,'svg'), p=document.createElementNS(ns,'path');
 s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.style.color=color;
 p.setAttribute('d',path);s.append(p);return s;
};
// Open the results list; a new list state gets its own history entry so Back returns to it.
const shelf=()=>{const h=listHash();if(location.hash!==h)location.hash=h;else render();$('shelf').scrollIntoView();};
const displaySubject=item=>pretty[item?.id]||item?.label||'Browse the shelves';
for(const item of subjects){
 if(item.id==='physics-chemistry')item.count+=rows.filter(r=>r.subjectTags.includes('natural-history')&&!r.subjectTags.includes(item.id)).length;
 const b=by('button','');b.type='button';b.dataset.subject=item.id;
 const emblem=by('span','');emblem.className='emblem';emblem.append(svg(item.id));
 const l=by('span',displaySubject(item));const count=by('small',item.count?item.count+' '+(item.count===1?'book':'books'):'No books yet');
 b.append(emblem,l,count);b.onclick=()=>{subject=item.id;era='';author='';$('query').value='';searchInside=false;render();shelf();};$('subjects').append(b);
}
const reset=()=>{subject=era=author='';$('query').value='';searchInside=false;render();};
const allButton=by('button','Explore All '+subjects.length+' Subjects →');allButton.className='all';allButton.type='button';allButton.dataset.subject='';allButton.onclick=()=>{reset();shelf()};$('subjects').append(allButton);
const eraArt=['ancient','medieval','early-modern','enlightenment','industrial','early-20th'];
for(const item of eras.filter(e=>e.id!=='undated'||e.count)){
 const b=by('button','');b.type='button';b.dataset.era=item.id;
 const art=eraArt.indexOf(item.id);if(art>=0){const image=by('img',''); image.src='./assets/era-'+art+'.webp';image.alt='';image.loading='lazy';image.width=384;image.height=240;b.append(image);}
 b.append(by('span',item.label),by('small',item.min===-Infinity?'Before 500':item.min===null?'Undated':item.max===Infinity?'Newer reports and studies':item.min+'–'+item.max));
 b.onclick=()=>{era=item.id;subject='';author='';$('query').value='';searchInside=false;render();shelf();};$('eras').append(b);
}
$('count').textContent=rows.length.toLocaleString();$('fieldCount').textContent=subjects.filter(s=>s.count).length.toLocaleString();
$('clearFilters').onclick=reset;for(const link of document.querySelectorAll('[data-show-all]'))link.addEventListener('click',reset);
const bookLink=(id,label,detail)=>{
 const row=rows.find(r=>r.id===id);if(!row)return;
 const a=by('a','');a.href='#read/'+id+'/1';a.dataset.book=id;a.append(by('strong',label||row.title),by('small',detail||row.year+' · '+row.author));return a;
};
for(const args of [['49513',"Culpeper’s Complete Herbal",'1653'],['3300','The Wealth of Nations','1776'],['2701','Moby-Dick','1851']]){
 const a=bookLink(...args);if(a){a.classList.add('featured-book');a.prepend(bookCover(rows.find(r=>r.id===args[0])));$('featured').append(a);}
}
const authorLink=(item,detail)=>{
 const a=by('a','');a.href='#shelf';a.dataset.author=item.id;a.append(by('strong',item.label),by('small',detail||item.count+' '+(item.count===1?'book':'books')));
 a.addEventListener('click',()=>{author=item.id;subject='';era='';$('query').value='';searchInside=false;render();shelf();});
 return a;
};
for(const [id,note] of [['charles darwin','Naturalist · On the Origin of Species'],['adam smith','Philosopher and economist · 2 works'],['w m flinders petrie','Archaeologist · 2 works']]){
 const item=authors.find(a=>a.id===id);if(item)$('authors').append(authorLink(item,note.replace('2 works',item.count+' works')));
}
for(const item of authors)$('authorIndex').append(authorLink(item));
for(const args of [['1228','Evolution by natural selection','Darwin makes the case in On the Origin of Species (1859).'],['34192','How glaciers move','Tyndall brings field observations and experiment together in The Glaciers of the Alps (1860).'],['52570','Excavating ancient Egypt','Petrie describes a decade of digs and what they uncovered.']]){
 const a=bookLink(...args);if(a)$('discoveries').append(a);
}
const plateFigure=(card)=>{
 const p=plates[card.book+'/'+card.id]||(card.book==='20772'?plates[card.id]:null);if(!p)return null;
 const figure=by('figure','');figure.className='research-plate';
 const link=by('a','');link.href='./'+p.path;link.setAttribute('aria-label','Open larger image: '+p.caption);
 const image=by('img','');image.width=p.width;image.height=p.height;image.alt=p.alt;image.decoding='async';image.loading='lazy';
 image.onerror=()=>{image.remove();link.append(by('span','Image unavailable'));};
 const loadImage=()=>{if(!image.src)image.src='./'+p.path;};
 if('IntersectionObserver' in window){plateObserver.observe(image);image.addEventListener('platevisible',loadImage,{once:true});}
 else loadImage();
 link.append(image);
 const caption=by('figcaption',(p.fig==null?'':(String(p.fig).includes('–')?'Figs. ':'Fig. ')+p.fig+' · ')+p.caption);
 const source=by('a',(p.credit||'1914 edition')+(p.original?' · Source text':' · Source scan'));source.className='plate-source';source.href=p.source;caption.append(source);
 figure.append(link,caption);return figure;
};
const plateObserver='IntersectionObserver' in window?new IntersectionObserver((entries,observer)=>{
 for(const e of entries)if(e.isIntersecting){observer.unobserve(e.target);e.target.dispatchEvent(new Event('platevisible'));}
},{rootMargin:'120px'}):null;
$('platesOnly').hidden=!Object.keys(plates).length;
const researchLink = (card, label) => {
 const a=by('a',label);
 a.href='#read/'+card.book+'/'+card.section+'/'+card.id;
 return a;
};
const chapterTitles={
 '5350':["First Glimpses of Japan","Grave Lands of China","To Hongkong and Canton","Up the Si-Kiang, West River","Extent of Canalization and Surface Fitting of Fields","Some Customs of the Common People","The Fuel Problem, Building and Textile Materials"],
 '4525':['What Goes to Make Up Permanent Fertility','The Nitrogen Problem and Its Economical Solution','Phosphorus: The Master Key to Permanent Agriculture','Permanent Soil Fertility: Profits and Future Values'],
 '20772':['The Soil','The Soil and the Plant','The Plant','How to Raise a Fruit Tree','Horticulture','The Diseases of Plants','Orchard, Garden, and Field Insects','Farm Crops','Feed Stuffs','Domestic Animals','Farm Dairying','Miscellaneous']
};
const chapterOrder=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];
const groupRank=chapter=>{
 if(chapter==='Preface')return -2;
 if(chapter==='Introduction')return -1;
 if(chapter==='Glossary')return Infinity;
 const numbered=chapter.match(/^§\s+(\d+)$/);if(numbered)return Number(numbered[1]);
 const roman=chapter.match(/^Chapter ([IVXLCDM]+)$/);if(!roman)return 0;
 const digits={I:1,V:5,X:10,L:50,C:100,D:500,M:1000};
 return [...roman[1]].reduce((sum,c,i,a)=>sum+(digits[c]<(digits[a[i+1]]||0)?-digits[c]:digits[c]),0);
};
const noteGroups=notes=>[...new Set(notes.map(c=>c.source.split(' · ')[0]))].sort((a,b)=>groupRank(a)-groupRank(b));
const chapterTitle=(id,chapter)=>chapterTitles[id]?.[chapterOrder.indexOf(chapter.replace('Chapter ',''))];
const researchEntries=[];
const cleanResearch=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
for(const [id, progress] of Object.entries(coverage).sort((a,b)=>b[1].chapters_read-a[1].chapters_read)){
 const book=rows.find(r=>r.id===id);if(!book)continue;
 const notes=cards.filter(c=>c.book===id); const illustrations=notes.filter(c=>plates[c.book+'/'+c.id]||(id==='20772'&&plates[c.id])).length;
 const group=by('details','');group.className='research-book';group.dataset.book=id;
 const heading=by('summary','');heading.append(by('strong',book.title),by('small',notes.length+' cards'+(illustrations?' · '+illustrations+' illustrations':'')));
 const list=by('div','');list.className='research-chapters';
 const entry={group,chapters:[]};researchEntries.push(entry);
 for(const chapter of noteGroups(notes)){
  const subset=notes.filter(c=>c.source.split(' · ')[0]===chapter);
  const chapterPanel=by('details','');chapterPanel.className='research-chapter';chapterPanel.open=chapter==='Chapter I';
  chapterPanel.append(by('summary',chapter+(chapterTitle(id,chapter)?': '+chapterTitle(id,chapter):'')+' · '+subset.length+' cards'));
  const chapterGrid=by('div','');chapterGrid.className='research-notes';
  const chapterEntry={chapterPanel,items:[]};entry.chapters.push(chapterEntry);
  for(const card of subset){
  const item=by('article','');item.append(by('small',card.source),by('h3',card.title),by('p',card.summary));
  const plate=plateFigure(card);if(plate){item.dataset.illustrated='true';item.append(plate);}
  item.append(researchLink(card,'Read the original passage →'));chapterGrid.append(item);
  chapterEntry.items.push({element:item,illustrated:!!plate,text:cleanResearch([book.title,book.author,card.title,card.summary,card.source].join(' '))});
  }
  chapterPanel.append(chapterGrid);list.append(chapterPanel);
 }
 group.append(heading,list);$('researchBooks').append(group);
}
let unfilteredDisclosure;
function applyResearchFilters(){
 const terms=cleanResearch($('researchQuery').value.trim()).split(/\s+/).filter(Boolean);
 const only=$('platesOnly').getAttribute('aria-pressed')==='true';
 const filtered=only||terms.length>0;
 $('clearResearch').hidden=!filtered;
 if(filtered&&!unfilteredDisclosure)unfilteredDisclosure=researchEntries.flatMap(({group,chapters})=>[group,...chapters.map(c=>c.chapterPanel)]).map(el=>[el,el.open]);
 let count=0, books=0;
 for(const {group,chapters} of researchEntries){
  let found=0;
  for(const {chapterPanel,items} of chapters){
   let chapterCount=0;
   for(const item of items){
    const match=(!only||item.illustrated)&&terms.every(term=>item.text.includes(term));
    item.element.hidden=!match;
    if(match)chapterCount++;
   }
   chapterPanel.hidden=!chapterCount;
   if(filtered)chapterPanel.open=chapterCount>0;
   found+=chapterCount;
  }
  group.hidden=!found;
  if(filtered)group.open=found>0;
  if(found)books++;
  count+=found;
 }
 if(!filtered&&unfilteredDisclosure){
  for(const [el,open] of unfilteredDisclosure)el.open=open;
  unfilteredDisclosure=null;
 }
 $('researchCount').textContent=count?count+' '+(count===1?'card':'cards')+' across '+books+' '+(books===1?'book':'books'):'No matching cards. Try a different term or turn off illustrated-only.';
}
function setPlateFilter(on){
 $('platesOnly').setAttribute('aria-pressed',String(on));applyResearchFilters();
}
$('platesOnly').onclick=()=>setPlateFilter($('platesOnly').getAttribute('aria-pressed')!=='true');
$('clearResearch').onclick=()=>{$('researchQuery').value='';setPlateFilter(false);$('researchQuery').focus();};
$('researchQuery').addEventListener('input',applyResearchFilters);
applyResearchFilters();
for(const [id,record] of Object.entries(editionFigures)){
 const book=rows.find(r=>r.id===id);
 if(!book||!record.figures?.length)continue;
 const link=by('a','');
 link.href='#read/'+id+'/1//illustrations';
 link.append(by('strong',book.title),by('small',record.figures.length+' original '+(record.figures.length===1?'image':'images')+' · '+(record.complete?'Complete digital edition set':'Selected images')));
 $('galleryIndexLinks').append(link);
}
$('editionGalleryIndex').hidden=!$('galleryIndexLinks').children.length;
let visibleResults=[], shelfPage=0, resultKind='title', textInfo=null, pageEpoch=0, restoreTarget=null;
const shelfSize=30, textPageSize=8;
const wordCounts=new Map(input.map(r=>[String(r.id),r.words]));
const quote=s=>'“'+s+'”';
// The results list lives in the address (#shelf?q=…&in=text&page=2) so Back,
// reloads and iOS tab restores come back to the same query, filters and page.
function listHash(){
 const p=new URLSearchParams(), q=$('query').value.trim();
 if(q)p.set('q',q);
 if(mode==='text')p.set('in',searchInside&&q?'text':'text-draft');
 for(const [k,v] of [['subject',subject],['era',era],['author',author]])if(v)p.set(k,v);
 if(shelfPage)p.set('page',shelfPage+1);
 const s=p.toString();return '#shelf'+(s?'?'+s:'');
}
function saveListHash(){
 if(!location.hash.startsWith('#shelf'))return;
 const h=listHash();if(location.hash!==h)history.replaceState(history.state,'',h);
}
const saveReturn=book=>{try{sessionStorage.setItem('fl-return',JSON.stringify({list:listHash(),book,query:searchInside?$('query').value.trim():''}));}catch{}};
const readReturn=()=>{try{return JSON.parse(sessionStorage.getItem('fl-return')||'null');}catch{return null;}};
function restoreResult(){
 const target=restoreTarget;restoreTarget=null;
 if(!target)return false;
 const el=$('cards').querySelector('[data-book="'+CSS.escape(target)+'"]');
 if(!el)return false;
 el.scrollIntoView({block:'center'});
 (el.matches('a,button')?el:el.querySelector('a,button'))?.focus({preventScroll:true});
 return true;
}
$('cards').addEventListener('click',e=>{const card=e.target.closest('[data-book]');if(card&&e.target.closest('a,button'))saveReturn(card.dataset.book);});
function pager(total,size){
 const pageCount=Math.max(1,Math.ceil(total/size));
 shelfPage=Math.min(shelfPage,pageCount-1);
 $('shelfPager').hidden=pageCount<2;
 $('shelfPageLabel').textContent='Page '+(shelfPage+1)+' of '+pageCount;
 $('shelfPrev').disabled=shelfPage===0;
 $('shelfNext').disabled=shelfPage>=pageCount-1;
}
function drawShelf(){
 pager(visibleResults.length,shelfSize);
 $('cards').replaceChildren(...visibleResults.slice(shelfPage*shelfSize,(shelfPage+1)*shelfSize).map(r=>{
  const b=by('button','');b.className='card card-book';b.dataset.book=r.id;
  const info=by('span','');info.className='card-book-info';
  info.append(by('small',r.subject+' · '+(r.id==='10998'?'by '+r.year:r.year)),by('strong',r.title),by('span',r.author));
  b.append(bookCover(r),info);
  b.onclick=()=>{saveReturn(r.id);location.hash='read/'+r.id+'/1';};return b;
 }));
}
const passageHash=(id,section,query,match)=>'#read/'+id+'/'+section+'?'+new URLSearchParams({find:query,m:match});
function textCard(r,hit){
 const card=by('article','');card.className='card text-hit';card.dataset.book=r.id;
 const head=by('a','');head.className='hit-book';head.href='#read/'+r.id+'/1';
 const info=by('span','');info.className='card-book-info';
 info.append(by('small',r.subject+' · '+(r.id==='10998'?'by '+r.year:r.year)),by('strong',r.title),by('span',r.author));
 head.append(bookCover(r),info);
 const list=by('ol','');list.className='hit-list';
 const wait=by('li','Finding the passage…');wait.className='hit-wait';list.append(wait);
 const extras=by('p','');extras.className='hit-extras';
 const figures=editionFigures[r.id]?.figures?.length, notes=cards.filter(c=>c.book===r.id).length;
 if(figures){const a=by('a',figures+' original '+(figures===1?'illustration':'illustrations'));a.href='#read/'+r.id+'/1//illustrations';extras.append(a);}
 if(notes){const a=by('a',notes+' research '+(notes===1?'card':'cards'));a.href='#read/'+r.id+'/1';extras.append(a);}
 card.append(head,by('p',textInfo.terms.length>1?'Every word appears in this book':hit.mentions.toLocaleString()+' '+(hit.mentions===1?'mention':'mentions')),list);
 card.children[1].className='hit-count';
 if(extras.childNodes.length)card.append(extras);
 return card;
}
function fillCard(card,r,found,query){
 const list=card.querySelector('.hit-list');list.replaceChildren();
 if(!found.hits.length){
  const li=by('li','These words are in the book but not close together. ');const a=by('a','Open the book →');a.href='#read/'+r.id+'/1';li.append(a);list.append(li);return;
 }
 for(const h of found.hits){
  const li=by('li',''), a=by('a','');a.href=passageHash(r.id,h.section,query,h.match);
  const where=by('small','Reader page '+h.section+' · '+(h.kind==='phrase'?(textInfo.terms.length>1?'exact phrase':'match'):'words nearby'));
  const text=by('span','');text.className='hit-text';
  text.append(h.before?'…':'',marked(h.text,h.marks,{collapse:true}),h.after?'…':'');
  const open=by('span','Open passage →');open.className='hit-open';
  a.append(where,text,open);li.append(a);list.append(li);
 }
 if(found.total>found.hits.length)list.append(by('li',(found.total-found.hits.length).toLocaleString()+' more '+(found.total-found.hits.length===1?'place':'places')+' in this book'));
}
async function drawText(){
 const epoch=searchEpoch, token=++pageEpoch, query=$('query').value.trim();
 pager(visibleResults.length,textPageSize);
 const slice=visibleResults.slice(shelfPage*textPageSize,(shelfPage+1)*textPageSize);
 const pairs=slice.map(hit=>{const r=rows.find(x=>x.id===hit.id);return [r,textCard(r,hit)];});
 $('cards').replaceChildren(...pairs.map(p=>p[1]));
 textSummary();
 // Open only the books on this page, two at a time, and stop if the search changes.
 let next=0;
 const worker=async()=>{
  while(next<pairs.length&&token===pageEpoch&&epoch===searchEpoch){
   const [r,card]=pairs[next++];
   try{const {chunks}=await load(r);trimBooks();if(token!==pageEpoch)return;fillCard(card,r,findInBook(chunks,query),query);}
   catch{const li=card.querySelector('.hit-wait');if(li)li.textContent='This book could not be opened. Try again later.';}
  }
 };
 await Promise.all([worker(),worker()]);
}
function textSummary(){
 const n=visibleResults.length, q=$('query').value.trim(), from=shelfPage*textPageSize;
 const s=$('summary');s.replaceChildren();
 if(!n)s.append(textInfo.terms.length?'No books on this shelf contain '+(textInfo.terms.length>1?'all of the words ':'')+quote(q)+'. ':'Enter at least one word of two or more letters. ');
 else s.append(quote(q)+' is in '+n.toLocaleString()+' '+(n===1?'book':'books')+'. Showing '+(from+1)+'–'+Math.min(n,from+textPageSize)+', strongest match first. ');
 if(textInfo.unindexed)s.append(textInfo.unindexed+' newer '+(textInfo.unindexed===1?'book is':'books are')+' not in the search index yet. ');
 if(textInfo.titleMatches){
  const b=by('button',textInfo.titleMatches+' '+(textInfo.titleMatches===1?'title or author':'titles or authors')+' also match →');b.type='button';b.className='link-button';
  b.onclick=()=>setMode('title');s.append(b);
 }
}
function drawRelated(terms){
 const box=$('relatedCards');box.replaceChildren();
 if(!terms?.length){box.hidden=true;return;}
 const matches=cards.filter(c=>{const book=rows.find(r=>r.id===c.book);const text=cleanResearch([c.title,c.summary,c.source,book?.title||''].join(' '));return terms.every(t=>forms(t).some(f=>text.includes(f)));}).slice(0,8);
 if(!matches.length){box.hidden=true;return;}
 box.append(by('h3','Research cards about '+quote($('query').value.trim())));
 const strip=by('div','');strip.className='related-strip';
 for(const c of matches)strip.append(relatedCard(c));
 box.append(strip);box.hidden=false;
}
function relatedCard(c){
 const book=rows.find(r=>r.id===c.book), a=by('a','');a.className='related-card';a.href='#read/'+c.book+'/'+c.section+'/'+c.id;
 const p=plates[c.book+'/'+c.id]||(c.book==='20772'?plates[c.id]:null);
 if(p){const img=by('img','');img.src='./'+p.path;img.alt='';img.loading='lazy';img.decoding='async';img.width=p.width;img.height=p.height;img.onerror=()=>img.remove();a.append(img);a.classList.add('has-plate');}
 a.append(by('strong',c.title),by('small',(book?.title||'')+' · '+c.source));
 return a;
}
function draw(){resultKind==='text'?drawText():drawShelf();}
for(const [id,offset] of [['shelfPrev',-1],['shelfNext',1]])$(id).onclick=()=>{shelfPage+=offset;draw();saveListHash();$('shelf').scrollIntoView();};
const shelfFacets=[
 ['shelfSubject',subjects,displaySubject,()=>subject,v=>subject=v],
 ['shelfEra',eras,x=>x.label,()=>era,v=>era=v],
 ['shelfAuthor',authors,x=>x.label,()=>author,v=>author=v]
];
for(const [id,options,label,get,set] of shelfFacets){
 const field=$(id);
 for(const x of options.filter(o=>o.count))field.add(new Option(label(x),x.id));
 field.onchange=()=>{set(field.value);render().then(saveListHash);};
}
const modeText={
 title:['Search titles and authors','Try Darwin or The Lost World','Search titles','Matches update as you type. Book text is not searched.'],
 text:['Search the words inside books','Try a phrase, like color contrast','Search inside books','Type, then press Search. Only the books on your results page are opened.']
};
function refreshShelfControls(raw){
 $('shelfQuery').value=raw;
 for(const r of document.querySelectorAll('input[name="searchMode"]'))r.checked=r.value===mode;
 const [label,placeholder,button,hint]=modeText[mode];
 $('shelfQueryLabel').textContent=label;$('shelfQuery').placeholder=placeholder;$('searchInside').textContent=button;$('modeHint').textContent=hint;
 $('searchInside').disabled=!raw.trim();
 $('shelfLookup').dataset.mode=mode;
 const badges=$('shelfActive');badges.replaceChildren();
 for(const [id,options,label,get,set] of shelfFacets){
  const value=get();$(id).value=value;
  const option=options.find(x=>x.id===value);if(!option)continue;
  const b=by('button',label(option)+' ×');b.type='button';
  b.setAttribute('aria-label','Remove filter: '+label(option));
  b.onclick=()=>{set('');render().then(saveListHash);$(id).focus();};
  badges.append(b);
 }
 badges.hidden=!badges.childNodes.length;
}
function setMode(next){
 if(mode===next)return;
 mode=next;
 // Switching to "inside books" never starts a download by itself.
 searchInside=false;render().then(saveListHash);
}
for(const r of document.querySelectorAll('input[name="searchMode"]'))r.onchange=()=>{if(r.checked){setMode(r.value);$('shelfQuery').focus();}};
$('shelfQuery').oninput=()=>{
 $('query').value=$('shelfQuery').value;searchInside=false;render().then(saveListHash);
};
$('shelfLookup').onsubmit=e=>{
 e.preventDefault();$('query').value=$('shelfQuery').value;
 if(!$('query').value.trim())return;
 $('shelfQuery').blur();
 if(mode==='text'){searchInside=true;renderKey=undefined;}
 shelf();
};
async function render({page=0}={}){
 const raw=$('query').value.trim(), q=raw.toLowerCase(), filters={subject,era,author};
 const key=JSON.stringify([q,subject,era,author,searchInside,mode]);
 refreshShelfControls($('query').value);
 if(key===renderKey){if(page!==shelfPage){shelfPage=page;draw();}return;}
 renderKey=key;shelfPage=page;
 const epoch=++searchEpoch;++pageEpoch;
 const eligible=rows.filter(r=>catalog.matches(r,subject==='physics-chemistry'?{era,author}:filters)&&(subject!=='physics-chemistry'||r.subjectTags.some(t=>t===subject||t==='natural-history')));
 for(const b of $('subjects').children)b.setAttribute('aria-pressed',String(b.dataset.subject===subject));
 for(const b of $('eras').children)b.setAttribute('aria-pressed',String(b.dataset.era===era));
 $('clearFilters').hidden=!(subject||era||author||q);
 $('shelfTitle').textContent=subject?displaySubject(subjects.find(s=>s.id===subject)):author?authors.find(a=>a.id===author).label:era?eras.find(e=>e.id===era).label:'Browse the shelves';
 const normalizeMetadata=value=>value.toLowerCase().replace(/['’]/g,'');
 const needle=normalizeMetadata(q);
 const metadata=r=>[r.title+' '+r.author,...(r.aliases||[])].some(field=>normalizeMetadata(field).includes(needle));
 if(!(searchInside&&q&&mode==='text')){
  resultKind='title';drawRelated(null);
  if(mode==='text'&&q){
   visibleResults=[];drawShelf();
   $('summary').textContent='Press Search inside books to look for '+quote(raw)+' in '+eligible.length.toLocaleString()+' books. Nothing is downloaded until you do.';
   return;
  }
  visibleResults=eligible.filter(metadata);drawShelf();
  const n=visibleResults.length;
  $('summary').textContent=n.toLocaleString()+' '+(n===1?'book':'books')+(q?' with '+quote(raw)+' in the title or author':'')+'.'+(q&&!n?' The book text was not searched. Choose Inside books to search it.':'');
  return;
 }
 resultKind='text';visibleResults=[];$('cards').replaceChildren();$('shelfPager').hidden=true;
 $('summary').textContent='Looking up '+quote(raw)+'…';
 let found;
 try{found=await lookup(raw,new Set(eligible.map(r=>r.id)),wordCounts);}
 catch{if(epoch===searchEpoch){renderKey=undefined;$('summary').textContent='The search index could not load. Check your connection and press Search again.';}return;}
 if(epoch!==searchEpoch)return;
 visibleResults=found.books;
 textInfo={terms:found.terms,unindexed:eligible.filter(r=>!found.indexed.has(r.id)).length,titleMatches:eligible.filter(metadata).length};
 drawRelated(found.terms);
 drawText();
}
$('lookup').onsubmit=e=>{e.preventDefault();if(!$('query').value.trim())return;mode='text';searchInside=true;renderKey=undefined;shelf();};
$('query').oninput=()=>{searchInside=false;render();};
$('researchSearchBooks').onclick=()=>{
 const term=$('researchQuery').value.trim();
 if(!term){shelf();$('shelfQuery').focus();return;}
 subject=era=author='';$('query').value=term;mode='text';searchInside=true;renderKey=undefined;shelf();
};

const pageNavs=[['prev','part','next'],['prevBottom','partBottom','nextBottom']].map(ids=>ids.map($));
let continueReadingAt;
function syncPageNav(total){
 for(const [prev,picker,next] of pageNavs){
  if(picker.options.length!==total){
   const options=document.createDocumentFragment();
   for(let i=1;i<=total;i++)options.append(new Option('Page '+i+' of '+total,i));
   picker.replaceChildren(options);
  }
  picker.value=part;
  picker.disabled=total===1;
  prev.disabled=part===1;
  next.disabled=part===total;
 }
}
function applyListParams(params){
 const q=params.get('q')||'', within=params.get('in');
 $('query').value=q;
 mode=within==='text'||within==='text-draft'?'text':'title';
 searchInside=within==='text'&&!!q.trim();
 subject=subjects.some(x=>x.id===params.get('subject'))?params.get('subject'):'';
 era=eras.some(x=>x.id===params.get('era'))?params.get('era'):'';
 author=authors.some(x=>x.id===params.get('author'))?params.get('author'):'';
 return Math.max(0,(parseInt(params.get('page'),10)||1)-1);
}
function setReaderReturn(id){
 const back=readReturn(), link=$('readerBack');
 const fromList=back&&back.book===id&&back.list?.startsWith('#shelf');
 link.href=fromList?back.list:'./home.html';
 link.textContent=fromList?(back.query?'← Back to results for '+quote(back.query):'← Back to results'):'← Back to the library';
 return fromList?back:null;
}
function documentFacsimile(item){
 const box=by('details','');box.className='reader-back-cover';
 box.append(by('summary',item.label));
 const image=by('img','');image.src='./'+item.path;image.width=item.width;image.height=item.height;
 image.loading='lazy'; image.alt='Handwritten treaty signature page with four signatures and seals.';
 const link=by('a','View the full signed document at the National Archives');link.href=item.source;
 box.append(image,by('p',item.credit),link);return box;
}
async function route(){
 const continueReading=continueReadingAt===location.hash;
 continueReadingAt=undefined;
 const epoch=++readEpoch;
 const hash=location.hash.slice(1), cut=hash.indexOf('?');
 // Books open on the new reading page (read.html). Everything below for showing a book is kept only until this page is retired.
 if(hash.startsWith('read/')){try{sessionStorage.removeItem('fl-from');}catch{}location.replace('./read.html'+location.hash);return;}
 const params=new URLSearchParams(cut<0?'':hash.slice(cut+1));
 const [action,id,num,note,panel]=(cut<0?hash:hash.slice(0,cut)).split('/');
 active=action==='read'?rows.find(r=>r.id===id):null;
 $('home').hidden=!!active;$('reader').hidden=!active;$('readingPages').hidden=true;$('findBar').hidden=true;$('readerRelated').hidden=true;
 for(const controls of pageNavs)for(const control of controls)control.disabled=true;
 if(!active){
  let page=0;
  if(action==='shelf'&&cut>=0)page=applyListParams(params);
  const back=readReturn();
  restoreTarget=action==='shelf'&&back&&back.list==='#'+hash?back.book:null;
  if(action==='illustrations'){render();setPlateFilter(true);$('research').scrollIntoView();return;}
  const restoring=!!restoreTarget;
  if(action&&!restoring)document.getElementById(action)?.scrollIntoView();
  await render({page});
  if(epoch!==readEpoch)return;
  if(restoring){if(!restoreResult()&&action)document.getElementById(action)?.scrollIntoView();}
  // A submitted full-text search lands on the results, not on the search form above them.
  else if(action==='shelf'&&searchInside&&resultKind==='text')$('summary').scrollIntoView();
  return;
 }
 const chosen=active;
 const back=setReaderReturn(chosen.id);
 const findQuery=!note&&params.get('find')?.trim();
 if($('readerGallery').dataset.book!==chosen.id){const g=editionGallery(chosen);$('readerGallery').replaceChildren(...(g?[g]:[])); if(chosen.facsimile)$('readerGallery').append(documentFacsimile(chosen.facsimile));$('readerGallery').dataset.book=chosen.id;}
 if($('readerCover').dataset.book!==chosen.id){$('readerCover').replaceChildren(readerJacket(chosen));$('readerCover').dataset.book=chosen.id;}
 $('readerResearch').hidden=true;$('title').textContent=chosen.title;$('body').textContent='Opening book…';if($('download').href.startsWith('blob:'))URL.revokeObjectURL($('download').href);$('download').removeAttribute('href');
 let bookData;
 try{bookData=await load(chosen);trimBooks();}catch(e){if(epoch===readEpoch)$('body').textContent=e.message+'. Reopen to retry.';return;}
 if(epoch!==readEpoch)return;
 part=Math.max(1,Math.min(active.sections,Math.floor(Number(num))||1));const r=active;
 $('title').textContent=r.title;$('eyebrow').textContent=r.subject+' · '+(r.id==='10998'?'by '+r.year:r.year);
 $('edition').textContent=[r.author,bookEditions[r.id]].filter(Boolean).join(' · ');
 const section=bookData.chunks[part-1]||'Text not available.', shown=joinLines(section,bookData.width);
 const notes=cards.filter(c=>c.book===r.id), guide=$('readerResearch');
 guide.hidden=!notes.length;guide.open=false;
 if(notes.length){
  guide.querySelector('summary').textContent='Research notes for this book ('+notes.length+')';
  const links=guide.querySelector('.entries');links.replaceChildren();
  for(const chapter of noteGroups(notes)){
   const group=by('details','');group.className='reader-note-group';
   group.open=notes.some(c=>c.source.split(' · ')[0]===chapter&&c.section===part);
   group.append(by('summary',chapter+(chapterTitle(r.id,chapter)?': '+chapterTitle(r.id,chapter):'')));
   group.append(...notes.filter(c=>c.source.split(' · ')[0]===chapter).map(c=>researchLink(c,c.title)));links.append(group);
  }
 }
 const selected=notes.find(c=>c.id===note&&c.section===part);
 let sourceParagraph, passageStart;
 if(selected){
  const parts=section.split(/\r?\n\s*\r?\n/), passage=parts[selected.paragraph];
  if(passage?.replace(/\s+/g,' ').includes(selected.anchor)){
   const isHeading=passage.split(/\r?\n/).length===1&&passage.trim()===selected.anchor;
   const end=selected.paragraph+(isHeading&&parts[selected.paragraph+1]?2:1);
   const joined=list=>joinLines(list.join('\n\n'),bookData.width).text;
   sourceParagraph=by('span',joined(parts.slice(selected.paragraph,end)));sourceParagraph.className='source-passage';sourceParagraph.tabIndex=-1;
   const before=joined(parts.slice(0,selected.paragraph)), after=joined(parts.slice(end));
   const art=plateFigure(selected);
   if(art){
    art.classList.add('passage-plate');art.style.whiteSpace='normal';
    const entry=by('div','');entry.className='illustrated-passage';entry.append(art,sourceParagraph);
    passageStart=entry;
   }
   $('body').replaceChildren(before?before+'\n\n':'',passageStart||sourceParagraph,after?'\n\n'+after:'');
  }else $('body').textContent=shown.text;
 }else if(findQuery){
  const found=findInSection(section,findQuery);
  $('body').replaceChildren(marked(shown.text,found.ranges.map(([a,b])=>[shown.at(a),shown.at(b)]),{className:'hit'}));
  showFind(findQuery,found,Math.max(0,Math.min(found.ranges.length-1,parseInt(params.get('m'),10)||0)),back);
  showRelated(r,part,findQuery);
 }else $('body').textContent=shown.text;
 const blob=new Blob([bookData.raw],{type:'text/plain;charset=utf-8'});
 if($('download').href.startsWith('blob:'))URL.revokeObjectURL($('download').href);
 $('download').href=URL.createObjectURL(blob);$('download').download=/^\d+$/.test(r.id)?'pg'+r.id+'.txt':r.id+'.txt';$('source').href=r.edition_source||r.source;
 if($('readerPdf').dataset.book!==r.id){
  $('readerPdf').firstElementChild?.release();$('readerPdf').dataset.book=r.id;
  $('readerPdf').replaceChildren(pdfButton(r,{className:$('download').className,edition:bookEditions[r.id]||'',coverSrc:$('readerCover').querySelector('img')?.src||'',text:async()=>new TextDecoder().decode((await load(r)).raw)}));
 }
 syncPageNav(r.sections);$('readingPages').hidden=false;
 if(findQuery&&currentHit()){scrollToHit();}else if(sourceParagraph){sourceParagraph.focus({preventScroll:true});(passageStart||sourceParagraph).scrollIntoView({block:'start'});}else if(panel==='illustrations'&&$('readerGallery').firstElementChild){const gallery=$('readerGallery').firstElementChild;gallery.open=true;gallery.scrollIntoView({block:'start'});}else if(continueReading){$('body').focus({preventScroll:true});$('body').scrollIntoView({block:'start'});}else window.scrollTo(0,0);
}
// In-page find: highlight every match on this reader page and step between them.
let hitIndex=0;
const hits=()=>[...$('body').querySelectorAll('mark.hit')];
const currentHit=()=>hits()[hitIndex];
function scrollToHit(){
 const all=hits();for(const m of all)m.classList.toggle('current',m===all[hitIndex]);
 const m=all[hitIndex];if(!m)return;
 m.scrollIntoView({block:'center'});
 $('findLabel').textContent=all.length?(hitIndex+1)+' of '+all.length+' on this page':'';
}
function showFind(query,found,start,back){
 hitIndex=start;
 const bar=$('findBar');bar.hidden=false;
 $('findTerm').textContent=quote(query);
 $('findBack').href=back?.list||'#shelf?'+new URLSearchParams({q:query,in:'text'});
 $('findBack').textContent=back?'← Results':'← Search';
 const many=found.ranges.length>1;$('findPrev').hidden=$('findNext').hidden=!many;
 $('findLabel').textContent=found.ranges.length?'':'Not found on this page';
}
for(const [id,step] of [['findPrev',-1],['findNext',1]])$(id).onclick=()=>{const n=hits().length;if(!n)return;hitIndex=(hitIndex+step+n)%n;scrollToHit();};
function showRelated(r,section,query){
 const box=$('readerRelated'), list=box.querySelector('.related-strip');list.replaceChildren();
 const terms=[...new Set(words(query))];
 const notes=cards.filter(c=>c.book===r.id);
 const here=notes.filter(c=>c.section===section);
 const topical=notes.filter(c=>!here.includes(c)&&terms.every(t=>forms(t).some(f=>cleanResearch(c.title+' '+c.summary).includes(f))));
 for(const c of [...here,...topical].slice(0,8))list.append(relatedCard(c));
 const figures=editionFigures[r.id]?.figures?.length;
 if(figures){const a=by('a','');a.className='related-card gallery-link';a.href='#read/'+r.id+'/'+section+'//illustrations';a.append(by('strong','Original illustrations'),by('small',figures+' '+(figures===1?'image':'images')+' from this book'));list.append(a);}
 box.hidden=!list.children.length;
}
function go(i,fromBottom){
 if(!active||i<1||i>active.sections)return;
 const hash='#read/'+active.id+'/'+i;
 if(hash===location.hash)return;
 if(fromBottom)continueReadingAt=hash;
 location.hash=hash;
}
for(const [prev,picker,next] of pageNavs){
 const fromBottom=picker.id==='partBottom';
 prev.onclick=()=>go(part-1,fromBottom);
 next.onclick=()=>go(part+1,fromBottom);
 picker.onchange=()=>go(Number(picker.value),fromBottom);
}
addEventListener('hashchange',route);route();
