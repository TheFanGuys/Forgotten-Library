import {historicCovers} from './historic-covers.js?v=docs-1';
import {illustratedCovers} from './illustrated-covers.js?v=documents-137';

// Every book has its own designed cover. An original scan is shown in its place when there is one.
const palettes = {
  medicine:[172,29,24], 'botanical-medicine':[115,24,22], nutrition:[9,43,30],
  christianity:[272,23,25], philosophy:[188,33,23], psychology:[213,34,28],
  'personal-development':[305,23,28], 'government-law':[227,35,26],
  economics:[34,42,24], business:[207,30,24], engineering:[206,26,25],
  'physics-chemistry':[252,28,27], 'astronomy-mathematics':[226,43,21],
  agriculture:[87,30,23], gardening:[141,28,24], homesteading:[24,39,27],
  cooking:[7,37,30], construction:[21,41,27], strategy:[16,22,24],
  'world-history':[11,34,29], 'ancient-civilizations':[30,38,26],
  exploration:[184,34,23], mythology:[292,28,28], literature:[353,32,27],
  reference:[38,31,22], 'natural-history':[151,28,25]
};
// Pages that pass plain catalog rows have a subject name but no subjectTags.
const subjectPalette={'botanical medicine':'botanical-medicine','personal development':'personal-development','government & law':'government-law','government and law':'government-law',treaties:'government-law','physics and chemistry':'physics-chemistry',science:'physics-chemistry',astronomy:'astronomy-mathematics','astronomy and mathematics':'astronomy-mathematics','world history':'world-history','ancient civilizations':'ancient-civilizations','natural history':'natural-history',botany:'natural-history',zoology:'natural-history','earth science':'natural-history',horticulture:'gardening',religion:'christianity',geography:'exploration',transportation:'engineering',architecture:'strategy',printing:'business','arts and crafts':'homesteading','fine arts':'personal-development',music:'mythology',education:'psychology',schools:'psychology'};
const paletteFor=book=>palettes[book.subjectTags?.[0]]||palettes[subjectPalette[(book.subject||'').toLowerCase()]||(book.subject||'').toLowerCase()]||palettes.reference;
const motifs = [
  'M24 4 44 24 24 44 4 24Z M24 13 35 24 24 35 13 24Z M24 20v8m-4-4h8',
  'M24 5v38M5 24h38M11 11l26 26m0-26L11 37M24 12a12 12 0 1 0 0 24 12 12 0 1 0 0-24Z',
  'M7 33c6-13 12-16 17-16s11 3 17 16M13 33c3-9 7-15 11-20 4 5 8 11 11 20M7 37h34M24 8v3',
  'M24 7c9 4 15 10 15 17s-6 13-15 17C15 37 9 31 9 24S15 11 24 7Z M7 24h34M15 24c0-5 4-9 9-9s9 4 9 9-4 9-9 9-9-4-9-9Z',
  'M24 40V8M24 34c-9 0-15-4-17-13 8-1 14 4 17 10m0 3c9 0 15-4 17-13-8-1-14 4-17 10m0-8c-5-2-7-6-7-10 4 0 6 2 7 6m0 4c5-2 7-6 7-10-4 0-6 2-7 6',
  'M8 14h32v20H8zM13 9h22v30H13zM13 24h22m-11-9v18',
  'M24 6a18 18 0 1 0 0 36 18 18 0 1 0 0-36Z M24 12l3 9 9 3-9 3-3 9-3-9-9-3 9-3Z',
  'M7 24q6-11 17-11t17 11q-6 11-17 11T7 24Zm4 0h26m-13-6 6 6-6 6-6-6Z'
];
function appendText(parent, className, value){
  const span=document.createElement('span');
  span.className=className;span.textContent=value;parent.append(span);return span;
}
function hash(s){
  let h=2166136261;
  for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);
  return h>>>0;
}
function trim(value,limit){
  const s=String(value||'').replace(/\s+/g,' ').trim();
  if(s.length<=limit)return s;
  const cut=s.lastIndexOf(' ',limit);
  return s.slice(0,cut>limit*.65?cut:limit).replace(/[,;:—–-]+$/,'')+'…';
}
function coverTitle(value){
  const full=String(value||'').replace(/\s+/g,' ').trim();
  if(full.length<=68)return full;
  const primary=full.split(/\s*[:;]\s+|\s+[—–]\s+/u)[0];
  return trim(primary.length>=12?primary:full,68);
}
function scanRecord(id) {
  const record=historicCovers[id];
  return record && /^assets\/(?:censored-)?covers\/[\w.-]+\.(?:webp|jpg|png)$/i.test(record.path)
    && record.width>0 && record.height>0 ? record : null;
}
const svgNS='http://www.w3.org/2000/svg';
export function bookCover(book){
  const designHash=hash(String(book.id)+'|'+book.title+'|'+book.author);
  const [h,s,l]=paletteFor(book);
  const cover=document.createElement('span');
  cover.className='book-jacket';
  cover.style.setProperty('--jacket-cloth',`hsl(${h+(designHash%11)-5} ${s}% ${l+((designHash>>>8)%9)-4}%)`);
  cover.dataset.edge=['line','double','dots'][designHash%3];
  cover.dataset.style=['classic','centered','wide'][(designHash>>>6)%3];
  cover.setAttribute('aria-hidden','true'); // Full accessible title and author sit in surrounding shelf/reader text.
  const front=appendText(cover,'book-jacket-face','');
  const title=coverTitle(book.title);
  front.dataset.type=title.length>45?'long':title.length>26?'medium':'short';
  appendText(front,'book-jacket-series','The Forgotten Library');
  appendText(front,'book-jacket-title',title);
  const art=document.createElementNS(svgNS,'svg');
  art.setAttribute('viewBox','0 0 48 48');art.classList.add('book-jacket-device');
  const trace=document.createElementNS(svgNS,'path');
  trace.setAttribute('d',motifs[(designHash>>>4)%motifs.length]);art.append(trace);front.append(art);
  appendText(front,'book-jacket-author',trim(book.author,35)||'');
  appendText(front,'book-jacket-date',Number.isFinite(book.year)?(book.year<0?Math.abs(book.year)+' BCE':String(book.year)):'');
  const scan=scanRecord(book.id), illustrated=illustratedCovers[book.id];
  function showCover(item, type){
    const img=document.createElement('img');
    img.className='book-jacket-scan';img.alt=item.alt||'';img.width=item.width;img.height=item.height;
    img.loading='lazy';img.decoding='async';
    img.addEventListener('load',()=>{if(img.naturalWidth)cover.dataset[type]='true';},{once:true});
    img.addEventListener('error',()=>{img.remove();delete cover.dataset[type];},{once:true});
    cover.append(img);img.src='./'+item.path;
  }
  if(scan)showCover(scan,'historic');
  else if(illustrated)showCover(illustrated,'illustrated');
  return cover;
}
export function readerJacket(book){
  const figure=document.createElement('figure');
  figure.className='reader-jacket';
  const jacket=bookCover(book);figure.append(jacket);
  const label=document.createElement('figcaption');
  label.textContent='';
  const scan=scanRecord(book.id), img=jacket.querySelector('img');
  const illustrated=illustratedCovers[book.id];
  function illustratedLabel(){
    label.textContent='Illustrated cover';
  }
  if(!scan&&illustrated&&img){
    if(img.complete&&img.naturalWidth)illustratedLabel();
    else img.addEventListener('load',illustratedLabel,{once:true});
  }
  if(scan&&img){
    const onLoad=()=>{
      if(!img.naturalWidth)return;
      label.textContent=(/title page|first page/i.test(scan.edition||'')?'Original title page':'Original cover')+(scan.date?' · '+scan.date:'');
      try{
        const url=new URL(scan.source);
        if(url.protocol==='https:'){
          const link=document.createElement('a');
          link.textContent='See the scan';link.href=url.href;
          label.append(document.createElement('br'),link);
        }
      }catch{}
    };
    if(img.complete)onLoad();else img.addEventListener('load',onLoad,{once:true});
  }
  figure.append(label);
  if(scan?.backPath && /^assets\/(?:censored-)?covers\/[\w.-]+\.(?:webp|png|jpg)$/i.test(scan.backPath)){
    const disclosure=document.createElement('details'); disclosure.className='reader-back-cover';
    const summary=document.createElement('summary'); summary.textContent='Back cover';
    disclosure.append(summary);
    const back=document.createElement('img'); back.alt='Original back cover of '+book.title;
    back.width=scan.backWidth;back.height=scan.backHeight;back.loading='lazy';back.decoding='async';
    back.addEventListener('error',()=>disclosure.remove(),{once:true});
    disclosure.addEventListener('toggle',()=>{if(disclosure.open&&!back.hasAttribute('src'))back.src='./'+scan.backPath;});
    disclosure.append(back);
    try{const src=new URL(scan.backSource);if(src.protocol==='https:'){
      const a=document.createElement('a');a.href=src.href;a.textContent='See the scan';disclosure.append(a);
    }}catch{}
    figure.append(disclosure);
  }
  return figure;
}
