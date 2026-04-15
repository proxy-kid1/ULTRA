/**
 * NetRunner Proxy Service Worker
 * Intercepts ALL fetch requests from pages served under /api/browse/
 * and routes cross-origin requests back through the server-side proxy.
 *
 * This catches requests that JS injection misses:
 *   - dynamic fetch() from third-party scripts
 *   - img/script/link tags created by JS
 *   - CSS url() loaded by the browser natively
 *   - dynamic import() in ES modules
 */

const PROXY_BASE = '/api/browse';
const SW_ORIGIN = self.location.origin;

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  let url;
  try {
    url = new URL(req.url);
  } catch {
    return; // malformed URL — pass through
  }

  // ── Same-origin requests ─────────────────────────────────────────────────
  // These are already going through the proxy (e.g. /api/browse/...) or are
  // for our own app assets. Pass them through unchanged.
  if (url.origin === SW_ORIGIN) {
    return;
  }

  // ── Cross-origin requests ────────────────────────────────────────────────
  // The page is at /api/browse/https/site.com/path, but JS code constructed
  // an absolute URL like https://site.com/api/data or https://cdn.other.com/lib.js.
  // Rewrite these to go through our server-side proxy.

  const proxyUrl =
    SW_ORIGIN +
    PROXY_BASE +
    '/' +
    url.protocol.replace(':', '') +
    '/' +
    url.host +
    url.pathname +
    url.search;

  const init = {
    method: req.method,
    headers: req.headers,
    credentials: 'omit',
    redirect: 'follow',
    mode: 'cors',
  };

  // Body only for methods that have one
  if (!['GET', 'HEAD'].includes(req.method)) {
    init.body = req.body;
    init.duplex = 'half'; // required when body is a ReadableStream
  }

  event.respondWith(
    fetch(proxyUrl, init).catch(() =>
      // If the proxy fetch itself fails, return a minimal error response
      new Response('Proxy error: could not reach ' + url.hostname, {
        status: 502,
        headers: { 'Content-Type': 'text/plain' },
      })
    )
  );
});
