import {editionFigures} from './edition-figures.js?v=roscoe-1';
const make=(tag,content)=>Object.assign(document.createElement(tag),{textContent:content||''});
export function editionGallery(book){
 const record=editionFigures[book.id];if(!record?.figures?.length)return null;
 const details=make('details');details.className='edition-gallery';
 details.append(make('summary',(record.complete?'All original illustrations':'Original illustrations')+' · '+record.figures.length));
 const contents=make('div');contents.className='edition-gallery-content';details.append(contents);
 details.addEventListener('toggle',()=>{
  if(!details.open||contents.childNodes.length)return;
  contents.append(make('p',record.scope));
  const grid=make('div');grid.className='edition-gallery-grid';contents.append(grid);
  for(const row of record.figures){
   if(!/^assets\/figures\/[\w.-]+\.(?:webp|jpg|png|svg)$/i.test(row.path))continue;
   const figure=make('figure'), link=make('a'), img=make('img'), caption=make('figcaption',row.caption);
   link.href='./'+row.path;link.setAttribute('aria-label','Open '+row.caption);img.src='./'+row.path;img.alt=row.alt||row.caption;
   img.width=row.width;img.height=row.height;img.loading='lazy';img.decoding='async';
   img.addEventListener('error',()=>{img.remove();link.textContent='Image unavailable';},{once:true});
   link.append(img);figure.append(link,caption);grid.append(figure);
   try{const url=new URL(row.source||record.source);if(url.protocol==='https:'){
    const src=make('a','Source');src.href=url.href;caption.append(' · ',src);
   }}catch{}
  }
 },{once:false});
 return details;
}
