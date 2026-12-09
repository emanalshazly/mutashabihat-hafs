"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
require("../data/quran.js");
require("../data/gharib.js");

const { source, lookup, surahsWithEntries, ayahsWithEntries } = globalThis.QuranGharib;

test("each Quran verse resolves to its own source and book coverage spans all surahs and juz", () => {
  const glossedSurahs = new Set(), glossedParts = new Set(), sourceLinks = new Set();
  let explained = 0, empty = 0;
  for (const [surah, ayah, quarter] of globalThis.QURAN_DATA.verses) {
    const { text, sourceUrl } = lookup(surah, ayah);
    assert.equal(typeof text, "string");
    assert.doesNotMatch(text, /<[^>]+>/);
    assert.equal(sourceUrl, `https://quranpedia.net/ayahs/${surah}/${ayah}/1/2013`);
    sourceLinks.add(sourceUrl);
    if (text) {
      explained++;
      glossedSurahs.add(surah);
      glossedParts.add(Math.ceil(quarter / 8));
    } else {
      empty++;
    }
  }
  assert.equal(sourceLinks.size, 6236);
  assert.equal(ayahsWithEntries, explained);
  assert.equal(surahsWithEntries, glossedSurahs.size);
  assert.equal(glossedSurahs.size, 114);
  assert.equal(glossedParts.size, 30);
  assert.ok(empty > 0);
  assert.equal(explained + empty, 6236);
  assert.equal(source.url, "https://quranpedia.net/book/2013");
  assert.equal(source.licenseUrl, "https://quranpedia.net/dumps/LICENSE.md");
  assert.match(source.sha256, /^[a-f0-9]{64}$/);
  assert.equal(source.editionUrl, "https://quranenc.com/ar/browse/arabic_seraj");
  assert.equal(source.editionVersion, "1.0.0");
  const published = Array.from({length: 115}, () => []);
  for (const [surah, ayah] of globalThis.QURAN_DATA.verses) published[surah].push(lookup(surah, ayah).text);
  assert.equal(createHash("sha256").update(JSON.stringify(published)).digest("hex"), source.editionSha256);
});

test("separate glosses, quoted ayahs and source-silent verses retain their boundaries", () => {
  const first = lookup(1, 2).text.split("\n");
  assert.equal(first.length, 2);
  assert.match(first[0], /^رَبِّ:/u);
  assert.match(first[1], /^الْعَالَمِينَ:/u);
  assert.equal(lookup(1, 3).text, "");
  assert.match(lookup(37, 143).text, /\{.+\} \[الأنبياء: 87\]/u);
  assert.match(lookup(87, 18).text, /\{.+\}/u);
  assert.equal(lookup("80", "31").text, "وَأَبًّا: كَلَأً لِلْبَهَائِمِ.");
  assert.match(lookup(114, 4).text, /\nالْخَنَّاسِ:/u);
});

test("invalid references never pick up an adjacent ayah", () => {
  for (const coords of [[0,1], [115,1], [1,0], [1,8], [NaN,2], [2,1.5], ["abc",3]]) {
    assert.deepEqual(lookup(...coords), { text: "", sourceUrl: "" });
  }
});
