import {getDocument, GlobalWorkerOptions} from './pdf.mjs';
GlobalWorkerOptions.workerSrc=new URL('./pdf.worker.mjs',import.meta.url).href;
const $=x=>document.getElementById(x), stage=$('stage'), input=$('page'), status=$('status');
const url=new URL(location.href), en=url.searchParams.get('lang')==='en';
const msg=(ar,eng)=>en?eng:ar;
if(en){document.documentElement.lang='en';document.documentElement.dir='ltr';
  document.title='Madinah Mushaf | Hafs';
  const text={home:'< Back',title:'Madinah Mushaf',edition:'Hafs from Asim · King Fahd Complex pages',prev:'Previous',next:'Next','page-label':'Page',go:'Go',zoom:'Zoom ×2',retry:'Retry',source:'Source and rights: King Fahd Complex',disclaimer:'This app is independent and is not issued by the Complex.'};
  for(const [id,value] of Object.entries(text))$(id).textContent=value;
  document.querySelector('nav').setAttribute('aria-label','Page navigation');
}
const manifest=()=>fetch('./manifest.json').then(r=>{if(!r.ok)throw Error('manifest');return r.json()});
const indexData=()=>fetch('../index-data.json').then(r=>{if(!r.ok)throw Error('index');return r.json()});
let IDX=null;indexData().then(d=>{IDX=d;fillIndex();syncIndex(current)}).catch(()=>{});
function fillIndex(){const ss=$('surah-sel'),js=$('juz-sel'),ss2=$('surah-sel2');if(!ss||!js)return;
 ss.replaceChildren(new Option(msg('كل السور','All surahs'),''));
 IDX.surahPages.forEach((p,i)=>{ss.append(new Option(`${i+1}. ${IDX.surahNames[i]} · ${msg('ص','p.')} ${p}`,p));if(ss2)ss2.append(new Option(`${i+1}. ${IDX.surahNames[i]}`,String(i+1)))});
 js.replaceChildren(new Option(msg('كل الأجزاء','All ajzā’'),''));
 IDX.juzPages.forEach((p,i)=>js.append(new Option(`${msg('الجزء','Juz’')} ${i+1} · ${msg('ص','p.')} ${p}`,p)));
}
function surahOf(n){if(!IDX)return 0;let s=0;for(let i=0;i<114;i++)if(IDX.surahPages[i]<=n)s=i+1;return s}
function syncIndex(n){if(!IDX)return;const ss=$('surah-sel'),js=$('juz-sel');if(!ss||!js)return;
 const s=surahOf(n);ss.value=s?String(IDX.surahPages[s-1]):'';
 let j=0;for(let i=0;i<30;i++)if(IDX.juzPages[i]<=n)j=i+1;
 js.value=j?String(IDX.juzPages[j-1]):'';}
