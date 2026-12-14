const sections=[
 ['founding','Founding era','#d0b376'],
 ['expansion','Expansion','#cb9269'],
 ['world-power','Becoming a world power','#b1a3d2'],
 ['world-war-and-cold-war','World War II and the Cold War','#98bdd0'],
 ['modern','Modern era','#a2c4a4'],
 ['beyond-us','Beyond the United States','#d69596'],
 ['legal-reference','Legal Reference','#e4bf77']
];
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
const clean=s=>String(s??'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,' ').trim();
function link(label,href){
 try{
   const url=new URL(href,location.href);
   if(url.protocol!=='https:'&&url.origin!==location.origin)return null;
   const a=el('a',label);a.href=url.href;return a;
 }catch{return null;}
}
function date(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s||''))return s||'';const [y,m,d]=s.split('-').map(Number);return new Intl.DateTimeFormat('en-US',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(y,m-1,d)));}
const sourceName=r=>r.access==='scan'?'Open digitized scan':r.access==='record'?'Open source record':'Read source text';
let trigger=null;
function show(r,tile){
 trigger=tile;
 const body=$('record'), title=el('h2',r.title);title.id='detail-title';
 body.replaceChildren(el('p',r.era,'eyebrow'),title,el('p',r.author||r.parties,'parties'));
 const facts=[r.signed?'Signed: '+date(r.signed):null,r.effective?'In force: '+date(r.effective):null].filter(Boolean);if(facts.length)body.append(el('p',facts.join(' · '),'dates'));
 body.append(el('p',r.synopsis));
 if(r.edition_note||r.publisher)body.append(el('p',r.edition_note||r.publisher,'dates'));
 const toolbar=el('div',null,'actions');
 const links=[r.internal&&link('Read in the library',r.internal),link(r.internal?'Open archival source':sourceName(r),r.source)].filter(Boolean);
 if(r.transcript_source&&r.transcript_source!==r.source){const t=link('Open transcription',r.transcript_source);if(t)links.push(t);}
 toolbar.append(...links);body.append(toolbar);
 if(!r.internal)body.append(el('p','This entry opens the source edition. It is not an offline library download.','access-note'));
 if(r.editions?.length){
  const vols=el('div',null,'volume');for(const v of r.editions){const a=link(v.label||v.title||v.volume||'View edition',v.url||v.source);if(a)vols.append(a)}
  if(vols.children.length)body.append(vols);
 }
 $('detail').showModal();
}
$('detail').addEventListener('close',()=>trigger?.focus({preventScroll:true}));
$('detail').addEventListener('click',e=>{if(e.target===$('detail'))$('detail').close()});
function tile(r){
 const b=el('button',null,'tile');b.type='button';
 b.append(el('span',String(r.display_year||r.year),'tile-date'),el('strong',r.title,'tile-title'),el('span',r.author||r.parties,'tile-meta'));b.onclick=()=>show(r,b);return b;
}
try{
 const res=await fetch('./data/treaty-reference.json?v=1');if(!res.ok)throw Error('catalog');const rows=await res.json();
 function render(){
  const q=clean($('query').value).split(' ').filter(Boolean);let found=0;
  $('shelves').replaceChildren();
  for(const [id,label,color] of sections){
   const books=rows.filter(r=>r.era===label&&q.every(w=>clean([r.title,r.author,r.parties,r.year,r.display_year,...(r.aliases||[])].join(' ')).includes(w))).sort((a,b)=>a.year-b.year||a.title.localeCompare(b.title));
   if(!books.length)continue;found+=books.length;
   const shelf=el('section',null,'shelf');shelf.id=id;shelf.style.setProperty('--tone',color);
   const name=el('h2',label);name.id=id+'-heading';shelf.setAttribute('aria-labelledby',name.id);
   const rail=el('div',null,'rail');rail.tabIndex=0;rail.setAttribute('aria-label',label+' titles');
   rail.append(...books.map(tile));shelf.append(name,el('p',books.length+(books.length===1?' entry':' entries'),'count'),rail);$('shelves').append(shelf);
  }
  $('status').textContent=found?found+' '+(found===1?'entry':'entries'):'No matches. Try a title, year, or country.';
 }
 for(const [id,label] of sections){const item=el('option',label);item.value=id;$('section').append(item);}
 $('query').addEventListener('input',render);
 $('section').addEventListener('change',()=>{if($('section').value){$('query').value='';render();location.hash=$('section').value;$( $('section').value)?.scrollIntoView({block:'start'});}});
 render();
 let hash=location.hash.slice(1);
 if(hash){if($(hash))$(hash).scrollIntoView();else{const item=rows.find(r=>r.id===hash);if(item)show(item,null);}}
}catch(e){$('status').textContent='The treaty index could not load. Refresh to try again.';}
