"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const {spawn} = require("node:child_process");
const {chromium} = require(process.env.PLAYWRIGHT_PACKAGE || "playwright");
const {chooseComparison} = require("./pair-flow.cjs");

async function checkStudy() {
  const url = process.env.QURAN_TEST_URL || "http://127.0.0.1:4267/";
  let server, browser;
  try {
    if (!process.env.QURAN_TEST_URL) {
      server = spawn(process.execPath, ["tools/serve.cjs", "4267", "127.0.0.1"], {cwd:path.resolve(__dirname,".."), windowsHide:true, stdio:["ignore","pipe","inherit"]});
      await new Promise((resolve, reject) => {
        server.stdout.once("data", resolve);
        server.once("error", reject);
        server.once("exit", code => reject(Error("Local server exit " + code)));
      });
    }
    browser = await chromium.launch({headless:true});
    const page = await browser.newPage({viewport:{width:390,height:820}, timezoneId:"Europe/Istanbul"});
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const go = async hash => {
      await page.goto(url + "#" + hash, {waitUntil:"domcontentloaded"});
      await page.locator("main h1").waitFor();
    };
    const meanings = page.locator(".word-meanings");
    await go("gharib/72/3");
    assert.equal(await meanings.textContent(), await page.evaluate(() => QuranGharib.lookup(72,3).text));
    await go("gharib/1/2");
    assert.match((await meanings.textContent()).normalize("NFD").replace(/\p{M}/gu,""), /العالمين/);
    assert.equal(await page.locator(".gharib-entry a").getAttribute("href"), "https://quranpedia.net/ayahs/1/2/1/2013");
    await page.getByRole("link",{name:"الآية التالية",exact:true}).click();
    await page.getByText("لم يورد المصدر شرحًا مستقلًا لهذه الآية.").waitFor();
    await page.locator("#gharib-surah").selectOption("114");
    await page.waitForFunction(() => document.querySelector("#gharib-ayah")?.options.length === 6);
    await page.locator("#gharib-ayah").selectOption("6");
    await page.waitForURL("**/#gharib/114/6");
    await meanings.waitFor();
    for (const width of [320,390,768,1280]) {
      await page.setViewportSize({width,height:820});
      await page.evaluate(() => document.fonts.ready);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "layout "+width);
    }
    await page.getByRole("button",{name:"اتلُ الآية من حفظك"}).click();
    await page.getByRole("button",{name:"كشف الإجابة"}).waitFor();
    assert.match(await page.locator(".session-card .reference").textContent(), /الناس.*٦/);
    await page.locator("[data-nav=home]").click();
    await page.locator("#daily-goal").selectOption("1");
    const count = page.locator(".goal-total strong");
    assert.equal(await count.textContent(),"٠");
    const train = async () => {
      await go("parallels/10");
      await page.locator(".directory-list button").first().click();
      const reveal = page.getByRole("button",{name:"كشف الإجابة",exact:true});
      await reveal.waitFor();
      assert.equal(await page.locator(".verse-tools").count(),0);
      await reveal.click();
      const tools = page.locator(".verse-tools").first();
      await tools.locator(".verse-gharib summary").click();
      await tools.locator(".gharib-entry a").waitFor();
      assert.ok(await tools.locator(".verse-audio summary").isVisible());
      await page.getByRole("button",{name:"أتممت التسميع",exact:true}).click();
      await page.locator(".result-goal").waitFor();
      assert.match(await page.locator(".result-goal").textContent(), /أتممت هدفك/);
      await page.locator("[data-nav=home]").click();
      assert.equal(await count.textContent(),"١");
    };
    await train();
    await train();
    await page.reload({waitUntil:"domcontentloaded"});
    assert.equal(await page.locator("#daily-goal").inputValue(),"1");
    assert.equal(await count.textContent(),"١");
    assert.equal(await page.locator(".practice-week li").count(),7);
    await page.locator("[data-nav=audio]").click();
    await page.locator(".audio-library").waitFor();
    await page.getByRole("button",{name:"اتلُ الآية من حفظك"}).click();
    await page.getByRole("button",{name:"كشف الإجابة"}).waitFor();
    assert.match(await page.locator(".session-card .reference").textContent(), /الفاتحة.*١/);
    await page.locator("[data-nav=home]").click();
    assert.equal(await count.textContent(),"١");
    for (const [from,to,name,number] of [
      ["10:34","10:35","يونس","٣٤"],
      ["16:11","16:13","النحل","١١"],
      ["20:6","62:1","طه","٦"],
      ["62:1","20:6","الجمعة","١"],
      ["55:32","55:77","الرحمن","٣٢"],
      ["100:7","100:8","العاديات","٧"]
    ]) {
      await go("parallels/" + from.split(":")[0]);
      await page.getByRole("button",{name:"اتلُ الآية " + number + " من سورة " + name,exact:true}).click();
      assert.equal(await page.locator(".comparison").count(),0);
      await page.getByRole("button",{name:"كشف الإجابة",exact:true}).click();
      const pair = await chooseComparison(page,from,to);
      assert.equal(await pair.locator(".verse-box mark").count(),2);
      assert.ok((await pair.locator(".explanation p").innerText()).length > 20);
      assert.ok(await pair.locator('a[href*="shamela.ws/book/"]').count());
      assert.ok(await pair.locator('a[href*="quranenc.com/"]').count() >= 2);
      if (from === "100:7") assert.ok(await pair.locator('a[href*="shamela.ws/book/3580/"], a[href*="shamela.ws/book/1403/"]').count());
    }
    await go("sources");
    await page.getByRole("link",{name:"بيانات الموسوعة القرآنية",exact:true}).waitFor();
    assert.equal(await page.getByRole("link",{name:"رخصة البيانات",exact:true}).getAttribute("href"),"https://quranpedia.net/dumps/LICENSE.md");
    assert.equal(await page.getByRole("link",{name:"نص الكتاب في موسوعة القرآن الكريم",exact:true}).getAttribute("href"),"https://quranenc.com/ar/browse/arabic_seraj");
    assert.equal(await page.evaluate(() => QURAN_LESSONS.parallels.some(p =>
      [p.a,p.b].includes("4:123") && [p.a,p.b].includes("98:1"))),false);
    assert.deepEqual(errors,[]);
    console.log("PASS Gharib full/empty, attributed source, selectors and mobile layout, hidden recall aids, daily goal, seven-day view, persistence, and sourced new pairs within and across surahs in both directions. "+url);
  } finally {
    await browser?.close(); server?.kill();
  }
}
checkStudy().catch(error => { console.error(error); process.exitCode=1; });
