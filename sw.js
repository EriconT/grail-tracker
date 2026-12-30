// Lets the app open instantly and without a connection.
// App files come from the cache, then are compared with the server in the background after each
// launch. No version number to bump: any changed file replaces the cached copy.
// Cache names start with "grail-" because Watch Collection can share this origin.
const SHELL = 'grail-shell';
const PHOTOS = 'grail-photos';
const MAX_PHOTOS = 60;
const FILES = ['./', 'style.css', 'app.js', 'photos.js', 'firebase-config.js', 'vendor/firebase.js', 'vendor/lucide.js', 'favicon.png'];

async function download() {
    const responses = await Promise.all(FILES.map(file => fetch(file, { cache: 'no-cache' })));
    if (responses.some(r => !r.ok)) throw new Error('Could not download every app file');
    return responses;
}

async function save(responses) {
    const cache = await caches.open(SHELL);
    await Promise.all(responses.map((response, i) => cache.put(FILES[i], response)));
}

async function checkForUpdate() {
    const cache = await caches.open(SHELL);
    const responses = await download();
    const changed = await Promise.all(responses.map(async (response, i) => {
        const old = await cache.match(FILES[i]);
        return !old || await old.text() !== await response.clone().text();
    }));
    if (!changed.includes(true)) return false;
    await save(responses);
    return true;
}

async function photo(request) {
    const cache = await caches.open(PHOTOS);
    const cached = await cache.match(request);
    // An opaque copy cannot be read, so it is no use to a page that wants to cut the watch out.
    if (cached && !(request.mode === 'cors' && cached.type === 'opaque')) return cached;
    const response = await fetch(request);
    // Photos from other sites are "opaque": success cannot be read here, so app.js removes any that fail to display.
    if (response.ok || response.type === 'opaque') {
        await cache.put(request, response.clone()).catch(() => {});
        const keys = await cache.keys();
        if (keys.length > MAX_PHOTOS) await cache.delete(keys[0]);
    }
    return response;
}

self.addEventListener('install', event => event.waitUntil(download().then(save).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

self.addEventListener('message', event => {
    if (event.data !== 'check-for-update') return;
    event.waitUntil(checkForUpdate().then(updated => {
        if (updated) event.source.postMessage('updated');
    }).catch(() => {})); // offline: try again next launch
});

self.addEventListener('fetch', event => {
    const { request } = event;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);
    if (url.origin === location.origin) {
        event.respondWith(caches.open(SHELL)
            .then(cache => cache.match(request.mode === 'navigate' ? './' : request, { ignoreSearch: true }))
            .then(cached => cached || fetch(request)));
    } else if (request.destination === 'image') {
        event.respondWith(photo(request));
    }
});
