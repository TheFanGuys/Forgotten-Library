import {editionFigures} from './edition-figures.js?v=house-glaciers-1';
const make=(tag,content)=>Object.assign(document.createElement(tag),{textContent:content||''});
const PAGE_SIZE=24;
const validPath=row=>/^assets\/figures\/[\w.-]+\.(?:webp|jpg|png|svg)$/i.test(row.path);
function makeFigure(row,record){
 const figure=make('figure'), link=make('a'), img=make('img'), caption=make('figcaption',row.caption);
 link.href='./'+row.path;link.setAttribute('aria-label','Open '+row.caption);img.src='./'+row.path;img.alt=row.alt||row.caption;
 img.width=row.width;img.height=row.height;img.loading='lazy';img.decoding='async';
 img.addEventListener('error',()=>{img.remove();link.textContent='Image unavailable';},{once:true});
 link.append(img);figure.append(link,caption);
 try{const url=new URL(row.source||record.source);if(url.protocol==='https:'){
  const src=make('a','Source');src.href=url.href;caption.append(' · ',src);
 }}catch{}
 return figure;
}
export function editionGallery(book){
 const record=editionFigures[book.id];if(!record?.figures?.length)return null;
 const rows=record.figures.filter(validPath);if(!rows.length)return null;
 const details=make('details');details.className='edition-gallery';
 details.append(make('summary',(record.complete&&rows.length===record.figures.length?'All original illustrations':'Original illustrations')+' · '+rows.length));
 const contents=make('div');contents.className='edition-gallery-content';details.append(contents);
 details.addEventListener('toggle',()=>{
  if(!details.open||contents.childNodes.length)return;
  contents.append(make('p',record.scope));
  const grid=make('div');grid.className='edition-gallery-grid';
  const pages=Math.ceil(rows.length/PAGE_SIZE);
  if(pages===1){contents.append(grid);grid.append(...rows.map(row=>makeFigure(row,record)));return;}
  let page=0;
  const status=make('p');status.className='edition-gallery-range';status.setAttribute('role','status');status.tabIndex=-1;
  const controls=[];
  const turn=delta=>{
   const next=page+delta;if(next<0||next>=pages)return;
   page=next;render();status.focus({preventScroll:true});status.scrollIntoView({block:'nearest'});
  };
  function nav(label){
   const nav=make('nav');nav.className='edition-gallery-nav';nav.setAttribute('aria-label',label);
   const prev=make('button','← Previous'), next=make('button','Next →');
   prev.type=next.type='button';
   prev.addEventListener('click',()=>turn(-1));next.addEventListener('click',()=>turn(1));
   nav.append(prev,next);controls.push({prev,next});return nav;
  }
  function render(){
   const start=page*PAGE_SIZE,end=Math.min(start+PAGE_SIZE,rows.length);
   status.textContent='Illustrations '+(start+1)+'–'+end+' of '+rows.length+' · Page '+(page+1)+' of '+pages;
   grid.replaceChildren(...rows.slice(start,end).map(row=>makeFigure(row,record)));
   for(const {prev,next} of controls){prev.disabled=page===0;next.disabled=page===pages-1;}
  }
  contents.append(status,nav('Illustrations pagination, top'),grid,nav('Illustrations pagination, bottom'));
  render();
 });
 return details;
}
