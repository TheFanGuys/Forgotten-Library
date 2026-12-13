import {editionFigures} from './edition-figures.js?v=house-glaciers-1';
import {editionGallery} from './edition-gallery.js?v=house-glaciers-1';
import {bookCover, readerJacket} from './book-covers.js?v=house-glaciers-1';
import {plates} from './research-plates.js?v=house-glaciers-1';

import {cards,coverage} from './research-cards.js?v=house-glaciers-1';
const $=x=>document.getElementById(x), input=await fetch('./catalog.json').then(x=>{if(!x.ok)throw Error('Catalog unavailable');return x.json();}).catch(e=>{document.getElementById('summary').textContent='The catalog could not load. Reload to try again.';throw e;});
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
   const f=await fetch('./books/'+file);
   if(!f.ok)throw Error('Book not available');
   partsData.push(await f.blob());
  }
  const raw=await new Response(new Blob(partsData).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const s=new TextDecoder().decode(raw), a=s.match(/^\*\*\* START OF (?:THE|THIS) PROJECT GUTENBERG.*\*\*\*\s*$/m),b=s.match(/^[ \t]*\*\*\* END OF (?:THE|THIS) PROJECT GUTENBERG.*\*\*\*\s*$/m);
  if(!a||!b)throw Error('Missing book markers');
  const parts=s.slice(a.index+a[0].length,b.index).trim().split(/\r?\n\s*\r?\n/).filter(x=>x.trim());
  const chunks=[];for(let i=0;i<parts.length;i+=50)chunks.push(parts.slice(i,i+50).join('\n\n'));
  return {chunks,raw};
 })().catch(e=>{cache.delete(r.id);throw e}));
 return cache.get(r.id);
}
let searchEpoch=0,readEpoch=0, searchInside=false, renderKey;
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
const shelf=()=>{if(location.hash!=='#shelf')location.hash='shelf';$('shelf').scrollIntoView();};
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
 b.append(by('span',item.label),by('small',item.min===-Infinity?'Before 500':item.min===null?'Undated':item.min+'–'+item.max));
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
 const heading=by('summary','');heading.append(by('strong',book.title),by('small',notes.length+' cards · '+(progress.scope||progress.chapters_read+' of '+progress.chapters_total+(id==='34192'?' sections read':' chapters read'))+(illustrations?' · '+illustrations+' illustrations':'')));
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
let visibleResults=[], shelfPage=0;
const shelfSize=30;
function drawShelf(){
 const pageCount=Math.max(1,Math.ceil(visibleResults.length/shelfSize));
 shelfPage=Math.min(shelfPage,pageCount-1);
 $('cards').replaceChildren(...visibleResults.slice(shelfPage*shelfSize,(shelfPage+1)*shelfSize).map(([r,p,excerpt])=>{
  const b=by('button','');b.className='card card-book';b.dataset.book=r.id;
  const info=by('span','');info.className='card-book-info';
  info.append(by('small',r.subject+' · '+(r.id==='10998'?'by '+r.year:r.year)),by('strong',r.title),by('span',r.author));
  if(excerpt){const x=by('span',excerpt);x.className='match';info.append(x);}
  b.append(bookCover(r),info);
  b.onclick=()=>{location.hash='read/'+r.id+'/'+(p||1);};return b;
 }));
 $('shelfPager').hidden=pageCount<2;
 $('shelfPageLabel').textContent='Page '+(shelfPage+1)+' of '+pageCount;
 $('shelfPrev').disabled=shelfPage===0;
 $('shelfNext').disabled=shelfPage>=pageCount-1;
}
for(const [id,offset] of [['shelfPrev',-1],['shelfNext',1]])$(id).onclick=()=>{shelfPage+=offset;drawShelf();$('shelf').scrollIntoView();};
const shelfFacets=[
 ['shelfSubject',subjects,displaySubject,()=>subject,v=>subject=v],
 ['shelfEra',eras,x=>x.label,()=>era,v=>era=v],
 ['shelfAuthor',authors,x=>x.label,()=>author,v=>author=v]
];
for(const [id,options,label,get,set] of shelfFacets){
 const field=$(id);
 for(const x of options.filter(o=>o.count))field.add(new Option(label(x),x.id));
 field.onchange=()=>{set(field.value);searchInside=false;render();};
}
function refreshShelfControls(raw){
 $('shelfQuery').value=raw;
 $('searchInside').disabled=!raw;
 const badges=$('shelfActive');badges.replaceChildren();
 for(const [id,options,label,get,set] of shelfFacets){
  const value=get();$(id).value=value;
  const option=options.find(x=>x.id===value);if(!option)continue;
  const b=by('button',label(option)+' ×');b.type='button';
  b.setAttribute('aria-label','Remove filter: '+label(option));
  b.onclick=()=>{set('');searchInside=false;render();$(id).focus();};
  badges.append(b);
 }
 if(searchInside&&raw)badges.append(by('span','Searching inside books'));
 badges.hidden=!badges.childNodes.length;
}
document.getElementById('shelfQuery').oninput=()=>{
 $('query').value=$('shelfQuery').value;searchInside=false;render();
};
$('shelfLookup').onsubmit=e=>{
 e.preventDefault();$('query').value=$('shelfQuery').value;
 searchInside=Boolean($('query').value.trim());render();
};
async function render(){
 const raw=$('query').value.trim(), q=raw.toLowerCase(), filters={subject,era,author};
 const key=JSON.stringify([q,subject,era,author,searchInside]);
 refreshShelfControls($('query').value);
 if(key===renderKey)return;
 renderKey=key;
 const epoch=++searchEpoch;let failed=0;
 const eligible=rows.filter(r=>catalog.matches(r,subject==='physics-chemistry'?{era,author}:filters)&&(subject!=='physics-chemistry'||r.subjectTags.some(t=>t===subject||t==='natural-history')));
 for(const b of $('subjects').children)b.setAttribute('aria-pressed',String(b.dataset.subject===subject));
 for(const b of $('eras').children)b.setAttribute('aria-pressed',String(b.dataset.era===era));
 $('clearFilters').hidden=!(subject||era||author||q);
 $('shelfTitle').textContent=subject?displaySubject(subjects.find(s=>s.id===subject)):author?authors.find(a=>a.id===author).label:era?eras.find(e=>e.id===era).label:'Browse the shelves';
 const metadata=r=>(r.title+' '+r.author+(searchInside?' '+r.subject+' '+r.year:'')).toLowerCase().includes(q);
 const hits=eligible.filter(metadata).map(r=>[r,0,'']);
 const others=q&&searchInside?eligible.filter(r=>!metadata(r)):[];
 visibleResults=hits.slice();shelfPage=0;drawShelf();
 $('summary').textContent=others.length?'Searching book text… '+hits.length+' catalog matches':hits.length+' matching '+(hits.length===1?'book':'books');
 for(let i=0;i<others.length&&epoch===searchEpoch;i+=5){
  const group=await Promise.all(others.slice(i,i+5).map(async r=>{
   try{
    const {chunks}=await load(r);
    const found=chunks.findIndex(c=>c.toLowerCase().includes(q))+1;
    if(!found)return null;
    const c=chunks[found-1],k=c.toLowerCase().indexOf(q);
    return [r,found,'…'+c.slice(Math.max(0,k-45),k+q.length+75).replace(/\s+/g,' ')+'…'];
   }catch{failed++;return null;}
  }));
  trimBooks();
  if(epoch!==searchEpoch)return;
  hits.push(...group.filter(Boolean));
  $('summary').textContent='Searching book text… '+Math.min(i+5,others.length)+' of '+others.length;
 }
 if(epoch!==searchEpoch)return;
 visibleResults=hits;drawShelf();
 $('summary').textContent=hits.length+' matching '+(hits.length===1?'book':'books')+(failed?' · '+failed+' texts unavailable':'')+(hits.length?'':!searchInside&&q?' · No title or author matches. Book text has not been searched. Choose Search inside books.':' · Try a different search or clear the filters.');
}
$('lookup').onsubmit=e=>{e.preventDefault();searchInside=Boolean($('query').value.trim());render();shelf();};
$('query').oninput=()=>{searchInside=false;render();};
$('researchSearchBooks').onclick=()=>{
 const term=$('researchQuery').value.trim();
 if(!term){shelf();$('shelfQuery').focus();return;}
 subject=era=author='';$('query').value=term;searchInside=true;render();shelf();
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
async function route(){
 const continueReading=continueReadingAt===location.hash;
 continueReadingAt=undefined;
 const epoch=++readEpoch;
 const [action,id,num,note,panel]=location.hash.slice(1).split('/');
 active=action==='read'?rows.find(r=>r.id===id):null;
 $('home').hidden=!!active;$('reader').hidden=!active;$('readingPages').hidden=true;
 for(const controls of pageNavs)for(const control of controls)control.disabled=true;
 if(!active){render();if(action==='illustrations'){setPlateFilter(true);$('research').scrollIntoView();}else if(action)document.getElementById(action)?.scrollIntoView();return;}
 const chosen=active;
 if($('readerGallery').dataset.book!==chosen.id){const g=editionGallery(chosen);$('readerGallery').replaceChildren(...(g?[g]:[]));$('readerGallery').dataset.book=chosen.id;}
 if($('readerCover').dataset.book!==chosen.id){$('readerCover').replaceChildren(readerJacket(chosen));$('readerCover').dataset.book=chosen.id;}
 $('readerResearch').hidden=true;$('title').textContent=chosen.title;$('body').textContent='Opening book…';if($('download').href.startsWith('blob:'))URL.revokeObjectURL($('download').href);$('download').removeAttribute('href');
 let bookData;
 try{bookData=await load(chosen);trimBooks();}catch(e){if(epoch===readEpoch)$('body').textContent=e.message+'. Reopen to retry.';return;}
 if(epoch!==readEpoch)return;
 part=Math.max(1,Math.min(active.sections,Math.floor(Number(num))||1));const r=active;
 $('title').textContent=r.title;$('eyebrow').textContent=r.subject+' · '+(r.id==='10998'?'by '+r.year:r.year);
 $('edition').textContent=r.author+(r.edition_year?' · Edition: '+r.edition_year:'')+(r.note?' · '+r.note:'')+(r.edition_check?' '+r.edition_check:'')+' Reader page numbers differ from printed page numbers.';
 const section=bookData.chunks[part-1]||'Text not available.';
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
   sourceParagraph=by('span',parts.slice(selected.paragraph,end).join('\n\n'));sourceParagraph.className='source-passage';sourceParagraph.tabIndex=-1;
   const before=parts.slice(0,selected.paragraph).join('\n\n'), after=parts.slice(end).join('\n\n');
   const art=plateFigure(selected);
   if(art){
    art.classList.add('passage-plate');art.style.whiteSpace='normal';
    const entry=by('div','');entry.className='illustrated-passage';entry.append(art,sourceParagraph);
    passageStart=entry;
   }
   $('body').replaceChildren(before?before+'\n\n':'',passageStart||sourceParagraph,after?'\n\n'+after:'');
  }else $('body').textContent=section;
 }else $('body').textContent=section;
 const blob=new Blob([bookData.raw],{type:'text/plain;charset=utf-8'});
 if($('download').href.startsWith('blob:'))URL.revokeObjectURL($('download').href);
 $('download').href=URL.createObjectURL(blob);$('download').download='pg'+r.id+'.txt';$('source').href=r.edition_source||r.source;
 syncPageNav(r.sections);$('readingPages').hidden=false;
 if(sourceParagraph){sourceParagraph.focus({preventScroll:true});(passageStart||sourceParagraph).scrollIntoView({block:'start'});}else if(panel==='illustrations'&&$('readerGallery').firstElementChild){const gallery=$('readerGallery').firstElementChild;gallery.open=true;gallery.scrollIntoView({block:'start'});}else if(continueReading){$('body').focus({preventScroll:true});$('body').scrollIntoView({block:'start'});}else window.scrollTo(0,0);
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
