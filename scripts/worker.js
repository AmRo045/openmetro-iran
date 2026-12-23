// Generated at build time. Never intercept external tiles or another Pages app.
const prefix = "openmetro:" + self.registration.scope + ":";
const cacheId = prefix + "__VERSION__";
const urls = new Set(__FILES__.map((file) => new URL(file, self.registration.scope).href));
self.addEventListener("install", (event) =>
  event.waitUntil(
    caches
      .open(cacheId)
      .then((c) => c.addAll([...urls].map((url) => new Request(url, { cache: "reload" })))),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const id of await caches.keys())
        if (id.startsWith(prefix) && id !== cacheId) await caches.delete(id);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  url.hash = "";
  if (event.request.mode === "navigate" && url.href === self.registration.scope)
    url.pathname += "index.html";
  if (event.request.method === "GET" && urls.has(url.href))
    event.respondWith(
      caches.open(cacheId).then(async (c) => (await c.match(url.href)) ?? fetch(event.request)),
    );
});
