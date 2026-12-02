/**
 * Service Worker - Portal Pengaduan SMKN 6 Jember
 * Versi Cache: v1.0.0
 * Kebijakan Keamanan: Network-Only untuk data pribadi, sesi, & endpoint API sensitif.
 */

const CACHE_NAME = 'smkn6-pengaduan-static-v3';
const OFFLINE_URL = '/offline.html';

// Daftar aset statis publik yang aman di-cache
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/offline.html',
  '/manifest.webmanifest',
  '/logo.png',
  '/favicon.png',
  '/assets/icons/icon-192.png',
  '/assets/icons/icon-512.png',
  '/assets/icons/apple-touch-icon.png'
];

// Identifikasi permintaan modul Vite dev server yang tidak boleh di-cache
function isViteDevRequest(url) {
  const path = url.pathname;
  return (
    path.startsWith('/src/') ||
    path.startsWith('/node_modules/') ||
    path.startsWith('/@') ||
    url.searchParams.has('v') ||
    url.searchParams.has('t')
  );
}

// Identifikasi URL sensitif yang TIDAK BOLEH disimpan dalam cache
function isSensitiveRequest(url) {
  const path = url.pathname.toLowerCase();
  return (
    path.includes('/api/') ||
    path.includes('/admin') ||
    path.includes('/petugas') ||
    path.includes('/auth') ||
    path.includes('/login') ||
    path.includes('/logout') ||
    path.includes('/session') ||
    path.includes('/pengaduan/submit') ||
    path.includes('/laporan/detail') ||
    path.includes('/upload')
  );
}

// 1. Install Event: Cache aset statis & offline fallback
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn('[Service Worker] Gagal menyimpan beberapa aset statis ke cache:', err);
      });
    }).then(() => self.skipWaiting())
  );
});

// 2. Activate Event: Bersihkan cache versi lama secara aman
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((name) => {
          if (name !== CACHE_NAME) {
            console.log('[Service Worker] Menghapus cache versi lama:', name);
            return caches.delete(name);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// 3. Fetch Event: Strategi Caching Sesuai Jenis Permintaan
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Hanya proses method GET
  if (request.method !== 'GET') {
    return;
  }

  // Jangan intersep atau cache modul Vite dev server agar versi React tidak tercampur
  if (isViteDevRequest(url)) {
    return;
  }

  // ATURAN KEAMANAN: Endpoint sensitif / API harus NETWORK ONLY
  if (isSensitiveRequest(url)) {
    event.respondWith(
      fetch(request).catch(() => {
        // Jangan berikan data cache, berikan status kegagalan jaringan yang jelas
        return new Response(
          JSON.stringify({
            status: 'error',
            message: 'Koneksi internet terputus. Tindakan ini memerlukan koneksi aktif demi keamanan data.',
            offline: true
          }),
          {
            status: 503,
            headers: { 'Content-Type': 'application/json' }
          }
        );
      })
    );
    return;
  }

  // Permintaan Navigasi HTML (Halaman Web)
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Jika respons valid, kita simpan salinan untuk shell
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cachedResponse = await caches.match(request);
          if (cachedResponse) {
            return cachedResponse;
          }
          const offlinePage = await caches.match(OFFLINE_URL);
          return offlinePage || new Response('Offline', { status: 503 });
        })
    );
    return;
  }

  // Permintaan Aset Statis (CSS, JS, Fonts, Images)
  if (
    request.destination === 'style' ||
    request.destination === 'script' ||
    request.destination === 'image' ||
    request.destination === 'font'
  ) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (cachedResponse) {
          // Perbarui di latar belakang (Stale-While-Revalidate)
          fetch(request)
            .then((networkResponse) => {
              if (networkResponse && networkResponse.status === 200) {
                caches.open(CACHE_NAME).then((cache) => cache.put(request, networkResponse));
              }
            })
            .catch(() => {});
          return cachedResponse;
        }

        return fetch(request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return networkResponse;
        });
      })
    );
    return;
  }

  // Default: Network First
  event.respondWith(
    fetch(request).catch(() => caches.match(request))
  );
});

// 4. Web Push Notification Handling
self.addEventListener('push', (event) => {
  let title = 'Pengaduan SMKN 6 Jember';
  let body = 'Ada pembaruan status pengaduan pada sistem portal sekolah.';
  let icon = '/assets/icons/icon-192.png';
  let badge = '/assets/icons/icon-192.png';
  let data = { url: '/' };

  if (event.data) {
    try {
      const payload = event.data.json();
      // KEAMANAN: Pastikan tidak membocorkan identitas pelapor atau rincian rahasia di layar kunci
      title = payload.title || title;
      body = payload.body || body;
      if (payload.url) data.url = payload.url;
    } catch (e) {
      body = event.data.text() || body;
    }
  }

  const options = {
    body: body,
    icon: icon,
    badge: badge,
    vibrate: [100, 50, 100],
    data: data,
    tag: 'smkn6-pengaduan-notification',
    renotify: true,
    actions: [
      { action: 'open_url', title: 'Buka Portal' }
    ]
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

// 5. Notification Click Event
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) ? event.notification.data.url : '/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (let client of windowClients) {
        if (client.url.includes(self.registration.scope) && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
