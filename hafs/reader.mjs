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
// Blank-margin crop inside the official artwork: union ink bounding box over all
// 604 pages plus a safety inset. Source artwork is never modified; the page is
// scaled up and the wrapper clips only measured blank margin.
const CROP={L:0.05,T:0.047,W:0.895,H:0.893};
const pill=$('pospill');let pillT=0;
function showPill(t){if(!pill)return;pill.textContent=t;pill.classList.add('show');clearTimeout(pillT);pillT=setTimeout(()=>pill.classList.remove('show'),1800)}
let INK=null;fetch('./inkbox.json').then(r=>{if(!r.ok)throw Error('inkbox');return r.json()}).then(m=>{INK=m;const cv=stage.querySelector('.pageview canvas');if(cv)cv.style.marginLeft=(-(inkLeft(m[String(current)])/CROP.W*100))+'%'}).catch(()=>{});
// Per-page horizontal window within the fixed-width crop: the window width never
// changes (text size is identical on every page), but its position centers on the
// page's measured ink so the alternating outer margin (which carries the juz/hizb
// medallions on ~250 pages) is never clipped and never sits all on one side.
function inkLeft(ink){if(!ink)return CROP.L;
 const L=ink[0],R=ink[1],W=CROP.W,INS=0.005;
 let cl=(L+R)/2-W/2;cl=Math.min(Math.max(cl,Math.max(0,R+INS-W)),Math.min(L-INS,1-W));
 return Math.min(Math.max(cl,0),1-W)}
let MARKS=null;fetch('./marks.json').then(r=>{if(!r.ok)throw Error('marks');return r.json()}).then(m=>{MARKS=m}).catch(()=>{});
function fillIndex(){const ss=$('surah-sel'),js=$('juz-sel'),ss2=$('surah-sel2');if(!ss||!js)return;
 ss.replaceChildren(new Option(msg('كل السور','All surahs'),''));
 IDX.surahPages.forEach((p,i)=>{ss.append(new Option(`${i+1}. ${IDX.surahNames[i]} · ${msg('ص','p.')} ${p}`,p));if(ss2)ss2.append(new Option(`${i+1}. ${IDX.surahNames[i]}`,String(i+1)))});
 js.replaceChildren(new Option(msg('كل الأجزاء','All ajzā’'),''));
 IDX.juzPages.forEach((p,i)=>js.append(new Option(`${msg('الجزء','Juz’')} ${i+1} · ${msg('ص','p.')} ${p}`,p)));
}
function surahOf(n){if(!IDX)return 0;let s=0;for(let i=0;i<114;i++)if(IDX.surahPages[i]<=n)s=i+1;return s}
let curS=0,curA=0,pendingScroll=null;
function firstAyahOfPage(n){if(!IDX)return null;for(const e of IDX.pageStarts)if(e[0]===n)return{s:e[1],a:e[2]};return null}
function announceAyah(s,a){const nm=IDX?IDX.surahNames[s-1]:String(s);
 status.textContent=msg(`\u0627\u0644\u0622\u064a\u0629 ${a} \u0645\u0646 \u0633\u0648\u0631\u0629 ${nm} \u00b7 \u0635\u0641\u062d\u0629 ${current}`,`Ayah ${a} of surah ${nm} \u00b7 page ${current}`);
 const c=$('crumb');if(c)c.textContent=`${nm} ${a} \u00b7 ${msg('\u0635','p.')} ${current}`;
 if(document.body.classList.contains('reading'))showPill(`${nm} ${a} \u00b7 ${msg('\u0635','p.')} ${current}`)}
function scrollToAyah(s,a){if(!MARKS)return;const pv=stage.querySelector('.pageview');if(!pv)return;
 const m=(MARKS[String(current)]||[]).find(r=>r[0]===s&&r[1]===a);if(!m)return;
 const y=((m[3]+m[5]/2)-CROP.T)/CROP.H*pv.clientHeight;
 stage.scrollTo({top:Math.max(0,Math.round(pv.offsetTop+y-stage.clientHeight/2)),behavior:'smooth'})}
