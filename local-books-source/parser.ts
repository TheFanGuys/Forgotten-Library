import {strFromU8} from 'fflate';
import {openArchive,MB,EPUB_MAX} from './epub-archive';
import * as local from './local-shelf';
type Meta=local.SavedEpub;
type Entry={meta:Meta,shelf:'local'};
const el=(tag:string,cls='',text='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;return e;};
const button=(label:string,fn:()=>any,cls='cb-btn')=>{const b=el('button',cls,label) as HTMLButtonElement;b.type='button';b.onclick=fn;return b;};
const byId=(id:string)=>document.getElementById(id)!;
const XML=(bytes:Uint8Array|undefined)=>{if(!bytes)throw Error('Missing EPUB content');const d=new DOMParser().parseFromString(strFromU8(bytes),'application/xml');if(d.querySelector('parsererror'))throw Error('Invalid EPUB XML');return d;};
const tags=(d:Document|Element,t:string)=>Array.from(d.getElementsByTagNameNS('*',t));
function resolve(base:string,href:string){href=href.trim();let raw=href.split(/[?#]/)[0];if(!raw)return base;if(/^[a-z][\w+.-]*:|^\/\/|^\\/i.test(raw))return '';try{raw=decodeURIComponent(raw)}catch{}const absolute=raw.startsWith('/');const parts=absolute?[]:base.split('/').slice(0,-1);for(const p of raw.split('/')){if(!p||p==='.')continue;if(p==='..'){if(!parts.length)return '';parts.pop()}else if(p.includes('\\'))return '';else parts.push(p)}return parts.join('/')}
type PDFBook={pdf:any,title:string,author:string,sections:string[],labels:Map<string,string>,cover:string,image:(p:string)=>Promise<Blob|null>,archive?:never};
let pdfLib:any;
async function pdfPage(pdf:any,n:number,scaleFactor:number){const page=await pdf.getPage(n),viewport=page.getViewport({scale:1}),scale=Math.min(2.4,scaleFactor/Math.max(viewport.width,viewport.height)),v=page.getViewport({scale});const canvas=document.createElement('canvas');canvas.width=Math.ceil(v.width);canvas.height=Math.ceil(v.height);await page.render({canvasContext:canvas.getContext('2d'),viewport:v}).promise;const b=await new Promise<Blob|null>(r=>canvas.toBlob(r,'image/png'));canvas.width=canvas.height=0;page.cleanup();return b}
async function readPDF(file:Blob):Promise<PDFBook>{if(file.size>EPUB_MAX)throw Error('Choose a PDF up to 700 MB.');if(!pdfLib){pdfLib=await import(new URL('local-reader/pdf.min.mjs',document.baseURI).href);pdfLib.GlobalWorkerOptions.workerSrc=new URL('local-reader/pdf.worker.min.mjs',document.baseURI).href}const initial=new Uint8Array(await file.slice(0,Math.min(65536,file.size)).arrayBuffer());const range=new pdfLib.PDFDataRangeTransport(file.size,initial,false);range.requestDataRange=(begin:number,end:number)=>{file.slice(begin,end).arrayBuffer().then(b=>range.onDataRange(begin,new Uint8Array(b))).catch(()=>range.abort())};const pdf=await pdfLib.getDocument({range,length:file.size,rangeChunkSize:65536,disableAutoFetch:true,disableStream:true,isEvalSupported:false,disableFontFace:false,useSystemFonts:true}).promise;const m=await pdf.getMetadata().catch(()=>({info:{}}));const title=m.info?.Title||((file as File).name||'Book').replace(/\.pdf$/i,''),author=m.info?.Author||'';const sections=Array.from({length:pdf.numPages},(_,i)=>String(i+1));return {pdf,title,author,sections,labels:new Map(),cover:'1',image:async n=>pdfPage(pdf,+n,520)}}
async function parseFile(file:File){return /\.pdf$/i.test(file.name)||file.type==='application/pdf'?readPDF(file):readBook(file)}
async function readBook(file:Blob){
 const archive=await openArchive(file);const mt=await archive.get('mimetype');if(!mt||strFromU8(mt).trim()!=='application/epub+zip')throw Error('Not a valid EPUB.');
 if(archive.has('META-INF/encryption.xml')){const d=XML(await archive.get('META-INF/encryption.xml'));if(tags(d,'EncryptedData').some(e=>!['http://www.idpf.org/2008/embedding','http://ns.adobe.com/pdf/enc#RC'].includes(tags(e,'EncryptionMethod')[0]?.getAttribute('Algorithm')||'')))throw Error('This EPUB cannot be decoded.')}
 const root=tags(XML(await archive.get('META-INF/container.xml')),'rootfile')[0]?.getAttribute('full-path');if(!root)throw Error('Missing EPUB package.');
 const d=XML(await archive.get(root)),title=tags(d,'title')[0]?.textContent?.trim()||'Untitled book',author=tags(d,'creator')[0]?.textContent?.trim()||'';
 const items=tags(d,'item'),manifest=new Map(items.map(i=>[i.getAttribute('id'),i])),byPath=new Map(items.map(i=>[resolve(root,i.getAttribute('href')||''),i]));
 const sections=tags(d,'itemref').map(ref=>{const i=manifest.get(ref.getAttribute('idref'));return i?resolve(root,i.getAttribute('href')||''):''});if(!sections.length||sections.length>2000||sections.some(p=>!p||!archive.has(p)))throw Error('EPUB reading order is incomplete or exceeds 2,000 sections.');
 const nav=items.find(i=>(i.getAttribute('properties')||'').split(/\s+/).includes('nav')),ncx=items.find(i=>i.getAttribute('media-type')==='application/x-dtbncx+xml');
 const labels=new Map<string,string>();
 try{
  if(nav){const p=resolve(root,nav.getAttribute('href')||'');const navDoc=XML(await archive.get(p));const toc=tags(navDoc,'nav').find(n=>Array.from(n.attributes).some(a=>a.localName==='type'&&a.value.includes('toc')))||navDoc.documentElement;for(const l of tags(toc,'a')){const h=resolve(p,l.getAttribute('href')||'');if(h&&!labels.has(h))labels.set(h,l.textContent?.trim()||'');}}
  else if(ncx){const p=resolve(root,ncx.getAttribute('href')||'');for(const n of tags(XML(await archive.get(p)),'navPoint')){const h=resolve(p,tags(n,'content')[0]?.getAttribute('src')||'');if(h&&!labels.has(h))labels.set(h,tags(n,'text')[0]?.textContent?.trim()||'');}}
 }catch{}
 const coverItem=items.find(i=>(i.getAttribute('properties')||'').split(/\s+/).includes('cover-image'))||manifest.get(tags(d,'meta').find(m=>m.getAttribute('name')==='cover')?.getAttribute('content')||'');
 const cover=coverItem?resolve(root,coverItem.getAttribute('href')||''):resolve(root,items.find(i=>/(^|[/-])cover[_.-]/i.test(i.getAttribute('href')||'')&&/^image\//.test(i.getAttribute('media-type')||''))?.getAttribute('href')||'');
 const names=archive.names(),folded=new Map<string,string|null>();for(const n of names){const lower=n.toLowerCase();folded.set(lower,folded.has(lower)?null:n)}
 function locate(p:string){if(!p)return '';if(archive.has(p))return p;const encoded=p.split('/').map(encodeURIComponent).join('/');if(archive.has(encoded))return encoded;return folded.get(p.toLowerCase())||''}
 const imageMime=(p:string)=>{const m=(byPath.get(p)?.getAttribute('media-type')||'').toLowerCase().split(';')[0];return /^image\/(jpeg|jpg|png|gif|webp|svg\+xml|avif|bmp|heic|heif|tiff)$/.test(m)?m.replace('image/jpg','image/jpeg'):({jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',gif:'image/gif',webp:'image/webp',svg:'image/svg+xml',avif:'image/avif',bmp:'image/bmp',heic:'image/heic',heif:'image/heif',tif:'image/tiff',tiff:'image/tiff'} as Record<string,string>)[p.split('.').pop()?.toLowerCase()||'']};
 function dataImage(ref:string){const m=/^data:(image\/(?:png|jpeg|gif|webp|avif|bmp|svg\+xml));base64,([a-z0-9+/=\s]+)$/i.exec(ref);if(!m||m[2].length>44*MB)return null;const raw=atob(m[2].replace(/\s/g,''));return new Blob([Uint8Array.from(raw,c=>c.charCodeAt(0))],{type:m[1]})}
 async function sourceImage(base:string,ref:string){if(/^data:/i.test(ref))return dataImage(ref);return image(resolve(base,ref))}

 async function image(p:string){p=locate(p);const mime=imageMime(p);if(!mime||!p)return null;const bytes=await archive.get(p);return bytes?new Blob([bytes],{type:mime}):null}
 async function svgImage(svg:Element,base:string){const clone=svg.cloneNode(true) as Element;for(const n of Array.from(clone.querySelectorAll('script,foreignObject,iframe,object,embed,style,link')))n.remove();
 for(const n of [clone,...Array.from(clone.querySelectorAll('*'))])for(const a of Array.from(n.attributes)){if(/^on/i.test(a.name)||a.localName==='style'||/url\s*\(/i.test(a.value))n.removeAttributeNode(a);else if(a.localName==='href'){if(a.value.startsWith('#'))continue;const b=await sourceImage(base,a.value).catch(()=>null);if(b&&b.type!=='image/svg+xml'){const data=await new Promise<string>((ok,no)=>{const f=new FileReader();f.onload=()=>ok(String(f.result));f.onerror=no;f.readAsDataURL(b)});n.setAttributeNS(a.namespaceURI,a.name,data)}else n.removeAttributeNode(a)}}
 if(!clone.getAttribute('xmlns'))clone.setAttribute('xmlns','http://www.w3.org/2000/svg');
 return new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml'})}

 return {archive,title,author,sections,labels,cover,image,sourceImage,svgImage,subjects:tags(d,'subject').map(x=>x.textContent||''),date:tags(d,'date')[0]?.textContent||''};
}

export {parseFile,local,EPUB_MAX,MB,resolve,pdfPage,readBook};
export async function inspect(file:File){
 const p=await parseFile(file);
 try {
 let cover='';
 if(p.cover)try{const b=await p.image(p.cover);if(b){const u=URL.createObjectURL(b);try{const im=new Image();im.src=u;await im.decode();const c=document.createElement('canvas');const k=Math.min(1,480/im.naturalWidth,720/im.naturalHeight);c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));c.getContext('2d')!.drawImage(im,0,0,c.width,c.height);cover=c.toDataURL('image/jpeg',.79);c.width=c.height=0;}finally{URL.revokeObjectURL(u)}}}catch{}
 return {title:p.title,author:p.author,sections:p.sections.length,cover,subjects:'subjects' in p?p.subjects:[],date:'date' in p?p.date:''};
 }finally{if('pdf' in p)await p.pdf.destroy()}
}
