import {historicCovers} from './historic-covers.js?v=twenties-25';
import {illustratedCovers} from './illustrated-covers.js?v=documents-137';

import {jacket} from './jacket.js?v=1';

// Every book has its own designed cover (jacket.js). An original scan is shown in its place when there is one.
function scanRecord(id) {
  const record=historicCovers[id];
  return record && /^assets\/(?:censored-)?covers\/[\w.-]+\.(?:webp|jpg|png)$/i.test(record.path)
    && record.width>0 && record.height>0 ? record : null;
}
export function bookCover(book){
  const cover=jacket(book);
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
