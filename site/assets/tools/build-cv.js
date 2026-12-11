/* SHUNCHi CV Builder — concept rebuild (user-confirmed design).
   Content / Customize / Writing help. Concept rows, inline Personal form,
   right-panel / bottom-sheet drawer, 12 concept templates, teal chrome.
   Everything runs in the browser; nothing is uploaded except the profile
   copy saved on download (see the login gate below). Loaded only by
   apps/build-cv.html.
   Data model v2: 11 sections (personal, summary, exp, edu, skills, langs,
   certs, projects, interests, orgs, refs). v1 data is migrated on load,
   nothing is lost. */
(function () {
  "use strict";
  var KEY = "shunchi-cv-v2", KEY1 = "shunchi-cv-v1";
  var root = document.getElementById("cvb");
  if (!root) return;

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function isBn() { return document.documentElement.lang === "bn"; }
  function bi(en, bn) { return '<span class="en">' + esc(en) + '</span><span class="bn">' + esc(bn) + "</span>"; }
  function L(en, bn) { return isBn() ? bn : en; }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  /* Concept brand + templates. The 12 concept names (in concept order) are
     mapped onto the real template ids; each carries its signature accent.
     Picking a template also applies its accent (concept behaviour). */
  var TEAL = "#0c6b5d";
  var ACCENTS = ["#0c6b5d", "#1d4ed8", "#16242f", "#9333ea", "#b91c1c", "#9a3412", "#0369a1", "#713f12"];
  var TEMPLATES = [
    { id: "compact", en: "Modern", bn: "মডার্ন", accent: "#0c6b5d" },
    { id: "classic", en: "Classic", bn: "ক্লাসিক", accent: "#334155" },
    { id: "modern", en: "Sidebar", bn: "সাইডবার", accent: "#1d4ed8" },
    { id: "exec", en: "Executive", bn: "এক্সিকিউটিভ", accent: "#16242f" },
    { id: "minimal", en: "Minimal", bn: "মিনিমাল", accent: "#64748b" },
    { id: "creative", en: "Creative", bn: "ক্রিয়েটিভ", accent: "#9333ea" },
    { id: "banner", en: "Professional", bn: "প্রফেশনাল", accent: "#0369a1" },
    { id: "elegant", en: "Elegant", bn: "এলিগ্যান্ট", accent: "#9a3412" },
    { id: "bold", en: "Bold", bn: "বোল্ড", accent: "#b91c1c" },
    { id: "timeline", en: "Compact", bn: "কমপ্যাক্ট", accent: "#0f766e" },
    { id: "right", en: "Contemporary", bn: "কনটেম্পোরারি", accent: "#0c6b5d" },
    { id: "tech", en: "Traditional", bn: "ট্র্যাডিশনাল", accent: "#713f12" }
  ];
  function tplDef(id) { for (var i = 0; i < TEMPLATES.length; i++) if (TEMPLATES[i].id === id) return TEMPLATES[i]; return TEMPLATES[0]; }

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
  var WEAK_OPENERS = [
    ["was responsible for", "Led"], ["responsible for", "Led"], ["helped with", "Supported"],
    ["helped", "Supported"], ["worked on", "Delivered"], ["was in charge of", "Managed"],
    ["in charge of", "Managed"], ["did", "Completed"]
  ];
  /* Teal line icons for the section tiles (24px viewBox, stroke only). */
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

  /* Section registry — single source of truth. Order is CV order. */
  var SECTIONS = [
    { id: "personal", en: "Personal details", bn: "ব্যক্তিগত তথ্য", icon: "person", key: null, kind: "personal" },
    { id: "summary", en: "Professional Summary", bn: "পেশাগত সারসংক্ষেপ", icon: "doc", key: null, kind: "summary" },
    { id: "exp", en: "Experience", bn: "অভিজ্ঞতা", icon: "briefcase", key: "exp", kind: "exp" },
    { id: "edu", en: "Education", bn: "শিক্ষা", icon: "grad", key: "edu", kind: "edu" },
    { id: "skills", en: "Skills", bn: "দক্ষতা", icon: "sparkles", key: "skillGroups", kind: "skillGroups" },
    { id: "langs", en: "Languages", bn: "ভাষা", icon: "globe", key: "langs", kind: "langs" },
    { id: "certs", en: "Certificates", bn: "সনদ", icon: "medal", key: "certs", kind: "certs" },
    { id: "projects", en: "Projects", bn: "প্রজেক্ট", icon: "folder", key: "projects", kind: "projects" },
    { id: "interests", en: "Interests", bn: "আগ্রহ", icon: "heart", key: "interests", kind: "interests" },
    { id: "orgs", en: "Organisations", bn: "সংগঠন", icon: "people", key: "orgs", kind: "orgs" },
    { id: "refs", en: "References", bn: "রেফারেন্স", icon: "idcard", key: "refs", kind: "refs" }
  ];
  function secDef(id) { for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i].id === id) return SECTIONS[i]; return SECTIONS[0]; }
  /* Right-hand count/status on a section row. */
  function countLabel(id) {
    var n = secCount(id);
    if (id === "personal") return n ? L("Added", "যুক্ত") : L("Empty", "খালি");
    if (id === "summary") return state.summary.trim() ? (wordCount(state.summary) + " " + L("words", "শব্দ")) : L("Empty", "খালি");
    if (!n) return L("Empty", "খালি");
    if (id === "exp") return n + " " + L(n === 1 ? "job" : "jobs", "টি চাকরি");
    if (id === "skills") return n + " " + L(n === 1 ? "group" : "groups", "টি গ্রুপ");
    if (id === "langs") return n + " " + L(n === 1 ? "language" : "languages", "টি ভাষা");
    return n + " " + L(n === 1 ? "entry" : "entries", "টি");
  }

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

  function blank() { return { v: 2, tpl: "compact", color: TEAL, fs: "m", lang: "en", font: "sans", cvlang: "en", p: { name: "", title: "", email: "", phone: "", city: "", photo: "" }, summary: "", exp: [], edu: [], skillGroups: [], langs: [], certs: [], projects: [], interests: [], orgs: [], refs: [], secShow: {} }; }
  /* Fictional sample person. Never replace with a real person's data. */
  var SAMPLE = { v: 2, tpl: "compact", color: TEAL, fs: "m", lang: "en", font: "sans", cvlang: "en",
    p: { name: "Rahim Uddin", title: "Sales Executive", email: "rahim@example.com", phone: "01712-345678", city: "Dhaka, Bangladesh", photo: "" },
    summary: "Results-driven sales executive with 4 years of experience in retail and distribution. Grew regional sales by 28% in 12 months and built long-term customer relationships.",
    exp: [{ role: "Sales Executive", company: "ABC Trading Ltd.", place: "Dhaka", from: "Jan 2022", to: "Present", current: true, link: "", desc: "Handle wholesale clients and daily sales. Manage orders, payments and delivery follow-up." },
      { role: "Sales Assistant", company: "Rahim Store", place: "Dhaka", from: "Jun 2020", to: "Dec 2021", current: false, link: "", desc: "Helped customers, kept stock records and prepared daily sales reports." }],
    edu: [{ degree: "BBA, Marketing", school: "University of Dhaka", from: "2016", to: "2020", link: "", desc: "" }],
    skillGroups: [{ name: "Sales", items: "Customer service, Negotiation, Order management", level: "advanced" }, { name: "Tools", items: "Excel, POS software, WhatsApp Business", level: "intermediate" }],
    langs: [{ name: "Bangla", level: "native" }, { name: "English", level: "fluent" }],
    certs: [], projects: [], interests: [], orgs: [], refs: [],
    secShow: { personal: true, summary: true, exp: true, edu: true, skills: true, langs: true, certs: false, projects: false, interests: false, orgs: false, refs: false } };
  var state = blank();
  /* Tab index: 0 Content, 1 Customize, 2 Writing help. */
  var step = 0;
  var personalOpen = false;
  /* Drawer state. drawerDraft holds the entry being edited/added (a copy);
     it is committed only on Add/Save, so Cancel discards it. */
  var drawerSec = null, drawerIdx = -1, drawerDraft = null, drawerAddSec = false, drawerErr = "";
  var pendingFocusK = null;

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
  /* Draft-bound fields (drawer). data-kd="<entry key>" — drafts are copies of
     an entry; they are committed to state only on Add/Save, never on input. */
  function draftGet(k) { return drawerDraft && drawerDraft.data ? drawerDraft.data[k] : ""; }
  function draftSet(k, v) { if (drawerDraft) drawerDraft.data[k] = v; }
  function dfld(k, label, ph, ta, opts) {
    var val = draftGet(k), rows = (opts && opts.rows) ? opts.rows : 3, type = (opts && opts.type) ? opts.type : "text";
    if (ta) return '<label class="cvb-f"><span>' + esc(label) + '</span><textarea rows="' + rows + '" data-kd="' + k + '" placeholder="' + esc(ph || "") + '">' + esc(val) + '</textarea></label>';
    return '<label class="cvb-f"><span>' + esc(label) + '</span><input data-kd="' + k + '" type="' + type + '" placeholder="' + esc(ph || "") + '" value="' + esc(val) + '"></label>';
  }
  function dselFld(k, label, opts, vals) {
    var cur = draftGet(k), h = '<label class="cvb-f"><span>' + esc(label) + '</span><select data-kd="' + k + '">';
    for (var i = 0; i < opts.length; i++) h += '<option value="' + esc(vals[i]) + '"' + (vals[i] === cur ? ' selected' : "") + '>' + esc(opts[i]) + "</option>";
    return h + "</select></label>";
  }
  function dseg(k, label, opts, vals) {
    var cur = draftGet(k) || "", h = '<div class="cvb-f"><span>' + esc(label) + '</span><div class="cvb-seg" role="group">';
    for (var i = 0; i < opts.length; i++) h += '<button type="button" class="cvb-seg-b' + (vals[i] === cur ? ' on' : "") + '" data-act="seg" data-kd="' + k + '" data-v="' + esc(vals[i]) + '">' + esc(opts[i]) + "</button>";
    return h + "</div></div>";
  }

  var TABS = [
    { id: "content", en: "Content", bn: "কনটেন্ট" },
    { id: "customize", en: "Customize", bn: "কাস্টমাইজ" },
    { id: "ai", en: "Writing help", bn: "লেখার সাহায্য" }
  ];
  function renderTabs() {
    var s = "", i;
    for (i = 0; i < TABS.length; i++) s += '<button type="button" class="cvb-tab' + (i === step ? " on" : "") + '" data-act="tab" data-step="' + i + '" aria-current="' + (i === step ? "true" : "false") + '">' + bi(TABS[i].en, TABS[i].bn) + "</button>";
    var el = $("#cvb-steps");
    if (el) el.innerHTML = s;
    var bar = $("#cvb-bar");
    if (bar) bar.style.display = "none";
    var barWrap = document.querySelector(".cvb-bar-wrap");
    if (barWrap) barWrap.style.display = "none";
  }
  function go(i) {
    step = i;
    if (step === 0) setView("edit");
    renderTabs(); renderBody(); fitMinis(); fit();
  }
  function renderBody(keepFocus) {
    var body = $("#cvb-body"), k = null;
    if (keepFocus && document.activeElement && document.activeElement.getAttribute) k = document.activeElement.getAttribute("data-k");
    if (!body) return;
    body.innerHTML = step === 1 ? customizePane() : step === 2 ? aiPane() : contentPane();
    if (k) { var el = body.querySelector('[data-k="' + k + '"]'); if (el && el.focus) el.focus(); }
    counter();
    fitMinis();
  }
  function counter() {
    $$(".cvb-sc").forEach(function (el) { el.textContent = wordCount(state.summary) + " " + L("words", "শব্দ"); });
  }

  function contentPane() {
    var h = '<h2 class="cvb-h">' + bi("Sections", "সেকশনসমূহ") + "</h2>";
    h += '<p class="cvb-tip">' + bi("Tap any section to add or edit details.", "যেকোনো সেকশনে ট্যাপ করলেই ডিটেইল যোগ বা এডিট করা যাবে।") + "</p>";
    h += '<div class="cvb-sec-list">';
    SECTIONS.forEach(function (sec) {
      if (state.secShow[sec.id] === false) return;
      h += secRow(sec);
      if (sec.id === "personal" && personalOpen) h += personalForm();
    });
    h += "</div>";
    h += '<button type="button" class="cvb-addsec" data-act="addsec">+ ' + bi("Add section", "সেকশন যোগ করুন") + "</button>";
    h += '<div id="cvb-saved" class="cvb-saved" hidden></div>';
    h += '<div class="cvb-status" role="status"></div>';
    h += '<p class="cvb-lognote" id="cvb-lognote"></p>';
    h += '<div class="cvb-data"><button type="button" data-act="savefile">' + bi("Save to a file", "ফাইলে সংরক্ষণ") + "</button>";
    h += '<button type="button" data-act="loadfile">' + bi("Open a saved file", "সংরক্ষিত ফাইল খুলুন") + "</button>";
    h += '<button type="button" data-act="sample">' + bi("Fill with an example", "উদাহরণ দিয়ে পূরণ") + "</button>";
    h += '<button type="button" class="cvb-quiet" data-act="clear">' + bi("Start over", "নতুন করে শুরু") + "</button></div>";
    h += '<input type="file" id="cvb-file" accept="application/json,.json" hidden>';
    h += '<p class="cvb-priv">' + bi("Your CV is built on this device. When you download it, a copy is saved to your SHUNCHi profile, so you can open it again any time from My account.", "আপনার সিভি এই ডিভাইসেই তৈরি হয়। ডাউনলোড করলে আপনার SHUNCHi প্রোফাইলে একটি কপি সংরক্ষিত হয়, যাতে My account থেকে যেকোনো সময় আবার খুলতে পারেন।") + "</p>";
    return h;
  }
  function secRow(sec) {
    var open = sec.id === "personal" && personalOpen;
    return '<button type="button" class="cvb-sec-row' + (open ? " open" : "") + '" data-act="sec-row" data-sec="' + sec.id + '" aria-expanded="' + (open ? "true" : "false") + '">'
      + '<span class="cvb-sec-grip" aria-hidden="true">⋮⋮</span>'
      + '<span class="cvb-sec-tile">' + iconSvg(sec.icon) + "</span>"
      + '<span class="cvb-sec-name">' + bi(sec.en, sec.bn) + "</span>"
      + '<span class="cvb-sec-count">' + esc(countLabel(sec.id)) + "</span>"
      + '<span class="cvb-sec-chev" aria-hidden="true">›</span></button>';
  }
  function personalForm() {
    var p = state.p, h = '<div class="cvb-inline-form" data-open="personal">';
    if (p.photo) h += '<div class="cvb-ph"><img src="' + esc(p.photo) + '" alt=""><button type="button" data-act="nophoto">' + bi("Remove photo", "ছবি সরান") + "</button></div>";
    else h += '<div class="cvb-ph"><label class="cvb-addphoto"><span>+ ' + bi("Add photo (optional)", "ছবি যোগ করুন (ঐচ্ছিক)") + '</span><input type="file" id="cvb-photo" accept="image/*" hidden></label></div>';
    h += fld("p.name", "Full name", "পুরো নাম", "Your name", "আপনার নাম");
    h += fld("p.title", "Job title", "পদের নাম", "Sales Executive", "সেলস এক্সিকিউটিভ");
    h += '<div class="cvb-grid">' + fld("p.email", "Email", "ইমেইল", "name@example.com", "name@example.com") + fld("p.phone", "Phone", "ফোন", "01XXX-XXXXXX", "01XXX-XXXXXX") + "</div>";
    h += fld("p.city", "Location", "ঠিকানা", "Dhaka, Bangladesh", "ঢাকা, বাংলাদেশ");
    h += fld("summary", "Summary", "সারসংক্ষেপ", "2–3 lines about yourself.", "নিজের সম্পর্কে ২–৩ লাইন লিখুন।", { ta: true });
    h += '<div class="cvb-count cvb-sc"></div>';
    h += "</div>";
    return h;
  }

  function miniFor(t) {
    try {
      var x = SAMPLE_VIEW(); x.tpl = t.id; x.color = t.accent;
      var h = buildCV(clean(x), false).replace(/ id="[^"]*"/g, "");
      return '<span class="cvb-mini"><span class="cvb-mini-in">' + h + "</span></span>";
    } catch (e) { return thumb(t.id); }
  }
  function tplName(t) { return bi(t.en, t.bn); }
  function customizePane() {
    var h = '<h2 class="cvb-h">' + bi("Templates", "টেমপ্লেটসমূহ") + "</h2>";
    h += '<p class="cvb-tip">' + bi("Tap a template and the preview changes instantly.", "১২টা টেমপ্লেটই পুরোপুরি দেখা যাচ্ছে — পছন্দেরটাতে ট্যাপ করলেই প্রিভিউ বদলে যাবে।") + "</p>";
    h += '<div class="cvb-tpl" role="group" aria-label="Templates">';
    TEMPLATES.forEach(function (t) {
      var on = state.tpl === t.id;
      h += '<button type="button" class="cvb-tpl-btn' + (on ? " on" : "") + '" data-act="tpl" data-v="' + t.id + '" aria-pressed="' + (on ? "true" : "false") + '">'
        + miniFor(t)
        + '<span class="cvb-tpl-tick" aria-hidden="true">✓</span>'
        + '<span class="cvb-tpl-name">' + tplName(t) + "</span></button>";
    });
    h += "</div>";
    h += '<div class="cvb-cust-h">' + bi("ACCENT COLOUR", "অ্যাকসেন্ট রঙ") + "</div>";
    h += '<div class="cvb-acc" role="group" aria-label="Accent colour">';
    ACCENTS.forEach(function (c) {
      var on = state.color === c;
      h += '<button type="button" class="cvb-acc-sw' + (on ? " on" : "") + '" data-act="color" data-v="' + c + '" style="background:' + c + '" aria-pressed="' + (on ? "true" : "false") + '" aria-label="' + c + '"></button>';
    });
    h += "</div>";
    h += '<div class="cvb-cust-h">' + bi("SPACING", "স্পেসিং") + "</div>";
    h += '<div class="cvb-seg cvb-spc" role="group" aria-label="Spacing">';
    [["s", "Compact", "কমপ্যাক্ট"], ["m", "Comfortable", "স্বাভাবিক"], ["l", "Roomy", "ঢিলা"]].forEach(function (o) {
      h += '<button type="button" class="cvb-seg-b' + (state.fs === o[0] ? " on" : "") + '" data-act="fs" data-v="' + o[0] + '">' + bi(o[1], o[2]) + "</button>";
    });
    h += "</div>";
    return h;
  }
  var EXAMPLE_SUMMARY = "Results-driven sales executive with 4 years of experience in retail and distribution. Grew regional sales by 28% in 12 months and built long-term customer relationships.";
  function aiPane() {
    var h = '<h2 class="cvb-h">' + bi("Writing help", "লেখার সাহায্য") + "</h2>";
    h += '<p class="cvb-tip">' + bi("Small things that make a CV read stronger.", "ছোট কিছু অভ্যাসে সিভি আরও শক্তিশালী হয়।") + "</p>";
    h += '<div class="cvb-tips">';
    var tips = [
      ["Start with the result", "ফলাফল দিয়ে শুরু করুন", "“Increased online sales by 32% in six months” reads stronger than a list of duties."],
      ["Keep it to one page", "এক পাতায় রাখুন", "A short CV gets read. Cut anything a hiring manager would not ask about."],
      ["Match the job post", "চাকরির বিজ্ঞপ্তির সঙ্গে মিলান", "Use the same words the job post uses — skills, tools, and job titles."]
    ];
    tips.forEach(function (t) {
      h += '<div class="cvb-tip-row"><b>' + bi(t[0], t[1]) + "</b><span>" + esc(t[2]) + "</span></div>";
    });
    h += "</div>";
    h += '<button type="button" class="cvb-addsec" data-act="ex-summary">' + bi("Use an example summary", "উদাহরণ সারসংক্ষেপ ব্যবহার করুন") + "</button>";
    return h;
  }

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
  /* Drawer subtitles and Add labels (concept wording). */
  var DRAWER_SUB = {
    summary: ["Write 2–3 lines about yourself.", "নিজের সম্পর্কে ২–৩ লাইন লিখুন।"],
    exp: ["Add a new job.", "নতুন কাজের অভিজ্ঞতা যোগ করুন।"],
    edu: ["Add new education.", "নতুন শিক্ষাগত যোগ্যতা যোগ করুন।"],
    skills: ["Grouping skills makes your CV easier to read.", "স্কিলগুলো গ্রুপ করে সাজালে সিভি পড়তে সহজ হয়।"],
    langs: ["Add a language.", "ভাষা যোগ করুন।"],
    certs: ["Add a certificate.", "সনদ যোগ করুন।"],
    projects: ["Add a project.", "প্রজেক্ট যোগ করুন।"],
    interests: ["Add an interest.", "আগ্রহ যোগ করুন।"],
    orgs: ["Add an organisation.", "সংগঠন যোগ করুন।"],
    refs: ["Add a reference.", "রেফারেন্স যোগ করুন।"]
  };
  function drawerSub(secId) { var s = DRAWER_SUB[secId]; return s ? bi(s[0], s[1]) : ""; }
  function listOf(k) { return state[k] || []; }
  var ADD_LABEL = {
    exp: ["Add experience", "অভিজ্ঞতা যোগ করুন"],
    edu: ["Add education", "শিক্ষা যোগ করুন"],
    skills: ["Add group", "গ্রুপ যোগ করুন"],
    langs: ["Add language", "ভাষা যোগ করুন"],
    certs: ["Add certificate", "সনদ যোগ করুন"],
    projects: ["Add project", "প্রজেক্ট যোগ করুন"],
    interests: ["Add interest", "আগ্রহ যোগ করুন"],
    orgs: ["Add organisation", "সংগঠন যোগ করুন"],
    refs: ["Add reference", "রেফারেন্স যোগ করুন"]
  };
  function addLabel(secId) { var a = ADD_LABEL[secId]; return a ? bi(a[0], a[1]) : bi("Add", "যোগ করুন"); }
  /* Returns HTML: user-data branches are escaped here, the langs branch is
     bi() span HTML. Callers must insert it raw (no esc()). */
  function rowSub(id, e) {
    if (!e) return "";
    if (id === "exp") return esc(e.company || "");
    if (id === "edu") return esc(e.school || "");
    if (id === "skills") { var n = (e.items || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean).length; return n ? n + " " + L(n === 1 ? "skill" : "skills", "টি স্কিল") : ""; }
    if (id === "langs") { var enLv = CVTXT.en.lv[e.level], bnLv = CVTXT.bn.lv[e.level]; return (enLv && bnLv) ? bi(enLv, bnLv) : esc(e.level || ""); }
    if (id === "certs") return [e.issuer, e.year].filter(Boolean).map(esc).join(" · ");
    if (id === "projects") return esc(e.sub || "");
    if (id === "interests") return esc(e.desc || "");
    if (id === "orgs") return esc(e.position || "");
    if (id === "refs") return [e.job, e.org].filter(Boolean).map(esc).join(" · ");
    return "";
  }
  function visRow(secId) {
    var shown = state.secShow[secId] !== false;
    return '<label class="cvb-vis"><input type="checkbox" class="cvb-vis-cb" data-sec="' + secId + '"' + (shown ? " checked" : "") + '><span>' + bi("Show on CV", "সিভিতে দেখান") + "</span></label>";
  }
  function dhelperRow(sk) {
    return '<div class="cvb-hrow"><button type="button" class="cvb-hbtn" data-act="helper" data-kd="' + sk + '" data-h="shorter">' + L("Shorter", "ছোট করুন") + '</button><button type="button" class="cvb-hbtn" data-act="helper" data-kd="' + sk + '" data-h="stronger">' + L("Stronger", "শক্তিশালী") + '</button><button type="button" class="cvb-hbtn" data-act="helper" data-kd="' + sk + '" data-h="check">' + L("Basic check", "বেসিক চেক") + '</button><div class="cvb-hmsg" data-hmsg="kd.' + sk + '"></div></div>';
  }
  function skillPills() {
    var items = (draftGet("items") || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean);
    var h = '<div class="cvb-f"><span>' + L("Skills", "দক্ষতা") + '</span><div class="cvb-skillin"><input type="text" class="cvb-skill-input" placeholder="' + esc(L("Type a skill, press Enter", "একটি স্কিল লিখে Enter চাপুন")) + '"><button type="button" class="cvb-skill-add" data-act="skill-add">' + L("Add", "যোগ করুন") + "</button></div>";
    h += '<div class="cvb-pills">';
    items.forEach(function (s) { h += '<span class="cvb-pill">' + esc(s) + '<button type="button" data-act="skill-del" data-v="' + esc(s) + '" aria-label="' + esc(L("Remove", "সরান")) + '">×</button></span>'; });
    h += "</div></div>";
    return h;
  }
  function addSkillFromInput(input) {
    var v = input ? input.value.trim() : "";
    if (!v || !drawerDraft) return;
    var cur = draftGet("items") || "";
    drawerDraft.data.items = (cur ? cur + ", " : "") + v;
    renderDrawer();
    var el = root.querySelector(".cvb-skill-input"); if (el && el.focus) el.focus();
  }
  function drawerFields(secId) {
    if (secId === "summary") {
      return fld("summary", "Summary", "সারসংক্ষেপ", "2–3 lines about yourself. What work do you do best?", "নিজের সম্পর্কে ২–৩ লাইন লিখুন। আপনি কোন কাজটা সবচেয়ে ভালো করেন?", { ta: true })
        + '<div class="cvb-count cvb-sc"></div>'
        + '<div class="cvb-hrow"><button type="button" class="cvb-hbtn" data-act="helper" data-k="summary" data-sk="summary" data-h="shorter">' + L("Shorter", "ছোট করুন") + '</button><button type="button" class="cvb-hbtn" data-act="helper" data-k="summary" data-sk="summary" data-h="stronger">' + L("Stronger", "শক্তিশালী") + '</button><button type="button" class="cvb-hbtn" data-act="helper" data-k="summary" data-sk="summary" data-h="check">' + L("Basic check", "বেসিক চেক") + '</button><div class="cvb-hmsg" data-hmsg="summary"></div></div>';
    }
    if (secId === "exp") return dfld("role", L("Job title", "পদের নাম"), L("Sales Executive", "সেলস এক্সিকিউটিভ"))
      + dfld("company", L("Company", "কোম্পানি"), L("ABC Trading Ltd.", "এবিসি ট্রেডিং লি."))
      + '<div class="cvb-grid">' + dfld("place", L("Place", "স্থান"), L("Dhaka", "ঢাকা")) + dfld("from", L("From", "শুরু"), L("Jan 2022", "জানু ২০২২")) + "</div>"
      + '<div class="cvb-grid">' + dfld("to", L("To", "শেষ"), L("Present", "বর্তমান")) + dfld("link", L("Website (optional)", "ওয়েবসাইট (ঐচ্ছিক)"), "https://") + "</div>"
      + '<label class="cvb-check"><input type="checkbox" data-kd="current"' + (draftGet("current") ? " checked" : "") + '><span>' + L("I currently work here", "আমি এখনও এখানে কাজ করছি") + "</span></label>"
      + dfld("desc", L("What you did", "আপনি যা করেছেন"), L("What did you do? What was the result?", "আপনি কী করেছেন? ফলাফল কী ছিল?"), true, { rows: 4 })
      + dhelperRow("desc");
    if (secId === "edu") return dfld("degree", L("Degree or course", "ডিগ্রি বা কোর্স"), L("BBA, Marketing", "বিবিএ, মার্কেটিং"))
      + dfld("school", L("Institution", "প্রতিষ্ঠান"), L("University of Dhaka", "ঢাকা বিশ্ববিদ্যালয়"))
      + '<div class="cvb-grid">' + dfld("from", L("From", "শুরু"), "2016") + dfld("to", L("To", "শেষ"), "2020") + "</div>"
      + dfld("link", L("Website (optional)", "ওয়েবসাইট (ঐচ্ছিক)"), "https://")
      + dfld("desc", L("Notes (optional)", "নোট (ঐচ্ছিক)"), "", true);
    if (secId === "skills") return dfld("name", L("Group name", "গ্রুপের নাম"), L("Sales", "সেলস"))
      + skillPills()
      + dseg("level", L("Level", "স্তর"), [L("Beginner", "শুরুর"), L("Intermediate", "মাঝারি"), L("Advanced", "উন্নত")], ["basic", "intermediate", "advanced"]);
    if (secId === "langs") return dfld("name", L("Language", "ভাষা"), L("English", "ইংরেজি"))
      + dselFld("level", L("Level", "স্তর"), isBn() ? ["মাতৃভাষা", "সাবলীল", "ভালো", "প্রাথমিক"] : ["Native", "Fluent", "Good", "Basic"], ["native", "fluent", "good", "basic"]);
    if (secId === "certs") return dfld("title", L("Title", "শিরোনাম"), L("Digital Marketing Certificate", "ডিজিটাল মার্কেটিং সার্টিফিকেট"))
      + dfld("issuer", L("Issuer", "প্রদানকারী"), L("Google", "গুগল"))
      + '<div class="cvb-grid">' + dfld("year", L("Year", "সাল"), "2024") + dfld("link", L("Link (optional)", "লিংক (ঐচ্ছিক)"), "https://") + "</div>";
    if (secId === "projects") return dfld("title", L("Title", "শিরোনাম"), L("Online shop setup", "অনলাইন শপ সেটআপ"))
      + dfld("sub", L("Short description", "সংক্ষিপ্ত বর্ণনা"), L("One line about the project.", "প্রজেক্ট সম্পর্কে এক লাইন।"))
      + dfld("link", L("Link (optional)", "লিংক (ঐচ্ছিক)"), "https://")
      + dfld("desc", L("Details (optional)", "বিস্তারিত (ঐচ্ছিক)"), "", true)
      + dhelperRow("desc");
    if (secId === "interests") return dfld("name", L("Interest", "আগ্রহ"), L("Cricket", "ক্রিকেট"))
      + dfld("desc", L("Details (optional)", "বিস্তারিত (ঐচ্ছিক)"), "", true);
    if (secId === "orgs") return dfld("name", L("Organisation", "সংগঠন"), L("Rotary Club", "রোটারি ক্লাব"))
      + dfld("position", L("Position", "পদ"), L("Member", "সদস্য"))
      + '<div class="cvb-grid">' + dfld("from", L("From", "শুরু"), "2020") + dfld("to", L("To", "শেষ"), L("Present", "বর্তমান")) + "</div>"
      + dfld("desc", L("Details (optional)", "বিস্তারিত (ঐচ্ছিক)"), "", true);
    if (secId === "refs") return dfld("name", L("Name", "নাম"), L("Karim Uddin", "করিম উদ্দিন"))
      + dfld("job", L("Job title", "পদ"), L("Manager", "ম্যানেজার"))
      + dfld("org", L("Organisation", "প্রতিষ্ঠান"), L("ABC Trading Ltd.", "এবিসি ট্রেডিং লি."))
      + '<div class="cvb-grid">' + dfld("phone", L("Phone", "ফোন"), "01XXX-XXXXXX") + dfld("email", L("Email", "ইমেইল"), "name@example.com") + "</div>";
    return "";
  }
  /* Returns HTML: addLabel is bi() span HTML; the edit branch escapes the
     user-data row title here. Callers must insert it raw (no esc()). */
  function drawerFormLabel(secId) {
    if (!drawerDraft || drawerDraft.idx < 0) return addLabel(secId);
    return L("Edit", "সম্পাদনা") + ": " + esc(rowTitle(secId, drawerDraft.data));
  }
  function drawerEntryList(secId) {
    var def = secDef(secId), key = def.key, list = listOf(key);
    if (!list.length) return '<div class="cvb-dlist-empty">' + bi("Nothing added yet.", "এখনও কিছু যোগ করা হয়নি।") + "</div>";
    var h = '<div class="cvb-dlist"><div class="cvb-dlist-h">' + bi(def.en, def.bn) + " · " + list.length + "</div>";
    list.forEach(function (e, i) {
      var sub = rowSub(secId, e);
      h += '<div class="cvb-drow' + (drawerDraft && drawerDraft.idx === i ? " on" : "") + '"><button type="button" class="cvb-drow-b" data-act="entry-pick" data-i="' + i + '"><span class="cvb-drow-t">' + esc(rowTitle(secId, e)) + "</span>" + (sub ? '<span class="cvb-drow-s">' + sub + "</span>" : "") + '</button><button type="button" class="cvb-drow-del" data-act="entry-del" data-i="' + i + '" aria-label="' + esc(L("Delete", "মুছুন")) + '">✕</button></div>';
    });
    h += "</div>";
    return h;
  }
  function drawerMoveRow(secId) {
    var def = secDef(secId), key = def.key, list = listOf(key), i = drawerDraft ? drawerDraft.idx : -1;
    if (i < 0) return "";
    var h = "";
    if (list.length >= 2) {
      h += '<div class="cvb-dmove">';
      if (i > 0) h += '<button type="button" class="cvb-btn ghost" data-act="drawer-move" data-d="-1">↑ ' + L("Move up", "উপরে নিন") + "</button>";
      if (i < list.length - 1) h += '<button type="button" class="cvb-btn ghost" data-act="drawer-move" data-d="1">↓ ' + L("Move down", "নিচে নিন") + "</button>";
      h += "</div>";
    }
    h += '<button type="button" class="cvb-btn danger" data-act="drawer-del">' + L("Delete this entry", "এই এন্ট্রিটি মুছুন") + "</button>";
    return h;
  }
  function drawerValidate(secId, d) {
    if (secId === "exp" && (!d.role || !d.company)) return bi("Add a job title and company.", "টাইটেল আর কোম্পানির নাম দিন।");
    if (secId === "edu" && (!d.degree || !d.school)) return bi("Add a degree and institution.", "টাইটেল আর প্রতিষ্ঠানের নাম দিন।");
    if (secId === "skills" && (!d.name || !(d.items || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean).length)) return bi("Add a group name and at least one skill.", "গ্রুপের নাম আর অন্তত একটা স্কিল দিন।");
    if (secId === "langs" && !d.name) return bi("Add a language name.", "ভাষার নাম দিন।");
    if (secId === "certs" && !d.title) return bi("Add a certificate title.", "সনদের শিরোনাম দিন।");
    if (secId === "projects" && !d.title) return bi("Add a project title.", "প্রজেক্টের শিরোনাম দিন।");
    if (secId === "interests" && !d.name) return bi("Add an interest.", "আগ্রহের নাম দিন।");
    if (secId === "orgs" && !d.name) return bi("Add an organisation name.", "সংগঠনের নাম দিন।");
    if (secId === "refs" && !d.name) return bi("Add a name.", "নামের জায়গায় নাম দিন।");
    return "";
  }
  function openDrawer(secId, idx, keepDraft) {
    var savedDraft = keepDraft ? drawerDraft : null;
    closeDrawer();
    var def = secDef(secId);
    drawerSec = secId;
    drawerIdx = (idx === undefined ? -1 : idx);
    if (!keepDraft) {
      drawerErr = "";
      var key = def.key;
      if (key) {
        var list = listOf(key);
        var base = drawerIdx >= 0 && list[drawerIdx] ? JSON.parse(JSON.stringify(list[drawerIdx])) : JSON.parse(JSON.stringify(EMPTY[key] || {}));
        if (secId === "skills" && drawerIdx < 0 && !base.level) base.level = "intermediate";
        drawerDraft = { secId: secId, idx: drawerIdx, data: base };
      } else drawerDraft = null;
    } else if (savedDraft) drawerDraft = savedDraft;
    var title = bi(def.en, def.bn), sub = drawerSub(secId);
    var h = '<div class="cvb-drawer-handle" aria-hidden="true"></div>';
    h += '<div class="cvb-drawer-head"><div class="cvb-drawer-t"><h3>' + title + "</h3>" + (sub ? "<p>" + sub + "</p>" : "") + '</div><button type="button" class="cvb-drawer-x" data-act="drawer-close" aria-label="' + esc(L("Close", "বন্ধ করুন")) + '">✕</button></div>';
    h += '<div class="cvb-drawer-body">';
    if (secId === "summary") {
      h += visRow(secId) + drawerFields(secId);
    } else {
      h += visRow(secId);
      h += drawerEntryList(secId);
      h += '<div class="cvb-dform-h"><span>' + drawerFormLabel(secId) + "</span>";
      if (drawerDraft && drawerDraft.idx >= 0) h += '<button type="button" class="cvb-dnew" data-act="drawer-new">+ ' + bi("New", "নতুন") + "</button>";
      h += "</div>";
      h += drawerFields(secId);
      if (drawerDraft && drawerDraft.idx >= 0) h += drawerMoveRow(secId);
    }
    h += "</div>";
    h += '<div class="cvb-drawer-err" role="alert">' + drawerErr + "</div>";
    h += '<div class="cvb-drawer-foot">';
    if (secId === "summary") {
      h += '<button type="button" class="cvb-btn ghost" data-act="drawer-close">' + L("Cancel", "বাতিল") + '</button><button type="button" class="cvb-btn primary" data-act="drawer-done">' + L("Done", "সম্পন্ন") + "</button>";
    } else {
      var isNew = !drawerDraft || drawerDraft.idx < 0;
      h += '<button type="button" class="cvb-btn ghost" data-act="drawer-close">' + L("Cancel", "বাতিল") + '</button><button type="button" class="cvb-btn primary" data-act="drawer-add">' + (isNew ? addLabel(secId) : L("Save", "সেভ করুন")) + "</button>";
    }
    h += "</div>";
    var dr = document.createElement("div");
    dr.className = "cvb-drawer";
    dr.setAttribute("role", "dialog");
    dr.setAttribute("aria-modal", "true");
    dr.innerHTML = h;
    var scrim = document.createElement("div");
    scrim.className = "cvb-scrim";
    scrim.setAttribute("data-act", "drawer-close");
    root.appendChild(scrim);
    root.appendChild(dr);
    if (window.innerWidth > 900) { var first = dr.querySelector("[data-kd], [data-k], input, textarea, select"); if (first && first.focus) first.focus(); }
    counter();
    return dr;
  }
  function renderDrawer() {
    if (drawerAddSec) { openAddSec(); return; }
    if (!drawerSec) return;
    openDrawer(drawerSec, drawerIdx, true);
  }
  function closeDrawer() {
    drawerSec = null; drawerIdx = -1; drawerDraft = null; drawerAddSec = false;
    var d = root.querySelector(".cvb-drawer"); if (d) d.remove();
    var s = root.querySelector(".cvb-scrim"); if (s) s.remove();
  }
  function openAddSec() {
    closeDrawer();
    drawerAddSec = true;
    drawerSec = null;
    var hidden = SECTIONS.filter(function (s) { return state.secShow[s.id] === false; });
    var h = '<div class="cvb-drawer-handle" aria-hidden="true"></div>';
    h += '<div class="cvb-drawer-head"><div class="cvb-drawer-t"><h3>' + bi("Add section", "সেকশন যোগ করুন") + "</h3><p>" + bi("Add a new section to your CV.", "সিভিতে নতুন সেকশন যোগ করুন।") + '</p></div><button type="button" class="cvb-drawer-x" data-act="drawer-close" aria-label="' + esc(L("Close", "বন্ধ করুন")) + '">✕</button></div>';
    h += '<div class="cvb-drawer-body">';
    if (!hidden.length) h += '<p class="cvb-addsec-done">' + bi("All sections are already added.", "সব সেকশনই যোগ করা হয়ে গেছে।") + "</p>";
    else hidden.forEach(function (s) {
      h += '<button type="button" class="cvb-addsec-row" data-act="addsec-pick" data-sec="' + s.id + '"><span class="cvb-sec-tile">' + iconSvg(s.icon) + '</span><span class="cvb-sec-name">' + bi(s.en, s.bn) + '</span><span class="cvb-sec-plus" aria-hidden="true">+</span></button>';
    });
    h += "</div>";
    h += '<div class="cvb-drawer-foot"><button type="button" class="cvb-btn ghost" data-act="drawer-close">' + L("Close", "বন্ধ করুন") + "</button></div>";
    var dr = document.createElement("div");
    dr.className = "cvb-drawer";
    dr.setAttribute("role", "dialog");
    dr.setAttribute("aria-modal", "true");
    dr.innerHTML = h;
    var scrim = document.createElement("div");
    scrim.className = "cvb-scrim";
    scrim.setAttribute("data-act", "drawer-close");
    root.appendChild(scrim);
    root.appendChild(dr);
    return dr;
  }
  function drawerKeydown(e) {
    if (e.key === "Escape" && (drawerSec || drawerAddSec)) { closeDrawer(); return; }
    if (e.key === "Enter" && e.target && e.target.classList && e.target.classList.contains("cvb-skill-input")) {
      e.preventDefault();
      addSkillFromInput(e.target);
    }
  }
  document.addEventListener("keydown", drawerKeydown);

  var cvbEl = $("#cvb");
  function setView(v) {
    cvbEl.setAttribute("data-view", v);
    [].forEach.call(document.querySelectorAll("#cvb-tabs [data-view]"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-view") === v ? "true" : "false"); });
    if (v === "preview") { fit(); var t = $("#cvb-tabs"); if (t && window.innerWidth <= 1020) window.scrollTo({ top: Math.max(0, cvbEl.getBoundingClientRect().top + window.pageYOffset - 76), behavior: "auto" }); }
  }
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
    var cls = "cv t-" + d.tpl + " d-" + (d.fs || "m") + (d.cvlang === "bn" ? " bnmode" : "") + (sample ? " sample" : "");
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
      if (pvNote) pvNote.innerHTML = sample ? "নমুনা তথ্য · Sample data" : bi("Your CV", "আপনার সিভি");
      var tp = $("#cvb-tplname");
      if (tp) tp.innerHTML = tplName(tplDef(state.tpl));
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
  /* Miniature fit: the A4 sheet inside a template miniature is 794px wide.
     Scale it to the miniature box's real width so it never clips left or
     right. A fixed --ms cannot fit every width (the 2-col phone grid needs
     ~.17, the 3-col desktop grid ~.17 too, wider single-column layouts
     more), so measure the box and set the scale. Falls back to the CSS
     --ms scale when the box has no layout yet (hidden tab / jsdom). */
  function fitMinis() {
    $$(".cvb-mini", root).forEach(function (box) {
      var inner = box.querySelector(".cvb-mini-in");
      if (!inner) return;
      var w = box.clientWidth;
      if (!w) return;
      inner.style.transform = "translateX(-50%) scale(" + (w / 794).toFixed(4) + ")";
    });
  }
  window.addEventListener("resize", fit);
  window.addEventListener("resize", fitMinis);
  if (window.ResizeObserver) new ResizeObserver(fit).observe(stage);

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
  function helperMsg(full, text) { var m = document.querySelector('[data-hmsg="' + full + '"]'); if (m) m.textContent = text || ""; }
  function runHelper(el) {
    var kd = el.getAttribute("data-kd");
    if (kd) {
      var dt = draftGet(kd);
      if (!dt) { helperMsg("kd." + kd, L("Write something first.", "আগে কিছু লিখুন।")); return; }
      var h = el.getAttribute("data-h"), out = dt;
      if (h === "shorter") out = shortenText(dt);
      else if (h === "stronger") out = applyStrongVerbs(dt);
      else if (h === "check") { var c = checkText(dt); helperMsg("kd." + kd, c || L("Looks good.", "ঠিক আছে।")); return; }
      draftSet(kd, out);
      renderDrawer();
      helperMsg("kd." + kd, L("Done.", "হয়ে গেছে।"));
      return;
    }
    var k = el.getAttribute("data-k"), sk = el.getAttribute("data-sk");
    var full = (k === "summary" && sk === "summary") ? "summary" : (k + "." + el.getAttribute("data-i") + "." + sk);
    var t = getp(full);
    if (!t) { helperMsg(full, L("Write something first.", "আগে কিছু লিখুন।")); return; }
    var h2 = el.getAttribute("data-h"), out2 = t;
    if (h2 === "shorter") out2 = shortenText(t);
    else if (h2 === "stronger") out2 = applyStrongVerbs(t);
    else if (h2 === "check") { var c2 = checkText(t); helperMsg(full, c2 || L("Looks good.", "ঠিক আছে।")); return; }
    setp(full, out2);
    changed(false);
    renderDrawer();
    helperMsg(full, L("Done.", "হয়ে গেছে।"));
  }

  /* Toast (concept style). z-index sits below the scrim/drawer, so it can
     never cover a drawer footer on mobile. */
  function showToast(text) {
    var t = root.querySelector(".cvb-toast");
    if (!t) {
      t = document.createElement("div");
      t.className = "cvb-toast";
      t.setAttribute("role", "status");
      root.appendChild(t);
    }
    t.textContent = text;
    t.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () { t.classList.remove("show"); }, 3600);
  }
  function msg(t) { showToast(t); }
  function onInput(e) {
    var t = e.target;
    if (!t) return;
    var kd = t.getAttribute("data-kd");
    if (kd) { draftSet(kd, t.type === "checkbox" ? t.checked : t.value); return; }
    var k = t.getAttribute("data-k");
    if (!k) return;
    var v = t.type === "checkbox" ? t.checked : t.value;
    setp(k, v);
    changed(false);
    counter();
  }
  root.addEventListener("change", function (e) {
    var t = e.target;
    if (!t) return;
    if (t.id === "cvb-photo") { readPhoto(t); return; }
    if (t.id === "cvb-file") { readFile(t); return; }
    if (t.classList && t.classList.contains("cvb-vis-cb")) {
      var sec = t.getAttribute("data-sec");
      if (sec) { state.secShow[sec] = t.checked; changed(false); }
      return;
    }
    onInput(e);
  });
  root.addEventListener("click", function (e) {
    var el = e.target.closest("[data-act]");
    if (!el || !root.contains(el)) return;
    var a = el.getAttribute("data-act");
    if (a === "tab") { go(+el.getAttribute("data-step")); return; }
    if (a === "sec-row") {
      var sec = el.getAttribute("data-sec");
      if (sec === "personal") {
        personalOpen = !personalOpen;
        renderBody(true);
        if (personalOpen && window.innerWidth > 900) { var f = root.querySelector('[data-k="p.name"]'); if (f && f.focus) f.focus(); }
      } else openDrawer(sec, -1);
      return;
    }
    if (a === "addsec") { openAddSec(); return; }
    if (a === "addsec-pick") { var s2 = el.getAttribute("data-sec"); if (s2) { state.secShow[s2] = true; closeDrawer(); changed(true); } return; }
    if (a === "drawer-close") { closeDrawer(); changed(true); return; }
    if (a === "drawer-done") { closeDrawer(); changed(true); return; }
    if (a === "drawer-new") {
      if (drawerSec) {
        var def = secDef(drawerSec), base = JSON.parse(JSON.stringify(EMPTY[def.key] || {}));
        if (drawerSec === "skills" && !base.level) base.level = "intermediate";
        drawerDraft = { secId: drawerSec, idx: -1, data: base }; drawerIdx = -1; renderDrawer();
      }
      return;
    }
    if (a === "entry-pick") {
      var i = +el.getAttribute("data-i"), def2 = secDef(drawerSec), list = listOf(def2.key);
      if (list[i]) { drawerDraft = { secId: drawerSec, idx: i, data: JSON.parse(JSON.stringify(list[i])) }; drawerIdx = i; renderDrawer(); }
      return;
    }
    if (a === "entry-del") {
      var j = +el.getAttribute("data-i"), def3 = secDef(drawerSec), list3 = listOf(def3.key);
      if (list3[j]) {
        list3.splice(j, 1);
        if (drawerDraft && drawerDraft.idx === j) {
          var base3 = JSON.parse(JSON.stringify(EMPTY[def3.key] || {}));
          if (drawerSec === "skills" && !base3.level) base3.level = "intermediate";
          drawerDraft = { secId: drawerSec, idx: -1, data: base3 }; drawerIdx = -1;
        } else if (drawerDraft && drawerDraft.idx > j) { drawerDraft.idx--; drawerIdx = drawerDraft.idx; }
        changed(false); renderDrawer();
      }
      return;
    }
    if (a === "drawer-move") {
      var d = +el.getAttribute("data-d"), def4 = secDef(drawerSec), list4 = listOf(def4.key);
      var idx = drawerDraft ? drawerDraft.idx : -1, ni = idx + d;
      if (idx >= 0 && ni >= 0 && ni < list4.length) {
        var tmp = list4[idx]; list4[idx] = list4[ni]; list4[ni] = tmp;
        drawerDraft.idx = ni; drawerIdx = ni; changed(false); renderDrawer();
      }
      return;
    }
    if (a === "drawer-del") {
      var def5 = secDef(drawerSec), list5 = listOf(def5.key), idx5 = drawerDraft ? drawerDraft.idx : -1;
      if (idx5 >= 0 && list5[idx5]) {
        list5.splice(idx5, 1);
        var base5 = JSON.parse(JSON.stringify(EMPTY[def5.key] || {}));
        if (drawerSec === "skills" && !base5.level) base5.level = "intermediate";
        drawerDraft = { secId: drawerSec, idx: -1, data: base5 }; drawerIdx = -1;
        changed(false); renderDrawer();
      }
      return;
    }
    if (a === "drawer-add") {
      var def6 = secDef(drawerSec), dd = drawerDraft ? drawerDraft.data : null;
      if (!dd) { closeDrawer(); return; }
      var err = drawerValidate(drawerSec, dd);
      if (err) { drawerErr = err; renderDrawer(); return; }
      var key6 = def6.key, list6 = listOf(key6);
      if (drawerDraft.idx >= 0 && list6[drawerDraft.idx]) list6[drawerDraft.idx] = JSON.parse(JSON.stringify(dd));
      else list6.push(JSON.parse(JSON.stringify(dd)));
      changed(false);
      var base6 = JSON.parse(JSON.stringify(EMPTY[key6] || {}));
      if (drawerSec === "skills" && !base6.level) base6.level = "intermediate";
      drawerDraft = { secId: drawerSec, idx: -1, data: base6 };
      drawerErr = "";
      renderDrawer();
      return;
    }
    if (a === "skill-add") { var inp = root.querySelector(".cvb-skill-input"); addSkillFromInput(inp); return; }
    if (a === "skill-del") {
      var v = el.getAttribute("data-v");
      if (drawerDraft) {
        var items = (draftGet("items") || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean);
        var ni2 = items.indexOf(v);
        if (ni2 >= 0) items.splice(ni2, 1);
        drawerDraft.data.items = items.join(", ");
        renderDrawer();
      }
      return;
    }
    if (a === "seg") { var kd2 = el.getAttribute("data-kd"); if (kd2) { draftSet(kd2, el.getAttribute("data-v")); renderDrawer(); } return; }
    if (a === "helper") { runHelper(el); return; }
    if (a === "nophoto") { state.p.photo = ""; changed(true); return; }
    if (a === "tpl") { var t = tplDef(el.getAttribute("data-v")); state.tpl = t.id; state.color = t.accent; changed(true); return; }
    if (a === "color") { state.color = el.getAttribute("data-v"); changed(true); return; }
    if (a === "fs") { state.fs = el.getAttribute("data-v"); changed(true); return; }
    if (a === "ex-summary") { state.summary = EXAMPLE_SUMMARY; changed(true); msg(L("Example summary added.", "উদাহরণ সারসংক্ষেপ যোগ করা হয়েছে।")); return; }
    if (a === "pdf") { printCV(); return; }
    if (a === "preview") { var pv = root.querySelector(".cvb-pv"); if (pv && pv.scrollIntoView) pv.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    if (a === "savefile") { saveFile(); return; }
    if (a === "loadfile") { var fi = $("#cvb-file"); if (fi) fi.click(); return; }
    if (a === "sample") { state = clean(SAMPLE); personalOpen = false; closeDrawer(); changed(true); msg(L("Example filled in.", "উদাহরণ দিয়ে পূরণ করা হয়েছে।")); return; }
    if (a === "clear") {
      if (confirm(L("Start over? Your CV will be cleared.", "নতুন করে শুরু করবেন? আপনার সিভি মুছে যাবে।"))) {
        state = blank(); personalOpen = false; closeDrawer(); changed(true); msg(L("Started over.", "নতুন করে শুরু হয়েছে।"));
      }
      return;
    }
    if (a === "view") { setView(el.getAttribute("data-v") || "edit"); return; }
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

  /* Floating round Download + Preview buttons (right side, all tabs). */
  function renderFloat() {
    if (root.querySelector(".cvb-float")) return;
    var wrap = document.createElement("div");
    wrap.className = "cvb-float";
    wrap.innerHTML = '<button type="button" class="cvb-float-b primary" data-act="pdf" aria-label="' + esc(L("Download PDF", "PDF ডাউনলোড")) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M6.5 10 12 15.5 17.5 10"/><path d="M4 20.5h16"/></svg></button>'
      + '<button type="button" class="cvb-float-b" data-act="preview" aria-label="' + esc(L("Preview", "প্রিভিউ")) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg></button>';
    root.appendChild(wrap);
  }
  /* Preview meta row: PREVIEW label + sample/your-CV pill + template pill.
     Removes the template's Download PDF button (the floating button replaces
     it). Keeps the #cvb-pvnote element so the renderCV reference stays live. */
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
    if (!$("#cvb-tplname")) {
      var pill = document.createElement("span");
      pill.id = "cvb-tplname";
      pill.className = "cvb-pv-pill";
      bar.appendChild(pill);
    }
    if (pvNote) pvNote.className = "cvb-pv-pill";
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
  function deepLink() {
    try {
      var q = new URLSearchParams(location.search);
      var tb = q.get("tab");
      if (tb === "customize") { go(1); return; }
      if (tb === "ai") { go(2); return; }
      var s = q.get("section");
      if (!s) return;
      go(0);
      if (s === "personal") { personalOpen = true; renderBody(); return; }
      var def = secDef(s);
      if (def && def.id !== "personal") openDrawer(def.id, -1);
    } catch (e) { /* ignore */ }
  }
  /* ---------------------------------------------------------------- start */
  injectFonts();
  load();
  renderPvBar();
  renderFloat();
  renderTabs();
  renderBody();
  renderCV();
  watchAuth();
  deepLink();
  if (window.MutationObserver) new MutationObserver(function () { renderTabs(); renderBody(true); renderCV(); if (drawerSec || drawerAddSec) renderDrawer(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  root.addEventListener("input", onInput);
  window.__cvb = { state: function () { return state; }, go: go, render: renderBody, clean: clean, buildCV: buildCV, fitMinis: fitMinis };
})();

