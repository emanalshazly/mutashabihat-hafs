"use strict";
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { test } = require("node:test");
const { createEngine } = require("../engine.js");
const entry = readFileSync(join(__dirname, "../index.html"), "utf8");
for (const match of entry.matchAll(/<script defer src="\.\/(data\/[\w-]+\.js)"><\/script>/g)) {
  require(join(__dirname, "..", match[1]));
}
const lazy = require("../data/scripts.js");
for (const file of [...lazy.parallels, lazy.gharib]) {
  require(join(__dirname, "..", file));
}
const data = globalThis.QURAN_DATA;
const lessons = globalThis.QURAN_LESSONS;
const engine = createEngine(data, lessons);
const range = (kind, value) => ({ kind, value });

test("directory and short-session selections preserve their first card and all named counterparts", () => {
  for (const {value} of engine.availableScopes("surah")) {
    const scope = range("surah", value);
    const ids = engine.entryIds(scope, "parallel");
    const byAnchor = new Map();
    for (const id of ids) {
      const [, anchor, other] = id.split("|");
      if (!byAnchor.has(anchor)) byAnchor.set(anchor, []);
      byAnchor.get(anchor).push(other);
    }
    const cards = engine.parallelPositions(scope);
    assert.deepEqual(cards.map(card => card.anchorId), [...byAnchor.keys()]);
    for (const card of cards) {
      const others = byAnchor.get(card.anchorId);
      assert.equal(card.id, ["parallel", card.anchorId, others[0]].join("|"));
      assert.deepEqual(card.parallels.map(v => v.id), others);
    }
  }
});

test("every surah, juz, hizb and quarter contains completion prompts from that range", () => {
  for (const [kind, expected] of [["surah", 114], ["juz", 30], ["hizb", 60], ["quarter", 240]]) {
    const scopes = engine.availableScopes(kind);
    assert.equal(scopes.length, expected);
    let sum = 0;
    for (const { value } of scopes) {
      const scope = range(kind, value);
      const cards = engine.list(scope, "completion");
      assert.ok(cards.length > 0);
      assert.equal(cards.length, engine.count(scope, "completion"));
      for (const c of cards) {
        assert.equal(kind === "surah" ? c.verse.s : c.verse[kind], value);
        assert.ok(c.prompt && c.answer && c.verse.text.endsWith(c.answer));
        if (c.promptVerseId === c.anchorId) assert.equal(c.prompt + " " + c.answer, c.verse.text);
        if (c.promptVerseId !== c.anchorId && c.promptVerseId) {
          const previous = engine.getVerse(c.promptVerseId);
          assert.equal(kind === "surah" ? previous.s : previous[kind], value);
          assert.equal(c.answer, c.verse.text);
        }
      }
      sum += cards.length;
    }
    assert.equal(sum, 6236);
  }
});

test("recall works for one-word ayat and keeps pause markers out of answer-only positions", () => {
  const initial = engine.getCard("completion|2:1", range("surah", 2));
  assert.equal(initial.answer, engine.getVerse("2:1").text);
  assert.ok(!initial.prompt.includes(initial.answer));
  const single = engine.getCard("completion|55:64");
  assert.equal(single.promptVerseId, "55:63");
  assert.equal(single.answer, single.verse.text);
});

