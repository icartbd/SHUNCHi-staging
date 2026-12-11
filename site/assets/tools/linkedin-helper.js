/* SHUNCHi LinkedIn Helper. FlowCV-style editor, same architecture as the
   Cover Letter Builder: Overview / Content / Customize / Writing help.
   Everything runs in the browser; nothing is uploaded except the profile
   copy saved on download (see the login gate below). Loaded only by
   apps/linkedin-helper.html. Data model v1: 4 sections (headline, about,
   post, review). LinkedIn limits used here: headline 220 characters,
   About 2,600 characters, feed post 3,000 characters. */
(function () {
  "use strict";
  var KEY = "shunchi-linkedin-v1";
  var PROFILE_KEY = "linkedin-helper";
  var HEADLINE_MAX = 220, ABOUT_MAX = 2600, POST_MAX = 3000;
  var POST_FOLD = 210;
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
  var WEAK_WORDS = ["passionate", "motivated", "hardworking", "results-driven", "seeking opportunities", "open to work", "dynamic", "enthusiastic", "self-starter", "team player", "detail-oriented", "go-getter"];
  var STOPWORDS = ["with", "that", "this", "from", "have", "will", "your", "work", "team", "able", "must", "should", "years", "year", "role", "skills", "skill", "experience", "candidate", "company", "apply", "about", "their", "they", "them", "then", "than", "also", "into", "more", "most", "such", "when", "where", "which", "while", "been", "being", "over", "under", "between", "through", "after", "before", "within", "without", "across", "using", "used", "well", "good", "including", "required", "requirements", "responsibilities", "looking", "join", "based", "full", "time", "part", "strong", "excellent", "effective", "working", "knowledge"];
  var HASHTAGS = ["#Sales", "#Dhaka", "#Retail", "#CustomerService", "#Distribution", "#Bangladesh", "#SmallBusiness", "#CareerGrowth"];
  var CTA_OPTIONS = [
    ["none", "No call to action", "কোনো আহ্বান নয়"],
    ["question", "Ask a question", "প্রশ্ন করুন"],
    ["comments", "Invite comments", "মন্তব্যের আমন্ত্রণ"],
    ["dm", "Invite a message", "মেসেজের আমন্ত্রণ"]
  ];
  var CTA_TEXT = {
    question: "What is the one small habit that works best for you? Tell me in the comments. 👇",
    comments: "What do you think? Share your view in the comments.",
    dm: "Want to talk about this? Message me here on LinkedIn."
  };

  /* Section registry — single source of truth. */
  var SECTIONS = [
    { id: "headline", en: "Headline", bn: "হেডলাইন", icon: "✦" },
    { id: "about", en: "About", bn: "About", icon: "≡" },
    { id: "post", en: "Post styler", bn: "পোস্ট সাজান", icon: "✎" },
    { id: "review", en: "Profile review", bn: "প্রোফাইল যাচাই", icon: "✓" }
  ];
  function secDef(id) { for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i].id === id) return SECTIONS[i]; return SECTIONS[0]; }

  /* Profile-review checklist (8 items, from LinkedIn's own completeness
     guidance: photo, headline, About, experience, skills, recommendations,
     custom URL, activity). "auto" items are checked from your own text. */
  var REVIEW_ITEMS = [
    { id: "photo", en: "Profile photo", bn: "প্রোফাইল ছবি", auto: null,
      fix: ["Add a professional head-and-shoulders photo (400×400px or bigger). Profiles with a photo get far more views.",
            "৪০০×৪০০ পিক্সেল বা তার বড়, পেশাদার ছবি দিন। ছবি থাকলে প্রোফাইল অনেক বেশি দেখা হয়।"] },
    { id: "headline", en: "Headline", bn: "হেডলাইন", auto: "headline",
      fix: ["Write a headline of at least 40 characters: your role, who you help, and one result.",
            "কমপক্ষে ৪০ অক্ষরের হেডলাইন লিখুন: আপনার পদ, কাদের সাহায্য করেন, আর একটি ফলাফল।"] },
    { id: "about", en: "About section", bn: "About সেকশন", auto: "about",
      fix: ["Write at least 200 characters in About, starting with a hook in the first two lines.",
            "About-এ কমপক্ষে ২০০ অক্ষর লিখুন, প্রথম দুই লাইনে আকর্ষণীয় শুরু দিয়ে।"] },
    { id: "experience", en: "Experience", bn: "অভিজ্ঞতা", auto: null,
      fix: ["List each role with 1–2 lines that lead with a result and a number.",
            "প্রতিটি চাকরির সাথে ফলাফল ও সংখ্যা দিয়ে ১–২ লাইন লিখুন।"] },
    { id: "skills", en: "Skills", bn: "দক্ষতা", auto: null,
      fix: ["Add at least 5 skills that match the jobs you want to be found for.",
            "যে চাকরি খুঁজছেন, তার সাথে মেলে এমন কমপক্ষে ৫টি দক্ষতা যোগ করুন।"] },
    { id: "recommendations", en: "Recommendations", bn: "সুপারিশ", auto: null,
      fix: ["Ask 1–2 people you worked with for a short recommendation.",
            "যাদের সাথে কাজ করেছেন, এমন ১–২ জনের কাছে ছোট সুপারিশ চান।"] },
    { id: "url", en: "Custom URL", bn: "নিজের URL", auto: null,
      fix: ["Claim a short custom URL, like linkedin.com/in/yourname, so people can find and share you.",
            "linkedin.com/in/yourname-এর মতো ছোট নিজের URL নিন, যাতে সবাই সহজে খুঁজে পায়।"] },
    { id: "activity", en: "Activity", bn: "সক্রিয়তা", auto: "post",
      fix: ["Post or comment at least once a week, so your profile looks active.",
            "সপ্তাহে অন্তত একবার পোস্ট বা মন্তব্য করুন, যাতে প্রোফাইল সক্রিয় দেখায়।"] }
  ];
  function reviewItem(id) { for (var i = 0; i < REVIEW_ITEMS.length; i++) if (REVIEW_ITEMS[i].id === id) return REVIEW_ITEMS[i]; return REVIEW_ITEMS[0]; }

  /* One fictional person, Rahim Uddin, across all ten headline styles and
     all five About structures. Same role, company, results and numbers. */
  var RAHIM = { name: "Rahim Uddin", title: "Senior Sales Executive", company: "ABC Trading Ltd.", location: "Dhaka, Bangladesh", industry: "Retail & Distribution" };
  var HEADLINE_STYLES = [
    { id: "results", en: "Results-focused", bn: "ফলাফল-কেন্দ্রিক",
      headline: "Senior Sales Executive | Growing retail sales across Dhaka — 28% growth in 12 months | 60+ retail accounts | ABC Trading Ltd." },
    { id: "skills", en: "Skill stack", bn: "দক্ষতার তালিকা",
      headline: "Senior Sales Executive | Retail Sales · Distribution · Negotiation · Excel · CRM | Helping Dhaka shops sell more every week" },
    { id: "story", en: "Storyteller", bn: "গল্পের ধরন",
      headline: "From the shop floor to senior sales — I help Dhaka retailers grow: 4 years, 60+ accounts, one promise kept at a time" },
    { id: "founder", en: "Founder", bn: "উদ্যোক্তা",
      headline: "Founder, small distribution team in Dhaka | Helping local shops stock smarter and sell more | Ex–Senior Sales Executive, ABC Trading" },
    { id: "graduate", en: "Fresh graduate", bn: "নতুন গ্র্যাজুয়েট",
      headline: "BBA (Marketing) Graduate | Aspiring Sales Executive | Customer-focused, quick to learn, ready to work in the field" },
    { id: "changer", en: "Career changer", bn: "ক্যারিয়ার পরিবর্তন",
      headline: "Sales Executive → Customer Success | 4 years listening to 60+ retail accounts | Now helping customers succeed after the sale" },
    { id: "recruiter", en: "Recruiter-friendly", bn: "নিয়োগকারীবান্ধব",
      headline: "Senior Sales Executive | Retail & Distribution | Dhaka | BBA Marketing | Open to sales leadership roles" },
    { id: "minimal", en: "Minimal", bn: "সংক্ষিপ্ত",
      headline: "Senior Sales Executive — ABC Trading Ltd., Dhaka" },
    { id: "expert", en: "Industry expert", bn: "শিল্প বিশেষজ্ঞ",
      headline: "Retail Distribution Expert | 4 years in FMCG sales across Dhaka | 60+ accounts | Sales training & team coaching" },
    { id: "aspirational", en: "Aspirational", bn: "আকাঙ্ক্ষামূলক",
      headline: "Aspiring Regional Sales Manager | Growing people and sales across Dhaka | Sales Executive at ABC Trading Ltd." }
  ];
  var ABOUT_STRUCTURES = [
    { id: "hook", en: "Hook + proof + call to action", bn: "আকর্ষণ + প্রমাণ + আহ্বান",
      about: "I help Dhaka retailers sell more — with honest follow-up, not pushy selling.\n\nOver four years as a Sales Executive at ABC Trading Ltd., I grew regional sales by 28% in twelve months and built lasting relationships with more than 60 retail accounts. I manage the full sales cycle, from finding new accounts to negotiating terms and following up after delivery, and I keep clear records so the team always knows where each account stands.\n\nWhat I do best:\n• Growing repeat orders with a weekly follow-up routine (+19% in a year)\n• Training new team members — five trained, three now lead their own territories\n• Solving small problems on the spot, before they become complaints\n\nI plan my week around customer visits, not paperwork, and I work closely with the delivery team so orders arrive on time and in full.\n\nIf you run a shop or a distribution business in Dhaka and want a sales partner who keeps promises, message me here on LinkedIn." },
    { id: "story", en: "Story-led", bn: "গল্প দিয়ে শুরু",
      about: "Four years ago I started on the shop floor, carrying boxes and learning every product by name. Today I lead sales for a region of more than 60 retail accounts — and I still visit customers myself every week.\n\nThe turning point came in my second year. A shopkeeper told me he had stopped ordering because a delivery had arrived late twice, and nobody had called him. I started a simple habit: a short call to every key account, every week, whether they had ordered or not. Repeat orders rose 19% in a year, and that shopkeeper is still a customer today.\n\nSince then I have grown regional sales by 28% in twelve months, trained five new team members, and not missed a monthly target in two years.\n\nI believe sales is mostly listening, honest reporting, and keeping small promises. If that sounds like the kind of person you want on your team, message me here on LinkedIn." },
    { id: "services", en: "Skills & services list", bn: "দক্ষতা ও সেবার তালিকা",
      about: "Senior Sales Executive helping retail and distribution businesses in Dhaka grow steadily.\n\nWhat I can do for your team:\n• Retail sales — growing repeat orders from existing accounts (+19% in a year)\n• Distribution — planning weekly visits and routes across Dhaka\n• Negotiation — fair terms that keep both sides happy\n• Team training — five new team members trained, three now lead their own territories\n• Reporting — honest weekly reports in Excel, so managers always know where each account stands\n\nMy record: 4 years at ABC Trading Ltd., regional sales up 28% in twelve months, 60+ retail accounts, no monthly target missed in two years.\n\nI am open to senior sales and regional sales roles in Dhaka. Message me here on LinkedIn to talk." },
    { id: "graduate", en: "Fresh graduate", bn: "নতুন গ্র্যাজুয়েট",
      about: "BBA (Marketing) graduate, ready to start my sales career in Dhaka.\n\nDuring my studies I led the marketing club's sponsorship team, raised funds from twelve local businesses for our annual fair, and learned to listen to a customer's needs before making an offer. I also completed a three-month internship at a Dhaka retail store, where I handled billing, answered customer questions, and helped cut stock mismatches by 15%.\n\nWhat I bring: energy, patience, and a willingness to learn from experienced colleagues. I am comfortable with Excel and POS software, happy to work in the field meeting customers every day, and not afraid of hard work when the shop is busy.\n\nI am looking for a junior sales role where I can learn the trade properly from the ground up. If your team needs someone keen to learn and ready to work, message me here on LinkedIn." },
    { id: "changer", en: "Career changer", bn: "ক্যারিয়ার পরিবর্তন",
      about: "After four years in field sales, I am moving into customer success — because the part of sales I loved most was what happened after the sale.\n\nIn sales I grew regional revenue by 28% in a year, largely by following up with customers after delivery and fixing small issues before they became complaints. That work taught me that a customer who feels looked after stays, orders again, and recommends you to others.\n\nWhat I bring to a customer success team:\n• Patience and honest reporting — I kept clear notes on every one of my 60+ accounts\n• Steady follow-up — a weekly routine that lifted repeat orders by 19%\n• Tools — CRM, Excel, and WhatsApp Business, plus a digital marketing certificate\n\nIf your team needs someone who turns a frustrated customer into a loyal one, message me here on LinkedIn." }
  ];
  var SAMPLE_POST = "Small habit, big result.\n\nEvery Monday I call my 10 biggest accounts — even when they have not ordered.\n\nNo pitch. Just one question: is everything all right?\n\nLast year that one habit lifted repeat orders by 19%.\n\nSales is mostly listening.\n\nWhat is the one small habit that works best for you? Tell me in the comments. 👇\n\n#Sales #Dhaka #Retail #CustomerService";
  function headlineStyle(id) { for (var i = 0; i < HEADLINE_STYLES.length; i++) if (HEADLINE_STYLES[i].id === id) return HEADLINE_STYLES[i]; return HEADLINE_STYLES[0]; }
  function aboutStructure(id) { for (var i = 0; i < ABOUT_STRUCTURES.length; i++) if (ABOUT_STRUCTURES[i].id === id) return ABOUT_STRUCTURES[i]; return ABOUT_STRUCTURES[0]; }

  /* ---------------------------------------------------------------- state */
  function blank() {
    return { v: 1, tpl: "classic", color: COLORS[0], font: "sans", fs: "m",
      name: "", title: "", company: "", location: "", industry: "", url: "",
      headline: "", about: "", post: "", postCta: "question", hashtags: "",
      review: { photo: false, headline: false, about: false, experience: false, skills: false, recommendations: false, url: false, activity: false },
      secShow: { headline: true, about: true, post: true, review: true } };
  }
  function s(v, n) { return typeof v === "string" ? v.slice(0, n || 400) : (typeof v === "number" ? String(v) : ""); }
  function clean(o) {                       /* rebuilds a full, safe v1 state from anything loaded */
    var b = blank(); o = (o && typeof o === "object") ? o : {};
    var rv = o.review || {};
    b.tpl = TEMPLATES.some(function (t) { return t.id === o.tpl; }) ? o.tpl : "classic";
    b.color = /^#[0-9a-f]{6}$/i.test(o.color || "") ? o.color : COLORS[0];
    b.font = FONTS[o.font] ? o.font : "sans";
    b.fs = ["s", "m", "l"].indexOf(o.fs) >= 0 ? o.fs : "m";
    b.name = s(o.name, 80); b.title = s(o.title, 100); b.company = s(o.company, 120);
    b.location = s(o.location, 100); b.industry = s(o.industry, 100); b.url = s(o.url, 160);
    b.headline = s(o.headline, HEADLINE_MAX); b.about = s(o.about, ABOUT_MAX);
    b.post = s(o.post, POST_MAX);
    b.postCta = CTA_OPTIONS.some(function (x) { return x[0] === o.postCta; }) ? o.postCta : "question";
    b.hashtags = s(o.hashtags, 300);
    REVIEW_ITEMS.forEach(function (it) { b.review[it.id] = rv[it.id] === true; });
    if (o.secShow && typeof o.secShow === "object") { SECTIONS.forEach(function (sd) { b.secShow[sd.id] = o.secShow[sd.id] !== false; }); }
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

  function fillIdentityIfBlank() {
    if (!state.name) state.name = RAHIM.name;
    if (!state.title) state.title = RAHIM.title;
    if (!state.company) state.company = RAHIM.company;
    if (!state.location) state.location = RAHIM.location;
    if (!state.industry) state.industry = RAHIM.industry;
  }
  function applyPreset(kind) {
    var keep = { tpl: state.tpl, color: state.color, font: state.font, fs: state.fs };
    var st = headlineStyle(kind);
    state.headline = st.headline;
    fillIdentityIfBlank();
    for (var k in keep) state[k] = keep[k];
  }
  function applyAboutPreset(kind) {
    state.about = aboutStructure(kind).about;
    fillIdentityIfBlank();
  }
  function sampleState() {
    var x = blank();
    x.name = RAHIM.name; x.title = RAHIM.title; x.company = RAHIM.company;
    x.location = RAHIM.location; x.industry = RAHIM.industry;
    x.headline = headlineStyle("results").headline;
    x.about = aboutStructure("hook").about;
    x.post = SAMPLE_POST;
    x.postCta = "question";
    x.hashtags = "#Sales #Dhaka #Retail #CustomerService";
    x.review = { photo: true, headline: true, about: true, experience: true, skills: true, recommendations: false, url: true, activity: true };
    x.tpl = state.tpl; x.color = state.color; x.font = state.font; x.fs = state.fs;
    return x;
  }

  var state = blank();
  var step = 0; /* editor tab index: 0 Content, 1 Customize, 2 Writing help */
  var collapsed = {}; /* section id -> true when collapsed in the Content tab */
  var focusSec = null; /* section id to open expanded when entering the Content tab */
  var drawerSec = null, pendingFocusK = null;

  function isEmpty() {
    return !(state.name || state.headline || state.about || state.post);
  }
  function getp(path) { if (!path) return undefined; var o = state; path.split(".").forEach(function (k) { o = o == null ? o : o[k]; }); return o; }
  function setp(path, val) {
    if (!path) return;
    var ks = path.split("."), o = state;
    for (var i = 0; i < ks.length - 1; i++) o = o[ks[i]];
    o[ks[ks.length - 1]] = val;
  }
  function reviewScore() { var n = 0; REVIEW_ITEMS.forEach(function (it) { if (state.review[it.id]) n++; }); return n; }
  function reviewLabel(n) {
    if (n >= 8) return L("All-Star ready", "অল-স্টার প্রস্তুত");
    if (n >= 6) return L("Strong", "শক্তিশালী");
    if (n >= 4) return L("Getting there", "এগিয়ে যাচ্ছে");
    return L("Just starting", "সবে শুরু");
  }
  function secDone(id) {
    if (id === "headline") return state.headline.trim().length >= 10;
    if (id === "about") return state.about.trim().length >= 50;
    if (id === "post") return state.post.trim().length >= 20;
    if (id === "review") return reviewScore() >= 6;
    return false;
  }
  function doneCount() { return SECTIONS.filter(function (sd) { return secDone(sd.id); }).length; }
  function wordCount(t) { t = String(t || "").trim(); return t ? t.split(/\s+/).length : 0; }
  function firstLine(t) { var l = String(t || "").trim().split("\n")[0] || ""; return l.length > 60 ? l.slice(0, 60) + "…" : l; }
  function rowTitle(secId) {
    if (secId === "headline") return state.headline.trim() ? firstLine(state.headline) : L("Headline", "হেডলাইন");
    if (secId === "about") return state.about.trim() ? firstLine(state.about) : L("About", "About");
    if (secId === "post") return state.post.trim() ? firstLine(state.post) : L("Post styler", "পোস্ট সাজান");
    if (secId === "review") return reviewScore() + " / " + REVIEW_ITEMS.length + " — " + reviewLabel(reviewScore());
    return "";
  }

  /* ---------------------------------------------------------------- editor tabs */
  var TABS = [
    { id: "content", en: "Content", bn: "বিষয়বস্তু" },
    { id: "customize", en: "Customize", bn: "সাজান" },
    { id: "help", en: "Writing help", bn: "লেখার সাহায্য" }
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
    if (t.id === "content") html = contentPane();
    else if (t.id === "customize") html = customizePane();
    else html = helpPane();
    bodyEl.innerHTML = html;
    if (fk) { var el = bodyEl.querySelector('[data-k="' + fk + '"]'); if (el) { el.focus(); try { var n = el.value.length; el.setSelectionRange(n, n); } catch (e) {} } }
    counter(); afterBody(); fitMinis();
  }
  function counter() {
    updateCounts();
    var c = $("#cvb-sc"); if (c) { c.textContent = state.headline.length + " / " + HEADLINE_MAX + " · " + state.about.length + " / " + ABOUT_MAX + " · " + state.post.length + " / " + POST_MAX; }
  }
  function updateCounts() {
    var map = [["headline", state.headline.length, HEADLINE_MAX], ["about", state.about.length, ABOUT_MAX], ["post", state.post.length, POST_MAX]];
    map.forEach(function (m) {
      $$('[data-count-for="' + m[0] + '"]').forEach(function (el) {
        el.textContent = m[1] + " / " + m[2] + " " + L("characters", "অক্ষর");
        el.classList.toggle("over", m[1] > m[2]);
      });
    });
  }

  /* ---------------------------------------------------------------- overview tab */
  /* Data row (was the Overview tab): headline presets, copy actions,
     Save / Open / Example / Start over, profile-save status and the
     login note. Lives at the bottom of the Content tab now. */
  function dataRow() {
    var presets = HEADLINE_STYLES.map(function (st) {
      return '<button type="button" data-act="preset" data-v="' + st.id + '"' + (state.headline === st.headline ? ' aria-pressed="true"' : "") + ">" + L(st.en, st.bn) + "</button>";
    }).join("");
    return '<div id="cvb-saved" class="cvb-saved" hidden></div>' +
      '<div class="cvb-status" role="status"></div>' +
      '<span class="cvb-lab">' + bi("Headline style — tap one to fill it in", "হেডলাইন ধরন — একটিতে ট্যাপ করলেই ভরে যাবে") + '</span>' +
      '<div class="cvb-tools" style="margin-top:0;padding-top:0;border-top:0">' + presets + "</div>" +
      '<div class="cvb-actions"><button type="button" class="btn btn-primary" data-act="copy" data-copy="headline">' + bi("Copy headline", "হেডলাইন কপি করুন") + '</button>' +
      '<button type="button" class="btn btn-ghost" data-act="copy" data-copy="about">' + bi("Copy About", "About কপি করুন") + '</button>' +
      '<button type="button" class="btn btn-ghost" data-act="copy" data-copy="post">' + bi("Copy post", "পোস্ট কপি করুন") + "</button></div>" +
      '<div class="cvb-data"><button type="button" data-act="savefile">' + bi("Save to a file", "ফাইলে সেভ রাখুন") + '</button>' +
      '<button type="button" data-act="loadfile">' + bi("Open a saved file", "সেভ করা ফাইল খুলুন") + '</button>' +
      '<button type="button" data-act="sample">' + bi("Fill with an example", "উদাহরণ দিয়ে ভরুন") + '</button>' +
      '<button type="button" class="cvb-quiet" data-act="clear">' + L("Start over", "নতুন করে শুরু") + "</button></div>" +
      '<input type="file" id="cvb-file" accept="application/json,.json" hidden>' +
      '<p class="cvb-lognote" id="cvb-lognote"></p>' +
      '<p class="cvb-msg" id="cvb-msg" role="status" aria-live="polite"></p>' +
      '<p class="cvb-priv">' + bi("Your kit is built on this device. When you download it, a copy is saved to your SHUNCHi profile, so you can open it again any time from My account.", "কিট আপনার ডিভাইসেই তৈরি হয়। ডাউনলোড করলে একটি কপি আপনার SHUNCHi প্রোফাইলে সেভ থাকে, যাতে আমার অ্যাকাউন্ট থেকে যেকোনো সময় আবার খুলতে পারেন।") + "</p>";
  }


  /* ---------------------------------------------------------------- content tab */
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
  var ICON_FOR = { headline: "person", about: "doc", post: "sparkles", review: "medal" };
  var headlineOpen = false;
  var drawerAddSec = false;
  function countLabel(secId) {
    if (secId === "headline") return state.headline.trim() ? state.headline.length + " / " + HEADLINE_MAX : L("Empty", "খালি");
    if (secId === "about") return state.about.trim() ? state.about.length + " / " + ABOUT_MAX : L("Empty", "খালি");
    if (secId === "post") return state.post.trim() ? state.post.length + " / " + POST_MAX : L("Empty", "খালি");
    if (secId === "review") return reviewScore() + " / " + REVIEW_ITEMS.length;
    return "";
  }
  function secRow(sd) {
    var open = sd.id === "headline" && headlineOpen;
    return '<button type="button" class="cvb-sec-row' + (open ? " open" : "") + '" data-act="sec-row" data-sec="' + sd.id + '" aria-expanded="' + (open ? "true" : "false") + '">'
      + '<span class="cvb-sec-grip" aria-hidden="true">⋮⋮</span>'
      + '<span class="cvb-sec-tile">' + iconSvg(ICON_FOR[sd.id]) + "</span>"
      + '<span class="cvb-sec-name">' + bi(sd.en, sd.bn) + "</span>"
      + '<span class="cvb-sec-count">' + esc(countLabel(sd.id)) + "</span>"
      + '<span class="cvb-sec-chev" aria-hidden="true">›</span></button>';
  }
  /* Drawer subtitles. bi() returns HTML spans: insert it raw, never
     through esc() and never via textContent (that was the live CV bug). */
  var DRAWER_SUB = {
    headline: ["Your name, title and headline — the first thing people see.", "আপনার নাম, পদবি আর হেডলাইন — মানুষ প্রথমে এটাই দেখে।"],
    about: ["Write 2–3 short paragraphs about the work you do best.", "যে কাজটা সবচেয়ে ভালো করেন, তা নিয়ে ২–৩টি ছোট অনুচ্ছেদ লিখুন।"],
    post: ["Write a post people want to comment on.", "এমন একটি পোস্ট লিখুন যাতে মানুষ মন্তব্য করতে চায়।"],
    review: ["Tick what is already true on your profile.", "প্রোফাইলে যা ইতিমধ্যে আছে, তাতে টিক দিন।"]
  };
  function drawerSub(secId) { var s = DRAWER_SUB[secId]; return s ? bi(s[0], s[1]) : ""; }
  function visRow(secId) {
    var shown = state.secShow[secId] !== false;
    return '<label class="cvb-vis"><input type="checkbox" class="cvb-vis-cb" data-sec="' + secId + '"' + (shown ? " checked" : "") + '><span>' + bi("Show in the kit", "কিটে দেখান") + "</span></label>";
  }
  function contentPane() {
    var h = '<h2 class="cvb-h">' + bi("Sections", "সেকশনসমূহ") + "</h2>";
    h += '<p class="cvb-tip">' + bi("Tap any section to add or edit details.", "যেকোনো সেকশনে ট্যাপ করলেই ডিটেইল যোগ বা এডিট করা যাবে।") + "</p>";
    h += '<div class="cvb-sec-list">';
    SECTIONS.forEach(function (sd) {
      if (state.secShow[sd.id] === false) return;
      h += secRow(sd);
      if (sd.id === "headline" && headlineOpen) h += '<div class="cvb-inline-form">' + drawerFields("headline") + "</div>";
    });
    h += "</div>";
    h += '<button type="button" class="cvb-addsec" data-act="addsec">+ ' + bi("Add section", "সেকশন যোগ করুন") + "</button>";
    h += dataRow();
    return h;
  }


  /* ---------------------------------------------------------------- customize tab */
  /* Small scaled render of the tool's own kit preview, sample content in
     the current colour/font. Falls back to the abstract thumb() if it fails. */
  function miniFor(t) {
    try {
      var x = sampleState(); x.tpl = t.id;
      var h = buildKit(x, false).replace(/ id="[^"]*"/g, "");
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
      return '<button type="button" class="cvb-tpl-btn' + (state.tpl === t.id ? " on" : "") + '" data-act="tpl" data-v="' + t.id + '" aria-pressed="' + (state.tpl === t.id) + '">' + miniFor(t) + '<span class="cvb-tpl-tick" aria-hidden="true">✓</span><span class="cvb-tpl-name">' + bi(t.en, t.bn) + "</span></button>";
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
    var extra = '<div class="cvb-sw-extra"><label class="cvb-sw-custom" title="' + esc(L("Pick any colour", "যেকোনো রং বেছে নিন")) + '">+<input type="color" id="cvb-color-custom" value="' + esc((state.color || "#1F62E8").toLowerCase()) + '" aria-label="' + esc(L("Custom colour", "নিজের রং")) + '"></label>' +
      (recents.length ? '<span class="cvb-sw-recent"><span>' + L("Recent", "সাম্প্রতিক") + "</span>" + recents.map(function (c) {
        var nm = bi(SHChrome.colorName(c, false), SHChrome.colorName(c, true));
        return '<button type="button" data-act="color" data-v="' + c + '" style="background:' + c + '" aria-pressed="' + (state.color === c) + '" aria-label="' + esc(SHChrome.colorName(c, isBn())) + " · " + c + '"></button>';
      }).join("") + "</span>" : "") + "</div>";
    var fs = Object.keys(FONTS).map(function (k) {
      return '<button type="button" class="cvb-font-btn" data-act="font" data-v="' + k + '" aria-pressed="' + (state.font === k) + '" style="font-family:' + FONTS[k].css + '"><b>' + bi(FONTS[k].en, FONTS[k].bn) + "</b><small>The quick brown fox · বাংলা নমুনা</small></button>";
    }).join("");
    var sz = [["s", "Compact", "কমপ্যাক্ট", "12px"], ["m", "Standard", "স্ট্যান্ডার্ড", "13px"], ["l", "Large", "বড়", "14px"]].map(function (x) {
      return '<button type="button" class="cvb-size-btn" data-act="fs" data-v="' + x[0] + '" aria-pressed="' + (state.fs === x[0]) + '"><b>' + bi(x[1], x[2]) + "</b><span>" + esc(L("Text size", "লেখার আকার")) + "</span><i style=\"font-size:" + x[3] + "\">Aa · " + esc(L("Sample text", "নমুনা লেখা")) + "</i></button>";
    }).join("");
    return '<h2 class="cvb-h">' + bi("Templates", "টেমপ্লেটসমূহ") + '</h2><p class="cvb-tip">' + bi("Pick a template and colour, then save your kit as a PDF.", "টেমপ্লেট ও রং বেছে নিন, তারপর কিট PDF হিসেবে সেভ করুন।") + "</p>" +
      '<div class="cvb-grid">' +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Template", "টেমপ্লেট") + '</b><span class="cvb-sec-val">' + tplName() + '</span></div><div class="cvb-tpl">' + tp + "</div></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Colour", "রং") + '</b><span class="cvb-sec-val">' + colorLabel() + '</span></div><div class="cvb-sw">' + swHtml + "</div>" + extra + "</div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Font", "ফন্ট") + '</b><span class="cvb-sec-val">' + bi(FONTS[state.font].en, FONTS[state.font].bn) + '</span></div><div class="cvb-font">' + fs + "</div></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Text size", "লেখার আকার") + '</b><span class="cvb-sec-val">' + sizeName() + '</span></div><div class="cvb-size">' + sz + "</div></div>" +
      '<div class="w2"><div class="cvb-actions"><button type="button" class="btn btn-primary" data-act="pdf">' + bi("Download PDF", "PDF ডাউনলোড") + "</button>" +
      '<button type="button" class="btn btn-ghost" data-act="savefile">' + bi("Save to a file", "ফাইলে সেভ রাখুন") + "</button></div>" +
      '<div class="cvb-status" role="status"></div>' +
      '<p class="cvb-lognote" id="cvb-lognote"></p>' +
      '<p class="cvb-msg" id="cvb-msg" role="status" aria-live="polite"></p>' +
      '<div class="cvb-howto">' + bi("In the print window choose “Save as PDF” as the printer and turn OFF “Headers and footers”. Your kit is plain text inside, so you can copy any part of it into LinkedIn.", "প্রিন্ট উইন্ডোতে প্রিন্টার হিসেবে “Save as PDF” বেছে নিন এবং “Headers and footers” বন্ধ করুন। কিটের লেখা সাধারণ টেক্সট হিসেবে থাকে, তাই যেকোনো অংশ LinkedIn-এ কপি করে নিতে পারবেন।") + "</div></div>" +
      '<div class="cvb-tools w2"><button type="button" data-act="loadfile">' + L("Open a saved file", "সেভ করা ফাইল খুলুন") + '</button><button type="button" data-act="sample">' + L("Fill with an example", "উদাহরণ দিয়ে ভরুন") + '</button><input type="file" id="cvb-file" accept="application/json,.json" hidden></div>' +
      '<button type="button" class="cvb-quiet w2" data-act="clear">' + L("Start over", "নতুন করে শুরু") + "</button>" +
      '<p class="cvb-priv w2">' + bi("Your kit is built on this device. When you download it, a copy is saved to your SHUNCHi profile, so you can open it again any time from My account.", "কিট আপনার ডিভাইসেই তৈরি হয়। ডাউনলোড করলে একটি কপি আপনার SHUNCHi প্রোফাইলে সেভ থাকে, যাতে আমার অ্যাকাউন্ট থেকে যেকোনো সময় আবার খুলতে পারেন।") + "</p></div>";
  }

  /* ---------------------------------------------------------------- Writing-help tab (simple on-device checks) */
  var whHeadline = null, whAbout = null, whPost = null, whKw = null, whKwText = "";
  function helpPane() {
    var h = "";
    if (whHeadline) {
      h = whHeadline.length ? "<ul class=\"cvb-ai-list\">" + whHeadline.map(function (x) { return '<li class="cvb-ai-hit">' + esc(x) + "</li>"; }).join("") + "</ul>"
        : '<p class="cvb-ai-ok">' + bi("Your headline looks good.", "আপনার হেডলাইন ভালো আছে।") + "</p>";
    }
    var a = "";
    if (whAbout) {
      a = whAbout.length ? "<ul class=\"cvb-ai-list\">" + whAbout.map(function (x) { return '<li class="cvb-ai-hit">' + esc(x) + "</li>"; }).join("") + "</ul>"
        : '<p class="cvb-ai-ok">' + bi("Your About section looks good.", "আপনার About ভালো আছে।") + "</p>";
    }
    var p = "";
    if (whPost) {
      p = whPost.length ? "<ul class=\"cvb-ai-list\">" + whPost.map(function (x) { return '<li class="cvb-ai-hit">' + esc(x) + "</li>"; }).join("") + "</ul>"
        : '<p class="cvb-ai-ok">' + bi("Your post looks good.", "আপনার পোস্ট ভালো আছে।") + "</p>";
    }
    var kw = "";
    if (whKw) {
      var m = whKw.matched.map(function (w) { return '<span class="matched">' + esc(w) + "</span>"; }).join("");
      var ms = whKw.missing.map(function (w) { return '<span class="missing">' + esc(w) + "</span>"; }).join("");
      kw = '<p><b>' + bi("In your headline and About", "আপনার হেডলাইন ও About-এ আছে") + " (" + whKw.matched.length + ')</b></p><div class="cvb-kw">' + (m || L("None yet.", "এখনো কিছু নেই।")) + '</div>' +
        '<p><b>' + bi("Missing from your headline and About", "আপনার হেডলাইন ও About-এ নেই") + " (" + whKw.missing.length + ')</b></p><div class="cvb-kw">' + (ms || L("None. Well done.", "কিছু নেই। ভালো।")) + "</div>";
    }
    return '<h2 class="cvb-h">' + bi("Writing help", "লেখার সাহায্য") + '</h2><p class="cvb-tip">' + bi("Simple checks that run on your device. Nothing is sent anywhere.", "সহজ যাচাই আপনার ডিভাইসেই চলে। কিছুই কোথাও পাঠানো হয় না।") + "</p>" +
      '<div class="cvb-ai"><h3>' + bi("Headline check", "হেডলাইন যাচাই") + "</h3>" +
      '<p>' + bi("LinkedIn allows 220 characters, but only about the first 50 show in search results and comments, so your role should come first. Short, specific and honest beats a long list of adjectives.", "LinkedIn-এ ২২০ অক্ষর লেখা যায়, তবে সার্চ ও মন্তব্যে প্রথম প্রায় ৫০ অক্ষরই দেখা যায়, তাই আপনার পদটি আগে রাখুন। লম্বা বিশেষণের তালিকার চেয়ে সংক্ষিপ্ত, নির্দিষ্ট ও সত্য কথা ভালো।") + '</p>' +
      '<p class="cvb-ai-count">' + state.headline.length + " / " + HEADLINE_MAX + " " + L("characters", "অক্ষর") + "</p>" +
      '<button type="button" class="btn btn-ghost" data-act="wh-headline">' + bi("Check now", "এখনই যাচাই করুন") + "</button>" + h + "</div>" +
      '<div class="cvb-ai"><h3>' + bi("About check", "About যাচাই") + "</h3>" +
      '<p>' + bi("LinkedIn allows 2,600 characters, but only the first two lines show before “see more”. Open with who you help and one result, write in the first person, and end with how to reach you.", "LinkedIn-এ ২,৬০০ অক্ষর লেখা যায়, তবে “see more”-এর আগে প্রথম দুই লাইনই দেখা যায়। কাদের সাহায্য করেন আর একটি ফলাফল দিয়ে শুরু করুন, “আমি” বলে লিখুন, আর শেষে যোগাযোগের উপায় দিন।") + '</p>' +
      '<p class="cvb-ai-count">' + state.about.length + " / " + ABOUT_MAX + " " + L("characters", "অক্ষর") + "</p>" +
      '<button type="button" class="btn btn-ghost" data-act="wh-about">' + bi("Check now", "এখনই যাচাই করুন") + "</button>" + a + "</div>" +
      '<div class="cvb-ai"><h3>' + bi("Post check", "পোস্ট যাচাই") + "</h3>" +
      '<p>' + bi("A LinkedIn post can hold 3,000 characters, but only about the first 210 show before “see more”. Put the tension in line one, use short paragraphs, and end with a clear question or invitation.", "LinkedIn পোস্টে ৩,০০০ অক্ষর লেখা যায়, তবে “see more”-এর আগে প্রথম প্রায় ২১০ অক্ষরই দেখা যায়। প্রথম লাইনেই আকর্ষণ রাখুন, ছোট অনুচ্ছেদে লিখুন, আর শেষে স্পষ্ট প্রশ্ন বা আমন্ত্রণ দিন।") + '</p>' +
      '<p class="cvb-ai-count">' + state.post.length + " / " + POST_MAX + " " + L("characters", "অক্ষর") + "</p>" +
      '<button type="button" class="btn btn-ghost" data-act="wh-post">' + bi("Check now", "এখনই যাচাই করুন") + "</button>" + p + "</div>" +
      '<div class="cvb-ai"><h3>' + bi("Job-advert words", "চাকরির বিজ্ঞপ্তির শব্দ") + "</h3>" +
      '<p>' + bi("Paste a job advert below. It picks out the important words and shows which ones your headline and About already have.", "নিচে চাকরির বিজ্ঞপ্তি পেস্ট করুন। এটি গুরুত্বপূর্ণ শব্দগুলো বের করে দেখাবে আপনার হেডলাইন ও About-এ কোনগুলো আছে আর কোনগুলো নেই।") + '</p>' +
      '<textarea id="cvb-ats" rows="5" placeholder="' + esc(L("Paste the job advert here…", "এখানে চাকরির বিজ্ঞপ্তি পেস্ট করুন…")) + '">' + esc(whKwText) + '</textarea>' +
      '<button type="button" class="btn btn-ghost" data-act="wh-kw">' + bi("Check the words", "শব্দগুলো যাচাই করুন") + "</button>" + kw + "</div>";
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
  function countLine(id) { return '<div class="cvb-count" data-count-for="' + id + '"></div>'; }
  function presetChips(kind, list, cur) {
    return '<div class="cvb-helper w2"><span>' + bi(kind === "headline" ? "Fill from a style:" : "Fill from a structure:", kind === "headline" ? "ধরন থেকে ভরুন:" : "কাঠামো থেকে ভরুন:") + "</span>" +
      list.map(function (x) {
        var on = cur === x.headline || cur === x.about;
        return '<button type="button" data-act="' + (kind === "headline" ? "preset" : "aboutpreset") + '" data-v="' + x.id + '"' + (on ? ' aria-pressed="true"' : "") + ">" + L(x.en, x.bn) + "</button>";
      }).join("") + "</div>";
  }
  var shownExtra = {}; /* optional drawer fields revealed by "Add details" chips */
  function optFld(path, en, bn, phEn, phBn, o) {
    if (getp(path) || shownExtra[path]) return fld(path, en, bn, phEn, phBn, o);
    return '<button type="button" class="cvb-addchip" data-act="showfield" data-f="' + path + '">+ ' + bi(en, bn) + "</button>";
  }
  function drawerFields(secId) {
    if (secId === "headline") {
      return fld("name", "Your name", "আপনার নাম", "Rahim Uddin", "রহিম উদ্দিন", { w2: true, max: 80 }) +
        fld("title", "Current job title", "বর্তমান পদবি", "Senior Sales Executive", "সিনিয়র সেলস এক্সিকিউটিভ", { w2: true, max: 100 }) +
        fld("company", "Company", "প্রতিষ্ঠান", "ABC Trading Ltd.", "এবিসি ট্রেডিং লিমিটেড", { w2: true, max: 120 }) +
        fld("location", "Location", "অবস্থান", "Dhaka, Bangladesh", "ঢাকা, বাংলাদেশ") +
        fld("industry", "Industry", "শিল্প", "Retail & Distribution", "খুচরা ও বিতরণ") +
        fld("headline", "Headline", "হেডলাইন", "Senior Sales Executive | Helping Dhaka retailers grow…", "সিনিয়র সেলস এক্সিকিউটিভ | ঢাকার খুচরা বিক্রেতাদের সাহায্য…",
          { w2: true, ta: true, rows: 3, max: HEADLINE_MAX, hint: ["LinkedIn allows 220 characters. Put your role in the first 50 — that is what shows in search results and comments.", "LinkedIn-এ ২২০ অক্ষর লেখা যায়। প্রথম ৫০ অক্ষরে আপনার পদ রাখুন — সার্চ ও মন্তব্যে সেটুকুই দেখা যায়।"] }) +
        '<div class="w2">' + countLine("headline") + "</div>" +
        presetChips("headline", HEADLINE_STYLES, state.headline) +
        '<div class="cvb-actions w2"><button type="button" class="btn btn-primary" data-act="copy" data-copy="headline">' + bi("Copy headline", "হেডলাইন কপি করুন") + "</button></div>";
    }
    if (secId === "about") {
      return fld("about", "About", "About", "I help Dhaka retailers sell more…", "আমি ঢাকার খুচরা বিক্রেতাদের বেশি বিক্রি করতে সাহায্য করি…",
          { w2: true, ta: true, rows: 10, max: ABOUT_MAX, hint: ["LinkedIn allows 2,600 characters. Only the first two lines show before “see more”, so open with who you help and one result.", "LinkedIn-এ ২,৬০০ অক্ষর লেখা যায়। “see more”-এর আগে প্রথম দুই লাইনই দেখা যায়, তাই কাদের সাহায্য করেন আর একটি ফলাফল দিয়ে শুরু করুন।"] }) +
        '<div class="w2">' + countLine("about") + "</div>" +
        presetChips("about", ABOUT_STRUCTURES, state.about) +
        '<div class="cvb-actions w2"><button type="button" class="btn btn-primary" data-act="copy" data-copy="about">' + bi("Copy About", "About কপি করুন") + "</button></div>";
    }
    if (secId === "post") {
      var tags = HASHTAGS.map(function (t) {
        var on = (" " + state.hashtags + " ").indexOf(" " + t + " ") >= 0;
        return '<button type="button" class="cvb-chip' + (on ? " on" : "") + '" data-act="tag" data-v="' + t + '" aria-pressed="' + on + '">' + esc(t) + "</button>";
      }).join("");
      return fld("post", "Post", "পোস্ট", "Small habit, big result…", "ছোট অভ্যাস, বড় ফলাফল…",
          { w2: true, ta: true, rows: 10, max: POST_MAX, hint: ["A post can hold 3,000 characters, but only about the first 210 show before “see more”. Put the tension in line one.", "পোস্টে ৩,০০০ অক্ষর লেখা যায়, তবে “see more”-এর আগে প্রথম প্রায় ২১০ অক্ষরই দেখা যায়। প্রথম লাইনেই আকর্ষণ রাখুন।"] }) +
        '<div class="w2">' + countLine("post") + "</div>" +
        selFld("postCta", "Call to action", "আহ্বান", CTA_OPTIONS) +
        '<div class="cvb-helper w2"><span>' + bi("Post helpers:", "পোস্টের সহায়তা:") + "</span>" +
        '<button type="button" data-act="spacing">' + L("Add line breaks", "লাইন ফাঁকা করুন") + "</button>" +
        '<button type="button" data-act="addcta">' + L("Add call to action", "আহ্বান যোগ করুন") + "</button>" +
        '<p class="cvb-helper-msg" id="cvb-helper-msg" role="status"></p></div>' +
        '<div class="w2"><span class="cvb-lab" style="margin-top:0">' + bi("Hashtags — tap to add or remove", "হ্যাশট্যাগ — যোগ বা সরাতে ট্যাপ করুন") + '</span><div class="cvb-chips">' + tags + "</div>" +
        fld("hashtags", "Your hashtags", "আপনার হ্যাশট্যাগ", "#Sales #Dhaka", "#Sales #Dhaka", { w2: true, max: 300 }) +
        '<div class="cvb-actions"><button type="button" class="btn btn-ghost" data-act="addtags">' + L("Add hashtags to post", "পোস্টে হ্যাশট্যাগ যোগ করুন") + "</button>" +
        '<button type="button" class="btn btn-primary" data-act="copy" data-copy="post">' + bi("Copy post", "পোস্ট কপি করুন") + "</button></div></div>";
    }
    if (secId === "review") {
      var rows = REVIEW_ITEMS.map(function (it) {
        var done = !!state.review[it.id];
        return '<label class="cvb-check' + (done ? " done" : "") + '"><input type="checkbox" data-k="review.' + it.id + '"' + (done ? " checked" : "") + ">" +
          '<span><b>' + bi(it.en, it.bn) + "</b><small>" + bi(it.fix[0], it.fix[1]) + "</small></span>" +
          '<i>' + (done ? "✓" : "") + "</i></label>";
      }).join("");
      return '<div class="cvb-score w2"><div class="cvb-score-bar"><b style="width:' + Math.round(100 * reviewScore() / REVIEW_ITEMS.length) + '%"></b></div><span>' + reviewScore() + " / " + REVIEW_ITEMS.length + " — " + esc(reviewLabel(reviewScore())) + "</span></div>" +
        '<p class="cvb-sec-note w2">' + bi("This score covers the 8 items below. LinkedIn's own All-Star rating also needs education, two past roles and 50+ connections, which this tool does not check.", "এই স্কোর নিচের ৮টি বিষয়ের উপর। LinkedIn-এর নিজের All-Star রেটিংয়ের জন্য শিক্ষা, দুটি আগের চাকরি ও ৫০+ সংযোগও লাগে, যা এই টুল যাচাই করে না।") + "</p>" +
        '<div class="cvb-actions w2"><button type="button" class="btn btn-ghost" data-act="autocheck">' + bi("Check automatically from my text", "আমার লেখা থেকে স্বয়ংক্রিয় যাচাই") + "</button></div>" +
        '<div class="w2">' + rows + "</div>" +
        optFld("url", "Your custom LinkedIn URL", "আপনার নিজের LinkedIn URL", "linkedin.com/in/rahimuddin", "linkedin.com/in/rahimuddin", { w2: true, max: 160, hint: ["Claim a short URL on LinkedIn, then paste it here so it is saved in your kit.", "LinkedIn-এ ছোট URL নিয়ে এখানে বসান, যাতে কিটে সেভ থাকে।"] });
    }
    return "";
  }
  function openDrawer(secId) {
    closeDrawer();
    drawerSec = secId;
    var sd = secDef(secId);
    var dr = document.createElement("div"); dr.className = "cvb-drawer"; dr.setAttribute("role", "dialog"); dr.setAttribute("aria-modal", "true");
    dr.innerHTML = '<div class="cvb-drawer-handle" aria-hidden="true"></div>'
      + '<div class="cvb-drawer-head"><div class="cvb-drawer-t"><h3>' + bi(sd.en, sd.bn) + '</h3>' + (drawerSub(secId) ? '<p>' + drawerSub(secId) + "</p>" : "") + '</div><button type="button" class="cvb-drawer-x" data-act="drawer-close" aria-label="' + esc(L("Close", "বন্ধ করুন")) + '">✕</button></div>'
      + '<div class="cvb-drawer-body"><div class="cvb-grid">' + visRow(secId) + drawerFields(secId) + "</div></div>"
      + '<div class="cvb-drawer-err" role="alert"></div>'
      + '<div class="cvb-drawer-foot"><button type="button" class="cvb-btn ghost" data-act="drawer-close">' + L("Cancel", "বাতিল") + '</button><button type="button" class="cvb-btn primary" data-act="drawer-done">' + L("Done", "শেষ") + "</button></div>";
    var scrim = document.createElement("div");
    scrim.className = "cvb-scrim";
    scrim.setAttribute("data-act", "drawer-close");
    root.appendChild(scrim);
    root.appendChild(dr);
    counter();
    if (pendingFocusK) { var f = dr.querySelector('[data-k="' + pendingFocusK + '"]'); pendingFocusK = null; if (f) f.focus(); }
  }
  function openAddSec() {
    closeDrawer();
    drawerAddSec = true;
    var hidden = SECTIONS.filter(function (sd) { return state.secShow[sd.id] === false; });
    var h = '<div class="cvb-drawer-handle" aria-hidden="true"></div>';
    h += '<div class="cvb-drawer-head"><div class="cvb-drawer-t"><h3>' + bi("Add section", "সেকশন যোগ করুন") + "</h3><p>" + bi("Add a section back to your kit.", "কিটে একটি সেকশন আবার যোগ করুন।") + '</p></div><button type="button" class="cvb-drawer-x" data-act="drawer-close" aria-label="' + esc(L("Close", "বন্ধ করুন")) + '">✕</button></div>';
    h += '<div class="cvb-drawer-body">';
    if (!hidden.length) h += '<p class="cvb-addsec-done">' + bi("All sections are already added.", "সব সেকশনই যোগ করা হয়ে গেছে।") + "</p>";
    else hidden.forEach(function (sd) {
      h += '<button type="button" class="cvb-addsec-row" data-act="addsec-pick" data-sec="' + sd.id + '"><span class="cvb-sec-tile">' + iconSvg(ICON_FOR[sd.id]) + '</span><span class="cvb-sec-name">' + bi(sd.en, sd.bn) + '</span><span class="cvb-sec-plus" aria-hidden="true">+</span></button>';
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

  function renderDrawer() { if (drawerAddSec) { openAddSec(); return; } if (drawerSec) { var keep = drawerSec; closeDrawer(); openDrawer(keep); } }

  function closeDrawer() {
    drawerSec = null; drawerAddSec = false;
    $$(".cvb-drawer", root).forEach(function (el) { el.remove(); });
    $$(".cvb-scrim", root).forEach(function (el) { el.remove(); });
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
    if (step === 0) setView("edit");
    renderTabs(); renderBody(); fitMinis(); fit();
  }


  /* ---------------------------------------------------------------- template thumbnails */
  function thumb(id) {      // tiny drawing of each template
    var c = "#9AA7BD", a = "var(--accent)";
    var base = '<svg viewBox="0 0 60 80" aria-hidden="true"><rect width="60" height="80" rx="3" fill="#fff" stroke="#D5DCE8"/>';
    var l = function (y, w, col) { return '<rect x="8" y="' + y + '" width="' + w + '" height="3" rx="1.5" fill="' + (col || c) + '"/>'; };
    if (id === "modern") return base + '<rect width="60" height="20" rx="3" fill="' + a + '"/><rect x="8" y="7" width="24" height="4" rx="2" fill="#fff"/>' + l(28, 44) + l(35, 38) + l(42, 44) + l(54, 30) + l(61, 40) + "</svg>";
    if (id === "minimal") return base + '<rect x="8" y="8" width="26" height="5" rx="2" fill="#111827"/>' + l(20, 44, "#111827").replace('height="3"', 'height="1"') + l(26, 40) + l(33, 44) + l(46, 44, "#111827").replace('height="3"', 'height="1"') + l(52, 36) + "</svg>";
    if (id === "executive") return base + '<rect width="60" height="22" rx="3" fill="' + a + '"/><rect x="17" y="7" width="26" height="4" rx="2" fill="#fff"/><rect x="21" y="14" width="18" height="2" rx="1" fill="#fff" opacity=".8"/>' + l(30, 44) + l(38, 38) + l(46, 44) + l(58, 30) + l(66, 40) + "</svg>";
    if (id === "bold") return base + '<rect x="0" y="6" width="60" height="18" fill="#E7EEFC"/><rect x="0" y="6" width="4" height="18" fill="' + a + '"/><rect x="9" y="11" width="28" height="5" rx="2" fill="' + a + '"/><rect x="9" y="19" width="22" height="2" rx="1" fill="' + c + '"/>' + l(30, 44) + l(37, 38) + l(48, 44) + l(60, 30) + l(67, 40) + "</svg>";
    if (id === "elegant") return base + '<rect x="17" y="8" width="26" height="4" rx="2" fill="#1F2937"/><rect x="8" y="16" width="44" height="1" fill="' + a + '"/><rect x="8" y="18.5" width="44" height="1" fill="' + a + '"/>' + l(27, 44) + l(34, 38) + '<rect x="21" y="45" width="18" height="2" rx="1" fill="' + a + '"/>' + l(52, 44) + l(59, 36) + "</svg>";
    if (id === "creative") return base + '<rect x="0" width="5" height="80" fill="' + a + '"/><rect x="11" y="8" width="26" height="5" rx="2" fill="' + a + '"/>' + l(20, 41) + l(27, 36) + l(38, 41) + l(50, 30) + l(57, 41) + l(64, 34) + "</svg>";
    if (id === "compact") return base + '<rect x="8" y="8" width="24" height="5" rx="2" fill="' + a + '"/><rect x="8" y="17" width="44" height="2" fill="' + a + '"/>' + l(24, 44) + l(31, 40) + l(38, 44) + l(45, 36) + l(52, 44) + l(59, 40) + l(66, 36) + "</svg>";
    if (id === "formal") return base + '<rect x="14" y="8" width="32" height="5" rx="2" fill="' + a + '"/><rect x="8" y="18" width="44" height="1" fill="' + a + '"/><rect x="8" y="20.5" width="44" height="1" fill="' + a + '"/>' + l(28, 44) + l(35, 38) + l(42, 44) + l(54, 30, a) + l(62, 40) + "</svg>";
    if (id === "banner") return base + '<rect width="60" height="24" rx="3" fill="' + a + '"/><circle cx="48" cy="12" r="6" fill="#fff" opacity=".7"/><rect x="8" y="9" width="26" height="5" rx="2" fill="#fff"/>' + '<rect x="8" y="32" width="26" height="3" rx="1.5" fill="' + c + '"/><rect x="8" y="39" width="22" height="3" rx="1.5" fill="' + c + '"/><rect x="8" y="46" width="26" height="3" rx="1.5" fill="' + c + '"/><rect x="40" y="32" width="12" height="3" rx="1.5" fill="' + a + '"/><rect x="40" y="39" width="12" height="3" rx="1.5" fill="' + c + '"/><rect x="40" y="46" width="12" height="3" rx="1.5" fill="' + c + '"/></svg>';
    return base + '<rect x="14" y="8" width="32" height="5" rx="2" fill="' + a + '"/><rect x="8" y="18" width="44" height="1.5" fill="' + a + '"/>' + l(26, 44) + l(33, 38) + l(40, 44) + l(52, 30, a) + l(60, 40) + "</svg>";
  }

  /* ---------------------------------------------------------------- kit rendering */
  function tint(hex, a) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; function m(x) { return Math.round(255 - (255 - x) * a); } return "rgb(" + m(r) + "," + m(g) + "," + m(b) + ")"; }
  function secOn(d, id) { return !d.secShow || d.secShow[id] !== false; }
  function para(text) { var t = String(text || "").trim(); return t ? "<p>" + esc(t).replace(/\n/g, "<br>") + "</p>" : ""; }
  function initials(name) {
    var parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "•";
    return (parts[0].charAt(0) + (parts.length > 1 ? parts[parts.length - 1].charAt(0) : "")).toUpperCase();
  }
  /* About with the "see more" fold marked after the first two lines. */
  function aboutWithFold(text) {
    var lines = String(text || "").trim().split("\n");
    if (lines.length <= 2) return para(text);
    var head = lines.slice(0, 2).join("\n"), rest = lines.slice(2).join("\n");
    return "<p>" + esc(head).replace(/\n/g, "<br>") + ' <span class="lk-fold">…see more</span></p>' + para(rest);
  }
  function buildKit(d, sample) {
    var head = "", about = "", post = "", review = "";
    var name = d.name || L("Your Name", "আপনার নাম");
    if (secOn(d, "headline")) {
      var meta = [d.title, d.company, d.location].filter(Boolean).join(" · ");
      head = '<header class="lt-hd lk-head"><div class="lk-avatar">' + esc(initials(d.name)) + '</div>' +
        "<h1>" + esc(name) + "</h1>" +
        (d.headline ? '<div class="lk-headline">' + esc(d.headline) + "</div>" : "") +
        (meta ? '<div class="lt-ct"><span>' + esc(meta) + "</span></div>" : "") +
        (d.industry ? '<div class="lt-ct"><span>' + esc(d.industry) + "</span></div>" : "") +
        (d.url ? '<div class="lt-ct"><span>' + esc(d.url) + "</span></div>" : "") + "</header>";
    }
    if (secOn(d, "about") && d.about) {
      about = '<section class="lk-sec"><h2>' + L("About", "About") + "</h2>" + aboutWithFold(d.about) + "</section>";
    }
    if (secOn(d, "post") && d.post) {
      var p = d.post, foldAt = POST_FOLD;
      var shown = p.length > foldAt ? p.slice(0, foldAt) + "…" : p;
      post = '<section class="lk-sec"><h2>' + L("Post", "পোস্ট") + "</h2>" +
        '<div class="lk-post"><div class="lk-post-h"><span class="lk-avatar sm">' + esc(initials(d.name)) + "</span><b>" + esc(name) + "</b></div>" +
        "<p>" + esc(shown).replace(/\n/g, "<br>") + (p.length > foldAt ? ' <span class="lk-fold">…see more</span>' : "") + "</p>" +
        (p.length > foldAt ? '<p class="lk-post-rest">' + esc(p.slice(foldAt)).replace(/\n/g, "<br>") + "</p>" : "") +
        "</div></section>";
    }
    if (secOn(d, "review")) {
      var sc = 0; REVIEW_ITEMS.forEach(function (it) { if (d.review[it.id]) sc++; });
      var items = REVIEW_ITEMS.map(function (it) {
        return '<li class="' + (d.review[it.id] ? "done" : "") + '">' + (d.review[it.id] ? "✓ " : "○ ") + esc(L(it.en, it.bn)) + "</li>";
      }).join("");
      review = '<section class="lk-sec"><h2>' + L("Profile review", "প্রোফাইল যাচাই") + "</h2>" +
        '<div class="cvb-score"><div class="cvb-score-bar"><b style="width:' + Math.round(100 * sc / REVIEW_ITEMS.length) + '%"></b></div><span>' + sc + " / " + REVIEW_ITEMS.length + "</span></div>" +
        '<ul class="lk-review">' + items + "</ul></section>";
    }
    var cls = "lt t-" + d.tpl + (sample ? " sample" : "");
    var fs = { s: "12px", m: "13px", l: "14px" }[d.fs];
    return '<div id="cvb-sheet" class="' + cls + '" style="--c:' + d.color + ";--c-soft:" + tint(d.color, 0.12) + ";--fs:" + fs + ";--ltfont:" + FONTS[d.font].css + '">' +
      '<div class="lt-in">' + head + about + post + review + "</div></div>";
  }

  var sheetWrap = $("#cvb-scale"), stage = $("#cvb-stage"), pvNote = $("#cvb-pvnote");
  var raf = 0;
  function renderCV() {
    if (typeof requestAnimationFrame === "function") {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () { renderCVNow(); });
    } else renderCVNow();
  }
  function renderCVNow() {
    var sample = isEmpty();
    sheetWrap.innerHTML = buildKit(sample ? sampleState() : state, sample);
    pvNote.textContent = sample ? L("Example preview. Start typing to make it yours.", "এটি উদাহরণ। লিখতে শুরু করলেই আপনার কিট দেখাবে।") : L("Live preview (A4)", "লাইভ প্রিভিউ (A4)");
    var tp = $("#cvb-tplname"); if (tp) tp.innerHTML = tplName();
    fit();
  }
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
  function helperMsg(t) { var m = $("#cvb-helper-msg"); if (m) m.textContent = t || ""; }
  function runSpacing() {
    var cur = String(state.post || "");
    var out = cur.replace(/\r\n/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n")
      .replace(/([^\n])\n([^\n])/g, "$1\n\n$2").replace(/^\s+|\s+$/g, "");
    if (out !== cur) { state.post = out; var ta = document.querySelector('.cvb-drawer [data-k="post"]'); if (ta) ta.value = out; save(); renderCV(); scheduleAutosave(); counter(); }
    helperMsg(L("Line breaks added between paragraphs.", "অনুচ্ছেদের মাঝে ফাঁকা লাইন দেওয়া হয়েছে।"));
  }
  function runAddCta() {
    if (state.postCta === "none") { helperMsg(L("Pick a call to action first.", "আগে একটি আহ্বান বেছে নিন।")); return; }
    var line = CTA_TEXT[state.postCta];
    if (String(state.post || "").indexOf(line) >= 0) { helperMsg(L("That call to action is already in your post.", "এই আহ্বানটি পোস্টে ইতিমধ্যে আছে।")); return; }
    state.post = (String(state.post || "").trim() + "\n\n" + line).trim();
    var ta = document.querySelector('.cvb-drawer [data-k="post"]'); if (ta) ta.value = state.post;
    save(); renderCV(); scheduleAutosave(); counter(); updateCounts();
    helperMsg(L("Call to action added.", "আহ্বান যোগ করা হয়েছে।"));
  }
  function toggleTag(tag) {
    var tags = String(state.hashtags || "").split(/\s+/).filter(Boolean);
    var i = tags.indexOf(tag);
    if (i >= 0) tags.splice(i, 1); else tags.push(tag);
    state.hashtags = tags.join(" ");
    var inp = document.querySelector('.cvb-drawer [data-k="hashtags"]'); if (inp) inp.value = state.hashtags;
    save(); scheduleAutosave(); renderDrawer();
  }
  function addTagsToPost() {
    var tags = String(state.hashtags || "").trim();
    if (!tags) { helperMsg(L("Add some hashtags first.", "আগে কিছু হ্যাশট্যাগ যোগ করুন।")); return; }
    if (String(state.post || "").indexOf(tags.split(/\s+/)[0]) >= 0) { helperMsg(L("Those hashtags are already in your post.", "এই হ্যাশট্যাগগুলো পোস্টে ইতিমধ্যে আছে।")); return; }
    state.post = (String(state.post || "").trim() + "\n\n" + tags).trim();
    var ta = document.querySelector('.cvb-drawer [data-k="post"]'); if (ta) ta.value = state.post;
    save(); renderCV(); scheduleAutosave(); counter(); updateCounts();
    helperMsg(L("Hashtags added to your post.", "পোস্টে হ্যাশট্যাগ যোগ করা হয়েছে।"));
  }
  /* Writing-help tab logic — simple on-device checks, no network. */
  function runWhHeadline() {
    var issues = [], h = String(state.headline || "");
    if (!h.trim()) issues.push(L("Write a headline first.", "আগে একটি হেডলাইন লিখুন।"));
    else {
      if (h.length > HEADLINE_MAX) issues.push(L("Your headline is over the 220-character limit.", "আপনার হেডলাইন ২২০ অক্ষরের সীমা ছাড়িয়ে গেছে।"));
      if (h.length < 40) issues.push(L("Your headline is very short. Aim for at least 40 characters with your role and one result.", "আপনার হেডলাইন খুব ছোট। পদ ও একটি ফলাফলসহ কমপক্ষে ৪০ অক্ষর রাখার চেষ্টা করুন।"));
      var first50 = h.slice(0, 50).toLowerCase();
      var roleWords = ["sales", "executive", "manager", "developer", "designer", "marketing", "engineer", "accountant", "teacher", "founder", "graduate", "analyst", "consultant", "officer", "lead", "specialist"];
      if (!roleWords.some(function (w) { return first50.indexOf(w) >= 0; })) issues.push(L("Your role does not appear in the first 50 characters — that is all most people see in search results.", "প্রথম ৫০ অক্ষরে আপনার পদটি নেই — সার্চে বেশিরভাগ মানুষ এটুকুই দেখে।"));
      var low = h.toLowerCase();
      WEAK_WORDS.forEach(function (w) { if (low.indexOf(w) >= 0) issues.push(L("“" + w + "” is overused on LinkedIn. Replace it with something specific.", "“" + w + "” LinkedIn-এ বহুব্যবহৃত। এর বদলে নির্দিষ্ট কিছু লিখুন।")); });
      if (h.indexOf("|") < 0 && h.indexOf("·") < 0 && h.indexOf("—") < 0 && h.length > 60) issues.push(L("Use | or · to separate your role, skills and result — it is easier to scan.", "পদ, দক্ষতা ও ফলাফল আলাদা করতে | বা · ব্যবহার করুন — পড়তে সহজ হয়।"));
    }
    whHeadline = issues; renderBody();
  }
  function runWhAbout() {
    var issues = [], a = String(state.about || "");
    if (!a.trim()) issues.push(L("Write your About section first.", "আগে আপনার About লিখুন।"));
    else {
      if (a.length > ABOUT_MAX) issues.push(L("Your About section is over the 2,600-character limit.", "আপনার About ২,৬০০ অক্ষরের সীমা ছাড়িয়ে গেছে।"));
      if (a.length < 200) issues.push(L("Your About section is short. Aim for at least 200 characters: hook, proof and a call to action.", "আপনার About ছোট। কমপক্ষে ২০০ অক্ষর রাখুন: আকর্ষণ, প্রমাণ ও আহ্বান।"));
      var first2 = a.split("\n").slice(0, 2).join(" ").toLowerCase();
      if (first2.indexOf("passionate") >= 0 || first2.indexOf("hardworking") >= 0 || first2.indexOf("experienced professional") >= 0) issues.push(L("Your first two lines use a tired opener. Start with who you help and one real result instead.", "প্রথম দুই লাইনে ক্লান্তিকর শুরু আছে। কাদের সাহায্য করেন আর একটি আসল ফলাফল দিয়ে শুরু করুন।"));
      if (a.toLowerCase().indexOf(" i ") < 0 && a.toLowerCase().indexOf("i ") !== 0 && a.toLowerCase().indexOf("\ni ") < 0) issues.push(L("Write in the first person (“I help…”) — LinkedIn is a first-person platform.", "“আমি” বলে লিখুন (“I help…”) — LinkedIn প্রথম পুরুষের প্ল্যাটফর্ম।"));
      var low = a.toLowerCase();
      if (low.indexOf("message") < 0 && low.indexOf("contact") < 0 && low.indexOf("connect") < 0 && low.indexOf("reach") < 0) issues.push(L("No call to action found. End with how people can reach you.", "কোনো আহ্বান পাওয়া যায়নি। শেষে যোগাযোগের উপায় দিন।"));
    }
    whAbout = issues; renderBody();
  }
  function runWhPost() {
    var issues = [], p = String(state.post || "");
    if (!p.trim()) issues.push(L("Write a post first.", "আগে একটি পোস্ট লিখুন।"));
    else {
      if (p.length > POST_MAX) issues.push(L("Your post is over the 3,000-character limit.", "আপনার পোস্ট ৩,০০০ অক্ষরের সীমা ছাড়িয়ে গেছে।"));
      if (p.length < 100) issues.push(L("Your post is very short. Posts under 400 characters usually get less engagement — add a story or an example.", "আপনার পোস্ট খুব ছোট। ৪০০ অক্ষরের কম পোস্টে সাধারণত কম সাড়া মেলে — একটি গল্প বা উদাহরণ যোগ করুন।"));
      var firstLine = p.split("\n")[0] || "";
      if (firstLine.length > 80) issues.push(L("Your first line is long. Keep the hook to one short sentence — that is what shows before “see more”.", "প্রথম লাইনটি লম্বা। আকর্ষণটি একটি ছোট বাক্যে রাখুন — “see more”-এর আগে সেটুকুই দেখা যায়।"));
      if (p.indexOf("?") < 0 && p.toLowerCase().indexOf("comment") < 0 && p.toLowerCase().indexOf("message") < 0) issues.push(L("No question or invitation found. End with a question so people reply.", "কোনো প্রশ্ন বা আমন্ত্রণ পাওয়া যায়নি। শেষে একটি প্রশ্ন দিন, যাতে মানুষ উত্তর দেয়।"));
      var tags = (p.match(/#\w+/g) || []).length;
      if (tags === 0) issues.push(L("No hashtags. Add 3–5 relevant hashtags so people can find your post.", "কোনো হ্যাশট্যাগ নেই। পোস্টটি খুঁজে পেতে ৩–৫টি প্রাসঙ্গিক হ্যাশট্যাগ যোগ করুন।"));
      if (tags > 8) issues.push(L("You have " + tags + " hashtags. Keep it to 3–5 — more looks like spam.", "আপনার " + tags + "টি হ্যাশট্যাগ আছে। ৩–৫টিতে রাখুন — বেশি হলে স্প্যাম মনে হয়।"));
    }
    whPost = issues; renderBody();
  }
  function runWhKw() {
    var ta = $("#cvb-ats"); whKwText = ta ? ta.value : whKwText;
    var freq = {};
    whKwText.toLowerCase().replace(/[^a-zà-ÿ\s]/g, " ").split(/\s+/).forEach(function (w) {
      if (w.length >= 4 && STOPWORDS.indexOf(w) < 0) freq[w] = (freq[w] || 0) + 1;
    });
    var words = Object.keys(freq).sort(function (a, b) { return freq[b] - freq[a]; }).slice(0, 25);
    var kitText = [state.headline, state.about, state.title, state.industry].join(" ").toLowerCase();
    whKw = { matched: words.filter(function (w) { return kitText.indexOf(w) >= 0; }), missing: words.filter(function (w) { return kitText.indexOf(w) < 0; }) };
    renderBody();
    var ta2 = $("#cvb-ats"); if (ta2) ta2.focus();
  }
  function autoCheck() {
    state.review.headline = state.headline.trim().length >= 40;
    state.review.about = state.about.trim().length >= 200;
    state.review.activity = state.post.trim().length >= 20;
    save(); scheduleAutosave(); renderBody(true); renderTabs(); renderCV();
  }

  /* ---------------------------------------------------------------- copy + events */
  function msg(t, kind) { var m = $("#cvb-msg"); if (m) { m.textContent = t || ""; m.className = "cvb-msg" + (kind ? " " + kind : ""); } }
  function copyText(text, label) {
    if (!String(text || "").trim()) { msg(L("Nothing to copy yet — write it first.", "কপি করার মতো এখনো কিছু নেই — আগে লিখুন।"), "err"); return; }
    function done() { msg(L(label + " copied to clipboard.", label + " ক্লিপবোর্ডে কপি হয়েছে।"), "ok"); }
    function fail() { msg(L("Could not copy. Select the text and copy it by hand.", "কপি করা যায়নি। লেখাটি সিলেক্ট করে নিজে কপি করুন।"), "err"); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done, fail); });
    } else fallbackCopy(text, done, fail);
  }
  function fallbackCopy(text, done, fail) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand ? document.execCommand("copy") : false;
      ta.remove();
      if (ok) done(); else fail();
    } catch (e) { fail(); }
  }
  function copyWhich(which) {
    if (which === "headline") copyText(state.headline, L("Headline", "হেডলাইন"));
    else if (which === "about") copyText(state.about, L("About", "About"));
    else if (which === "post") copyText(state.post, L("Post", "পোস্ট"));
  }
  function onInput(e) {
    var t = e.target;
    if (t.id === "cvb-color-custom") { state.color = t.value; renderCV(); return; }
    var k = t.getAttribute && t.getAttribute("data-k");
    if (!k) return;
    var val = t.type === "checkbox" ? t.checked : t.value;
    if (typeof val === "string") {   /* LinkedIn limits: clamp pasted text too, not just typing */
      var max = k === "headline" ? HEADLINE_MAX : k === "about" ? ABOUT_MAX : k === "post" ? POST_MAX : 0;
      if (max && val.length > max) { val = val.slice(0, max); t.value = val; }
    }
    setp(k, val);
    if (t.type === "checkbox" || t.tagName === "SELECT") { renderBody(true); if (drawerSec) renderDrawer(); }
    save(); scheduleAutosave(); renderCV(); counter(); renderTabs();
  }
  root.addEventListener("input", onInput);
  root.addEventListener("change", function (e) {
    var t = e.target;
    if (t.classList && t.classList.contains("cvb-vis-cb")) { state.secShow[t.getAttribute("data-sec")] = t.checked; changed(true); return; }
    if (t.id === "cvb-file" && t.files && t.files[0]) readFile(t.files[0]);
    else if (t.id === "cvb-color-custom") { state.color = t.value; if (window.SHChrome) SHChrome.addRecentColor(t.value); changed(true); }
    else if (t.tagName === "SELECT") onInput(e);
  });

  root.addEventListener("click", function (e) {
    var g = e.target.closest("[data-go]");
    if (g) { go(+g.getAttribute("data-go")); return; }
    var b = e.target.closest("[data-act]");
    if (!b) return;
    var act = b.getAttribute("data-act"), v = b.getAttribute("data-v");
    var sec = b.getAttribute("data-sec");
    if (act === "tab") { go(+b.getAttribute("data-step")); return; }
    if (act === "preview") { var pv = root.querySelector(".cvb-pv"); if (pv && pv.scrollIntoView) pv.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    if (act === "view") { closeDrawer(); setView(v); return; }
    if (act === "sec-row") { if (sec === "headline") { headlineOpen = !headlineOpen; renderBody(); } else openDrawer(sec); return; }
    if (act === "addsec") { openAddSec(); return; }
    if (act === "addsec-pick") { state.secShow[sec] = true; closeDrawer(); changed(true); return; }
    if (act === "open") { openDrawer(sec); return; }
    if (act === "showfield") { var f = b.getAttribute("data-f"); shownExtra[f] = true; renderDrawer(); var el = root.querySelector('.cvb-drawer [data-k="' + f + '"]'); if (el) el.focus(); return; }
    if (act === "drawer-close" || act === "drawer-done") { closeDrawer(); changed(false); return; }
    if (act === "tpl") { state.tpl = v; changed(true); return; }
    if (act === "color") { state.color = v; changed(true); return; }
    if (act === "font") { state.font = v; changed(true); return; }
    if (act === "fs") { state.fs = v; changed(true); return; }
    if (act === "spacing") { runSpacing(); return; }
    if (act === "addcta") { runAddCta(); return; }
    if (act === "tag") { toggleTag(v); return; }
    if (act === "addtags") { addTagsToPost(); return; }
    if (act === "autocheck") { autoCheck(); return; }
    if (act === "copy") { copyWhich(b.getAttribute("data-copy")); return; }
    if (act === "wh-headline") { runWhHeadline(); return; }
    if (act === "wh-about") { runWhAbout(); return; }
    if (act === "wh-post") { runWhPost(); return; }
    if (act === "wh-kw") { runWhKw(); return; }
    if (act === "pdf") printCV();
    else if (act === "savefile") saveFile();
    else if (act === "loadprofile") fromProfile();
    else if (act === "loadfile") { var f = $("#cvb-file"); if (f) f.click(); }
    else if (act === "sample") { state = sampleState(); closeDrawer(); changed(true); }
    else if (act === "preset") { applyPreset(v); closeDrawer(); changed(true); }
    else if (act === "aboutpreset") { applyAboutPreset(v); closeDrawer(); changed(true); }
    else if (act === "clear") { if (confirm(L("Delete everything you typed and start over?", "যা লিখেছেন সব মুছে নতুন করে শুরু করবেন?"))) { state = blank(); closeDrawer(); changed(true); } }
  });
  function changed(rebuild) { save(); scheduleAutosave(); if (rebuild) renderBody(); renderTabs(); renderCV(); }

  /* ---------------------------------------------------------------- login gate + profile copy + autosave
     Downloading (PDF or file) needs a free SHUNCHi login. The kit is then kept
     in the person's profile (users/<uid>/appdata/linkedin-helper) so it can be
     opened again from any device. */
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
      ? bi("You are logged in. Your kit is saved to your profile when you download.", "আপনি লগইন করা আছেন। ডাউনলোড করলে কিট আপনার প্রোফাইলে সেভ থাকবে।")
      : bi("Free login needed to download. Your kit is then saved to your profile.", "ডাউনলোড করতে ফ্রি লগইন লাগবে। এরপর কিট আপনার প্রোফাইলে সেভ থাকবে।");
    updateStatus();
    checkSaved();
  }
  var savedChecked = false;
  function checkSaved() {
    var box = $("#cvb-saved"); if (!box) return;
    var a = A(); if (!a || !a.user || !isEmpty() || savedChecked) { box.hidden = true; return; }
    savedChecked = true;
    a.getAppData(PROFILE_KEY).then(function (data) {
      if (!data || !(data.headline || data.about || data.post)) { box.hidden = true; return; }
      box.hidden = false;
      box.innerHTML = '<span>' + bi("Your saved kit was found in your profile", "আপনার প্রোফাইলে সেভ করা কিট পাওয়া গেছে") + (data.name ? ": <b>" + esc(data.name) + "</b>" : "") + '</span><button type="button" class="btn btn-primary btn-sm" data-act="loadprofile">' + L("Open it", "খুলুন") + "</button>";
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
      if (!data) { msg(L("No saved kit in your profile yet.", "প্রোফাইলে এখনো কোনো কিট সেভ নেই।"), "err"); return; }
      var keep = { tpl: state.tpl, color: state.color, font: state.font, fs: state.fs };
      state = clean(data); for (var k in keep) state[k] = keep[k];
      save(); closeDrawer(); go(1); renderCV();
      var b = $("#cvb-saved"); if (b) b.hidden = true;
    }, function () { msg(L("Could not open it. Check your internet and try again.", "খোলা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।"), "err"); });
  }
  var waiting = false;
  function needLogin() {
    msg(L("Please log in or sign up (free) to download. Your kit will be saved to your profile.", "ডাউনলোড করতে লগইন বা সাইন আপ করুন (ফ্রি)। কিট আপনার প্রোফাইলে সেভ থাকবে।"), "err");
    flushSave();
    var a = A(); if (a && a.open) a.open("login");
    waiting = true;
  }
  function withLogin(kind) {
    if (!state.headline.trim()) { msg(L("Please write a headline first.", "আগে একটি হেডলাইন লিখুন।"), "err"); return; }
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
    var old = document.title; document.title = (state.name || "LinkedIn") + " - LinkedIn Kit";
    msg(L("Choose “Save as PDF” in the print window.", "প্রিন্ট উইন্ডোতে “Save as PDF” বেছে নিন।") + (saved ? " " + L("A copy is saved to your profile.", "একটি কপি আপনার প্রোফাইলে সেভ হয়েছে।") : " " + L("(Could not save to your profile this time.)", "(এইবার প্রোফাইলে সেভ করা যায়নি।)")), saved ? "ok" : "err");
    setTimeout(function () { window.print(); setTimeout(function () { document.title = old; }, 800); }, 60);
  }
  function doSaveFile(saved) {
    var blob = new Blob([JSON.stringify(state)], { type: "application/json" }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = ((state.name || "linkedin-helper").trim().replace(/[^\w\-]+/g, "-") || "linkedin-helper") + "-shunchi-linkedin-helper.json";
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
    fr.onload = function () { try { state = clean(JSON.parse(fr.result)); closeDrawer(); changed(true); msg(L("File opened.", "ফাইল খোলা হয়েছে।"), "ok"); } catch (e) { msg(L("That is not a SHUNCHi LinkedIn kit file.", "এটি SHUNCHi LinkedIn কিট ফাইল নয়।"), "err"); } };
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
    wrap.innerHTML = '<button type="button" class="cvb-float-b primary" data-act="pdf" aria-label="' + esc(L("Download PDF", "PDF ডাউনলোড")) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M6.5 10 12 15.5 17.5 10"/><path d="M4 20.5h16"/></svg></button>'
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
  /* ?section=headline opens the tool on Content with that section's drawer open. */
  /* ?section=headline opens Content with the Headline form expanded;
     any other section opens its drawer. */
  function deepLink() {
    try {
      var q = new URLSearchParams(window.location.search);
      var sec = q.get("section");
      if (!sec) return;
      var sd = secDef(sec);
      if (!sd || sd.id !== sec) return;
      go(0);
      if (sec === "headline") { headlineOpen = true; renderBody(); return; }
      openDrawer(sec);
    } catch (e) {}
  }


  /* ---------------------------------------------------------------- start */
  load();
  injectFonts(); renderPvBar(); renderFloat(); renderTabs(); renderBody(); renderCV(); fitMinis(); watchAuth(); deepLink();
  new MutationObserver(function () { renderBody(true); renderCV(); if (drawerSec) renderDrawer(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  window.__linkedin = { state: function () { return state; }, go: go, render: renderCV, clean: clean, buildKit: buildKit,
    headlineStyles: HEADLINE_STYLES, aboutStructures: ABOUT_STRUCTURES, reviewItems: REVIEW_ITEMS,
    limits: { headline: HEADLINE_MAX, about: ABOUT_MAX, post: POST_MAX } };
})();
