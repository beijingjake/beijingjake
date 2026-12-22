// Keeps the site working offline. Network first, so updates show straight away.
// Bump CACHE when you change what's in ASSETS.
const CACHE = "bj-v74";
const ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./tester.html",
  "./services.html",
  "./donate.html",
  "./contact.html",
  "./about.html",
  "./members.html",
  "./resources.html",
  "./privacy.html",
  "./privacy",
  "./account.html",
  "./account",
  "./account.js",
  "./progress.html",
  "./progress",
  "./dashboard.html",
  "./dashboard",
  "./teach.html",
  "./teach",
  "./join.html",
  "./join",
  "./class.js",
  "./stats.js",
  "./dash.js",
  "./dash.css",
  "./dragon.js",
  "./img/dragon.png",
  "./drill/",
  "./drill/index.html",
  "./drill/modules.js",
  "./drill/sheet.js",
  "./drill/meanings.json",
  "./drill/pos.json",
  "./drill/audio/music.mp3",
  "./drill/audio/correct/chinese-vocab-king-or-queen.mp3",
  "./drill/audio/correct/correct.mp3",
  "./drill/audio/correct/dui.mp3",
  "./drill/audio/correct/linguistic-superstar.mp3",
  "./drill/audio/correct/perfect.mp3",
  "./drill/audio/correct/tai-hao-le.mp3",
  "./drill/audio/correct/very-good.mp3",
  "./drill/audio/correct/you-genius.mp3",
  "./drill/audio/correct/you-got-dis.mp3",
  "./drill/audio/incorrect/bu-dui.mp3",
  "./drill/audio/incorrect/incorrect.mp3",
  "./drill/audio/incorrect/nonono.mp3",
  "./drill/audio/incorrect/not-quite.mp3",
  "./drill/audio/incorrect/persevere.mp3",
  "./drill/audio/incorrect/try-again.mp3",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png"
];

// Cache each asset on its own: one missing file no longer breaks the whole install.
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(ASSETS.map((url) => c.add(url).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  if (e.request.headers.has("range")) return;   // audio and video streaming: leave it to the browser
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;

  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok && res.status === 200 && res.type === "basic") {   // only keep whole, successful files
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(e.request).then((hit) => {
          if (hit) return hit;
          // Offline and not cached: send page requests to the nearest shell.
          if (e.request.mode === "navigate") {
            return caches.match(url.pathname.includes("/drill") ? "./drill/index.html" : "./index.html");
          }
          return Response.error();
        })
      )
  );
});
