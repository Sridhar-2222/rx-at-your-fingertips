// sanatana-drive: Google Drive for the Sanatana AI knowledge library (owner, 4 Dec 2026). Server side only.
// Drive holds scripture documents and archives; Supabase holds the searchable text and references.
// Rules kept here:
//  - Permissions: see SCOPE below. Writing is limited to the app's own files; reading is limited by code to the library folder.
//  - The refresh token is stored encrypted (AES-256-GCM, key in the function's secrets). It never leaves the server,
//    is never logged and is never sent to a browser. Access tokens are short-lived, renewed automatically, kept in memory.
//  - Only the platform owner may connect or disconnect. Only the service role may read or write files.
// Pure logic with everything outside (env, storage, network, clock) passed in, so it is tested without Google.

// Two permissions (owner approval 4 Dec 2026, "Approved: read-only Drive"):
//  - drive.file: this app may create and change ONLY its own files (the archive folder it makes).
//  - drive.readonly: read-only on the Drive, needed to read the owner's hand-made library folder and its sub-folders.
//    The code below walks ONLY the library folder (LIBRARY_FOLDER_ID) and refuses any file outside it.
//    Nothing in the owner's folders can be changed, moved or deleted with this permission.
export const SCOPE_FILE = "https://www.googleapis.com/auth/drive.file";
export const SCOPE_READ = "https://www.googleapis.com/auth/drive.readonly";
export const SCOPE = `${SCOPE_FILE} ${SCOPE_READ}`;
/** The owner's "Sanatana AI Knowledge Library" folder (sridharrenukunta91@gmail.com). A folder id is not a secret. */
export const LIBRARY_FOLDER_ID = "1bGBS-uXUTcB9xYkkJZWAwo-wDVmFoDch";
export const MAX_DEPTH = 8;
export const MAX_ITEMS = 2000;
export const FOLDER_NAME = "Sanatana AI Library";
export const STATE_TTL_MS = 10 * 60_000;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

export type Env = { clientId: string; clientSecret: string; tokenKey: string; supabaseUrl: string; libraryFolderId?: string };
export type Row = {
  token_cipher: string;
  scope: string;
  folder_id: string | null;
  connected_by: string;
  connected_at: string;
  needs_reconnect: boolean;
};
export type Store = { load(): Promise<Row | null>; save(row: Row): Promise<void>; clear(): Promise<void> };
export type Deps = {
  env: Env;
  store: Store;
  /** The signed-in platform owner's user id, or null for anyone else. */
  ownerId(authorization: string | null): Promise<string | null>;
  isService(authorization: string | null): boolean;
  fetch: typeof fetch;
  now(): number;
  log(event: string, data?: Record<string, unknown>): void;
};

/** The one address Google may send the owner back to. It must be typed into Google Cloud exactly like this. */
export const redirectUri = (supabaseUrl: string) => `${supabaseUrl.replace(/\/+$/, "")}/functions/v1/sanatana-drive/callback`;

// ---- small encoders ----
const enc = new TextEncoder();
const dec = new TextDecoder();
const b64u = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

function rawKey(tokenKey: string): Uint8Array {
  let k: Uint8Array;
  try {
    k = Uint8Array.from(atob(tokenKey.trim()), (c) => c.charCodeAt(0));
  } catch {
    throw new Error("token_key_not_base64");
  }
  if (k.length !== 32) throw new Error("token_key_must_be_32_bytes");
  return k;
}
const aesKey = (tokenKey: string) => crypto.subtle.importKey("raw", rawKey(tokenKey) as BufferSource, "AES-GCM", false, ["encrypt", "decrypt"]);
/** A separate key for signing, derived from the secret, so one key is never used for two jobs. */
async function macKey(tokenKey: string) {
  const d = await crypto.subtle.digest("SHA-256", new Uint8Array([...rawKey(tokenKey), ...enc.encode("|sanatana-drive-state")]));
  return crypto.subtle.importKey("raw", d, { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

// ---- token at rest ----
export async function seal(plain: string, tokenKey: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(tokenKey), enc.encode(plain)));
  return `v1.${b64u(iv)}.${b64u(ct)}`;
}
export async function open(cipher: string, tokenKey: string): Promise<string> {
  const [v, iv, ct] = cipher.split(".");
  if (v !== "v1" || !iv || !ct) throw new Error("bad_cipher");
  return dec.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64u(iv) as BufferSource }, await aesKey(tokenKey), unb64u(ct) as BufferSource));
}

