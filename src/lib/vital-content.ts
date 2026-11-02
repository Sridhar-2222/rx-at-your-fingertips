const pair = (en: string, te: string) => ({ en, te });
export const vitalUi = {
 title: pair('Vital Check', 'ఆరోగ్య తనిఖీ'),
 intro: pair('Your daily wellness record. Estimates are experimental, not a diagnosis or emergency monitor.', 'మీ రోజువారీ ఆరోగ్య వివరాలు. అంచనాలు ప్రయోగాత్మకం; వ్యాధి నిర్ధారణ లేదా అత్యవసర పర్యవేక్షణ కాదు.'),
 consent: pair('I agree to save these readings privately in Fingertip. Camera video stays on this phone and is never uploaded. I can stop and delete my readings.', 'ఈ వివరాలను Fingertip లో వ్యక్తిగతంగా భద్రపరచడానికి అంగీకరిస్తున్నాను. కెమెరా వీడియో ఫోన్‌లోనే ఉంటుంది; అప్‌లోడ్ కాదు. నేను ఆపవచ్చు, వివరాలు తొలగించవచ్చు.'),
 enable: pair('Enable Vital Check', 'ఆరోగ్య తనిఖీ ప్రారంభించండి'),
 steps: pair('Step count', 'అడుగుల సంఖ్య'), pulse: pair('Pulse estimate · experimental', 'నాడి అంచనా · ప్రయోగాత్మకం'), breathing: pair('Breathing-rate estimate', 'శ్వాస రేటు అంచనా'), temperature: pair('Body temperature · enter thermometer reading', 'శరీర ఉష్ణోగ్రత · థర్మామీటర్ వివరాలు నమోదు'),
 native: pair('Health Connect / HealthKit needs a supported native app and your permission. It is unavailable in this browser.', 'Health Connect / HealthKit కోసం అనుకూల యాప్, మీ అనుమతి అవసరం. ఈ బ్రౌజర్‌లో అందుబాటులో లేదు.'),
 connect: pair('Allow and import today’s steps', 'అనుమతించి నేటి అడుగులు పొందండి'), disconnect: pair('Disconnect health access', 'ఆరోగ్య అనుసంధానం ఆపండి'),
 limits: pair('An ordinary phone cannot measure body temperature or medical-grade oxygen saturation. Use a thermometer for temperature. No oxygen reading is offered.', 'సాధారణ ఫోన్ శరీర ఉష్ణోగ్రత లేదా వైద్య స్థాయి ఆక్సిజన్ కొలవదు. ఉష్ణోగ్రతకు థర్మామీటర్ వాడండి. ఆక్సిజన్ కొలత అందించము.'),
 cameraConsent: pair('I understand this camera pulse estimate is unvalidated and may be wrong. Do not use it for treatment decisions.', 'కెమెరా నాడి అంచనా ధృవీకరించబడలేదు, తప్పు కావచ్చు అని అర్థమైంది. చికిత్స నిర్ణయాలకు వాడకండి.'),
 cameraHelp: pair('Rest, then gently cover the rear camera with a fingertip in good light for 30 seconds. Do not press hard. Stop if uncomfortable. No video is saved.', 'విశ్రాంతి తీసుకుని, మంచి వెలుతురులో వెనుక కెమెరాపై వేలిని మెల్లగా 30 సెకన్లు ఉంచండి. గట్టిగా నొక్కవద్దు. అసౌకర్యమైతే ఆపండి. వీడియో భద్రపరచము.'),
 startCamera: pair('Start 30-second estimate', '30 సెకన్ల అంచనా ప్రారంభించండి'), stop: pair('Stop', 'ఆపండి'),
 breathHelp: pair('Breathe normally. Start a 60-second timer and tap once after each full breath. The result is estimated from your taps.', 'సాధారణంగా శ్వాసించండి. 60 సెకన్ల టైమర్ ప్రారంభించి, ప్రతి పూర్తి శ్వాస తర్వాత ఒకసారి నొక్కండి. మీ నొక్కుల ఆధారంగా అంచనా వస్తుంది.'),
 startBreath: pair('Start 60 seconds', '60 సెకన్లు ప్రారంభించండి'), tap: pair('One full breath', 'ఒక పూర్తి శ్వాస'), save: pair('Save reading', 'వివరాలు భద్రపరచండి'),
 saved: pair('Saved privately', 'వ్యక్తిగతంగా భద్రపరిచాం'), failed: pair('Could not complete. Nothing new was confirmed saved. Try again.', 'పూర్తి కాలేదు. కొత్త వివరాలు భద్రపరచినట్లు నిర్ధారణ లేదు. మళ్లీ ప్రయత్నించండి.'),
 poor: pair('No reliable signal. No pulse result saved. Try again or use a suitable device.', 'నమ్మదగిన సంకేతం లేదు. నాడి ఫలితం భద్రపరచలేదు. మళ్లీ ప్రయత్నించండి లేదా తగిన పరికరం వాడండి.'),
 report: pair('Daily report', 'రోజువారీ నివేదిక'), empty: pair('No readings for this day.', 'ఈ రోజుకు వివరాలు లేవు.'),
 measured: pair('Measured · device recorded', 'కొలిచినది · పరికరం నమోదు'), estimated: pair('Estimated', 'అంచనా'), manual: pair('Manually entered', 'చేతితో నమోదు'),
 privacy: pair('Privacy and notifications', 'గోప్యత, నోటిఫికేషన్లు'), sheets: pair('Allow daily readings to my connected Google Sheets/n8n workflow. Copies there must be deleted separately.', 'రోజువారీ వివరాలను అనుసంధానించిన Google Sheets/n8n కు పంపడానికి అనుమతి. అక్కడి కాపీలను విడిగా తొలగించాలి.'),
 whatsapp: pair('Allow a daily WhatsApp reminder to open my report (no health values in the message). WhatsApp STOP also applies.', 'రోజువారీ నివేదిక తెరవడానికి WhatsApp సందేశం అనుమతి (ఆరోగ్య సంఖ్యలు సందేశంలో ఉండవు). WhatsApp STOP కూడా వర్తిస్తుంది.'),
 workflow: pair('Delivery needs the owner’s secure n8n connection and a verified, opted-in WhatsApp number. Saving a preference does not activate delivery.', 'పంపడానికి యజమాని సురక్షిత n8n అనుసంధానం, ధృవీకరించిన మరియు అంగీకరించిన WhatsApp నంబర్ అవసరం. ప్రాధాన్యత భద్రపరిచినంత మాత్రాన సందేశాలు ప్రారంభం కావు.'),
 savePrefs: pair('Save preferences', 'ప్రాధాన్యతలు భద్రపరచండి'), withdraw: pair('Stop collection and notifications', 'నమోదు, నోటిఫికేషన్లు ఆపండి'), delete: pair('Delete all Vital Check readings', 'ఆరోగ్య తనిఖీ వివరాలన్నీ తొలగించండి'), confirmDelete: pair('Delete your Vital Check readings and consent? External copies are not deleted.', 'ఆరోగ్య తనిఖీ వివరాలు, అంగీకారం తొలగించాలా? బయటి కాపీలు తొలగించబడవు.'),
 download: pair('Download this day’s report', 'ఈ రోజు నివేదిక డౌన్‌లోడ్'), value: pair('Reading', 'వివరం'), date: pair('Report date (India time)', 'నివేదిక తేదీ (భారత సమయం)'),
};

export const vitalSourceUi = {
 health_connect: pair('Health Connect', 'Health Connect'), healthkit: pair('Apple Health', 'Apple ఆరోగ్యం'), camera: pair('Phone camera', 'ఫోన్ కెమెరా'), breath_taps: pair('Timed breath taps', 'సమయంతో శ్వాస నొక్కులు'), thermometer_entry: pair('Thermometer entry', 'థర్మామీటర్ నమోదు'),
};
