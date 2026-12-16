(function (global) {
  "use strict";

  const REVIEW_PREFIX = "mutashabihat.review.v1:";
  const PRACTICE_PREFIX = "mutashabihat.practice.v1:";
  const PRACTICE_GOAL_KEY = PRACTICE_PREFIX + "goal";
  const AUDIO_KEY = "mutashabihat.audio.v1";
  const VALID_GOALS = [1, 3, 5, 10];
  const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
  const PRACTICE_ENTRY_RE = /^\d{4}-\d{2}-\d{2}\/\d{1,3}:\d{1,3}$/;

  function identity(id) {
    if (global.QuranReview?.identity) return global.QuranReview.identity(id);
    return typeof id === "string" && id ? id : "";
  }

  function validReviewRow(raw, fallbackId) {
    if (!raw || typeof raw !== "object") return null;
    const id = typeof raw.id === "string" && raw.id ? raw.id : fallbackId;
    const key = identity(id);
    if (!key) return null;
    if (typeof raw.when !== "number" || !Number.isFinite(raw.when)) return null;
    if (typeof raw.due !== "string" || !DAY_RE.test(raw.due)) return null;
    const stage = Number.isInteger(raw.stage) && raw.stage >= 0 ? raw.stage : 0;
    return { key, row: { id, when: raw.when, due: raw.due, stage } };
  }

  function exportData(storage, now = () => new Date()) {
    const reviews = {};
    const days = [];
    let goal = null;
    let audio = null;

    if (storage) {
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (!key) continue;
        const raw = storage.getItem(key);
        if (raw == null) continue;
        if (key.startsWith(REVIEW_PREFIX)) {
          try {
            const parsed = validReviewRow(JSON.parse(raw), key.slice(REVIEW_PREFIX.length));
            if (parsed) {
              const prev = reviews[parsed.key];
              if (!prev || prev.when < parsed.row.when) reviews[parsed.key] = parsed.row;
            }
          } catch {}
        } else if (key === PRACTICE_GOAL_KEY) {
          const n = Number(raw);
          if (VALID_GOALS.includes(n)) goal = n;
        } else if (key.startsWith(PRACTICE_PREFIX)) {
          const suffix = key.slice(PRACTICE_PREFIX.length);
          if (PRACTICE_ENTRY_RE.test(suffix)) days.push(suffix);
        } else if (key === AUDIO_KEY) {
          try {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed.reader === "string" && typeof parsed.repeat === "string") {
              audio = { reader: parsed.reader, repeat: parsed.repeat };
            }
          } catch {}
        }
      }
    }

    days.sort();
    return {
      app: "mutashabihat-hafs",
      version: 1,
      exportedAt: new Date(now()).toISOString(),
      reviews,
      practice: { goal, days },
      audio
    };
  }

  function importData(storage, payload) {
    if (!storage) throw new Error("التخزين المحلي غير متاح في هذا المتصفح.");
    if (!payload || typeof payload !== "object" || payload.app !== "mutashabihat-hafs" || payload.version !== 1) {
      throw new Error("ملف النسخة الاحتياطية غير صالح أو لا يخص هذا التطبيق.");
    }

    const existingReviews = new Map();
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (!k?.startsWith(REVIEW_PREFIX)) continue;
      try {
        const parsed = validReviewRow(JSON.parse(storage.getItem(k)), k.slice(REVIEW_PREFIX.length));
        if (parsed) {
          const prev = existingReviews.get(parsed.key);
          if (!prev || prev.when < parsed.row.when) existingReviews.set(parsed.key, parsed.row);
        }
      } catch {}
    }

    let reviewCount = 0;
    if (payload.reviews && typeof payload.reviews === "object") {
      for (const [k, value] of Object.entries(payload.reviews)) {
        const parsed = validReviewRow(value, k);
        if (!parsed) continue;
        const current = existingReviews.get(parsed.key);
        if (!current || parsed.row.when >= current.when) {
          storage.setItem(REVIEW_PREFIX + parsed.key, JSON.stringify(parsed.row));
          existingReviews.set(parsed.key, parsed.row);
        }
        reviewCount++;
      }
    }

    let practiceDaysCount = 0;
    if (payload.practice && typeof payload.practice === "object") {
      if (VALID_GOALS.includes(Number(payload.practice.goal))) {
        storage.setItem(PRACTICE_GOAL_KEY, String(Number(payload.practice.goal)));
      }
      if (Array.isArray(payload.practice.days)) {
        for (const entry of payload.practice.days) {
          if (typeof entry === "string" && PRACTICE_ENTRY_RE.test(entry)) {
            storage.setItem(PRACTICE_PREFIX + entry, "1");
            practiceDaysCount++;
          }
        }
      }
    }

    if (payload.audio && typeof payload.audio === "object" &&
        typeof payload.audio.reader === "string" && typeof payload.audio.repeat === "string") {
      storage.setItem(AUDIO_KEY, JSON.stringify({ reader: payload.audio.reader, repeat: payload.audio.repeat }));
    }

    return { reviews: reviewCount, practiceDays: practiceDaysCount };
  }

  const api = { exportData, importData };
  global.QuranBackup = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(globalThis);
