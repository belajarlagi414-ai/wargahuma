/* Service worker WargaHuma: aset statis cache-dulu + segarkan di latar; navigasi jaringan-dulu
   dengan cadangan offline; API Google Apps Script TIDAK PERNAH di-cache. Naikkan VERSI tiap rilis. */
const VERSI = 'wargahuma-1.1.0';
const ASET = ['./', './index.html', './manifest.json', './css/style.css?v=1.1.0', './js/config.js?v=1.1.0', './js/ikon.js?v=1.1.0', './js/inti.js?v=1.1.0', './js/ui.js?v=1.1.0',
  './js/grafik.js?v=1.1.0', './js/alat.js?v=1.1.0', './js/hal-dashboard.js?v=1.1.0', './js/hal-warga.js?v=1.1.0', './js/hal-iuran.js?v=1.1.0', './js/hal-kas.js?v=1.1.0',
  './js/hal-kegiatan.js?v=1.1.0', './js/hal-blast.js?v=1.1.0', './js/hal-laporan.js?v=1.1.0', './js/ai-setup.js?v=1.1.0', './js/hal-pengaturan.js?v=1.1.0', './js/hal-portal.js?v=1.1.0', './js/app.js?v=1.1.0',
  './ikon/ikon-192.png', './ikon/ikon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSI).then((c) => c.addAll(ASET)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== VERSI).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || /script\.google(usercontent)?\.com$/.test(url.hostname)) return;     // API: selalu jaringan
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => { const c = r.clone(); caches.open(VERSI).then((x) => x.put('./index.html', c)); return r; }).catch(() => caches.match('./index.html')));
    return;
  }
  if (url.origin === location.origin || /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.open(VERSI).then((c) => c.match(req).then((hit) => {
      const baru = fetch(req).then((r) => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || baru;
    })));
  }
});
