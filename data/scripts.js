(function (global) {
  "use strict";
  const lazy = {
    parallels: [
      "data/parallels-01-02.js",
      "data/parallels-03-09.js",
      "data/parallels-10-114.js",
      "data/parallels-83-114.js",
      "data/baqarah-first.js",
      "data/baqarah-second.js",
      "data/imran-supplement.js",
      "data/parallels-baqarah-imran-text.js",
      "data/nisa-first.js",
      "data/nisa-second.js",
      "data/nisa-text.js",
      "data/nisa-phrases.js",
      "data/nisa-short.js",
      "data/nisa-extra.js",
      "data/maida.js",
      "data/anam.js",
      "data/araf.js",
      "data/anfal.js",
      "data/tawbah.js",
      "data/remaining-surahs.js"
    ],
    gharib: "data/gharib.js"
  };
  global.QURAN_LAZY_SCRIPTS = lazy;
  if (typeof module === "object" && module.exports) module.exports = lazy;
})(globalThis);