let manifestResult,current=1,seq=0,controller;
const lastKey='mushaf-ibada.hafs.lastPage',hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const viewKey='mushaf-ibada.hafs.visited',bookmarkKey='mushaf-ibada.hafs.bookmarks';
function recallPages(k){try{return (JSON.parse(localStorage.getItem(k))??[]).filter(n=>Number.isInteger(n)&&n>=1&&n<=604)}catch{return[]}}
function savePages(k,ns){try{localStorage.setItem(k,JSON.stringify([...new Set(ns)].sort((a,b)=>a-b)))}catch{}}
function refreshSaved(){
 const pages=recallPages(bookmarkKey),select=$('saved-pages');select.replaceChildren(new Option(msg('اختر صفحة','Choose a page'),''));
 for(const n of pages)select.append(new Option(String(n),n));
 $('save-page').textContent=pages.includes(current)?msg('أزل علامة الصفحة','Remove page bookmark'):msg('احفظ الصفحة','Bookmark page');
 $('read-count').textContent=msg(`الصفحات المفتوحة: ${recallPages(viewKey).length} من 604`,`Pages opened: ${recallPages(viewKey).length} of 604`);
}
const cacheName='ibada-hafs-pages-1441-1';
async function checkedBytes(res,hash){
  if(!res.ok||!res.body||!globalThis.DecompressionStream)throw Error('page download or unsupported browser');
  const bytes=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  if(hex(await crypto.subtle.digest('SHA-256',bytes))!==hash)throw Error('page integrity');
  return bytes;
}
async function officialPage(n,signal,cacheAllowed){
  const name=String(n).padStart(3,'0');
  manifestResult??=manifest().catch(e=>{manifestResult=null;throw e});
  const hash=(await manifestResult)[name];if(!hash)throw Error('missing page');
  const address=new URL(`./packs/${name}.pgz`,import.meta.url).href;
  const cache=(cacheAllowed&&globalThis.caches)?await caches.open(cacheName).catch(()=>null):null;
  const hit=await cache?.match(address);
  if(hit)try{return getDocument({data:await checkedBytes(hit,hash),isEvalSupported:false,stopAtErrors:true})}
  catch{await cache.delete(address).catch(()=>{});}
  const res=await fetch(address,{signal,cache:'no-store'}), copy=cache&&res.ok?res.clone():null;
  const data=await checkedBytes(res,hash);
  if(copy)await cache.put(address,copy).catch(()=>{});
  return getDocument({data,isEvalSupported:false,stopAtErrors:true});
}
export async function drawOfficial(n,scale,{signal,cache=false}={}){
  const task=await officialPage(n,signal,cache);
  try {
    const doc=await task.promise;
    if(doc.numPages!==1)throw Error('page count');
    const pdfPage=await doc.getPage(1),canvas=document.createElement('canvas'),viewport=pdfPage.getViewport({scale});
    canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
    canvas.setAttribute('role','img');canvas.setAttribute('aria-label',msg(`صفحة ${n} من مصحف المدينة النبوية`,`Madinah Mushaf, page ${n}`));
    await pdfPage.render({canvasContext:canvas.getContext('2d'),canvas,viewport}).promise;
    return canvas;
  } finally {await task.destroy()}
}
async function show(n){
  if(!Number.isInteger(n)||n<1||n>604){input.value=current;return}
  const ticket=++seq;controller?.abort();controller=new AbortController();
  current=n;input.value=n;$('prev').disabled=n===1;$('next').disabled=n===604;$('retry').hidden=true;
  $('save-page').disabled=true;stage.replaceChildren();stage.removeAttribute('data-source-page');status.textContent=msg('جارٍ تحميل الصفحة والتحقق منها…','Loading and checking the page…');
  try {
    const canvas=await drawOfficial(n,3,{signal:controller.signal,cache:true});if(ticket!==seq)return;
    stage.replaceChildren(canvas);stage.dataset.sourcePage=n;centerArtwork();
    syncIndex(n);updateCrumb(n);
    status.textContent=msg(`صفحة ${n} من 604`,`Page ${n} of 604`);
    if(deepLink&&n===wanted){const nm=IDX?IDX.surahNames[deepLink.s-1]:String(deepLink.s);
      status.textContent+=msg(` · الآية ${deepLink.a} من سورة ${nm} في هذه الصفحة`,` · verse ${deepLink.a} of surah ${nm} is on this page`)}
    url.searchParams.set('p',n);history.replaceState(null,'',url);
    if(pendingAyah){status.textContent=msg(`الآية ${pendingAyah.a} من سورة ${IDX?IDX.surahNames[pendingAyah.s-1]:pendingAyah.s} في هذه الصفحة`,`Ayah ${pendingAyah.a} of surah ${pendingAyah.s} is on this page`);pendingAyah=null}
    try{localStorage.setItem(lastKey,String(n))}catch{}
    savePages(viewKey,[...recallPages(viewKey),n]);refreshSaved();$('save-page').disabled=false;
  } catch(err){if(ticket!==seq)return;status.textContent=msg('تعذّر تحميل الصفحة أو التحقق منها. لم يُعرض نص بديل.','Could not load or verify this page. No substitute text was displayed.');$('retry').hidden=false;console.error(err)}
}
$('prev').onclick=()=>show(current-1);$('next').onclick=()=>show(current+1);$('retry').onclick=()=>show(current);
$('jump').onsubmit=e=>{e.preventDefault();show(input.valueAsNumber)};
function centerArtwork(){requestAnimationFrame(()=>{stage.scrollLeft=stage.classList.contains('zoomed')?Math.round((stage.scrollWidth-stage.clientWidth)/2):0})}
$('zoom').onclick=()=>{const on=stage.classList.toggle('zoomed');$('zoom').setAttribute('aria-pressed',String(on));$('zoom').textContent=on?msg('حجم الصفحة','Fit page'):msg('تكبير ×2','Zoom ×2');centerArtwork()};
// Compact crumb: surah name + page number in the single top row.
function updateCrumb(n){const c=$('crumb');if(!c)return;const s=IDX?surahOf(n):0;
 c.textContent=s?`${IDX.surahNames[s-1]} · ${msg('ص','p.')} ${n}`:msg(`صفحة ${n} من 604`,`Page ${n} of 604`);}
