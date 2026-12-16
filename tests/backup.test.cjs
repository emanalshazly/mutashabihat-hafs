"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
require("../review.js");
const { exportData, importData } = require("../backup.js");

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    get length() { return map.size; },
    key(index) { return [...map.keys()][index] ?? null; },
    getItem(key) { return map.has(key) ? map.get(key) : null; },
    setItem(key, value) { map.set(key, String(value)); },
    removeItem(key) { map.delete(key); }
  };
}

test("exportData captures reviews, practice goal/days, and audio preferences", () => {
  const storage = memoryStorage({
    "mutashabihat.review.v1:parallel|2:35|7:19": JSON.stringify({ id: "parallel|2:35|7:19", when: 1000, due: "2026-12-16", stage: 1 }),
    "mutashabihat.practice.v1:goal": "10",
    "mutashabihat.practice.v1:2026-12-15/2:35": "1",
    "mutashabihat.audio.v1": JSON.stringify({ reader: "ar.husary", repeat: "3" }),
    "unrelated.key": "ignored"
  });

  const exported = exportData(storage, () => new Date("2026-12-15T12:00:00Z"));
  assert.equal(exported.app, "mutashabihat-hafs");
  assert.equal(exported.version, 1);
  assert.equal(exported.exportedAt, "2026-12-15T12:00:00.000Z");
  assert.deepEqual(exported.reviews["parallel|2:35|7:19"], { id: "parallel|2:35|7:19", when: 1000, due: "2026-12-16", stage: 1 });
  assert.equal(exported.practice.goal, 10);
  assert.deepEqual(exported.practice.days, ["2026-12-15/2:35"]);
  assert.deepEqual(exported.audio, { reader: "ar.husary", repeat: "3" });
});

test("importData merges newer review entries without overwriting newer local state", () => {
  const target = memoryStorage({
    "mutashabihat.review.v1:parallel|2:35|7:19": JSON.stringify({ id: "parallel|2:35|7:19", when: 5000, due: "2026-12-20", stage: 2 }),
    "mutashabihat.practice.v1:2026-12-14/1:1": "1"
  });

  const payload = {
    app: "mutashabihat-hafs",
    version: 1,
    exportedAt: "2026-12-15T12:00:00.000Z",
    reviews: {
      "parallel|7:19|2:35": { id: "parallel|7:19|2:35", when: 2000, due: "2026-12-16", stage: 0 },
      "completion|1:2": { id: "completion|1:2", when: 3000, due: "2026-12-17", stage: 1 }
    },
    practice: { goal: 3, days: ["2026-12-15/1:2", "invalid-entry"] },
    audio: { reader: "ar.alafasy", repeat: "5" }
  };

  const result = importData(target, payload);
  assert.equal(result.reviews, 2);
  assert.equal(result.practiceDays, 1);
  // Existing newer review for 2:35|7:19 is preserved.
  assert.equal(JSON.parse(target.getItem("mutashabihat.review.v1:parallel|2:35|7:19")).stage, 2);
  // New review is added.
  assert.equal(JSON.parse(target.getItem("mutashabihat.review.v1:completion|1:2")).due, "2026-12-17");
  // Practice days are unioned and invalid entries ignored.
  assert.equal(target.getItem("mutashabihat.practice.v1:2026-12-14/1:1"), "1");
  assert.equal(target.getItem("mutashabihat.practice.v1:2026-12-15/1:2"), "1");
  assert.equal(target.getItem("mutashabihat.practice.v1:invalid-entry"), null);
  assert.equal(target.getItem("mutashabihat.practice.v1:goal"), "3");
  assert.deepEqual(JSON.parse(target.getItem("mutashabihat.audio.v1")), { reader: "ar.alafasy", repeat: "5" });
});

test("importData rejects invalid backup payloads", () => {
  const target = memoryStorage();
  assert.throws(() => importData(target, null), /غير صالح/);
  assert.throws(() => importData(target, { app: "other", version: 1 }), /غير صالح/);
  assert.throws(() => importData(target, { app: "mutashabihat-hafs", version: 99 }), /غير صالح/);
});

test("exportData and importData preserve FSRS metadata, practice history, and display prefs", () => {
  const src = memoryStorage({
    "mutashabihat.review.v1:completion|1:1": JSON.stringify({ id: "completion|1:1", when: 4000, due: "2026-12-22", stage: 2, stability: 7.5, difficulty: 4.2, reps: 2, lapses: 0 }),
    "mutashabihat.practice.v1:history": JSON.stringify({ "2026-11-20": 4, "2026-11-21": 6 }),
    "mutashabihat.notes.v1:parallel|7:19|2:35": "ضابط البقرة والأعراف",
    "mutashabihat.prefs.v1": JSON.stringify({ theme: "dark", fontSize: "large" })
  });
  const exported = exportData(src);
  assert.equal(exported.reviews["completion|1:1"].stability, 7.5);
  assert.deepEqual(exported.practice.history, { "2026-11-20": 4, "2026-11-21": 6 });
  assert.equal(exported.notes["parallel|2:35|7:19"], "ضابط البقرة والأعراف");
  assert.deepEqual(exported.prefs, { theme: "dark", fontSize: "large" });

  const dst = memoryStorage({
    "mutashabihat.practice.v1:history": JSON.stringify({ "2026-11-20": 9 })
  });
  const imported = importData(dst, exported);
  assert.equal(imported.notes, 1);
  assert.equal(JSON.parse(dst.getItem("mutashabihat.review.v1:completion|1:1")).stability, 7.5);
  assert.deepEqual(JSON.parse(dst.getItem("mutashabihat.practice.v1:history")), { "2026-11-20": 9, "2026-11-21": 6 });
  assert.equal(dst.getItem("mutashabihat.notes.v1:parallel|2:35|7:19"), "ضابط البقرة والأعراف");
  assert.deepEqual(JSON.parse(dst.getItem("mutashabihat.prefs.v1")), { theme: "dark", fontSize: "large" });
});
