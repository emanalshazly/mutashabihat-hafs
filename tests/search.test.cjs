const test = require("node:test");
const assert = require("node:assert/strict");
require("../data/quran.js");
const { fold, create } = require("../search.js");

const verses = QURAN_DATA.verses.map(([s, a, , text]) => ({ id: s + ":" + a, text }));
const finder = create(verses);
const ids = query => finder.find(query, 7000).results.map(v => v.id);

test("ordinary spelling finds the Uthmani verse", () => {
  for (const [query, id] of [
    ["الحمد لله رب العالمين", "1:2"],
    ["ويقيمون الصلاة", "2:3"],
    ["خلق السماوات والأرض", "6:1"],
    ["يا أيها الذين آمنوا", "2:104"],
    ["أولئك على هدى من ربهم", "2:5"],
    ["إن الله لا يستحيي", "2:26"],
    ["والأبصار والأفئدة", "16:78"],
    ["سبحان الذي أسرى بعبده", "17:1"],
    ["إبراهيم", "2:124"]
  ]) assert.ok(ids(query).includes(id), query);
});

test("Egyptian typing habits and vowel marks give the same result", () => {
  assert.deepEqual(ids("فى الارض"), ids("في الأرض"));
  assert.deepEqual(ids("الجنه"), ids("الجنة"));
  assert.equal(fold("ٱلْحَمْدُ لِلَّهِ"), fold("الحمد لله"));
});

test("short or unmatched input returns nothing and long lists are capped", () => {
  assert.deepEqual(finder.find("و").results, []);
  assert.equal(finder.find("و").short, true);
  assert.equal(finder.find("").total, 0);
  assert.equal(finder.find("قطار سريع جدا").total, 0);
  const common = finder.find("الله");
  assert.equal(common.results.length, 50);
  assert.ok(common.total > 1000);
});
