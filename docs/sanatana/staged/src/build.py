import json, re, sys, collections, pathlib
sys.path.insert(0, ".")
from pilgrimage_a import R as JL
from pilgrimage_b import CHAR, CHOTA, PURI, PANCHARAMA, PANCHABHUTA
from pilgrimage_c import ASHTA, NAVA, SHAKTI
import batch2 as B2, te_names as TN
import jeevanam as J1, jeevanam2 as J2, jeevanam3 as J3
SRC_PIL = {"jyotirlinga": "Dvadasha Jyotirlinga Stotra (attributed to Adi Shankara) and common traditional lists", "chardham": "Traditional Char Dham lists (Adi Shankara tradition)",
 "chotachar": "Traditional Garhwal Himalaya pilgrimage lists", "saptapuri": "Traditional Sapta Moksha Puri verse (Garuda Purana tradition)", "pancharama": "Traditional Pancharama lists (Andhra Shaiva tradition)",
 "panchabhuta": "Traditional Pancha Bhuta Sthalam lists (Tamil Shaiva tradition)", "ashtavinayak": "Traditional Ashtavinayak lists (Maharashtra; Ganesha Purana tradition)",
 "navagraha": "Traditional Navagraha Sthalam lists (Tamil Nadu)", "shakti18": "Ashtadasha Shakti Peetha stotra (attributed to Adi Shankara); lists differ"}
STATE_EN = {"అస్సాం":"Assam","ఉత్తరప్రదేశ్":"Uttar Pradesh","హిమాచల్ ప్రదేశ్":"Himachal Pradesh","పశ్చిమ బెంగాల్":"West Bengal","మధ్యప్రదేశ్":"Madhya Pradesh","ఆంధ్రప్రదేశ్":"Andhra Pradesh","తెలంగాణ":"Telangana","తమిళనాడు":"Tamil Nadu","మహారాష్ట్ర":"Maharashtra","బిహార్":"Bihar","గుజరాత్":"Gujarat","రాజస్థాన్":"Rajasthan","హర్యానా":"Haryana","టిబెట్":"Tibet","నేపాల్":"Nepal","పాకిస్తాన్ (బలూచిస్తాన్)":"Pakistan (Balochistan)","శ్రీలంక":"Sri Lanka","బంగ్లాదేశ్":"Bangladesh","మేఘాలయ":"Meghalaya","త్రిపుర":"Tripura","లద్దాఖ్ (జాబితాలను బట్టి)":"Ladakh (in some lists)","జమ్మూ కశ్మీర్":"Jammu and Kashmir","ఒడిశా":"Odisha","కర్ణాటక":"Karnataka","కేరళ":"Kerala","ఉత్తరాఖండ్":"Uttarakhand"}
DIV_EN = ["Tiruchirappalli, Tamil Nadu","Tirupati district, Andhra Pradesh","Kanchipuram, Tamil Nadu","Kanchipuram, Tamil Nadu","Chennai, Tamil Nadu","Nandyal district, Andhra Pradesh","Kerala","Kumbakonam, Tamil Nadu","Virudhunagar district, Tamil Nadu","Madurai, Tamil Nadu","near Madurai, Tamil Nadu","Thoothukudi district, Tamil Nadu","Tirunelveli district, Tamil Nadu","Sivaganga district, Tamil Nadu","Pudukkottai district, Tamil Nadu","Ranipet district, Tamil Nadu","Cuddalore district, Tamil Nadu","Chengalpattu district, Tamil Nadu","Chengalpattu district, Tamil Nadu","Gujarat","Uttar Pradesh","Uttar Pradesh","Uttar Pradesh","Uttarakhand","Nepal","celestial world (not on earth)","celestial world (not on earth)"]
recs = []
def pil(rows):
    for (id_, g, te, en, st, pl, dte, den, ste, sen, sigte, sigen, kind) in rows:
        recs.append(dict(id=id_, section="teerthayatra", category=g, kind=kind, te=dict(name=te, summary=ste, significance=sigte, deity=dte), en=dict(name=en, summary=sen, significance=sigen, deity=den),
                         location=dict(state=st, place=pl), source=SRC_PIL[g] + " — original summary written for this library", verification="unverified", visibility="hidden", links=[]))
for rows in (JL, CHAR, CHOTA, PURI, PANCHARAMA, PANCHABHUTA, ASHTA, NAVA, SHAKTI): pil(rows)

for (k, te, en, where, dte, den, ste, sen) in B2.RIV:
    dte = dte if dte != "—" else "ఏడు నదులు"; den = den if den != "—" else "Seven rivers"
    recs.append(dict(id=f"river-{k}", section="teerthayatra", category="rivers", kind="tradition+history", te=dict(name=te, summary=ste, significance="పవిత్ర నది", deity=dte), en=dict(name=en, summary=sen, significance="Sacred river", deity=den),
                     location=dict(state=where, place=where), source="Original summary from traditional accounts", verification="unverified", visibility="hidden", links=[]))
