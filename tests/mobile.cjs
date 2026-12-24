"use strict";

// Phone navigation, hidden contrast words by keyboard, and direct mushaf loading.
const assert = require("node:assert/strict");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { chromium } = require(process.env.PLAYWRIGHT_PACKAGE || "playwright");

async function checkMobile() {
  const url = process.env.QURAN_TEST_URL || "http://127.0.0.1:4229/";
  let server, browser;
  try {
    if (!process.env.QURAN_TEST_URL) {
      server = spawn(process.execPath, ["tools/serve.cjs", "4229", "127.0.0.1"], { cwd: path.resolve(__dirname, ".."), windowsHide: true, stdio: ["ignore", "pipe", "inherit"] });
      await new Promise((resolve, reject) => {
        server.stdout.once("data", resolve);
        server.once("error", reject);
        server.once("exit", code => reject(Error("Local server exit " + code)));
      });
    }
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 320, height: 700 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));

    await page.goto(url + "#mushaf/1");
    await page.locator(".mushaf-ayah.has-parallel").first().waitFor();

    const bar = await page.locator(".head-inner nav").boundingBox();
    assert.ok(Math.abs(bar.y + bar.height - 700) <= 1, "bar sits at the bottom");
    assert.ok(bar.height <= 64, "bar is one row");
    for (const item of await page.locator(".head-inner nav>a, #nav-more").all()) {
      const box = await item.boundingBox();
      assert.ok(box.height >= 44 && box.x >= 0 && box.x + box.width <= 320);
      assert.ok(await item.evaluate(node => node.scrollWidth <= node.clientWidth), "label fits");
    }

    const more = page.locator("#nav-more"), gharib = page.locator("[data-nav=gharib]");
    assert.equal(await gharib.isVisible(), false);
    await more.click();
    assert.equal(await more.getAttribute("aria-expanded"), "true");
    await page.keyboard.press("Escape");
    assert.equal(await gharib.isVisible(), false);
    assert.ok(await more.evaluate(node => node === document.activeElement));
    await more.click();
    await gharib.click();
    await page.waitForURL("**/#gharib");
    assert.equal(await gharib.isVisible(), false);
    await page.locator("#nav-more.is-current").waitFor();
    // The glossary loads on demand, so wait for the page to reach its full height.
    await page.locator(".word-meanings").waitFor();

    // The last control of a page stays above the bar.
    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
    const foot = await page.locator(".site-foot").boundingBox();
    assert.ok(foot.y + foot.height <= bar.y + 1, `footer ends at ${foot.y + foot.height}, bar starts at ${bar.y}`);

    await page.goto(url + "#parallels/2");
    await page.locator(".directory-list button").first().click();
    await page.getByRole("button", { name: "كشف الإجابة", exact: true }).click();
    const mark = page.locator(".comparison mark").first();
    assert.equal(await mark.getAttribute("role"), null);
    await page.getByRole("button", { name: "أخفِ الكلمة الفارقة", exact: true }).click();
    assert.match(await mark.getAttribute("aria-label"), /مخفية/);
    await mark.focus();
    await page.keyboard.press("Enter");
    assert.ok(await mark.evaluate(node => node.classList.contains("revealed")));
    assert.equal(await mark.getAttribute("aria-label"), null);
    await page.keyboard.press("Space");
    assert.match(await mark.getAttribute("aria-label"), /مخفية/);
    await page.getByRole("button", { name: "أظهر الكلمة الفارقة", exact: true }).click();
    assert.equal(await mark.getAttribute("tabindex"), null);

    // Each comparison says what kind of explanation it is and offers an error report.
    const kind = await page.locator(".comparison .explanation-kind").first().innerText();
    assert.match(kind, /توجيه مسنود|مقارنة لفظية/);
    const report = await page.locator(".comparison .report-link").first().getAttribute("href");
    assert.match(new URL(report).searchParams.get("body"), /الموضع: .+ مع /);

    // Search by ordinary spelling, then open the verse or recite it.
    await page.locator("a.tool-btn[data-nav=search]").click();
    await page.locator("#search-input").fill("ويقيمون الصلاه");
    const hit = page.locator('.search-results li[data-id="2:3"]');
    await hit.waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await hit.locator("a.btn").click();
    await page.waitForURL("**/#mushaf/2");
    await page.locator('.mushaf-ayah[data-id="2:3"]').waitFor();
    await page.goBack();
    assert.equal(await page.locator("#search-input").inputValue(), "ويقيمون الصلاه");
    await hit.getByRole("button").click();
    await page.getByRole("button", { name: "كشف الإجابة", exact: true }).waitFor();

    // Wide screens keep every link inline, with no "more" button.
    await page.setViewportSize({ width: 1200, height: 800 });
    assert.equal(await more.isVisible(), false);
    assert.equal(await gharib.isVisible(), true);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ passed: true, mobileNav: true, clozeKeyboard: true, mushafDirectLoad: true }));
  } finally {
    await browser?.close();
    server?.kill();
  }
}

checkMobile().catch(error => { console.error(error); process.exitCode = 1; });
