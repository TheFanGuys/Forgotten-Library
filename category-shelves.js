(()=>{
const DAY=86400000,LIMIT=50,key='fl-category-visit-v1';
const day=Math.floor(Date.now()/DAY);
let visit=0;
try{visit=(Number(sessionStorage.getItem(key))||0)+1;sessionStorage.setItem(key,String(visit));}catch{}
const offsets=new Map();
const hash=s=>Array.from(s).reduce((v,c)=>Math.imul(v^c.charCodeAt(0),16777619)>>>0,2166136261);
function picks(list,label,refresh=false){
 const ordered=[...list].sort((a,b)=>hash(label+'|'+a.id)-hash(label+'|'+b.id)||String(a.id).localeCompare(String(b.id)));
 if(ordered.length<2)return ordered;
 const rot=label+'|'+list.map(x=>x.id).join('|');
 const step=ordered.length>LIMIT+7&&ordered.length%7!==0?7:1;
 if(refresh)offsets.set(rot,(offsets.get(rot)||0)+1);
 const start=((day+visit+(offsets.get(rot)||0))*step+hash(label))%ordered.length;
 return ordered.slice(start).concat(ordered.slice(0,start)).slice(0,LIMIT);
}
const make=(tag,text='',cls='')=>Object.assign(document.createElement(tag),{textContent:text,className:cls});
let active=null;
function close(restore=true){if(!active)return;const state=active;active=null;state.box.remove();state.root.hidden=state.hidden;if(restore){window.scrollTo(0,state.y);state.trigger?.focus({preventScroll:true});}}
window.addEventListener('hashchange',()=>close(false));
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&active&&!document.querySelector('dialog[open]'))close();});
function open({label,items,trigger,root,card,qualifier=''}){
 close(false);
 const box=make('section','','full-category'), nav=make('header','','full-category-head'), grid=make('div','','full-category-grid');
 box.id='full-category';box.setAttribute('aria-labelledby','full-category-heading');const title=make('h1',label);title.id='full-category-heading';title.tabIndex=-1;
 const back=make('button','‹ Back to shelves','full-category-back');back.type='button';back.onclick=()=>close();
 nav.append(back,title,make('p',items.length.toLocaleString()+' '+(items.length===1?'title':'titles')+qualifier));grid.setAttribute('aria-label',label+' books');
 const sorted=[...items].sort((a,b)=>a.title.localeCompare(b.title,undefined,{sensitivity:'base',numeric:true})||String(a.id).localeCompare(String(b.id)));
 const frag=document.createDocumentFragment();
 for(const item of sorted)frag.append(card(item));grid.append(frag);box.append(nav,grid);
 active={box,root,hidden:root.hidden,y:window.scrollY,trigger};root.after(box);root.hidden=true;window.scrollTo(0,0);title.focus({preventScroll:true});
}
window.ForgottenShelves={limit:LIMIT,picks,open,close};
})();