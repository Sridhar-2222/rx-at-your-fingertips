# 12 bhavas individually, and the five fingers (palmistry). (id, topic, te, en, te_text, en_text, label). All traditional belief.
BH = [("తనుభావం (1వ భావం)","1st bhava — Tanu (self)","లగ్నం; శరీరం, స్వభావం, వ్యక్తిత్వం","the lagna; body, temperament, personality"),
 ("ధనభావం (2వ భావం)","2nd bhava — Dhana (wealth)","కుటుంబం, మాట, సంపద","family, speech, resources"),
 ("సహజభావం (3వ భావం)","3rd bhava — Sahaja (siblings)","తోబుట్టువులు, ధైర్యం, ప్రయత్నం","siblings, courage, effort"),
 ("సుఖభావం (4వ భావం)","4th bhava — Sukha (home)","ఇల్లు, తల్లి, సుఖం, వాహనం","home, mother, comfort, vehicles"),
 ("పుత్రభావం (5వ భావం)","5th bhava — Putra (children)","సంతానం, విద్య, సృజనాత్మకత","children, learning, creativity"),
 ("శత్రుభావం (6వ భావం)","6th bhava — Shatru (obstacles)","అడ్డంకులు, సేవ, రోజువారీ శ్రమ","obstacles, service, daily work"),
 ("కళత్రభావం (7వ భావం)","7th bhava — Kalatra (partnership)","వివాహం, భాగస్వామ్యం","marriage and partnerships"),
 ("ఆయుర్భావం (8వ భావం)","8th bhava — Ayu (transformation)","మార్పులు, రహస్యాలు, పరిశోధన","change, hidden matters, research"),
 ("భాగ్యభావం (9వ భావం)","9th bhava — Bhagya (dharma)","ధర్మం, గురువు, ప్రయాణాలు, అదృష్టం (సంప్రదాయం)","dharma, teachers, long journeys, fortune (tradition)"),
 ("కర్మభావం (10వ భావం)","10th bhava — Karma (career)","వృత్తి, కీర్తి, కర్తవ్యం","career, standing, duty"),
 ("లాభభావం (11వ భావం)","11th bhava — Labha (gains)","ఆదాయ మార్గాలు, స్నేహితులు, ఆశయాలు","income routes, friends, aspirations"),
 ("వ్యయభావం (12వ భావం)","12th bhava — Vyaya (letting go)","ఖర్చు, ఏకాంతం, దూర ప్రదేశాలు, ఆధ్యాత్మికత","expenses, solitude, distant places, spirituality")]
bhava = [(f"jy-bhava-{i}", "జ్యోతిష్య ప్రాథమికాలు", n, e,
  f"జన్మ కుండలిలోని 12 భావాలలో ఇది {i}వది. సంప్రదాయంలో ఇది {t} వంటి జీవిత రంగాలకు సంబంధించినది. భావాలు కుండలిలో ఆకాశాన్ని విభజించే లెక్క మాత్రమే; ఫలితాల గురించిన మాటలు సంప్రదాయ నమ్మకం, శాస్త్రీయ అంచనా కాదు.",
  f"This is bhava {i} of the 12 in a birth chart. Tradition links it with areas of life such as {te}. Bhavas are only a way of dividing the chart; statements about outcomes are traditional belief, not a scientific prediction.", "tradition")
  for i, (n, e, t, te) in enumerate(BH, 1)]
FING = [("thumb","బొటనవేలు","Thumb","సంకల్పం, తర్కానికి సూచకంగా సంప్రదాయం","will and reasoning in tradition"),
 ("index","చూపుడు వేలు","Index finger (Jupiter)","నాయకత్వ లక్షణాలకు సూచకం; గురు స్థానంతో సంబంధం","leadership; tied to the Mount of Jupiter"),
 ("middle","మధ్య వేలు","Middle finger (Saturn)","బాధ్యతా భావానికి సూచకం; శని స్థానంతో సంబంధం","sense of responsibility; tied to the Mount of Saturn"),
 ("ring","ఉంగరం వేలు","Ring finger (Sun)","సృజనాత్మకతకు సూచకం; సూర్య స్థానంతో సంబంధం","creativity; tied to the Mount of the Sun"),
 ("little","చిటికెన వేలు","Little finger (Mercury)","మాట, సంభాషణకు సూచకం; బుధ స్థానంతో సంబంధం","speech and communication; tied to the Mount of Mercury")]
fingers = [(f"palm-finger-{k}", "హస్త సాముద్రికం", n, e, f"సామ్ద్రికంలో {n}: {t}. పొడవు, ఆకారం వ్యక్తిత్వాన్ని నిర్ణయించవు; ఇది సంప్రదాయ నమ్మకం మాత్రమే.".replace("సామ్ద్రికంలో","సాముద్రికంలో"),
  f"In palmistry the {e[0].lower()+e[1:].replace('(jupiter)','(Jupiter)')} is read as: {te}. Length or shape does not decide a person's character; this is traditional belief only.", "tradition") for k, n, e, t, te in FING]
