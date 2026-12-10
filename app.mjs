import{CalculationMethod,Coordinates,Madhab,PrayerTimes,Qibla}from './vendor/adhan.mjs';
const $=x=>document.getElementById(x),main=$('main'),ROOT='mushaf-ibada.',K={complex:'https://qurancomplex.gov.sa/mushaf-printing',haram:'https://www.uqn.gov.sa/details?p=21620',tafsir:'https://quranenc.com/en/browse/arabic_moyassar',terms:'https://quranenc.com/ar/home/about/terms',dhikr:'https://risala.prh.gov.sa/ar/content/51',adhan:'https://github.com/batoulapps/adhan-js/blob/develop/METHODS.md',cal:'https://www.ummulqura.org.sa/ar/prayer-times',audio:'https://services.prh.gov.sa/ar/tilawa_makka.php?mode=makkah'};
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(ROOT+k))??d}catch{return d}};
const put=(k,v)=>localStorage.setItem(ROOT+k,JSON.stringify(v));
const a=(url,label)=>`<a href="${url}" rel="noopener noreferrer" target="_blank">${label}</a>`;
const readJson=async f=>{const r=await fetch(f);if(!r.ok)throw Error('fetch');return r.json()};
const o=new Intl.NumberFormat('ar-SA',{useGrouping:false});const ar=n=>o.format(n);
const THEMES6=[['light','فاتح'],['sepia','ورقي'],['ocean','أزرق'],['rose','وردي'],['dark','داكن'],['black','أسود']];
function curTheme(){const t=get('theme',get('dark',false)?'dark':'light');return THEMES6.some(x=>x[0]===t)?t:'light'}
function applyTheme(){const t=curTheme();for(const [k]of THEMES6)document.body.classList.remove('t-'+k);document.body.classList.add('t-'+t);$('theme').textContent=(t==='dark'||t==='black')?'الوضع الفاتح':'الوضع الداكن';
 const fs=Math.min(28,Math.max(16,Number(get('fs',18))||18));document.documentElement.style.setProperty('--tafs-fs',fs+'px')}
