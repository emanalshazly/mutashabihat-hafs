(function (global) {
  "use strict";

  const prefix = "mutashabihat.notes.v1:";
  const maxLength = 500;

  function identity(id) {
    if (global.QuranReview?.identity) return global.QuranReview.identity(id);
    return typeof id === "string" && id ? id : null;
  }

  function createStore({ storage = null } = {}) {
    let warned = !storage;
    const cache = new Map();

    function readAll() {
      if (storage) {
        try {
          for (let i = 0; i < storage.length; i++) {
            const name = storage.key(i);
            if (!name?.startsWith(prefix)) continue;
            const key = identity(name.slice(prefix.length));
            const value = storage.getItem(name);
            if (key && typeof value === "string" && value.trim()) {
              cache.set(key, value.trim().slice(0, maxLength));
            }
          }
        } catch { warned = true; }
      }
      return cache;
    }

    function get(id) {
      const key = identity(id);
      if (!key) return "";
      if (storage) {
        try {
          const raw = storage.getItem(prefix + key);
          if (typeof raw === "string") {
            const clean = raw.trim().slice(0, maxLength);
            if (clean) cache.set(key, clean);
            else cache.delete(key);
            return clean;
          }
        } catch { warned = true; }
      }
      return cache.get(key) || "";
    }

    function set(id, text) {
      const key = identity(id);
      if (!key) return "";
      const clean = typeof text === "string" ? text.trim().slice(0, maxLength) : "";
      if (clean) cache.set(key, clean);
      else cache.delete(key);
      if (storage) {
        try {
          if (clean) storage.setItem(prefix + key, clean);
          else storage.removeItem(prefix + key);
        } catch { warned = true; }
      }
      return clean;
    }

    function remove(id) {
      return set(id, "");
    }

    function list() {
      readAll();
      return Object.fromEntries(cache);
    }

    return { get, set, remove, list, warning: () => warned };
  }

  const api = { prefix, maxLength, createStore };
  global.QuranNotes = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(globalThis);
