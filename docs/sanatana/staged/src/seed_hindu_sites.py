# Candidate seed supplied by the supervisor (comment 7561151574 on PR #743), names only.
# Supervisor states the list came from en.wikipedia.org/wiki/Hindu_pilgrimage_sites_in_India, accessed 2026-12-09.
# This session did NOT access Wikipedia. Summaries are minimal, original, and carry no timings/fees/links.
import json, sys
SRC_URL = "https://en.wikipedia.org/wiki/Hindu_pilgrimage_sites_in_India"
# state_en: (state_te, [(name_en, name_te, type, tags, dedupe_keys)])
T = "temple"; C = "city"; S = "site"
D = {
"Uttar Pradesh": ("ఉత్తరప్రదేశ్", [("Ayodhya","అయోధ్య",C,["sapta-puri","rama-circuit"],["ayodhya"]),("Mathura","మథుర",C,["sapta-puri","krishna-circuit"],["mathura"]),("Varanasi","వారణాసి",C,["sapta-puri","jyotirlinga"],["varanasi","kashi"]),("Prayagraj","ప్రయాగరాజ్",C,["kumbh-mela"],["prayagraj"]),("Naimisharanya","నైమిశారణ్యం",S,["puranic-site"],["naimish"]),("Alopi Devi","అలోపీ దేవి",T,["shakti-peetha-claimed"],["alopi"]),("Vishalakshi","విశాలాక్షి",T,["shakti-peetha"],["vishalakshi"]),("Chitrakoot","చిత్రకూటం",S,["rama-circuit"],["chitrakoot"])]),
"Uttarakhand": ("ఉత్తరాఖండ్", [("Haridwar","హరిద్వార్",C,["sapta-puri","kumbh-mela"],["haridwar"]),("Rishikesh","రిషికేశ్",C,["pilgrim-town"],["rishikesh"]),("Badrinath","బద్రీనాథ్",T,["char-dham","chota-char-dham"],["badrinath"]),("Kedarnath","కేదార్‌నాథ్",T,["chota-char-dham","jyotirlinga"],["kedarnath"]),("Gangotri","గంగోత్రి",T,["chota-char-dham"],["gangotri"]),("Yamunotri","యమునోత్రి",T,["chota-char-dham"],["yamunotri"]),("Daksheshwar Mahadev","దక్షేశ్వర్ మహాదేవ్",T,["shiva"],["daksheshwar"]),("Mansa Devi","మానసా దేవి",T,["shakti"],["mansa devi"]),("Maya Devi","మాయా దేవి",T,["shakti","haridwar"],["maya devi"]),("Chandi Devi","చండీ దేవి",T,["shakti","haridwar"],["chandi devi"]),("Har Ki Pauri","హర్ కీ పౌరీ",S,["ghat","kumbh-mela"],["har ki pauri"])]),
"Gujarat": ("గుజరాత్", [("Dwarka","ద్వారక",C,["char-dham","sapta-puri","krishna-circuit"],["dwarka"]),("Somnath","సోమనాథ్",T,["jyotirlinga"],["somnath"]),("Nageshvara","నాగేశ్వర్",T,["jyotirlinga"],["nageshwar","nageshvara"])]),
"Madhya Pradesh": ("మధ్యప్రదేశ్", [("Ujjain","ఉజ్జయిని",C,["sapta-puri","kumbh-mela"],["ujjain"]),("Omkareshwar","ఓంకారేశ్వర్",T,["jyotirlinga"],["omkareshwar"]),("Mahakaleshwar","మహాకాళేశ్వర్",T,["jyotirlinga"],["mahakaleshwar"])]),
"Maharashtra": ("మహారాష్ట్ర", [("Nashik","నాసిక్",C,["kumbh-mela","rama-circuit"],["nashik"]),("Shirdi","షిర్డీ",C,["saint-shrine"],["shirdi"]),("Bhimashankar","భీమాశంకర్",T,["jyotirlinga"],["bhimashankar"]),("Trimbakeshwar","త్ర్యంబకేశ్వర్",T,["jyotirlinga","kumbh-mela"],["trimbakeshwar"]),("Grishneshwar","ఘృష్ణేశ్వర్",T,["jyotirlinga"],["grishneshwar"]),("Mahur","మాహూర్",T,["shakti-peetha-claimed"],["mahur"]),("Kolhapur","కొల్హాపూర్",C,["shakti-peetha"],["kolhapur"]),("Akkalkot","అక్కల్‌కోట్",S,["saint-shrine"],["akkalkot"]),("Narsobawadi","నరసోబావాడి",S,["datta-tradition"],["narsobawadi"]),("Alandi","ఆళందీ",S,["saint-shrine"],["alandi"])]),
"Odisha": ("ఒడిశా", [("Jagannath Puri","జగన్నాథ్ పురి",C,["char-dham","sapta-puri-claimed"],["puri jagannath","jagannath"]),("Biraja Jajpur","విరజా జాజ్‌పూర్",T,["shakti-peetha"],["biraja"]),("Vimala Puri","విమలా (పురి)",T,["shakti-peetha"],["vimala"]),("Tara Tarini","తారా తారిణి",T,["shakti-peetha"],["tara tarini"])]),
"Andhra Pradesh": ("ఆంధ్రప్రదేశ్", [("Tirumala","తిరుమల",T,["vishnu","divya-desam"],["tirumala"]),("Srisailam","శ్రీశైలం",T,["jyotirlinga","shakti-peetha"],["srisailam"]),("Pithapuram","పిఠాపురం",T,["shakti-peetha","datta-tradition"],["pithapuram","puruhutika"]),("Draksharamam","ద్రాక్షారామం",T,["pancharama","shakti-peetha"],["draksharamam"]),("Mantralayam","మంత్రాలయం",S,["saint-shrine"],["mantralayam"])]),
"Telangana": ("తెలంగాణ", [("Jogulamba Alampur","జోగులాంబ ఆలంపూర్",T,["shakti-peetha"],["jogulamba"])]),
"Tamil Nadu": ("తమిళనాడు", [("Kanchipuram","కాంచీపురం",C,["sapta-puri","pancha-bhuta"],["kanchipuram"]),("Rameswaram","రామేశ్వరం",T,["char-dham","jyotirlinga"],["rameswaram"]),("Srimushnam","శ్రీముష్ణం",T,["vishnu"],["srimushnam"]),("Srirangam","శ్రీరంగం",T,["divya-desam"],["srirangam"]),("Nanguneri","నాంగునేరి",T,["divya-desam"],["nanguneri"]),("Kumbakonam","కుంభకోణం",C,["temple-town"],["kumbakonam"])]),
"Karnataka": ("కర్ణాటక", [("Hampi","హంపి",S,["vijayanagara","rama-circuit"],["hampi"]),("Chamundeshwari, Mysuru","చాముండేశ్వరి, మైసూరు",T,["shakti-peetha"],["chamundeshwari"]),("Ganagapura","గాణగాపుర",S,["datta-tradition"],["ganagapura"]),("Kudalasangama","కూడలసంగమ",S,["lingayat-tradition"],["kudalasangama"])]),
"Bihar": ("బిహార్", [("Gaya","గయ",C,["ancestral-rites"],["gaya"]),("Mangla Gauri","మంగళ గౌరీ",T,["shakti-peetha"],["mangla gauri"])]),
"Jharkhand": ("ఝార్ఖండ్", [("Baidyanath, Deoghar","బైద్యనాథ్, దేవ్‌ఘర్",T,["jyotirlinga-claimed"],["vaidyanath","baidyanath"])]),
"Assam": ("అస్సాం", [("Kamakhya","కామాఖ్య",T,["shakti-peetha"],["kamakhya"])]),
"Rajasthan": ("రాజస్థాన్", [("Pushkar","పుష్కర్",C,["pilgrim-town"],["pushkar"])]),
"Himachal Pradesh": ("హిమాచల్ ప్రదేశ్", [("Jwalamukhi","జ్వాలాముఖి",T,["shakti-peetha"],["jwalamukhi"])]),
"Jammu and Kashmir": ("జమ్మూ కశ్మీర్", [("Vaishno Devi, Katra","వైష్ణోదేవి, కత్రా",T,["shakti"],["vaishno"])]),
"Kerala": ("కేరళ", [("Sabarimala","శబరిమల",T,["ayyappa"],["sabarimala"])]),
"Tripura": ("త్రిపుర", [("Tripura Sundari","త్రిపుర సుందరి",T,["shakti-peetha"],["tripura sundari"])]),
"West Bengal": ("పశ్చిమ బెంగాల్", [("Nabadwip","నబద్వీప్",C,["vaishnava-gaudiya"],["nabadwip"]),("Mayapur","మాయాపూర్",S,["vaishnava-gaudiya"],["mayapur"]),("Tarapith","తారాపీఠ్",T,["shakti-peetha"],["tarapith"]),("Attahas","అట్టహాస్",T,["shakti-peetha"],["attahas"]),("Kankalitala","కంకాళీతల",T,["shakti-peetha"],["kankalitala"]),("Dakshineswar","దక్షిణేశ్వర్",T,["kali"],["dakshineswar"]),("Ekachakra","ఏకచక్ర",S,["puranic-site"],["ekachakra"]),("Juranpur","జురాన్‌పూర్",S,["local-tradition"],["juranpur"]),("Kiriteswari","కిరీటేశ్వరి",T,["shakti-peetha"],["kiriteswari"]),("Taraknath","తారకనాథ్",T,["shiva"],["taraknath"]),("Bargabhima","బర్గభీమ",T,["shakti-peetha"],["bargabhima"]),("Nandikeshwari","నందికేశ్వరి",T,["shakti-peetha"],["nandikeshwari"]),("Bahula","బహుళా",T,["shakti-peetha"],["bahula"]),("Bakreshwar","బక్రేశ్వర్",T,["shakti-peetha"],["bakreshwar"]),("Ujani","ఉజానీ",T,["shakti-peetha"],["ujani"]),("Bhramari","భ్రామరి",T,["shakti-peetha"],["bhramari"]),("Ratnavali","రత్నావళి",T,["shakti-peetha"],["ratnavali"]),("Kshirgram Jogadya","క్షీర్‌గ్రామ్ జోగాద్య",T,["shakti-peetha"],["jogadya"]),("Sarvamangala","సర్వమంగళ",T,["shakti-peetha"],["sarvamangala"]),("Fullora","ఫుల్లోరా",T,["shakti-peetha"],["fullora"]),("Kachua","కచువా",S,["local-tradition"],["kachua"]),("Baneswar","బనేశ్వర్",T,["shiva"],["baneswar"]),("Jalpesh","జల్పేశ్",T,["shiva"],["jalpesh"]),("Shibnibas","శివనివాస్",T,["shiva"],["shibnibas"]),("Kalighat","కాళీఘాట్",T,["shakti-peetha"],["kalighat"]),("Belur Math","బేలూరు మఠం",S,["ramakrishna-order"],["belur math"])]),
}
CIRCUITS = [("Sapta Puri","సప్తపురి"),("Char Dham","చార్ ధామ్"),("Chota Char Dham","ఛోటా చార్ ధామ్"),("Jyotirlinga","జ్యోతిర్లింగం"),("Shakti Peetha","శక్తి పీఠం"),("Rama circuit","రామ యాత్రా మార్గం"),("Krishna circuit","కృష్ణ యాత్రా మార్గం"),("Kumbh Mela","కుంభమేళా"),("Pancharama","పంచారామాలు"),("Pancha Bhuta","పంచభూత స్థలాలు"),("Six abodes of Murugan","ఆరుపడై వీడు (మురుగన్ ఆరు క్షేత్రాలు)"),("Divya Desam","దివ్య దేశం"),("Paadal Petra Sthalam","పాడల్ పెట్ర స్థలం")]

