/* Process examination 03: feature 3 — వస్తున్నవారు (buyers coming). Business, buyer and promoter sides; no-show, stock-out, confirmation. */
(() => {
  const { ic, screen, wa, stats, btn, row, sec, card, pill, field, chips, tabs, note, steps, code } = window.UI;
  const B = (o) => screen({ acc: "#a78bfa", art: "biz", crumb: "C · బిజినెస్ › C3 వస్తున్నవారు", homeTo: "C0", alertTo: "C10", ...o });
  const O = (o) => screen({ acc: "#2dd4bf", art: "buy", crumb: "ఆఫర్లు › నా విజిట్", homeTo: "O0", alertTo: "O3", ...o });
  const P = (o) => screen({ acc: "#fb923c", art: "pro", crumb: "సంపాదన › నా కొనుగోలుదారులు", homeTo: "P0", alertTo: "P3", ...o });
  const rs = (n) => "₹" + n.toLocaleString("en-IN");
  const sofa = "టేకు సోఫా సెట్ 3+1+1", shop = "శ్రీ లక్ష్మి ఫర్నిచర్";
  const vrow = (c, t, s, r, to) => `<div class="cd"${to ? ` data-to="${to}"` : ""}><div class="th">${ic("users", 22)}</div><div class="cdx"><b>${c}</b><span>${t}</span><span class="m">${s}</span></div><div class="cdr">${r}</div></div>`;

  window.EXAM3 = [
    ["C0", "బిజినెస్ హోమ్", "Home: 'Buyers coming' card, See all", B({ crumb: "C · బిజినెస్", te: shop, en: "Business home", atHome: true, body:
      stats([["3", "లైవ్ ఆఫర్లు"], ["16", "వస్తున్నవారు"], ["₹1.66 ల", "ఈ నెల ఖరారు"]]) +
      `<button class="big" data-to="C10">${ic("users", 22)}<span>వస్తున్నవారు · ఈరోజు 4<small>కోడ్ చెప్పి బిల్ వేయించుకుంటారు</small></span></button>` +
      sec("వస్తున్నవారు", "C10") + vrow("CU-4471 · ఈరోజు 5–7 PM", sofa, "PR-2207 ద్వారా", pill("ఈరోజు", "ok"), "C10") + vrow("CU-2290 · ఈరోజు", "డైనింగ్ టేబుల్", "నేరుగా", pill("ఈరోజు", "ok"), "C10") + vrow("CU-0815 · రేపు ఉదయం", sofa, "PR-1150 ద్వారా", pill("రేపు"), "C10") })],
    ["C10", "వస్తున్నవారు జాబితా", "Buyers coming: who, for what, when, through whom", B({ te: "వస్తున్నవారు", en: "Buyers coming · 16 open codes", backTo: "C0", body:
      tabs(["ఈరోజు 4", "రేపు 5", "తర్వాత 7", "రాలేదు 9"], 0) +
      note(`${ic("bell", 14)} డైనింగ్ టేబుల్: మిగిలింది 3, ఓపెన్ కోడ్లు 3 — కొత్త కోడ్లు ఆటోమేటిక్‌గా ఆపాం. కొత్తవారు 'వేచి ఉండే జాబితా' లో.`) +
      vrow("CU-4471", `${sofa} · 5–7 PM`, "PR-2207 · కోడ్ 31 డిసెం వరకు", `<button class="btn sm pri" data-to="C5">${ic("check", 15)}ఖరారు</button>`) +
      vrow("CU-2290", "డైనింగ్ టేబుల్ · ఎప్పుడైనా", "నేరుగా · కోడ్ 20 డిసెం వరకు", `<button class="btn sm pri" data-to="C5">${ic("check", 15)}ఖరారు</button>`) +
      vrow("CU-3302", "డైనింగ్ టేబుల్ · సాయంత్రం", "PR-1150", `<button class="btn sm pri" data-to="C5">${ic("check", 15)}ఖరారు</button>`) +
      vrow("CU-6610", `${sofa} · రాలేను అన్నారు`, "రద్దు చేశారు 11:20", pill("రద్దు", "wait")) +
      note(`${ic("lock", 14)} కొనుగోలుదారు పేరు, నంబర్ మీకు కనిపించవు. బిల్ వేసేటప్పుడు వారు చెప్పే 4 అంకెల కోడ్‌తోనే ఖరారు — ముందే నింపి ఉండదు.`) })],
    ["O2b", "కొనుగోలుదారు: విజిట్ కోడ్", "Buyer: code, chosen time, can cancel", O({ te: "విజిట్ కోడ్", en: "My visit · CU-4471", backTo: "O1", body:
      code("4831", `31 డిసెం వరకు · ${shop}`) +
      chips(["ఈరోజు 5–7 PM", "రేపు ఉదయం", "ఎప్పుడైనా"], 0, "ఎప్పుడు వస్తారు? (ఐచ్ఛికం)") +
      card({ thumb: "pin", t: "ముకరంపుర మెయిన్ రోడ్, కరీంనగర్", s: "1.2 కి.మీ · ఉ 10 – రా 9" }) +
      row(btn("దారి", "pin", "O2b", "sm pri"), btn("రాలేను", "x", "O2x", "sm")) +
      note("మీరు ఎంచుకున్న సమయానికి 1 గంట ముందు యాప్‌లో గుర్తు చేస్తాం. WhatsApp నుంచి వచ్చి ఉంటే (24 గంటల్లో) అక్కడ కూడా — ఉచితం.") })],
    ["C5", "షాప్: కోడ్ + మొత్తం", "Buyer at the counter: shop enters the spoken code", B({ te: "అమ్మకం ఖరారు", en: "Confirm a sale", backTo: "C10", body:
      note("కొనుగోలుదారు చెప్పిన 4 అంకెలు వేయండి.") + `<div class="pin">${"4831".split("").map((d) => `<b>${d}</b>`).join("")}</div>` +
      card({ thumb: "sofa", t: sofa, s: "CU-4471 · PR-2207 ద్వారా", r: pill("కోడ్ సరైనది", "ok") }) +
      row(field("బిల్ మొత్తం", `<b class="acc">${rs(13900)}</b>`), field("ఎన్ని", "1")) + field("ప్రమోటర్‌కు ఇవ్వాల్సింది", `${rs(500)} <small>· ఒప్పుకున్న షరతు</small>`) +
      btn("ఖరారు చేయండి", "check", "O2c", "pri wide") + note(`${ic("shield", 14)} తప్పు కోడ్ 3 సార్లు వేస్తే 10 నిమిషాలు ఆగాలి. ఒక కోడ్ ఒక్కసారే.`) })],
    ["O2c", "కొనుగోలుదారు ఫోన్: అవును / కాదు", "Buyer's open code screen asks at once", O({ te: "మీరు కొన్నారా?", en: "Confirmation on the buyer's screen", backTo: "O2b", body:
      `<div class="hero"><span>${shop} నమోదు చేసింది · ఇప్పుడే</span><b>${rs(13900)}</b><small>${sofa} · కోడ్ 4831</small></div>` +
      row(btn("అవును, కొన్నాను", "check", "O2d", "sm pri"), btn("కాదు", "x", "O2n", "sm")) +
      note("యాప్ మూసి ఉంటే: తర్వాత తెరిచినప్పుడు అడుగుతాం; WhatsApp 24 గంటల విండో ఉంటే అక్కడ కూడా. 48 గంటల్లో సమాధానం లేకపోతే 'షాప్ ఖరారు' గా లెక్క (ప్రతిపాదన).") })],
    ["O2d", "ఖరారు ✓", "Both sides confirmed", O({ te: "ధన్యవాదాలు!", en: "Confirmed by both sides", backTo: "O0", body:
      `<div class="empty">${ic("check", 44)}<b>కొనుగోలు ఖరారు</b><span>${sofa} · ${rs(13900)} · 9 డిసెం 6:12 PM</span></div>` +
      card({ thumb: "star", t: "ఎలా ఉంది?", s: "ఒక్క ట్యాప్ — షాప్ రికార్డుకు", r: btn("బాగుంది", "star", "O3", "sm") }) + btn("ఇంకా ఆఫర్లు", "bag", "O0", "wide") })],
    ["P5", "ప్రమోటర్: కోడ్ నుంచి ఖరారు వరకు", "Promoter sees each code move, without buyer identity", P({ te: "నా కొనుగోలుదారులు", en: "My buyers · PR-2207", backTo: "P0", body:
      stats([["6", "కోడ్లు"], ["2", "వచ్చారు"], ["1", "ఖరారు"], ["3", "రాలేదు"]]) +
      [["కోడ్ ••31", `${sofa} · 9 డిసెం`, "ఖరారు ₹500", "ok"], ["కోడ్ ••12", `${sofa} · 9 డిసెం`, "షాప్ నమోదు · అవును కోసం", "wait"], ["కోడ్ ••77", `${sofa} · రేపు ఉదయం`, "రావాలి", ""], ["కోడ్ ••05", "డైనింగ్ టేబుల్", "అయిపోయింది", "wait"], ["కోడ్ ••60", sofa, "రద్దు చేశారు", "wait"], ["కోడ్ ••48", sofa, "గడువు ముగిసింది", "wait"]].map((x) => card({ thumb: "users", t: x[0], s: x[1], r: `<em class="pl ${x[3]}">${x[2]}</em>`, to: "P3" })).join("") +
      note(`${ic("lock", 14)} కొనుగోలుదారు పేరు, నంబర్ మీకు కనిపించవు — కోడ్ చివరి 2 అంకెలే. 'ఖరారు' అయ్యాకే సంపాదన లెక్కలోకి.`) })],
    ["W5", "ప్రమోటర్‌కు ఖరారు సందేశం", "Promoter is told the moment it is confirmed", wa({ name: "Bharosa AI", sub: "ప్రమోటర్", icon: "mega", backTo: "P5", msgs: [
      { t: `అమ్మకం ఖరారు ✅<br>${sofa} · ${shop}<br>కోడ్ ••31 · కొనుగోలుదారు 'అవును'<br>మీ సంపాదన: <b>${rs(500)}</b> · షాప్ 7 రోజుల్లో నేరుగా ఇస్తుంది.`, btns: [["నా సంపాదన", "P3", "rupee"]] },
      { t: "<small>మీ WhatsApp 24 గంటల విండో మూసి ఉంటే ఈ సందేశం రాదు — యాప్‌లో 'నా కొనుగోలుదారులు' లో అదే కనిపిస్తుంది.</small>" }] })],
    ["O2x", "రాలేదు: కోడ్ గడువు", "Buyer did not come: code expires, no penalty", O({ te: "విజిట్ కోడ్", en: "Code expired", backTo: "O3", body:
      `<div class="empty">${ic("clock", 40)}<b>కోడ్ 7712 గడువు ముగిసింది</b><span>కాట్ + మ్యాట్రెస్ · 12 డిసెం</span></div>` +
      row(btn("మళ్ళీ కోడ్ కావాలి", "check", "O2b", "sm pri"), btn("ఇలాంటివి", "bag", "O0", "sm")) +
      `<ul class="rules">${["రాకపోవడం తప్పు కాదు; జరిమానా లేదు", "షాప్‌కు 'రాలేదు' ట్యాబ్‌లో కనిపిస్తుంది; ఏమీ చేయనక్కర్లేదు", "ప్రమోటర్‌కు 'గడువు ముగిసింది' — సంపాదన లేదు", "ఒకే వ్యక్తి 3 సార్లు రాకపోతే, ఒకేసారి 2 ఓపెన్ కోడ్లు మాత్రమే"].map((r) => `<li>${ic("check", 14)}${r}</li>`).join("")}</ul>` })],
    ["C10s", "షాప్: సరుకు అయిపోయింది", "Stock ran out while buyers hold codes", B({ te: "సరుకు అయిపోయింది", en: "Stock-out with open codes", backTo: "C10", body:
      card({ thumb: "sofa", t: "డైనింగ్ టేబుల్ 6 కుర్చీలు", s: "మిగిలింది 0 · ఓపెన్ కోడ్లు 2" }) +
      chips(["క్షమాపణ పంపు + ఇలాంటి ఆఫర్లు", "మళ్ళీ వస్తుంది — తేదీ చెప్పు"], 1, "కోడ్ ఉన్న 2 మందికి ఏం చెప్పాలి?") +
      field("ఎప్పుడు వస్తుంది", "<b class='acc'>16 డిసెం</b> · అదే ధరకు") +
      `<ul class="rules">${["2 మందికి వారి కోడ్ స్క్రీన్‌లో వెంటనే తెలుస్తుంది", "వారి కోడ్లు 16 డిసెం వరకు చెల్లుతాయి — అదే ధర", "ప్రమోటర్లకు 'అయిపోయింది' — పెండింగ్ ఏదీ పోదు", "అయిపోయిన తర్వాత కొత్త కోడ్లు ఇవ్వం"].map((r) => `<li>${ic("check", 14)}${r}</li>`).join("")}</ul>` +
      btn("పంపు", "send", "O2s", "pri wide") })],
    ["O2s", "కొనుగోలుదారు: అయిపోయింది", "Buyer is told before travelling", O({ te: "విజిట్ కోడ్", en: "Stock-out notice on the code screen", backTo: "O3", body:
      `<div class="empty">${ic("bell", 40)}<b>క్షమించండి — ప్రస్తుతం అయిపోయింది</b><span>డైనింగ్ టేబుల్ · ${shop}</span></div>` +
      `<div class="hero"><span>షాప్ చెప్పింది</span><b>16 డిసెం</b><small>మళ్ళీ వస్తుంది · మీ కోడ్ 3302 అదే ధరకు చెల్లుతుంది</small></div>` +
      row(btn("వేచి ఉంటాను", "clock", "O3", "sm pri"), btn("వద్దు, రద్దు", "x", "O3", "sm")) + btn("ఇలాంటి ఆఫర్లు దగ్గర్లో", "bag", "O0", "wide") })],
    ["O2n", "కొనుగోలుదారు 'కాదు' అంటే", "Buyer says NO: dispute, decided in 48 hours", O({ te: "ఏం జరిగింది?", en: "Buyer answered NO", backTo: "O2c", body:
      card({ thumb: "flag", t: `${shop} · ${rs(13900)}`, s: "కోడ్ 4831 · మీరు 'కాదు' అన్నారు" }) +
      chips(["నేను కొనలేదు", "మొత్తం వేరు", "వేరే వస్తువు", "నా కోడ్ ఎవరో వాడారు"], 1, "కారణం") + field("ఒక మాట (ఐచ్ఛికం)", "₹12,900 కి ఇచ్చారు") +
      btn("పంపు", "send", "K3", "pri wide") +
      steps([["షాప్‌కు అడుగుతాం", "సరిచేయవచ్చు"], ["48 గం. లో సరిచేయకపోతే", "సమన్వయకర్త నిర్ణయం"], ["నిర్ణయం వరకు", "ప్రమోటర్ సంపాదన 'వివాదం'"]], 0) })],
    ["C11", "ఫలితం: రావడం నుంచి ఖరారు వరకు", "Outcome: from code to confirmed sale", B({ te: "వస్తున్నవారు · ఫలితం", en: "This month: codes → visits → confirmed", backTo: "C0", body:
      `<div class="bars" style="height:140px">${[["కోడ్లు", 100, 38], ["వచ్చారు", 71, 27], ["ఖరారు", 66, 25], ["రాలేదు", 24, 9], ["అయిపోయి", 5, 2]].map((d) => `<div><i style="height:${d[1]}%"></i><span style="text-align:center;line-height:1.2"><b style="color:#fff">${d[2]}</b><br>${d[0]}</span></div>`).join("")}</div>` +
      stats([["22", "ఇద్దరూ ఖరారు"], ["3", "షాప్ ఖరారు (48 గం.)"], ["1", "వివాదం"]]) +
      card({ thumb: "rupee", t: "ఖరారు అమ్మకాలు", s: "25 · వీటిలో 18 ప్రమోటర్ల ద్వారా", r: `<b class="acc">${rs(165900)}</b>` }) + card({ thumb: "mega", t: "ప్రమోటర్లకు ఇవ్వాల్సింది", s: "చెల్లించారు ₹6,500 · మిగిలింది ₹1,500", r: btn("చెల్లింపులు", "rupee", "C6", "sm") }) +
      note("అదనపు అమ్మకాల నివేదికలో 'ఇద్దరూ ఖరారు' మరియు 'షాప్ ఖరారు' విడిగా చూపుతాం.") })]
  ];
})();
