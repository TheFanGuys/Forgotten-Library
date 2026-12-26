import {createBook} from '../local-reader/book-view.js';
import {strFromU8} from 'fflate';
import {parseFile,local,MB,resolve,pdfPage,readBook} from './parser';
type Meta=Awaited<ReturnType<typeof local.listEpubs>>[number];
type Entry={meta:Meta,shelf:'local'};
type PDFBook=any;
const el=(tag:string,cls='',text='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;return e;};
const button=(label:string,fn:()=>any,cls='cb-btn')=>{const b=el('button',cls,label) as HTMLButtonElement;b.type='button';b.onclick=fn;return b;};
const byId=(id:string)=>document.getElementById(id)!;
const XML=(bytes:Uint8Array|undefined)=>{if(!bytes)throw Error('Missing EPUB content');const d=new DOMParser().parseFromString(strFromU8(bytes),'application/xml');if(d.querySelector('parsererror'))throw Error('Invalid EPUB XML');return d;};
const tags=(d:Document|Element,t:string)=>Array.from(d.getElementsByTagNameNS('*',t));
const params=new URLSearchParams(location.search);const bookId=params.get('id')||'';
const backHref=navigator.onLine?'./home.html#book/'+encodeURIComponent('local-'+bookId):'./offline.html';
let entries:Entry[]=[],active:Entry|null=null,book:Awaited<ReturnType<typeof readBook>>|PDFBook|null=null,current=0,renderToken=0,urls:string[]=[];
function clearUrls(){for(const u of urls)URL.revokeObjectURL(u);urls=[];}
function blobURL(b:Blob){const u=URL.createObjectURL(b);urls.push(u);return u;}
const screen=el('div','screen cb-reading');screen.id='screenCookbooks';
const status=el('p','cb-status');status.setAttribute('role','status');
const shelf=el('section');shelf.hidden=true;const reader=el('section','cb-reader');screen.append(status,shelf,reader);document.body.append(screen);
const readerMain=el('div','r-main'),stage=el('div','b-stage'),pageWin=el('div','b-window'),flow=el('div','b-flow'),head=el('section','r-head'),body=el('article','r-text cb-pages');head.hidden=true;flow.append(head,body);pageWin.append(flow);stage.append(pageWin);readerMain.append(stage);reader.append(readerMain);
const bookTitle=el('div','r-name'),bookAuthor=el('span'),chapterSelect=el('select') as HTMLSelectElement,readInfo=el('span'),sectionStatus=el('small');
chapterSelect.setAttribute('aria-label','Choose book section');chapterSelect.onchange=()=>void readChapter(+chapterSelect.value);
const rTop=el('header','r-top'),rRow=el('div','r-row'),leftPill=el('div','r-pill'),rightPill=el('div','r-pill');
leftPill.append(button('‹ Books',()=>{location.href=backHref},'cb-back'));
const lampOpen=button('☀ 80%',()=>{},'cb-lamp-button');lampOpen.setAttribute('aria-label','Lamp, desk and zoom');const textBtn=button('Aa',()=>{},'cb-textbtn');textBtn.setAttribute('aria-label','Text size and colors');
const exportBtn=button('↓',async()=>{if(!active)return;try{const f=await (local).reopenEpub(active.meta);const u=URL.createObjectURL(f),a=document.createElement('a');a.href=u;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),60000)}catch(e){status.textContent=String((e as Error).message)}},'cb-export');exportBtn.setAttribute('aria-label','Save complete book');
rightPill.append(lampOpen,textBtn,exportBtn);rRow.append(leftPill,bookTitle,rightPill);rTop.append(rRow);reader.append(rTop);
const footer=el('nav','r-bar'),dock=el('div','r-dock'),pick=el('label','r-pick'),label=el('span');pick.append(label,chapterSelect);label.append(readInfo,sectionStatus);
const prev=button('‹ Previous',()=>view.turn(-1)),next=button('Next ›',()=>view.turn(1));dock.append(prev,pick,next);footer.append(dock);reader.append(footer);
const Marks=(window as any).ReaderMarks;
let settings={lamp:{b:80,w:55,x:43,style:'bronze'},zoom:.88,font:17,paper:'aged'};
try{const x=JSON.parse(localStorage.getItem('fl-import-book-reader-v2')||'null');if(x){settings={...settings,...x};settings.zoom=Math.max(.36,Math.min(2.6,Number(settings.zoom)||.88));settings.font=Math.max(14,Math.min(28,Number(settings.font)||17));if(!['aged','white','night'].includes(settings.paper))settings.paper='aged'}}catch{}
function saveSettings(){try{localStorage.setItem('fl-import-book-reader-v2',JSON.stringify(settings))}catch{}}
const panel=el('div','cb-real-panel'),typePanel=el('div','cb-real-panel cb-typemenu');reader.append(panel,typePanel);const setLamp=Marks.createLamp(readerMain);
let view:any;let loading=false,loaded=false;let requestedSection=-1;
function updatePage({leaf,last,leaves,spot}:any){if(loading)return;readInfo.textContent=leaves>1?'Page '+(leaf+1)+(last>leaf+1?'–'+last:'')+' / '+leaves:'Page '+(current+1);sectionStatus.textContent=book?'Section '+(current+1)+' / '+book.sections.length:'';prev.disabled=!view?.can(-1);next.disabled=!view?.can(1);if(active){try{localStorage.setItem('fl-import-book:'+active.shelf+':'+active.meta.id,String(current));localStorage.setItem('fl-import-book-spot:'+active.shelf+':'+active.meta.id+':'+current,String(spot||0))}catch{}}}
view=createBook({main:readerMain,stage,body,head,go:(n:number)=>void readChapter(n-1),onLeaf:updatePage,canTurn:()=>!loading&&loaded,art:'reader-art/',onZoom:(z:number)=>{settings.zoom=z;saveSettings();lampBox.showZoom?.()},folio:(i:number)=>String(i+1)});
const lit=(v:any)=>{setLamp(v);lampOpen.textContent='☀ '+Math.round(v.b)+'%';settings.lamp=v;saveSettings()};
const lampBox=Marks.lampPanel(settings.lamp,lit,{get:()=>view.zoom,set:(z:number)=>view.zoomTo(z)});panel.append(lampBox);Marks.popover(lampOpen,panel);setLamp.touch(lampBox);lit(lampBox.value);
const typeLabel=el('label','','Text size'),fontSlider=el('input') as HTMLInputElement;fontSlider.type='range';fontSlider.min='14';fontSlider.max='28';fontSlider.value=String(settings.font);fontSlider.setAttribute('aria-label','Text size');typeLabel.append(fontSlider);typePanel.append(typeLabel);
const papers=el('div','cb-papers');for(const [v,name] of [['aged','Cream'],['white','White'],['night','Night']]){const b=button(name,()=>{settings.paper=v;applyType()},'cb-btn');b.dataset.paper=v;papers.append(b)}typePanel.append(papers);fontSlider.oninput=()=>{settings.font=+fontSlider.value;applyType()};Marks.popover(textBtn,typePanel);
function applyType(){document.documentElement.dataset.paper=settings.paper;readerMain.style.setProperty('--fs',settings.font+'px');for(const b of papers.children)b.setAttribute('aria-pressed',String((b as HTMLElement).dataset.paper===settings.paper));fontSlider.value=String(settings.font);saveSettings();if(view.on&&!loading)view.refresh()}
function stopReader(){loading=false;loaded=false;requestedSection=-1;view.use(false);screen.classList.remove('cb-reading');chapterSelect.disabled=false;delete document.documentElement.dataset.paper;panel.hidden=true;typePanel.hidden=true;body.replaceChildren()}
function startReader(){screen.classList.add('cb-reading');applyType();view.use(true);view.zoomTo(innerWidth<600&&settings.zoom<.74?Math.min(settings.zoom,.46):settings.zoom,true);lampBox.showZoom?.();lit(lampBox.value)}
document.addEventListener('keydown',e=>{if(!view.on||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||e.target instanceof HTMLButtonElement)return;if(e.key==='ArrowRight'){e.preventDefault();view.turn(1)}else if(e.key==='ArrowLeft'){e.preventDefault();view.turn(-1)}});
async function openBook(e:Entry){let tok=++renderToken;status.textContent='Opening '+e.meta.title+'…';try{const f=await (local).reopenEpub(e.meta);const p=await parseFile(f);if(tok!==renderToken){if('pdf' in p)await p.pdf.destroy();return}active=e;book=p;shelf.hidden=true;reader.hidden=false;startReader();bookTitle.textContent=e.meta.title;bookAuthor.textContent=e.meta.author;chapterSelect.replaceChildren();p.sections.forEach((path,i)=>{const o=el('option','',String(i+1)+'. '+(p.labels.get(path)||'Section '+(i+1))) as HTMLOptionElement;o.value=String(i);chapterSelect.append(o)});let resume=0;try{resume=+(localStorage.getItem('fl-import-book:'+e.shelf+':'+e.meta.id)||'0')}catch{}await readChapter(Math.max(0,Math.min(p.sections.length-1,resume||0)))}catch(err){if(tok===renderToken)status.textContent=(err as Error).message}}
const allowed=new Set('p h1 h2 h3 h4 h5 h6 div span section article header footer aside blockquote pre code em strong b i u s sub sup small br hr ul ol li dl dt dd table thead tbody tfoot tr th td caption figure figcaption img a abbr cite q mark'.split(' '));
const blocked=new Set('script style iframe embed audio video form input button link meta head noscript'.split(' '));
async function readChapter(i:number){const p=book,e=active;if(!p||!e||i<0||i>=p.sections.length||loading)return;
 const tok=++renderToken;loading=true;requestedSection=i;view.pause();chapterSelect.disabled=true;prev.disabled=true;next.disabled=true;status.textContent='Preparing section '+(i+1)+' of '+p.sections.length+'…';
 const freshUrls:string[]=[];const stagedUrl=(b:Blob)=>{const u=URL.createObjectURL(b);freshUrls.push(u);return u};
 const discard=()=>freshUrls.forEach(u=>URL.revokeObjectURL(u));
 function commit(content:Node,spot:number,message=''){if(tok!==renderToken){discard();return false}const old=urls;urls=freshUrls;body.replaceChildren(content);current=i;chapterSelect.value=String(i);chapterSelect.disabled=false;loading=false;loaded=true;requestedSection=-1;status.textContent=message;view.show({page:i+1,total:p!.sections.length,title:p!.title,spot});old.forEach(u=>URL.revokeObjectURL(u));return true}
 function fail(err:unknown){discard();if(tok!==renderToken)return;loading=false;requestedSection=-1;chapterSelect.disabled=false;chapterSelect.value=String(current);status.textContent='Section '+(i+1)+' could not load. '+(err as Error).message;prev.disabled=!loaded||!view.can(-1);next.disabled=!loaded||!view.can(1);if(!loaded){const retry=button('Retry section',()=>void readChapter(i));status.append(' ',retry)}}
 let imageBytes=0,found=0,missing=0;const href=p.sections[i],frag=document.createDocumentFragment();
 try{
 if('pdf' in p){const blob=await pdfPage(p.pdf,i+1,1600);if(tok!==renderToken){discard();return}if(!blob)throw Error('PDF page could not be rendered.');const image=new Image();image.alt='Original PDF page '+(i+1);image.src=stagedUrl(blob);await image.decode();const figure=el('figure','cb-pdfpage');figure.append(image);commit(figure,0);return}
 const bytes=await p.archive!.get(href);const doc=XML(bytes);const source=tags(doc,'body')[0]||doc.documentElement;
 const backgroundMap=new Map<Element,{ref:string;base:string}>();
 async function collectCSS(css:string,base:string){for(const m of css.matchAll(/([^{}]+)\{([^{}]*?background(?:-image)?\s*:[^{}]*?url\(\s*['"]?([^)'"]+)['"]?\s*\)[^{}]*)\}/gi)){try{for(const target of Array.from(source.querySelectorAll(m[1].trim()))){if(!target.querySelector('img,image,svg'))backgroundMap.set(target,{ref:m[3].trim(),base})}}catch{}}}
 for(const css of tags(doc,'style'))await collectCSS(css.textContent||'',href);
 for(const link of tags(doc,'link').filter(x=>(x.getAttribute('rel')||'').includes('stylesheet'))){const path=resolve(href,link.getAttribute('href')||'');try{const b=await p.archive!.get(path);if(b)await collectCSS(strFromU8(b),path)}catch{}}

 async function walk(n:Node,parent:Node){if(tok!==renderToken)return;if(n.nodeType===3){parent.appendChild(document.createTextNode(n.textContent||''));return}if(n.nodeType!==1)return;const src=n as Element,t=src.localName.toLowerCase();if(blocked.has(t))return;
 async function addImage(ref:string,inline?:Element,base=href){found++;status.textContent='Preparing section '+(i+1)+' · picture '+found;try{const ep=p as Awaited<ReturnType<typeof readBook>>;const blob=inline?await ep.svgImage(inline,href):await ep.sourceImage(base,ref);if(!blob)throw Error('Missing image');if(tok!==renderToken)return;const url=URL.createObjectURL(blob);const im=new Image();im.alt=src.getAttribute('alt')||src.getAttribute('title')||'';im.src=url;
 try{await im.decode();if(tok!==renderToken)return;if(!im.naturalWidth||!im.naturalHeight)throw Error('Image cannot be decoded');
 // Downsample huge original photos per image to keep the mobile reading session responsive.
 const max=1800,k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight));let output=blob;
 if(k<1||blob.size>3*MB){const c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));const ctx=c.getContext('2d')!;ctx.drawImage(im,0,0,c.width,c.height);output=await new Promise<Blob>((ok)=>c.toBlob(b=>ok(b||blob),'image/webp',.88));c.width=c.height=0}
 if(tok!==renderToken)return;
 imageBytes+=output.size;if(imageBytes>96*MB)throw Error('Illustration memory limit');const target=new Image();target.alt=im.alt;target.src=stagedUrl(output);await target.decode();if(tok!==renderToken)return;target.width=target.naturalWidth;target.height=target.naturalHeight;const fig=el('figure','cb-epub-photo');fig.append(target);parent.appendChild(fig);
 }finally{URL.revokeObjectURL(url)}
 }catch(err){if(tok!==renderToken)return;missing++;const n=el('p','cb-image-note',src.getAttribute('alt')||'Illustration could not be displayed');parent.appendChild(n)}}
 if(t==='img'||t==='image'||t==='object'){const ref=src.getAttribute('data-src')||src.getAttribute('data-original')||src.getAttribute('src')||src.getAttribute('href')||src.getAttributeNS('http://www.w3.org/1999/xlink','href')||src.getAttribute('data')||((src.getAttribute('srcset')||'').split(',')[0].trim().split(/\s+/)[0])||((src.parentElement?.localName==='picture'?src.parentElement.querySelector('source[srcset]')?.getAttribute('srcset'):'')||'').split(',')[0].trim().split(/\s+/)[0];if(ref){await addImage(ref);return}if(t!=='object')return}
 if(t==='svg'){await addImage('',src);return}
 const background=/(?:background(?:-image)?\s*:[^;]*?)url\(\s*['"]?([^)'"]+)['"]?\s*\)/i.exec(src.getAttribute('style')||'');if(background)await addImage(background[1].trim());else{const bg=backgroundMap.get(src);if(bg)await addImage(bg.ref,undefined,bg.base)}

 const out=allowed.has(t)?el(t):el('div');const id=src.getAttribute('id');if(id)out.id='cb-page-'+id;
 if(t==='a'){const link=src.getAttribute('href')||'';const idx=p!.sections.indexOf(resolve(href,link));if(idx>=0){(out as HTMLAnchorElement).href='#';out.onclick=async ev=>{ev.preventDefault();await readChapter(idx);const anchor=link.split('#')[1];if(anchor){const target=document.getElementById('cb-page-'+anchor);if(target)view.reveal(target)}}}}
 if(t==='td'||t==='th'){for(const attr of ['colspan','rowspan']){const v=+String(src.getAttribute(attr)||'1');if(v>=1&&v<=100)out.setAttribute(attr,String(v))}}
 if(t==='ol'){const start=src.getAttribute('start');if(start&&/^\d+$/.test(start))out.setAttribute('start',start)}
 parent.appendChild(out);for(const child of Array.from(src.childNodes))await walk(child,out);
 }
 for(const n of Array.from(source.childNodes))await walk(n,frag);
 if(tok!==renderToken){discard();return}
 // Empty publisher spacer sections are skipped. Do not silently skip a failed image.
 const hasContent=!!frag.textContent?.trim()||!!frag.querySelector('img,svg,canvas');
 if(!hasContent){discard();loading=false;requestedSection=-1;const dir=loaded&&i<current?-1:1;const n=i+dir;
 if(n>=0&&n<p.sections.length){void readChapter(n);return}
 status.textContent='End of book.';chapterSelect.disabled=false;chapterSelect.value=String(current);if(loaded){prev.disabled=!view.can(-1);next.disabled=true}else{body.replaceChildren(el('p','','No readable content in this section.'));loaded=true;view.show({page:i+1,total:p.sections.length,title:p.title})}return}
 const heading=frag.querySelector('h1,h2,h3')?.textContent?.trim();if(heading&&!p.labels.has(href))chapterSelect.options[i].textContent=(i+1)+'. '+heading;let spot=0;try{spot=+(localStorage.getItem('fl-import-book-spot:'+e.shelf+':'+e.meta.id+':'+i)||0)}catch{}
 commit(frag,spot,missing?missing+' of '+found+' illustrations could not display; original EPUB unchanged.':'');
 }catch(err){fail(err)}

}

(async()=>{try{status.textContent='Opening saved book…';const m=(await local.listEpubs()).find(x=>x.id===bookId);if(!m)throw Error('This imported book is not stored on this device.');await openBook({meta:m,shelf:'local'});}catch(e){status.textContent=String((e as Error).message);}})();
