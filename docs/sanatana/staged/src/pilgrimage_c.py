from pilgrimage_b import mk, EN
EN.update({
 "ashtavinayak": ["Morgaon: the first temple in the usual Ashtavinayak order.", "Siddhatek: a temple on the Bhima river.", "Pali: a Ganesha shrine in the Sahyadri foothills.", "Mahad: a Ganesha shrine in the Konkan region.", "Theur: a Ganesha shrine near Pune.", "Lenyadri: a Ganesha shrine inside a cave temple complex.", "Ozar: a Ganesha shrine on the Kukadi river.", "Ranjangaon: a Ganesha shrine near Pune."],
 "navagraha": ["Surya's temple near Kumbakonam; the sun is the planet worshipped.", "Chandra's temple near Thanjavur.", "Angaraka (Mars): a temple also known as Vaidyeeswaran Koil.", "Budha (Mercury): a temple near Sirkazhi.", "Guru (Jupiter): a temple near Kumbakonam.", "Shukra (Venus): a temple near Kumbakonam.", "Shani (Saturn): a temple near Karaikal.", "Rahu: a temple near Kumbakonam.", "Ketu: a temple near Poompuhar."],
 "shakti18": ["Shankari Peetha, in Sri Lanka (Trincomalee in many lists).", "Kamakshi Peetha at Kanchipuram.", "Shrinkhala Peetha, placed at Pradyumnanagar (Bengal) in many lists.", "Chamundeshwari Peetha at Krouncha / Mysuru (lists differ).", "Jogulamba Peetha at Alampur on the Tungabhadra.", "Bhramaramba Peetha at Srisailam.", "Mahalakshmi Peetha at Kolhapur.", "Ekaveera Peetha at Mahur (Renuka).", "Mahakali Peetha at Ujjain.", "Puruhutika Peetha at Pithapuram.", "Girija / Biraja Peetha in Odisha (Jajpur in many lists).", "Manikyamba Peetha at Draksharamam.", "Kamarupa Peetha at Guwahati.", "Madhaveshwari Peetha at Prayagraj.", "Jwalamukhi Peetha in Kangra valley.", "Sarvamangala (Mangala Gauri) Peetha at Gaya.", "Vishalakshi Peetha at Varanasi.", "Saraswati Peetha in Kashmir (Sharada)."],
})
ASHTA = mk("ashtavinayak", [
 ("మోరేశ్వర్, మోర్గావ్", "Moreshwar, Morgaon", "మహారాష్ట్ర", "మోర్గావ్, పుణె జిల్లా", "మయూరేశ్వర వినాయకుడు", "Mayureshwar Vinayak", "అష్టవినాయక యాత్ర సాధారణంగా ఇక్కడి నుంచి మొదలై ఇక్కడే ముగుస్తుందని ఆచారం."),
 ("సిద్ధివినాయక్, సిద్ధటేక్", "Siddhivinayak, Siddhatek", "మహారాష్ట్ర", "సిద్ధటేక్, అహ్మద్‌నగర్ జిల్లా", "సిద్ధివినాయకుడు", "Siddhivinayak", "భీమా నది ఒడ్డున కొండపై ఉన్న ఆలయం."),
 ("బల్లాలేశ్వర్, పాలి", "Ballaleshwar, Pali", "మహారాష్ట్ర", "పాలి, రాయ్‌గఢ్ జిల్లా", "బల్లాలేశ్వర వినాయకుడు", "Ballaleshwar Vinayak", "భక్తుడైన బల్లాల పేరుతో ప్రసిద్ధమైన ఆలయం అని సంప్రదాయం."),
 ("వరదవినాయక్, మహాడ్", "Varadavinayak, Mahad", "మహారాష్ట్ర", "మహాడ్, రాయ్‌గఢ్ జిల్లా", "వరదవినాయకుడు", "Varadavinayak", "కొంకణ్ ప్రాంతంలోని ఆలయం; ఇక్కడ నందాదీపం వెలుగుతూనే ఉంటుందని భక్తులు చెబుతారు."),
 ("చింతామణి, థేవూర్", "Chintamani, Theur", "మహారాష్ట్ర", "థేవూర్, పుణె జిల్లా", "చింతామణి వినాయకుడు", "Chintamani Vinayak", "పుణె దగ్గర ముల-ముఠా నదుల సంగమం సమీపంలో ఉంది."),
 ("గిరిజాత్మజ్, లేణ్యాద్రి", "Girijatmaj, Lenyadri", "మహారాష్ట్ర", "లేణ్యాద్రి, పుణె జిల్లా", "గిరిజాత్మజ వినాయకుడు", "Girijatmaj Vinayak", "గుహా ఆలయాల సమూహంలో ఉన్న క్షేత్రం; పార్వతి తపస్సుతో సంబంధం చెబుతారు."),
 ("విఘ్నహర్, ఓజర్", "Vighnahar, Ozar", "మహారాష్ట్ర", "ఓజర్, పుణె జిల్లా", "విఘ్నేశ్వరుడు", "Vighneshwar", "కుకడి నది ఒడ్డున ఉన్న ఆలయం."),
 ("మహాగణపతి, రంజన్‌గావ్", "Mahaganapati, Ranjangaon", "మహారాష్ట్ర", "రంజన్‌గావ్, పుణె జిల్లా", "మహాగణపతి", "Mahaganapati", "పుణె-అహ్మద్‌నగర్ మార్గంలో ఉన్న క్షేత్రం."),
], "మహారాష్ట్రలోని ఎనిమిది గణపతి క్షేత్రాల యాత్ర", "A pilgrimage of eight Ganesha shrines in Maharashtra")
NAVA = mk("navagraha", [
 ("సూర్యనార్ కోయిల్", "Suryanar Koil", "తమిళనాడు", "కుంభకోణం దగ్గర", "సూర్యుడు", "Surya", "నవగ్రహ ఆలయాల్లో సూర్యునికి అంకితమైన క్షేత్రం."),
 ("తింగళూర్ కైలాసనాథర్", "Thingalur Kailasanathar", "తమిళనాడు", "తంజావూరు దగ్గర", "చంద్రుడు", "Chandra", "చంద్రునికి అంకితమైన క్షేత్రం."),
 ("వైదీశ్వరన్ కోయిల్", "Vaitheeswaran Koil", "తమిళనాడు", "సీర్‌కాళి దగ్గర", "అంగారకుడు", "Angaraka", "అంగారకునికి అంకితమైన క్షేత్రం; వైద్యనాథ స్వామి ఆలయం."),
 ("తిరువెంకాడు", "Thiruvenkadu", "తమిళనాడు", "సీర్‌కాళి దగ్గర", "బుధుడు", "Budha", "బుధునికి అంకితమైన క్షేత్రం."),
 ("ఆలంగుడి ఆపత్సహాయేశ్వరర్", "Alangudi Apatsahayeswarar", "తమిళనాడు", "కుంభకోణం దగ్గర", "గురువు (బృహస్పతి)", "Guru (Jupiter)", "గురువుకు అంకితమైన క్షేత్రం."),
 ("కంజనూర్ అగ్నీశ్వరర్", "Kanjanur Agneeswarar", "తమిళనాడు", "కుంభకోణం దగ్గర", "శుక్రుడు", "Shukra", "శుక్రునికి అంకితమైన క్షేత్రం."),
 ("తిరునల్లార్ దర్భారణ్యేశ్వరర్", "Thirunallar Darbaranyeswarar", "తమిళనాడు", "కారైక్కాల్ దగ్గర", "శని", "Shani", "శనికి అంకితమైన క్షేత్రం."),
 ("తిరునాగేశ్వరం", "Thirunageswaram", "తమిళనాడు", "కుంభకోణం దగ్గర", "రాహువు", "Rahu", "రాహువుకు అంకితమైన క్షేత్రం."),
 ("కీళ్‌పెరుంపల్లం", "Keezhperumpallam", "తమిళనాడు", "పూంపుహార్ దగ్గర", "కేతువు", "Ketu", "కేతువుకు అంకితమైన క్షేత్రం."),
], "నవగ్రహాలను పూజించే తమిళనాడులోని తొమ్మిది ఆలయాల సమూహం (సంప్రదాయం)", "Nine temples in Tamil Nadu for the nine grahas (tradition)")
SHAKTI = mk("shakti18", [
 ("శాంకరీ దేవి", "Shankari Devi", "శ్రీలంక", "త్రింకోమలి (జాబితాలను బట్టి)", "శాంకరీ దేవి", "Shankari Devi", "అష్టాదశ శక్తి పీఠాలలో మొదటిది అని స్తోత్రం చెబుతుంది; నేటి ఆలయ స్థితి అనిశ్చితం."),
 ("కామాక్షి", "Kamakshi", "తమిళనాడు", "కాంచీపురం", "కామాక్షి దేవి", "Kamakshi Devi", "కాంచీపురంలోని ప్రసిద్ధ శక్తి ఆలయం."),
 ("శృంఖలా దేవి", "Shrinkhala Devi", "పశ్చిమ బెంగాల్ (జాబితాలను బట్టి)", "ప్రద్యుమ్ననగరం", "శృంఖలా దేవి", "Shrinkhala Devi", "స్థానంపై సంప్రదాయ భేదాలున్నాయి."),
 ("చాముండేశ్వరి", "Chamundeshwari", "కర్ణాటక (జాబితాలను బట్టి)", "మైసూరు / క్రౌంచ", "చాముండేశ్వరి", "Chamundeshwari", "మైసూరు చాముండి కొండ ఈ పీఠమని చాలామంది భావిస్తారు; భేదాభిప్రాయాలున్నాయి."),
 ("జోగులాంబ", "Jogulamba", "తెలంగాణ", "అలంపూర్, జోగులాంబ గద్వాల జిల్లా", "జోగులాంబ దేవి", "Jogulamba Devi", "తుంగభద్ర, కృష్ణ నదుల సంగమ సమీపంలో ఉన్న శక్తి పీఠం."),
 ("భ్రమరాంబ", "Bhramaramba", "ఆంధ్రప్రదేశ్", "శ్రీశైలం", "భ్రమరాంబ దేవి", "Bhramaramba Devi", "మల్లికార్జున జ్యోతిర్లింగంతో ఒకే ప్రాంగణంలో ఉన్న శక్తి పీఠం."),
 ("మహాలక్ష్మి", "Mahalakshmi", "మహారాష్ట్ర", "కొల్హాపూర్", "మహాలక్ష్మి", "Mahalakshmi", "కొల్హాపూర్‌లోని ప్రసిద్ధ శక్తి ఆలయం."),
 ("ఏకవీర (రేణుకా దేవి)", "Ekaveera (Renuka Devi)", "మహారాష్ట్ర", "మాహుర్, నాందేడ్ జిల్లా", "ఏకవీర / రేణుకా దేవి", "Ekaveera / Renuka Devi", "మాహుర్ రేణుకా దేవి ఆలయంగా భావించబడుతుంది."),
 ("మహాకాళి", "Mahakali", "మధ్యప్రదేశ్", "ఉజ్జయిని", "మహాకాళి (హరసిద్ధి)", "Mahakali (Harsiddhi)", "ఉజ్జయినిలోని శక్తి పీఠం."),
 ("పురుహూతిక", "Puruhutika", "ఆంధ్రప్రదేశ్", "పిఠాపురం, కాకినాడ జిల్లా", "పురుహూతిక దేవి", "Puruhutika Devi", "పిఠాపురంలోని పాదగయ క్షేత్రంలో ఉంది."),
 ("గిరిజ (బిరజా)", "Girija (Biraja)", "ఒడిశా (జాబితాలను బట్టి)", "జాజ్‌పూర్", "గిరిజ / బిరజా దేవి", "Girija / Biraja Devi", "ఒడిశాలోని శక్తి క్షేత్రం; జాబితాల్లో భేదాలున్నాయి."),
 ("మాణిక్యాంబ", "Manikyamba", "ఆంధ్రప్రదేశ్", "ద్రాక్షారామం", "మాణిక్యాంబ దేవి", "Manikyamba Devi", "పంచారామాల్లో ఒకటైన ద్రాక్షారామంలో ఉంది."),
 ("కామరూప కామాఖ్య", "Kamarupa Kamakhya", "అస్సాం", "గువాహటి, నీలాచల కొండ", "కామాఖ్య దేవి", "Kamakhya Devi", "అస్సాంలోని ప్రసిద్ధ శక్తి పీఠం."),
 ("మాధవేశ్వరి", "Madhaveshwari", "ఉత్తరప్రదేశ్", "ప్రయాగరాజ్", "మాధవేశ్వరి దేవి", "Madhaveshwari Devi", "త్రివేణి సంగమ ప్రాంతంలోని శక్తి క్షేత్రం."),
 ("జ్వాలాముఖి", "Jwalamukhi", "హిమాచల్ ప్రదేశ్", "కాంగ్రా లోయ", "జ్వాలాముఖి దేవి", "Jwalamukhi Devi", "సహజ వాయు జ్వాలలను దేవిగా పూజిస్తారు."),
 ("సర్వమంగళ", "Sarvamangala", "బిహార్", "గయ", "సర్వమంగళ (మంగళగౌరి)", "Sarvamangala (Mangala Gauri)", "గయలోని శక్తి పీఠం."),
 ("విశాలాక్షి", "Vishalakshi", "ఉత్తరప్రదేశ్", "వారణాసి", "విశాలాక్షి దేవి", "Vishalakshi Devi", "కాశీ విశ్వనాథ ఆలయ సమీపంలోని శక్తి పీఠం."),
 ("శారదా దేవి", "Sharada Devi", "జమ్మూ కశ్మీర్ (జాబితాలను బట్టి)", "కశ్మీర్", "శారదా దేవి", "Sharada Devi", "స్థలం గురించి సంప్రదాయ భేదాలున్నాయి; ప్రస్తుత పరిస్థితి వేరుగా ఉండవచ్చు."),
], "ఆదిశంకరులకు ఆపాదించే అష్టాదశ శక్తి పీఠ స్తోత్రంలోని పేర్లు; 51/108 పీఠాల జాబితాలు వేరే", "From the Ashtadasha Shakti Peetha stotra attributed to Adi Shankara; the 51/108 lists differ")
