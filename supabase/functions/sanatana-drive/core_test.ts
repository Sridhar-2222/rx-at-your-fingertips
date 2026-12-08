// node:assert ships inside Deno, so the tests need no download.
import nodeAssert from "node:assert/strict";
function assert(v: unknown): asserts v {
  nodeAssert.ok(v);
}
const assertEquals = (a: unknown, b: unknown) => nodeAssert.deepStrictEqual(a, b);
async function assertRejects<E extends Error = Error>(fn: () => Promise<unknown>, kind?: new (...a: never[]) => E): Promise<E> {
  try {
    await fn();
  } catch (e) {
    if (kind) nodeAssert.ok(e instanceof kind);
    return e as E;
  }
  throw new Error("expected a rejection");
}
import { accessToken, authUrl, DriveError, forgetAccessToken, handle, LIBRARY_FOLDER_ID, open, readState, redirectUri, SCOPE, seal, signState, STATE_TTL_MS, type Deps, type Row } from "./core.ts";

const KEY = btoa(String.fromCharCode(...new Uint8Array(32).map((_, i) => i + 1)));
const OWNER = "11111111-1111-1111-1111-111111111111";
const BASE = "https://fsftbvchnifshndssowe.supabase.co";
type Call = { url: string; method: string; body: string; auth: string | null };

function world(google: (c: Call) => Response | undefined = () => undefined) {
  forgetAccessToken();
  const calls: Call[] = [];
  const logs: string[] = [];
  let row: Row | null = null;
  let t = Date.UTC(2026, 11, 4, 10, 0);
  const d: Deps = {
    env: { clientId: "cid.apps.googleusercontent.com", clientSecret: "SECRET-VALUE", tokenKey: KEY, supabaseUrl: BASE },
    store: { load: () => Promise.resolve(row), save: (r) => ((row = r), Promise.resolve()), clear: () => ((row = null), Promise.resolve()) },
    ownerId: (a) => Promise.resolve(a === "Bearer owner" ? OWNER : null),
    isService: (a) => a === "Bearer service",
    fetch: ((input: string | URL | Request, init?: RequestInit) => {
      const h = new Headers(init?.headers);
      const c = { url: String(input), method: init?.method ?? "GET", body: String(init?.body ?? ""), auth: h.get("authorization") };
      calls.push(c);
      return Promise.resolve(google(c) ?? new Response("{}", { status: 500 }));
    }) as typeof fetch,
    now: () => t,
    log: (e, data) => logs.push(e + JSON.stringify(data ?? {})),
  };
  return { d, calls, logs, get row() { return row; }, set row(r: Row | null) { row = r; }, tick: (ms: number) => (t += ms) };
}
const ok = (o: unknown) => new Response(JSON.stringify(o), { status: 200 });
const call = (d: Deps, path: string, init: RequestInit & { auth?: string } = {}) =>
  handle(new Request(`${BASE}/functions/v1/sanatana-drive/${path}`, { ...init, headers: init.auth ? { authorization: init.auth } : {} }), d);

Deno.test("the redirect address is fixed and exact", () => {
  assertEquals(redirectUri(BASE), "https://fsftbvchnifshndssowe.supabase.co/functions/v1/sanatana-drive/callback");
  assertEquals(redirectUri(BASE + "/"), redirectUri(BASE));
});

Deno.test("the Google link asks for drive.file and drive.readonly only, offline, with consent", async () => {
  const w = world();
  const u = new URL(authUrl(w.d.env, await signState(OWNER, KEY, w.d.now())));
  assertEquals(u.origin + u.pathname, "https://accounts.google.com/o/oauth2/v2/auth");
  assertEquals(u.searchParams.get("scope"), "https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive.readonly");
  assertEquals(u.searchParams.get("access_type"), "offline");
  assertEquals(u.searchParams.get("prompt"), "consent");
  assertEquals(u.searchParams.get("redirect_uri"), redirectUri(BASE));
  assert(!u.toString().includes("SECRET-VALUE"));
});

