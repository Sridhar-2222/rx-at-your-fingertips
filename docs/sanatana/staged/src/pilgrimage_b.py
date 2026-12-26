# (id, group, te, en, state, place, deity_te, deity_en, summary_te, summary_en, sig_te, sig_en, kind)
EN = {
 "pancharama": ["One of the Pancharamas, on the Krishna river.", "One of the Pancharamas; Manikyamba is counted among the eighteen Maha Shakti Peethas.", "One of the Pancharamas; tradition links it with the Moon.", "One of the Pancharamas; tradition says Sri Rama installed the linga.", "One of the Pancharamas, with a temple of the Eastern Chalukya Bhima period."],
 "panchabhuta": ["Held as the Earth shrine among the Pancha Bhuta lingas.", "The Water shrine; people say water wells up in the sanctum.", "The Fire shrine; there is a custom of walking around the Arunachala hill.", "The Air shrine on the Swarnamukhi river; known for rituals of Rahu-Ketu peace (custom only).", "The Space shrine; the 'Chidambara Rahasya' is a tradition of darshan of an empty space."],
}
def mk(group, rows, sig_te, sig_en, kind="tradition"):
    out = []
    for i, r in enumerate(rows, 1):
        if len(r) == 7: r = r + (EN[group][i - 1],)
        a, b, c, d, e, f, g, h = r
        out.append((f"{group}-{i}", group, a, b, c, d, e, f, g, h, sig_te, sig_en, kind))
    return out