// ---- state: proves the callback belongs to a connect the owner started in the last 10 minutes ----
export async function signState(userId: string, tokenKey: string, now: number): Promise<string> {
  const body = b64u(enc.encode(JSON.stringify({ u: userId, e: now + STATE_TTL_MS, n: b64u(crypto.getRandomValues(new Uint8Array(12))) })));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await macKey(tokenKey), enc.encode(body)));
  return `${body}.${b64u(sig)}`;
}
export async function readState(state: string | null, tokenKey: string, now: number): Promise<string | null> {
  try {
    const [body, sig] = (state ?? "").split(".");
    if (!body || !sig) return null;
    if (!(await crypto.subtle.verify("HMAC", await macKey(tokenKey), unb64u(sig) as BufferSource, enc.encode(body)))) return null;
    const p = JSON.parse(dec.decode(unb64u(body))) as { u?: unknown; e?: unknown };
    if (typeof p.u !== "string" || typeof p.e !== "number" || p.e < now) return null;
    return p.u;
  } catch {
    return null;
  }
}

export function authUrl(env: Env, state: string): string {
  const q = new URLSearchParams({
    client_id: env.clientId,
    redirect_uri: redirectUri(env.supabaseUrl),
    response_type: "code",
    scope: SCOPE,
    access_type: "offline", // gives the refresh token that makes renewal automatic
    prompt: "consent", // makes Google return a refresh token on every connect, not only the first
    include_granted_scopes: "false",
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}

// ---- Google token calls ----
type TokenReply = { access_token?: string; refresh_token?: string; expires_in?: number; scope?: string; error?: string };
async function tokenCall(d: Deps, form: Record<string, string>): Promise<TokenReply & { http: number }> {
  const res = await d.fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: d.env.clientId, client_secret: d.env.clientSecret, ...form }),
  });
  let j: TokenReply = {};
  try {
    j = (await res.json()) as TokenReply;
  } catch {
    /* not JSON: treated as a failure below */
  }
  return { ...j, http: res.status };
}

let cached: { token: string; until: number; cipher: string } | null = null;
export const forgetAccessToken = () => {
  cached = null;
};

export class DriveError extends Error {
  constructor(public code: "not_connected" | "needs_reconnect" | "google_unavailable" | "drive_failed", public http = 502) {
    super(code);
  }
}

/** A working access token: from memory while fresh, otherwise renewed with the stored refresh token. */
export async function accessToken(d: Deps): Promise<{ token: string; row: Row }> {
  const row = await d.store.load();
  if (!row) throw new DriveError("not_connected", 409);
  if (row.needs_reconnect) throw new DriveError("needs_reconnect", 409);
  if (cached && cached.cipher === row.token_cipher && cached.until > d.now()) return { token: cached.token, row };
  const r = await tokenCall(d, { grant_type: "refresh_token", refresh_token: await open(row.token_cipher, d.env.tokenKey) });
  if (r.access_token && r.expires_in) {
    cached = { token: r.access_token, until: d.now() + (r.expires_in - 60) * 1000, cipher: row.token_cipher };
    return { token: r.access_token, row };
  }
  if (r.error === "invalid_grant") {
    // Google withdrew the grant (owner removed access, password change, or the app was left in "Testing").
    await d.store.save({ ...row, needs_reconnect: true });
    d.log("drive_needs_reconnect");
    throw new DriveError("needs_reconnect", 409);
  }
  d.log("drive_refresh_failed", { http: r.http, error: r.error ?? null });
  throw new DriveError("google_unavailable");
}

// ---- Drive calls (service role only) ----
async function drive(d: Deps, token: string, url: string, init: RequestInit = {}): Promise<Record<string, unknown>> {
  const res = await d.fetch(url, { ...init, headers: { ...(init.headers ?? {}), authorization: `Bearer ${token}` } });
  if (!res.ok) {
    d.log("drive_call_failed", { http: res.status });
    throw new DriveError("drive_failed");
  }
  return (await res.json()) as Record<string, unknown>;
}
const safeName = (n: string) => n.length >= 1 && n.length <= 150 && ![...n].some((c) => c === "/" || c === "\\" || c.charCodeAt(0) < 32);
const SAFE_ID = /^[A-Za-z0-9_-]{10,120}$/;

