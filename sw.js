// Service Worker for the Meteo PWA
const CACHE_NAME = "meteo-v1.4.1-pre-467911780f167e3b";

const PRECACHE_ASSETS = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/style.css",
  "vendor/design/looks/bright/index.css",
  "vendor/design/css/style.css",
  "vendor/design/css/base.css",
  "vendor/design/css/reset.css",
  "vendor/design/css/page.css",
  "vendor/design/css/deprecated.css",
  "vendor/design/css/components/icon.css",
  "vendor/design/css/components/button.css",
  "vendor/design/css/components/icon-button.css",
  "vendor/design/css/components/fab.css",
  "vendor/design/css/components/link-button.css",
  "vendor/design/css/components/chip.css",
  "vendor/design/css/components/badge.css",
  "vendor/design/css/components/segmented.css",
  "vendor/design/css/components/field.css",
  "vendor/design/css/components/checkbox.css",
  "vendor/design/css/components/switch.css",
  "vendor/design/css/components/radio.css",
  "vendor/design/css/components/field-group.css",
  "vendor/design/css/components/form.css",
  "vendor/design/css/components/error-summary.css",
  "vendor/design/css/components/banner.css",
  "vendor/design/css/components/empty-state.css",
  "vendor/design/css/components/loading.css",
  "vendor/design/css/components/progress.css",
  "vendor/design/css/components/spinner.css",
  "vendor/design/css/components/row.css",
  "vendor/design/css/components/list.css",
  "vendor/design/css/components/selection.css",
  "vendor/design/css/components/inbox.css",
  "vendor/design/css/components/view-header.css",
  "vendor/design/css/components/toolbar.css",
  "vendor/design/css/components/table.css",
  "vendor/design/css/components/pager.css",
  "vendor/design/css/components/entry-list.css",
  "vendor/design/css/components/detail-panel.css",
  "vendor/design/css/components/card.css",
  "vendor/design/css/components/icon-tile.css",
  "vendor/design/css/components/collapsible.css",
  "vendor/design/css/components/release-notes.css",
  "vendor/design/css/components/help-page.css",
  "vendor/design/css/components/tabs.css",
  "vendor/design/css/components/avatar.css",
  "vendor/design/css/components/dialog.css",
  "vendor/design/css/components/inline-confirm.css",
  "vendor/design/css/components/menu.css",
  "vendor/design/css/components/popover.css",
  "vendor/design/css/components/tooltip.css",
  "vendor/design/css/components/account-menu.css",
  "vendor/design/css/components/toast.css",
  "vendor/design/css/shell.css",
  "vendor/design/looks/bright/primitives.css",
  "vendor/design/looks/bright/fonts.css",
  "vendor/design/looks/bright/look.css",
  "css/tokens.css",
  "vendor/design/looks/bright/fonts/lexend/lexend-latin-ext-wght-normal.woff2",
  "vendor/design/looks/bright/fonts/lexend/lexend-latin-wght-normal.woff2",
  "vendor/design/js/theme-boot.js",
  "vendor/design/looks/bright/icons.svg",
  "js/about-changelog.js",
  "js/about-help.js",
  "js/app.js",
  "js/boot-params.js",
  "js/config-view.js",
  "js/dom.js",
  "js/forecast-view.js",
  "js/forecast.js",
  "js/geolocation.js",
  "js/guide-sample.js",
  "js/guide.js",
  "js/icons.js",
  "js/language.js",
  "js/params.js",
  "js/preferences.js",
  "js/pwa.js",
  "js/screens.js",
  "js/theme-color.js",
  "js/theme-migrate.js",
  "js/theme-setup.js",
  "js/tooltips.js",
  "js/units.js",
  "js/weather-api.js",
  "assets/icons.svg",
  "vendor/design/js/i18n.js",
  "vendor/design/js/help-page.js",
  "vendor/design/js/collapsible.js",
  "vendor/design/js/icon.js",
  "vendor/design/js/release-notes.js",
  "vendor/design/js/field.js",
  "vendor/design/js/live-region.js",
  "vendor/design/js/toast.js",
  "vendor/design/js/file-download.js",
  "vendor/design/js/sw-update.js",
  "vendor/design/js/install-prompt.js",
  "vendor/design/js/theme-switch.js",
  "vendor/design/js/tooltip.js",
  "vendor/design/js/anchor.js",
  "data/strings.en.json",
  "data/strings.nl.json",
  "CHANGELOG.md",
  "CHANGELOG.nl.md",
  "favicon.ico",
  "assets/favicon.svg",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/icons/icon-maskable-192.png",
  "assets/icons/icon-maskable-512.png",
  "assets/icons/apple-touch-icon.png",
];

/**
 * Install: precache all core application assets.
 *
 * A new version then waits until the page's Update toast asks it to take over.
 *
 * @param {ExtendableEvent} event - Install event whose lifetime covers the precaching.
 * @returns {void}
 */
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(
        PRECACHE_ASSETS.map((asset) => new Request(asset, { cache: "reload" }))
      ))
  );
});

/**
 * Message: activate this waiting version when the page's Update toast asks for it.
 *
 * @param {ExtendableMessageEvent} event - Message from a controlled page.
 * @returns {void}
 */
self.addEventListener("message", (event) => {
  if (event.data?.type === "skip-waiting") {
    self.skipWaiting();
  }
});

/**
 * Activate: purge any obsolete caches and claim existing clients.
 *
 * @param {ExtendableEvent} event - Activate event whose lifetime covers the cleanup.
 * @returns {void}
 */
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter((name) => name.startsWith("meteo-") && name !== CACHE_NAME)
            .map((name) => caches.delete(name))
        );
      })
      .then(() => self.clients.claim())
  );
});

/**
 * Fetch: serve cached assets offline with cache-first and runtime fallback.
 *
 * Non-GET and cross-origin requests are left to the browser. Navigations go to the
 * network first and fall back to the cached page, while other assets are served from
 * the cache first and added to it after a successful same-origin response.
 *
 * @param {FetchEvent} event - Fetch event for the intercepted request.
 * @returns {void}
 */
self.addEventListener("fetch", (event) => {
  const request = event.request;

  // Only handle GET requests
  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);

  // Ignore cross-origin API calls (such as the Open-Meteo forecast and geocoding APIs)
  if (url.origin !== self.location.origin) {
    return;
  }

  // For navigation requests: try network first, fallback to cached index.html
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request, { cache: "no-cache" })
        .catch(async () => {
          const cache = await caches.open(CACHE_NAME);
          return (await cache.match("index.html")) || cache.match("./");
        })
    );
    return;
  }

  // For static assets: cache-first with network fallback and dynamic caching
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cachedResponse = await cache.match(request);
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(request).then((networkResponse) => {
        if (
          !networkResponse ||
          networkResponse.status !== 200 ||
          networkResponse.type !== "basic"
        ) {
          return networkResponse;
        }
        const responseToCache = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(request, responseToCache);
        });
        return networkResponse;
      });
    })
  );
});
