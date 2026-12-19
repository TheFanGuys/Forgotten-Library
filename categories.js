import {getLibrary} from './library.js?v=1';
import {readingPaths,collections} from './home-collections.js?v=5';
const b=window.LibraryBrowse, $=id=>document.getElementById(id);
const norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
const facet=(page,k,p)=>'./'+page+'.html#'+k+'?'+new URLSearchParams(p);
function item(list,title,href,details='',group=''){
 const li=document.createElement('li'),a=document.createElement('a'),s=document.createElement('span');
 s.textContent=title;if(details){const t=document.createElement('small');t.textContent=details;s.append(t)}
 a.href=href;a.append(s);li.append(a);list.append(li);li.dataset.find=norm([title,details,group].join(' '));
}
function group(id,title){
 const div=document.createElement('div'),h=document.createElement('h3'),list=document.createElement('ul');
 h.textContent=title;div.dataset.group='';div.append(h,list);$(id).append(div);return list;
}
const top=$('sections').querySelector('ul');
for(const [k,n] of [["home","Home"],["documents","Documents"],["censored","Censored"],["treaties","Treaties"],["studies","Studies"],["notes","Notes"],["offline","Offline Library"]])item(top,n,'./'+k+'.html','','Main sections');
item(top,'In the News','./documents.html#news','Source documents behind the headlines');
const paths=group('curated','Read with a purpose'), themed=group('curated','Themed book collections');
for(const r of readingPaths)item(paths,r.title,facet('home','collection',{id:r.key}),r.tagline,'Reading paths '+(r.key==='craft'?'craftsmanship DIY woodworking':''));
for(const r of collections)item(themed,r.title,facet('home','collection',{id:r.key}),r.tagline,'Curated lists '+(r.key==='craft'?'craftsmanship DIY woodworking':''));
for(const [page,label] of [['documents','Documents'],['censored','Censored & Controversial'],['treaties','Treaties & Legal Reference'],['studies','Studies']]){
 const topics=group('archive',label), picked=group('curated',label);
 for(const [id,name] of b[page]||[])item(topics,name,'./'+page+'.html#'+id,'',label);
 for(const r of window.ForgottenRows[page])item(picked,r.title,'./'+page+'.html#'+b.pickedId(page,r),r.tagline,label);
 if(page==='documents')item(picked,'Start with these','./documents.html#start');
 if(page==='studies'){item(picked,'Reports that changed the rules','./studies.html#start');item(picked,'Powerful, but not well known','./studies.html#little-known')}
 if(page==='treaties')item(picked,'How the U.S. map was drawn','./treaties.html#us-map');
 if(page==='censored'){item(topics,'Read free','./censored.html#read-free');item(topics,'My list','./censored.html#my-list');item(picked,'What changed between editions?','./censored.html#edition-changes')}
}
const eras=group('archive','Book shelves by era');
for(const [id,label,,years] of b.eras)item(eras,label,facet('home','era',{id}),years,'Book eras');
const failures=[];let pending=2;
function filter(){
 const words=norm($('filter').value.trim()).split(/\s+/).filter(Boolean);
 let n=0;
 for(const li of document.querySelectorAll('[data-find]')){li.hidden=!words.every(w=>li.dataset.find.includes(w));if(!li.hidden)n++}
 for(const g of document.querySelectorAll('[data-group],.dir section'))g.hidden=words.length>0&&!g.querySelector('li:not([hidden])');
 for(const a of document.querySelectorAll('.jump a'))a.hidden=$(a.hash.slice(1)).hidden;
 $('status').textContent=(words.length?(n?n+' matches.':'No matching categories or lists.'):'')+(pending?' Loading shelves…':'')+(failures.length?' Could not load '+failures.join(' and ')+'. Reload to retry.':'');
}
$('filter').addEventListener('input',filter);filter();
const sorted=m=>[...m].sort(([a],[b])=>a.localeCompare(b));
getLibrary().then(({books})=>{
 const counts=new Map();for(const v of books){const name=b.fold[(v.subject||'').toLowerCase()]||v.subject||'Other';counts.set(name,(counts.get(name)||0)+1)}
 for(const [name,n] of sorted(counts))item($('shelves').querySelector('ul'),name,facet('home','shelf',{name}),n.toLocaleString()+' books','Book shelves');
}).catch(()=>failures.push('book shelves')).finally(()=>{pending--;filter()});
fetch('./censored.html').then(r=>{if(!r.ok)throw Error();return r.text()}).then(html=>{
 const doc=new DOMParser().parseFromString(html,'text/html'),rooms=new Map();
 for(const v of doc.querySelectorAll('#entries article[id][data-room]')){
  const {room,sub}=v.dataset;
  if(!rooms.has(room))rooms.set(room,new Map());
  const m=rooms.get(room);if(sub)m.set(sub,1+(m.get(sub)||0));
 }
 if(!rooms.size)throw Error();
 const roomsList=group('archive','Censored categories');for(const [name,topics] of sorted(rooms)){
  item(roomsList,name,facet('censored','category',{name}),'','Censored');
  if(topics.size){const list=group('archive',name+' topics');for(const [topic,n] of sorted(topics))item(list,topic,facet('censored','category',{name,topic}),n+' titles',name+' Censored')}
 }
}).catch(()=>failures.push('Censored topics')).finally(()=>{pending--;filter()});