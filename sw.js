/* SokerDeck service worker — offline play without stale code.
   Rules: pages and code are network-first (a new deploy is picked up on the next
   load), images are stale-while-revalidate, cache is the offline fallback.
   The cache name is a fixed bucket, not a build number, so deploys need no edit. */
const CACHE = 'sokerideck-v4';
const SHELL = './game.html';

/* No index.html here: hosts commonly redirect it to '/', and a redirected
   response cannot be stored by the Cache API. The landing page is cached as
   '/' and the game shell as './game.html', each under its own key. */
const ASSETS = [
  './',
  './game.html',
  './landing.css',
  './styles.css',
  './game.js',
  './manifest.webmanifest',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './assets/hero.jpg',
  './assets/player.jpg',
  './assets/cards/basalBolus.jpg',
  './assets/cards/basalTemp.jpg',
  './assets/cards/cinnamon.jpg',
  './assets/cards/correction.jpg',
  './assets/cards/dessertRefusal.jpg',
  './assets/cards/doubleCheck.jpg',
  './assets/cards/eveningWalk.jpg',
  './assets/cards/fastingFocus.jpg',
  './assets/cards/glucoseTabs.jpg',
  './assets/cards/hypoGuard.jpg',
  './assets/cards/juiceShield.jpg',
  './assets/cards/ketoneFlush.jpg',
  './assets/cards/monitor.jpg',
  './assets/cards/preBolus.jpg',
  './assets/cards/pumpBurst.jpg',
  './assets/cards/rapidBolus.jpg',
  './assets/cards/sleepIn.jpg',
  './assets/cards/slowRelease.jpg',
  './assets/cards/stackedBolus.jpg',
  './assets/cards/stressRelief.jpg',
  './assets/cards/sugarFree.jpg',
  './assets/cards/wait15.jpg',
  './assets/cards/walkItOff.jpg',
  './assets/cards/waterFlush.jpg',
  './assets/enemies/cake.jpg',
  './assets/enemies/donut.jpg',
  './assets/enemies/jog.jpg',
  './assets/enemies/latte.jpg',
  './assets/enemies/meeting.jpg',
  './assets/enemies/pizza.jpg'
];

const CODE = /\.(?:js|css|webmanifest)$/i;
const NETWORK_TIMEOUT = 3000;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    /* One missing file must not cancel the whole offline install. */
    await Promise.all(ASSETS.map((url) => cache.add(url).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

/* Fresh copy from the network, stored in the cache for offline use. */
function revalidate(cache, request, cacheKey) {
  return fetch(request, { cache: 'no-cache' }).then((response) => {
    if (response && response.ok && !response.redirected) {
      cache.put(cacheKey, response.clone()).catch(() => {});
    }
    return response;
  });
}

function timeout(ms) {
  return new Promise((resolve, reject) => {
    setTimeout(() => reject(new Error('sw-timeout')), ms);
  });
}

/* Pages and code: the network wins, the cache keeps the game playable offline.
   A slow connection falls back to the cached copy after a moment. */
async function networkFirst(event, request, cacheKey, fallbackKey) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(cacheKey, { ignoreSearch: true });
  const fresh = revalidate(cache, request, cacheKey);
  event.waitUntil(fresh.catch(() => {}));

  if (!cached) {
    try {
      return await fresh;
    } catch (e) {
      const fallback = fallbackKey ? await cache.match(fallbackKey, { ignoreSearch: true }) : null;
      return fallback || new Response('Offline', { status: 503, headers: { 'content-type': 'text/plain' } });
    }
  }

  try {
    return await Promise.race([fresh, timeout(NETWORK_TIMEOUT)]);
  } catch (e) {
    return cached;
  }
}

/* Images: instant from cache, refreshed in the background for the next visit. */
async function staleWhileRevalidate(event, request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request, { ignoreSearch: true });
  const fresh = revalidate(cache, request, request);
  event.waitUntil(fresh.catch(() => {}));

  if (cached) return cached;
  try {
    return await fresh;
  } catch (e) {
    return new Response('', { status: 504 });
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    /* Each page keeps its own cached copy: the landing page at '/' and the
       game at '/game.html', so an offline reload never swaps one for the other. */
    event.respondWith(networkFirst(event, request, request, SHELL));
    return;
  }

  if (CODE.test(url.pathname)) {
    event.respondWith(networkFirst(event, request, request));
    return;
  }

  event.respondWith(staleWhileRevalidate(event, request));
});
