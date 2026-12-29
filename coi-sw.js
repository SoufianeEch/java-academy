/* ==========================================================================
   Learn Academy — Cross-Origin Isolation Service Worker (GitHub Pages)
   Injects COOP/COEP headers on base-de-donnees.html so SharedArrayBuffer
   (required by MySQL 9.7 WebAssembly) works on static hosts like GitHub Pages.
   ========================================================================== */
self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.cache === 'only-if-cached' && req.mode !== 'same-origin') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isBddPage = req.mode === 'navigate' && /\/base-de-donnees\.html$/i.test(url.pathname);
  const isScript = req.destination === 'script' || req.destination === 'worker' || /\.(js|mjs)$/i.test(url.pathname);
  if (!isBddPage && !isScript) return;

  event.respondWith(
    fetch(req).then(function (res) {
      if (!res || res.status === 0) return res;
      const headers = new Headers(res.headers);
      if (isBddPage) {
        headers.set('Cross-Origin-Opener-Policy', 'same-origin');
      }
      headers.set('Cross-Origin-Embedder-Policy', 'credentialless');
      return new Response(res.body, {
        status: res.status,
        statusText: res.statusText,
        headers: headers
      });
    })
  );
});
