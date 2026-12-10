(async function browserChecks(){
"use strict";
const assert=require("node:assert/strict"),path=require("node:path"),os=require("node:os"),fs=require("node:fs");
const {spawn}=require("node:child_process");
const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||"playwright");
const {chooseComparison,checkPairReview}=require("./pair-flow.cjs");
const root=path.resolve(__dirname,"..");
const out=process.env.QURAN_SCREENSHOTS||fs.mkdtempSync(path.join(os.tmpdir(),"mutashabihat-views-"));
const url=process.env.QURAN_TEST_URL||"http://127.0.0.1:4187/";
let server,browser;const errors=[];
const expectText=async(locator,re)=>assert.match(await locator.textContent(),re);
const visible=async locator=>{await locator.waitFor({state:"visible",timeout:12000})};
const checkLayout=async(page,width)=>{assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"overflow "+width)};
try{
  if(!process.env.QURAN_TEST_URL){
    server=spawn(process.execPath,[path.join(root,"tools/serve.cjs"),"4187","127.0.0.1"],{cwd:root,windowsHide:true,stdio:["ignore","pipe","pipe"]});
    await new Promise((resolve,reject)=>{server.stdout.once("data",resolve);server.once("exit",n=>reject(new Error("server exit "+n)));server.once("error",reject)});
  }
  browser=await chromium.launch({headless:true});
  const ctx=await browser.newContext({viewport:{width:1300,height:960},deviceScaleFactor:1});
  const page=await ctx.newPage();page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
  const open=async hash=>{await page.goto(url+hash);await page.waitForSelector("main h1");};
  const btn=(name)=>page.getByRole("button",{name,exact:true});
  const home=async()=>{await page.locator("a[data-nav=home]").click();await visible(page.locator("#setup"))};
  const configure=async(kind,value,mode)=>{
    await page.locator("#scope-"+kind).click();
    await page.locator("#scope-value").selectOption(String(value));
    await page.locator("#mode-"+(mode==="unique"?"distinctive":mode)).click();
    if(mode==="unique")await page.locator("#sub-unique").click();
  };
  const start=async()=>{await btn("ابدأ التسميع").click();await visible(btn("كشف الإجابة"))};
  const reveal=async()=>{assert.equal(await page.locator(".answers").count(),0);await btn("كشف الإجابة").click();await visible(btn("أتممت التسميع"))};
  await open("#home");await page.evaluate(()=>document.fonts.ready);await checkLayout(page,1300);
  await page.screenshot({path:path.join(out,"desktop.png"),fullPage:true});
  await expectText(page.locator("#setup"),/إكمال الآية/);
  for(const [kind,n] of Object.entries({juz:30,hizb:60,quarter:240,surah:114})){
    await page.locator("#scope-"+kind).click();assert.equal(await page.locator("#scope-value option").count(),n);
  }
  // Choose a quarter with a cross-scope comparison for every possible first card.
  const plan=await page.evaluate(()=>{
    const e=QuranEngine.createEngine(QURAN_DATA,QURAN_LESSONS);
    return e.availableScopes("quarter").map(scope=>({value:scope.value,cards:e.list({kind:"quarter",value:scope.value},"parallel")}))
      .filter(p=>p.cards.length&&p.cards.every(c=>c.parallels[0].quarter!==p.value))
      .sort((a,b)=>a.cards.length-b.cards.length)[0];
  });
  await configure("quarter",plan.value,"parallel");await start();
  await page.locator(".skip").focus();await page.keyboard.press("Enter");
  assert.equal(new URL(page.url()).hash,"#session");assert.equal(await page.locator("main").evaluate(node=>node===document.activeElement),true);
  const question=await page.locator(".prompt-box").innerText();
  const hidden=await page.locator("main").innerText();
  const sessionLength=Number(await page.getByRole("progressbar").getAttribute("aria-valuemax"));
  await reveal();assert.ok(await page.getByText("خارج الوِرد",{exact:true}).count()>0);
  const block=page.locator(".comparison").first();
  const from=await block.getAttribute("data-from"),to=await block.getAttribute("data-to");
  plan.card=plan.cards.find(c=>c.anchorId===from&&c.parallels[0].id===to);
  assert.ok(plan.card);assert.ok(!question.includes(plan.card.parallels[0].text));assert.ok(!hidden.includes(plan.card.note));
  assert.equal(await page.locator(".verse-box .quran").first().textContent(),plan.card.verse.text);
  assert.equal(await page.locator(".verse-box .quran").nth(1).textContent(),plan.card.parallels[0].text);
  await page.screenshot({path:path.join(out,"comparison-desktop.png"),fullPage:true});
  await btn("أحتاج إلى مراجعة").click();await visible(btn("كشف الإجابة"));
  const intervening=Math.min(2,sessionLength-1);
  for(let i=0;i<intervening;i++){await reveal();await btn("أتممت التسميع").click()}
  await expectText(page.locator(".session-card"),/إعادة في الجلسة نفسها/);await reveal();await btn("أتممت التسميع").click();
  for(let i=intervening;i<sessionLength-1;i++){await reveal();await btn("أتممت التسميع").click()}
  await visible(page.getByRole("heading",{name:"انتهت الجلسة"}));
  await page.locator("[data-nav=saved]").click();await visible(btn("تسميع الموضع"));await page.reload();await visible(btn("تسميع الموضع"));
  const clean=await browser.newContext();const second=await clean.newPage();await second.goto(url+"#saved");await visible(second.getByRole("heading",{name:"قائمة المراجعة فارغة"}));await clean.close();
  await btn("تسميع الموضع").click();await reveal();await btn("أتممت التسميع").click();await home();
  const empty=await page.evaluate(()=>{
    const e=QuranEngine.createEngine(QURAN_DATA,QURAN_LESSONS);
    return e.availableScopes("surah").find(s=>!e.count({kind:"surah",value:s.value},"parallel"))?.value;
  });
  if(empty){
    await configure("surah",empty,"parallel");assert.equal(await btn("ابدأ التسميع").isDisabled(),true);
    await page.getByRole("button",{name:/^اختَر سورة /}).click();assert.equal(await btn("ابدأ التسميع").isEnabled(),true);
  }
  await configure("surah",19,"link");await start();
  const prompt=await page.locator(".prompt-box .quran").textContent();await reveal();
  assert.equal(await page.locator(".verse-box .quran").first().textContent(),prompt);
  assert.equal(await page.locator(".verse-box").count()>=2,true);assert.ok(await page.locator(".explanation a").first().getAttribute("href"));
  await home();await configure("surah",53,"unique");await start();await reveal();assert.ok((await page.locator(".explanation .quran").textContent()).length>0);
  await home();await configure("surah",7,"distinctive");await start();await reveal();assert.ok(await page.locator(".verse-box mark").count()>=1);
  await home();await configure("surah",1,"completion");await start();await reveal();await btn("أحتاج إلى مراجعة").click();
  // Other prompts intervene before this card recurs. Confirm the same reference. 
  for(let i=0;i<2;i++){await reveal();await btn("أتممت التسميع").click()}
  await expectText(page.locator(".session-card"),/إعادة في الجلسة نفسها/);
  await page.locator("[data-nav=sources]").click();await visible(page.getByRole("heading",{name:"مصادر التطبيق"}));await expectText(page.locator("main"),/المكتبة الشاملة/);
  await page.locator("[data-nav=parallels]").click();await page.locator("#directory-surah").selectOption("2");
  await visible(page.getByRole("heading",{name:"متشابهات سورة البقرة"}));
  const directoryCards=await page.evaluate(()=>{
    const e=QuranEngine.createEngine(QURAN_DATA,QURAN_LESSONS);
    const cards=e.list({kind:"surah",value:2},"parallel");
    const seen=new Set();
    return cards.filter(c=>{if(seen.has(c.anchorId))return false;seen.add(c.anchorId);return true}).sort((a,b)=>a.verse.a-b.verse.a);
  });
  assert.equal(await page.locator(".directory-list li").count(),directoryCards.length);
  assert.ok(directoryCards.every((card,i)=>!i||card.verse.a>directoryCards[i-1].verse.a));
  await btn("تسميع المواضع بالترتيب").click();await reveal();
  assert.equal(await page.locator(".comparison").first().getAttribute("data-from"),directoryCards[0].anchorId);
  await btn("أتممت التسميع").click();await reveal();
  assert.equal(await page.locator(".comparison").first().getAttribute("data-to"),directoryCards[1].parallels[0].id);
  await btn("إنهاء الجلسة").click();await page.getByRole("link",{name:"العودة إلى متشابهات السورة"}).click();
  const index=directoryCards.findIndex(c=>c.comparisons.length>1);
  assert.ok(index>=0,"expected a documented verse with two different counterparts");
  await page.locator(".directory-list button").nth(index).click();
  assert.equal(await page.locator(".explanation").count(),0);await reveal();
  const card=directoryCards[index];
  for(const {from,to,lesson} of card.comparisons){
    const block=await chooseComparison(page,from.id,to.id);
    assert.equal(await block.locator(".verse-box .quran").first().textContent(),from.text);
    assert.equal(await block.locator(".verse-box .quran").last().textContent(),to.text);
    assert.equal(await block.locator(".explanation p").textContent(),lesson.note);
    assert.equal(await block.locator("mark").count(),2);
    const hrefs=await block.locator(".citations a").evaluateAll(links=>links.map(a=>a.href));
    assert.deepEqual(new Set(hrefs),new Set([lesson.url,...lesson.sources.map(s=>s.url)]));
  }
  const coveragePage=await ctx.newPage();
  const samples = [
    [2, "2:134", "2:141"], [3, "3:41", "19:10"],
    [4, "4:5", "4:8"], [4, "4:48", "4:116"],
    [4, "4:135", "5:8"], [5, "5:8", "4:135"],
    [4, "4:153", "2:55"], [2, "2:55", "4:153"],
    [5, "5:95", "5:106"], [5, "5:109", "28:65"], [28, "28:65", "5:109"],
    [6, "6:4", "36:46"], [36, "36:46", "6:4"], [6, "6:97", "6:126"],
    [7, "7:78", "7:91"], [7, "7:107", "26:32"], [26, "26:32", "7:107"],
    [8, "8:4", "8:74"], [8, "8:74", "8:4"], [8, "8:28", "64:15"], [64, "64:15", "8:28"],
    [9, "9:2", "9:3"], [9, "9:3", "9:2"], [9, "9:73", "66:9"], [66, "66:9", "9:73"]
  ];
  for(const [surah,from,to] of samples){
    await open("#parallels/"+surah);
    const position=await page.evaluate(({surah,from})=>{
      const entries=new Set(QURAN_LESSONS.parallels.flatMap(p=>[p.a,p.b]).filter(id=>id.startsWith(surah+":")));
      return [...entries].sort((a,b)=>Number(a.split(":")[1])-Number(b.split(":")[1])).indexOf(from);
    },{surah,from});
    assert.ok(position>=0);
    await page.locator(".directory-list button").nth(position).click();
    assert.equal(await page.locator(".comparison").count(),0);
    await reveal();
    const target=await chooseComparison(page,from,to);
    assert.equal(await target.locator(".verse-box mark").count(),2);
    assert.ok((await target.locator(".explanation p").textContent()).length>25);
    assert.ok(await target.locator("a[href*='shamela.ws']").count());
    assert.ok(await target.locator("a[href*='quranenc.com']").count());
  }
  await coveragePage.goto(url+"#parallels/1");
  await visible(coveragePage.locator("#directory-surah"));
  const covered=await coveragePage.evaluate(async()=>{
    let positions=0;
    for(let s=1;s<=114;s++){
      if(s>1){
        const changed=new Promise(resolve=>window.addEventListener("hashchange",resolve,{once:true}));
        const select=document.querySelector("#directory-surah");
        select.value=String(s);select.dispatchEvent(new Event("change"));
        await changed;
      }
      const expected=new Set(QURAN_LESSONS.parallels.flatMap(p=>[p.a,p.b]).filter(id=>id.startsWith(s+":")));
      const rows=document.querySelectorAll(".directory-list li");
      if(expected.size===0 || rows.length!==expected.size || document.querySelector("#directory-surah").value!==String(s))throw new Error("Directory mismatch for surah "+s);
      positions+=rows.length;
    }
    return positions;
  });
  await coveragePage.close();
  for(const width of [320,390,768]){
    await page.setViewportSize({width,height:844});await home();await checkLayout(page,width);
    await page.locator("[data-nav=parallels]").click();await page.locator("#directory-surah").selectOption("2");
    await visible(page.getByRole("heading",{name:"متشابهات سورة البقرة"}));await checkLayout(page,width);
    for(const [surah,name] of [["4","النساء"],["5","المائدة"],["6","الأنعام"],["7","الأعراف"],["8","الأنفال"],["9","التوبة"]]){
      await page.locator("#directory-surah").selectOption(surah);
      await visible(page.getByRole("heading",{name:"متشابهات سورة "+name}));await checkLayout(page,width);
    }
    await home();
    if(width===390){
      await page.screenshot({path:path.join(out,"mobile.png"),fullPage:true});
      await configure("quarter",plan.value,"parallel");await start();await checkLayout(page,width);await reveal();await checkLayout(page,width);
      await page.screenshot({path:path.join(out,"comparison-mobile.png"),fullPage:true});await home();
    }
  }
  await page.locator("[data-nav=saved]").click();await visible(btn("إزالة من مراجعتي").first());
  const before=await page.locator(".saved-item").count();await btn("إزالة من مراجعتي").first().click();
  await page.waitForFunction(n=>document.querySelectorAll(".saved-item").length===n-1,before);
  await page.reload();await visible(page.getByRole("heading",{name:"مراجعتي",exact:true}));assert.equal(await page.locator(".saved-item").count(),before-1);
  // Close the browser itself and reopen the same profile, as a returning learner would.
  const profile=fs.mkdtempSync(path.join(os.tmpdir(),"mutashabihat-profile-"));
  let persistent;
  try{
    persistent=await chromium.launchPersistentContext(profile,{headless:true});
    const firstVisit=await persistent.newPage();await firstVisit.goto(url);
    await firstVisit.getByRole("button",{name:"ابدأ التسميع",exact:true}).click();
    await firstVisit.getByRole("button",{name:"كشف الإجابة",exact:true}).click();
    const ref=await firstVisit.locator(".session-card > .reference").innerText();
    await firstVisit.getByRole("button",{name:"أحتاج إلى مراجعة",exact:true}).click();
    await persistent.close();persistent=undefined;
    persistent=await chromium.launchPersistentContext(profile,{headless:true});
    const reopened=await persistent.newPage();await reopened.goto(url+"#saved");
    await visible(reopened.locator(".saved-item"));assert.equal((await reopened.locator(".saved-item h2").innerText()).trim(),ref.trim());
  }finally{
    await persistent?.close();
    if(path.dirname(path.resolve(profile))===path.resolve(os.tmpdir())&&path.basename(profile).startsWith("mutashabihat-profile-")){
      try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:6,retryDelay:350})}
      catch(error){console.warn("Temporary browser profile cleanup:",error.code)}
    }
  }
  const pairReview=await checkPairReview(chromium,url,out);
  assert.deepEqual(errors,[]);console.log(JSON.stringify({passed:true,url,coveredPositions:covered,firstPair:[plan.card.anchorId,plan.card.parallels[0].id],pairReview,widths:[320,390,768,1300],viewFiles:out}));
}finally{await browser?.close();server?.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});
