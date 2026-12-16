(function (global) {
  "use strict";

  const storageKey = "mutashabihat.plan.v1";
  const TOTAL_PAGES = 604;
  const clamp = (n, min, max) => Math.max(min, Math.min(max, Math.trunc(Number(n) || min)));

  function localDay(date) {
    if (global.QuranReview?.localDay) return global.QuranReview.localDay(date);
    return [String(date.getFullYear()).padStart(4, "0"), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
  }

  function dayNumber(dayStr) {
    const [y, m, d] = dayStr.split("-").map(Number);
    return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  }

  function normalizeConfig(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const currentPage = clamp(src.currentPage ?? 1, 1, TOTAL_PAGES);
    const sabqiWindow = [3, 5, 7, 10].includes(Number(src.sabqiWindow)) ? Number(src.sabqiWindow) : 7;
    const manzilCycle = [7, 14, 30].includes(Number(src.manzilCycle)) ? Number(src.manzilCycle) : 7;
    const enabled = Boolean(src.enabled);
    const done = src.done && typeof src.done === "object" ? {
      day: typeof src.done.day === "string" ? src.done.day : "",
      sabaq: Boolean(src.done.sabaq),
      sabqi: Boolean(src.done.sabqi),
      manzil: Boolean(src.done.manzil)
    } : { day: "", sabaq: false, sabqi: false, manzil: false };
    return { enabled, currentPage, sabqiWindow, manzilCycle, done };
  }

  function createPlanner({ storage = null, now = () => new Date() } = {}) {
    let state = normalizeConfig();
    let warned = !storage;

    function load() {
      if (storage) {
        try {
          const raw = storage.getItem(storageKey);
          if (raw) state = normalizeConfig(JSON.parse(raw));
        } catch { warned = true; }
      }
      return state;
    }

    function save() {
      if (!storage) return;
      try {
        storage.setItem(storageKey, JSON.stringify(state));
      } catch { warned = true; }
    }

    function getConfig() {
      return { ...load() };
    }

    function setConfig(patch = {}) {
      const prev = load();
      state = normalizeConfig({ ...prev, ...patch, done: prev.done });
      save();
      return getConfig();
    }

    function todayPlan() {
      const cfg = load();
      const today = localDay(new Date(now()));
      const doneToday = cfg.done.day === today ? cfg.done : { day: today, sabaq: false, sabqi: false, manzil: false };

      const sabaq = { start: cfg.currentPage, end: cfg.currentPage, done: doneToday.sabaq };

      const sabqiEnd = cfg.currentPage - 1;
      const sabqiStart = Math.max(1, cfg.currentPage - cfg.sabqiWindow);
      const sabqi = sabqiEnd >= 1
        ? { start: sabqiStart, end: sabqiEnd, done: doneToday.sabqi }
        : null;

      const manzilTotal = sabqiStart - 1;
      let manzil = null;
      if (manzilTotal >= 1) {
        const cycleLen = Math.min(cfg.manzilCycle, manzilTotal);
        const slot = ((dayNumber(today) % cycleLen) + cycleLen) % cycleLen;
        const start = Math.floor(slot * manzilTotal / cycleLen) + 1;
        const end = Math.max(start, Math.floor((slot + 1) * manzilTotal / cycleLen));
        manzil = { start, end, done: doneToday.manzil };
      }

      return {
        enabled: cfg.enabled,
        date: today,
        currentPage: cfg.currentPage,
        sabqiWindow: cfg.sabqiWindow,
        manzilCycle: cfg.manzilCycle,
        sabaq,
        sabqi,
        manzil
      };
    }

    function toggleDone(part) {
      if (!["sabaq", "sabqi", "manzil"].includes(part)) return todayPlan();
      const cfg = load();
      const today = localDay(new Date(now()));
      const done = cfg.done.day === today ? { ...cfg.done } : { day: today, sabaq: false, sabqi: false, manzil: false };
      done[part] = !done[part];
      state = { ...cfg, done };
      save();
      return todayPlan();
    }

    function advancePage() {
      const cfg = load();
      const today = localDay(new Date(now()));
      const next = Math.min(TOTAL_PAGES, cfg.currentPage + 1);
      state = {
        ...cfg,
        currentPage: next,
        done: { day: today, sabaq: false, sabqi: cfg.done.day === today ? cfg.done.sabqi : false, manzil: cfg.done.day === today ? cfg.done.manzil : false }
      };
      save();
      return todayPlan();
    }

    return { getConfig, setConfig, todayPlan, toggleDone, advancePage, warning: () => warned };
  }

  const api = { storageKey, TOTAL_PAGES, createPlanner };
  global.QuranPlan = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(globalThis);
