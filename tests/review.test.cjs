const test = require("node:test");
const assert = require("node:assert/strict");
const { createStore, identity } = require("../review.js");

const prefix = "mutashabihat.review.v1:";
const forward = "parallel|7:85|7:56";
const reverse = "parallel|7:56|7:85";
const generic = "completion|2:31";

function memoryStorage() {
  const data = new Map();
  return {
    get length() { return data.size; },
    key: index => [...data.keys()][index] ?? null,
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key)
  };
}

function calendar(storage = memoryStorage()) {
  let date = new Date(2026, 11, 8, 23, 59);
  const options = { storage, now: () => date };
  return {
    storage, store: createStore(options), reopen: () => createStore(options),
    at: (year, month, day, hour = 0, minute = 0) => { date = new Date(year, month - 1, day, hour, minute); }
  };
}

test("saving an exact pair retains its direction and schedules it for the next local day", () => {
  const c = calendar();
  const first = c.store.mark(forward);
  assert.equal(first.id, forward);
  assert.equal(first.due, "2026-12-09");
  assert.deepEqual(c.store.due(), []);
  assert.deepEqual(c.store.pass(reverse), first);
  assert.deepEqual(c.store.mark(reverse), first);
  assert.deepEqual(c.reopen().list(), [first]);
  assert.equal(c.storage.length, 1);
  c.at(2026, 12, 9);
  assert.deepEqual(c.reopen().due(), [first]);
});

test("successful due recalls advance once per day; overdue reviews use the actual review date", () => {
  const c = calendar();
  c.store.mark(forward);
  for (const [year, month, day, expected, stage] of [
    [2026, 12, 10, "2026-12-13", 1],
    [2026, 12, 13, "2026-12-27", 2],
    [2026, 12, 27, "2027-02-22", 3],
    [2027, 2, 22, "2027-09-06", 4],
    [2027, 9, 6, "2028-09-05", 4]
  ]) {
    c.at(year, month, day);
    assert.equal(c.reopen().due().length, 1);
    const result = c.store.pass(reverse);
    assert.equal(result.id, forward);
    assert.equal(result.due, expected);
    assert.equal(result.stage, stage);
    assert.deepEqual(c.reopen().pass(forward), result);
    assert.equal(c.store.due().length, 0);
  }
});

test("a forgotten due pair restarts tomorrow and its immediate successful retry keeps that date", () => {
  const c = calendar();
  c.store.mark(forward);
  c.at(2026, 12, 9);
  c.store.pass(forward);
  c.at(2026, 12, 12);
  const missed = c.store.mark(reverse);
  assert.equal(missed.stage, 0);
  assert.equal(missed.due, "2026-12-13");
  assert.deepEqual(c.store.pass(forward), missed);
  assert.equal(c.store.pass(generic), null);
});

test("legacy records are due immediately; reversed legacy pairs merge without conflating other modes", () => {
  const c = calendar();
  const when = new Date(2026, 10, 30, 12).getTime();
  const entries = [[forward, when - 1], [reverse, when], [generic, when], ["distinctive|7:85|7:56", when]];
  for (const [id, timestamp] of entries) c.storage.setItem(prefix + id, JSON.stringify({ id, when: timestamp }));
  assert.equal(c.store.due().length, 3);
  assert.equal(c.store.due()[0].due, "2026-11-30");
  assert.equal(c.store.mark(forward).id, reverse);
  assert.equal(c.storage.length, 3);
  c.reopen().remove(forward);
  assert.deepEqual(c.store.list().map(row => row.id).sort(), [generic, "distinctive|7:85|7:56"]);
  assert.equal(identity("link|7:85|7:86"), "link|7:85|7:86");
});

test("writes and removals from a second tab are visible without reopening the first", () => {
  const c = calendar();
  const otherTab = c.reopen();
  const row = c.store.mark(forward);
  otherTab.mark(generic);
  assert.equal(c.store.list().length, 2);
  c.at(2026, 12, 9);
  const passed = otherTab.pass(reverse);
  assert.equal(passed.id, row.id);
  assert.deepEqual(c.store.due().map(r => r.id), [generic]);
  otherTab.remove(reverse);
  assert.deepEqual(c.store.list().map(r => r.id), [generic]);
});

