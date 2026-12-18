import {getLibrary,findBook} from './library.js?v=1';
import {saveBook,removeSaved,sweep} from './offline-store.js?v=2';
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
  for (const {book,expires,bytes,id} of rows) {
    const row=e('li'), about=e('div'), read=e('a','Read offline');
    about.append(e('strong',book.title),e('small',[book.author,'Until '+new Date(expires).toLocaleString(),(bytes/1048576).toFixed(1)+' MB'].filter(Boolean).join(' · ')));
    read.className='btn btn-play';read.href='./read.html?offline=1#read/'+encodeURIComponent(id)+'/1';
    row.append(about,read,makeButton('Remove',async()=>{try{await removeSaved(id);await shelf();search();say('Removed from this device.');}catch{say('Could not remove this copy. Try again.');}}));frag.append(row);
  }
  $('saved').replaceChildren(frag);clearTimeout(timer);
  if (rows.length) timer=setTimeout(()=>shelf().then(search).catch(()=>{}),Math.max(0,Math.min(...rows.map(x=>x.expires))-Date.now())+60);
}
async function save(b,btn) {
  if (busy) return;busy=true;btn.disabled=true;btn.textContent='Saving…';say('Downloading '+b.title+'…');
  try {
    await ready;await saveBook(b);await shelf();
    say('Saved for 14 days. Open it under Saved on this device.');
  } catch (e) {say(e.name==='QuotaExceededError'?'Not enough space. Remove a saved book first.':e.message);}
  finally {busy=false;search();}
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
if(requested)findBook(requested).then(b=>{if(b&&!$('query').value){$('query').value=b.title;search();}}).catch(()=>{});
addEventListener('pageshow',()=>shelf().then(search).catch(()=>say('Device storage is unavailable.')));
addEventListener('online',search);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)shelf().then(search).catch(()=>{});});
shelf().then(search).catch(()=>say('Device storage is unavailable.'));