export async function ensureFolder(d: Deps): Promise<string> {
  const { token, row } = await accessToken(d);
  if (row.folder_id) return row.folder_id;
  // After a reconnect, find the folder this app made before (drive.file shows only this app's own files) before making one.
  const find = new URLSearchParams({
    q: `name = '${FOLDER_NAME}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
    fields: "files(id)",
    pageSize: "1",
  });
  const found = await drive(d, token, `https://www.googleapis.com/drive/v3/files?${find}`);
  const old = String((found.files as { id?: unknown }[] | undefined)?.[0]?.id ?? "");
  if (SAFE_ID.test(old)) {
    await d.store.save({ ...row, folder_id: old });
    return old;
  }
  const f = await drive(d, token, "https://www.googleapis.com/drive/v3/files?fields=id", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: FOLDER_NAME, mimeType: "application/vnd.google-apps.folder" }),
  });
  const id = String(f.id ?? "");
  if (!SAFE_ID.test(id)) throw new DriveError("drive_failed");
  await d.store.save({ ...row, folder_id: id });
  return id;
}

/** Creates a text file in the library folder, or replaces the content of one this app made earlier. */
export async function putText(d: Deps, name: string, content: string, mime: string, fileId?: string): Promise<{ id: string; name: string }> {
  if (!safeName(name)) throw new DriveError("drive_failed", 400);
  if (!/^text\/(plain|markdown|csv)$|^application\/json$/.test(mime)) throw new DriveError("drive_failed", 400);
  if (enc.encode(content).length > MAX_FILE_BYTES) throw new DriveError("drive_failed", 413);
  if (fileId !== undefined && !SAFE_ID.test(fileId)) throw new DriveError("drive_failed", 400);
  const folder = await ensureFolder(d);
  const { token } = await accessToken(d);
  const boundary = `sanatana${b64u(crypto.getRandomValues(new Uint8Array(12)))}`;
  const meta = fileId ? { name } : { name, parents: [folder] };
  const body =
    `--${boundary}\r\ncontent-type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n` +
    `--${boundary}\r\ncontent-type: ${mime}; charset=UTF-8\r\n\r\n${content}\r\n--${boundary}--`;
  const url = `https://www.googleapis.com/upload/drive/v3/files${fileId ? `/${fileId}` : ""}?uploadType=multipart&fields=id,name`;
  const f = await drive(d, token, url, { method: fileId ? "PATCH" : "POST", headers: { "content-type": `multipart/related; boundary=${boundary}` }, body });
  return { id: String(f.id), name: String(f.name) };
}

export async function listFiles(d: Deps): Promise<{ id: string; name: string; size: string | null; modifiedTime: string }[]> {
  const folder = await ensureFolder(d);
  const { token } = await accessToken(d);
  const q = new URLSearchParams({ q: `'${folder}' in parents and trashed = false`, fields: "files(id,name,size,modifiedTime)", pageSize: "200", orderBy: "name" });
  const r = await drive(d, token, `https://www.googleapis.com/drive/v3/files?${q}`);
  return ((r.files as Record<string, unknown>[]) ?? []).map((f) => ({ id: String(f.id), name: String(f.name), size: f.size ? String(f.size) : null, modifiedTime: String(f.modifiedTime) }));
}

/** Reads back a text file this app stored. Used to prove a round trip and to re-ingest an archive. */
export async function getText(d: Deps, fileId: string): Promise<string> {
  if (!SAFE_ID.test(fileId)) throw new DriveError("drive_failed", 400);
  const { token } = await accessToken(d);
  const res = await d.fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, { headers: { authorization: `Bearer ${token}` } });
  if (!res.ok) {
    d.log("drive_call_failed", { http: res.status });
    throw new DriveError("drive_failed", res.status === 404 ? 404 : 502);
  }
  const text = await res.text();
  if (enc.encode(text).length > MAX_FILE_BYTES) throw new DriveError("drive_failed", 413);
  return text;
}

// ---- the owner's library folder: read-only, recursive ----
export type LibItem = { id: string; name: string; path: string; mimeType: string; md5: string | null; size: number | null; modifiedTime: string };
const FOLDER = "application/vnd.google-apps.folder";
const GDOC = "application/vnd.google-apps.document";
const TEXTUAL = /^text\/(plain|markdown|csv)$|^application\/json$/;
/** Which files the ingestion can read as text today. PDFs and scans need a text-extraction step and are listed, not read. */
export const readable = (mimeType: string) => mimeType === GDOC || TEXTUAL.test(mimeType);

