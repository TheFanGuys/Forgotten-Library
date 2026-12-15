import {bookCover} from './book-covers.js?v=studies-1';
import {curatedSynopses} from './curated-synopses.js?v=studies-1';
const make=(tag,text='',className='')=>Object.assign(document.createElement(tag),{textContent:text,className});
let catalogPromise;
const catalog=()=>catalogPromise??=fetch('./catalog.json').then(r=>{if(!r.ok)throw Error('Catalog unavailable');return r.json();}).then(books=>new Map(books.map(b=>[String(b.id),b]))).catch(()=>new Map());
const bibleSynopsis='The Old Testament traces creation, the history of Israel, and its law, poetry, and prophets. The New Testament recounts the life and teachings of Jesus, follows the early church, and includes letters to Christian communities.';
function addCards(list){
 const cards=[];
 for(const li of list.children){
  const read=li.querySelector('a'),byline=li.querySelector('small'),note=li.querySelector('p');if(!read||!byline||!note)continue;
  const href=read.getAttribute('href'),bible=href==='https://www.gutenberg.org/ebooks/10',id=href.match(/^#read\/([^/]+)/)?.[1]||(bible?'10':'');
  const title=read.textContent.trim(),author=bible?'King James Version':byline.textContent.trim();
  const book={id,title,author};
  const details=make('details','','path-detail-card'), summary=make('summary','','path-detail-heading'),cover=make('span','','path-detail-cover'), heading=make('span','','path-book-copy'),meta=make('small',author);
  if(bible)cover.classList.add('path-bible-cover');
  cover.append(bookCover(book));heading.append(make('strong',title),meta,make('span','Book details','path-book-expand'));summary.append(cover,heading);
  const body=make('div','','path-detail-info'), text=bible?bibleSynopsis:curatedSynopses[id];
  if(text){body.append(make('h4','Synopsis'),make('span','Summary','path-summary-label'),make('p',text));}
  body.append(make('h4',bible?'Suggested passages':'Why it’s on this list'),make('p',note.textContent));
  const actions=make('div','','path-book-actions');read.textContent=bible?'Read at Project Gutenberg':'Read book';read.setAttribute('aria-label',read.textContent+': '+title);actions.append(read);body.append(actions);details.append(summary,body);li.replaceChildren(details);cards.push({id,title,author,bible,cover,meta,actions});
 }
 catalog().then(books=>{if(!list.isConnected)return;for(const {id,title,author,bible,cover,meta,actions} of cards){
  const b=books.get(id); if(!b||bible)continue;
  const year=Number.isFinite(b.year)?(b.year<0?Math.abs(b.year)+' BCE':b.year):'', count=b.words?Number(b.words).toLocaleString()+' words':'';
  meta.textContent=[author,year,b.subject,count].filter(Boolean).join(' · ');
  cover.replaceChildren(bookCover({...b,title,author,subjectTags:[(b.subject||'').toLowerCase().replace(/[^a-z0-9]+/g,'-')]}));
  const edition=typeof b.edition_check==='string'?b.edition_check.trim():'';
  if(edition){
   actions.before(make('h4','Edition in this library'),make('p',edition));
  }
  const safeUrl=href=>{
   if(typeof href!=='string'||!href.trim())return '';
   try{const u=new URL(href,location.href);return ['https:','http:'].includes(u.protocol)?u.href:'';}catch{return '';}
  };
  const download=safeUrl(b.download),source=safeUrl(b.edition_source)||safeUrl(b.source);
  const links=download&&download===source
   ?[['Source & download formats',source]]
   :[['Download',download],['Edition source',source]];
  for(const [text,href] of links){
   if(!href)continue;
   const a=make('a',text);a.href=href;actions.append(a);
  }
 }});
}
const section=document.getElementById('reading-paths');
const dialog=document.getElementById('reading-path-dialog');
if(section){
 const rail=section.querySelector('.path-rail'),arrows=section.querySelector('.path-arrows');
 const items=[...arrows.querySelectorAll('button')];
 for(const tile of rail.querySelectorAll('.path-book[aria-controls]')){
  const id=tile.getAttribute('aria-controls')?.match(/^path-([a-z]+)$/)?.[1],jacket=tile.querySelector('.path-jacket');
  if(!id||!jacket)continue;
  const art=new Image(400,600);art.alt='';art.className='path-list-art';art.loading='lazy';art.decoding='async';
  art.addEventListener('load',()=>{if(art.naturalWidth)jacket.classList.add('has-path-art');},{once:true});
  art.addEventListener('error',()=>art.remove(),{once:true});
  art.src='./assets/curated/'+id+'.webp';jacket.prepend(art);
 }

 const update=()=>{items[0].disabled=rail.scrollLeft<2;items[1].disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-2;arrows.hidden=rail.scrollWidth<=rail.clientWidth+2;};
 arrows.addEventListener('click',e=>{const b=e.target.closest('button[data-path-scroll]');if(!b)return;rail.scrollBy({left:Number(b.dataset.pathScroll)*rail.clientWidth*.84,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});});
 rail.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update,{passive:true});update();
 if(dialog&&typeof dialog.showModal==='function'){
  let trigger=null,reading=false;
  rail.addEventListener('click',e=>{const tile=e.target.closest('a.path-book');if(!tile||e.button!==0||e.metaKey||e.altKey||e.ctrlKey||e.shiftKey)return;const entry=document.getElementById(tile.getAttribute('aria-controls'));if(!entry)return;
   const list=entry.querySelector('ol'),summary=entry.querySelector('h3 span:last-child'),title=entry.querySelector('h3 strong');if(!list||!summary||!title)return;
   const p=document.createElement('p');p.textContent=summary.textContent;
   document.getElementById('path-dialog-title').textContent=title.textContent;
   const cards=list.cloneNode(true);addCards(cards);document.getElementById('path-dialog-body').replaceChildren(p,cards);
   try{dialog.showModal();}catch{return}
   e.preventDefault();dialog.scrollTop=0;trigger=tile;reading=false;
  });
  dialog.addEventListener('click',e=>{if(e.target.closest('a[href^="#read/"]')){reading=true;dialog.close();}});
  dialog.addEventListener('close',()=>{if(!reading)trigger?.focus({preventScroll:true});trigger=null;});
 }
}
