"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
require("../review.js");
const { createStore } = require("../notes.js");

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

test("notes store normalizes parallel pair directions and trims/clears empty notes", () => {
  const storage = memoryStorage();
  const store = createStore({ storage });

  store.set("parallel|7:19|2:35", "  في البقرة رغدًا وفي الأعراف من حيث شئتما  ");
  assert.equal(store.get("parallel|2:35|7:19"), "في البقرة رغدًا وفي الأعراف من حيث شئتما");
  assert.equal(store.get("parallel|7:19|2:35"), "في البقرة رغدًا وفي الأعراف من حيث شئتما");
  assert.equal(Object.keys(store.list()).length, 1);

  store.set("parallel|2:35|7:19", "   ");
  assert.equal(store.get("parallel|7:19|2:35"), "");
  assert.equal(storage.length, 0);
});
