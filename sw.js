/* sw.js — 应用外壳缓存，支持离线打开。改动前端文件后请把 VERSION 加一。 */
'use strict';

const VERSION = 'qingyang-v1';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/app.css',
  './js/app.js',
  './js/core.js',
  './js/period.js',
  './js/energy.js',
  './js/food.js',
  './js/exercise.js',
  './js/storage.js',
  './js/photo.js',
  './js/vision.js',
  './js/widgets.js',
  './js/sheets.js',
  './js/ui.js',
  './js/ui-period.js',
  './js/ui-diet.js',
  './js/ui-exercise.js',
  './js/ui-mine.js',
  './js/demo.js',
  './assets/icon-192.png',
  './assets/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      caches.match('./index.html').then((cached) => cached || fetch(request)),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (!response || response.status !== 200 || response.type !== 'basic') return response;
        const clone = response.clone();
        caches.open(VERSION).then((cache) => cache.put(request, clone));
        return response;
      });
    }),
  );
});