Deno.test("sealed token: round trip, random each time, tamper and wrong key fail", async () => {
  const a = await seal("1//refresh-token", KEY);
  const b = await seal("1//refresh-token", KEY);
  assert(a !== b && a.startsWith("v1.") && !a.includes("refresh"));
  assertEquals(await open(a, KEY), "1//refresh-token");
  await assertRejects(() => open(a.slice(0, -3) + "AAA", KEY));
  await assertRejects(() => open(a, btoa("x".repeat(32))));
  await assertRejects(() => seal("x", "short"));
});

Deno.test("state: accepted once signed, refused when changed, expired or signed with another key", async () => {
  const now = 1_000_000;
  const s = await signState(OWNER, KEY, now);
  assertEquals(await readState(s, KEY, now + 1000), OWNER);
  assertEquals(await readState(s, KEY, now + STATE_TTL_MS + 1), null);
  assertEquals(await readState(s.replace(/.$/, (c) => (c === "A" ? "B" : "A")), KEY, now), null);
  assertEquals(await readState(s, btoa("y".repeat(32)), now), null);
  const forged = btoa(JSON.stringify({ u: "attacker", e: now + 9e9 })).replace(/=+$/, "") + "." + s.split(".")[1];
  assertEquals(await readState(forged, KEY, now), null);
  for (const bad of [null, "", "abc", "a.b"]) assertEquals(await readState(bad, KEY, now), null);
});

Deno.test("start: owner only; a stranger and the service role get no Google link", async () => {
  const w = world();
  assertEquals((await call(w.d, "start", { method: "POST" })).status, 403);
  assertEquals((await call(w.d, "start", { method: "POST", auth: "Bearer someone" })).status, 403);
  assertEquals((await call(w.d, "start", { method: "POST", auth: "Bearer service" })).status, 403);
  const r = await call(w.d, "start", { method: "POST", auth: "Bearer owner" });
  assertEquals(r.status, 200);
  assert(((await r.json()) as { url: string }).url.startsWith("https://accounts.google.com/"));
});

Deno.test("callback: stores only an encrypted token; the page and the logs never carry a token", async () => {
  const w = world((c) => (c.url.endsWith("/token") ? ok({ access_token: "ya29.ACCESS", refresh_token: "1//REFRESH", expires_in: 3599, scope: SCOPE }) : undefined));
  const state = await signState(OWNER, KEY, w.d.now());
  const r = await call(w.d, `callback?code=4/abc&state=${encodeURIComponent(state)}`);
  const html = await r.text();
  assertEquals(r.status, 200);
  assert(html.includes("Connected"));
  const row = w.row;
  assert(row && row.token_cipher.startsWith("v1.") && row.connected_by === OWNER && row.scope === SCOPE);
  assertEquals(await open(row.token_cipher, KEY), "1//REFRESH");
  for (const leak of ["1//REFRESH", "ya29.ACCESS", "SECRET-VALUE"]) assert(!html.includes(leak) && !w.logs.join().includes(leak) && !JSON.stringify(row).includes(leak));
  const sent = new URLSearchParams(w.calls[0].body);
  assertEquals([sent.get("grant_type"), sent.get("code"), sent.get("redirect_uri")], ["authorization_code", "4/abc", redirectUri(BASE)]);
});

Deno.test("callback: refused without a valid state, on denial, without a refresh token, or with a different scope", async () => {
  const w = world((c) => (c.url.endsWith("/token") ? ok({ access_token: "a", expires_in: 3599, scope: SCOPE }) : undefined));
  const state = encodeURIComponent(await signState(OWNER, KEY, w.d.now()));
  assertEquals((await call(w.d, "callback?code=x&state=forged.sig")).status, 400);
  assertEquals(w.calls.length, 0); // Google is not even contacted for a forged state
  assertEquals((await call(w.d, `callback?error=access_denied&state=${state}`)).status, 400);
  assertEquals((await call(w.d, `callback?code=x&state=${state}`)).status, 502);
  // the owner unticked one of the two boxes on Google's screen: not enough to run the library
  const w2 = world((c) => (c.url.endsWith("/token") ? ok({ access_token: "a", refresh_token: "r", expires_in: 3599, scope: "https://www.googleapis.com/auth/drive.file" }) : undefined));
  assertEquals((await call(w2.d, `callback?code=x&state=${encodeURIComponent(await signState(OWNER, KEY, w2.d.now()))}`)).status, 400);
  assertEquals(w.row, null);
  assertEquals(w2.row, null);
});