test("unrelated and malformed storage entries never mask valid cards", () => {
  const c = calendar();
  c.store.mark(generic);
  c.storage.setItem("other-app", "{");
  c.storage.setItem(prefix + "bad-json", "{");
  c.storage.setItem(prefix + forward, JSON.stringify({ id: generic, when: 1 }));
  c.storage.setItem(prefix + "broken", JSON.stringify({ id: "broken", when: null }));
  c.storage.setItem(prefix + reverse, JSON.stringify({ id: reverse, when: new Date(2026, 11, 1).getTime(), due: "2026-99-00", stage: -2 }));
  assert.equal(c.store.list().length, 2);
  assert.deepEqual(c.store.due().map(r => [r.id, r.due, r.stage]), [[reverse, "2026-12-01", 0]]);
  assert.equal(c.store.warning(), false);
});

test("failed or disabled storage still supports marking, passing and removing during the open page", () => {
  const c = calendar();
  c.store.mark(forward);
  c.storage.setItem = () => { throw new Error("quota"); };
  c.storage.removeItem = () => { throw new Error("restricted"); };
  c.at(2026, 12, 9);
  assert.equal(c.store.pass(forward).due, "2026-12-12");
  assert.deepEqual(c.store.due(), []);
  c.store.remove(reverse);
  assert.deepEqual(c.store.list(), []);
  assert.equal(c.store.warning(), true);

  for (const storage of [null, { get length() { throw new Error("denied"); } }]) {
    const temporary = calendar(storage);
    const row = temporary.store.mark(forward);
    assert.deepEqual(temporary.store.list(), [row]);
    temporary.at(2026, 12, 9);
    assert.deepEqual(temporary.store.due(), [row]);
    assert.equal(temporary.store.warning(), true);
    temporary.store.remove(reverse);
    assert.deepEqual(temporary.store.list(), []);
  }
});

test("calendar-day scheduling crosses leap days and daylight-saving boundaries", () => {
  const c = calendar();
  for (const [year, month, day, expected] of [
    [2028, 2, 28, "2028-02-29"], [2028, 2, 29, "2028-03-01"],
    [2026, 3, 7, "2026-03-08"], [2026, 3, 8, "2026-03-09"],
    [2026, 11, 1, "2026-11-02"], [2026, 12, 31, "2027-01-01"]
  ]) {
    c.at(year, month, day, 23, 59);
    assert.equal(c.store.mark(generic).due, expected);
  }
});

test("saving a mistake again keeps the memory state learned so far", () => {
  const c = calendar();
  c.store.mark(forward);
  c.at(2026, 12, 9);
  const learned = c.store.grade(forward, 3);
  c.at(2026, 12, 12);
  const saved = c.store.mark(forward);
  assert.equal(saved.stability, learned.stability);
  assert.equal(saved.reps, learned.reps);
  assert.equal(saved.due, "2026-12-13");
});

test("FSRS 4-grade scheduling differentiates Hard, Good, Easy, and Again beyond 30 days", () => {
  const c = calendar();
  c.store.mark(forward);
  c.at(2026, 12, 9);
  const preview = c.store.preview(forward);
  assert.equal(preview[1], 1);
  assert.equal(preview[2], 2);
  assert.equal(preview[3], 3);
  assert.equal(preview[4], 8);

  // First Good advances 3 days
  const r1 = c.store.grade(forward, 3);
  assert.equal(r1.due, "2026-12-12");
  assert.equal(r1.reps, 1);
  assert.equal(r1.lapses, 0);

  // Repeated Easy ratings grow stability well beyond 30 days
  c.at(2026, 12, 12);
  const r2 = c.store.grade(forward, 4);
  assert.ok(r2.stability > 6);
  assert.ok(r2.difficulty < r1.difficulty);

  const [y, m, d] = r2.due.split("-").map(Number);
  c.at(y, m, d);
  const r3 = c.store.grade(forward, 4);
  assert.ok(r3.stability > 25);

  const [y3, m3, d3] = r3.due.split("-").map(Number);
  c.at(y3, m3, d3);
  const r4 = c.store.grade(forward, 4);
  assert.ok(r4.stability > 30);
  assert.ok(Math.round((new Date(r4.due) - new Date(y3, m3 - 1, d3)) / 86400000) <= 365, "interval is capped at a year");

  // Again resets due to tomorrow, increments lapses, and raises difficulty
  const lapsed = c.store.grade(forward, 1);
  assert.equal(lapsed.stage, 0);
  assert.equal(lapsed.lapses, 1);
  assert.ok(lapsed.difficulty > r4.difficulty);
});