/** Every file under the library folder, sub-folders included, with its folder path. Folders themselves are not returned. */
export async function walkLibrary(d: Deps): Promise<{ items: LibItem[]; folders: number; truncated: boolean }> {
  const root = d.env.libraryFolderId ?? LIBRARY_FOLDER_ID;
  const { token } = await accessToken(d);
  const items: LibItem[] = [];
  let folders = 0;
  let truncated = false;
  const queue: { id: string; path: string; depth: number }[] = [{ id: root, path: "", depth: 0 }];
  const seen = new Set<string>([root]);
  while (queue.length) {
    const f = queue.shift()!;
    let pageToken = "";
    do {
      const q = new URLSearchParams({
        q: `'${f.id}' in parents and trashed = false`,
        fields: "nextPageToken,files(id,name,mimeType,md5Checksum,size,modifiedTime)",
        pageSize: "200",
        orderBy: "name",
      });
      if (pageToken) q.set("pageToken", pageToken);
      const r = await drive(d, token, `https://www.googleapis.com/drive/v3/files?${q}`);
      for (const x of (r.files as Record<string, unknown>[]) ?? []) {
        const id = String(x.id ?? "");
        if (!SAFE_ID.test(id) || seen.has(id)) continue;
        seen.add(id);
        const path = `${f.path}${String(x.name)}`;
        if (x.mimeType === FOLDER) {
          folders++;
          if (f.depth + 1 < MAX_DEPTH) queue.push({ id, path: `${path}/`, depth: f.depth + 1 });
          else truncated = true;
        } else if (items.length < MAX_ITEMS) {
          items.push({ id, name: String(x.name), path, mimeType: String(x.mimeType), md5: x.md5Checksum ? String(x.md5Checksum) : null, size: x.size ? Number(x.size) : null, modifiedTime: String(x.modifiedTime) });
        } else truncated = true;
      }
      pageToken = typeof r.nextPageToken === "string" ? r.nextPageToken : "";
    } while (pageToken);
  }
  return { items, folders, truncated };
}

/** True only when the file sits somewhere under the library folder. Walks up the parents, never sideways. */
async function insideLibrary(d: Deps, token: string, fileId: string): Promise<{ ok: boolean; name: string; mimeType: string }> {
  const root = d.env.libraryFolderId ?? LIBRARY_FOLDER_ID;
  let id = fileId;
  let name = "";
  let mimeType = "";
  for (let hop = 0; hop <= MAX_DEPTH; hop++) {
    const f = await drive(d, token, `https://www.googleapis.com/drive/v3/files/${id}?fields=id,name,mimeType,parents`);
    if (hop === 0) {
      name = String(f.name ?? "");
      mimeType = String(f.mimeType ?? "");
    }
    const parent = String((f.parents as unknown[] | undefined)?.[0] ?? "");
    if (parent === root) return { ok: true, name, mimeType };
    if (!SAFE_ID.test(parent)) break;
    id = parent;
  }
  return { ok: false, name, mimeType };
}

