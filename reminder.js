(function (global) {
  "use strict";

  const storageKey = "mutashabihat.reminder.v1";
  const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

  function localDay(date) {
    if (global.QuranReview?.localDay) return global.QuranReview.localDay(date);
    return [String(date.getFullYear()).padStart(4, "0"), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
  }

  function normalize(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    return {
      enabled: Boolean(src.enabled),
      time: typeof src.time === "string" && TIME_RE.test(src.time) ? src.time : "20:00",
      lastNotifiedDay: typeof src.lastNotifiedDay === "string" ? src.lastNotifiedDay : ""
    };
  }

  function createReminder({ storage = null, now = () => new Date() } = {}) {
    let state = normalize();

    function load() {
      if (storage) {
        try {
          const raw = storage.getItem(storageKey);
          if (raw) state = normalize(JSON.parse(raw));
        } catch {}
      }
      return state;
    }

    function save() {
      if (!storage) return;
      try { storage.setItem(storageKey, JSON.stringify(state)); } catch {}
    }

    function getConfig() {
      return { ...load() };
    }

    function setConfig(patch = {}) {
      state = normalize({ ...load(), ...patch });
      save();
      return getConfig();
    }

    function isDue({ todayCount = 0, goal = 5, dueCount = 0 } = {}) {
      const cfg = load();
      if (!cfg.enabled) return false;
      const date = new Date(now());
      const today = localDay(date);
      if (cfg.lastNotifiedDay === today) return false;
      if (todayCount >= goal && dueCount === 0) return false;
      const [h, m] = cfg.time.split(":").map(Number);
      const nowMinutes = date.getHours() * 60 + date.getMinutes();
      return nowMinutes >= h * 60 + m;
    }

    function markNotified() {
      const today = localDay(new Date(now()));
      state = { ...load(), lastNotifiedDay: today };
      save();
      return getConfig();
    }

    return { getConfig, setConfig, isDue, markNotified };
  }

  const api = { storageKey, createReminder };
  global.QuranReminder = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(globalThis);