CHAR = mk("chardham", [
 ("బదరీనాథ్", "Badrinath", "ఉత్తరాఖండ్", "చమోలి జిల్లా, అలకనంద నది", "బదరీనారాయణుడు (విష్ణువు)", "Badrinarayan (Vishnu)",
  "హిమాలయాల్లో అలకనంద ఒడ్డున ఉన్న ఈ క్షేత్రం చార్ ధామ్‌లో ఉత్తర ధామం. మంచుకాలంలో మూసి ఉంటుంది — తేదీలకు అధికారిక వనరు చూడండి.",
  "On the Alaknanda in the Himalayas, the northern Dham of the Char Dham. It closes in the snow months; check an official source for dates."),
 ("ద్వారక", "Dwarka", "గుజరాత్", "ద్వారక, దేవభూమి ద్వారక జిల్లా", "ద్వారకాధీశుడు (కృష్ణుడు)", "Dwarkadhish (Krishna)",
  "అరేబియా సముద్ర తీరంలోని ఈ నగరం కృష్ణుని రాజధానిగా సంప్రదాయం చెబుతుంది. చార్ ధామ్‌లో పశ్చిమ ధామం, సప్త పురులలో ఒకటి.",
  "This coastal city is held by tradition as Krishna's capital. It is the western Dham of the Char Dham and one of the seven sacred cities."),
 ("పూరి జగన్నాథ్", "Puri Jagannath", "ఒడిశా", "పూరి", "జగన్నాథుడు, బలభద్రుడు, సుభద్ర", "Jagannath, Balabhadra and Subhadra",
  "బంగాళాఖాతం ఒడ్డున ఉన్న ఈ క్షేత్రం చార్ ధామ్‌లో తూర్పు ధామం. ఏటా జరిగే రథయాత్రకు ప్రసిద్ధి.",
  "On the Bay of Bengal coast, the eastern Dham of the Char Dham, known for the annual Rath Yatra."),
 ("రామేశ్వరం", "Rameswaram", "తమిళనాడు", "రామేశ్వరం ద్వీపం", "రామనాథస్వామి (శివుడు)", "Ramanathaswamy (Shiva)",
  "చార్ ధామ్‌లో దక్షిణ ధామం; జ్యోతిర్లింగ క్షేత్రం కూడా. రాముడు శివుని పూజించిన స్థలంగా రామాయణ సంప్రదాయం చెబుతుంది.",
  "The southern Dham of the Char Dham and also a Jyotirlinga site. Ramayana tradition says Rama worshipped Shiva here."),
], "నాలుగు దిక్కుల ధామాలు", "One of the four Dhams, one for each direction")
CHOTA = mk("chotachar", [
 ("యమునోత్రి", "Yamunotri", "ఉత్తరాఖండ్", "ఉత్తరకాశి జిల్లా", "యమునా దేవి", "Goddess Yamuna", "యమునా నది ఉద్గమ స్థానం వద్ద ఉన్న ఆలయం; ఛోటా చార్ ధామ్ యాత్ర ఇక్కడ మొదలవుతుందని ఆచారం.", "The temple near the source of the Yamuna; custom begins the Chota Char Dham journey here."),
 ("గంగోత్రి", "Gangotri", "ఉత్తరాఖండ్", "ఉత్తరకాశి జిల్లా", "గంగా దేవి", "Goddess Ganga", "భాగీరథి నది ఒడ్డున ఉన్న ఆలయం; గంగా నది ఇక్కడ అవతరించిందని సంప్రదాయం.", "A temple on the Bhagirathi; tradition says the Ganga descended here."),
 ("కేదారనాథ్", "Kedarnath", "ఉత్తరాఖండ్", "రుద్రప్రయాగ జిల్లా", "కేదారేశ్వరుడు", "Kedareshwar", "ఛోటా చార్ ధామ్‌లో మూడవది; జ్యోతిర్లింగ క్షేత్రం.", "Third of the Chota Char Dham; also a Jyotirlinga."),
 ("బదరీనాథ్", "Badrinath", "ఉత్తరాఖండ్", "చమోలి జిల్లా", "బదరీనారాయణుడు", "Badrinarayan", "ఛోటా చార్ ధామ్ యాత్ర ముగింపుగా భావించే క్షేత్రం; చార్ ధామ్‌లో కూడా ఒకటి.", "Held as the end of the Chota Char Dham circuit; also one of the Char Dham."),
], "హిమాలయాల్లోని నాలుగు పుణ్యక్షేత్రాల యాత్ర", "A four-shrine pilgrimage in the Himalayas")
PURI = mk("saptapuri", [
 ("అయోధ్య", "Ayodhya", "ఉత్తరప్రదేశ్", "సరయూ నది", "శ్రీరాముడు", "Sri Rama", "రాముని జన్మస్థలంగా సంప్రదాయం చెబుతుంది.", "Held by tradition as Rama's birthplace."),
 ("మథుర", "Mathura", "ఉత్తరప్రదేశ్", "యమునా నది", "శ్రీకృష్ణుడు", "Sri Krishna", "కృష్ణుని జన్మస్థలంగా భక్తులు భావిస్తారు.", "Devotees hold it as Krishna's birthplace."),
 ("హరిద్వార్ (మాయా)", "Haridwar (Maya)", "ఉత్తరాఖండ్", "గంగా నది", "గంగా దేవి, హరి", "Ganga and Hari", "గంగ మైదానాల్లోకి ప్రవేశించే చోట ఉన్న పవిత్ర నగరం; కుంభమేళా స్థలాలలో ఒకటి.", "The holy city where the Ganga enters the plains; one of the Kumbh Mela sites."),
 ("కాశీ", "Kashi (Varanasi)", "ఉత్తరప్రదేశ్", "గంగా నది", "విశ్వనాథుడు", "Vishwanath", "శివునికి ప్రియమైన నగరంగా భక్తులు భావిస్తారు; జ్యోతిర్లింగ క్షేత్రం.", "Held by devotees as Shiva's beloved city; a Jyotirlinga site."),
 ("కాంచీపురం", "Kanchipuram", "తమిళనాడు", "పాలార్ నది ప్రాంతం", "ఏకాంబరేశ్వరుడు, కామాక్షి, వరదరాజ పెరుమాళ్", "Ekambareswarar, Kamakshi and Varadaraja Perumal", "శైవ, శాక్త, వైష్ణవ ఆలయాలు ఒకేచోట ఉన్న నగరం; పంచభూత స్థలాల్లో పృథ్వి క్షేత్రం.", "A city with Shaiva, Shakta and Vaishnava temples together; also the Earth site among the Pancha Bhuta temples."),
 ("ఉజ్జయిని (అవంతిక)", "Ujjain (Avantika)", "మధ్యప్రదేశ్", "శిప్రా నది", "మహాకాళేశ్వరుడు", "Mahakaleshwar", "జ్యోతిర్లింగ క్షేత్రం; కుంభమేళా స్థలాల్లో ఒకటి.", "A Jyotirlinga site and one of the Kumbh Mela sites."),
 ("ద్వారక", "Dwarka", "గుజరాత్", "అరేబియా సముద్ర తీరం", "ద్వారకాధీశుడు", "Dwarkadhish", "కృష్ణుని రాజధానిగా సంప్రదాయం; చార్ ధామ్‌లో పశ్చిమ ధామం.", "Held as Krishna's capital; the western Dham of the Char Dham."),
], "మోక్షాన్ని ఇచ్చేవిగా సంప్రదాయం చెప్పే ఏడు పురులు", "The seven cities that tradition says grant liberation")
PANCHARAMA = mk("pancharama", [
 ("అమరారామం, అమరావతి", "Amararama, Amaravati", "ఆంధ్రప్రదేశ్", "అమరావతి, గుంటూరు జిల్లా (కృష్ణా నది)", "అమరేశ్వరుడు, బాలచాముండిక", "Amareswara and Balachamundika", "పంచారామాలలో ఒకటి; కృష్ణా తీరంలో ఉంది."),
 ("ద్రాక్షారామం", "Draksharamam", "ఆంధ్రప్రదేశ్", "ద్రాక్షారామం, కోనసీమ జిల్లా", "భీమేశ్వరుడు, మాణిక్యాంబ", "Bhimeswara and Manikyamba", "పంచారామాలలో ఒకటి; మాణిక్యాంబ అష్టాదశ శక్తి పీఠాలలో ఒకరు."),
 ("సోమారామం, భీమవరం", "Somarama, Bhimavaram", "ఆంధ్రప్రదేశ్", "భీమవరం, పశ్చిమ గోదావరి జిల్లా", "సోమేశ్వరుడు, రాజరాజేశ్వరి", "Someswara and Rajarajeswari", "పంచారామాలలో ఒకటి; చంద్రునితో సంబంధం ఉందని సంప్రదాయం."),
 ("క్షీరారామం, పాలకొల్లు", "Ksheerarama, Palakollu", "ఆంధ్రప్రదేశ్", "పాలకొల్లు, పశ్చిమ గోదావరి జిల్లా", "రామలింగేశ్వరుడు, పార్వతి", "Ramalingeswara and Parvati", "పంచారామాలలో ఒకటి; శ్రీరాముడు లింగాన్ని ప్రతిష్ఠించాడని సంప్రదాయం."),
 ("కుమారారామం, సామర్లకోట", "Kumararama, Samalkot", "ఆంధ్రప్రదేశ్", "సామర్లకోట, కాకినాడ జిల్లా", "కుమార భీమేశ్వరుడు, బాలా త్రిపురసుందరి", "Kumara Bhimeswara and Bala Tripurasundari", "పంచారామాలలో ఒకటి; ఈ మండలంలో చాళుక్య భీముని కాలపు ఆలయం."),
], "ఆంధ్ర ప్రాంతంలోని ఐదు శివ క్షేత్రాల సమూహం", "A group of five Shiva shrines in the Andhra region")
PANCHABHUTA = mk("panchabhuta", [
 ("ఏకాంబరేశ్వరుడు, కాంచీపురం (పృథ్వి)", "Ekambareswarar, Kanchipuram (Earth)", "తమిళనాడు", "కాంచీపురం", "ఏకాంబరేశ్వరుడు", "Ekambareswarar", "పంచభూత లింగాలలో భూమి తత్త్వానికి చెందినదిగా భావించే క్షేత్రం."),
 ("జంబుకేశ్వరుడు, తిరువానైక్కావల్ (జలం)", "Jambukeswarar, Thiruvanaikaval (Water)", "తమిళనాడు", "తిరుచిరాపల్లి దగ్గర", "జంబుకేశ్వరుడు, అఖిలాండేశ్వరి", "Jambukeswarar and Akilandeswari", "జల తత్త్వ క్షేత్రం; గర్భగుడిలో నీరు ఊరుతుందని ప్రజలు చెబుతారు."),
 ("అరుణాచలేశ్వరుడు, తిరువణ్ణామలై (అగ్ని)", "Arunachaleswarar, Tiruvannamalai (Fire)", "తమిళనాడు", "తిరువణ్ణామలై", "అరుణాచలేశ్వరుడు, ఉన్నామలై అమ్మన్", "Arunachaleswarar and Unnamulai Amman", "అగ్ని తత్త్వ క్షేత్రం; అరుణాచల కొండ చుట్టూ గిరిప్రదక్షిణ ఆచారం ఉంది."),
 ("శ్రీకాళహస్తీశ్వరుడు (వాయువు)", "Srikalahasteeswara (Air)", "ఆంధ్రప్రదేశ్", "శ్రీకాళహస్తి, తిరుపతి జిల్లా", "కాళహస్తీశ్వరుడు, జ్ఞానప్రసూనాంబ", "Kalahasteeswara and Gnanaprasunambika", "వాయు తత్త్వ క్షేత్రం; స్వర్ణముఖీ నది తీరాన ఉంది. రాహు-కేతు శాంతి పూజలకు ప్రసిద్ధి (ఆచారం మాత్రమే)."),
 ("నటరాజు, చిదంబరం (ఆకాశం)", "Nataraja, Chidambaram (Space)", "తమిళనాడు", "చిదంబరం, కడలూర్ జిల్లా", "నటరాజు, శివకామసుందరి", "Nataraja and Sivakamasundari", "ఆకాశ తత్త్వ క్షేత్రం; 'చిదంబర రహస్యం' అనే ఖాళీ స్థల దర్శన సంప్రదాయం ఉంది."),
], "పంచభూతాలను సూచించే ఐదు శివ క్షేత్రాలు", "Five Shiva shrines linked by tradition to the five elements")
