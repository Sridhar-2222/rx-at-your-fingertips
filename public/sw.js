// Rx Fingertip service worker: makes the app installable and shows a bilingual offline page.
// Deliberately small and safe:
//  - Pages (HTML) are always fetched from the network, so users never get a stale app; only if the network
//    fails do they see the offline page.
//  - Built files under /assets/ have content hashes in their names, so they are cached once and reused.
//  - Nothing else is touched: no Supabase/API calls, no private data, no other sites are ever cached.
const VERSION = "rxf-v8";
const SHELL = `${VERSION}-shell`;
const ASSETS = `${VERSION}-assets`;
const OFFLINE = "/offline"; // Cloudflare serves public/offline.html at /offline (/offline.html redirects there)
const OFFLINE_ALT = "/offline.html"; // some hosts serve the page here instead (the published site returned 404 for /offline)
const PRECACHE = [OFFLINE, OFFLINE_ALT, "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];

// Each file is cached on its own and a missing one is skipped. A single 404 must never stop the worker from
// installing, because the share-target handler below only works while a worker is active.
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((c) => Promise.allSettled(PRECACHE.map((url) => c.add(url))))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

function offlinePage() {
  return caches.match(OFFLINE).then((hit) => hit || caches.match(OFFLINE_ALT)).then((hit) => hit || new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain" } }));
}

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
const SHARE_MAX_FILES = 100; // batch photos (Photo Desk) accept up to 100; other pages still take at most 10
const SHARE_MAX_TOTAL_BYTES = 600 * 1024 * 1024;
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
    let total = 0;
    const usable = files
      .filter((f) => f.size > 0 && f.size <= SHARE_MAX_BYTES)
      .slice(0, SHARE_MAX_FILES)
      .filter((f) => (total += f.size) <= SHARE_MAX_TOTAL_BYTES);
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

// Save to Vault (Bharose AI Store's share target, POST /vault-save): a shared link, text and/or files are kept in
// this browser only (IndexedDB rxf-vault-save, one hour) and the person chooses a category on /vault/save.
// Nothing is uploaded here; files later stay on the phone, links and notes go to the person's own Vault as text.
const VSAVE_DB = "rxf-vault-save";
// A WhatsApp "Export chat" can carry hundreds of photos and videos: up to 1000 files, 200 MB each, 1 GB in all.
const VSAVE_MAX_FILES = 1000;
const VSAVE_MAX_BYTES = 200 * 1024 * 1024;
const VSAVE_MAX_TOTAL = 1024 * 1024 * 1024;
function vsaveOpen() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(VSAVE_DB, 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains("shares")) req.result.createObjectStore("shares", { keyPath: "id", autoIncrement: true }); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function receiveVaultSave(request) {
  try {
    const form = await request.formData();
    const s = (k) => { const v = form.get(k); return typeof v === "string" ? v.slice(0, 4000) : ""; };
    const all = form.getAll("files").filter((f) => typeof f === "object" && f && "size" in f && f.size > 0);
    const files = [];
    let total = 0;
    for (const f of all) {
      if (files.length >= VSAVE_MAX_FILES || f.size > VSAVE_MAX_BYTES || total + f.size > VSAVE_MAX_TOTAL) continue;
      files.push(f); total += f.size;
    }
    const entry = { at: Date.now(), title: s("title"), text: s("text"), url: s("url"), dropped: all.length - files.length, files: files.map((f) => ({ name: f.name, type: f.type, blob: f })) };
    if (!entry.title && !entry.text && !entry.url && !entry.files.length) return Response.redirect("/vault/save?status=none", 303);
    const db = await vsaveOpen();
    await new Promise((resolve, reject) => {
      const tx = db.transaction("shares", "readwrite");
      tx.objectStore("shares").add(entry);
      tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error);
    });
    db.close();
    return Response.redirect("/vault/save?status=ok", 303);
  } catch (e) {
    return Response.redirect("/vault/save?status=failed", 303);
  }
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const shareUrl = new URL(req.url);
  if (req.method === "POST" && shareUrl.origin === self.location.origin && shareUrl.pathname === "/share-target") {
    event.respondWith(receiveShare(req));
    return;
  }
  if (req.method === "POST" && shareUrl.origin === self.location.origin && shareUrl.pathname === "/vault-save") {
    event.respondWith(receiveVaultSave(req));
    return;
  }
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase, fonts, etc. go straight to the network

  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => offlinePage()));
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

// Medicine reminders (step 7c; owner 21 Nov 2026: medicine name + own words on the lock screen, and the reminder
// stays until the patient answers). The server sends title, text, an in-app path, a tag, button names and a signed
// answer token for one dose. "Taken" records that dose through /api/push-ack; "Later" just closes it (the next
// reminder comes 30 minutes later, at most 3). Tapping the reminder opens the app, which asks aloud.
const str = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");
self.addEventListener("push", (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch { d = {}; }
  const title = str(d.title, 80) || "Rx Fingertip";
  const url = typeof d.url === "string" && d.url.startsWith("/") ? d.url : "/my-day";
  const answer = str(d.answer, 300);
  const a = d.actions && typeof d.actions === "object" ? d.actions : {};
  event.waitUntil(self.registration.showNotification(title, {
    body: str(d.body, 200), icon: "/icons/icon-192.png", badge: "/icons/icon-192.png",
    tag: str(d.tag, 120) || "rxf-medicine", renotify: true, requireInteraction: true, vibrate: [300, 150, 300],
    data: { url, answer },
    actions: answer ? [{ action: "taken", title: str(a.taken, 40) || "✅ Taken" }, { action: "later", title: str(a.later, 40) || "⏰ Later" }] : [],
  }));
});
function openApp(url) {
  return self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    for (const c of list) if ("focus" in c) { c.navigate(url); return c.focus(); }
    return self.clients.openWindow(url);
  });
}
self.addEventListener("notificationclick", (event) => {
  const n = event.notification, data = n.data || {};
  const url = typeof data.url === "string" ? data.url : "/my-day";
  n.close();
  if ((event.action === "taken" || event.action === "later") && data.answer) {
    event.waitUntil(fetch("/api/push-ack", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ answer: data.answer, action: event.action }) })
      .then((r) => { if (!r.ok && event.action === "taken") return openApp(url); })
      .catch(() => (event.action === "taken" ? openApp(url) : undefined)));
    return;
  }
  event.waitUntil(openApp(url));
});
