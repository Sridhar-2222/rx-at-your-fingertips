# (id, topic, te, en, te_text, en_text, label)
T = "tradition"
PALM = [("life","జీవన రేఖ","Life line","బొటనవేలు మూలాన్ని చుట్టి వెళ్లే రేఖ. సంప్రదాయంలో ఇది శక్తి, జీవన శైలికి సూచకం — ఆయుష్షును చెప్పదు. ఇది సంప్రదాయ నమ్మకం; శాస్త్రీయ అంచనా కాదు, ఆరోగ్య సూచన కాదు.","The curve around the base of the thumb. Tradition reads it as vitality and lifestyle — not as a length of life. Traditional belief, not a scientific or health indicator."),
 ("head","శిర రేఖ","Head line","అరచేతిని అడ్డంగా దాటే రేఖ; సంప్రదాయంలో ఆలోచనా తీరుకు సూచకం. ఇది నమ్మకం మాత్రమే.","The line crossing the palm; in tradition it stands for style of thinking. Belief only."),
 ("heart","హృదయ రేఖ","Heart line","వేళ్ల కింద అడ్డంగా ఉండే రేఖ; భావోద్వేగ స్వభావానికి సూచకంగా సంప్రదాయం చెబుతుంది. నమ్మకం మాత్రమే.","The line under the fingers; tradition links it with emotional nature. Belief only."),
 ("fate","భాగ్య రేఖ","Fate line","అరచేతి మధ్యలో నిలువుగా ఉండే రేఖ (అందరికీ ఉండదు); వృత్తి దిశకు సూచకంగా సంప్రదాయం. ఇది భవిష్యత్తును నిర్ణయించదు.","A vertical line in the middle of the palm (not everyone has one); tradition links it with career direction. It does not decide the future.")]
palm = [(f"palm-{k}", "హస్త సాముద్రికం", n, e, t, x, T) for k, n, e, t, x in PALM]
MOUNTS = [("guru","గురు స్థానం","Mount of Jupiter","చూపుడు వేలు కింద; సంప్రదాయంలో నాయకత్వం, ఆకాంక్షకు సూచకం.","Under the index finger; tradition links it with leadership and ambition."),
 ("shani","శని స్థానం","Mount of Saturn","మధ్య వేలు కింద; బాధ్యత, ఏకాంతానికి సూచకం.","Under the middle finger; responsibility and solitude."),
 ("surya","సూర్య స్థానం","Mount of the Sun","ఉంగరం వేలు కింద; సృజనాత్మకతకు సూచకం.","Under the ring finger; creativity."),
 ("budha","బుధ స్థానం","Mount of Mercury","చిటికెన వేలు కింద; మాట, వ్యాపార నైపుణ్యానికి సూచకం.","Under the little finger; speech and trade skill."),
 ("shukra","శుక్ర స్థానం","Mount of Venus","బొటనవేలు మూలంలో ఉబ్బిన భాగం; ప్రేమ, కళలకు సూచకం.","The pad at the base of the thumb; love and the arts."),
 ("chandra","చంద్ర స్థానం","Mount of the Moon","అరచేతి అంచు కింది భాగం; కల్పన, భావనకు సూచకం.","The lower edge of the palm; imagination and feeling.")]
mounts = [(f"palm-mount-{k}", "హస్త సాముద్రికం", n, e, t + " ఇది సంప్రదాయ నమ్మకం మాత్రమే.", x + " Traditional belief only.", T) for k, n, e, t, x in MOUNTS]
HANDS = [("earth","భూమి చేయి","Earth hand","చతురస్ర అరచేయి, పొట్టి వేళ్లు; ఆచరణాత్మక స్వభావానికి సూచకంగా సంప్రదాయం.","Square palm, short fingers; practical nature in tradition."),
 ("air","వాయు చేయి","Air hand","చతురస్ర అరచేయి, పొడవైన వేళ్లు; మాట, ఆలోచనలకు సూచకం.","Square palm, long fingers; talk and ideas."),
 ("fire","అగ్ని చేయి","Fire hand","పొడవైన అరచేయి, పొట్టి వేళ్లు; ఉత్సాహానికి సూచకం.","Long palm, short fingers; energy."),
 ("water","జల చేయి","Water hand","పొడవైన అరచేయి, పొడవైన వేళ్లు; సున్నితత్వానికి సూచకం.","Long palm, long fingers; sensitivity.")]
