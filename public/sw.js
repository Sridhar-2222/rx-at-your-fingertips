// Rx Fingertip service worker: makes the app installable and shows a bilingual offline page.
// Deliberately small and safe:
//  - Pages (HTML) are always fetched from the network, so users never get a stale app; only if the network
//    fails do they see the offline page.
//  - Built files under /assets/ have content hashes in their names, so they are cached once and reused.
//  - Nothing else is touched: no Supabase/API calls, no private data, no other sites are ever cached.
const VERSION = "rxf-v2";
const SHELL = `${VERSION}-shell`;
const ASSETS = `${VERSION}-assets`;
const OFFLINE = "/offline"; // Cloudflare serves public/offline.html at /offline (/offline.html redirects there)
const PRECACHE = [OFFLINE, "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Share target: the phone's Share menu sends files here (POST /share-target). They are kept only in this browser
// (IndexedDB, one hour) and the person is sent to /share-receive to choose where they go. Nothing is uploaded here.
const SHARE_DB = "rxf-share";
const SHARE_STORE = "files";
const SHARE_MAX_FILES = 10;
const SHARE_MAX_BYTES = 20 * 1024 * 1024;

function shareOpen() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(SHARE_DB, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(SHARE_STORE)) req.result.createObjectStore(SHARE_STORE, { keyPath: "id", autoIncrement: true });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function receiveShare(request) {
  try {
    const form = await request.formData();
    const files = form.getAll("files").filter((f) => typeof f === "object" && f && "size" in f && "name" in f);
    const usable = files.filter((f) => f.size > 0 && f.size <= SHARE_MAX_BYTES).slice(0, SHARE_MAX_FILES);
    if (!usable.length) return Response.redirect("/share-receive?status=none", 303);
    const db = await shareOpen();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(SHARE_STORE, "readwrite");
      const store = tx.objectStore(SHARE_STORE);
      const at = Date.now();
      for (const f of usable) store.add({ at, name: f.name, type: f.type, lastModified: f.lastModified || at, blob: f });
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    db.close();
    return Response.redirect("/share-receive?status=ok", 303);
  } catch (e) {
    return Response.redirect("/share-receive?status=failed", 303);
  }
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const shareUrl = new URL(req.url);
  if (req.method === "POST" && shareUrl.origin === self.location.origin && shareUrl.pathname === "/share-target") {
    event.respondWith(receiveShare(req));
    return;
  }
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase, fonts, etc. go straight to the network

  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match(OFFLINE)));
    return;
  }

  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(
      caches.open(ASSETS).then((cache) =>
        cache.match(req).then(
          (hit) =>
            hit ||
            fetch(req).then((res) => {
              if (res.ok) cache.put(req, res.clone());
              return res;
            }),
        ),
      ),
    );
  }
});
