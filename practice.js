(function (global) {
  "use strict";
  const prefix = "mutashabihat.practice.v1:";
  const goalKey = prefix + "goal";
  const historyKey = prefix + "history";
  const goals = [1, 3, 5, 10];
  const dayRe = /^\d{4}-\d{2}-\d{2}$/;

  function parseHistory(raw) {
    const out = {};
    if (!raw) return out;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        for (const [day, count] of Object.entries(parsed)) {
          if (dayRe.test(day) && Number.isInteger(count) && count > 0) out[day] = count;
        }
      }
    } catch {}
    return out;
  }

  function computeStreaks(dayCounts, localDay, date) {
    const active = Object.keys(dayCounts).filter(day => dayCounts[day] > 0).sort();
    let bestStreak = 0;
    let run = 0;
    let prev = null;
    for (const day of active) {
      if (prev) {
        const [y, m, d] = prev.split("-").map(Number);
        const nextExpected = localDay(new Date(y, m - 1, d, 12), 1);
        run = day === nextExpected ? run + 1 : 1;
      } else {
        run = 1;
      }
      if (run > bestStreak) bestStreak = run;
      prev = day;
    }
    let streak = 0;
    const today = localDay(date);
    const startOffset = dayCounts[today] > 0 ? 0 : -1;
    for (let i = startOffset; ; i--) {
      const day = localDay(date, i);
      if (dayCounts[day] > 0) streak++;
      else break;
    }
    let totalAyahs = 0;
    for (const day of active) totalAyahs += dayCounts[day];
    return { streak, bestStreak, totalAyahs, activeDays: active.length };
  }

  function createTracker(storage, now = () => new Date()) {
    const localDay = global.QuranReview.localDay;
    const pending = new Set();
    let localHistory = {};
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
      const archived = new Map();
      const oldest = prefix + days[0];
      function collect(key, discard) {
        if (!key?.startsWith(prefix) || key === goalKey || key === historyKey) return;
        const suffix = key.slice(prefix.length);
        const day = suffix.slice(0, 10);
        if (!dayRe.test(day)) return;
        if (key < oldest) {
          if (!archived.has(day)) archived.set(day, new Set());
          archived.get(day).add(suffix);
          discard(key);
        } else {
          retained.add(key);
        }
      }
      for (const key of pending) collect(key, k => pending.delete(k));
      let storedHistory = { ...localHistory };
      try {
        if (storage) {
          const savedGoal = Number(storage.getItem(goalKey));
          if (!localGoal && goals.includes(savedGoal)) goal = savedGoal;
          const fromStorage = parseHistory(storage.getItem(historyKey));
          for (const [day, count] of Object.entries(fromStorage)) {
            storedHistory[day] = Math.max(storedHistory[day] || 0, count);
          }
          for (let i = storage.length - 1; i >= 0; i--) collect(storage.key(i), k => storage.removeItem(k));
        }
      } catch { warning = true; }
      let historyChanged = false;
      for (const [day, entries] of archived) {
        const nextCount = Math.max(storedHistory[day] || 0, entries.size);
        if (nextCount !== storedHistory[day]) {
          storedHistory[day] = nextCount;
          historyChanged = true;
        }
      }
      localHistory = { ...storedHistory };
      if (historyChanged && storage) {
        try { storage.setItem(historyKey, JSON.stringify(storedHistory)); } catch { warning = true; }
      }
      const totals = new Map(days.map(day => [day, 0]));
      for (const key of retained) {
        const day = key.slice(prefix.length, prefix.length + 10);
        if (totals.has(day)) totals.set(day, totals.get(day) + 1);
      }
      const allDays = { ...storedHistory };
      for (const [day, count] of totals) {
        if (count > 0) allDays[day] = Math.max(allDays[day] || 0, count);
      }
      const stats = computeStreaks(allDays, localDay, date);
      return {
        goal,
        days: [...totals].map(([day, count]) => ({ day, count })),
        today: totals.get(days[6]),
        streak: stats.streak,
        bestStreak: stats.bestStreak,
        totalAyahs: stats.totalAyahs,
        activeDays: stats.activeDays,
        history: allDays,
        warning
      };
    }
    return { setGoal, record, snapshot };
  }
  const api = { prefix, historyKey, goals, createTracker };
  global.QuranPractice = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(globalThis);
