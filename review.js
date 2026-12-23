(function (global) {
  "use strict";

  const prefix = "mutashabihat.review.v1:";
  const lastStage = 4;
  const FSRS = global.FSRS || require("./fsrs.js");
  // Reviews are planned by calendar day, so same-day learning steps are off.
  const scheduler = FSRS.fsrs(FSRS.generatorParameters({ enable_fuzz: false, enable_short_term: false, maximum_interval: 365 }));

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

  // Stability assumed for rows saved with a stage but no FSRS memory state.
  const legacyStability = [1, 3, 7, 14, 30];
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  // A local calendar day as a UTC instant, so elapsed days ignore clock changes.
  const dayStamp = date => new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12));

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
    const stage = Number.isInteger(row.stage) && row.stage >= 0 ? Math.min(row.stage, lastStage) : 0;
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
    const now = dayStamp(date);
    const stage = previous?.stage || 0;
    let card = FSRS.createEmptyCard(now);
    if (previous && (previous.stability || stage > 0)) {
      card = {
        ...card,
        state: FSRS.State.Review,
        stability: previous.stability ?? legacyStability[stage],
        difficulty: previous.difficulty ?? 5,
        reps: previous.reps ?? stage,
        lapses: previous.lapses ?? 0,
        last_review: dayStamp(new Date(previous.when))
      };
    }
    const next = scheduler.next(card, now, rating).card;
    // A forgotten pair always comes back tomorrow.
    const days = rating === 1 ? 1 : Math.max(1, next.scheduled_days);
    return {
      days,
      due: localDay(date, days),
      stage: rating === 1 ? 0 : Math.min(stage + 1, lastStage),
      stability: Number(next.stability.toFixed(2)),
      difficulty: Number(next.difficulty.toFixed(2)),
      reps: next.reps,
      // The library counts a lapse only from its review state.
      lapses: (previous?.lapses ?? 0) + (rating === 1 ? 1 : 0)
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
      const row = { ...previous, id: previous?.id || id, when: date.getTime(), due: localDay(date, 1), stage: 0 };
      write(key, row);
      return row;
    }

    function pass(id) {
      return grade(id, 3);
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
