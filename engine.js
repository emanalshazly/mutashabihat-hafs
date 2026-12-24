(function (global) {
  "use strict";

  const modes = ["completion", "parallel", "distinctive", "unique", "link"];
  const scopeNames = { surah: "سورة", juz: "الجزء", hizb: "الحزب", quarter: "الربع" };
  const arabicNumber = new Intl.NumberFormat("ar-EG", { useGrouping: false });
  const method = "نعدّ اللفظ المشكول بحروفه المتصلة في جميع الآيات المرقّمة. نعرض أمثلة تستمرّ فيها نتيجة الانفراد عند تجاهل علامات التلاوة واختلاف الضبط، وتظهر الكلمة كما كُتبت في المصحف.";

  // Comparison keys are private. Each prompt and answer is sliced from the unaltered verse.
  const annotations = /[\u0640\u06D6-\u06E4\u06E8-\u06ED]/gu;
  const vowels = /[\u064B-\u0653\u0670\u06E5-\u06E7]/gu;
  // The Quran's words repeat heavily, so each written form is normalized once.
  function memo(derive) {
    const seen = new Map();
    return raw => {
      let value = seen.get(raw);
      if (value === undefined) seen.set(raw, value = derive(raw));
      return value;
    };
  }
  const wordKeys = memo(raw => {
    const exact = raw.replace(annotations, "").normalize("NFC");
    const family = exact.normalize("NFD").replace(vowels, "").normalize("NFC").replace(/ٱ/gu, "ا");
    return { exact, family };
  });

  function wordsIn(text) {
    const words = [];
    for (const match of text.matchAll(/\S+/gu)) {
      if (!/[\u0621-\u063A\u0641-\u064A\u0671]/u.test(match[0])) continue;
      words.push({ raw: match[0], start: match.index, ...wordKeys(match[0]) });
    }
    return words;
  }

  // The authored cues may use ordinary imla'i spelling. These looser keys are used
  // only to locate a cue, never to determine that a word occurs once in the Quran.
  const cueKey = memo(raw => raw.normalize("NFD").replace(/[\u0640\u064B-\u065F\u0670\u06D6-\u06ED]/gu, "")
    .replace(/ٱ/gu, "ا").replace(/ى/gu, "ي"));

  function positionOfCue(words, phrase) {
    if (!phrase) return -1;
    const authored = wordsIn(phrase);
    const exactPosition = words.findIndex((_, start) => authored.length && authored.every((w, i) => words[start + i]?.raw === w.raw));
    if (exactPosition >= 0) return exactPosition;
    const wanted = authored.map(w => cueKey(w.raw));
    if (!wanted.length) return -1;
    return words.findIndex((_, start) => wanted.every((key, i) =>
      words[start + i] && cueKey(words[start + i].raw) === key));
  }

  // Keep an explicit la-waqf sign or the middle of the affirmation from
  // becoming the end of a displayed fragment. Full verses stay verbatim.
  function protectedBoundaries(text, words) {
    const boundaries = new Set();
    for (let i = 0; i < words.length; i++) {
      if (i && /ۙ\s*$/u.test(text.slice(words[i - 1].start, words[i].start))) boundaries.add(i);
      if (i + 3 < words.length && /^(?:لا|ولا|فلا)$/u.test(cueKey(words[i].raw)) &&
          cueKey(words[i + 1].raw) === "اله" && cueKey(words[i + 2].raw) === "الا") {
        boundaries.add(i + 1);
        boundaries.add(i + 2);
        boundaries.add(i + 3);
      }
    }
    return boundaries;
  }

  function createEngine(data, lessons = {}) {
    const byId = new Map();
    const tokens = new Map();
    const protectedCuts = new Map();
    const scopes = new Map(Object.keys(scopeNames).map(k => [k, new Map()]));
    const exactCounts = new Map();
    const familyCounts = new Map();
    const byAnchor = new Map();
    const entries = new Map();
    const related = new Map();
    const verses = [];
    function addEntry(verse, mode, suffix = "", details = {}) {
      const id = [mode, verse.id, suffix].filter(Boolean).join("|");
      if (entries.has(id)) return;
      const entry = { id, mode, verse, ...details };
      entries.set(id, entry);
      const items = byAnchor.get(verse.id);
      (items[mode] ||= []).push(entry);
    }
    function increment(map, key) {
      map.set(key, (map.get(key) || 0) + 1);
    }

    const pageBounds = Array.isArray(global.QURAN_PAGES) ? global.QURAN_PAGES : [];
    const byPage = new Map();
    const surahFirstPage = new Map();
    let currentPage = 0;

    for (const [s, a, quarter, text] of data.verses) {
      while (currentPage < pageBounds.length &&
             (s > pageBounds[currentPage][0] || (s === pageBounds[currentPage][0] && a >= pageBounds[currentPage][1]))) {
        currentPage++;
      }
      const page = currentPage || 1;
      const id = s + ":" + a;
      const verse = { id, s, a, quarter, page, juz: Math.ceil(quarter / 8), hizb: Math.ceil(quarter / 4), text, surahName: data.surahs[s - 1] };
      byId.set(id, verse);
      verses.push(verse);
      if (pageBounds.length) {
        if (!byPage.has(page)) byPage.set(page, []);
        byPage.get(page).push(verse);
        if (!surahFirstPage.has(s)) surahFirstPage.set(s, page);
      }
      byAnchor.set(id, {});
      related.set(id, []);
      for (const [kind, map] of scopes) {
        const value = kind === "surah" ? s : verse[kind];
        if (!map.has(value)) map.set(value, []);
        map.get(value).push(verse);
      }
      const words = wordsIn(text);
      tokens.set(id, words);
      protectedCuts.set(id, protectedBoundaries(text, words));
      for (const word of words) {
        increment(exactCounts, word.exact);
        increment(familyCounts, word.family);
      }
      if (words.length) addEntry(verse, "completion");
    }

    for (const verse of verses) {
      // Disconnected letters in a surah opening have their own recitation.
      if ((verse.a === 1 && /^(الم|المص|الر|المر|كهيعص|طه|طسم|طس|يس|ص|حم|ق|ن)$/u.test(cueKey(tokens.get(verse.id)[0]?.raw || ""))) ||
          verse.id === "42:2") {
        // Openings can continue with ordinary words in the very same verse.
        addUniqueEntries(verse, 1);
      } else {
        addUniqueEntries(verse, 0);
      }
    }
    function addUniqueEntries(verse, firstIndex) {
      const words = tokens.get(verse.id);
      for (let i = firstIndex; i < words.length; i++) {
        const word = words[i];
        if (exactCounts.get(word.exact) === 1 && familyCounts.get(word.family) === 1) {
          addEntry(verse, "unique", "w" + i, { wordIndex: i });
        }
      }
    }

    const recallCuts = new Map();
    function addParallels(items = []) {
      for (const item of items) {
        const left = byId.get(item.a);
        const right = byId.get(item.b);
        if (!left || !right || left === right) continue;
        for (const [side, verse, other] of [["a", left, right], ["b", right, left]]) {
          const ref = { item, other, phrase: side === "a" ? item.anchorWordA : item.anchorWordB };
          if (!related.get(verse.id).some(r => r.other.id === other.id)) {
            related.get(verse.id).push(ref);
            recallCuts.delete(verse.id);
          }
          addEntry(verse, "parallel", other.id, { ref });
          if (item.unique && (!item.uniqueFor || item.uniqueFor === "both" || item.uniqueFor === side)) {
            addEntry(verse, "distinctive", other.id, { ref });
          }
        }
      }
    }
    addParallels(lessons.parallels || []);
    const curated = new Map();
    for (const item of lessons.links || []) {
      if (item.note?.trim()) curated.set(item.a + "|" + item.b, item);
    }
    for (const verse of byId.values()) {
      const other = byId.get(verse.s + ":" + (verse.a + 1));
      if (other) addEntry(verse, "link", other.id, { link: curated.get(verse.id + "|" + other.id) || {}, other });
    }

    function inScope(verse, scope) {
      if (!verse || !scope || !scopes.has(scope.kind)) return false;
      return (scope.kind === "surah" ? verse.s : verse[scope.kind]) === Number(scope.value);
    }
    function* selection(scope, mode) {
      if (!scope || !modes.includes(mode)) return;
      const selected = scopes.get(scope.kind)?.get(Number(scope.value)) || [];
      for (const verse of selected) {
        for (const entry of byAnchor.get(verse.id)[mode] || []) {
          if (mode !== "link" || inScope(entry.other, scope)) yield entry;
        }
      }
    }
    function availableScopes(kind) {
      return Array.from(scopes.get(kind)?.keys() || []).sort((a, b) => a - b).map(value => ({
        value,
        label: kind === "surah" ? data.surahs[value - 1] : scopeNames[kind] + " " + arabicNumber.format(value)
      }));
    }

    function defaultCut(words) {
      if (words.length <= 1) return 0;
      return Math.min(7, Math.max(1, Math.floor(words.length * 0.4)));
    }
    function cutBeforeContrast(words, ref, focusOnContrast) {
      const position = positionOfCue(words, ref.phrase);
      if (position >= 0) return focusOnContrast ? position : Math.min(defaultCut(words), position);
      // When the author's spelling cannot be aligned, use context or a verse
      // reference as a cue. An unresolved anchor must never disclose its answer.
      if (ref.phrase) return 0;
      const otherWords = tokens.get(ref.other.id);
      const mismatch = words.findIndex((word, i) => !otherWords[i] || cueKey(word.raw) !== cueKey(otherWords[i].raw));
      return mismatch < 0 ? defaultCut(words) : Math.min(defaultCut(words), mismatch);
    }
    function makeCard(entry, scope) {
      const { verse, mode } = entry;
      const words = tokens.get(verse.id);
      const refs = related.get(verse.id);
      const ref = entry.ref || refs[0];
      const source = entry.link || ref?.item;
      const shownRefs = entry.ref ? [entry.ref, ...refs.filter(r => r.other !== entry.ref.other)] : refs;
      const comparisons = shownRefs.map(r => ({ from: verse, to: r.other, lesson: r.item }));
      const parallels = shownRefs.map(r => r.other);
      if (entry.other) {
        for (const r of related.get(entry.other.id)) {
          if (r.other !== verse) comparisons.push({ from: entry.other, to: r.other, lesson: r.item });
          if (r.other !== verse && !parallels.includes(r.other)) parallels.push(r.other);
        }
      }
      const base = {
        id: entry.id, mode, anchorId: verse.id, verse,
        linkedVerse: entry.other || null,
        parallels: parallels.filter(v => v !== entry.other), comparisons,
        note: source?.note || "", source: source?.source || "", url: source?.url || "",
        focusPhrase: mode === "link" || mode === "unique" ? "" : ref?.phrase || "", uniqueWord: "", promptVerseId: verse.id
      };
      if (mode === "link") {
        return { ...base, instruction: "اتلُ الآية التالية من حفظك.", prompt: verse.text, answer: entry.other.text };
      }
      let targetIndex;
      if ((mode === "completion" || mode === "parallel") && refs.length > 1) {
        if (!recallCuts.has(verse.id)) recallCuts.set(verse.id, Math.min(...refs.map(r => cutBeforeContrast(words, r, false))));
        targetIndex = recallCuts.get(verse.id);
      } else targetIndex = mode === "unique" ? entry.wordIndex : ref ? cutBeforeContrast(words, ref, mode === "distinctive") : defaultCut(words);
      let index = targetIndex;
      while (protectedCuts.get(verse.id).has(index)) index--;
      const boundary = words[index].start;
      let instruction = "أكمل الآية من حفظك.";
      let prompt = verse.text.slice(0, boundary).trimEnd();
      if (!index) {
        const previous = byId.get(verse.s + ":" + (verse.a - 1));
        if (inScope(previous, scope) && previous.text !== verse.text && !refs.some(r => r.other === previous)) {
          prompt = previous.text;
          instruction = "اقرأ الآية السابقة، ثم اتلُ الآية المطلوبة من أولها.";
          base.promptVerseId = previous.id;
        } else {
          prompt = "سورة " + verse.surahName + "، الآية " + arabicNumber.format(verse.a);
          instruction = "اتلُ الآية المطلوبة من أولها.";
          base.promptVerseId = null;
        }
      }
      if (mode === "unique") {
        base.uniqueWord = words[targetIndex].raw;
        if (index && index === targetIndex) instruction = "اذكر الكلمة التالية ثم أكمل الآية من حفظك.";
        if (index !== targetIndex) instruction += " انتبه إلى اللفظ الذي ورد بهذه الصيغة مرة واحدة.";
      }
      if (mode === "distinctive") {
        instruction = index && index === targetIndex ? "ما اللفظ الذي يميّز هذا الموضع؟ اذكره ثم أكمل الآية." : instruction + " انتبه إلى اللفظ الذي يميّز هذا الموضع.";
      }
      return { ...base, instruction, prompt, answer: verse.text.slice(boundary) };
    }
    return {
      method, availableScopes, addParallels,
      pageCount: pageBounds.length,
      pageVerses: page => byPage.get(Number(page)) || [],
      pageOf: id => {
        for (const [page, verses] of byPage) if (verses.some(v => v.id === id)) return page;
        return 1;
      },
      pageOfSurah: surah => surahFirstPage.get(Number(surah)) || 1,
      hasParallels: id => (related.get(id)?.length || 0) > 0,
      getVerse: id => byId.get(id) || null,
      list: (scope, mode) => Array.from(selection(scope, mode), e => makeCard(e, scope)),
      entryIds: (scope, mode) => Array.from(selection(scope, mode), e => e.id),
      parallelPositions(scope) {
        const cards = [];
        for (const verse of scopes.get(scope.kind)?.get(Number(scope.value)) || []) {
          const first = byAnchor.get(verse.id).parallel?.[0];
          if (first) cards.push(makeCard(first, scope));
        }
        return cards;
      },
      count(scope, mode) {
        let total = 0;
        for (const entry of selection(scope, mode)) total++;
        return total;
      },
      getCard(id, scope) {
        const entry = entries.get(id);
        if (!entry) return null;
        const target = scope || { kind: "surah", value: entry.verse.s };
        if (!inScope(entry.verse, target) || (entry.other && !inScope(entry.other, target))) return null;
        return makeCard(entry, target);
      }
    };
  }
  const api = { createEngine };
  global.QuranEngine = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(globalThis);
