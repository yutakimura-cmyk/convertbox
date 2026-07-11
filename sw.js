/* ============================================================
   sw.js — Service Worker (オフラインキャッシュ対応)
   ============================================================ */

'use strict';

const CACHE_NAME    = 'convertbox-v1.0.0';
const CACHE_ASSETS  = [
  './',
  './index.html',
  './css/style.css',
  './js/utils.js',
  './js/qr.js',
  './js/pdf.js',
  './js/img-convert.js',
  './js/text-convert.js',
  './js/main.js',
  './manifest.json',
];

/* --- インストール: ローカルアセットをキャッシュ --- */
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(CACHE_ASSETS);
    }).then(() => self.skipWaiting())
  );
});

/* --- アクティベート: 古いキャッシュを削除 --- */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

/* --- フェッチ: キャッシュファースト戦略 (CDNはネットワーク優先) --- */
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // CDN リクエストはネットワーク優先
  if (url.hostname !== self.location.hostname) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          // CDNリソースもキャッシュに保存
          if (res.ok && res.type === 'basic') {
            const cloned = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, cloned));
          }
          return res;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // ローカルアセット: キャッシュファースト
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;

      return fetch(request).then((res) => {
        if (!res || !res.ok) return res;
        const cloned = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, cloned));
        return res;
      }).catch(() => {
        // オフライン時はindex.htmlにフォールバック
        if (request.destination === 'document') {
          return caches.match('/index.html');
        }
      });
    })
  );
});

/* --- メッセージ受信 (キャッシュクリア等) --- */
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  if (event.data && event.data.type === 'CLEAR_CACHE') {
    caches.delete(CACHE_NAME).then(() => {
      event.ports[0].postMessage({ success: true });
    });
  }
});
