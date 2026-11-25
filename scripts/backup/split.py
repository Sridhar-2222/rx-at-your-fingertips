#!/usr/bin/env python3
"""Split a backup zip into standalone zips of at most MAX_MB each (uploads to Drive from Claude are limited to 10 MB).

Each part opens on its own; part 1 always holds MANIFEST.json, the data and the sign-in list, later parts hold files.
Usage: python3 -I scripts/backup/split.py BACKUP.zip [MAX_MB=9]
"""
import os
import sys
import zipfile


def main(src, max_mb=9.0):
    limit = int(max_mb * 1024 * 1024)
    base = src[:-4]
    z = zipfile.ZipFile(src)
    names = sorted(z.namelist(), key=lambda n: (not (n == "MANIFEST.json" or n.startswith(("data/", "auth/"))), n))
    parts, cur, size = [], [], 0
    for n in names:
        s = z.getinfo(n).compress_size + 200
        if cur and size + s > limit:
            parts.append(cur)
            cur, size = [], 0
        cur.append(n)
        size += s
    if cur:
        parts.append(cur)
    out = []
    for i, group in enumerate(parts, 1):
        p = f"{base}-part{i}of{len(parts)}.zip"
        with zipfile.ZipFile(p, "w", zipfile.ZIP_DEFLATED) as w:
            for n in group:
                w.writestr(n, z.read(n))
        if os.path.getsize(p) > 10 * 1024 * 1024:
            sys.exit(f"{p} is over 10 MB (one file inside is too big); lower MAX_MB or upload it another way")
        out.append(p)
    print("\n".join(out))


if __name__ == "__main__":
    main(sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 9.0)
