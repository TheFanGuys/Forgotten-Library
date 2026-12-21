import {getLibrary} from './library.js?v=1';
const $=id=>document.getElementById(id), size=40;
const norm=s=>(s||'').toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'');
$('preview').hidden=!/preview/i.test(location.pathname);
const query=new URLSearchParams(location.search); $('q').value=query.get('q')||'';
let records=[], byId=new Map(), page=0, hits=[];
async function shard(i){
 const r=await fetch('./data/pd-'+String(i).padStart(2,'0')+'.json.gz');
 if(!r.ok) throw Error('Collection file unavailable');
 return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();
}
function draw(){
 const out=$('results');out.replaceChildren();
 const pages=Math.max(1,Math.ceil(hits.length/size));
 $('status').textContent=hits.length.toLocaleString()+' editions';
 $('controls').hidden=pages<2;$('back').disabled=page===0;$('next').disabled=page>=pages-1;$('page').textContent=(page+1)+' / '+pages;
 const frag=document.createDocumentFragment();
 for(const {id,title,author,lang} of hits.slice(page*size,(page+1)*size)){
  const row=document.createElement('li'), info=document.createElement('div'), strong=document.createElement('strong'), meta=document.createElement('small'), a=document.createElement('a');
  const local=byId.get(String(id)); strong.textContent=title;meta.textContent=[author,lang,'Gutenberg #'+id].filter(Boolean).join(' · ');info.append(strong,meta);
  a.className='btn btn-more';a.textContent=local?'Read here':'Read at Gutenberg';a.href=local?'./read.html#read/'+id+'/1':'https://www.gutenberg.org/ebooks/'+id;row.append(info,a);frag.append(row);
 }
 out.append(frag);
}
function filter(){page=0; const words=norm($('q').value.trim()).split(/\s+/), l=$('language').value;hits=records.filter(x=>(!l||x.lang.split(';').includes(l))&&words.every(w=>x.key.includes(w)));draw();}
let timer;
(async()=>{
 const [rows,lib]=await Promise.all([Promise.all(Array.from({length:30},(_,i)=>shard(i))),getLibrary().catch(()=>null)]);
 byId=lib?.byId||new Map();
 records=rows.flat().map(([id,title,author,lang])=>({id,title,author,lang:lang||'',key:norm(title+' '+(author||'')+' '+id)}));
 if(records.length!==25087||new Set(records.map(x=>x.id)).size!==25087)throw Error('Collection check failed');
 $('q').oninput=()=>{clearTimeout(timer);timer=setTimeout(filter,100)};$('language').onchange=filter;
 $('back').onclick=()=>{if(page>0){page--;draw();$('status').scrollIntoView()}};$('next').onclick=()=>{if((page+1)*size<hits.length){page++;draw();$('status').scrollIntoView()}};
 filter();
})().catch(()=>{$('status').textContent='The collection could not load. Check your connection and reload.'});
