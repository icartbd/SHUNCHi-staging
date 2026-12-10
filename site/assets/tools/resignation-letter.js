/* SHUNCHi Resignation Letter Builder. FlowCV-style editor: Overview / Content / Customize / Writing help.
   Everything runs in the browser; nothing is uploaded except the profile copy saved
   on download (see the login gate below). Loaded only by tools/resignation-letter.html.
   Data model v1: 10 single-entry sections (sender, date, recipient, subject, details,
   reason, handover, gratitude, request, signoff). Architecture mirrors build-cv.js. */
(function () {
  "use strict";
  var KEY = "shunchi-resign-v1";
  var root = document.getElementById("cvb");
  if (!root) return;

  /* ---------------------------------------------------------------- helpers */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function isBn() { return document.documentElement.lang === "bn"; }
  function bi(en, bn) { return '<span class="en">' + esc(en) + '</span><span class="bn">' + esc(bn) + "</span>"; }
  function L(en, bn) { return isBn() ? bn : en; }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  var COLORS = ["#1F62E8", "#0B3C8C", "#0E7490", "#0F766E", "#15803D", "#4D7C0F", "#A16207", "#C2410C",
    "#B91C1C", "#BE123C", "#A21CAF", "#7E22CE", "#4338CA", "#1E293B", "#374151", "#78350F",
    "#0369A1", "#047857", "#9A3412", "#9F1239", "#6D28D9", "#115E59", "#334155", "#B45309"];
  var TEMPLATES = [
    { id: "classic", en: "Classic", bn: "ক্লাসিক" }, { id: "modern", en: "Modern", bn: "মডার্ন" },
    { id: "minimal", en: "Minimal", bn: "মিনিমাল" }, { id: "executive", en: "Executive", bn: "এক্সিকিউটিভ" },
    { id: "bold", en: "Bold", bn: "বোল্ড" }, { id: "elegant", en: "Elegant", bn: "এলিগ্যান্ট" },
    { id: "creative", en: "Creative", bn: "ক্রিয়েটিভ" }, { id: "compact", en: "Compact", bn: "কমপ্যাক্ট" },
    { id: "formal", en: "Formal", bn: "ফরমাল" }, { id: "banner", en: "Banner", bn: "ব্যানার" }
  ];
  var FONTS = {
    sans: { en: "Clean sans", bn: "সাদামাটা সান্স", css: '"DM Sans","Anek Bangla","Nirmala UI","Segoe UI",Arial,sans-serif' },
    serif: { en: "Classic serif", bn: "ক্লাসিক সেরিফ", css: 'Georgia,"Anek Bangla","Nirmala UI","Times New Roman",serif' },
    bangla: { en: "Bangla friendly", bn: "বাংলা-বান্ধব", css: '"Anek Bangla","Nirmala UI","Noto Sans Bengali","Segoe UI",Arial,sans-serif' }
  };
  var WEAK_WORDS = ["good", "hardworking", "responsible for", "helped", "various", "etc", "very", "really", "worked on", "did", "nice", "great", "a lot", "many", "things", "stuff", "just"];
  var TONE_WORDS = ["gonna", "wanna", "hey", "cheers", "ASAP", "btw", "hate", "terrible", "unfair", "quit", "fed up", "I demand"];
  var NOTICE_OPTS = [
    ["1w", "1 week", "১ সপ্তাহ"], ["2w", "2 weeks", "২ সপ্তাহ"], ["1m", "1 month", "১ মাস"],
    ["60d", "60 days (Labour Act s.27)", "৬০ দিন (শ্রম আইন ধারা ২৭)"], ["2m", "2 months", "২ মাস"],
    ["3m", "3 months", "৩ মাস"], ["custom", "Custom date", "নিজের তারিখ"]
  ];
  var NOTICE_TEXT = { "1w": "1 week", "2w": "2 weeks", "1m": "1 month", "60d": "60 days", "2m": "2 months", "3m": "3 months" };
  var REASON_OPTS = [
    ["none", "No reason given", "কোনো কারণ দেওয়া হয়নি"], ["personal", "Personal reasons", "ব্যক্তিগত কারণ"],
    ["new", "New opportunity", "নতুন সুযোগ"], ["studies", "Higher studies", "উচ্চশিক্ষা"],
    ["custom", "Custom", "নিজের মতো করে"]
  ];
  var SIGNOFF_OPTS = [["sincerely", "Sincerely", "আন্তরিকভাবে"], ["respectfully", "Respectfully", "শ্রদ্ধাসহকারে"]];
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  /* Section registry — single source of truth. Order is letter order. */
  var SECTIONS = [
    { id: "sender", en: "Your details", bn: "আপনার তথ্য", icon: "◉" },
    { id: "date", en: "Date", bn: "তারিখ", icon: "▤" },
    { id: "recipient", en: "Recipient", bn: "প্রাপক", icon: "✉" },
    { id: "subject", en: "Subject", bn: "বিষয়", icon: "☰" },
    { id: "details", en: "Notice & last day", bn: "নোটিশ ও শেষ দিন", icon: "▣" },
    { id: "reason", en: "Reason (optional)", bn: "কারণ (ঐচ্ছিক)", icon: "?" },
    { id: "handover", en: "Handover", bn: "হস্তান্তর", icon: "⇄" },
    { id: "gratitude", en: "Thank you", bn: "ধন্যবাদ", icon: "♡" },
    { id: "request", en: "Requests", bn: "অনুরোধ", icon: "✎" },
    { id: "signoff", en: "Sign-off", bn: "সমাপনী", icon: "✍" }
  ];
  function secDef(id) { for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i].id === id) return SECTIONS[i]; return SECTIONS[0]; }
  function rowTitle(secId) {
    if (secId === "sender") return state.sender.name || L("Your details", "আপনার তথ্য");
    if (secId === "date") return fmtDate(parseISO(state.date)) || L("Date", "তারিখ");
    if (secId === "recipient") return (state.recipient.name || L("Recipient", "প্রাপক")) + (state.recipient.company ? ", " + state.recipient.company : "");
    if (secId === "subject") return subjectText(state) || L("Subject", "বিষয়");
    if (secId === "details") { var d = lastWorkingDay(state); return (NOTICE_TEXT[state.notice] || L("Custom date", "নিজের তারিখ")) + (d ? " · " + fmtDate(d) : ""); }
    if (secId === "reason") return reasonLabel(state.reason);
    if (secId === "handover") return state.handover.to || L("Handover", "হস্তান্তর");
    if (secId === "gratitude") { var t = (state.gratitude || "").trim(); return t ? t.slice(0, 60) + (t.length > 60 ? "…" : "") : L("Thank you", "ধন্যবাদ"); }
    if (secId === "request") {
      var parts = [];
      if (state.reqRelieving) parts.push(L("Relieving letter", "রিলিজিং লেটার"));
      if (state.reqExperience) parts.push(L("Experience certificate", "অভিজ্ঞতার সনদ"));
      if (state.reqNote.trim()) parts.push(state.reqNote.trim().slice(0, 40));
      return parts.length ? parts.join(" · ") : L("Requests", "অনুরোধ");
    }
    if (secId === "signoff") return (state.signoff === "respectfully" ? L("Respectfully", "শ্রদ্ধাসহকারে") : L("Sincerely", "আন্তরিকভাবে")) + ", " + (state.sigName || state.sender.name || "");
    return "";
  }
  function reasonLabel(r) {
    if (r === "personal") return L("Personal reasons", "ব্যক্তিগত কারণ");
    if (r === "new") return L("New opportunity", "নতুন সুযোগ");
    if (r === "studies") return L("Higher studies", "উচ্চশিক্ষা");
    if (r === "custom") return (state.reasonText || "").trim() || L("Custom reason", "নিজের কারণ");
    return L("No reason given", "কোনো কারণ দেওয়া হয়নি");
  }

  /* ---------------------------------------------------------------- dates */
  function todayStr() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function parseISO(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || "");
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    if (d.getFullYear() !== +m[1] || d.getMonth() !== +m[2] - 1 || d.getDate() !== +m[3]) return null;
    return d;
  }
  function isoOf(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function addDays(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  function addMonths(d, n) {
    var x = new Date(d.getFullYear(), d.getMonth() + n, 1);
    var last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate();
    x.setDate(Math.min(d.getDate(), last));
    return x;
  }
  function fmtDate(d) { return d ? d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear() : ""; }
  function lastWorkingDay(d) {
    var from = parseISO(d.date);
    if (!from) return null;
    if (d.notice === "1w") return addDays(from, 7);
    if (d.notice === "2w") return addDays(from, 14);
    if (d.notice === "1m") return addMonths(from, 1);
    if (d.notice === "60d") return addDays(from, 60);
    if (d.notice === "2m") return addMonths(from, 2);
    if (d.notice === "3m") return addMonths(from, 3);
    if (d.notice === "custom") return parseISO(d.customDate);
    return null;
  }
  function subjectText(d) { return (d.subject || "").trim() || ((d.sender.title || "").trim() ? "Resignation from the position of " + d.sender.title.trim() : ""); }

  /* ---------------------------------------------------------------- state */
  function blank() {
    return { v: 1, tpl: "classic", color: COLORS[0], font: "sans", fs: "m", letterLang: "en",
      sender: { name: "", title: "", dept: "", empId: "", email: "", phone: "" },
      date: todayStr(),
      recipient: { name: "", title: "", company: "", address: "" },
      subject: "", notice: "60d", customDate: "", emailVersion: false,
      reason: "none", reasonText: "",
      handover: { to: "", tasks: "" },
      gratitude: "",
      reqRelieving: true, reqExperience: true, reqNote: "",
      waiver: false, waiverDate: "",
      signoff: "sincerely", sigName: "",
      secShow: { sender: true, date: true, recipient: true, subject: true, details: true, reason: true, handover: true, gratitude: true, request: true, signoff: true } };
  }
  function s(v, n) { return typeof v === "string" ? v.slice(0, n || 400) : (typeof v === "number" ? String(v) : ""); }
  function enumOf(v, list2, def) { return list2.indexOf(v) >= 0 ? v : def; }
  function clean(o) {                       /* rebuilds a full, safe v1 state from anything loaded */
    var b = blank(); o = (o && typeof o === "object") ? o : {};
    var sd = o.sender || {}, rc = o.recipient || {}, ho = o.handover || {};
    b.tpl = TEMPLATES.some(function (t) { return t.id === o.tpl; }) ? o.tpl : "classic";
    b.color = /^#[0-9a-f]{6}$/i.test(o.color || "") ? o.color : COLORS[0];
    b.font = FONTS[o.font] ? o.font : "sans";
    b.fs = ["s", "m", "l"].indexOf(o.fs) >= 0 ? o.fs : "m";
    b.letterLang = o.letterLang === "bn" ? "bn" : "en";
    b.sender = { name: s(sd.name, 80), title: s(sd.title, 100), dept: s(sd.dept, 100), empId: s(sd.empId, 40), email: s(sd.email, 120), phone: s(sd.phone, 40) };
    b.date = parseISO(o.date) ? o.date : todayStr();
    b.recipient = { name: s(rc.name, 80), title: s(rc.title, 100), company: s(rc.company, 120), address: s(rc.address, 300) };
    b.subject = s(o.subject, 200);
    b.notice = enumOf(o.notice, ["1w", "2w", "1m", "60d", "2m", "3m", "custom"], "60d");
    b.customDate = parseISO(o.customDate) ? o.customDate : "";
    b.emailVersion = !!o.emailVersion;
    b.reason = enumOf(o.reason, ["none", "personal", "new", "studies", "custom"], "none");
    b.reasonText = s(o.reasonText, 300);
    b.handover = { to: s(ho.to, 80), tasks: s(ho.tasks, 1200) };
    b.gratitude = s(o.gratitude, 1500);
    b.reqRelieving = o.reqRelieving !== false;
    b.reqExperience = o.reqExperience !== false;
    b.reqNote = s(o.reqNote, 300);
    b.waiver = !!o.waiver;
    b.waiverDate = parseISO(o.waiverDate) ? o.waiverDate : "";
    b.signoff = o.signoff === "respectfully" ? "respectfully" : "sincerely";
    b.sigName = s(o.sigName, 80);
    if (o.secShow && typeof o.secShow === "object") { SECTIONS.forEach(function (x) { b.secShow[x.id] = o.secShow[x.id] !== false; }); }
    return b;
  }
  function load() {
    try {
      var r = localStorage.getItem(KEY);
      if (r) { state = clean(JSON.parse(r)); return; }
    } catch (e) { state = blank(); }
  }
  var saveTimer = 0;
  function save() { clearTimeout(saveTimer); saveTimer = setTimeout(function () { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }, 250); }
  /* Write to storage at once (used before any login window and when the page is left), so nothing typed is ever lost. */
  function flushSave() { clearTimeout(saveTimer); try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  window.addEventListener("pagehide", flushSave);
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") flushSave(); });
  function isEmpty() {
    var sn = state.sender, rc = state.recipient;
    return !(sn.name || sn.title || sn.dept || sn.empId || sn.email || sn.phone ||
      rc.name || rc.title || rc.company || rc.address || state.subject ||
      state.reason !== "none" || state.reasonText.trim() ||
      state.handover.to || state.handover.tasks.trim() || state.gratitude.trim() ||
      state.reqNote.trim() || state.waiver);
  }
  function getp(path) { if (!path) return undefined; var o = state; path.split(".").forEach(function (k) { o = o == null ? o : o[k]; }); return o; }
  function setp(path, val) {
    if (!path) return;
    var ks = path.split("."), o = state;
    for (var i = 0; i < ks.length - 1; i++) o = o[ks[i]];
    o[ks[ks.length - 1]] = val;
  }
  function secDone(id) {
    var sn = state.sender, rc = state.recipient;
    if (id === "sender") return !!(sn.name && (sn.email || sn.phone));
    if (id === "date") return !!parseISO(state.date);
    if (id === "recipient") return !!(rc.name && rc.company);
    if (id === "subject") return !!subjectText(state);
    if (id === "details") return !!lastWorkingDay(state);
    if (id === "reason") return state.reason !== "none";
    if (id === "handover") return !!(state.handover.to || state.handover.tasks.trim());
    if (id === "gratitude") return !!state.gratitude.trim();
    if (id === "request") return !!(state.reqRelieving || state.reqExperience || state.reqNote.trim());
    if (id === "signoff") return !!(state.sigName || sn.name);
    return false;
  }
  function doneCount() { return SECTIONS.filter(function (sd) { return secDone(sd.id); }).length; }

  /* ---------------------------------------------------------------- presets (one fictional person throughout) */
  function presetData(kind) {
    var t = todayStr(), today = parseISO(t);
    var b = blank();
    b.sender = { name: "Rahim Uddin", title: "Sales Executive", dept: "Sales Department", empId: "EMP-1024", email: "rahim@example.com", phone: "01700-000000" };
    b.date = t;
    b.recipient = { name: "Karim Ahmed", title: "Branch Manager", company: "ABC Trading Ltd.", address: "House 12, Road 5, Dhanmondi, Dhaka" };
    b.subject = "";
    b.handover = { to: "Karim Ahmed", tasks: "I am preparing handover notes for my current accounts and will brief the team before my last day." };
    b.reqRelieving = true; b.reqExperience = true; b.reqNote = "";
    b.signoff = "sincerely"; b.sigName = "";
    if (kind === "gratitude") {
      b.notice = "1m";
      b.gratitude = "I want to thank you, and the whole team, for the support, guidance and kindness I have received at ABC Trading Ltd. Working here has taught me a great deal, and I will always be grateful for the opportunities I was given and the colleagues I worked with.";
      b.handover.tasks = "I will hand over my open accounts with full notes, and I am happy to train whoever takes over my work.";
    } else if (kind === "short") {
      b.notice = "1w"; b.reason = "new"; b.waiver = true; b.waiverDate = isoOf(addDays(today, 3));
      b.gratitude = "Thank you for the opportunities I have had at ABC Trading Ltd. I have enjoyed working with the team, and I am grateful for everything I have learned here.";
      b.handover.tasks = "I will finish my open orders and leave clear handover notes for the team.";
    } else if (kind === "email") {
      b.emailVersion = true; b.notice = "1m";
      b.gratitude = "Thank you for your support during my time at ABC Trading Ltd. I have valued working with you and the team.";
      b.handover.tasks = "I will share handover notes for my current accounts before my last day.";
    } else { /* "formal" — also the example */
      b.notice = "60d";
      b.gratitude = "Thank you for the opportunities and support during my time at ABC Trading Ltd. I have learned a great deal here, and I am grateful for the experience.";
    }
    return b;
  }
  var SAMPLE = presetData("formal");

  /* ---------------------------------------------------------------- editor tabs */
  var TABS = [
    { id: "overview", en: "Overview", bn: "সার্বিক" },
    { id: "content", en: "Content", bn: "বিষয়বস্তু" },
    { id: "customize", en: "Customize", bn: "সাজান" },
    { id: "ai", en: "Writing help", bn: "লেখার সাহায্য" }
  ];
  var stepsEl = $("#cvb-steps"), bodyEl = $("#cvb-body"), barEl = $("#cvb-bar");
  var step = 1; /* editor tab index: 0 Overview, 1 Content, 2 Customize, 3 Writing help */
  var collapsed = {}; /* section id -> true when collapsed in the Content tab */
  var focusSec = null; /* section id to open expanded when entering the Content tab */
  var drawerSec = null, pendingFocusK = null;

  function renderTabs() {
    stepsEl.innerHTML = TABS.map(function (t, i) {
      return '<button type="button" class="cvb-step' + (secDoneForTab(i) ? " done" : "") + '" data-go="' + i + '"' + (i === step ? ' aria-current="step"' : "") + ">" + bi(t.en, t.bn) + "</button>";
    }).join("");
    var done = doneCount();
    if (barEl && barEl.firstElementChild) barEl.firstElementChild.style.width = Math.round(100 * done / SECTIONS.length) + "%";
    var cur = stepsEl.querySelector("[aria-current]"); if (cur) { try { var sr = stepsEl.getBoundingClientRect(), cr = cur.getBoundingClientRect(); if (cr.left < sr.left) stepsEl.scrollLeft -= sr.left - cr.left; else if (cr.right > sr.right) stepsEl.scrollLeft += cr.right - sr.right; } catch (e) {} }
  }
  function secDoneForTab(i) { return i === 0 ? doneCount() === SECTIONS.length : i === 1 ? doneCount() > 0 : false; }

  function renderBody(keepFocus) {
    var t = TABS[step];
    var fk = keepFocus && document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute("data-k");
    var html = "";
    if (t.id === "overview") html = overviewPane();
    else if (t.id === "content") html = contentPane();
    else if (t.id === "customize") html = customizePane();
    else html = aiPane();
    bodyEl.innerHTML = html;
    if (fk) { var el = bodyEl.querySelector('[data-k="' + fk + '"]'); if (el) { el.focus(); try { var n = el.value.length; el.setSelectionRange(n, n); } catch (e) {} } }
    afterBody();
  }

  /* ---------------------------------------------------------------- overview tab */
  function overviewPane() {
    var done = doneCount(), words = letterWords(state), last = lastWorkingDay(state);
    var rows = SECTIONS.map(function (sd) {
      var ok = secDone(sd.id);
      return '<button type="button" class="cvb-ov-row' + (ok ? " done" : "") + '" data-act="ov-sec" data-sec="' + sd.id + '"><span class="cvb-ov-ic">' + (ok ? "✓" : sd.icon) + '</span><span class="cvb-ov-name">' + bi(sd.en, sd.bn) + '</span><span class="cvb-ov-count">' +
        (ok ? esc(rowTitle(sd.id) || "") : L("Empty", "খালি")) + '</span><span class="cvb-ov-state">' + (ok ? L("Done", "শেষ") : L("To do", "বাকি")) + '</span><span class="cvb-ov-chev">›</span></button>';
    }).join("");
    return '<img class="cvb-brand" src="../assets/shunchi-logo.png" alt="SHUNCHi" onerror="this.style.display=\'none\'">' +
      '<h2>' + bi("Overview", "সার্বিক") + '</h2><p class="cvb-tip">' + bi("See what is done and what is still missing, then jump straight to it.", "কী শেষ হয়েছে আর কী বাকি আছে দেখুন, তারপর সরাসরি সেখানে যান।") + "</p>" +
      '<div id="cvb-saved" class="cvb-saved" hidden></div>' +
      '<div class="cvb-ov-prog"><i style="width:' + Math.round(100 * done / SECTIONS.length) + '%"></i></div>' +
      '<div class="cvb-ov-stats"><div class="cvb-ov-stat"><b>' + done + " / " + SECTIONS.length + "</b><span>" + bi("Sections done", "সেকশন শেষ") + "</span></div>" +
      '<div class="cvb-ov-stat"><b>' + words + "</b><span>" + bi("Letter words", "চিঠিতে শব্দ") + "</span></div>" +
      '<div class="cvb-ov-stat"><b>' + esc(last ? fmtDate(last) : "—") + "</b><span>" + bi("Last working day", "শেষ কর্মদিবস") + "</span></div></div>" +
      '<div class="cvb-status" role="status"></div>' +
      '<div class="cvb-ov-list">' + rows + "</div>" +
      '<span class="cvb-lab">' + bi("Start from an example", "উদাহরণ থেকে শুরু করুন") + '</span>' +
      '<div class="cvb-tools" style="margin-top:0;padding-top:0;border-top:0"><button type="button" data-act="preset" data-v="formal">' + L("Short & formal", "সংক্ষিপ্ত ও আনুষ্ঠানিক") + '</button><button type="button" data-act="preset" data-v="gratitude">' + L("With gratitude", "কৃতজ্ঞতাসহ") + '</button><button type="button" data-act="preset" data-v="short">' + L("Short notice", "কম নোটিশ") + '</button><button type="button" data-act="preset" data-v="email">' + L("Email version", "ইমেইল সংস্করণ") + "</button></div>" +
      '<div class="cvb-actions"><button type="button" class="btn btn-primary" data-act="pdf">' + bi("Download PDF", "PDF ডাউনলোড") + '</button>' +
      '<button type="button" class="btn btn-ghost" data-act="savefile">' + bi("Save to a file", "ফাইলে সেভ রাখুন") + "</button></div>" +
      '<div class="cvb-tools"><button type="button" data-act="loadfile">' + L("Open a saved file", "সেভ করা ফাইল খুলুন") + '</button><button type="button" data-act="sample">' + L("Fill with an example", "উদাহরণ দিয়ে ভরুন") + '</button><input type="file" id="cvb-file" accept="application/json,.json" hidden></div>' +
      '<button type="button" class="cvb-quiet" data-act="clear">' + L("Start over", "নতুন করে শুরু") + "</button>" +
      '<p class="cvb-msg" id="cvb-msg" role="status" aria-live="polite"></p>' +
      '<p class="cvb-priv">' + bi("Your letter is built on this device. When you download it, a copy is saved to your SHUNCHi profile, so you can open it again any time from My account.", "চিঠি আপনার ডিভাইসেই তৈরি হয়। ডাউনলোড করলে একটি কপি আপনার SHUNCHi প্রোফাইলে সেভ থাকে, যাতে আমার অ্যাকাউন্ট থেকে যেকোনো সময় আবার খুলতে পারেন।") + "</p>";
  }

  /* ---------------------------------------------------------------- content tab */
  function profileCard() {
    var sn = state.sender, nm = (sn.name || "").trim(), ttl = (sn.title || "").trim();
    var contact = [sn.email, sn.phone].filter(Boolean).join(" · ");
    var initials = nm ? nm.split(/\s+/).map(function (w) { return w.charAt(0); }).join("").slice(0, 2).toUpperCase() : "";
    return '<div class="cvb-profile"><div class="cvb-profile-img">' + esc(initials || "👤") + '</div>' +
      '<div class="cvb-profile-t"><b>' + esc(nm || L("Your name", "আপনার নাম")) + "</b><span>" + esc(ttl || L("Add your job title", "আপনার পদবি যোগ করুন")) + "</span>" +
      (contact ? "<span>" + esc(contact) + "</span>" : "") + '</div>' +
      '<button type="button" class="cvb-profile-edit" data-act="open" data-sec="sender">' + L("Edit", "সম্পাদনা") + "</button></div>";
  }
  function contentPane() {
    var out = '<h2>' + bi("Content", "বিষয়বস্তু") + '</h2><p class="cvb-tip">' + bi("Tap a section to open it, then tap Edit to fill it in.", "সেকশন খুলতে ট্যাপ করুন, তারপর Edit চেপে লিখুন।") + "</p>" + profileCard();
    SECTIONS.forEach(function (sd) {
      var open = focusSec === sd.id || !collapsed[sd.id];
      var hidden = state.secShow[sd.id] === false;
      out += '<div class="cvb-sec' + (hidden ? " off" : "") + (secDone(sd.id) ? " done" : "") + '" data-sec="' + sd.id + '">' +
        '<div class="cvb-sec-h"><button type="button" class="cvb-ic" data-act="collapse" data-sec="' + sd.id + '" aria-label="' + L("Open or close", "খুলুন বা বন্ধ করুন") + '">' + (open ? "▾" : "▸") + "</button>" +
        '<button type="button" class="cvb-sec-t" data-act="collapse" data-sec="' + sd.id + '"><span class="cvb-sec-ic">' + sd.icon + '</span><span class="cvb-sec-name">' + bi(sd.en, sd.bn) + "</span></button>" +
        '<button type="button" class="cvb-sec-eye' + (hidden ? " off" : "") + '" data-act="secEye" data-sec="' + sd.id + '" aria-label="' + L("Show or hide this section", "এই সেকশন দেখান বা লুকান") + '" aria-pressed="' + (!hidden) + '">' + (hidden ? "⊘" : "◉") + "</button></div>";
      if (open) {
        out += '<div class="cvb-sec-body"><button type="button" class="cvb-row" data-act="open" data-sec="' + sd.id + '"><span class="cvb-row-t">' + esc(rowTitle(sd.id)) + '</span><span class="cvb-row-e">' + L("Edit", "সম্পাদনা") + " →</span></button></div>";
      }
      out += "</div>";
    });
    return out;
  }

  /* ---------------------------------------------------------------- customize tab */
  /* ---------------------------------------------------------------- customize tab */
  /* Real A4-ratio template miniature: the tool's own sheet renderer at
     small scale, sample content in the user's current colour/font.
     Falls back to the abstract thumb() if the render fails. */
  function miniFor(t) {
    try {
      var s = SAMPLE_VIEW(); s.tpl = t.id;
      var h = buildLetter(s, false);
      return h.replace(/ id="[^"]*"/g, "").replace(/id="[^"]*"/g, "");
    } catch (e) { return thumb(t.id); }
  }
  function tplName() { for (var i = 0; i < TEMPLATES.length; i++) if (TEMPLATES[i].id === state.tpl) return bi(TEMPLATES[i].en, TEMPLATES[i].bn); return state.tpl; }
  function colorLabel() {
    var c = (state.color || "").toUpperCase();
    var n = window.SHChrome ? SHChrome.colorName(c, false) : c;
    var nb = window.SHChrome ? SHChrome.colorName(c, true) : c;
    var name = bi(n, nb);
    return name === c ? c : name + " · " + c;
  }
  function sizeName() { return { s: bi("Compact", "কমপ্যাক্ট"), m: bi("Standard", "স্ট্যান্ডার্ড"), l: bi("Large", "বড়") }[state.fs] || state.fs; }
  function customizePane() {
    var tp = TEMPLATES.map(function (t) {
      var mini = miniFor(t);
      return '<button type="button" data-act="tpl" data-v="' + t.id + '"' + (state.tpl === t.id ? ' aria-pressed="true"' : "") + '><span class="cvb-mini"><span class="cvb-mini-in">' + mini + '</span></span><span class="cvb-tpl-name">' + bi(t.en, t.bn) + "</span></button>";
    }).join("");
    var swHtml;
    if (window.SHChrome) {
      swHtml = SHChrome.COLOR_GROUPS.map(function (g) {
        return '<div class="cvb-sw-group"><span>' + bi(g.en, g.bn) + '</span><div class="cvb-sw-grid">' + g.colors.map(function (c) {
          var nm = bi(SHChrome.colorName(c, false), SHChrome.colorName(c, true));
          return '<button type="button" data-act="color" data-v="' + c + '" style="background:' + c + '" aria-pressed="' + (state.color === c) + '" aria-label="' + esc(nm) + " · " + c + '" title="' + esc(nm) + " · " + c + '"></button>';
        }).join("") + "</div></div>";
      }).join("");
    } else {
      swHtml = '<div class="cvb-sw-group"><div class="cvb-sw-grid">' + COLORS.map(function (c) {
        return '<button type="button" data-act="color" data-v="' + c + '" style="background:' + c + '" aria-pressed="' + (state.color === c) + '" aria-label="' + c + '"></button>';
      }).join("") + "</div></div>";
    }
    var recents = window.SHChrome ? SHChrome.recentColors() : [];
    var extra = '<div class="cvb-sw-extra"><label class="cvb-sw-custom" title="' + esc(L("Pick any colour", "যেকোনো রং বেছে নিন")) + '">+<input type="color" id="cvb-color-custom" value="' + esc((state.color || "#1F62E8").toLowerCase()) + '" aria-label="' + esc(L("Custom colour", "নিজের রং")) + '"></label>' +
      (recents.length ? '<span class="cvb-sw-recent"><span>' + L("Recent", "সাম্প্রতিক") + "</span>" + recents.map(function (c) {
        var nm = bi(SHChrome.colorName(c, false), SHChrome.colorName(c, true));
        return '<button type="button" data-act="color" data-v="' + c + '" style="background:' + c + '" aria-pressed="' + (state.color === c) + '" aria-label="' + esc(nm) + " · " + c + '"></button>';
      }).join("") + "</span>" : "") + "</div>";
    var fs = Object.keys(FONTS).map(function (k) {
      return '<button type="button" class="cvb-font-btn" data-act="font" data-v="' + k + '" aria-pressed="' + (state.font === k) + '" style="font-family:' + FONTS[k].css + '"><b>' + bi(FONTS[k].en, FONTS[k].bn) + "</b><small>The quick brown fox · বাংলা নমুনা</small></button>";
    }).join("");
    var sz = [["s", "Compact", "কমপ্যাক্ট", "12px"], ["m", "Standard", "স্ট্যান্ডার্ড", "13px"], ["l", "Large", "বড়", "14px"]].map(function (x) {
      return '<button type="button" class="cvb-size-btn" data-act="fs" data-v="' + x[0] + '" aria-pressed="' + (state.fs === x[0]) + '"><b>' + bi(x[1], x[2]) + "</b><span>" + esc(L("Text size", "লেখার আকার")) + "</span><i style=\"font-size:" + x[3] + "\">Aa · " + esc(L("Sample text", "নমুনা লেখা")) + "</i></button>";
    }).join("");
    var lg = [["en", "English"], ["bn", "বাংলা"]].map(function (x) { return '<button type="button" data-act="letterLang" data-v="' + x[0] + '" aria-pressed="' + (state.letterLang === x[0]) + '">' + x[1] + "</button>"; }).join("");
    return '<h2>' + bi("Customize", "সাজান") + '</h2><p class="cvb-tip">' + bi("Pick a template and colour, then save your letter as a PDF.", "টেমপ্লেট ও রং বেছে নিন, তারপর চিঠি PDF হিসেবে সেভ করুন।") + "</p>" +
      '<div class="cvb-grid">' +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Template", "টেমপ্লেট") + '</b><span class="cvb-sec-val">' + tplName() + '</span></div><div class="cvb-tpl">' + tp + "</div></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Colour", "রং") + '</b><span class="cvb-sec-val">' + colorLabel() + '</span></div><div class="cvb-sw">' + swHtml + "</div>" + extra + "</div>" +
      '<div><div class="cvb-sec-head"><b>' + bi("Font", "ফন্ট") + '</b><span class="cvb-sec-val">' + bi(FONTS[state.font].en, FONTS[state.font].bn) + '</span></div><div class="cvb-font">' + fs + "</div></div>" +
      '<div><div class="cvb-sec-head"><b>' + bi("Text size", "লেখার আকার") + '</b><span class="cvb-sec-val">' + sizeName() + '</span></div><div class="cvb-size">' + sz + "</div></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Heading language", "শিরোনামের ভাষা") + '</b><span class="cvb-sec-val">' + bi(state.letterLang === "bn" ? "Bangla" : "English", state.letterLang === "bn" ? "বাংলা" : "ইংরেজি") + '</span></div><div class="cvb-seg">' + lg + "</div></div>" +
      '<div class="w2"><div class="cvb-actions"><button type="button" class="btn btn-primary" data-act="pdf">' + bi("Download PDF", "PDF ডাউনলোড") + "</button>" +
      '<button type="button" class="btn btn-ghost" data-act="savefile">' + bi("Save to a file", "ফাইলে সেভ রাখুন") + "</button></div>" +
      '<div class="cvb-status" role="status"></div>' +
      '<p class="cvb-lognote" id="cvb-lognote"></p>' +
      '<p class="cvb-msg" id="cvb-msg" role="status" aria-live="polite"></p>' +
      '<div class="cvb-howto">' + bi("In the print window choose “Save as PDF” as the printer and turn OFF “Headers and footers”. Your letter is plain text inside, so it stays easy to read.", "প্রিন্ট উইন্ডোতে প্রিন্টার হিসেবে “Save as PDF” বেছে নিন এবং “Headers and footers” বন্ধ করুন। চিঠির লেখা সাধারণ টেক্সট হিসেবে থাকে, তাই পড়তে সহজ।") + "</div></div>" +
      '<div class="cvb-tools w2"><button type="button" data-act="loadfile">' + L("Open a saved file", "সেভ করা ফাইল খুলুন") + '</button><button type="button" data-act="sample">' + L("Fill with an example", "উদাহরণ দিয়ে ভরুন") + '</button><input type="file" id="cvb-file" accept="application/json,.json" hidden></div>' +
      '<button type="button" class="cvb-quiet w2" data-act="clear">' + L("Start over", "নতুন করে শুরু") + "</button>" +
      '<p class="cvb-priv w2">' + bi("Your letter is built on this device. When you download it, a copy is saved to your SHUNCHi profile, so you can open it again any time from My account.", "চিঠি আপনার ডিভাইসেই তৈরি হয়। ডাউনলোড করলে একটি কপি আপনার SHUNCHi প্রোফাইলে সেভ থাকে, যাতে আমার অ্যাকাউন্ট থেকে যেকোনো সময় আবার খুলতে পারেন।") + "</p></div>";
  }

  /* ---------------------------------------------------------------- Writing-help tab (simple on-device checks) */
  var aiToneHits = null, aiWeakHits = null, aiLength = null;
  function aiPane() {
    var tone = "";
    if (aiToneHits) {
      tone = aiToneHits.length ? aiToneHits.map(function (h, i) {
        return '<button type="button" class="cvb-ai-hit" data-act="ai-goto" data-sec="' + h.sec + '" data-k="' + esc(h.k) + '">“' + esc(h.word) + '” — ' + esc(h.where) + "</button>";
      }).join("") : '<p class="cvb-ai-ok">' + bi("No informal or negative words found. Good.", "কোনো অনানুষ্ঠানিক বা নেতিবাচক শব্দ পাওয়া যায়নি। ভালো।") + "</p>";
    }
    var weak = "";
    if (aiWeakHits) {
      weak = aiWeakHits.length ? aiWeakHits.map(function (h, i) {
        return '<button type="button" class="cvb-ai-hit" data-act="ai-goto" data-sec="' + h.sec + '" data-k="' + esc(h.k) + '">“' + esc(h.word) + '” — ' + esc(h.where) + "</button>";
      }).join("") : '<p class="cvb-ai-ok">' + bi("No weak words found. Good.", "কোনো দুর্বল শব্দ পাওয়া যায়নি। ভালো।") + "</p>";
    }
    var len = "";
    if (aiLength) {
      len = '<p class="cvb-ai-count">' + bi("Your letter is ", "আপনার চিঠিতে মোট ") + "<b>" + aiLength.total + "</b> " + bi("words. Aim for under 200 words.", "শব্দ আছে। ২০০ শব্দের মধ্যে রাখার চেষ্টা করুন।") + "</p>" +
        (aiLength.total <= 200 ? '<p class="cvb-ai-ok">' + bi("Good length — under 200 words.", "দৈর্ঘ্য ভালো — ২০০ শব্দের মধ্যে আছে।") + "</p>" : '<p class="cvb-ai-count">' + bi("This is longer than 200 words. Shorten the thank-you or handover paragraph.", "এটি ২০০ শব্দের বেশি। ধন্যবাদ বা হস্তান্তরের অনুচ্ছেদ ছোট করুন।") + "</p>") +
        (aiLength.long.length ? aiLength.long.map(function (h) {
          return '<div class="cvb-ai-hit">“' + esc(h.text) + '” — ' + h.words + " " + L("words", "শব্দ") + " · " + esc(h.where) + "</div>";
        }).join("") : '<p class="cvb-ai-ok">' + bi("No paragraph is longer than 60 words.", "কোনো অনুচ্ছেদ ৬০ শব্দের বেশি লম্বা নয়।") + "</p>");
    }
    return '<h2>' + bi("Writing help", "লেখার সাহায্য") + '</h2><p class="cvb-tip">' + bi("Simple checks that run on your device. Nothing is sent anywhere.", "সহজ যাচাই আপনার ডিভাইসেই চলে। কিছুই কোথাও পাঠানো হয় না।") + "</p>" +
      '<div class="cvb-ai"><h3>' + bi("Tone check", "ভাষার ধরন যাচাই") + "</h3>" +
      '<p class="cvb-ai-note">' + bi("A resignation letter should stay polite and formal. This flags informal or negative words. Tap a hit to open that field.", "পদত্যাগপত্র সবসময় ভদ্র ও আনুষ্ঠানিক হওয়া উচিত। এটি অনানুষ্ঠানিক বা নেতিবাচক শব্দ খুঁজে বের করে। কোনো ফলাফলে ট্যাপ করলে সেই ঘরটি খুলবে।") + "</p>" +
      '<button type="button" class="btn btn-ghost" data-act="ai-tone">' + bi("Check now", "এখনই যাচাই করুন") + "</button>" + tone + "</div>" +
      '<div class="cvb-ai"><h3>' + bi("Weak-word check", "দুর্বল শব্দ যাচাই") + "</h3>" +
      '<p class="cvb-ai-note">' + bi("Scans your thank-you, handover and reason text for vague words. Tap a hit to open that field.", "ধন্যবাদ, হস্তান্তর ও কারণের লেখায় অস্পষ্ট শব্দ খোঁজে। কোনো ফলাফলে ট্যাপ করলে সেই ঘরটি খুলবে।") + "</p>" +
      '<button type="button" class="btn btn-ghost" data-act="ai-weak">' + bi("Check now", "এখনই যাচাই করুন") + "</button>" + weak + "</div>" +
      '<div class="cvb-ai"><h3>' + bi("Length check", "দৈর্ঘ্য যাচাই") + "</h3>" +
      '<p class="cvb-ai-note">' + bi("A resignation letter should be short — under 200 words, on one page. Long paragraphs are flagged.", "পদত্যাগপত্র সংক্ষিপ্ত হওয়া উচিত — ২০০ শব্দের মধ্যে, এক পাতায়। লম্বা অনুচ্ছেদগুলো দেখিয়ে দেওয়া হয়।") + "</p>" +
      '<button type="button" class="btn btn-ghost" data-act="ai-length">' + bi("Check now", "এখনই যাচাই করুন") + "</button>" + len + "</div>";
  }

  /* ---------------------------------------------------------------- form fields + drawer */
  function fld(path, en, bn, phEn, phBn, o) {
    o = o || {};
    var v = getp(path), tag, attrs = ' data-k="' + path + '"';
    if (o.ta) tag = '<textarea rows="' + (o.rows || 4) + '"' + attrs + ' placeholder="' + esc(L(phEn || "", phBn || "")) + '" maxlength="' + (o.max || 1500) + '">' + esc(v) + "</textarea>";
    else tag = '<input type="' + (o.type || "text") + '"' + attrs + ' value="' + esc(v) + '" placeholder="' + esc(L(phEn || "", phBn || "")) + '" maxlength="' + (o.max || 160) + '" autocomplete="off">';
    return '<label class="cvb-f' + (o.w2 ? " w2" : "") + '"><span>' + bi(en, bn) + "</span>" + tag + (o.hint ? "<small>" + bi(o.hint[0], o.hint[1]) + "</small>" : "") + "</label>";
  }
  function selFld(path, en, bn, opts) {
    var v = getp(path);
    var o = opts.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (v === x[0] ? " selected" : "") + ">" + esc(L(x[1], x[2])) + "</option>"; }).join("");
    return '<label class="cvb-f"><span>' + bi(en, bn) + '</span><select data-k="' + path + '">' + o + "</select></label>";
  }
  function chkFld(path, en, bn) {
    return '<label class="cvb-chk w2"><input type="checkbox" data-k="' + path + '"' + (getp(path) ? " checked" : "") + "> " + bi(en, bn) + "</label>";
  }
  function drawerFields(secId) {
    if (secId === "sender") {
      return fld("sender.name", "Full name", "পূর্ণ নাম", "Rahim Uddin", "রহিম উদ্দিন", { w2: true, max: 80 }) +
        fld("sender.title", "Job title", "পদবি", "Sales Executive", "সেলস এক্সিকিউটিভ", { w2: true, max: 100 }) +
        fld("sender.dept", "Department", "বিভাগ", "Sales Department", "বিক্রয় বিভাগ", {}) +
        fld("sender.empId", "Employee ID (optional)", "কর্মচারী আইডি (ঐচ্ছিক)", "EMP-1024", "EMP-1024", { max: 40 }) +
        fld("sender.email", "Email", "ইমেইল", "name@example.com", "name@example.com", { type: "email" }) +
        fld("sender.phone", "Phone", "ফোন", "01XXX-XXXXXX", "০১XXX-XXXXXX", { type: "tel", max: 40 });
    }
    if (secId === "date") {
      return fld("date", "Letter date", "চিঠির তারিখ", "", "", { type: "date", w2: true, hint: ["Usually today — the day you hand in the letter.", "সাধারণত আজকের তারিখ — যেদিন চিঠিটি দিচ্ছেন।"] });
    }
    if (secId === "recipient") {
      return fld("recipient.name", "Manager's name", "ম্যানেজারের নাম", "Karim Ahmed", "করিম আহমেদ", { w2: true, max: 80 }) +
        fld("recipient.title", "Manager's title", "ম্যানেজারের পদবি", "Branch Manager", "ব্রাঞ্চ ম্যানেজার", {}) +
        fld("recipient.company", "Company", "প্রতিষ্ঠান", "ABC Trading Ltd.", "এবিসি ট্রেডিং লিমিটেড", { w2: true, max: 120 }) +
        fld("recipient.address", "Company address", "প্রতিষ্ঠানের ঠিকানা", "House 12, Road 5, Dhanmondi, Dhaka", "বাড়ি ১২, রোড ৫, ধানমন্ডি, ঢাকা", { w2: true, ta: true, rows: 2, max: 300 });
    }
    if (secId === "subject") {
      return fld("subject", "Subject", "বিষয়", "Resignation from the position of Sales Executive", "সেলস এক্সিকিউটিভ পদ থেকে পদত্যাগ", { w2: true, max: 200, hint: ["Leave empty and the letter uses your job title: “Resignation from the position of …”.", "খালি রাখলে চিঠি আপনার পদবি ব্যবহার করবে: “Resignation from the position of …”।"] }) +
        chkFld("emailVersion", "Email version — send as email, not a printed letter", "ইমেইল সংস্করণ — ছাপানো চিঠি নয়, ইমেইল হিসেবে পাঠান");
    }
    if (secId === "details") {
      var last = lastWorkingDay(state);
      var out = '<p class="cvb-sec-note w2">' + bi("In Bangladesh, a permanent worker resigns on 60 days' written notice (Labour Act s.27). Check your appointment letter — your contract may say something else.", "বাংলাদেশে স্থায়ী কর্মী ৬০ দিনের লিখিত নোটিশে পদত্যাগ করেন (শ্রম আইন ধারা ২৭)। আপনার নিয়োগপত্র দেখে নিন — আপনার চুক্তিতে অন্য কিছু থাকতে পারে।") + "</p>" +
        selFld("notice", "Notice period", "নোটিশের মেয়াদ", NOTICE_OPTS);
      if (state.notice === "custom") out += fld("customDate", "Last working day", "শেষ কর্মদিবস", "", "", { type: "date", w2: true });
      out += '<p class="cvb-sec-note w2">' + bi("Last working day: ", "শেষ কর্মদিবস: ") + "<b>" + esc(last ? fmtDate(last) : "—") + "</b></p>";
      out += chkFld("waiver", "Ask to waive the remaining notice (short notice)", "বাকি নোটিশ মওকুফ চান (কম নোটিশ)");
      if (state.waiver) out += fld("waiverDate", "My new role starts on", "নতুন চাকরি শুরু হচ্ছে", "", "", { type: "date", w2: true, hint: ["The letter asks to waive the remaining notice because your new role starts on this date.", "চিঠিতে বাকি নোটিশ মওকুফ চাওয়া হবে, কারণ এই তারিখে আপনার নতুন চাকরি শুরু হচ্ছে।"] });
      return out;
    }
    if (secId === "reason") {
      var out2 = selFld("reason", "Reason for leaving", "চলে যাওয়ার কারণ", REASON_OPTS);
      if (state.reason === "custom") out2 += fld("reasonText", "Your reason", "আপনার কারণ", "I am relocating to another city.", "আমি অন্য শহরে চলে যাচ্ছি।", { w2: true, ta: true, rows: 2, max: 300 });
      out2 += '<p class="cvb-sec-note w2">' + bi("Keep it short and polite. Do not name your new company or give detailed reasons.", "সংক্ষেপে ও ভদ্রভাবে লিখুন। নতুন প্রতিষ্ঠানের নাম দেবেন না, বিস্তারিত কারণও নয়।") + "</p>";
      return out2;
    }
    if (secId === "handover") {
      return fld("handover.to", "Hand over to", "যার কাছে হস্তান্তর করবেন", "Karim Ahmed", "করিম আহমেদ", { w2: true, max: 80 }) +
        fld("handover.tasks", "Pending tasks — a short summary", "বাকি কাজ — সংক্ষেপে", "I am preparing handover notes for my current accounts…", "বর্তমান অ্যাকাউন্টগুলোর হস্তান্তর নোট তৈরি করছি…", { w2: true, ta: true, rows: 4, max: 1200 });
    }
    if (secId === "gratitude") {
      return fld("gratitude", "Thank-you paragraph", "ধন্যবাদের অনুচ্ছেদ", "Thank you for the opportunities and support during my time here…", "এখানে থাকার সময় সুযোগ ও সহায়তার জন্য ধন্যবাদ…", { w2: true, ta: true, rows: 5, max: 1500, hint: ["One short paragraph is enough. Thank your manager and the team.", "একটি ছোট অনুচ্ছেদই যথেষ্ট। ম্যানেজার ও দলকে ধন্যবাদ জানান।"] });
    }
    if (secId === "request") {
      return chkFld("reqRelieving", "Relieving letter", "রিলিজিং লেটার") +
        chkFld("reqExperience", "Experience certificate", "অভিজ্ঞতার সনদ") +
        fld("reqNote", "Extra request (optional)", "অতিরিক্ত অনুরোধ (ঐচ্ছিক)", "Please confirm my final settlement within 30 working days.", "অনুগ্রহ করে ৩০ কর্মদিবসের মধ্যে চূড়ান্ত নিষ্পত্তি নিশ্চিত করুন।", { w2: true, ta: true, rows: 2, max: 300 });
    }
    if (secId === "signoff") {
      return selFld("signoff", "Sign-off", "সমাপনী", SIGNOFF_OPTS) +
        fld("sigName", "Signature name", "স্বাক্ষরের নাম", "Rahim Uddin", "রহিম উদ্দিন", { w2: true, max: 80, hint: ["Leave empty to use your name.", "খালি রাখলে আপনার নাম ব্যবহৃত হবে।"] });
    }
    return "";
  }
  function openDrawer(secId) {
    closeDrawer();
    drawerSec = secId;
    var sd = secDef(secId);
    var dr = document.createElement("div"); dr.className = "cvb-drawer"; dr.setAttribute("role", "dialog"); dr.setAttribute("aria-modal", "true");
    dr.innerHTML = '<div class="cvb-drawer-h"><button type="button" class="cvb-drawer-back" data-act="drawer-close">‹ ' + bi("Content", "বিষয়বস্তু") + '</button><div><span class="cvb-drawer-sec">' + bi(sd.en, sd.bn) + '</span><h3>' + esc(rowTitle(secId)) + '</h3></div>' +
      '<button type="button" class="cvb-drawer-x" data-act="drawer-close" aria-label="' + L("Close", "বন্ধ করুন") + '">✕</button></div>' +
      '<div class="cvb-drawer-body"><div class="cvb-grid">' + drawerFields(secId) + "</div></div>" +
      '<div class="cvb-drawer-bar"><button type="button" class="btn btn-ghost cvb-drawer-preview" data-act="view" data-v="preview">' + bi("Preview", "প্রিভিউ") + '</button><button type="button" class="btn btn-primary" data-act="drawer-done">' + L("Done", "শেষ") + "</button></div>";
    root.appendChild(dr);
    if (pendingFocusK) { var f = dr.querySelector('[data-k="' + pendingFocusK + '"]'); pendingFocusK = null; if (f) f.focus(); }
  }
  function renderDrawer() { if (drawerSec) { var keep = drawerSec; closeDrawer(); openDrawer(keep); } }
  function closeDrawer() {
    drawerSec = null;
    $$(".cvb-drawer", root).forEach(function (el) { el.remove(); });
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && drawerSec) closeDrawer(); });

  /* ---------------------------------------------------------------- view + tabs */
  var cvbEl = $("#cvb");
  function setView(v) {
    cvbEl.setAttribute("data-view", v);
    [].forEach.call(document.querySelectorAll("#cvb-tabs [data-view]"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-view") === v ? "true" : "false"); });
    if (v === "preview") { fit(); var t = $("#cvb-tabs"); if (t && window.innerWidth <= 1020) window.scrollTo({ top: Math.max(0, cvbEl.getBoundingClientRect().top + window.pageYOffset - 76), behavior: "auto" }); }
  }
  function go(i) {
    step = Math.max(0, Math.min(TABS.length - 1, i));
    renderTabs(); renderBody();
    var top = $("#cvb-top");
    if (top && window.innerWidth <= 1020) { setView("edit"); var y = cvbEl.getBoundingClientRect().top + window.pageYOffset - 76; window.scrollTo({ top: Math.max(0, y), behavior: "auto" }); }
  }

  /* ---------------------------------------------------------------- template thumbnails */
  function thumb(id) {      // tiny drawing of each template
    var c = "#9AA7BD", a = "var(--accent)";
    var base = '<svg viewBox="0 0 60 80" aria-hidden="true"><rect width="60" height="80" rx="3" fill="#fff" stroke="#D5DCE8"/>';
    var l = function (y, w, col) { return '<rect x="8" y="' + y + '" width="' + w + '" height="3" rx="1.5" fill="' + (col || c) + '"/>'; };
    if (id === "modern") return base + '<rect width="4" height="80" fill="' + a + '"/><rect x="11" y="8" width="28" height="5" rx="2" fill="' + a + '"/>' + l(20, 44) + l(27, 38) + l(34, 44) + l(46, 30) + l(53, 40) + l(60, 34) + "</svg>";
    if (id === "minimal") return base + '<rect x="8" y="8" width="26" height="5" rx="2" fill="#111827"/>' + l(20, 44, "#111827").replace('height="3"', 'height="1"') + l(26, 40) + l(33, 44) + l(46, 44, "#111827").replace('height="3"', 'height="1"') + l(52, 36) + "</svg>";
    if (id === "executive") return base + '<rect width="60" height="22" rx="3" fill="' + a + '"/><rect x="8" y="9" width="26" height="4" rx="2" fill="#fff"/><rect x="8" y="16" width="18" height="2" rx="1" fill="#fff" opacity=".7"/>' + l(30, 44) + l(38, 38) + l(46, 44) + l(58, 30) + l(66, 40) + "</svg>";
    if (id === "bold") return base + '<rect x="0" y="6" width="60" height="4" fill="' + a + '"/><rect x="9" y="14" width="28" height="5" rx="2" fill="' + a + '"/>' + l(26, 44) + l(33, 38) + l(40, 44) + l(52, 30) + l(59, 40) + l(66, 34) + "</svg>";
    if (id === "elegant") return base + '<rect x="17" y="8" width="26" height="4" rx="2" fill="#1F2937"/><rect x="8" y="16" width="44" height="1" fill="' + a + '"/><rect x="8" y="18.5" width="44" height="1" fill="' + a + '"/>' + l(27, 44) + l(34, 38) + '<rect x="21" y="45" width="18" height="2" rx="1" fill="' + a + '"/>' + l(52, 44) + l(59, 36) + "</svg>";
    if (id === "creative") return base + '<rect width="20" height="80" fill="#E7EEFC"/><circle cx="10" cy="14" r="6" fill="' + a + '"/><rect x="25" y="8" width="28" height="5" rx="2" fill="' + a + '"/><rect x="25" y="22" width="30" height="3" rx="1.5" fill="' + c + '"/><rect x="25" y="30" width="26" height="3" rx="1.5" fill="' + c + '"/><rect x="25" y="44" width="30" height="3" rx="1.5" fill="' + c + '"/></svg>';
    if (id === "compact") return base + '<rect x="8" y="8" width="24" height="5" rx="2" fill="' + a + '"/><rect x="8" y="17" width="44" height="2" fill="' + a + '"/>' + l(24, 44) + l(31, 40) + l(38, 44) + '<rect x="8" y="50" width="20" height="3" rx="1.5" fill="' + c + '"/><rect x="32" y="50" width="20" height="3" rx="1.5" fill="' + c + '"/>' + l(58, 40) + "</svg>";
    if (id === "formal") return base + '<rect x="14" y="8" width="32" height="4" rx="2" fill="#1F2937"/><rect x="8" y="17" width="44" height="1" fill="' + a + '"/><rect x="8" y="19.5" width="44" height="1" fill="' + a + '"/>' + l(28, 44) + l(35, 38) + l(42, 44) + l(54, 30) + l(61, 40) + l(68, 34) + "</svg>";
    if (id === "banner") return base + '<rect width="60" height="24" rx="3" fill="' + a + '"/><rect x="8" y="9" width="26" height="5" rx="2" fill="#fff"/><rect x="8" y="17" width="18" height="2" rx="1" fill="#fff" opacity=".7"/>' + '<rect x="8" y="32" width="26" height="3" rx="1.5" fill="' + c + '"/><rect x="8" y="39" width="22" height="3" rx="1.5" fill="' + c + '"/><rect x="8" y="46" width="26" height="3" rx="1.5" fill="' + c + '"/><rect x="40" y="32" width="12" height="3" rx="1.5" fill="' + a + '"/><rect x="40" y="39" width="12" height="3" rx="1.5" fill="' + c + '"/><rect x="40" y="46" width="12" height="3" rx="1.5" fill="' + c + '"/></svg>';
    return base + '<rect x="14" y="8" width="32" height="5" rx="2" fill="' + a + '"/><rect x="8" y="18" width="44" height="1.5" fill="' + a + '"/>' + l(26, 44) + l(33, 38) + l(40, 44) + l(52, 30, a) + l(60, 40) + "</svg>";
  }

  /* ---------------------------------------------------------------- letter rendering */
  function tint(hex, a) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; function m(x) { return Math.round(255 - (255 - x) * a); } return "rgb(" + m(r) + "," + m(g) + "," + m(b) + ")"; }
  function secOn(d, id) { return !d.secShow || d.secShow[id] !== false; }
  function reasonSentence(d) {
    if (d.reason === "personal") return "I am leaving for personal reasons.";
    if (d.reason === "new") return "I have decided to pursue a new opportunity.";
    if (d.reason === "studies") return "I am leaving to pursue higher studies.";
    if (d.reason === "custom") return (d.reasonText || "").trim();
    return "";
  }
  function letterParas(d) {
    var paras = [];
    var sn = d.sender, rc = d.recipient;
    var title = (sn.title || "").trim(), company = (rc.company || "").trim();
    var p1 = "Please accept this letter as my formal resignation from the position of " + (title || "my current position") + " at " + (company || "the company") + ".";
    if (secOn(d, "details")) {
      var last = lastWorkingDay(d);
      if (last) {
        if (d.notice === "custom") p1 += " My last working day will be " + fmtDate(last) + ".";
        else p1 += " As per my notice period of " + NOTICE_TEXT[d.notice] + ", my last working day will be " + fmtDate(last) + ".";
      }
    }
    paras.push(p1);
    if (secOn(d, "reason")) { var rs = reasonSentence(d); if (rs) paras.push(rs); }
    if (secOn(d, "details") && d.waiver) {
      var wd = parseISO(d.waiverDate);
      var wv = "I understand my notice period is " + (NOTICE_TEXT[d.notice] || "as stated above") + ".";
      if (wd) wv += " Because my new role starts on " + fmtDate(wd) + ", I would be grateful if the remaining notice could be waived.";
      else wv += " I would be grateful if the remaining notice could be waived.";
      wv += " I will complete the handover in the time available.";
      paras.push(wv);
    }
    if (secOn(d, "gratitude") && (d.gratitude || "").trim()) paras.push((d.gratitude || "").trim());
    if (secOn(d, "handover") && ((d.handover.to || "").trim() || (d.handover.tasks || "").trim())) {
      var hp = "";
      if ((d.handover.to || "").trim()) hp = "I will hand over my work to " + d.handover.to.trim() + ".";
      else hp = "I will hand over my work before I leave.";
      if ((d.handover.tasks || "").trim()) hp += " " + d.handover.tasks.trim();
      paras.push(hp);
    }
    if (secOn(d, "request") && (d.reqRelieving || d.reqExperience || (d.reqNote || "").trim())) {
      var parts = [];
      if (d.reqRelieving) parts.push("my relieving letter");
      if (d.reqExperience) parts.push("my experience certificate");
      var rp = "";
      if (parts.length) rp = "I would be grateful if you could issue " + (parts.length === 2 ? parts[0] + " and " + parts[1] : parts[0]) + ".";
      if ((d.reqNote || "").trim()) rp += (rp ? " " : "") + d.reqNote.trim();
      if (rp) paras.push(rp);
    }
    return paras;
  }
  function wordCount(t) { t = String(t || "").trim(); return t ? t.split(/\s+/).length : 0; }
  function letterWords(d) { return letterParas(d).reduce(function (n, p) { return n + wordCount(p); }, 0); }
  function salutation(d) {
    var name = (d.recipient.name || "").trim();
    if (!name) return "Dear Sir or Madam,";
    if (d.emailVersion) return "Dear " + name + ",";
    var words = name.split(/\s+/);
    return "Dear Mr./Ms. " + words[words.length - 1] + ",";
  }
  function buildLetter(d, sample) {
    var sn = d.sender, rc = d.recipient;
    var subjLabel = d.letterLang === "bn" ? "বিষয়:" : "Subject:";
    var subj = subjectText(d);
    var contact = [sn.email, sn.phone].filter(Boolean).join(" · ");
    var deptLine = [sn.title, sn.dept].filter(Boolean).join(", ");
    var head = "";
    if (secOn(d, "sender")) {
      head = '<header class="lt-hd"><div class="lt-hd-name">' + esc(sn.name || L("Your Name", "আপনার নাম")) + '</div>' +
        (deptLine ? '<div class="lt-hd-title">' + esc(deptLine) + "</div>" : "") +
        (contact ? '<div class="lt-hd-contact">' + esc(contact) + "</div>" : "") + "</header>";
    }
    var paras = letterParas(d).map(function (p) { return '<p class="lt-p">' + esc(p).replace(/\n/g, "<br>") + "</p>"; }).join("");
    var body = '<div class="lt-body"><p class="lt-sal">' + esc(salutation(d)) + "</p>" + paras + "</div>";
    var sign = "";
    if (secOn(d, "signoff")) {
      sign = '<footer class="lt-sign"><div class="lt-sign-off">' + esc(d.signoff === "respectfully" ? "Respectfully," : "Sincerely,") + '</div><div class="lt-sign-name">' + esc(d.sigName || sn.name || "") + "</div></footer>";
    }
    var inner;
    if (d.emailVersion) {
      inner = '<div class="lt-in">' +
        (secOn(d, "subject") && subj ? '<div class="lt-email-subj">' + esc(subj) + "</div>" : "") +
        body + sign + "</div>";
    } else {
      var dateHtml = secOn(d, "date") ? '<div class="lt-date">' + esc(fmtDate(parseISO(d.date)) || "") + "</div>" : "";
      var recip = "";
      if (secOn(d, "recipient") && (rc.name || rc.title || rc.company || rc.address)) {
        recip = '<div class="lt-recip">' +
          (rc.name ? "<div>" + esc(rc.name) + "</div>" : "") +
          (rc.title ? "<div>" + esc(rc.title) + "</div>" : "") +
          (rc.company ? "<div>" + esc(rc.company) + "</div>" : "") +
          (rc.address ? "<div>" + esc(rc.address).replace(/\n/g, "<br>") + "</div>" : "") + "</div>";
      }
      var subjHtml = (secOn(d, "subject") && subj) ? '<div class="lt-subj"><b>' + esc(subjLabel) + "</b> " + esc(subj) + "</div>" : "";
      inner = '<div class="lt-in">' + head + dateHtml + recip + subjHtml + body + sign + "</div>";
    }
    var cls = "lt t-" + d.tpl + (d.emailVersion ? " email" : "") + (sample ? " sample" : "");
    var fs = { s: "12px", m: "13px", l: "14px" }[d.fs];
    return '<div id="cvb-sheet" class="' + cls + '" style="--c:' + d.color + ";--c-soft:" + tint(d.color, 0.12) + ";--fs:" + fs + ";--ltfont:" + FONTS[d.font].css + '">' + inner + "</div>";
  }

  var sheetWrap = $("#cvb-scale"), stage = $("#cvb-stage"), pvNote = $("#cvb-pvnote");
  var raf = 0;
  function renderCV() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(function () {
      var sample = isEmpty();
      sheetWrap.innerHTML = buildLetter(sample ? SAMPLE_VIEW() : state, sample);
      pvNote.textContent = sample ? L("Example preview. Start typing to make it yours.", "এটি উদাহরণ। লিখতে শুরু করলেই আপনার চিঠি দেখাবে।") : L("Live preview (A4)", "লাইভ প্রিভিউ (A4)");
      fit();
    });
  }
  function SAMPLE_VIEW() { var x = clean(SAMPLE); x.tpl = state.tpl; x.color = state.color; x.font = state.font; x.fs = state.fs; x.letterLang = state.letterLang; return x; }
  function fit() {
    var w = stage.clientWidth - 28; if (w <= 0) return;
    var k = Math.min(1, w / 793.7);
    sheetWrap.style.transform = "scale(" + k + ")";
    var h = sheetWrap.offsetHeight * k;
    stage.style.height = (h + 28) + "px";
  }
  window.addEventListener("resize", fit);
  if (window.ResizeObserver) new ResizeObserver(fit).observe(stage);

  /* ---------------------------------------------------------------- Writing-help tab logic — simple on-device checks, no network. */
  function scanFields(words, caseSensitive) {
    var hits = [];
    var fields = [
      { text: state.gratitude, where: L("Thank you", "ধন্যবাদ"), sec: "gratitude", k: "gratitude" },
      { text: state.handover.tasks, where: L("Handover", "হস্তান্তর"), sec: "handover", k: "handover.tasks" },
      { text: state.reasonText, where: L("Reason", "কারণ"), sec: "reason", k: "reasonText" },
      { text: state.reqNote, where: L("Requests", "অনুরোধ"), sec: "request", k: "reqNote" }
    ];
    fields.forEach(function (f) {
      var low = String(f.text || "").toLowerCase();
      words.forEach(function (w) {
        if (low.indexOf(w.toLowerCase()) >= 0) hits.push({ word: w, where: f.where, sec: f.sec, k: f.k });
      });
    });
    return hits;
  }
  function runAiTone() { aiToneHits = scanFields(TONE_WORDS); renderBody(); }
  function runAiWeak() { aiWeakHits = scanFields(WEAK_WORDS); renderBody(); }
  function runAiLength() {
    var paras = letterParas(state);
    var long = [];
    paras.forEach(function (p, i) {
      var w = wordCount(p);
      if (w > 60) long.push({ text: p.slice(0, 90) + (p.length > 90 ? "…" : ""), words: w, where: L("Paragraph", "অনুচ্ছেদ") + " " + (i + 1) });
    });
    aiLength = { total: letterWords(state), long: long };
    renderBody();
  }

  /* ---------------------------------------------------------------- events */
  function msg(t, kind) { var m = $("#cvb-msg"); if (m) { m.textContent = t || ""; m.className = "cvb-msg" + (kind ? " " + kind : ""); } }
  function onInput(e) {
    var t = e.target;
    if (t.id === "cvb-color-custom") { state.color = t.value; renderCV(); return; }
    var k = t.getAttribute && t.getAttribute("data-k");
    if (!k) return;
    var val = t.type === "checkbox" ? t.checked : t.value;
    setp(k, val);
    if (t.type === "checkbox" || t.tagName === "SELECT") { renderBody(true); if (drawerSec) renderDrawer(); }
    save(); scheduleAutosave(); renderCV(); renderTabs();
  }
  root.addEventListener("input", onInput);
  root.addEventListener("change", function (e) {
    var t = e.target;
    if (t.id === "cvb-file" && t.files && t.files[0]) readFile(t.files[0]);
    else if (t.id === "cvb-color-custom") { state.color = t.value; if (window.SHChrome) SHChrome.addRecentColor(t.value); changed(true); }
    else if (t.tagName === "SELECT") onInput(e);
  });

  root.addEventListener("click", function (e) {
    var g = e.target.closest("[data-go]");
    if (g) { go(+g.getAttribute("data-go")); return; }
    var row = e.target.closest && e.target.closest(".cvb-row[data-sec]");
    var b = e.target.closest("[data-act]");
    if (row && !b) { openDrawer(row.getAttribute("data-sec")); return; }
    if (!b) return;
    var act = b.getAttribute("data-act"), v = b.getAttribute("data-v");
    var sec = b.getAttribute("data-sec");
    if (act === "view") { closeDrawer(); setView(v); return; }
    if (act === "addcontent") { toggleAddSheet(); return; }
    if (act === "ov-sec") { closeAddSheet(); focusSec = sec; collapsed[sec] = false; go(1); return; }
    if (act === "collapse") { if (focusSec === sec) focusSec = null; collapsed[sec] = !collapsed[sec]; renderBody(); return; }
    if (act === "secEye") { state.secShow[sec] = state.secShow[sec] === false; changed(true); return; }
    if (act === "open") { openDrawer(sec); return; }
    if (act === "drawer-close" || act === "drawer-done") { closeDrawer(); changed(false); return; }
    if (act === "tpl") { state.tpl = v; changed(true); return; }
    if (act === "color") { state.color = v; changed(true); return; }
    if (act === "font") { state.font = v; changed(true); return; }
    if (act === "fs") { state.fs = v; changed(true); return; }
    if (act === "letterLang") { state.letterLang = v; changed(true); return; }
    if (act === "ai-tone") { runAiTone(); return; }
    if (act === "ai-weak") { runAiWeak(); return; }
    if (act === "ai-length") { runAiLength(); return; }
    if (act === "ai-goto") { pendingFocusK = b.getAttribute("data-k"); go(1); openDrawer(sec); return; }
    if (act === "pdf") printCV();
    else if (act === "savefile") saveFile();
    else if (act === "loadprofile") fromProfile();
    else if (act === "loadfile") { var f = $("#cvb-file"); if (f) f.click(); }
    else if (act === "sample") { var keep = { tpl: state.tpl, color: state.color, font: state.font, fs: state.fs, letterLang: state.letterLang }; state = clean(presetData("formal")); for (var k2 in keep) state[k2] = keep[k2]; closeDrawer(); changed(true); }
    else if (act === "preset") { var keepP = { tpl: state.tpl, color: state.color, font: state.font, fs: state.fs, letterLang: state.letterLang }; state = clean(presetData(v)); for (var k3 in keepP) state[k3] = keepP[k3]; closeDrawer(); changed(true); }
    else if (act === "clear") { if (confirm(L("Delete everything you typed and start over?", "যা লিখেছেন সব মুছে নতুন করে শুরু করবেন?"))) { state = blank(); closeDrawer(); changed(true); } }
  });
  function changed(rebuild) { save(); scheduleAutosave(); if (rebuild) renderBody(); renderTabs(); renderCV(); }

  /* ---------------------------------------------------------------- login gate + profile copy + autosave
     Downloading (PDF or file) needs a free SHUNCHi login. The letter is then kept in the person's profile
     (users/<uid>/appdata/resignation-letter) so it can be opened again from any device. */
  var A = function () { return window.SHAuth || null; };
  var lockEl = document.documentElement;
  function setLock() { var a = A(); lockEl.setAttribute("data-cv-lock", a && a.user ? "0" : "1"); }
  function authReady() { var a = A(); return a && a.ready ? a.ready().then(function () { return a; }, function () { return null; }) : Promise.resolve(null); }
  function loggedIn() { var a = A(); return !!(a && a.user); }
  /* Profile autosave status: "idle" | "saving" | "saved" | "error" | "guest". */
  var autoState = "guest", autoSavedAt = "", autoTimer = 0, autoBusy = false, autoQueued = false;
  function statusText() {
    if (!loggedIn()) return L("Not logged in — log in to save to your profile.", "লগইন করেননি — প্রোফাইলে সেভ করতে লগইন করুন।");
    if (autoState === "saving") return L("Saving…", "সেভ হচ্ছে…");
    if (autoState === "saved") return L("Saved to profile ✓" + (autoSavedAt ? " " + autoSavedAt : ""), "প্রোফাইলে সেভ হয়েছে ✓" + (autoSavedAt ? " " + autoSavedAt : ""));
    if (autoState === "error") return L("Could not save to profile.", "প্রোফাইলে সেভ করা যায়নি।");
    return L("Logged in. Changes save to your profile.", "লগইন করা আছে। পরিবর্তন প্রোফাইলে সেভ হবে।");
  }
  function updateStatus() { $$(".cvb-status").forEach(function (el) { el.textContent = statusText(); }); }
  function scheduleAutosave() {
    updateStatus();
    if (!loggedIn()) return;
    clearTimeout(autoTimer);
    autoTimer = setTimeout(doAutosave, 1200);
  }
  function doAutosave() {
    if (!loggedIn()) { updateStatus(); return; }
    if (autoBusy) { autoQueued = true; return; }
    autoBusy = true; autoState = "saving"; updateStatus();
    toProfile().then(function () {
      autoState = "saved";
      var d = new Date();
      autoSavedAt = ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2);
    }, function () { autoState = "error"; }).then(function () {
      autoBusy = false; updateStatus();
      if (autoQueued) { autoQueued = false; autoTimer = setTimeout(doAutosave, 1200); }
    });
  }
  function afterBody() {
    var ln = $("#cvb-lognote");
    if (ln) ln.innerHTML = loggedIn()
      ? bi("You are logged in. Your letter is saved to your profile when you download.", "আপনি লগইন করা আছেন। ডাউনলোড করলে চিঠি আপনার প্রোফাইলে সেভ থাকবে।")
      : bi("Free login needed to download. Your letter is then saved to your profile.", "ডাউনলোড করতে ফ্রি লগইন লাগবে। এরপর চিঠি আপনার প্রোফাইলে সেভ থাকবে।");
    updateStatus();
    checkSaved();
  }
  var savedChecked = false;
  function checkSaved() {
    var box = $("#cvb-saved"); if (!box) return;
    var a = A(); if (!a || !a.user || !isEmpty() || savedChecked) { box.hidden = true; return; }
    savedChecked = true;
    a.getAppData("resignation-letter").then(function (data) {
      if (!data || !data.sender || !(data.sender.name || data.gratitude)) { box.hidden = true; return; }
      box.hidden = false;
      box.innerHTML = '<span>' + bi("Your saved letter was found in your profile", "আপনার প্রোফাইলে সেভ করা চিঠি পাওয়া গেছে") + (data.sender.name ? ": <b>" + esc(data.sender.name) + "</b>" : "") + '</span><button type="button" class="btn btn-primary btn-sm" data-act="loadprofile">' + L("Open it", "খুলুন") + "</button>";
    }, function () { box.hidden = true; });
  }
  function toProfile() {
    var a = A(); if (!a || !a.user) return Promise.reject(new Error("signed-out"));
    var data = JSON.parse(JSON.stringify(state));
    return a.saveAppData("resignation-letter", data);
  }
  function fromProfile() {
    var a = A(); if (!a || !a.user) return;
    a.getAppData("resignation-letter").then(function (data) {
      if (!data) { msg(L("No saved letter in your profile yet.", "প্রোফাইলে এখনো কোনো চিঠি সেভ নেই।"), "err"); return; }
      var keep = { tpl: state.tpl, color: state.color, font: state.font, fs: state.fs, letterLang: state.letterLang };
      state = clean(data); for (var k in keep) state[k] = keep[k];
      save(); closeDrawer(); go(1); renderCV();
      var b = $("#cvb-saved"); if (b) b.hidden = true;
    }, function () { msg(L("Could not open it. Check your internet and try again.", "খোলা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।"), "err"); });
  }
  var waiting = false;
  function needLogin() {
    msg(L("Please log in or sign up (free) to download. Your letter will be saved to your profile.", "ডাউনলোড করতে লগইন বা সাইন আপ করুন (ফ্রি)। চিঠি আপনার প্রোফাইলে সেভ থাকবে।"), "err");
    flushSave();
    var a = A(); if (a && a.open) a.open("login");
    waiting = true;
  }
  function withLogin(kind) {
    if (!state.sender.name.trim()) { msg(L("Please add your name first (Your details).", "আগে আপনার নাম দিন (আপনার তথ্য)।"), "err"); return; }
    flushSave();
    msg(L("Checking your login…", "লগইন দেখা হচ্ছে…"), "");
    authReady().then(function (a) {
      if (!a) { msg(L("Login could not be loaded. Reload the page and try again.", "লগইন লোড হয়নি। পেজ রিলোড করে আবার চেষ্টা করুন।"), "err"); return; }
      setLock();
      if (!a.user) { needLogin(); return; }
      toProfile().then(function () { return true; }, function (e) { return false; }).then(function (saved) {
        if (kind === "pdf") doPrint(saved); else doSaveFile(saved);
      });
    });
  }
  function printCV() { withLogin("pdf"); }
  function saveFile() { withLogin("file"); }
  function doPrint(saved) {
    var old = document.title; document.title = state.sender.name.trim() + " - Resignation Letter";
    msg(L("Choose “Save as PDF” in the print window.", "প্রিন্ট উইন্ডোতে “Save as PDF” বেছে নিন।") + (saved ? " " + L("A copy is saved to your profile.", "একটি কপি আপনার প্রোফাইলে সেভ হয়েছে।") : " " + L("(Could not save to your profile this time.)", "(এইবার প্রোফাইলে সেভ করা যায়নি।)")), saved ? "ok" : "err");
    setTimeout(function () { window.print(); setTimeout(function () { document.title = old; }, 800); }, 60);
  }
  function doSaveFile(saved) {
    var blob = new Blob([JSON.stringify(state)], { type: "application/json" }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = ((state.sender.name || "letter").trim().replace(/[^\w\-]+/g, "-") || "letter") + "-shunchi-resignation-letter.json";
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    msg(L("Saved. Open this file here later to continue.", "সেভ হয়েছে। পরে এই ফাইল এখানে খুলে কাজ চালিয়ে যেতে পারবেন।") + (saved ? " " + L("A copy is also in your profile.", "একটি কপি আপনার প্রোফাইলেও আছে।") : ""), "ok");
  }
  function watchAuth() {
    setLock();
    var tries = 0, t = setInterval(function () { var a = A(); if (a && a.onChange) { clearInterval(t); a.onChange(function (u) { setLock(); savedChecked = false; autoState = u ? "idle" : "guest"; afterBody();
      if (u && waiting) { waiting = false; msg(L("You are logged in. Tap Download PDF again.", "লগইন হয়েছে। আবার “PDF ডাউনলোড” চাপুন।"), "ok"); }
      if (u) scheduleAutosave();
    }); a.ready && a.ready().then(function () { setLock(); afterBody(); }, function () {}); } else if (++tries > 80) clearInterval(t); }, 150);
  }
  function readFile(file) {
    if (file.size > 1500000) { msg(L("That file is too large.", "ফাইলটি অনেক বড়।"), "err"); return; }
    var fr = new FileReader();
    fr.onload = function () { try { state = clean(JSON.parse(fr.result)); closeDrawer(); changed(true); msg(L("File opened.", "ফাইল খোলা হয়েছে।"), "ok"); } catch (e) { msg(L("That is not a SHUNCHi resignation letter file.", "এটি SHUNCHi পদত্যাগপত্র ফাইল নয়।"), "err"); } };
    fr.readAsText(file);
  }

  /* ---------------------------------------------------------------- start */
  var state = blank();
  /* ---- persistent header, mobile action bar, deep link ---- */
  function renderHead() {
    var panel = $("#cvb-top"); if (!panel || panel.querySelector(".cvb-head")) return;
    var h = document.createElement("div"); h.className = "cvb-head";
    h.innerHTML = '<span class="cvb-head-t">' + bi("Resignation Letter", "পদত্যাগপত্র") + '</span><button type="button" class="btn btn-primary cvb-head-dl" data-act="pdf">' + bi("Download PDF", "PDF ডাউনলোড") + "</button>";
    panel.insertBefore(h, panel.firstChild);
  }
  function renderMbar() {
    if (cvbEl.querySelector(".cvb-mbar")) return;
    var m = document.createElement("div"); m.className = "cvb-mbar";
    m.innerHTML = '<button type="button" class="cvb-mbar-pv" data-act="view" data-v="preview">' + bi("Preview", "প্রিভিউ") + '</button>' +
      '<button type="button" class="cvb-mbar-ed" data-act="view" data-v="edit">' + bi("Edit", "সম্পাদনা") + "</button>" +
      '<button type="button" class="cvb-mbar-add" data-act="addcontent">+ ' + bi("Add Content", "কনটেন্ট যোগ করুন") + "</button>";
    cvbEl.appendChild(m);
  }
  function closeAddSheet() { var s = root.querySelector(".cvb-addsheet"); if (s) s.remove(); }
  function toggleAddSheet() {
    var s = root.querySelector(".cvb-addsheet");
    if (s) { s.remove(); return; }
    var list = SECTIONS.map(function (sd) {
      return '<button type="button" data-act="ov-sec" data-sec="' + sd.id + '"><span>' + sd.icon + "</span> " + bi(sd.en, sd.bn) + "</button>";
    }).join("");
    var sh = document.createElement("div"); sh.className = "cvb-addsheet";
    sh.innerHTML = "<h3>" + bi("Add content", "কনটেন্ট যোগ করুন") + '</h3><div class="cvb-addsheet-list">' + list + '</div><button type="button" class="cvb-addsheet-x" data-act="addcontent">' + L("Close", "বন্ধ করুন") + "</button>";
    root.appendChild(sh);
  }
  /* ?section=recipient opens the tool with that section's drawer open (profile deep link). */
  function deepLink() {
    try {
      var q = new URLSearchParams(window.location.search);
      var sec = q.get("section");
      if (!sec) return;
      var sd = secDef(sec);
      if (!sd || sd.id !== sec) return;
      go(1);
      openDrawer(sec);
    } catch (e) {}
  }

  load();
  renderHead(); renderMbar(); renderTabs(); renderBody(); renderCV(); watchAuth(); deepLink();
  new MutationObserver(function () { renderBody(true); renderCV(); if (drawerSec) renderDrawer(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  window.__resign = { state: function () { return state; }, go: go, render: renderCV, clean: clean, buildLetter: buildLetter };
})();
