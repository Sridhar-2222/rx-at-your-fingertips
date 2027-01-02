# Jeevanam staged records. Labelled as traditional belief where needed. (id, topic, te_name, en_name, te_text, en_text, label)
# label: "tradition" (belief, not scientific prediction) | "science" | "history"
RASHI = [("మేషం","Mesha (Aries)","అగ్ని","కుజుడు (అంగారకుడు)","Fire","Mars"),("వృషభం","Vrishabha (Taurus)","భూమి","శుక్రుడు","Earth","Venus"),
 ("మిథునం","Mithuna (Gemini)","వాయువు","బుధుడు","Air","Mercury"),("కర్కాటకం","Karkataka (Cancer)","జలం","చంద్రుడు","Water","Moon"),
 ("సింహం","Simha (Leo)","అగ్ని","సూర్యుడు","Fire","Sun"),("కన్య","Kanya (Virgo)","భూమి","బుధుడు","Earth","Mercury"),
 ("తుల","Tula (Libra)","వాయువు","శుక్రుడు","Air","Venus"),("వృశ్చికం","Vrishchika (Scorpio)","జలం","కుజుడు","Water","Mars"),
 ("ధనుస్సు","Dhanus (Sagittarius)","అగ్ని","గురువు (బృహస్పతి)","Fire","Jupiter"),("మకరం","Makara (Capricorn)","భూమి","శని","Earth","Saturn"),
 ("కుంభం","Kumbha (Aquarius)","వాయువు","శని","Air","Saturn"),("మీనం","Meena (Pisces)","జలం","గురువు (బృహస్పతి)","Water","Jupiter")]
rashi = [(f"rashi-{i}", "జ్యోతిష్య ప్రాథమికాలు", n, e,
  f"{n} రాశి రాశిచక్రంలో {i}వది. సంప్రదాయంలో దీని తత్త్వం {t}, అధిపతి {a}. ఇది సంప్రదాయ నమ్మకం మాత్రమే; శాస్త్రీయ అంచనా కాదు.",
  f"{e} is sign {i} of 12 in the zodiac. Tradition assigns it the element {te} and the ruler {ae}. This is traditional belief, not a scientific prediction.", "tradition")
  for i, (n, e, t, a, te, ae) in enumerate(RASHI, 1)]
GRAHA = [("సూర్యుడు","Surya (Sun)","ఆదివారం","ఆత్మ, తండ్రి, అధికారానికి సూచకంగా సంప్రదాయం","soul, father and authority in tradition"),
 ("చంద్రుడు","Chandra (Moon)","సోమవారం","మనస్సు, తల్లికి సూచకం","mind and mother"),("కుజుడు","Mangala (Mars)","మంగళవారం","ధైర్యం, శక్తికి సూచకం","courage and energy"),
 ("బుధుడు","Budha (Mercury)","బుధవారం","తెలివి, మాటకు సూచకం","intellect and speech"),("గురువు","Guru (Jupiter)","గురువారం","జ్ఞానం, ధర్మానికి సూచకం","wisdom and dharma"),
 ("శుక్రుడు","Shukra (Venus)","శుక్రవారం","కళలు, సౌఖ్యానికి సూచకం","arts and comfort"),("శని","Shani (Saturn)","శనివారం","క్రమశిక్షణ, శ్రమకు సూచకం","discipline and labour"),
 ("రాహువు","Rahu","—","చంద్ర కక్ష్య ఖండన బిందువు (ఉత్తరం); ఛాయా గ్రహం","north lunar node; a shadow graha"),("కేతువు","Ketu","—","చంద్ర కక్ష్య ఖండన బిందువు (దక్షిణం); ఛాయా గ్రహం","south lunar node; a shadow graha")]
