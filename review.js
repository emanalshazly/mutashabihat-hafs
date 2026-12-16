(function (global) {
  "use strict";

  const prefix = "mutashabihat.review.v1:";
  const intervals = [3, 7, 14, 30];

  function identity(id) {
    if (typeof id !== "string" || !id) return null;
    const match = /^parallel\|(\d+:\d+)\|(\d+:\d+)$/.exec(id);
    if (!match) return id;
    return "parallel|" + [match[1], match[2]].sort().join("|");
  }

  function alternateId(key) {
    const match = /^parallel\|(\d+:\d+)\|(\d+:\d+)$/.exec(key);
    return match ? "parallel|" + match[2] + "|" + match[1] : null;
  }

  function localDay(date, daysAhead = 0) {
    const day = new Date(date.getFullYear(), date.getMonth(), date.getDate() + daysAhead, 12);
    return [String(day.getFullYear()).padStart(4, "0"), String(day.getMonth() + 1).padStart(2, "0"), String(day.getDate()).padStart(2, "0")].join("-");
  }

  function validDay(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split("-").map(Number);
    return localDay(new Date(year, month - 1, day, 12)) === value;
  }

  const legacyStability = [1, 3, 7, 14, 30];
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  function dayDiff(fromDay, toDay) {
    const [y1, m1, d1] = fromDay.split("-").map(Number);
    const [y2, m2, d2] = toDay.split("-").map(Number);
    return Math.max(0, Math.round((new Date(y2, m2 - 1, d2, 12) - new Date(y1, m1 - 1, d1, 12)) / 86400000));
  }

  function decode(raw, storedId, today) {
    let row;
    try { row = JSON.parse(raw); } catch { return null; }
    const key = identity(row?.id);
    if (!key || (storedId !== row.id && storedId !== key) || !Number.isFinite(row.when)) return null;
    const savedAt = new Date(row.when);
    if (!Number.isFinite(savedAt.getTime())) return null;
    // Previous releases saved the card and timestamp, without a due date.
    const savedDay = localDay(savedAt);
    const due = validDay(row.due) ? row.due : (savedDay < today ? savedDay : today);
    const stage = Number.isInteger(row.stage) && row.stage >= 0 ? Math.min(row.stage, intervals.length) : 0;
    const decoded = { id: row.id, when: row.when, due, stage };
    if (typeof row.stability === "number" && Number.isFinite(row.stability) && row.stability > 0) {
      decoded.stability = Number(row.stability.toFixed(2));
    }
    if (typeof row.difficulty === "number" && Number.isFinite(row.difficulty)) {
      decoded.difficulty = Number(clamp(row.difficulty, 1, 10).toFixed(2));
    }
    if (Number.isInteger(row.reps) && row.reps >= 0) decoded.reps = row.reps;
    if (Number.isInteger(row.lapses) && row.lapses >= 0) decoded.lapses = row.lapses;
    return decoded;
  }

  function scheduleFsrs(previous, rating, date) {
    const today = localDay(date);
    const prevStage = previous?.stage || 0;
    const prevS = previous?.stability ?? legacyStability[Math.min(prevStage, legacyStability.length - 1)];
    const prevD = previous?.difficulty ?? 5;
    const prevReps = previous?.reps ?? prevStage;
    const prevLapses = previous?.lapses ?? 0;
    const elapsed = previous ? dayDiff(localDay(new Date(previous.when)), today) : 0;
    const r = Math.exp(Math.log(0.9) * elapsed / Math.max(0.5, prevS));

    let stability, difficulty, days, stage, reps = prevReps, lapses = prevLapses;
    if (rating === 1) {
      difficulty = clamp(prevD + 1.5, 1, 10);
      stability = Math.max(0.5, prevS * 0.35);
      days = 1;
      stage = 0;
      lapses = prevLapses + 1;
    } else if (prevReps === 0) {
      const initial = { 2: [2, 0.6], 3: [3, -0.15], 4: [6, -0.8] }[rating];
      stability = initial[0];
      difficulty = clamp(prevD + initial[1], 1, 10);
      days = stability;
      stage = Math.min(prevStage + 1, intervals.length);
      reps = 1;
    } else if (rating === 2) {
      difficulty = clamp(prevD + 0.6, 1, 10);
      stability = clamp(Math.max(1, prevS * 1.2), 1, 365);
      days = Math.max(1, Math.round(stability));
      stage = Math.min(prevStage + 1, intervals.length);
      reps = prevReps + 1;
    } else if (rating === 4) {
      difficulty = clamp(prevD - 0.8, 1, 10);
      const gain = 1 + (11 - prevD) * 0.16 * (2 - r);
      stability = clamp(Math.max(prevS + 2, prevS * gain * 1.35), 2, 365);
      days = Math.max(2, Math.round(stability));
      stage = Math.min(prevStage + 1, intervals.length);
      reps = prevReps + 1;
    } else {
      difficulty = clamp(prevD - 0.15, 1, 10);
      const gain = 1 + (11 - prevD) * 0.16 * (2 - r);
      stability = clamp(Math.max(prevS + 1, prevS * gain), 1, 365);
      days = Math.max(1, Math.round(stability));
      stage = Math.min(prevStage + 1, intervals.length);
      reps = prevReps + 1;
    }

    return {
      days,
      due: localDay(date, days),
      stage,
      stability: Number(stability.toFixed(2)),
      difficulty: Number(difficulty.toFixed(2)),
      reps,
      lapses
    };
  }

  function createStore({ storage = null, now = () => new Date() } = {}) {
    let warned = !storage;
    let snapshot = new Map();
    const unsaved = new Map();

    function read(today) {
      if (storage) {
        try {
          const latest = new Map();
          for (let i = 0; i < storage.length; i++) {
            const name = storage.key(i);
            if (!name?.startsWith(prefix)) continue;
            const storedId = name.slice(prefix.length);
            const row = decode(storage.getItem(name), storedId, today);
            if (!row) continue;
            const key = identity(row.id);
            const previous = latest.get(key);
            if (!previous || previous.when < row.when || (previous.when === row.when && key === storedId)) {
              latest.set(key, row);
            }
          }
          snapshot = latest;
        } catch { warned = true; }
      }
      const result = new Map(snapshot);
      // Failed writes (including removals) still apply throughout the open page.
      for (const [key, row] of unsaved) {
        if (row) result.set(key, row);
        else result.delete(key);
      }
      return result;
    }

    function write(key, row) {
      if (row) snapshot.set(key, row);
      else snapshot.delete(key);
      unsaved.set(key, row);
      if (!storage) return;
      try {
        if (row) storage.setItem(prefix + key, JSON.stringify(row));
        else storage.removeItem(prefix + key);
        // Older releases used the direction of recitation as the storage key.
        const alternate = alternateId(key);
        if (alternate && alternate !== key) storage.removeItem(prefix + alternate);
        unsaved.delete(key);
      } catch { warned = true; }
    }

    function list() {
      const rows = read(localDay(new Date(now())));
      return [...rows.values()].sort((a, b) => b.when - a.when || a.id.localeCompare(b.id));
    }

    function mark(id) {
      const key = identity(id);
      if (!key) return null;
      const date = new Date(now());
      const previous = read(localDay(date)).get(key);
      const row = { id: previous?.id || id, when: date.getTime(), due: localDay(date, 1), stage: 0 };
      write(key, row);
      return row;
    }

    function pass(id) {
      const key = identity(id);
      if (!key) return null;
      const date = new Date(now());
      const today = localDay(date);
      const previous = read(today).get(key);
      if (!previous || previous.due > today) return previous || null;
      const days = intervals[Math.min(previous.stage, intervals.length - 1)];
      const row = { id: previous.id, when: date.getTime(), due: localDay(date, days), stage: Math.min(previous.stage + 1, intervals.length) };
      write(key, row);
      return row;
    }

    function grade(id, rating) {
      const key = identity(id);
      if (!key || ![1, 2, 3, 4].includes(rating)) return null;
      const date = new Date(now());
      const today = localDay(date);
      const previous = read(today).get(key);
      if (rating !== 1 && (!previous || previous.due > today)) return previous || null;
      const next = scheduleFsrs(previous, rating, date);
      const row = {
        id: previous?.id || id,
        when: date.getTime(),
        due: next.due,
        stage: next.stage,
        stability: next.stability,
        difficulty: next.difficulty,
        reps: next.reps,
        lapses: next.lapses
      };
      write(key, row);
      return row;
    }

    function preview(id) {
      const key = identity(id);
      if (!key) return null;
      const date = new Date(now());
      const previous = read(localDay(date)).get(key);
      return {
        1: scheduleFsrs(previous, 1, date).days,
        2: scheduleFsrs(previous, 2, date).days,
        3: scheduleFsrs(previous, 3, date).days,
        4: scheduleFsrs(previous, 4, date).days
      };
    }

    function due() {
      const today = localDay(new Date(now()));
      return [...read(today).values()].filter(row => row.due <= today)
        .sort((a, b) => a.due.localeCompare(b.due) || b.when - a.when || a.id.localeCompare(b.id));
    }

    function remove(id) {
      const key = identity(id);
      if (key) write(key, null);
    }

    return { list, due, mark, pass, grade, preview, remove, warning: () => warned };
  }

  const api = { createStore, identity, localDay };
  global.QuranReview = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(globalThis);