test("both directions of reviewed parallels work even from outside the selected range", () => {
  for(const {value} of engine.availableScopes("surah")){
    assert.ok(engine.count(range("surah",value),"parallel")>0,"no comparison in surah " + value);
  }
  const keys = new Set();
  for (const p of lessons.parallels) {
    const key = [p.a, p.b].sort().join("|");
    assert.notEqual(p.a, p.b);
    assert.ok(!keys.has(key), "duplicate " + key);
    keys.add(key);
    assert.ok(p.note && p.source && p.url, key);
    const sources = [{ label: p.source, url: p.url }, ...(p.sources || [])];
    assert.ok(sources.some(s => new URL(s.url).hostname === "shamela.ws"), key);
    assert.ok(sources.some(s => /مركز تفسير|المختصر/.test(s.label)), key);
    for (const [side, id, other, phrase] of [["a", p.a, p.b, p.anchorWordA], ["b", p.b, p.a, p.anchorWordB]]) {
      assert.ok(sources.some(s=>new URL(s.url).pathname==="/ar/browse/arabic_mokhtasar/"+id.replace(":","/")),"missing verse interpretation " + id);
      assert.ok((" " + engine.getVerse(id).text + " ").includes(" " + phrase + " "), "highlight " + id + " " + phrase);
      const scope = range("quarter", engine.getVerse(id).quarter);
      for (const mode of ["parallel", "completion"]) {
        const card = engine.getCard(mode === "parallel" ? [mode, id, other].join("|") : mode + "|" + id, scope);
        assert.ok(card.parallels.some(v => v.id === other));
        const match = card.comparisons.find(x => x.from.id === id && x.to.id === other);
        assert.equal(match.lesson, p);
        if (mode === "parallel") assert.equal(card.comparisons[0], match);
        assert.ok(card.answer.includes(phrase));
        if(card.promptVerseId && card.promptVerseId!==id){
          assert.ok(card.comparisons.every(c=>c.to.id!==card.promptVerseId),"cue shows counterpart " + id);
        }
      }
      if (p.unique && (!p.uniqueFor || p.uniqueFor === "both" || p.uniqueFor === side)) {
        const card = engine.getCard(["distinctive", id, other].join("|"), scope);
        assert.equal(card.focusPhrase, phrase);
        const start=card.answer.indexOf(phrase);
        assert.ok(start===0 || (start>0 && /ۙ\s*$/u.test(card.answer.slice(0,start))), id);
        assert.ok(!(" "+engine.getVerse(other).text+" ").includes(" "+phrase+" "),"shared distinctive cue " + id);
        assert.equal(card.parallels[0].id, other);
      }
    }
  }
});

test("link asks for the adjacent ayah and excludes a link crossing a range boundary", () => {
  for (const l of lessons.links) {
    const c = engine.getCard(["link", l.a, l.b].join("|"));
    assert.equal(c.prompt, c.verse.text);
    assert.equal(c.answer, c.linkedVerse.text);
    assert.equal(c.linkedVerse.a, c.verse.a + 1);
    assert.ok(c.note.trim() && c.url);
  }
  const example = createEngine(data, { links: [{ a: "2:141", b: "2:142", note: "fixture" }] });
  assert.equal(example.count(range("surah", 2), "link"), 285);
  assert.equal(example.getCard("link|2:141|2:142").note, "fixture");
  assert.equal(example.getCard("link|2:142|2:143").note, "");
  assert.equal(example.count(range("juz", 1), "link"), 146);
  assert.equal(example.getCard("link|2:141|2:142", range("juz", 1)), null);
});

