/* Service Worker for وِرد التسميع | متشابهات القرآن */
"use strict";

// The release build replaces "dev" with a hash of the published files.
const BUILD = "dev";
const CACHE_NAME = "mutashabihat-hafs-" + BUILD;
// A release is served from its own cache so a page never mixes files of two builds.
// An unstamped copy (local run or direct hosting) asks the network first.
const RELEASE = BUILD !== "dev";

// The same manifest the app uses for on-demand data.
importScripts("./data/scripts.js");
const LAZY = self.QURAN_LAZY_SCRIPTS;

const CORE_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./manifest.webmanifest",
  "./icon.svg",
  "./apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./assets/Amiri-Regular.ttf",
  "./assets/AmiriQuran.ttf",
  "./assets/NotoSansArabic-Regular.ttf",
  "./data/scripts.js",
  "./data/quran.js",
  "./data/pages.js",
  "./data/lessons.js",
  "./engine.js",
  "./fsrs.js", "./search.js", "./review.js",
  "./practice.js",
  "./notes.js",
  "./plan.js",
  "./reminder.js",
  "./backup.js",
  "./audio.js",
  "./app.js"
];

const DATA_ASSETS = [...LAZY.parallels, LAZY.gharib].map(file => "./" + file);

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll([...CORE_ASSETS, ...DATA_ASSETS].map(url => new Request(url, { cache: "no-cache" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith("mutashabihat-hafs-") && key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET") return;
  if (new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(respond(request));
});

async function respond(request) {
  const cache = await caches.open(CACHE_NAME);
  const stored = async () => (await cache.match(request)) ||
    (request.mode === "navigate" ? cache.match("./index.html") : undefined);
  if (RELEASE) {
    const hit = await stored();
    if (hit) return hit;
  }
  try {
    const response = await fetch(request);
    if (response.ok && !RELEASE) cache.put(request, response.clone()).catch(() => {});
    return response;
  } catch (error) {
    const hit = await stored();
    if (hit) return hit;
    throw error;
  }
}
