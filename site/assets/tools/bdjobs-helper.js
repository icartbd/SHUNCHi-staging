/* SHUNCHi Bdjobs Helper. FlowCV-style editor, same architecture as the
   Cover Letter Builder: Overview / Content / Customize / Writing help.
   Three sections: Profile strength, Application note, Interview checklist.
   Everything runs in the browser; nothing is uploaded except the profile
   copy saved on download (see the login gate below). Loaded only by
   apps/bdjobs-helper.html. Data model v1. */
(function () {
  "use strict";
  var KEY = "shunchi-bdjobs-v1";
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
  var STRONG_VERBS = ["Led", "Grew", "Built", "Launched", "Improved", "Increased", "Reduced", "Delivered", "Managed", "Trained", "Created", "Achieved", "Organised", "Negotiated", "Resolved", "Introduced", "Coordinated", "Doubled", "Cut", "Won"];
  var WEAK_OPENERS = [
    ["was responsible for", "Led"], ["responsible for", "Led"], ["helped with", "Supported"],
    ["helped", "Supported"], ["worked on", "Delivered"], ["was in charge of", "Managed"],
    ["in charge of", "Managed"], ["did", "Completed"]
  ];
  var WEAK_WORDS = ["good", "hardworking", "responsible for", "helped", "various", "etc", "very", "really", "worked on", "did", "nice", "great", "a lot", "many", "things", "stuff", "just"];
  var STOPWORDS = ["with", "that", "this", "from", "have", "will", "your", "work", "team", "able", "must", "should", "years", "year", "role", "skills", "skill", "experience", "candidate", "company", "apply", "about", "their", "they", "them", "then", "than", "also", "into", "more", "most", "such", "when", "where", "which", "while", "been", "being", "over", "under", "between", "through", "after", "before", "within", "without", "across", "using", "used", "well", "good", "including", "required", "requirements", "responsibilities", "looking", "join", "based", "full", "time", "part", "strong", "excellent", "effective", "working", "knowledge"];

  /* Section registry — single source of truth. */
  var SECTIONS = [
    { id: "profile", en: "Profile strength", bn: "প্রোফাইলের শক্তি", icon: "★" },
    { id: "note", en: "Application note", bn: "আবেদনের নোট", icon: "✎" },
    { id: "interview", en: "Interview checklist", bn: "ইন্টারভিউ চেকলিস্ট", icon: "☑" }
  ];
  function secDef(id) { for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i].id === id) return SECTIONS[i]; return SECTIONS[0]; }

  /* Profile-strength checklist. Grounded in how Bdjobs ranks CVs in its CV
     Bank: completeness of the CV, shortlists, employer views and recency all
     feed the rank points behind the star rating; the structured profile
     fields (not the attached PDF) are what employer filters search. */
  var PROFILE_ITEMS = [
    { id: "photo", en: "Professional photo", bn: "পেশাদার ছবি", fixEn: "Use a clear, recent, formal photo — face forward, plain background.", fixBn: "স্পষ্ট, সাম্প্রতিক, ফরমাল ছবি দিন — সামনে তাকিয়ে, সাদামাটা ব্যাকগ্রাউন্ডে।" },
    { id: "headline", en: "Headline matches the job title", bn: "শিরোনাম পদের সাথে মেলে", fixEn: "Write the exact job title you want, e.g. “Junior Executive, Accounts”, not “Seeking a job”.", fixBn: "যে পদের নাম চান, ঠিক সেটাই লিখুন, যেমন “জুনিয়র এক্সিকিউটিভ, অ্যাকাউন্টস” — “চাকরি খুঁজছি” নয়।" },
    { id: "salary", en: "Expected salary filled in", bn: "প্রত্যাশিত বেতন দেওয়া আছে", fixEn: "Check what similar circulars offer and stay in range — a figure far above the range can filter you out.", fixBn: "একই ধরনের বিজ্ঞপ্তিতে কত বেতন দেওয়া হয় দেখে তার মধ্যে রাখুন — অনেক বেশি হলে ছাঁটাই হতে পারেন।" },
    { id: "skills", en: "Skills list the circular's keywords", bn: "দক্ষতায় বিজ্ঞপ্তির শব্দ আছে", fixEn: "Read 5 circulars for your target role, list the skills that repeat, and add the ones you genuinely have.", fixBn: "আপনার লক্ষ্য পদের ৫টি বিজ্ঞপ্তি পড়ুন, যে দক্ষতাগুলো বারবার আসে সেগুলো সত্যিই থাকলে যোগ করুন।" },
    { id: "experience", en: "Experience shows results with numbers", bn: "অভিজ্ঞতায় সংখ্যাসহ ফলাফল", fixEn: "Rewrite duties as action + result, e.g. “Grew sales by 28%” instead of “Responsible for sales”.", fixBn: "দায়িত্বের বদলে কাজ + ফলাফল লিখুন, যেমন “বিক্রি ২৮% বাড়িয়েছি”, “বিক্রির দায়িত্বে ছিলাম” নয়।" },
    { id: "education", en: "Education complete with results", bn: "শিক্ষা ফলাফলসহ সম্পূর্ণ", fixEn: "Fill institution, subject, result (CGPA) and passing year — employer filters search these fields.", fixBn: "প্রতিষ্ঠান, বিষয়, ফলাফল (CGPA) ও পাসের বছর পূরণ করুন — নিয়োগকারীর ফিল্টার এই ঘরগুলোতেই খোঁজে।" },
    { id: "cvfile", en: "CV attached as a PDF", bn: "সিভি PDF হিসেবে সংযুক্ত", fixEn: "Attach a clean one-page PDF named CV_YourName.pdf, and keep it consistent with your profile.", fixBn: "পরিষ্কার এক পাতার PDF সংযুক্ত করুন, নাম দিন CV_YourName.pdf, আর প্রোফাইলের সাথে মিল রাখুন।" },
    { id: "contact", en: "Phone and email work", bn: "ফোন ও ইমেইল সচল", fixEn: "Use a phone you answer and an email you check daily; replace any old number left in an old CV.", fixBn: "যে ফোন ধরেন আর যে ইমেইল প্রতিদিন দেখেন, সেটাই দিন; পুরনো সিভিতে থাকা পুরনো নম্বর বদলে ফেলুন।" },
    { id: "updated", en: "Profile updated in the last 3 months", bn: "প্রোফাইল গত ৩ মাসে আপডেট", fixEn: "Bdjobs lists recently updated CVs first. Change something real every few weeks — a course, a tool, a better bullet.", fixBn: "বিডিজবস সাম্প্রতিক আপডেট করা সিভি আগে দেখায়। কয়েক সপ্তাহ পরপর সত্যিকারের কিছু বদলান — কোর্স, টুল, বা ভালো একটি লাইন।" },
    { id: "objective", en: "Career objective names the role", bn: "ক্যারিয়ার লক্ষ্যে পদের নাম", fixEn: "One line naming the role and what you offer — tailor it for each application.", fixBn: "এক লাইনে পদ আর আপনি কী দিতে পারবেন তা লিখুন — প্রতিটি আবেদনের জন্য আলাদা করে সাজান।" }
  ];
  /* Interview checklist, grouped. Grounded in Bangladeshi hiring practice:
     screening, HR call, written/technical test, panel interview, offer. */
  var INTERVIEW_GROUPS = [
    { id: "docs", en: "Documents", bn: "কাগজপত্র", items: [
      { id: "cvs", en: "3+ printed copies of your CV", bn: "সিভির ৩+ প্রিন্ট কপি", fixEn: "Tailor the CV to this role before printing.", fixBn: "প্রিন্ট করার আগে এই পদের জন্য সিভি সাজিয়ে নিন।" },
      { id: "certs", en: "Original + photocopies of certificates & transcripts", bn: "সার্টিফিকেট ও ট্রান্সক্রিপ্টের মূল কপি + ফটোকপি", fixEn: "Employers often ask to see originals at the interview.", fixBn: "সাক্ষাৎকারে অনেক সময় মূল কপি দেখতে চাওয়া হয়।" },
      { id: "nid", en: "National ID / passport copy", bn: "জাতীয় পরিচয়পত্র / পাসপোর্টের কপি", fixEn: "Keep one copy in your folder and one on your phone.", fixBn: "ফোল্ডারে এক কপি আর ফোনে এক কপি রাখুন।" },
      { id: "portfolio", en: "Portfolio or work samples (if your role needs it)", bn: "পোর্টফোলিও বা কাজের নমুনা (পদে লাগলে)", fixEn: "For IT, design and sales roles, bring proof — code, designs, or sales figures.", fixBn: "আইটি, ডিজাইন ও সেলস পদের জন্য প্রমাণ নিয়ে যান — কোড, ডিজাইন, বা বিক্রির হিসাব।" }
    ] },
    { id: "prep", en: "Research & answers", bn: "গবেষণা ও উত্তর", items: [
      { id: "research", en: "Company research done — products, customers, recent news", bn: "প্রতিষ্ঠান সম্পর্কে জেনে নেওয়া — পণ্য, গ্রাহক, সাম্প্রতিক খবর", fixEn: "Read the website, careers page and the job post. Note what problem this role solves.", fixBn: "ওয়েবসাইট, ক্যারিয়ার পেজ ও বিজ্ঞপ্তি পড়ুন। এই পদ কোন সমস্যার সমাধান করে, তা জেনে নিন।" },
      { id: "stories", en: "4–5 short stories practised aloud (under 2 minutes each)", bn: "৪–৫টি ছোট গল্প জোরে অনুশীলন করা (প্রতিটি ২ মিনিটের কম)", fixEn: "Use Situation, Task, Action, Result: what happened, what you did, what changed.", fixBn: "পরিস্থিতি, কাজ, পদক্ষেপ, ফলাফল — কী হয়েছিল, আপনি কী করলেন, কী বদলালো — এইভাবে বলুন।" },
      { id: "questions", en: "3 questions ready to ask the interviewer", bn: "সাক্ষাৎকারকারীকে জিজ্ঞেস করার ৩টি প্রশ্ন তৈরি", fixEn: "Try: “What would success look like in the first three months?”", fixBn: "যেমন: “প্রথম তিন মাসে এই পদে সফলতা কেমন দেখাবে?”" },
      { id: "salary", en: "Salary range researched — minimum and target known", bn: "বেতনের পরিসর জেনে নেওয়া — সর্বনিম্ন ও লক্ষ্য জানা", fixEn: "Check similar circulars first. Give a range, and ask about total benefits, not just basic pay.", fixBn: "আগে একই ধরনের বিজ্ঞপ্তি দেখুন। একটি পরিসর বলুন, আর শুধু মূল বেতন নয়, মোট সুবিধা জিজ্ঞেস করুন।" }
    ] },
    { id: "day", en: "On the day", bn: "সাক্ষাৎকারের দিন", items: [
      { id: "dress", en: "Formal dress ready and tried on", bn: "ফরমাল পোশাক তৈরি ও পরে দেখা", fixEn: "Dress conservatively; check the outfit the day before, not the morning of.", fixBn: "শালীন ফরমাল পোশাক পরুন; সাক্ষাৎকারের সকালে নয়, আগের দিন পরে দেখুন।" },
      { id: "route", en: "Route planned — arrive 15–20 minutes early", bn: "যাতায়াতের পরিকল্পনা — ১৫–২০ মিনিট আগে পৌঁছানো", fixEn: "Map the route, allow extra time for Dhaka traffic, and confirm the time and venue.", fixBn: "রাস্তা দেখে নিন, ঢাকার যানজটের জন্য বাড়তি সময় রাখুন, আর সময় ও ঠিকানা নিশ্চিত করুন।" },
      { id: "sleep", en: "Good sleep the night before; phone charged", bn: "আগের রাতে ভালো ঘুম; ফোন চার্জ দেওয়া", fixEn: "A rested mind answers better than a crammed one.", fixBn: "ঘুমিয়ে থাকা মন মুখস্থ করা মনের চেয়ে ভালো উত্তর দেয়।" }
    ] },
    { id: "after", en: "After the interview", bn: "সাক্ষাৎকারের পর", items: [
      { id: "followup", en: "Thank-you note planned within 24 hours", bn: "২৪ ঘণ্টার মধ্যে ধন্যবাদ জানানোর পরিকল্পনা", fixEn: "One short note: thank them, repeat your interest, and mention one point from the interview.", fixBn: "একটি ছোট নোট: ধন্যবাদ জানান, আগ্রহের কথা বলুন, আর সাক্ষাৎকারের একটি বিষয় উল্লেখ করুন।" }
    ] }
  ];
  var INTERVIEW_ITEMS = [];
  INTERVIEW_GROUPS.forEach(function (g) { g.items.forEach(function (it) { INTERVIEW_ITEMS.push(it); }); });
  function profileItem(id) { for (var i = 0; i < PROFILE_ITEMS.length; i++) if (PROFILE_ITEMS[i].id === id) return PROFILE_ITEMS[i]; return null; }
  function interviewItem(id) { for (var i = 0; i < INTERVIEW_ITEMS.length; i++) if (INTERVIEW_ITEMS[i].id === id) return INTERVIEW_ITEMS[i]; return null; }

  function rowTitle(secId) {
    if (secId === "profile") { var s = profileScore(); return s.done + " / " + PROFILE_ITEMS.length + " — " + (s.done >= 8 ? L("Strong", "শক্তিশালী") : s.done >= 5 ? L("Getting there", "ভালো পথে") : L("Needs work", "কাজ বাকি")); }
    if (secId === "note") { var t = (state.note.text || "").trim(); return t ? t.slice(0, 60) + (t.length > 60 ? "…" : "") : L("Application note", "আবেদনের নোট"); }
    if (secId === "interview") { var iv = interviewScore(); return iv.done + " / " + INTERVIEW_ITEMS.length + " — " + (iv.done >= 10 ? L("Ready", "প্রস্তুত") : L("Still preparing", "প্রস্তুতি চলছে")); }
    return "";
  }

  /* ---------------------------------------------------------------- state */
  function blank() {
    var prof = {}, iv = {};
    PROFILE_ITEMS.forEach(function (it) { prof[it.id] = false; });
    INTERVIEW_ITEMS.forEach(function (it) { iv[it.id] = false; });
    return { v: 1, tpl: "experienced", color: COLORS[0], font: "sans", fs: "m", noteLang: "en",
      profile: prof, interview: iv, secShow: { profile: true, note: true, interview: true },
      note: { name: "", jobTitle: "", company: "", phone: "", achievement: "", text: "", preset: "experienced" } };
  }
  function s(v, n) { return typeof v === "string" ? v.slice(0, n || 400) : (typeof v === "number" ? String(v) : ""); }
  function clean(o) {
    var b = blank(); o = (o && typeof o === "object") ? o : {};
    b.tpl = NOTE_TEMPLATES.some(function (t) { return t.id === o.tpl; }) ? o.tpl : "experienced";
    b.color = /^#[0-9a-f]{6}$/i.test(o.color || "") ? o.color : COLORS[0];
    b.font = FONTS[o.font] ? o.font : "sans";
    b.fs = ["s", "m", "l"].indexOf(o.fs) >= 0 ? o.fs : "m";
    b.noteLang = o.noteLang === "bn" ? "bn" : "en";
    var p = o.profile || {}, iv = o.interview || {}, nt = o.note || {};
    PROFILE_ITEMS.forEach(function (it) { b.profile[it.id] = p[it.id] === true; });
    INTERVIEW_ITEMS.forEach(function (it) { b.interview[it.id] = iv[it.id] === true; });
    b.note = { name: s(nt.name, 80), jobTitle: s(nt.jobTitle, 120), company: s(nt.company, 120), phone: s(nt.phone, 40), achievement: s(nt.achievement, 200), text: s(nt.text, 3000), preset: s(nt.preset, 40) };
    if (NOTE_TEMPLATES.every(function (t) { return t.id !== b.note.preset; })) b.note.preset = "";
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
  function flushSave() { clearTimeout(saveTimer); try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  window.addEventListener("pagehide", flushSave);
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") flushSave(); });

  /* One fictional person, Rahim Uddin, across all ten note templates. Each
     template is one coherent note: role, company, achievement and text match. */
  var RAHIM = { name: "Rahim Uddin", phone: "01700-000000" };
  var NOTE_TEMPLATES = [
    { id: "experienced", en: "Experienced", bn: "অভিজ্ঞ",
      jobTitle: "Senior Sales Executive", company: "ABC Trading Ltd.",
      achievement: "Grew regional sales by 28% in 12 months",
      text: "Dear Hiring Manager,\n\nI am applying for the Senior Sales Executive position at ABC Trading Ltd., advertised on Bdjobs. I have four years of experience in retail and distribution sales, and I grew regional sales by 28% in twelve months while managing more than 60 retail accounts. I know your products and your customers, and I would like to put that experience to work in a senior role.\n\nMy CV is attached. I am available for an interview at your convenience. Thank you for considering my application." },
    { id: "graduate", en: "Fresh graduate", bn: "নতুন গ্র্যাজুয়েট",
      jobTitle: "Junior Sales Executive", company: "Fresh Mart",
      achievement: "BBA in Marketing, CGPA 3.45; 3-month retail internship",
      text: "Dear Hiring Manager,\n\nI am applying for the Junior Sales Executive position at Fresh Mart, advertised on Bdjobs. I recently completed my BBA in Marketing from National University with a CGPA of 3.45, and I completed a three-month internship at a Dhaka retail store, where I handled billing and helped cut stock mismatches by 15%.\n\nI am a quick learner, comfortable with Excel and POS software, and happy to work in the field meeting customers every day. My CV is attached, and I can attend an interview at any time that suits you. Thank you for your time and consideration." },
    { id: "careerChange", en: "Career change", bn: "ক্যারিয়ার পরিবর্তন",
      jobTitle: "Customer Success Executive", company: "ShopUp Ltd.",
      achievement: "4 years in sales; solved problems for 60+ retail accounts",
      text: "Dear Hiring Manager,\n\nI am applying for the Customer Success Executive position at ShopUp Ltd., advertised on LinkedIn. After four years in field sales, where I learned to listen carefully and solve problems for more than 60 retail accounts, I now want to use those skills to help customers succeed after the sale.\n\nIn sales I grew regional revenue by 28% in a year, largely by following up after delivery and fixing small issues before they became complaints. I am comfortable with CRM tools, Excel and WhatsApp Business. My CV is attached. Thank you for considering my application." },
    { id: "referral", en: "Referral", bn: "সুপারিশে",
      jobTitle: "Sales Executive", company: "Delta Distribution Ltd.",
      achievement: "Referred by Karim Ahmed, Branch Manager at ABC Trading Ltd.",
      text: "Dear Hiring Manager,\n\nI am applying for the Sales Executive position at Delta Distribution Ltd. Karim Ahmed, Branch Manager at ABC Trading Ltd., suggested I contact you, as he believes my experience in retail sales would be a good fit for your team. I have worked with Karim for four years, and I am grateful that he is willing to recommend me.\n\nOver four years in sales I grew regional sales by 28% in twelve months and built lasting relationships with more than 60 retail accounts. Karim Ahmed can speak to my work directly. My CV is attached, and I am available for an interview at your convenience. Thank you for considering my application." },
    { id: "internal", en: "Internal", bn: "অভ্যন্তরীণ",
      jobTitle: "Regional Sales Manager", company: "ABC Trading Ltd.",
      achievement: "Grew regional sales 28%; trained 5 team members",
      text: "Dear Hiring Manager,\n\nI am applying for the Regional Sales Manager position advertised internally at ABC Trading Ltd. I have worked as a Sales Executive here for four years, and I would like to put what I have learned about our customers, our products and our team to work at a larger scale.\n\nIn my current role I grew regional sales by 28% in twelve months, built a portfolio of more than 60 retail accounts, and trained five new team members, three of whom now lead their own territories. My CV is attached for your reference. Thank you for considering me for this role." },
    { id: "shortFormal", en: "Short & formal", bn: "ছোট ও ফরমাল",
      jobTitle: "Junior Accounts Executive", company: "Green Valley Foods Ltd.",
      achievement: "BBA in Accounting; reconciled 3 bank accounts monthly",
      text: "Dear Hiring Manager,\n\nI am applying for the Junior Accounts Executive position at Green Valley Foods Ltd., advertised on Bdjobs. I hold a BBA in Accounting and, during my internship, reconciled three bank accounts every month and cleared a six-month backlog.\n\nMy CV is attached. I would be grateful for an interview at your convenience. Thank you." },
    { id: "achievement", en: "With achievement", bn: "অর্জনসহ",
      jobTitle: "Senior Sales Executive", company: "ABC Trading Ltd.",
      achievement: "28% sales growth; 19% more repeat orders; 5 staff trained",
      text: "Dear Hiring Manager,\n\nI am applying for the Senior Sales Executive position at ABC Trading Ltd. In my current role I grew regional sales by 28% in twelve months, increased repeat orders by 19% with a weekly follow-up routine, and trained five new team members.\n\nI manage the full sales cycle, from finding new accounts to negotiating terms and following up after delivery, and I have not missed a monthly target in two years. My CV is attached. I would welcome the chance to discuss how I can help your team grow. Thank you for considering my application." },
    { id: "remote", en: "Remote role", bn: "রিমোট চাকরি",
      jobTitle: "Customer Support Executive (Remote)", company: "ShopUp Ltd.",
      achievement: "Handled 80+ customer calls a day with 92% first-call resolution",
      text: "Dear Hiring Manager,\n\nI am applying for the Customer Support Executive (Remote) position at ShopUp Ltd., advertised on Bdjobs. I have four years of experience helping customers by phone and WhatsApp, and I handled more than 80 customer calls a day with a 92% first-call resolution rate.\n\nI work well from home, with a quiet workspace, a reliable internet connection and a laptop of my own. I am comfortable with CRM tools and I enjoy turning a frustrated customer into a loyal one. My CV is attached. Thank you for considering my application." },
    { id: "government", en: "Government job", bn: "সরকারি চাকরি",
      jobTitle: "Office Assistant", company: "District Commissioner's Office, Dhaka",
      achievement: "BBA; strong record-keeping and file management experience",
      text: "Dear Hiring Manager,\n\nI am applying for the Office Assistant position at the District Commissioner's Office, Dhaka, advertised on Bdjobs. I hold a BBA and I have strong experience in record-keeping, file management and preparing office correspondence.\n\nI am careful with documents, punctual, and comfortable working with senior officers and the public. My academic certificates and CV are attached. I would be grateful for the chance to appear for the written test and interview. Thank you for your consideration." },
    { id: "internship", en: "Internship", bn: "ইন্টার্নশিপ",
      jobTitle: "Marketing Intern", company: "Fresh Mart",
      achievement: "Led marketing club sponsorship team; raised funds from 12 businesses",
      text: "Dear Hiring Manager,\n\nI am applying for the Marketing Intern position at Fresh Mart, advertised on Bdjobs. I am a final-year BBA student in Marketing, and I led my university marketing club's sponsorship team, where I raised funds from twelve local businesses for our annual fair.\n\nI want to learn marketing properly, from the ground up, and I am ready to work hard, take notes, and help wherever the team needs me. My CV is attached. Thank you for considering my application." }
  ];
  function tplDef(id) { for (var i = 0; i < NOTE_TEMPLATES.length; i++) if (NOTE_TEMPLATES[i].id === id) return NOTE_TEMPLATES[i]; return NOTE_TEMPLATES[0]; }
  function applyPreset(kind) {
    var keep = { color: state.color, font: state.font, fs: state.fs, noteLang: state.noteLang,
      profile: state.profile, interview: state.interview, secShow: state.secShow };
    var p = tplDef(kind);
    state = blank();
    for (var k in keep) state[k] = keep[k];
    state.tpl = p.id;
    state.note = { name: RAHIM.name, jobTitle: p.jobTitle, company: p.company, phone: RAHIM.phone, achievement: p.achievement, text: p.text, preset: p.id };
  }
  function sampleState() {
    var p = NOTE_TEMPLATES[0];
    var x = blank();
    x.tpl = state.tpl; x.color = state.color; x.font = state.font; x.fs = state.fs; x.noteLang = state.noteLang;
    x.note = { name: RAHIM.name, jobTitle: p.jobTitle, company: p.company, phone: RAHIM.phone, achievement: p.achievement, text: p.text, preset: p.id };
    return x;
  }

  var state = blank();
  var step = 0; /* editor tab index: 0 Content, 1 Customize, 2 Writing help */
  var collapsed = {}; /* section id -> true when collapsed in the Content tab */
  var focusSec = null; /* section id to open expanded when entering the Content tab */
  var drawerSec = null, pendingFocusK = null;

  function isEmpty() {
    var n = state.note;
    return !(n.name || n.jobTitle || n.company || n.phone || n.achievement || n.text) &&
      PROFILE_ITEMS.every(function (it) { return !state.profile[it.id]; }) &&
      INTERVIEW_ITEMS.every(function (it) { return !state.interview[it.id]; });
  }
  function profileScore() {
    var done = PROFILE_ITEMS.filter(function (it) { return state.profile[it.id]; }).length;
    return { done: done, total: PROFILE_ITEMS.length, pct: Math.round(100 * done / PROFILE_ITEMS.length) };
  }
  function interviewScore() {
    var done = INTERVIEW_ITEMS.filter(function (it) { return state.interview[it.id]; }).length;
    return { done: done, total: INTERVIEW_ITEMS.length, pct: Math.round(100 * done / INTERVIEW_ITEMS.length) };
  }
  function getp(path) { if (!path) return undefined; var o = state; path.split(".").forEach(function (k) { o = o == null ? o : o[k]; }); return o; }
  function setp(path, val) {
    if (!path) return;
    var ks = path.split("."), o = state;
    for (var i = 0; i < ks.length - 1; i++) o = o[ks[i]];
    o[ks[ks.length - 1]] = val;
  }
  function secDone(id) {
    if (id === "profile") return profileScore().done >= 8;
    if (id === "note") return (state.note.text || "").trim().split(/\s+/).filter(Boolean).length >= 20;
    if (id === "interview") return interviewScore().done >= 10;
    return false;
  }
  function doneCount() { return SECTIONS.filter(function (sd) { return secDone(sd.id); }).length; }
  function wordCount(t) { t = String(t || "").trim(); return t ? t.split(/\s+/).length : 0; }
  function noteWords() { return wordCount(state.note.text); }
  function noteChars() { return String(state.note.text || "").length; }
  function noteLengthNote() {
    var w = noteWords();
    if (w === 0) return L("Write your note first, then check its length.", "আগে নোট লিখুন, তারপর দৈর্ঘ্য যাচাই করুন।");
    if (w < 20) return L("Your note is " + w + " words — a bit short. Add your strongest result.", "আপনার নোট " + w + " শব্দের — একটু ছোট। আপনার সবচেয়ে জোরালো ফলাফল যোগ করুন।");
    if (w <= 100) return L("Your note is " + w + " words — a good length for a note.", "আপনার নোট " + w + " শব্দের — নোটের জন্য ভালো দৈর্ঘ্য।");
    return L("Your note is " + w + " words — too long. A note is not a cover letter; aim for under 100 words.", "আপনার নোট " + w + " শব্দের — অনেক লম্বা। নোট কভার লেটার নয়; ১০০ শব্দের নিচে রাখার চেষ্টা করুন।");
  }
  function copyText() {
    var n = state.note;
    var out = (n.text || "").trim();
    if (n.name || n.phone) out += "\n\n— " + [n.name, n.phone].filter(Boolean).join(", ");
    return out;
  }
  function copyNote() {
    var text = copyText();
    if (!text.trim()) { msg(L("Write your note first.", "আগে নোট লিখুন।"), "err"); return; }
    function done() { msg(L("Note copied. Paste it into the Bdjobs application box.", "নোট কপি হয়েছে। বিডিজবস আবেদনের বাক্সে পেস্ট করুন।"), "ok"); }
    function fail() { msg(L("Copy did not work here — select the note in the preview and copy it.", "এখানে কপি হয়নি — প্রিভিউ থেকে নোট সিলেক্ট করে কপি করুন।"), "err"); }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        var p = navigator.clipboard.writeText(text);
        if (p && p.then) { p.then(done, fail); return; }
        done(); return;
      }
    } catch (e) { /* fall through to the textarea fallback */ }
    try {
      var ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand ? document.execCommand("copy") : false;
      ta.remove();
      if (ok) done(); else fail();
    } catch (e) { fail(); }
  }

  /* ---------------------------------------------------------------- editor tabs */
  var TABS = [
    { id: "content", en: "Content", bn: "বিষয়বস্তু" },
    { id: "customize", en: "Customize", bn: "সাজান" },
    { id: "ai", en: "Writing help", bn: "লেখার সাহায্য" }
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
    else html = aiPane();
    bodyEl.innerHTML = html;
    if (fk) { var el = bodyEl.querySelector('[data-k="' + fk + '"]'); if (el) { el.focus(); try { var n = el.value.length; el.setSelectionRange(n, n); } catch (e) {} } }
    counter(); afterBody(); fitMinis();
  }
  function counter() { var c = $("#cvb-sc"); if (c) { var w = noteWords(); c.textContent = w + " " + L("words", "শব্দ") + " · " + noteChars() + " " + L("characters", "অক্ষর"); } }

  /* ---------------------------------------------------------------- overview tab */
  /* Data row (was the Overview tab): note-template presets, copy action,
     Save / Open / Example / Start over, profile-save status and the
     login note. Lives at the bottom of the Content tab now. */
  function dataRow() {
    var presets = NOTE_TEMPLATES.map(function (t) {
      return '<button type="button" data-act="preset" data-v="' + t.id + '"' + (state.tpl === t.id ? ' aria-pressed="true"' : "") + ">" + L(t.en, t.bn) + "</button>";
    }).join("");
    return '<div id="cvb-saved" class="cvb-saved" hidden></div>' +
      '<div class="cvb-status" role="status"></div>' +
      '<span class="cvb-lab">' + bi("Start from a note template", "নোটের টেমপ্লেট থেকে শুরু করুন") + '</span>' +
      '<div class="cvb-tools" style="margin-top:0;padding-top:0;border-top:0">' + presets + "</div>" +
      '<div class="cvb-actions"><button type="button" class="btn btn-primary" data-act="copy">' + bi("Copy note", "নোট কপি করুন") + "</button></div>" +
      '<div class="cvb-data"><button type="button" data-act="savefile">' + bi("Save to a file", "ফাইলে সেভ রাখুন") + '</button>' +
      '<button type="button" data-act="loadfile">' + bi("Open a saved file", "সেভ করা ফাইল খুলুন") + '</button>' +
      '<button type="button" data-act="sample">' + bi("Fill with an example", "উদাহরণ দিয়ে ভরুন") + '</button>' +
      '<button type="button" class="cvb-quiet" data-act="clear">' + L("Start over", "নতুন করে শুরু") + "</button></div>" +
      '<input type="file" id="cvb-file" accept="application/json,.json" hidden>' +
      '<p class="cvb-lognote" id="cvb-lognote"></p>' +
      '<p class="cvb-msg" id="cvb-msg" role="status" aria-live="polite"></p>' +
      '<p class="cvb-priv">' + bi("Your note is built on this device. When you download it, a copy is saved to your SHUNCHi profile, so you can open it again any time from My account.", "নোট আপনার ডিভাইসেই তৈরি হয়। ডাউনলোড করলে একটি কপি আপনার SHUNCHi প্রোফাইলে সেভ থাকে, যাতে আমার অ্যাকাউন্ট থেকে যেকোনো সময় আবার খুলতে পারেন।") + "</p>";
  }

  function profileVerdict() {
    var ps = profileScore();
    if (ps.done === 0) return L("Tick the boxes in Profile strength to see how findable your Bdjobs profile is.", "বিডিজবস প্রোফাইল কতটা খুঁজে পাওয়া যায় তা দেখতে প্রোফাইলের শক্তির ঘরগুলোতে টিক দিন।");
    var missing = PROFILE_ITEMS.filter(function (it) { return !state.profile[it.id]; });
    if (!missing.length) return L("Your profile covers everything employers filter on. Keep it updated.", "আপনার প্রোফাইলে নিয়োগকারীরা যা খোঁজে তার সব আছে। আপডেট রাখুন।");
    return L("Next fix: " + missing[0].en + ".", "পরের কাজ: " + missing[0].bn + "।");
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
  var ICON_FOR = { profile: "medal", note: "doc", interview: "people" };
  var noteOpen = false;
  var drawerAddSec = false;
  function countLabel(secId) {
    if (secId === "profile") { var s = profileScore(); return s.done + " / " + PROFILE_ITEMS.length; }
    if (secId === "note") { var t = (state.note.text || "").trim(); return t ? noteWords() + " " + L("words", "শব্দ") : L("Empty", "খালি"); }
    if (secId === "interview") { var iv = interviewScore(); return iv.done + " / " + INTERVIEW_ITEMS.length; }
    return "";
  }
  function secRow(sd) {
    var open = sd.id === "note" && noteOpen;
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
    profile: ["Tick what is already true on your Bdjobs profile.", "বিডিজবস প্রোফাইলে যা ইতিমধ্যে আছে, তাতে টিক দিন।"],
    note: ["A short note, not a cover letter — under 100 words.", "ছোট নোট, কভার লেটার নয় — ১০০ শব্দের নিচে।"],
    interview: ["Tick each item as you prepare.", "প্রস্তুতি নেওয়ার সাথে সাথে প্রতিটি ঘরে টিক দিন।"]
  };
  function drawerSub(secId) { var s = DRAWER_SUB[secId]; return s ? bi(s[0], s[1]) : ""; }
  function visRow(secId) {
    var shown = state.secShow[secId] !== false;
    return '<label class="cvb-vis"><input type="checkbox" class="cvb-vis-cb" data-sec="' + secId + '"' + (shown ? " checked" : "") + '><span>' + bi("Show on the sheet", "শিটে দেখান") + "</span></label>";
  }
  function contentPane() {
    var h = '<h2 class="cvb-h">' + bi("Sections", "সেকশনসমূহ") + "</h2>";
    h += '<p class="cvb-tip">' + bi("Tap any section to add or edit details.", "যেকোনো সেকশনে ট্যাপ করলেই ডিটেইল যোগ বা এডিট করা যাবে।") + "</p>";
    h += '<div class="cvb-sec-list">';
    SECTIONS.forEach(function (sd) {
      if (state.secShow[sd.id] === false) return;
      h += secRow(sd);
      if (sd.id === "note" && noteOpen) h += '<div class="cvb-inline-form">' + drawerFields("note") + "</div>";
    });
    h += "</div>";
    h += '<button type="button" class="cvb-addsec" data-act="addsec">+ ' + bi("Add section", "সেকশন যোগ করুন") + "</button>";
    h += dataRow();
    return h;
  }


  /* ---------------------------------------------------------------- customize tab */
  /* Small scaled render of the tool's own note sheet, each template's own
     note text in the current colour/font. No abstract thumb here. */
  function miniFor(t) {
    try {
      var x = sampleState(), p = tplDef(t.id);
      x.tpl = t.id;
      x.note = { name: RAHIM.name, jobTitle: p.jobTitle, company: p.company, phone: RAHIM.phone, achievement: p.achievement, text: p.text, preset: p.id };
      var h = buildSheet(x, false).replace(/ id="[^"]*"/g, "");
      return '<span class="cvb-mini"><span class="cvb-mini-in">' + h + "</span></span>";
    } catch (e) { return ""; }
  }
  function tplName() {
    for (var i = 0; i < NOTE_TEMPLATES.length; i++) if (NOTE_TEMPLATES[i].id === state.tpl) return bi(NOTE_TEMPLATES[i].en, NOTE_TEMPLATES[i].bn);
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
    var tp = NOTE_TEMPLATES.map(function (t) {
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
    var lg = [["en", "English"], ["bn", "বাংলা"]].map(function (x) { return '<button type="button" data-act="letterlang" data-v="' + x[0] + '" aria-pressed="' + (state.noteLang === x[0]) + '">' + x[1] + "</button>"; }).join("");
    return '<h2 class="cvb-h">' + bi("Note templates", "নোটের টেমপ্লেট") + '</h2><p class="cvb-tip">' + bi("Pick a note template and colour, then save your note as a PDF.", "নোটের টেমপ্লেট ও রং বেছে নিন, তারপর নোট PDF হিসেবে সেভ করুন।") + "</p>" +
      '<div class="cvb-grid">' +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Note template", "নোটের টেমপ্লেট") + '</b><span class="cvb-sec-val">' + tplName() + '</span></div><div class="cvb-tpl">' + tp + "</div></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Colour", "রং") + '</b><span class="cvb-sec-val">' + colorLabel() + '</span></div><div class="cvb-sw">' + swHtml + "</div>" + extra + "</div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Font", "ফন্ট") + '</b><span class="cvb-sec-val">' + bi(FONTS[state.font].en, FONTS[state.font].bn) + '</span></div><div class="cvb-font">' + fs + "</div></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Text size", "লেখার আকার") + '</b><span class="cvb-sec-val">' + sizeName() + '</span></div><div class="cvb-size">' + sz + "</div></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Sheet headings in", "শিটের শিরোনাম") + '</b><span class="cvb-sec-val">' + esc(state.noteLang === "bn" ? "বাংলা" : "English") + '</span></div><div class="cvb-seg">' + lg + "</div></div>" +
      '<div class="w2"><div class="cvb-actions"><button type="button" class="btn btn-primary" data-act="copy">' + bi("Copy note", "নোট কপি করুন") + '</button>' +
      '<button type="button" class="btn btn-primary" data-act="pdf">' + bi("Download PDF", "PDF ডাউনলোড") + "</button>" +
      '<button type="button" class="btn btn-ghost" data-act="savefile">' + bi("Save to a file", "ফাইলে সেভ রাখুন") + "</button></div>" +
      '<div class="cvb-status" role="status"></div>' +
      '<p class="cvb-lognote" id="cvb-lognote"></p>' +
      '<p class="cvb-msg" id="cvb-msg" role="status" aria-live="polite"></p>' +
      '<div class="cvb-howto">' + bi("In the print window choose “Save as PDF” as the printer and turn OFF “Headers and footers”. Your note is plain text inside, so job portals can read it.", "প্রিন্ট উইন্ডোতে প্রিন্টার হিসেবে “Save as PDF” বেছে নিন এবং “Headers and footers” বন্ধ করুন। নোটের লেখা সাধারণ টেক্সট হিসেবে থাকে, তাই জব পোর্টাল সহজে পড়তে পারে।") + "</div></div>" +
      '<div class="cvb-tools w2"><button type="button" data-act="loadfile">' + L("Open a saved file", "সেভ করা ফাইল খুলুন") + '</button><button type="button" data-act="sample">' + L("Fill with an example", "উদাহরণ দিয়ে ভরুন") + '</button><input type="file" id="cvb-file" accept="application/json,.json" hidden></div>' +
      '<button type="button" class="cvb-quiet w2" data-act="clear">' + L("Start over", "নতুন করে শুরু") + "</button>" +
      '<p class="cvb-priv w2">' + bi("Your note is built on this device. When you download it, a copy is saved to your SHUNCHi profile, so you can open it again any time from My account.", "নোট আপনার ডিভাইসেই তৈরি হয়। ডাউনলোড করলে একটি কপি আপনার SHUNCHi প্রোফাইলে সেভ থাকে, যাতে আমার অ্যাকাউন্ট থেকে যেকোনো সময় আবার খুলতে পারেন।") + "</p></div>";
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
      ats = '<p><b>' + bi("In your note", "আপনার নোটে আছে") + " (" + aiAts.matched.length + ')</b></p><div class="cvb-kw">' + (m || L("None yet.", "এখনো কিছু নেই।")) + '</div>' +
        '<p><b>' + bi("Missing from your note", "আপনার নোটে নেই") + " (" + aiAts.missing.length + ')</b></p><div class="cvb-kw">' + (ms || L("None. Well done.", "কিছু নেই। ভালো।")) + "</div>";
    }
    var missing = PROFILE_ITEMS.filter(function (it) { return !state.profile[it.id]; });
    var fixes = missing.length ? '<ul class="cvb-ai-list">' + missing.map(function (it) {
      return '<li><button type="button" class="cvb-ai-hit" data-act="ai-goto" data-sec="profile" data-k="profile.' + it.id + '"><b>' + esc(L(it.en, it.bn)) + '</b><small>' + esc(L(it.fixEn, it.fixBn)) + "</small></button></li>";
    }).join("") + "</ul>" : '<p class="cvb-ai-ok">' + bi("Every profile item is done. Well done.", "প্রোফাইলের সব কাজ শেষ। ভালো।") + "</p>";
    return '<h2 class="cvb-h">' + bi("Writing help", "লেখার সাহায্য") + '</h2><p class="cvb-tip">' + bi("Simple checks that run on your device. Nothing is sent anywhere.", "সহজ যাচাই আপনার ডিভাইসেই চলে। কিছুই কোথাও পাঠানো হয় না।") + "</p>" +
      '<div class="cvb-ai"><h3>' + bi("Note length", "নোটের দৈর্ঘ্য") + "</h3>" +
      '<p>' + esc(noteLengthNote()) + '</p><p>' + bi("A note is not a cover letter. Keep it short: name the role, give one strong result, and end with your phone number.", "নোট কভার লেটার নয়। ছোট রাখুন: পদের নাম বলুন, একটি জোরালো ফলাফল দিন, আর ফোন নম্বর দিয়ে শেষ করুন।") + '</p>' +
      '<button type="button" class="btn btn-ghost" data-act="ai-bullets">' + bi("Check now", "এখনই যাচাই করুন") + "</button>" + bl + "</div>" +
      '<div class="cvb-ai"><h3>' + bi("Strong verbs", "শক্তিশালী ক্রিয়া") + "</h3>" +
      '<p>' + bi("Start sentences with a strong verb. These are good ones to use:", "বাক্য শক্তিশালী ক্রিয়া দিয়ে শুরু করুন। এগুলো ভালো উদাহরণ:") + '</p><div class="cvb-kw">' + verbs + "</div>" +
      '<button type="button" class="btn btn-ghost" data-act="ai-verbs">' + bi("Apply to note", "নোটে প্রয়োগ করুন") + "</button>" +
      (aiVerbsMsg ? '<p class="cvb-ai-ok">' + esc(aiVerbsMsg) + "</p>" : "") +
      '<p><small>' + bi("This replaces weak openers like “responsible for”, “helped” and “worked on” at the start of your paragraphs.", "এটি আপনার অনুচ্ছেদের শুরুতে থাকা “responsible for”, “helped”, “worked on”-এর মতো দুর্বল শুরু বদলে দেয়।") + "</small></p></div>" +
      '<div class="cvb-ai"><h3>' + bi("Weak-word check", "দুর্বল শব্দ যাচাই") + "</h3>" +
      '<p>' + bi("Scans your note for vague words. Tap a hit to open that field.", "নোটে অস্পষ্ট শব্দ খোঁজে। কোনো ফলাফলে ট্যাপ করলে সেই ঘরটি খুলবে।") + '</p>' +
      '<button type="button" class="btn btn-ghost" data-act="ai-weak">' + bi("Check now", "এখনই যাচাই করুন") + "</button>" + weak + "</div>" +
      '<div class="cvb-ai"><h3>' + bi("Job-advert words", "চাকরির বিজ্ঞপ্তির শব্দ") + "</h3>" +
      '<p>' + bi("Paste a job advert below. It picks out the important words and shows which ones your note already has.", "নিচে চাকরির বিজ্ঞপ্তি পেস্ট করুন। এটি গুরুত্বপূর্ণ শব্দগুলো বের করে দেখাবে আপনার নোটে কোনগুলো আছে আর কোনগুলো নেই।") + '</p>' +
      '<textarea id="cvb-ats" rows="5" placeholder="' + esc(L("Paste the job advert here…", "এখানে চাকরির বিজ্ঞপ্তি পেস্ট করুন…")) + '">' + esc(aiAtsText) + '</textarea>' +
      '<button type="button" class="btn btn-ghost" data-act="ai-ats">' + bi("Check the words", "শব্দগুলো যাচাই করুন") + "</button>" + ats + "</div>" +
      '<div class="cvb-ai"><h3>' + bi("Profile fixes left", "প্রোফাইলে বাকি কাজ") + "</h3>" +
      '<p>' + bi("Each fix below opens the profile checklist at that item.", "নিচের প্রতিটি কাজে ট্যাপ করলে প্রোফাইল চেকলিস্টের সেই ঘরটি খুলবে।") + "</p>" + fixes + "</div>";
  }

  /* ---------------------------------------------------------------- form fields + drawer */
  function fld(path, en, bn, phEn, phBn, o) {
    o = o || {};
    var v = getp(path), tag, attrs = ' data-k="' + path + '"';
    if (o.ta) tag = '<textarea rows="' + (o.rows || 4) + '"' + attrs + ' placeholder="' + esc(L(phEn || "", phBn || "")) + '" maxlength="' + (o.max || 3000) + '">' + esc(v) + "</textarea>";
    else tag = '<input type="' + (o.type || "text") + '"' + attrs + ' value="' + esc(v) + '" placeholder="' + esc(L(phEn || "", phBn || "")) + '" maxlength="' + (o.max || 160) + '" autocomplete="off">';
    return '<label class="cvb-f' + (o.w2 ? " w2" : "") + '"><span>' + bi(en, bn) + "</span>" + tag + (o.hint ? "<small>" + bi(o.hint[0], o.hint[1]) + "</small>" : "") + "</label>";
  }
  function checkFld(path, en, bn, fixEn, fixBn) {
    var v = getp(path);
    return '<label class="cvb-chk w2"><input type="checkbox" data-k="' + path + '"' + (v ? " checked" : "") + "> " + bi(en, bn) + "</label>" +
      '<p class="cvb-sec-note w2">' + bi(fixEn, fixBn) + "</p>";
  }
  function helperRow(k) {
    return '<div class="cvb-helper w2"><span>' + bi("Improve this text:", "এই লেখাটি ভালো করুন:") + "</span>" +
      '<button type="button" data-act="helper" data-h="shorter" data-k="' + k + '">' + L("Shorter", "ছোট করুন") + "</button>" +
      '<button type="button" data-act="helper" data-h="stronger" data-k="' + k + '">' + L("Stronger verbs", "শক্ত ক্রিয়া") + "</button>" +
      '<button type="button" data-act="helper" data-h="checks" data-k="' + k + '">' + L("Basic checks", "সাধারণ যাচাই") + "</button>" +
      '<p class="cvb-helper-msg" id="cvb-helper-msg" role="status"></p></div>';
  }
  function drawerFields(secId) {
    if (secId === "profile") {
      var out = '<p class="cvb-sec-note w2">' + bi("Tick what is already true on your Bdjobs profile. Each item shows what to fix if it is not done yet.", "বিডিজবস প্রোফাইলে যা ইতিমধ্যে আছে, তাতে টিক দিন। না থাকলে কী করতে হবে, তা প্রতিটি ঘরে লেখা আছে।") + "</p>";
      PROFILE_ITEMS.forEach(function (it) { out += checkFld("profile." + it.id, it.en, it.bn, it.fixEn, it.fixBn); });
      return out;
    }
    if (secId === "note") {
      return fld("note.name", "Your name", "আপনার নাম", "Rahim Uddin", "রহিম উদ্দিন", { w2: true, max: 80 }) +
        fld("note.jobTitle", "Job title", "পদবি", "Senior Sales Executive", "সিনিয়র সেলস এক্সিকিউটিভ", { w2: true, max: 120 }) +
        fld("note.company", "Company", "প্রতিষ্ঠান", "ABC Trading Ltd.", "এবিসি ট্রেডিং লিমিটেড", { w2: true, max: 120 }) +
        fld("note.phone", "Phone", "ফোন", "01XXX-XXXXXX", "০১XXX-XXXXXX", { type: "tel", max: 40 }) +
        fld("note.achievement", "Your strongest result (one line)", "আপনার সবচেয়ে জোরালো ফলাফল (এক লাইন)", "Grew regional sales by 28% in 12 months", "১২ মাসে আঞ্চলিক বিক্রি ২৮% বাড়িয়েছি", { w2: true, max: 200, hint: ["Put this in your note — numbers beat adjectives.", "এটি নোটে লিখুন — সংখ্যা বিশেষণের চেয়ে জোরালো।"] }) +
        fld("note.text", "Application note", "আবেদনের নোট", "Dear Hiring Manager, I am applying for the … position …", "প্রিয় নিয়োগকারী ব্যবস্থাপক, আমি … পদের জন্য আবেদন করছি …",
          { w2: true, ta: true, rows: 8, max: 3000, hint: ["Keep it short — a note, not a cover letter. Aim for under 100 words.", "ছোট রাখুন — নোট, কভার লেটার নয়। ১০০ শব্দের নিচে রাখার চেষ্টা করুন।"] }) +
        helperRow("note.text") +
        '<div class="cvb-count w2" id="cvb-sc"></div>';
    }
    if (secId === "interview") {
      var out2 = '<p class="cvb-sec-note w2">' + bi("Tick each item as you prepare. The sheet shows how ready you are.", "প্রস্তুতি নেওয়ার সাথে সাথে প্রতিটি ঘরে টিক দিন। শিটে দেখাবে আপনি কতটা প্রস্তুত।") + "</p>";
      INTERVIEW_GROUPS.forEach(function (g) {
        out2 += '<div class="cvb-group w2"><span class="cvb-group-t">' + bi(g.en, g.bn) + "</span></div>";
        g.items.forEach(function (it) { out2 += checkFld("interview." + it.id, it.en, it.bn, it.fixEn, it.fixBn); });
      });
      return out2;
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
    h += '<div class="cvb-drawer-head"><div class="cvb-drawer-t"><h3>' + bi("Add section", "সেকশন যোগ করুন") + "</h3><p>" + bi("Add a section back to your note sheet.", "নোট শিটে একটি সেকশন আবার যোগ করুন।") + '</p></div><button type="button" class="cvb-drawer-x" data-act="drawer-close" aria-label="' + esc(L("Close", "বন্ধ করুন")) + '">✕</button></div>';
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


  /* ---------------------------------------------------------------- note sheet rendering */
  function tint(hex, a) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; function m(x) { return Math.round(255 - (255 - x) * a); } return "rgb(" + m(r) + "," + m(g) + "," + m(b) + ")"; }
  function secOn(d, id) { return !d.secShow || d.secShow[id] !== false; }
  function para(text) { var t = String(text || "").trim(); return t ? "<p>" + esc(t).replace(/\n/g, "<br>") + "</p>" : ""; }
  function sheetScore(d) {
    var pd = 0, ivd = 0;
    PROFILE_ITEMS.forEach(function (it) { if (d.profile[it.id]) pd++; });
    INTERVIEW_ITEMS.forEach(function (it) { if (d.interview[it.id]) ivd++; });
    return { profile: pd, interview: ivd };
  }
  function buildSheet(d, sample) {
    var n = d.note, lang = d.noteLang, sc = sheetScore(d);
    var head = "", subj = "", body = "", sign = "", foot = "";
    if (secOn(d, "note")) {
      var contact = [n.phone].filter(Boolean).map(function (x) { return "<span>" + esc(x) + "</span>"; }).join("");
      head = '<header class="bj-hd"><h1>' + esc(n.name || L("Your Name", "আপনার নাম")) + "</h1>" +
        (n.jobTitle ? '<div class="bj-ttl">' + esc(n.jobTitle) + "</div>" : "") +
        (contact ? '<div class="bj-ct">' + contact + "</div>" : "") + "</header>";
      if ((n.jobTitle || "").trim() || (n.company || "").trim()) {
        subj = '<div class="bj-subj">' + esc(lang === "bn" ? "আবেদনের নোট: " : "Application note — ") +
          esc((n.jobTitle || "").trim()) + (n.company ? esc(" · " + n.company.trim()) : "") + "</div>";
      }
      body = '<div class="bj-body">' + para(n.text) + "</div>";
      var sig = (n.name || "").trim();
      sign = '<footer class="bj-sign"><div>' + esc(lang === "bn" ? "আন্তরিকভাবে," : "Sincerely,") + "</div>" + (sig ? '<div class="bj-sign-name">' + esc(sig) + "</div>" : "") + "</footer>";
    }
    if (secOn(d, "profile")) {
      foot += '<div class="bj-foot-row"><span>' + esc(lang === "bn" ? "প্রোফাইলের শক্তি" : "Profile strength") + '</span><b>' + sc.profile + " / " + PROFILE_ITEMS.length + "</b></div>";
    }
    if (secOn(d, "interview")) {
      foot += '<div class="bj-foot-row"><span>' + esc(lang === "bn" ? "ইন্টারভিউ প্রস্তুতি" : "Interview readiness") + '</span><b>' + sc.interview + " / " + INTERVIEW_ITEMS.length + "</b></div>";
    }
    if (foot) foot = '<div class="bj-foot">' + foot + "</div>";
    var cls = "bj-sheet" + (sample ? " sample" : "");
    var fs = { s: "12px", m: "13px", l: "14px" }[d.fs];
    return '<div id="cvb-sheet" class="' + cls + '" style="--c:' + d.color + ";--c-soft:" + tint(d.color, 0.12) + ";--fs:" + fs + ";--ltfont:" + FONTS[d.font].css + '">' +
      '<div class="bj-in">' + head + subj + body + sign + foot + "</div></div>";
  }

  var sheetWrap = $("#cvb-scale"), stage = $("#cvb-stage"), pvNote = $("#cvb-pvnote");
  var raf = 0;
  function renderCV() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(function () {
      var sample = isEmpty();
      sheetWrap.innerHTML = buildSheet(sample ? sampleState() : state, sample);
      pvNote.textContent = sample ? L("Example preview. Start typing to make it yours.", "এটি উদাহরণ। লিখতে শুরু করলেই আপনার নোট দেখাবে।") : L("Live preview (A4)", "লাইভ প্রিভিউ (A4)");
      var tp = $("#cvb-tplname"); if (tp) tp.innerHTML = tplName();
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
  var NOTE_FIELDS = [["text", "Application note", "আবেদনের নোট"]];
  function runAiVerbs() {
    var n = 0;
    NOTE_FIELDS.forEach(function (f) { var r = applyStrongVerbs(state.note[f[0]]); if (r.count) { state.note[f[0]] = r.text; n += r.count; } });
    aiVerbsMsg = n > 0 ? L("Replaced " + n + " weak opener" + (n > 1 ? "s" : "") + " in your note.", "নোটে " + n + "টি দুর্বল শুরু বদলানো হয়েছে।")
      : L("No weak opener found in your note.", "নোটে কোনো দুর্বল শুরু পাওয়া যায়নি।");
    changed(false); renderBody();
  }
  function runAiWeak() {
    var hits = [];
    NOTE_FIELDS.forEach(function (f) {
      var low = String(state.note[f[0]] || "").toLowerCase();
      WEAK_WORDS.forEach(function (w) { if (low.indexOf(w) >= 0) hits.push({ word: w, where: L(f[1], f[2]), sec: "note", k: "note." + f[0] }); });
    });
    aiWeakHits = hits; renderBody();
  }
  function runAiBullets() {
    var hits = [];
    NOTE_FIELDS.forEach(function (f) {
      var t = String(state.note[f[0]] || "").trim();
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
    var noteText = [state.note.jobTitle, state.note.achievement, state.note.text].join(" ").toLowerCase();
    aiAts = { matched: words.filter(function (w) { return noteText.indexOf(w) >= 0; }), missing: words.filter(function (w) { return noteText.indexOf(w) < 0; }) };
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
    if (t.type === "checkbox") { renderBody(true); if (drawerSec) renderDrawer(); }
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
    if (act === "sec-row") { if (sec === "note") { noteOpen = !noteOpen; renderBody(); } else openDrawer(sec); return; }
    if (act === "addsec") { openAddSec(); return; }
    if (act === "addsec-pick") { state.secShow[sec] = true; closeDrawer(); changed(true); return; }
    if (act === "open") { openDrawer(sec); return; }
    if (act === "drawer-close" || act === "drawer-done") { closeDrawer(); changed(false); return; }
    if (act === "tpl") { applyPreset(v); closeDrawer(); changed(true); return; }
    if (act === "color") { state.color = v; changed(true); return; }
    if (act === "font") { state.font = v; changed(true); return; }
    if (act === "fs") { state.fs = v; changed(true); return; }
    if (act === "letterlang") { state.noteLang = v; changed(true); return; }
    if (act === "helper") { runHelper(b.getAttribute("data-h"), b.getAttribute("data-k")); return; }
    if (act === "ai-verbs") { runAiVerbs(); return; }
    if (act === "ai-weak") { runAiWeak(); return; }
    if (act === "ai-bullets") { runAiBullets(); return; }
    if (act === "ai-ats") { runAiAts(); return; }
    if (act === "ai-goto") { pendingFocusK = b.getAttribute("data-k"); openDrawer(b.getAttribute("data-sec")); return; }
    if (act === "copy") { copyNote(); return; }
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
     Downloading (PDF or file) needs a free SHUNCHi login. The note is then
     kept in the person's profile (users/<uid>/appdata/bdjobs-helper) so it
     can be opened again from any device. Copying the note is free and
     needs no login. */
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
      ? bi("You are logged in. Your note is saved to your profile when you download.", "আপনি লগইন করা আছেন। ডাউনলোড করলে নোট আপনার প্রোফাইলে সেভ থাকবে।")
      : bi("Free login needed to download. Your note is then saved to your profile.", "ডাউনলোড করতে ফ্রি লগইন লাগবে। এরপর নোট আপনার প্রোফাইলে সেভ থাকবে।");
    updateStatus();
    checkSaved();
  }
  var savedChecked = false;
  function checkSaved() {
    var box = $("#cvb-saved"); if (!box) return;
    var a = A(); if (!a || !a.user || !isEmpty() || savedChecked) { box.hidden = true; return; }
    savedChecked = true;
    a.getAppData("bdjobs-helper").then(function (data) {
      if (!data || !data.note || !(data.note.name || data.note.text)) { box.hidden = true; return; }
      box.hidden = false;
      box.innerHTML = '<span>' + bi("Your saved note was found in your profile", "আপনার প্রোফাইলে সেভ করা নোট পাওয়া গেছে") + (data.note.name ? ": <b>" + esc(data.note.name) + "</b>" : "") + '</span><button type="button" class="btn btn-primary btn-sm" data-act="loadprofile">' + L("Open it", "খুলুন") + "</button>";
    }, function () { box.hidden = true; });
  }
  function toProfile() {
    var a = A(); if (!a || !a.user) return Promise.reject(new Error("signed-out"));
    var data = JSON.parse(JSON.stringify(state));
    return a.saveAppData("bdjobs-helper", data);
  }
  function fromProfile() {
    var a = A(); if (!a || !a.user) return;
    a.getAppData("bdjobs-helper").then(function (data) {
      if (!data) { msg(L("No saved note in your profile yet.", "প্রোফাইলে এখনো কোনো নোট সেভ নেই।"), "err"); return; }
      var keep = { tpl: state.tpl, color: state.color, font: state.font, fs: state.fs, noteLang: state.noteLang };
      state = clean(data); for (var k in keep) state[k] = keep[k];
      save(); closeDrawer(); go(1); renderCV();
      var b = $("#cvb-saved"); if (b) b.hidden = true;
    }, function () { msg(L("Could not open it. Check your internet and try again.", "খোলা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।"), "err"); });
  }
  var waiting = false;
  function needLogin() {
    msg(L("Please log in or sign up (free) to download. Your note will be saved to your profile.", "ডাউনলোড করতে লগইন বা সাইন আপ করুন (ফ্রি)। নোট আপনার প্রোফাইলে সেভ থাকবে।"), "err");
    flushSave();
    var a = A(); if (a && a.open) a.open("login");
    waiting = true;
  }
  function withLogin(kind) {
    if (!state.note.name.trim()) { msg(L("Please add your name first (Application note).", "আগে আপনার নাম দিন (আবেদনের নোট)।"), "err"); return; }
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
    var old = document.title; document.title = state.note.name.trim() + " - Bdjobs Helper";
    msg(L("Choose “Save as PDF” in the print window.", "প্রিন্ট উইন্ডোতে “Save as PDF” বেছে নিন।") + (saved ? " " + L("A copy is saved to your profile.", "একটি কপি আপনার প্রোফাইলে সেভ হয়েছে।") : " " + L("(Could not save to your profile this time.)", "(এইবার প্রোফাইলে সেভ করা যায়নি।)")), saved ? "ok" : "err");
    setTimeout(function () { window.print(); setTimeout(function () { document.title = old; }, 800); }, 60);
  }
  function doSaveFile(saved) {
    var blob = new Blob([JSON.stringify(state)], { type: "application/json" }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = ((state.note.name || "bdjobs-helper").trim().replace(/[^\w\-]+/g, "-") || "bdjobs-helper") + "-shunchi-bdjobs-helper.json";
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
    fr.onload = function () { try { state = clean(JSON.parse(fr.result)); closeDrawer(); changed(true); msg(L("File opened.", "ফাইল খোলা হয়েছে।"), "ok"); } catch (e) { msg(L("That is not a SHUNCHi Bdjobs Helper file.", "এটি SHUNCHi Bdjobs Helper ফাইল নয়।"), "err"); } };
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
  /* ?section=note opens the tool on Content with that section's drawer open. */
  /* ?section=<id> opens that section's drawer on Content (phase23
     behaviour kept: ?section=note opens the note drawer). */
  function deepLink() {
    try {
      var q = new URLSearchParams(window.location.search);
      var sec = q.get("section");
      if (!sec) return;
      var sd = secDef(sec);
      if (!sd || sd.id !== sec) return;
      go(0);
      openDrawer(sec);
    } catch (e) {}
  }


  /* ---------------------------------------------------------------- start */
  load();
  injectFonts(); renderPvBar(); renderFloat(); renderTabs(); renderBody(); renderCV(); fitMinis(); watchAuth(); deepLink();
  new MutationObserver(function () { renderBody(true); renderCV(); if (drawerSec) renderDrawer(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  window.__bdjobs = { state: function () { return state; }, go: go, render: renderCV, clean: clean, buildSheet: buildSheet, profileScore: profileScore, interviewScore: interviewScore, copyText: copyText, templates: NOTE_TEMPLATES, profileItems: PROFILE_ITEMS, interviewItems: INTERVIEW_ITEMS };
})();
