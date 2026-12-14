(()=>{
 const $=id=>document.getElementById(id), make=(tag,txt='',cls='')=>Object.assign(document.createElement(tag),{textContent:txt,className:cls}); 
 const shell=$('screen-shelf'), source=document.querySelector('section.shelf'), dialog=$('screen-dialog'), body=$('screen-detail'), menu=$('screen-list'), feature=$('screen-feature'), featureNav=$('screen-feature-nav'), railHost=$('screen-rows');
 if(!shell||!dialog?.showModal||!source)return;
 const classic=document.querySelector('.category-browser');if(classic)source.after(classic);
 const cards=[...source.querySelectorAll('article[id]')], records=new Map(), count=$('results');
 const assets=$('screen-shelf').dataset.assetRoot||'./';
 const originals={"1228":"pg1228-historical.webp"};
 const coverIndex=window.ForgottenCensoredOriginals||{};
 const palette=[12,30,43,95,155,178,210,225,257,286,322];
 for(const card of cards){
  const title=card.querySelector('h2')?.textContent.trim(); if(!title)continue;
  const link=[...card.querySelectorAll('.links a')].find(a=>a.getAttribute('href')?.includes('#read/'));
  const pid=link?.getAttribute('href').match(/#read\/(\d+)\//)?.[1];
  records.set(card.id,{id:card.id,card,title,room:card.dataset.room,tag:card.dataset.sub,byline:card.querySelector('.byline')?.textContent.trim()||'',desc:card.querySelector('.byline + p')?.textContent.trim().replace(/^Summary:\s*/i,'')||'',mark:card.querySelector('.tag svg'),link,editionArt:coverIndex[card.id],art:originals[pid]||''});
 }
 if(!records.size)return;
 const roomCounts=new Map();for(const r of records.values())roomCounts.set(r.room,(roomCounts.get(r.room)||0)+1);
 const motion=matchMedia('(prefers-reduced-motion: reduce)'); let opener=null, currentCard=null, list=false;
 const button=(label,action,aria=label)=>{const n=make('button',label,'screen-btn');n.type='button';n.setAttribute('aria-label',aria);n.addEventListener('click',action);return n;};
 const poster=r=>{const p=make('span','','screen-cover');p.setAttribute('aria-hidden','true');let val=Array.from(r.room).reduce((v,c)=>v+c.charCodeAt(0),0);p.style.setProperty('--j',palette[val%palette.length]);p.append(make('small',r.room),make('b',r.title));if(r.mark)p.append(r.mark.cloneNode(true));p.append(make('small','Catalog jacket'));if(r.editionArt||r.art){const img=make('img');img.alt='';img.loading='lazy';img.decoding='async';img.src=r.editionArt?'./assets/censored-covers/'+r.editionArt.file:assets+'assets/covers/'+r.art;img.onerror=()=>img.remove();p.append(img);}return p;};
 function details(r,trigger){if(dialog.open)return;opener=trigger;currentCard=r.card;body.replaceChildren();if(r.editionArt){const a=r.editionArt,f=make('figure'),image=make('img'),caption=make('figcaption',a.edition+' · '+a.kind);image.src='./assets/censored-covers/'+a.file;image.alt=r.title+' — '+a.kind;image.style.cssText='display:block;max-width:min(100%,190px);max-height:255px;object-fit:contain';if(a.interpretation)caption.append(make('p',a.interpretation));if(a.source){try{const u=new URL(a.source);if(u.protocol==='https:'){const proof=make('a','Image source');proof.href=u.href;caption.append(' · ',proof);}}catch{}}f.append(image,caption);body.append(f);if(a.backFile){const rear=make('figure'),back=make('img'),label=make('figcaption','Matching back from the same copy');back.src='./assets/censored-covers/'+a.backFile;back.alt=r.title+' — matching back';back.style.cssText=image.style.cssText;if(a.backSource){try{const src=new URL(a.backSource);if(src.protocol==='https:'){const proof=make('a','Back image source');proof.href=src.href;label.append(' · ',proof)}}catch{}}rear.append(back,label);body.append(rear);}}body.append(currentCard);dialog.showModal();}
 dialog.addEventListener('close',()=>{if(currentCard){marker.replaceWith(currentCard);currentCard=null;}if(opener?.isConnected)opener.focus({preventScroll:true});});
 const marker=document.createComment('selected record returns here');
 function open(r,trigger){if(dialog.open)return;r.card.before(marker);details(r,trigger);}
 dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();}});
 const selection=()=>[...records.values()].filter(r=>!r.card.hidden);
 const categoryTool=window.ForgottenShelves;
 function coverButton(r){const b=make('button','','screen-book');b.type='button';b.setAttribute('aria-label',r.title+' — '+r.byline);b.append(poster(r),make('strong',r.title),make('small',r.byline));b.onclick=()=>open(r,b);return b;}
 const recHost=$('screen-recommendations');let recommendationTimer,recPaused=motion.matches;
 function renderRecommendations(renew=false){
  clearTimeout(recommendationTimer);if(!recHost)return;
  const active=Boolean($('query')?.value||$('department')?.value||$('subcategory')?.value||$('access')?.value||$('favorites-only')?.getAttribute('aria-pressed')==='true');
  recHost.hidden=list||active; if(recHost.hidden)return;
  const entries=[...records.values()], choices=categoryTool.picks(entries,'Censored recommendations',renew).slice(0,8);
  const row=make('section','','screen-row'),heading=make('h3','Recommended from the collection'),rail=make('div','','screen-rail'),nav=make('div','','screen-nav'),head=make('div','','screen-rowhead');
  rail.setAttribute('aria-label','Recommended books');rail.tabIndex=0;
  const more=button('New picks',()=>{renderRecommendations(true);recHost.querySelector('[data-new-picks]')?.focus({preventScroll:true});});more.dataset.newPicks='true';
  const pause=button(recPaused?'Play':'Pause',()=>{recPaused=!recPaused;renderRecommendations();recHost.querySelector('[data-rec-pause]')?.focus({preventScroll:true});},recPaused?'Play recommendation rotation':'Pause recommendation rotation');pause.dataset.recPause='true';
  const scroll=d=>rail.scrollBy({left:d*rail.clientWidth*.8,behavior:motion.matches?'auto':'smooth'});
  nav.append(more,pause,button('‹',()=>scroll(-1),'Previous recommended covers'),button('›',()=>scroll(1),'Next recommended covers'));head.append(heading,nav);rail.append(...choices.map(coverButton));row.append(head,rail);recHost.replaceChildren(row);
  function schedule(){if(!recPaused)recommendationTimer=setTimeout(()=>{const rect=recHost.getBoundingClientRect();if(!document.hidden&&!dialog.open&&!document.querySelector('#full-category')&&!recHost.contains(document.activeElement)&&!(matchMedia('(hover: hover)').matches&&recHost.matches(':hover'))&&rect.top<innerHeight&&rect.bottom>0)renderRecommendations(true);else schedule();},28000);}schedule();
 }
 function renderRows(){
  renderRecommendations();if(list)return;const groups=new Map();
  for(const r of selection()){if(!groups.has(r.room))groups.set(r.room,[]);groups.get(r.room).push(r);}
  const fragment=document.createDocumentFragment();
  for(const [room,entries] of groups){const wrap=make('section','','screen-row'),head=make('div','','screen-rowhead'),name=make('div'),rail=make('div','','screen-rail'),arrows=make('div','','screen-nav');
   const total=roomCounts.get(room)||entries.length;
   const countLabel=entries.length+' '+(entries.length===1?'entry':'entries')+(entries.length>categoryTool.limit?' · '+categoryTool.limit+' picks':'');
   name.append(make('h3',room),make('span',countLabel,'screen-small'));rail.tabIndex=0;rail.setAttribute('aria-label',room+' book covers');
   const scroll=d=>rail.scrollBy({left:d*rail.clientWidth*.82,behavior:motion.matches?'auto':'smooth'});
   const prev=button('‹',()=>scroll(-1),'Previous covers in '+room), next=button('›',()=>scroll(1),'Next covers in '+room);
   function check(){prev.disabled=rail.scrollLeft<3;next.disabled=rail.scrollWidth-rail.clientWidth-rail.scrollLeft<3;}
   const view=e=>categoryTool.open({label:room,items:entries,root:document.querySelector('main'),trigger:e.currentTarget,card:coverButton,qualifier:entries.length<total?' matching your filters':''});
   function render(refresh=false){rail.replaceChildren(...categoryTool.picks(entries,room,refresh).map(coverButton));if(entries.length>categoryTool.limit){const end=button('View all '+entries.length,view,'View all '+entries.length+' titles in '+room);end.classList.add('category-more-end');rail.append(end);}rail.scrollLeft=0;requestAnimationFrame(check);}
   if(entries.length>categoryTool.limit)arrows.append(button('View all',view,'View all titles in '+room));
   if(entries.length>1){const refresh=button('↻',()=>render(true),'Refresh picks in '+room);refresh.classList.add('category-refresh');refresh.title='Refresh picks';arrows.append(refresh);}
   arrows.append(prev,next);head.append(name,arrows);wrap.append(head,rail);rail.addEventListener('scroll',check,{passive:true});render();fragment.append(wrap);
  }
  if(!groups.size)fragment.append(make('p','No covers match those filters.','screen-empty'));railHost.replaceChildren(fragment);
 }
 function layout(isList){list=isList;source.hidden=!list;railHost.hidden=list;menu.textContent=list?'Switch to cover shelves':'Switch to list view';menu.setAttribute('aria-pressed',String(list));renderRows();}
 menu.onclick=()=>layout(!list);
 const featured=['darwin','doctor-zhivago','cia-cult-of-intelligence','snepp-decent-interval','shaffer-operation-dark-heart'].map(id=>records.get(id)).filter(Boolean);
 let index=0,paused=motion.matches,timer;
 function arm(){clearTimeout(timer);if(!paused&&featured.length>1)timer=setTimeout(()=>{const rect=feature.getBoundingClientRect();if(!document.hidden&&!dialog.open&&rect.top<innerHeight&&rect.bottom>0&&!$('screen-lead').contains(document.activeElement)&&!(matchMedia('(hover: hover)').matches&&feature.matches(':hover')))advance(1);else arm();},14000);}
 function renderFeature(){const r=featured[index];if(!r)return;const copy=make('div','','screen-meta');copy.append(make('p','Featured from the collection','kicker'),make('h2',r.title),make('p',r.byline,'screen-byline'),make('p',r.room+' · '+r.tag,'screen-access'));const desc=make('p',r.desc,'screen-desc'),actions=make('div','','screen-actions'),detailsBtn=button(r.link?'Book details':'Book details & sources',()=>open(r,detailsBtn));actions.append(detailsBtn);if(r.link){const a=make('a','Read book','screen-btn primary');a.href=r.link.href;actions.prepend(a);}feature.replaceChildren(copy,poster(r),desc,actions);position.textContent=(index+1)+' / '+featured.length;}
 function advance(d){index=(index+featured.length+d)%featured.length;renderFeature();arm();}
 const position=make('span','','screen-small'), toggle=button(paused?'Play':'Pause',()=>{paused=!paused;toggle.textContent=paused?'Play':'Pause';toggle.setAttribute('aria-label',paused?'Play featured rotation':'Pause featured rotation');arm();},paused?'Play featured rotation':'Pause featured rotation');
 featureNav.append(button('‹',()=>advance(-1),'Previous featured book'),position,button('›',()=>advance(1),'Next featured book'),toggle);
 if(featured.length){renderFeature();arm();}else $('screen-lead').hidden=true;
 let raf=0;new MutationObserver(()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{if(dialog.open&&currentCard&&!currentCard.hidden)return;if(!dialog.open)renderRows();});}).observe(count,{childList:true,characterData:true,subtree:true});
 dialog.addEventListener('close',()=>{if(opener&&!opener.isConnected)menu.focus();});
 function hash(){if(!location.hash)return;const r=records.get(location.hash.slice(1));if(r){if(dialog.open)dialog.close();for(const p of ['query','department','subcategory','access'])if($(p))$(p).value='';$('clear-filters')?.click();layout(true);requestAnimationFrame(()=>r.card.scrollIntoView({block:'start'}));}}
 window.addEventListener('hashchange',hash);document.body.classList.add('screen-ready');shell.hidden=false;$('screen-lead').hidden=!featured.length;layout(false);hash();
})();