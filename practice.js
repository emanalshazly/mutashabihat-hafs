(function (global) {
  "use strict";
  const prefix = "mutashabihat.practice.v1:";
  const goalKey = prefix + "goal";
  const goals = [1, 3, 5, 10];
  function createTracker(storage, now = () => new Date()) {
    const localDay = global.QuranReview.localDay;
    const pending = new Set();
    let goal = 5;
    let localGoal = false;
    let warning = !storage;

    function setGoal(value) {
      if (!goals.includes(value)) return;
      goal = value;
      localGoal = true;
      try {
        if (storage) { storage.setItem(goalKey, String(value)); localGoal = false; }
      } catch { warning = true; }
    }
    function record(verseId) {
      if (!/^\d{1,3}:\d{1,3}$/.test(verseId)) return;
      const key = prefix + localDay(now()) + "/" + verseId;
      pending.add(key);
      try {
        if (storage) { storage.setItem(key, "1"); pending.delete(key); }
      } catch { warning = true; }
    }
    function snapshot() {
      const date = now();
      const days = Array.from({length:7}, (_, i) => localDay(date, i - 6));
      const retained = new Set();
      const oldest = prefix + days[0];
      function collect(key, discard) {
        if (!key?.startsWith(prefix) || key === goalKey) return;
        if (key < oldest) discard(key);
        else retained.add(key);
      }
      for (const key of pending) collect(key, k => pending.delete(k));
      try {
        if (storage) {
          const savedGoal = Number(storage.getItem(goalKey));
          if (!localGoal && goals.includes(savedGoal)) goal = savedGoal;
          for (let i = storage.length - 1; i >= 0; i--) collect(storage.key(i), k => storage.removeItem(k));
        }
      } catch { warning = true; }
      const totals = new Map(days.map(day => [day, 0]));
      for (const key of retained) {
        const day = key.slice(prefix.length, prefix.length + 10);
        if (totals.has(day)) totals.set(day, totals.get(day) + 1);
      }
      return {goal, days:[...totals].map(([day,count]) => ({day,count})), today:totals.get(days[6]), warning};
    }
    return {setGoal, record, snapshot};
  }
  const api = {prefix, goals, createTracker};
  global.QuranPractice = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(globalThis);
