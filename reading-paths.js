const section=document.getElementById('reading-paths');
const dialog=document.getElementById('reading-path-dialog');
if(section){
 const rail=section.querySelector('.path-rail'),arrows=section.querySelector('.path-arrows');
 const items=[...arrows.querySelectorAll('button')];
 const update=()=>{items[0].disabled=rail.scrollLeft<2;items[1].disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-2;arrows.hidden=rail.scrollWidth<=rail.clientWidth+2;};
 arrows.addEventListener('click',e=>{const b=e.target.closest('button[data-path-scroll]');if(!b)return;rail.scrollBy({left:Number(b.dataset.pathScroll)*rail.clientWidth*.84,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});});
 rail.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update,{passive:true});update();
 if(dialog&&typeof dialog.showModal==='function'){
  let trigger=null,reading=false;
  rail.addEventListener('click',e=>{const tile=e.target.closest('a.path-book');if(!tile||e.button!==0||e.metaKey||e.altKey||e.ctrlKey||e.shiftKey)return;const entry=document.getElementById(tile.getAttribute('aria-controls'));if(!entry)return;
   const list=entry.querySelector('ol'),summary=entry.querySelector('h3 span:last-child'),title=entry.querySelector('h3 strong');if(!list||!summary||!title)return;
   const p=document.createElement('p');p.textContent=summary.textContent;
   document.getElementById('path-dialog-title').textContent=title.textContent;
   document.getElementById('path-dialog-body').replaceChildren(p,list.cloneNode(true));
   try{dialog.showModal();}catch{return}
   e.preventDefault();dialog.scrollTop=0;trigger=tile;reading=false;
  });
  dialog.addEventListener('click',e=>{if(e.target.closest('a[href^="#read/"]')){reading=true;dialog.close();}});
  dialog.addEventListener('close',()=>{if(!reading)trigger?.focus({preventScroll:true});trigger=null;});
 }
}
