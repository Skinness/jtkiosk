// Service Worker — caches all assets for full offline operation
var CACHE_NAME = 'mif-checkin-v1';
var ASSETS = [
  '/jtkiosk/',
  '/jtkiosk/index.html',
  '/jtkiosk/fest.png',
  '/jtkiosk/luigi.avif',
  '/jtkiosk/manifest.json'
];

// Install — cache all assets
self.addEventListener('install', function(e) {
  e.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      console.log('[sw] Caching assets');
      return cache.addAll(ASSETS);
    })
  );
  self.skipWaiting();
});

// Activate — clean old caches
self.addEventListener('activate', function(e) {
  e.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(
        keys.filter(function(k) { return k !== CACHE_NAME; })
            .map(function(k) { return caches.delete(k); })
      );
    })
  );
  self.clients.claim();
});

// Fetch — serve from cache first, fall back to network
self.addEventListener('fetch', function(e) {
  // Don't cache Google Sheets API calls or other external requests
  if (e.request.url.includes('script.google.com') || e.request.url.includes('eventbrite')) {
    return;
  }

  e.respondWith(
    caches.match(e.request).then(function(cached) {
      return cached || fetch(e.request).then(function(resp) {
        // Cache new successful responses
        if (resp.status === 200) {
          var clone = resp.clone();
          caches.open(CACHE_NAME).then(function(cache) {
            cache.put(e.request, clone);
          });
        }
        return resp;
      });
    }).catch(function() {
      // Offline and not cached — return the main page
      return caches.match('/jtkiosk/index.html');
    })
  );
});
