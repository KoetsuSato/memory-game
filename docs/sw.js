'use strict';
// ゲーム一式を端末に保存し、電波がなくても遊べるようにする
// VERSION と FILES は「node update-version.js」が書き換えるので、手で直さない
const VERSION = '8a86bdc3ee45';
const FILES = ["data.js","game.js","icon-180.png","icon-512.png","index.html","manifest.webmanifest","paste.js","scenes.js","style.css"];

const PREFIX = 'memory-game-';
const CACHE = PREFIX + VERSION;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // 1つでも取れなければ失敗にして、今の版のまま次の機会にやり直す
    await Promise.all(FILES.map(async (file) => {
      const res = await fetch(`${file}?v=${VERSION}`, { cache: 'reload' });
      if (!res.ok) throw new Error(`${file}: ${res.status}`);
      await cache.put(file, res);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter((k) => k.startsWith(PREFIX) && k !== CACHE);
    await Promise.all(old.map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = request.mode === 'navigate' ? 'index.html' : request;
    return (await cache.match(key, { ignoreSearch: true })) || fetch(request);
  })());
});
