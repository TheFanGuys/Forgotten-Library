
import {curatedSynopses} from './curated-synopses.js?v=law-1';
import {pdfButton} from './book-pdf.js?v=1';
import {bookEditions} from './book-editions.js?v=law-1';
import {bookCover} from './book-covers.js?v=law-1';
import {historicCovers} from './historic-covers.js?v=law-1';
import {illustratedCovers} from './illustrated-covers.js?v=free-1';
const get=id=>document.getElementById(id),el=(tag,txt,cl)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;if(cl)e.className=cl;return e;};
const jump=get('jump'),shelves=get('cover-shelves'),dialog=get('book-dialog'),detail=get('detail'),status=get('cover-status');
const slug=(s='')=>s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const labelYear=y=>Number.isFinite(y)?(y<0?Math.abs(y)+' BCE':String(y)):'';
const safeURL=u=>{try{const v=new URL(u,location.href);return ['https:','http:'].includes(v.protocol)?v.href:null;}catch{return null;}};
let openedBy=null;
const jacket=b=>{const c=el('span','','cover-slot');c.append(bookCover({...b,subjectTags:[slug(b.subject)]}));return c;};
function openBook(b,button){openedBy=button;const content=el('div'),heading=el('h2',b.title);heading.id='detail-title';content.append(el('p',b.subject,'eyebrow'),heading,el('p',[b.author,labelYear(b.year)].filter(Boolean).join(' · '),'author'));const about=b.synopsis||curatedSynopses[b.id];if(about)content.append(el('p',about));if(bookEditions[b.id])content.append(el('p',bookEditions[b.id]));if(b.words)content.append(el('p',Number(b.words).toLocaleString('en-US')+' words'));const actions=el('div','','actions');const link=(label,href)=>{const a=el('a',label);a.href=href;if(label==='Read')a.addEventListener('click',()=>dialog.close());actions.append(a);};link('Read','#read/'+encodeURIComponent(b.id)+'/1');const download=b.download&&safeURL(b.download);if(download){actions.append(pdfButton(b,{edition:bookEditions[b.id]||'',coverSrc:historicCovers[b.id]?.path||''}));link(b.kind?'Text file (gzip)':'Text file',download);}const source=(b.edition_source||b.source)&&safeURL(b.edition_source||b.source);if(source)link('Source',source);const borrow=b.borrow&&safeURL(b.borrow),buy=b.buy&&safeURL(b.buy);if(borrow)link('Borrow',borrow);if(buy)link('Buy',buy);content.append(actions);detail.replaceChildren(jacket(b),content);dialog.showModal();}
dialog.addEventListener('close',()=>openedBy?.focus({preventScroll:true}));dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});jump.addEventListener('change',()=>{if(jump.value)get(jump.value)?.scrollIntoView({block:'start'});});
const categoryTool=window.ForgottenShelves;
function bookTile(b){const button=el('button','','book');button.type='button';button.setAttribute('aria-label',b.title+' by '+b.author);button.append(jacket(b),el('strong',b.title,'booktitle'),el('span',b.author,'author'));button.onclick=()=>openBook(b,button);return button;}
function makeRow(subject,books,i){
 const row=el('section','','row');row.id='category-'+i;
 const heading=el('h2',subject);heading.id='shelf-'+i;row.setAttribute('aria-labelledby',heading.id);
 const top=el('div','','rowhead'), name=el('div'), nav=el('div','','arrows'), rail=el('div','','rail');
 const isCategory=i!=='recommendations', hasMore=isCategory&&books.length>categoryTool.limit;
 rail.tabIndex=0;rail.setAttribute('aria-label',subject+' book covers');
 name.append(heading,el('span',books.length+' '+(subject==='Treaties'?(books.length===1?'document':'documents'):(books.length===1?'book':'books'))+(hasMore?' · '+categoryTool.limit+' picks':''),'count'));
 function action(label,aria,fn,cls='arrow'){const b=el('button',label,cls);b.type='button';b.setAttribute('aria-label',aria);b.onclick=fn;return b;}
 function move(dir){rail.scrollBy({left:dir*rail.clientWidth*.8,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}
 const prev=action('‹','Previous covers in '+subject,()=>move(-1)),next=action('›','Next covers in '+subject,()=>move(1));
 nav.append(prev,next);
 function view(trigger){categoryTool.open({label:subject,items:books,trigger,root:get('cover-home'),card:bookTile});}
 function check(){prev.disabled=rail.scrollLeft<2;next.disabled=rail.scrollWidth-rail.clientWidth-rail.scrollLeft<2;}
 function render(refresh=false){
  const items=isCategory?categoryTool.picks(books,subject,refresh):books;
  rail.replaceChildren(...items.map(bookTile));
  if(hasMore){const more=action('View all '+books.length,'View all '+books.length+' titles in '+subject,()=>view(more),'category-view-more category-more-end');rail.append(more);}
  rail.scrollLeft=0;requestAnimationFrame(check);
 }
 if(hasMore){const all=action('View all','View all titles in '+subject,()=>view(all),'category-view-more');nav.append(all);}
 if(isCategory&&books.length>1){const refresh=action('↻','Refresh picks in '+subject,()=>render(true),'arrow category-refresh');refresh.title='Refresh picks';nav.append(refresh);}
 if(i==='treaties'||i==='legal-reference'){const all=el('a','Browse the collection','category-view-more');all.href='./treaties.html'+(i==='legal-reference'?'#legal-reference':'');nav.append(all);}
 top.append(name,nav);row.append(top,rail);
 rail.addEventListener('scroll',check,{passive:true});render();
 const opt=el('option',subject);opt.value=row.id;jump.append(opt);return row;
}
const hasArchiveCover=b=>Boolean(historicCovers[b.id]?.path || illustratedCovers[b.id]?.path);
const featureEditions=[["66640","editorial/croton-dam.webp","Plate XI · Below the Croton Dam · 1843","Tower follows the aqueduct that brought Croton River water to Manhattan. His engravings show how engineers carried a steady flow over valleys, through hills, and into a growing city.","engineering"],["65196","assets/figures/roscoe-65196-plate-01.webp","Plate I · Crocus · 1831","Margaret Roscoe follows a flower garden through the seasons. Her notes on when plants bloom and how to grow them sit alongside 55 hand-colored botanical plates.","botanical"],["71669","assets/figures/violletleduc-71669-i_f004.webp","Frontispiece · The old château · 1874 English edition","Viollet-le-Duc turns the building of a country house into a lesson in architecture. Through plans and drawings, he shows how the rooms, structure, materials, and workmanship fit together.","architecture"],["66668","assets/figures/kelman-66668-i_frontispiece.webp","Frontispiece · Silver-washed and pearl-bordered fritillaries","Theodore Wood invites young readers to follow butterflies and moths from egg to caterpillar to adult. Janet Harvey Kelman’s colored plates show wing patterns and other details to look for in the field.","botanical"],["78228","assets/figures/ceylon-78228-b0022_frontispiece.webp","Frontispiece · The summit of Adam’s Peak · 1901 edition","Gordon Cumming records two years of travel through colonial Ceylon, now Sri Lanka. Her accounts of temples, plantations, and mountain landscapes are illustrated with her own drawings.","travel"]];
function featured(data){
 const host=get('featured-book'), controls=get('feature-controls'), toggle=get('feature-toggle'), motion=matchMedia('(prefers-reduced-motion: reduce)');
 const books=new Map(data.map(b=>[String(b.id),b])); const items=featureEditions.filter(([id])=>books.has(id));
 if(!items.length){host.textContent='Featured books are unavailable. Browse the shelves below.';return;}
 let index=0, paused=motion.matches, timer;
 function arm(){clearTimeout(timer);if(paused||items.length<2)return;timer=setTimeout(()=>{
  const rect=host.getBoundingClientRect();
  if(!document.hidden&&!get('home').hidden&&!dialog.open&&rect.bottom>0&&rect.top<innerHeight&&!host.contains(document.activeElement)&&!controls.contains(document.activeElement)&&!(matchMedia('(hover: hover)').matches&&host.matches(':hover')))move(1);
  else arm();
 },14000);}
 function link(label,href,style){const a=el('a',label,style);a.href=href;return a;}
 function render(){
  const [id,art,credit,summary,kind]=items[index], b=books.get(id);
  const frame=el('article','','feature-frame');frame.dataset.kind=kind;
  const visual=el('figure','','feature-visual'),img=el('img');
  img.src='./'+art;img.alt='';img.decoding='async';
  img.addEventListener('error',()=>{img.remove();visual.classList.add('feature-art-unavailable');visual.prepend(jacket(b));},{once:true});
  visual.append(img,el('figcaption',credit));frame.append(visual);
  const copy=el('div','','feature-copy'), title=el('h1',b.title);
  copy.append(el('p','Featured from the archive','eyebrow'),title,el('p',[b.author,labelYear(b.year),b.subject].filter(Boolean).join(' · '),'feature-meta'),el('p','Summary','feature-summary-label'),el('p',summary,'feature-summary'));
  const actions=el('div','','feature-actions'),details=el('button','Book details','control');
  details.type='button';details.onclick=()=>openBook(b,details);
  actions.append(link('Read book','#read/'+id+'/1','feature-read'),details,link('View original plates','#read/'+id+'/1//illustrations','feature-plates'));
  copy.append(actions);const source=safeURL(b.edition_source||b.source);if(source)copy.append(link('Source edition',source,'feature-source'));
  frame.append(copy);host.replaceChildren(frame);get('feature-position').textContent=(index+1)+' / '+items.length;
 }
 function move(dir){index=(index+dir+items.length)%items.length;render();arm();}
 get('feature-prev').onclick=()=>move(-1);get('feature-next').onclick=()=>move(1);
 function setToggle(){toggle.textContent=paused?'Play':'Pause';toggle.setAttribute('aria-label',paused?'Play featured rotation':'Pause featured rotation');}
 toggle.onclick=()=>{paused=!paused;setToggle();arm();};
 motion.addEventListener?.('change',e=>{if(e.matches){paused=true;setToggle();arm();}});
 controls.hidden=false;setToggle();render();arm();
}
function recommendations(data){
 const host=get('recommendations'), key='fl-preview-discovery-v2', size=8;
 let order=data.slice();let seed=362083323;for(let i=order.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=seed%(i+1);[order[i],order[j]]=[order[j],order[i]];}
 order=[...order.filter(hasArchiveCover),...order.filter(b=>!hasArchiveCover(b))];
 let position=0;try{position=Math.max(0,Number(localStorage.getItem(key))||0)%order.length;}catch{}
 let pause=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const controls=el('div','','rec-controls'), next=el('button','New picks','control'), toggle=el('button',pause?'Play rotation':'Pause rotation','control');next.type=toggle.type='button';controls.append(next,toggle);
 const rowHolder=el('div');host.append(controls,rowHolder);
 function render(){const set=Array.from({length:Math.min(size,order.length)},(_,i)=>order[(position+i)%order.length]);const row=makeRow('Recommended for you',set,'recommendations');jump.lastElementChild.remove();row.querySelector('.count').textContent='Rotates across the entire historical catalog';rowHolder.replaceChildren(row);row.querySelector('.rowhead').append(controls);}
 function advance(){position=(position+Math.min(size,order.length))%order.length;try{localStorage.setItem(key,String(position));}catch{}render();}
 next.addEventListener('click',advance);toggle.addEventListener('click',()=>{pause=!pause;toggle.textContent=pause?'Play rotation':'Pause rotation';});render();try{localStorage.setItem(key,String((position+Math.min(size,order.length))%order.length));}catch{}
 setInterval(()=>{if(!pause&&!document.hidden&&!get('home').hidden&&!dialog.open&&!host.contains(document.activeElement)&&!(matchMedia('(hover: hover)').matches&&host.matches(':hover'))&&host.getBoundingClientRect().bottom>0&&host.getBoundingClientRect().top<innerHeight)advance();},24000);
}
try{const response=await fetch('./catalog.json',{cache:'no-cache'});if(!response.ok)throw Error('catalog');const data=await response.json();if(!Array.isArray(data)||!data.length)throw Error('catalog');const map=new Map();for(const b of data){if(!b.id||!b.title)continue;const subject=b.subject||'Other works',k=slug(subject);if(!map.has(k))map.set(k,[subject,[]]);map.get(k)[1].push(b);}const legal=window.ForgottenCatalog.data(data).rows.filter(b=>b.subjectTags.includes('legal-reference'));if(legal.length)map.set('legal-reference',['Legal Reference',legal]);const rows=[...map.values()].sort((a,b)=>a[0].localeCompare(b[0]));featured(data);recommendations(data.filter(b=>b.id&&b.title));shelves.append(...rows.map(([s,b],i)=>makeRow(s,b.sort((x,y)=>Number(hasArchiveCover(y))-Number(hasArchiveCover(x))),s==='Treaties'?'treaties':s==='Legal Reference'?'legal-reference':i)));status.textContent=data.length.toLocaleString('en-US')+' works across '+rows.length+' categories';}catch{status.textContent='The catalog could not be loaded. Try refreshing, or open Search the library above.';}finally{window.dispatchEvent(new Event('library:shelves-ready'));}
