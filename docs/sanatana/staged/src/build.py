import json, re, sys, collections, pathlib
sys.path.insert(0, ".")
from pilgrimage_a import R as JL
from pilgrimage_b import CHAR, CHOTA, PURI, PANCHARAMA, PANCHABHUTA
from pilgrimage_c import ASHTA, NAVA, SHAKTI
import jeevanam as J1, jeevanam2 as J2
SRC_PIL = {"jyotirlinga": "Dvadasha Jyotirlinga Stotra (attributed to Adi Shankara) and common traditional lists", "chardham": "Traditional Char Dham lists (Adi Shankara tradition)",
 "chotachar": "Traditional Garhwal Himalaya pilgrimage lists", "saptapuri": "Traditional Sapta Moksha Puri verse (Garuda Purana tradition)", "pancharama": "Traditional Pancharama lists (Andhra Shaiva tradition)",
 "panchabhuta": "Traditional Pancha Bhuta Sthalam lists (Tamil Shaiva tradition)", "ashtavinayak": "Traditional Ashtavinayak lists (Maharashtra; Ganesha Purana tradition)",
 "navagraha": "Traditional Navagraha Sthalam lists (Tamil Nadu)", "shakti18": "Ashtadasha Shakti Peetha stotra (attributed to Adi Shankara); lists differ"}
recs = []
def pil(rows):
    for (id_, g, te, en, st, pl, dte, den, ste, sen, sigte, sigen, kind) in rows:
        recs.append(dict(id=id_, section="teerthayatra", category=g, kind=kind, te=dict(name=te, summary=ste, significance=sigte, deity=dte), en=dict(name=en, summary=sen, significance=sigen, deity=den),
                         location=dict(state=st, place=pl), source=SRC_PIL[g] + " — original summary written for this library", verification="unverified", visibility="hidden", links=[]))
for rows in (JL, CHAR, CHOTA, PURI, PANCHARAMA, PANCHABHUTA, ASHTA, NAVA, SHAKTI): pil(rows)
SEC = {"జ్యోతిష్య ప్రాథమికాలు": "astrology-basics", "హస్త సాముద్రికం": "palmistry-basics", "వాస్తు ప్రాథమికాలు": "vastu-basics", "హిందూ/సనాతన జ్ఞానం": "sanatana-knowledge"}
for (id_, topic, te, en, tt, tx, label) in J1.ASTRO + J2.PALM_ALL + J2.VASTU_ALL + J2.hindu:
    recs.append(dict(id=id_, section="jeevanam", category=SEC[topic], kind=label, te=dict(name=te, summary=tt), en=dict(name=en, summary=tx),
                     source="Traditional Sanatana sources and standard astronomy; original summary written for this library", verification="unverified", visibility="hidden", links=[]))
pathlib.Path("../records.json").write_text(json.dumps(recs, ensure_ascii=False, indent=1))
# ---- validation
bad = []
tel = re.compile(r"[ఀ-౿]"); tamil = re.compile(r"[஀-௿]")
ids = collections.Counter(r["id"] for r in recs)
bad += [f"dup id {i}" for i, c in ids.items() if c > 1]
FORBID_PIL = re.compile(r"₹|\bRs\.?\s*\d|\bprice|ticket|booking|\bbook\b|\d{1,2}:\d{2}|\b(am|pm)\b|timing|opens at|\b\d{10}\b", re.I)
FORBID_ALL = re.compile(r"\b(cure|cures|guarantee[sd]?\s+(success|wealth|result)|will die|death date|you will (get|lose|die)|treat(s|ment)? (for )?(cancer|diabetes))", re.I)
for r in recs:
    for lang in ("te", "en"):
        for k, v in r[lang].items():
            if not v or len(v.strip()) < 2: bad.append(f"{r['id']} {lang}.{k} empty")
            if FORBID_ALL.search(v): bad.append(f"{r['id']} {lang}.{k} forbidden claim")
            if r["section"] == "teerthayatra" and FORBID_PIL.search(v): bad.append(f"{r['id']} {lang}.{k} timing/price/booking")
    if not tel.search(r["te"]["summary"]) or tamil.search(json.dumps(r["te"], ensure_ascii=False)): bad.append(f"{r['id']} telugu script check")
    if tel.search(r["en"]["summary"]): bad.append(f"{r['id']} english has telugu")
    if r["section"] == "jeevanam" and r["category"] in ("astrology-basics", "palmistry-basics", "vastu-basics") and r["kind"] == "tradition":
        if "నమ్మకం" not in r["te"]["summary"] and "సంప్రదాయ" not in r["te"]["summary"]: bad.append(f"{r['id']} missing belief label (te)")
        if not re.search(r"belief|tradition|not a scientific|not scientifically|Tradition", r["en"]["summary"]): bad.append(f"{r['id']} missing belief label (en)")
# dedupe vs existing library names
ex = pathlib.Path("../../../../src/lib/sanatana-content.ts").read_text()
over = [r["id"] for r in recs if r["section"] == "teerthayatra" and r["te"]["name"].split(",")[0].split(" ")[0] in ex and len(r["te"]["name"].split(",")[0].split(" ")[0]) > 3]
cnt = collections.Counter((r["section"], r["category"]) for r in recs)
rep = {"total": len(recs), "by_category": {f"{s}/{c}": n for (s, c), n in sorted(cnt.items())}, "validation_errors": bad, "overlap_with_existing_one_line_items": sorted(set(over)), "chars_te": sum(len(r["te"]["summary"]) for r in recs)}
pathlib.Path("../validation.json").write_text(json.dumps(rep, ensure_ascii=False, indent=1))
print(json.dumps(rep, ensure_ascii=False, indent=1)); sys.exit(1 if bad else 0)
