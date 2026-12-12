
const $=x=>document.getElementById(x), rows=await fetch('./catalog.json').then(x=>x.json());
const text={}, originals={}, cache=new Map();
function load(r){
 if(!cache.has(r.id))cache.set(r.id,(async()=>{
  const f=await fetch('./books/pg'+r.id+'.txt.gz');if(!f.ok)throw Error('Book not available');
  const raw=await new Response(f.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const s=new TextDecoder().decode(raw), a=s.match(/^\*\*\* START OF (?:THE|THIS) PROJECT GUTENBERG.*\*\*\*\s*$/m),b=s.match(/^\*\*\* END OF (?:THE|THIS) PROJECT GUTENBERG.*\*\*\*\s*$/m);
  if(!a||!b)throw Error('Missing book markers');
  const parts=s.slice(a.index+a[0].length,b.index).trim().split(/\r?\n\s*\r?\n/).filter(x=>x.trim());
  text[r.id]=[];for(let i=0;i<parts.length;i+=50)text[r.id].push(parts.slice(i,i+50).join('\n\n')); originals[r.id]=raw;
 })().catch(e=>{cache.delete(r.id);throw e}));
 return cache.get(r.id);
}
let searchEpoch=0,readEpoch=0,timer;
const by=(tag,t)=>Object.assign(document.createElement(tag),{textContent:t});
let subject='', era='', active, part=1;
const eras=[['All eras',-9999,1919],['Ancient',-9999,499],['500–1699',500,1699],['1700–1799',1700,1799],['1800–1899',1800,1899],['1900–1919',1900,1919]];
const subjects=[...new Set(rows.map(r=>r.subject))].sort();
const buttons=(target,labels,run)=>labels.forEach(label=>{const b=by('button',label);b.type='button';b.onclick=()=>{run(label);render();};$(target).append(b);});
buttons('subjects',['All subjects',...subjects],l=>subject=l==='All subjects'?'':l);
buttons('eras',eras.map(e=>e[0]),l=>era=l==='All eras'?'':l);
$('count').textContent=rows.length+' books';$('fieldCount').textContent=subjects.length+' subjects';
async function render(){
 const epoch=++searchEpoch;let failed=0;
 const q=$('query').value.trim().toLowerCase(), bounds=eras.find(e=>e[0]===era);
 if(q){
  const eligible=rows.filter(r=>(!subject||r.subject===subject)&&(!bounds||r.year>=bounds[1]&&r.year<=bounds[2]));
  $('summary').textContent='Searching book text…';
  for(let i=0;i<eligible.length&&epoch===searchEpoch;i+=5)await Promise.all(eligible.slice(i,i+5).map(r=>load(r).catch(()=>failed++)));
  if(epoch!==searchEpoch)return;
 }
 const results=[];
 for(const r of rows){
   if(subject&&r.subject!==subject||bounds&&(r.year<bounds[1]||r.year>bounds[2]))continue;
   let found=0, excerpt='';
   if(q&&!(r.title+' '+r.author+' '+r.subject+' '+r.year).toLowerCase().includes(q)){
     const chunks=text[r.id]||[];found=chunks.findIndex(c=>c.toLowerCase().includes(q))+1;
     if(!found)continue;
     const c=chunks[found-1], k=c.toLowerCase().indexOf(q);excerpt='…'+c.slice(Math.max(0,k-45),k+q.length+75).replace(/\s+/g,' ')+'…';
   }
   results.push([r,found,excerpt]);
 }
 for(const b of $('subjects').children)b.setAttribute('aria-pressed',String(b.textContent===(subject||'All subjects')));
 $('shelfTitle').textContent=subject||'Browse the shelves';$('summary').textContent=results.length+' matching '+(results.length===1?'book':'books')+(era?' · '+era:'')+(failed?' · '+failed+' texts unavailable':'');
 $('cards').replaceChildren(...results.map(([r,p,excerpt])=>{
  const b=by('button','');b.className='card';b.append(by('small',r.subject+' · '+(r.id==='10998'?'by '+r.year:r.year)),by('strong',r.title),by('span',r.author));if(excerpt){const x=by('p',excerpt);x.className='match';b.append(x);}b.onclick=()=>{location.hash='read/'+r.id+'/'+(p||1);};return b;
 }));
}
$('lookup').onsubmit=e=>{e.preventDefault();render();$('shelf').scrollIntoView();};
$('query').oninput=()=>{clearTimeout(timer);timer=setTimeout(render,200);};
async function route(){
 const epoch=++readEpoch;
 const [,id,num]=location.hash.slice(1).split('/');
 active=rows.find(r=>r.id===id);
 $('home').hidden=!!active;$('reader').hidden=!active;
 if(!active){render();return;}
 const chosen=active;$('body').textContent='Opening book…';$('download').removeAttribute('href');
 try{await load(chosen);}catch(e){if(epoch===readEpoch)$('body').textContent=e.message+'. Reopen to retry.';return;}
 if(epoch!==readEpoch)return;
 part=Math.max(1,Math.min(active.sections,Number(num)||1));const r=active;
 $('title').textContent=r.title;$('eyebrow').textContent=r.subject+' · '+(r.id==='10998'?'by '+r.year:r.year);
 $('edition').textContent=r.author+(r.edition_year?' · Edition: '+r.edition_year:'')+(r.note?' · '+r.note:'')+(r.edition_check?' '+r.edition_check:'')+' Reading sections are not printed pages.';
 $('part').replaceChildren(...Array.from({length:r.sections},(_,i)=>new Option('Section '+(i+1),i+1)));$('part').value=part;
 $('body').textContent=text[r.id]?.[part-1]||'Text not available.';
 const blob=new Blob([originals[r.id]||text[r.id].join('\n\n')],{type:'text/plain;charset=utf-8'});
 if($('download').href.startsWith('blob:'))URL.revokeObjectURL($('download').href);
 $('download').href=URL.createObjectURL(blob);$('download').download='pg'+r.id+'.txt';$('source').href=r.edition_source||r.source;
 $('prev').disabled=part===1;$('next').disabled=part===r.sections;window.scrollTo(0,0);
}
const go=i=>{location.hash='read/'+active.id+'/'+i;};
$('prev').onclick=()=>go(part-1);$('next').onclick=()=>go(part+1);$('part').onchange=e=>go(e.target.value);addEventListener('hashchange',route);route();
