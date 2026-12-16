"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
require("../review.js");
const { createPlanner } = require("../plan.js");
const { createReminder } = require("../reminder.js");

function memoryStorage() {
  const map = new Map();
  return {
    get length() { return map.size; },
    key(index) { return [...map.keys()][index] ?? null; },
    getItem(key) { return map.has(key) ? map.get(key) : null; },
    setItem(key, value) { map.set(key, String(value)); },
    removeItem(key) { map.delete(key); }
  };
}

test("Sabaq-Sabqi-Manzil planner computes page ranges and advances pages cleanly", () => {
  const storage = memoryStorage();
  let date = new Date(2026, 11, 16, 10, 0);
  const planner = createPlanner({ storage, now: () => date });

  planner.setConfig({ enabled: true, currentPage: 25, sabqiWindow: 7, manzilCycle: 7 });
  const p = planner.todayPlan();
  assert.equal(p.enabled, true);
  assert.deepEqual(p.sabaq, { start: 25, end: 25, done: false });
  assert.deepEqual(p.sabqi, { start: 18, end: 24, done: false });
  assert.ok(p.manzil && p.manzil.start >= 1 && p.manzil.end <= 17 && p.manzil.start <= p.manzil.end);

  const afterToggle = planner.toggleDone("sabaq");
  assert.equal(afterToggle.sabaq.done, true);

  const afterAdvance = planner.advancePage();
  assert.equal(afterAdvance.currentPage, 26);
  assert.equal(afterAdvance.sabaq.done, false);
  assert.deepEqual(afterAdvance.sabqi, { start: 19, end: 25, done: false });
});

test("daily reminder fires once per day at or after configured time when goal is incomplete", () => {
  const storage = memoryStorage();
  let date = new Date(2026, 11, 16, 19, 30);
  const rem = createReminder({ storage, now: () => date });

  rem.setConfig({ enabled: true, time: "20:00" });
  assert.equal(rem.isDue({ todayCount: 0, goal: 5, dueCount: 0 }), false);

  date = new Date(2026, 11, 16, 20, 5);
  assert.equal(rem.isDue({ todayCount: 2, goal: 5, dueCount: 0 }), true);
  assert.equal(rem.isDue({ todayCount: 5, goal: 5, dueCount: 0 }), false);
  assert.equal(rem.isDue({ todayCount: 5, goal: 5, dueCount: 2 }), true);

  rem.markNotified();
  assert.equal(rem.isDue({ todayCount: 0, goal: 5, dueCount: 2 }), false);

  date = new Date(2026, 11, 17, 20, 0);
  assert.equal(rem.isDue({ todayCount: 0, goal: 5, dueCount: 0 }), true);
});
