(function startApp(){
"use strict";
const main=document.getElementById("main");
const ar=n=>new Intl.NumberFormat("ar-EG",{useGrouping:false}).format(n);
const data=globalThis.QURAN_DATA, lessons=globalThis.QURAN_LESSONS;
const engine=data?.verses?.length && lessons ? globalThis.QuranEngine?.createEngine(data,lessons) : null;
const scopeNames={surah:"السورة",juz:"الجزء",hizb:"الحزب",quarter:"ربع الحزب"};
const modeNames={completion:"إكمال الآية",parallel:"المتشابهات",distinctive:"الانفراد بين النظائر",unique:"لفظ ورد مرة واحدة",link:"الترابط بين الآيات",locate:"أين وردت؟"};
let scope={kind:"surah",value:1}, mode="completion", session=null, currentView="", backupStatus="";
const prefix="mutashabihat.review.v1:";
let browserStorage=null;
try{browserStorage=window.localStorage}catch{}
const review=globalThis.QuranReview?.createStore({storage:browserStorage});
const practice=globalThis.QuranPractice.createTracker(browserStorage);
const notes=globalThis.QuranNotes?.createStore({storage:browserStorage});
const planner=globalThis.QuranPlan?.createPlanner({storage:browserStorage});
const reminder=globalThis.QuranReminder?.createReminder({storage:browserStorage});
const cardIdentity=globalThis.QuranReview?.identity;
const lazyScripts=globalThis.QURAN_LAZY_SCRIPTS||{parallels:[],gharib:"data/gharib.js"};
const loadedScripts=new Map();
let registeredParallels=lessons?.parallels?.length||0;
let parallelsReady=lazyScripts.parallels.length===0;
let parallelsPromise=null;
let gharibPromise=null;
function loadScript(src){
  if(loadedScripts.has(src))return loadedScripts.get(src);
  const p=new Promise((resolve,reject)=>{
    const tag=document.createElement("script");
    tag.src="./"+src;
    tag.async=true;
    tag.onload=()=>resolve(true);
    tag.onerror=()=>reject(new Error("Failed to load "+src));
    document.head.append(tag);
  });
  loadedScripts.set(src,p);
  return p;
}
function ensureParallels(){
  if(parallelsReady)return Promise.resolve(true);
  if(!parallelsPromise){
    parallelsPromise=Promise.all(lazyScripts.parallels.map(loadScript)).then(()=>{
      const added=(lessons?.parallels||[]).slice(registeredParallels);
      if(added.length&&engine?.addParallels){
        engine.addParallels(added);
        registeredParallels=lessons.parallels.length;
      }
      parallelsReady=true;
      return true;
    }).catch(()=>{parallelsPromise=null;return false});
  }
  return parallelsPromise;
}
function ensureGharib(){
  if(globalThis.QuranGharib)return Promise.resolve(true);
  if(!gharibPromise){
    gharibPromise=loadScript(lazyScripts.gharib).then(()=>!!globalThis.QuranGharib).catch(()=>{gharibPromise=null;return false});
  }
  return gharibPromise;
}
const el=(tag,attrs={},...children)=>{
  const node=document.createElement(tag);
  for(const [name,value] of Object.entries(attrs)){
    if(value==null||value===false)continue;
    if(name==="class")node.className=value;
    else if(name==="click")node.addEventListener("click",value);
    else if(name==="change")node.addEventListener("change",value);
    else node.setAttribute(name,value===true?"":String(value));
  }
  node.append(...children.flat().filter(child=>child!=null&&child!==false));return node;
};
const action=(label,click,style="btn",attrs={})=>el("button",{type:"button",class:style,click,...attrs},label);
const arrow=()=>el("span",{class:"arrow","aria-hidden":"true"},"←");
const cite=(label,url)=>el("a",{href:url,target:"_blank",rel:"noopener noreferrer"},label);
const hint=(txt)=>el("p",{class:"hint"},txt);
const verseRef=v=>`سورة ${v.surahName} · الآية ${ar(v.a)}`;
const announcer=document.getElementById("announce");
const announce=msg=>{announcer.textContent=msg};
const focusMain=()=>{main.focus({preventScroll:true});window.scrollTo(0,0)};
function savedEntries(rows=review.list()){
  return rows.map(row=>({row,card:engine.getCard(row.id)})).filter(entry=>entry.card);
}
function savedTitle(card){
  if(card.mode!=="parallel")return verseRef(card.verse);
  const other=card.comparisons[0].to;
  return verseRef(card.verse)+" مع "+verseRef(other);
}
function removeSaved(id){
  review.remove(id);
  render();
  announce("أُزيل الموضع من قائمة المراجعة.");
}
function storageNote(){return review.warning()?el("p",{class:"storage-note",role:"status"},"تعذّر الحفظ الدائم في هذا المتصفح. تظل مواضعك متاحة في الصفحة المفتوحة."):null}
function updateNav(){
  const count=review.list().length;
  const badge=document.getElementById("nav-count");badge.hidden=!count;badge.textContent=ar(count);
  const target=(currentView==="session"||currentView==="result")?(session?.saved?"saved":session?.directory?"parallels":"home"):currentView;
  document.getElementById("nav-more").classList.toggle("is-current",["audio","gharib","sources"].includes(target));
  document.querySelectorAll("[data-nav]").forEach(a=>{
    if(a.dataset.nav===target)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");
  });
}
function icon(name){return el("span",{class:`mode-icon ${name}`,"aria-hidden":"true"},name==="completion"?el("i",{class:"mini-book"}):null)}
function ornament(canvas){
  const box=canvas.getBoundingClientRect();if(!box.width)return;
  const dpr=Math.min(window.devicePixelRatio||1,2);
  canvas.width=Math.round(box.width*dpr);canvas.height=Math.round(box.height*dpr);
  const c=canvas.getContext("2d");if(!c)return;c.scale(dpr,dpr);
  const w=box.width,h=box.height,scale=h*(w<600?.53:.8),cx=w*(w<600?.095:.171),cy=h*.52;
  c.translate(cx,cy);c.scale(scale,scale);c.lineWidth=.0038;
  function poly(points,ink,fill){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(fill){c.fillStyle=fill;c.fill()}c.strokeStyle=ink;c.stroke()}
  function star(n,a,b,angle,ink,fill){poly(Array.from({length:n*2},(_,i)=>{const t=angle+i*Math.PI/n,r=i%2?b:a;return [Math.cos(t)*r,Math.sin(t)*r]}),ink,fill)}
  for(let x=-4;x<=3;x++)for(let y=-2;y<=2;y++){
    const px=x*.38,py=y*.38;c.save();c.translate(px,py);
    const fade=Math.max(0,Math.min(.2,.17-(px-.35)*.17));star(8,.25,.148,0,`rgba(211,197,141,${fade})`);c.restore();
  }
  c.lineWidth=.006;
  for(const [a,b,ink,fill] of [[.92,.70,"#8a9463","#214b3c"],[.884,.671,"#859168",null],[.82,.619,"#c0a76c","#325541"],[.777,.59,"#a99a66","#234a3b"],[.69,.524,"#738663",null]])star(8,a,b,Math.PI/8,ink,fill);
  for(let i=0;i<8;i++){
    c.save();c.rotate(Math.PI*i/4);poly([[0,-.12],[.113,-.285],[0,-.584],[-.113,-.285]],"#aaa070","#2b5140");
    poly([[0,-.228],[.069,-.315],[0,-.484],[-.069,-.315]],"#88916a");c.restore();
  }
  star(8,.21,.148,0,"#c4ad70","#385942");star(8,.142,.086,Math.PI/8,"#b1a06a");star(8,.064,.042,0,"#c4aa71","#b8a26b");
}
function hero(){return el("section",{class:"hero"},el("canvas",{"aria-hidden":"true"}),el("div",{class:"hero-copy"},el("div",{class:"eyebrow"},"برواية حفص عن عاصم"),el("h1",{},"وِرْد التسميع"),el("p",{},"أكمل من حفظك، ثم اكشف الآية وراجع المواضع المتشابهة.")))}
function field(label,content,cls="form-row"){return el("fieldset",{class:cls},el("legend",{},label),content)}
function selectMode(value){
  mode=value;
  const focusId="mode-"+(value==="unique"?"distinctive":value);
  refreshSetup(focusId);
  if((value==="parallel"||value==="distinctive"||value==="locate")&&!parallelsReady){
    ensureParallels().then(ok=>{if(ok&&currentView==="home")refreshSetup(focusId)});
  }
}
function refreshSetup(focusId){
  const old=document.getElementById("setup");if(!old)return;
  old.replaceWith(setupPanel());if(focusId)document.getElementById(focusId)?.focus({preventScroll:true});
}
function selectedLabel(){const entry=engine.availableScopes(scope.kind).find(s=>s.value===scope.value);return entry?.label??scopeNames[scope.kind]}
function modeCount(s,m){return m==="locate"?engine.parallelPositions(s).length:engine.count(s,m)}
function setupPanel(){
  const seg=el("div",{class:"segment"});
  for(const [k,label] of Object.entries({surah:"سورة",juz:"جزء",hizb:"حزب",quarter:"ربع"})){
    seg.append(action(label,()=>{scope={kind:k,value:1};refreshSetup("scope-"+k)},"",{id:"scope-"+k,"aria-pressed":String(scope.kind===k)}));
  }
  const select=el("select",{id:"scope-value",change:e=>{scope.value=Number(e.target.value);refreshSetup("scope-value")}});
  const ranges=engine.availableScopes(scope.kind);
  const hasCards=s=>mode==="completion"||modeCount({kind:scope.kind,value:s.value},mode)>0;
  ranges.forEach(s=>{select.append(el("option",{value:s.value,selected:s.value===scope.value},s.label+(hasCards(s)?"":" · لا توجد مواضع لهذا التدريب")))});
  const modes=el("div",{class:"mode-grid"});
  for(const [k,label] of Object.entries({completion:"إكمال الآية",parallel:"المتشابهات",distinctive:"الانفرادات",link:"الترابط",locate:"أين وردت؟ (اختبار المواضع)"})){
    const active=mode===k||(k==="distinctive"&&mode==="unique");
    modes.append(el("button",{type:"button",id:"mode-"+k,class:k==="locate"?"mode-wide":null,"aria-pressed":String(active),click:()=>selectMode(k)},icon(k==="locate"?"parallel":k),label));
  }
  let sub=null;
  if(mode==="distinctive"||mode==="unique"){
    sub=field("نوع الانفراد",el("div",{class:"segment"},...["distinctive","unique"].map(k=>action(modeNames[k],()=>{mode=k;refreshSetup("sub-"+k)},"",{id:"sub-"+k,"aria-pressed":String(mode===k)}))),"submode");
  }
  const total=modeCount(scope,mode);
  const area=el("section",{class:"panel",id:"setup","aria-labelledby":"setup-title"},
    el("div",{class:"title-line"},el("h2",{id:"setup-title"},"اختَر وِردك")),
    field("تقسيم الوِرد",seg),
    el("div",{class:"form-row"},el("label",{class:"field-label",for:"scope-value"},scopeNames[scope.kind]),el("div",{class:"select-wrap"},select)),
    field("نوع التدريب",modes),sub);
  if(!total){
    const another=ranges.find(s=>s.value>scope.value&&hasCards(s))||ranges.find(hasCards);
    area.append(el("div",{class:"storage-note",role:"status"},"لا يتوفر تدريب من هذا النوع في الوِرد المختار.",
      el("div",{class:"actions"},another?action("اختَر "+(scope.kind==="surah"?"سورة ":"")+another.label,()=>{scope.value=another.value;refreshSetup("scope-value")},"text-link"):null,
      action("اختيار إكمال الآية",()=>selectMode("completion"),"text-link"))));
  }
  area.append(el("div",{class:"config-action"},el("button",{type:"button",class:"btn primary",disabled:!total,click:()=>startScoped()},"ابدأ التسميع",arrow()),
    hint(total?`مواضع الجلسة: ${ar(Math.min(5,total))}`:"مواضع الجلسة: ٠")));
  return area;
}
function home(){
  const saved=savedEntries(), due=savedEntries(review.due());
  const side=el("aside",{class:"side-panel"},el("div",{class:"side-heading"},el("h2",{},"مراجعتي"),el("i",{class:"bookmark","aria-hidden":"true"})));
  if(saved.length){
    if(due.length)side.append(el("p",{},"عدد المواضع التي حان موعد مراجعتها: "+ar(due.length)),action("ابدأ مراجعة اليوم",startToday,"btn primary"));
    else side.append(el("p",{},"لا توجد مواضع مستحقة للمراجعة اليوم."));
    side.append(el("a",{class:"text-link",href:"#saved"},"افتح مراجعتي",arrow()));
  }else{side.append(el("p",{},"بعد التسميع، اختر «احفظ الآيتين للمراجعة». ستراجعهما في الجلسة نفسها، ثم تجدهما غدًا في «مراجعة اليوم»."))}
  if(session?.queue.length&&!session.ended)side.append(el("br"),action("استأنف الجلسة",()=>go("session"),"text-link"));
  side.append(el("hr",{class:"side-rule"}),practicePanel());
  main.append(hero(),el("div",{class:"home-grid"},setupPanel(),side));
  if(review.warning())main.append(storageNote());
  ornament(main.querySelector("canvas"));
}
function practicePanel(){
  const {today,goal,days,streak,bestStreak,totalAyahs,warning}=practice.snapshot();
  const description=today===0?"ابدأ بتلاوة آية من حفظك، ثم قيّم تسميعك. تُحسب كل آية مرة واحدة في اليوم.":
    today>=goal?"أتممت وِردك اليوم. عُد غدًا لوِرد جديد.":
    "واصل على مهل. عدد الآيات المتبقية لإتمام وِردك اليوم: "+ar(goal-today)+".";
  const selector=el("select",{id:"daily-goal",change:event=>{
    practice.setGoal(Number(event.target.value));
    document.getElementById("practice-panel").replaceWith(practicePanel());
    document.getElementById("daily-goal").focus({preventScroll:true});
    announce("حُدّث هدفك اليومي.");
  }},...QuranPractice.goals.map(n=>el("option",{value:n,selected:n===goal},ar(n))));
  const week=el("ol",{class:"practice-week","aria-label":"نشاط آخر سبعة أيام"});
  const shortDate=new Intl.DateTimeFormat("ar-EG",{day:"numeric",month:"numeric"});
  const fullDate=new Intl.DateTimeFormat("ar-EG",{weekday:"long",day:"numeric",month:"long"});
  for(const {day,count} of days){
    const date=new Date(day+"T12:00:00");
    week.append(el("li",{class:count?"practiced":null,title:fullDate.format(date),"aria-label":fullDate.format(date)+"، عدد الآيات "+ar(count)},
      el("span",{},shortDate.format(date)),el("b",{},ar(count))));
  }
  const stats=el("div",{class:"practice-stats","aria-label":"إحصائيات الوِرد"},
    el("div",{class:"practice-stat"},el("strong",{},ar(streak||0)),el("span",{},"سلسلة الأيام")),
    el("div",{class:"practice-stat"},el("strong",{},ar(bestStreak||0)),el("span",{},"أطول سلسلة")),
    el("div",{class:"practice-stat"},el("strong",{},ar(totalAyahs||0)),el("span",{},"إجمالي الآيات")));
  return el("section",{id:"practice-panel",class:"practice-panel","aria-labelledby":"practice-title"},
    el("h2",{id:"practice-title"},"وِرد اليوم"),
    el("div",{class:"goal-row"},el("label",{for:"daily-goal"},"هدفي اليومي بالآيات"),selector),
    el("p",{class:"goal-total"},"عدد الآيات التي راجعتها اليوم: ",el("strong",{},ar(today))," من ",ar(goal)),
    el("progress",{max:goal,value:Math.min(goal,today),"aria-label":"التقدّم نحو الهدف اليومي"}),
    el("p",{class:"practice-hint"},description),stats,el("h3",{class:"week-title"},"عدد الآيات في آخر ٧ أيام"),week,
    warning?hint("تعذّر حفظ نشاطك على هذا الجهاز. يمكنك متابعة تقدّمك ما دامت الصفحة مفتوحة."):null);
}
function shuffled(items){
  const out=[...items];for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out;
}
async function startScoped(){
  if(!parallelsReady)await ensureParallels();
  if(mode==="locate"){
    const pool=shuffled(engine.parallelPositions(scope));
    if(!pool.length)return;
    const questions=pool.slice(0,5).map(card=>{
      const seen=new Set([card.verse.id]);
      const options=[card.verse];
      for(const pair of card.comparisons){
        if(!seen.has(pair.to.id)&&options.length<4){seen.add(pair.to.id);options.push(pair.to)}
      }
      for(const other of pool){
        if(!seen.has(other.verse.id)&&options.length<4){seen.add(other.verse.id);options.push(other.verse)}
      }
      if(options.length<3){
        for(const row of data.verses){
          const vid=row[0]+":"+row[1];
          if(!seen.has(vid)&&options.length<3){const v=engine.getVerse(vid);if(v){seen.add(vid);options.push(v)}}
        }
      }
      return {card,choices:shuffled(options),picked:null};
    });
    session={locate:true,questions,index:0,correct:0,label:selectedLabel(),scope:{...scope},ended:false};
    go("session");
    return;
  }
  const ids=shuffled(engine.entryIds(scope,mode)).slice(0,5);
  startSession(ids.map(id=>engine.getCard(id,scope)),selectedLabel(),{...scope},false);
}
async function startVerseRecall(verse){
  if(!parallelsReady)await ensureParallels();
  const range={kind:"surah",value:verse.s};
  const card=engine.getCard("completion|"+verse.id,range);
  if(card)startSession([card],verseRef(verse),range,false);
}
function startSession(cards,label,scopeAtStart,saved,directory=null){
  if(!cards.length)return;
  const assigned=new Set(cards.map(card=>card.id));
  session={queue:cards.map(card=>({card,retry:false})),assigned,initial:assigned.size,settled:new Set(),mistakes:new Set(),attempts:0,label,scope:scopeAtStart,saved,directory,revealed:false,ended:false};
  go("session");
}
async function startToday(){
  if(!parallelsReady)await ensureParallels();
  const cards=savedEntries(review.due()).map(entry=>entry.card);
  if(cards.length)startSession(cards,"مراجعة اليوم",null,true);
  else render();
}
function comparisonId(comparison){
  return "parallel|"+comparison.from.id+"|"+comparison.to.id;
}
function isQueuedComparison(comparison){
  return !!session?.queue[0]?.marked?.has(cardIdentity(comparisonId(comparison)));
}
function scheduleRetry(card){
  // Keep the current prompt in place. Reuse an upcoming occurrence if it is already scheduled.
  const key=cardIdentity(card.id);
  const same=session.queue.findIndex((row,index)=>index>0&&(row.card.id===card.id||(row.retry&&cardIdentity(row.card.id)===key)));
  const next=same<0?{card,retry:true}:session.queue.splice(same,1)[0];
  next.retry=true;
  session.queue.splice(Math.min(3,session.queue.length),0,next);
  session.assigned.add(next.card.id);
  session.initial=session.assigned.size;
  session.settled.delete(next.card.id);
  session.mistakes.add(key);
}
function queueComparison(comparison){
  const row=session?.queue[0];
  if(!row||!session.revealed)return false;
  if(isQueuedComparison(comparison))return true;
  const id=comparisonId(comparison);
  const card=engine.getCard(id,session.scope)||engine.getCard(id);
  if(!card)return false;
  if(typeof review.grade==="function")review.grade(id,1);
  else review.mark(id);
  (row.marked??=new Set()).add(cardIdentity(id));
  scheduleRetry(card);
  const progress=main.querySelector(".progress");
  if(progress){
    progress.setAttribute("aria-valuemax",session.initial);
    progress.setAttribute("aria-valuenow",session.settled.size);
    progress.firstElementChild.style.width=(100*session.settled.size/session.initial)+"%";
  }
  updateNav();
  return true;
}
function go(name){if(location.hash==="#"+name){render();focusMain()}else location.hash=name}
function inScope(v,s){return !s||({surah:v.s,juz:v.juz,hizb:v.hizb,quarter:v.quarter})[s.kind]===s.value}
function verseBox(v,label,s,...phrases){
  const loc=!inScope(v,s)?el("span",{class:"pill"},"خارج الوِرد"):null;
  const ranges=[];
  for(const phrase of new Set(phrases.filter(Boolean))){
    let start=v.text.indexOf(phrase);
    while(start>=0){
      const end=start+phrase.length;
      if((!start||v.text[start-1]===" ")&&(end===v.text.length||v.text[end]===" ")){
        ranges.push({start,end});
        break;
      }
      start=v.text.indexOf(phrase,start+1);
    }
  }
  const text=[];
  let cursor=0;
  for(const {start,end} of ranges.sort((a,b)=>a.start-b.start||b.end-a.end)){
    if(end<=cursor)continue;
    if(start>cursor)text.push(v.text.slice(cursor,start));
    text.push(el("mark",{},v.text.slice(Math.max(start,cursor),end)));
    cursor=end;
  }
  text.push(v.text.slice(cursor));
  const gharibBody=el("div",{class:"verse-gharib-body"},globalThis.QuranGharib?gharibEntry(v):hint("افتح القسم لعرض معاني الكلمات."));
  const gharibDetails=el("details",{class:"verse-gharib"},el("summary",{},"غريب الآية"),gharibBody);
  gharibDetails.addEventListener("toggle",()=>{
    if(!gharibDetails.open||gharibDetails.dataset.loaded)return;
    if(globalThis.QuranGharib){gharibDetails.dataset.loaded="1";gharibBody.replaceChildren(gharibEntry(v));return}
    gharibBody.replaceChildren(hint("جارٍ تحميل معاني الكلمات…"));
    ensureGharib().then(ok=>{
      if(ok)gharibDetails.dataset.loaded="1";
      gharibBody.replaceChildren(gharibEntry(v));
    });
  });
  return el("section",{class:"verse-box"},el("div",{class:"reference"},`${label} · ${verseRef(v)} `,loc),el("p",{class:"quran",dir:"rtl"},...text),
    el("div",{class:"verse-tools"},globalThis.QuranAudio?.controls(v),gharibDetails));
}
function gharibEntry(v){
  if(!globalThis.QuranGharib)return hint("تعذّر تحميل معاني الكلمات. أعد تحميل الصفحة لفتح الشرح.");
  const {text,sourceUrl}=QuranGharib.lookup(v.s,v.a);
  return el("div",{class:"gharib-entry"},text?el("p",{class:"word-meanings"},text):hint("لم يورد المصدر شرحًا مستقلًا لهذه الآية."),
    cite(QuranGharib.source.title,sourceUrl||QuranGharib.source.url));
}
function gharibPage(verse){
  if(!globalThis.QuranGharib){
    const status=hint("جارٍ تحميل معاني الكلمات…");
    main.append(el("h1",{class:"page-title"},"غريب القرآن"),status);
    ensureGharib().then(ok=>{
      if(currentView!=="gharib")return;
      if(ok)render();
      else status.textContent="تعذّر تحميل معاني الكلمات. أعد تحميل الصفحة لفتح الشرح.";
    });
    return;
  }
  const choices=engine.availableScopes("surah");
  const surahSelect=el("select",{id:"gharib-surah",change:event=>go("gharib/"+event.target.value+"/1")},
    ...choices.map(({value,label})=>el("option",{value,selected:value===verse.s},ar(value)+" · "+label)));
  const ayahs=data.verses.filter(row=>row[0]===verse.s);
  const verseSelect=el("select",{id:"gharib-ayah",change:event=>go("gharib/"+verse.s+"/"+event.target.value)},
    ...ayahs.map(([,number])=>el("option",{value:number,selected:number===verse.a},ar(number))));
  const nav=el("div",{class:"actions"},action("اتلُ الآية من حفظك",()=>startVerseRecall(verse),"btn primary"));
  if(verse.a>1)nav.append(el("a",{class:"btn",href:"#gharib/"+verse.s+"/"+(verse.a-1)},"الآية السابقة"));
  if(verse.a<ayahs.length)nav.append(el("a",{class:"btn",href:"#gharib/"+verse.s+"/"+(verse.a+1)},"الآية التالية"));
  main.append(el("div",{class:"page-top"},el("div",{},el("h1",{class:"page-title"},"غريب القرآن"),
    hint("اختَر آية واقرأ معاني ألفاظها من كتاب «"+QuranGharib.source.title+"»."))),
    el("section",{class:"panel study-panel"},
      el("div",{class:"study-selectors"},el("div",{},el("label",{class:"field-label",for:"gharib-surah"},"السورة"),el("div",{class:"select-wrap"},surahSelect)),
        el("div",{},el("label",{class:"field-label",for:"gharib-ayah"},"الآية"),el("div",{class:"select-wrap"},verseSelect))),
      el("h2",{class:"panel-title"},verseRef(verse)),el("p",{class:"quran study-verse"},verse.text),gharibEntry(verse),nav));
}
const scholarlyBooks=/الكرماني|أسرار التكرار|ملاك التأويل|ابن جماعة|الكسائي|العباد/;
function reportLink(refs,note){
  const query=new URLSearchParams({title:"خطأ في توجيه: "+refs,body:"الموضع: "+refs+"\n\nالنص المعروض:\n"+note+"\n\nما الخطأ؟\n"});
  return el("a",{class:"report-link",href:"https://github.com/emanalshazly/mutashabihat-hafs/issues/new?"+query,target:"_blank",rel:"noopener noreferrer"},"أبلغ عن خطأ (يتطلب حساب GitHub)");
}
function explanation(note,source,url,sources=[],refs=""){
  if(!note&&!source)return null;
  const links=new Map();
  if(url&&source)links.set(url,source);
  for(const ref of sources)if(ref.url&&ref.label&&!links.has(ref.url))links.set(ref.url,ref.label);
  const scholarly=[source,...links.values()].some(label=>scholarlyBooks.test(label||""));
  const kind=note&&refs?el("div",{class:"explanation-kind"},scholarly?"توجيه مسنود إلى كتاب في المتشابه":"مقارنة لفظية أعدّها التطبيق، والمراجع لمعنى الآيتين"):null;
  return el("div",{class:"explanation"},kind,note?el("p",{},note):null,source&&!url?hint(source):null,
    el("div",{class:"citations"},...Array.from(links,([href,label])=>cite(label,href))),
    note&&refs?reportLink(refs,note):null);
}
function comparisonBlock(comparison,scopeAtStart,card){
  const {from,to,lesson}=comparison;
  const pairId=comparisonId(comparison);
  const focus=v=>lesson.a===v.id?lesson.anchorWordA:lesson.anchorWordB;
  const save=action("احفظ الآيتين للمراجعة",()=>{
    if(!isQueuedComparison(comparison))queueComparison(comparison);
    refreshSaved();
  },"btn");
  const status=el("span",{class:"hint pair-status",role:"status"});
  function refreshSaved(){
    const saved=isQueuedComparison(comparison);
    save.disabled=saved;
    status.textContent=saved?"ستراجع الآيتين في هذه الجلسة، ثم في مراجعة الغد.":"";
    const warning=storageNote();
    if(warning&&saved)status.textContent="ستراجع الآيتين في هذه الجلسة. "+warning.textContent;
  }
  refreshSaved();
  const answers=el("div",{class:"answers"},verseBox(from,from.id===card.anchorId?"موضع التسميع":"موضع المقارنة",scopeAtStart,focus(from),card.uniqueWord),verseBox(to,"الموضع المشابه",scopeAtStart,focus(to)));
  const marks=answers.querySelectorAll(".quran mark");
  const section=el("section",{class:"comparison","data-from":from.id,"data-to":to.id});
  let clozeBtn=null;
  if(marks.length){
    let masked=false;
    // A mark is a control only while words are hidden.
    const syncMark=m=>{
      // Removing tabindex from the focused mark would drop its focus, so only change what differs.
      if(!masked){for(const name of ["role","tabindex","aria-label"])m.removeAttribute(name);return}
      m.setAttribute("role","button");m.setAttribute("tabindex","0");
      if(m.classList.contains("revealed"))m.removeAttribute("aria-label");
      else m.setAttribute("aria-label","كلمة فارقة مخفية، اكشفها");
    };
    const flip=m=>{if(masked){m.classList.toggle("revealed");syncMark(m)}};
    marks.forEach(m=>{
      m.addEventListener("click",()=>flip(m));
      m.addEventListener("keydown",e=>{
        if(!masked||(e.key!=="Enter"&&e.key!==" "))return;
        e.preventDefault();
        if(!e.repeat)flip(m);
      });
    });
    clozeBtn=action("أخفِ الكلمة الفارقة",()=>{
      masked=!masked;
      section.classList.toggle("cloze-active",masked);
      marks.forEach(m=>{m.classList.remove("revealed");syncMark(m)});
      clozeBtn.textContent=masked?"أظهر الكلمة الفارقة":"أخفِ الكلمة الفارقة";
      clozeBtn.setAttribute("aria-pressed",String(masked));
      announce(masked?"أُخفيت الكلمات الفارقة. اضغط على أي موضع مخفي لكشفه.":"ظهرت الكلمات الفارقة.");
    },"btn",{"aria-pressed":"false"});
  }
  const difference=explanation(lesson.note,lesson.source,lesson.url,lesson.sources,verseRef(from)+" مع "+verseRef(to));
  if(difference)difference.prepend(el("h2",{class:"difference-title"},"الفرق بين الآيتين"));
  let noteBox=null;
  if(notes){
    const existing=notes.get(pairId);
    const area=el("textarea",{class:"pair-note-input",rows:"2",maxlength:"500",placeholder:"اكتب ضابطك الخاص للتمييز بين الموضعين…"});
    area.value=existing;
    const noteStatus=el("span",{class:"hint pair-note-status",role:"status"});
    const saveNoteBtn=action("حفظ الملاحظة",()=>{
      const savedText=notes.set(pairId,area.value);
      noteStatus.textContent=savedText?"حُفظت ملاحظة الضبط.":"أُزيلت الملاحظة.";
      announce(noteStatus.textContent);
    },"btn");
    noteBox=el("details",{class:"pair-note",open:!!existing},
      el("summary",{},existing?"ملاحظة الضبط الخاصة بك":"أضف ملاحظة ضبط خاصة بك"),
      el("div",{class:"pair-note-body"},area,el("div",{class:"pair-actions"},saveNoteBtn,noteStatus)));
  }
  section.append(answers,difference,noteBox,el("div",{class:"pair-actions"},save,clozeBtn,status));
  return section;
}
function comparisonPicker(row,linkAnswer){
  const card=row.card,pairs=card.comparisons;
  const displayed=el("div",{class:"displayed-answer"});
  const showPair=index=>{
    globalThis.QuranAudio?.stop();
    const pair=pairs[index];
    row.currentComparison=pair;
    displayed.replaceChildren(comparisonBlock(pair,session.scope,card));
  };
  if(linkAnswer)displayed.append(linkAnswer);
  else showPair(0);
  if(!linkAnswer&&pairs.length===1)return displayed;

  const choice=el("select",{id:"comparison-choice",change:()=>{
    showPair(choice.selectedIndex);
    announce("ظهر الفرق مع "+verseRef(pairs[choice.selectedIndex].to)+".");
  }});
  pairs.forEach(({from,to})=>{
    const label=linkAnswer?verseRef(from)+" مع "+verseRef(to):verseRef(to);
    choice.append(el("option",{value:from.id+"|"+to.id},label));
  });
  const chooser=el("div",{class:"pair-choice",id:"comparison-options",hidden:true},
    el("label",{class:"field-label",for:"comparison-choice"},"اختَر النظير"),
    el("div",{class:"select-wrap"},choice));
  const toggle=action("بقية النظائر",()=>{
    chooser.hidden=!chooser.hidden;
    toggle.setAttribute("aria-expanded",String(!chooser.hidden));
    if(!linkAnswer)return;
    if(chooser.hidden){
      globalThis.QuranAudio?.stop();
      row.currentComparison=null;
      displayed.replaceChildren(linkAnswer);
    }else showPair(choice.selectedIndex);
  },"text-link pair-toggle",{"aria-expanded":"false","aria-controls":"comparison-options"});
  return el("div",{class:"comparison-picker"},toggle,chooser,displayed);
}
function locateSession(){
  const q=session.questions[session.index],c=q.card;
  const top=el("div",{class:"session-bar"},el("p",{class:"session-meta"},session.label+" · "+ar(session.index+1)+" من "+ar(session.questions.length)),action("إنهاء الجلسة",finish,"text-link"));
  const article=el("article",{class:"session-card"},
    el("div",{class:"eyebrow"},"أين وردت؟"),
    el("h1",{},"في أي موضع وردت هذه الآية؟"),
    el("div",{class:"prompt-box"},el("p",{class:"quran",dir:"rtl"},c.verse.text)));
  const choicesEl=el("div",{class:"locate-choices"});
  for(const option of q.choices){
    const isCorrect=option.id===c.verse.id;
    const isPicked=q.picked===option.id;
    let cls="btn locate-choice";
    if(q.picked){
      if(isCorrect)cls+=" choice-correct";
      else if(isPicked)cls+=" choice-wrong";
    }
    choicesEl.append(action(verseRef(option),()=>{
      if(q.picked)return;
      q.picked=option.id;
      practice.record(c.verse.id);
      if(isCorrect)session.correct++;
      render();
      announce(isCorrect?"إجابة صحيحة.":"الموضع الصحيح هو "+verseRef(c.verse)+".");
    },cls,{disabled:!!q.picked}));
  }
  article.append(choicesEl);
  if(q.picked){
    const right=q.picked===c.verse.id;
    article.append(el("p",{class:"locate-feedback "+(right?"ok":"miss"),role:"status"},
      right?"أحسنت! الموضع الصحيح هو "+verseRef(c.verse)+".":"الموضع الصحيح هو "+verseRef(c.verse)+"."));
    if(c.comparisons.length){
      const first=c.comparisons[0];
      const diff=explanation(first.lesson.note,first.lesson.source,first.lesson.url,first.lesson.sources,verseRef(c.verse)+" مع "+verseRef(first.to));
      if(diff){diff.prepend(el("h2",{class:"difference-title"},"الفرق مع النظير ("+verseRef(first.to)+")"));article.append(diff)}
    }
    const nextActions=el("div",{class:"actions locate-next"});
    if(!right&&c.comparisons.length){
      const pairId=comparisonId(c.comparisons[0]);
      const saveBtn=action("احفظ الآيتين للمراجعة",()=>{
        if(typeof review.grade==="function")review.grade(pairId,1);
        else review.mark(pairId);
        saveBtn.disabled=true;
        saveBtn.textContent="حُفظ الموضع للمراجعة";
        updateNav();
        announce("حُفظ الموضع في مراجعتي.");
      },"btn");
      nextActions.append(saveBtn);
    }
    const isLast=session.index>=session.questions.length-1;
    nextActions.append(action(isLast?"عرض النتيجة":"السؤال التالي",()=>{
      if(isLast){finish();return}
      session.index++;
      render();focusMain();
    },"btn primary"));
    article.append(nextActions);
  }
  const doneCount=session.index+(q.picked?1:0);
  main.append(el("div",{class:"session-wrap"},top,
    el("div",{class:"progress",role:"progressbar","aria-label":"الأسئلة المكتملة","aria-valuemin":"0","aria-valuemax":session.questions.length,"aria-valuenow":doneCount},el("i",{style:`width:${100*doneCount/session.questions.length}%`})),
    article,storageNote()));
}
function activeSession(){
  if(session.locate){locateSession();return}
  const row=session.queue[0],c=row.card;
  const top=el("div",{class:"session-bar"},el("p",{class:"session-meta"},session.label),action("إنهاء الجلسة",finish,"text-link"));
  const head=el("div",{class:"eyebrow"},modeNames[c.mode]);
  const article=el("article",{class:"session-card"},head,el("h1",{},session.revealed?"راجع تسميعك":c.instruction),el("div",{class:"reference"},verseRef(c.verse)," ",row.retry?el("span",{class:"pill"},"إعادة في الجلسة نفسها"):null));
  if(!session.revealed){
    if(c.mode==="parallel"&&(row.retry||session.saved))article.append(hint("نظير الآية في "+verseRef(c.comparisons[0].to)));
    article.append(el("div",{class:"prompt-box"},c.prompt?el("span",{class:"quran"},c.prompt):null,el("span",{class:"mask","aria-label":"التكملة مخفية"},"•••")),
      action("كشف الإجابة",()=>{session.revealed=true;render();focusMain();announce("ظهرت الإجابة.")},"btn primary"));
  }else{
    let linkAnswer=null;
    if(c.linkedVerse||!c.comparisons.length){
      const boxes=el("div",{class:"answers"},verseBox(c.verse,"موضع التسميع",session.scope,c.uniqueWord||c.focusPhrase));
      if(c.linkedVerse){
        boxes.append(verseBox(c.linkedVerse,"الآية التالية",session.scope));
        linkAnswer=el("div",{},boxes,explanation(c.note,c.source,c.url));
        if(!c.comparisons.length)article.append(linkAnswer);
      }else article.append(boxes);
    }
    if(c.uniqueWord)article.append(el("div",{class:"explanation"},"اللفظ الذي ورد بهذه الصيغة مرة واحدة ",el("span",{class:"quran"},c.uniqueWord)));
    if(c.comparisons.length)article.append(comparisonPicker(row,linkAnswer));
    const complete=action("أتممت التسميع",()=>rate(true,undefined,3),"btn primary");
    const retryBtn=action("أحتاج إلى مراجعة",()=>rate(false,c.mode==="parallel"?row.currentComparison:undefined,1));
    const canGradeFsrs=session.saved&&!row.retry&&typeof review.grade==="function";
    const intervals=canGradeFsrs?review.preview?.(c.id):null;
    const daysText=n=>n===1?"غدًا":n===2?"بعد يومين":n<=10?`بعد ${ar(n)} أيام`:`بعد ${ar(n)} يومًا`;
    const rateButtons=canGradeFsrs
      ?[complete,action("سهل",()=>rate(true,undefined,4)),action("صعب",()=>rate(true,undefined,2)),retryBtn]
      :[complete,retryBtn];
    const rateHint=intervals?el("p",{class:"rate-intervals"},`الموعد القادم — صعب: ${daysText(intervals[2])} · أتممت التسميع: ${daysText(intervals[3])} · سهل: ${daysText(intervals[4])}`):null;
    article.append(el("div",{class:"self-rate"},el("strong",{},"كيف كان تسميعك؟"),el("div",{class:"actions"},...rateButtons),rateHint));
  }
  const wrap=el("div",{class:"session-wrap"},top,el("div",{class:"progress",role:"progressbar","aria-label":"المواضع المكتملة","aria-valuemin":"0","aria-valuemax":session.initial,"aria-valuenow":session.settled.size},el("i",{style:`width:${100*session.settled.size/session.initial}%`})),article,storageNote());
  main.append(wrap);
}
function rate(right,comparison,rating=3){
  if(!session.revealed||!session.queue.length)return;
  const row=session.queue[0],card=row.card;
  practice.record((card.linkedVerse||card.verse).id);
  if(!right){
    if(comparison)queueComparison(comparison);
    else{
      if(typeof review.grade==="function")review.grade(card.id,1);
      else review.mark(card.id);
      scheduleRetry(card);
    }
  }else if(session.saved&&!row.retry&&!row.marked?.has(cardIdentity(card.id))){
    if(typeof review.grade==="function")review.grade(card.id,rating);
    else review.pass(card.id);
  }
  session.queue.shift();session.attempts++;
  if(!session.queue.some(next=>next.card.id===card.id)){
    if(right)session.settled.add(card.id);
    else if(comparison&&comparisonId(comparison)!==card.id){
      // The learner chose a different counterpart as the exercise to retry.
      session.assigned.delete(card.id);
      session.initial=session.assigned.size;
    }
  }
  session.revealed=false;
  if(!session.queue.length){finish();return}
  render();focusMain();announce(right?"الموضع التالي.":"حُفظ الموضع للمراجعة، وسيظهر مجددًا في هذه الجلسة.");
}
function finish(){session.ended=true;go("result")}
function result(){
  const s=session;
  const {today,goal}=practice.snapshot();
  if(s.locate){
    main.append(el("div",{class:"session-wrap"},el("section",{class:"session-card complete"},el("span",{class:"eyebrow"},"اختبار أين وردت؟"),el("h1",{},"انتهت الجلسة"),
      el("p",{},`إجابات صحيحة: ${ar(s.correct)} من ${ar(s.questions.length)}`),
      el("p",{class:"result-goal"},today>=goal?"أتممت هدفك اليومي. تقبّل الله منك.":"ما راجعته اليوم: "+ar(today)+" من "+ar(goal)+"."),
      el("div",{class:"actions"},action("اختبار جديد",()=>startScoped(),"btn primary"),action("اختَر وِردًا جديدًا",()=>go("home"),"btn"),el("a",{href:"#saved",class:"btn"},"افتح مراجعتي"))),storageNote()));
    return;
  }
  main.append(el("div",{class:"session-wrap"},el("section",{class:"session-card complete"},el("span",{class:"eyebrow"},"ملخّص التسميع"),el("h1",{},"انتهت الجلسة"),
  el("p",{},`مواضع أتممت تسميعها: ${ar(s.settled.size)} من ${ar(s.initial)}`),el("p",{class:"muted"},`مواضع احتجت إلى مراجعتها: ${ar(s.mistakes.size)}`),
  s.attempts?el("p",{class:"result-goal"},today>=goal?"أتممت هدفك اليومي. تقبّل الله منك.":"ما راجعته اليوم: "+ar(today)+" من "+ar(goal)+". يمكنك إكمال وِردك في جلسة أخرى."):null,
  el("div",{class:"actions"},s.directory?el("a",{href:"#parallels/"+s.directory,class:"btn primary"},"العودة إلى متشابهات السورة"):null,action("اختَر وِردًا جديدًا",()=>go("home"),s.directory?"btn":"btn primary"),el("a",{href:"#saved",class:"btn"},"افتح مراجعتي"))),storageNote()));
}
function directoryPage(surah){
  if(!parallelsReady){
    const status=hint("جارٍ تحميل بيانات المتشابهات…");
    main.append(el("div",{class:"page-top"},el("h1",{class:"page-title"},"دليل المتشابهات")),status);
    ensureParallels().then(ok=>{
      if(currentView!=="parallels")return;
      if(ok)render();
      else status.textContent="تعذّر تحميل بيانات المتشابهات. أعد تحميل الصفحة.";
    });
    return;
  }
  const range={kind:"surah",value:surah},name=data.surahs[surah-1];
  const cards=engine.parallelPositions(range);
  const select=el("select",{id:"directory-surah",change:e=>go("parallels/"+e.target.value)});
  for(const {value,label} of engine.availableScopes("surah")){
    select.append(el("option",{value,selected:surah===value},ar(value)+" · "+label));
  }
  const jump=(n,label)=>el("a",{href:"#parallels/"+n,class:"btn"},label);
  const begin=items=>startSession(items,"متشابهات سورة "+name,range,false,surah);
  main.append(el("div",{class:"page-top"},el("div",{},el("h1",{class:"page-title"},"دليل المتشابهات"),hint("اختر سورة، ثم اتلُ مواضع التشابه من حفظك بترتيب الآيات. بعد التسميع يظهر الفرق بين الآيتين مع مصادر الشرح."))),
    el("section",{class:"panel directory-panel"},el("label",{class:"field-label",for:"directory-surah"},"السورة"),el("div",{class:"select-wrap"},select),
      el("div",{class:"directory-title"},el("div",{},el("h2",{},"متشابهات سورة "+name),cards.length?hint("عدد مواضع التسميع: "+ar(cards.length)):null),cards.length?action("تسميع المواضع بالترتيب",()=>begin(cards),"btn primary"):null),
      cards.length?el("ol",{class:"directory-list"},...cards.map(card=>{
        const refs=card.parallels.map(verseRef).join("، ");
        return el("li",{},el("div",{},el("strong",{},"الآية "+ar(card.verse.a)),hint("مع "+refs)),
          action("تسميع الموضع",()=>begin([card]),"btn",{"aria-label":`اتلُ الآية ${ar(card.verse.a)} من سورة ${name}`}));
      })):hint("لم تُدرج مقارنة لهذه السورة في الدليل بعد."),
      el("div",{class:"actions directory-nav"},surah>1?jump(surah-1,"السورة السابقة"):null,surah<114?jump(surah+1,"السورة التالية"):null)));
}
function backupPanel(){
  if(!globalThis.QuranBackup)return null;
  const input=el("input",{type:"file",accept:"application/json,.json",class:"visually-hidden",id:"backup-file"});
  const statusEl=el("p",{class:"hint backup-status",role:"status"},backupStatus);
  function exportBackup(){
    const payload=QuranBackup.exportData(browserStorage);
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json;charset=utf-8"});
    const url=URL.createObjectURL(blob);
    const link=document.createElement("a");
    link.href=url;
    link.download="mutashabihat-backup-"+globalThis.QuranReview.localDay(new Date())+".json";
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    backupStatus="تم تنزيل ملف النسخة الاحتياطية.";
    statusEl.textContent=backupStatus;
    announce(backupStatus);
  }
  input.addEventListener("change",async()=>{
    const file=input.files?.[0];
    input.value="";
    if(!file)return;
    try{
      const parsed=JSON.parse(await file.text());
      const result=QuranBackup.importData(browserStorage,parsed);
      backupStatus=`تم استيراد النسخة الاحتياطية (${ar(result.reviews)} موضع مراجعة).`;
      if(!parallelsReady)await ensureParallels();
      render();
      announce(backupStatus);
    }catch(error){
      backupStatus=error?.message||"تعذّر قراءة ملف النسخة الاحتياطية.";
      statusEl.textContent=backupStatus;
      announce(backupStatus);
    }
  });
  return el("section",{class:"panel backup-panel","aria-labelledby":"backup-title"},
    el("h2",{id:"backup-title",class:"panel-title"},"النسخ الاحتياطي ونقل التقدّم"),
    el("p",{class:"muted"},"احفظ نسخة من مواضع المراجعة ووِرد اليوم في ملف JSON، أو استعدها على متصفح أو جهاز آخر."),
    el("div",{class:"actions"},action("تصدير التقدّم (JSON)",exportBackup,"btn"),action("استيراد نسخة احتياطية",()=>input.click(),"btn"),input),
    statusEl);
}
function savedPage(){
  if(!parallelsReady&&review.list().length){
    const status=hint("جارٍ تحميل مواضع المراجعة…");
    main.append(el("div",{class:"page-top"},el("h1",{class:"page-title"},"مراجعتي")),status);
    ensureParallels().then(ok=>{
      if(currentView!=="saved")return;
      if(ok)render();
      else status.textContent="تعذّر تحميل بيانات المتشابهات. أعد تحميل الصفحة.";
    });
    return;
  }
  const saved=savedEntries(), due=savedEntries(review.due());
  const dueIds=new Set(due.map(entry=>entry.row.id));
  const dateLabel=day=>new Intl.DateTimeFormat("ar-EG",{day:"numeric",month:"long",year:"numeric"}).format(new Date(day+"T12:00:00"));
  main.append(el("div",{class:"page-top"},el("h1",{class:"page-title"},"مراجعتي")));
  const today=el("section",{class:"panel","aria-labelledby":"today-title"},el("h2",{id:"today-title",class:"panel-title"},"مراجعة اليوم"));
  if(due.length){
    today.append(el("p",{class:"muted"},"عدد المواضع التي حان موعد مراجعتها: "+ar(due.length)),action("ابدأ مراجعة اليوم",startToday,"btn primary"));
  }else if(saved.length){
    const next=saved.map(entry=>entry.row.due).sort()[0];
    today.append(el("p",{class:"muted"},"لا توجد مواضع مستحقة اليوم. موعد المراجعة القادمة: "+dateLabel(next)+"."));
  }else{
    today.append(el("p",{class:"muted"},"إذا حفظت آيتين للمراجعة، فستراجعهما في الجلسة نفسها. وستظهران هنا ابتداءً من الغد حتى تراجعهما."));
  }
  main.append(today);
  if(planner)main.append(planPanel());
  const confused=saved.filter(entry=>(entry.row.lapses||0)>=1).sort((a,b)=>(b.row.lapses||0)-(a.row.lapses||0)).slice(0,5);
  if(confused.length){
    const missText=n=>n===1?"مرة واحدة":n===2?"مرتان":n<=10?`${ar(n)} مرات`:`${ar(n)} مرة`;
    main.append(el("section",{class:"panel confusion-panel","aria-labelledby":"confusion-title"},
      el("div",{class:"directory-title"},
        el("div",{},el("h2",{id:"confusion-title",class:"panel-title"},"خريطة الالتباس"),hint("أكثر المواضع التي تكرّر فيها الالتباس أثناء التسميع.")),
        action("تدريب على الأكثر التباسًا",()=>startSession(confused.map(e=>e.card),"خريطة الالتباس",null,true),"btn primary")),
      el("ol",{class:"confusion-list"},...confused.map(({card,row})=>el("li",{},
        el("span",{},savedTitle(card)),
        el("span",{class:"pill"},"التباس "+missText(row.lapses)))))));
  }
  if(!saved.length){
    main.append(el("section",{class:"directory-title"},el("div",{},el("h2",{class:"panel-title"},"قائمة المراجعة فارغة"),hint("بعد كشف الإجابة، اختر «احفظ الآيتين للمراجعة» لإضافتهما إلى هذه القائمة.")),el("a",{href:"#home",class:"text-link"},"اختَر وِرد التسميع",arrow())));
  }else{
    main.append(el("div",{class:"directory-title"},el("h2",{class:"panel-title"},"كل المواضع المحفوظة ("+ar(saved.length)+")"),
      action("تسميع المواضع المحفوظة",()=>startSession(saved.map(entry=>entry.card),"مراجعتي",null,true))));
    main.append(el("div",{class:"saved-list"},...saved.map(({card,row})=>el("article",{class:"saved-item"},
      el("div",{},el("h2",{},savedTitle(card)),hint(modeNames[card.mode]+" · "+(dueIds.has(row.id)?"حان موعد المراجعة":"المراجعة القادمة: "+dateLabel(row.due)))),
      el("div",{class:"actions"},action("تسميع الموضع",()=>startSession([card],"مراجعتي",null,true)),action("إزالة من مراجعتي",()=>removeSaved(card.id),"text-link"))))));
  }
  if(reminder)main.append(reminderPanel());
  main.append(backupPanel());
  if(review.warning())main.append(storageNote());
}
function planPanel(){
  const p=planner.todayPlan();
  const rangeText=part=>part.start===part.end?"صفحة "+ar(part.start):`صفحة ${ar(part.start)} – ${ar(part.end)}`;
  const panel=el("section",{class:"panel plan-panel","aria-labelledby":"plan-title"},
    el("div",{class:"directory-title"},
      el("div",{},el("h2",{id:"plan-title",class:"panel-title"},"خطة الحفظ (سبق · سبقي · منزل)"),
        hint("نظّم وردك اليومي على صفحات مصحف المدينة (٦٠٤ صفحة).")),
      action(p.enabled?"إيقاف الخطة":"تفعيل الخطة",()=>{planner.setConfig({enabled:!p.enabled});render();announce(p.enabled?"أُوقفت خطة الحفظ.":"فُعّلت خطة الحفظ.")},p.enabled?"btn":"btn primary")));
  if(!p.enabled)return panel;
  const pageInput=el("input",{type:"number",id:"plan-page",min:"1",max:"604",value:p.currentPage,change:e=>{
    planner.setConfig({currentPage:Number(e.target.value)});render();
  }});
  const sabqiSel=el("select",{id:"plan-sabqi",change:e=>{planner.setConfig({sabqiWindow:Number(e.target.value)});render()}},
    ...[3,5,7,10].map(n=>el("option",{value:n,selected:n===p.sabqiWindow},ar(n)+" صفحات")));
  const manzilSel=el("select",{id:"plan-manzil",change:e=>{planner.setConfig({manzilCycle:Number(e.target.value)});render()}},
    ...[7,14,30].map(n=>el("option",{value:n,selected:n===p.manzilCycle},ar(n)+" يومًا")));
  panel.append(el("div",{class:"plan-config"},
    el("div",{},el("label",{class:"field-label",for:"plan-page"},"صفحة السبق الحالية"),pageInput),
    el("div",{},el("label",{class:"field-label",for:"plan-sabqi"},"نطاق السبقي"),el("div",{class:"select-wrap"},sabqiSel)),
    el("div",{},el("label",{class:"field-label",for:"plan-manzil"},"دورة المنزل"),el("div",{class:"select-wrap"},manzilSel))));
  const rows=el("div",{class:"plan-rows"});
  const addRow=(key,title,desc,part,extra=null)=>{
    if(!part)return;
    rows.append(el("div",{class:"plan-row"+(part.done?" is-done":"")},
      el("div",{},el("strong",{},title+" · "+rangeText(part)),hint(desc)),
      el("div",{class:"actions"},
        el("a",{class:"btn",href:"#mushaf/"+part.start},"افتح في المصحف"),
        action(part.done?"أُنجز ✓":"تحديد كمنجز",()=>{planner.toggleDone(key);render();announce(part.done?"أُلغي التحديد.":"أُنجز ورد "+title+".")},part.done?"btn":"btn primary"),
        extra)));
  };
  addRow("sabaq","السبق","الحفظ الجديد اليوم",p.sabaq,
    p.sabaq.done&&p.currentPage<604?action("الانتقال لصفحة "+ar(p.currentPage+1),()=>{planner.advancePage();render();announce("انتقلت خطة الحفظ للصفحة التالية.")},"text-link"):null);
  addRow("sabqi","السبقي","مراجعة الحفظ القريب",p.sabqi);
  addRow("manzil","المنزل","مراجعة المحفوظ القديم",p.manzil);
  panel.append(rows);
  return panel;
}
function showReminderNotice(title,body){
  if(typeof Notification==="undefined"||Notification.permission!=="granted")return false;
  if("serviceWorker" in navigator){
    navigator.serviceWorker.getRegistration().then(reg=>{
      if(reg?.showNotification)reg.showNotification(title,{body,dir:"rtl",lang:"ar",icon:"./icons/icon-192.png"});
      else new Notification(title,{body,dir:"rtl",lang:"ar"});
    }).catch(()=>{try{new Notification(title,{body,dir:"rtl",lang:"ar"})}catch{}});
  }else{
    try{new Notification(title,{body,dir:"rtl",lang:"ar"})}catch{}
  }
  return true;
}
function checkReminder(){
  if(!reminder)return;
  const {today,goal}=practice.snapshot();
  const dueCount=review.due().length;
  if(!reminder.isDue({todayCount:today,goal,dueCount}))return;
  const remaining=Math.max(0,goal-today);
  const parts=[];
  if(remaining>0)parts.push("متبقٍّ لإتمام وِردك اليوم "+ar(remaining)+" آيات");
  if(dueCount>0)parts.push("لديك "+ar(dueCount)+" موضع مستحق للمراجعة");
  if(showReminderNotice("وِرد التسميع اليومي",parts.join("، ")+".")){
    reminder.markNotified();
  }
}
function reminderPanel(){
  const cfg=reminder.getConfig();
  const supported=typeof Notification!=="undefined";
  const perm=supported?Notification.permission:"unsupported";
  const statusEl=el("p",{class:"hint reminder-status",role:"status"},
    !supported?"المتصفح الحالي لا يدعم إشعارات التنبيه.":
    perm==="denied"?"إشعارات المتصفح محظورة. يمكنك تفعيلها من إعدادات المتصفح.":
    cfg.enabled?"التذكير اليومي مفعّل الساعة "+cfg.time+".":"فعّل التذكير اليومي لتنبيهك بوِردك ومراجعاتك المستحقة.");
  const timeInput=el("input",{type:"time",id:"reminder-time",value:cfg.time,change:e=>{
    reminder.setConfig({time:e.target.value});
    statusEl.textContent="حُدّث وقت التذكير إلى "+e.target.value+".";
    announce(statusEl.textContent);
  }});
  const toggleBtn=action(cfg.enabled?"إيقاف التذكير":"تفعيل التذكير اليومي",async()=>{
    if(cfg.enabled){reminder.setConfig({enabled:false});render();announce("أُوقف التذكير اليومي.");return}
    if(!supported){statusEl.textContent="المتصفح الحالي لا يدعم الإشعارات.";return}
    let permission=Notification.permission;
    if(permission==="default"){try{permission=await Notification.requestPermission()}catch{}}
    if(permission!=="granted"){
      statusEl.textContent="لم يُمنح إذن الإشعارات. اسمح بالإشعارات من إعدادات المتصفح.";
      announce(statusEl.textContent);
      return;
    }
    reminder.setConfig({enabled:true,time:timeInput.value});
    render();
    announce("فُعّل التذكير اليومي.");
  },cfg.enabled?"btn":"btn primary");
  const testBtn=cfg.enabled&&perm==="granted"?action("تجربة الإشعار",()=>{
    showReminderNotice("وِرد التسميع اليومي","هذا إشعار تجريبي لتأكيد عمل التذكير اليومي.");
    statusEl.textContent="أُرسل إشعار تجريبي.";
  },"btn"):null;
  return el("section",{class:"panel reminder-panel","aria-labelledby":"reminder-title"},
    el("h2",{id:"reminder-title",class:"panel-title"},"التذكير اليومي"),
    hint("يعمل التذكير ما دام التطبيق مفتوحًا في المتصفح، ولا يصل بعد إغلاقه."),
    el("div",{class:"reminder-row"},el("label",{class:"field-label",for:"reminder-time"},"وقت التذكير"),timeInput),
    el("div",{class:"actions"},toggleBtn,testBtn),
    statusEl);
}
const parallelTitle="لهذه الآية مواضع متشابهة — اضغط للتسميع أو الكشف";
function mushafPage(pageNum){
  const totalPages=engine.pageCount||604;
  const page=Math.max(1,Math.min(totalPages,Number(pageNum)||1));
  try{browserStorage?.setItem("mutashabihat.mushaf.v1",String(page))}catch{}
  const verses=engine.pageVerses(page);
  const first=verses[0];
  const pageSel=el("select",{id:"mushaf-page",change:e=>go("mushaf/"+e.target.value)},
    ...Array.from({length:totalPages},(_,i)=>el("option",{value:i+1,selected:i+1===page},"صفحة "+ar(i+1))));
  const surahSel=el("select",{id:"mushaf-surah",change:e=>go("mushaf/"+engine.pageOfSurah(Number(e.target.value)))},
    ...engine.availableScopes("surah").map(({value,label})=>el("option",{value,selected:first&&value===first.s},ar(value)+" · "+label)));
  let hiddenMode=false;
  const sheet=el("div",{class:"mushaf-sheet",dir:"rtl"});
  // A hidden verse must not be read out by a screen reader before it is revealed.
  const labelAyah=node=>{
    if(sheet.classList.contains("hide-verses")&&!node.classList.contains("revealed"))node.setAttribute("aria-label","الآية "+ar(node.dataset.ayah)+" مخفية، اكشفها");
    else node.removeAttribute("aria-label");
  };
  const hideBtn=action("إخفاء الآيات للتسميع",()=>{
    hiddenMode=!hiddenMode;
    sheet.classList.toggle("hide-verses",hiddenMode);
    sheet.querySelectorAll(".mushaf-ayah").forEach(n=>{n.classList.remove("revealed");labelAyah(n)});
    hideBtn.textContent=hiddenMode?"إظهار جميع الآيات":"إخفاء الآيات للتسميع";
    hideBtn.setAttribute("aria-pressed",String(hiddenMode));
    announce(hiddenMode?"أُخفيت الآيات. اضغط على أي آية لكشفها.":"ظهرت جميع الآيات.");
  },"btn",{"aria-pressed":"false"});
  const practicePageBtn=action("سمّع هذه الصفحة",async()=>{
    if(!parallelsReady)await ensureParallels();
    const cards=verses.map(v=>engine.getCard("completion|"+v.id,{kind:"surah",value:v.s})).filter(Boolean);
    if(cards.length)startSession(cards,"صفحة "+ar(page),null,false);
  },"btn primary");

  let currentBlock=null;
  for(const v of verses){
    if(v.a===1){
      sheet.append(el("div",{class:"mushaf-surah-head"},el("h2",{},"سورة "+v.surahName)));
      if(v.s!==1&&v.s!==9){
        sheet.append(el("p",{class:"mushaf-basmalah quran"},"بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ"));
      }
      currentBlock=null;
    }
    if(!currentBlock){
      currentBlock=el("p",{class:"mushaf-flow quran"});
      sheet.append(currentBlock);
    }
    const hasPar=engine.hasParallels(v.id);
    const ayahSpan=el("span",{class:"mushaf-ayah"+(hasPar?" has-parallel":""),role:"button",tabindex:"0","data-ayah":v.a,"data-id":v.id,title:hasPar?parallelTitle:null},
      v.text+" ",el("span",{class:"ayah-num"},"﴿"+ar(v.a)+"﴾")," ");
    const activate=()=>{
      if(sheet.classList.contains("hide-verses")){ayahSpan.classList.toggle("revealed");labelAyah(ayahSpan);return}
      startVerseRecall(v);
    };
    ayahSpan.addEventListener("click",activate);
    ayahSpan.addEventListener("keydown",e=>{
      if(e.key!=="Enter"&&e.key!==" ")return;
      e.preventDefault();
      if(!e.repeat)activate();
    });
    currentBlock.append(ayahSpan);
  }

  const nav=el("div",{class:"actions mushaf-nav"},
    page>1?el("a",{class:"btn",href:"#mushaf/"+(page-1)},"الصفحة السابقة"):null,
    page<totalPages?el("a",{class:"btn primary",href:"#mushaf/"+(page+1)},"الصفحة التالية"):null);
  main.append(
    el("div",{class:"page-top"},el("div",{},el("h1",{class:"page-title"},"المصحف الشريف"),
      hint(first?`صفحة ${ar(page)} من ${ar(totalPages)} · الجزء ${ar(first.juz)} · الحزب ${ar(first.hizb)} · اضغط على أي آية لتسميعها.`:""))),
    el("section",{class:"panel mushaf-panel"},
      el("div",{class:"study-selectors"},
        el("div",{},el("label",{class:"field-label",for:"mushaf-surah"},"السورة"),el("div",{class:"select-wrap"},surahSel)),
        el("div",{},el("label",{class:"field-label",for:"mushaf-page"},"الصفحة"),el("div",{class:"select-wrap"},pageSel))),
      el("div",{class:"actions mushaf-tools"},practicePageBtn,hideBtn),
      sheet,nav));
}
function sourcesPage(){
  if(!globalThis.QuranGharib){
    ensureGharib().then(ok=>{if(ok&&currentView==="sources")render()});
  }
  const section=(title,...content)=>el("section",{class:"ref-section"},el("h2",{},title),...content);
  const p=(...args)=>el("p",{},...args);
  main.append(el("div",{class:"page-top"},el("h1",{class:"page-title"},"مصادر التطبيق")),el("div",{class:"sources-grid"},
    globalThis.QuranGharib?section("غريب القرآن",
      p(QuranGharib.source.title+" · "+QuranGharib.source.author),
      p(cite("نص الكتاب في موسوعة القرآن الكريم",QuranGharib.source.editionUrl)," · النسخة "+QuranGharib.source.editionVersion),
      p(QuranGharib.source.publisher+" · إصدار بيانات الفهرسة "+QuranGharib.source.release),
      p(cite("قراءة المصدر",QuranGharib.source.url)," · ",cite("رخصة بيانات الموسوعة القرآنية",QuranGharib.source.licenseUrl))):null,
    section("التلاوات",p("تلاوات برواية حفص عن عاصم تُبثّ عند الطلب من مكتبة Al Quran Cloud."),p(cite("مكتبة التلاوات","https://alquran.cloud/cdn")," · ",cite("شروط استخدام التسجيلات","https://alquran.cloud/terms-and-conditions"))),
    section("نص المصحف وتقسيماته",p("نص حفص عن عاصم بالرسم العثماني من مشروع تنزيل. أُخذت حدود السور والأجزاء والأحزاب والأرباع والصفحات من بيانات المشروع."),p(cite("مشروع تنزيل","https://tanzil.net")," · ",cite("ترخيص النص","https://tanzil.net/docs/Text_License")," · ",cite("بيانات التقسيم","https://tanzil.net/docs/quran_metadata"))),
    section("المتشابهات والانفراد بين النظائر",
      p("تجد تحت كل مقارنة تفسير الآيتين في «المختصر في تفسير القرآن الكريم» الصادر عن مركز تفسير. إذا تناول أحد كتب المتشابه اللفظي الموضع، تجد رابط المسألة في المكتبة الشاملة. وفي المقارنات المستخرجة بمقابلة ألفاظ المصحف، توثّق روابط التفسير سياق الآيتين. إذا تطابقت الآيتان في التلاوة، يبيّن الشرح ما يسبق كل موضع أو ما يليه."),
      p("من مصادر اختيار المواضع فهرس «المتشابهات – نظائر كل آية» من الموسوعة القرآنية بمركز أصول، إصدار ٥ ديسمبر ٢٠٢٦. ",cite("بيانات الموسوعة القرآنية","https://quranpedia.net/dumps")," · ",cite("رخصة البيانات","https://quranpedia.net/dumps/LICENSE.md")),
      p(cite("أسرار التكرار للكرماني","https://shamela.ws/book/3580")," · ",cite("ملاك التأويل لابن الزبير","https://shamela.ws/book/1419")," · ",cite("كشف المعاني لابن جماعة","https://shamela.ws/book/1403")," · ",cite("آيات متشابهات الألفاظ لعبد المحسن العباد","https://shamela.ws/book/10901")," · ",cite("تفسير السعدي","https://shamela.ws/book/42")," · ",cite("دراسة كتاب الكرماني بمركز تفسير","https://tafsir.net/articles/11306"))),
    section("اللفظ الذي ورد مرة واحدة",p("نحصي الكلمة بصيغتها المكتوبة في آيات المصحف كله. الواو المتصلة جزء من الكلمة، ولكلٍّ من «وأقيموا» و«أقيموا» عدّ مستقل. يعرض التدريب أمثلة منتقاة من هذا الإحصاء."),p(cite("المعجم المفهرس الشامل لألفاظ القرآن الكريم · عبد الله إبراهيم جلغوم","https://tafsir.net/publications/13392"))),
    section("جدولة المراجعة",p("تُحدد مواعيد مراجعة المواضع المحفوظة بخوارزمية FSRS على حسب تقييمك لتسميعك، ومن نسيتَه يعود في اليوم التالي."),p(cite("مكتبة ts-fsrs (رخصة MIT)","https://github.com/open-spaced-repetition/ts-fsrs"))),
    section("الترابط بين الآيات",p("يشمل التدريب كل آيتين متتاليتين في السورة، ويظهر شرح الصلة بعد التسميع للمواضع المشروحة فقط، وهي قليلة. من المراجع نظم الدرر للبقاعي، وتيسير الكريم الرحمن للسعدي، والمختصر في تفسير القرآن الكريم لمركز تفسير."),p(cite("نظم الدرر للبقاعي في المكتبة الشاملة","https://shamela.ws/book/9098")," · ",cite("علم المناسبات بين السور والآيات · مصطفى الباجقني، مركز تفسير","https://tafsir.net/articles/10940")))
  ));
}
let searchQuery="";
function searchPage(){
  const finder=searchPage.finder??=globalThis.QuranSearch.create(Array.from({length:114},(_,i)=>i+1).flatMap(s=>data.verses.filter(v=>v[0]===s).map(([s,a])=>engine.getVerse(s+":"+a))));
  const status=el("p",{class:"hint search-status",role:"status"});
  const list=el("ol",{class:"search-results"});
  const show=()=>{
    searchQuery=input.value;
    const found=finder.find(searchQuery);
    status.textContent=!searchQuery.trim()?"":found.short?"اكتب ثلاثة أحرف على الأقل.":!found.total?"لم توجد آية بهذا النص. جرّب كلمات أقل.":
      "عدد الآيات: "+ar(found.total)+(found.total>found.results.length?". تظهر أول "+ar(found.results.length)+"، فزد كلمة لتضييق البحث.":"");
    list.replaceChildren(...found.results.map(v=>el("li",{"data-id":v.id},
      el("div",{class:"reference"},verseRef(v)),el("p",{class:"quran"},v.text),
      el("div",{class:"actions"},action("سمّع الآية",()=>startVerseRecall(v),"btn",{"aria-label":"سمّع "+verseRef(v)}),
        el("a",{class:"btn",href:"#mushaf/"+engine.pageOf(v.id),"aria-label":"افتح "+verseRef(v)+" في المصحف"},"في المصحف")))));
  };
  const input=el("input",{id:"search-input",type:"search",value:searchQuery,enterkeyhint:"search",autocomplete:"off",placeholder:"مثال: وما الله بغافل"});
  input.addEventListener("input",show);
  main.append(el("div",{class:"page-top"},el("div",{},el("h1",{class:"page-title"},"البحث في المصحف"),hint("اكتب ما تذكره من الآية بالإملاء المعتاد، دون تشكيل."))),
    el("section",{class:"panel search-panel"},el("label",{class:"field-label",for:"search-input"},"نص من الآية"),input,status,list));
  show();
}
function render(){
  const requested=location.hash.slice(1)||"home";
  const directoryMatch=/^parallels\/(\d{1,3})$/.exec(requested);
  const directorySurah=Number(directoryMatch?.[1]);
  const mushafMatch=/^mushaf(?:\/(\d{1,3}))?$/.exec(requested);
  const lastMushaf=Number(browserStorage?.getItem("mutashabihat.mushaf.v1")||1);
  const mushafNum=mushafMatch?Math.max(1,Math.min(604,Number(mushafMatch[1]||lastMushaf)||1)):0;
  const gharibMatch=/^gharib(?:\/(\d{1,3})\/(\d{1,3}))?$/.exec(requested);
  const gharibVerse=gharibMatch&&(engine.getVerse(gharibMatch[1]+":"+gharibMatch[2])||engine.getVerse("1:1"));
  currentView=directorySurah>=1&&directorySurah<=114?"parallels":mushafNum?"mushaf":gharibVerse?"gharib":["saved","sources","session","result","audio","search"].includes(requested)?requested:"home";
  const hasActiveSession=session&&!session.ended&&(session.locate?session.questions?.length:session.queue?.length);
  if(currentView==="session"&&!hasActiveSession)currentView=session?.ended?"result":"home";
  if(currentView==="result"&&!session?.ended)currentView="home";
  globalThis.QuranAudio?.stop();
  main.replaceChildren();updateNav();
  ({home,mushaf:()=>mushafPage(mushafNum),parallels:()=>directoryPage(directorySurah),search:searchPage,saved:savedPage,sources:sourcesPage,session:activeSession,result,
    audio:()=>globalThis.QuranAudio?main.append(QuranAudio.library(engine,startVerseRecall)):main.append(el("h1",{class:"page-title"},"مكتبة التلاوات"),hint("تعذّر تحميل المكتبة. أعد تحميل الصفحة لفتح التلاوات.")),gharib:()=>gharibPage(gharibVerse)})[currentView]();
  document.title=`${({home:"وِرد التسميع",mushaf:"المصحف · صفحة "+ar(mushafNum),parallels:"متشابهات سورة "+data.surahs[directorySurah-1],saved:"مراجعتي",sources:"المصادر",search:"البحث في المصحف",session:"جلسة التسميع",result:"ملخّص الجلسة",audio:"مكتبة التلاوات",gharib:"غريب القرآن"})[currentView]} | متشابهات القرآن`;
}
if(!engine||!data?.verses?.length||!lessons){main.replaceChildren(el("p",{class:"loading",role:"alert"},"تعذّر تحميل بيانات المصحف. أعد فتح الصفحة بعد اكتمال التحميل."));return}
if(!review){main.replaceChildren(el("p",{class:"loading",role:"alert"},"تعذّر تحميل المراجعة. أعد تحميل الصفحة لبدء التسميع."));return}
const navMore=document.getElementById("nav-more"),navExtra=document.getElementById("nav-extra");
const setNavMenu=open=>{navExtra.classList.toggle("is-open",open);navMore.setAttribute("aria-expanded",String(open))};
navMore.addEventListener("click",()=>setNavMenu(!navExtra.classList.contains("is-open")));
document.addEventListener("click",e=>{if(!navMore.contains(e.target))setNavMenu(false)});
document.addEventListener("keydown",e=>{
  if(e.key!=="Escape"||!navExtra.classList.contains("is-open"))return;
  setNavMenu(false);navMore.focus();
});
window.addEventListener("hashchange",()=>setNavMenu(false));
document.querySelector(".skip").addEventListener("click",e=>{e.preventDefault();focusMain()});
window.addEventListener("hashchange",()=>{render();focusMain()});
window.addEventListener("storage",e=>{
  if(e.key===null||e.key?.startsWith(prefix)){if(["saved","home"].includes(currentView))render();else updateNav()}
  else if(e.key?.startsWith(QuranPractice.prefix)&&["home","result"].includes(currentView))render();
});
function refreshReviewDate(){
  if(["saved","home"].includes(currentView))render();
}
function watchMidnight(){
  const now=new Date(),next=new Date(now);
  next.setHours(24,0,0,0);
  setTimeout(()=>{refreshReviewDate();watchMidnight()},next-now);
}
document.addEventListener("visibilitychange",()=>{if(!document.hidden){refreshReviewDate();checkReminder()}});
watchMidnight();
setInterval(checkReminder,60000);
setTimeout(checkReminder,2000);
let resizeTimer;window.addEventListener("resize",()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{const canvas=main.querySelector("canvas");if(canvas)ornament(canvas)},100)});
const prefsKey="mutashabihat.prefs.v1";
const fontSteps=["normal","large","xlarge"];
const fontLabels={normal:"عادي",large:"كبير",xlarge:"أكبر"};
function loadPrefs(){
  try{
    const saved=JSON.parse(browserStorage?.getItem(prefsKey)||"{}");
    return {
      theme:saved?.theme==="dark"?"dark":"light",
      fontSize:fontSteps.includes(saved?.fontSize)?saved.fontSize:"normal"
    };
  }catch{return {theme:"light",fontSize:"normal"}}
}
function applyPrefs(prefs){
  document.documentElement.dataset.theme=prefs.theme;
  document.documentElement.dataset.font=prefs.fontSize;
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta)meta.content=prefs.theme==="dark"?"#111916":"#183e35";
  const themeBtn=document.getElementById("theme-toggle");
  if(themeBtn){
    const dark=prefs.theme==="dark";
    themeBtn.textContent=dark?"☀":"☾";
    themeBtn.setAttribute("aria-pressed",String(dark));
    themeBtn.setAttribute("aria-label",dark?"تفعيل الوضع النهاري":"تفعيل الوضع الليلي");
    themeBtn.title=dark?"الوضع النهاري":"الوضع الليلي";
  }
  const fontBtn=document.getElementById("font-toggle");
  if(fontBtn){
    fontBtn.textContent=prefs.fontSize==="normal"?"أ+":prefs.fontSize==="large"?"أ++":"أ";
    fontBtn.setAttribute("aria-label","حجم خط الآيات: "+fontLabels[prefs.fontSize]);
    fontBtn.title="حجم خط الآيات: "+fontLabels[prefs.fontSize];
  }
}
function savePrefs(prefs){
  applyPrefs(prefs);
  try{browserStorage?.setItem(prefsKey,JSON.stringify(prefs))}catch{}
}
applyPrefs(loadPrefs());
document.getElementById("theme-toggle")?.addEventListener("click",()=>{
  const prefs=loadPrefs();
  prefs.theme=prefs.theme==="dark"?"light":"dark";
  savePrefs(prefs);
  announce(prefs.theme==="dark"?"فُعّل الوضع الليلي.":"فُعّل الوضع النهاري.");
});
document.getElementById("font-toggle")?.addEventListener("click",()=>{
  const prefs=loadPrefs();
  prefs.fontSize=fontSteps[(fontSteps.indexOf(prefs.fontSize)+1)%fontSteps.length];
  savePrefs(prefs);
  announce("حجم خط الآيات: "+fontLabels[prefs.fontSize]+".");
});
render();
if(!parallelsReady){
  setTimeout(()=>{
    ensureParallels().then(ok=>{
      if(!ok)return;
      updateNav();
      if(currentView==="mushaf")main.querySelectorAll(".mushaf-ayah").forEach(node=>{
        if(!engine.hasParallels(node.dataset.id))return;
        node.classList.add("has-parallel");node.title=parallelTitle;
      });
      if(currentView==="home"&&review.list().length)render();
      else if(currentView==="home"&&(mode==="parallel"||mode==="distinctive"))refreshSetup();
    });
  },0);
}
if("serviceWorker" in navigator){
  window.addEventListener("load",()=>{navigator.serviceWorker.register("./sw.js").catch(()=>{})});
}
})();
