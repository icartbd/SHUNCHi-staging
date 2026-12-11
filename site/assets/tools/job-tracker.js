/* SHUNCHi Job Application Tracker. FlowCV-style editor, same architecture as the
   Cover Letter Builder: Overview / Applications / Customize / Follow-up help.
   This one is a LIST MANAGER, not a document: the Applications tab is the list
   (table on desktop, cards on mobile, or a board by status), and the side
   column is a printable report instead of a document preview. Everything runs
   in the browser; nothing is uploaded except the profile copy saved on
   download (see the login gate below). Loaded only by
   apps/job-tracker.html. Data model v1: a list of applications plus
   board theme / font / size / view preferences. */
(function () {
  "use strict";
  var KEY = "shunchi-tracker-v1";
  var PROFILE_KEY = "job-tracker";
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
  var FONTS = {
    sans: { en: "Clean sans", bn: "সাদামাটা সান্স", css: '"DM Sans","Anek Bangla","Nirmala UI","Segoe UI",Arial,sans-serif' },
    serif: { en: "Classic serif", bn: "ক্লাসিক সেরিফ", css: 'Georgia,"Anek Bangla","Nirmala UI","Times New Roman",serif' },
    bangla: { en: "Bangla friendly", bn: "বাংলা-বান্ধব", css: '"Anek Bangla","Nirmala UI","Noto Sans Bengali","Segoe UI",Arial,sans-serif' }
  };
  /* 10 board themes. bg is the board header colour; accent is the highlight. */
  var THEMES = [
    { id: "navy", en: "Classic Navy", bn: "ক্লাসিক নেভি", bg: "#0B1B3F", accent: "#E3A72F", ink: "#FFFFFF", sub: "#C7D2E8" },
    { id: "teal", en: "Deep Teal", bn: "ডিপ টিল", bg: "#0E5A4E", accent: "#E3A72F", ink: "#FFFFFF", sub: "#BFE3D8" },
    { id: "gold", en: "Harvest Gold", bn: "হার্ভেস্ট গোল্ড", bg: "#E3A72F", accent: "#0B1B3F", ink: "#0B1B3F", sub: "#4A3A10" },
    { id: "plum", en: "Royal Plum", bn: "রয়্যাল প্লাম", bg: "#4C1D95", accent: "#C4B5FD", ink: "#FFFFFF", sub: "#DCD2F7" },
    { id: "forest", en: "Forest", bn: "ফরেস্ট", bg: "#14532D", accent: "#86EFAC", ink: "#FFFFFF", sub: "#C4E8CF" },
    { id: "ocean", en: "Ocean", bn: "ওশান", bg: "#0369A1", accent: "#FDE68A", ink: "#FFFFFF", sub: "#CDEAF5" },
    { id: "rose", en: "Rose", bn: "রোজ", bg: "#BE123C", accent: "#FECDD3", ink: "#FFFFFF", sub: "#FBCFE8" },
    { id: "slate", en: "Slate", bn: "স্লেট", bg: "#334155", accent: "#F59E0B", ink: "#FFFFFF", sub: "#CBD5E1" },
    { id: "sunset", en: "Sunset", bn: "সানসেট", bg: "#C2410C", accent: "#FDE68A", ink: "#FFFFFF", sub: "#FFD9C2" },
    { id: "charcoal", en: "Charcoal", bn: "চারকোল", bg: "#1F2937", accent: "#F59E0B", ink: "#FFFFFF", sub: "#D1D5DB" }
  ];
  function themeOf(id) { for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i]; return THEMES[0]; }
  function accentOf(d) { return d.color || themeOf(d.theme).accent; }

  /* Pipeline. A reply means the employer answered at all: Screening,
     Interview or Offer. Rejected and Withdrawn close the application. */
  var STATUSES = [
    { id: "applied", en: "Applied", bn: "আবেদন করা হয়েছে" },
    { id: "screening", en: "Screening", bn: "প্রাথমিক যাচাই" },
    { id: "interview", en: "Interview", bn: "সাক্ষাৎকার" },
    { id: "offer", en: "Offer", bn: "অফার" },
    { id: "rejected", en: "Rejected", bn: "বাতিল" },
    { id: "withdrawn", en: "Withdrawn", bn: "প্রত্যাহার" }
  ];
  function statusDef(id) { for (var i = 0; i < STATUSES.length; i++) if (STATUSES[i].id === id) return STATUSES[i]; return STATUSES[0]; }
  function statusLabel(id) { var d = statusDef(id); return L(d.en, d.bn); }
  var RESPONSE_STATUSES = ["screening", "interview", "offer"];
  var ACTIVE_STATUSES = ["applied", "screening", "interview"];
  var CLOSED_STATUSES = ["rejected", "withdrawn", "offer"];
  function isResponse(a) { return RESPONSE_STATUSES.indexOf(a.status) >= 0; }
  function isActive(a) { return ACTIVE_STATUSES.indexOf(a.status) >= 0; }
  function isClosed(a) { return CLOSED_STATUSES.indexOf(a.status) >= 0; }

  var MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var MONTHS_EN_S = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var MONTHS_BN = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];

  /* ---------------------------------------------------------------- dates */
  var testToday = null; /* set by window.__tracker.setToday in tests only */
  function todayISO() {
    if (testToday) return testToday;
    var d = new Date();
    function p(n) { return ("0" + n).slice(-2); }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }
  function addDays(iso, n) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    if (!m) return "";
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    d.setDate(d.getDate() + n);
    function p(x) { return ("0" + x).slice(-2); }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }
  function daysBetween(a, b) { /* b - a in whole days; both ISO dates */
    var ma = /^(\d{4})-(\d{2})-(\d{2})$/.exec(a || ""), mb = /^(\d{4})-(\d{2})-(\d{2})$/.exec(b || "");
    if (!ma || !mb) return null;
    var da = new Date(+ma[1], +ma[2] - 1, +ma[3]), db = new Date(+mb[1], +mb[2] - 1, +mb[3]);
    return Math.round((db - da) / 86400000);
  }
  function bnDigits(s) { return String(s).replace(/[0-9]/g, function (d) { return "০১২৩৪৫৬৭৮৯"[+d]; }); }
  function fmtDate(iso, lang, short) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    if (!m) return "";
    var months = lang === "bn" ? MONTHS_BN : (short ? MONTHS_EN_S : MONTHS_EN);
    var day = parseInt(m[3], 10), mon = months[parseInt(m[2], 10) - 1] || "";
    if (lang === "bn") return bnDigits(day) + " " + mon + " " + bnDigits(m[1]);
    return day + " " + mon + " " + m[1];
  }
  function fmtShort(iso) { return fmtDate(iso, isBn() ? "bn" : "en", true); }
  function uid() { return "a" + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); }

  /* ---------------------------------------------------------------- state */
  function blankApp() {
    return { id: uid(), company: "", role: "", applied: todayISO(), status: "applied",
      deadline: "", followup: "", salary: "", source: "", contact: "", notes: "" };
  }
  function blank() {
    return { v: 1, theme: "navy", color: null, font: "sans", fs: "m", view: "list",
      filter: "all", sort: "applied-desc", apps: [] };
  }
  function s(v, n) { return typeof v === "string" ? v.slice(0, n || 400) : (typeof v === "number" ? String(v) : ""); }
  function enumOf(v, list2, def) { return list2.indexOf(v) >= 0 ? v : def; }
  function isISO(v) { return /^\d{4}-\d{2}-\d{2}$/.test(v || ""); }
  function cleanApp(o) {
    o = (o && typeof o === "object") ? o : {};
    return { id: s(o.id, 40) || uid(), company: s(o.company, 120), role: s(o.role, 120),
      applied: isISO(o.applied) ? o.applied : todayISO(),
      status: enumOf(o.status, STATUSES.map(function (x) { return x.id; }), "applied"),
      deadline: isISO(o.deadline) ? o.deadline : "", followup: isISO(o.followup) ? o.followup : "",
      salary: s(o.salary, 80), source: s(o.source, 80), contact: s(o.contact, 120), notes: s(o.notes, 600) };
  }
  function clean(o) {                       /* rebuilds a full, safe v1 state from anything loaded */
    var b = blank(); o = (o && typeof o === "object") ? o : {};
    b.theme = THEMES.some(function (t) { return t.id === o.theme; }) ? o.theme : "navy";
    b.color = /^#[0-9a-f]{6}$/i.test(o.color || "") ? o.color : null;
    b.font = FONTS[o.font] ? o.font : "sans";
    b.fs = ["s", "m", "l"].indexOf(o.fs) >= 0 ? o.fs : "m";
    b.view = o.view === "board" ? "board" : "list";
    b.filter = o.filter === "all" || STATUSES.some(function (x) { return x.id === o.filter; }) ? o.filter : "all";
    b.sort = ["applied-desc", "applied-asc", "deadline", "company"].indexOf(o.sort) >= 0 ? o.sort : "applied-desc";
    if (Array.isArray(o.apps)) b.apps = o.apps.slice(0, 200).map(cleanApp);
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

  /* Four fictional applications. One person, Rahim Uddin, applying from Dhaka;
     the companies are invented. Dates are relative to today so the deadlines
     and follow-ups stay meaningful whenever the example is loaded. */
  function sampleApps() {
    var t = todayISO();
    return [
      { company: "ABC Trading Ltd.", role: "Senior Sales Executive", applied: addDays(t, -12), status: "interview",
        deadline: addDays(t, 5), followup: addDays(t, 1), salary: "৳45,000 – ৳55,000", source: "Bdjobs",
        contact: "Karim Ahmed, Branch Manager", notes: "Second interview on Thursday. Prepare the sales numbers: 28% growth, 60+ accounts." },
      { company: "Delta Distribution Ltd.", role: "Sales Executive", applied: addDays(t, -8), status: "screening",
        deadline: addDays(t, 9), followup: addDays(t, 2), salary: "৳35,000 – ৳40,000", source: "LinkedIn",
        contact: "Farhana Islam, HR Manager", notes: "Phone screen done. Waiting for the hiring manager's call." },
      { company: "ShopUp Ltd.", role: "Customer Success Executive", applied: addDays(t, -20), status: "applied",
        deadline: addDays(t, 3), followup: addDays(t, -1), salary: "", source: "Company website",
        contact: "Nusrat Jahan, Head of Customer Success", notes: "No reply yet. Follow-up is overdue — send the after-applying email today." },
      { company: "Green Leaf Retail", role: "Regional Sales Manager", applied: addDays(t, -25), status: "offer",
        deadline: addDays(t, 4), followup: "", salary: "৳70,000", source: "Referral — Karim Ahmed",
        contact: "Tanvir Rahman, Managing Director", notes: "Offer received. Reply by Friday. Check the joining date and the travel allowance." }
    ].map(function (a) { a.id = uid(); return cleanApp(a); });
  }
  function sampleState() {
    var x = clean({ apps: sampleApps() });
    x.theme = state.theme; x.color = state.color; x.font = state.font; x.fs = state.fs; x.view = state.view;
    return x;
  }

  var state = blank();
  var step = 0; /* editor tab index: 0 Applications, 1 Customize, 2 Follow-up help */
  var editingId = null, draft = null; /* drawer state: null id = adding a new application */
  var copyMsg = ""; /* last copy confirmation, shown in the Follow-up help tab */
  var copiedTpl = "";

  /* ---------------------------------------------------------------- stats */
  function stats() {
    var apps = state.apps, total = apps.length, responses = 0, inProgress = 0, interviews = 0, offers = 0;
    apps.forEach(function (a) {
      if (isResponse(a)) responses++;
      if (a.status === "screening" || a.status === "interview") inProgress++;
      if (a.status === "interview") interviews++;
      if (a.status === "offer") offers++;
    });
    var rate = total ? Math.round(100 * responses / total) : 0;
    return { total: total, responses: responses, inProgress: inProgress, interviews: interviews, offers: offers, rate: rate };
  }
  function countByStatus(id) { var n = 0; state.apps.forEach(function (a) { if (a.status === id) n++; }); return n; }
  function overdueFollowups() {
    var t = todayISO();
    return state.apps.filter(function (a) { return isActive(a) && a.followup && a.followup < t; })
      .sort(function (a, b) { return a.followup < b.followup ? -1 : 1; });
  }
  function upcomingDeadlines() {
    var t = todayISO();
    return state.apps.filter(function (a) { return isActive(a) && a.deadline && a.deadline >= t && daysBetween(t, a.deadline) <= 7; })
      .sort(function (a, b) { return a.deadline < b.deadline ? -1 : 1; });
  }
  function filteredApps() {
    var list = state.apps.slice();
    if (state.filter !== "all") list = list.filter(function (a) { return a.status === state.filter; });
    var sort = state.sort;
    list.sort(function (a, b) {
      if (sort === "applied-asc") return a.applied < b.applied ? -1 : (a.applied > b.applied ? 1 : 0);
      if (sort === "deadline") {
        var da = a.deadline || "9999-99-99", db = b.deadline || "9999-99-99";
        return da < db ? -1 : (da > db ? 1 : 0);
      }
      if (sort === "company") return a.company.toLowerCase() < b.company.toLowerCase() ? -1 : 1;
      return a.applied > b.applied ? -1 : (a.applied < b.applied ? 1 : 0);
    });
    return list;
  }
  function appById(id) { for (var i = 0; i < state.apps.length; i++) if (state.apps[i].id === id) return state.apps[i]; return null; }

  /* ---------------------------------------------------------------- follow-up templates */
  var TEMPLATES = [
    { id: "after-apply", en: "After applying", bn: "আবেদনের পর", whenEn: "Send 5–7 business days after applying, if there is no reply.",
      whenBn: "আবেদনের ৫–৭ কর্মদিবস পর পাঠান, যদি কোনো উত্তর না আসে।",
      subject: "Following up on my [Role] application — [Your name]",
      body: "Dear [Hiring Manager name],\n\nI applied for the [Role] position at [Company] on [Date applied], and I wanted to check that my application arrived safely.\n\nI am still very interested in the role. My experience in sales and customer service matches what the job asks for, and I would be glad to discuss it at your convenience.\n\nCould you let me know the timeline for the next steps?\n\nThank you for your time.\n\nBest regards,\n[Your name]\n[Your phone]" },
    { id: "after-interview", en: "After an interview", bn: "সাক্ষাৎকারের পর", whenEn: "Send within 24 hours of the interview, the same day if you can.",
      whenBn: "সাক্ষাৎকারের ২৪ ঘণ্টার মধ্যে পাঠান, পারলে একই দিনে।",
      subject: "Thank you for the interview — [Role] at [Company]",
      body: "Dear [Interviewer name],\n\nThank you for taking the time to meet me today about the [Role] position. I enjoyed hearing about [one specific thing you discussed, for example the new delivery route] and how the team works.\n\nOur conversation confirmed my interest in the role. The work we discussed — [one task from the interview] — is exactly the kind of work I do well, and I would be glad to bring that experience to your team.\n\nPlease let me know if you need anything else from me.\n\nBest regards,\n[Your name]\n[Your phone]" },
    { id: "thank-you", en: "Thank-you note", bn: "ধন্যবাদ জানানো", whenEn: "Send the same day, after a phone screen or a final round.",
      whenBn: "ফোন স্ক্রিন বা শেষ রাউন্ডের পর একই দিনে পাঠান।",
      subject: "Thank you — [Role] at [Company]",
      body: "Dear [Name],\n\nThank you for speaking with me today about the [Role] position at [Company].\n\nI appreciated learning more about the role and the team. I am keen to contribute, and I believe my experience in [your main skill] would help from the first week.\n\nThank you again for your time and consideration.\n\nBest regards,\n[Your name]" },
    { id: "checking-in", en: "Checking in", bn: "খোঁজ নেওয়া", whenEn: "Send about a week after the date they said you would hear back.",
      whenBn: "যে তারিখে জানানোর কথা ছিল, তার প্রায় এক সপ্তাহ পর পাঠান।",
      subject: "Checking in on the [Role] position — [Your name]",
      body: "Dear [Hiring Manager name],\n\nI hope you are well. I am writing to check in on the [Role] position at [Company], for which I interviewed on [Interview date].\n\nI understand hiring takes time, and I remain very interested in the role. If there is any update you can share, I would be grateful to hear it.\n\nThank you for your time.\n\nBest regards,\n[Your name]\n[Your phone]" }
  ];
  function tplOf(id) { for (var i = 0; i < TEMPLATES.length; i++) if (TEMPLATES[i].id === id) return TEMPLATES[i]; return TEMPLATES[0]; }
  function fillTpl(tpl, a) {
    var body = tpl.body;
    var map = { "\\[Company\\]": a ? a.company : "[Company]", "\\[Role\\]": a ? a.role : "[Role]",
      "\\[Date applied\\]": a ? fmtShort(a.applied) : "[Date applied]",
      "\\[Interview date\\]": a ? fmtShort(a.applied) : "[Interview date]",
      "\\[Hiring Manager name\\]": a && a.contact ? a.contact.split(",")[0] : "[Hiring Manager name]",
      "\\[Interviewer name\\]": a && a.contact ? a.contact.split(",")[0] : "[Interviewer name]",
      "\\[Name\\]": a && a.contact ? a.contact.split(",")[0] : "[Name]",
      "\\[Your name\\]": "Rahim Uddin", "\\[Your phone\\]": "01700-000000" };
    for (var k in map) body = body.replace(new RegExp(k, "g"), map[k]);
    return body;
  }

  /* ---------------------------------------------------------------- editor tabs */
  var TABS = [
    { id: "apps", en: "Applications", bn: "আবেদন" },
    { id: "customize", en: "Customize", bn: "সাজান" },
    { id: "help", en: "Follow-up help", bn: "ফলো-আপ সাহায্য" }
  ];
  var stepsEl = $("#cvb-steps"), bodyEl = $("#cvb-body"), barEl = $("#cvb-bar");

  function renderTabs() {
    stepsEl.innerHTML = TABS.map(function (t, i) {
      return '<button type="button" class="cvb-tab' + (i === step ? " on" : "") + '" data-act="tab" data-step="' + i + '" data-go="' + i + '"' + (i === step ? ' aria-current="step"' : "") + ">" + bi(t.en, t.bn) + "</button>";
    }).join("");
    var bar = $("#cvb-bar");
    if (bar) bar.style.display = "none";
    var barWrap = document.querySelector(".cvb-bar-wrap");
    if (barWrap) barWrap.style.display = "none";
  }

  function renderBody(keepFocus) {
    var t = TABS[step];
    var fk = keepFocus && document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute("data-k");
    var html = "";
    if (t.id === "apps") html = appsPane();
    else if (t.id === "customize") html = customizePane();
    else html = helpPane();
    bodyEl.innerHTML = html;
    if (fk) { var el = bodyEl.querySelector('[data-k="' + fk + '"]'); if (el) { el.focus(); try { var n = el.value.length; el.setSelectionRange(n, n); } catch (e) {} } }
    afterBody();
    fitMinis();
  }
  function renderAll() { renderTabs(); renderBody(); renderReport(); applyTheme(); fitMinis(); }

  /* ---------------------------------------------------------------- overview tab */
  function statusPill(a) { return '<span class="trk-pill st-' + a.status + '">' + esc(statusLabel(a.status)) + "</span>"; }
  /* Teal line icons for the section tiles (24px viewBox, stroke only).
     Copied from the approved CV concept. */
  var ICONS = {
    person: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c1.2-3.2 3.8-5 7-5s5.8 1.8 7 5"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M9.5 12h5M9.5 15.5h5"/></svg>',
    briefcase: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="8" width="17" height="12" rx="2.5"/><path d="M9 8V6.5A2.5 2.5 0 0 1 11.5 4h1A2.5 2.5 0 0 1 15 6.5V8"/><path d="M3.5 12.5h17"/></svg>',
    grad: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4 2.5 8.5 12 13l9.5-4.5z"/><path d="M6.5 10.8V16c0 1.5 2.5 3 5.5 3s5.5-1.5 5.5-3v-5.2"/><path d="M21 8.5V15"/></svg>',
    sparkles: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4l1.6 4.4L18 10l-4.4 1.6L12 16l-1.6-4.4L6 10l4.4-1.6z"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/></svg>',
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.3 3.9 5.2 3.9 8.5s-1.3 6.2-3.9 8.5c-2.6-2.3-3.9-5.2-3.9-8.5S9.4 5.8 12 3.5z"/></svg>',
    medal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="5.2"/><path d="M12 6.8l.9 1.8 2 .3-1.4 1.4.3 2-1.8-1-1.8 1 .3-2-1.4-1.4 2-.3z"/><path d="M8.8 13.8 7 20.5l5-2.4 5 2.4-1.8-6.7"/></svg>',
    folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 7A2.5 2.5 0 0 1 6 4.5h3l2 2.5h7A2.5 2.5 0 0 1 20.5 9.5V17a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 17z"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-9.7A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.9C19.5 15.4 12 20 12 20z"/></svg>',
    people: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8.5" cy="9" r="3"/><circle cx="16" cy="10" r="2.4"/><path d="M3.5 19c.7-2.8 2.6-4.3 5-4.3s4.3 1.5 5 4.3"/><path d="M14.5 15.4c2.3.3 4.3 1.6 5 3.9"/></svg>',
    idcard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="11" r="2.2"/><path d="M5.8 16.5c.6-1.6 1.8-2.4 3.2-2.4s2.6.8 3.2 2.4"/><path d="M14.5 9.5H18M14.5 13H18"/></svg>'
  };
  function iconSvg(key) { return ICONS[key] || ICONS.doc; }
  var STATUS_ICON = { applied: "doc", screening: "people", interview: "idcard", offer: "medal", rejected: "doc", withdrawn: "doc" };
  /* Overview content (was its own tab): pipeline rows, needs-attention
     lists, Save / Open / Example / Start over, profile-save status and
     the login note. Lives at the bottom of the Applications tab. */
  function overviewBottom() {
    var st = stats();
    var rows = STATUSES.map(function (sd) {
      var n = countByStatus(sd.id);
      return '<button type="button" class="cvb-sec-row" data-act="ov-status" data-v="' + sd.id + '">'
        + '<span class="cvb-sec-grip" aria-hidden="true">⋮⋮</span>'
        + '<span class="cvb-sec-tile">' + iconSvg(STATUS_ICON[sd.id]) + "</span>"
        + '<span class="cvb-sec-name">' + bi(sd.en, sd.bn) + "</span>"
        + '<span class="cvb-sec-count">' + esc(String(n) + " " + L(n === 1 ? "application" : "applications", "টি আবেদন")) + "</span>"
        + '<span class="cvb-sec-chev" aria-hidden="true">›</span></button>';
    }).join("");
    var overdue = overdueFollowups();
    var upcoming = upcomingDeadlines();
    var overHtml = overdue.length ? overdue.map(function (a) {
      return '<button type="button" class="trk-alert over" data-act="open" data-id="' + a.id + '"><span class="trk-alert-t"><b>' + esc(a.company) + '</b> — ' + esc(a.role) + '</span><span class="trk-alert-d">' + bi("Follow-up was due ", "ফলো-আপের তারিখ ছিল ") + esc(fmtShort(a.followup)) + "</span></button>";
    }).join("") : '<p class="trk-none">' + bi("No overdue follow-ups. Good.", "কোনো ফলো-আপ বাকি নেই। ভালো।") + "</p>";
    var upHtml = upcoming.length ? upcoming.map(function (a) {
      var d = daysBetween(todayISO(), a.deadline);
      var when = d === 0 ? L("today", "আজ") : d === 1 ? L("tomorrow", "আগামীকাল") : L("in " + d + " days", d + " দিন পর");
      return '<button type="button" class="trk-alert due" data-act="open" data-id="' + a.id + '"><span class="trk-alert-t"><b>' + esc(a.company) + '</b> — ' + esc(a.role) + '</span><span class="trk-alert-d">' + bi("Deadline ", "শেষ তারিখ ") + esc(fmtShort(a.deadline)) + " · " + esc(when) + "</span></button>";
    }).join("") : '<p class="trk-none">' + bi("No deadlines in the next 7 days.", "আগামী ৭ দিনে কোনো শেষ তারিখ নেই।") + "</p>";
    return '<h2 class="cvb-h">' + bi("Pipeline", "পাইপলাইন") + "</h2>"
      + '<p class="cvb-tip">' + bi("Where each application stands. Tap a row to filter the list.", "প্রতিটি আবেদন কোথায় আছে। তালিকা ছাঁকতে লাইনে ট্যাপ করুন।") + "</p>"
      + '<div class="cvb-sec-list">' + rows + "</div>"
      + '<p class="trk-bench">' + bi("Context: most online applications get a 2–3% reply rate, and about 75% get no reply at all — a low rate is normal, not a failure. Your rate here is counted from your own applications.", "প্রসঙ্গ: অনলাইন আবেদনের বেশির ভাগের উত্তর আসে মাত্র ২–৩%, আর প্রায় ৭৫% আবেদনের কোনো উত্তরই আসে না — কম হার স্বাভাবিক, ব্যর্থতা নয়। এখানে আপনার হার আপনার নিজের আবেদন থেকেই হিসাব করা।") + "</p>"
      + '<div id="cvb-saved" class="cvb-saved" hidden></div>'
      + '<div class="cvb-status" role="status"></div>'
      + '<span class="cvb-lab">' + bi("Needs attention", "নজর দিন") + "</span>" + overHtml
      + '<span class="cvb-lab">' + bi("Deadlines in the next 7 days", "আগামী ৭ দিনের শেষ তারিখ") + "</span>" + upHtml
      + '<div class="cvb-data"><button type="button" data-act="loadfile">' + L("Open a saved file", "সেভ করা ফাইল খুলুন") + '</button>'
      + '<button type="button" data-act="sample">' + L("Fill with an example", "উদাহরণ দিয়ে ভরুন") + '</button>'
      + '<button type="button" class="cvb-quiet" data-act="clear">' + L("Start over", "নতুন করে শুরু") + "</button></div>"
      + '<input type="file" id="cvb-file" accept="application/json,.json" hidden>'
      + '<p class="cvb-lognote" id="cvb-lognote"></p>'
      + '<p class="cvb-msg" id="cvb-msg" role="status" aria-live="polite"></p>'
      + '<p class="cvb-priv">' + bi("Your tracker is built on this device. When you download the report, a copy is saved to your SHUNCHi profile, so you can open it again any time from My account.", "ট্র্যাকার আপনার ডিভাইসেই তৈরি হয়। রিপোর্ট ডাউনলোড করলে একটি কপি আপনার SHUNCHi প্রোফাইলে সেভ থাকে, যাতে আমার অ্যাকাউন্ট থেকে যেকোনো সময় আবার খুলতে পারেন।") + "</p>";
  }


  /* One application as a card row: the editor column is only 520px wide, so a
     7-column table squeezes dates and pills until they overlap. Cards show
     everything (company, role, status, applied, deadline, follow-up, salary)
     with nothing truncated. Delete lives in the edit drawer. */
  function listCard(a) {
    var t = todayISO();
    var fuOver = isActive(a) && a.followup && a.followup < t;
    var dlSoon = isActive(a) && a.deadline && a.deadline >= t && daysBetween(t, a.deadline) <= 7;
    var meta = L("Applied ", "আবেদন ") + esc(fmtShort(a.applied));
    if (a.deadline) meta += ' · <span' + (dlSoon ? ' class="soon"' : "") + '>' + L("Deadline ", "শেষ তারিখ ") + esc(fmtShort(a.deadline)) + "</span>";
    if (a.followup) meta += ' · <span' + (fuOver ? ' class="over"' : "") + '>' + L("Follow-up ", "ফলো-আপ ") + esc(fmtShort(a.followup)) + (fuOver ? " ⚠" : "") + "</span>";
    if (a.salary) meta += " · " + esc(a.salary);
    return '<button type="button" class="trk-card' + (fuOver ? " over" : "") + '" data-act="open" data-id="' + a.id + '">' +
      '<span class="trk-card-top"><b>' + esc(a.company || L("(No company)", "(প্রতিষ্ঠান নেই)")) + "</b>" + statusPill(a) + "</span>" +
      '<span>' + esc(a.role || L("(No role)", "(পদ নেই)")) + "</span>" +
      "<small>" + meta + "</small></button>";
  }
  function boardCol(sd) {
    var items = filteredApps().filter(function (a) { return a.status === sd.id; });
    var cards = items.map(function (a) {
      return '<button type="button" class="trk-card" data-act="open" data-id="' + a.id + '"><b>' + esc(a.company) + '</b><span>' + esc(a.role) + "</span><small>" + esc(fmtShort(a.applied)) + (a.followup ? " · " + L("follow-up ", "ফলো-আপ ") + esc(fmtShort(a.followup)) : "") + "</small></button>";
    }).join("");
    return '<div class="trk-col"><div class="trk-col-h"><span>' + bi(sd.en, sd.bn) + '</span><b>' + items.length + "</b></div>" +
      (cards || '<p class="trk-none">' + L("Empty", "খালি") + "</p>") + "</div>";
  }
  function statsCard() {
    var st = stats();
    return '<div class="trk-statsline"><b>' + st.total + " " + L("applications", "টি আবেদন") + "</b><span>" + st.inProgress + " " + L("in progress", "চলমান") + " · " + st.interviews + " " + L("interviews", "সাক্ষাৎকার") + " · " + st.offers + " " + L("offers", "অফার") + " · " + st.rate + "% " + L("response rate", "উত্তরের হার") + "</span></div>";
  }

  function appsPane() {
    var filters = '<button type="button" class="cvb-chip' + (state.filter === "all" ? " on" : "") + '" data-act="filter" data-v="all">' + L("All", "সব") + " (" + state.apps.length + ")</button>" +
      STATUSES.map(function (sd) {
        return '<button type="button" class="cvb-chip' + (state.filter === sd.id ? " on" : "") + '" data-act="filter" data-v="' + sd.id + '">' + bi(sd.en, sd.bn) + " (" + countByStatus(sd.id) + ")</button>";
      }).join("");
    var sorts = [["applied-desc", "Newest applied", "সবশেষ আবেদন"], ["applied-asc", "Oldest applied", "সবচেয়ে পুরোনো আবেদন"],
      ["deadline", "Deadline soonest", "শেষ তারিখ আগে"], ["company", "Company A–Z", "প্রতিষ্ঠান A–Z"]];
    var sortOpts = sorts.map(function (x) { return '<option value="' + x[0] + '"' + (state.sort === x[0] ? " selected" : "") + ">" + esc(L(x[1], x[2])) + "</option>"; }).join("");
    var list = filteredApps();
    var body = "";
    if (!state.apps.length) {
      body = '<div class="trk-empty"><p><b>' + bi("No applications yet.", "এখনো কোনো আবেদন নেই।") + "</b></p><p>" + bi("Add your first application, or fill in the example to see how the tracker works.", "প্রথম আবেদনটি যোগ করুন, অথবা ট্র্যাকার কেমন কাজ করে দেখতে উদাহরণ দিয়ে ভরুন।") + '</p><button type="button" class="btn btn-primary" data-act="sample">' + L("Fill with an example", "উদাহরণ দিয়ে ভরুন") + "</button></div>";
    } else if (state.view === "board") {
      body = '<div class="trk-board">' + STATUSES.map(boardCol).join("") + "</div>";
    } else {
      body = '<div class="trk-list">' + (list.length ? list.map(listCard).join("") : '<p class="trk-none">' + bi("Nothing with this status yet.", "এই অবস্থায় এখনো কিছু নেই।") + "</p>") + "</div>";
    }
    return '<h2 class="cvb-h">' + bi("Applications", "আবেদন") + '</h2><p class="cvb-tip">' + bi("One row per application. Tap a row to edit it, change its status as it moves, and keep a follow-up date on every open one.", "প্রতিটি আবেদনের জন্য এক লাইন। সম্পাদনা করতে লাইনে ট্যাপ করুন, এগোলে অবস্থা বদলান, আর খোলা প্রতিটি আবেদনে ফলো-আপের তারিখ রাখুন।") + "</p>" + statsCard() +
      '<div class="cvb-actions"><button type="button" class="btn btn-primary" data-act="add">' + bi("Add application", "আবেদন যোগ করুন") + "</button>" +
      '<div class="cvb-seg trk-viewseg"><button type="button" data-act="view" data-v="list" aria-pressed="' + (state.view === "list") + '">' + bi("List", "তালিকা") + '</button><button type="button" data-act="view" data-v="board" aria-pressed="' + (state.view === "board") + '">' + bi("Board", "বোর্ড") + "</button></div></div>" +
      '<div class="cvb-chips">' + filters + "</div>" +
      '<label class="cvb-f trk-sort"><span>' + bi("Sort by", "সাজান") + '</span><select data-k="sort">' + sortOpts + "</select></label>" +
      body + overviewBottom();
  }

  /* ---------------------------------------------------------------- customize tab */
  function themeThumb(t) {
    return '<svg viewBox="0 0 60 40" aria-hidden="true"><rect width="60" height="40" rx="4" fill="' + t.bg + '"/><circle cx="30" cy="14" r="7" fill="' + t.accent + '"/><rect x="12" y="26" width="36" height="3" rx="1.5" fill="' + t.ink + '"/><rect x="18" y="32" width="24" height="2" rx="1" fill="' + t.sub + '"/></svg>';
  }
  /* Small scaled render of the tool's own report, sample applications in
     this theme. Falls back to the abstract themeThumb() if it fails. */
  function miniFor(t) {
    try {
      var keepTheme = state.theme, keepApps = state.apps;
      var sx = sampleState();
      state.theme = t.id; state.apps = sx.apps;
      renderReport();
      var h = (document.getElementById("cvb-report") || { innerHTML: "" }).innerHTML.replace(/ id="[^"]*"/g, "");
      state.theme = keepTheme; state.apps = keepApps;
      renderReport();
      if (!h) return themeThumb(t);
      return '<span class="cvb-mini"><span class="cvb-mini-in">' + h + "</span></span>";
    } catch (e) { return themeThumb(t); }
  }
  function themeName() {
    for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === state.theme) return bi(THEMES[i].en, THEMES[i].bn);
    return state.theme;
  }
  function colorLabel() {
    if (!state.color) return bi("Theme colour", "থিমের রং");
    var c = state.color.toUpperCase();
    var n = window.SHChrome ? SHChrome.colorName(c, false) : c;
    var nb = window.SHChrome ? SHChrome.colorName(c, true) : c;
    var name = bi(n, nb);
    return name === c ? c : name + " · " + c;
  }
  function sizeName() {
    return { s: bi("Compact", "কমপ্যাক্ট"), m: bi("Standard", "স্ট্যান্ডার্ড"), l: bi("Large", "বড়") }[state.fs] || state.fs;
  }
  function customizePane() {
    var tp = THEMES.map(function (t) {
      return '<button type="button" class="cvb-tpl-btn' + (state.theme === t.id ? " on" : "") + '" data-act="theme" data-v="' + t.id + '" aria-pressed="' + (state.theme === t.id) + '">' + miniFor(t) + '<span class="cvb-tpl-tick" aria-hidden="true">✓</span><span class="cvb-tpl-name">' + bi(t.en, t.bn) + "</span></button>";
    }).join("");
    var swHtml;
    if (window.SHChrome) {
      swHtml = SHChrome.COLOR_GROUPS.map(function (g) {
        return '<div class="cvb-sw-group"><span>' + bi(g.en, g.bn) + '</span><div class="cvb-sw-grid">' + g.colors.map(function (c) {
          var nm = bi(SHChrome.colorName(c, false), SHChrome.colorName(c, true));
          return '<button type="button" data-act="color" data-v="' + c + '" style="background:' + c + '" aria-pressed="' + (state.color === c) + '" aria-label="' + esc(SHChrome.colorName(c, isBn())) + " · " + c + '"></button>';
        }).join("") + "</div></div>";
      }).join("");
    } else {
      swHtml = '<div class="cvb-sw-group"><div class="cvb-sw-grid">' + COLORS.map(function (c) {
        return '<button type="button" data-act="color" data-v="' + c + '" style="background:' + c + '" aria-pressed="' + (state.color === c) + '" aria-label="' + c + '"></button>';
      }).join("") + "</div></div>";
    }
    var recents = window.SHChrome ? SHChrome.recentColors() : [];
    var extra = '<div class="cvb-sw-extra"><label class="cvb-sw-custom" title="' + esc(L("Pick any colour", "যেকোনো রং বেছে নিন")) + '">+<input type="color" id="cvb-color-custom" value="' + esc((state.color || themeOf(state.theme).accent || "#1F62E8").toLowerCase()) + '" aria-label="' + esc(L("Custom colour", "নিজের রং")) + '"></label>' +
      (recents.length ? '<span class="cvb-sw-recent"><span>' + L("Recent", "সাম্প্রতিক") + "</span>" + recents.map(function (c) {
        var nm = bi(SHChrome.colorName(c, false), SHChrome.colorName(c, true));
        return '<button type="button" data-act="color" data-v="' + c + '" style="background:' + c + '" aria-pressed="' + (state.color === c) + '" aria-label="' + esc(SHChrome.colorName(c, isBn())) + " · " + c + '"></button>';
      }).join("") + "</span>" : "") + "</div>";
    var fs = Object.keys(FONTS).map(function (k) {
      return '<button type="button" class="cvb-font-btn" data-act="font" data-v="' + k + '" aria-pressed="' + (state.font === k) + '" style="font-family:' + FONTS[k].css + '"><b>' + bi(FONTS[k].en, FONTS[k].bn) + "</b><small>The quick brown fox · বাংলা নমুনা</small></button>";
    }).join("");
    var sz = [["s", "Compact", "কমপ্যাক্ট", "13px"], ["m", "Standard", "স্ট্যান্ডার্ড", "14.5px"], ["l", "Large", "বড়", "16px"]].map(function (x) {
      return '<button type="button" class="cvb-size-btn" data-act="fs" data-v="' + x[0] + '" aria-pressed="' + (state.fs === x[0]) + '"><b>' + bi(x[1], x[2]) + "</b><span>" + esc(L("Text size", "লেখার আকার")) + "</span><i style=\"font-size:" + x[3] + "\">Aa · " + esc(L("Sample text", "নমুনা লেখা")) + "</i></button>";
    }).join("");
    var vw = [["list", "List", "তালিকা"], ["board", "Board", "বোর্ড"]].map(function (x) { return '<button type="button" data-act="view" data-v="' + x[0] + '" aria-pressed="' + (state.view === x[0]) + '">' + bi(x[1], x[2]) + "</button>"; }).join("");
    return '<h2 class="cvb-h">' + bi("Board themes", "বোর্ডের থিম") + '</h2><p class="cvb-tip">' + bi("Pick a board theme and colour, then download your report as a PDF.", "বোর্ডের থিম ও রং বেছে নিন, তারপর রিপোর্ট PDF হিসেবে ডাউনলোড করুন।") + "</p>" +
      '<div class="cvb-grid">' +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Board theme", "বোর্ডের থিম") + '</b><span class="cvb-sec-val">' + themeName() + '</span></div><div class="cvb-tpl">' + tp + "</div></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Accent colour", "অ্যাকসেন্ট রং") + '</b><span class="cvb-sec-val">' + colorLabel() + '</span></div><div class="cvb-sw">' + swHtml + "</div>" + extra + '<div class="cvb-tools" style="margin-top:10px;padding-top:0;border-top:0"><button type="button" data-act="colorreset">' + L("Theme colour", "থিমের রং") + "</button></div>" +
      '<p class="cvb-sec-note">' + bi("Picking a colour re-tints the accent inside the chosen theme. “Theme colour” goes back to the theme default.", "রং বাছলে থিমের ভেতরে অ্যাকসেন্ট রংটি বদলে যায়। “থিমের রং” চাপলে থিমের আসল রং ফিরে আসে।") + "</p></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Font", "ফন্ট") + '</b><span class="cvb-sec-val">' + bi(FONTS[state.font].en, FONTS[state.font].bn) + '</span></div><div class="cvb-font">' + fs + "</div></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Text size", "লেখার আকার") + '</b><span class="cvb-sec-val">' + sizeName() + '</span></div><div class="cvb-size">' + sz + "</div></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("List view", "তালিকার ধরন") + '</b><span class="cvb-sec-val">' + (state.view === "board" ? bi("Board", "বোর্ড") : bi("List", "তালিকা")) + '</span></div><div class="cvb-seg">' + vw + "</div></div>" +
      '<div class="w2"><div class="cvb-actions"><button type="button" class="btn btn-primary" data-act="pdf">' + bi("Download report (PDF)", "রিপোর্ট PDF ডাউনলোড") + "</button>" +
      '<button type="button" class="btn btn-ghost" data-act="savefile">' + bi("Save to a file", "ফাইলে সেভ রাখুন") + "</button></div>" +
      '<div class="cvb-status" role="status"></div>' +
      '<p class="cvb-lognote" id="cvb-lognote"></p>' +
      '<p class="cvb-msg" id="cvb-msg" role="status" aria-live="polite"></p>' +
      '<div class="cvb-howto">' + bi("In the print window choose “Save as PDF” as the printer and turn OFF “Headers and footers”. The report lists your applications, pipeline and follow-ups.", "প্রিন্ট উইন্ডোতে প্রিন্টার হিসেবে “Save as PDF” বেছে নিন এবং “Headers and footers” বন্ধ করুন। রিপোর্টে আপনার আবেদন, পাইপলাইন ও ফলো-আপের তালিকা থাকে।") + "</div></div>" +
      '<div class="cvb-tools w2"><button type="button" data-act="loadfile">' + L("Open a saved file", "সেভ করা ফাইল খুলুন") + '</button><button type="button" data-act="sample">' + L("Fill with an example", "উদাহরণ দিয়ে ভরুন") + '</button><input type="file" id="cvb-file" accept="application/json,.json" hidden></div>' +
      '<button type="button" class="cvb-quiet w2" data-act="clear">' + L("Start over", "নতুন করে শুরু") + "</button>" +
      '<p class="cvb-priv w2">' + bi("Your tracker is built on this device. When you download the report, a copy is saved to your SHUNCHi profile, so you can open it again any time from My account.", "ট্র্যাকার আপনার ডিভাইসেই তৈরি হয়। রিপোর্ট ডাউনলোড করলে একটি কপি আপনার SHUNCHi প্রোফাইলে সেভ থাকে, যাতে আমার অ্যাকাউন্ট থেকে যেকোনো সময় আবার খুলতে পারেন।") + "</p></div>";
  }

  /* ---------------------------------------------------------------- follow-up help tab */
  function helpPane() {
    var cards = TEMPLATES.map(function (tpl) {
      var filled = editingId ? fillTpl(tpl, appById(editingId)) : null;
      var body = filled || tpl.body;
      return '<div class="cvb-ai"><h3>' + bi(tpl.en, tpl.bn) + "</h3>" +
        '<p class="cvb-ai-note">' + bi(tpl.whenEn, tpl.whenBn) + "</p>" +
        '<p class="cvb-ai-note"><b>' + L("Subject: ", "বিষয়: ") + "</b>" + esc(tpl.subject) + "</p>" +
        '<pre class="trk-tpl">' + esc(body) + "</pre>" +
        '<div class="cvb-actions"><button type="button" class="btn btn-ghost" data-act="copy-tpl" data-v="' + tpl.id + '">' + bi("Copy email", "ইমেইল কপি করুন") + "</button>" +
        '<button type="button" class="btn btn-ghost" data-act="use-app" data-v="' + tpl.id + '">' + bi("Use an application", "একটি আবেদন বেছে নিন") + "</button></div>" +
        (copiedTpl === tpl.id && copyMsg ? '<p class="cvb-ai-ok">' + esc(copyMsg) + "</p>" : "") + "</div>";
    }).join("");
    return '<h2 class="cvb-h">' + bi("Follow-up help", "ফলো-আপ সাহায্য") + '</h2><p class="cvb-tip">' + bi("Ready follow-up emails. Copy one, fill in the brackets, and send it. Timing matters more than length: one short follow-up per stage is enough.", "তৈরি ফলো-আপ ইমেইল। একটা কপি করুন, বন্ধনীর জায়গাগুলো পূরণ করুন, পাঠিয়ে দিন। দৈর্ঘ্যের চেয়ে সময় গুরুত্বপূর্ণ: প্রতি ধাপে একটি ছোট ফলো-আপই যথেষ্ট।") + "</p>" +
      '<div class="cvb-ai"><h3>' + bi("When to follow up", "কখন ফলো-আপ করবেন") + "</h3>" +
      '<p class="cvb-ai-note">' + bi("After applying: 5–7 business days later. After an interview: within 24 hours. If they gave you a date: check in about a week after that date. Most replies arrive within a week — the median is about 7 days — so if nothing comes in two weeks, treat it as a silent no and move on.", "আবেদনের পর: ৫–৭ কর্মদিবস পর। সাক্ষাৎকারের পর: ২৪ ঘণ্টার মধ্যে। জানানোর তারিখ দিলে: সেই তারিখের প্রায় এক সপ্তাহ পর খোঁজ নিন। বেশির ভাগ উত্তর এক সপ্তাহের মধ্যে আসে — মাঝামাঝি সময় প্রায় ৭ দিন — তাই দুই সপ্তাহে কিছু না এলে এগিয়ে যান।") + "</p></div>" +
      cards;
  }

  /* ---------------------------------------------------------------- report (side column + print) */
  function applyTheme() {
    var t = themeOf(state.theme), fs = { s: "13px", m: "14.5px", l: "16px" }[state.fs];
    root.style.setProperty("--trk-bg", t.bg);
    root.style.setProperty("--trk-accent", accentOf(state));
    root.style.setProperty("--trk-ink", t.ink);
    root.style.setProperty("--trk-sub", t.sub);
    root.style.setProperty("--trk-font", FONTS[state.font].css);
    root.style.setProperty("--trk-fs", fs);
  }
  function renderReport() {
    var wrap = $("#cvb-report");
    if (!wrap) return;
    var st = stats(), t = themeOf(state.theme);
    var rows = state.apps.map(function (a) {
      return '<tr><td><b>' + esc(a.company) + "</b><br>" + esc(a.role) + "</td><td>" + esc(fmtShort(a.applied)) + "</td><td>" + esc(statusLabel(a.status)) + "</td><td>" + (a.deadline ? esc(fmtShort(a.deadline)) : "—") + "</td><td>" + (a.followup ? esc(fmtShort(a.followup)) : "—") + "</td></tr>";
    }).join("");
    wrap.innerHTML = '<div class="trk-report" style="--c:' + t.bg + ";--ca:" + accentOf(state) + '">' +
      '<div class="trk-report-h"><h3>' + bi("Job Application Report", "চাকরির আবেদনের রিপোর্ট") + "</h3><span>" + esc(fmtShort(todayISO())) + "</span></div>" +
      '<div class="trk-report-stats"><div><b>' + st.total + "</b><span>" + bi("Applications", "আবেদন") + "</span></div>" +
      "<div><b>" + st.inProgress + "</b><span>" + bi("In progress", "চলমান") + "</span></div>" +
      "<div><b>" + st.interviews + "</b><span>" + bi("Interviews", "সাক্ষাৎকার") + "</span></div>" +
      "<div><b>" + st.offers + "</b><span>" + bi("Offers", "অফার") + "</span></div>" +
      "<div><b>" + st.rate + "%</b><span>" + bi("Response rate", "উত্তরের হার") + "</span></div></div>" +
      (state.apps.length ? '<table class="trk-report-t"><thead><tr><th>' + bi("Company / Role", "প্রতিষ্ঠান / পদ") + "</th><th>" + bi("Applied", "আবেদন") + "</th><th>" + bi("Status", "অবস্থা") + "</th><th>" + bi("Deadline", "শেষ তারিখ") + "</th><th>" + bi("Follow-up", "ফলো-আপ") + "</th></tr></thead><tbody>" + rows + "</tbody></table>"
        : '<p class="trk-none">' + bi("No applications yet. Add one from the Applications tab.", "এখনো কোনো আবেদন নেই। আবেদন ট্যাব থেকে একটি যোগ করুন।") + "</p>") +
      '<p class="trk-report-f">SHUNCHi · ' + bi("Job Application Tracker", "চাকরির আবেদন ট্র্যাকার") + "</p></div>";
    var tp = $("#cvb-tplname"); if (tp) tp.innerHTML = themeName();
  }

  /* ---------------------------------------------------------------- drawer (add / edit one application) */
  function fld(k, en, bn, phEn, phBn, o) {
    o = o || {};
    var v = draft ? (draft[k] == null ? "" : draft[k]) : "";
    var attrs = ' data-dk="' + k + '"';
    var tag;
    if (o.ta) tag = '<textarea rows="' + (o.rows || 3) + '"' + attrs + ' placeholder="' + esc(L(phEn || "", phBn || "")) + '" maxlength="' + (o.max || 600) + '">' + esc(v) + "</textarea>";
    else tag = '<input type="' + (o.type || "text") + '"' + attrs + ' value="' + esc(v) + '" placeholder="' + esc(L(phEn || "", phBn || "")) + '" maxlength="' + (o.max || 160) + '" autocomplete="off">';
    return '<label class="cvb-f' + (o.w2 ? " w2" : "") + '"><span>' + bi(en, bn) + "</span>" + tag + (o.hint ? "<small>" + bi(o.hint[0], o.hint[1]) + "</small>" : "") + "</label>";
  }
  function selFld(k, en, bn, opts) {
    var v = draft ? draft[k] : "";
    var o = opts.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (v === x[0] ? " selected" : "") + ">" + esc(L(x[1], x[2])) + "</option>"; }).join("");
    return '<label class="cvb-f"><span>' + bi(en, bn) + '</span><select data-dk="' + k + '">' + o + "</select></label>";
  }
  function drawerFields() {
    return fld("company", "Company", "প্রতিষ্ঠান", "ABC Trading Ltd.", "এবিসি ট্রেডিং লিমিটেড", { w2: true, max: 120 }) +
      fld("role", "Role", "পদ", "Senior Sales Executive", "সিনিয়র সেলস এক্সিকিউটিভ", { w2: true, max: 120 }) +
      fld("applied", "Date applied", "আবেদনের তারিখ", "", "", { type: "date", hint: ["The day you sent the application.", "যেদিন আবেদন পাঠিয়েছেন।"] }) +
      selFld("status", "Status", "অবস্থা", STATUSES.map(function (x) { return [x.id, x.en, x.bn]; })) +
      fld("deadline", "Deadline (optional)", "শেষ তারিখ (ঐচ্ছিক)", "", "", { type: "date", hint: ["Closing date, or the date they said you would hear back.", "আবেদনের শেষ তারিখ, বা জানানোর কথা যে তারিখে।"] }) +
      fld("followup", "Next follow-up (optional)", "পরের ফলো-আপ (ঐচ্ছিক)", "", "", { type: "date", hint: ["About a week after applying, or a week after the date they gave you.", "আবেদনের প্রায় এক সপ্তাহ পর, বা জানানোর তারিখের এক সপ্তাহ পর।"] }) +
      fld("salary", "Salary (optional)", "বেতন (ঐচ্ছিক)", "৳45,000 – ৳55,000", "৳৪৫,০০০ – ৳৫৫,০০০", { max: 80 }) +
      fld("source", "Source (optional)", "উৎস (ঐচ্ছিক)", "Bdjobs", "বিডিজবস", { max: 80 }) +
      fld("contact", "Contact (optional)", "যোগাযোগ (ঐচ্ছিক)", "Karim Ahmed, Branch Manager", "করিম আহমেদ, ব্রাঞ্চ ম্যানেজার", { w2: true, max: 120 }) +
      fld("notes", "Notes (optional)", "নোট (ঐচ্ছিক)", "Second interview on Thursday. Prepare the sales numbers.", "বৃহস্পতিবার দ্বিতীয় সাক্ষাৎকার। বিক্রির সংখ্যাগুলো তৈরি রাখুন।", { w2: true, ta: true, rows: 3, max: 600 });
  }
  function openDrawer(id) {
    closeDrawer();
    editingId = id || null;
    var existing = id ? appById(id) : null;
    draft = existing ? JSON.parse(JSON.stringify(existing)) : blankApp();
    var title = existing ? (existing.company || existing.role) : L("New application", "নতুন আবেদন");
    var dr = document.createElement("div"); dr.className = "cvb-drawer"; dr.setAttribute("role", "dialog"); dr.setAttribute("aria-modal", "true");
    dr.innerHTML = '<div class="cvb-drawer-handle" aria-hidden="true"></div>'
      + '<div class="cvb-drawer-head"><div class="cvb-drawer-t"><h3>' + esc(title) + "</h3><p>" + bi("Add or edit the details of one application.", "একটি আবেদনের বিস্তারিত যোগ বা সম্পাদনা করুন।") + '</p></div><button type="button" class="cvb-drawer-x" data-act="drawer-close" aria-label="' + esc(L("Close", "বন্ধ করুন")) + '">✕</button></div>'
      + '<div class="cvb-drawer-body"><div class="cvb-grid">' + drawerFields() + "</div>"
      + (existing ? '<button type="button" class="cvb-drawer-del" data-act="del" data-id="' + existing.id + '">' + L("Delete this application", "এই আবেদনটি মুছুন") + "</button>" : "") + "</div>"
      + '<div class="cvb-drawer-err" role="alert"></div>'
      + '<div class="cvb-drawer-foot"><button type="button" class="cvb-btn ghost" data-act="drawer-close">' + L("Cancel", "বাতিল") + '</button><button type="button" class="cvb-btn primary" data-act="drawer-save">' + L("Save", "সেভ করুন") + "</button></div>";
    var scrim = document.createElement("div");
    scrim.className = "cvb-scrim";
    scrim.setAttribute("data-act", "drawer-close");
    root.appendChild(scrim);
    root.appendChild(dr);
    var f = dr.querySelector('[data-dk="company"]'); if (f) f.focus();
  }

  function closeDrawer() {
    editingId = null; draft = null;
    $$(".cvb-drawer", root).forEach(function (el) { el.remove(); });
    $$(".cvb-scrim", root).forEach(function (el) { el.remove(); });
  }

  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && draft) closeDrawer(); });
  function saveDraft() {
    if (!draft) return;
    draft.company = String(draft.company || "").trim();
    draft.role = String(draft.role || "").trim();
    if (!draft.company || !draft.role) { msg(L("Please add the company and the role.", "প্রতিষ্ঠান আর পদের নাম দিন।"), "err"); return; }
    var cleanDraft = cleanApp(draft);
    if (editingId) {
      for (var i = 0; i < state.apps.length; i++) if (state.apps[i].id === editingId) { state.apps[i] = cleanDraft; break; }
    } else {
      state.apps.push(cleanDraft);
    }
    closeDrawer();
    changed(true);
    msg(L("Saved.", "সেভ হয়েছে।"), "ok");
  }
  function deleteApp(id) {
    var a = appById(id);
    if (!a) return;
    if (!confirm(L("Delete the application for " + (a.company || a.role) + "?", (a.company || a.role) + " — এই আবেদনটি মুছে ফেলবেন?"))) return;
    state.apps = state.apps.filter(function (x) { return x.id !== id; });
    closeDrawer();
    changed(true);
    msg(L("Deleted.", "মোছা হয়েছে।"), "ok");
  }

  /* ---------------------------------------------------------------- view + tabs */
  var cvbEl = $("#cvb");
  function setView(v) {
    cvbEl.setAttribute("data-view", v);
    [].forEach.call(document.querySelectorAll("#cvb-tabs [data-view]"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-view") === v ? "true" : "false"); });
    if (v === "preview") { var t = $("#cvb-tabs"); if (t && window.innerWidth <= 1020) window.scrollTo({ top: Math.max(0, cvbEl.getBoundingClientRect().top + window.pageYOffset - 76), behavior: "auto" }); }
  }
  function go(i) {
    step = Math.max(0, Math.min(TABS.length - 1, i));
    if (step === 0) setView("edit");
    renderTabs(); renderBody(); fitMinis();
  }

  function changed(rebuild) { save(); scheduleAutosave(); if (rebuild) renderAll(); else { renderTabs(); renderReport(); applyTheme(); } }

  /* ---------------------------------------------------------------- copy template */
  function copyText(text, done) {
    function fallback() {
      try {
        var ta = document.createElement("textarea");
        ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        var ok = false;
        try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
        ta.remove(); done(!!ok);
      } catch (e) { done(false); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { fallback(); });
    } else fallback();
  }
  function copyTemplate(id) {
    var tpl = tplOf(id);
    var a = editingId ? appById(editingId) : null;
    var text = "Subject: " + tpl.subject + "\n\n" + fillTpl(tpl, a);
    copyText(text, function (ok) {
      copiedTpl = id;
      copyMsg = ok ? L("Copied. Paste it into your email and fill in the brackets.", "কপি হয়েছে। ইমেইলে পেস্ট করে বন্ধনীর জায়গাগুলো পূরণ করুন।")
        : L("Copy did not work. Select the text and copy it by hand.", "কপি হয়নি। লেখাটি সিলেক্ট করে হাতে কপি করুন।");
      renderBody();
    });
  }

  /* ---------------------------------------------------------------- events */
  function msg(t, kind) { var m = $("#cvb-msg"); if (m) { m.textContent = t || ""; m.className = "cvb-msg" + (kind ? " " + kind : ""); } }
  root.addEventListener("input", function (e) {
    var t = e.target;
    if (t.id === "cvb-color-custom") { state.color = t.value; applyTheme(); renderReport(); return; }
    var dk = t.getAttribute && t.getAttribute("data-dk");
    if (dk && draft) { draft[dk] = t.value; return; }
    var k = t.getAttribute && t.getAttribute("data-k");
    if (k === "sort") { state.sort = t.value; save(); scheduleAutosave(); renderBody(); }
  });
  root.addEventListener("change", function (e) {
    var t = e.target;
    if (t.id === "cvb-color-custom") { state.color = t.value; if (window.SHChrome) SHChrome.addRecentColor(t.value); changed(true); }
    else if (t.id === "cvb-file" && t.files && t.files[0]) readFile(t.files[0]);
    else if (t.getAttribute && t.getAttribute("data-dk") && draft) { draft[t.getAttribute("data-dk")] = t.value; }
    else if (t.getAttribute && t.getAttribute("data-k") === "sort") { state.sort = t.value; save(); scheduleAutosave(); renderBody(); }
  });
  root.addEventListener("click", function (e) {
    var g = e.target.closest("[data-go]");
    if (g) { go(+g.getAttribute("data-go")); return; }
    var b = e.target.closest("[data-act]");
    if (!b) return;
    var act = b.getAttribute("data-act"), v = b.getAttribute("data-v");
    var id = b.getAttribute("data-id");
    if (act === "tab") { go(+b.getAttribute("data-step")); return; }
    if (act === "preview") { var pv = root.querySelector(".cvb-pv"); if (pv && pv.scrollIntoView) pv.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    if (act === "view" && (v === "preview" || v === "edit")) { closeDrawer(); setView(v); return; }
    if (act === "view") { state.view = v; changed(true); return; }
    if (act === "ov-status") { state.filter = v; go(0); return; }
    if (act === "add") { openDrawer(null); return; }
    if (act === "open") { openDrawer(id); return; }
    if (act === "del") { deleteApp(id); return; }
    if (act === "drawer-close") { closeDrawer(); return; }
    if (act === "drawer-save") { saveDraft(); return; }
    if (act === "filter") { state.filter = v; changed(true); return; }
    if (act === "theme") { state.theme = v; changed(true); return; }
    if (act === "color") { state.color = v; changed(true); return; }
    if (act === "colorreset") { state.color = null; changed(true); return; }
    if (act === "font") { state.font = v; changed(true); return; }
    if (act === "fs") { state.fs = v; changed(true); return; }
    if (act === "copy-tpl") { copyTemplate(v); return; }
    if (act === "use-app") {
      if (!state.apps.length) { msg(L("Add an application first, then the template fills in its details.", "আগে একটি আবেদন যোগ করুন, তারপর টেমপ্লেটে তার তথ্য বসবে।"), "err"); return; }
      editingId = state.apps[0].id;
      copyMsg = L("Using “" + state.apps[0].company + " — " + state.apps[0].role + "”. Tap a row in Applications to pick a different one.", "“" + state.apps[0].company + " — " + state.apps[0].role + "” ব্যবহার করা হচ্ছে। অন্য আবেদন বেছে নিতে আবেদন ট্যাবে লাইনে ট্যাপ করুন।");
      copiedTpl = v;
      renderBody();
      return;
    }
    if (act === "pdf") printReport();
    else if (act === "savefile") saveFile();
    else if (act === "loadprofile") fromProfile();
    else if (act === "loadfile") { var f = $("#cvb-file"); if (f) f.click(); }
    else if (act === "sample") { state = sampleState(); closeDrawer(); changed(true); msg(L("Example loaded: 4 applications.", "উদাহরণ বসেছে: ৪টি আবেদন।"), "ok"); }
    else if (act === "clear") { if (confirm(L("Delete all applications and start over?", "সব আবেদন মুছে নতুন করে শুরু করবেন?"))) { state = blank(); closeDrawer(); changed(true); } }
  });

  /* ---------------------------------------------------------------- login gate + profile copy + autosave
     Downloading the report (PDF) or saving a file needs a free SHUNCHi login.
     The tracker is then kept in the person's profile
     (users/<uid>/appdata/job-tracker) so it can be opened again from any
     device. */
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
      ? bi("You are logged in. Your tracker is saved to your profile when you download.", "আপনি লগইন করা আছেন। ডাউনলোড করলে ট্র্যাকার আপনার প্রোফাইলে সেভ থাকবে।")
      : bi("Free login needed to download. Your tracker is then saved to your profile.", "ডাউনলোড করতে ফ্রি লগইন লাগবে। এরপর ট্র্যাকার আপনার প্রোফাইলে সেভ থাকবে।");
    updateStatus();
    checkSaved();
  }
  var savedChecked = false;
  function checkSaved() {
    var box = $("#cvb-saved"); if (!box) return;
    var a = A(); if (!a || !a.user || state.apps.length || savedChecked) { box.hidden = true; return; }
    savedChecked = true;
    a.getAppData(PROFILE_KEY).then(function (data) {
      if (!data || !Array.isArray(data.apps) || !data.apps.length) { box.hidden = true; return; }
      box.hidden = false;
      box.innerHTML = '<span>' + bi("Your saved tracker was found in your profile", "আপনার প্রোফাইলে সেভ করা ট্র্যাকার পাওয়া গেছে") + ": <b>" + esc(String(data.apps.length)) + " " + L("applications", "টি আবেদন") + '</b></span><button type="button" class="btn btn-primary btn-sm" data-act="loadprofile">' + L("Open it", "খুলুন") + "</button>";
    }, function () { box.hidden = true; });
  }
  function toProfile() {
    var a = A(); if (!a || !a.user) return Promise.reject(new Error("signed-out"));
    var data = JSON.parse(JSON.stringify(state));
    return a.saveAppData(PROFILE_KEY, data);
  }
  function fromProfile() {
    var a = A(); if (!a || !a.user) return;
    a.getAppData(PROFILE_KEY).then(function (data) {
      if (!data) { msg(L("No saved tracker in your profile yet.", "প্রোফাইলে এখনো কোনো ট্র্যাকার সেভ নেই।"), "err"); return; }
      var keep = { theme: state.theme, color: state.color, font: state.font, fs: state.fs, view: state.view };
      state = clean(data); for (var k in keep) state[k] = keep[k];
      save(); closeDrawer(); go(0); renderReport();
      var b = $("#cvb-saved"); if (b) b.hidden = true;
    }, function () { msg(L("Could not open it. Check your internet and try again.", "খোলা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।"), "err"); });
  }
  var waiting = false;
  function needLogin() {
    msg(L("Please log in or sign up (free) to download. Your tracker will be saved to your profile.", "ডাউনলোড করতে লগইন বা সাইন আপ করুন (ফ্রি)। ট্র্যাকার আপনার প্রোফাইলে সেভ থাকবে।"), "err");
    flushSave();
    var a = A(); if (a && a.open) a.open("login");
    waiting = true;
  }
  function withLogin(kind) {
    if (!state.apps.length) { msg(L("Add an application first.", "আগে একটি আবেদন যোগ করুন।"), "err"); return; }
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
  function printReport() { withLogin("pdf"); }
  function saveFile() { withLogin("file"); }
  function doPrint(saved) {
    var old = document.title; document.title = "Job Application Report - SHUNCHi";
    msg(L("Choose “Save as PDF” in the print window.", "প্রিন্ট উইন্ডোতে “Save as PDF” বেছে নিন।") + (saved ? " " + L("A copy is saved to your profile.", "একটি কপি আপনার প্রোফাইলে সেভ হয়েছে।") : " " + L("(Could not save to your profile this time.)", "(এইবার প্রোফাইলে সেভ করা যায়নি।)")), saved ? "ok" : "err");
    setTimeout(function () { window.print(); setTimeout(function () { document.title = old; }, 800); }, 60);
  }
  function doSaveFile(saved) {
    var blob = new Blob([JSON.stringify(state)], { type: "application/json" }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "job-tracker-shunchi.json";
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    msg(L("Saved. Open this file here later to continue.", "সেভ হয়েছে। পরে এই ফাইল এখানে খুলে কাজ চালিয়ে যেতে পারবেন।") + (saved ? " " + L("A copy is also in your profile.", "একটি কপি আপনার প্রোফাইলেও আছে।") : ""), "ok");
  }
  function watchAuth() {
    setLock();
    var tries = 0, t = setInterval(function () { var a = A(); if (a && a.onChange) { clearInterval(t); a.onChange(function (u) { setLock(); savedChecked = false; autoState = u ? "idle" : "guest"; afterBody();
      if (u && waiting) { waiting = false; msg(L("You are logged in. Tap Download report again.", "লগইন হয়েছে। আবার “রিপোর্ট PDF ডাউনলোড” চাপুন।"), "ok"); }
      if (u) scheduleAutosave();
    }); a.ready && a.ready().then(function () { setLock(); afterBody(); }, function () {}); } else if (++tries > 80) clearInterval(t); }, 150);
  }
  function readFile(file) {
    if (file.size > 1500000) { msg(L("That file is too large.", "ফাইলটি অনেক বড়।"), "err"); return; }
    var fr = new FileReader();
    fr.onload = function () { try { state = clean(JSON.parse(fr.result)); closeDrawer(); changed(true); msg(L("File opened.", "ফাইল খোলা হয়েছে।"), "ok"); } catch (e) { msg(L("That is not a SHUNCHi job tracker file.", "এটি SHUNCHi জব ট্র্যাকার ফাইল নয়।"), "err"); } };
    fr.readAsText(file);
  }

  /* Miniature fit (concept): the sheet inside a template miniature is
     794px wide (480px for the interview card). Scale it to the miniature
     box's real width so it never clips. Falls back to the CSS --ms scale
     when the box has no layout yet (hidden tab / jsdom). */
  function fitMinis() {
    $$(".cvb-mini", root).forEach(function (box) {
      var inner = box.querySelector(".cvb-mini-in");
      if (!inner) return;
      var w = box.clientWidth;
      if (!w) return;
      var iw = inner.clientWidth || 794;
      if (!iw) return;
      inner.style.transform = "translateX(-50%) scale(" + (w / iw).toFixed(4) + ")";
    });
  }
  window.addEventListener("resize", fitMinis);
  /* Floating round Download + Preview buttons (right side, all tabs).
     Concept design: two 56px circles, stacked vertically. Download keeps
     the existing login gate (data-act="pdf"); Preview scrolls to the live
     preview. These replace the old persistent header Download button and
     the mobile bottom bar. */
  function renderFloat() {
    if (root.querySelector(".cvb-float")) return;
    var wrap = document.createElement("div");
    wrap.className = "cvb-float";
    wrap.innerHTML = '<button type="button" class="cvb-float-b primary" data-act="pdf" aria-label="' + esc(L("Download report (PDF)", "রিপোর্ট PDF ডাউনলোড")) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M6.5 10 12 15.5 17.5 10"/><path d="M4 20.5h16"/></svg></button>'
      + '<button type="button" class="cvb-float-b" data-act="preview" aria-label="' + esc(L("Preview", "প্রিভিউ")) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg></button>';
    root.appendChild(wrap);
  }
  /* Preview meta row: PREVIEW label + template pill. Removes the template's
     Download button (the floating button replaces it). */
  function renderPvBar() {
    var bar = root.querySelector(".cvb-pv-bar");
    if (!bar) return;
    var btn = bar.querySelector('[data-act="pdf"]');
    if (btn) btn.remove();
    if (!bar.querySelector(".cvb-pv-label")) {
      var lab = document.createElement("span");
      lab.className = "cvb-pv-label";
      lab.textContent = "PREVIEW";
      bar.insertBefore(lab, bar.firstChild);
    }
    if (!bar.querySelector("#cvb-tplname")) {
      var pill = document.createElement("span");
      pill.id = "cvb-tplname";
      pill.className = "cvb-pv-pill";
      bar.appendChild(pill);
    }
    if (typeof pvNote !== "undefined" && pvNote) pvNote.className = "cvb-pv-pill";
  }
  /* Concept fonts (Manrope + Noto Sans Bengali), graceful fallback to the
     site fonts (DM Sans / Anek Bangla) if the CDN is unreachable. */
  function injectFonts() {
    if (document.querySelector("link[data-cvb-fonts]")) return;
    var l1 = document.createElement("link");
    l1.setAttribute("data-cvb-fonts", "");
    l1.rel = "preconnect"; l1.href = "https://fonts.googleapis.com";
    var l2 = document.createElement("link");
    l2.rel = "preconnect"; l2.href = "https://fonts.gstatic.com"; l2.crossOrigin = "";
    var l3 = document.createElement("link");
    l3.setAttribute("data-cvb-fonts", "");
    l3.rel = "stylesheet";
    l3.href = "https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Noto+Sans+Bengali:wght@400;500;600;700&display=swap";
    document.head.appendChild(l1); document.head.appendChild(l2); document.head.appendChild(l3);
  }

  /* ---- deep link ---- */
  /* ?section=interview opens Applications filtered to that status; ?section=apps opens Applications. */
  /* ?section=interview opens Applications filtered to that status;
     ?section=apps opens Applications. */
  function deepLink() {
    try {
      var q = new URLSearchParams(window.location.search);
      var sec = q.get("section");
      if (!sec) return;
      if (sec === "apps") { go(0); return; }
      if (!STATUSES.some(function (x) { return x.id === sec; })) return;
      state.filter = sec;
      go(0);
    } catch (e) {}
  }


  /* ---------------------------------------------------------------- start */
  load();
  injectFonts(); renderPvBar(); renderFloat(); renderTabs(); renderBody(); renderReport(); applyTheme(); fitMinis(); watchAuth(); deepLink();
  new MutationObserver(function () { renderBody(true); renderReport(); applyTheme(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  window.__tracker = { state: function () { return state; }, go: go, render: renderAll, stats: stats,
    clean: clean, sampleState: sampleState, setToday: function (iso) { testToday = iso; renderAll(); } };
})();
