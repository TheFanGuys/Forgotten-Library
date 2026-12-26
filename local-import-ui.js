import {inspect,local,EPUB_MAX,MB} from './local-books.js?v=1';

const mk=(t,txt,cls)=>{const n=document.createElement(t);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n};
const btn=(label,fn)=>{const n=mk('button',label,'btn btn-more');n.type='button';n.onclick=fn;return n};
export function localCard(m){
 return {id:'local-'+m.id,localId:m.id,title:m.title,author:m.author,year:m.year??null,subject:m.subject,sections:m.sections,localCover:m.cover,format:/\.pdf$/i.test(m.name)?'PDF':'EPUB',size:m.size,badge:'ON THIS DEVICE',synopsis:'Imported '+(/\.pdf$/i.test(m.name)?'PDF':'EPUB')+' · Full original saved on this device.'};
}
export const getLocalBooks=async()=> (await local.listEpubs()).map(localCard);
const rules=[
 ['Cooking',/cook|recipe|griddle|baking|cuisine|culinary|gastronom/],
 ['Medicine',/medical|medicine|herbal|remed|health|anatom|physician|clinical|healing|pharmac/],
 ['Nutrition',/nutrition|diet|vitamin|metabol/],
 ['Christianity & Religion',/bible|theolog|christian|scripture|religion|church|jesus/],
 ['Government & Law',/law|legal|constitution|politic|government/],
 ['Strategy & War',/military|warfare|battle|strategy/],
 ['World History',/history|historical|biograph|revolution/],
 ['Engineering',/engineer|electrical|mechanical|machinery|hvac/],
 ['Construction',/construction|carpentry|plumbing|building/],
 ['Botany & Gardening',/garden|botany|horticultur|plants/],
 ['Agriculture',/farm|agricultur|livestock/],
 ['Homesteading',/homestead|self.sufficien/],
 ['Business',/business|management|entrepreneur/],
 ['Economics',/economic|financial|finance/],
 ['Psychology',/psycholog|adhd|mental|behavior/],
 ['Science',/science|physics|chemistry|biolog/],
 ['Literature',/fiction|novel|poetry|literature/],
 ['Education',/education|teaching|learning/],
 ['Arts and crafts',/craft|sewing|woodwork/],
 ['Philosophy',/philosophy|ethics/],
 ['Personal development',/self.help|personal development/],
 ['Natural History',/wildlife|nature|natural history/]
];
export function suggest(info,name,shelves){
 const text=[...info.subjects,info.title,name].join(' ').toLowerCase();const hit=rules.find(([,r])=>r.test(text))?.[0];return shelves.includes(hit)?hit:'Reference';
}
function modal(title){
 const d=mk('dialog',null,'fl-import-dialog');d.setAttribute('aria-label',title);const h=mk('h2',title);d.append(h);document.body.append(d);d.addEventListener('close',()=>d.remove());return d;
}
function input(label,value,type='text'){
 const w=mk('label',label),n=mk('input');n.type=type;n.value=value??'';w.append(n);return [w,n];
}
async function fields(d,info,shelves){
 const [tl,t]=input('Title',info.title),[al,a]=input('Author',info.author),[yl,y]=input('Publication year (optional)',info.year??'','number');const sw=mk('label','Shelf'),select=mk('select');
 for(const name of shelves){const o=mk('option',name);o.value=name;select.append(o)}select.value=shelves.includes(info.subject)?info.subject:'Reference';sw.append(select);
 d.append(tl,al,sw,yl);return ()=>({title:t.value.trim(),author:a.value.trim(),subject:select.value,year:y.value.trim()&&Number.isFinite(+y.value)?+y.value:null});
}
export async function importDialog(shelves,onDone){
 const d=modal('Add books');const hint=mk('p','Choose EPUB or PDF files up to 700 MB each. Books are stored on this device, not uploaded to the public website. Review the suggested shelf before saving.');d.append(hint);
 const f=mk('input');f.type='file';f.multiple=true;f.accept='.epub,.pdf,application/epub+zip,application/pdf';f.setAttribute('aria-label','Choose EPUB or PDF files');d.append(f);
 const status=mk('p','Choose one or more files.','fl-import-status');status.setAttribute('role','status');d.append(status);
 const cancel=btn('Close',()=>d.close());d.append(cancel);let busy=false,added=0,errors=[];
 d.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
 f.onchange=async()=>{
  const files=Array.from(f.files||[]);if(!files.length||busy)return;
  f.disabled=true;cancel.disabled=true;busy=true;
  try{
   for(const file of files){
    let form;
    try{
     if(file.size>EPUB_MAX)throw Error('File exceeds 700 MB.');
     if((await local.listEpubs()).some(m=>m.name===file.name&&m.size===file.size)){status.textContent=file.name+' is already saved.';continue}
     status.textContent='Reading '+file.name+'…';const meta=await inspect(file);
     form=mk('section',null,'fl-import-fields');d.insertBefore(form,cancel);
     if(meta.cover){const img=mk('img');img.alt='Embedded book cover';img.src=meta.cover;form.append(img)}
     const year=/^\d{4}/.test(meta.date||'')?+meta.date.slice(0,4):null;
     const values=await fields(form,{...meta,subject:suggest(meta,file.name,shelves),year},shelves);
     const chosen=await new Promise(resolve=>{const actions=mk('div',null,'actions');
       const save=btn('Add to shelf',()=>{const v=values();if(!v.title){status.textContent='Enter a title.';return}resolve(v)});save.classList.add('btn-play');
       actions.append(save,btn('Skip file',()=>resolve(null)));form.append(actions);
     });
     form.remove();form=null;if(!chosen)continue;
     status.textContent='Saving '+chosen.title+'…';
     await local.keepEpub(file,{...chosen,sections:meta.sections,chapter:0,cover:meta.cover},n=>{status.textContent='Saving '+chosen.title+' · '+Math.round(n*100)+'%'});
     added++;status.textContent='Saved '+chosen.title+' in '+chosen.subject;
    }catch(e){form?.remove();errors.push(file.name+': '+e.message);status.textContent=errors.at(-1);await new Promise(r=>setTimeout(r,1500))}
   }
  }finally{busy=false;f.disabled=false;cancel.disabled=false;f.value='';status.textContent=added?added+' book'+(added===1?'':'s')+' added. Close to view shelves.'+(errors.length?' '+errors.join(' · '):''):errors.length?errors.join(' · '):status.textContent;}
 };
 d.addEventListener('close',()=>{if(added)onDone()});d.showModal();
}
export async function editDialog(b,shelves,onDone){
 const d=modal('Edit book details'),values=await fields(d,b,shelves),status=mk('p','','fl-import-status');d.append(status);
 const actions=mk('div',null,'actions');actions.append(btn('Save changes',async()=>{try{const v=values();if(!v.title)throw Error('Enter a title.');await local.editEpub(b.localId,v);d.close();onDone()}catch(e){status.textContent=e.message}}),btn('Cancel',()=>d.close()));d.append(actions);d.showModal();
}
export async function removeLocal(b){
 if(!confirm('Remove this saved copy from Forgotten Library? Your original file will not be changed.'))return false;
 const m=(await local.listEpubs()).find(x=>x.id===b.localId);if(m)await local.removeEpub(m);return true;
}
export async function exportLocal(b){
 const m=(await local.listEpubs()).find(x=>x.id===b.localId);if(!m)throw Error('Saved file not found');const f=await local.reopenEpub(m);const url=URL.createObjectURL(f),a=mk('a');a.href=url;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
