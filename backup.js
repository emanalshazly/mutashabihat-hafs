(function (global) {
  "use strict";

  const REVIEW_PREFIX = "mutashabihat.review.v1:";
  const PRACTICE_PREFIX = "mutashabihat.practice.v1:";
  const PRACTICE_GOAL_KEY = PRACTICE_PREFIX + "goal";
  const PRACTICE_HISTORY_KEY = PRACTICE_PREFIX + "history";
  const NOTES_PREFIX = "mutashabihat.notes.v1:";
  const PLAN_KEY = "mutashabihat.plan.v1";
  const REMINDER_KEY = "mutashabihat.reminder.v1";
  const AUDIO_KEY = "mutashabihat.audio.v1";
  const PREFS_KEY = "mutashabihat.prefs.v1";
  const VALID_GOALS = [1, 3, 5, 10];
  const VALID_THEMES = ["light", "dark"];
  const VALID_FONTS = ["normal", "large", "xlarge"];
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
    const row = { id, when: raw.when, due: raw.due, stage };
    if (typeof raw.stability === "number" && Number.isFinite(raw.stability) && raw.stability > 0) row.stability = raw.stability;
    if (typeof raw.difficulty === "number" && Number.isFinite(raw.difficulty)) row.difficulty = raw.difficulty;
    if (Number.isInteger(raw.reps) && raw.reps >= 0) row.reps = raw.reps;
    if (Number.isInteger(raw.lapses) && raw.lapses >= 0) row.lapses = raw.lapses;
    return { key, row };
  }

  function parseHistory(raw) {
    const out = {};
    if (!raw || typeof raw !== "object") return out;
    for (const [day, count] of Object.entries(raw)) {
      if (DAY_RE.test(day) && Number.isInteger(count) && count > 0) out[day] = count;
    }
    return out;
  }

  function exportData(storage, now = () => new Date()) {
    const reviews = {};
    const days = [];
    const notes = {};
    let history = {};
    let goal = null;
    let audio = null;
    let prefs = null;
    let plan = null;
    let reminder = null;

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
        } else if (key === PRACTICE_HISTORY_KEY) {
          try { history = parseHistory(JSON.parse(raw)); } catch {}
        } else if (key.startsWith(PRACTICE_PREFIX)) {
          const suffix = key.slice(PRACTICE_PREFIX.length);
          if (PRACTICE_ENTRY_RE.test(suffix)) days.push(suffix);
        } else if (key.startsWith(NOTES_PREFIX)) {
          const id = identity(key.slice(NOTES_PREFIX.length));
          const clean = typeof raw === "string" ? raw.trim().slice(0, 500) : "";
          if (id && clean) notes[id] = clean;
        } else if (key === PLAN_KEY) {
          try { const parsed = JSON.parse(raw); if (parsed && typeof parsed === "object") plan = parsed; } catch {}
        } else if (key === REMINDER_KEY) {
          try { const parsed = JSON.parse(raw); if (parsed && typeof parsed === "object") reminder = parsed; } catch {}
        } else if (key === AUDIO_KEY) {
          try {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed.reader === "string" && typeof parsed.repeat === "string") {
              audio = { reader: parsed.reader, repeat: parsed.repeat };
            }
          } catch {}
        } else if (key === PREFS_KEY) {
          try {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === "object") {
              const clean = {};
              if (VALID_THEMES.includes(parsed.theme)) clean.theme = parsed.theme;
              if (VALID_FONTS.includes(parsed.fontSize)) clean.fontSize = parsed.fontSize;
              if (Object.keys(clean).length) prefs = clean;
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
      practice: { goal, days, history },
      notes,
      plan,
      reminder,
      audio,
      prefs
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
      if (payload.practice.history && typeof payload.practice.history === "object") {
        let merged = {};
        try { merged = parseHistory(JSON.parse(storage.getItem(PRACTICE_HISTORY_KEY) || "{}")); } catch {}
        const incoming = parseHistory(payload.practice.history);
        let changed = false;
        for (const [day, count] of Object.entries(incoming)) {
          if (count > (merged[day] || 0)) { merged[day] = count; changed = true; }
        }
        if (changed) storage.setItem(PRACTICE_HISTORY_KEY, JSON.stringify(merged));
      }
    }

    let notesCount = 0;
    if (payload.notes && typeof payload.notes === "object") {
      for (const [rawId, text] of Object.entries(payload.notes)) {
        const id = identity(rawId);
        const clean = typeof text === "string" ? text.trim().slice(0, 500) : "";
        if (id && clean) {
          storage.setItem(NOTES_PREFIX + id, clean);
          notesCount++;
        }
      }
    }

    if (payload.plan && typeof payload.plan === "object") {
      storage.setItem(PLAN_KEY, JSON.stringify(payload.plan));
    }

    if (payload.reminder && typeof payload.reminder === "object") {
      storage.setItem(REMINDER_KEY, JSON.stringify(payload.reminder));
    }

    if (payload.audio && typeof payload.audio === "object" &&
        typeof payload.audio.reader === "string" && typeof payload.audio.repeat === "string") {
      storage.setItem(AUDIO_KEY, JSON.stringify({ reader: payload.audio.reader, repeat: payload.audio.repeat }));
    }

    if (payload.prefs && typeof payload.prefs === "object") {
      const clean = {};
      if (VALID_THEMES.includes(payload.prefs.theme)) clean.theme = payload.prefs.theme;
      if (VALID_FONTS.includes(payload.prefs.fontSize)) clean.fontSize = payload.prefs.fontSize;
      if (Object.keys(clean).length) storage.setItem(PREFS_KEY, JSON.stringify(clean));
    }

    return { reviews: reviewCount, practiceDays: practiceDaysCount, notes: notesCount };
  }

  const api = { exportData, importData };
  global.QuranBackup = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(globalThis);
