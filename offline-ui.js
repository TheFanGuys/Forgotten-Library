import {getLibrary,findBook} from './library.js?v=1';
import {saveBook,saveCard,getSaved,removeSaved,sweep} from './offline-store.js?v=twenties-25';
import {getLocalBooks} from './local-import-ui.js?v=1';
const $ = id => document.getElementById(id);
const e = (tag,text) => {const x=document.createElement(tag); if(text!=null)x.textContent=text; return x;};
const makeButton = (name,fn) => {const x=e('button',name);x.type='button';x.className='btn btn-more';x.onclick=fn;return x;};
const say = text => {$('message').textContent=text;};
$('preview').hidden = !/preview/i.test(location.pathname);
const ready = (async()=>{
  if (!('serviceWorker' in navigator)) throw Error('Offline reading is not supported in this browser.');
  if (!navigator.serviceWorker.controller) await navigator.serviceWorker.register('./offline-worker.js');
  else if (navigator.onLine) navigator.serviceWorker.register('./offline-worker.js').catch(()=>{});
  await Promise.race([navigator.serviceWorker.ready, new Promise((_,bad)=>setTimeout(()=>bad(Error('The offline reader could not finish setup. Reload while connected.')),20000))]);
})();
ready.catch(e=>say(e.message));
let timer, savedIds = new Set(), cur = 0, busy = false;
async function shelf() {
  const rows=(await sweep()).sort((a,b)=>b.saved-a.saved); savedIds=new Set(rows.map(r=>r.id)); $('empty').hidden=rows.length>0;
  const frag=document.createDocumentFragment();
  for (const {book,expires,bytes,id,card} of rows) {
    const row=e('li'), about=e('div'), read=e('a','Read offline');
    about.append(e('strong',book.title),e('small',[book.author,'Until '+new Date(expires).toLocaleString(),(bytes/1048576).toFixed(1)+' MB'].filter(Boolean).join(' · ')));
    read.className='btn btn-play';read.href=card?'./offline.html?view='+encodeURIComponent(id):'./read.html?offline=1#read/'+encodeURIComponent(id)+'/1';
    row.append(about,read,makeButton('Remove',async()=>{try{await removeSaved(id);await showCard();await shelf();search();say('Removed from this device.');}catch{say('Could not remove this copy. Try again.');}}));frag.append(row);
  }
  $('saved').replaceChildren(frag);clearTimeout(timer);
  if (rows.length) timer=setTimeout(()=>shelf().then(showCard).then(search).catch(()=>{}),Math.max(0,Math.min(...rows.map(x=>x.expires))-Date.now())+60);
}
async function save(b,btn) {
  if (busy) return;busy=true;btn.disabled=true;btn.textContent='Saving…';say('Downloading '+b.title+'…');
  try {
    await ready;await saveBook(b);await shelf();
    say('Saved for 14 days. Open it under Saved on this device.');
  } catch (e) {say(e.name==='QuotaExceededError'?'Not enough space. Remove a saved book first.':e.message);}
  finally {busy=false;btn.disabled=false;btn.textContent=savedIds.has(String(b.id))?'Save for 14 more days':'Save full text for 14 days';search();}
}
async function search(){
  const n=++cur, q=$('query').value.trim().toLocaleLowerCase();
  $('results').replaceChildren();
  if(q.length<2){$('result-note').textContent='Enter at least two characters.';return;}
  let books;try{({books}=await getLibrary());}catch{if(n===cur)$('result-note').textContent='Connect to the internet to search for new books.';return;}
  if (n!==cur)return; const words=q.split(/\s+/), found=books.filter(b=>!b.external && words.every(w=>(b.title+' '+(b.author||'')).toLocaleLowerCase().includes(w)));
  $('result-note').textContent=found.length? (found.length>50?'Showing the first 50. Narrow your search to see more.':found.length+' found.'): 'No matching books with in-site text.';
  for(const b of found.slice(0,50)){
    const row=e('li'), about=e('div'), already=savedIds.has(String(b.id));
    about.append(e('strong',b.title),e('small',b.author||''));const btn=makeButton(already?'Save for 14 more days':'Save for 14 days',()=>save(b,btn));btn.disabled=busy;row.append(about,btn);$('results').append(row);
  }
}
$('query').oninput=search;
const requested=new URLSearchParams(location.search).get('book');
const params=new URLSearchParams(location.search);
const entry=params.get('entry');
if(requested && /^[\w-]+$/.test(requested)){
 findBook(requested).then(book=>{
  if(!book || book.external){say('No hosted text to save for this title.');return;}
  const area=$('saved-card');area.hidden=false;area.replaceChildren(e('h2',book.title),e('p','Save the complete hosted text on this device.'));
  const button=makeButton('Save full text for 14 days',()=>save(book,button));area.append(button);
 }).catch(()=>say('Reconnect to find this text.'));
}
if(entry && /^(?:book|censored|studies|treaties):[\w-]{1,120}$/.test(entry) && params.get('title')){
 const card={id:entry.replace(':','--'), title:params.get('title').slice(0,400), by:(params.get('author')||'').slice(0,300), year:(params.get('year')||'').slice(0,30), shows:(params.get('summary')||'').slice(0,1250)};
 const area=$('saved-card');area.hidden=false;area.replaceChildren(e('h2',card.title),e('p','This saves the catalog card, not a copy of the publication.'));
 const button=makeButton('Save card for 14 days',async()=>{
  button.disabled=true;
  try{await ready;await saveCard(card);await shelf();say('Card saved for 14 days.');}
  catch(err){say(err.message||'Could not save this card.');}
  finally{button.disabled=false;}
 });area.append(button);
}
const record=new URLSearchParams(location.search).get('record');
const view=new URLSearchParams(location.search).get('view');
async function showCard(){
 if(!view?.startsWith('card:'))return;
 const area=$('saved-card');area.hidden=false;
 const b=await getSaved(view);area.replaceChildren();
 if(!b?.card){area.append(e('p','This offline card expired or was removed.'));return;}
 const c=b.card;
 area.append(e('h2',c.title),e('p',[c.kind,c.author,c.date].filter(Boolean).join(' · ')),e('p',c.summary));
 if(c.points.length){const list=e('ul');for(const point of c.points)list.append(e('li',point));area.append(list);}
 for(const v of [c.where,c.note])if(v)area.append(e('p',v));
 area.append(e('p','Saved card only. Linked sources were not downloaded.'));
}
if(record && /^[\w-]+$/.test(record)){
 fetch('./data/documents.json').then(r=>{if(!r.ok)throw Error();return r.json();}).then(d=>{
  const card=[...d.documents,...d.news].find(x=>x.id===record);if(!card)throw Error();
  const area=$('saved-card');area.hidden=false;area.append(e('h2',card.title),e('p','Save this card’s text, not its linked documents.'));
  const button=makeButton('Save card for 14 days',async()=>{
   button.disabled=true;
   try{await ready;await saveCard(card);await shelf();say('Card saved for 14 days.');}
   catch(err){say(err.message||'Could not save this card.');}
   finally{button.disabled=false;}
  });area.append(button);
 }).catch(()=>say('Reconnect to find this card.'));
}
showCard().catch(()=>say('Could not open this card.'));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)showCard().catch(()=>{});});
addEventListener('pageshow',()=>shelf().then(search).catch(()=>say('Device storage is unavailable.')));
addEventListener('online',search);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)shelf().then(search).catch(()=>{});});
shelf().then(search).catch(()=>say('Device storage is unavailable.'));

getLocalBooks().then(rows=>{if(!rows.length)return;$('local-imports').hidden=false;const groups=new Map();for(const b of rows){if(!groups.has(b.subject))groups.set(b.subject,[]);groups.get(b.subject).push(b)}for(const [name,books] of groups){const h=e('h3',name),ul=e('ul');for(const b of books){const li=e('li'),about=e('div'),read=e('a','Read offline');about.append(e('strong',b.title),e('small',[b.author,b.format].filter(Boolean).join(' · ')));read.className='btn btn-play';read.href='./local-read.html?id='+encodeURIComponent(b.localId);li.append(about,read);ul.append(li)}$('local-import-list').append(h,ul)}}).catch(()=>{});
