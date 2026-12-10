"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const button = (page, name) => page.getByRole("button", { name, exact: true });
const dueButton = page => button(page, "ابدأ مراجعة اليوم");

async function visible(locator) {
  await locator.waitFor({ state: "visible", timeout: 12000 });
}

async function chooseComparison(page, from, to) {
  const target = page.locator(`.comparison[data-from="${from}"][data-to="${to}"]`);
  if (!await target.isVisible()) {
    const select = page.locator("#comparison-choice");
    if (!await select.isVisible()) await button(page, "بقية النظائر").click();
    await select.selectOption(from + "|" + to);
  }
  await visible(target);
  assert.equal(await page.locator(".comparison:visible").count(), 1);
  return target;
}

async function checkPairReview(chromium, url, out) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "mutashabihat-pair-"));
  const localDate = (date, time) => new Date(`2026-12-${date}T${time}:00+03:00`);
  const browserOptions = { headless: true, timezoneId: "Europe/Istanbul", viewport: { width: 320, height: 844 } };
  const errors = [];
  let context;

  async function reopen(date, time, hash) {
    if (context) await context.close();
    context = await chromium.launchPersistentContext(profile, browserOptions);
    const page = context.pages()[0] || await context.newPage();
    page.on("pageerror", error => errors.push(error.message));
    await page.clock.setFixedTime(localDate(date, time));
    await page.goto(url + hash);
    await visible(page.locator("main h1"));
    return page;
  }
  async function expectNoDue(page) {
    await visible(page.getByRole("heading", { name: "مراجعة اليوم", exact: true }));
    const start = dueButton(page);
    assert.ok(!await start.isVisible() || !await start.isEnabled(), "No exercises are due yet");
  }
  async function openSaved(page) {
    await page.locator("a[data-nav=saved]").click();
    await visible(page.getByRole("heading", { name: "مراجعة اليوم", exact: true }));
  }
  async function revealPair(page, from, to) {
    await visible(button(page, "كشف الإجابة"));
    assert.equal(await page.locator(".comparison, #comparison-choice").count(), 0);
    await button(page, "كشف الإجابة").click();
    await visible(page.locator(".comparison"));
    assert.equal(await page.locator(".comparison").count(), 1);
    assert.equal(await page.locator(".comparison").getAttribute("data-from"), from);
    assert.equal(await page.locator(".comparison").getAttribute("data-to"), to);
    assert.ok((await page.locator(".comparison .explanation p").innerText()).length > 0);
  }
  async function widthFits(page) {
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "Fits 320px");
  }

  try {
    let page = await reopen("08", "23:56", "#parallels/7");
    await button(page, "اتلُ الآية ٨٥ من سورة الأعراف").click();
    const fixture = await page.evaluate(() => {
      const engine = QuranEngine.createEngine(QURAN_DATA, QURAN_LESSONS);
      const pairs = engine.getCard("completion|7:85").comparisons;
      const alternate = pairs.find((pair, i) => i > 0 && pair.to.s !== 7);
      const ref = v => `سورة ${v.surahName} · الآية ${new Intl.NumberFormat("ar-EG").format(v.a)}`;
      return {
        from: pairs[0].from.id, primary: pairs[0].to.id, to: alternate.to.id,
        fromRef: ref(alternate.from), toRef: ref(alternate.to),
        primaryNote: pairs[0].lesson.note, alternateNote: alternate.lesson.note, count: pairs.length
      };
    });
    await revealPair(page, fixture.from, fixture.primary);
    assert.equal(await page.locator(".comparison .explanation p").innerText(), fixture.primaryNote);
    assert.equal(await page.locator("#comparison-choice:visible").count(), 0);
    await widthFits(page);
    const alternatives = button(page, "بقية النظائر");
    assert.equal(await alternatives.getAttribute("aria-expanded"), "false");
    await alternatives.click();
    assert.equal(await alternatives.getAttribute("aria-expanded"), "true");
    assert.equal(await page.locator("#comparison-choice option").count(), fixture.count);
    const block = await chooseComparison(page, fixture.from, fixture.to);
    assert.equal(await block.locator(".explanation p").innerText(), fixture.alternateNote);
    await widthFits(page);
    await button(block, "احفظ الآيتين للمراجعة").click();
    // Reopen the same alternate on this attempt. It cannot be queued twice.
    await chooseComparison(page, fixture.from, fixture.primary);
    const savedAgain = await chooseComparison(page, fixture.from, fixture.to);
    const save = button(savedAgain, "احفظ الآيتين للمراجعة");
    assert.ok(!await save.isVisible() || !await save.isEnabled(), "Alternate already marked for retry");
    await page.screenshot({ path: path.join(out, "saved-pair-mobile.png"), fullPage: true });
    await button(page, "أتممت التسميع").click();
    await visible(page.getByText("إعادة في الجلسة نفسها", { exact: true }));
    await revealPair(page, fixture.from, fixture.to);
    await button(page, "أتممت التسميع").click();
    await visible(page.getByRole("heading", { name: "انتهت الجلسة", exact: true }));
    await openSaved(page);
    await expectNoDue(page);
    const saved = page.locator(".saved-item");
    assert.equal(await saved.count(), 1);
    const title = await saved.locator("h2").innerText();
    assert.ok(title.includes(fixture.fromRef) && title.includes(fixture.toRef), title);

    page = await reopen("09", "00:03", "#saved");
    assert.equal(await page.locator(".saved-item").count(), 1);
    await visible(dueButton(page));
    await widthFits(page);
    await page.screenshot({ path: path.join(out, "due-pair-mobile.png"), fullPage: true });
    await dueButton(page).click();
    await revealPair(page, fixture.from, fixture.to);
    await button(page, "أتممت التسميع").click();
    await visible(page.getByRole("heading", { name: "انتهت الجلسة", exact: true }));
    await openSaved(page);
    await expectNoDue(page);

    await page.clock.setFixedTime(localDate("11", "23:59"));
    await page.reload();
    await expectNoDue(page);
    await page.clock.setFixedTime(localDate("12", "00:01"));
    await page.reload();
    await visible(dueButton(page));
    await dueButton(page).click();
    await revealPair(page, fixture.from, fixture.to);
    // Explicitly saving the primary and marking the same attempt wrong creates one retry.
    await button(page.locator(".comparison"), "احفظ الآيتين للمراجعة").click();
    await button(page, "أحتاج إلى مراجعة").click();
    await visible(page.getByText("إعادة في الجلسة نفسها", { exact: true }));
    await revealPair(page, fixture.from, fixture.to);
    await button(page, "أتممت التسميع").click();
    await visible(page.getByRole("heading", { name: "انتهت الجلسة", exact: true }));
    await openSaved(page);
    await expectNoDue(page);
    page = await reopen("13", "00:02", "#saved");
    await visible(dueButton(page));
    await dueButton(page).click();
    await revealPair(page, fixture.from, fixture.to);
    await button(page, "أتممت التسميع").click();
    await visible(page.getByRole("heading", { name: "انتهت الجلسة", exact: true }));
    // A record saved by the previously published version still opens in the due queue.
    await page.evaluate(() => {
      const id = "completion|1:1";
      localStorage.setItem("mutashabihat.review.v1:" + id, JSON.stringify({ id, when: Date.now() - 86400000 }));
    });
    await openSaved(page);
    assert.equal(await page.locator(".saved-item").count(), 2);
    await dueButton(page).click();
    await visible(button(page, "كشف الإجابة"));
    assert.match(await page.locator(".session-card > .reference").innerText(), /سورة الفاتحة · الآية ١/);
    await button(page, "كشف الإجابة").click();
    await button(page, "أتممت التسميع").click();
    await visible(page.getByRole("heading", { name: "انتهت الجلسة", exact: true }));
    assert.deepEqual(errors, []);
    return { savedAlternate: [fixture.from, fixture.to], alternatives: fixture.count, localMidnight: true, delayedSuccessDays: 3, legacyRow: true };
  } finally {
    await context?.close();
    if (path.dirname(profile) === os.tmpdir() && path.basename(profile).startsWith("mutashabihat-pair-")) {
      try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 6, retryDelay: 350 }); }
      catch (error) { console.warn("Temporary pair review profile cleanup:", error.code); }
    }
  }
}

module.exports = { chooseComparison, checkPairReview };