function ayahStep(dir){if(!IDX)return;
 let s=curS,a=curA;
 if(!s){const f=firstAyahOfPage(current);if(!f)return;s=f.s;a=f.a}
 if(dir>0){const max=META114?META114[s-1][3]:9999;
  if(a<max)a++;else if(s<114){s++;a=1}else return}
 else{if(a>1)a--;else if(s>1){s--;a=META114?META114[s-1][3]:1}else return}
 curS=s;curA=a;
 const page=pageOfAyah(s,a);
 if(page&&page!==current){pendingScroll={s,a};show(page);return}
 scrollToAyah(s,a);announceAyah(s,a)}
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
    const wrap=document.createElement('div');wrap.className='pageview';wrap.append(canvas);canvas.style.marginLeft=(-(inkLeft(INK&&INK[String(n)])/CROP.W*100))+'%';stage.replaceChildren(wrap);stage.dataset.sourcePage=n;stage.scrollTop=0;centerArtwork();
    syncIndex(n);updateCrumb(n);
    status.textContent=msg(`صفحة ${n} من 604`,`Page ${n} of 604`);
    if(document.body.classList.contains('reading'))showPill(status.textContent);
    if(pendingScroll){const t=pendingScroll;pendingScroll=null;curS=t.s;curA=t.a;
      requestAnimationFrame(()=>scrollToAyah(t.s,t.a));announceAyah(t.s,t.a)}
    else{const f=firstAyahOfPage(n);if(f){curS=f.s;curA=f.a}}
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
// Focused reading view (default): chrome hidden so the page is maximized. A tap
// on the page toggles it; controls stay reachable through that same tap, and a
// transient pill keeps the reading position visible while chrome is hidden.
function setReading(on){document.body.classList.toggle('reading',on);
 if(on&&panel&&!panel.hidden){panel.hidden=true;if(toolsBtn)toolsBtn.setAttribute('aria-expanded','false')}}
// RTL swipe navigation: in an Arabic mushaf the next page sits to the left, so a
// rightward finger swipe turns forward and a leftward swipe turns back.
// Guards: single touch only, horizontal-dominant, disabled while zoomed (pan mode).
let swipeX=0,swipeY=0,swipeT=0,swipeL=0,swiping=false;
stage.addEventListener('touchstart',e=>{if(e.touches.length!==1){swiping=false;return}
 swiping=true;swipeX=e.touches[0].clientX;swipeY=e.touches[0].clientY;swipeT=stage.scrollTop;swipeL=stage.scrollLeft},{passive:true});
stage.addEventListener('touchmove',e=>{if(swiping&&e.touches.length!==1)swiping=false},{passive:true});
stage.addEventListener('touchend',e=>{if(!swiping)return;swiping=false;
 if(Math.abs(stage.scrollTop-swipeT)>4||Math.abs(stage.scrollLeft-swipeL)>4)return;
 const t=e.changedTouches[0],dx=t.clientX-swipeX,dy=t.clientY-swipeY;
 if(Math.abs(dx)<12&&Math.abs(dy)<12){setReading(!document.body.classList.contains('reading'));return}
 if(stage.classList.contains('zoomed'))return;
 if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*2){if(dx>0){if(current<604)show(current+1)}else{if(current>1)show(current-1)}return}
 if(Math.abs(dy)>70&&Math.abs(dy)>Math.abs(dx)*2)ayahStep(dy<0?1:-1)},{passive:true});
let mdX=0,mdY=0,mdOn=false;
stage.addEventListener('mousedown',e=>{mdOn=true;mdX=e.clientX;mdY=e.clientY});
stage.addEventListener('mouseup',e=>{if(!mdOn)return;mdOn=false;
 if(e.sourceCapabilities&&e.sourceCapabilities.firesTouchEvents)return; // synthetic mouse from the touch tap: already handled at touchend
 if(Math.abs(e.clientX-mdX)<12&&Math.abs(e.clientY-mdY)<12)setReading(!document.body.classList.contains('reading'))});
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
setReading(true);
show(Number.isInteger(wanted)&&wanted>=1&&wanted<=604?wanted:1);
