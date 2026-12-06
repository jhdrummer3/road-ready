// Keeps a copy of the game on iPhones, iPads and other browsers, so it
// works without internet after the first visit. Change VERSION whenever
// a file changes, so players get the new copy.
const VERSION = "road-ready-1.0";
const SOUNDS = ["achievement", "air_brake", "belt", "belt_chime", "brake_squeal", "cash", "click",
  "crash", "door_close", "door_open", "engine_car", "engine_sport", "engine_start_car",
  "engine_start_truck", "engine_stop", "engine_truck", "fail", "horn_car", "horn_truck",
  "road", "rumble", "shift", "success", "tick", "tock", "warn"];
const FILES = ["./", "index.html", "style.css", "platform.js", "manifest.webmanifest",
  "js/data.js", "js/engine.js", "js/drive.js", "js/ui.js", "js/main.js",
  "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png",
  ...SOUNDS.map(s => "sounds/" + s + ".wav")];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
});
