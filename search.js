(function (global) {
  "use strict";

  // Search by ordinary spelling over Uthmani text. Both sides are reduced to the
  // same skeleton of letters; vowels, hamza seats and long alif are ignored.
  function fold(text) {
    // Hamza on waw or ya is dropped while still one character, before NFD splits it.
    return String(text).normalize("NFC").replace(/[\u0624\u0626]/gu, "").normalize("NFD")
      // Letters marked as silent (small high zero) are not typed.
      .replace(/[اي][\u064B-\u065F]*\u06DF/gu, "")
      // الصلوة، الزكوة، الحيوة، الربوا: a long alif written as waw.
      .replace(/(صَّ?ل|زَّ?ك|حَ?ي|رِّ?ب|مِشْك|نَّجَ|مَن|غَد)([\u064B-\u065F]*)و[\u064B-\u065F]*\u0670(?=[\u064B-\u065F\u06D6-\u06ED]*[ةا])/gu, "$1$2")
      .replace(/ى[\u064B-\u065F]*\u0670(?=[\u064B-\u065F\u06D6-\u06ED]*\p{L})/gu, "")
      // Small high ya and nun are letters that ordinary spelling writes out.
      .replace(/\u06E7/gu, "ي").replace(/\u06E8/gu, "ن")
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u08D3-\u08FF]/gu, "")
      // Uthmani writes one lam in اليل and التي where ordinary spelling may write two.
      .replace(/([اٱ])لل(?=يل|ات|اء)/gu, "$1ل")
      // A final ya or alif maqsura is typed either way, and sometimes written as alif.
      .replace(/[يى]+(?!\p{L})/gu, "")
      .replace(/ى/gu, "ي").replace(/ة/gu, "ه")
      // Hamza and its seats, and long alif, vary between the two spellings.
      .replace(/[اأإآٱء]/gu, "")
      .replace(/[^\u0621-\u064A]/gu, "")
      // داوود and داود are both written.
      .replace(/و{2,}/gu, "و");
  }

  function create(verses) {
    let folded;
    function find(query, limit = 50) {
      const needle = fold(query);
      // Count what was typed: folding shortens words such as الله.
      if (String(query).replace(/[^\u0621-\u064A]/gu, "").length < 3 || needle.length < 2) return { short: true, total: 0, results: [] };
      folded ??= verses.map(v => fold(v.text));
      const results = [];
      let total = 0;
      folded.forEach((text, i) => {
        if (!text.includes(needle)) return;
        total++;
        if (results.length < limit) results.push(verses[i]);
      });
      return { short: false, total, results };
    }
    return { find };
  }

  const api = { fold, create };
  global.QuranSearch = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(globalThis);
