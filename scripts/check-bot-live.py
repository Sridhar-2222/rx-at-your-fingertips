#!/usr/bin/env python3
"""Byte-check the live WhatsApp bot against a bundle in the repo.

Use: save the get_edge_function result (the JSON the Supabase tool returns) to a file, then
  python3 scripts/check-bot-live.py live.json whatsapp/smooth-responder-v21/bundle/index.js

The deploy tool turns the bundle's \\uXXXX escapes for invisible characters (zero-width joiners, emoji variation
selectors) back into the characters themselves, so both sides are compared with those escapes decoded. Inside
strings, template literals and regex literals the two forms are the same code.
"""
import json, re, sys

INVISIBLE = set([0xA0, 0xAD, 0x2028, 0x2029, 0x2060, 0xFEFF] + list(range(0x200B, 0x2010)) + list(range(0xFE00, 0xFE10)))

def decode(s: str) -> str:
    def one(m):
        c = int(m.group(1), 16)
        return chr(c) if c in INVISIBLE else m.group(0)
    return re.sub(r"\\u([0-9A-Fa-f]{4})", one, s)

def live_files(path: str):
    d = json.load(open(path, encoding="utf-8"))
    if isinstance(d, list):  # MCP tool result wrapper: [{"type": "text", "text": "<json>"}]
        d = json.loads(d[0]["text"])
    return d

live = live_files(sys.argv[1])
repo = open(sys.argv[2], encoding="utf-8").read()
files = live["files"]
print("live version", live.get("version"), "files", [f["name"] for f in files])
ok = len(files) == 1 and decode(files[0]["content"]) == decode(repo)
print("MATCH" if ok else "DIFFERENT")
sys.exit(0 if ok else 1)
