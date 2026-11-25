#!/usr/bin/env python3
"""Full backup of the Rx Fingertip Supabase project (owner, 25 Nov 2026: "Setup backup").

Copies, read-only:
  * every table and view in the schemas public and customer_vault (JSON, one file each, all rows),
  * the sign-in list (auth admin API: id, email, phone, dates; never passwords),
  * every file in every storage bucket,
and writes them into one .zip with a manifest (row counts, file counts, sha256 of every file).

The schema itself is in supabase/migrations (git), so this backup holds the data and the files.

Key: in a Claude Code cloud session the network proxy adds the saved secret key for the project host, so nothing
is needed. Elsewhere, set SUPABASE_BACKUP_KEY to a Supabase secret key (sb_secret_...). Never commit the key.

Usage: python3 -I scripts/backup/backup.py OUT_DIR
"""
import hashlib
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile
from datetime import datetime, timezone

BASE = os.environ.get("SUPABASE_URL", "https://fsftbvchnifshndssowe.supabase.co").rstrip("/")
KEY = os.environ.get("SUPABASE_BACKUP_KEY", "proxy-injected")
SCHEMAS = ["public", "customer_vault"]
PAGE = 1000


def call(method, path, body=None, headers=None, raw=False, tries=4):
    h = {"apikey": KEY}
    if not KEY.startswith("proxy"):
        h["Authorization"] = f"Bearer {KEY}"
    h.update(headers or {})
    data = None
    if body is not None:
        data = json.dumps(body).encode()
        h["Content-Type"] = "application/json"
    for i in range(tries):
        req = urllib.request.Request(BASE + path, data=data, headers=h, method=method)
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                out = r.read()
                return (out, dict(r.headers)) if raw else (json.loads(out or b"null"), dict(r.headers))
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and i < tries - 1:
                time.sleep(2 * (i + 1))
                continue
            raise RuntimeError(f"{method} {path} -> {e.code} {e.read()[:200]!r}") from None
        except urllib.error.URLError:
            if i < tries - 1:
                time.sleep(2 * (i + 1))
                continue
            raise


def tables(schema):
    spec, _ = call("GET", "/rest/v1/", headers={"Accept-Profile": schema})
    return sorted(k for k in (spec.get("definitions") or {}))


def rows(schema, table):
    out, start = [], 0
    while True:
        page, hdr = call("GET", f"/rest/v1/{urllib.parse.quote(table)}?select=*",
                         headers={"Accept-Profile": schema, "Range-Unit": "items",
                                  "Range": f"{start}-{start + PAGE - 1}", "Prefer": "count=exact"})
        out.extend(page or [])
        total = (hdr.get("Content-Range") or hdr.get("content-range") or "*/0").split("/")[-1]
        start += PAGE
        if not page or len(page) < PAGE or (total.isdigit() and start >= int(total)):
            if total.isdigit() and len(out) != int(total):
                raise RuntimeError(f"{schema}.{table}: read {len(out)} of {total} rows")
            return out


def users():
    out, page = [], 1
    while True:
        r, _ = call("GET", f"/auth/v1/admin/users?page={page}&per_page=1000")
        batch = r.get("users", []) if isinstance(r, dict) else r
        for u in batch:
            out.append({k: u.get(k) for k in ("id", "email", "phone", "created_at", "last_sign_in_at",
                                              "email_confirmed_at", "user_metadata")})
        if len(batch) < 1000:
            return out
        page += 1


def objects(bucket, prefix=""):
    found, offset = [], 0
    while True:
        batch, _ = call("POST", f"/storage/v1/object/list/{bucket}",
                        {"prefix": prefix, "limit": 1000, "offset": offset, "sortBy": {"column": "name", "order": "asc"}})
        for o in batch:
            path = f"{prefix}{o['name']}"
            if o.get("id") is None:            # a folder
                found.extend(objects(bucket, path + "/"))
            else:
                found.append(path)
        if len(batch) < 1000:
            return found
        offset += 1000


def main(out_dir):
    stamp = datetime.now(timezone.utc).strftime("%Y%m%d-%H%M")
    os.makedirs(out_dir, exist_ok=True)
    zpath = os.path.join(out_dir, f"rx-fingertip-backup-{stamp}.zip")
    manifest = {"made_at_utc": stamp, "project": BASE, "tables": {}, "users": 0, "files": {}}
    with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED) as z:
        for s in SCHEMAS:
            for t in tables(s):
                try:
                    data = rows(s, t)
                except RuntimeError as e:
                    if "42501" not in str(e):   # only "permission denied" is recorded and skipped
                        raise
                    manifest.setdefault("not_readable", []).append(f"{s}.{t}")
                    continue
                z.writestr(f"data/{s}/{t}.json", json.dumps(data, ensure_ascii=False, default=str))
                manifest["tables"][f"{s}.{t}"] = len(data)
        us = users()
        z.writestr("auth/users.json", json.dumps(us, ensure_ascii=False))
        manifest["users"] = len(us)
        buckets, _ = call("GET", "/storage/v1/bucket")
        for b in sorted(x["id"] for x in buckets):
            entries = {}
            for p in objects(b):
                blob, _ = call("GET", f"/storage/v1/object/{b}/{urllib.parse.quote(p)}", raw=True)
                z.writestr(f"files/{b}/{p}", blob)
                entries[p] = {"bytes": len(blob), "sha256": hashlib.sha256(blob).hexdigest()}
            manifest["files"][b] = entries
        z.writestr("MANIFEST.json", json.dumps(manifest, indent=1, ensure_ascii=False))
    n_files = sum(len(v) for v in manifest["files"].values())
    print(json.dumps({"zip": zpath, "bytes": os.path.getsize(zpath), "tables": len(manifest["tables"]),
                      "rows": sum(manifest["tables"].values()), "users": manifest["users"], "files": n_files,
                      "not_readable": manifest.get("not_readable", [])}))


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("usage: backup.py OUT_DIR")
    main(sys.argv[1])
