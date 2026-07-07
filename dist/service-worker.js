const CACHE_NAME = "hypertrophy-pwa-v36";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./utils-format.js",
  "./storage-utils.js",
  "./app-config.js",
  "./exercise-library.js",
  "./training-programs.js",
  "./today-utils.js",
  "./user-training-programs.js",
  "./ai-program-import.js",
  "./ai-planning-export.js",
  "./active-cycle-utils.js",
  "./library-utils.js",
  "./progress-analytics.js",
  "./history-utils.js",
  "./workout-state-utils.js",
  "./reference-analytics.js",
  "./active-cycle-analytics.js",
  "./ai-export.js",
  "./dev-demo.js",
  "./app.js",
  "./manifest.webmanifest",
  "./icons/app/icon-192.png",
  "./icons/app/icon-512.png",
  "./icons/app/icon-maskable-192.png",
  "./icons/app/icon-maskable-512.png",
  "./icons/app/apple-touch-icon.png",
  "./icons/hero/hero-today.png%20.png",
  "./icons/hero/hero-workout.png.png",
  "./icons/hero/hero-progress.png.png",
  "./icons/hero/hero-menu.png%20.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      return (
        cached ||
        fetch(event.request).catch(() => {
          return caches.match("./index.html");
        })
      );
    })
  );
});