const connected = async (google: (c: Call) => Response | undefined) => {
  const w = world(google);
  w.row = { token_cipher: await seal("1//REFRESH", KEY), scope: SCOPE, folder_id: null, connected_by: OWNER, connected_at: "2026-12-04T10:00:00.000Z", needs_reconnect: false };
  return w;
};

Deno.test("renewal is automatic: one refresh, reused while fresh, renewed after it ages", async () => {
  let n = 0;
  const w = await connected((c) => (c.url.endsWith("/token") ? ok({ access_token: `ya29.T${++n}`, expires_in: 3600 }) : undefined));
  assertEquals((await accessToken(w.d)).token, "ya29.T1");
  w.tick(30 * 60_000);
  assertEquals((await accessToken(w.d)).token, "ya29.T1");
  w.tick(30 * 60_000);
  assertEquals((await accessToken(w.d)).token, "ya29.T2");
  assertEquals(new URLSearchParams(w.calls[0].body).get("refresh_token"), "1//REFRESH");
});

Deno.test("a withdrawn grant marks the account for reconnect and stops asking Google", async () => {
  const w = await connected((c) => (c.url.endsWith("/token") ? new Response(JSON.stringify({ error: "invalid_grant" }), { status: 400 }) : undefined));
  const e = await assertRejects(() => accessToken(w.d), DriveError);
  assertEquals(e.code, "needs_reconnect");
  assertEquals(w.row?.needs_reconnect, true);
  await assertRejects(() => accessToken(w.d), DriveError);
  assertEquals(w.calls.length, 1);
  const s = (await (await call(w.d, "status", { auth: "Bearer owner" })).json()) as Record<string, unknown>;
  assertEquals([s.connected, s.needs_reconnect], [false, true]);
});

Deno.test("Google being down is not treated as a withdrawn grant", async () => {
  const w = await connected(() => new Response("oops", { status: 503 }));
  assertEquals((await assertRejects(() => accessToken(w.d), DriveError)).code, "google_unavailable");
  assertEquals(w.row?.needs_reconnect, false);
});

Deno.test("files: service role only; folder found or made once; upload goes into the library folder", async () => {
  const w = await connected((c) => {
    if (c.url.endsWith("/token")) return ok({ access_token: "ya29.T", expires_in: 3600 });
    if (c.url.includes("/drive/v3/files?") && c.method === "GET" && c.url.includes("mimeType")) return ok({ files: [] });
    if (c.url.includes("/drive/v3/files?fields=id") && c.method === "POST") return ok({ id: "FOLDERid_1234567" });
    if (c.url.endsWith("FILEid_123456789?alt=media")) return new Response("ధర్మక్షేత్రే కురుక్షేత్రే", { status: 200 });
    if (c.url.includes("alt=media")) return new Response("{}", { status: 404 });
    if (c.url.includes("/upload/drive/v3/files")) return ok({ id: "FILEid_123456789", name: "gita.txt" });
    if (c.url.includes("/drive/v3/files?") && c.method === "GET") return ok({ files: [{ id: "FILEid_123456789", name: "gita.txt", size: "12", modifiedTime: "2026-12-04T10:00:00Z" }] });
  });
  const put = (auth: string, body: unknown) =>
    handle(new Request(`${BASE}/functions/v1/sanatana-drive/put`, { method: "POST", headers: { authorization: auth, "content-type": "application/json" }, body: JSON.stringify(body) }), w.d);
  assertEquals((await put("Bearer owner", { name: "a.txt", content: "x" })).status, 403);
  assertEquals((await call(w.d, "list", { method: "POST" })).status, 403);
  const r = await put("Bearer service", { name: "gita.txt", content: "ధర్మక్షేత్రే కురుక్షేత్రే" });
  assertEquals(await r.json(), { id: "FILEid_123456789", name: "gita.txt" });
  assertEquals(w.row?.folder_id, "FOLDERid_1234567");
  const up = w.calls.find((c) => c.url.includes("/upload/"))!;
  assert(up.body.includes('"parents":["FOLDERid_1234567"]') && up.body.includes("ధర్మక్షేత్రే") && up.auth === "Bearer ya29.T");
  await put("Bearer service", { name: "gita2.txt", content: "y" });
  assertEquals(w.calls.filter((c) => c.url === "https://www.googleapis.com/drive/v3/files?fields=id").length, 1);
  assertEquals((await put("Bearer service", { name: "../x", content: "y" })).status, 400);
  assertEquals((await put("Bearer service", { name: "a.exe", content: "y", mime: "application/x-msdownload" })).status, 400);
  assertEquals((await put("Bearer service", { name: "big.txt", content: "x".repeat(5 * 1024 * 1024 + 1) })).status, 413);
  const get = (auth: string, file_id: unknown) =>
    handle(new Request(`${BASE}/functions/v1/sanatana-drive/get`, { method: "POST", headers: { authorization: auth, "content-type": "application/json" }, body: JSON.stringify({ file_id }) }), w.d);
  assertEquals((await get("Bearer owner", "FILEid_123456789")).status, 403);
  assertEquals(await (await get("Bearer service", "FILEid_123456789")).json(), { content: "ధర్మక్షేత్రే కురుక్షేత్రే" });
  assertEquals((await get("Bearer service", "MISSINGid_1234567")).status, 404);
  assertEquals((await get("Bearer service", "../etc")).status, 400);
  const list = (await (await call(w.d, "list", { method: "POST", auth: "Bearer service" })).json()) as { files: unknown[] };
  assertEquals(list.files.length, 1);
});