for i, (te, en, st, part, shakti, bh) in enumerate(B2.SP, 1):
    recs.append(dict(id=f"shakti51-{i}", section="teerthayatra", category="shakti51", kind="tradition",
        te=dict(name=te, summary=f"{te} — {st}లో ఉంది. సంప్రదాయంలో సతీదేవి శరీర భాగం ({TN.part_te(part)}) ఇక్కడ పడిందని చెబుతారు; శక్తి: {TN.SHAKTI_TE[shakti]}, భైరవుడు: {TN.BHAIRAVA_TE[bh]}. జాబితాలను బట్టి వివరాలు మారవచ్చు.", significance="శక్తి పీఠం", deity=TN.SHAKTI_TE[shakti]),
        en=dict(name=en, summary=f"{en} ({STATE_EN.get(st, st)}). Tradition says the {part.lower()} of Sati fell here; Shakti: {shakti}, Bhairava: {bh}. Details differ between lists.", significance="Shakti Peetha", deity=shakti),
        location=dict(state=st, place=en), source="Original summary from traditional peetha lists", verification="unverified", visibility="hidden", links=[]))
for i, (te, en, pl, dte, den, reg) in enumerate(B2.DIV, 1):
    recs.append(dict(id=f"divya-{i}", section="teerthayatra", category="divyadesam", kind="tradition",
        te=dict(name=te, summary=f"{te} ఆళ్వారుల పాశురాలలో కీర్తించబడిన 108 దివ్య దేశాలలో ఒకటి. స్థానం: {pl}. మూల దైవం: {dte}.", significance="దివ్య దేశం", deity=dte),
        en=dict(name=en, summary=f"{en} is one of the 108 Divya Desams praised in the hymns of the Alvars. Location: {(DIV_EN + B2.DIV_EXTRA_EN)[i-1]}. Main deity: {den}. Region group: {reg}.", significance="Divya Desam", deity=den),
        location=dict(state=pl, place=pl), source="Original summary from the traditional Divya Desam list", verification="unverified", visibility="hidden", links=[]))
SEC = {"జ్యోతిష్య ప్రాథమికాలు": "astrology-basics", "హస్త సాముద్రికం": "palmistry-basics", "వాస్తు ప్రాథమికాలు": "vastu-basics", "హిందూ/సనాతన జ్ఞానం": "sanatana-knowledge"}
for (id_, topic, te, en, tt, tx, label) in J1.ASTRO + J3.bhava + J2.PALM_ALL + J3.fingers + J2.VASTU_ALL + J2.hindu:
    recs.append(dict(id=id_, section="jeevanam", category=SEC[topic], kind=label, te=dict(name=te, summary=tt), en=dict(name=en, summary=tx),
                     source="Traditional Sanatana sources and standard astronomy; original summary written for this library", verification="unverified", visibility="hidden", links=[]))
REFS = {
 "jyotirlinga": ["Shiva Purana (Koti Rudra Samhita) — traditional account", "Dvadasha Jyotirlinga Stotra (attributed to Adi Shankara)"],
 "chardham": ["Traditional Char Dham account (Adi Shankara tradition)"], "chotachar": ["Garhwal Himalaya pilgrimage tradition"],
 "saptapuri": ["Traditional Sapta Moksha Puri verse (Puranic tradition)"], "pancharama": ["Sthala Puranas of the Andhra Pancharama temples"],
 "panchabhuta": ["Tamil Shaiva tradition (Devaram hymns name these shrines)"], "ashtavinayak": ["Ganesha Purana and Mudgala Purana (Maharashtra tradition)"],
 "rivers": ["Rigveda Nadistuti Sukta and Puranic accounts (traditional)"], "shakti51": ["Pithanirnaya Tantra, Tantra Chudamani and Devi Bhagavata tradition; lists differ (51/52/64/108)"], "divyadesam": ["Nalayira Divya Prabandham (hymns of the Alvars)"],
 "navagraha": ["Tamil Nadu Navagraha Sthalam tradition (Chola-period temples)"], "shakti18": ["Ashtadasha Shakti Peetha stotra (attributed to Adi Shankara)"],
 "astrology-basics": ["Brihat Parashara Hora Shastra (traditional text)", "Brihat Samhita of Varahamihira (6th century, astronomy and tradition)"],
 "palmistry-basics": ["Samudrika Shastra (traditional text of bodily signs)"],
 "vastu-basics": ["Brihat Samhita of Varahamihira (Vastuvidya portion)", "Mayamata and Vishvakarma-prakasha (traditional Vastu texts)"],
 "sanatana-knowledge": ["Primary text named in the record (Bhagavad Gita, Valmiki Ramayana, Mahabharata, Yoga Sutras, Panchatantra)"]}
