#!/usr/bin/env python3
"""Gods, maharshis, devotees and gurus for సనాతన ధర్మం. Writes static files only; no database.

  python3 scripts/temple-bank/gods.py <Gods_Maharshis_and_Worshipped_People.xlsx>      (sheet "All names")

public/temple-bank/gods/index.json   the 14 groups, each with its names (enough for the lists and the search)
public/temple-bank/gods/<group>.json the details of one group, fetched when a name opens
Notes that speak to us about our working sheets are left out or said for a visitor; "not found" stays empty.
"""
import json, re, sys
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent.parent / "public" / "temple-bank" / "gods"
GROUPS = {
    "01": ("main", "🕉", "ప్రధాన దేవతలు"),
    "02": ("vishnu", "🪷", "విష్ణు అవతారాలు, రూపాలు"),
    "03": ("shiva", "🔱", "శివుని రూపాలు"),
    "04": ("devi", "🌺", "అమ్మవారి రూపాలు"),
    "05": ("vedic", "☀️", "వేద దేవతలు, గ్రహాలు, దిక్పాలకులు"),
    "06": ("village", "🏡", "గ్రామ దేవతలు"),
    "07": ("rishis", "📿", "మహర్షులు, ఋషులు"),
    "08": ("women", "🪔", "ఋషి పత్నులు, పూజ్య స్త్రీలు"),
    "09": ("heroes", "🏹", "రాజులు, వీరులు, భక్తులు"),
    "10": ("serpents", "🐍", "నాగ దేవతలు"),
    "11": ("animals", "🐄", "పవిత్ర జంతువులు, పక్షులు"),
    "12": ("rivers", "🌊", "పవిత్ర నదులు, సరస్సులు"),
    "13": ("trees", "🌳", "పవిత్ర వృక్షాలు, కొండలు, శిలలు"),
    "14": ("gurus", "🙏", "సాధువులు, గురువులు"),
}
SOURCE = {"Encyclopedia page (Wikipedia)": "w", "Your temple sheets (link is one of its temples)": "t", "Translated old book": "b"}


def clean(v):
    s = re.sub(r"\s+", " ", str(v)).strip() if v is not None else ""
    return "" if re.match(r"(not found|not given|none found|none)\b", s, re.I) or s == "do not match by name alone" else s


def tidy(s):
    s = re.sub(r" in your own temple sheets, found mostly in ([^.]+)\.", r". Most of the temples in our lists are in \1.", s)
    s = re.sub(r"\(page gives ([^)]*)\)", r"(\1)", s)
    s = re.sub(r"\s*\((?:[^()]*\b(?:the page|page spells)\b[^()]*)\)", "", s)
    s = re.sub(r"(?:^|;)\s*(?:no temple|none) named on the page", "", s)
    return re.sub(r"\s+", " ", s).strip(" ;")


def main(src):
    import openpyxl

    it = openpyxl.load_workbook(src, read_only=True, data_only=True)["All names"].iter_rows(values_only=True)
    head = next(it)
    groups, details = {}, {}
    for row in it:
        if not any(row):
            continue
        r = dict(zip(head, row))
        sl, icon, te = GROUPS[r["Group"][:2]]
        g = groups.setdefault(sl, {"sl": sl, "ic": icon, "te": te, "l": []})
        others = clean(r["Other_Names"])
        seen, find = {r["Name"].lower()}, []
        for w in re.split(r"\s*;\s*", f"{others};{clean(r['Match_Spellings'])}"):
            if w and w.lower() not in seen:
                seen.add(w.lower())
                find.append(w)
        pending = r["Status"] != "Verified"
        g["l"].append([r["ID"], r["Name_Telugu"], r["Name"], "; ".join(find), 1 if pending else 0])
        place = tidy(clean(r["Known_Place_Of_Worship"]))
        m = re.match(r"(Linked(?: only)?|Carved at): (.+)", place)
        d = {"o": others, "w": tidy(clean(r["Who_They_Are"])), "b": tidy(clean(r["Source_Book_And_Section"]))}
        d["c" if m and m[1] == "Carved at" else "k" if m else "p"] = m[2] if m else place
        d["f"] = tidy(clean(r["Festival_Or_Day"]))
        d["u"] = r["Source_Link"]
        d["s"] = SOURCE.get(r["Source_Type"], "o")
        details.setdefault(sl, {})[r["ID"]] = {k: v for k, v in d.items() if v}
    OUT.mkdir(parents=True, exist_ok=True)
    order = [groups[v[0]] for v in GROUPS.values() if v[0] in groups]
    dump = lambda f, x: (OUT / f).write_text(json.dumps(x, ensure_ascii=False, separators=(",", ":")) + "\n", "utf8")
    dump("index.json", order)
    for sl, x in details.items():
        dump(f"{sl}.json", x)
    print([(g["sl"], len(g["l"])) for g in order], sum(len(g["l"]) for g in order))


if __name__ == "__main__":
    main(sys.argv[1]) if len(sys.argv) == 2 else sys.exit(__doc__)
