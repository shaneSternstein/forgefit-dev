// Minimal service worker: lets Android browsers treat ForgeFit as an installable app (so the home-screen icon and name come from the manifest).
// It does not cache anything, so updates always arrive as soon as the page is reloaded.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
