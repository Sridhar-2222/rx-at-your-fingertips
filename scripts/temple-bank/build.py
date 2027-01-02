#!/usr/bin/env python3
"""Temple data bank for Temple Circles (పుణ్యక్షేత్రాలు, సనాతన ధర్మం). Writes static files only; no database.

  python3 scripts/temple-bank/build.py bank scripts/temple-bank/bank.json      the 155 main temples, their facts, festivals, life lines
  python3 scripts/temple-bank/build.py state <list.xlsx> "<State name in English>"
      add or refresh ONE state's big list (sheet "All temples"). No code change is needed: the screens read
      public/temple-bank/states/index.json. New state or district names get Telugu from names-te.json;
      its "rows" correct the Telugu name of one line.
      Then run: bun scripts/temple-bank/search.ts   (writes the search files again)

photos.json  one free-licence Wikimedia Commons photo per temple, each looked at by hand, with author and licence.
links.json   site = the same temple in temple_kb_places (matched by hand), row = its line in a state's big list,
             so one temple opens one page and is never listed twice.

One line in a state's list: [Telugu name, English name, town, block, deity in Telugu, check, main temple id, reach, types, place].
Empty ones at the end are left out.
  check  1 verified, 2 cross-checked (two sources that do not copy each other), 0 pending, 3 doubtful    column Check_Status
  reach  1 people come from across India, 2 from the state, 3 from the district,
         4 the city, 5 the village; none: not marked     column Widest_Reach
  types  sum of the TYPES below                          columns Worship_Category, Second_Category, Kind_of_Place, Local_Shrine
  place  "City or village;other spelling;other spelling", only when the town alone does not say it: Rekurthi is in Karimnagar
         columns Place_Name, Other_Names_or_Spellings
Lines run: main temples, then by reach, then verified, cross-checked, pending, doubtful; the search files count on it.
A city that runs over two or more districts (Hyderabad) goes to states/cities.json: [name, temples, districts].
Old district of Telangana and Andhra (column Old_District) goes to states/old.json, as line numbers of each district list.
"""
import json, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent.parent / "public" / "temple-bank"
NAMES = json.loads((HERE / "names-te.json").read_text("utf8"))
LINKS = json.loads((HERE / "links.json").read_text("utf8"))
FIXES = json.loads((HERE / "fixes.json").read_text("utf8"))
PHOTOS = json.loads((HERE / "photos.json").read_text("utf8"))
MAIN_BY_ROW = {v["row"]: k for k, v in LINKS.items() if "row" in v}


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def dump(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", "utf8")


def clean(v):
    s = re.sub(r"\s+", " ", str(v)).strip() if v is not None else ""
    return "" if s.lower() in ("", "none", "not found", "not given") else s


# A line that only points at the working spreadsheet tells a visitor nothing.
INTERNAL = re.compile(r"Temple_Master|_Bank\b|our (sheet|file)", re.I)


# Working notes inside a fact ("month not on page", "…; check") are for us, not for visitors. A "check" note becomes the small mark.
NOTE = re.compile(r"\s*\((?=[^()]*(?:\bpage\b|from image names|holiday list|\bcheck\b))[^()]*\)", re.I)


def tidy(s):
    """(text without our working notes, True when a note asked for a check)"""
    hit = NOTE.findall(s)
    return NOTE.sub("", s).strip(), any(re.search(r"check|another line|from image", h, re.I) for h in hit)


def bank(src):
    d = json.loads(Path(src).read_text("utf8"))
    temples, facts = [], {}
    for e in d["e"]:
        if INTERNAL.search(e["x"]):
            continue
        x, doubt = tidy(FIXES.get(f"{e['i']}|{e['b']}|{e['t']}", e["x"]) or "")
        if not x:
            continue
        f = {"b": e["b"], "t": e["t"], "x": x}
        if e["q"] != "filled" or doubt:
            f["q"] = e["q"] if e["q"] != "filled" else "check"
        if e["u"]:
            f["u"] = e["u"].split()[0]
        facts.setdefault(e["i"], []).append(f)
    for t in sorted(d["t"], key=lambda t: t["id"]):
        r = {k: t[k] for k in ("id", "n", "te", "s", "m") if t[k]}
        for k in ("p", "d", "k", "t"):
            v, doubt = tidy(FIXES.get(f"{t['id']}|{k}", t[k]) or "")
            if v:
                r[k] = v
            if doubt and k == "t":
                r["tq"] = 1
        if t["c"]:
            r["c"] = t["c"]
        r["sl"] = slug(t["s"])
        r["st"] = NAMES["states"][t["s"]]
        if "site" in LINKS.get(t["id"], {}):
            r["site"] = LINKS[t["id"]]["site"]
        if t["id"] in PHOTOS:
            r["ph"] = PHOTOS[t["id"]]
        temples.append(r)
    dump(OUT / "temples.json", temples)
    dump(OUT / "facts.json", facts)
    fest = []
    for f in d["f"]:
        n, sure = re.subn(r" \((?:to check|expected)\)", "", f["n"])
        fest.append({"n": n, "te": NAMES["festivals"][n], "d": f["d"], "w": f["w"], **({"q": "check"} if sure else {})})
    life = []
    for e in d["l"]:
        x = re.sub(r"^Temple examples in the bank: |^Temple beliefs about health found so far \(belief, not advice\): ", "", tidy(e["x"])[0])
        r = {"t": e["t"], "x": x}
        if e["t"] == "health temple beliefs":
            r["x"] = "Temple beliefs, not medical advice: " + x
        if e["q"] != "filled":
            r["q"] = e["q"]
        if e["u"]:
            r["u"] = e["u"].split()[0]
        life.append(r)
    dump(OUT / "dharma.json", {"fest": fest, "life": life})
    print(len(temples), "temples,", sum(map(len, facts.values())), "facts,", sum("ph" in t for t in temples), "photos")


CHECK = {"Verified": 1, "Cross-checked": 2, "Doubtful": 3}
REACH = {"Nation": 1, "State": 2, "District": 3, "City": 4, "Village": 5}
TYPES = [  # the bit of a type is its place here; the same order is in src/lib/temple-bank.ts
    ("God",), ("Maharshi",), ("Saint or guru",), ("Epic or Purana figure",), ("Village or folk god",), ("Serpent",),
    ("River or holy water", "River ghat or holy water"), ("Tree", "Tree or grove"), ("Sacred animal",), ("Ashram or matha",),
    ("Samadhi",), ("Hill or cave",), ("Temple group",), ("Shrine",), ("jatara",),
]
NOT_TREE = re.compile(r"Neem Karo|Tulsi|Tulasi")  # a saint's name or Tulsidas, not a worshipped tree
ORDER = {1: 0, 2: 1, 0: 2, 3: 3}
PAGE_TE = {t["id"]: t.get("te", "") for t in json.loads((OUT / "temples.json").read_text("utf8"))} if (OUT / "temples.json").exists() else {}


def state(src, name):
    import openpyxl
    from collections import Counter, defaultdict

    it = openpyxl.load_workbook(src, read_only=True, data_only=True)["All temples"].iter_rows(values_only=True)
    h = list(next(it))
    block = "Mandal" if "Mandal" in h else "Taluk"
    rows = [{k: clean(v) for k, v in zip(h, x)} for x in it if any(x)]
    # a new line may have the deity only in English: take the Telugu word the other lines use for the same deity
    said = defaultdict(Counter)
    for r in rows:
        if r["Main_Deity"] and r["Main_Deity_Telugu"]:
            said[r["Main_Deity"]][r["Main_Deity_Telugu"]] += 1
    by, cities, towns = {}, defaultdict(Counter), defaultdict(set)
    for x in rows:
        te, en, town, blk, dist = x["Temple_Name_Telugu"], x["Temple_Name"], x["Village_Town"], x[block], x["District"]
        if not (te or en):
            continue
        te = NAMES["rows"].get(x["Temple_ID"]) or te or PAGE_TE.get(MAIN_BY_ROW.get(x["Temple_ID"]), "")
        deity = x["Main_Deity_Telugu"] or (said[x["Main_Deity"]].most_common(1)[0][0] if said.get(x["Main_Deity"]) else "")
        kinds = {x.get("Worship_Category"), x.get("Second_Category"), x.get("Kind_of_Place"), "jatara" if x.get("Local_Shrine") else ""}
        if NOT_TREE.search(en) and x.get("Worship_Category") != "Tree":
            kinds.discard("Tree")
        r = [te, en, town, blk if blk != town else "", deity, CHECK.get(x.get("Check_Status") or x["Verification_Status"], 0)]
        r += [MAIN_BY_ROW.get(x["Temple_ID"], ""), REACH.get(x.get("Widest_Reach"), 0), sum(1 << i for i, t in enumerate(TYPES) if kinds & set(t))]
        names = [n for n in [x.get("Place_Name", ""), *re.split(r"\s*;\s*", x.get("Other_Names_or_Spellings", ""))] if n]
        r += ["" if names in ([], [town]) else ";".join(names)]
        if x.get("Place_Name"):
            cities[x["Place_Name"]][slug(dist)] += 1
            if x["Place_Type"] == "City":  # a town name can repeat in another district: only a city runs over
                towns[x["Place_Name"]].add(slug(dist))
        by.setdefault(dist, []).append((r, x.get("Old_District", "")))
    sl = slug(name)
    districts, old = [], {}
    for dist in sorted(by):
        by[dist].sort(key=lambda p: (not p[0][6], p[0][7] if 0 < p[0][7] < 4 else 9, ORDER[p[0][5]]))  # then source order
        for i, (_, o) in enumerate(by[dist]):
            if o and "mandal not known" not in o:
                old.setdefault(o, {}).setdefault(slug(dist), []).append(i)
        out = []
        for r, _ in by[dist]:
            while not r[-1] and len(r) > 6:
                r.pop()
            out.append(r)
        dump(OUT / "states" / sl / f"{slug(dist)}.json", out)
        districts.append({"sl": slug(dist), "en": dist, "te": NAMES["districts"].get(dist, ""), "n": len(out)})
    ixf = OUT / "states" / "index.json"
    index = json.loads(ixf.read_text("utf8")) if ixf.exists() else []
    index = [s for s in index if s["sl"] != sl]
    index.append({"sl": sl, "en": name, "te": NAMES["states"].get(name, ""), "n": sum(d["n"] for d in districts), "d": districts})
    index.sort(key=lambda s: (s["en"] != "Telangana", s["en"] != "Andhra Pradesh", s["en"]))
    dump(ixf, index)
    wide = [[c, sum(cities[c][d] for d in ds), sorted(ds)] for c, ds in sorted(towns.items()) if len(ds) > 1]
    if wide:
        f = OUT / "states" / "cities.json"
        dump(f, {**(json.loads(f.read_text("utf8")) if f.exists() else {}), sl: wide})
    if old:  # 0 = every line of that district
        full = {slug(d): d for d in by}
        f = OUT / "states" / "old.json"
        all_old = json.loads(f.read_text("utf8")) if f.exists() else {}
        all_old[sl] = [{"sl": slug(o), "en": o, "te": NAMES["old"][o], "d": {d: 0 if len(v) == len(by[full[d]]) else v for d, v in old[o].items()}} for o in sorted(old)]
        dump(f, all_old)
    print(name, len(districts), "districts,", index[[s["sl"] for s in index].index(sl)]["n"], "temples, no Telugu name for", [d["en"] for d in districts if not d["te"]])


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "bank":
        bank(sys.argv[2])
    elif len(sys.argv) == 4 and sys.argv[1] == "state":
        state(sys.argv[2], sys.argv[3])
    else:
        sys.exit(__doc__)