// Tools panel toggle: full navigation stays available outside the reading area.
const toolsBtn=$('tools-toggle'),panel=$('panel');
if(toolsBtn&&panel)toolsBtn.onclick=()=>{const open=panel.hidden;panel.hidden=!open;toolsBtn.setAttribute('aria-expanded',String(open));};
// RTL swipe navigation: in an Arabic mushaf the next page sits to the left, so a
// rightward finger swipe turns forward and a leftward swipe turns back.
// Guards: single touch only, horizontal-dominant, disabled while zoomed (pan mode).
let swipeX=0,swipeY=0,swiping=false;
stage.addEventListener('touchstart',e=>{if(e.touches.length!==1){swiping=false;return}
 swiping=true;swipeX=e.touches[0].clientX;swipeY=e.touches[0].clientY},{passive:true});
stage.addEventListener('touchmove',e=>{if(swiping&&e.touches.length!==1)swiping=false},{passive:true});
stage.addEventListener('touchend',e=>{if(!swiping)return;swiping=false;
 if(stage.classList.contains('zoomed'))return;
 const t=e.changedTouches[0],dx=t.clientX-swipeX,dy=t.clientY-swipeY;
 if(Math.abs(dx)<60||Math.abs(dx)<Math.abs(dy)*2)return;
 if(dx>0){if(current<604)show(current+1)}else{if(current>1)show(current-1)}},{passive:true});
$('save-page').onclick=()=>{const pages=recallPages(bookmarkKey);savePages(bookmarkKey,pages.includes(current)?pages.filter(n=>n!==current):[...pages,current]);refreshSaved()};
$('saved-pages').onchange=()=>{const n=Number($('saved-pages').value);if(n)show(n)};refreshSaved();
// Open a specific ayah: resolve its page from the exact 1441H page-start index.
const surahMeta=()=>fetch('../surahs.json').then(r=>{if(!r.ok)throw Error('surahs');return r.json()});
let META114=null;surahMeta().then(m=>{META114=m}).catch(()=>{});
function pageOfAyah(S,A){if(!IDX)return 0;let page=0;
 for(const e of IDX.pageStarts){if(e[1]<S||(e[1]===S&&e[2]<=A))page=e[0];else break}return page}
const ayahForm=$('ayah-jump');
if(ayahForm)ayahForm.onsubmit=e=>{e.preventDefault();
 const S=Number($('surah-sel2').value)||1,A=Number($('ayah-num').valueAsNumber);
 const max=META114?META114[S-1][3]:286;
 if(!Number.isInteger(A)||A<1||A>max){status.textContent=msg(`رقم الآية بين 1 و ${max} لهذه السورة`,`Ayah number is between 1 and ${max} for this surah`);return}
 const page=pageOfAyah(S,A);if(!page)return;
 pendingAyah={s:S,a:A};show(page);};
let pendingAyah=null;
$('surah-sel').onchange=()=>{const n=Number($('surah-sel').value);if(n)show(n)};
$('juz-sel').onchange=()=>{const n=Number($('juz-sel').value);if(n)show(n)};
let saved=0;try{saved=Number(localStorage.getItem(lastKey))}catch{}
const wanted=Number(url.searchParams.get('p'))||saved;
const wantedA=Number(url.searchParams.get('a')),wantedS=Number(url.searchParams.get('s'));
const deepLink=Number.isInteger(wantedA)&&wantedA>0&&Number.isInteger(wantedS)&&wantedS>=1&&wantedS<=114?{a:wantedA,s:wantedS}:null;
show(Number.isInteger(wanted)&&wanted>=1&&wanted<=604?wanted:1);
