"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const root = join(__dirname, "..");
const entry = readFileSync(join(root, "index.html"), "utf8");
for (const [, file] of entry.matchAll(/<script defer src="\.\/(data\/[\w-]+\.js)"><\/script>/g)) {
  if (!file.includes("gharib")) require(join(root, file));
}
for (const file of require("../data/scripts.js").parallels) {
  require(join(root, file));
}
const data = globalThis.QURAN_DATA;
const lessons = globalThis.QURAN_LESSONS.parallels;
const key = (a, b) => [a, b].sort().join("|");
const byPair = new Map(lessons.map(p => [key(p.a, p.b), p]));
const words = text => text.normalize("NFD")
  .replace(/[\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/gu, "")
  .replace(/ٱ/gu, "ا").replace(/ى/gu, "ي").trim().split(/\s+/u);

test("indexed passages distinguish actual verbal repetitions from incidental group labels", () => {
  for (const [s, first] of [[16, 11], [51, 20], [54, 36]]) {
    const ids = [first, first + 1, first + 2].map(a => s + ":" + a);
    for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) {
      assert.ok(byPair.has(key(ids[a], ids[b])));
    }
  }
  for (const other of ["33:26", "59:2", "98:1"]) {
    assert.ok(!byPair.has(key("4:123", other)));
  }
});

test("the remaining surahs cover complete repetitions, four words within a surah, and six across surahs", () => {
  const index = new Map();
  for (const [s, a, , text] of data.verses) {
    const verse = s + ":" + a, w = words(text);
    const phrases = new Set(["full/" + w.join(" ")]);
    for (const length of [4, 6]) {
      for (let i = 0; i + length <= w.length; i++) {
        phrases.add((length === 4 ? s : "all") + "/" + w.slice(i, i + length).join(" "));
      }
    }
    for (const phrase of phrases) {
      const prior = index.get(phrase) || [];
      if (s >= 10) {
        for (const other of prior) assert.ok(byPair.has(key(verse, other)), "missing " + verse + " / " + other);
      }
      prior.push(verse);
      index.set(phrase, prior);
    }
  }
});

test("identical refrain verses link to distinct surrounding text and both interpretations", () => {
  const lesson = byPair.get(key("55:16", "55:18"));
  assert.ok(lesson);
  assert.match(lesson.note, /الرَّ|ٱلرَّ|الرحمن/);
  const linked = [lesson.url, ...lesson.sources.map(s => s.url)];
  for (const v of [16, 18]) {
    assert.ok(linked.some(url => url.includes("arabic_mokhtasar/55/" + v + "#")));
  }
  assert.ok(linked.filter(url => /shamela\.ws\/book\/1407\/\d+#p\d+$/.test(url)).length >= 2);
});

test("identical-verse cues preserve the vocalized Hafs reading and point to distinct context", () => {
  const readings = new Map(data.verses.map(([s,a,,text]) => [s + ":" + a,
    text.normalize("NFC").replace(/[\u0640\u06d6-\u06dc\u06de\u06e9]/gu, "").trim().replace(/\s+/gu, " ")
  ]));
  for (const lesson of lessons.filter(p => p.note.startsWith("يتكرر لفظ الآية. لتمييز موضع"))) {
    assert.equal(readings.get(lesson.a), readings.get(lesson.b), lesson.a + " / " + lesson.b);
    const cues = [...lesson.note.matchAll(/«([^»]+)»/gu)].map(m => m[1]);
    assert.equal(cues.length, 2);
    assert.notEqual(cues[0], cues[1], lesson.a + " / " + lesson.b);
  }
});