$('theme').onclick=()=>{const t=curTheme();put('theme',(t==='dark'||t==='black')?'light':'dark');applyTheme()};applyTheme();
let seq=0;
async function render(){const key=location.hash.slice(1)||'read',jump=++seq;document.querySelectorAll('nav a').forEach(l=>l.setAttribute('aria-current',l.hash==='#'+key?'page':'false'));
 try{if(key==='tafsir')await tafsir(jump);else if(key==='search')await search(jump);else if(key==='settings')settings();else if(key==='hifz')await hifz(jump);else if(key==='adhkar')dhikr();else if(key==='prayer')prayer();else if(key==='sources')sources();else await reading(jump)}catch(e){if(jump===seq)main.innerHTML='<div class="card" role="status">تعذّر تحميل القسم. حاول مرة أخرى.</div>';console.error(e)}
}
let IDXD=null;async function idxData(){IDXD??=await readJson('./index-data.json');return IDXD}
function readerState(){const g=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};const last=Number(localStorage.getItem('mushaf-ibada.hafs.lastPage'))||0;return{last,bookmarks:g('mushaf-ibada.hafs.bookmarks',[]),visited:g('mushaf-ibada.hafs.visited',[])}}
function surahOfPage(ix,n){let s=0;for(let i=0;i<114;i++)if(ix.surahPages[i]<=n)s=i+1;return s}
function resumeCardHTML(ix){const r=readerState();if(!r.last||r.last<1||r.last>604)return'';const sn=surahOfPage(ix,r.last);return`<a class="card resume" href="./hafs/index.html?p=${r.last}"><span class="label">تابع القراءة</span><strong>سورة ${sn?ix.surahNames[sn-1]:''} · ص ${ar(r.last)}</strong><span aria-hidden="true">‹</span></a>`}
async function hifz(jump){const ix=await idxData();if(jump!==seq)return;const r=readerState();const tmarks=get('bookmarks',[]);
 const pages=r.bookmarks.filter(n=>Number.isInteger(n)&&n>=1&&n<=604);
 main.innerHTML=`${resumeCardHTML(ix)}<section class="card hero"><h2>الحفظ والمتابعة</h2><p>علامات الصفحات وتقدّم القراءة على هذا الجهاز. أدوات التسميع التفاعلية وإخفاء الآيات غير متاحة في هذه النسخة بعد.</p></section><section class="card"><h3>الصفحات المحفوظة</h3><div class="actions" id="pgmarks"></div><p class="muted" id="pgnone" hidden>لا توجد صفحات محفوظة. احفظ صفحة من داخل المصحف.</p></section><section class="card"><h3>تقدّم القراءة</h3><p>الصفحات المفتوحة: ${ar(r.visited.filter(n=>Number.isInteger(n)&&n>=1&&n<=604).length)} من ٦٠٤.</p><p>مراجع التفسير المحفوظة: ${ar(tmarks.length)}.</p></section>`;
 const box=$('pgmarks');for(const n of pages){const b=document.createElement('a');b.className='ref';b.href=`./hafs/index.html?p=${n}`;const sn=surahOfPage(ix,n);b.textContent=`ص ${ar(n)} · ${sn?ix.surahNames[sn-1]:''}`;box.append(b)}if(!pages.length)$('pgnone').hidden=false;
}
async function reading(jump){const gate=await readJson('./gate.json');if(jump!==seq)return;
 main.innerHTML=resumeCardHTML(await idxData())+`<section class="card hero"><div class="label">وضع القراءة</div><h2>مصحف المدينة النبوية</h2><p>رواية حفص عن عاصم، طبعة ١٤٤١ هـ. القراءة من صفحات المجمع الأصلية كما نشرها، من غير إعادة كتابة.</p><div class="actions" id="reading-action"></div></section><section class="card"><h3>تابع دراستك بالمرجع</h3><p>التفسير مستقل عن عرض صفحات المصحف. ابحث برقم السورة والآية واحفظ مرجعك وملاحظتك.</p><a href="#tafsir">افتح التفسير الميسر</a></section><section class="card"><h3>الاستماع</h3><p>رابط خارجي للتلاوات من بوابة القاصد. لا نعيد نشر التسجيلات.</p>${a(K.audio,"تلاوات المسجد الحرام من بوابة القاصد")}</section>`;
 if(gate.readerEnabled===true)$('reading-action').innerHTML=`<a class="primary" href="./hafs/index.html">افتح صفحات المصحف</a> <a href="#sources">مرجع الطبعة</a>`;
 else $('reading-action').innerHTML=`<p class="muted" role="status">عرض الصفحات في النسخة الجديدة متوقف إلى حين تأكيد الطبعة المطلوبة. ${a(K.complex,'عرض مصدر الطبعة المرشحة')}</p>`;
}
let surahs,rowsBy=new Map();async function tafsir(jump){surahs??=await readJson('./surahs.json');if(jump!==seq)return;const last=get('tafsir',[1,1]);
 main.innerHTML=`<section class="card hero"><h2>التفسير الميسر</h2><p>إعداد نخبة من العلماء، إصدار مجمع الملك فهد. هذا القسم لتفسير المعنى، لا لقراءة نص المصحف. قد يتضمّن التفسير اقتباسات في سياق الشرح.</p>${a(K.tafsir,'نسخة التفسير لدى موسوعة القرآن الكريم')}</section><section class="card"><form id="tafsir-form"><div class="grid"><label>السورة<select id="surah"></select></label><label>رقم الآية<input id="aya" required type="number" inputmode="numeric" min="1"></label></div><div class="actions"><button class="primary" type="submit">اعرض التفسير</button></div></form><div id="explain" class="arabic-body" aria-live="polite"></div><div id="foot" class="muted"></div><label>ملاحظة خاصة<textarea id="note"></textarea></label><div class="actions"><button type="button" id="note-save">احفظ الملاحظة</button><button type="button" id="bookmark"></button></div><p id="saved" class="muted" role="status"></p></section><section class="card"><h3>المراجع المحفوظة</h3><div id="marks"></div></section>`;
 for(const [n,arName] of surahs)$('surah').append(new Option(`${ar(n)}. ${arName}`,n));
 $('surah').value=last[0];$('aya').value=last[1];let active=null;
 function limits(reset){const n=Number($('surah').value);$('aya').max=surahs[n-1][3];if(reset)$('aya').value=1}
 function marks(){const box=$('marks');box.replaceChildren();for(const k of get('bookmarks',[])){const [s,n]=k.split(':').map(Number);const btn=document.createElement('button');btn.textContent=`${surahs[s-1][1]} ${ar(n)}`;btn.onclick=()=>{$('surah').value=s;limits(false);$('aya').value=n;show()};box.append(btn)}if(!box.children.length)box.textContent='لا توجد مراجع محفوظة.';if(active)$('bookmark').textContent=get('bookmarks',[]).includes(active)?'أزل العلامة':'احفظ علامة'}
 let ticket=0;async function show(){const mine=++ticket,s=Number($('surah').value),n=Number($('aya').value);if(!Number.isInteger(n)||n<1||n>surahs[s-1][3])return;
 $('explain').textContent='جارٍ تحميل التفسير…';$('foot').textContent='';active=null;
 try{if(!rowsBy.has(s))rowsBy.set(s,await readJson(`./tafsir/${String(s).padStart(3,'0')}.json`));if(jump!==seq||mine!==ticket)return;
  const row=rowsBy.get(s)[n-1];if(!row)throw Error('entry missing');$('explain').textContent=row[0];$('foot').textContent=row[1]||'';
  active=`${s}:${n}`;put('tafsir',[s,n]);$('note').value=get('notes',{})[active]??'';$('saved').textContent='';marks();
 }catch(e){if(jump===seq&&mine===ticket)$('explain').textContent='تعذّر تحميل هذا المرجع. لم يُعرض نص بديل.';}}
 $('surah').onchange=()=>limits(true);$('tafsir-form').onsubmit=e=>{e.preventDefault();show()};$('note-save').onclick=()=>{if(!active)return;const notes=get('notes',{});notes[active]=$('note').value;put('notes',notes);$('saved').textContent='حُفظت الملاحظة على هذا الجهاز.'};$('bookmark').onclick=()=>{if(!active)return;const list=get('bookmarks',[]);put('bookmarks',list.includes(active)?list.filter(k=>k!==active):[...list,active]);marks()};limits(false);marks();await show();
}
function dhikr(){main.innerHTML=`<section class="card hero"><h2>الأذكار</h2><p>حصن المسلم من أذكار الكتاب والسنة، للشيخ سعيد بن علي بن وهف القحطاني. اقرأ الكتاب من منصة رسالة الحرمين التابعة لرئاسة الشؤون الدينية.</p>${a(K.dhikr,'افتح حصن المسلم في رسالة الحرمين')}<p class="muted">الكتاب مرتبط بمصدره ولا نعيد نشر محتواه هنا.</p></section><section class="card"><h3>عداد التسبيح</h3><p>حدّد العدد بنفسك من مرجع الذكر.</p><label>الهدف<input type="number" min="1" max="1000" step="1" id="target" inputmode="numeric"></label><output class="value" id="count" aria-live="polite"></output><div class="actions"><button id="inc" class="primary">زيادة ١</button><button id="reset">صفر العداد</button></div></section>`;
 let d=get('count',{n:0,target:33});$('target').value=d.target;const draw=()=>{$('count').textContent=`${ar(d.n)} / ${ar(d.target)}`;put('count',d)};draw();$('inc').onclick=()=>{d.n++;draw()};$('reset').onclick=()=>{d.n=0;draw()};$('target').onchange=()=>{if($('target').checkValidity()&&$('target').valueAsNumber>=1)d.target=$('target').valueAsNumber;else $('target').value=d.target;draw()};
}
const C={riyadh:['الرياض',24.7136,46.6753,'Asia/Riyadh','UmmAlQura'],makkah:['مكة المكرمة',21.4225,39.8262,'Asia/Riyadh','UmmAlQura'],madinah:['المدينة المنورة',24.5247,39.5692,'Asia/Riyadh','UmmAlQura'],cairo:['القاهرة',30.0444,31.2357,'Africa/Cairo','Egyptian'],sohag:['سوهاج',26.556,31.6948,'Africa/Cairo','Egyptian']};
const M={UmmAlQura:'أم القرى',Egyptian:'الهيئة المصرية',MuslimWorldLeague:'رابطة العالم الإسلامي',Karachi:'جامعة كراتشي',NorthAmerica:'ISNA أمريكا الشمالية'};
const day=zone=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts().map(x=>[x.type,x.value]));return `${p.year}-${p.month}-${p.day}`};
function prayer(){let opt=get('prayer',{city:'',method:'UmmAlQura',madhab:'shafi',extra:false});
 main.innerHTML=`<section class="card hero"><h2>الصلاة والقبلة</h2><p>المواقيت حسابية حسب الموقع والتاريخ وطريقة الحساب. راجع مسجدك عند الاختلاف. لا يتم تفعيل أي تنبيه تلقائيًا.</p>${a(K.cal,'راجع أوقات الصلاة في تقويم أم القرى')}</section><section class="card"><form id="prayer-form"><div class="grid"><label>المدينة<select id="city" required><option value="">اختر المدينة</option>${Object.entries(C).map(([k,x])=>`<option value="${k}">${x[0]}</option>`).join('')}<option value="manual">إحداثيات يدوية</option></select></label><label>التاريخ<input type="date" id="date" required></label></div><div id="manual" hidden><div class="grid"><label>خط العرض<input type="number" id="lat" min="-90" max="90" step="any"></label><label>خط الطول<input type="number" id="lng" min="-180" max="180" step="any"></label></div><label>المنطقة الزمنية (مثال Asia/Riyadh)<input id="zone" placeholder="Asia/Riyadh"></label></div><div class="grid"><label>طريقة الحساب<select id="method">${Object.entries(M).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label><label>حساب العصر<select id="madhab"><option value="shafi">الجمهور</option><option value="hanafi">الحنفي</option></select></label></div><label class="actions" style="display:flex;margin-top:.65rem"><input type="checkbox" id="extra" style="width:auto;min-height:auto">العشاء: أضف ٣٠ دقيقة (أم القرى، إذا كان اليوم من رمضان)</label><div class="actions"><button type="submit" class="primary">احسب المواقيت</button><button type="button" id="gps">استخدم موقع الجهاز</button></div></form></section><section class="card" id="result" aria-live="polite">اختر المدينة أو أدخل الإحداثيات والمنطقة الزمنية.</section><section class="card"><h3>البوصلة الحية</h3><p class="muted">تحتاج حساس اتجاه في الجهاز وإذنه. اتجاه الجهاز مغناطيسي في كثير من الأجهزة وقد ينحرف قرب المعادن والشواحن؛ حرّك الجهاز على شكل ٨ للمعايرة وقارن النتيجة بمعرفتك بالمكان. الزاوية المحسوبة أعلاه من الشمال الحقيقي.</p><div class="actions"><button type="button" id="compass-on">فعّل البوصلة الحية</button></div><div id="compass-ui" hidden><div class="dial"><span class="dial-n">ش</span><div id="needle" aria-hidden="true"></div></div><p id="compass-note" class="muted" role="status"></p></div></section>`;
 const result=$('result');$('city').value=opt.city;$('method').value=opt.method;$('madhab').value=opt.madhab;$('extra').checked=opt.extra;$('lat').value=opt.lat??'';$('lng').value=opt.lng??'';$('zone').value=opt.zone??'';
 const updateCity=reset=>{const v=$('city').value,c=C[v];$('manual').hidden=v!=='manual';for(const k of ['lat','lng','zone'])$(k).required=v==='manual';if(c&&reset)$('method').value=c[4];if(reset||!$('date').value)$('date').value=day(c?.[3]||'UTC');};updateCity(false);
 function compute(){const key=$('city').value,c=C[key],zone=c?c[3]:$('zone').value.trim(),lat=c?c[1]:$('lat').valueAsNumber,lng=c?c[2]:$('lng').valueAsNumber;
 try{if(!key||!Number.isFinite(lat)||!Number.isFinite(lng)||!zone)throw Error();const tf=new Intl.DateTimeFormat('ar-SA',{timeZone:zone,hour:'numeric',minute:'2-digit'});const [y,m,d]=$('date').value.split('-').map(Number);if(!y||!m||!d)throw Error();const when=new Date(y,m-1,d,12),coords=new Coordinates(lat,lng),method=$('method').value,p=CalculationMethod[method]();p.madhab=$('madhab').value==='hanafi'?Madhab.Hanafi:Madhab.Shafi;if(method==='UmmAlQura'&&$('extra').checked)p.adjustments.isha+=30;
 const times=new PrayerTimes(coords,when,p);const dh=new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura',{timeZone:zone,dateStyle:'long'}).format(new Date(times.dhuhr));result.replaceChildren();const h=document.createElement('h3');h.textContent=(c?.[0]||'الإحداثيات اليدوية')+' · '+zone;result.append(h);const date=document.createElement('p');date.className='muted';date.textContent=`${$('date').value} · ${dh} (تقويم محسوب)`;result.append(date);
 const box=document.createElement('div');box.className='prayers';for(const [name,field] of [['الفجر','fajr'],['الشروق','sunrise'],['الظهر','dhuhr'],['العصر','asr'],['المغرب','maghrib'],['العشاء','isha']]){const r=document.createElement('div');r.className='prayer';const left=document.createElement('span'),right=document.createElement('span');left.textContent=name;right.textContent=Number.isNaN(+times[field])?'غير متاح':tf.format(times[field]);r.append(left,right);box.append(r)}result.append(box);
 const q=document.createElement('p');const dKaaba=Math.hypot(lat-21.4225,lng-39.8262)*111;
 if(dKaaba<1)q.textContent='إحداثياتك عند الكعبة المشرفة نفسها، فلا زاوية قبلة تُحسب.';
 else q.textContent=`اتجاه القبلة: ${ar(Math.round(Qibla(coords)))}° من الشمال الحقيقي.`;result.append(q);put('prayer',{city:key,lat,lng,zone,method,madhab:$('madhab').value,extra:$('extra').checked});
 }catch{result.textContent='تعذّر حساب المواقيت. راجع التاريخ والإحداثيات والمنطقة الزمنية.';}}
 $('city').onchange=()=>updateCity(true);$('prayer-form').onsubmit=e=>{e.preventDefault();compute()};
 $('compass-on').onclick=async()=>{const note=$('compass-note');$('compass-ui').hidden=false;note.textContent='جارٍ انتظار حساس الاتجاه…';
  try{if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function'){const r=await DeviceOrientationEvent.requestPermission();if(r!=='granted'){note.textContent='لم يُسمح بالوصول إلى حساس الاتجاه.';return}}}catch{note.textContent='تعذّر طلب إذن حساس الاتجاه.';return}
  if(!('DeviceOrientationEvent' in window)){note.textContent='هذا المتصفح لا يدعم حساس الاتجاه. استخدم الزاوية المحسوبة مع بوصلة خارجية.';return}
  let got=false,lastBearing=null;const key=$('city').value,c=C[key];const lat=c?c[1]:$('lat').valueAsNumber,lng=c?c[2]:$('lng').valueAsNumber;if(Number.isFinite(lat)&&Number.isFinite(lng))lastBearing=Qibla(new Coordinates(lat,lng));
  const onOri=e=>{let heading=null,src='';
   if(typeof e.webkitCompassHeading==='number'&&Number.isFinite(e.webkitCompassHeading)){heading=e.webkitCompassHeading;src='مغناطيسي (iOS)'}
   else if(e.absolute===true&&typeof e.alpha==='number'){heading=(360-e.alpha)%360;src='الشمال الحقيقي'}
   else if(typeof e.alpha==='number'){heading=(360-e.alpha)%360;src='تقريبي غير مُطلق'}
   if(heading==null)return;got=true;
   const rel=lastBearing==null?null:((lastBearing-heading)+360)%360;
   $('needle').style.transform=`translateX(-50%) rotate(${rel==null?-heading:rel}deg)`;
   note.textContent=`اتجاه الجهاز: ${ar(Math.round(heading))}° (${src}). `+(rel==null?'احسب المواقيت أولًا لعرض مؤشر القبلة.':`مؤشر القبلة يشير إلى ${ar(Math.round(rel))}° بالنسبة لاتجاه جهازك. دقة الحساس لم تُختبر على جهازك.`)};
  window.addEventListener('deviceorientationabsolute',onOri,true);window.addEventListener('deviceorientation',onOri,true);
  setTimeout(()=>{if(!got)note.textContent='لم يصل أي اتجاه من الجهاز. قد لا يحتوي الجهاز حساسًا أو يتطلب إذنًا من إعدادات المتصفح. استخدم الزاوية المحسوبة مع بوصلة خارجية.'},3000)};$('gps').onclick=()=>{if(!navigator.geolocation){result.textContent='الموقع غير متاح على هذا الجهاز.';return}navigator.geolocation.getCurrentPosition(p=>{$('city').value='manual';$('lat').value=p.coords.latitude;$('lng').value=p.coords.longitude;$('zone').value=Intl.DateTimeFormat().resolvedOptions().timeZone;updateCity(true);$('date').value=day($('zone').value);compute()},()=>{result.textContent='لم يُسمح بالموقع. يمكنك اختيار مدينة أو إدخال الإحداثيات.'},{timeout:10000})};if(opt.city)compute();
}
const norm=s=>(s||'').replace(/[\u064B-\u0652\u0670\u0640]/g,'').replace(/[\u0623\u0625\u0622]/g,'\u0627').replace(/\u0649/g,'\u064A').replace(/\u0629/g,'\u0647');
let IDX2=null;async function navData(){if(!IDX2)IDX2=await readJson('./index-data.json');return IDX2}
function pageOf(d,s,a){let lo=0,hi=d.pageStarts.length-1,ans=1;while(lo<=hi){const mid=(lo+hi)>>1,[p,ps,pa]=d.pageStarts[mid];if(ps<s||(ps===s&&pa<=a)){ans=p;lo=mid+1}else hi=mid-1}return ans}
async function search(jump){const d=await navData();surahs??=await readJson('./surahs.json');if(jump!==seq)return;
 main.innerHTML=`<section class="card hero"><h2>البحث</h2><p>ابحث باسم السورة، أو بمرجع مثل 2:255، أو بكلمة في نص التفسير الميسر. نتائج المراجع تفتح صفحة المجمع الأصلية التي تحوي الآية، من غير أي نص بديل.</p></section><section class="card"><input type="search" id="q" placeholder="مثال: الكهف أو 2:255 أو رحمة" autocomplete="off"><div class="actions" style="margin-top:.5rem"><button type="button" data-k="r" class="primary">سورة أو مرجع</button><button type="button" data-k="m">في نص التفسير</button></div><p class="muted">البحث حرفًا حرفًا في نص القرآن غير مضمّن في هذه النسخة: لا ندخل نصًا قرآنيًا من مصدر لم تُتحقق رخصته. التوجيه إلى صفحة الآية معتمد على فهرس صفحات طبعة ١٤٤١ هـ المطابَق مع الصفحات الأصلية.</p><div id="sres" aria-live="polite"></div></section>`;
 const q=$('q'),res=$('sres');let mode='r',tix=null;
 main.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{mode=b.dataset.k;main.querySelectorAll('[data-k]').forEach(x=>x.classList.toggle('primary',x===b));run()});
 const go=(s,a)=>{put('tafsir',[s,a])};
 function linkRow(title,sub,page,s,a){const row=document.createElement('div');row.className='ref';row.innerHTML=`<b>${title}</b><div class="muted">${sub}</div>`;
  const acts=document.createElement('div');acts.className='actions';
  const rd=document.createElement('a');rd.className='primary';rd.href=`./hafs/index.html?p=${page}&s=${s}&a=${a}`;rd.textContent=`اقرأها في المصحف، ص ${ar(page)}`;
  const tf=document.createElement('a');tf.href='#tafsir';tf.textContent='التفسير الميسر';tf.onclick=()=>go(s,a);
  acts.append(rd,tf);row.append(acts);return row}
 async function meaning(){if(!tix){res.textContent='جارٍ تجهيز فهرس التفسير (٢٫٨ م.ب)…';tix=[];
  for(let s=1;s<=114;s++){const rows=await readJson(`./tafsir/${String(s).padStart(3,'0')}.json`);rows.forEach((r,i)=>tix.push([s,i+1,norm(r[0]+' '+(r[1]||''))]))}}
  return tix}
 async function run(){const v=(q.value||'').trim();res.replaceChildren();if(!v)return;
  if(mode==='r'){const mm=v.match(/^(\d{1,3})\s*[:\/\-]\s*(\d{1,3})$/);
   if(mm){const s=+mm[1],a=+mm[2];if(surahs[s-1]&&a>=1&&a<=surahs[s-1][3]){res.append(linkRow(`${surahs[s-1][1]} · الآية ${ar(a)}`,'مرجع محدد',pageOf(d,s,a),s,a))}else res.textContent='هذا المرجع غير موجود.';return}
   const n=norm(v);if(!n)return;const hits=[];surahs.forEach((r,i)=>{if(norm(r[1]).includes(n)||String(i+1)===v)hits.push(i+1)});
   if(!hits.length){res.textContent='لا توجد سورة بهذا الاسم. جرّب البحث في نص التفسير.';return}
   for(const s of hits.slice(0,20))res.append(linkRow(`${ar(s)}. سورة ${surahs[s-1][1]}`,`${ar(surahs[s-1][3])} آية · تبدأ في ص ${ar(d.surahPages[s-1])}`,d.surahPages[s-1],s,1));return}
  const n=norm(v),terms=n.split(/\s+/).filter(Boolean);const ix=await meaning();
  const hits=ix.filter(x=>terms.every(t=>x[2].includes(t)));
  const head=document.createElement('p');head.className='muted';head.textContent=hits.length?`${ar(hits.length)} نتيجة في التفسير`:'لا نتائج في نص التفسير.';res.append(head);
  for(const [s,a] of hits.slice(0,60))res.append(linkRow(`${surahs[s-1][1]} · الآية ${ar(a)}`,'مطابقة في نص التفسير الميسر',pageOf(d,s,a),s,a));}
 q.oninput=()=>{clearTimeout(q.t);q.t=setTimeout(run,300)};q.focus();
}
function settings(){const t=curTheme(),fs=Math.min(28,Math.max(16,Number(get('fs',18))||18));
 main.innerHTML=`<section class="card hero"><h2>الإعدادات</h2><p>إعدادات هذه النسخة التجريبية، محفوظة على جهازك في مساحة مستقلة عن التطبيق السابق.</p></section><section class="card"><div class="grid"><label>السمة<select id="theme-sel">${THEMES6.map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label><label>حجم خط التفسير<input type="range" id="fs" min="16" max="28" step="1"></label></div></section><section class="card"><h3>نقل بياناتك من التطبيق السابق</h3><p>التطبيق السابق يوفّر تصدير نسخة احتياطية (JSON) من شاشة النسخ الاحتياطي فيه. اختر ذلك الملف هنا لنقل: السمة، حجم الخط، طريقة حساب المواقيت والمذهب، إحداثيات الموقع، علامات الآيات، ملاحظات الآيات، وهدف عداد التسبيح.</p><p class="muted">لا يُنقل: صوت القارئ وخط المصحف وصوت الأذكار والترجمات والتنبيهات وسجلا الختمة والحفظ، لأن هذه النسخة لا تحتوي تلك الخصائص بعد. نحتفظ بالملف الأصلي على جهازك لاستخدامه مستقبلًا.</p><input type="file" id="import" accept="application/json,.json"><p id="import-result" role="status"></p></section><section class="card"><h3>قيمك الحالية</h3><div id="settings-view" class="muted"></div></section>`;
 $('theme-sel').value=t;$('fs').value=fs;
 $('theme-sel').onchange=()=>{put('theme',$('theme-sel').value);applyTheme();view()};
 $('fs').onchange=()=>{put('fs',$('fs').valueAsNumber);applyTheme();view()};
 function view(){const p=get('prayer',{});$('settings-view').innerHTML=`السمة: ${curTheme()} · حجم الخط: ${ar(get('fs',18))} · طريقة الحساب: ${M[p.method]||p.method||'أم القرى'} · العصر: ${p.madhab==='hanafi'?'الحنفي':'الجمهور'} · علامات: ${ar(get('bookmarks',[]).length)} · ملاحظات: ${ar(Object.keys(get('notes',{})).length)} · عداد التسبيح: ${ar(get('count',{n:0}).n)} من ${ar(get('count',{target:33}).target)}`}
 view();
 $('import').onchange=async()=>{const f=$('import').files[0],out=$('import-result');if(!f)return;
  let o;try{o=JSON.parse(await f.text())}catch{out.textContent='الملف ليس JSON صالحًا.';return}
  if(!o||o.app!=='mushaf-almuin'||o.format!==1||!o.ls||!o.idb){out.textContent='هذا ليس ملف نسخة احتياطية من التطبيق السابق.';return}
  const did=[],skip=[];
  try{const ls=o.ls,S=JSON.parse(ls['quran.settings']||'{}');
   if(THEMES6.some(x=>x[0]===S.theme)){put('theme',S.theme);did.push('السمة')}
   if(Number.isFinite(S.size)){put('fs',Math.min(28,Math.max(16,Math.round(S.size))));did.push('حجم الخط')}
   const p=get('prayer',{city:'',method:'UmmAlQura',madhab:'shafi',extra:false});
   if(M[S.method]){p.method=S.method;did.push('طريقة الحساب')}
   if(S.madhab==='hanafi'||S.madhab==='shafi'){p.madhab=S.madhab;did.push('المذهب')}
   const loc=Array.isArray(S.loc)?S.loc:(Array.isArray(JSON.parse(ls['quran.loc']||'null'))?JSON.parse(ls['quran.loc']):null);
   if(loc&&Number.isFinite(+loc[0])&&Number.isFinite(+loc[1])){p.city='manual';p.lat=+loc[0];p.lng=+loc[1];p.zone=Intl.DateTimeFormat().resolvedOptions().timeZone;did.push('إحداثيات الموقع (كمكان يدوي)')}
   put('prayer',p);
   if(Array.isArray(o.idb.bm)){const cur=new Set(get('bookmarks',[]));let n=0;for(const r of o.idb.bm)if(r&&typeof r.k==='string'&&/^\d{1,3}:\d{1,3}$/.test(r.k)&&!cur.has(r.k)){cur.add(r.k);n++}
    put('bookmarks',[...cur]);did.push(`علامات الآيات (${ar(n)} جديدة)`)}
   if(Array.isArray(o.idb.notes)){const notes=get('notes',{});let n=0;for(const r of o.idb.notes)if(r&&typeof r.k==='string'&&/^\d{1,3}:\d{1,3}$/.test(r.k)&&typeof r.text==='string'&&r.text.trim()){notes[r.k]=r.text;n++}
    put('notes',notes);did.push(`ملاحظات الآيات (${ar(n)})`)}
   try{const tb=JSON.parse(ls['quran.tasbih']||'{}');if(Number.isFinite(tb.target)&&tb.target>=1){const c=get('count',{n:0,target:33});c.target=tb.target;put('count',c);did.push('هدف التسبيح')}}catch{}
   put('legacyBackup',{at:new Date().toISOString(),backup:o});skip.push('القارئ، خط المصحف، صوت الأذكار، الترجمات، التنبيهات، سجلا الختمة والحفظ (لا تقابلها خصائص هنا بعد)');
   applyTheme();view();out.textContent=`نُقل: ${did.join('، ')}. لم يُنقل: ${skip.join('، ')}.`;
  }catch(e){out.textContent='تعذّر استيراد بعض القيم من الملف.';console.error(e)}};
}
function sources(){main.innerHTML=`<section class="card"><h2>المصادر</h2><ul><li>القراءة: ${a(K.complex,'مصحف المدينة النبوية لأعمال الطباعة، رواية حفص عن عاصم، طبعة ١٤٤١ هـ')}. الناشر: مجمع الملك فهد لطباعة المصحف الشريف، المدينة المنورة. نعرض صفحاته الأصلية كاملة كما نشرها، ونفحص بصمة كل صفحة قبل عرضها. لا يُنسب هذا التطبيق إلى المجمع.</li><li>التفسير الميسر، إصدار مجمع الملك فهد: نعرض نص التفسير والحواشي من ${a(K.tafsir,'موسوعة القرآن الكريم (QuranEnc)')}، وفق ${a(K.terms,'سياسة الإتاحة وإعادة النشر')}. لا نعرض حقل نص الآية من هذه الخدمة. ما يقتبسه المؤلف ضمن شرحه يبقى في قسم التفسير، من غير تعديل.</li><li>الأذكار: ${a(K.dhikr,'رئاسة الشؤون الدينية، رسالة الحرمين')}. رابط خارجي إلى حصن المسلم.</li><li>المواقيت والقبلة: ${a(K.adhan,'Batoul Apps Adhan (MIT)')}. الحساب ليس جدولًا رسميًا لأوقات المسجد. زاوية القبلة محسوبة من الشمال الحقيقي وتحققنا منها بمقارنة مدن عالمية بمرجع مستقل؛ البوصلة الحية تعتمد على حساس جهازك ولم تُختبر على جهازك بعد.</li><li>فهارس التنقل (بداية كل سورة وكل جزء وأول آية في كل صفحة): أُعدّت من تعيين صفحات مصحف المدينة القياسي، ثم طُوبقت مع الصفحات الأصلية للمجمع: بدايات السور الـ١١٤ كلها، وحدود الأجزاء الثلاثين كلها، وعينة من ٢٤ بداية صفحة موزعة على المصحف، وكلها مطابقة.</li></ul></section><section class="card"><h3>حدود النسخة</h3><p>ملاحظاتك والعلامات والعداد تُحفظ على جهازك وحده في مساحة منفصلة عن التطبيق السابق. البحث يوجّه إلى صفحة الآية لكنه لا يبحث حرفيًا في نص القرآن ولا يحدد موضع الآية داخل الصفحة. لا تلاوات مضمّنة ولا تنبيهات ولا معاني كلمات تفاعلية. التلاوات رابط خارجي إلى بوابة القاصد.</p></section>`;}

if("serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});

window.addEventListener('hashchange',render);render();