hands = [(f"palm-hand-{k}", "హస్త సాముద్రికం", n, e, t + " ఇది సంప్రదాయ నమ్మకం మాత్రమే.", x + " Traditional belief only.", T) for k, n, e, t, x in HANDS]
DIRS = [("N","ఉత్తరం","North","కుబేరుడు","Kubera","సంప్రదాయంలో సంపద, అవకాశాలకు సంబంధించినది."),("NE","ఈశాన్యం","North-east","ఈశానుడు (శివుడు)","Ishana","పూజ, నీటి వనరులకు శుభమని సంప్రదాయం; తేలికగా, తెరిచి ఉంచాలని చెబుతారు."),
 ("E","తూర్పు","East","ఇంద్రుడు","Indra","సూర్యోదయ దిక్కు; ప్రవేశానికి మంచిదని సంప్రదాయం."),("SE","ఆగ్నేయం","South-east","అగ్ని","Agni","వంటగదికి సరైన స్థానమని సంప్రదాయం."),
 ("S","దక్షిణం","South","యముడు","Yama","సంప్రదాయంలో స్థిరత్వం; బరువైన నిర్మాణాలకు."),("SW","నైరుతి","South-west","నిరృతి","Nirriti","ఇంటి యజమాని పడకగదికి అనువని సంప్రదాయం."),
 ("W","పడమర","West","వరుణుడు","Varuna","సంప్రదాయంలో విద్య, భోజన గదులకు."),("NW","వాయవ్యం","North-west","వాయువు","Vayu","అతిథి గదికి, కదలికకు సంబంధించినదని సంప్రదాయం.")]
dirs = [(f"vastu-dir-{k}", "వాస్తు ప్రాథమికాలు", n, e, f"అధిపతి: {l}. {t} ఇది సంప్రదాయ వాస్తు నమ్మకం; శాస్త్రీయంగా నిరూపితం కాదు, నిర్మాణ నిబంధనలు, భద్రతను మించదు.", f"Lord: {le}. Traditional Vastu belief; not scientifically proven and never overrides building rules or safety.", T)
        for (k, n, e, l, le, t) in DIRS]
ROOMS = [("entrance","ప్రవేశ ద్వారం","Entrance","ప్రధాన ద్వారం స్పష్టంగా, శుభ్రంగా, వెలుతురుతో ఉండాలని సంప్రదాయం చెబుతుంది. ఉత్తరం, తూర్పు, ఈశాన్యాలు శుభమని చెబుతారు."),
 ("kitchen","వంటగది","Kitchen","ఆగ్నేయ మూల అనువని సంప్రదాయం; గాలి, పొగ బయటకు పోయేలా ఉండటం భద్రత పరంగా అవసరం."),
 ("bedroom","పడకగది","Bedroom","నైరుతిలో ఇంటి పెద్దకు, వాయవ్యంలో అతిథికి అనువని సంప్రదాయం; గాలి, వెలుతురు ముఖ్యం."),
 ("puja","పూజ గది","Puja room","ఈశాన్యం అనువని సంప్రదాయం; శుభ్రంగా, ప్రశాంతంగా ఉంచాలి."),
 ("shop","వ్యాపార స్థలం","Business premises","యజమాని కూర్చునే చోట ఉత్తరం/తూర్పు చూస్తూ ఉండాలని సంప్రదాయం; నగదు పెట్టె ఉత్తరంలో ఉంచే ఆచారం ఉంది. వ్యాపార ఫలితాలకు ఇవి హామీ కావు.")]
EN_ROOM = {"entrance":"Tradition says the main entrance should be clear, clean and lit; north, east and north-east are held auspicious.",
 "kitchen":"Tradition prefers the south-east corner; good ventilation and smoke outlet are a safety need anyway.",
 "bedroom":"Tradition places the head of the house in the south-west and a guest in the north-west; air and light matter.",
 "puja":"Tradition prefers the north-east; keep it clean and calm.",
 "shop":"Tradition has the owner seat facing north or east and a cash box in the north; none of this guarantees business results."}
