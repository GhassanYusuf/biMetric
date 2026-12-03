/*
| biMetric's service worker (mobile-app branch, 2026-12-03: the system as an installable app).
|
| Deliberately small. The system is LIVE (CLAUDE.md rule 18): nothing it shows may come from a cache, so
|   - /api/* and every other request are never touched (straight to the network);
|   - a page under /app/ is fetched from the network; only when that fails is the offline page shown;
|   - built assets (/build/assets/*, hashed and immutable) and the icons are cached, so the app opens fast.
| A new deploy has new asset names, and useDeployedVersion reloads onto it as before.
*/
const VERSION = 'bimetric-v2';
const SHELL = ['/offline.html', '/app-icons/icon-192.png', '/app-icons/icon-512.png'];

self.addEventListener('install', (event) => {
    event.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
            .then(() => self.clients.claim()),
    );
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return;

    if (req.mode === 'navigate' && url.pathname.startsWith('/app')) {
        event.respondWith(fetch(req).catch(() => caches.match('/offline.html')));
        return;
    }

    if (url.pathname.startsWith('/build/assets/') || url.pathname.startsWith('/app-icons/')) {
        event.respondWith(
            caches.open(VERSION).then((cache) => cache.match(req).then((hit) => hit || fetch(req).then((res) => {
                if (res.ok) cache.put(req, res.clone());
                return res;
            }))),
        );
    }
});