Deno.test("after a reconnect the earlier library folder is reused, not duplicated", async () => {
  const w = await connected((c) => {
    if (c.url.endsWith("/token")) return ok({ access_token: "ya29.T", expires_in: 3600 });
    if (c.method === "GET" && c.url.includes("mimeType")) return ok({ files: [{ id: "OLDfolder_123456" }] });
  });
  assertEquals(await (await call(w.d, "folder", { method: "POST", auth: "Bearer service" })).json(), { folder_id: "OLDfolder_123456" });
  assertEquals(w.calls.filter((c) => c.method === "POST" && c.url.includes("/drive/")).length, 0);
});

Deno.test("status and disconnect: owner only; disconnect revokes at Google and deletes the stored grant", async () => {
  const w = await connected((c) => (c.url.endsWith("/revoke") ? ok({}) : undefined));
  assertEquals((await call(w.d, "status")).status, 403);
  const s = (await (await call(w.d, "status", { auth: "Bearer owner" })).json()) as Record<string, unknown>;
  assertEquals([s.connected, s.scope, s.redirect_uri], [true, SCOPE, redirectUri(BASE)]);
  assert(!JSON.stringify(s).includes("v1."));
  assertEquals((await call(w.d, "disconnect", { method: "POST", auth: "Bearer someone" })).status, 403);
  assertEquals((await call(w.d, "disconnect", { method: "POST", auth: "Bearer owner" })).status, 200);
  assertEquals(w.row, null);
  assertEquals(new URLSearchParams(w.calls.find((c) => c.url.endsWith("/revoke"))!.body).get("token"), "1//REFRESH");
  assertEquals((await call(w.d, "list", { method: "POST", auth: "Bearer service" })).status, 409);
});

Deno.test("unknown paths and methods", async () => {
  const w = world();
  assertEquals((await call(w.d, "anything")).status, 404);
  assertEquals((await call(w.d, "callback", { method: "POST" })).status, 404);
  assertEquals((await call(w.d, "start", { method: "OPTIONS" })).status, 200);
});

