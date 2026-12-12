/* Process examination 01: a new business owner, first feature (post an offer), screen by screen. */
(() => {
  const { wa } = window.UI;
  const A = window.DEMOS.find((d) => d.k === "A").steps;
  const X = window.DEMOS.find((d) => d.k === "X").steps;
  const f = (arr, id, n = 0) => arr.filter((s) => s[0] === id)[n];
  const W2new = wa({ name: "Bharosa AI", sub: "బిజినెస్ ఖాతా · ధృవీకరించబడింది", backTo: "W1", msgs: [
    { me: true, t: "బిజినెస్", time: "10:41" },
    { t: "నమస్తే! మీ షాప్‌లో కదలని సరుకు, ఖాళీ సమయం ఉంటే — దగ్గర్లో కొనేవారికి చేరుస్తాం.<br>ఈ నంబర్‌తో ఇంకా బిజినెస్ లేదు. 2 నిమిషాల్లో నమోదు చేయండి — పాస్‌వర్డ్ అక్కర్లేదు.<br><small>లింక్ 10 నిమిషాలు, ఒక్కసారే పని చేస్తుంది.</small>", btns: [["బిజినెస్ నమోదు", "C8", "store"]] }] });
  window.EXAM1 = [
    ["W1", "WhatsApp: మొదటి స్క్రీన్", "First screen in WhatsApp", f(A, "W1")[2]],
    ["W2", "'బిజినెస్' నొక్కితే", "After tapping Business", W2new],
    ["C8", "నమోదు", "Registration", f(X, "C8")[2]],
    ["C0", "బిజినెస్ హోమ్", "Business home (first day)", f(A, "C0")[2]],
    ["C1", "ఫీచర్ 1: ఆఫర్ పెట్టండి", "Feature 1 · photo + voice", f(A, "C1")[2]],
    ["C2", "ఆఫర్ షరతులు", "Offer terms", f(A, "C2")[2]],
    ["C3", "ఆఫర్ లైవ్", "Offer is live", f(A, "C3")[2]],
    ["P0", "ప్రమోటర్ స్క్రీన్", "Other participant: promoter", f(A, "P0")[2]],
    ["P1", "ప్రమోటర్: షరతులు", "Promoter accepts terms", f(A, "P1")[2]],
    ["P2", "ప్రమోటర్: షేర్", "Promoter shares with code", f(A, "P2")[2]],
    ["W3", "గ్రూప్‌లో ఆఫర్", "Offer card in a WhatsApp group", f(A, "W3")[2]],
    ["O1", "కొనుగోలుదారు స్క్రీన్", "Other participant: buyer", f(A, "O1")[2]],
    ["O2", "విజిట్ కోడ్", "Buyer's visit code", f(A, "O2")[2]],
    ["C5", "షాప్: అమ్మకం ఖరారు", "Shop confirms the sale", f(A, "C5")[2]],
    ["W4", "కొనుగోలుదారు: అవును", "Buyer confirms in WhatsApp", f(A, "W4")[2]],
    ["W5", "ప్రమోటర్‌కు సమాచారం", "Promoter is told", f(A, "W5")[2]],
    ["C6", "షాప్: ప్రమోటర్‌కు చెల్లింపు", "Shop records direct payment", f(A, "C6")[2]],
    ["P4", "ప్రమోటర్: అందింది", "Promoter confirms receipt", f(A, "P4")[2]],
    ["C7", "ఫలితం: అదనపు అమ్మకాలు", "Outcome: additional sales", f(A, "C7")[2]],
    ["NOW1", "ఇప్పుడు లైవ్: చాట్ మెనూ", "Live today: v102 chat menu", f(X, "W2-now")[2]]
  ];
})();
