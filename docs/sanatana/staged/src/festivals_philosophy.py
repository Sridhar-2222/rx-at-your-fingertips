import json
# (id, category, te name, en name, te summary, en summary)
F = [
("ugadi","festival","ఉగాది","Ugadi","తెలుగు వారి నూతన సంవత్సర పండుగ. చైత్ర శుద్ధ పాడ్యమి నాడు జరుపుకుంటారు. ఆరు రుచుల ఉగాది పచ్చడి జీవితంలోని సుఖదుఃఖాలకు ప్రతీక.","The Telugu (and Kannada) new year, observed on the first day of the bright half of Chaitra. The six-taste Ugadi pachadi stands for the mix of joys and sorrows in life."),
("rama-navami","festival","శ్రీరామ నవమి","Sri Rama Navami","శ్రీరాముని జన్మదినంగా చైత్ర శుద్ధ నవమి నాడు జరుపుకుంటారు. భద్రాచలంలో సీతారామ కల్యాణం ప్రసిద్ధి.","Observed on the ninth day of the bright half of Chaitra as the birthday of Sri Rama. The Sita-Rama kalyanam at Bhadrachalam is widely known."),
("hanuman-jayanti","festival","హనుమాన్ జయంతి","Hanuman Jayanti","హనుమంతుని జన్మదినంగా భక్తులు జరుపుకుంటారు. తేదీ ప్రాంతాన్ని బట్టి మారుతుంది.","Devotees mark it as the birth of Hanuman. The date differs by region and calendar."),
("akshaya-tritiya","festival","అక్షయ తృతీయ","Akshaya Tritiya","వైశాఖ శుద్ధ తదియ నాడు వచ్చే శుభదినం. ఈ రోజు చేసిన దానధర్మాలు తరగని ఫలమిస్తాయని సంప్రదాయ నమ్మకం.","An auspicious day on the third of the bright half of Vaishakha. Tradition holds that charity given on this day yields lasting merit."),
("guru-purnima","festival","గురు పూర్ణిమ","Guru Purnima","ఆషాఢ పూర్ణిమ నాడు గురువులను, వ్యాస మహర్షిని స్మరించి గౌరవించే రోజు.","The full moon of Ashadha, a day to honour teachers and to remember the sage Vyasa."),
("varalakshmi-vratam","festival","వరలక్ష్మీ వ్రతం","Varalakshmi Vratam","శ్రావణ మాసంలో పౌర్ణమికి ముందు వచ్చే శుక్రవారం నాడు మహిళలు లక్ష్మీదేవిని పూజించే వ్రతం.","A vow in which women worship Goddess Lakshmi on the Friday before the full moon in the month of Shravana."),
("raksha-bandhan","festival","రాఖీ పౌర్ణమి","Raksha Bandhan","శ్రావణ పూర్ణిమ నాడు సోదరీసోదరుల అనుబంధాన్ని రాఖీ కట్టి జరుపుకునే పండుగ.","On the Shravana full moon, siblings celebrate their bond by tying a rakhi."),
("janmashtami","festival","కృష్ణాష్టమి","Krishna Janmashtami","శ్రావణ బహుళ అష్టమి నాడు శ్రీకృష్ణుని జన్మదినంగా జరుపుకుంటారు.","Observed on the eighth of the dark half of Shravana as the birthday of Sri Krishna."),
("vinayaka-chaturthi","festival","వినాయక చవితి","Vinayaka Chaturthi","భాద్రపద శుద్ధ చవితి నాడు గణపతి విగ్రహాన్ని పూజించి కొన్ని రోజుల తర్వాత నిమజ్జనం చేస్తారు.","On the fourth of the bright half of Bhadrapada, an image of Ganesha is worshipped and later immersed."),
("navaratri-dasara","festival","దసరా నవరాత్రులు","Navaratri and Dasara","ఆశ్వయుజ మాసంలో తొమ్మిది రోజులు అమ్మవారిని, పదవ రోజు విజయదశమిని జరుపుకుంటారు. తెలంగాణలో బతుకమ్మ కూడా ఈ సమయంలోనే.","Nine nights of worship of the Goddess in Ashvina, followed by Vijayadashami on the tenth day. In Telangana, Bathukamma falls in the same season."),
("bathukamma","festival","బతుకమ్మ","Bathukamma","తెలంగాణలో మహిళలు పూలను పేర్చి గౌరమ్మను కొలుస్తూ ఆడుకునే పూల పండుగ.","A Telangana flower festival in which women stack flowers and sing around them, honouring Goddess Gauramma."),
("deepavali","festival","దీపావళి","Deepavali","దీపాల పండుగ. చీకటిపై వెలుగు విజయానికి ప్రతీకగా ఇళ్లలో దీపాలు వెలిగిస్తారు. కథనాలు ప్రాంతాన్ని బట్టి మారుతాయి.","The festival of lights, marking the victory of light over darkness. The stories told differ by region."),
("karthika-purnima","festival","కార్తీక పౌర్ణమి","Karthika Purnima","కార్తీక మాసంలో శివాలయాల్లో దీపారాధన, నదీ స్నానం ప్రత్యేకం.","In the month of Karthika, lamp offerings at Shiva temples and river bathing are customary."),
("vaikuntha-ekadashi","festival","వైకుంఠ ఏకాదశి","Vaikuntha Ekadashi","విష్ణు ఆలయాల్లో ఉత్తర ద్వారం గుండా దర్శనం చేసుకునే ముక్కోటి ఏకాదశి.","Also called Mukkoti Ekadashi, when devotees at Vishnu temples pass through the northern gate for darshan."),
("makara-sankranti","festival","మకర సంక్రాంతి","Makara Sankranti","సూర్యుడు మకర రాశిలోకి ప్రవేశించే రోజు. తెలుగు రాష్ట్రాల్లో భోగి, సంక్రాంతి, కనుమగా మూడు రోజులు జరుపుకుంటారు.","The day the sun enters Capricorn. In the Telugu states it is a three-day celebration of Bhogi, Sankranti and Kanuma."),
("maha-shivaratri","festival","మహా శివరాత్రి","Maha Shivaratri","మాఘ బహుళ చతుర్దశి రాత్రి శివారాధన, ఉపవాసం, జాగరణతో జరుపుకుంటారు.","Observed on the night of the fourteenth of the dark half of Magha with worship of Shiva, fasting and a night vigil."),
("holi","festival","హోళీ","Holi","ఫాల్గుణ పూర్ణిమ సమయంలో రంగులు చల్లుకుంటూ జరుపుకునే వసంత పండుగ.","A spring festival around the Phalguna full moon, celebrated by throwing colours."),
("bonalu","festival","బోనాలు","Bonalu","ఆషాఢ మాసంలో తెలంగాణలో గ్రామ దేవతలైన మహంకాళి అమ్మవారికి భోజన నైవేద్యం (బోనం) సమర్పించే పండుగ.","A Telangana festival in Ashadha when offerings of cooked food (bonam) are made to the Goddess, notably Mahankali."),
("purusharthas","philosophy","పురుషార్థాలు","The four purusharthas","ధర్మం, అర్థం, కామం, మోక్షం — జీవితంలో మనిషి సాధించదగిన నాలుగు లక్ష్యాలుగా సంప్రదాయం చెబుతుంది.","Dharma, artha, kama and moksha: tradition names these as the four aims of human life."),
("ashramas","philosophy","ఆశ్రమ ధర్మాలు","The four ashramas","బ్రహ్మచర్యం, గృహస్థం, వానప్రస్థం, సన్యాసం — జీవిత దశలుగా సంప్రదాయ విభజన.","Brahmacharya, grihastha, vanaprastha and sannyasa: the traditional division of life into stages."),
("karma","philosophy","కర్మ సిద్ధాంతం","Karma","చేసిన పనులకు తగిన ఫలితం ఉంటుందనే భావన. వివరణ మతాన్ని, సంప్రదాయాన్ని బట్టి మారుతుంది.","The idea that actions bring corresponding results. Interpretations vary between schools."),
("dharma","philosophy","ధర్మం","Dharma","నీతి, కర్తవ్యం, సమాజ సమతుల్యతను సూచించే విస్తృత భావన. ఒకే అనువాదం లేదు.","A broad idea covering right conduct, duty and order; it has no single translation."),
("moksha","philosophy","మోక్షం","Moksha","జన్మ మరణ చక్రం నుంచి విముక్తి అనే లక్ష్యం. దాని స్వరూపంపై వేర్వేరు దర్శనాలకు వేర్వేరు అభిప్రాయాలు ఉన్నాయి.","Liberation from the cycle of birth and death. Different schools describe its nature differently."),
("three-gunas","philosophy","త్రిగుణాలు","The three gunas","సత్త్వ, రజస్, తమస్ — ప్రకృతి లక్షణాలుగా సాంఖ్య, గీతా సంప్రదాయాలు చెబుతాయి.","Sattva, rajas and tamas: qualities of nature as described in the Samkhya and Gita traditions."),
("vedanta-schools","philosophy","వేదాంత శాఖలు","Vedanta schools","అద్వైతం (శంకరాచార్యులు), విశిష్టాద్వైతం (రామానుజాచార్యులు), ద్వైతం (మధ్వాచార్యులు) — ప్రధాన వ్యాఖ్యాన సంప్రదాయాలు.","Advaita (Shankara), Vishishtadvaita (Ramanuja) and Dvaita (Madhva): the main interpretive traditions."),
("yoga-paths","philosophy","యోగ మార్గాలు","Paths of yoga","భక్తి, జ్ఞాన, కర్మ, రాజ యోగాలు — భగవద్గీత మరియు యోగ సంప్రదాయాలలో చెప్పబడిన మార్గాలు.","Bhakti, jnana, karma and raja yoga: paths described in the Bhagavad Gita and yoga traditions."),
]
recs=[]
for id_,cat,te,en,ts,es in F:
    recs.append(dict(id=f"{cat}-{id_}",section="sanatana-knowledge",category=cat,kind="overview",te=dict(name=te,summary=ts),en=dict(name=en,summary=es),
      source="Common traditional accounts; original summary written for this library",verification="unverified",visibility="hidden",links=[],references=[],
      provenance=dict(method="Original summary written by the AI agent from general knowledge",sources_fetched=[],accessed=None,rights="Own words; no third-party text copied",human_review=None),
      uncertainty="Overview only. Festival dates are not given: they follow the lunar calendar and differ by region and year; confirm with a panchangam or the temple."))
json.dump(recs,open("records-festivals-philosophy.json","w"),ensure_ascii=False,indent=1)
print(len(recs),sum(1 for r in recs if r['category']=='festival'))