VARIANTS = {"shakti51-1": "51 is the conventional count; Devi Bhagavata lists 108, others 51, 52 or 64; which body part fell where differs between lists.", "divya-26": "The two celestial Divya Desams are not places on earth.", "jl-bhimashankar": "Assam (Kamarupa) and Uttarakhand (Uttarkashi) also claim the Bhimashankar Jyotirlinga.", "jl-vaidyanath": "Deoghar (Jharkhand), Parli (Maharashtra) and Baijnath (Himachal) are each named in different lists.",
 "jl-nageshwar": "Dwarka (Gujarat), Aundh Nagnath (Maharashtra) and Jageshwar (Uttarakhand) are each named in different lists.", "jl-grishneshwar": "Some lists place it at Ellora, others differ.",
 "shakti18-1": "Lists name Trincomalee (Sri Lanka); the present site is uncertain.", "shakti18-3": "Some lists place Shrinkhala in West Bengal, others elsewhere.", "shakti18-4": "Mysuru and Krouncha are both named.",
 "shakti18-11": "Jajpur (Odisha) is named in many lists; others differ.", "shakti18-18": "Sharada Peetha is placed in Kashmir; the present state of the site differs.",
 "hk-dasha-avatara": "Lists name Buddha or Balarama as the ninth avatara.", "jy-dasha": "Vimshottari is the most used system; other dasha systems exist."}
EXT = {}
_ex = pathlib.Path("../../../../src/lib/sanatana-content.ts").read_text()
_keys = {"jl-somnath": "సోమనాథ్", "jl-mallikarjuna": "మల్లికార్జున", "jl-mahakaleshwar": "మహాకాళేశ్వర", "jl-omkareshwar": "ఓంకారేశ్వర", "jl-kedarnath": "కేదారనాథ్", "jl-kashi": "కాశీ విశ్వనాథ", "jl-vaidyanath": "వైద్యనాథ్", "jl-rameshwaram": "రామేశ్వరం", "jl-nageshwar": "నాగేశ్వర్",
         "panchabhuta-1": "పృథ్వి", "panchabhuta-2": "జలం", "panchabhuta-3": "అగ్ని", "panchabhuta-4": "వాయువు", "panchabhuta-5": "ఆకాశం"}
for r in recs:
    r["references"] = REFS[r["category"]]
    if r["id"] in VARIANTS: r["variants"] = VARIANTS[r["id"]]
    if r["id"] in _keys and _keys[r["id"]] in _ex: r["extends"] = "src/lib/sanatana-content.ts TEMPLE_FACTS item containing '" + _keys[r["id"]] + "'"
    if r["category"] in ("chardham", "chotachar") : r["extends"] = "src/lib/sanatana-content.ts TEMPLE_FACTS 'పంచభూత స్థలాలు, చార్ ధామ్' item 'చార్ ధామ్'"
    if r["category"] == "saptapuri": r["extends"] = "none in TEMPLE_FACTS; see overlap list for shared names"
UNC = {"shakti51": "high — lists differ; each row needs checking against a named source", "divyadesam": "medium — written from memory; place/deity pairing needs checking", "rivers": "low-medium — widely known facts; identification of Saraswati is debated",
       "shakti18": "medium", "jyotirlinga": "low-medium — site disputes stated", "astrology-basics": "low for definitions, belief label required", "palmistry-basics": "belief only", "vastu-basics": "belief only"}
for r in recs:
    r["provenance"] = dict(method="Original summary written by the AI agent from general knowledge", sources_fetched=[], accessed=None, rights="Own words; no third-party text copied", human_review=None)
    r["uncertainty"] = UNC.get(r["category"], "medium — needs reviewer check")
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
    asc = re.findall(r'[A-Za-z]{2,}', ' '.join(str(v) for v in r['te'].values()))
    if asc: bad.append(f"{r['id']} latin letters in te: {asc[:3]}")
    if not tel.search(r["te"]["summary"]) or tamil.search(json.dumps(r["te"], ensure_ascii=False)): bad.append(f"{r['id']} telugu script check")
    if tel.search(r["en"]["summary"]): bad.append(f"{r['id']} english has telugu")
    if r["section"] == "jeevanam" and r["category"] in ("astrology-basics", "palmistry-basics", "vastu-basics") and r["kind"] == "tradition":
        if "నమ్మకం" not in r["te"]["summary"] and "సంప్రదాయ" not in r["te"]["summary"]: bad.append(f"{r['id']} missing belief label (te)")
        if not re.search(r"belief|tradition|not a scientific|not scientifically|Tradition", r["en"]["summary"]): bad.append(f"{r['id']} missing belief label (en)")
# dedupe vs existing library names
ex = pathlib.Path("../../../../src/lib/sanatana-content.ts").read_text()
over = [r["id"] for r in recs if r["section"] == "teerthayatra" and r["te"]["name"].split(",")[0].split(" ")[0] in ex and len(r["te"]["name"].split(",")[0].split(" ")[0]) > 3]
dn = collections.Counter((r["category"], r["en"]["name"].lower()) for r in recs)
bad += [f"duplicate destination in category: {k}" for k, c in dn.items() if c > 1]
cnt = collections.Counter((r["section"], r["category"]) for r in recs)
rep = {"total": len(recs), "by_category": {f"{s}/{c}": n for (s, c), n in sorted(cnt.items())}, "validation_errors": bad, "overlap_with_existing_one_line_items": sorted(set(over)), "chars_te": sum(len(r["te"]["summary"]) for r in recs)}
pathlib.Path("../validation.json").write_text(json.dumps(rep, ensure_ascii=False, indent=1))
print(json.dumps(rep, ensure_ascii=False, indent=1)); sys.exit(1 if bad else 0)