def build():
    ex = json.load(open("records.json")); ex = ex if isinstance(ex, list) else ex["records"]
    names = [(a["id"], (a["en"]["name"] + " " + a["id"]).lower()) for a in ex]
    new, dup = [], []
    seen = set()
    for st_en, (st_te, rows) in D.items():
        for (en, te, typ, tags, keys) in rows:
            pool = [x for x in names if x[0].startswith(("saptapuri", "chardham"))] if typ == "city" else names  # a city is a duplicate only of a city record; a temple of the same name is a different entity
            hit = next((i for i, n in pool if any(k in n for k in keys)), None)
            if hit:
                dup.append({"name": en, "state": st_en, "existing_id": hit, "add_tags": tags}); continue
            key = (en.lower(), st_en)
            if key in seen: continue
            seen.add(key)
            slug = "seed-" + "".join(c if c.isalnum() else "-" for c in en.lower()).strip("-")
            kind_en = {"city": "a city", "temple": "a temple", "site": "a pilgrimage site"}[typ]
            kind_te = {"city": "ఒక నగరం", "temple": "ఒక ఆలయం", "site": "ఒక యాత్రా స్థలం"}[typ]
            new.append(dict(id=slug, section="teerthayatra", category="seed-places", kind="candidate", entity_type=typ, tags=tags,
              te=dict(name=te, summary=f"{te} — {st_te}లోని {kind_te}. యాత్రా జాబితాలలో ప్రస్తావించబడింది. వివరాలు ధృవీకరించబడలేదు."),
              en=dict(name=en, summary=f"{en} is {kind_en} in {st_en}, named in lists of Hindu pilgrimage places. Details are not yet verified."),
              location=dict(state=st_te, state_en=st_en, place=en), source=SRC_URL, verification="unverified", visibility="hidden", links=[],
              provenance=dict(method="Name list supplied by the supervisor (PR #743 comment 7561151574); Telugu name and one-line summary written by the AI agent",
                sources_fetched=[], accessed=None, supervisor_reported_access="2026-12-09 (supervisor, not this session)", rights="Names only; no article text copied", human_review=None),
              uncertainty="Names and Telugu spelling unchecked; city vs temple labelled from the supplied grouping only; no timings, fees or booking links."))
    return new, dup
if __name__ == "__main__":
    new, dup = build()
    json.dump(new, open("records-seed-places.json", "w"), ensure_ascii=False, indent=1)
    json.dump({"added": len(new), "duplicates": len(dup), "duplicate_detail": dup,
               "circuits_not_written_as_places": [c[0] for c in CIRCUITS],
               "gaps": ["Rama circuit, Krishna circuit, Kumbh Mela, six Murugan abodes, Paadal Petra Sthalam have no staged circuit records (member lists not supplied)",
                        "Nepal and disputed geography not included (supervisor: keep separate)",
                        "45 Divya Desams still missing (see SOURCE-GAPS.json)"]},
              open("seed-places-report.json", "w"), ensure_ascii=False, indent=1)
    print(len(new), len(dup))
