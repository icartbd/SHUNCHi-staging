/* SHUNCHi CV Builder. Everything runs in the browser; nothing is uploaded. Loaded only by apps/build-cv.html.
   Flow follows the order of a real CV: details, summary, experience, education, skills, languages, extras, design and download. */
(function () {
  "use strict";
  var KEY = "shunchi-cv-v1";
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
    en: { summary: "Professional Summary", exp: "Work Experience", edu: "Education", skills: "Skills", langs: "Languages", extra: "Projects & Certifications", present: "Present", contact: "Contact",
      lv: { native: "Native", fluent: "Fluent", good: "Good", basic: "Basic" } },
    bn: { summary: "পেশাগত সারসংক্ষেপ", exp: "কাজের অভিজ্ঞতা", edu: "শিক্ষাগত যোগ্যতা", skills: "দক্ষতা", langs: "ভাষা", extra: "প্রজেক্ট ও সনদ", present: "বর্তমান", contact: "যোগাযোগ",
      lv: { native: "মাতৃভাষা", fluent: "সাবলীল", good: "ভালো", basic: "প্রাথমিক" } }
  };
  var SKILL_IDEAS = ["Microsoft Office", "Communication", "Teamwork", "Problem solving", "Time management", "Customer service", "Data entry", "Sales", "Social media", "Graphic design", "Bangla typing", "Accounting"];

  /* ---------------------------------------------------------------- state */
  function blank() {
    return { v: 1, tpl: "classic", color: COLORS[0], font: "sans", fs: "m", cvlang: "en",
      p: { name: "", title: "", email: "", phone: "", city: "", link: "", photo: "" },
      summary: "", exp: [], edu: [], skills: "", langs: [], extra: [] };
  }
  var SAMPLE = {
    v: 1, tpl: "classic", color: COLORS[0], font: "sans", fs: "m", cvlang: "en",
    p: { name: "Rahim Uddin", title: "Sales Executive", email: "rahim@example.com", phone: "01700-000000", city: "Dhaka, Bangladesh", link: "linkedin.com/in/rahim", photo: "" },
    summary: "Results-driven sales executive with 4 years of experience in retail and distribution. Consistently exceeds monthly targets and builds long-term customer relationships.",
    exp: [
      { role: "Sales Executive", company: "ABC Trading Ltd.", place: "Dhaka", from: "Jan 2022", to: "", current: true, desc: "Grew regional sales by 28% in 12 months\nManaged a portfolio of 60+ retail accounts\nTrained 5 new team members" },
      { role: "Sales Assistant", company: "Fresh Mart", place: "Dhaka", from: "Jun 2020", to: "Dec 2021", current: false, desc: "Handled daily customer queries and billing\nCut stock mismatches by 15%" }
    ],
    edu: [{ degree: "BBA in Marketing", school: "National University", place: "Dhaka", from: "2016", to: "2020", note: "CGPA 3.45 / 4.00" }],
    skills: "Microsoft Office, Negotiation, Customer service, Data entry, Bangla typing",
    langs: [{ name: "Bangla", level: "native" }, { name: "English", level: "good" }],
    extra: [{ title: "Digital Marketing Certificate", sub: "Bdjobs Training", from: "2021", desc: "" }]
  };
  var state = blank();
  var step = 0;

  function s(v, n) { return typeof v === "string" ? v.slice(0, n || 400) : (typeof v === "number" ? String(v) : ""); }
  function list(a, fn) { return Array.isArray(a) ? a.slice(0, 20).map(fn) : []; }
  function clean(o) {                       // rebuilds a full, safe state from anything loaded from storage or a file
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
    b.exp = list(o.exp, function (x) { x = x || {}; return { role: s(x.role, 100), company: s(x.company, 100), place: s(x.place, 80), from: s(x.from, 30), to: s(x.to, 30), current: !!x.current, desc: s(x.desc, 1500) }; });
    b.edu = list(o.edu, function (x) { x = x || {}; return { degree: s(x.degree, 120), school: s(x.school, 120), place: s(x.place, 80), from: s(x.from, 30), to: s(x.to, 30), note: s(x.note, 200) }; });
    b.skills = s(o.skills, 800);
    b.langs = list(o.langs, function (x) { x = x || {}; return { name: s(x.name, 40), level: ["native", "fluent", "good", "basic"].indexOf(x.level) >= 0 ? x.level : "good" }; });
    b.extra = list(o.extra, function (x) { x = x || {}; return { title: s(x.title, 120), sub: s(x.sub, 120), from: s(x.from, 30), desc: s(x.desc, 1000) }; });
    return b;
  }
  function load() { try { var r = localStorage.getItem(KEY); if (r) state = clean(JSON.parse(r)); } catch (e) { state = blank(); } }
  var saveTimer = 0;
  function save() { clearTimeout(saveTimer); saveTimer = setTimeout(function () { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }, 250); }
  // Write to storage at once (used before any login window and when the page is left), so nothing typed is ever lost.
  function flushSave() { clearTimeout(saveTimer); try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  window.addEventListener("pagehide", flushSave);
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") flushSave(); });
  function isEmpty() { var p = state.p; return !(p.name || p.title || p.email || p.phone || state.summary || state.exp.length || state.edu.length || state.skills || state.langs.length || state.extra.length); }

  function getp(path) { var o = state; path.split(".").forEach(function (k) { o = o == null ? o : o[k]; }); return o; }
  function setp(path, val) {
    var ks = path.split("."), o = state;
    for (var i = 0; i < ks.length - 1; i++) o = o[ks[i]];
    o[ks[ks.length - 1]] = val;
  }

  /* ---------------------------------------------------------------- steps */
  var STEPS = [
    { id: "personal", en: "Your details", bn: "আপনার তথ্য", tipEn: "Start with how an employer can reach you. Use a professional email address.", tipBn: "শুরুতে দিন নিয়োগকর্তা কীভাবে আপনার সাথে যোগাযোগ করবে। ইমেইল ঠিকানাটি ভদ্র ও পেশাদার রাখুন।" },
    { id: "summary", en: "Summary", bn: "সারসংক্ষেপ", tipEn: "Two or three lines: who you are, what you are good at, what you want next.", tipBn: "দুই-তিন লাইনে লিখুন আপনি কে, কীসে ভালো, আর পরের ধাপে কী চান।" },
    { id: "exp", en: "Experience", bn: "অভিজ্ঞতা", tipEn: "Newest job first. Write one achievement per line, with numbers where you can.", tipBn: "সবচেয়ে নতুন চাকরি আগে দিন। প্রতি লাইনে একটি করে অর্জন লিখুন, সম্ভব হলে সংখ্যাসহ।" },
    { id: "edu", en: "Education", bn: "শিক্ষা", tipEn: "Highest qualification first. Add your result if it helps.", tipBn: "সর্বোচ্চ ডিগ্রি আগে দিন। ফলাফল ভালো হলে সেটিও লিখুন।" },
    { id: "skills", en: "Skills", bn: "দক্ষতা", tipEn: "Add the skills the job asks for. Separate them with commas.", tipBn: "চাকরির বিজ্ঞপ্তিতে যে দক্ষতা চাওয়া হয়েছে সেগুলো দিন। কমা (,) দিয়ে আলাদা করুন।" },
    { id: "langs", en: "Languages", bn: "ভাষা", tipEn: "Languages you can work in, and how well.", tipBn: "যেসব ভাষায় কাজ করতে পারেন, আর কতটা ভালো পারেন।" },
    { id: "extra", en: "Projects & certificates", bn: "প্রজেক্ট ও সনদ", tipEn: "Optional: training, certificates, projects or awards.", tipBn: "ঐচ্ছিক: ট্রেনিং, সনদ, প্রজেক্ট বা পুরস্কার।" },
    { id: "design", en: "Design & download", bn: "ডিজাইন ও ডাউনলোড", tipEn: "Pick a template and colour, then save your CV as a PDF.", tipBn: "টেমপ্লেট ও রং বেছে নিন, তারপর সিভি PDF হিসেবে সেভ করুন।" }
  ];
  function stepDone(id) {
    var p = state.p;
    return { personal: !!(p.name && (p.email || p.phone)), summary: !!state.summary.trim(), exp: state.exp.length > 0, edu: state.edu.length > 0,
      skills: !!state.skills.trim(), langs: state.langs.length > 0, extra: state.extra.length > 0, design: false }[id];
  }

  function fld(path, en, bn, phEn, phBn, o) {
    o = o || {};
    var v = getp(path), tag, attrs = ' data-k="' + path + '"';
    if (o.ta) tag = '<textarea rows="' + (o.rows || 4) + '"' + attrs + ' placeholder="' + esc(L(phEn || "", phBn || "")) + '" maxlength="' + (o.max || 1500) + '">' + esc(v) + "</textarea>";
    else tag = '<input type="' + (o.type || "text") + '"' + attrs + ' value="' + esc(v) + '" placeholder="' + esc(L(phEn || "", phBn || "")) + '" maxlength="' + (o.max || 160) + '" autocomplete="off">';
    return '<label class="cvb-f' + (o.w2 ? " w2" : "") + '"><span>' + bi(en, bn) + "</span>" + tag + (o.hint ? "<small>" + bi(o.hint[0], o.hint[1]) + "</small>" : "") + "</label>";
  }
  function itemHead(key, i, n, titleEn, titleBn) {
    return '<div class="cvb-item-h"><b>' + bi(titleEn, titleBn) + " " + (i + 1) + '</b>' +
      '<button type="button" class="cvb-ic" data-act="up" data-key="' + key + '" data-i="' + i + '" aria-label="' + L("Move up", "উপরে নিন") + '"' + (i === 0 ? " disabled" : "") + '>↑</button>' +
      '<button type="button" class="cvb-ic" data-act="down" data-key="' + key + '" data-i="' + i + '" aria-label="' + L("Move down", "নিচে নিন") + '"' + (i === n - 1 ? " disabled" : "") + '>↓</button>' +
      '<button type="button" class="cvb-ic del" data-act="del" data-key="' + key + '" data-i="' + i + '" aria-label="' + L("Remove", "মুছুন") + '">✕</button></div>';
  }

  var PANES = {
    personal: function () {
      var ph = state.p.photo;
      return '<div class="cvb-photo w2"><div class="cvb-photo-img">' + (ph ? '<img alt="" src="' + esc(ph) + '">' : "👤") + '</div><div>' +
        '<label class="btn btn-ghost" style="min-height:42px;padding:0 16px;cursor:pointer">' + bi("Add photo (optional)", "ছবি দিন (ঐচ্ছিক)") + '<input type="file" id="cvb-photo" accept="image/*" hidden></label> ' +
        (ph ? '<button type="button" class="cvb-ic" style="width:auto;padding:0 12px" data-act="nophoto">' + L("Remove", "সরান") + "</button>" : "") +
        '<small style="display:block;color:var(--muted);margin-top:6px">' + bi("Stays on your device. Many employers prefer no photo, so it is up to you.", "ছবি শুধু আপনার ডিভাইসেই থাকে। অনেক নিয়োগকর্তা ছবি ছাড়াই পছন্দ করেন, তাই সিদ্ধান্ত আপনার।") + "</small></div></div>" +
        fld("p.name", "Full name", "পূর্ণ নাম", "Rahim Uddin", "রহিম উদ্দিন", { w2: true, max: 80 }) +
        fld("p.title", "Job title you want", "যে পদে আবেদন করছেন", "Sales Executive", "সেলস এক্সিকিউটিভ", { w2: true, max: 100 }) +
        fld("p.email", "Email", "ইমেইল", "name@example.com", "name@example.com", { type: "email" }) +
        fld("p.phone", "Phone", "ফোন", "01XXX-XXXXXX", "০১XXX-XXXXXX", { type: "tel", max: 40 }) +
        fld("p.city", "City / country", "শহর / দেশ", "Dhaka, Bangladesh", "ঢাকা, বাংলাদেশ") +
        fld("p.link", "Website or LinkedIn (optional)", "ওয়েবসাইট বা LinkedIn (ঐচ্ছিক)", "linkedin.com/in/yourname", "linkedin.com/in/yourname");
    },
    summary: function () {
      return fld("summary", "Professional summary", "পেশাগত সারসংক্ষেপ", "Motivated accountant with 3 years of experience in …", "৩ বছরের অভিজ্ঞতাসম্পন্ন একজন পরিশ্রমী হিসাবরক্ষক …",
        { w2: true, ta: true, rows: 7, max: 1200, hint: ["Keep it under 60 words so it is read.", "৬০ শব্দের মধ্যে রাখুন, তাহলে পড়া হবে।"] }) +
        '<div class="cvb-count w2" id="cvb-sc"></div>';
    },
    exp: function () { return itemsPane("exp", "Experience", "অভিজ্ঞতা", "Add a job", "চাকরি যোগ করুন", function (i) {
      var k = "exp." + i + ".";
      return fld(k + "role", "Job title", "পদবি", "Sales Executive", "সেলস এক্সিকিউটিভ", { w2: true, max: 100 }) +
        fld(k + "company", "Company", "প্রতিষ্ঠান", "ABC Trading Ltd.", "এবিসি ট্রেডিং লিমিটেড", {}) + fld(k + "place", "Place", "স্থান", "Dhaka", "ঢাকা", {}) +
        fld(k + "from", "From", "শুরু", "Jan 2022", "জানু ২০২২", { max: 30 }) +
        (state.exp[i].current ? '<div class="cvb-f"><span>' + bi("To", "শেষ") + '</span><div class="cvb-chk">' + bi("Present", "বর্তমান") + "</div></div>" : fld(k + "to", "To", "শেষ", "Dec 2023", "ডিসেম্বর ২০২৩", { max: 30 })) +
        '<label class="cvb-chk w2"><input type="checkbox" data-k="' + k + 'current"' + (state.exp[i].current ? " checked" : "") + "> " + bi("I work here now", "এখনো এখানে কাজ করছি") + "</label>" +
        fld(k + "desc", "What you did", "কী কাজ করেছেন", "One achievement per line", "প্রতি লাইনে একটি করে অর্জন লিখুন", { w2: true, ta: true, rows: 5, max: 1500, hint: ["Each line becomes a bullet point.", "প্রতিটি লাইন একটি বুলেট পয়েন্ট হবে।"] });
    }); },
    edu: function () { return itemsPane("edu", "Education", "শিক্ষা", "Add education", "শিক্ষা যোগ করুন", function (i) {
      var k = "edu." + i + ".";
      return fld(k + "degree", "Degree / course", "ডিগ্রি / কোর্স", "BBA in Marketing", "বিবিএ (মার্কেটিং)", { w2: true, max: 120 }) +
        fld(k + "school", "School / university", "প্রতিষ্ঠান", "National University", "জাতীয় বিশ্ববিদ্যালয়", {}) + fld(k + "place", "Place", "স্থান", "Dhaka", "ঢাকা", {}) +
        fld(k + "from", "From", "শুরু", "2016", "২০১৬", { max: 30 }) + fld(k + "to", "To", "শেষ", "2020", "২০২০", { max: 30 }) +
        fld(k + "note", "Result or note (optional)", "ফলাফল বা মন্তব্য (ঐচ্ছিক)", "CGPA 3.45 / 4.00", "সিজিপিএ ৩.৪৫ / ৪.০০", { w2: true, max: 200 });
    }); },
    skills: function () {
      var have = state.skills.toLowerCase();
      var chips = SKILL_IDEAS.filter(function (x) { return have.indexOf(x.toLowerCase()) < 0; }).map(function (x) { return '<button type="button" class="cvb-chip" data-act="skill" data-v="' + esc(x) + '">+ ' + esc(x) + "</button>"; }).join("");
      return fld("skills", "Your skills", "আপনার দক্ষতা", "Microsoft Office, Negotiation, Customer service", "মাইক্রোসফট অফিস, দর কষাকষি, কাস্টমার সার্ভিস",
        { w2: true, ta: true, rows: 5, max: 800, hint: ["Separate with commas.", "কমা (,) দিয়ে আলাদা করুন।"] }) +
        '<div class="w2"><small style="color:var(--muted)">' + bi("Tap to add:", "ট্যাপ করে যোগ করুন:") + '</small><div class="cvb-chips">' + chips + "</div></div>";
    },
    langs: function () { return itemsPane("langs", "Language", "ভাষা", "Add a language", "ভাষা যোগ করুন", function (i) {
      var k = "langs." + i + ".", lv = state.langs[i].level;
      var opts = ["native", "fluent", "good", "basic"].map(function (x) { return '<option value="' + x + '"' + (lv === x ? " selected" : "") + ">" + esc(L({ native: "Native", fluent: "Fluent", good: "Good", basic: "Basic" }[x], CVTXT.bn.lv[x])) + "</option>"; }).join("");
      return fld(k + "name", "Language", "ভাষা", "English", "ইংরেজি", { max: 40 }) +
        '<label class="cvb-f"><span>' + bi("Level", "দক্ষতার স্তর") + '</span><select data-k="' + k + 'level">' + opts + "</select></label>";
    }); },
    extra: function () { return itemsPane("extra", "Item", "আইটেম", "Add a project or certificate", "প্রজেক্ট বা সনদ যোগ করুন", function (i) {
      var k = "extra." + i + ".";
      return fld(k + "title", "Title", "শিরোনাম", "Digital Marketing Certificate", "ডিজিটাল মার্কেটিং সনদ", { w2: true, max: 120 }) +
        fld(k + "sub", "Issuer / place", "প্রদানকারী / স্থান", "Bdjobs Training", "বিডিজবস ট্রেনিং", {}) + fld(k + "from", "Year", "সাল", "2021", "২০২১", { max: 30 }) +
        fld(k + "desc", "Details (optional)", "বিস্তারিত (ঐচ্ছিক)", "", "", { w2: true, ta: true, rows: 3, max: 1000 });
    }); },
    design: function () {
      var tp = TEMPLATES.map(function (t) {
        return '<button type="button" data-act="tpl" data-v="' + t.id + '" aria-pressed="' + (state.tpl === t.id) + '">' + thumb(t.id) + bi(t.en, t.bn) + "</button>";
      }).join("");
      var sw = COLORS.map(function (c) { return '<button type="button" data-act="color" data-v="' + c + '" style="background:' + c + '" aria-pressed="' + (state.color === c) + '" aria-label="' + c + '"></button>'; }).join("");
      var fs = Object.keys(FONTS).map(function (k) { return '<button type="button" data-act="font" data-v="' + k + '" aria-pressed="' + (state.font === k) + '">' + bi(FONTS[k].en, FONTS[k].bn) + "</button>"; }).join("");
      var sz = [["s", "S"], ["m", "M"], ["l", "L"]].map(function (x) { return '<button type="button" data-act="fs" data-v="' + x[0] + '" aria-pressed="' + (state.fs === x[0]) + '">' + x[1] + "</button>"; }).join("");
      var lg = [["en", "English"], ["bn", "বাংলা"]].map(function (x) { return '<button type="button" data-act="cvlang" data-v="' + x[0] + '" aria-pressed="' + (state.cvlang === x[0]) + '">' + x[1] + "</button>"; }).join("");
      return '<div class="w2"><span class="cvb-lab" style="margin-top:0">' + bi("Template", "টেমপ্লেট") + '</span><div class="cvb-tpl">' + tp + "</div></div>" +
        '<div class="w2"><span class="cvb-lab">' + bi("Colour", "রং") + '</span><div class="cvb-sw">' + sw + "</div></div>" +
        '<div><span class="cvb-lab">' + bi("Font", "ফন্ট") + '</span><div class="cvb-seg" style="flex-wrap:wrap">' + fs + "</div></div>" +
        '<div><span class="cvb-lab">' + bi("Text size", "লেখার আকার") + '</span><div class="cvb-seg">' + sz + "</div></div>" +
        '<div class="w2"><span class="cvb-lab">' + bi("Section headings in", "সেকশনের শিরোনাম") + '</span><div class="cvb-seg">' + lg + "</div></div>" +
        '<div class="w2"><div class="cvb-actions"><button type="button" class="btn btn-primary" data-act="pdf">' + bi("Download PDF", "PDF ডাউনলোড") + "</button>" +
        '<button type="button" class="btn btn-ghost" data-act="savefile">' + bi("Save to a file", "ফাইলে সেভ রাখুন") + "</button></div>" +
        '<p class="cvb-lognote" id="cvb-lognote"></p>' +
        '<p class="cvb-msg" id="cvb-msg" role="status" aria-live="polite"></p>' +
        '<div class="cvb-howto">' + bi("In the print window choose “Save as PDF” as the printer and turn OFF “Headers and footers”. Your CV is plain text inside, so job portals can read it.", "প্রিন্ট উইন্ডোতে প্রিন্টার হিসেবে “Save as PDF” বেছে নিন এবং “Headers and footers” বন্ধ করুন। সিভির লেখা সাধারণ টেক্সট হিসেবে থাকে, তাই জব পোর্টাল সহজে পড়তে পারে।") + "</div></div>";
    }
  };
  function itemsPane(key, tEn, tBn, addEn, addBn, fields) {
    var arr = state[key], out = "";
    arr.forEach(function (_, i) { out += '<div class="cvb-item w2">' + itemHead(key, i, arr.length, tEn, tBn) + '<div class="cvb-grid">' + fields(i) + "</div></div>"; });
    return out + '<button type="button" class="cvb-add w2" data-act="add" data-key="' + key + '">+ ' + L(addEn, addBn) + "</button>";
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

  /* ---------------------------------------------------------------- form rendering */
  var stepsEl = $("#cvb-steps"), bodyEl = $("#cvb-body"), navEl = $("#cvb-nav"), barEl = $("#cvb-bar");

  function renderSteps() {
    stepsEl.innerHTML = STEPS.map(function (st, i) {
      return '<button type="button" class="cvb-step' + (stepDone(st.id) ? " done" : "") + '" data-go="' + i + '"' + (i === step ? ' aria-current="step"' : "") + "><i>" + (stepDone(st.id) ? "✓" : i + 1) + "</i>" + bi(st.en, st.bn) + "</button>";
    }).join("");
    var done = STEPS.filter(function (x) { return stepDone(x.id); }).length;
    barEl.firstElementChild.style.width = Math.round(100 * done / (STEPS.length - 1)) + "%";
    var cur = stepsEl.querySelector("[aria-current]"); if (cur && stepsEl.scrollWidth > stepsEl.clientWidth) { try { stepsEl.scrollLeft += cur.getBoundingClientRect().left - stepsEl.getBoundingClientRect().left - 40; } catch (e) {} }
  }
  function renderBody(keepFocus) {
    var st = STEPS[step];
    var fk = keepFocus && document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute("data-k");
    bodyEl.innerHTML = "<h2>" + bi(st.en, st.bn) + '</h2><p class="cvb-tip">' + bi(st.tipEn, st.tipBn) + '</p><div class="cvb-grid">' + PANES[st.id]() + "</div>" +
      (step === STEPS.length - 1 ? '<div class="cvb-tools"><button type="button" data-act="loadfile">' + L("Open a saved file", "সেভ করা ফাইল খুলুন") + '</button><button type="button" data-act="sample">' + L("Fill with an example", "উদাহরণ দিয়ে ভরুন") + '</button><button type="button" data-act="clear">' + L("Start over", "নতুন করে শুরু") + '</button><input type="file" id="cvb-file" accept="application/json,.json" hidden></div><p class="cvb-priv">' + bi("Your CV is built on this device. When you download it, a copy is saved to your SHUNCHi profile so you can open it again later. Delete it any time from My account.", "সিভি আপনার ডিভাইসেই তৈরি হয়। ডাউনলোড করলে একটি কপি আপনার SHUNCHi প্রোফাইলে সেভ থাকে, যাতে পরে আবার খুলতে পারেন। চাইলে যেকোনো সময় আমার অ্যাকাউন্ট থেকে মুছে দিতে পারবেন।") + "</p>" : "");
    navEl.innerHTML = (step > 0 ? '<button type="button" class="btn btn-ghost" data-act="prev">← ' + L("Back", "পেছনে") + "</button>" : "<span></span>") +
      '<button type="button" class="btn btn-ghost cvb-pvbtn" data-act="view" data-v="preview">' + L("Preview", "প্রিভিউ") + "</button>" +
      (step < STEPS.length - 1 ? '<button type="button" class="btn btn-primary" data-act="next">' + L("Next", "পরের ধাপ") + " →</button>" : "<span></span>");
    if (fk) { var el = bodyEl.querySelector('[data-k="' + fk + '"]'); if (el) { el.focus(); try { var n = el.value.length; el.setSelectionRange(n, n); } catch (e) {} } }
    counter(); afterBody();
  }
  function counter() { var c = $("#cvb-sc"); if (c) { var w = state.summary.trim() ? state.summary.trim().split(/\s+/).length : 0; c.textContent = w + " " + L("words", "শব্দ"); } }
  var cvbEl = $("#cvb");
  function setView(v) {
    cvbEl.setAttribute("data-view", v);
    [].forEach.call(document.querySelectorAll("#cvb-tabs [data-view]"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-view") === v ? "true" : "false"); });
    if (v === "preview") { fit(); var t = $("#cvb-tabs"); if (t && window.innerWidth <= 1020) window.scrollTo({ top: Math.max(0, cvbEl.getBoundingClientRect().top + window.pageYOffset - 70), behavior: "auto" }); }
  }
  function go(i) { step = Math.max(0, Math.min(STEPS.length - 1, i)); renderSteps(); renderBody(); var top = $("#cvb-top"); if (top && window.innerWidth <= 1020) { setView("edit"); var y = cvbEl.getBoundingClientRect().top + window.pageYOffset - 64; window.scrollTo({ top: Math.max(0, y), behavior: "auto" }); } }

  /* ---------------------------------------------------------------- CV rendering */
  function range(from, to, cur, T) { var t = cur ? T.present : to; return from && t ? esc(from) + " – " + esc(t) : esc(from || t || ""); }
  function bullets(text) {
    var ls = String(text || "").split(/\n+/).map(function (x) { return x.replace(/^\s*[-•*]\s*/, "").trim(); }).filter(Boolean);
    return ls.length ? "<ul>" + ls.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "";
  }
  function skillsList(d) { return String(d.skills || "").split(/[,\n،]+/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 40); }
  function tint(hex, a) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; function m(x) { return Math.round(255 - (255 - x) * a); } return "rgb(" + m(r) + "," + m(g) + "," + m(b) + ")"; }

  function buildCV(d, sample) {
    var T = CVTXT[d.cvlang], p = d.p, side = d.tpl === "modern" || d.tpl === "creative" || d.tpl === "right";
    var sk = skillsList(d), hasContact = p.email || p.phone || p.city || p.link;
    var contact = [p.email, p.phone, p.city, p.link].filter(Boolean).map(function (x) { return "<span>" + esc(x) + "</span>"; }).join("");
    var photo = p.photo ? '<img class="ph" alt="" src="' + esc(p.photo) + '">' : "";
    var nameBlock = '<h1>' + esc(p.name || L("Your Name", "আপনার নাম")) + "</h1>" + (p.title ? '<div class="ttl">' + esc(p.title) + "</div>" : "");
    var secSummary = d.summary.trim() ? "<section><h2>" + T.summary + "</h2><p>" + esc(d.summary).replace(/\n/g, "<br>") + "</p></section>" : "";
    var secExp = d.exp.length ? "<section><h2>" + T.exp + "</h2>" + d.exp.map(function (x) {
      return '<div class="it"><div class="it-h"><b>' + esc(x.role) + "</b><span>" + range(x.from, x.to, x.current, T) + "</span></div>" +
        ((x.company || x.place) ? '<div class="it-s">' + esc([x.company, x.place].filter(Boolean).join(", ")) + "</div>" : "") + bullets(x.desc) + "</div>"; }).join("") + "</section>" : "";
    var secEdu = d.edu.length ? "<section><h2>" + T.edu + "</h2>" + d.edu.map(function (x) {
      return '<div class="it"><div class="it-h"><b>' + esc(x.degree) + "</b><span>" + range(x.from, x.to, false, T) + "</span></div>" +
        ((x.school || x.place) ? '<div class="it-s">' + esc([x.school, x.place].filter(Boolean).join(", ")) + "</div>" : "") + (x.note ? "<p>" + esc(x.note) + "</p>" : "") + "</div>"; }).join("") + "</section>" : "";
    var secExtra = d.extra.length ? "<section><h2>" + T.extra + "</h2>" + d.extra.map(function (x) {
      return '<div class="it"><div class="it-h"><b>' + esc(x.title) + "</b><span>" + esc(x.from) + "</span></div>" + (x.sub ? '<div class="it-s">' + esc(x.sub) + "</div>" : "") + (x.desc ? bullets(x.desc) : "") + "</div>"; }).join("") + "</section>" : "";
    var langs = d.langs.filter(function (x) { return x.name; });
    var secLangs = langs.length ? "<section><h2>" + T.langs + "</h2>" + langs.map(function (x) { return '<div class="lg">' + esc(x.name) + ' <span class="lv">· ' + esc(T.lv[x.level]) + "</span></div>"; }).join("") + "</section>" : "";
    var secSkills = sk.length ? "<section><h2>" + T.skills + '</h2><div class="sk">' + sk.map(function (x) { return "<span>" + esc(x) + "</span>"; }).join("") + "</div></section>" : "";
    var cls = "cv t-" + d.tpl + (d.cvlang === "bn" ? " bnmode" : "") + (sample ? " sample" : "");
    var inner;
    if (side) {
      inner = '<div class="side"><div class="sd">' + photo + (hasContact ? "<h2>" + T.contact + '</h2><div class="ct">' + contact + "</div>" : "") + secSkills + secLangs +
        "</div><div class=\"mn\"><div class=\"hd\">" + nameBlock + "</div>" + secSummary + secExp + secEdu + secExtra + "</div></div>";
    } else if (d.tpl === "banner") {
      inner = '<div class="bn2">' + photo + "<div>" + nameBlock + '<div class="ct">' + contact + '</div></div></div><div class="cv-in"><div class="cols"><div class="c1">' + secSummary + secExp + secEdu + secExtra +
        '</div><div class="c2">' + secSkills + secLangs + "</div></div></div>";
    } else if (d.tpl === "exec") {
      inner = '<div class="bn-top">' + photo + "<div>" + nameBlock + '<div class="ct">' + contact + '</div></div></div><div class="cv-in">' + secSummary + secExp + secEdu + secSkills + secLangs + secExtra + "</div>";
    } else if (d.tpl === "compact") {
      inner = '<div class="cv-in"><div class="hd"><div>' + nameBlock + '</div><div class="ct">' + contact + "</div></div>" + secSummary + secExp + secEdu +
        '<div class="two"><div>' + secSkills + "</div><div>" + secLangs + "</div></div>" + secExtra + "</div>";
    } else if (d.tpl === "minimal") {
      inner = '<div class="cv-in"><div class="hd">' + photo + "<div>" + nameBlock + '<div class="ct">' + contact + "</div></div></div>" + secSummary + secExp + secEdu + secSkills + secLangs + secExtra + "</div>";
    } else {
      inner = '<div class="cv-in"><div class="hd">' + photo + nameBlock + '<div class="ct">' + contact + "</div></div>" + secSummary + secExp + secEdu + secSkills + secLangs + secExtra + "</div>";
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

  /* ---------------------------------------------------------------- events */
  function msg(t, kind) { var m = $("#cvb-msg"); if (m) { m.textContent = t || ""; m.className = "cvb-msg" + (kind ? " " + kind : ""); } }
  function onInput(e) {
    var t = e.target, k = t.getAttribute && t.getAttribute("data-k");
    if (!k) return;
    var val = t.type === "checkbox" ? t.checked : t.value;
    setp(k, val);
    if (t.type === "checkbox" || t.tagName === "SELECT") { renderBody(true); }
    save(); renderCV(); counter();
    if (k.indexOf("p.") === 0 || k === "summary" || t.type === "checkbox") renderSteps();
  }
  root.addEventListener("input", onInput);
  root.addEventListener("change", function (e) {
    var t = e.target;
    if (t.id === "cvb-photo" && t.files && t.files[0]) readPhoto(t.files[0]);
    else if (t.id === "cvb-file" && t.files && t.files[0]) readFile(t.files[0]);
    else if (t.tagName === "SELECT") onInput(e);
  });

  var EMPTY = { exp: { role: "", company: "", place: "", from: "", to: "", current: false, desc: "" }, edu: { degree: "", school: "", place: "", from: "", to: "", note: "" },
    langs: { name: "", level: "good" }, extra: { title: "", sub: "", from: "", desc: "" } };
  root.addEventListener("click", function (e) {
    var g = e.target.closest("[data-go]");
    if (g) { go(+g.getAttribute("data-go")); return; }
    var b = e.target.closest("[data-act]"); if (!b) return;
    var act = b.getAttribute("data-act"), key = b.getAttribute("data-key"), i = +b.getAttribute("data-i"), v = b.getAttribute("data-v");
    if (act === "view") { setView(v); return; }
    if (act === "next") go(step + 1);
    else if (act === "prev") go(step - 1);
    else if (act === "add") { state[key].push(JSON.parse(JSON.stringify(EMPTY[key]))); changed(true); }
    else if (act === "del") { state[key].splice(i, 1); changed(true); }
    else if (act === "up" && i > 0) { state[key].splice(i - 1, 0, state[key].splice(i, 1)[0]); changed(true); }
    else if (act === "down" && i < state[key].length - 1) { state[key].splice(i + 1, 0, state[key].splice(i, 1)[0]); changed(true); }
    else if (act === "skill") { state.skills = (state.skills.trim() ? state.skills.replace(/[,\s]+$/, "") + ", " : "") + v; changed(true); }
    else if (act === "nophoto") { state.p.photo = ""; changed(true); }
    else if (act === "tpl") { state.tpl = v; changed(true); }
    else if (act === "color") { state.color = v; changed(true); }
    else if (act === "font") { state.font = v; changed(true); }
    else if (act === "fs") { state.fs = v; changed(true); }
    else if (act === "cvlang") { state.cvlang = v; changed(true); }
    else if (act === "pdf") printCV();
    else if (act === "savefile") saveFile();
    else if (act === "loadprofile") fromProfile();
    else if (act === "loadfile") { var f = $("#cvb-file"); if (f) f.click(); }
    else if (act === "sample") { var keep = { tpl: state.tpl, color: state.color, font: state.font, fs: state.fs, cvlang: state.cvlang }; state = clean(SAMPLE); for (var k2 in keep) state[k2] = keep[k2]; changed(true); }
    else if (act === "clear") { if (confirm(L("Delete everything you typed and start over?", "যা লিখেছেন সব মুছে নতুন করে শুরু করবেন?"))) { state = blank(); changed(true); } }
  });
  function changed(rebuild) { save(); if (rebuild) renderBody(); renderSteps(); renderCV(); }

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
        state.p.photo = c.toDataURL("image/jpeg", 0.85); changed(true);
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  }
  /* ---------------------------------------------------------------- login gate + profile copy
     Downloading (PDF or file) needs a free SHUNCHi login. The CV is then kept in the person's profile
     (users/<uid>/appdata/cv) so it can be opened again from any device. */
  var A = function () { return window.SHAuth || null; };
  var lockEl = document.documentElement;
  function setLock() { var a = A(); lockEl.setAttribute("data-cv-lock", a && a.user ? "0" : "1"); }
  function authReady() { var a = A(); return a && a.ready ? a.ready().then(function () { return a; }, function () { return null; }) : Promise.resolve(null); }
  function loggedIn() { var a = A(); return !!(a && a.user); }
  function afterBody() {
    var ln = $("#cvb-lognote");
    if (ln) ln.innerHTML = loggedIn()
      ? bi("You are logged in. Your CV is saved to your profile when you download.", "আপনি লগইন করা আছেন। ডাউনলোড করলে সিভি আপনার প্রোফাইলে সেভ থাকবে।")
      : bi("Free login needed to download. Your CV is then saved to your profile.", "ডাউনলোড করতে ফ্রি লগইন লাগবে। এরপর সিভি আপনার প্রোফাইলে সেভ থাকবে।");
    if (step === 0 && !$("#cvb-saved")) {
      var g = bodyEl.querySelector(".cvb-grid"); if (g) { var d = document.createElement("div"); d.id = "cvb-saved"; d.className = "cvb-saved"; d.hidden = true; g.parentNode.insertBefore(d, g); }
    }
    checkSaved();
  }
  var savedChecked = "";
  function checkSaved() {
    var box = $("#cvb-saved"); if (!box) return;
    var a = A(); if (!a || !a.user || !isEmpty()) { box.hidden = true; return; }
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
      state = clean(data); save(); go(0); renderCV();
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
    if (!state.p.name.trim()) { msg(L("Please add your name first (Step 1).", "আগে আপনার নাম দিন (ধাপ ১)।"), "err"); return; }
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
    var tries = 0, t = setInterval(function () { var a = A(); if (a && a.onChange) { clearInterval(t); a.onChange(function (u) { setLock(); afterBody();
      if (u && waiting) { waiting = false; msg(L("You are logged in. Tap Download PDF again.", "লগইন হয়েছে। আবার “PDF ডাউনলোড” চাপুন।"), "ok"); }
    }); a.ready && a.ready().then(function () { setLock(); afterBody(); }, function () {}); } else if (++tries > 80) clearInterval(t); }, 150);
  }
  function readFile(file) {
    if (file.size > 1500000) { msg(L("That file is too large.", "ফাইলটি অনেক বড়।"), "err"); return; }
    var fr = new FileReader();
    fr.onload = function () { try { state = clean(JSON.parse(fr.result)); changed(true); msg(L("File opened.", "ফাইল খোলা হয়েছে।"), "ok"); } catch (e) { msg(L("That is not a SHUNCHi CV file.", "এটি SHUNCHi সিভি ফাইল নয়।"), "err"); } };
    fr.readAsText(file);
  }

  /* ---------------------------------------------------------------- start */
  load();
  renderSteps(); renderBody(); renderCV(); watchAuth();
  new MutationObserver(function () { renderBody(true); renderCV(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  window.__cvb = { state: function () { return state; }, go: go };   // used by the automated test
})();
