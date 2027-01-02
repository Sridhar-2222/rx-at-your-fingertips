/* Process examination 02: business owner, feature 2 — నా ఆఫర్లు (My offers): watch, edit, keep honest, end, repost. */
(() => {
  const { ic, screen, wa, stats, btn, row, sec, card, pill, field, chips, tog, tabs, note } = window.UI;
  const acc = "#a78bfa", buyA = "#2dd4bf", proA = "#fb923c";
  const B = (o) => screen({ acc, art: "biz", crumb: "C · బిజినెస్ › C2 నా ఆఫర్లు", homeTo: "C0", alertTo: "C4", ...o });
  const O = (o) => screen({ acc: buyA, art: "buy", crumb: "ఆఫర్లు · Offers", homeTo: "O0", alertTo: "O3", ...o });
  const rs = (n) => "₹" + n.toLocaleString("en-IN");
  const offer = (x) => `<div class="of"><div class="ofh"><div class="th">${ic(x.i, 22)}</div><div><b>${x.t}</b><span>${x.s}</span></div>${pill(x.p, x.k)}</div>${stats([[x.v, "చూశారు"], [x.c, "వస్తాం"], [x.d, "ఖరారు"], [x.l, "మిగిలింది"]])}${x.tip ? note(`${ic("star", 14)} ${x.tip}`, "ai") : ""}${row(...x.b)}</div>`;
  const sofa = { i: "sofa", t: "టేకు సోఫా సెట్ 3+1+1", s: `${rs(13900)} · 31 డిసెం వరకు · 4 ప్రమోటర్లు`, p: "లైవ్", k: "ok", v: "286", c: "11", d: "6", l: "14" };
  const dining = { i: "sofa", t: "డైనింగ్ టేబుల్ 6 కుర్చీలు", s: `${rs(16500)} · 20 డిసెం వరకు · 2 ప్రమోటర్లు`, p: "3 మాత్రమే", k: "wait", v: "140", c: "5", d: "5", l: "3" };
  const bed = { i: "bed", t: "కాట్ + మ్యాట్రెస్ (క్వీన్)", s: `${rs(9800)} · 12 డిసెం వరకు · 0 ప్రమోటర్లు`, p: "లైవ్", k: "ok", v: "18", c: "0", d: "0", l: "8", tip: "8 రోజుల్లో 18 మంది చూశారు, ఎవరూ రాలేదు. మెరుగైన ఫోటో పెట్టండి లేదా 'ప్రమోటర్లు కావాలి' ఆన్ చేయండి. (మీ సంఖ్యల ఆధారంగానే)" };

  window.EXAM2 = [
    ["C0", "బిజినెస్ హోమ్ (రెండో వారం)", "Home: tap See all under My offers", B({ crumb: "C · బిజినెస్", te: "శ్రీ లక్ష్మి ఫర్నిచర్", en: "Business home · week 2", atHome: true, body:
      stats([["3", "లైవ్ ఆఫర్లు"], ["16", "వస్తున్నవారు"], ["₹1.66 ల", "ఈ నెల ఖరారు"]]) +
      sec("నా ఆఫర్లు", "C3") + [sofa, dining, bed].map((x) => card({ thumb: x.i, t: x.t, s: `మిగిలింది ${x.l} · ఖరారు ${x.d}`, r: pill(x.p, x.k), to: "C3" })).join("") +
      note(`${ic("bell", 14)} డైనింగ్ టేబుల్: 3 మాత్రమే మిగిలాయి · కాట్ + మ్యాట్రెస్: 4 రోజుల్లో ముగుస్తుంది`) })],
    ["C3", "నా ఆఫర్లు", "My offers: every offer, its numbers, its actions", B({ te: "నా ఆఫర్లు", en: "My offers · live", backTo: "C0", body:
      tabs(["లైవ్ 3", "ముగిసినవి 2"], 0) +
      offer({ ...sofa, b: [btn("ఫలితం", "chart", "C4", "sm"), btn("షేర్", "share", "W3", "sm"), btn("మార్చు", "edit", "C2e", "sm")] }) +
      offer({ ...dining, b: [btn("ఫలితం", "chart", "C4", "sm"), btn("సంఖ్య మార్చు", "edit", "C2e", "sm"), btn("ఆపు", "x", "C3x", "sm")] }) +
      offer({ ...bed, b: [btn("ఫోటో మార్చు", "camera", "C2e", "sm"), btn("ప్రమోటర్లు ఆన్", "mega", "C2e", "sm pri")] }) })],
    ["C4", "ఒక ఆఫర్ ఫలితం", "Results of one offer", B({ te: "టేకు సోఫా సెట్ 3+1+1", en: "Offer results · day 9 of 25", backTo: "C3", body:
      stats([["286", "చూశారు"], ["11", "వస్తాం"], ["6", "ఖరారు"], ["14", "మిగిలింది"]]) + sec("రోజు వారీగా: చూశారు / ఖరారు") +
      `<div class="bars">${[[1, 20], [2, 34], [3, 70], [4, 52], [5, 40], [6, 88], [7, 61], [8, 45], [9, 30]].map((d) => `<div><i style="height:${d[1]}%"></i><span>${d[0]}</span></div>`).join("")}</div>` +
      sec("ఎవరి ద్వారా") + [["PR-2207", "షేర్లు 5 · విజిట్ కోడ్లు 6", "3 అమ్మకాలు", "mega"], ["PR-1150", "షేర్లు 3 · కోడ్లు 2", "2 అమ్మకాలు", "mega"], ["నేరుగా (వెలుగు / షేర్)", "కోడ్లు 3", "1 అమ్మకం", "star"]].map((x) => card({ thumb: x[3], t: x[0], s: x[1], r: pill(x[2]) })).join("") +
      sec("వస్తామన్నవారు (కోడ్ ఇంకా వాడలేదు)", "C5") + card({ thumb: "users", t: "5 మంది", s: "కోడ్‌లు 31 డిసెం వరకు చెల్లుతాయి", r: btn("ఖరారు", "check", "C5", "sm") }) })],
    ["C2e", "ఆఫర్ మార్చు", "Edit: what can change, what cannot", B({ te: "ఆఫర్ మార్చు", en: "Edit offer · fair-change rules", backTo: "C3", body:
      field("శీర్షిక / ఫోటో", "టేకు సోఫా సెట్ 3+1+1 · 2 ఫోటోలు " + `<small>· మార్చవచ్చు</small>`) +
      row(field("మిగిలింది", "<b class='acc'>14</b> → 12"), field("చివరి తేదీ", "31 డిసెం → <b class='acc'>10 జన</b>")) +
      row(field("ఆఫర్ ధర", `${rs(13900)} <small>· తగ్గించవచ్చు, పెంచలేరు</small>`), field("ప్రమోటర్‌కు", `${rs(500)} → <b class='acc'>${rs(600)}</b>`)) +
      `<ul class="rules">${["ధర పెంచితే: ఇప్పటికే కోడ్ తీసుకున్నవారికి పాత ధరే", "ప్రమోటర్ మొత్తం పెంచితే అందరికీ; తగ్గిస్తే కొత్తగా ఒప్పుకునేవారికి మాత్రమే", "వస్తువు మార్చాలంటే కొత్త ఆఫర్ పెట్టండి"].map((r) => `<li>${ic("shield", 14)}${r}</li>`).join("")}</ul>` +
      btn("మార్పు సేవ్ · ప్రమోటర్లకు తెలియజేయి", "check", "C3", "pri wide") })],
    ["C3s", "ఇంకా ఉందా? (యాప్‌లోనే)", "Stock check inside the app (approved)", B({ te: "నా ఆఫర్లు", en: "Stock check · shown on opening, every 3 days", backTo: "C0", body:
      `<div class="hero"><span>3 రోజులకు ఒకసారి · మీరు యాప్ తెరిచినప్పుడు</span><b>ఇంకా ఉన్నాయా?</b><small>WhatsApp సందేశం కాదు — ఖర్చు లేదు</small></div>` +
      [["టేకు సోఫా సెట్ 3+1+1", "మా లెక్క: 14 మిగిలాయి", "sofa"], ["డైనింగ్ టేబుల్ 6 కుర్చీలు", "మా లెక్క: 3 మిగిలాయి", "sofa"], ["కాట్ + మ్యాట్రెస్", "మా లెక్క: 8 మిగిలాయి", "bed"]].map((x) => `<div class="of"><div class="ofh"><div class="th">${ic(x[2], 22)}</div><div><b>${x[0]}</b><span>${x[1]}</span></div></div>${row(btn("అవును", "check", "C3", "sm pri"), btn("సంఖ్య మార్చు", "edit", "C2e", "sm"), btn("అయిపోయింది", "x", "C3x", "sm"))}</div>`).join("") +
      note("3 రోజుల్లో సమాధానం లేకపోతే ఆఫర్ పక్కన 'తనిఖీ కావాలి' గుర్తు; 7 రోజులు దాటితే వెలుగులో చూపం.") })],
    ["C3x", "ఆఫర్ ఆపు", "End an offer", B({ te: "ఆఫర్ ఆపు", en: "End offer", backTo: "C3", body:
      card({ thumb: "sofa", t: "డైనింగ్ టేబుల్ 6 కుర్చీలు", s: "మిగిలింది 3 · వస్తామన్నవారు 2 · ప్రమోటర్లు 2" }) +
      chips(["అన్నీ అమ్ముడయ్యాయి", "ఇక అవసరం లేదు", "తప్పు పెట్టాను"], 0, "ఎందుకు?") +
      `<ul class="rules">${["ఇప్పటికే ఇచ్చిన 2 విజిట్ కోడ్లు ఈరోజు రాత్రి వరకు చెల్లుతాయి", "ప్రమోటర్ల పెండింగ్ అమ్మకాలు అలాగే ఉంటాయి", "కొనుగోలుదారులకు 'అయిపోయింది' + ఇలాంటి ఆఫర్లు కనిపిస్తాయి"].map((r) => `<li>${ic("check", 14)}${r}</li>`).join("")}</ul>` +
      btn("ఆఫర్ ఆపు", "x", "W10", "pri wide") })],
    ["W10", "ప్రమోటర్‌కు సమాచారం", "Promoter is told the offer ended", wa({ name: "Bharosa AI", sub: "ప్రమోటర్", icon: "mega", backTo: "C3x", msgs: [
      { t: "<b>డైనింగ్ టేబుల్ · శ్రీ లక్ష్మి ఫర్నిచర్</b> ఆఫర్ ముగిసింది (అన్నీ అమ్ముడయ్యాయి).<br>మీ పెండింగ్ అమ్మకం 1 అలాగే ఉంది — ఖరారు అయితే చెప్తాం.<br>ఇప్పుడే షేర్ చేసిన లింక్ తెరిచినవారికి 'అయిపోయింది' కనిపిస్తుంది.", btns: [["ఇతర ఆఫర్లు", "P0", "mega"]] }] })],
    ["O1x", "కొనుగోలుదారుకు: అయిపోయింది", "Buyer opening an ended offer", O({ te: "డైనింగ్ టేబుల్ 6 కుర్చీలు", en: "Offer ended", backTo: "O0", body:
      `<div class="empty">${ic("check", 40)}<b>ఈ ఆఫర్ ముగిసింది — అన్నీ అమ్ముడయ్యాయి</b><span>18 డిసెం · శ్రీ లక్ష్మి ఫర్నిచర్</span></div>` +
      sec("ఇలాంటి ఆఫర్లు దగ్గర్లో") + [["టేకు సోఫా సెట్ 3+1+1", `${rs(13900)} · 1.2 కి.మీ · 14 మిగిలాయి`, "sofa"], ["కాట్ + మ్యాట్రెస్", `${rs(9800)} · 1.2 కి.మీ`, "bed"]].map((x) => card({ thumb: x[2], t: x[0], s: x[1], to: "O1" })).join("") +
      btn("ఇలాంటిది వస్తే చెప్పండి", "bell", "O3", "wide") })],
    ["C3e", "ముగిసిన ఆఫర్లు", "Ended offers: final result + repost", B({ te: "నా ఆఫర్లు", en: "My offers · ended", backTo: "C0", body:
      tabs(["లైవ్ 2", "ముగిసినవి 3"], 1) +
      [["డైనింగ్ టేబుల్ 6 కుర్చీలు", "అన్నీ అమ్ముడయ్యాయి · 8 అమ్మకాలు", rs(132000)], ["కాట్ + మ్యాట్రెస్ (క్వీన్)", "గడువు ముగిసింది · 2 అమ్మకాలు · 6 మిగిలాయి", rs(19600)], ["పాత డ్రెస్సింగ్ టేబుల్", "ఆపారు · తప్పు పెట్టాను", "₹0"]].map((x) => `<div class="of"><div class="ofh"><div class="th">${ic("sofa", 22)}</div><div><b>${x[0]}</b><span>${x[1]}</span></div><b class="acc">${x[2]}</b></div>${row(btn("ఫలితం", "chart", "C4", "sm"), btn("మళ్ళీ పెట్టు", "plus", "C2r", "sm pri"))}</div>`).join("") })],
    ["C2r", "మళ్ళీ పెట్టు", "Repost: terms copied, you confirm", B({ te: "మళ్ళీ పెట్టు", en: "Repost · copied from last offer", backTo: "C3e", body:
      note(`${ic("star", 14)} గత ఆఫర్ నుంచి కాపీ చేశాం. గతసారి: 18 మంది చూశారు, 2 అమ్మారు. కొత్త తేదీ, సంఖ్య మీరే వేయాలి.`, "ai") +
      field("శీర్షిక", "కాట్ + మ్యాట్రెస్ (క్వీన్)") + row(field("సంఖ్య", "<b class='acc'>6</b>"), field("చివరి తేదీ", "<b class='acc'>?</b> <small>ఎంచుకోండి</small>")) +
      row(field("అసలు ధర", rs(14500)), field("ఆఫర్ ధర", `<b class="acc">${rs(9800)}</b>`)) + tog("ప్రమోటర్లు కావాలి", true, "గతసారి ఆఫ్‌లో ఉంది") + field("ప్రమోటర్‌కు", `<b class="acc">${rs(400)}</b>`) +
      btn("ఆఫర్ పెట్టండి", "send", "C3", "pri wide") })]
  ];
})();