const LIB = (c: Call): Response | undefined => {
  const R = LIBRARY_FOLDER_ID;
  if (c.url.endsWith("/token")) return ok({ access_token: "ya29.T", expires_in: 3600 });
  const u = new URL(c.url);
  const q = u.searchParams.get("q") ?? "";
  if (u.pathname === "/drive/v3/files" && q.startsWith(`'${R}' in parents`))
    return ok({ files: [
      { id: "FOLDER_gita_0001", name: "Gita", mimeType: "application/vnd.google-apps.folder" },
      { id: "FILE_notes_00001", name: "notes.txt", mimeType: "text/plain", md5Checksum: "m1", size: "20", modifiedTime: "2026-12-04T10:00:00Z" },
    ] });
  if (u.pathname === "/drive/v3/files" && q.startsWith("'FOLDER_gita_0001' in parents") && !u.searchParams.get("pageToken"))
    return ok({ nextPageToken: "p2", files: [{ id: "DOC_chapter_0001", name: "Chapter 1", mimeType: "application/vnd.google-apps.document", modifiedTime: "2026-12-04T10:00:00Z" }] });
  if (u.pathname === "/drive/v3/files" && q.startsWith("'FOLDER_gita_0001' in parents"))
    return ok({ files: [{ id: "PDF_scan_000001", name: "scan.pdf", mimeType: "application/pdf", md5Checksum: "m3", size: "999", modifiedTime: "2026-12-04T10:00:00Z" }, { id: "FOLDER_gita_0001", name: "loop", mimeType: "application/vnd.google-apps.folder" }] });
  if (u.pathname === "/drive/v3/files/DOC_chapter_0001/export") return new Response("ధర్మక్షేత్రే", { status: 200 });
  if (u.pathname === "/drive/v3/files/DOC_chapter_0001") return ok({ id: "DOC_chapter_0001", name: "Chapter 1", mimeType: "application/vnd.google-apps.document", parents: ["FOLDER_gita_0001"] });
  if (u.pathname === "/drive/v3/files/FOLDER_gita_0001") return ok({ id: "FOLDER_gita_0001", name: "Gita", mimeType: "application/vnd.google-apps.folder", parents: [R] });
  if (u.pathname === "/drive/v3/files/PDF_scan_000001") return ok({ id: "PDF_scan_000001", name: "scan.pdf", mimeType: "application/pdf", parents: ["FOLDER_gita_0001"] });
  if (u.pathname === "/drive/v3/files/PRIVATE_file_0001") return ok({ id: "PRIVATE_file_0001", name: "bank.txt", mimeType: "text/plain", parents: ["OTHER_folder_0001"] });
  if (u.pathname === "/drive/v3/files/OTHER_folder_0001") return ok({ id: "OTHER_folder_0001", name: "Private", mimeType: "application/vnd.google-apps.folder", parents: [] });
};
const post = (d: Deps, op: string, auth: string, body: unknown = {}) =>
  handle(new Request(`${BASE}/functions/v1/sanatana-drive/${op}`, { method: "POST", headers: { authorization: auth, "content-type": "application/json" }, body: JSON.stringify(body) }), d);

Deno.test("library: walks sub-folders and pages, gives each file its path, survives a folder loop", async () => {
  const w = await connected(LIB);
  assertEquals((await post(w.d, "tree", "Bearer someone")).status, 403);
  const t = (await (await post(w.d, "tree", "Bearer owner")).json()) as { files: number; folders: number; readable: number; items: { path: string; md5: string | null }[] };
  assertEquals([t.files, t.folders, t.readable], [3, 1, 2]);
  assertEquals(t.items.map((i) => i.path).sort(), ["Gita/Chapter 1", "Gita/scan.pdf", "notes.txt"]);
  assert(w.calls.every((c) => c.method === "GET" || c.url.endsWith("/token"))); // listing never writes
});

Deno.test("library: only the service role reads documents; a Google Doc comes back as text", async () => {
  const w = await connected(LIB);
  assertEquals((await post(w.d, "read", "Bearer owner", { file_id: "DOC_chapter_0001" })).status, 403);
  assertEquals(await (await post(w.d, "read", "Bearer service", { file_id: "DOC_chapter_0001" })).json(), { name: "Chapter 1", mimeType: "application/vnd.google-apps.document", text: "ధర్మక్షేత్రే" });
});

Deno.test("library: a file outside the library folder is refused even though Google would allow it", async () => {
  const w = await connected(LIB);
  assertEquals((await post(w.d, "read", "Bearer service", { file_id: "PRIVATE_file_0001" })).status, 403);
  assert(!w.calls.some((c) => c.url.includes("PRIVATE_file_0001?alt=media")));
  assertEquals((await post(w.d, "read", "Bearer service", { file_id: "PDF_scan_000001" })).status, 415);
  assertEquals((await post(w.d, "read", "Bearer service", { file_id: "../x" })).status, 400);
});
