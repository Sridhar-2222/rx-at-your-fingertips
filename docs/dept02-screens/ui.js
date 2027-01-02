/* Dept 02 screen kit: every phone screen is built from these helpers (no images, vector only). */
window.UI = (() => {
  const P = {
    home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.8.4-1 1-1 1.7M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
    mic: '<path d="M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    tag: '<path d="M3 12V4h8l10 10-8 8zM7.5 7.5h.01"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    share: '<path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v13"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    pin: '<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
    rupee: '<path d="M6 3h12M6 8h12M6 13l8.5 8M6 13h3a5 5 0 0 0 0-10"/>',
    chart: '<path d="M3 3v18h18M7 16v-5M12 16V8M17 16v-8"/>',
    chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
    brief: '<path d="M3 7h18v13H3zM8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
    store: '<path d="M3 9l1.5-5h15L21 9M4 9v11h16V9M3 9h18M9 20v-6h6v6"/>',
    flag: '<path d="M4 22V4s1-1 4-1 5 2 8 2 4-1 4-1v11s-1 1-4 1-5-2-8-2-4 1-4 1"/>',
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    back: '<path d="M15 18l-6-6 6-6"/>',
    star: '<path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
    bag: '<path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0"/>',
    mega: '<path d="M3 11v2a1 1 0 0 0 1 1h3l5 4V6L7 10H4a1 1 0 0 0-1 1zM16 8a5 5 0 0 1 0 8M19 5a9 9 0 0 1 0 14"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    cal: '<path d="M3 5h18v16H3zM16 3v4M8 3v4M3 10h18"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>',
    off: '<path d="M1 1l22 22M16.7 11.1A11 11 0 0 1 19 12.5M5 12.5a11 11 0 0 1 5.2-2.9M8.5 16a5 5 0 0 1 7 0M12 20h.01"/>',
    ring: '<circle cx="8" cy="9" r="4"/><circle cx="16" cy="15" r="4"/><circle cx="17" cy="6" r="2.5"/>',
    send: '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>',
    sofa: '<path d="M4 11V8a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v3M2 13a2 2 0 0 1 4 0v2h12v-2a2 2 0 0 1 4 0v5H2zM5 18v2M19 18v2"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    gift: '<path d="M20 12v10H4V12M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>',
    thread: '<path d="M4 20L20 4M14 4h6v6M7 7l3 3M10 4l1 1"/>',
    pot: '<path d="M5 10h14v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM3 10h18M9 6c0-1 1-2 1-3M14 6c0-1 1-2 1-3"/>',
    bed: '<path d="M2 18V6M2 12h20v6M22 18v-6a3 3 0 0 0-3-3h-8v3M6 10a1.5 1.5 0 1 0 0-.1"/>'
  };
  const ic = (n, s = 18) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || P.info}</svg>`;
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const go = (to) => (to ? ` data-to="${to}"` : "");

  /* header "photo space": a vector scene per app, single accent */
  function art(kind, acc) {
    const big = { biz: "store", buy: "bag", pro: "mega", co: "pin", job: "brief", emp: "users", home: "home", learn: "book", circ: "ring", store: "store" }[kind] || "star";
    return `<svg class="art" viewBox="0 0 360 112" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="360" height="112" fill="${acc}" opacity=".16"/>
      <circle cx="300" cy="18" r="62" fill="${acc}" opacity=".22"/>
      <circle cx="40" cy="120" r="70" fill="${acc}" opacity=".14"/>
      <path d="M0 92 Q90 64 180 86 T360 78 V112 H0z" fill="${acc}" opacity=".25"/>
      <path d="M0 102 Q120 84 240 100 T360 96 V112 H0z" fill="#0e0c15" opacity=".55"/>
      <g transform="translate(272 22)"><rect width="62" height="62" rx="18" fill="${acc}" opacity=".9"/><g transform="translate(15 15)" color="#0e0c15"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${P[big]}</svg></g></g>
    </svg>`;
  }

  /* one app screen */
  function screen(o) {
    const nav = o.nav === false ? "" : `<nav class="bb">${[["home", "హోమ్", o.homeTo], ["bell", "అలర్ట్స్", o.alertTo], ["help", "సహాయం", "HELP"], ["info", "గురించి", "ABOUT"]].map(([i, t, to], k) => `<button class="${k === 0 && o.atHome ? "on" : ""}"${go(to)}>${ic(i, 20)}<span>${t}</span></button>`).join("")}</nav>`;
    return `<div class="ph app" style="--a:${o.acc}">
      <header class="hd">${art(o.art, o.acc)}
        <div class="hdt">${o.backTo ? `<button class="bk"${go(o.backTo)} aria-label="వెనక్కి">${ic("back", 20)}</button>` : ""}
          <div><div class="crumb">${esc(o.crumb || "")}</div><h1>${esc(o.te)}</h1><div class="en">${esc(o.en)}</div></div>
          <button class="mic" aria-label="మాట్లాడండి" data-to="VOICE">${ic("mic", 20)}</button></div>
      </header>
      <main class="sc">${o.body}
        ${o.suggest === false ? "" : `<button class="sug" data-to="SUGGEST">${ic("edit", 15)} మార్పు సూచించండి · Suggest a change</button>`}
        <div class="smp">నమూనా డేటా · Sample data</div>
      </main>${nav}</div>`;
  }

  const stats = (a) => `<div class="st">${a.map((x) => `<div><b>${esc(x[0])}</b><span>${esc(x[1])}</span></div>`).join("")}</div>`;
  const big = (t, i, to, sub) => `<button class="big"${go(to)}>${ic(i || "plus", 22)}<span>${esc(t)}${sub ? `<small>${esc(sub)}</small>` : ""}</span></button>`;
  const btn = (t, i, to, kind) => `<button class="btn ${kind || ""}"${go(to)}>${i ? ic(i, 17) : ""}<span>${esc(t)}</span></button>`;
  const row = (...b) => `<div class="row">${b.join("")}</div>`;
  const sec = (t, to) => `<div class="sec"><h2>${esc(t)}</h2>${to ? `<button${go(to)}>అన్నీ చూడు</button>` : ""}</div>`;
  const card = (o) => `<div class="cd"${go(o.to)}>${o.thumb ? `<div class="th">${ic(o.thumb, 22)}</div>` : ""}<div class="cdx"><b>${esc(o.t)}</b>${o.s ? `<span>${esc(o.s)}</span>` : ""}${o.s2 ? `<span class="m">${esc(o.s2)}</span>` : ""}</div>${o.r ? `<div class="cdr">${o.r}</div>` : ""}</div>`;
  const pill = (t, k) => `<em class="pl ${k || ""}">${esc(t)}</em>`;
  const field = (l, v, k) => `<label class="fd ${k || ""}"><span>${esc(l)}</span><div>${v}</div></label>`;
  const chips = (a, on, label) => `${label ? `<div class="lb">${esc(label)}</div>` : ""}<div class="cp">${a.map((x, i) => `<span class="${(Array.isArray(on) ? on.includes(i) : on === i) ? "on" : ""}">${esc(x)}</span>`).join("")}</div>`;
  const tog = (t, on, s) => `<div class="tg"><div><b>${esc(t)}</b>${s ? `<span>${esc(s)}</span>` : ""}</div><i class="${on ? "on" : ""}"></i></div>`;
  const tabs = (a, on) => `<div class="tb">${a.map((x, i) => `<span class="${i === on ? "on" : ""}">${esc(x)}</span>`).join("")}</div>`;
  const poster = (t, s, i) => `<div class="po"><div>${ic(i || "star", 26)}</div><p><b>${esc(t)}</b><span>${esc(s)}</span></p></div>`;
  const note = (t, k) => `<p class="nt ${k || ""}">${t}</p>`;
  const photo = (i, label, n) => `<div class="pic">${Array.from({ length: n || 1 }, () => `<div>${ic(i, 34)}</div>`).join("")}${label ? `<span>${esc(label)}</span>` : ""}</div>`;
  const steps = (a, at) => `<ol class="sp">${a.map((x, i) => `<li class="${i < at ? "done" : i === at ? "now" : ""}"><i>${i < at ? ic("check", 12) : i + 1}</i><span>${esc(x[0])}${x[1] ? `<small>${esc(x[1])}</small>` : ""}</span></li>`).join("")}</ol>`;
  const code = (c, s) => `<div class="code"><b>${esc(c)}</b><span>${esc(s)}</span></div>`;

  /* WhatsApp chat screen */
  function wa(o) {
    const msg = (m) => {
      if (m.day) return `<div class="wd">${esc(m.day)}</div>`;
      const cls = m.me ? "me" : "bot";
      return `<div class="wm ${cls}">${m.img ? `<div class="wimg" style="--a:${m.img}">${ic(m.imgIcon || "star", 40)}<b>${esc(m.imgT || "")}</b><span>${esc(m.imgS || "")}</span></div>` : ""}${m.link ? `<div class="wlink"><div class="wli" style="--a:${m.link.acc}">${ic(m.link.icon, 26)}</div><div><b>${esc(m.link.t)}</b><span>${esc(m.link.s)}</span><small>${esc(m.link.u)}</small></div></div>` : ""}<p>${m.t}</p><time>${m.time || "10:42"}${m.me ? " ✓✓" : ""}</time>${m.btns ? `<div class="wb">${m.btns.map((b) => `<button${go(b[1])}>${b[2] ? ic(b[2], 15) : ""}${esc(b[0])}</button>`).join("")}</div>` : ""}</div>`;
    };
    return `<div class="ph wa"><header class="wh"><button class="bk" data-to="${o.backTo || ""}">${ic("back", 20)}</button><div class="wav">${ic(o.icon || "chat", 20)}</div><div><b>${esc(o.name || "Bharosa AI")}</b><span>${esc(o.sub || "బిజినెస్ ఖాతా")}</span></div></header>
      <main class="wc">${o.msgs.map(msg).join("")}<div class="smp w">నమూనా డేటా · Sample data</div></main>
      <footer class="wf"><span>సందేశం టైప్ చేయండి</span><i>${ic("mic", 20)}</i></footer></div>`;
  }
  return { ic, esc, screen, wa, stats, big, btn, row, sec, card, pill, field, chips, tog, tabs, poster, note, photo, steps, code };
})();
