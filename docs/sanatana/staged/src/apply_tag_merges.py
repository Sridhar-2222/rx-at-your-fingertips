# Apply the duplicate tag merges from seed-places-report.json to records.json (staging only; nothing published).
# Merge only when the existing record's English name contains the seed name's first word (entity identity check);
# anything else is reported as a conflict and NOT merged.
import json
recs = json.load(open("records.json")); recs = recs if isinstance(recs, list) else recs["records"]
rep = json.load(open("seed-places-report.json"))
by = {r["id"]: r for r in recs}; merged, conflicts = [], []
for d in rep["duplicate_detail"]:
    r = by.get(d["existing_id"])
    key = d["name"].split(",")[0].split()[0].lower()
    if not r or key not in (r["en"]["name"] + " " + r["id"]).lower():
        conflicts.append({"seed": d["name"], "existing_id": d["existing_id"], "existing_name": r["en"]["name"] if r else None, "reason": "name does not match; not merged"}); continue
    have = set(r.get("tags", [])); new = [t for t in d["add_tags"] if t not in have]
    r["tags"] = sorted(have | set(d["add_tags"]))
    r.setdefault("provenance", {}).setdefault("tag_merges", []).append({"from": "seed-places (supervisor list 7561151574)", "added": new})
    merged.append({"id": r["id"], "added": new})
json.dump(recs, open("records.json", "w"), ensure_ascii=False, indent=1)
json.dump({"merged": merged, "conflicts": conflicts}, open("tag-merges-report.json", "w"), ensure_ascii=False, indent=1)
print(len(merged), len(conflicts))
