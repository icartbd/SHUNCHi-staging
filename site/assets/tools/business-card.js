/* SHUNCHi Business Card Maker. Concept-port editor (user-confirmed design): Content / Customize / Writing help.
   Divider rows, inline Person form, right-panel / bottom-sheet drawers,
   floating Download + Preview buttons. Same architecture as the
   Achievement Card Maker.
   Everything runs in the browser; nothing is uploaded except the profile copy
   saved on download (see the login gate below). The card is one SVG, built by
   buildCardSVG() and used both for the live preview and for the PNG/SVG
   downloads, so what you see is exactly what you download. Loaded only by
   apps/business-card.html. Data model v1: 3 sections
   (person, contact, design). Standard print size 3.5 x 2 inch (1050 x 600
   at 300 dpi); square 1080 x 1080 for social sharing. Front only. */
(function () {
  "use strict";
  var KEY = "shunchi-card-v1";
  var root = document.getElementById("cvb");
  if (!root) return;

  /* ---------------------------------------------------------------- helpers */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function isBn() { return document.documentElement.lang === "bn"; }
  function bi(en, bn) { return '<span class="en">' + esc(en) + '</span><span class="bn">' + esc(bn) + "</span>"; }
  function L(en, bn) { return isBn() ? bn : en; }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  var COLORS = ["#1F62E8", "#0B3C8C", "#0E7490", "#0F766E", "#15803D", "#4D7C0F", "#A16207", "#C2410C", "#B91C1C", "#BE123C", "#A21CAF", "#7E22CE", "#4338CA", "#1E293B", "#374151", "#78350F", "#0369A1", "#047857", "#9A3412", "#9F1239", "#6D28D9", "#115E59", "#334155", "#B45309"];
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
  var WEAK_WORDS = ["good", "hardworking", "responsible for", "helped", "various", "etc", "very", "really", "worked on", "did", "nice", "great", "a lot", "many", "things", "stuff", "just", "best", "quality"];

  /* 16 themes. bg is a solid colour or a [c1, c2] gradient pair. accent is the
     theme accent; state.color (the 24-colour picker) overrides it when set.
     layout is the theme default; state.layout ("auto"/"center"/"left")
     overrides it. pattern is one of dots / rings / diagonal. */
  var THEMES = [
    { id: "navy", en: "Classic Navy", bn: "ক্লাসিক নেভি", bg: "#0B1B3F", accent: "#E3A72F", ink: "#FFFFFF", sub: "#C7D2E8", layout: "center", pattern: "rings" },
    { id: "gold", en: "Harvest Gold", bn: "হার্ভেস্ট গোল্ড", bg: "#E3A72F", accent: "#0B1B3F", ink: "#0B1B3F", sub: "#4A3A10", layout: "center", pattern: "dots" },
    { id: "teal", en: "Deep Teal", bn: "ডিপ টিল", bg: "#0E5A4E", accent: "#E3A72F", ink: "#FFFFFF", sub: "#BFE3D8", layout: "left", pattern: "diagonal" },
    { id: "midnight", en: "Midnight", bn: "মিডনাইট", bg: "#0A1222", accent: "#5B9BFF", ink: "#FFFFFF", sub: "#A9BCE0", layout: "center", pattern: "rings" },
    { id: "emerald", en: "Emerald", bn: "এমেরাল্ড", bg: "#065F46", accent: "#6EE7B7", ink: "#FFFFFF", sub: "#BDEED6", layout: "left", pattern: "dots" },
    { id: "forest", en: "Forest", bn: "ফরেস্ট", bg: "#14532D", accent: "#86EFAC", ink: "#FFFFFF", sub: "#C4E8CF", layout: "center", pattern: "dots" },
    { id: "plum", en: "Royal Plum", bn: "রয়্যাল প্লাম", bg: "#4C1D95", accent: "#C4B5FD", ink: "#FFFFFF", sub: "#DCD2F7", layout: "left", pattern: "diagonal" },
    { id: "ocean", en: "Ocean", bn: "ওশান", bg: ["#0369A1", "#0E7490"], accent: "#FDE68A", ink: "#FFFFFF", sub: "#CDEAF5", layout: "left", pattern: "rings" },
    { id: "sunset", en: "Sunset", bn: "সানসেট", bg: ["#F97316", "#EC4899"], accent: "#FFF7ED", ink: "#FFFFFF", sub: "#FFE4D6", layout: "center", pattern: "diagonal" },
    { id: "rose", en: "Rose", bn: "রোজ", bg: "#FFE4E6", accent: "#BE123C", ink: "#881337", sub: "#9F1239", layout: "center", pattern: "rings" },
    { id: "slate", en: "Slate", bn: "স্লেট", bg: "#334155", accent: "#F59E0B", ink: "#FFFFFF", sub: "#CBD5E1", layout: "left", pattern: "diagonal" },
    { id: "crimson", en: "Crimson", bn: "ক্রিমসন", bg: "#7F1D1D", accent: "#FCA5A5", ink: "#FFFFFF", sub: "#FECACA", layout: "center", pattern: "dots" },
    { id: "indigo", en: "Indigo", bn: "ইন্ডিগো", bg: "#312E81", accent: "#7DD3FC", ink: "#FFFFFF", sub: "#C7D2FE", layout: "center", pattern: "dots" },
    { id: "mint", en: "Mint", bn: "মিন্ট", bg: "#D1FAE5", accent: "#065F46", ink: "#064E3B", sub: "#166534", layout: "left", pattern: "diagonal" },
    { id: "peach", en: "Peach", bn: "পিচ", bg: "#FFEDD5", accent: "#9A3412", ink: "#431407", sub: "#7C2D12", layout: "center", pattern: "rings" },
    { id: "charcoal", en: "Charcoal", bn: "চারকোল", bg: "#1F2937", accent: "#F59E0B", ink: "#FFFFFF", sub: "#D1D5DB", layout: "left", pattern: "dots" }
  ];
  function themeOf(id) { for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i]; return THEMES[0]; }
  function accentOf(d) { return d.color || themeOf(d.theme).accent; }
  function layoutOf(d) { return d.layout === "left" ? "left" : d.layout === "center" ? "center" : themeOf(d.theme).layout; }
  var SIZES = [
    { id: "standard", en: "Standard print card", bn: "স্ট্যান্ডার্ড প্রিন্ট কার্ড", w: 1050, h: 600 },
    { id: "square", en: "Square (social)", bn: "বর্গাকার (সোশ্যাল)", w: 1080, h: 1080 }
  ];
  function sizeOf(id) { for (var i = 0; i < SIZES.length; i++) if (SIZES[i].id === id) return SIZES[i]; return SIZES[0]; }

  /* Section registry — single source of truth. */
  var SECTIONS = [
    { id: "person", en: "Person", bn: "ব্যক্তি", icon: "person" },
    { id: "contact", en: "Contact", bn: "যোগাযোগ", icon: "phone" },
    { id: "design", en: "Design", bn: "ডিজাইন", icon: "design" }
  ];
  /* Teal line icons for the section tiles (24px viewBox, stroke only). */
  var ICONS = {
    person: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c1.2-3.2 3.8-5 7-5s5.8 1.8 7 5"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l1.5 4.5L8 10a12 12 0 0 0 6 6l1.5-2.5L20 15v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
    design: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4l1.6 4.4L18 10l-4.4 1.6L12 16l-1.6-4.4L6 10l4.4-1.6z"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/></svg>'
  };
  function iconSvg(key) { return ICONS[key] || ICONS.design; }
  function secDef(id) { for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i].id === id) return SECTIONS[i]; return SECTIONS[0]; }
  function contactLines(d) {
    var c = d.contact, out = [];
    if ((c.phone || "").trim()) out.push({ k: "contact.phone", icon: "☎", text: c.phone.trim() });
    if ((c.email || "").trim()) out.push({ k: "contact.email", icon: "✉", text: c.email.trim() });
    if ((c.website || "").trim()) out.push({ k: "contact.website", icon: "◉", text: c.website.trim() });
    if ((c.address || "").trim()) out.push({ k: "contact.address", icon: "⌖", text: c.address.trim() });
    return out;
  }
  function rowTitle(secId) {
    if (secId === "person") return state.person.name || L("Person", "ব্যক্তি");
    if (secId === "contact") {
      var lines = contactLines(state);
      return lines.length ? lines[0].text : L("No contact yet", "এখনো যোগাযোগ নেই");
    }
    if (secId === "design") {
      var lay = layoutOf(state) === "left" ? L("Left layout", "বাম বিন্যাস") : L("Centre layout", "মাঝখানের বিন্যাস");
      return lay + " · " + (state.design.showMono ? L("Monogram on", "মনোগ্রাম চালু") : L("Monogram off", "মনোগ্রাম বন্ধ"));
    }
    return "";
  }

  /* ---------------------------------------------------------------- state */
  function blank() {
    return { v: 1, theme: "navy", color: null, font: "sans", fs: "m", size: "standard", layout: "auto",
      person: { name: "", title: "", company: "", tagline: "" },
      contact: { phone: "", email: "", website: "", address: "" },
      design: { showMono: true, showLogo: true },
      secShow: { person: true, contact: true, design: true } };
  }
  function s(v, n) { return typeof v === "string" ? v.slice(0, n || 400) : (typeof v === "number" ? String(v) : ""); }
  function enumOf(v, list2, def) { return list2.indexOf(v) >= 0 ? v : def; }
  function clean(o) {                       /* rebuilds a full, safe v1 state from anything loaded */
    var b = blank(); o = (o && typeof o === "object") ? o : {};
    var ps = o.person || {}, ct = o.contact || {}, dg = o.design || {};
    b.theme = THEMES.some(function (t) { return t.id === o.theme; }) ? o.theme : "navy";
    b.color = /^#[0-9a-f]{6}$/i.test(o.color || "") ? o.color : null;
    b.font = FONTS[o.font] ? o.font : "sans";
    b.fs = ["s", "m", "l"].indexOf(o.fs) >= 0 ? o.fs : "m";
    b.size = SIZES.some(function (t) { return t.id === o.size; }) ? o.size : "standard";
    b.layout = enumOf(o.layout, ["auto", "center", "left"], "auto");
    b.person = { name: s(ps.name, 80), title: s(ps.title, 100), company: s(ps.company, 120), tagline: s(ps.tagline, 200) };
    b.contact = { phone: s(ct.phone, 40), email: s(ct.email, 120), website: s(ct.website, 160), address: s(ct.address, 200) };
    b.design = { showMono: dg.showMono !== false, showLogo: dg.showLogo !== false };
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

  /* Ten fictional presets. Each is one coherent card: the person, the
     business, the tagline and the contact details all match. Nobody here
     is a real person; phones and emails use example domains. */
  function PRESETS() {
    function p(name, title, company, tagline, phone, email, website, address) {
      return { person: { name: name, title: title, company: company, tagline: tagline },
        contact: { phone: phone, email: email, website: website, address: address },
        design: { showMono: true, showLogo: true } };
    }
    return {
      shop: p("Karim Uddin", "Owner", "Karim General Store", "Daily needs, honest prices.",
        "01711-234567", "karim.store@example.com", "karimstore.example.com", "12 Station Road, Cumilla"),
      sales: p("Rahim Uddin", "Senior Sales Executive", "ABC Trading Ltd.", "Your trusted supply partner.",
        "01712-345678", "rahim@example.com", "abctrading.example.com", "House 12, Road 5, Dhanmondi, Dhaka"),
      doctor: p("Dr. Nusrat Jahan", "General Physician", "City Care Clinic", "Care that listens first.",
        "01713-456789", "dr.nusrat@example.com", "citycare.example.com", "45 Green Road, Dhaka"),
      teacher: p("Farhana Islam", "English Teacher", "Bright Future Coaching", "Simple lessons, strong results.",
        "01714-567890", "farhana@example.com", "brightfuture.example.com", "8 College Road, Chattogram"),
      freelancer: p("Tanvir Rahman", "Graphic Designer", "Tanvir Studio", "Designs that speak clearly.",
        "01715-678901", "tanvir@example.com", "tanvir-studio.example.com", "House 8, Road 11, Banani, Dhaka"),
      restaurant: p("Arif Hossain", "Owner", "Arif's Kitchen", "Fresh food, warm welcome.",
        "01716-789012", "arifskitchen@example.com", "arifskitchen.example.com", "22 Food Street, Sylhet"),
      tailor: p("Selim Mia", "Master Tailor", "Selim Tailors", "Perfect fit, every time.",
        "01717-890123", "selim.tailors@example.com", "selimtailors.example.com", "5 Market Road, Khulna"),
      pharmacy: p("Kamal Ahmed", "Pharmacist", "Green Life Pharmacy", "Genuine medicine, fair price.",
        "01718-901234", "greenlife@example.com", "greenlifepharma.example.com", "30 Hospital Road, Rajshahi"),
      electronics: p("Rashed Khan", "Owner", "Rashed Electronics", "Original products, honest warranty.",
        "01719-012345", "rashed.electronics@example.com", "rashedelectronics.example.com", "18 Stadium Market, Dhaka"),
      consultant: p("Mitu Akter", "Business Consultant", "Mitu Advisory", "Clear advice for growing businesses.",
        "01720-123456", "mitu@example.com", "mituadvisory.example.com", "Gulshan-1, Dhaka")
    };
  }
  var PRESET_LABELS = [
    ["shop", "Shop owner", "দোকানের মালিক"], ["sales", "Sales executive", "সেলস এক্সিকিউটিভ"],
    ["doctor", "Doctor", "ডাক্তার"], ["teacher", "Teacher", "শিক্ষক"],
    ["freelancer", "Freelancer", "ফ্রিল্যান্সার"], ["restaurant", "Restaurant", "রেস্টুরেন্ট"],
    ["tailor", "Tailor", "দর্জি"], ["pharmacy", "Pharmacy", "ফার্মেসি"],
    ["electronics", "Electronics", "ইলেকট্রনিক্স"], ["consultant", "Consultant", "কনসালট্যান্ট"]
  ];
  function applyPreset(kind) {
    var keep = { theme: state.theme, color: state.color, font: state.font, fs: state.fs, size: state.size, layout: state.layout };
    var pr = PRESETS()[kind] || PRESETS().shop;
    state = clean(pr);
    for (var k in keep) state[k] = keep[k];
  }
  function sampleState() {
    var pr = PRESETS().shop;
    var x = clean(pr);
    x.theme = state.theme; x.color = state.color; x.font = state.font; x.fs = state.fs; x.size = state.size; x.layout = state.layout;
    return x;
  }

  var state = blank();
  var step = 0; /* editor tab index: 0 Content, 1 Customize, 2 Writing help */
  var personOpen = false; /* Person section expands inline in the Content tab */
  var drawerSec = null, pendingFocusK = null;

  function isEmpty() {
    var ps = state.person, ct = state.contact;
    return !(ps.name || ps.title || ps.company || ps.tagline || ct.phone || ct.email || ct.website || ct.address);
  }
  function getp(path) { if (!path) return undefined; var o = state; path.split(".").forEach(function (k) { o = o == null ? o : o[k]; }); return o; }
  function setp(path, val) {
    if (!path) return;
    var ks = path.split("."), o = state;
    for (var i = 0; i < ks.length - 1; i++) o = o[ks[i]];
    o[ks[ks.length - 1]] = val;
  }
  function secDone(id) {
    if (id === "person") return !!(state.person.name.trim() && state.person.title.trim());
    if (id === "contact") return contactLines(state).length > 0;
    if (id === "design") return true;
    return false;
  }
  function doneCount() { return SECTIONS.filter(function (sd) { return secDone(sd.id); }).length; }
  function wordCount(t) { t = String(t || "").trim(); return t ? t.split(/\s+/).length : 0; }
  function cardWords() { return wordCount(state.person.name) + wordCount(state.person.title) + wordCount(state.person.company) + wordCount(state.person.tagline) + wordCount(state.contact.phone) + wordCount(state.contact.email) + wordCount(state.contact.website) + wordCount(state.contact.address); }
  function initials(name) {
    var parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "?";
    var a = parts[0].charAt(0), b = parts.length > 1 ? parts[parts.length - 1].charAt(0) : "";
    return (a + b).toUpperCase();
  }

  /* ---------------------------------------------------------------- editor tabs */
  var TABS = [
    { id: "content", en: "Content", bn: "বিষয়বস্তু" },
    { id: "customize", en: "Customize", bn: "সাজান" },
    { id: "help", en: "Writing help", bn: "লেখার সাহায্য" }
  ];
  var stepsEl = $("#cvb-steps"), bodyEl = $("#cvb-body"), barEl = $("#cvb-bar");

  /* Concept pill tabs: 3 equal pills, pale-teal selected pill, no underline,
     no numbered circles, no progress bar. */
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
  function counter() { var c = $("#cvb-sc"); if (c) { var w = cardWords(); c.textContent = w + " " + L("words", "শব্দ"); } }

  function shareSupported() {
    try {
      if (!navigator.share || !navigator.canShare) return false;
      var f = new File([new Blob(["x"], { type: "image/png" })], "t.png", { type: "image/png" });
      return navigator.canShare({ files: [f] });
    } catch (e) { return false; }
  }

  /* Drawer subtitles (short EN+BN hint under the drawer title). */
  var DRAWER_SUB = {
    contact: ["Phone, email, website and address.", "ফোন, ইমেইল, ওয়েবসাইট ও ঠিকানা।"],
    design: ["Layout, monogram and the SHUNCHi mark.", "বিন্যাস, মনোগ্রাম ও SHUNCHi চিহ্ন।"]
  };
  function visRow(secId) {
    var shown = state.secShow[secId] !== false;
    return '<label class="cvb-vis"><input type="checkbox" class="cvb-vis-cb" data-sec="' + secId + '"' + (shown ? " checked" : "") + '><span>' + bi("Show on card", "কার্ডে দেখান") + "</span></label>";
  }

  /* ---------------------------------------------------------------- content tab */
  function secRow(sd) {
    var open = sd.id === "person" && personOpen;
    var done = secDone(sd.id);
    return '<button type="button" class="cvb-sec-row' + (open ? " open" : "") + '" data-act="sec-row" data-sec="' + sd.id + '" aria-expanded="' + (open ? "true" : "false") + '">'
      + '<span class="cvb-sec-grip" aria-hidden="true">⋮⋮</span>'
      + '<span class="cvb-sec-tile">' + iconSvg(sd.icon) + "</span>"
      + '<span class="cvb-sec-name">' + bi(sd.en, sd.bn) + "</span>"
      + '<span class="cvb-sec-count">' + esc(done ? rowTitle(sd.id) : L("Empty", "খালি")) + "</span>"
      + '<span class="cvb-sec-chev" aria-hidden="true">›</span></button>';
  }
  function personForm() {
    return '<div class="cvb-inline-form" data-open="person">' + visRow("person") + '<div class="cvb-grid">' + drawerFields("person") + "</div></div>";
  }
  function contentPane() {
    var out = '<h2 class="cvb-h">' + bi("Sections", "সেকশনসমূহ") + "</h2>";
    out += '<p class="cvb-tip">' + bi("Tap any section to add or edit details.", "যেকোনো সেকশনে ট্যাপ করলেই ডিটেইল যোগ বা এডিট করা যাবে।") + "</p>";
    out += '<div class="cvb-sec-list">';
    SECTIONS.forEach(function (sd) {
      out += secRow(sd);
      if (sd.id === "person" && personOpen) out += personForm();
    });
    out += "</div>";
    out += '<div id="cvb-saved" class="cvb-saved" hidden></div>';
    out += '<div class="cvb-status" role="status"></div>';
    out += '<p class="cvb-lognote" id="cvb-lognote"></p>';
    out += '<span class="cvb-lab">' + bi("Start from a preset", "প্রিসেট থেকে শুরু করুন") + "</span>";
    out += '<div class="cvb-tools" style="margin-top:0;padding-top:0;border-top:0">' + PRESET_LABELS.map(function (p) {
      return '<button type="button" data-act="preset" data-v="' + p[0] + '">' + L(p[1], p[2]) + "</button>";
    }).join("") + "</div>";
    if (shareSupported()) out += '<div class="cvb-tools"><button type="button" data-act="share">' + bi("Share", "শেয়ার") + "</button></div>";
    out += '<div class="cvb-data"><button type="button" data-act="savefile">' + bi("Save to a file", "ফাইলে সেভ রাখুন") + "</button>";
    out += '<button type="button" data-act="loadfile">' + bi("Open a saved file", "সেভ করা ফাইল খুলুন") + "</button>";
    out += '<button type="button" data-act="sample">' + bi("Fill with an example", "উদাহরণ দিয়ে ভরুন") + "</button>";
    out += '<button type="button" class="cvb-quiet" data-act="clear">' + bi("Start over", "নতুন করে শুরু") + "</button></div>";
    out += '<input type="file" id="cvb-file" accept="application/json,.json" hidden>';
    out += '<p class="cvb-msg" id="cvb-msg" role="status" aria-live="polite"></p>';
    out += '<p class="cvb-priv">' + bi("Your card is built on this device. When you download it, a copy is saved to your SHUNCHi profile, so you can open it again any time from My account.", "কার্ড আপনার ডিভাইসেই তৈরি হয়। ডাউনলোড করলে একটি কপি আপনার SHUNCHi প্রোফাইলে সেভ থাকে, যাতে আমার অ্যাকাউন্ট থেকে যেকোনো সময় আবার খুলতে পারেন।") + "</p>";
    return out;
  }

  /* ---------------------------------------------------------------- customize tab */
  function themeThumb(t) {
    var bg = t.bg, fill, gid = "tg-" + t.id;
    if (typeof bg === "string") fill = bg;
    else fill = "url(#" + gid + ")";
    var defs = typeof bg === "string" ? "" : '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + bg[0] + '"/><stop offset="1" stop-color="' + bg[1] + '"/></linearGradient></defs>';
    return '<svg viewBox="0 0 60 40" aria-hidden="true">' + defs + '<rect width="60" height="40" rx="4" fill="' + fill + '"/><circle cx="30" cy="14" r="7" fill="' + t.accent + '"/><rect x="12" y="26" width="36" height="3" rx="1.5" fill="' + t.ink + '"/><rect x="18" y="32" width="24" height="2" rx="1" fill="' + t.sub + '"/></svg>';
  }
  /* Real card miniature: the tool's own card builder at small scale,
     sample content in the user's current theme and colour, forced to the
     standard landscape size so every miniature has the same shape.
     Falls back to the abstract themeThumb() if the render fails. */
  function miniFor(t) {
    try {
      var x = sampleState(); x.theme = t.id; x.size = "standard";
      var h = buildCardSVG(x).replace(/ id="[^"]*"/g, "");
      return '<span class="cvb-mini"><span class="cvb-mini-in">' + h + "</span></span>";
    } catch (e) { return themeThumb(t); }
  }
  function themeName() {
    var th = themeOf(state.theme);
    return bi(th.en, th.bn);
  }
  function customizePane() {
    var tp = THEMES.map(function (t) {
      var on = state.theme === t.id;
      return '<button type="button" class="cvb-tpl-btn' + (on ? " on" : "") + '" data-act="theme" data-v="' + t.id + '" aria-pressed="' + (on ? "true" : "false") + '">' + miniFor(t) + '<span class="cvb-tpl-tick" aria-hidden="true">✓</span><span class="cvb-tpl-name">' + bi(t.en, t.bn) + "</span></button>";
    }).join("");
    var swHtml;
    if (window.SHChrome) {
      swHtml = SHChrome.COLOR_GROUPS.map(function (g) {
        return '<div class="cvb-sw-group"><span>' + bi(g.en, g.bn) + '</span><div class="cvb-sw-grid">' + g.colors.map(function (c) {
          return '<button type="button" data-act="color" data-v="' + c + '" style="background:' + c + '" aria-pressed="' + (state.color === c) + '" aria-label="' + esc(SHChrome.colorName(c, isBn())) + " · " + c + '" title="' + esc(SHChrome.colorName(c, isBn())) + " · " + c + '"></button>';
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
        return '<button type="button" data-act="color" data-v="' + c + '" style="background:' + c + '" aria-pressed="' + (state.color === c) + '" aria-label="' + esc(SHChrome.colorName(c, isBn())) + " · " + c + '"></button>';
      }).join("") + "</span>" : "") + "</div>";
    var fs = Object.keys(FONTS).map(function (k) {
      return '<button type="button" class="cvb-font-btn" data-act="font" data-v="' + k + '" aria-pressed="' + (state.font === k) + '" style="font-family:' + FONTS[k].css + '"><b>' + bi(FONTS[k].en, FONTS[k].bn) + "</b><small>The quick brown fox · বাংলা নমুনা</small></button>";
    }).join("");
    var sz = [["s", "Compact", "কমপ্যাক্ট", "12px"], ["m", "Standard", "স্ট্যান্ডার্ড", "13px"], ["l", "Large", "বড়", "14px"]].map(function (x) {
      return '<button type="button" class="cvb-size-btn" data-act="fs" data-v="' + x[0] + '" aria-pressed="' + (state.fs === x[0]) + '"><b>' + bi(x[1], x[2]) + "</b><span>" + esc(L("Text size", "লেখার আকার")) + "</span><i style=\"font-size:" + x[3] + "\">Aa · " + esc(L("Sample text", "নমুনা লেখা")) + "</i></button>";
    }).join("");
    var sizes = SIZES.map(function (sz2) {
      return '<button type="button" class="cvb-seg-b' + (state.size === sz2.id ? " on" : "") + '" data-act="size" data-v="' + sz2.id + '" aria-pressed="' + (state.size === sz2.id) + '">' + bi(sz2.en + " " + sz2.w + "×" + sz2.h, sz2.bn + " " + sz2.w + "×" + sz2.h) + "</button>";
    }).join("");
    var lays = [["auto", "Theme layout", "থিমের বিন্যাস"], ["center", "Centre", "মাঝখানে"], ["left", "Left", "বামে"]].map(function (x) {
      return '<button type="button" class="cvb-seg-b' + (state.layout === x[0] ? " on" : "") + '" data-act="layout" data-v="' + x[0] + '" aria-pressed="' + (state.layout === x[0]) + '">' + L(x[1], x[2]) + "</button>";
    }).join("");
    return '<h2 class="cvb-h">' + bi("Themes", "থিম") + '</h2><p class="cvb-tip">' + bi("Pick a theme and size, then download your card as a PNG or SVG.", "থিম ও আকার বেছে নিন, তারপর কার্ড PNG বা SVG হিসেবে ডাউনলোড করুন।") + "</p>" +
      '<div class="cvb-cust-h">' + bi("THEMES", "থিম") + '</div><div class="cvb-tpl">' + tp + "</div>" +
      '<div class="cvb-cust-h">' + bi("ACCENT COLOUR", "অ্যাকসেন্ট রঙ") + '</div><div class="cvb-sw">' + swHtml + "</div>" + extra + '<div class="cvb-tools" style="margin-top:10px;padding-top:0;border-top:0"><button type="button" data-act="colorreset">' + L("Theme colour", "থিমের রং") + "</button></div>" +
      '<p class="cvb-sec-note">' + bi("Picking a colour re-tints the accent inside the chosen theme. “Theme colour” goes back to the theme default.", "রং বাছলে থিমের ভেতরে অ্যাকসেন্ট রংটি বদলে যায়। “থিমের রং” চাপলে থিমের আসল রং ফিরে আসে।") + "</p>" +
      '<div class="cvb-cust-h">' + bi("FONT", "ফন্ট") + '</div><div class="cvb-font">' + fs + "</div>" +
      '<div class="cvb-cust-h">' + bi("TEXT SIZE", "লেখার আকার") + '</div><div class="cvb-size">' + sz + "</div>" +
      '<div class="cvb-cust-h">' + bi("LAYOUT", "বিন্যাস") + '</div><div class="cvb-seg" style="flex-wrap:wrap">' + lays + "</div>" +
      '<div class="cvb-cust-h">' + bi("CARD SIZE", "কার্ডের আকার") + '</div><div class="cvb-seg" style="flex-wrap:wrap">' + sizes + "</div>" +
      '<div class="cvb-tools"><button type="button" data-act="svg">' + L("Download SVG", "SVG ডাউনলোড") + "</button></div>" +
      '<div class="cvb-status" role="status"></div>' +
      '<p class="cvb-lognote" id="cvb-lognote"></p>' +
      '<p class="cvb-msg" id="cvb-msg" role="status" aria-live="polite"></p>' +
      '<div class="cvb-howto">' + bi("The standard print card is 3.5 × 2 inches — 1050 × 600 pixels at 300 dpi. Keep your name and contact lines inside a safe margin (about 975 × 525 pixels), use large type and high contrast, and keep the PNG under 5 MB.", "স্ট্যান্ডার্ড প্রিন্ট কার্ড ৩.৫ × ২ ইঞ্চি — ৩০০ dpi-তে ১০৫০ × ৬০০ পিক্সেল। নাম ও যোগাযোগের লাইন নিরাপদ মার্জিনের ভেতরে (প্রায় ৯৭৫ × ৫২৫ পিক্সেল) রাখুন, বড় অক্ষর ও বেশি কনট্রাস্ট ব্যবহার করুন, আর PNG ৫ MB-এর নিচে রাখুন।") + "</div>" +
      '<div class="cvb-tools"><button type="button" data-act="loadfile">' + L("Open a saved file", "সেভ করা ফাইল খুলুন") + '</button><button type="button" data-act="sample">' + L("Fill with an example", "উদাহরণ দিয়ে ভরুন") + '</button><input type="file" id="cvb-file" accept="application/json,.json" hidden></div>' +
      '<button type="button" class="cvb-quiet" data-act="clear">' + L("Start over", "নতুন করে শুরু") + "</button>" +
      '<p class="cvb-priv">' + bi("Your card is built on this device. When you download it, a copy is saved to your SHUNCHi profile, so you can open it again any time from My account.", "কার্ড আপনার ডিভাইসেই তৈরি হয়। ডাউনলোড করলে একটি কপি আপনার SHUNCHi প্রোফাইলে সেভ থাকে, যাতে আমার অ্যাকাউন্ট থেকে যেকোনো সময় আবার খুলতে পারেন।") + "</p>";
  }

  /* ---------------------------------------------------------------- Writing-help tab (simple on-device checks) */
  var helpFormatHits = null, helpWeakHits = null, helpLengthHits = null;
  function helpPane() {
    var fmt = "";
    if (helpFormatHits) {
      fmt = helpFormatHits.length ? helpFormatHits.map(function (h) {
        return '<button type="button" class="cvb-ai-hit" data-act="help-goto" data-sec="' + h.sec + '" data-k="' + esc(h.k) + '">“' + esc(h.word) + '” — ' + esc(h.where) + "</button>";
      }).join("") : '<p class="cvb-ai-ok">' + bi("Phone, email and website all look fine.", "ফোন, ইমেইল ও ওয়েবসাইট সব ঠিক আছে।") + "</p>";
    }
    var weak = "";
    if (helpWeakHits) {
      weak = helpWeakHits.length ? helpWeakHits.map(function (h) {
        return '<button type="button" class="cvb-ai-hit" data-act="help-goto" data-sec="' + h.sec + '" data-k="' + esc(h.k) + '">“' + esc(h.word) + '” — ' + esc(h.where) + "</button>";
      }).join("") : '<p class="cvb-ai-ok">' + bi("No weak words found. Good.", "কোনো দুর্বল শব্দ পাওয়া যায়নি। ভালো।") + "</p>";
    }
    var ln = "";
    if (helpLengthHits) {
      ln = helpLengthHits.length ? helpLengthHits.map(function (h) {
        return '<div class="cvb-ai-hit">“' + esc(h.text) + '” — ' + h.words + " " + L("characters", "অক্ষর") + " · " + esc(h.where) + "</div>";
      }).join("") : '<p class="cvb-ai-ok">' + bi("Name and title are short enough for a card.", "নাম ও পদবি কার্ডের জন্য যথেষ্ট ছোট।") + "</p>";
    }
    var nameLen = (state.person.name || "").length, titleLen = (state.person.title || "").length;
    var lenNote = L("Name: " + nameLen + " / 30 characters. Title: " + titleLen + " / 40 characters. Long names and titles spill off a small card.",
      "নাম: " + nameLen + " / ৩০ অক্ষর। পদবি: " + titleLen + " / ৪০ অক্ষর। লম্বা নাম ও পদবি ছোট কার্ডে আঁটে না।");
    return '<h2 class="cvb-h">' + bi("Writing help", "লেখার সাহায্য") + '</h2><p class="cvb-tip">' + bi("Simple checks that run on your device. Nothing is sent anywhere.", "সহজ যাচাই আপনার ডিভাইসেই চলে। কিছুই কোথাও পাঠানো হয় না।") + "</p>" +
      '<div class="cvb-ai"><h3>' + bi("What belongs on a visiting card", "ভিজিটিং কার্ডে কী থাকা উচিত") + "</h3>" +
      '<p>' + bi("A card is read in one or two seconds. Put only what earns its space: your name, your job title, your company, and how to reach you — phone, email, website. Add your address only if people visit you in person, and a one-line tagline only if it explains what you do.", "কার্ড এক-দুই সেকেন্ডে পড়া হয়। শুধু যা দরকার তাই রাখুন: আপনার নাম, পদবি, প্রতিষ্ঠান, আর যোগাযোগের উপায় — ফোন, ইমেইল, ওয়েবসাইট। ঠিকানা তখনই দিন যখন মানুষ সরাসরি আপনার কাছে আসে, আর এক লাইনের ট্যাগলাইন তখনই দিন যখন তা আপনার কাজ বোঝায়।") + "</p>" +
      '<p>' + bi("Order on the card: name first and biggest, then title and company, then contact lines together at the bottom. One phone number and one email are enough.", "কার্ডে ক্রম: নাম সবার আগে ও সবচেয়ে বড়, তারপর পদবি ও প্রতিষ্ঠান, তারপর যোগাযোগের লাইনগুলো একসাথে নিচে। একটি ফোন নম্বর আর একটি ইমেইলই যথেষ্ট।") + "</p></div>" +
      '<div class="cvb-ai"><h3>' + bi("Contact format check", "যোগাযোগের ফরম্যাট যাচাই") + "</h3>" +
      '<p>' + bi("Checks your phone and email format. A Bangladeshi mobile is 11 digits starting with 01. An email needs an @ and a dot after it. A website should have no spaces and a dot in it.", "ফোন ও ইমেইলের ফরম্যাট যাচাই করে। বাংলাদেশি মোবাইল ১১ সংখ্যার, ০১ দিয়ে শুরু। ইমেইলে @ আর তার পরে ডট থাকতে হয়। ওয়েবসাইটে স্পেস থাকা যাবে না, আর ডট থাকতে হয়।") + '</p>' +
      '<button type="button" class="btn btn-ghost" data-act="help-format">' + bi("Check now", "এখনই যাচাই করুন") + "</button>" + fmt + "</div>" +
      '<div class="cvb-ai"><h3>' + bi("Length check", "দৈর্ঘ্য যাচাই") + "</h3>" +
      '<p>' + esc(lenNote) + '</p><p>' + bi("Warns when the name is over 30 characters, the title over 40, or the tagline over 60. Short copy reads best on a card.", "নাম ৩০ অক্ষরের বেশি, পদবি ৪০-এর বেশি, বা ট্যাগলাইন ৬০-এর বেশি হলে সতর্ক করে। কার্ডে ছোট লেখাই ভালো দেখায়।") + '</p>' +
      '<button type="button" class="btn btn-ghost" data-act="help-length">' + bi("Check now", "এখনই যাচাই করুন") + "</button>" + ln + "</div>" +
      '<div class="cvb-ai"><h3>' + bi("Weak-word check", "দুর্বল শব্দ যাচাই") + "</h3>" +
      '<p>' + bi("Scans your title and tagline for vague words. Tap a hit to open that field.", "পদবি ও ট্যাগলাইনে অস্পষ্ট শব্দ খোঁজে। কোনো ফলাফলে ট্যাপ করলে সেই ঘরটি খুলবে।") + '</p>' +
      '<button type="button" class="btn btn-ghost" data-act="help-weak">' + bi("Check now", "এখনই যাচাই করুন") + "</button>" + weak + "</div>";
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
    if (secId === "person") {
      return '<div class="biz-mono-prev w2"><span class="biz-mono" style="background:' + esc(accentOf(state)) + ";color:" + (lum(accentOf(state)) > 0.55 ? "#1F2937" : "#FFFFFF") + '">' + esc(initials(state.person.name)) + '</span><span>' + bi("Your photo appears as initials on the card — the same monogram in the preview and in the download.", "কার্ডে আপনার ছবির বদলে নামের আদ্যক্ষর দেখাবে — প্রিভিউ আর ডাউনলোডে একই মনোগ্রাম।") + "</span></div>" +
        fld("person.name", "Full name", "পূর্ণ নাম", "Karim Uddin", "করিম উদ্দিন", { w2: true, max: 80, hint: ["Keep it under 30 characters so it fits on one line.", "৩০ অক্ষরের নিচে রাখুন, যাতে এক লাইনে আঁটে।"] }) +
        fld("person.title", "Job title / role", "পদবি / ভূমিকা", "Owner", "মালিক", { w2: true, max: 100, hint: ["Keep it under 40 characters.", "৪০ অক্ষরের নিচে রাখুন।"] }) +
        fld("person.company", "Company / business", "প্রতিষ্ঠান / ব্যবসা", "Karim General Store", "করিম জেনারেল স্টোর", { w2: true, max: 120 }) +
        fld("person.tagline", "Tagline (optional)", "ট্যাগলাইন (ঐচ্ছিক)", "Daily needs, honest prices.", "দৈনন্দিন প্রয়োজন, সৎ দাম।",
          { w2: true, ta: true, rows: 2, max: 200, hint: ["One line that explains what you do. Leave it out if it adds nothing.", "আপনি কী করেন তা এক লাইনে বোঝান। কিছু না যোগ করলে ফাঁকা রাখুন।"] }) +
        helperRow("person.tagline");
    }
    if (secId === "contact") {
      return fld("contact.phone", "Phone", "ফোন", "01711-234567", "০১৭১১-২৩৪৫৬৭", { type: "tel", max: 40, hint: ["11 digits starting with 01 for a Bangladeshi mobile.", "বাংলাদেশি মোবাইলের জন্য ০১ দিয়ে শুরু, ১১ সংখ্যা।"] }) +
        fld("contact.email", "Email", "ইমেইল", "name@example.com", "name@example.com", { type: "email", max: 120 }) +
        optFld("contact.website", "Website (optional)", "ওয়েবসাইট (ঐচ্ছিক)", "example.com", "example.com", { max: 160, hint: ["No need for https:// — the plain address reads best.", "https:// লেখার দরকার নেই — সাধারণ ঠিকানাই ভালো দেখায়।"] }) +
        fld("contact.address", "Address (optional)", "ঠিকানা (ঐচ্ছিক)", "12 Station Road, Cumilla", "১২ স্টেশন রোড, কুমিল্লা", { w2: true, ta: true, rows: 2, max: 200, hint: ["Add it only if people visit you in person.", "মানুষ সরাসরি আপনার কাছে আসলে তবেই দিন।"] });
    }
    if (secId === "design") {
      return selFld("layout", "Layout", "বিন্যাস", [
        ["auto", "Theme layout", "থিমের বিন্যাস"],
        ["center", "Centre", "মাঝখানে"],
        ["left", "Left", "বামে"]]) +
        '<label class="cvb-chk w2"><input type="checkbox" data-k="design.showMono"' + (state.design.showMono ? " checked" : "") + "> " + bi("Show initials monogram on the card", "কার্ডে নামের আদ্যক্ষর (মনোগ্রাম) দেখান") + "</label>" +
        '<p class="cvb-sec-note w2">' + bi("The monogram is the first letters of your name in a coloured circle. Turn it off for a plainer card.", "মনোগ্রাম হলো রঙিন বৃত্তের ভেতরে আপনার নামের আদ্যক্ষর। সাদামাটা কার্ড চাইলে বন্ধ করুন।") + "</p>" +
        '<label class="cvb-chk w2"><input type="checkbox" data-k="design.showLogo"' + (state.design.showLogo ? " checked" : "") + "> " + bi("Show “Made with SHUNCHi” on the card", "কার্ডে “Made with SHUNCHi” দেখান") + "</label>" +
        '<p class="cvb-sec-note w2">' + bi("On by default. Turn it off and the card shows no SHUNCHi mark at all.", "ডিফল্টভাবে চালু থাকে। বন্ধ করলে কার্ডে কোনো SHUNCHi চিহ্ন থাকবে না।") + "</p>";
    }
    return "";
  }
  /* Concept drawer shell: dimmed scrim, title + short subtitle + circular X,
     footer Cancel (outlined) + solid teal action. Desktop: right panel 440px.
     Mobile ≤900px: bottom sheet. No "‹ Content" back link, no Preview button.
     NOTE: bi() output is HTML — it is inserted raw, never through esc() and
     never via textContent (that renders literal <span> markup). */
  function openDrawer(secId) {
    closeDrawer();
    drawerSec = secId;
    var sd = secDef(secId);
    var sub = DRAWER_SUB[secId];
    var dr = document.createElement("div"); dr.className = "cvb-drawer"; dr.setAttribute("role", "dialog"); dr.setAttribute("aria-modal", "true");
    dr.innerHTML = '<div class="cvb-drawer-handle" aria-hidden="true"></div>'
      + '<div class="cvb-drawer-head"><div class="cvb-drawer-t"><h3>' + bi(sd.en, sd.bn) + "</h3>" + (sub ? "<p>" + bi(sub[0], sub[1]) + "</p>" : "") + '</div><button type="button" class="cvb-drawer-x" data-act="drawer-close" aria-label="' + esc(L("Close", "বন্ধ করুন")) + '">✕</button></div>'
      + '<div class="cvb-drawer-body">' + visRow(secId) + '<div class="cvb-grid">' + drawerFields(secId) + "</div></div>"
      + '<div class="cvb-drawer-foot"><button type="button" class="cvb-btn ghost" data-act="drawer-close">' + L("Cancel", "বাতিল") + '</button><button type="button" class="cvb-btn primary" data-act="drawer-done">' + L("Done", "শেষ") + "</button></div>";
    var scrim = document.createElement("div");
    scrim.className = "cvb-scrim";
    scrim.setAttribute("data-act", "drawer-close");
    root.appendChild(scrim);
    root.appendChild(dr);
    counter();
    if (pendingFocusK) { var f = dr.querySelector('[data-k="' + pendingFocusK + '"]'); pendingFocusK = null; if (f) f.focus(); }
  }
  function renderDrawer() { if (drawerSec) { var keep = drawerSec; closeDrawer(); openDrawer(keep); } }
  function closeDrawer() {
    drawerSec = null;
    var d = root.querySelector(".cvb-drawer"); if (d) d.remove();
    var s = root.querySelector(".cvb-scrim"); if (s) s.remove();
  }
  function drawerKeydown(e) {
    if (e.key === "Escape" && drawerSec) { closeDrawer(); return; }
  }
  document.addEventListener("keydown", drawerKeydown);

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

  /* ---------------------------------------------------------------- card SVG renderer
     ONE function builds the card. The live preview injects its string into the
     preview stage; the PNG and SVG downloads serialize the same string. */
  function svgFont(d) { return FONTS[d.font].css.replace(/"/g, "'"); }
  function lum(hex) {
    var n = parseInt(String(hex || "#000000").slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  }
  function widthOf(txt, fs) {
    var w = 0;
    for (var i = 0; i < txt.length; i++) { var ch = txt.charCodeAt(i); if (ch === 32) w += 0.28 * fs; else if (ch < 128) w += 0.52 * fs; else w += 0.78 * fs; }
    return w;
  }
  function wrapLines(txt, maxW, fs) {
    var words = String(txt || "").split(/\s+/).filter(Boolean), lines = [], cur = "";
    words.forEach(function (wd) {
      var t = cur ? cur + " " + wd : wd;
      if (widthOf(t, fs) <= maxW || !cur) cur = t; else { lines.push(cur); cur = wd; }
    });
    if (cur) lines.push(cur);
    return lines;
  }
  function capLines(lines, max) {
    if (lines.length <= max) return lines;
    var out = lines.slice(0, max);
    out[max - 1] = out[max - 1] + "…";
    return out;
  }
  function secOn(d, id) { return !d.secShow || d.secShow[id] !== false; }
  function patternSVG(t, accent, W, H) {
    if (t.pattern === "dots") {
      var out = "";
      for (var gy = 0; gy < 5; gy++) for (var gx = 0; gx < 6; gx++) {
        out += '<circle cx="' + (W - 30 - gx * 30) + '" cy="' + (30 + gy * 30) + '" r="3.5" fill="' + accent + '" opacity="0.16"/>';
        out += '<circle cx="' + (30 + gx * 30) + '" cy="' + (H - 30 - gy * 30) + '" r="3.5" fill="' + accent + '" opacity="0.16"/>';
      }
      return out;
    }
    if (t.pattern === "rings") {
      return '<g fill="none" stroke="' + accent + '" stroke-width="2">' +
        '<circle cx="' + (W - 60) + '" cy="60" r="42" opacity="0.20"/><circle cx="' + (W - 60) + '" cy="60" r="80" opacity="0.13"/><circle cx="' + (W - 60) + '" cy="60" r="118" opacity="0.08"/>' +
        '<circle cx="60" cy="' + (H - 60) + '" r="42" opacity="0.20"/><circle cx="60" cy="' + (H - 60) + '" r="80" opacity="0.13"/></g>';
    }
    if (t.pattern === "diagonal") {
      var d = '<g transform="rotate(45 ' + (W / 2) + " " + (H / 2) + ')" opacity="0.05" fill="' + accent + '">';
      for (var i = -8; i < 16; i++) d += '<rect x="' + (i * 170) + '" y="-1400" width="34" height="2800"/>';
      return d + "</g>";
    }
    return "";
  }
  /* Measure the card at a font scale; shrink until everything fits the height. */
  function layoutCard(d, sc) {
    var sz = sizeOf(d.size), W = sz.w, H = sz.h, t = themeOf(d.theme), accent = accentOf(d);
    var ts = { s: 0.9, m: 1, l: 1.12 }[d.fs] * sc;
    var u = Math.min(W / 1050, H / 600) * ts;
    var pad = Math.round(Math.max(38, W * 0.045));
    var maxW = W - pad * 2;
    var left = layoutOf(d) === "left";
    var fs = {
      name: Math.round(72 * u), title: Math.round(34 * u), company: Math.round(30 * u),
      tagline: Math.round(28 * u), contact: Math.round(30 * u), brand: Math.round(20 * u)
    };
    var blocks = [], total = 0;
    function push(kind, h, data) { data = data || {}; data.kind = kind; data.h = h; blocks.push(data); total += h; }
    if (secOn(d, "design") && d.design.showMono && secOn(d, "person")) push("mono", Math.round(108 * u), {});
    if (secOn(d, "person")) {
      var nm = (d.person.name || "").trim() || L("Your Name", "আপনার নাম");
      var nl = capLines(wrapLines(nm, maxW, fs.name), 2);
      push("name", nl.length * fs.name * 1.12 + Math.round(8 * u), { lines: nl });
      var sub = [d.person.title, d.person.company].filter(function (x) { return (x || "").trim(); });
      if (sub.length) {
        var sl = capLines(wrapLines(sub.join(" · "), maxW, fs.title), 2);
        push("sub", sl.length * fs.title * 1.35 + Math.round(6 * u), { lines: sl });
      }
      if ((d.person.tagline || "").trim()) {
        var tl = capLines(wrapLines("“" + d.person.tagline.trim() + "”", maxW, fs.tagline), 2);
        push("tagline", tl.length * fs.tagline * 1.5 + Math.round(8 * u), { lines: tl });
      }
    }
    if (secOn(d, "person") && secOn(d, "contact")) push("divider", Math.round(34 * u), {});
    if (secOn(d, "contact")) {
      var lines = contactLines(d);
      if (lines.length) push("contact", lines.length * fs.contact * 1.55 + Math.round(6 * u), { lines: lines });
    }
    return { W: W, H: H, t: t, accent: accent, pad: pad, maxW: maxW, left: left, fs: fs, u: u, blocks: blocks, total: total, avail: H - pad * 2 };
  }
  function buildCardSVG(d) {
    var lay = layoutCard(d, 1), sc = 1;
    while (lay.total > lay.avail && sc > 0.55) { sc -= 0.08; lay = layoutCard(d, sc); }
    var W = lay.W, H = lay.H, t = lay.t, accent = lay.accent, pad = lay.pad, fs = lay.fs, u = lay.u;
    var ff = svgFont(d);
    var anchor = lay.left ? "start" : "middle";
    var x = lay.left ? pad : W / 2;
    var monoInk = lum(accent) > 0.55 ? "#1F2937" : "#FFFFFF";
    var out = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '" font-family="' + ff + '" role="img" aria-label="' + esc(d.person.name || "Business card") + '">';
    if (typeof t.bg === "string") out += '<rect width="' + W + '" height="' + H + '" fill="' + t.bg + '"/>';
    else out += '<defs><linearGradient id="bizBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + t.bg[0] + '"/><stop offset="1" stop-color="' + t.bg[1] + '"/></linearGradient></defs><rect width="' + W + '" height="' + H + '" fill="url(#bizBg)"/>';
    out += patternSVG(t, accent, W, H);
    if (lay.left) out += '<rect x="0" y="0" width="12" height="' + H + '" fill="' + accent + '"/>';
    function T(x2, y2, str, size, fill, anch, weight, style) {
      return '<text x="' + Math.round(x2) + '" y="' + Math.round(y2) + '" font-size="' + Math.round(size) + '" fill="' + fill + '" text-anchor="' + (anch || anchor) + '"' + (weight ? ' font-weight="' + weight + '"' : "") + (style ? ' font-style="' + style + '"' : "") + ">" + esc(str) + "</text>";
    }
    var y = (H - lay.total) / 2;
    lay.blocks.forEach(function (b) {
      if (b.kind === "mono") {
        var cx = lay.left ? pad + Math.round(50 * u) : Math.round(W / 2), cy = y + Math.round(50 * u), r = Math.round(50 * u);
        out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + accent + '"/>' +
          '<text x="' + cx + '" y="' + Math.round(cy + 15 * u) + '" font-size="' + Math.round(42 * u) + '" fill="' + monoInk + '" text-anchor="middle" font-weight="700">' + esc(initials(d.person.name)) + "</text>";
      }
      else if (b.kind === "name") {
        b.lines.forEach(function (ln, i) { out += T(x, y + fs.name * (0.95 + i * 1.12), ln, fs.name, t.ink, null, "800"); });
      }
      else if (b.kind === "sub") {
        b.lines.forEach(function (ln, i) { out += T(x, y + fs.title * (1 + i * 1.35), ln, fs.title, t.sub); });
      }
      else if (b.kind === "tagline") {
        b.lines.forEach(function (ln, i) { out += T(x, y + fs.tagline * (1 + i * 1.5), ln, fs.tagline, t.sub, null, null, "italic"); });
      }
      else if (b.kind === "divider") {
        var dw = Math.round(72 * u), dx = lay.left ? pad : Math.round((W - dw) / 2);
        out += '<rect x="' + dx + '" y="' + Math.round(y + 10 * u) + '" width="' + dw + '" height="' + Math.round(4 * u) + '" rx="2" fill="' + accent + '"/>';
      }
      else if (b.kind === "contact") {
        b.lines.forEach(function (ln, i) {
          var ly = y + fs.contact * (1 + i * 1.55);
          if (lay.left) {
            out += '<text x="' + Math.round(x) + '" y="' + Math.round(ly) + '" font-size="' + Math.round(fs.contact) + '" fill="' + accent + '" text-anchor="start">' + esc(ln.icon) + "</text>";
            out += T(x + Math.round(40 * u), ly, ln.text, fs.contact, t.ink, "start");
          } else {
            var lw = widthOf(ln.icon + "  " + ln.text, fs.contact);
            var sx = Math.round((W - lw) / 2);
            out += '<text x="' + sx + '" y="' + Math.round(ly) + '" font-size="' + Math.round(fs.contact) + '" fill="' + accent + '" text-anchor="start">' + esc(ln.icon) + "</text>";
            out += T(sx + Math.round(40 * u), ly, ln.text, fs.contact, t.ink, "start");
          }
        });
      }
      y += b.h;
    });
    if (secOn(d, "design") && d.design.showLogo) {
      var brandTxt = "Made with SHUNCHi", bw = widthOf(brandTxt, fs.brand), by = H - Math.round(pad * 0.55);
      if (lay.left) {
        out += '<circle cx="' + Math.round(W - pad - bw - 26) + '" cy="' + Math.round(by - 7) + '" r="8" fill="' + accent + '"/>' +
          T(W - pad, by, brandTxt, fs.brand, t.sub, "end");
      } else {
        var bx = Math.round((W - (bw + 26)) / 2);
        out += '<circle cx="' + Math.round(bx + 8) + '" cy="' + Math.round(by - 7) + '" r="8" fill="' + accent + '"/>' +
          T(bx + 26, by, brandTxt, fs.brand, t.sub, "start");
      }
    }
    return out + "</svg>";
  }

  var sheetWrap = $("#cvb-scale"), pvNote = $("#cvb-pvnote");
  function renderCard() {
    var sample = isEmpty();
    var d = sample ? sampleState() : state;
    sheetWrap.innerHTML = '<div class="biz-card">' + buildCardSVG(d) + "</div>";
    var sz = sizeOf(d.size);
    pvNote.textContent = sample ? L("Example preview. Start typing to make it yours.", "এটি উদাহরণ। লিখতে শুরু করলেই আপনার কার্ড দেখাবে।")
      : L("Live preview", "লাইভ প্রিভিউ") + " · " + L(sz.en, sz.bn) + " " + sz.w + "×" + sz.h;
    var tp = $("#cvb-tplname");
    if (tp) tp.innerHTML = themeName();
  }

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
    t.split(/\n+/).forEach(function (line) { if (wordCount(line) > 60) issues.push(L("A line is longer than 60 words.", "একটি লাইন ৬০ শব্দের বেশি লম্বা।")); });
    return issues;
  }
  function helperMsg(t) { var m = $("#cvb-helper-msg"); if (m) m.textContent = t || ""; }
  function runHelper(h, k) {
    var cur = String(getp(k) || "");
    if (h === "shorter") {
      var r = shortenText(cur);
      if (r.removed > 0) { setp(k, r.text); var ta = document.querySelector('.cvb-drawer [data-k="' + k + '"]'); if (ta) ta.value = r.text; save(); renderCard(); scheduleAutosave(); }
      helperMsg(r.removed > 0 ? L("Removed " + r.removed + " words.", r.removed + "টি শব্দ সরানো হয়েছে।") : L("Nothing to shorten.", "ছোট করার মতো কিছু নেই।"));
    } else if (h === "stronger") {
      var r2 = applyStrongVerbs(cur);
      if (r2.count > 0) { setp(k, r2.text); var ta2 = document.querySelector('.cvb-drawer [data-k="' + k + '"]'); if (ta2) ta2.value = r2.text; save(); renderCard(); scheduleAutosave(); }
      helperMsg(r2.count > 0 ? L("Replaced " + r2.count + " weak opener" + (r2.count > 1 ? "s" : "") + ".", r2.count + "টি দুর্বল শুরু বদলানো হয়েছে।") : L("No weak opener found.", "কোনো দুর্বল শুরু পাওয়া যায়নি।"));
    } else {
      var issues = checkText(cur);
      helperMsg(issues.length ? issues.join(" ") : L("Looks good. No issues found.", "ভালো আছে। কোনো সমস্যা পাওয়া যায়নি।"));
    }
  }
  /* Writing-help tab logic — simple on-device checks, no network. */
  var HELP_FIELDS = [
    { k: "person.title", sec: "person", en: "Title", bn: "পদবি" },
    { k: "person.tagline", sec: "person", en: "Tagline", bn: "ট্যাগলাইন" }
  ];
  function runCheckFormat() {
    var hits = [], ph = String(state.contact.phone || "").trim(), em = String(state.contact.email || "").trim(), wb = String(state.contact.website || "").trim();
    if (ph) {
      var digits = ph.replace(/\D/g, "");
      if (/[A-Za-z]/.test(ph)) hits.push({ word: ph, where: L("Phone has letters in it", "ফোনে অক্ষর আছে"), sec: "contact", k: "contact.phone" });
      else if (digits.length !== 11 || digits.slice(0, 2) !== "01") hits.push({ word: ph, where: L("Phone should be 11 digits starting with 01", "ফোন ০১ দিয়ে শুরু, ১১ সংখ্যা হওয়া উচিত"), sec: "contact", k: "contact.phone" });
    }
    if (em && !/^\S+@\S+\.\S+$/.test(em)) hits.push({ word: em, where: L("Email needs an @ and a dot after it", "ইমেইলে @ আর তার পরে ডট লাগবে"), sec: "contact", k: "contact.email" });
    if (wb) {
      if (/\s/.test(wb)) hits.push({ word: wb, where: L("Website should have no spaces", "ওয়েবসাইটে স্পেস থাকা যাবে না"), sec: "contact", k: "contact.website" });
      else if (wb.indexOf(".") < 0) hits.push({ word: wb, where: L("Website needs a dot in it", "ওয়েবসাইটে ডট থাকতে হয়"), sec: "contact", k: "contact.website" });
    }
    helpFormatHits = hits; renderBody();
  }
  function runCheckWeak() {
    var hits = [];
    HELP_FIELDS.forEach(function (f) {
      var low = String(getp(f.k) || "").toLowerCase();
      WEAK_WORDS.forEach(function (w) { if (low.indexOf(w) >= 0) hits.push({ word: w, where: L(f.en, f.bn), sec: f.sec, k: f.k }); });
    });
    helpWeakHits = hits; renderBody();
  }
  function runCheckLength() {
    var hits = [];
    function addLen(text, limit, where) {
      if (text.length > limit) hits.push({ text: text.slice(0, 90) + (text.length > 90 ? "…" : ""), words: text.length, where: where + " — " + text.length + " / " + limit });
    }
    addLen(String(state.person.name || ""), 30, L("Name", "নাম"));
    addLen(String(state.person.title || ""), 40, L("Title", "পদবি"));
    addLen(String(state.person.company || ""), 40, L("Company", "প্রতিষ্ঠান"));
    addLen(String(state.person.tagline || ""), 60, L("Tagline", "ট্যাগলাইন"));
    addLen(String(state.contact.address || ""), 60, L("Address", "ঠিকানা"));
    helpLengthHits = hits; renderBody();
  }

  /* ---------------------------------------------------------------- events */
  /* Toast (concept style). z-index sits below the scrim/drawer, so it can
     never cover a drawer footer on mobile. msg() also writes #cvb-msg when
     that element is on the current tab, for the login-gate flow. */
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
  function msg(t, kind) { var m = $("#cvb-msg"); if (m) { m.textContent = t || ""; m.className = "cvb-msg" + (kind ? " " + kind : ""); } if (t) showToast(t); }
  function onInput(e) {
    var t = e.target;
    if (t.id === "cvb-color-custom") { state.color = t.value; renderCard(); return; }
    var k = t.getAttribute && t.getAttribute("data-k");
    if (!k) return;
    var val = t.type === "checkbox" ? t.checked : t.value;
    setp(k, val);
    if (t.type === "checkbox" || t.tagName === "SELECT") { renderBody(true); if (drawerSec) renderDrawer(); }
    save(); scheduleAutosave(); renderCard(); counter(); renderTabs();
  }
  root.addEventListener("input", onInput);
  root.addEventListener("change", function (e) {
    var t = e.target;
    if (t.classList && t.classList.contains("cvb-vis-cb")) { var sec = t.getAttribute("data-sec"); if (sec) { state.secShow[sec] = t.checked; changed(false); } return; }
    if (t.id === "cvb-file" && t.files && t.files[0]) readFile(t.files[0]);
    else if (t.id === "cvb-color-custom") { state.color = t.value; if (window.SHChrome) SHChrome.addRecentColor(t.value); changed(true); }
    else if (t.tagName === "SELECT") onInput(e);
  });

  root.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]");
    if (!b || !root.contains(b)) return;
    var act = b.getAttribute("data-act"), v = b.getAttribute("data-v");
    var sec = b.getAttribute("data-sec");
    if (act === "tab") { go(+b.getAttribute("data-step")); return; }
    if (act === "view") { closeDrawer(); setView(v); return; }
    if (act === "sec-row") {
      if (sec === "person") {
        personOpen = !personOpen;
        renderBody(true);
        if (personOpen && window.innerWidth > 900) { var f = root.querySelector('[data-k="person.name"]'); if (f && f.focus) f.focus(); }
      } else openDrawer(sec);
      return;
    }
    if (act === "showfield") { var f = b.getAttribute("data-f"); shownExtra[f] = true; renderDrawer(); var el = root.querySelector('.cvb-drawer [data-k="' + f + '"]'); if (el) el.focus(); return; }
    if (act === "drawer-close" || act === "drawer-done") { closeDrawer(); changed(false); return; }
    if (act === "theme") { state.theme = v; changed(true); return; }
    if (act === "color") { state.color = v; changed(true); return; }
    if (act === "colorreset") { state.color = null; changed(true); return; }
    if (act === "font") { state.font = v; changed(true); return; }
    if (act === "fs") { state.fs = v; changed(true); return; }
    if (act === "size") { state.size = v; changed(true); return; }
    if (act === "layout") { state.layout = v; changed(true); return; }
    if (act === "helper") { runHelper(b.getAttribute("data-h"), b.getAttribute("data-k")); return; }
    if (act === "help-format") { runCheckFormat(); return; }
    if (act === "help-weak") { runCheckWeak(); return; }
    if (act === "help-length") { runCheckLength(); return; }
    if (act === "help-goto") {
      pendingFocusK = b.getAttribute("data-k");
      var gsec = b.getAttribute("data-sec");
      if (gsec === "person") {
        personOpen = true; go(0);
        var fe = root.querySelector('[data-k="' + pendingFocusK + '"]'); pendingFocusK = null; if (fe) fe.focus();
      } else openDrawer(gsec);
      return;
    }
    if (act === "preview") { var pv = root.querySelector(".cvb-pv"); if (pv && pv.scrollIntoView) pv.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    if (act === "png") downloadPng();
    else if (act === "svg") downloadSvg();
    else if (act === "share") shareCard();
    else if (act === "savefile") saveFile();
    else if (act === "loadprofile") fromProfile();
    else if (act === "loadfile") { var f2 = $("#cvb-file"); if (f2) f2.click(); }
    else if (act === "sample") { applyPreset("shop"); closeDrawer(); changed(true); }
    else if (act === "preset") { applyPreset(v); closeDrawer(); changed(true); }
    else if (act === "clear") { if (confirm(L("Delete everything you typed and start over?", "যা লিখেছেন সব মুছে নতুন করে শুরু করবেন?"))) { state = blank(); personOpen = false; closeDrawer(); changed(true); } }
  });
  function changed(rebuild) { save(); scheduleAutosave(); if (rebuild) renderBody(); renderTabs(); renderCard(); }

  /* ---------------------------------------------------------------- downloads: PNG / SVG / share */
  function downloadBlob(blob, filename) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  /* Draw the card SVG onto a canvas at the chosen size and hand back a PNG blob. */
  function svgToPngBlob(svgStr, w, h, done) {
    var url = URL.createObjectURL(new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" }));
    var img = new Image();
    img.onload = function () {
      try {
        var c = document.createElement("canvas"); c.width = w; c.height = h;
        var ctx = c.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        if (c.toBlob) c.toBlob(function (b) { done(b ? null : new Error("blob"), b); }, "image/png");
        else done(new Error("blob"));
      } catch (err) { URL.revokeObjectURL(url); done(err); }
    };
    img.onerror = function () { URL.revokeObjectURL(url); done(new Error("load")); };
    img.src = url;
  }
  function doPng(saved) {
    var sz = sizeOf(state.size);
    msg(L("Making your PNG…", "PNG বানানো হচ্ছে…"), "");
    svgToPngBlob(buildCardSVG(state), sz.w, sz.h, function (err, blob) {
      if (err || !blob) { msg(L("Could not make the PNG. Please try again.", "PNG বানানো যায়নি। আবার চেষ্টা করুন।"), "err"); return; }
      downloadBlob(blob, "business-card.png");
      msg(L("Downloaded.", "ডাউনলোড হয়েছে।") + (saved ? " " + L("A copy is saved to your profile.", "একটি কপি আপনার প্রোফাইলে সেভ হয়েছে।") : " " + L("(Could not save to your profile this time.)", "(এইবার প্রোফাইলে সেভ করা যায়নি।)")), saved ? "ok" : "err");
    });
  }
  function doSvg(saved) {
    var blob = new Blob([buildCardSVG(state)], { type: "image/svg+xml;charset=utf-8" });
    downloadBlob(blob, "business-card.svg");
    msg(L("Downloaded.", "ডাউনলোড হয়েছে।") + (saved ? " " + L("A copy is saved to your profile.", "একটি কপি আপনার প্রোফাইলে সেভ হয়েছে।") : " " + L("(Could not save to your profile this time.)", "(এইবার প্রোফাইলে সেভ করা যায়নি।)")), saved ? "ok" : "err");
  }
  function doShare(saved) {
    var sz = sizeOf(state.size);
    msg(L("Preparing to share…", "শেয়ারের জন্য তৈরি হচ্ছে…"), "");
    svgToPngBlob(buildCardSVG(state), sz.w, sz.h, function (err, blob) {
      if (err || !blob) { msg(L("Could not make the image to share. Please try again.", "শেয়ার করার ছবি বানানো যায়নি। আবার চেষ্টা করুন।"), "err"); return; }
      var file = new File([blob], "business-card.png", { type: "image/png" });
      navigator.share({ files: [file], title: state.person.name || "Business card" }).then(function () {
        msg(L("Shared.", "শেয়ার হয়েছে।") + (saved ? " " + L("A copy is saved to your profile.", "একটি কপি আপনার প্রোফাইলে সেভ হয়েছে।") : ""), "ok");
      }, function (e) {
        if (e && e.name === "AbortError") { msg("", ""); return; }
        msg(L("Sharing did not work. Download the PNG instead.", "শেয়ার করা যায়নি। বরং PNG ডাউনলোড করুন।"), "err");
      });
    });
  }
  function doSaveFile(saved) {
    var blob = new Blob([JSON.stringify(state)], { type: "application/json" });
    var name = ((state.person.name || "business-card").trim().replace(/[^\w\-]+/g, "-") || "business-card") + "-shunchi-business-card.json";
    downloadBlob(blob, name);
    msg(L("Saved. Open this file here later to continue.", "সেভ হয়েছে। পরে এই ফাইল এখানে খুলে কাজ চালিয়ে যেতে পারবেন।") + (saved ? " " + L("A copy is also in your profile.", "একটি কপি আপনার প্রোফাইলেও আছে।") : ""), "ok");
  }

  /* ---------------------------------------------------------------- login gate + profile copy + autosave
     Downloading (PNG, SVG, share, or file) needs a free SHUNCHi login. The card
     is then kept in the person's profile (users/<uid>/appdata/business-card)
     so it can be opened again from any device. There is no PDF download here:
     a printed card is not a real deliverable for a visiting card. */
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
      ? bi("You are logged in. Your card is saved to your profile when you download.", "আপনি লগইন করা আছেন। ডাউনলোড করলে কার্ড আপনার প্রোফাইলে সেভ থাকবে।")
      : bi("Free login needed to download. Your card is then saved to your profile.", "ডাউনলোড করতে ফ্রি লগইন লাগবে। এরপর কার্ড আপনার প্রোফাইলে সেভ থাকবে।");
    updateStatus();
    checkSaved();
  }
  var savedChecked = false;
  function checkSaved() {
    var box = $("#cvb-saved"); if (!box) return;
    var a = A(); if (!a || !a.user || !isEmpty() || savedChecked) { box.hidden = true; return; }
    savedChecked = true;
    a.getAppData("business-card").then(function (data) {
      if (!data || !data.person || !data.person.name) { box.hidden = true; return; }
      box.hidden = false;
      box.innerHTML = '<span>' + bi("Your saved card was found in your profile", "আপনার প্রোফাইলে সেভ করা কার্ড পাওয়া গেছে") + (data.person.name ? ": <b>" + esc(data.person.name) + "</b>" : "") + '</span><button type="button" class="btn btn-primary btn-sm" data-act="loadprofile">' + L("Open it", "খুলুন") + "</button>";
    }, function () { box.hidden = true; });
  }
  function toProfile() {
    var a = A(); if (!a || !a.user) return Promise.reject(new Error("signed-out"));
    var data = JSON.parse(JSON.stringify(state));
    return a.saveAppData("business-card", data);
  }
  function fromProfile() {
    var a = A(); if (!a || !a.user) return;
    a.getAppData("business-card").then(function (data) {
      if (!data) { msg(L("No saved card in your profile yet.", "প্রোফাইলে এখনো কোনো কার্ড সেভ নেই।"), "err"); return; }
      var keep = { theme: state.theme, color: state.color, font: state.font, fs: state.fs, size: state.size, layout: state.layout };
      state = clean(data); for (var k in keep) state[k] = keep[k];
      save(); closeDrawer(); go(1); renderCard();
      var b = $("#cvb-saved"); if (b) b.hidden = true;
    }, function () { msg(L("Could not open it. Check your internet and try again.", "খোলা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।"), "err"); });
  }
  var waiting = false;
  function needLogin() {
    msg(L("Please log in or sign up (free) to download. Your card will be saved to your profile.", "ডাউনলোড করতে লগইন বা সাইন আপ করুন (ফ্রি)। কার্ড আপনার প্রোফাইলে সেভ থাকবে।"), "err");
    flushSave();
    var a = A(); if (a && a.open) a.open("login");
    waiting = true;
  }
  function withLogin(kind) {
    if (kind !== "file" && !(state.person.name || "").trim()) { msg(L("Please add your name first.", "আগে আপনার নাম দিন।"), "err"); return; }
    flushSave();
    msg(L("Checking your login…", "লগইন দেখা হচ্ছে…"), "");
    authReady().then(function (a) {
      if (!a) { msg(L("Login could not be loaded. Reload the page and try again.", "লগইন লোড হয়নি। পেজ রিলোড করে আবার চেষ্টা করুন।"), "err"); return; }
      setLock();
      if (!a.user) { needLogin(); return; }
      toProfile().then(function () { return true; }, function (e) { return false; }).then(function (saved) {
        if (kind === "png") doPng(saved);
        else if (kind === "svg") doSvg(saved);
        else if (kind === "share") doShare(saved);
        else doSaveFile(saved);
      });
    });
  }
  function downloadPng() { withLogin("png"); }
  function downloadSvg() { withLogin("svg"); }
  function shareCard() { withLogin("share"); }
  function saveFile() { withLogin("file"); }
  function watchAuth() {
    setLock();
    var tries = 0, t = setInterval(function () { var a = A(); if (a && a.onChange) { clearInterval(t); a.onChange(function (u) { setLock(); savedChecked = false; autoState = u ? "idle" : "guest"; afterBody();
      if (u && waiting) { waiting = false; msg(L("You are logged in. Tap Download PNG again.", "লগইন হয়েছে। আবার “PNG ডাউনলোড” চাপুন।"), "ok"); }
      if (u) scheduleAutosave();
    }); a.ready && a.ready().then(function () { setLock(); afterBody(); }, function () {}); } else if (++tries > 80) clearInterval(t); }, 150);
  }
  function readFile(file) {
    if (file.size > 1500000) { msg(L("That file is too large.", "ফাইলটি অনেক বড়।"), "err"); return; }
    var fr = new FileReader();
    fr.onload = function () { try { state = clean(JSON.parse(fr.result)); closeDrawer(); changed(true); msg(L("File opened.", "ফাইল খোলা হয়েছে।"), "ok"); } catch (e) { msg(L("That is not a SHUNCHi business card file.", "এটি SHUNCHi বিজনেস কার্ড ফাইল নয়।"), "err"); } };
    fr.readAsText(file);
  }

  /* ---- persistent header, mobile action bar, deep link ---- */
  /* Floating round Download + Preview buttons (right side, all tabs). */
  function renderFloat() {
    if (root.querySelector(".cvb-float")) return;
    var wrap = document.createElement("div");
    wrap.className = "cvb-float";
    wrap.innerHTML = '<button type="button" class="cvb-float-b primary" data-act="png" aria-label="' + esc(L("Download PNG", "PNG ডাউনলোড")) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M6.5 10 12 15.5 17.5 10"/><path d="M4 20.5h16"/></svg></button>'
      + '<button type="button" class="cvb-float-b" data-act="preview" aria-label="' + esc(L("Preview", "প্রিভিউ")) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg></button>';
    root.appendChild(wrap);
  }
  /* Preview meta row: PREVIEW label + sample/your-card pill + theme pill.
     Removes the template's Download PNG button (the floating button replaces
     it). Keeps the #cvb-pvnote element so the renderCard reference stays live. */
  function renderPvBar() {
    var bar = root.querySelector(".cvb-pv-bar");
    if (!bar) return;
    var btn = bar.querySelector('[data-act="png"]');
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
    var pn = $("#cvb-pvnote"); if (pn) pn.className = "cvb-pv-pill";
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
  /* Miniature fit: the card inside a theme miniature is 1050px wide.
     Scale it to the miniature box's real width so it never clips left or
     right. Falls back to the CSS --ms scale when the box has no layout yet
     (hidden tab / jsdom). */
  function fitMinis() {
    $$(".cvb-mini", root).forEach(function (box) {
      var inner = box.querySelector(".cvb-mini-in");
      if (!inner) return;
      var w = box.clientWidth;
      if (!w) return;
      inner.style.transform = "translateX(-50%) scale(" + (w / 1050).toFixed(4) + ")";
    });
  }
  window.addEventListener("resize", fitMinis);
  /* ?section=person expands the inline Person form; any other section opens
     its drawer. ?tab=customize / ?tab=help jumps to that tab. */
  function deepLink() {
    try {
      var q = new URLSearchParams(window.location.search);
      var tb = q.get("tab");
      if (tb === "customize") { go(1); return; }
      if (tb === "help") { go(2); return; }
      var sec = q.get("section");
      if (!sec) return;
      var sd = secDef(sec);
      if (!sd || sd.id !== sec) return;
      go(0);
      if (sec === "person") { personOpen = true; renderBody(); return; }
      openDrawer(sec);
    } catch (e) {}
  }

  /* ---------------------------------------------------------------- start */
  injectFonts();
  load();
  renderPvBar(); renderFloat(); renderTabs(); renderBody(); renderCard(); watchAuth(); deepLink();
  new MutationObserver(function () { renderTabs(); renderBody(true); renderCard(); if (drawerSec) renderDrawer(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  window.__bizcard = { state: function () { return state; }, go: go, render: renderCard, clean: clean, buildCardSVG: buildCardSVG, fitMinis: fitMinis };
})();