DAY_EN = {'ఆదివారం':'Sunday','సోమవారం':'Monday','మంగళవారం':'Tuesday','బుధవారం':'Wednesday','గురువారం':'Thursday','శుక్రవారం':'Friday','శనివారం':'Saturday','—':'—'}
graha = [(f"graha-{i}", "జ్యోతిష్య ప్రాథమికాలు", n, e,
  f"నవగ్రహాల్లో {n} ఒకటి. {('వారం: '+v+'. ') if v!='—' else ''}సంప్రదాయంలో {s}. నవగ్రహాలు ఖగోళంలో నిజమైన వస్తువులు (రాహు-కేతువులు గణిత బిందువులు); వాటి ఫలితాల నమ్మకాలు సంప్రదాయం మాత్రమే.",
  f"{e} is one of the nine grahas. {('Day: '+DAY_EN[v]+'. ') if v!='—' else ''}In tradition it signifies {se}. Rahu and Ketu are mathematical points, not bodies; claims about effects are traditional belief only.", "tradition")
  for i, (n, e, v, s, se) in enumerate(GRAHA, 1)]
NAK = [("అశ్విని","Ashwini"),("భరణి","Bharani"),("కృత్తిక","Krittika"),("రోహిణి","Rohini"),("మృగశిర","Mrigashira"),("ఆర్ద్ర","Ardra"),("పునర్వసు","Punarvasu"),
 ("పుష్యమి","Pushya"),("ఆశ్లేష","Ashlesha"),("మఘ","Magha"),("పూర్వ ఫల్గుణి","Purva Phalguni"),("ఉత్తర ఫల్గుణి","Uttara Phalguni"),("హస్త","Hasta"),
 ("చిత్త","Chitra"),("స్వాతి","Swati"),("విశాఖ","Vishakha"),("అనూరాధ","Anuradha"),("జ్యేష్ఠ","Jyeshtha"),("మూల","Mula"),("పూర్వాషాఢ","Purva Ashadha"),
 ("ఉత్తరాషాఢ","Uttara Ashadha"),("శ్రవణం","Shravana"),("ధనిష్ఠ","Dhanishtha"),("శతభిషం","Shatabhisha"),("పూర్వాభాద్ర","Purva Bhadrapada"),
 ("ఉత్తరాభాద్ర","Uttara Bhadrapada"),("రేవతి","Revati")]
nak = [(f"nakshatra-{i}", "జ్యోతిష్య ప్రాథమికాలు", n, e,
  f"{n} 27 నక్షత్రాలలో {i}వది. చంద్రుడు ఆకాశంలో తిరిగే మార్గం 27 సమాన భాగాలుగా విభజించబడింది (ఒక్కొక్కటి 13°20′); చంద్రుడు ఏ భాగంలో ఉన్నాడో దాన్ని ఆ రోజు నక్షత్రం అంటారు. వ్యక్తిగత ఫలితాల గురించిన నమ్మకాలు సంప్రదాయం మాత్రమే.",
  f"{e} is nakshatra {i} of 27. The Moon's path is divided into 27 equal parts (13°20′ each); the part the Moon is in is that day's nakshatra. Claims about personal outcomes are traditional belief only.", "tradition")
  for i, (n, e) in enumerate(NAK, 1)]
