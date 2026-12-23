"use strict";

// Offline use after one visit, and keyboard use of the mushaf.
// Pass a built site directory to test a release; without one the source is tested.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_PACKAGE || "playwright");

const root = path.resolve(process.argv[2] || path.join(__dirname, ".."));
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".ttf": "font/ttf", ".png": "image/png", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json" };

async function checkOffline() {
  const server = http.createServer((req, res) => {
    const name = decodeURIComponent(req.url.split("?")[0]);
    const file = path.join(root, name.endsWith("/") ? name + "index.html" : name);
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": types[path.extname(file)] || "text/plain", "Cache-Control": "no-store" });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const url = "http://127.0.0.1:" + server.address().port + "/";
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ viewport: { width: 390, height: 820 } });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));

    await page.goto(url + "#mushaf/1");
    const ayah = page.locator(".mushaf-ayah").nth(1);
    await ayah.waitFor();
    await page.getByRole("button", { name: "إخفاء الآيات للتسميع", exact: true }).click();
    assert.match(await ayah.getAttribute("aria-label"), /مخفية/);
    await ayah.focus();
    await page.keyboard.press("Enter");
    assert.ok(await ayah.evaluate(node => node.classList.contains("revealed")));
    assert.equal(await ayah.getAttribute("aria-label"), null);
    await page.keyboard.press("Space");
    assert.match(await ayah.getAttribute("aria-label"), /مخفية/);
    await page.getByRole("button", { name: "إظهار جميع الآيات", exact: true }).click();
    assert.equal(await ayah.getAttribute("aria-label"), null);
    await ayah.focus();
    await page.keyboard.press("Enter");
    await page.waitForURL("**/#session");

    // One visit only: wait for the worker to finish installing, then drop the server.
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await new Promise(resolve => { server.close(resolve); server.closeAllConnections(); });
    await context.setOffline(true);
    for (const [hash, selector] of [["#parallels/2", ".directory-list li"], ["#gharib/72/3", ".word-meanings"], ["#mushaf/300", ".mushaf-ayah"]]) {
      await page.goto(url + hash);
      await page.reload();
      await page.locator(selector).first().waitFor({ timeout: 15000 });
    }
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ passed: true, root, offlineAfterOneVisit: true, mushafKeyboard: true }));
  } finally {
    await browser?.close();
    server.close();
  }
}

checkOffline().catch(error => { console.error(error); process.exitCode = 1; });
