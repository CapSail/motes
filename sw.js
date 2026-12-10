const V = 'motes-v2.2.0-hill-27';
const FILES = ['./', 'index.html', 'ui.js', 'sim.js', 'guide.js', 'founders.js', 'journal.js', 'eco.js', 'presets.js', 'hill-memory.js', 'side.js', 'spoil.js', 'dialog.js', 'workshop.js', 'features.js', 'director.js', 'director-scenes.js', 'director-lines.js', 'director-draw.js', 'bodies.js', 'faces.js', 'names.js', 'hooks.js', 'customs.js', 'houses.js', 'houses-ui.js', 'city.js', 'water.js', 'hill.js', 'hill-art.js', 'hill-life.js', 'hill-shape.js', 'hill-paths.js', 'hill-motion.js', 'hill-growth.js', 'hill-draw.js', 'nests.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('motes-v') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// network first (always revalidated, so a new version is never mixed with old files); the cache is the fallback when offline or the network is slow
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const fromNet = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r && r.ok) { const copy = r.clone(); caches.open(V).then(c => c.put(e.request, copy)); } return r; });
  const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), 4500));
  e.respondWith(Promise.race([fromNet, timeout]).catch(() => caches.match(e.request).then(m => m || fromNet)));
});
