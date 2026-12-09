"use strict";
// Use the exact text of QuranEnc's licensed edition. Cross-check it against Quranpedia book 2013.
// Optional arguments: a local Quranpedia dump directory and a cached QuranEnc JSON export.
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");
const { gunzipSync } = require("node:zlib");
require("../data/quran.js");

const origin = "https://quranpedia.net";
const fileName = "tafsir-book-2013.json.gz";
const localDirectory = process.argv[2];
const editionCache = process.argv[3];
const editionVersion = "1.0.0";
const editionDigest = "faf6b12bc97e645b0e3b6b5df6536e55619e3a717cd3349e773b94b0864b35c8";
const output = path.resolve(__dirname, "../data/gharib.js");

async function readSource(name) {
  if (localDirectory) return fs.readFile(path.join(localDirectory, name));
  const response = await fetch(origin + "/dumps/" + name, {signal: AbortSignal.timeout(60000)});
  if (!response.ok) throw Error("Source request failed for " + name + ": " + response.status);
  return Buffer.from(await response.arrayBuffer());
}

function plainText(html) {
  const text = html
    .replace(/<br\s*\/?\s*>[\t ]*(?:\r?\n)?/gi, "\n")
    .replace(/<span class="(?:book-ayah text-primary|surah-ref)">|<\/span>/g, "")
    .replace(/\r\n/g, "\n")
    .trim();
  assert.doesNotMatch(text, /<[^>]*>|&(?:#\d+|#x[0-9a-f]+|[a-z]+);/i, "Unrecognized source markup");
  return text;
}

async function publisherEdition(counts) {
  const cached = editionCache ? JSON.parse(await fs.readFile(editionCache, "utf8")) : null;
  if (cached) assert.equal(cached.version, editionVersion);
  const verses = [[]];
  for (let surah = 1; surah < counts.length; surah++) {
    let records;
    if (cached) {
      records = cached.result[surah];
    } else {
      const url = "https://quranenc.com/api/v1/translation/sura/arabic_seraj/" + surah;
      const response = await fetch(url, {signal: AbortSignal.timeout(30000)});
      if (!response.ok) throw Error("QuranEnc returned " + response.status + " for surah " + surah);
      records = (await response.json()).result;
    }
    assert.equal(records.length, counts[surah], "Incomplete publisher edition at surah " + surah);
    verses[surah] = records.map((row, index) => {
      assert.equal(Number(row.sura), surah);
      assert.equal(Number(row.aya), index + 1);
      assert.equal(typeof row.translation, "string");
      assert.ok(!row.footnotes, "Review new footnotes before distributing an updated edition");
      return row.translation;
    });
  }
  const digest = crypto.createHash("sha256").update(JSON.stringify(verses)).digest("hex");
  assert.equal(digest, editionDigest, "Publisher text changed. Review its edition and update the attribution.");
  return verses;
}

function comparableText(text) {
  return text.replace(/\r\n/g, "\n").replace(/\s*\.\.\./g, "...")
    .replace(/﴿/g, "{").replace(/﴾/g, "}")
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x660));
}

async function main() {
  const manifest = JSON.parse(await readSource("manifest.json"));
  assert.equal(manifest.source, origin);
  assert.ok(!manifest.removed_books.some(row => row.books.includes(2013)), "Book withdrawn by its publisher");
  const entry = manifest.files.find(row => row.name === fileName);
  assert.ok(entry, "Book missing from current manifest");
  const compressed = await readSource(fileName);
  assert.equal(crypto.createHash("sha256").update(compressed).digest("hex"), entry.sha256);
  const book = JSON.parse(gunzipSync(compressed));
  assert.equal(book.book.id, 2013);
  assert.equal(book.license.source, origin);

  const counts = Array(115).fill(0);
  for (const [surah] of globalThis.QURAN_DATA.verses) counts[surah]++;
  const verses = await publisherEdition(counts);
  const seen = new Set();
  for (const {surah, ayah, content} of book.ayahs) {
    assert.ok(Number.isInteger(surah) && surah > 0 && surah <= 114);
    assert.ok(Number.isInteger(ayah) && ayah > 0 && ayah <= counts[surah]);
    const key = surah + ":" + ayah;
    assert.ok(!seen.has(key), "Duplicate verse " + key);
    seen.add(key);
    const indexedText = content.map(part => plainText(part.text)).filter(Boolean).join("\n");
    assert.equal(comparableText(indexedText), comparableText(verses[surah][ayah - 1]),
      "The two source editions need editorial comparison at " + key);
  }
  assert.equal(seen.size, globalThis.QURAN_DATA.verses.length, "Source omitted ayahs");
  const covered = verses.flat().filter(Boolean).length;
  const surahs = verses.filter(rows => rows.some(Boolean)).length;
  const source = {
    title: book.book.name, author: book.book.author.ar_name,
    publisher: "الموسوعة القرآنية، مركز أصول", url: origin + "/book/2013",
    licenseUrl: origin + "/dumps/LICENSE.md", version: book.license.version,
    release: manifest.version, sha256: entry.sha256,
    editionPublisher: "موسوعة القرآن الكريم · QuranEnc.com",
    editionUrl: "https://quranenc.com/ar/browse/arabic_seraj", editionVersion, editionDate: "2017-02-15",
    editionSha256: editionDigest
  };
  const script = `// Arabic word meanings from Al-Siraj by Muhammad ibn Abd al-Aziz al-Khudayri.
// Publisher: QuranEnc.com · https://quranenc.com/ar/browse/arabic_seraj · version ${editionVersion} (${source.editionDate}).
// Cross-reference: Quranpedia.net · https://quranpedia.net · Book 2013 · data ${source.version} · manifest ${source.release}.
// Rebuild with scripts/import-gharib.cjs. The publisher's gloss text is preserved verbatim.
(() => {
  "use strict";
  const source = Object.freeze(${JSON.stringify(source, null, 2)});
  const verses = [
${verses.map(rows => "    [" + rows.map(text => JSON.stringify(text)).join(",\n     ") + "]").join(",\n")}
  ];
  function lookup(surah, ayah) {
    const s = Number(surah), a = Number(ayah);
    if (!Number.isInteger(s) || !Number.isInteger(a) || s < 1 || s >= verses.length ||
        a < 1 || a > verses[s].length) return {text: "", sourceUrl: ""};
    return {text: verses[s][a - 1], sourceUrl: "https://quranpedia.net/ayahs/" + s + "/" + a + "/1/2013"};
  }
  globalThis.QuranGharib = Object.freeze({
    source, lookup, surahsWithEntries: ${surahs}, ayahsWithEntries: ${covered}
  });
})();
`;
  await fs.writeFile(output, script, "utf8");
  console.log(JSON.stringify({source, indexed: seen.size, surahs, covered}));
}

main().catch(error => {console.error(error); process.exitCode = 1;});
