/* SHUNCHi CV Builder v2. FlowCV-style editor: Overview / Content / Customize / Writing help.
   Everything runs in the browser; nothing is uploaded except the profile copy saved
   on download (see the login gate below). Loaded only by apps/build-cv.html.
   Data model v2: 11 sections (personal, summary, exp, edu, skills, langs, certs,
   projects, interests, orgs, refs). v1 data is migrated on load, nothing is lost. */
(function () {
  "use strict";
  var KEY = "shunchi-cv-v2", KEY1 = "shunchi-cv-v1";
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
    { id: "minimal", en: "Minimal", bn: "মিনিমাল" }, { id: "exec", en: "Executive", bn: "এক্সিকিউটিভ" },
    { id: "compact", en: "Compact", bn: "কমপ্যাক্ট" }, { id: "creative", en: "Creative", bn: "ক্রিয়েটিভ" },
    { id: "elegant", en: "Elegant", bn: "এলিগ্যান্ট" }, { id: "bold", en: "Bold", bn: "বোল্ড" },
    { id: "timeline", en: "Timeline", bn: "টাইমলাইন" }, { id: "right", en: "Side right", bn: "ডান সাইডবার" },
    { id: "banner", en: "Banner", bn: "ব্যানার" }, { id: "tech", en: "Tech", bn: "টেক" }
  ];
  var FONTS = {
    sans: { en: "Clean sans", bn: "সাদামাটা সান্স", css: '"DM Sans","Anek Bangla","Nirmala UI","Segoe UI",Arial,sans-serif' },
    serif: { en: "Classic serif", bn: "ক্লাসিক সেরিফ", css: 'Georgia,"Anek Bangla","Nirmala UI","Times New Roman",serif' },
    bangla: { en: "Bangla friendly", bn: "বাংলা-বান্ধব", css: '"Anek Bangla","Nirmala UI","Noto Sans Bengali","Segoe UI",Arial,sans-serif' }
  };
  var CVTXT = {
    en: { summary: "Professional Summary", exp: "Work Experience", edu: "Education", skills: "Skills", langs: "Languages",
      certs: "Certificates", projects: "Projects", interests: "Interests", orgs: "Organisations", refs: "References",
      present: "Present", contact: "Contact",
      lv: { native: "Native", fluent: "Fluent", good: "Good", basic: "Basic" },
      sklv: { none: "", basic: "Beginner", intermediate: "Intermediate", advanced: "Advanced", expert: "Expert" } },
    bn: { summary: "পেশাগত সারসংক্ষেপ", exp: "কাজের অভিজ্ঞতা", edu: "শিক্ষাগত যোগ্যতা", skills: "দক্ষতা", langs: "ভাষা",
      certs: "সনদ", projects: "প্রজেক্ট", interests: "আগ্রহ", orgs: "সংগঠন", refs: "রেফারেন্স",
      present: "বর্তমান", contact: "যোগাযোগ",
      lv: { native: "মাতৃভাষা", fluent: "সাবলীল", good: "ভালো", basic: "প্রাথমিক" },
      sklv: { none: "", basic: "প্রাথমিক", intermediate: "মধ্যম", advanced: "উন্নত", expert: "বিশেষজ্ঞ" } }
  };
  var SKILL_IDEAS = ["Microsoft Office", "Communication", "Teamwork", "Problem solving", "Time management", "Customer service", "Data entry", "Sales", "Social media", "Graphic design", "Bangla typing", "Accounting"];
  var STRONG_VERBS = ["Led", "Grew", "Built", "Launched", "Improved", "Increased", "Reduced", "Delivered", "Managed", "Trained", "Created", "Achieved", "Organised", "Negotiated", "Resolved", "Introduced", "Coordinated", "Doubled", "Cut", "Won"];
  /* Weak openers the helpers replace (line start only), and weak words the checker flags. */
  var WEAK_OPENERS = [
    ["was responsible for", "Led"], ["responsible for", "Led"], ["helped with", "Supported"],
    ["helped", "Supported"], ["worked on", "Delivered"], ["was in charge of", "Managed"],
    ["in charge of", "Managed"], ["did", "Completed"]
  ];
  var WEAK_WORDS = ["good", "hardworking", "responsible for", "helped", "various", "etc", "very", "really", "worked on", "did", "nice", "great", "a lot", "many", "things", "stuff", "just"];
  var STOPWORDS = ["with", "that", "this", "from", "have", "will", "your", "work", "team", "able", "must", "should", "years", "year", "role", "skills", "skill", "experience", "candidate", "company", "apply", "about", "their", "they", "them", "then", "than", "also", "into", "more", "most", "such", "when", "where", "which", "while", "been", "being", "over", "under", "between", "through", "after", "before", "within", "without", "across", "using", "used", "well", "good", "including", "required", "requirements", "responsibilities", "looking", "join", "based", "full", "time", "part", "strong", "excellent", "effective", "working", "knowledge"];

  /* Section registry — single source of truth. Order is CV order. */
  var SECTIONS = [
    { id: "personal", en: "Your details", bn: "আপনার তথ্য", icon: "◉", key: null, kind: "personal" },
    { id: "summary", en: "Professional Summary", bn: "পেশাগত সারসংক্ষেপ", icon: "≡", key: null, kind: "summary" },
    { id: "exp", en: "Work Experience", bn: "কাজের অভিজ্ঞতা", icon: "▣", key: "exp", kind: "exp" },
    { id: "edu", en: "Education", bn: "শিক্ষা", icon: "▤", key: "edu", kind: "edu" },
    { id: "skills", en: "Skills", bn: "দক্ষতা", icon: "✦", key: "skillGroups", kind: "skillGroups" },
    { id: "langs", en: "Languages", bn: "ভাষা", icon: "◐", key: "langs", kind: "langs" },
    { id: "certs", en: "Certificates", bn: "সনদ", icon: "✎", key: "certs", kind: "certs" },
    { id: "projects", en: "Projects", bn: "প্রজেক্ট", icon: "▧", key: "projects", kind: "projects" },
    { id: "interests", en: "Interests", bn: "আগ্রহ", icon: "♡", key: "interests", kind: "interests" },
    { id: "orgs", en: "Organisations", bn: "সংগঠন", icon: "▨", key: "orgs", kind: "orgs" },
    { id: "refs", en: "References", bn: "রেফারেন্স", icon: "☰", key: "refs", kind: "refs" }
  ];
  function secDef(id) { for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i].id === id) return SECTIONS[i]; return SECTIONS[0]; }
  function rowTitle(secId, e) {
    e = e || {};
    if (secId === "personal") return state.p.name || L("Your details", "আপনার তথ্য");
    if (secId === "summary") { var t = (state.summary || "").trim(); return t ? t.slice(0, 60) + (t.length > 60 ? "…" : "") : L("Professional Summary", "পেশাগত সারসংক্ষেপ"); }
    if (secId === "exp") return (e.role || L("Job", "চাকরি")) + (e.company ? ", " + e.company : "");
    if (secId === "edu") return (e.degree || L("Degree", "ডিগ্রি")) + (e.school ? ", " + e.school : "");
    if (secId === "skills") return e.name || L("Skill group", "দক্ষতার গ্রুপ");
    if (secId === "langs") return e.name || L("Language", "ভাষা");
    if (secId === "certs" || secId === "projects") return e.title || L("Item", "আইটেম");
    if (secId === "interests") return e.name || L("Interest", "আগ্রহ");
    if (secId === "orgs") return (e.name || L("Organisation", "সংগঠন")) + (e.position ? ", " + e.position : "");
    if (secId === "refs") return e.name || L("Reference", "রেফারেন্স");
    return "";
  }

  /* ---------------------------------------------------------------- state */
  function blank() {
    return { v: 2, tpl: "classic", color: COLORS[0], font: "sans", fs: "m", cvlang: "en",
      p: { name: "", title: "", email: "", phone: "", city: "", link: "", photo: "" },
      summary: "", exp: [], edu: [], skillGroups: [], langs: [], certs: [], projects: [],
      interests: [], orgs: [], refs: [],
      secShow: { personal: true, summary: true, exp: true, edu: true, skills: true, langs: true,
        certs: true, projects: true, interests: true, orgs: true, refs: true } };
  }
  var SAMPLE = {
    v: 2, tpl: "classic", color: COLORS[0], font: "sans", fs: "m", cvlang: "en",
    p: { name: "Rahim Uddin", title: "Sales Executive", email: "rahim@example.com", phone: "01700-000000", city: "Dhaka, Bangladesh", link: "linkedin.com/in/rahim", photo: "" },
    summary: "Results-driven sales executive with 4 years of experience in retail and distribution. Consistently exceeds monthly targets and builds long-term customer relationships.",
    exp: [
      { role: "Sales Executive", company: "ABC Trading Ltd.", place: "Dhaka", from: "Jan 2022", to: "", current: true, link: "", desc: "Grew regional sales by 28% in 12 months\nManaged a portfolio of 60+ retail accounts\nTrained 5 new team members", show: true },
      { role: "Sales Assistant", company: "Fresh Mart", place: "Dhaka", from: "Jun 2020", to: "Dec 2021", current: false, link: "", desc: "Handled daily customer queries and billing\nCut stock mismatches by 15%", show: true }
    ],
    edu: [{ degree: "BBA in Marketing", school: "National University", place: "Dhaka", from: "2016", to: "2020", note: "CGPA 3.45 / 4.00", link: "", show: true }],
    skillGroups: [
      { name: "Skills", items: "Microsoft Office, Negotiation, Customer service, Data entry, Bangla typing", level: "", show: true },
      { name: "Sales Tools", items: "POS software, Excel, WhatsApp Business", level: "advanced", show: true }
    ],
    langs: [{ name: "Bangla", info: "", level: "native", show: true }, { name: "English", info: "Professional Working Proficiency", level: "good", show: true }],
    certs: [{ title: "Digital Marketing Certificate", issuer: "Bdjobs Training", year: "2021", desc: "", link: "", show: true }],
    projects: [{ title: "Monthly Sales Tracker", sub: "Excel-based tracker for 60+ accounts", from: "Jan 2023", to: "Mar 2023", desc: "Built a tracker that cut weekly reporting time by half\nShared a weekly summary with the manager", link: "", show: true }],
    interests: [{ name: "Cricket", desc: "Weekend club player", link: "", show: true }, { name: "Reading", desc: "Business and self-improvement books", link: "", show: true }],
    orgs: [{ name: "Dhaka Sales Association", position: "Member", from: "2022", to: "", place: "Dhaka", desc: "Attend monthly meetups and share field experience", link: "", show: true }],
    refs: [{ name: "Karim Ahmed", job: "Branch Manager", org: "ABC Trading Ltd.", email: "karim@example.com", phone: "01800-000000", link: "", show: true }],
    secShow: { personal: true, summary: true, exp: true, edu: true, skills: true, langs: true, certs: true, projects: true, interests: true, orgs: true, refs: true }
  };
  var state = blank();
  var step = 1; /* editor tab index: 0 Overview, 1 Content, 2 Customize, 3 Writing help */
  var collapsed = {}; /* section id -> true when collapsed in the Content tab */
  var focusSec = null; /* section id to open expanded when entering the Content tab */
  var drawerSec = null, drawerIdx = -1, pendingFocusK = null;

  function s(v, n) { return typeof v === "string" ? v.slice(0, n || 400) : (typeof v === "number" ? String(v) : ""); }
  function list(a, fn) { return Array.isArray(a) ? a.slice(0, 20).map(fn) : []; }
  function showOf(x) { return !x || x.show !== false; }
  function enumOf(v, list2, def) { return list2.indexOf(v) >= 0 ? v : def; }
  function clean(o) {                       /* rebuilds a full, safe v2 state from anything loaded */
    var b = blank(); o = (o && typeof o === "object") ? o : {};
    var p = o.p || {};
    b.tpl = TEMPLATES.some(function (t) { return t.id === o.tpl; }) ? o.tpl : "classic";
    b.color = /^#[0-9a-f]{6}$/i.test(o.color || "") ? o.color : COLORS[0];
    b.font = FONTS[o.font] ? o.font : "sans";
    b.fs = ["s", "m", "l"].indexOf(o.fs) >= 0 ? o.fs : "m";
    b.cvlang = o.cvlang === "bn" ? "bn" : "en";
    b.p = { name: s(p.name, 80), title: s(p.title, 100), email: s(p.email, 120), phone: s(p.phone, 40), city: s(p.city, 100), link: s(p.link, 160),
      photo: /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(p.photo || "") && p.photo.length < 400000 ? p.photo : "" };
    b.summary = s(o.summary, 1200);
    if (o.secShow && typeof o.secShow === "object") { SECTIONS.forEach(function (sd) { b.secShow[sd.id] = o.secShow[sd.id] !== false; }); }
    if (o.v === 2) {
      b.exp = list(o.exp, function (x) { x = x || {}; return { role: s(x.role, 100), company: s(x.company, 100), place: s(x.place, 80), from: s(x.from, 30), to: s(x.to, 30), current: !!x.current, link: s(x.link, 160), desc: s(x.desc, 1500), show: showOf(x) }; });
      b.edu = list(o.edu, function (x) { x = x || {}; return { degree: s(x.degree, 120), school: s(x.school, 120), place: s(x.place, 80), from: s(x.from, 30), to: s(x.to, 30), note: s(x.note, 200), link: s(x.link, 160), show: showOf(x) }; });
      b.skillGroups = list(o.skillGroups, function (x) { x = x || {}; return { name: s(x.name, 60), items: s(x.items, 800), level: enumOf(x.level, ["", "basic", "intermediate", "advanced", "expert"], ""), show: showOf(x) }; });
      b.langs = list(o.langs, function (x) { x = x || {}; return { name: s(x.name, 40), info: s(x.info, 120), level: enumOf(x.level, ["native", "fluent", "good", "basic"], "good"), show: showOf(x) }; });
      b.certs = list(o.certs, function (x) { x = x || {}; return { title: s(x.title, 120), issuer: s(x.issuer, 120), year: s(x.year, 30), desc: s(x.desc, 1000), link: s(x.link, 160), show: showOf(x) }; });
      b.projects = list(o.projects, function (x) { x = x || {}; return { title: s(x.title, 120), sub: s(x.sub, 120), from: s(x.from, 30), to: s(x.to, 30), desc: s(x.desc, 1500), link: s(x.link, 160), show: showOf(x) }; });
      b.interests = list(o.interests, function (x) { x = x || {}; return { name: s(x.name, 80), desc: s(x.desc, 500), link: s(x.link, 160), show: showOf(x) }; });
      b.orgs = list(o.orgs, function (x) { x = x || {}; return { name: s(x.name, 120), position: s(x.position, 100), from: s(x.from, 30), to: s(x.to, 30), place: s(x.place, 80), desc: s(x.desc, 1000), link: s(x.link, 160), show: showOf(x) }; });
      b.refs = list(o.refs, function (x) { x = x || {}; return { name: s(x.name, 80), job: s(x.job, 100), org: s(x.org, 120), email: s(x.email, 120), phone: s(x.phone, 40), link: s(x.link, 160), show: showOf(x) }; });
    } else {
      /* v1 migration — lossless. */
      b.exp = list(o.exp, function (x) { x = x || {}; return { role: s(x.role, 100), company: s(x.company, 100), place: s(x.place, 80), from: s(x.from, 30), to: s(x.to, 30), current: !!x.current, link: "", desc: s(x.desc, 1500), show: true }; });
      b.edu = list(o.edu, function (x) { x = x || {}; return { degree: s(x.degree, 120), school: s(x.school, 120), place: s(x.place, 80), from: s(x.from, 30), to: s(x.to, 30), note: s(x.note, 200), link: "", show: true }; });
      b.skillGroups = s(o.skills, 800).trim() ? [{ name: "Skills", items: s(o.skills, 800), level: "", show: true }] : [];
      b.langs = list(o.langs, function (x) { x = x || {}; return { name: s(x.name, 40), info: "", level: enumOf(x.level, ["native", "fluent", "good", "basic"], "good"), show: true }; });
      list(o.extra, function (x) {                       /* extra[] splits into certs / projects */
        x = x || {};
        var from = s(x.from, 30).trim(), sub = s(x.sub, 120), desc = s(x.desc, 1000);
        /* certificate = a year + an issuer-like sub, and either a credential-like
           title or no details (a bare year + issuer is a certificate, not a project) */
        var certish = /certificat|course|training|diploma|licen[cs]e|award|সনদ/i.test(x.title || "");
        if (/^\d{4}$/.test(from) && sub && (certish || !desc.trim())) b.certs.push({ title: s(x.title, 120), issuer: sub, year: from, desc: desc, link: "", show: true });
        else b.projects.push({ title: s(x.title, 120), sub: sub, from: from, to: "", desc: desc, link: "", show: true });
      });
    }
    return b;
  }
  function load() {
    try {
      var r = localStorage.getItem(KEY);
      if (r) { state = clean(JSON.parse(r)); return; }
      var r1 = localStorage.getItem(KEY1);           /* one-time v1 migration */
      if (r1) { state = clean(JSON.parse(r1)); try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
    } catch (e) { state = blank(); }
  }
  var saveTimer = 0;
  function save() { clearTimeout(saveTimer); saveTimer = setTimeout(function () { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }, 250); }
  /* Write to storage at once (used before any login window and when the page is left), so nothing typed is ever lost. */
  function flushSave() { clearTimeout(saveTimer); try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  window.addEventListener("pagehide", flushSave);
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") flushSave(); });
  function isEmpty() {
    var p = state.p;
    return !(p.name || p.title || p.email || p.phone || p.city || p.link || state.summary ||
      state.exp.length || state.edu.length || state.skillGroups.length || state.langs.length ||
      state.certs.length || state.projects.length || state.interests.length || state.orgs.length || state.refs.length);
  }
  function totalEntries() {
    return state.exp.length + state.edu.length + state.skillGroups.length + state.langs.length +
      state.certs.length + state.projects.length + state.interests.length + state.orgs.length + state.refs.length;
  }
  function getp(path) { if (!path) return undefined; var o = state; path.split(".").forEach(function (k) { o = o == null ? o : o[k]; }); return o; }
  function setp(path, val) {
    if (!path) return;
    var ks = path.split("."), o = state;
    for (var i = 0; i < ks.length - 1; i++) o = o[ks[i]];
    o[ks[ks.length - 1]] = val;
  }
  function secCount(id) {
    var d = secDef(id);
    if (id === "personal") { var p = state.p; return (p.name || p.title || p.email || p.phone || p.city || p.link) ? 1 : 0; }
    if (id === "summary") return state.summary.trim() ? 1 : 0;
    return state[d.key].length;
  }
  function secDone(id) {
    var p = state.p;
    if (id === "personal") return !!(p.name && (p.email || p.phone));
    if (id === "summary") return !!state.summary.trim();
    if (id === "skills") return state.skillGroups.some(function (g) { return (g.items || "").trim(); });
    return secCount(id) > 0;
  }
  function doneCount() { return SECTIONS.filter(function (sd) { return secDone(sd.id); }).length; }

  /* ---------------------------------------------------------------- editor tabs */
  var TABS = [
    { id: "overview", en: "Overview", bn: "সার্বিক" },
    { id: "content", en: "Content", bn: "বিষয়বস্তু" },
    { id: "customize", en: "Customize", bn: "সাজান" },
    { id: "ai", en: "Writing help", bn: "লেখার সাহায্য" }
  ];
  var stepsEl = $("#cvb-steps"), bodyEl = $("#cvb-body"), barEl = $("#cvb-bar");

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
    counter(); afterBody();
  }
  function counter() { var c = $("#cvb-sc"); if (c) { var w = state.summary.trim() ? state.summary.trim().split(/\s+/).length : 0; c.textContent = w + " " + L("words", "শব্দ"); } }

  /* ---------------------------------------------------------------- overview tab */
  function overviewPane() {
    var done = doneCount(), words = state.summary.trim() ? state.summary.trim().split(/\s+/).length : 0;
    var rows = SECTIONS.map(function (sd) {
      var n = secCount(sd.id), ok = secDone(sd.id);
      return '<button type="button" class="cvb-ov-row' + (ok ? " done" : "") + '" data-act="ov-sec" data-sec="' + sd.id + '"><span class="cvb-ov-ic">' + (ok ? "✓" : sd.icon) + '</span><span class="cvb-ov-name">' + bi(sd.en, sd.bn) + '</span><span class="cvb-ov-count">' +
        (n ? n + " " + L(n === 1 ? "entry" : "entries", "টি") : L("Empty", "খালি")) + '</span><span class="cvb-ov-state">' + (ok ? L("Done", "শেষ") : L("To do", "বাকি")) + '</span><span class="cvb-ov-chev">›</span></button>';
    }).join("");
    return '<img class="cvb-brand" src="../assets/shunchi-logo.png" alt="SHUNCHi" onerror="this.style.display=\'none\'">' +
      '<h2>' + bi("Overview", "সার্বিক") + '</h2><p class="cvb-tip">' + bi("See what is done and what is still missing, then jump straight to it.", "কী শেষ হয়েছে আর কী বাকি আছে দেখুন, তারপর সরাসরি সেখানে যান।") + "</p>" +
      '<div id="cvb-saved" class="cvb-saved" hidden></div>' +
      '<div class="cvb-ov-prog"><i style="width:' + Math.round(100 * done / SECTIONS.length) + '%"></i></div>' +
      '<div class="cvb-ov-stats"><div class="cvb-ov-stat"><b>' + done + " / " + SECTIONS.length + "</b><span>" + bi("Sections done", "সেকশন শেষ") + "</span></div>" +
      '<div class="cvb-ov-stat"><b>' + words + "</b><span>" + bi("Summary words", "সারসংক্ষেপে শব্দ") + "</span></div>" +
      '<div class="cvb-ov-stat"><b>' + totalEntries() + "</b><span>" + bi("Total entries", "মোট এন্ট্রি") + "</span></div></div>" +
      '<div class="cvb-status" role="status"></div>' +
      '<div class="cvb-ov-list">' + rows + "</div>" +
      '<div class="cvb-actions"><button type="button" class="btn btn-primary" data-act="pdf">' + bi("Download PDF", "PDF ডাউনলোড") + '</button>' +
      '<button type="button" class="btn btn-ghost" data-act="savefile">' + bi("Save to a file", "ফাইলে সেভ রাখুন") + "</button></div>" +
      '<div class="cvb-tools"><button type="button" data-act="loadfile">' + L("Open a saved file", "সেভ করা ফাইল খুলুন") + '</button><button type="button" data-act="sample">' + L("Fill with an example", "উদাহরণ দিয়ে ভরুন") + '</button><input type="file" id="cvb-file" accept="application/json,.json" hidden></div>' +
      '<button type="button" class="cvb-quiet" data-act="clear">' + L("Start over", "নতুন করে শুরু") + "</button>" +
      '<p class="cvb-msg" id="cvb-msg" role="status" aria-live="polite"></p>' +
      '<p class="cvb-priv">' + bi("Your CV is built on this device. When you download it, a copy is saved to your SHUNCHi profile, so you can open it again any time from My account.", "সিভি আপনার ডিভাইসেই তৈরি হয়। ডাউনলোড করলে একটি কপি আপনার SHUNCHi প্রোফাইলে সেভ থাকে, যাতে আমার অ্যাকাউন্ট থেকে যেকোনো সময় আবার খুলতে পারেন।") + "</p>";
  }

  /* ---------------------------------------------------------------- content tab */
  function profileCard() {
    var p = state.p, nm = (p.name || "").trim(), ttl = (p.title || "").trim();
    var contact = [p.email, p.phone, p.city].filter(Boolean).join(" · ");
    var initials = nm ? nm.split(/\s+/).map(function (w) { return w.charAt(0); }).join("").slice(0, 2).toUpperCase() : "";
    return '<div class="cvb-profile"><div class="cvb-profile-img">' + (p.photo ? '<img alt="" src="' + esc(p.photo) + '">' : esc(initials || "👤")) + '</div>' +
      '<div class="cvb-profile-t"><b>' + esc(nm || L("Your name", "আপনার নাম")) + "</b><span>" + esc(ttl || L("Add your professional title", "আপনার প্রফেশনাল টাইটেল যোগ করুন")) + "</span>" +
      (contact ? "<span>" + esc(contact) + "</span>" : "") + '</div>' +
      '<button type="button" class="cvb-profile-edit" data-act="open" data-sec="personal">' + L("Edit", "সম্পাদনা") + "</button></div>";
  }
  function contentPane() {
    var out = '<h2>' + bi("Content", "বিষয়বস্তু") + '</h2><p class="cvb-tip">' + bi("Tap a section to open it, then tap an entry to edit it. Drag entries to reorder them.", "সেকশন খুলতে ট্যাপ করুন, তারপর এন্ট্রিতে ট্যাপ করে সম্পাদনা করুন। সাজাতে এন্ট্রি টেনে সরান।") + "</p>" + profileCard();
    SECTIONS.forEach(function (sd) {
      var open = focusSec === sd.id || !collapsed[sd.id];
      var n = secCount(sd.id), hidden = state.secShow[sd.id] === false;
      out += '<div class="cvb-sec' + (hidden ? " off" : "") + (secDone(sd.id) ? " done" : "") + '" data-sec="' + sd.id + '">' +
        '<div class="cvb-sec-h"><button type="button" class="cvb-ic" data-act="collapse" data-sec="' + sd.id + '" aria-label="' + L("Open or close", "খুলুন বা বন্ধ করুন") + '">' + (open ? "▾" : "▸") + "</button>" +
        '<button type="button" class="cvb-sec-t" data-act="collapse" data-sec="' + sd.id + '"><span class="cvb-sec-ic">' + sd.icon + '</span><span class="cvb-sec-name">' + bi(sd.en, sd.bn) + "</span>" +
        (n ? '<span class="cvb-sec-count">' + n + "</span>" : "") + "</button>" +
        '<button type="button" class="cvb-sec-eye' + (hidden ? " off" : "") + '" data-act="secEye" data-sec="' + sd.id + '" aria-label="' + L("Show or hide this section", "এই সেকশন দেখান বা লুকান") + '" aria-pressed="' + (!hidden) + '">' + (hidden ? "⊘" : "◉") + "</button></div>";
      if (open) {
        out += '<div class="cvb-sec-body">' + secBody(sd) + "</div>";
      }
      out += "</div>";
    });
    return out;
  }
  function secBody(sd) {
    var id = sd.id;
    if (id === "personal" || id === "summary") {
      return '<button type="button" class="cvb-row" data-act="open" data-sec="' + id + '"><span class="cvb-row-t">' + esc(rowTitle(id)) + '</span><span class="cvb-row-e">' + L("Edit", "সম্পাদনা") + " →</span></button>";
    }
    var arr = state[sd.key], out = "";
    arr.forEach(function (e, i) {
      out += '<div class="cvb-row' + (e.show === false ? " off" : "") + '" draggable="true" data-key="' + sd.key + '" data-i="' + i + '" data-sec="' + id + '">' +
        '<span class="cvb-grip" title="' + L("Drag to reorder", "টেনে সাজান") + '">⋮⋮</span>' +
        '<span class="cvb-row-t">' + esc(rowTitle(id, e)) + "</span>" +
        '<button type="button" class="cvb-eye' + (e.show === false ? " off" : "") + '" data-act="eye" data-key="' + sd.key + '" data-i="' + i + '" aria-label="' + L("Show or hide", "দেখান বা লুকান") + '">' + (e.show === false ? "⊘" : "◉") + "</button></div>";
    });
    var addLabel = { exp: ["Add a job", "চাকরি যোগ করুন"], edu: ["Add education", "শিক্ষা যোগ করুন"], skills: ["Add a skill group", "দক্ষতার গ্রুপ যোগ করুন"], langs: ["Add a language", "ভাষা যোগ করুন"], certs: ["Add a certificate", "সনদ যোগ করুন"], projects: ["Add a project", "প্রজেক্ট যোগ করুন"], interests: ["Add an interest", "আগ্রহ যোগ করুন"], orgs: ["Add an organisation", "সংগঠন যোগ করুন"], refs: ["Add a reference", "রেফারেন্স যোগ করুন"] }[id];
    return out + '<button type="button" class="cvb-add" data-act="add" data-key="' + sd.key + '" data-sec="' + id + '">+ ' + L(addLabel[0], addLabel[1]) + "</button>";
  }

  /* ---------------------------------------------------------------- customize tab */
  /* Real A4-ratio template miniature: the tool's own sheet renderer at
     small scale, sample content in the user's current colour/font.
     Falls back to the abstract thumb() if the render fails. */
  function miniFor(t) {
    try {
      var x = SAMPLE_VIEW(); x.tpl = t.id;
      var h = buildCV(clean(x), false).replace(/ id="[^"]*"/g, "");
      return '<span class="cvb-mini"><span class="cvb-mini-in">' + h + "</span></span>";
    } catch (e) { return thumb(t.id); }
  }
  function tplName() {
    for (var i = 0; i < TEMPLATES.length; i++) if (TEMPLATES[i].id === state.tpl) return bi(TEMPLATES[i].en, TEMPLATES[i].bn);
    return state.tpl;
  }
  function colorLabel() {
    var c = (state.color || "").toUpperCase();
    var n = window.SHChrome ? SHChrome.colorName(c, false) : c;
    var nb = window.SHChrome ? SHChrome.colorName(c, true) : c;
    var name = bi(n, nb);
    return name === c ? c : name + " · " + c;
  }
  function sizeName() {
    return { s: bi("Compact", "কমপ্যাক্ট"), m: bi("Standard", "স্ট্যান্ডার্ড"), l: bi("Large", "বড়") }[state.fs] || state.fs;
  }
  function customizePane() {
    var tp = TEMPLATES.map(function (t) {
      return '<button type="button" data-act="tpl" data-v="' + t.id + '" aria-pressed="' + (state.tpl === t.id) + '">' + miniFor(t) + '<span class="cvb-tpl-name">' + bi(t.en, t.bn) + "</span></button>";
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
    var lg = [["en", "English"], ["bn", "বাংলা"]].map(function (x) { return '<button type="button" data-act="cvlang" data-v="' + x[0] + '" aria-pressed="' + (state.cvlang === x[0]) + '">' + x[1] + "</button>"; }).join("");
    return '<h2>' + bi("Customize", "সাজান") + '</h2><p class="cvb-tip">' + bi("Pick a template and colour, then save your CV as a PDF.", "টেমপ্লেট ও রং বেছে নিন, তারপর সিভি PDF হিসেবে সেভ করুন।") + "</p>" +
      '<div class="cvb-grid">' +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Template", "টেমপ্লেট") + '</b><span class="cvb-sec-val">' + tplName() + '</span></div><div class="cvb-tpl">' + tp + "</div></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Colour", "রং") + '</b><span class="cvb-sec-val">' + colorLabel() + '</span></div><div class="cvb-sw">' + swHtml + "</div>" + extra + "</div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Font", "ফন্ট") + '</b><span class="cvb-sec-val">' + bi(FONTS[state.font].en, FONTS[state.font].bn) + '</span></div><div class="cvb-font">' + fs + "</div></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Text size", "লেখার আকার") + '</b><span class="cvb-sec-val">' + sizeName() + '</span></div><div class="cvb-size">' + sz + "</div></div>" +
      '<div class="w2"><span class="cvb-lab">' + bi("Section headings in", "সেকশনের শিরোনাম") + '</span><div class="cvb-seg">' + lg + "</div></div>" +
      '<div class="w2"><div class="cvb-actions"><button type="button" class="btn btn-primary" data-act="pdf">' + bi("Download PDF", "PDF ডাউনলোড") + "</button>" +
      '<button type="button" class="btn btn-ghost" data-act="savefile">' + bi("Save to a file", "ফাইলে সেভ রাখুন") + "</button></div>" +
      '<div class="cvb-status" role="status"></div>' +
      '<p class="cvb-lognote" id="cvb-lognote"></p>' +
      '<p class="cvb-msg" id="cvb-msg" role="status" aria-live="polite"></p>' +
      '<div class="cvb-howto">' + bi("In the print window choose “Save as PDF” as the printer and turn OFF “Headers and footers”. Your CV is plain text inside, so job portals can read it.", "প্রিন্ট উইন্ডোতে প্রিন্টার হিসেবে “Save as PDF” বেছে নিন এবং “Headers and footers” বন্ধ করুন। সিভির লেখা সাধারণ টেক্সট হিসেবে থাকে, তাই জব পোর্টাল সহজে পড়তে পারে।") + "</div></div>" +
      '<div class="cvb-tools w2"><button type="button" data-act="loadfile">' + L("Open a saved file", "সেভ করা ফাইল খুলুন") + '</button><button type="button" data-act="sample">' + L("Fill with an example", "উদাহরণ দিয়ে ভরুন") + '</button><input type="file" id="cvb-file" accept="application/json,.json" hidden></div>' +
      '<button type="button" class="cvb-quiet w2" data-act="clear">' + L("Start over", "নতুন করে শুরু") + "</button>" +
      '<p class="cvb-priv w2">' + bi("Your CV is built on this device. When you download it, a copy is saved to your SHUNCHi profile, so you can open it again any time from My account.", "সিভি আপনার ডিভাইসেই তৈরি হয়। ডাউনলোড করলে একটি কপি আপনার SHUNCHi প্রোফাইলে সেভ থাকে, যাতে আমার অ্যাকাউন্ট থেকে যেকোনো সময় আবার খুলতে পারেন।") + "</p></div>";
  }

  /* ---------------------------------------------------------------- Writing-help tab (simple on-device checks) */
  var aiVerbsMsg = "", aiWeakHits = null, aiBullets = null, aiAts = null, aiAtsText = "";
  function aiPane() {
    var verbs = STRONG_VERBS.map(function (v) { return '<span class="on">' + esc(v) + "</span>"; }).join("");
    var weak = "";
    if (aiWeakHits) {
      weak = aiWeakHits.length ? aiWeakHits.map(function (h, i) {
        return '<button type="button" class="cvb-ai-hit" data-act="ai-goto" data-sec="' + h.sec + '" data-i="' + h.i + '" data-k="' + esc(h.k) + '">“' + esc(h.word) + '” — ' + esc(h.where) + "</button>";
      }).join("") : '<p class="cvb-ai-ok">' + bi("No weak words found. Good.", "কোনো দুর্বল শব্দ পাওয়া যায়নি। ভালো।") + "</p>";
    }
    var bl = "";
    if (aiBullets) {
      bl = aiBullets.length ? aiBullets.map(function (h) {
        return '<div class="cvb-ai-hit">“' + esc(h.text) + '” — ' + h.words + " " + L("words", "শব্দ") + " · " + esc(h.where) + "</div>";
      }).join("") : '<p class="cvb-ai-ok">' + bi("No bullet is longer than 25 words.", "কোনো বুলেট ২৫ শব্দের বেশি লম্বা নয়।") + "</p>";
    }
    var ats = "";
    if (aiAts) {
      var m = aiAts.matched.map(function (w) { return '<span class="matched">' + esc(w) + "</span>"; }).join("");
      var ms = aiAts.missing.map(function (w) { return '<span class="missing">' + esc(w) + "</span>"; }).join("");
      ats = '<p><b>' + bi("In your CV", "আপনার সিভিতে আছে") + " (" + aiAts.matched.length + ')</b></p><div class="cvb-kw">' + (m || L("None yet.", "এখনো কিছু নেই।")) + '</div>' +
        '<p><b>' + bi("Missing from your CV", "আপনার সিভিতে নেই") + " (" + aiAts.missing.length + ')</b></p><div class="cvb-kw">' + (ms || L("None. Well done.", "কিছু নেই। ভালো।")) + "</div>";
    }
    return '<h2>' + bi("Writing help", "লেখার সাহায্য") + '</h2><p class="cvb-tip">' + bi("Simple checks that run on your device. Nothing is sent anywhere.", "সহজ যাচাই আপনার ডিভাইসেই চলে। কিছুই কোথাও পাঠানো হয় না।") + "</p>" +
      '<div class="cvb-ai"><h3>' + bi("Strong verbs", "শক্তিশালী ক্রিয়া") + "</h3>" +
      '<p>' + bi("Start each bullet with a strong verb. These are good ones to use:", "প্রতিটি বুলেট শক্তিশালী ক্রিয়া দিয়ে শুরু করুন। এগুলো ভালো উদাহরণ:") + '</p><div class="cvb-kw">' + verbs + "</div>" +
      '<button type="button" class="btn btn-ghost" data-act="ai-verbs">' + bi("Apply to experience", "অভিজ্ঞতায় প্রয়োগ করুন") + "</button>" +
      (aiVerbsMsg ? '<p class="cvb-ai-ok">' + esc(aiVerbsMsg) + "</p>" : "") +
      '<p><small>' + bi("This replaces weak openers like “responsible for”, “helped” and “worked on” at the start of your experience bullets.", "এটি আপনার অভিজ্ঞতার বুলেটের শুরুতে থাকা “responsible for”, “helped”, “worked on”-এর মতো দুর্বল শুরু বদলে দেয়।") + "</small></p></div>" +
      '<div class="cvb-ai"><h3>' + bi("Weak-word check", "দুর্বল শব্দ যাচাই") + "</h3>" +
      '<p>' + bi("Scans your summary and experience for vague words. Tap a hit to open that field.", "সারসংক্ষেপ ও অভিজ্ঞতায় অস্পষ্ট শব্দ খোঁজে। কোনো ফলাফলে ট্যাপ করলে সেই ঘরটি খুলবে।") + '</p>' +
      '<button type="button" class="btn btn-ghost" data-act="ai-weak">' + bi("Check now", "এখনই যাচাই করুন") + "</button>" + weak + "</div>" +
      '<div class="cvb-ai"><h3>' + bi("Bullet-length check", "বুলেটের দৈর্ঘ্য যাচাই") + "</h3>" +
      '<p>' + bi("Lists bullets longer than 25 words. Short bullets are easier to read.", "২৫ শব্দের বেশি লম্বা বুলেটগুলো দেখায়। ছোট বুলেট পড়তে সহজ।") + '</p>' +
      '<button type="button" class="btn btn-ghost" data-act="ai-bullets">' + bi("Check now", "এখনই যাচাই করুন") + "</button>" + bl + "</div>" +
      '<div class="cvb-ai"><h3>' + bi("Job-advert words", "চাকরির বিজ্ঞপ্তির শব্দ") + "</h3>" +
      '<p>' + bi("Paste a job advert below. It picks out the important words and shows which ones your CV already has.", "নিচে চাকরির বিজ্ঞপ্তি পেস্ট করুন। এটি গুরুত্বপূর্ণ শব্দগুলো বের করে দেখাবে আপনার সিভিতে কোনগুলো আছে আর কোনগুলো নেই।") + '</p>' +
      '<textarea id="cvb-ats" rows="5" placeholder="' + esc(L("Paste the job advert here…", "এখানে চাকরির বিজ্ঞপ্তি পেস্ট করুন…")) + '">' + esc(aiAtsText) + '</textarea>' +
      '<button type="button" class="btn btn-ghost" data-act="ai-ats">' + bi("Check the words", "শব্দগুলো যাচাই করুন") + "</button>" + ats + "</div>";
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
  function helperRow(k) {
    return '<div class="cvb-helper w2"><span>' + bi("Improve this text:", "এই লেখাটি ভালো করুন:") + "</span>" +
      '<button type="button" data-act="helper" data-h="shorter" data-k="' + k + '">' + L("Shorter", "ছোট করুন") + "</button>" +
      '<button type="button" data-act="helper" data-h="stronger" data-k="' + k + '">' + L("Stronger verbs", "শক্ত ক্রিয়া") + "</button>" +
      '<button type="button" data-act="helper" data-h="checks" data-k="' + k + '">' + L("Basic checks", "সাধারণ যাচাই") + "</button>" +
      '<p class="cvb-helper-msg" id="cvb-helper-msg" role="status"></p></div>';
  }
  var EMPTY = {
    exp: { role: "", company: "", place: "", from: "", to: "", current: false, link: "", desc: "", show: true },
    edu: { degree: "", school: "", place: "", from: "", to: "", note: "", link: "", show: true },
    skillGroups: { name: "", items: "", level: "", show: true },
    langs: { name: "", info: "", level: "good", show: true },
    certs: { title: "", issuer: "", year: "", desc: "", link: "", show: true },
    projects: { title: "", sub: "", from: "", to: "", desc: "", link: "", show: true },
    interests: { name: "", desc: "", link: "", show: true },
    orgs: { name: "", position: "", from: "", to: "", place: "", desc: "", link: "", show: true },
    refs: { name: "", job: "", org: "", email: "", phone: "", link: "", show: true }
  };
  var shownExtra = {}; /* optional drawer fields revealed by "Add details" chips */
  function optFld(path, en, bn, phEn, phBn, o) {
    if (getp(path) || shownExtra[path]) return fld(path, en, bn, phEn, phBn, o);
    return '<button type="button" class="cvb-addchip" data-act="showfield" data-f="' + path + '">+ ' + bi(en, bn) + "</button>";
  }
  function drawerFields(secId, idx) {
    var sd = secDef(secId), k = sd.key ? sd.key + "." + idx + "." : "";
    if (secId === "personal") {
      var ph = state.p.photo;
      return '<div class="cvb-photo w2"><div class="cvb-photo-img">' + (ph ? '<img alt="" src="' + esc(ph) + '">' : "👤") + '</div><div>' +
        '<label class="btn btn-ghost" style="min-height:44px;padding:0 16px;cursor:pointer">' + bi("Add photo (optional)", "ছবি দিন (ঐচ্ছিক)") + '<input type="file" id="cvb-photo" accept="image/*" hidden></label> ' +
        (ph ? '<button type="button" class="cvb-ic" style="width:auto;min-height:44px;height:44px;padding:0 12px" data-act="nophoto">' + L("Remove", "সরান") + "</button>" : "") +
        '<small style="display:block;color:var(--muted);margin-top:6px">' + bi("Stays on your device. Many employers prefer no photo, so it is up to you.", "ছবি শুধু আপনার ডিভাইসেই থাকে। অনেক নিয়োগকর্তা ছবি ছাড়াই পছন্দ করেন, তাই সিদ্ধান্ত আপনার।") + "</small></div></div>" +
        fld("p.name", "Full name", "পূর্ণ নাম", "Rahim Uddin", "রহিম উদ্দিন", { w2: true, max: 80 }) +
        fld("p.title", "Professional Title", "প্রফেশনাল টাইটেল", "Sales Executive", "সেলস এক্সিকিউটিভ", { w2: true, max: 100 }) +
        fld("p.email", "Email", "ইমেইল", "name@example.com", "name@example.com", { type: "email" }) +
        fld("p.phone", "Phone", "ফোন", "01XXX-XXXXXX", "০১XXX-XXXXXX", { type: "tel", max: 40 }) +
        fld("p.city", "City / country", "শহর / দেশ", "Dhaka, Bangladesh", "ঢাকা, বাংলাদেশ") +
        optFld("p.link", "Website or LinkedIn (optional)", "ওয়েবসাইট বা LinkedIn (ঐচ্ছিক)", "linkedin.com/in/yourname", "linkedin.com/in/yourname");
    }
    if (secId === "summary") {
      return fld("summary", "Professional summary", "পেশাগত সারসংক্ষেপ", "Motivated accountant with 3 years of experience in …", "৩ বছরের অভিজ্ঞতাসম্পন্ন একজন পরিশ্রমী হিসাবরক্ষক …",
        { w2: true, ta: true, rows: 7, max: 1200, hint: ["Keep it under 60 words so it is read.", "৬০ শব্দের মধ্যে রাখুন, তাহলে পড়া হবে।"] }) +
        '<div class="cvb-count w2" id="cvb-sc"></div>' + helperRow("summary");
    }
    if (secId === "exp") {
      var e = state.exp[idx];
      return fld(k + "role", "Job title", "পদবি", "Sales Executive", "সেলস এক্সিকিউটিভ", { w2: true, max: 100 }) +
        fld(k + "company", "Company", "প্রতিষ্ঠান", "ABC Trading Ltd.", "এবিসি ট্রেডিং লিমিটেড", {}) + fld(k + "place", "Place", "স্থান", "Dhaka", "ঢাকা", {}) +
        optFld(k + "link", "Employer link (optional)", "প্রতিষ্ঠানের লিংক (ঐচ্ছিক)", "company.com", "company.com", {}) +
        fld(k + "from", "From", "শুরু", "01/2022", "০১/২০২২", { max: 30 }) +
        (e.current ? '<div class="cvb-f"><span>' + bi("To", "শেষ") + '</span><div class="cvb-chk">' + bi("Present", "বর্তমান") + "</div></div>" : fld(k + "to", "To", "শেষ", "12/2023", "১২/২০২৩", { max: 30 })) +
        '<label class="cvb-chk w2"><input type="checkbox" data-k="' + k + 'current"' + (e.current ? " checked" : "") + "> " + bi("I work here now", "এখনো এখানে কাজ করছি") + "</label>" +
        fld(k + "desc", "What you did", "কী কাজ করেছেন", "One achievement per line", "প্রতি লাইনে একটি করে অর্জন লিখুন", { w2: true, ta: true, rows: 5, max: 1500, hint: ["Each line becomes a bullet point.", "প্রতিটি লাইন একটি বুলেট পয়েন্ট হবে।"] }) +
        helperRow(k + "desc");
    }
    if (secId === "edu") {
      return fld(k + "degree", "Degree / course", "ডিগ্রি / কোর্স", "BBA in Marketing", "বিবিএ (মার্কেটিং)", { w2: true, max: 120 }) +
        fld(k + "school", "School / university", "প্রতিষ্ঠান", "National University", "জাতীয় বিশ্ববিদ্যালয়", {}) + fld(k + "place", "Place", "স্থান", "Dhaka", "ঢাকা", {}) +
        optFld(k + "link", "School link (optional)", "প্রতিষ্ঠানের লিংক (ঐচ্ছিক)", "university.edu", "university.edu", {}) +
        fld(k + "from", "From", "শুরু", "2016", "২০১৬", { max: 30 }) + fld(k + "to", "To", "শেষ", "2020", "২০২০", { max: 30 }) +
        fld(k + "note", "Result or note (optional)", "ফলাফল বা মন্তব্য (ঐচ্ছিক)", "CGPA 3.45 / 4.00", "সিজিপিএ ৩.৪৫ / ৪.০০", { w2: true, max: 200 });
    }
    if (secId === "skills") {
      var g = state.skillGroups[idx], have = (g.items || "").toLowerCase();
      var chips = SKILL_IDEAS.filter(function (x) { return have.indexOf(x.toLowerCase()) < 0; }).map(function (x) { return '<button type="button" class="cvb-chip" data-act="skill" data-k="' + k + 'items" data-v="' + esc(x) + '">+ ' + esc(x) + "</button>"; }).join("");
      return fld(k + "name", "Group name", "গ্রুপের নাম", "Skills", "দক্ষতা", { w2: true, max: 60 }) +
        fld(k + "items", "Sub-skills", "উপ-দক্ষতা", "Microsoft Office, Negotiation, Customer service", "মাইক্রোসফট অফিস, দর কষাকষি, কাস্টমার সার্ভিস",
          { w2: true, ta: true, rows: 4, max: 800, hint: ["Separate with commas.", "কমা (,) দিয়ে আলাদা করুন।"] }) +
        selFld(k + "level", "Level", "স্তর", [["", "No level", "কোনো স্তর নয়"], ["basic", "Beginner", "প্রাথমিক"], ["intermediate", "Intermediate", "মধ্যম"], ["advanced", "Advanced", "উন্নত"], ["expert", "Expert", "বিশেষজ্ঞ"]]) +
        '<div class="w2"><small style="color:var(--muted)">' + bi("Tap to add:", "ট্যাপ করে যোগ করুন:") + '</small><div class="cvb-chips">' + chips + "</div></div>";
    }
    if (secId === "langs") {
      return fld(k + "name", "Language", "ভাষা", "English", "ইংরেজি", { max: 40 }) +
        fld(k + "info", "Additional information", "অতিরিক্ত তথ্য", "Professional Working Proficiency", "পেশাগতভাবে কাজ করার মতো দক্ষতা", { w2: true, max: 120 }) +
        selFld(k + "level", "Level", "দক্ষতার স্তর", [["native", "Native", "মাতৃভাষা"], ["fluent", "Fluent", "সাবলীল"], ["good", "Good", "ভালো"], ["basic", "Basic", "প্রাথমিক"]]);
    }
    if (secId === "certs") {
      return fld(k + "title", "Certificate title", "সনদের শিরোনাম", "Digital Marketing Certificate", "ডিজিটাল মার্কেটিং সনদ", { w2: true, max: 120 }) +
        fld(k + "issuer", "Issuer", "প্রদানকারী", "Bdjobs Training", "বিডিজবস ট্রেনিং", {}) + fld(k + "year", "Year", "সাল", "2021", "২০২১", { max: 30 }) +
        optFld(k + "link", "Link (optional)", "লিংক (ঐচ্ছিক)", "example.com/certificate", "example.com/certificate", {}) +
        fld(k + "desc", "Details (optional)", "বিস্তারিত (ঐচ্ছিক)", "", "", { w2: true, ta: true, rows: 3, max: 1000 }) + helperRow(k + "desc");
    }
    if (secId === "projects") {
      return fld(k + "title", "Project title", "প্রজেক্টের শিরোনাম", "Monthly Sales Tracker", "মাসিক সেলস ট্র্যাকার", { w2: true, max: 120 }) +
        fld(k + "sub", "Sub title", "উপ-শিরোনাম", "Excel-based tracker for 60+ accounts", "৬০+ অ্যাকাউন্টের এক্সেল ট্র্যাকার", { w2: true, max: 120 }) +
        optFld(k + "link", "Link (optional)", "লিংক (ঐচ্ছিক)", "example.com/project", "example.com/project", {}) +
        fld(k + "from", "Start date", "শুরুর তারিখ", "01/2023", "০১/২০২৩", { max: 30 }) + fld(k + "to", "End date", "শেষের তারিখ", "03/2023", "০৩/২০২৩", { max: 30 }) +
        fld(k + "desc", "Description", "বিবরণ", "One achievement per line", "প্রতি লাইনে একটি করে অর্জন লিখুন", { w2: true, ta: true, rows: 4, max: 1500 }) + helperRow(k + "desc");
    }
    if (secId === "interests") {
      return fld(k + "name", "Interest", "আগ্রহ", "Cricket", "ক্রিকেট", { w2: true, max: 80 }) +
        optFld(k + "link", "Link (optional)", "লিংক (ঐচ্ছিক)", "", "", {}) +
        fld(k + "desc", "Additional information", "অতিরিক্ত তথ্য", "Weekend club player", "সপ্তাহান্তে ক্লাব খেলোয়াড়", { w2: true, ta: true, rows: 3, max: 500 }) + helperRow(k + "desc");
    }
    if (secId === "orgs") {
      return fld(k + "name", "Organisation", "সংগঠন", "Dhaka Sales Association", "ঢাকা সেলস অ্যাসোসিয়েশন", { w2: true, max: 120 }) +
        fld(k + "position", "Position", "পদ", "Member", "সদস্য", {}) + optFld(k + "link", "Link (optional)", "লিংক (ঐচ্ছিক)", "", "", {}) +
        fld(k + "from", "Start date", "শুরুর তারিখ", "01/2022", "০১/২০২২", { max: 30 }) + fld(k + "to", "End date", "শেষের তারিখ", "12/2023", "১২/২০২৩", { max: 30 }) +
        fld(k + "place", "Location", "স্থান", "Dhaka", "ঢাকা", {}) +
        fld(k + "desc", "Description", "বিবরণ", "", "", { w2: true, ta: true, rows: 3, max: 1000 }) + helperRow(k + "desc");
    }
    if (secId === "refs") {
      return fld(k + "name", "Name", "নাম", "Karim Ahmed", "করিম আহমেদ", { w2: true, max: 80 }) +
        fld(k + "job", "Job title", "পদবি", "Branch Manager", "ব্রাঞ্চ ম্যানেজার", {}) + fld(k + "org", "Organisation", "সংগঠন", "ABC Trading Ltd.", "এবিসি ট্রেডিং লিমিটেড", {}) +
        fld(k + "email", "Email", "ইমেইল", "name@example.com", "name@example.com", { type: "email" }) +
        fld(k + "phone", "Phone", "ফোন", "01XXX-XXXXXX", "০১XXX-XXXXXX", { type: "tel", max: 40 }) +
        optFld(k + "link", "Link (optional)", "লিংক (ঐচ্ছিক)", "", "", { w2: true });
    }
    return "";
  }
  function openDrawer(secId, idx) {
    closeDrawer();
    drawerSec = secId; drawerIdx = (typeof idx === "number" ? idx : -1);
    var sd = secDef(secId);
    var entry = sd.key && drawerIdx >= 0 ? state[sd.key][drawerIdx] : null;
    var dr = document.createElement("div"); dr.className = "cvb-drawer"; dr.setAttribute("role", "dialog"); dr.setAttribute("aria-modal", "true");
    var move = "";
    if (entry) {
      var n = state[sd.key].length;
      move = '<div class="cvb-drawer-move"><button type="button" data-act="up" data-key="' + sd.key + '" data-i="' + drawerIdx + '"' + (drawerIdx === 0 ? " disabled" : "") + ">↑ " + L("Move up", "উপরে নিন") + "</button>" +
        '<button type="button" data-act="down" data-key="' + sd.key + '" data-i="' + drawerIdx + '"' + (drawerIdx === n - 1 ? " disabled" : "") + ">↓ " + L("Move down", "নিচে নিন") + "</button></div>";
    }
    dr.innerHTML = '<div class="cvb-drawer-h"><button type="button" class="cvb-drawer-back" data-act="drawer-close">‹ ' + bi("Content", "বিষয়বস্তু") + '</button><div><span class="cvb-drawer-sec">' + bi(sd.en, sd.bn) + '</span><h3>' + esc(rowTitle(secId, entry)) + '</h3></div>' +
      '<button type="button" class="cvb-drawer-x" data-act="drawer-close" aria-label="' + L("Close", "বন্ধ করুন") + '">✕</button></div>' +
      '<div class="cvb-drawer-body"><div class="cvb-grid">' + drawerFields(secId, drawerIdx) + "</div>" + move +
      (entry ? '<button type="button" class="cvb-del" data-act="del" data-key="' + sd.key + '" data-i="' + drawerIdx + '">' + L("Delete this entry", "এই এন্ট্রি মুছুন") + "</button>" : "") + "</div>" +
      '<div class="cvb-drawer-bar"><button type="button" class="btn btn-ghost cvb-drawer-preview" data-act="view" data-v="preview">' + bi("Preview", "প্রিভিউ") + '</button><button type="button" class="btn btn-primary" data-act="drawer-done">' + L("Done", "শেষ") + "</button></div>";
    root.appendChild(dr);
    counter();
    if (pendingFocusK) { var f = dr.querySelector('[data-k="' + pendingFocusK + '"]'); pendingFocusK = null; if (f) f.focus(); }
  }
  function renderDrawer() { if (drawerSec) { var keep = drawerSec, idx = drawerIdx; closeDrawer(); openDrawer(keep, idx); } }
  function closeDrawer() {
    drawerSec = null; drawerIdx = -1;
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
    if (id === "modern") return base + '<rect width="20" height="80" fill="' + a + '"/><rect x="25" y="8" width="28" height="5" rx="2" fill="' + a + '"/>' + l(20, 0) + '<rect x="25" y="20" width="30" height="3" rx="1.5" fill="' + c + '"/><rect x="25" y="28" width="26" height="3" rx="1.5" fill="' + c + '"/><rect x="25" y="36" width="30" height="3" rx="1.5" fill="' + c + '"/><rect x="25" y="48" width="24" height="3" rx="1.5" fill="' + c + '"/></svg>';
    if (id === "creative") return base + '<rect width="20" height="80" fill="#E7EEFC"/><circle cx="10" cy="14" r="6" fill="' + a + '"/><rect x="25" y="8" width="28" height="5" rx="2" fill="' + a + '"/><rect x="25" y="22" width="30" height="3" rx="1.5" fill="' + c + '"/><rect x="25" y="30" width="26" height="3" rx="1.5" fill="' + c + '"/><rect x="25" y="44" width="30" height="3" rx="1.5" fill="' + c + '"/></svg>';
    if (id === "exec") return base + '<rect width="60" height="22" rx="3" fill="' + a + '"/>' + l(30, 44) + l(38, 38) + l(46, 44) + l(58, 30) + l(66, 40) + "</svg>";
    if (id === "minimal") return base + '<rect x="8" y="8" width="26" height="5" rx="2" fill="#111827"/>' + l(20, 44, "#111827").replace('height="3"', 'height="1"') + l(26, 40) + l(33, 44) + l(46, 44, "#111827").replace('height="3"', 'height="1"') + l(52, 36) + "</svg>";
    if (id === "compact") return base + '<rect x="8" y="8" width="24" height="5" rx="2" fill="' + a + '"/><rect x="8" y="17" width="44" height="2" fill="' + a + '"/>' + l(24, 44) + l(31, 40) + l(38, 44) + '<rect x="8" y="50" width="20" height="3" rx="1.5" fill="' + c + '"/><rect x="32" y="50" width="20" height="3" rx="1.5" fill="' + c + '"/>' + l(58, 40) + "</svg>";
    if (id === "elegant") return base + '<rect x="17" y="8" width="26" height="4" rx="2" fill="#1F2937"/><rect x="8" y="16" width="44" height="1" fill="' + a + '"/><rect x="8" y="18.5" width="44" height="1" fill="' + a + '"/>' + l(27, 44) + l(34, 38) + '<rect x="21" y="45" width="18" height="2" rx="1" fill="' + a + '"/>' + l(52, 44) + l(59, 36) + "</svg>";
    if (id === "bold") return base + '<rect x="0" y="6" width="60" height="18" fill="#E7EEFC"/><rect x="0" y="6" width="4" height="18" fill="' + a + '"/><rect x="9" y="11" width="28" height="5" rx="2" fill="' + a + '"/><rect x="9" y="19" width="22" height="2" rx="1" fill="' + c + '"/><rect x="8" y="30" width="22" height="6" rx="1" fill="' + a + '"/>' + l(41, 44) + l(48, 38) + '<rect x="8" y="56" width="22" height="6" rx="1" fill="' + a + '"/>' + l(67, 40) + "</svg>";
    if (id === "timeline") return base + '<rect x="8" y="8" width="26" height="5" rx="2" fill="' + a + '"/>' + l(18, 44) + '<rect x="12" y="30" width="1.5" height="40" fill="' + a + '"/><circle cx="12.7" cy="33" r="2.5" fill="' + a + '"/><circle cx="12.7" cy="50" r="2.5" fill="' + a + '"/><rect x="18" y="31" width="30" height="3" rx="1.5" fill="' + c + '"/><rect x="18" y="38" width="34" height="3" rx="1.5" fill="#D5DCE8"/><rect x="18" y="48" width="30" height="3" rx="1.5" fill="' + c + '"/><rect x="18" y="55" width="34" height="3" rx="1.5" fill="#D5DCE8"/></svg>';
    if (id === "right") return base + '<rect x="40" width="20" height="80" fill="#E7EEFC"/><rect x="8" y="8" width="26" height="5" rx="2" fill="' + a + '"/><rect x="8" y="17" width="26" height="1.5" fill="' + a + '"/>' + '<rect x="8" y="24" width="28" height="3" rx="1.5" fill="' + c + '"/><rect x="8" y="31" width="24" height="3" rx="1.5" fill="' + c + '"/><rect x="8" y="42" width="28" height="3" rx="1.5" fill="' + c + '"/><rect x="8" y="49" width="22" height="3" rx="1.5" fill="' + c + '"/><circle cx="50" cy="14" r="6" fill="' + a + '"/><rect x="44" y="26" width="12" height="3" rx="1.5" fill="' + c + '"/><rect x="44" y="33" width="12" height="3" rx="1.5" fill="' + c + '"/></svg>';
    if (id === "banner") return base + '<rect width="60" height="24" rx="3" fill="' + a + '"/><circle cx="48" cy="12" r="6" fill="#fff" opacity=".7"/><rect x="8" y="9" width="26" height="5" rx="2" fill="#fff"/>' + '<rect x="8" y="32" width="26" height="3" rx="1.5" fill="' + c + '"/><rect x="8" y="39" width="22" height="3" rx="1.5" fill="' + c + '"/><rect x="8" y="46" width="26" height="3" rx="1.5" fill="' + c + '"/><rect x="40" y="32" width="12" height="3" rx="1.5" fill="' + a + '"/><rect x="40" y="39" width="12" height="3" rx="1.5" fill="' + c + '"/><rect x="40" y="46" width="12" height="3" rx="1.5" fill="' + c + '"/></svg>';
    if (id === "tech") return base + '<rect x="8" y="8" width="24" height="5" rx="1" fill="#111827"/><rect x="8" y="17" width="44" height="1" fill="#111827"/><rect x="8" y="24" width="10" height="3" fill="' + a + '"/><rect x="21" y="24" width="14" height="3" fill="' + c + '"/>' + l(33, 44) + l(40, 36) + '<rect x="8" y="50" width="10" height="3" fill="' + a + '"/><rect x="8" y="58" width="9" height="5" rx="1" fill="#E5E9F0"/><rect x="20" y="58" width="11" height="5" rx="1" fill="#E5E9F0"/><rect x="34" y="58" width="9" height="5" rx="1" fill="#E5E9F0"/></svg>';
    return base + '<rect x="14" y="8" width="32" height="5" rx="2" fill="' + a + '"/><rect x="8" y="18" width="44" height="1.5" fill="' + a + '"/>' + l(26, 44) + l(33, 38) + l(40, 44) + l(52, 30, a) + l(60, 40) + "</svg>";
  }

  /* ---------------------------------------------------------------- CV rendering */
  function range(from, to, cur, T) { var t = cur ? T.present : to; return from && t ? esc(from) + " – " + esc(t) : esc(from || t || ""); }
  function bullets(text) {
    var ls = String(text || "").split(/\n+/).map(function (x) { return x.replace(/^\s*[-•*]\s*/, "").trim(); }).filter(Boolean);
    return ls.length ? "<ul>" + ls.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "";
  }
  function tint(hex, a) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; function m(x) { return Math.round(255 - (255 - x) * a); } return "rgb(" + m(r) + "," + m(g) + "," + m(b) + ")"; }
  function vis(arr) { return (arr || []).filter(function (x) { return x && x.show !== false; }); }
  function secOn(d, id) { return !d.secShow || d.secShow[id] !== false; }

  function buildCV(d, sample) {
    var T = CVTXT[d.cvlang], p = d.p, side = d.tpl === "modern" || d.tpl === "creative" || d.tpl === "right";
    var hasContact = p.email || p.phone || p.city || p.link;
    var contact = [p.email, p.phone, p.city, p.link].filter(Boolean).map(function (x) { return "<span>" + esc(x) + "</span>"; }).join("");
    var photo = p.photo ? '<img class="ph" alt="" src="' + esc(p.photo) + '">' : "";
    var nameBlock = '<h1>' + esc(p.name || L("Your Name", "আপনার নাম")) + "</h1>" + (p.title ? '<div class="ttl">' + esc(p.title) + "</div>" : "");
    if (!secOn(d, "personal")) { photo = ""; contact = ""; hasContact = false; nameBlock = ""; }
    var secSummary = (secOn(d, "summary") && d.summary.trim()) ? "<section><h2>" + T.summary + "</h2><p>" + esc(d.summary).replace(/\n/g, "<br>") + "</p></section>" : "";
    var exps = secOn(d, "exp") ? vis(d.exp) : [];
    var secExp = exps.length ? "<section><h2>" + T.exp + "</h2>" + exps.map(function (x) {
      return '<div class="it"><div class="it-h"><b>' + esc(x.role) + "</b><span>" + range(x.from, x.to, x.current, T) + "</span></div>" +
        ((x.company || x.place) ? '<div class="it-s">' + esc([x.company, x.place].filter(Boolean).join(", ")) + "</div>" : "") + bullets(x.desc) + "</div>"; }).join("") + "</section>" : "";
    var edus = secOn(d, "edu") ? vis(d.edu) : [];
    var secEdu = edus.length ? "<section><h2>" + T.edu + "</h2>" + edus.map(function (x) {
      return '<div class="it"><div class="it-h"><b>' + esc(x.degree) + "</b><span>" + range(x.from, x.to, false, T) + "</span></div>" +
        ((x.school || x.place) ? '<div class="it-s">' + esc([x.school, x.place].filter(Boolean).join(", ")) + "</div>" : "") + (x.note ? "<p>" + esc(x.note) + "</p>" : "") + "</div>"; }).join("") + "</section>" : "";
    var groups = secOn(d, "skills") ? vis(d.skillGroups) : [];
    var secSkills = "";
    groups.forEach(function (g) {
      var items = String(g.items || "").split(/[,\n،]+/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 40);
      if (!items.length && !(g.name || "").trim()) return;
      var lv = g.level && T.sklv[g.level] ? '<span class="skg-lv">' + esc(T.sklv[g.level]) + "</span>" : "";
      secSkills += '<div class="skg"><div class="skg-h"><b>' + esc(g.name || T.skills) + "</b>" + lv + '</div><div class="sk">' + items.map(function (x) { return "<span>" + esc(x) + "</span>"; }).join("") + "</div></div>";
    });
    if (secSkills) secSkills = "<section><h2>" + T.skills + "</h2>" + secSkills + "</section>";
    var langs = secOn(d, "langs") ? vis(d.langs).filter(function (x) { return x.name; }) : [];
    var secLangs = langs.length ? "<section><h2>" + T.langs + "</h2>" + langs.map(function (x) {
      return '<div class="lg">' + esc(x.name) + ' <span class="lv">· ' + esc(T.lv[x.level] || "") + "</span>" + (x.info ? ' <span class="lg-info">' + esc(x.info) + "</span>" : "") + "</div>"; }).join("") + "</section>" : "";
    var certs = secOn(d, "certs") ? vis(d.certs) : [];
    var secCerts = certs.length ? "<section><h2>" + T.certs + "</h2>" + certs.map(function (x) {
      return '<div class="it"><div class="it-h"><b>' + esc(x.title) + "</b><span>" + esc(x.year) + "</span></div>" +
        (x.issuer ? '<div class="it-s">' + esc(x.issuer) + "</div>" : "") + (x.desc ? bullets(x.desc) : "") + (x.link ? '<div class="it-s">' + esc(x.link) + "</div>" : "") + "</div>"; }).join("") + "</section>" : "";
    var projs = secOn(d, "projects") ? vis(d.projects) : [];
    var secProjects = projs.length ? "<section><h2>" + T.projects + "</h2>" + projs.map(function (x) {
      return '<div class="it"><div class="it-h"><b>' + esc(x.title) + "</b><span>" + range(x.from, x.to, false, T) + "</span></div>" +
        (x.sub ? '<div class="it-s">' + esc(x.sub) + "</div>" : "") + bullets(x.desc) + (x.link ? '<div class="it-s">' + esc(x.link) + "</div>" : "") + "</div>"; }).join("") + "</section>" : "";
    var intrs = secOn(d, "interests") ? vis(d.interests).filter(function (x) { return x.name; }) : [];
    var secInterests = intrs.length ? "<section><h2>" + T.interests + "</h2>" + intrs.map(function (x) {
      return '<div class="intr"><span class="intr-n">' + esc(x.name) + "</span>" + (x.desc ? "<span>" + esc(x.desc) + "</span>" : "") + (x.link ? ' <span class="lg-info">' + esc(x.link) + "</span>" : "") + "</div>"; }).join("") + "</section>" : "";
    var orgs = secOn(d, "orgs") ? vis(d.orgs) : [];
    var secOrgs = orgs.length ? "<section><h2>" + T.orgs + "</h2>" + orgs.map(function (x) {
      return '<div class="it"><div class="it-h"><b>' + esc(x.name) + "</b><span>" + range(x.from, x.to, false, T) + "</span></div>" +
        ((x.position || x.place) ? '<div class="it-s">' + esc([x.position, x.place].filter(Boolean).join(", ")) + "</div>" : "") + bullets(x.desc) + (x.link ? '<div class="it-s">' + esc(x.link) + "</div>" : "") + "</div>"; }).join("") + "</section>" : "";
    var refs = secOn(d, "refs") ? vis(d.refs).filter(function (x) { return x.name; }) : [];
    var secRefs = refs.length ? "<section><h2>" + T.refs + "</h2><div class=\"refs\">" + refs.map(function (x) {
      var line1 = [x.job, x.org].filter(Boolean).join(", ");
      var line2 = [x.email, x.phone].filter(Boolean).join(" · ");
      return '<div class="ref"><b>' + esc(x.name) + "</b>" + (line1 ? "<div>" + esc(line1) + "</div>" : "") + (line2 ? "<div>" + esc(line2) + "</div>" : "") + (x.link ? "<div>" + esc(x.link) + "</div>" : "") + "</div>"; }).join("") + "</div></section>" : "";
    var stacked = secSummary + secExp + secEdu + secSkills + secLangs + secCerts + secProjects + secInterests + secOrgs + secRefs;
    var cls = "cv t-" + d.tpl + (d.cvlang === "bn" ? " bnmode" : "") + (sample ? " sample" : "");
    var inner;
    if (side) {
      inner = '<div class="side"><div class="sd">' + photo + (hasContact ? "<h2>" + T.contact + '</h2><div class="ct">' + contact + "</div>" : "") + secSkills + secLangs + secInterests +
        "</div><div class=\"mn\"><div class=\"hd\">" + nameBlock + "</div>" + secSummary + secExp + secEdu + secCerts + secProjects + secOrgs + secRefs + "</div></div>";
    } else if (d.tpl === "banner") {
      inner = '<div class="bn2">' + photo + "<div>" + nameBlock + '<div class="ct">' + contact + '</div></div></div><div class="cv-in"><div class="cols"><div class="c1">' + secSummary + secExp + secEdu + secCerts + secProjects + secOrgs + secRefs +
        '</div><div class="c2">' + secSkills + secLangs + secInterests + "</div></div></div>";
    } else if (d.tpl === "exec") {
      inner = '<div class="bn-top">' + photo + "<div>" + nameBlock + '<div class="ct">' + contact + '</div></div></div><div class="cv-in">' + stacked + "</div>";
    } else if (d.tpl === "compact") {
      inner = '<div class="cv-in"><div class="hd"><div>' + nameBlock + '</div><div class="ct">' + contact + "</div></div>" + secSummary + secExp + secEdu +
        '<div class="two"><div>' + secSkills + "</div><div>" + secLangs + "</div></div>" + secCerts + secProjects + secInterests + secOrgs + secRefs + "</div>";
    } else if (d.tpl === "minimal") {
      inner = '<div class="cv-in"><div class="hd">' + photo + "<div>" + nameBlock + '<div class="ct">' + contact + "</div></div></div>" + stacked + "</div>";
    } else {
      inner = '<div class="cv-in"><div class="hd">' + photo + nameBlock + '<div class="ct">' + contact + "</div></div>" + stacked + "</div>";
    }
    var fs = { s: "12px", m: "13px", l: "14px" }[d.fs];
    return '<div id="cvb-sheet" class="' + cls + '" style="--c:' + d.color + ";--c-soft:" + tint(d.color, 0.12) + ";--fs:" + fs + ";--cvfont:" + FONTS[d.font].css + '">' + inner + "</div>";
  }

  var sheetWrap = $("#cvb-scale"), stage = $("#cvb-stage"), pvNote = $("#cvb-pvnote");
  var raf = 0;
  function renderCV() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(function () {
      var sample = isEmpty();
      sheetWrap.innerHTML = buildCV(sample ? SAMPLE_VIEW() : state, sample);
      pvNote.textContent = sample ? L("Example preview. Start typing to make it yours.", "এটি উদাহরণ। লিখতে শুরু করলেই আপনার সিভি দেখাবে।") : L("Live preview (A4)", "লাইভ প্রিভিউ (A4)");
      fit();
    });
  }
  function SAMPLE_VIEW() { var x = clean(SAMPLE); x.tpl = state.tpl; x.color = state.color; x.font = state.font; x.fs = state.fs; x.cvlang = state.cvlang; return x; }
  function fit() {
    var w = stage.clientWidth - 28; if (w <= 0) return;
    var k = Math.min(1, w / 793.7);
    sheetWrap.style.transform = "scale(" + k + ")";
    var h = sheetWrap.offsetHeight * k;
    stage.style.height = (h + 28) + "px";
  }
  window.addEventListener("resize", fit);
  if (window.ResizeObserver) new ResizeObserver(fit).observe(stage);

  /* ---------------------------------------------------------------- text helpers (client-side only) */
  function wordCount(t) { t = String(t || "").trim(); return t ? t.split(/\s+/).length : 0; }
  function applyStrongVerbs(text) {
    var count = 0, out = String(text || "").split("\n").map(function (line) {
      var lead = line.match(/^(\s*[-•*]?\s*)(.*)$/);
      if (!lead) return line;
      var rest = lead[2], done = false;
      WEAK_OPENERS.forEach(function (pair) {
        if (done) return;
        var re = new RegExp("^" + pair[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b\\s*", "i");
        if (re.test(rest)) { rest = rest.replace(re, pair[1] + " "); count++; done = true; }
      });
      return lead[1] + rest;
    }).join("\n");
    return { text: out, count: count };
  }
  function shortenText(text) {
    var before = wordCount(text), out = String(text || "");
    out = out.replace(/\bin order to\b/gi, "to").replace(/\bvery\b/gi, "").replace(/\breally\b/gi, "")
      .replace(/\bjust\b/gi, "").replace(/ {2,}/g, " ").replace(/ \n/g, "\n").replace(/\n /g, "\n").replace(/^\s+|\s+$/g, "");
    return { text: out, removed: Math.max(0, before - wordCount(out)) };
  }
  function checkText(text) {
    var issues = [], t = String(text || "");
    if (/  /.test(t)) issues.push(L("Double spaces found.", "দ্বিগুণ স্পেস পাওয়া গেছে।"));
    if (/\b([A-Za-z]+)\s+\1\b/i.test(t)) issues.push(L("A word is repeated twice in a row.", "একটি শব্দ পরপর দুবার এসেছে।"));
    var last = t.trim().slice(-1);
    if (t.trim() && last !== "." && last !== "!" && last !== "?" && last !== "।") issues.push(L("The text does not end with a full stop.", "লেখাটি দাঁড়ি দিয়ে শেষ হয়নি।"));
    t.split(/\n+/).forEach(function (line) { if (wordCount(line) > 25) issues.push(L("A bullet is longer than 25 words.", "একটি বুলেট ২৫ শব্দের বেশি লম্বা।")); });
    return issues;
  }
  function helperMsg(t) { var m = $("#cvb-helper-msg"); if (m) m.textContent = t || ""; }
  function runHelper(h, k) {
    var cur = String(getp(k) || "");
    if (h === "shorter") {
      var r = shortenText(cur);
      if (r.removed > 0) { setp(k, r.text); var ta = document.querySelector('.cvb-drawer [data-k="' + k + '"]'); if (ta) ta.value = r.text; save(); renderCV(); scheduleAutosave(); }
      helperMsg(r.removed > 0 ? L("Removed " + r.removed + " words.", r.removed + "টি শব্দ সরানো হয়েছে।") : L("Nothing to shorten.", "ছোট করার মতো কিছু নেই।"));
    } else if (h === "stronger") {
      var r2 = applyStrongVerbs(cur);
      if (r2.count > 0) { setp(k, r2.text); var ta2 = document.querySelector('.cvb-drawer [data-k="' + k + '"]'); if (ta2) ta2.value = r2.text; save(); renderCV(); scheduleAutosave(); }
      helperMsg(r2.count > 0 ? L("Replaced " + r2.count + " weak opener" + (r2.count > 1 ? "s" : "") + ".", r2.count + "টি দুর্বল শুরু বদলানো হয়েছে।") : L("No weak opener found.", "কোনো দুর্বল শুরু পাওয়া যায়নি।"));
    } else {
      var issues = checkText(cur);
      helperMsg(issues.length ? issues.join(" ") : L("Looks good. No issues found.", "ভালো আছে। কোনো সমস্যা পাওয়া যায়নি।"));
    }
  }
  /* Writing-help tab logic — simple on-device checks, no network. */
  function runAiVerbs() {
    var n = 0;
    state.exp.forEach(function (e) { var r = applyStrongVerbs(e.desc); if (r.count) { e.desc = r.text; n += r.count; } });
    aiVerbsMsg = n > 0 ? L("Replaced " + n + " weak opener" + (n > 1 ? "s" : "") + " in your experience.", "অভিজ্ঞতায় " + n + "টি দুর্বল শুরু বদলানো হয়েছে।")
      : L("No weak opener found in your experience.", "অভিজ্ঞতায় কোনো দুর্বল শুরু পাওয়া যায়নি।");
    changed(false); renderBody();
  }
  function runAiWeak() {
    var hits = [];
    function scan(text, where, sec, i, k) {
      var low = String(text || "").toLowerCase();
      WEAK_WORDS.forEach(function (w) { if (low.indexOf(w) >= 0) hits.push({ word: w, where: where, sec: sec, i: i, k: k }); });
    }
    scan(state.summary, L("Summary", "সারসংক্ষেপ"), "summary", -1, "summary");
    state.exp.forEach(function (e, i) { scan(e.desc, (e.role || L("Job", "চাকরি")) + " " + (i + 1), "exp", i, "exp." + i + ".desc"); });
    aiWeakHits = hits; renderBody();
  }
  function runAiBullets() {
    var hits = [];
    function scan(text, where) {
      String(text || "").split(/\n+/).forEach(function (line) {
        var t = line.replace(/^\s*[-•*]\s*/, "").trim();
        if (wordCount(t) > 25) hits.push({ text: t.slice(0, 90) + (t.length > 90 ? "…" : ""), words: wordCount(t), where: where });
      });
    }
    state.exp.forEach(function (e, i) { scan(e.desc, (e.role || L("Job", "চাকরি")) + " " + (i + 1)); });
    state.projects.forEach(function (e, i) { scan(e.desc, (e.title || L("Project", "প্রজেক্ট")) + " " + (i + 1)); });
    aiBullets = hits; renderBody();
  }
  function runAiAts() {
    var ta = $("#cvb-ats"); aiAtsText = ta ? ta.value : aiAtsText;
    var freq = {};
    aiAtsText.toLowerCase().replace(/[^a-zà-ÿ\s]/g, " ").split(/\s+/).forEach(function (w) {
      if (w.length >= 4 && STOPWORDS.indexOf(w) < 0) freq[w] = (freq[w] || 0) + 1;
    });
    var words = Object.keys(freq).sort(function (a, b) { return freq[b] - freq[a]; }).slice(0, 25);
    var cvText = [state.summary]
      .concat(state.skillGroups.map(function (g) { return g.items; }))
      .concat(state.exp.map(function (e) { return e.role + " " + e.desc; }))
      .join(" ").toLowerCase();
    aiAts = { matched: words.filter(function (w) { return cvText.indexOf(w) >= 0; }), missing: words.filter(function (w) { return cvText.indexOf(w) < 0; }) };
    renderBody();
    var ta2 = $("#cvb-ats"); if (ta2) ta2.focus();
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
    save(); scheduleAutosave(); renderCV(); counter();
    if (k.indexOf("p.") === 0 || k === "summary" || t.type === "checkbox") renderTabs();
  }
  root.addEventListener("input", onInput);
  root.addEventListener("change", function (e) {
    var t = e.target;
    if (t.id === "cvb-photo" && t.files && t.files[0]) readPhoto(t.files[0]);
    else if (t.id === "cvb-file" && t.files && t.files[0]) readFile(t.files[0]);
    else if (t.id === "cvb-color-custom") { state.color = t.value; if (window.SHChrome) SHChrome.addRecentColor(t.value); changed(true); }
    else if (t.tagName === "SELECT") onInput(e);
  });
  /* HTML5 drag-and-drop reorder within one section. */
  var dragKey = null, dragIdx = -1;
  root.addEventListener("dragstart", function (e) {
    var row = e.target.closest && e.target.closest(".cvb-row[data-key]");
    if (!row) return;
    dragKey = row.getAttribute("data-key"); dragIdx = +row.getAttribute("data-i");
    try { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", dragKey + ":" + dragIdx); } catch (err) {}
  });
  root.addEventListener("dragover", function (e) {
    var row = e.target.closest && e.target.closest(".cvb-row[data-key]");
    if (row && dragKey && row.getAttribute("data-key") === dragKey) e.preventDefault();
  });
  root.addEventListener("drop", function (e) {
    var row = e.target.closest && e.target.closest(".cvb-row[data-key]");
    if (!row || !dragKey || row.getAttribute("data-key") !== dragKey) return;
    e.preventDefault();
    var to = +row.getAttribute("data-i");
    if (to !== dragIdx && dragIdx >= 0) { var arr = state[dragKey]; arr.splice(to, 0, arr.splice(dragIdx, 1)[0]); changed(true); }
    dragKey = null; dragIdx = -1;
  });
  root.addEventListener("dragend", function () { dragKey = null; dragIdx = -1; });

  root.addEventListener("click", function (e) {
    var g = e.target.closest("[data-go]");
    if (g) { go(+g.getAttribute("data-go")); return; }
    var row = e.target.closest && e.target.closest(".cvb-row[data-sec]");
    var b = e.target.closest("[data-act]");
    if (row && !b && !(e.target.closest && e.target.closest(".cvb-grip"))) {
      openDrawer(row.getAttribute("data-sec"), row.hasAttribute("data-i") ? +row.getAttribute("data-i") : -1);
      return;
    }
    if (!b) return;
    var act = b.getAttribute("data-act"), key = b.getAttribute("data-key"), i = +b.getAttribute("data-i"), v = b.getAttribute("data-v");
    var sec = b.getAttribute("data-sec");
    if (act === "view") { closeDrawer(); setView(v); return; }
    if (act === "addcontent") { toggleAddSheet(); return; }
    if (act === "ov-sec") { closeAddSheet(); focusSec = sec; collapsed[sec] = false; go(1); return; }
    if (act === "collapse") { if (focusSec === sec) focusSec = null; collapsed[sec] = !collapsed[sec]; renderBody(); return; }
    if (act === "secEye") { state.secShow[sec] = state.secShow[sec] === false; changed(true); return; }
    if (act === "eye") { state[key][i].show = state[key][i].show === false; changed(true); return; }
    if (act === "open") { openDrawer(sec, b.hasAttribute("data-i") ? i : -1); return; }
    if (act === "showfield") { var f = b.getAttribute("data-f"); shownExtra[f] = true; renderDrawer(); var el = root.querySelector('.cvb-drawer [data-k="' + f + '"]'); if (el) el.focus(); return; }
    if (act === "drawer-close" || act === "drawer-done") { closeDrawer(); changed(false); return; }
    if (act === "add") {
      state[key].push(JSON.parse(JSON.stringify(EMPTY[key])));
      changed(true);
      openDrawer(sec, state[key].length - 1);
      return;
    }
    if (act === "del") { if (confirm(L("Delete this entry?", "এই এন্ট্রি মুছে ফেলবেন?"))) { closeDrawer(); state[key].splice(i, 1); changed(true); } return; }
    if (act === "up" && i > 0) { state[key].splice(i - 1, 0, state[key].splice(i, 1)[0]); changed(true); if (drawerSec && secDef(drawerSec).key === key) { drawerIdx = i - 1; renderDrawer(); } return; }
    if (act === "down" && i < state[key].length - 1) { state[key].splice(i + 1, 0, state[key].splice(i, 1)[0]); changed(true); if (drawerSec && secDef(drawerSec).key === key) { drawerIdx = i + 1; renderDrawer(); } return; }
    if (act === "skill") {
      var fk = b.getAttribute("data-k");
      var cur = String(getp(fk) || "");
      setp(fk, (cur.trim() ? cur.replace(/[,\s]+$/, "") + ", " : "") + v);
      save(); scheduleAutosave(); renderCV(); if (drawerSec) renderDrawer(); else renderBody(true);
      return;
    }
    if (act === "nophoto") { state.p.photo = ""; changed(true); if (drawerSec) renderDrawer(); return; }
    if (act === "tpl") { state.tpl = v; changed(true); return; }
    if (act === "color") { state.color = v; changed(true); return; }
    if (act === "font") { state.font = v; changed(true); return; }
    if (act === "fs") { state.fs = v; changed(true); return; }
    if (act === "cvlang") { state.cvlang = v; changed(true); return; }
    if (act === "helper") { runHelper(b.getAttribute("data-h"), b.getAttribute("data-k")); return; }
    if (act === "ai-verbs") { runAiVerbs(); return; }
    if (act === "ai-weak") { runAiWeak(); return; }
    if (act === "ai-bullets") { runAiBullets(); return; }
    if (act === "ai-ats") { runAiAts(); return; }
    if (act === "ai-goto") {
      var si = +b.getAttribute("data-i");
      if (sec === "summary") { pendingFocusK = b.getAttribute("data-k"); openDrawer("summary", -1); }
      else { pendingFocusK = b.getAttribute("data-k"); go(1); openDrawer(sec, si); }
      return;
    }
    if (act === "pdf") printCV();
    else if (act === "savefile") saveFile();
    else if (act === "loadprofile") fromProfile();
    else if (act === "loadfile") { var f = $("#cvb-file"); if (f) f.click(); }
    else if (act === "sample") { var keep = { tpl: state.tpl, color: state.color, font: state.font, fs: state.fs, cvlang: state.cvlang }; state = clean(SAMPLE); for (var k2 in keep) state[k2] = keep[k2]; closeDrawer(); changed(true); }
    else if (act === "clear") { if (confirm(L("Delete everything you typed and start over?", "যা লিখেছেন সব মুছে নতুন করে শুরু করবেন?"))) { state = blank(); closeDrawer(); changed(true); } }
  });
  function changed(rebuild) { save(); scheduleAutosave(); if (rebuild) renderBody(); renderTabs(); renderCV(); }

  function readPhoto(file) {
    if (!/^image\//.test(file.type)) { return; }
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        var c = document.createElement("canvas"), n = 320, m = Math.min(img.width, img.height);
        c.width = c.height = n; var x = c.getContext("2d");
        x.fillStyle = "#fff"; x.fillRect(0, 0, n, n);
        x.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, n, n);
        state.p.photo = c.toDataURL("image/jpeg", 0.85); changed(true); if (drawerSec) renderDrawer();
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  }

  /* ---------------------------------------------------------------- login gate + profile copy + autosave
     Downloading (PDF or file) needs a free SHUNCHi login. The CV is then kept in the person's profile
     (users/<uid>/appdata/cv) so it can be opened again from any device. */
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
      ? bi("You are logged in. Your CV is saved to your profile when you download.", "আপনি লগইন করা আছেন। ডাউনলোড করলে সিভি আপনার প্রোফাইলে সেভ থাকবে।")
      : bi("Free login needed to download. Your CV is then saved to your profile.", "ডাউনলোড করতে ফ্রি লগইন লাগবে। এরপর সিভি আপনার প্রোফাইলে সেভ থাকবে।");
    updateStatus();
    checkSaved();
  }
  var savedChecked = false;
  function checkSaved() {
    var box = $("#cvb-saved"); if (!box) return;
    var a = A(); if (!a || !a.user || !isEmpty() || savedChecked) { box.hidden = true; return; }
    savedChecked = true;
    a.getAppData("cv").then(function (data) {
      if (!data || !data.p || !(data.p.name || data.summary)) { box.hidden = true; return; }
      box.hidden = false;
      box.innerHTML = '<span>' + bi("Your saved CV was found in your profile", "আপনার প্রোফাইলে সেভ করা সিভি পাওয়া গেছে") + (data.p.name ? ": <b>" + esc(data.p.name) + "</b>" : "") + '</span><button type="button" class="btn btn-primary btn-sm" data-act="loadprofile">' + L("Open it", "খুলুন") + "</button>";
    }, function () { box.hidden = true; });
  }
  function toProfile() {
    var a = A(); if (!a || !a.user) return Promise.reject(new Error("signed-out"));
    var data = JSON.parse(JSON.stringify(state)); if (data.p && data.p.photo && data.p.photo.length > 250000) data.p.photo = "";
    return a.saveAppData("cv", data);
  }
  function fromProfile() {
    var a = A(); if (!a || !a.user) return;
    a.getAppData("cv").then(function (data) {
      if (!data) { msg(L("No saved CV in your profile yet.", "প্রোফাইলে এখনো কোনো সিভি সেভ নেই।"), "err"); return; }
      var keep = { tpl: state.tpl, color: state.color, font: state.font, fs: state.fs, cvlang: state.cvlang };
      state = clean(data); for (var k in keep) state[k] = keep[k];
      save(); closeDrawer(); go(1); renderCV();
      var b = $("#cvb-saved"); if (b) b.hidden = true;
    }, function () { msg(L("Could not open it. Check your internet and try again.", "খোলা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।"), "err"); });
  }
  var waiting = false;
  function needLogin() {
    msg(L("Please log in or sign up (free) to download. Your CV will be saved to your profile.", "ডাউনলোড করতে লগইন বা সাইন আপ করুন (ফ্রি)। সিভি আপনার প্রোফাইলে সেভ থাকবে।"), "err");
    flushSave();
    var a = A(); if (a && a.open) a.open("login");
    waiting = true;
  }
  function withLogin(kind) {
    if (!state.p.name.trim()) { msg(L("Please add your name first (Your details).", "আগে আপনার নাম দিন (আপনার তথ্য)।"), "err"); return; }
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
    var old = document.title; document.title = state.p.name.trim() + " - CV";
    msg(L("Choose “Save as PDF” in the print window.", "প্রিন্ট উইন্ডোতে “Save as PDF” বেছে নিন।") + (saved ? " " + L("A copy is saved to your profile.", "একটি কপি আপনার প্রোফাইলে সেভ হয়েছে।") : " " + L("(Could not save to your profile this time.)", "(এইবার প্রোফাইলে সেভ করা যায়নি।)")), saved ? "ok" : "err");
    setTimeout(function () { window.print(); setTimeout(function () { document.title = old; }, 800); }, 60);
  }
  function doSaveFile(saved) {
    var blob = new Blob([JSON.stringify(state)], { type: "application/json" }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = ((state.p.name || "cv").trim().replace(/[^\w\-]+/g, "-") || "cv") + "-shunchi-cv.json";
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
    fr.onload = function () { try { state = clean(JSON.parse(fr.result)); closeDrawer(); changed(true); msg(L("File opened.", "ফাইল খোলা হয়েছে।"), "ok"); } catch (e) { msg(L("That is not a SHUNCHi CV file.", "এটি SHUNCHi সিভি ফাইল নয়।"), "err"); } };
    fr.readAsText(file);
  }

  /* ---- persistent header, mobile action bar, deep link ---- */
  function renderHead() {
    var panel = $("#cvb-top"); if (!panel || panel.querySelector(".cvb-head")) return;
    var h = document.createElement("div"); h.className = "cvb-head";
    h.innerHTML = '<span class="cvb-head-t">' + bi("CV Builder", "সিভি বিল্ডার") + '</span><button type="button" class="btn btn-primary cvb-head-dl" data-act="pdf">' + bi("Download PDF", "PDF ডাউনলোড") + "</button>";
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
  /* ?section=exp opens the tool with that section's drawer open (profile deep link). */
  function deepLink() {
    try {
      var q = new URLSearchParams(window.location.search);
      var sec = q.get("section");
      if (!sec) return;
      var sd = secDef(sec);
      if (!sd || sd.id !== sec) return;
      go(1);
      if (sec === "personal" || sec === "summary") { openDrawer(sec); return; }
      if (sd.key && state[sd.key] && state[sd.key].length) openDrawer(sec, 0);
      else { focusSec = sec; collapsed[sec] = false; renderBody(); }
    } catch (e) {}
  }

  /* ---------------------------------------------------------------- start */
  load();
  renderHead(); renderMbar(); renderTabs(); renderBody(); renderCV(); watchAuth(); deepLink();
  new MutationObserver(function () { renderBody(true); renderCV(); if (drawerSec) renderDrawer(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  window.__cvb = { state: function () { return state; }, go: go, render: renderCV, clean: clean, buildCV: buildCV };
})();
