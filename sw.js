const VERSION = 'motes-v7-ant-hill';
const SHELL = ['./', './index.html', './hill.css', './hill-ui.js', './hill.js', './hill-brain.js', './hill-physics.js',
  './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', event => event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys =>
  Promise.all(keys.filter(key => key.startsWith('motes-v') && key !== VERSION).map(key => caches.delete(key)))
).then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.open(VERSION).then(cache => cache.match('./index.html'))));
  } else if (SHELL.some(path => new URL(path, self.registration.scope).href === event.request.url)) {
    event.respondWith(caches.open(VERSION).then(cache => cache.match(event.request)).then(result => result || fetch(event.request)));
  }
});