test("the reviewed surahs cover whole-verse and consecutive-word repetitions", () => {
  const pairKey = (a, b) => [a, b].sort().join("|");
  const catalog = new Set(lessons.parallels.map(p => pairKey(p.a, p.b)));
  for (const surah of [4,5,6,7,8,9]) {
    const directory = engine.list(range("surah", surah), "parallel");
    assert.deepEqual(new Set(directory.map(card => card.anchorId)),
      new Set(data.verses.filter(([s]) => s === surah).map(([s, a]) => s + ":" + a)));
  }
  const index = new Map();
  function keys(text, length) {
    const normalized = text.normalize("NFD").replace(/[\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/gu, "")
      .replace(/ٱ/gu, "ا").replace(/ى/gu, "ي");
    const words = normalized.trim().split(/\s+/u);
    const keys = new Set(["full " + words.join(" ")]);
    for (let first = 0; first + length <= words.length; first++) {
      keys.add("part " + words.slice(first, first + length).join(" "));
    }
    return keys;
  }
  for (const [s, a, , text] of data.verses) {
    if (![2,3,4,5,6,7,8,9].includes(s)) continue;
    for (const length of [4,5,6,7,8,9].includes(s) ? [4,6] : [7]) {
      for (const key of keys(text, length)) {
        const bucket = length + " " + key;
        if (!index.has(bucket)) index.set(bucket, []);
        index.get(bucket).push(s + ":" + a);
      }
    }
  }
  for (const [s, a, , text] of data.verses) {
    const id = s + ":" + a;
    for (const length of [4,5,6,7,8,9].includes(s) ? [4,6,7] : [6,7]) {
      for (const key of keys(text, length)) {
        for (const target of index.get(length + " " + key) || []) {
          if (length === 4 && !target.startsWith(s + ":")) continue;
          if (target !== id) assert.ok(catalog.has(pairKey(target, id)), target + " / " + id);
        }
      }
    }
  }
});

test("identical Anam verses identify both continuations after recall", () => {
  const normalize = text => text.normalize("NFD")
    .replace(/[\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/gu, "").replace(/ٱ/gu, "ا");
  for (const [a, b] of [["6:4","36:46"], ["6:10","21:41"], ["6:15","39:13"]]) {
    const left = engine.getCard("completion|" + a);
    const right = engine.getCard("completion|" + b);
    assert.equal(normalize(left.verse.text), normalize(right.verse.text));
    for (const [from, to] of [[a,b], [b,a]]) {
      const { lesson } = engine.getCard("parallel|" + from + "|" + to).comparisons[0];
      const urls = [lesson.url, ...lesson.sources.map(ref => ref.url)];
      for (const id of [from,to]) {
        const [s, v] = id.split(":").map(Number);
        const next = engine.getCard("completion|" + s + ":" + (v + 1)).verse.text;
        const opening = normalize(next).trim().split(/\s+/u).slice(0, 2).join(" ");
        assert.ok(normalize(lesson.note).includes(opening), id + " / " + opening);
        assert.ok(urls.includes("https://quranenc.com/ar/browse/arabic_mokhtasar/" + s + "/" + (v + 1) + "#" + (v + 1)));
      }
    }
  }
});

test("Araf comparisons trace identical passages through the first different continuation", () => {
  for (const [first, other, count, leftCue, rightCue] of [
    ["7:78", "7:91", 1, "فتولى عنهم", "الذين كذبوا شعيبا"],
    ["7:107", "26:32", 2, "قال الملأ من قوم فرعون", "قال للملإ حوله"],
    ["7:108", "26:33", 1, "قال الملأ من قوم فرعون", "قال للملإ حوله"],
    ["7:121", "26:47", 2, "آمنتم به", "آمنتم له"],
    ["7:122", "26:48", 1, "آمنتم به", "آمنتم له"],
    ["7:183", "68:45", 1, "أولم يتفكروا", "أم تسألهم أجرا"]
  ]) {
    const normalize = s => s.normalize("NFD").replace(/[\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/gu, "").replace(/ٱ/gu, "ا");
    for (const [from, to] of [[first, other], [other, first]]) {
      const { lesson } = engine.getCard("parallel|" + from + "|" + to).comparisons[0];
      for (const cue of [leftCue, rightCue]) assert.ok(normalize(lesson.note).includes(normalize(cue)), from + " / " + cue);
      const urls = new Set([lesson.url, ...lesson.sources.map(r => r.url)]);
      for (let offset = 0; offset <= count; offset++) {
        const refs = [from, to].map(id => {
          const [s, v] = id.split(":").map(Number);
          const n = v + offset;
          assert.ok(urls.has("https://quranenc.com/ar/browse/arabic_mokhtasar/" + s + "/" + n + "#" + n));
          return normalize(engine.getVerse(s + ":" + n).text);
        });
        assert.equal(refs[0] === refs[1], offset < count);
      }
    }
  }
});

test("the stars in Araf and Nahl keep their distinct Hafs case endings in the highlighted cues", () => {
  const { lesson } = engine.getCard("parallel|7:54|16:12").comparisons[0];
  assert.match(lesson.anchorWordA, /جُومَ/u);
  assert.match(lesson.anchorWordB, /جُومُ/u);
  assert.ok(lesson.note.includes("الحركة"));
});

test("Tawbah comparisons preserve the Hafs river wording and the cues after identical verses", () => {
  const river = engine.getCard("parallel|9:100|64:9").comparisons[0].lesson;
  assert.match(river.anchorWordA, /تَجْرِى تَحْتَهَا/u);
  assert.match(river.anchorWordB, /تَجْرِى مِن تَحْتِهَا/u);
  for (const [from, to] of [["9:73", "66:9"], ["66:9", "9:73"]]) {
    const {lesson} = engine.getCard("parallel|" + from + "|" + to).comparisons[0];
    assert.equal(lesson.anchorWordA, lesson.anchorWordB);
    assert.ok(lesson.note.includes("يحلفون بالله ما قالوا"));
    assert.ok(lesson.note.includes("ضرب الله مثلا للذين كفروا"));
    const urls = [lesson.url, ...lesson.sources.map(ref => ref.url)];
    for (const verse of ["9/74#74", "66/10#10"]) {
      assert.ok(urls.includes("https://quranenc.com/ar/browse/arabic_mokhtasar/" + verse));
    }
  }
});

test("unique words are counted across the whole text with original surface spelling", () => {
  const cards = engine.list(range("surah", 53), "unique");
  const c = cards.find(card => card.anchorId === "53:22" && card.uniqueWord.startsWith("ضِيزَىٰ"));
  assert.ok(c);
  assert.ok(!c.prompt.includes(c.uniqueWord));
  assert.equal(c.answer, c.uniqueWord);
  assert.equal(data.verses.flatMap(row => row[3].split(/\s+/u)).filter(word => word === c.uniqueWord).length, 1);
  assert.ok(!engine.list(range("surah", 2), "unique").some(card => card.anchorId === "2:1"));

  // A typography or tajwid variant in another range cannot create a teaching card.
  const tiny = createEngine({surahs:["الأولى","الثانية"],verses:[
    [1,1,1,"شَمْسٌ ۖ كَتَبَ وَكَتَبَ وَرَقٌ"],
    [2,1,9,"شَـمْسٌ كَتَبَ وَرَقٌۢ"]
  ]});
  assert.deepEqual(tiny.list(range("surah", 1), "unique").map(card => card.uniqueWord), ["وَكَتَبَ"]);
  assert.equal(tiny.count(range("surah", 2), "unique"), 0);
});

test("every displayed unique form occurs at exactly one numbered XML location, with its attached letters", () => {
  // Independent scan of the downloaded edition, without the engine tokenizer, keys, or counts.
  const xml = readFileSync(join(__dirname, "../data/quran-uthmani.xml"), "utf8");
  const xmlText = new Map();
  const locations = new Map();
  const numberedBasmalahs = [];
  function letters(raw) {
    return Array.from(raw.normalize("NFD"))
      .filter(ch => /[ء-غف-ي\u0654\u0655ٱ]/u.test(ch))
      .map(ch => ch === "ٱ" ? "ا" : ch).join("").normalize("NFC");
  }
  for (const surah of xml.matchAll(/<sura index="(\d+)"[^>]*>([\s\S]*?)<\/sura>/gu)) {
    for (const ayah of surah[2].matchAll(/<aya index="(\d+)" text="([^"]+)"/gu)) {
      const id = surah[1] + ":" + ayah[1];
      xmlText.set(id, ayah[2]);
      const words = ayah[2].split(/\s+/u).map(letters).filter(Boolean);
      if (words.join(" ").includes("بسم الله الرحمن الرحيم")) numberedBasmalahs.push(id);
      for (const word of words) {
        if (!locations.has(word)) locations.set(word, []);
        locations.get(word).push(id);
      }
    }
  }
  assert.equal(xmlText.size, 6236);
  assert.equal((xml.match(/ bismillah="/gu) || []).length, 112);
  assert.deepEqual(numberedBasmalahs, ["1:1", "27:30"]);
  assert.equal(locations.get("وأقيموا").length, 11);
  assert.equal(locations.get("أقيموا").length, 2);
  for (const [s, a, , text] of data.verses) assert.equal(text, xmlText.get(s + ":" + a));

  let displayed = 0;
  for (const { value } of engine.availableScopes("surah")) {
    for (const card of engine.list(range("surah", value), "unique")) {
      assert.deepEqual(locations.get(letters(card.uniqueWord)), [card.anchorId], card.id);
      assert.ok(xmlText.get(card.anchorId).split(/\s+/u).includes(card.uniqueWord), card.id);
      assert.ok(card.answer.includes(card.uniqueWord), card.id);
      displayed++;
    }
  }
  assert.ok(displayed > 0);
});

test("displayed fragments respect explicit la-waqf signs and keep the affirmation together", () => {
  for (const { value } of engine.availableScopes("surah")) {
    for (const mode of ["completion", "parallel", "distinctive", "unique"]) {
      for (const card of engine.list(range("surah", value), mode)) {
        if (card.promptVerseId === card.anchorId) assert.ok(!card.prompt.endsWith("ۙ"), card.id);
      }
    }
  }
  for (const id of ["20:8", "27:26", "59:22", "64:13"]) {
    const card = engine.getCard("completion|" + id);
    assert.ok(card.answer.includes("إِلَّا"), id);
    assert.ok(!card.prompt.includes("إِلَـٰهَ"), id);
  }
});
