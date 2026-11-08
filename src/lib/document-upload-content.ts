const p = (en: string, te: string) => ({ en, te });
export const documentUploadUi = {
  button: p("Upload document", "పత్రం అప్‌లోడ్ చేయండి"),
  whatsappBills: p(
    "Bill on WhatsApp? Open it in WhatsApp, tap Share and choose Rx Fingertip. Or save it on this phone first, then choose Gallery or Upload document.",
    "బిల్లు WhatsAppలో ఉందా? WhatsAppలో తెరిచి, షేర్ నొక్కి Rx Fingertip ఎంచుకోండి. లేదా ముందు ఈ ఫోన్‌లో సేవ్ చేసి, గ్యాలరీ లేదా పత్రం అప్‌లోడ్ ఎంచుకోండి.",
  ),
  hint: p(
    "Any file on your phone: WhatsApp, Downloads or Documents. Photos, PDF, Word, Excel or CSV can be used.",
    "ఫోన్‌లోని ఏ ఫైల్ అయినా: WhatsApp, డౌన్‌లోడ్స్ లేదా డాక్యుమెంట్స్. ఫోటోలు, PDF, Word, Excel లేదా CSV వాడవచ్చు.",
  ),
  formats: p(
    "Use a photo, PDF, Word, Excel or CSV file under 10 MB.",
    "10 MB లోపు ఫోటో, PDF, Word, Excel లేదా CSV ఫైల్ వాడండి.",
  ),
  captureFormats: p(
    "Photos up to 40 MB are shrunk automatically. Documents: PDF, Word, Excel or CSV up to 20 MB; maximum 10 files. Product labels need photos.",
    "40 MB వరకు ఫోటోలు చిన్నవి చేయబడతాయి. పత్రాలు: 20 MB లోపు PDF, Word, Excel లేదా CSV; గరిష్ఠం 10 ఫైళ్ళు. ఉత్పత్తి లేబుల్స్‌కు ఫోటోలు కావాలి.",
  ),
  manual: p(
    "Document saved for review. Word and Excel details need manual entry; they are not read automatically.",
    "పత్రం సమీక్ష కోసం సేవ్ అయింది. Word, Excel వివరాలను చేతితో నమోదు చేయాలి; అవి ఆటోమేటిక్‌గా చదవబడవు.",
  ),
  open: p("Open document", "పత్రం తెరవండి"),
  invoice: p(
    "Invoice file: photo, PDF, Word, Excel or CSV under 10 MB",
    "ఇన్వాయిస్ ఫైల్: 10 MB లోపు ఫోటో, PDF, Word, Excel లేదా CSV",
  ),
};
