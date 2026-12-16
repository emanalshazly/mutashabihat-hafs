const {test} = require("node:test");
const assert = require("node:assert/strict");
require("../review.js");
const {createTracker, prefix} = require("../practice.js");

function makeStorage() {
  const items = new Map();
  return {
    get length() { return items.size; },
    key(index) { return [...items.keys()][index] ?? null; },
    getItem(key) { return items.get(key) ?? null; },
    setItem(key, value) { items.set(key, value); },
    removeItem(key) { items.delete(key); }
  };
}
test("each assessed ayah counts once per local day across views and days", () => {
  const storage = makeStorage();
  let date = new Date(2026, 11, 9, 23, 59);
  const tracker = createTracker(storage, () => date);
  const secondTab = createTracker(storage, () => date);
  assert.equal(tracker.snapshot().goal, 5);
  tracker.setGoal(3);
  secondTab.setGoal(99);
  tracker.record("10:1");
  secondTab.record("10:1");
  secondTab.record("10:2");
  secondTab.record("typo");
  assert.equal(tracker.snapshot().today, 2);
  assert.equal(secondTab.snapshot().goal, 3);
  date = new Date(2026, 11, 10, 0, 1);
  assert.equal(tracker.snapshot().today, 0);
  tracker.record("10:1");
  assert.deepEqual(tracker.snapshot().days.slice(-2).map(row => row.count), [2, 1]);
  storage.setItem("mutashabihat.review.v1:saved", "keep");
  date = new Date(2026, 11, 16);
  assert.equal(tracker.snapshot().days[0].count, 1);
  assert.equal(storage.getItem(prefix + "2026-12-09/10:1"), null);
  assert.equal(storage.getItem("mutashabihat.review.v1:saved"), "keep");
});
test("storage failures retain this visit's goal and avoid double counts", () => {
  const storage = makeStorage();
  const tracker = createTracker(storage);
  tracker.record("1:1");
  storage.setItem = () => {throw new Error("quota");};
  tracker.record("1:1");
  tracker.record("1:2");
  tracker.setGoal(1);
  const state = tracker.snapshot();
  assert.equal(state.goal, 1);
  assert.equal(state.today, 2);
  assert.equal(state.warning, true);
  const privateVisit = createTracker(null);
  privateVisit.record("1:3");
  assert.equal(privateVisit.snapshot().today, 1);
  assert.equal(privateVisit.snapshot().warning, true);
});

test("long-term history archives pruned days and computes current and best streaks", () => {
  const storage = makeStorage();
  let date = new Date(2026, 11, 1, 12, 0);
  const tracker = createTracker(storage, () => date);
  for (const [day, ayahs] of [
    [1, ["1:1", "1:2"]],
    [2, ["1:3"]],
    [3, ["1:4", "1:5", "1:6"]],
    [12, ["2:1"]],
    [13, ["2:2"]]
  ]) {
    date = new Date(2026, 11, day, 12, 0);
    for (const a of ayahs) tracker.record(a);
    tracker.snapshot();
  }
  const snap = tracker.snapshot();
  assert.equal(snap.streak, 2);
  assert.equal(snap.bestStreak, 3);
  assert.equal(snap.totalAyahs, 8);
  assert.equal(snap.activeDays, 5);
  // Old per-verse keys were pruned, but daily totals remain in history
  assert.equal(storage.getItem(prefix + "2026-12-01/1:1"), null);
  assert.equal(snap.history["2026-12-01"], 2);
  assert.equal(snap.history["2026-12-03"], 3);
});
