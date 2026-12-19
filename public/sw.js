const CACHE_NAME = "chris-mom-shell-v10";
const MEDIA_CACHE = "chris-mom-media-v1";
const SHELL_URLS = ["/", "/manifest.webmanifest", "/icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_URLS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== CACHE_NAME && k !== MEDIA_CACHE)
            .map((k) => caches.delete(k))
        )
      )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);

  // Cache-first for Convex storage & Cloudinary images (skips range/video requests)
  const isMediaOrigin =
    (url.hostname.endsWith(".convex.cloud") &&
      url.pathname.startsWith("/api/storage/")) ||
    url.hostname === "res.cloudinary.com";

  if (isMediaOrigin && !event.request.headers.has("range")) {
    event.respondWith(
      caches.open(MEDIA_CACHE).then(async (cache) => {
        const cached = await cache.match(event.request);
        if (cached) return cached;
        const response = await fetch(event.request);
        const contentType = response.headers.get("content-type") || "";
        if (
          response.ok &&
          response.status === 200 &&
          contentType.startsWith("image/")
        ) {
          void cache.put(event.request, response.clone());
        }
        return response;
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Network-first for HTML & assets so updates appear immediately
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok) {
          const clone = response.clone();
          void caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(event.request);
        if (cached) return cached;
        if (event.request.mode === "navigate") {
          const shell = await caches.match("/");
          if (shell) return shell;
        }
        return Response.error();
      })
  );
});

self.addEventListener("push", (event) => {
  let data = {
    title: "🎄 Chris Mom / Chris",
    body: "You have a new festive update!",
    url: "/dashboard",
    tag: "chris-mom-alert",
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      data = { ...data, ...parsed };
    } catch {
      data.body = event.data.text();
    }
  }

  event.waitUntil(
    Promise.all([
      self.registration.showNotification(data.title, {
        body: data.body,
        icon: "/icon-192.png",
        badge: "/icon-192.png",
        tag: data.tag,
        silent: false,
        vibrate: [120, 60, 120, 60, 200],
        data: { url: data.url },
      }),
      self.clients
        .matchAll({ type: "window", includeUncontrolled: true })
        .then((clientList) => {
          for (const client of clientList) {
            client.postMessage({ type: "CHRIS_MOM_PUSH", payload: data });
          }
        }),
    ])
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl =
    (event.notification.data && event.notification.data.url) || "/dashboard";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if ("focus" in client) {
            if ("navigate" in client && client.url !== targetUrl) {
              void client.navigate(targetUrl);
            }
            return client.focus();
          }
        }
        return self.clients.openWindow(targetUrl);
      })
  );
});