rooms = [(f"vastu-room-{k}", "వాస్తు ప్రాథమికాలు", n, e, t + " ఇది సంప్రదాయ నమ్మకం మాత్రమే.", EN_ROOM[k] + " Traditional belief only.", T) for k, n, e, t in ROOMS]
ELEMS = [("earth","పృథ్వి","Earth (Prithvi)","స్థిరత్వం, ఆధారం; వాస్తులో నైరుతితో అనుసంధానం."),("water","జలం","Water (Jala)","నీటి వనరులు ఈశాన్యంలో ఉండాలని సంప్రదాయం."),
 ("fire","అగ్ని","Fire (Agni)","ఆగ్నేయ దిక్కు; వంట, దీపం."),("air","వాయువు","Air (Vayu)","వాయవ్య దిక్కు; గాలి ప్రసరణ."),("space","ఆకాశం","Space (Akasha)","ఇంటి మధ్య భాగం తెరిచి ఉంచాలని సంప్రదాయం (బ్రహ్మస్థానం).")]
EN_EL = {"earth":"Stability and support; linked with the south-west in Vastu.","water":"Tradition places water sources in the north-east.","fire":"The south-east; cooking and the lamp.","air":"The north-west; air flow.","space":"Tradition keeps the centre of the house open (Brahmasthana)."}
elems = [(f"vastu-elem-{k}", "వాస్తు ప్రాథమికాలు", n, e, t + " ఇది సంప్రదాయ నమ్మకం.", EN_EL[k] + " Traditional belief.", T) for k, n, e, t in ELEMS]
HINDU = [
 ("gita-yogas","భగవద్గీత — మూడు మార్గాలు","Bhagavad Gita — three paths","భగవద్గీత మహాభారత భీష్మ పర్వంలో ఉంది; 18 అధ్యాయాలు, సుమారు 700 శ్లోకాలు. కృష్ణుడు అర్జునునికి కర్మ యోగం (ఫలాపేక్ష లేని కర్తవ్యం), జ్ఞాన యోగం, భక్తి యోగాలను బోధించాడని సంప్రదాయం. 'కర్మణ్యేవాధికారస్తే' (2.47) ప్రసిద్ధ శ్లోకం.","The Gita is part of the Bhishma Parva of the Mahabharata: 18 chapters, about 700 verses. Tradition says Krishna taught Arjuna karma yoga (duty without attachment to results), jnana yoga and bhakti yoga. Verse 2.47 is the best known.","tradition"),
 ("ramayana-kandas","రామాయణం — ఏడు కాండలు","Ramayana — seven kandas","వాల్మీకి రామాయణంలో ఏడు కాండలు: బాల, అయోధ్య, అరణ్య, కిష్కింధ, సుందర, యుద్ధ, ఉత్తర. సుమారు 24,000 శ్లోకాలు ఉన్నాయని సంప్రదాయం.","Valmiki's Ramayana has seven kandas: Bala, Ayodhya, Aranya, Kishkindha, Sundara, Yuddha and Uttara; tradition counts about 24,000 verses.","tradition"),
 ("mahabharata-parvas","మహాభారతం — 18 పర్వాలు","Mahabharata — 18 parvas","వ్యాసునికి ఆపాదించే మహాభారతంలో 18 పర్వాలు ఉన్నాయి (ఆది నుంచి స్వర్గారోహణ వరకు). ఇది ప్రపంచంలో అతి పొడవైన ఇతిహాసాల్లో ఒకటి.","The Mahabharata, attributed to Vyasa, has 18 parvas (from Adi to Svargarohana) and is among the longest epics in the world.","tradition"),
 ("purusharthas","పురుషార్థాలు","The four aims of life","ధర్మం, అర్థం, కామం, మోక్షం — జీవితానికి నాలుగు లక్ష్యాలు; ధర్మం వాటికి ఆధారం.","Dharma, artha, kama and moksha are the four aims of life, with dharma as their base.","tradition"),
 ("ashtanga-yoga","పతంజలి అష్టాంగ యోగం","Patanjali's eight limbs","యమ, నియమ, ఆసన, ప్రాణాయామ, ప్రత్యాహార, ధారణ, ధ్యాన, సమాధి — యోగసూత్రాల్లో చెప్పిన ఎనిమిది అంగాలు. ఇది ఆరోగ్య చికిత్స కాదు; ఆరోగ్య సమస్యలకు వైద్యుని సంప్రదించండి.","Yama, niyama, asana, pranayama, pratyahara, dharana, dhyana and samadhi — the eight limbs in the Yoga Sutras. This is not medical treatment; consult a doctor for health problems.","tradition"),
 ("panchatantra","పంచతంత్రం","Panchatantra","విష్ణు శర్మ రచనగా సంప్రదాయం చెప్పే జంతు కథల సంకలనం; ఐదు భాగాలు (తంత్రాలు). రాజకుమారులకు నీతి, లోకజ్ఞానం నేర్పేందుకు చెప్పినట్లు ప్రతీతి.","A collection of animal fables attributed by tradition to Vishnu Sharma, in five parts (tantras), said to teach princes ethics and worldly wisdom.","tradition"),
 ("dasha-avatara","దశావతారాలు","The ten avataras","మత్స్య, కూర్మ, వరాహ, నరసింహ, వామన, పరశురామ, రామ, కృష్ణ, బుద్ధ (లేదా బలరామ), కల్కి — విష్ణువు అవతారాలుగా సంప్రదాయం చెబుతుంది; జాబితాలో భేదాలున్నాయి.","Matsya, Kurma, Varaha, Narasimha, Vamana, Parashurama, Rama, Krishna, Buddha (or Balarama) and Kalki are named by tradition as Vishnu's avataras; lists differ.","tradition"),
 ("daana","దానం, సేవ","Charity and service","అన్నదానం, విద్యాదానం, వస్త్రదానం వంటి దానాలను సంప్రదాయం ప్రశంసిస్తుంది; శక్తికి తగినట్లుగా, శ్రద్ధతో ఇవ్వాలని చెబుతారు. అప్పు చేసి దానం చేయమని ఏ సంప్రదాయమూ చెప్పదు.","Tradition praises annadana, vidyadana and clothing gifts, to be given within one's means and with care. No tradition asks anyone to go into debt to give.","tradition"),
 ("astronomy-trad","భారతీయ ఖగోళ శాస్త్ర సంప్రదాయం","Indian astronomical tradition","ఆర్యభటుడు (5వ శతాబ్దం), వరాహమిహిరుడు, బ్రహ్మగుప్తుడు వంటి ఖగోళ శాస్త్రవేత్తలు గ్రహ గతులు, గ్రహణాలను లెక్కించారని చరిత్ర చెబుతుంది. ఖగోళ శాస్త్రం (శాస్త్రీయం), జ్యోతిష్య నమ్మకాలు (సంప్రదాయం) వేర్వేరు.","History records astronomers such as Aryabhata (5th century), Varahamihira and Brahmagupta who calculated planetary motion and eclipses. Astronomy (science) and astrological belief (tradition) are different things.","history"),
 ("festival-rule","పండుగల తిథి నియమం","Why festival dates move","చాంద్రమాన తిథుల ప్రకారం పండుగలు నిర్ణయమవుతాయి కాబట్టి సౌర క్యాలెండర్‌లో తేదీలు ఏటా మారతాయి. ఈ సంవత్సరం తేదీ కోసం ధృవీకరించిన పంచాంగం చూడండి.","Festivals follow lunar tithis, so their dates shift each year on the solar calendar. Check a verified panchangam for this year's date.","science"),
 ("guru-parampara","గురు పరంపర","Guru tradition","గురు-శిష్య పరంపరలో జ్ఞానం మౌఖికంగా, ఆచరణ ద్వారా అందింది. ఆదిశంకరులు, రామానుజులు, మధ్వులు వంటి ఆచార్యులు వేర్వేరు వేదాంత మార్గాలు (అద్వైతం, విశిష్టాద్వైతం, ద్వైతం) బోధించారు.","Knowledge passed down orally and by practice through guru-disciple lines. Acharyas such as Adi Shankara, Ramanuja and Madhva taught different Vedanta paths (Advaita, Vishishtadvaita, Dvaita).","history"),
]
hindu = [(f"hk-{k}", "హిందూ/సనాతన జ్ఞానం", n, e, t, x, l) for k, n, e, t, x, l in HINDU]
PALM_ALL = palm + mounts + hands
VASTU_ALL = dirs + rooms + elems
