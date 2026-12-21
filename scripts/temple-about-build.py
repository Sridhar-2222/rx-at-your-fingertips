#!/usr/bin/env python3
"""Builds src/data/temple-about.te.json: a short Telugu description (about 5 sentences) for every temple.
Made only from our own collected data (place, god, summary, the lists a temple is in, other temples in that list)
plus docs/sanatana/db/sources/tk-about-*.json. Run: python3 scripts/temple-about-build.py"""
import glob, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
kb = json.load(open(os.path.join(ROOT, "docs/sanatana/db/temple-knowledge.json"), encoding="utf-8"))
extra = {}
for f in sorted(glob.glob(os.path.join(ROOT, "docs/sanatana/db/sources/tk-about-*.json"))):
    extra.update(json.load(open(f, encoding="utf-8"))["places"])

places = {p["id"]: p for p in kb["places"]}
groups_of = {}
for g in kb["groups"]:
    for m in g["members"]:
        groups_of.setdefault(m, []).append(g)

def short(name):  # "అన్నవరం శ్రీ ... ఆలయం (x)" -> keep it short for listening
    name = re.sub(r"\s*\(.*?\)", "", name).split(",")[0].strip()
    if " శ్రీ " in f" {name} " and not name.startswith("శ్రీ"):
        name = name.split(" శ్రీ")[0]
    words = name.split()
    return " ".join(words[:3]) if len(words) > 4 else name

def lo(word):  # Telugu "in": add a zero-width non-joiner after a final virama (ఉత్తరాఖండ్‌లో)
    return f"{word}\u200cలో" if word.endswith("్") else f"{word}లో"

out = {}
for pid, p in places.items():
    prov = p.get("provenance") or {}
    loc, facts = (extra.get(pid) or [None, None])
    loc = loc or prov.get("place_te") or prov.get("area_te")
    state = p.get("state_te")
    if loc and state and state not in loc and not any(c in loc for c in ("హైదరాబాద్", "విజయవాడ", "విశాఖ", "తిరుపతి", "సికింద్రాబాద్", "హనుమకొండ", "వరంగల్")):
        loc = f"{loc}, {state}"
    loc = loc or state
    s = []
    if loc:
        s.append(f"ఈ క్షేత్రం {lo(loc)} ఉంది." if not loc.endswith(")") else f"ఉన్న చోటు: {loc}.")
    if p.get("deity_te") and "సంగమ" not in p["deity_te"]:
        s.append(f"ఇక్కడ ప్రధాన దైవం {p['deity_te']}.")
    for t in (p.get("summary_te"), facts):
        if t and t not in s:
            s.append(t.strip())
    if p.get("parent_id") and p["parent_id"] in places:
        s.append(f"ఇది {short(places[p['parent_id']]['name_te'])} ఆలయానికి సంబంధించిన సన్నిధి.")
    gs = groups_of.get(pid, [])
    if gs:
        names = [g["name_te"] for g in gs[:3]]
        s.append(f"ఇది {', '.join(names)} జాబితా{'ల్లో' if len(names) > 1 else 'లో'} ఉంది.")
        others = [short(places[m]["name_te"]) for m in gs[0]["members"] if m != pid and m in places][:3]
        if others:
            s.append(f"ఇదే జాబితాలోని మరికొన్ని క్షేత్రాలు: {', '.join(others)}.")
    if len(s) < 5:
        s.append("దర్శన వేళలు, సేవల వివరాలు వెళ్లే ముందు ఆలయ కార్యాలయంలో సరిచూసుకోండి.")
    out[pid] = " ".join(s)

dst = os.path.join(ROOT, "src/data/temple-about.te.json")
json.dump(dict(sorted(out.items())), open(dst, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
n = [len(re.findall(r"[.!?]", v)) for v in out.values()]
print(f"{len(out)} temples, sentences min {min(n)} avg {sum(n)/len(n):.1f}, {os.path.getsize(dst)//1024} KB")
