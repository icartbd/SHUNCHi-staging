/* SHUNCHi Cover Letter Builder. FlowCV-style editor, same architecture as the
   CV Builder v2: Overview / Content / Customize / Writing help.
   Everything runs in the browser; nothing is uploaded except the profile copy
   saved on download (see the login gate below). Loaded only by
   apps/cover-letter.html. Data model v1: 7 single-entry sections
   (sender, date, recipient, job, body, signoff, enclosures). */
(function () {
  "use strict";
  var KEY = "shunchi-cover-v1";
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
  var STRONG_VERBS = ["Led", "Grew", "Built", "Launched", "Improved", "Increased", "Reduced", "Delivered", "Managed", "Trained", "Created", "Achieved", "Organised", "Negotiated", "Resolved", "Introduced", "Coordinated", "Doubled", "Cut", "Won"];
  /* Weak openers the helpers replace (line start only), and weak words the checker flags. */
  var WEAK_OPENERS = [
    ["was responsible for", "Led"], ["responsible for", "Led"], ["helped with", "Supported"],
    ["helped", "Supported"], ["worked on", "Delivered"], ["was in charge of", "Managed"],
    ["in charge of", "Managed"], ["did", "Completed"]
  ];
  var WEAK_WORDS = ["good", "hardworking", "responsible for", "helped", "various", "etc", "very", "really", "worked on", "did", "nice", "great", "a lot", "many", "things", "stuff", "just"];
  var STOPWORDS = ["with", "that", "this", "from", "have", "will", "your", "work", "team", "able", "must", "should", "years", "year", "role", "skills", "skill", "experience", "candidate", "company", "apply", "about", "their", "they", "them", "then", "than", "also", "into", "more", "most", "such", "when", "where", "which", "while", "been", "being", "over", "under", "between", "through", "after", "before", "within", "without", "across", "using", "used", "well", "good", "including", "required", "requirements", "responsibilities", "looking", "join", "based", "full", "time", "part", "strong", "excellent", "effective", "working", "knowledge"];
  var MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var MONTHS_BN = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];

  /* Section registry — single source of truth. Order is letter order. */
  var SECTIONS = [
    { id: "sender", en: "Your details", bn: "আপনার তথ্য", icon: "◉" },
    { id: "date", en: "Date", bn: "তারিখ", icon: "▤" },
    { id: "recipient", en: "Recipient", bn: "প্রাপক", icon: "✉" },
    { id: "job", en: "Job you are applying for", bn: "যে চাকরিতে আবেদন", icon: "▣" },
    { id: "body", en: "Letter body", bn: "চিঠির মূল অংশ", icon: "≡" },
    { id: "signoff", en: "Sign-off", bn: "সমাপনী", icon: "✎" },
    { id: "encl", en: "Enclosures", bn: "সংযুক্তি", icon: "▨" }
  ];
  function secDef(id) { for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i].id === id) return SECTIONS[i]; return SECTIONS[0]; }
  function rowTitle(secId) {
    if (secId === "sender") return state.sender.name || L("Your details", "আপনার তথ্য");
    if (secId === "date") return state.date ? fmtDate(state.date, "en") : L("Date", "তারিখ");
    if (secId === "recipient") return state.recipient.name || state.recipient.company || L("Recipient", "প্রাপক");
    if (secId === "job") return state.job.title || L("Job you are applying for", "যে চাকরিতে আবেদন");
    if (secId === "body") { var t = (state.opening || "").trim(); return t ? t.slice(0, 60) + (t.length > 60 ? "…" : "") : L("Letter body", "চিঠির মূল অংশ"); }
    if (secId === "signoff") return signoffText(state) + " " + (state.signName || state.sender.name || "");
    if (secId === "encl") return state.encl ? (state.enclNote || L("Enclosures", "সংযুক্তি")) : L("No enclosures", "কোনো সংযুক্তি নেই");
    return "";
  }

  /* ---------------------------------------------------------------- state */
  function todayISO() {
    var d = new Date();
    function p(n) { return ("0" + n).slice(-2); }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }
  function blank() {
    return { v: 1, tpl: "classic", color: COLORS[0], font: "sans", fs: "m", letterLang: "en",
      sender: { name: "", title: "", email: "", phone: "", city: "", link: "" },
      date: todayISO(),
      recipient: { name: "", title: "", company: "", address: "" },
      job: { title: "", ref: "", source: "" },
      greeting: "manager", opening: "", body1: "", body2: "", closing: "",
      signoff: "sincerely", signName: "", encl: true, enclNote: "Enclosed: CV/Resume",
      secShow: { sender: true, date: true, recipient: true, job: true, body: true, signoff: true, encl: true } };
  }
  function s(v, n) { return typeof v === "string" ? v.slice(0, n || 400) : (typeof v === "number" ? String(v) : ""); }
  function enumOf(v, list2, def) { return list2.indexOf(v) >= 0 ? v : def; }
  function clean(o) {                       /* rebuilds a full, safe v1 state from anything loaded */
    var b = blank(); o = (o && typeof o === "object") ? o : {};
    var sd = o.sender || {}, rc = o.recipient || {}, jb = o.job || {};
    b.tpl = TEMPLATES.some(function (t) { return t.id === o.tpl; }) ? o.tpl : "classic";
    b.color = /^#[0-9a-f]{6}$/i.test(o.color || "") ? o.color : COLORS[0];
    b.font = FONTS[o.font] ? o.font : "sans";
    b.fs = ["s", "m", "l"].indexOf(o.fs) >= 0 ? o.fs : "m";
    b.letterLang = o.letterLang === "bn" ? "bn" : "en";
    b.sender = { name: s(sd.name, 80), title: s(sd.title, 100), email: s(sd.email, 120), phone: s(sd.phone, 40), city: s(sd.city, 100), link: s(sd.link, 160) };
    b.date = /^\d{4}-\d{2}-\d{2}$/.test(o.date || "") ? o.date : todayISO();
    b.recipient = { name: s(rc.name, 80), title: s(rc.title, 100), company: s(rc.company, 120), address: s(rc.address, 300) };
    b.job = { title: s(jb.title, 120), ref: s(jb.ref, 80), source: s(jb.source, 80) };
    b.greeting = enumOf(o.greeting, ["manager", "named", "formal"], "manager");
    b.opening = s(o.opening, 1500); b.body1 = s(o.body1, 2000); b.body2 = s(o.body2, 2000); b.closing = s(o.closing, 1500);
    b.signoff = enumOf(o.signoff, ["sincerely", "best", "kind"], "sincerely");
    b.signName = s(o.signName, 80);
    b.encl = o.encl !== false;
    b.enclNote = s(o.enclNote, 200) || "Enclosed: CV/Resume";
    if (o.secShow && typeof o.secShow === "object") { SECTIONS.forEach(function (sd2) { b.secShow[sd2.id] = o.secShow[sd2.id] !== false; }); }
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

  /* One fictional person, Rahim Uddin, across all five presets. Each preset is
     one coherent letter: role, company, achievements and closing all match. */
  var RAHIM = { name: "Rahim Uddin", title: "Sales Executive", email: "rahim@example.com", phone: "01700-000000", city: "Dhaka, Bangladesh", link: "linkedin.com/in/rahim" };
  function PRESETS() {
    return {
      experienced: {
        sender: RAHIM,
        recipient: { name: "Karim Ahmed", title: "Branch Manager", company: "ABC Trading Ltd.", address: "House 12, Road 5, Dhanmondi, Dhaka" },
        job: { title: "Senior Sales Executive", ref: "Ref: SSE-2026-014", source: "Bdjobs" },
        greeting: "named",
        opening: "I am writing to apply for the Senior Sales Executive position at ABC Trading Ltd., advertised on Bdjobs. With four years of experience in retail and distribution sales, I have consistently exceeded my monthly targets and built lasting relationships with more than 60 retail accounts across Dhaka. I know your products, your customers, and the way your distribution network works, and I would like to put that knowledge to work in a senior role.",
        body1: "In my current role at ABC Trading Ltd., I grew regional sales by 28% in twelve months and increased repeat orders by 19% by introducing a weekly follow-up routine for key accounts. I also trained five new team members, three of whom now lead their own territories. My manager relies on me for honest weekly reports, and I have not missed a monthly target in two years.",
        body2: "I manage the full sales cycle, from finding new accounts to negotiating terms and following up after delivery, and I keep clear records so the team always knows where each account stands. I plan my week around customer visits, not paperwork, and I work closely with the delivery team so orders arrive on time and in full. I solve small problems on the spot before they become complaints, and my managers value my honest reporting and my habit of keeping promises to customers.",
        closing: "I would welcome the chance to discuss how I can help ABC Trading Ltd. grow its sales in the coming year. My CV is enclosed, and I am available for an interview at your convenience. I look forward to hearing from you and to the opportunity of contributing to your team. Thank you for considering my application.",
        signoff: "sincerely", encl: true, enclNote: "Enclosed: CV/Resume"
      },
      graduate: {
        sender: RAHIM,
        recipient: { name: "", title: "Hiring Manager", company: "Fresh Mart", address: "Gulshan, Dhaka" },
        job: { title: "Junior Sales Executive", ref: "", source: "Bdjobs" },
        greeting: "manager",
        opening: "I am writing to apply for the Junior Sales Executive position at Fresh Mart, advertised on Bdjobs. I recently completed my BBA in Marketing from National University, where I finished with a CGPA of 3.45, and I am eager to begin my sales career with a company known for honest service and steady growth. I have followed Fresh Mart for some time, and I admire the way your staff treat every customer with patience and respect.",
        body1: "During my studies I led the marketing club's sponsorship team, where I raised funds from twelve local businesses for our annual fair and learned how to listen to a customer's needs before making an offer. I also completed a three-month internship at a Dhaka retail store, where I handled billing, answered customer questions, and helped cut stock mismatches by 15%. My supervisor there trusted me to open and close the shop on my own by the end of the internship.",
        body2: "I am a quick learner, comfortable with Excel and POS software, and happy to work in the field meeting customers every day. I bring energy, patience, and a willingness to learn from experienced colleagues, and I am not afraid of hard work or long days when the shop is busy. I want to build my career in sales, and I would rather learn it properly from the ground up than rush into a senior role I have not earned.",
        closing: "I would be grateful for the chance to discuss how I can contribute to Fresh Mart. My CV is enclosed, and I can attend an interview at any time that suits you. I look forward to hearing from you. Thank you for your time and consideration.",
        signoff: "sincerely", encl: true, enclNote: "Enclosed: CV/Resume"
      },
      careerChange: {
        sender: RAHIM,
        recipient: { name: "Nusrat Jahan", title: "Head of Customer Success", company: "ShopUp Ltd.", address: "House 8, Road 11, Banani, Dhaka" },
        job: { title: "Customer Success Executive", ref: "", source: "LinkedIn" },
        greeting: "named",
        opening: "I am writing to apply for the Customer Success Executive position at ShopUp Ltd., advertised on LinkedIn. After four years in field sales, where I learned to listen carefully and solve problems for more than 60 retail accounts, I now want to use those skills to help customers succeed after the sale. I have watched ShopUp grow, and I would like to be part of a team that treats customer success as its main job, not an afterthought.",
        body1: "In sales I grew regional revenue by 28% in a year, largely by following up with customers after delivery and fixing small issues before they became complaints. That work taught me that a customer who feels looked after stays, orders again, and recommends you to others. I kept clear notes on every account, so I always knew who needed a call, who was waiting on a delivery, and who had a problem that needed solving.",
        body2: "I have also completed a digital marketing certificate, so I understand how online channels bring customers in and how clear, friendly communication keeps them. I am comfortable with CRM tools, Excel, and WhatsApp Business, and I enjoy turning a frustrated customer into a loyal one. I believe the skills I built in the field, patience, honest reporting, and steady follow-up, are exactly the skills a customer success team needs every day.",
        closing: "I would welcome the chance to show how my sales experience can strengthen your customer success team. My CV is enclosed, and I am available for an interview at your convenience. I look forward to hearing from you. Thank you for considering my application.",
        signoff: "best", encl: true, enclNote: "Enclosed: CV/Resume"
      },
      internal: {
        sender: RAHIM,
        recipient: { name: "Tanvir Rahman", title: "Managing Director", company: "ABC Trading Ltd.", address: "House 12, Road 5, Dhanmondi, Dhaka" },
        job: { title: "Regional Sales Manager", ref: "Internal Vacancy IV-2026-03", source: "Internal notice" },
        greeting: "named",
        opening: "I am writing to apply for the Regional Sales Manager position advertised internally at ABC Trading Ltd. I have worked as a Sales Executive here for four years, and I would like to put what I have learned about our customers, our products, and our team to work at a larger scale. I know this company from the field, not only from reports, and I believe that experience is the right foundation for leading a region.",
        body1: "In my current role I grew regional sales by 28% in twelve months, built a portfolio of more than 60 retail accounts, and trained five new team members, three of whom now lead their own territories. I know our distribution network, our pricing, and the challenges our field team faces every day, from late deliveries to customers who need a patient ear before they place an order. My weekly reports have been honest about problems as well as progress, and my manager has relied on them for two years.",
        body2: "As Regional Sales Manager I would focus on clear weekly targets, honest reporting, and coaching the team in the field rather than from behind a desk. I would visit customers with my team members, help them close difficult accounts, and make sure no small problem is left to become a lost customer. I believe a manager who has done the job earns the team's trust faster, and I am ready for that responsibility.",
        closing: "I would be glad to discuss my application with you at any time. My CV is enclosed for your reference. I look forward to the chance to lead the region I already know so well. Thank you for considering me for this role.",
        signoff: "sincerely", encl: true, enclNote: "Enclosed: CV/Resume"
      },
      referral: {
        sender: RAHIM,
        recipient: { name: "Farhana Islam", title: "HR Manager", company: "Delta Distribution Ltd.", address: "Motijheel Commercial Area, Dhaka" },
        job: { title: "Sales Executive", ref: "", source: "Referred by Karim Ahmed" },
        greeting: "named",
        opening: "I am writing to apply for the Sales Executive position at Delta Distribution Ltd. Karim Ahmed, Branch Manager at ABC Trading Ltd., suggested I contact you, as he believes my experience in retail sales would be a good fit for your team. I have worked with Karim for four years, and I am grateful that he is willing to recommend me. I would like to bring the same steady work to Delta Distribution.",
        body1: "Over four years in sales I grew regional sales by 28% in twelve months and built lasting relationships with more than 60 retail accounts. I manage the full sales cycle, from finding new accounts to negotiating terms and following up after delivery, and I keep clear records so the team always knows where each account stands. I plan my week around customer visits, and I solve small problems on the spot before they become complaints.",
        body2: "Karim Ahmed can speak to my work directly, and I am happy for you to contact him. I am known for honest reporting, steady follow-up, and keeping promises to customers, and I have not missed a monthly target in two years. I learn new products quickly, I work well with delivery and accounts teams, and I am ready to take on a new territory and prove myself again.",
        closing: "I would welcome the chance to discuss how I can contribute to Delta Distribution Ltd. My CV is enclosed, and I am available for an interview at your convenience. I look forward to hearing from you. Thank you for considering my application.",
        signoff: "sincerely", encl: true, enclNote: "Enclosed: CV/Resume"
      }
    };
  }
  function applyPreset(kind) {
    var keep = { tpl: state.tpl, color: state.color, font: state.font, fs: state.fs, letterLang: state.letterLang };
    var p = PRESETS()[kind] || PRESETS().experienced;
    state = clean(p);
    for (var k in keep) state[k] = keep[k];
    state.date = todayISO();
  }
  function sampleState() {
    var p = PRESETS().experienced;
    var x = clean(p);
    x.tpl = state.tpl; x.color = state.color; x.font = state.font; x.fs = state.fs; x.letterLang = state.letterLang;
    x.date = todayISO();
    return x;
  }

  var state = blank();
  var step = 0; /* editor tab index: 0 Overview, 1 Content, 2 Customize, 3 Writing help */
  var collapsed = {}; /* section id -> true when collapsed in the Content tab */
  var focusSec = null; /* section id to open expanded when entering the Content tab */
  var drawerSec = null, pendingFocusK = null;

  function isEmpty() {
    var sd = state.sender, rc = state.recipient;
    return !(sd.name || sd.title || sd.email || sd.phone || sd.city || sd.link ||
      rc.name || rc.title || rc.company || rc.address || state.job.title ||
      state.opening || state.body1 || state.body2 || state.closing);
  }
  function getp(path) { if (!path) return undefined; var o = state; path.split(".").forEach(function (k) { o = o == null ? o : o[k]; }); return o; }
  function setp(path, val) {
    if (!path) return;
    var ks = path.split("."), o = state;
    for (var i = 0; i < ks.length - 1; i++) o = o[ks[i]];
    o[ks[ks.length - 1]] = val;
  }
  function secDone(id) {
    var sd = state.sender;
    if (id === "sender") return !!(sd.name && (sd.email || sd.phone));
    if (id === "date") return !!state.date;
    if (id === "recipient") return !!(state.recipient.name || state.recipient.company);
    if (id === "job") return !!state.job.title.trim();
    if (id === "body") return !!(state.opening.trim() || state.body1.trim());
    if (id === "signoff") return !!(state.signName || sd.name);
    if (id === "encl") return state.encl === true;
    return false;
  }
  function doneCount() { return SECTIONS.filter(function (sd) { return secDone(sd.id); }).length; }
  function wordCount(t) { t = String(t || "").trim(); return t ? t.split(/\s+/).length : 0; }
  function letterWords() { return wordCount(state.opening) + wordCount(state.body1) + wordCount(state.body2) + wordCount(state.closing); }
  function letterParas() { return [state.opening, state.body1, state.body2, state.closing].filter(function (t) { return String(t || "").trim(); }).length; }
  function bnDigits(s) { return String(s).replace(/[0-9]/g, function (d) { return "০১২৩৪৫৬৭৮৯"[+d]; }); }
  function fmtDate(iso, lang) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    if (!m) return "";
    var months = lang === "bn" ? MONTHS_BN : MONTHS_EN;
    var day = parseInt(m[3], 10), mon = months[parseInt(m[2], 10) - 1] || "";
    if (lang === "bn") return bnDigits(day) + " " + mon + " " + bnDigits(m[1]);
    return day + " " + mon + " " + m[1];
  }
  function greetingText(d) {
    if (d.greeting === "named" && (d.recipient.name || "").trim()) return "Dear " + d.recipient.name.trim() + ",";
    if (d.greeting === "formal") return "Dear Sir or Madam,";
    return "Dear Hiring Manager,";
  }
  function signoffText(d) {
    if (d.signoff === "best") return "Best regards,";
    if (d.signoff === "kind") return "Kind regards,";
    return "Sincerely,";
  }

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
  function counter() { var c = $("#cvb-sc"); if (c) { var w = letterWords(); c.textContent = w + " " + L("words", "শব্দ"); } }

  /* ---------------------------------------------------------------- overview tab */
  function overviewPane() {
    var done = doneCount(), words = letterWords(), paras = letterParas();
    var rows = SECTIONS.map(function (sd) {
      var ok = secDone(sd.id);
      return '<button type="button" class="cvb-ov-row' + (ok ? " done" : "") + '" data-act="ov-sec" data-sec="' + sd.id + '"><span class="cvb-ov-ic">' + (ok ? "✓" : sd.icon) + '</span><span class="cvb-ov-name">' + bi(sd.en, sd.bn) + '</span><span class="cvb-ov-count">' +
        (ok ? esc(rowTitle(sd.id)) : L("Empty", "খালি")) + '</span><span class="cvb-ov-state">' + (ok ? L("Done", "শেষ") : L("To do", "বাকি")) + '</span><span class="cvb-ov-chev">›</span></button>';
    }).join("");
    return '<img class="cvb-brand" src="../assets/shunchi-logo.png" alt="SHUNCHi" onerror="this.style.display=\'none\'">' +
      '<h2>' + bi("Overview", "সার্বিক") + '</h2><p class="cvb-tip">' + bi("See what is done and what is still missing, then jump straight to it.", "কী শেষ হয়েছে আর কী বাকি আছে দেখুন, তারপর সরাসরি সেখানে যান।") + "</p>" +
      '<div id="cvb-saved" class="cvb-saved" hidden></div>' +
      '<div class="cvb-ov-prog"><i style="width:' + Math.round(100 * done / SECTIONS.length) + '%"></i></div>' +
      '<div class="cvb-ov-stats"><div class="cvb-ov-stat"><b>' + done + " / " + SECTIONS.length + "</b><span>" + bi("Sections done", "সেকশন শেষ") + "</span></div>" +
      '<div class="cvb-ov-stat"><b>' + words + "</b><span>" + bi("Letter words", "চিঠিতে শব্দ") + "</span></div>" +
      '<div class="cvb-ov-stat"><b>' + paras + "</b><span>" + bi("Paragraphs", "অনুচ্ছেদ") + "</span></div></div>" +
      '<div class="cvb-status" role="status"></div>' +
      '<div class="cvb-ov-list">' + rows + "</div>" +
      '<span class="cvb-lab">' + bi("Start from a preset", "প্রিসেট থেকে শুরু করুন") + '</span>' +
      '<div class="cvb-tools" style="margin-top:0;padding-top:0;border-top:0"><button type="button" data-act="preset" data-v="experienced">' + L("Experienced", "অভিজ্ঞ") + '</button><button type="button" data-act="preset" data-v="graduate">' + L("Fresh graduate", "নতুন গ্র্যাজুয়েট") + '</button><button type="button" data-act="preset" data-v="careerChange">' + L("Career change", "ক্যারিয়ার পরিবর্তন") + '</button><button type="button" data-act="preset" data-v="internal">' + L("Internal application", "অভ্যন্তরীণ আবেদন") + '</button><button type="button" data-act="preset" data-v="referral">' + L("Referral", "সুপারিশে") + "</button></div>" +
      '<div class="cvb-actions"><button type="button" class="btn btn-primary" data-act="pdf">' + bi("Download PDF", "PDF ডাউনলোড") + '</button>' +
      '<button type="button" class="btn btn-ghost" data-act="savefile">' + bi("Save to a file", "ফাইলে সেভ রাখুন") + "</button></div>" +
      '<div class="cvb-tools"><button type="button" data-act="loadfile">' + L("Open a saved file", "সেভ করা ফাইল খুলুন") + '</button><button type="button" data-act="sample">' + L("Fill with an example", "উদাহরণ দিয়ে ভরুন") + '</button><input type="file" id="cvb-file" accept="application/json,.json" hidden></div>' +
      '<button type="button" class="cvb-quiet" data-act="clear">' + L("Start over", "নতুন করে শুরু") + "</button>" +
      '<p class="cvb-msg" id="cvb-msg" role="status" aria-live="polite"></p>' +
      '<p class="cvb-priv">' + bi("Your letter is built on this device. When you download it, a copy is saved to your SHUNCHi profile, so you can open it again any time from My account.", "চিঠি আপনার ডিভাইসেই তৈরি হয়। ডাউনলোড করলে একটি কপি আপনার SHUNCHi প্রোফাইলে সেভ থাকে, যাতে আমার অ্যাকাউন্ট থেকে যেকোনো সময় আবার খুলতে পারেন।") + "</p>";
  }

  /* ---------------------------------------------------------------- content tab */
  function profileCard() {
    var sd = state.sender, nm = (sd.name || "").trim(), ttl = (sd.title || "").trim();
    var contact = [sd.email, sd.phone, sd.city].filter(Boolean).join(" · ");
    var initials = nm ? nm.split(/\s+/).map(function (w) { return w.charAt(0); }).join("").slice(0, 2).toUpperCase() : "";
    return '<div class="cvb-profile"><div class="cvb-profile-img">' + esc(initials || "👤") + '</div>' +
      '<div class="cvb-profile-t"><b>' + esc(nm || L("Your name", "আপনার নাম")) + "</b><span>" + esc(ttl || L("Add your professional title", "আপনার প্রফেশনাল টাইটেল যোগ করুন")) + "</span>" +
      (contact ? "<span>" + esc(contact) + "</span>" : "") + '</div>' +
      '<button type="button" class="cvb-profile-edit" data-act="open" data-sec="sender">' + L("Edit", "সম্পাদনা") + "</button></div>";
  }
  function contentPane() {
    var out = '<h2>' + bi("Content", "বিষয়বস্তু") + '</h2><p class="cvb-tip">' + bi("Tap a section to open it and edit it. Use the eye to hide a section from the letter.", "সেকশন খুলতে ট্যাপ করে সম্পাদনা করুন। চোখের চিহ্ন দিয়ে কোনো সেকশন চিঠি থেকে লুকাতে পারেন।") + "</p>" + profileCard();
    SECTIONS.forEach(function (sd) {
      var open = focusSec === sd.id || !collapsed[sd.id];
      var hidden = state.secShow[sd.id] === false;
      out += '<div class="cvb-sec' + (hidden ? " off" : "") + (secDone(sd.id) ? " done" : "") + '" data-sec="' + sd.id + '">' +
        '<div class="cvb-sec-h"><button type="button" class="cvb-ic" data-act="collapse" data-sec="' + sd.id + '" aria-label="' + L("Open or close", "খুলুন বা বন্ধ করুন") + '">' + (open ? "▾" : "▸") + "</button>" +
        '<button type="button" class="cvb-sec-t" data-act="collapse" data-sec="' + sd.id + '"><span class="cvb-sec-ic">' + sd.icon + '</span><span class="cvb-sec-name">' + bi(sd.en, sd.bn) + "</span>" +
        (secDone(sd.id) ? '<span class="cvb-sec-count">✓</span>' : "") + "</button>" +
        '<button type="button" class="cvb-sec-eye' + (hidden ? " off" : "") + '" data-act="secEye" data-sec="' + sd.id + '" aria-label="' + L("Show or hide this section", "এই সেকশন দেখান বা লুকান") + '" aria-pressed="' + (!hidden) + '">' + (hidden ? "⊘" : "◉") + "</button></div>";
      if (open) {
        out += '<div class="cvb-sec-body"><button type="button" class="cvb-row" data-act="open" data-sec="' + sd.id + '"><span class="cvb-row-t">' + esc(rowTitle(sd.id)) + '</span><span class="cvb-row-e">' + L("Edit", "সম্পাদনা") + " →</span></button></div>";
      }
      out += "</div>";
    });
    return out;
  }

  /* ---------------------------------------------------------------- customize tab */
  /* Real A4-ratio template miniature: the tool's own sheet renderer at
     small scale, sample content in the user's current colour/font.
     Falls back to the abstract thumb() if the render fails. */
  function miniFor(t) {
    try {
      var x = sampleState(); x.tpl = t.id;
      var h = buildLetter(clean(x), false).replace(/ id="[^"]*"/g, "");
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
    var lg = [["en", "English"], ["bn", "বাংলা"]].map(function (x) { return '<button type="button" data-act="letterlang" data-v="' + x[0] + '" aria-pressed="' + (state.letterLang === x[0]) + '">' + x[1] + "</button>"; }).join("");
    return '<h2>' + bi("Customize", "সাজান") + '</h2><p class="cvb-tip">' + bi("Pick a template and colour, then save your letter as a PDF.", "টেমপ্লেট ও রং বেছে নিন, তারপর চিঠি PDF হিসেবে সেভ করুন।") + "</p>" +
      '<div class="cvb-grid">' +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Template", "টেমপ্লেট") + '</b><span class="cvb-sec-val">' + tplName() + '</span></div><div class="cvb-tpl">' + tp + "</div></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Colour", "রং") + '</b><span class="cvb-sec-val">' + colorLabel() + '</span></div><div class="cvb-sw">' + swHtml + "</div>" + extra + "</div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Font", "ফন্ট") + '</b><span class="cvb-sec-val">' + bi(FONTS[state.font].en, FONTS[state.font].bn) + '</span></div><div class="cvb-font">' + fs + "</div></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Text size", "লেখার আকার") + '</b><span class="cvb-sec-val">' + sizeName() + '</span></div><div class="cvb-size">' + sz + "</div></div>" +
      '<div class="w2"><span class="cvb-lab">' + bi("Enclosures label and date in", "সংযুক্তির লেবেল ও তারিখ") + '</span><div class="cvb-seg">' + lg + "</div></div>" +
      '<div class="w2"><div class="cvb-actions"><button type="button" class="btn btn-primary" data-act="pdf">' + bi("Download PDF", "PDF ডাউনলোড") + "</button>" +
      '<button type="button" class="btn btn-ghost" data-act="savefile">' + bi("Save to a file", "ফাইলে সেভ রাখুন") + "</button></div>" +
      '<div class="cvb-status" role="status"></div>' +
      '<p class="cvb-lognote" id="cvb-lognote"></p>' +
      '<p class="cvb-msg" id="cvb-msg" role="status" aria-live="polite"></p>' +
      '<div class="cvb-howto">' + bi("In the print window choose “Save as PDF” as the printer and turn OFF “Headers and footers”. Your letter is plain text inside, so job portals can read it.", "প্রিন্ট উইন্ডোতে প্রিন্টার হিসেবে “Save as PDF” বেছে নিন এবং “Headers and footers” বন্ধ করুন। চিঠির লেখা সাধারণ টেক্সট হিসেবে থাকে, তাই জব পোর্টাল সহজে পড়তে পারে।") + "</div></div>" +
      '<div class="cvb-tools w2"><button type="button" data-act="loadfile">' + L("Open a saved file", "সেভ করা ফাইল খুলুন") + '</button><button type="button" data-act="sample">' + L("Fill with an example", "উদাহরণ দিয়ে ভরুন") + '</button><input type="file" id="cvb-file" accept="application/json,.json" hidden></div>' +
      '<button type="button" class="cvb-quiet w2" data-act="clear">' + L("Start over", "নতুন করে শুরু") + "</button>" +
      '<p class="cvb-priv w2">' + bi("Your letter is built on this device. When you download it, a copy is saved to your SHUNCHi profile, so you can open it again any time from My account.", "চিঠি আপনার ডিভাইসেই তৈরি হয়। ডাউনলোড করলে একটি কপি আপনার SHUNCHi প্রোফাইলে সেভ থাকে, যাতে আমার অ্যাকাউন্ট থেকে যেকোনো সময় আবার খুলতে পারেন।") + "</p></div>";
  }

  /* ---------------------------------------------------------------- Writing-help tab (simple on-device checks) */
  var aiVerbsMsg = "", aiWeakHits = null, aiBullets = null, aiAts = null, aiAtsText = "";
  function aiPane() {
    var verbs = STRONG_VERBS.map(function (v) { return '<span class="on">' + esc(v) + "</span>"; }).join("");
    var weak = "";
    if (aiWeakHits) {
      weak = aiWeakHits.length ? aiWeakHits.map(function (h) {
        return '<button type="button" class="cvb-ai-hit" data-act="ai-goto" data-sec="' + h.sec + '" data-k="' + esc(h.k) + '">“' + esc(h.word) + '” — ' + esc(h.where) + "</button>";
      }).join("") : '<p class="cvb-ai-ok">' + bi("No weak words found. Good.", "কোনো দুর্বল শব্দ পাওয়া যায়নি। ভালো।") + "</p>";
    }
    var bl = "";
    if (aiBullets) {
      bl = aiBullets.length ? aiBullets.map(function (h) {
        return '<div class="cvb-ai-hit">“' + esc(h.text) + '” — ' + h.words + " " + L("words", "শব্দ") + " · " + esc(h.where) + "</div>";
      }).join("") : '<p class="cvb-ai-ok">' + bi("No paragraph is longer than 60 words.", "কোনো অনুচ্ছেদ ৬০ শব্দের বেশি লম্বা নয়।") + "</p>";
    }
    var ats = "";
    if (aiAts) {
      var m = aiAts.matched.map(function (w) { return '<span class="matched">' + esc(w) + "</span>"; }).join("");
      var ms = aiAts.missing.map(function (w) { return '<span class="missing">' + esc(w) + "</span>"; }).join("");
      ats = '<p><b>' + bi("In your letter", "আপনার চিঠিতে আছে") + " (" + aiAts.matched.length + ')</b></p><div class="cvb-kw">' + (m || L("None yet.", "এখনো কিছু নেই।")) + '</div>' +
        '<p><b>' + bi("Missing from your letter", "আপনার চিঠিতে নেই") + " (" + aiAts.missing.length + ')</b></p><div class="cvb-kw">' + (ms || L("None. Well done.", "কিছু নেই। ভালো।")) + "</div>";
    }
    var total = letterWords();
    var lenNote = total === 0 ? L("Write your letter first, then check its length.", "আগে চিঠি লিখুন, তারপর দৈর্ঘ্য যাচাই করুন।")
      : L("Your letter is " + total + " words. Aim for 250–400 words.", "আপনার চিঠি " + total + " শব্দের। ২৫০–৪০০ শব্দের মধ্যে রাখার চেষ্টা করুন।");
    return '<h2>' + bi("Writing help", "লেখার সাহায্য") + '</h2><p class="cvb-tip">' + bi("Simple checks that run on your device. Nothing is sent anywhere.", "সহজ যাচাই আপনার ডিভাইসেই চলে। কিছুই কোথাও পাঠানো হয় না।") + "</p>" +
      '<div class="cvb-ai"><h3>' + bi("Strong verbs", "শক্তিশালী ক্রিয়া") + "</h3>" +
      '<p>' + bi("Start sentences with a strong verb. These are good ones to use:", "বাক্য শক্তিশালী ক্রিয়া দিয়ে শুরু করুন। এগুলো ভালো উদাহরণ:") + '</p><div class="cvb-kw">' + verbs + "</div>" +
      '<button type="button" class="btn btn-ghost" data-act="ai-verbs">' + bi("Apply to letter body", "চিঠির মূল অংশে প্রয়োগ করুন") + "</button>" +
      (aiVerbsMsg ? '<p class="cvb-ai-ok">' + esc(aiVerbsMsg) + "</p>" : "") +
      '<p><small>' + bi("This replaces weak openers like “responsible for”, “helped” and “worked on” at the start of your paragraphs.", "এটি আপনার অনুচ্ছেদের শুরুতে থাকা “responsible for”, “helped”, “worked on”-এর মতো দুর্বল শুরু বদলে দেয়।") + "</small></p></div>" +
      '<div class="cvb-ai"><h3>' + bi("Weak-word check", "দুর্বল শব্দ যাচাই") + "</h3>" +
      '<p>' + bi("Scans your letter body for vague words. Tap a hit to open that field.", "চিঠির মূল অংশে অস্পষ্ট শব্দ খোঁজে। কোনো ফলাফলে ট্যাপ করলে সেই ঘরটি খুলবে।") + '</p>' +
      '<button type="button" class="btn btn-ghost" data-act="ai-weak">' + bi("Check now", "এখনই যাচাই করুন") + "</button>" + weak + "</div>" +
      '<div class="cvb-ai"><h3>' + bi("Length check", "দৈর্ঘ্য যাচাই") + "</h3>" +
      '<p>' + esc(lenNote) + '</p><p>' + bi("Lists paragraphs longer than 60 words. Short paragraphs are easier to read.", "৬০ শব্দের বেশি লম্বা অনুচ্ছেদগুলো দেখায়। ছোট অনুচ্ছেদ পড়তে সহজ।") + '</p>' +
      '<button type="button" class="btn btn-ghost" data-act="ai-bullets">' + bi("Check now", "এখনই যাচাই করুন") + "</button>" + bl + "</div>" +
      '<div class="cvb-ai"><h3>' + bi("Job-advert words", "চাকরির বিজ্ঞপ্তির শব্দ") + "</h3>" +
      '<p>' + bi("Paste a job advert below. It picks out the important words and shows which ones your letter already has.", "নিচে চাকরির বিজ্ঞপ্তি পেস্ট করুন। এটি গুরুত্বপূর্ণ শব্দগুলো বের করে দেখাবে আপনার চিঠিতে কোনগুলো আছে আর কোনগুলো নেই।") + '</p>' +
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
  var shownExtra = {}; /* optional drawer fields revealed by "Add details" chips */
  function optFld(path, en, bn, phEn, phBn, o) {
    if (getp(path) || shownExtra[path]) return fld(path, en, bn, phEn, phBn, o);
    return '<button type="button" class="cvb-addchip" data-act="showfield" data-f="' + path + '">+ ' + bi(en, bn) + "</button>";
  }
  function drawerFields(secId) {
    if (secId === "sender") {
      return fld("sender.name", "Full name", "পূর্ণ নাম", "Rahim Uddin", "রহিম উদ্দিন", { w2: true, max: 80 }) +
        fld("sender.title", "Professional Title", "প্রফেশনাল টাইটেল", "Sales Executive", "সেলস এক্সিকিউটিভ", { w2: true, max: 100 }) +
        fld("sender.email", "Email", "ইমেইল", "name@example.com", "name@example.com", { type: "email" }) +
        fld("sender.phone", "Phone", "ফোন", "01XXX-XXXXXX", "০১XXX-XXXXXX", { type: "tel", max: 40 }) +
        fld("sender.city", "City / country", "শহর / দেশ", "Dhaka, Bangladesh", "ঢাকা, বাংলাদেশ") +
        optFld("sender.link", "Website or LinkedIn (optional)", "ওয়েবসাইট বা LinkedIn (ঐচ্ছিক)", "linkedin.com/in/yourname", "linkedin.com/in/yourname");
    }
    if (secId === "date") {
      return fld("date", "Date", "তারিখ", "", "", { type: "date", w2: true, hint: ["Today's date is used if you leave this blank.", "খালি রাখলে আজকের তারিখ বসবে।"] });
    }
    if (secId === "recipient") {
      return fld("recipient.name", "Name", "নাম", "Karim Ahmed", "করিম আহমেদ", { w2: true, max: 80 }) +
        fld("recipient.title", "Their job title", "তাঁর পদবি", "Branch Manager", "ব্রাঞ্চ ম্যানেজার", {}) +
        fld("recipient.company", "Company", "প্রতিষ্ঠান", "ABC Trading Ltd.", "এবিসি ট্রেডিং লিমিটেড", { w2: true, max: 120 }) +
        fld("recipient.address", "Address", "ঠিকানা", "House 12, Road 5, Dhanmondi, Dhaka", "বাড়ি ১২, রোড ৫, ধানমন্ডি, ঢাকা", { w2: true, ta: true, rows: 3, max: 300 });
    }
    if (secId === "job") {
      return fld("job.title", "Job title", "পদবি", "Senior Sales Executive", "সিনিয়র সেলস এক্সিকিউটিভ", { w2: true, max: 120 }) +
        fld("job.ref", "Reference number (optional)", "রেফারেন্স নম্বর (ঐচ্ছিক)", "Ref: SSE-2026-014", "রেফ: SSE-2026-014", { w2: true, max: 80 }) +
        fld("job.source", "Where you saw it", "কোথায় দেখেছেন", "Bdjobs", "বিডিজবস", { w2: true, max: 80, hint: ["For example: Bdjobs, LinkedIn, newspaper, or a referral.", "যেমন: বিডিজবস, লিংকডইন, পত্রিকা, বা কারো মাধ্যমে।"] });
    }
    if (secId === "body") {
      return selFld("greeting", "Salutation", "সম্বোধন", [
        ["manager", "Dear Hiring Manager,", "প্রিয় নিয়োগকারী ব্যবস্থাপক,"],
        ["named", "Dear [full name],", "প্রিয় [পুরো নাম],"],
        ["formal", "Dear Sir or Madam,", "প্রিয় মহোদয় / মহোদয়া,"]]) +
        fld("opening", "Opening paragraph", "শুরুর অনুচ্ছেদ", "I am writing to apply for the … position at …, advertised on …", "আমি … প্রতিষ্ঠানের … পদের জন্য আবেদন করছি, যা …-তে বিজ্ঞাপিত হয়েছে …",
          { w2: true, ta: true, rows: 4, max: 1500, hint: ["Name the role, where you saw it, and one credential.", "পদ, কোথায় দেখেছেন, আর একটি যোগ্যতার কথা লিখুন।"] }) +
        helperRow("opening") +
        fld("body1", "Body paragraph 1", "মূল অনুচ্ছেদ ১", "In my current role I grew sales by 28% …", "বর্তমান চাকরিতে আমি বিক্রি ২৮% বাড়িয়েছি …",
          { w2: true, ta: true, rows: 5, max: 2000, hint: ["Show 1–2 results that match the job, with numbers.", "চাকরির সাথে মেলে এমন ১–২টি ফলাফল সংখ্যাসহ লিখুন।"] }) +
        helperRow("body1") +
        fld("body2", "Body paragraph 2 (optional)", "মূল অনুচ্ছেদ ২ (ঐচ্ছিক)", "I also manage the full sales cycle …", "আমি পুরো সেলস প্রক্রিয়াও দেখি …",
          { w2: true, ta: true, rows: 5, max: 2000 }) +
        helperRow("body2") +
        fld("closing", "Closing paragraph", "শেষ অনুচ্ছেদ", "I would welcome the chance to discuss …", "আপনার সাথে কথা বলার সুযোগ পেলে খুশি হব …",
          { w2: true, ta: true, rows: 4, max: 1500, hint: ["Ask for the interview, mention your enclosed CV, and say thanks.", "সাক্ষাৎকারের অনুরোধ করুন, সংযুক্ত সিভির কথা বলুন, আর ধন্যবাদ জানান।"] }) +
        helperRow("closing") +
        '<div class="cvb-count w2" id="cvb-sc"></div>';
    }
    if (secId === "signoff") {
      return selFld("signoff", "Sign-off", "সমাপনী", [
        ["sincerely", "Sincerely,", "আন্তরিকভাবে,"],
        ["best", "Best regards,", "শুভেচ্ছান্তে,"],
        ["kind", "Kind regards,", "শুভ কামনায়,"]]) +
        fld("signName", "Signature name", "স্বাক্ষরের নাম", "Rahim Uddin", "রহিম উদ্দিন", { w2: true, max: 80, hint: ["Leave blank to use your name from Your details.", "খালি রাখলে আপনার তথ্যের নামটি বসবে।"] }) +
        '<label class="cvb-chk w2"><input type="checkbox" data-k="encl"' + (state.encl ? " checked" : "") + "> " + bi("Enclose my CV / resume", "সিভি / রেজুমে সংযুক্ত করব") + "</label>" +
        fld("enclNote", "Enclosures note", "সংযুক্তির নোট", "Enclosed: CV/Resume", "সংযুক্তি: সিভি/রেজুমে", { w2: true, max: 200 });
    }
    if (secId === "encl") {
      return '<label class="cvb-chk w2"><input type="checkbox" data-k="encl"' + (state.encl ? " checked" : "") + "> " + bi("Enclose my CV / resume", "সিভি / রেজুমে সংযুক্ত করব") + "</label>" +
        fld("enclNote", "Enclosures note", "সংযুক্তির নোট", "Enclosed: CV/Resume", "সংযুক্তি: সিভি/রেজুমে", { w2: true, max: 200, hint: ["This line appears at the bottom of the letter.", "এই লাইনটি চিঠির নিচে দেখাবে।"] });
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
    counter();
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

  /* ---------------------------------------------------------------- letter rendering */
  function tint(hex, a) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; function m(x) { return Math.round(255 - (255 - x) * a); } return "rgb(" + m(r) + "," + m(g) + "," + m(b) + ")"; }
  function secOn(d, id) { return !d.secShow || d.secShow[id] !== false; }
  function para(text) { var t = String(text || "").trim(); return t ? "<p>" + esc(t).replace(/\n/g, "<br>") + "</p>" : ""; }

  function buildLetter(d, sample) {
    var sd = d.sender, rc = d.recipient, lang = d.letterLang;
    var head = "", dateLine = "", recip = "", subj = "", body = "", sign = "", enc = "";
    if (secOn(d, "sender")) {
      var contact = [sd.email, sd.phone, sd.city, sd.link].filter(Boolean).map(function (x) { return "<span>" + esc(x) + "</span>"; }).join("");
      head = '<header class="lt-hd"><h1>' + esc(sd.name || L("Your Name", "আপনার নাম")) + "</h1>" +
        (sd.title ? '<div class="lt-ttl">' + esc(sd.title) + "</div>" : "") +
        (contact ? '<div class="lt-ct">' + contact + "</div>" : "") + "</header>";
    }
    if (secOn(d, "date") && d.date) dateLine = '<div class="lt-date">' + esc(fmtDate(d.date, lang)) + "</div>";
    if (secOn(d, "recipient") && (rc.name || rc.title || rc.company || rc.address)) {
      recip = '<div class="lt-recip">' +
        (rc.name ? "<div>" + esc(rc.name) + "</div>" : "") +
        (rc.title ? "<div>" + esc(rc.title) + "</div>" : "") +
        (rc.company ? "<div>" + esc(rc.company) + "</div>" : "") +
        (rc.address ? "<div>" + esc(rc.address).replace(/\n/g, "<br>") + "</div>" : "") + "</div>";
    }
    if (secOn(d, "job") && (d.job.title || "").trim()) {
      subj = '<div class="lt-subj">' + esc(lang === "bn" ? "বিষয়: " : "Re: ") + esc(d.job.title.trim()) + (d.job.ref ? " (" + esc(d.job.ref.trim()) + ")" : "") + "</div>";
    }
    if (secOn(d, "body")) {
      body = '<div class="lt-body"><div class="lt-sal">' + esc(greetingText(d)) + "</div>" +
        para(d.opening) + para(d.body1) + para(d.body2) + para(d.closing) + "</div>";
    }
    if (secOn(d, "signoff")) {
      var sig = (d.signName || "").trim() || sd.name;
      sign = '<footer class="lt-sign"><div>' + esc(signoffText(d)) + "</div>" + (sig ? '<div class="lt-sign-name">' + esc(sig) + "</div>" : "") + "</footer>";
    }
    if (secOn(d, "encl") && d.encl) {
      var note = d.enclNote || "Enclosed: CV/Resume";
      if (lang === "bn" && note === "Enclosed: CV/Resume") note = "সংযুক্তি: CV/Resume";
      enc = '<div class="lt-enc">' + esc(note) + "</div>";
    }
    var cls = "lt t-" + d.tpl + (sample ? " sample" : "");
    var fs = { s: "12px", m: "13px", l: "14px" }[d.fs];
    return '<div id="cvb-sheet" class="' + cls + '" style="--c:' + d.color + ";--c-soft:" + tint(d.color, 0.12) + ";--fs:" + fs + ";--ltfont:" + FONTS[d.font].css + '">' +
      '<div class="lt-in">' + head + dateLine + recip + subj + body + sign + enc + "</div></div>";
  }

  var sheetWrap = $("#cvb-scale"), stage = $("#cvb-stage"), pvNote = $("#cvb-pvnote");
  var raf = 0;
  function renderCV() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(function () {
      var sample = isEmpty();
      sheetWrap.innerHTML = buildLetter(sample ? sampleState() : state, sample);
      pvNote.textContent = sample ? L("Example preview. Start typing to make it yours.", "এটি উদাহরণ। লিখতে শুরু করলেই আপনার চিঠি দেখাবে।") : L("Live preview (A4)", "লাইভ প্রিভিউ (A4)");
      fit();
    });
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
    t.split(/\n+/).forEach(function (line) { if (wordCount(line) > 60) issues.push(L("A paragraph is longer than 60 words.", "একটি অনুচ্ছেদ ৬০ শব্দের বেশি লম্বা।")); });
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
  var BODY_FIELDS = [["opening", "Opening", "শুরুর অনুচ্ছেদ"], ["body1", "Body paragraph 1", "মূল অনুচ্ছেদ ১"], ["body2", "Body paragraph 2", "মূল অনুচ্ছেদ ২"], ["closing", "Closing", "শেষ অনুচ্ছেদ"]];
  function runAiVerbs() {
    var n = 0;
    BODY_FIELDS.forEach(function (f) { var r = applyStrongVerbs(state[f[0]]); if (r.count) { state[f[0]] = r.text; n += r.count; } });
    aiVerbsMsg = n > 0 ? L("Replaced " + n + " weak opener" + (n > 1 ? "s" : "") + " in your letter body.", "চিঠির মূল অংশে " + n + "টি দুর্বল শুরু বদলানো হয়েছে।")
      : L("No weak opener found in your letter body.", "চিঠির মূল অংশে কোনো দুর্বল শুরু পাওয়া যায়নি।");
    changed(false); renderBody();
  }
  function runAiWeak() {
    var hits = [];
    BODY_FIELDS.forEach(function (f) {
      var low = String(state[f[0]] || "").toLowerCase();
      WEAK_WORDS.forEach(function (w) { if (low.indexOf(w) >= 0) hits.push({ word: w, where: L(f[1], f[2]), sec: "body", k: f[0] }); });
    });
    aiWeakHits = hits; renderBody();
  }
  function runAiBullets() {
    var hits = [];
    BODY_FIELDS.forEach(function (f) {
      var t = String(state[f[0]] || "").trim();
      if (wordCount(t) > 60) hits.push({ text: t.slice(0, 90) + (t.length > 90 ? "…" : ""), words: wordCount(t), where: L(f[1], f[2]) });
    });
    aiBullets = hits; renderBody();
  }
  function runAiAts() {
    var ta = $("#cvb-ats"); aiAtsText = ta ? ta.value : aiAtsText;
    var freq = {};
    aiAtsText.toLowerCase().replace(/[^a-zà-ÿ\s]/g, " ").split(/\s+/).forEach(function (w) {
      if (w.length >= 4 && STOPWORDS.indexOf(w) < 0) freq[w] = (freq[w] || 0) + 1;
    });
    var words = Object.keys(freq).sort(function (a, b) { return freq[b] - freq[a]; }).slice(0, 25);
    var letterText = [state.job.title, state.sender.title, state.opening, state.body1, state.body2, state.closing].join(" ").toLowerCase();
    aiAts = { matched: words.filter(function (w) { return letterText.indexOf(w) >= 0; }), missing: words.filter(function (w) { return letterText.indexOf(w) < 0; }) };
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
    save(); scheduleAutosave(); renderCV(); counter(); renderTabs();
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
    var b = e.target.closest("[data-act]");
    if (!b) return;
    var act = b.getAttribute("data-act"), v = b.getAttribute("data-v");
    var sec = b.getAttribute("data-sec");
    if (act === "view") { closeDrawer(); setView(v); return; }
    if (act === "addcontent") { toggleAddSheet(); return; }
    if (act === "ov-sec") { closeAddSheet(); focusSec = sec; collapsed[sec] = false; go(1); return; }
    if (act === "collapse") { if (focusSec === sec) focusSec = null; collapsed[sec] = !collapsed[sec]; renderBody(); return; }
    if (act === "secEye") { state.secShow[sec] = state.secShow[sec] === false; changed(true); return; }
    if (act === "open") { openDrawer(sec); return; }
    if (act === "showfield") { var f = b.getAttribute("data-f"); shownExtra[f] = true; renderDrawer(); var el = root.querySelector('.cvb-drawer [data-k="' + f + '"]'); if (el) el.focus(); return; }
    if (act === "drawer-close" || act === "drawer-done") { closeDrawer(); changed(false); return; }
    if (act === "tpl") { state.tpl = v; changed(true); return; }
    if (act === "color") { state.color = v; changed(true); return; }
    if (act === "font") { state.font = v; changed(true); return; }
    if (act === "fs") { state.fs = v; changed(true); return; }
    if (act === "letterlang") { state.letterLang = v; changed(true); return; }
    if (act === "helper") { runHelper(b.getAttribute("data-h"), b.getAttribute("data-k")); return; }
    if (act === "ai-verbs") { runAiVerbs(); return; }
    if (act === "ai-weak") { runAiWeak(); return; }
    if (act === "ai-bullets") { runAiBullets(); return; }
    if (act === "ai-ats") { runAiAts(); return; }
    if (act === "ai-goto") { pendingFocusK = b.getAttribute("data-k"); openDrawer(b.getAttribute("data-sec")); return; }
    if (act === "pdf") printCV();
    else if (act === "savefile") saveFile();
    else if (act === "loadprofile") fromProfile();
    else if (act === "loadfile") { var f = $("#cvb-file"); if (f) f.click(); }
    else if (act === "sample") { applyPreset("experienced"); closeDrawer(); changed(true); }
    else if (act === "preset") { applyPreset(v); closeDrawer(); changed(true); }
    else if (act === "clear") { if (confirm(L("Delete everything you typed and start over?", "যা লিখেছেন সব মুছে নতুন করে শুরু করবেন?"))) { state = blank(); closeDrawer(); changed(true); } }
  });
  function changed(rebuild) { save(); scheduleAutosave(); if (rebuild) renderBody(); renderTabs(); renderCV(); }

  /* ---------------------------------------------------------------- login gate + profile copy + autosave
     Downloading (PDF or file) needs a free SHUNCHi login. The letter is then kept
     in the person's profile (users/<uid>/appdata/cover-letter) so it can be opened
     again from any device. */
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
    a.getAppData("cover-letter").then(function (data) {
      if (!data || !data.sender || !(data.sender.name || data.opening)) { box.hidden = true; return; }
      box.hidden = false;
      box.innerHTML = '<span>' + bi("Your saved letter was found in your profile", "আপনার প্রোফাইলে সেভ করা চিঠি পাওয়া গেছে") + (data.sender.name ? ": <b>" + esc(data.sender.name) + "</b>" : "") + '</span><button type="button" class="btn btn-primary btn-sm" data-act="loadprofile">' + L("Open it", "খুলুন") + "</button>";
    }, function () { box.hidden = true; });
  }
  function toProfile() {
    var a = A(); if (!a || !a.user) return Promise.reject(new Error("signed-out"));
    var data = JSON.parse(JSON.stringify(state));
    return a.saveAppData("cover-letter", data);
  }
  function fromProfile() {
    var a = A(); if (!a || !a.user) return;
    a.getAppData("cover-letter").then(function (data) {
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
    var old = document.title; document.title = state.sender.name.trim() + " - Cover Letter";
    msg(L("Choose “Save as PDF” in the print window.", "প্রিন্ট উইন্ডোতে “Save as PDF” বেছে নিন।") + (saved ? " " + L("A copy is saved to your profile.", "একটি কপি আপনার প্রোফাইলে সেভ হয়েছে।") : " " + L("(Could not save to your profile this time.)", "(এইবার প্রোফাইলে সেভ করা যায়নি।)")), saved ? "ok" : "err");
    setTimeout(function () { window.print(); setTimeout(function () { document.title = old; }, 800); }, 60);
  }
  function doSaveFile(saved) {
    var blob = new Blob([JSON.stringify(state)], { type: "application/json" }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = ((state.sender.name || "cover-letter").trim().replace(/[^\w\-]+/g, "-") || "cover-letter") + "-shunchi-cover-letter.json";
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
    fr.onload = function () { try { state = clean(JSON.parse(fr.result)); closeDrawer(); changed(true); msg(L("File opened.", "ফাইল খোলা হয়েছে।"), "ok"); } catch (e) { msg(L("That is not a SHUNCHi cover letter file.", "এটি SHUNCHi কভার লেটার ফাইল নয়।"), "err"); } };
    fr.readAsText(file);
  }

  /* ---- persistent header, mobile action bar, deep link ---- */
  function renderHead() {
    var panel = $("#cvb-top"); if (!panel || panel.querySelector(".cvb-head")) return;
    var h = document.createElement("div"); h.className = "cvb-head";
    h.innerHTML = '<span class="cvb-head-t">' + bi("Cover Letter", "কভার লেটার") + '</span><button type="button" class="btn btn-primary cvb-head-dl" data-act="pdf">' + bi("Download PDF", "PDF ডাউনলোড") + "</button>";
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
  /* ?section=sender opens the tool with that section's drawer open (profile deep link). */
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

  /* ---------------------------------------------------------------- start */
  load();
  renderHead(); renderMbar(); renderTabs(); renderBody(); renderCV(); watchAuth(); deepLink();
  new MutationObserver(function () { renderBody(true); renderCV(); if (drawerSec) renderDrawer(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  window.__cover = { state: function () { return state; }, go: go, render: renderCV, clean: clean, buildLetter: buildLetter };
})();