CONCEPT = [
 ("bhava", "భావాలు (12 ఇళ్ళు)", "The 12 bhavas (houses)", "జన్మ కుండలిలో ఆకాశాన్ని 12 భావాలుగా విభజిస్తారు; ప్రతి భావం జీవితంలోని ఒక రంగానికి (శరీరం, ధనం, సోదరులు, గృహం, విద్య, ఆరోగ్యం, వివాహం, ఆయుష్షు, ధర్మం, వృత్తి, లాభం, వ్యయం) సంబంధించినదని సంప్రదాయం. ఇది నమ్మకం మాత్రమే.", "A birth chart divides the sky into 12 bhavas, each tied by tradition to an area of life (self, wealth, siblings, home, learning, health, marriage, longevity, dharma, career, gains, expenses). Belief only.", "tradition"),
 ("lagna", "లగ్నం", "Lagna (ascendant)", "ఒక సమయంలో తూర్పు దిగంతంపై ఉదయిస్తున్న రాశిని లగ్నం అంటారు. ఇది సుమారు రెండు గంటలకు ఒక రాశి చొప్పున మారుతుంది. లగ్నం ఖగోళంగా లెక్కించగలిగేది; దాని ఫలాల నమ్మకాలు సంప్రదాయం.", "Lagna is the sign rising on the eastern horizon at a moment; it changes about every two hours. It can be calculated astronomically; beliefs about its effects are traditional.", "tradition"),
 ("dasha", "దశ", "Dasha (planetary period)", "విమ్శోత్తరి దశా పద్ధతిలో జీవితం 120 ఏళ్ల చక్రంగా గ్రహాల కాలాలుగా విభజించబడుతుంది. ఇది ఒక సంప్రదాయ గణన పద్ధతి; శాస్త్రీయ అంచనా కాదు.", "In the Vimshottari system life is divided into a 120-year cycle of planetary periods. It is a traditional calculation method, not a scientific forecast.", "tradition"),
 ("gochara", "గోచారం (సంచారం)", "Transit (gochara)", "గ్రహాలు ఆకాశంలో కదులుతూ రాశులను దాటడాన్ని గోచారం అంటారు. గ్రహ స్థానాలు ఖగోళ గణితంతో తెలుస్తాయి; వాటి ఫలాలు సంప్రదాయ నమ్మకం.", "Transit is the planets' movement through the signs. Positions are astronomical facts; the claimed effects are traditional belief.", "tradition"),
 ("panchangam", "పంచాంగం", "Panchangam", "పంచాంగం అంటే ఐదు అంగాలు: తిథి, వారం, నక్షత్రం, యోగం, కరణం. ఇవి సూర్యచంద్రుల స్థానాల నుంచి గణించే క్యాలెండర్ భాగాలు; పండుగలు, ముహూర్తాల నిర్ణయానికి సంప్రదాయంలో వాడతారు. ఏ రోజు విలువలనైనా ఇక్కడ ఇవ్వము — గణన ధృవీకరించిన తరువాతే.", "Panchangam means five limbs: tithi, vara, nakshatra, yoga, karana — calendar parts computed from sun and moon positions, used in tradition to fix festivals and muhurtas. No daily value is given here until a calculation is verified.", "science"),
 ("tithi", "తిథి", "Tithi", "చంద్రుడు సూర్యుని నుంచి 12° దూరం పెరగడానికి పట్టే సమయం ఒక తిథి; నెలలో 30 తిథులు (శుక్ల, కృష్ణ పక్షాలు 15 చొప్పున). తిథి నిడివి 19–26 గంటల మధ్య మారుతుంది.", "A tithi is the time the Moon takes to gain 12° on the Sun; there are 30 in a month (15 each in the bright and dark fortnights). A tithi lasts roughly 19–26 hours.", "science"),
 ("yoga", "యోగం", "Yoga (panchangam)", "సూర్యచంద్రుల రేఖాంశాల మొత్తం 13°20′ పెరిగేందుకు పట్టే కాలం ఒక యోగం; మొత్తం 27 యోగాలు ఉన్నాయి.", "A yoga is the period for the sum of the Sun's and Moon's longitudes to increase by 13°20′; there are 27 yogas.", "science"),
 ("karana", "కరణం", "Karana", "ఒక తిథిలో సగభాగం ఒక కరణం; నెలలో 60 కరణాలు, 11 రకాలు (4 స్థిర, 7 చర).", "A karana is half a tithi; there are 60 in a month, of 11 kinds (4 fixed, 7 moving).", "science"),
 ("muhurta", "ముహూర్తం", "Muhurta", "ముహూర్తం అంటే సుమారు 48 నిమిషాల కాలం (పగలు/రాత్రిని 15 భాగాలు చేసినప్పుడు వేరుగా ఉంటుంది). సంప్రదాయంలో శుభ కార్యాలకు మంచి సమయాన్ని పంచాంగం ఆధారంగా పండితులు నిర్ణయిస్తారు (ఇది నమ్మకం). ఇక్కడ ఎవరికీ తేదీ నిర్ణయించము.", "A muhurta is a span of about 48 minutes (day and night are split into 15 parts, so actual length varies). In tradition, scholars choose auspicious times from the panchangam (belief). No personal date is fixed here.", "tradition"),
]
concept = [(f"jy-{k}", "జ్యోతిష్య ప్రాథమికాలు", n, e, t, x, l) for k, n, e, t, x, l in CONCEPT]
ASTRO = rashi + graha + nak + concept