/** The text of one library document. Google Docs are exported as plain text; other kinds are refused, not guessed. */
export async function readLibraryText(d: Deps, fileId: string): Promise<{ name: string; mimeType: string; text: string }> {
  if (!SAFE_ID.test(fileId)) throw new DriveError("drive_failed", 400);
  const { token } = await accessToken(d);
  const at = await insideLibrary(d, token, fileId);
  if (!at.ok) throw new DriveError("drive_failed", 403);
  if (!readable(at.mimeType)) throw new DriveError("drive_failed", 415);
  const url = at.mimeType === GDOC ? `https://www.googleapis.com/drive/v3/files/${fileId}/export?mimeType=text/plain` : `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;
  const res = await d.fetch(url, { headers: { authorization: `Bearer ${token}` } });
  if (!res.ok) {
    d.log("drive_call_failed", { http: res.status });
    throw new DriveError("drive_failed");
  }
  const text = await res.text();
  if (enc.encode(text).length > MAX_FILE_BYTES) throw new DriveError("drive_failed", 413);
  return { name: at.name, mimeType: at.mimeType, text };
}

// ---- HTTP ----
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
  "access-control-allow-methods": "GET, POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "content-type": "application/json", "cache-control": "no-store" } });
const page = (title: string, line: string, status = 200) =>
  new Response(
    `<!doctype html><html lang="te"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>` +
      `<body style="font-family:system-ui,sans-serif;max-width:28rem;margin:18vh auto;padding:0 1.25rem;text-align:center"><h1 style="font-size:1.4rem">${title}</h1><p>${line}</p></body></html>`,
    { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "referrer-policy": "no-referrer" } },
  );

export async function handle(req: Request, d: Deps): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const url = new URL(req.url);
  const op = url.pathname.replace(/\/+$/, "").split("/").pop() ?? "";
  const auth = req.headers.get("authorization");
  try {
    if (op === "callback" && req.method === "GET") return await callback(url, d);
    if (op === "start" && req.method === "POST") {
      const owner = await d.ownerId(auth);
      if (!owner) return json({ error: "owner_only" }, 403);
      return json({ url: authUrl(d.env, await signState(owner, d.env.tokenKey, d.now())) });
    }
    if (op === "status" && (req.method === "GET" || req.method === "POST")) {
      if (!d.isService(auth) && !(await d.ownerId(auth))) return json({ error: "owner_only" }, 403);
      const row = await d.store.load();
      return json({
        connected: !!row && !row.needs_reconnect,
        needs_reconnect: !!row?.needs_reconnect,
        scope: row?.scope ?? null,
        folder_ready: !!row?.folder_id,
        connected_at: row?.connected_at ?? null,
        redirect_uri: redirectUri(d.env.supabaseUrl),
      });
    }
    if (op === "disconnect" && req.method === "POST") {
      if (!(await d.ownerId(auth))) return json({ error: "owner_only" }, 403);
      const row = await d.store.load();
      if (row) {
        try {
          const t = await open(row.token_cipher, d.env.tokenKey);
          await d.fetch("https://oauth2.googleapis.com/revoke", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ token: t }) });
        } catch {
          /* the stored grant is removed below even if Google cannot be reached */
        }
        await d.store.clear();
      }
      forgetAccessToken();
      d.log("drive_disconnected");
      return json({ connected: false });
    }
    if (op === "tree" && req.method === "POST") {
      // The owner may see what the library holds (names and counts); only the service role may read the documents.
      if (!d.isService(auth) && !(await d.ownerId(auth))) return json({ error: "owner_only" }, 403);
      const t = await walkLibrary(d);
      return json({ files: t.items.length, folders: t.folders, readable: t.items.filter((i) => readable(i.mimeType)).length, truncated: t.truncated, items: t.items });
    }
    if (op === "read" && req.method === "POST") {
      if (!d.isService(auth)) return json({ error: "service_only" }, 403);
      const b = (await req.json().catch(() => null)) as { file_id?: unknown } | null;
      return typeof b?.file_id === "string" ? json(await readLibraryText(d, b.file_id)) : json({ error: "bad_request" }, 400);
    }
    if ((op === "put" || op === "list" || op === "folder" || op === "get") && req.method === "POST") {
      if (!d.isService(auth)) return json({ error: "service_only" }, 403);
      if (op === "folder") return json({ folder_id: await ensureFolder(d) });
      if (op === "list") return json({ files: await listFiles(d) });
      const b = (await req.json().catch(() => null)) as { name?: unknown; content?: unknown; mime?: unknown; file_id?: unknown } | null;
      if (op === "get") return typeof b?.file_id === "string" ? json({ content: await getText(d, b.file_id) }) : json({ error: "bad_request" }, 400);
      if (!b || typeof b.name !== "string" || typeof b.content !== "string") return json({ error: "bad_request" }, 400);
      return json(await putText(d, b.name, b.content, typeof b.mime === "string" ? b.mime : "text/plain", typeof b.file_id === "string" ? b.file_id : undefined));
    }
    return json({ error: "not_found" }, 404);
  } catch (e) {
    if (e instanceof DriveError) return json({ error: e.code }, e.http);
    d.log("drive_error", { op, name: e instanceof Error ? e.message.slice(0, 80) : "unknown" });
    return json({ error: "server_error" }, 500);
  }
}

async function callback(url: URL, d: Deps): Promise<Response> {
  const fail = (why: string, status = 400) => {
    d.log("drive_connect_failed", { why });
    return page("Google Drive కలపలేదు", "మళ్ళీ ప్రయత్నించండి. (Not connected. Please start again from the app.)", status);
  };
  const owner = await readState(url.searchParams.get("state"), d.env.tokenKey, d.now());
  if (!owner) return fail("bad_state");
  if (url.searchParams.get("error")) return fail("denied");
  const code = url.searchParams.get("code");
  if (!code || code.length > 2000) return fail("no_code");
  const r = await tokenCall(d, { grant_type: "authorization_code", code, redirect_uri: redirectUri(d.env.supabaseUrl) });
  if (!r.refresh_token) return fail(r.error ? "exchange_failed" : "no_refresh_token", 502);
  const scopes = (r.scope ?? "").split(/\s+/);
  if (!scopes.includes(SCOPE_FILE) || !scopes.includes(SCOPE_READ)) return fail("scope_not_granted");
  await d.store.save({
    token_cipher: await seal(r.refresh_token, d.env.tokenKey),
    scope: SCOPE,
    folder_id: null, // looked up again on first use: the owner may have connected a different Google account
    connected_by: owner,
    connected_at: new Date(d.now()).toISOString(),
    needs_reconnect: false,
  });
  forgetAccessToken();
  d.log("drive_connected");
  return page("Google Drive కలిసింది", "ఈ పేజీ మూసివేయవచ్చు. (Connected. You can close this page.)");
}
