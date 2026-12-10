"use strict";

const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_PACKAGE || "playwright");

async function checkAudio() {
  const root = path.resolve(__dirname, "..");
  const base = process.env.QURAN_TEST_URL || "http://127.0.0.1:4208/";
  let server, browser;
  try {
    if (!process.env.QURAN_TEST_URL) {
      server = spawn(process.execPath, ["tools/serve.cjs", "4208", "127.0.0.1"], { cwd: root, windowsHide: true, stdio: ["ignore", "pipe", "inherit"] });
      await new Promise((resolve, reject) => {
        server.stdout.once("data", resolve);
        server.once("error", reject);
        server.once("exit", code => reject(Error("Local server exit " + code)));
      });
    }
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 320, height: 790 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.addInitScript(() => {
      // Observe the native decoder and seek near the end without replacing playback.
      const NativeAudio = window.Audio;
      window.Audio = function (...args) { return window.testAudio = new NativeAudio(...args); };
    });
    await page.goto(base + "#audio", { waitUntil: "domcontentloaded" });
    const library = page.locator(".audio-library");
    await library.waitFor();
    const select = name => library.getByRole("combobox", { name, exact: true });
    const play = () => library.getByRole("button", { name: "استمع إلى الآية", exact: true }).click();
    const status = () => library.locator(".audio-status").textContent();
    const playing = () => page.waitForFunction(() => window.testAudio?.currentTime > 0 && !window.testAudio.paused, null, { timeout: 45000 });
    const finishRound = () => page.evaluate(() => { window.testAudio.currentTime = window.testAudio.duration - 0.13; });
    const playingRound = n => library.getByText("الاستماع " + new Intl.NumberFormat("ar-EG").format(n) + " من ٣", { exact: true }).waitFor();

    const entries = await select("القارئ").locator("option").evaluateAll(options => options.map(option => option.value));
    assert.equal(entries.length, 6);
    const coverage = await page.evaluate(entries => {
      let checked = 0;
      for (const reader of entries) {
        QURAN_DATA.verses.forEach(([surah, ayah], i) => {
          const href = new URL(QuranAudio.audioUrl(surah, ayah, reader));
          if (href.hostname !== "cdn.islamic.network" || !href.pathname.endsWith("/" + reader + "/" + (i + 1) + ".mp3")) {
            throw Error("Incorrect audio mapping for " + reader + ", " + surah + ":" + ayah);
          }
          checked++;
        });
      }
      return checked;
    }, entries);
    assert.equal(coverage, 6236 * 6);
    assert.equal(await select("السورة").locator("option").count(), 114);
    await select("السورة").selectOption("114");
    assert.equal(await select("الآية").locator("option").count(), 6);
    await select("الآية").selectOption("6");
    assert.match(await library.locator(".verse-box .quran").textContent(), /ٱلنَّاسِ/);
    await select("القارئ").selectOption("ar.alafasy");
    await select("عدد مرات الاستماع").selectOption("3");
    await play();
    await playing();
    assert.match(await page.evaluate(() => window.testAudio.currentSrc), /ar.alafasy\/6236\.mp3$/);
    await library.getByRole("button", { name: "إيقاف مؤقت", exact: true }).click();
    assert.ok(await page.evaluate(() => window.testAudio.paused));
    await library.getByRole("button", { name: "استئناف التلاوة", exact: true }).click();
    for (let i = 1; i <= 3; i++) { await playingRound(i); await finishRound(); }
    await library.getByText("اكتمل الاستماع.", { exact: true }).waitFor();

    await select("عدد مرات الاستماع").selectOption("loop");
    await play();
    await playing();
    await finishRound();
    await library.getByText("الاستماع ٢", { exact: true }).waitFor();
    await library.getByRole("button", { name: "إيقاف التلاوة", exact: true }).click();
    assert.ok(await page.evaluate(() => window.testAudio.paused && !window.testAudio.hasAttribute("src")));
    await play();
    await playing();
    await select("الآية").selectOption("1");
    assert.ok(await page.evaluate(() => window.testAudio.paused && !window.testAudio.hasAttribute("src")));

    const failUrl = "**/ar.abdurrahmaansudais/*.mp3";
    await page.route(failUrl, route => route.abort());
    await select("القارئ").selectOption("ar.abdurrahmaansudais");
    await play();
    await library.getByText(/تعذّر تشغيل التلاوة/).waitFor();
    assert.match(await status(), /أعد المحاولة/);
    await page.unroute(failUrl);
    await play();
    await playing();
    await page.goto(base + "#home", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "ابدأ التسميع", exact: true }).click();
    assert.equal(await page.locator(".verse-audio, .recitation-player").count(), 0);
    await page.getByRole("button", { name: "كشف الإجابة", exact: true }).click();
    const versePlayer = page.locator(".verse-audio").first();
    await versePlayer.locator("summary").click();
    assert.equal(await versePlayer.getByRole("combobox", { name: "القارئ", exact: true }).inputValue(), "ar.abdurrahmaansudais");
    await versePlayer.getByRole("button", { name: "استمع إلى الآية", exact: true }).click();
    await playing();
    await versePlayer.locator("summary").click();
    await page.waitForFunction(() => window.testAudio.paused && !window.testAudio.hasAttribute("src"));
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ passed: true, base, readers: entries.length, verseAudioMappings: coverage, realMediaPlayback: true, finiteAndContinuousRepeat: true, pausedAndResumed: true, failedMediaRecovery: true, hiddenUntilReveal: true }));
  } finally {
    if (server) server.kill();
    if (browser) await browser.close();
  }
}
checkAudio().catch(error => { console.error(error); process.exitCode = 1; });
