#!/usr/bin/env python3
"""SEC-16 (Sanatani Yatra Sahayak, 1.1-phase2) -> supabase/migrations/20261217170100_temple_kb_sec16_seed.sql
and docs/sanatana/db/sec16-import-report.json.

Links every SEC-16 temple to ONE existing Temple Knowledge place id (no new places, nothing existing changed) and
every circuit to an existing group where one matches. The seed is a repeatable upsert (on conflict do update) and
ends with a count check: if any count is wrong the whole migration rolls back.
Run: python3 scripts/temple-sec16-build.py"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "docs/sanatana/db/sources/sec16-1.1-phase2.json")
KB = os.path.join(ROOT, "docs/sanatana/db/temple-knowledge.json")
OUT = os.path.join(ROOT, "supabase/migrations/20261217170100_temple_kb_sec16_seed.sql")
REPORT = os.path.join(ROOT, "docs/sanatana/db/sec16-import-report.json")

# SEC-16 temple id -> existing temple_kb_places id (checked by name, state and district on 17 Dec 2026).
PLACE = {
    "TPL_CD_YAMUNOTRI": "chotachar-1", "TPL_CD_GANGOTRI": "chotachar-2", "TPL_JYO_05_KEDARNATH": "jl-kedarnath",
    "TPL_CD_BADRINATH": "chardham-1", "TPL_JYO_01_SOMNATH": "jl-somnath", "TPL_JYO_02_MALLIKARJUNA": "jl-mallikarjuna",
    "TPL_JYO_03_MAHAKALESHWAR": "jl-mahakaleshwar", "TPL_JYO_04_OMKARESHWAR": "jl-omkareshwar",
    "TPL_JYO_06_BHIMASHANKAR": "jl-bhimashankar", "TPL_JYO_07_KASHI_VISHWANATH": "jl-kashi",
    "TPL_JYO_08_TRIMBAKESHWAR": "jl-trimbakeshwar", "TPL_JYO_09_VAIDYANATH": "jl-vaidyanath",
    "TPL_JYO_10_NAGESHWAR": "jl-nageshwar", "TPL_JYO_11_RAMESWARAM": "jl-rameshwaram",
    "TPL_JYO_12_GRISHNESHWAR": "jl-grishneshwar", "TPL_CD_PURI_JAGANNATH": "temple-puri-jagannatha",
    "TPL_CD_DWARKADHISH": "chardham-2", "TPL_SP_AYODHYA_RAM": "saptapuri-1", "TPL_SP_MATHURA_KRISHNA": "saptapuri-2",
    "TPL_SP_HARIDWAR_GANGA": "saptapuri-3", "TPL_SP_KANCHIPURAM_EKAMBAR": "saptapuri-5",
}
# SEC-16 circuit id -> existing temple_kb_groups id (None: no matching group; stored, shown nowhere yet).
GROUP = {
    "CIR_CHHOTA_CHARDHAM_04": "chotachar", "CIR_JYOTIRLINGA_12": "jyotirlinga", "CIR_CHARDHAM_BIG_04": "chardham",
    "CIR_SHAKTI_PEETHA_51": "shakti51", "CIR_DIVYA_DESAM_108": "divyadesam", "CIR_PANCH_KEDAR_05": "pancha-kedar",
    "CIR_PANCH_BADRI_05": None, "CIR_PANCH_PRAYAG_05": "panch-prayag", "CIR_PANCHA_BHOOTA_05": "panchabhuta",
    "CIR_SAPTA_PURI_07": "saptapuri", "CIR_ASHTAVINAYAK_08": "ashtavinayak", "CIR_ARUPADAIVEEDU_06": "arupadai-veedu",
    "CIR_NAVAGRAHA_09": "navagraha", "CIR_STATE_HIGHLIGHTS": None,
}

src = json.load(open(SRC, encoding="utf-8"))
kb = json.load(open(KB, encoding="utf-8"))
D = src["datasets"]
places = {p["id"]: p for p in kb["places"]}
groups = {g["id"]: g for g in kb["groups"]}
errors = []

def q(v):
    if v is None or v == "":
        return "null"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, (int, float)):
        return repr(v)
    if isinstance(v, list):
        return "array[" + ",".join(q(x) for x in v) + "]::text[]"
    return "'" + str(v).replace("'", "''") + "'"

def url(v):
    m = re.match(r"^https://\S{4,250}$", (v or "").strip())
    return m.group(0) if m else None

def upsert(table, key, rows):
    if not rows:
        return ""
    cols = list(rows[0].keys())
    vals = ",\n".join("  (" + ", ".join(q(r[c]) for c in cols) + ")" for r in rows)
    upd = ", ".join(f"{c} = excluded.{c}" for c in cols if c != key) + ", imported_at = now()"
    return f"insert into public.{table} ({', '.join(cols)}) values\n{vals}\non conflict ({key}) do update set {upd};\n\n"

# --- checks -------------------------------------------------------------------------------------------------------
tids = [t["temple_id"] for t in D["temples"]]
cids = {c["circuit_id"] for c in D["circuits"]}
if len(tids) != len(set(tids)): errors.append("duplicate temple ids in source")
for t in D["temples"]:
    if t["temple_id"] not in PLACE: errors.append(f"no place mapping for {t['temple_id']}")
    elif PLACE[t["temple_id"]] not in places: errors.append(f"mapped place missing: {PLACE[t['temple_id']]}")
    for c in t["circuit_ids"].split("|"):
        if c not in cids: errors.append(f"{t['temple_id']} names unknown circuit {c}")
if len(set(PLACE.values())) != len(PLACE): errors.append("two SEC-16 temples map to one place")
for c in D["circuits"]:
    g = GROUP.get(c["circuit_id"], "MISSING")
    if g == "MISSING": errors.append(f"no group mapping for {c['circuit_id']}")
    elif g and g not in groups: errors.append(f"mapped group missing: {g}")
for k in ("regional_starting_plans", "route_segments"):
    for r in D[k]:
        if r["circuit_id"] not in cids: errors.append(f"{k} {r.get('plan_id') or r.get('segment_id')}: unknown circuit")
for k in ("sacred_water_locations", "rituals"):
    for r in D[k]:
        if r["temple_id"] not in PLACE: errors.append(f"{k}: unknown temple {r['temple_id']}")
for s in D["services_and_contacts"]:
    x = s["temple_or_circuit_id"]
    if x not in PLACE and x not in cids: errors.append(f"service {s['service_id']}: unknown {x}")
if errors:
    print("\n".join(errors)); sys.exit(1)

# --- rows ---------------------------------------------------------------------------------------------------------
circuits = [{
    "circuit_id": c["circuit_id"], "group_id": GROUP[c["circuit_id"]], "name_en": c["circuit_name"],
    "pilot_phase": c.get("pilot_phase"), "tradition_category": c.get("tradition_category"),
    "total_shrines": c.get("total_shrines"), "states_covered": c.get("states_covered"),
    "best_season": c.get("best_season"), "mandatory_rules": c.get("mandatory_rules"),
    "religious_tradition": c.get("religious_tradition"), "official_url": url(c.get("official_url")),
    "verification_status": c.get("verification_status"), "verified_date": c.get("verified_date"),
} for c in D["circuits"]]
travel = [{
    "place_id": PLACE[t["temple_id"]], "source_id": t["temple_id"], "circuit_ids": t["circuit_ids"].split("|"),
    "name_en": t["name_en"], "deity": t.get("deity"), "district": t.get("district"),
    "nearest_airport": t.get("nearest_airport"), "nearest_railway": t.get("nearest_railway"), "bus_hub": t.get("bus_hub"),
    "altitude_m": t.get("altitude_m"), "trek_required": t.get("trek_required"), "lat": t.get("lat"), "lon": t.get("lon"),
    "timings_general": t.get("timings_general"), "dress_code": t.get("dress_code"),
    "photography_rule": t.get("photography_rule"), "etiquette_note": t.get("etiquette_note"),
    "medical_weather_note": t.get("medical_weather_note"), "senior_disabled_assist": t.get("senior_disabled_assist"),
    "local_languages": t.get("local_languages"), "nearby_sacred_places": t.get("nearby_sacred_places"),
    "official_url": url(t.get("official_url")), "verification_status": t.get("verification_status"),
    "verified_date": t.get("verified_date"),
} for t in D["temples"]]
plans = [{k: r.get(k) for k in ("plan_id", "circuit_id", "origin_region", "starting_hubs", "entry_gateway", "route_sequence",
          "recommended_days", "overnight_stops", "alternative_routes")} for r in D["regional_starting_plans"]]
segments = [{k: r.get(k) for k in ("segment_id", "circuit_id", "from_point", "to_point", "intermediate_towns", "distance_km",
             "est_duration", "mode", "trek_km", "notes")} for r in D["route_segments"]]
waters = [{"water_id": r["water_id"], "place_id": PLACE[r["temple_id"]], "name": r["name"], "type": r.get("type"),
           "collection_rule": r.get("collection_rule"), "safety_note": r.get("safety_note")} for r in D["sacred_water_locations"]]
rituals = [{"ritual_id": r["ritual_id"], "place_id": PLACE[r["temple_id"]], "puja_name": r["puja_name"],
            "mantra_or_sankalpa": r.get("mantra_or_sankalpa"), "sequence": r.get("sequence"),
            "mandatory_vs_tradition": r.get("mandatory_vs_tradition")} for r in D["rituals"]]
services = [{
    "service_id": s["service_id"],
    "place_id": PLACE.get(s["temple_or_circuit_id"]), "circuit_id": s["temple_or_circuit_id"] if s["temple_or_circuit_id"] in cids else None,
    "category": s.get("category"), "provider_name": s["provider_name"], "details": s.get("details"),
    "food_water_guidance": s.get("food_water_guidance"), "contact_phone": s.get("contact_phone"),
    "official_url": url(s.get("official_url")), "booking_portals": s.get("booking_portals"),
    "emergency_numbers": s.get("emergency_numbers"), "verification_status": s.get("verification_status"),
    "verified_date": s.get("verified_date"),
} for s in D["services_and_contacts"]]
phrases = [{k: r.get(k) for k in ("phrase_id", "intent", "english", "hindi", "garhwali_pahadi", "gujarati", "marathi", "telugu", "tamil")}
           for r in D["travel_phrases"]]

counts = {"temple_kb_circuits": len(circuits), "temple_kb_travel": len(travel), "temple_kb_start_plans": len(plans),
          "temple_kb_route_segments": len(segments), "temple_kb_waters": len(waters), "temple_kb_rituals": len(rituals),
          "temple_kb_services": len(services), "temple_kb_phrases": len(phrases)}
want = src["record_counts"]
expected = {"temple_kb_circuits": want["circuits"], "temple_kb_travel": want["temples"],
            "temple_kb_start_plans": want["regional_starting_plans"], "temple_kb_route_segments": want["route_segments"],
            "temple_kb_waters": want["sacred_water_locations"], "temple_kb_rituals": want["rituals_and_puja"],
            "temple_kb_services": want["services_and_contacts"], "temple_kb_phrases": want["travel_phrases"]}
if counts != expected:
    print("count mismatch", counts, expected); sys.exit(1)

sql = ["-- GENERATED by scripts/temple-sec16-build.py from docs/sanatana/db/sources/sec16-1.1-phase2.json. Do not edit by hand.",
       "-- SEC-16 1.1-phase2 (17 Dec 2026) data for 20261217170000_temple_kb_sec16. NOT APPLIED — owner's final approval needed.",
       "-- Repeatable: every row is an upsert by its SEC-16 id. Existing temple_kb_places / groups / members are never changed.",
       f"-- {sum(counts.values())} rows: " + ", ".join(f"{k.replace('temple_kb_', '')} {v}" for k, v in counts.items()), ""]
sql.append(upsert("temple_kb_circuits", "circuit_id", circuits))
sql.append(upsert("temple_kb_travel", "place_id", travel))
sql.append(upsert("temple_kb_start_plans", "plan_id", plans))
sql.append(upsert("temple_kb_route_segments", "segment_id", segments))
sql.append(upsert("temple_kb_waters", "water_id", waters))
sql.append(upsert("temple_kb_rituals", "ritual_id", rituals))
sql.append(upsert("temple_kb_services", "service_id", services))
sql.append(upsert("temple_kb_phrases", "phrase_id", phrases))
checks = " or ".join(f"(select count(*) from public.{t} where source = 'SEC-16 1.1-phase2') < {n}" for t, n in counts.items())
sql.append(f"do $$ begin\n  if {checks} then\n    raise exception 'SEC-16 import counts wrong; nothing saved';\n  end if;\nend $$;\n")
open(OUT, "w", encoding="utf-8").write("\n".join(sql))

# --- report: what SEC-16 says vs our lists (reported, not changed) ------------------------------------------------
members = {}
for g in kb["groups"]:
    for m in g["members"]:
        members.setdefault(m, set()).add(g["id"])
diff = []
for t in D["temples"]:
    pid = PLACE[t["temple_id"]]
    for c in t["circuit_ids"].split("|"):
        g = GROUP[c]
        if g and g not in members.get(pid, set()):
            diff.append({"temple": t["temple_id"], "place_id": pid, "sec16_circuit": c, "our_group": g,
                         "note": "SEC-16 lists this temple in this circuit; our list does not. Not changed."})
missing = []
for t in D["temples"]:
    for k in ("timings_general", "nearest_airport", "nearest_railway", "official_url", "lat"):
        if not t.get(k): missing.append({"temple": t["temple_id"], "field": k})
for s in D["services_and_contacts"]:
    if (s.get("contact_phone") or "").lower().startswith("verify"):
        missing.append({"service": s["service_id"], "field": "contact_phone", "note": s["contact_phone"]})
report = {
    "source": "docs/sanatana/db/sources/sec16-1.1-phase2.json", "schema_version": src["schema_version"],
    "verification_date": src.get("verification_date"), "rows": counts, "total_rows": sum(counts.values()),
    "new_places": 0, "places_linked": len(PLACE), "existing_rows_changed": 0,
    "circuits_linked_to_groups": sum(1 for v in GROUP.values() if v), "circuits_without_group": [k for k, v in GROUP.items() if not v],
    "multi_circuit_temples": {t["temple_id"]: t["circuit_ids"].split("|") for t in D["temples"] if "|" in t["circuit_ids"]},
    "membership_differences_not_applied": diff, "missing_in_source": missing,
    "not_in_sec16": "Telugu text for the travel fields (source is English); annadanam timings; live road/weather/booking (never stored).",
}
json.dump(report, open(REPORT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(json.dumps({"rows": counts, "total": sum(counts.values()), "membership_diffs": len(diff), "missing": len(missing)}, ensure_ascii=False))
