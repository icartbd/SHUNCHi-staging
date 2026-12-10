/* SHUNCHi Letterhead Maker. FlowCV-style editor, same architecture as the
   Cover Letter Builder and the Achievement Card Maker: Overview / Content /
   Customize / Writing help. Everything runs in the browser; nothing is
   uploaded except the profile copy saved on download (see the login gate
   below). One builder, buildLetterheadSVG(), draws the A4 sheet used both
   for the live preview and for the PNG download, so what you see is exactly
   what you download; the PDF download prints the same sheet with
   window.print(). Loaded only by tools/tool_pages/letterhead.html.
   Data model v1: 5 sections (business, contact, design, letter, branding).
   All sample businesses are fictional — never the user's real data. */
(function () {
  "use strict";
  var KEY = "shunchi-letterhead-v1";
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
  var MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var MONTHS_BN = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];

  /* 12 themes. accent is the theme accent; state.color (the 24-colour picker)
     overrides it when set. dark is the deep tone used by band themes.
     layout picks the header/footer structure. */
  var THEMES = [
    { id: "headerband", en: "Header Band", bn: "হেডার ব্যান্ড", accent: "#1F62E8", dark: "#0B3C8C", layout: "band" },
    { id: "sideband", en: "Side Band", bn: "সাইড ব্যান্ড", accent: "#0F766E", dark: "#115E59", layout: "side" },
    { id: "minimal", en: "Minimal", bn: "মিনিমাল", accent: "#1E293B", dark: "#1E293B", layout: "minimal" },
    { id: "classic", en: "Classic", bn: "ক্লাসিক", accent: "#A16207", dark: "#78350F", layout: "classic" },
    { id: "modern", en: "Modern", bn: "মডার্ন", accent: "#0E7490", dark: "#0E7490", layout: "modern" },
    { id: "elegant", en: "Elegant", bn: "এলিগ্যান্ট", accent: "#9A3412", dark: "#7C2D12", layout: "elegant" },
    { id: "bold", en: "Bold", bn: "বোল্ড", accent: "#B91C1C", dark: "#7F1D1D", layout: "bold" },
    { id: "corporate", en: "Corporate", bn: "কর্পোরেট", accent: "#0B3C8C", dark: "#0B1B3F", layout: "corporate" },
    { id: "footerband", en: "Footer Band", bn: "ফুটার ব্যান্ড", accent: "#15803D", dark: "#14532D", layout: "footerband" },
    { id: "watermark", en: "Watermark", bn: "ওয়াটারমার্ক", accent: "#4338CA", dark: "#312E81", layout: "watermark" },
    { id: "duotone", en: "Duotone", bn: "ডুয়োটোন", accent: "#BE123C", dark: "#1E293B", layout: "duotone" },
    { id: "framed", en: "Framed", bn: "ফ্রেম", accent: "#047857", dark: "#064E3B", layout: "framed" }
  ];
  function themeOf(id) { for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i]; return THEMES[0]; }
  function themeLabel(t) { return L(t.en, t.bn); }
  function accentOf(d) { return d.color || themeOf(d.theme).accent; }
  /* PNG export sizes. A4 at 96 dpi is 794 x 1123; high-res is A4 at 200 dpi. */
  var SIZES = [
    { id: "a4", en: "A4 standard", bn: "A4 স্ট্যান্ডার্ড", w: 794, h: 1123 },
    { id: "a4hd", en: "A4 high-res", bn: "A4 হাই-রেজ", w: 1654, h: 2339 },
    { id: "web", en: "Web preview", bn: "ওয়েব প্রিভিউ", w: 595, h: 842 }
  ];
  function sizeOf(id) { for (var i = 0; i < SIZES.length; i++) if (SIZES[i].id === id) return SIZES[i]; return SIZES[0]; }

  /* Section registry — single source of truth. */
  var SECTIONS = [
    { id: "business", en: "Business", bn: "ব্যবসা", icon: "▣" },
    { id: "contact", en: "Contact", bn: "যোগাযোগ", icon: "✉" },
    { id: "design", en: "Design", bn: "ডিজাইন", icon: "✦" },
    { id: "letter", en: "Sample letter", bn: "নমুনা চিঠি", icon: "≡" },
    { id: "branding", en: "Branding", bn: "ব্র্যান্ডিং", icon: "◉" }
  ];
  function secDef(id) { for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i].id === id) return SECTIONS[i]; return SECTIONS[0]; }
  function contactLines(d) {
    var c = d.contact, out = [];
    if ((c.address || "").trim()) out.push(c.address.trim());
    if ((c.phone || "").trim()) out.push(c.phone.trim());
    if ((c.email || "").trim()) out.push(c.email.trim());
    if ((c.website || "").trim()) out.push(c.website.trim());
    return out;
  }
  function rowTitle(secId) {
    if (secId === "business") return state.business.name || L("Business", "ব্যবসা");
    if (secId === "contact") { var cl = contactLines(state); return cl.length ? cl[0] : L("Contact", "যোগাযোগ"); }
    if (secId === "design") return themeLabel(themeOf(state.theme));
    if (secId === "letter") { var s2 = (state.letter.subject || "").trim(); return s2 ? s2.slice(0, 60) + (s2.length > 60 ? "…" : "") : L("Sample letter", "নমুনা চিঠি"); }
    if (secId === "branding") return state.branding.showLogo ? L("Monogram on letterhead", "লেটারহেডে মনোগ্রাম আছে") : L("Monogram off", "মনোগ্রাম বন্ধ");
    return "";
  }

  /* ---------------------------------------------------------------- state */
  function todayISO() {
    var d = new Date();
    function p(n) { return ("0" + n).slice(-2); }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }
  function blank() {
    return { v: 1, theme: "headerband", color: null, font: "sans", fs: "m", size: "a4",
      business: { name: "", tagline: "", reg: "" },
      contact: { phone: "", email: "", website: "", address: "" },
      design: { showTagline: true, showReg: true, showFooter: true, footerNote: "", watermark: false },
      letter: { date: todayISO(), recipient: "", subject: "", greeting: "formal", body1: "", body2: "", signoff: "sincerely", signName: "" },
      branding: { showLogo: true, showCredit: true },
      secShow: { business: true, contact: true, design: true, letter: true, branding: true } };
  }
  function s(v, n) { return typeof v === "string" ? v.slice(0, n || 400) : (typeof v === "number" ? String(v) : ""); }
  function enumOf(v, list2, def) { return list2.indexOf(v) >= 0 ? v : def; }
  function clean(o) {                       /* rebuilds a full, safe v1 state from anything loaded */
    var b = blank(); o = (o && typeof o === "object") ? o : {};
    var bs = o.business || {}, ct = o.contact || {}, dg = o.design || {}, lt = o.letter || {}, br = o.branding || {};
    b.theme = THEMES.some(function (t) { return t.id === o.theme; }) ? o.theme : "headerband";
    b.color = /^#[0-9a-f]{6}$/i.test(o.color || "") ? o.color : null;
    b.font = FONTS[o.font] ? o.font : "sans";
    b.fs = ["s", "m", "l"].indexOf(o.fs) >= 0 ? o.fs : "m";
    b.size = SIZES.some(function (t) { return t.id === o.size; }) ? o.size : "a4";
    b.business = { name: s(bs.name, 80), tagline: s(bs.tagline, 120), reg: s(bs.reg, 120) };
    b.contact = { phone: s(ct.phone, 40), email: s(ct.email, 120), website: s(ct.website, 120), address: s(ct.address, 300) };
    b.design = { showTagline: dg.showTagline !== false, showReg: dg.showReg !== false, showFooter: dg.showFooter !== false,
      footerNote: s(dg.footerNote, 160), watermark: dg.watermark === true };
    b.letter = { date: /^\d{4}-\d{2}-\d{2}$/.test(lt.date || "") ? lt.date : todayISO(),
      recipient: s(lt.recipient, 120), subject: s(lt.subject, 160),
      greeting: enumOf(lt.greeting, ["formal", "named", "valued"], "formal"),
      body1: s(lt.body1, 2000), body2: s(lt.body2, 2000),
      signoff: enumOf(lt.signoff, ["sincerely", "best", "kind"], "sincerely"),
      signName: s(lt.signName, 80) };
    b.branding = { showLogo: br.showLogo !== false, showCredit: br.showCredit !== false };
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

  /* Ten fictional businesses, one per preset. Each preset is one coherent
     letterhead: business, contact and a short sample letter that matches. */
  function PRESETS() {
    function p(name, tagline, reg, phone, email, website, address, recipient, subject, body1, body2, signName) {
      return { business: { name: name, tagline: tagline, reg: reg },
        contact: { phone: phone, email: email, website: website, address: address },
        letter: { date: todayISO(), recipient: recipient, subject: subject, greeting: "named",
          body1: body1, body2: body2, signoff: "sincerely", signName: signName } };
    }
    return {
      trading: p("Rahim Traders", "Quality goods, honest prices", "Trade Licence No. TRAD-2021-00457",
        "01711-234567", "hello@rahimtraders.example", "www.rahimtraders.example", "House 12, Road 5, Dhanmondi, Dhaka",
        "Karim Ahmed, ABC Trading Ltd.", "Quotation for 500 pcs cotton T-shirts",
        "Thank you for your order of 500 cotton T-shirts. We are pleased to quote Tk 180 per piece, including delivery to your Gulshan warehouse within seven working days.",
        "Payment is due within 15 days of delivery by bank transfer or bKash. Please confirm the order by replying to this letter, and we will start production at once.",
        "Rahim Uddin, Proprietor"),
      pharmacy: p("Green Life Pharmacy", "Your health, our care", "Drug Licence No. DL-2019-1182",
        "01822-345678", "care@greenlifepharmacy.example", "www.greenlifepharmacy.example", "Shop 4, Mirpur Road, Dhaka",
        "Dr. Nusrat Jahan, City Clinic", "Monthly medicine supply for your clinic",
        "We are pleased to supply your clinic with its monthly medicines at the agreed rates. All items are genuine, within their expiry dates, and delivered in sealed packs.",
        "Delivery is free within Dhaka city, and our pharmacist is available by phone from 9 am to 9 pm for any question about dosage or storage.",
        "Tanvir Rahman, Manager"),
      school: p("Bright Future School", "Learn today, lead tomorrow", "Reg. No. SCH-2015-0231",
        "01933-456789", "office@brightfutureschool.example", "www.brightfutureschool.example", "Plot 8, Block C, Bashundhara, Dhaka",
        "Dear Parents", "Admission open for Class 1 to Class 5 — 2027 session",
        "Bright Future School is pleased to announce that admission for Classes 1 to 5 is now open for the 2027 session. Application forms are available from the school office from 9 am to 3 pm, Sunday to Thursday.",
        "The admission test will be held on 15 January 2027 at 10 am. Please bring your child's birth certificate and two passport-size photographs on the day of the test.",
        "Farhana Islam, Head Teacher"),
      restaurant: p("Dhaka Dine Restaurant", "Taste of home, every day", "Trade Licence No. RES-2020-0774",
        "01644-567890", "hello@dhakadine.example", "www.dhakadine.example", "House 21, Road 11, Banani, Dhaka",
        "Karim Ahmed, ABC Trading Ltd.", "Catering for your office lunch — 120 guests",
        "Thank you for choosing Dhaka Dine for your office lunch on 20 January. We will serve a buffet of rice, chicken roast, beef bhuna, vegetables and dessert for 120 guests at Tk 450 per person.",
        "Our team will arrive at 11 am to set up, and lunch will be ready by 12:30 pm. Please let us know by 15 January if any guest needs a vegetarian plate.",
        "Rahim Uddin, Owner"),
      law: p("Rahman & Associates", "Law you can trust", "Bar Council Enrolment No. 4521",
        "01755-678901", "office@rahmanassociates.example", "www.rahmanassociates.example", "Suite 302, Motijheel Commercial Area, Dhaka",
        "Mr. Karim Ahmed", "Advice on your shop lease agreement",
        "Thank you for sending us your shop lease agreement. We have reviewed it and note that the rent increase clause allows a rise of 10% every year, which is higher than the usual rate for this area.",
        "We suggest you ask the landlord to limit the increase to 5% and to add a clause for three months' notice before any change. We can prepare the revised draft for Tk 5,000.",
        "Advocate Tanvir Rahman"),
      consultancy: p("Apex Consultancy", "Clear advice, real results", "RJSC Reg. No. C-198234",
        "01866-789012", "hello@apexconsultancy.example", "www.apexconsultancy.example", "Level 6, Gulshan Avenue, Dhaka",
        "Ms. Nusrat Jahan, Fresh Mart", "Proposal: staff training for your sales team",
        "Thank you for inviting us to propose a training programme for your sales team. Over four Saturdays we will cover customer handling, product knowledge, and honest reporting — the three skills that lift repeat orders fastest.",
        "The fee is Tk 60,000 for up to 20 staff, including materials and certificates. We can start on the first Saturday of next month if you confirm this week.",
        "Rahim Uddin, Lead Consultant"),
      garments: p("Star Garments Ltd.", "Stitched with care", "BGMEA Member No. 2841",
        "01977-890123", "orders@stargarments.example", "www.stargarments.example", "Plot 14, Gazipur Industrial Area",
        "Mr. Karim Ahmed, ABC Trading Ltd.", "Delivery schedule for order no. SG-2026-118",
        "We confirm that your order of 2,000 polo shirts will be ready on 25 January 2027. The fabric has been cut, and stitching is on schedule with our usual quality checks at every stage.",
        "Delivery will be made by our own covered van to your Dhanmondi warehouse. Please arrange payment of the balance of Tk 1,20,000 on delivery.",
        "Tanvir Rahman, Merchandising Manager"),
      clinic: p("Care Clinic", "Care that comes first", "Health Directorate Reg. No. HC-2018-0934",
        "01788-901234", "info@careclinic.example", "www.careclinic.example", "House 9, Road 7, Dhanmondi, Dhaka",
        "Dear Patient", "Your test reports are ready",
        "Your blood test reports are ready and can be collected from the clinic reception between 9 am and 8 pm, any day except Friday. Please bring this letter with you.",
        "Your doctor has reviewed the results and would like to see you again on 18 January at 11 am. If that time does not suit you, please call us to choose another slot.",
        "Dr. Farhana Islam, MBBS"),
      ngo: p("Alo Foundation", "Light for every home", "NGO Affairs Bureau Reg. No. 3012",
        "01699-012345", "hello@alofoundation.example", "www.alofoundation.example", "House 3, Road 2, Mohammadpur, Dhaka",
        "Mr. Karim Ahmed, ABC Trading Ltd.", "Thank you for your donation of Tk 50,000",
        "Thank you for your generous donation of Tk 50,000 to the Alo Foundation. Your gift will pay for school books and uniforms for 100 children in our Mirpur learning centre for a full year.",
        "We will send you a receipt and a short report with photographs within two weeks. Your support keeps our classrooms open, and the children send their thanks.",
        "Nusrat Jahan, Executive Director"),
      realestate: p("City Homes Ltd.", "Find your place", "RAJUK Reg. No. REHAB-1147",
        "01810-123456", "sales@cityhomes.example", "www.cityhomes.example", "Level 4, House 44, Road 10, Uttara, Dhaka",
        "Mr. and Mrs. Karim Ahmed", "Your new flat at Uttara — handover on 1 February",
        "We are pleased to confirm that your flat at Uttara, Sector 7, will be ready for handover on 1 February 2027. The final coat of paint and the fitting of the kitchen are now complete.",
        "Please visit our office before 25 January to sign the handover papers and collect your keys. The remaining payment of Tk 4,50,000 is due on the day of handover.",
        "Rahim Uddin, Sales Manager")
    };
  }
  var PRESET_LABELS = [
    ["trading", "Trading company", "ট্রেডিং কোম্পানি"], ["pharmacy", "Pharmacy", "ফার্মেসি"],
    ["school", "School", "স্কুল"], ["restaurant", "Restaurant", "রেস্টুরেন্ট"],
    ["law", "Law chamber", "আইন চেম্বার"], ["consultancy", "Consultancy", "কনসালট্যান্সি"],
    ["garments", "Garments", "গার্মেন্টস"], ["clinic", "Clinic", "ক্লিনিক"],
    ["ngo", "NGO", "এনজিও"], ["realestate", "Real estate", "রিয়েল এস্টেট"]
  ];
  function applyPreset(kind) {
    var keep = { theme: state.theme, color: state.color, font: state.font, fs: state.fs, size: state.size };
    var pr = PRESETS()[kind] || PRESETS().trading;
    state = clean(pr);
    for (var k in keep) state[k] = keep[k];
  }
  function sampleState() {
    var pr = PRESETS().trading;
    var x = clean(pr);
    x.theme = state.theme; x.color = state.color; x.font = state.font; x.fs = state.fs; x.size = state.size;
    return x;
  }

  var state = blank();
  var step = 0; /* editor tab index: 0 Overview, 1 Content, 2 Customize, 3 Writing help */
  var collapsed = {}; /* section id -> true when collapsed in the Content tab */
  var focusSec = null; /* section id to open expanded when entering the Content tab */
  var drawerSec = null, pendingFocusK = null;

  function isEmpty() {
    var bs = state.business, ct = state.contact, lt = state.letter;
    return !(bs.name || bs.tagline || bs.reg || ct.phone || ct.email || ct.website || ct.address ||
      lt.recipient || lt.subject || lt.body1 || lt.body2 || lt.signName);
  }
  function getp(path) { if (!path) return undefined; var o = state; path.split(".").forEach(function (k) { o = o == null ? o : o[k]; }); return o; }
  function setp(path, val) {
    if (!path) return;
    var ks = path.split("."), o = state;
    for (var i = 0; i < ks.length - 1; i++) o = o[ks[i]];
    o[ks[ks.length - 1]] = val;
  }
  function secDone(id) {
    if (id === "business") return !!state.business.name.trim();
    if (id === "contact") return contactLines(state).length > 0;
    if (id === "design") return true;
    if (id === "letter") return !!((state.letter.subject || "").trim() || (state.letter.body1 || "").trim());
    if (id === "branding") return true;
    return false;
  }
  function doneCount() { return SECTIONS.filter(function (sd) { return secDone(sd.id); }).length; }
  function wordCount(t) { t = String(t || "").trim(); return t ? t.split(/\s+/).length : 0; }
  function bnDigits(s) { return String(s).replace(/[0-9]/g, function (d) { return "০১২৩৪৫৬৭৮৯"[+d]; }); }
  function fmtDate(iso, lang) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    if (!m) return "";
    var months = lang === "bn" ? MONTHS_BN : MONTHS_EN;
    var day = parseInt(m[3], 10), mon = months[parseInt(m[2], 10) - 1] || "";
    if (lang === "bn") return bnDigits(day) + " " + mon + " " + bnDigits(m[1]);
    return day + " " + mon + " " + m[1];
  }
  function initials(name) {
    var parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "?";
    var a = parts[0].charAt(0), b = parts.length > 1 ? parts[parts.length - 1].charAt(0) : "";
    return (a + b).toUpperCase();
  }
  function lum(hex) {
    var n = parseInt(String(hex || "#000000").slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  }
  function greetingText(d) {
    if (d.letter.greeting === "named" && (d.letter.recipient || "").trim()) return "Dear " + d.letter.recipient.trim().split(",")[0] + ",";
    if (d.letter.greeting === "valued") return "Dear Valued Customer,";
    return "Dear Sir or Madam,";
  }
  function signoffText(d) {
    if (d.letter.signoff === "best") return "Best regards,";
    if (d.letter.signoff === "kind") return "Kind regards,";
    return "Sincerely,";
  }

  /* ---------------------------------------------------------------- editor tabs */
  var TABS = [
    { id: "overview", en: "Overview", bn: "সার্বিক" },
    { id: "content", en: "Content", bn: "বিষয়বস্তু" },
    { id: "customize", en: "Customize", bn: "সাজান" },
    { id: "help", en: "Writing help", bn: "লেখার সাহায্য" }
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
    else html = helpPane();
    bodyEl.innerHTML = html;
    if (fk) { var el = bodyEl.querySelector('[data-k="' + fk + '"]'); if (el) { el.focus(); try { var n = el.value.length; el.setSelectionRange(n, n); } catch (e) {} } }
    counter(); afterBody();
  }
  function counter() { var c = $("#cvb-sc"); if (c) { var w = wordCount(state.letter.body1) + wordCount(state.letter.body2); c.textContent = w + " " + L("words", "শব্দ"); } }

  function downloadButtons() {
    return '<div class="cvb-actions"><button type="button" class="btn btn-primary" data-act="png">' + bi("Download PNG", "PNG ডাউনলোড") + "</button>" +
      '<button type="button" class="btn btn-ghost" data-act="pdf">' + bi("Download PDF", "PDF ডাউনলোড") + "</button>" +
      '<button type="button" class="btn btn-ghost" data-act="savefile">' + bi("Save to a file", "ফাইলে সেভ রাখুন") + "</button></div>";
  }

  /* ---------------------------------------------------------------- overview tab */
  function overviewPane() {
    var done = doneCount();
    var rows = SECTIONS.map(function (sd) {
      var ok = secDone(sd.id);
      return '<button type="button" class="cvb-ov-row' + (ok ? " done" : "") + '" data-act="ov-sec" data-sec="' + sd.id + '"><span class="cvb-ov-ic">' + (ok ? "✓" : sd.icon) + '</span><span class="cvb-ov-name">' + bi(sd.en, sd.bn) + '</span><span class="cvb-ov-count">' +
        (ok ? esc(rowTitle(sd.id)) : L("Empty", "খালি")) + '</span><span class="cvb-ov-state">' + (ok ? L("Done", "শেষ") : L("To do", "বাকি")) + '</span><span class="cvb-ov-chev">›</span></button>';
    }).join("");
    var presets = PRESET_LABELS.map(function (p) {
      return '<button type="button" data-act="preset" data-v="' + p[0] + '">' + L(p[1], p[2]) + "</button>";
    }).join("");
    return '<img class="cvb-brand" src="../assets/shunchi-logo.png" alt="SHUNCHi" onerror="this.style.display=\'none\'">' +
      '<h2>' + bi("Overview", "সার্বিক") + '</h2><p class="cvb-tip">' + bi("See what is done and what is still missing, then jump straight to it.", "কী শেষ হয়েছে আর কী বাকি আছে দেখুন, তারপর সরাসরি সেখানে যান।") + "</p>" +
      '<div id="cvb-saved" class="cvb-saved" hidden></div>' +
      '<div class="cvb-ov-prog"><i style="width:' + Math.round(100 * done / SECTIONS.length) + '%"></i></div>' +
      '<div class="cvb-ov-stats"><div class="cvb-ov-stat"><b>' + done + " / " + SECTIONS.length + "</b><span>" + bi("Sections done", "সেকশন শেষ") + "</span></div>" +
      '<div class="cvb-ov-stat"><b>' + THEMES.length + "</b><span>" + bi("Themes", "থিম") + "</span></div>" +
      '<div class="cvb-ov-stat"><b>' + contactLines(state).length + "</b><span>" + bi("Contact lines", "যোগাযোগের লাইন") + "</span></div></div>" +
      '<div class="cvb-status" role="status"></div>' +
      '<div class="cvb-ov-list">' + rows + "</div>" +
      '<span class="cvb-lab">' + bi("Start from a preset", "প্রিসেট থেকে শুরু করুন") + '</span>' +
      '<div class="cvb-tools" style="margin-top:0;padding-top:0;border-top:0">' + presets + "</div>" +
      downloadButtons() +
      '<div class="cvb-tools"><button type="button" data-act="loadfile">' + L("Open a saved file", "সেভ করা ফাইল খুলুন") + '</button><button type="button" data-act="sample">' + L("Fill with an example", "উদাহরণ দিয়ে ভরুন") + '</button><input type="file" id="cvb-file" accept="application/json,.json" hidden></div>' +
      '<button type="button" class="cvb-quiet" data-act="clear">' + L("Start over", "নতুন করে শুরু") + "</button>" +
      '<p class="cvb-msg" id="cvb-msg" role="status" aria-live="polite"></p>' +
      '<p class="cvb-priv">' + bi("Your letterhead is built on this device. When you download it, a copy is saved to your SHUNCHi profile, so you can open it again any time from My account.", "লেটারহেড আপনার ডিভাইসেই তৈরি হয়। ডাউনলোড করলে একটি কপি আপনার SHUNCHi প্রোফাইলে সেভ থাকে, যাতে আমার অ্যাকাউন্ট থেকে যেকোনো সময় আবার খুলতে পারেন।") + "</p>";
  }

  /* ---------------------------------------------------------------- content tab */
  function profileCard() {
    var bs = state.business, nm = (bs.name || "").trim();
    var contact = [state.contact.phone, state.contact.email].filter(Boolean).join(" · ");
    var sub = (bs.tagline || "") + (bs.reg ? " · " + bs.reg : "");
    return '<div class="cvb-profile"><div class="cvb-profile-img">' + esc(initials(nm)) + '</div>' +
      '<div class="cvb-profile-t"><b>' + esc(nm || L("Your business", "আপনার ব্যবসা")) + "</b><span>" + esc(sub || L("Add your business details", "আপনার ব্যবসার তথ্য যোগ করুন")) + "</span>" +
      (contact ? "<span>" + esc(contact) + "</span>" : "") + '</div>' +
      '<button type="button" class="cvb-profile-edit" data-act="open" data-sec="business">' + L("Edit", "সম্পাদনা") + "</button></div>";
  }
  function contentPane() {
    var out = '<h2>' + bi("Content", "বিষয়বস্তু") + '</h2><p class="cvb-tip">' + bi("Tap a section to open it and edit it. Use the eye to hide a section from the letterhead.", "সেকশন খুলতে ট্যাপ করে সম্পাদনা করুন। চোখের চিহ্ন দিয়ে কোনো সেকশন লেটারহেড থেকে লুকাতে পারেন।") + "</p>" + profileCard();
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
  function themeThumb(t) {
    var a = t.accent, d2 = t.dark, lay = t.layout;
    var s = '<svg viewBox="0 0 60 40" aria-hidden="true"><rect width="60" height="40" rx="4" fill="#fff" stroke="#D5DCE8"/>';
    if (lay === "band") s += '<rect width="60" height="14" rx="4" fill="' + a + '"/><rect x="6" y="4" width="14" height="5" rx="2" fill="#fff"/>';
    else if (lay === "side") s += '<rect width="10" height="40" rx="4" fill="' + a + '"/><rect x="15" y="6" width="20" height="4" rx="2" fill="' + d2 + '"/>';
    else if (lay === "minimal") s += '<rect x="8" y="7" width="26" height="4" rx="2" fill="#111827"/><rect x="8" y="15" width="44" height="2" fill="' + a + '"/>';
    else if (lay === "classic") s += '<rect x="17" y="6" width="26" height="4" rx="2" fill="#111827"/><rect x="8" y="13" width="44" height="1.5" fill="' + a + '"/><rect x="8" y="16" width="44" height="1.5" fill="' + a + '"/>';
    else if (lay === "modern") s += '<rect width="60" height="4" fill="' + a + '"/><rect x="6" y="9" width="8" height="8" rx="2" fill="' + a + '"/><rect x="18" y="10" width="24" height="4" rx="2" fill="#111827"/>';
    else if (lay === "elegant") s += '<rect x="20" y="5" width="20" height="4" rx="2" fill="#111827"/><rect x="8" y="12" width="44" height="1" fill="' + a + '"/><rect x="8" y="14.5" width="44" height="1" fill="' + a + '"/>';
    else if (lay === "bold") s += '<rect width="60" height="20" rx="4" fill="' + a + '"/><rect x="8" y="7" width="30" height="5" rx="2" fill="#fff"/>';
    else if (lay === "corporate") s += '<rect width="60" height="14" rx="4" fill="' + d2 + '"/><rect x="6" y="4" width="18" height="5" rx="2" fill="#fff"/><rect y="34" width="60" height="6" fill="' + d2 + '"/>';
    else if (lay === "footerband") s += '<rect x="8" y="6" width="26" height="4" rx="2" fill="#111827"/><rect y="30" width="60" height="10" fill="' + a + '"/>';
    else if (lay === "watermark") s += '<rect x="8" y="6" width="26" height="4" rx="2" fill="#111827"/><circle cx="30" cy="26" r="8" fill="' + a + '" opacity="0.25"/>';
    else if (lay === "duotone") s += '<rect width="60" height="7" fill="' + a + '"/><rect y="7" width="60" height="10" fill="' + d2 + '"/>';
    else s += '<rect x="3" y="3" width="54" height="34" rx="3" fill="none" stroke="' + a + '" stroke-width="2"/><rect x="10" y="9" width="24" height="4" rx="2" fill="#111827"/>';
    s += '<rect x="8" y="24" width="44" height="2" rx="1" fill="#9AA7BD"/><rect x="8" y="29" width="36" height="2" rx="1" fill="#9AA7BD"/><rect x="8" y="34" width="40" height="2" rx="1" fill="#C7D0DE"/></svg>';
    return s;
  }
  /* Real A4 miniature: the tool's own sheet builder at small scale,
     sample content in the user's current theme and colour, forced to the
     standard A4 size so every miniature has the same shape.
     Falls back to the abstract themeThumb() if the render fails. */
  function miniFor(t) {
    try {
      var x = sampleState(); x.theme = t.id; x.size = "a4";
      var h = buildLetterheadSVG(x).replace(/ id="[^"]*"/g, "");
      return '<span class="cvb-mini"><span class="cvb-mini-in">' + h + "</span></span>";
    } catch (e) { return themeThumb(t); }
  }
  function themeName() {
    var th = themeOf(state.theme);
    return bi(th.en, th.bn);
  }
  function colorLabel() {
    if (!state.color) return bi("Theme colour", "থিমের রং") + " · " + accentOf(state);
    var c = state.color.toUpperCase();
    var n = window.SHChrome ? SHChrome.colorName(c, false) : c;
    var nb = window.SHChrome ? SHChrome.colorName(c, true) : c;
    var name = bi(n, nb);
    return name === c ? c : name + " · " + c;
  }
  function sizeName() {
    return { s: bi("Compact", "কমপ্যাক্ট"), m: bi("Standard", "স্ট্যান্ডার্ড"), l: bi("Large", "বড়") }[state.fs] || state.fs;
  }
  function pngSizeName() {
    var sz = sizeOf(state.size);
    return bi(sz.en + " " + sz.w + "×" + sz.h, sz.bn + " " + sz.w + "×" + sz.h);
  }
  function customizePane() {
    var tp = THEMES.map(function (t) {
      return '<button type="button" data-act="theme" data-v="' + t.id + '" aria-pressed="' + (state.theme === t.id) + '">' + miniFor(t) + '<span class="cvb-tpl-name">' + bi(t.en, t.bn) + "</span></button>";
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
    var sizes = SIZES.map(function (sz2) {
      return '<button type="button" data-act="size" data-v="' + sz2.id + '" aria-pressed="' + (state.size === sz2.id) + '">' + bi(sz2.en + " " + sz2.w + "×" + sz2.h, sz2.bn + " " + sz2.w + "×" + sz2.h) + "</button>";
    }).join("");
    return '<h2>' + bi("Customize", "সাজান") + '</h2><p class="cvb-tip">' + bi("Pick a theme and size, then download your letterhead as a PNG or a PDF.", "থিম ও আকার বেছে নিন, তারপর লেটারহেড PNG বা PDF হিসেবে ডাউনলোড করুন।") + "</p>" +
      '<div class="cvb-grid">' +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Theme", "থিম") + '</b><span class="cvb-sec-val">' + themeName() + '</span></div><div class="cvb-tpl">' + tp + "</div></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Accent colour", "অ্যাকসেন্ট রং") + '</b><span class="cvb-sec-val">' + colorLabel() + '</span></div><div class="cvb-sw">' + swHtml + '</div>' + extra + '<div class="cvb-tools" style="margin-top:10px;padding-top:0;border-top:0"><button type="button" data-act="colorreset">' + L("Theme colour", "থিমের রং") + "</button></div>" +
      '<p class="cvb-sec-note">' + bi("Picking a colour re-tints the accent inside the chosen theme. “Theme colour” goes back to the theme default.", "রং বাছলে থিমের ভেতরে অ্যাকসেন্ট রংটি বদলে যায়। “থিমের রং” চাপলে থিমের আসল রং ফিরে আসে।") + "</p></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Font", "ফন্ট") + '</b><span class="cvb-sec-val">' + bi(FONTS[state.font].en, FONTS[state.font].bn) + '</span></div><div class="cvb-font">' + fs + "</div></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Text size", "লেখার আকার") + '</b><span class="cvb-sec-val">' + sizeName() + '</span></div><div class="cvb-size">' + sz + "</div></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("PNG size", "PNG আকার") + '</b><span class="cvb-sec-val">' + pngSizeName() + '</span></div><div class="cvb-seg" style="flex-wrap:wrap">' + sizes + "</div></div>" +
      '<div class="w2">' + downloadButtons() +
      '<div class="cvb-status" role="status"></div>' +
      '<p class="cvb-lognote" id="cvb-lognote"></p>' +
      '<p class="cvb-msg" id="cvb-msg" role="status" aria-live="polite"></p>' +
      '<div class="cvb-howto">' + bi("A4 is 210 × 297 mm. Keep the logo and contact lines inside a safe margin of about 13 mm from the edge, and check the print version — colours and the logo must stay sharp in black and white too.", "A4 হলো ২১০ × ২৯৭ মিমি। লোগো ও যোগাযোগের লাইন কিনারা থেকে প্রায় ১৩ মিমি ভেতরে রাখুন, আর প্রিন্ট সংস্করণ দেখে নিন — সাদা-কালোতেও রং ও লোগো পরিষ্কার থাকতে হবে।") + "</div></div>" +
      '<div class="cvb-tools w2"><button type="button" data-act="loadfile">' + L("Open a saved file", "সেভ করা ফাইল খুলুন") + '</button><button type="button" data-act="sample">' + L("Fill with an example", "উদাহরণ দিয়ে ভরুন") + '</button><input type="file" id="cvb-file" accept="application/json,.json" hidden></div>' +
      '<button type="button" class="cvb-quiet w2" data-act="clear">' + L("Start over", "নতুন করে শুরু") + "</button>" +
      '<p class="cvb-priv w2">' + bi("Your letterhead is built on this device. When you download it, a copy is saved to your SHUNCHi profile, so you can open it again any time from My account.", "লেটারহেড আপনার ডিভাইসেই তৈরি হয়। ডাউনলোড করলে একটি কপি আপনার SHUNCHi প্রোফাইলে সেভ থাকে, যাতে আমার অ্যাকাউন্ট থেকে যেকোনো সময় আবার খুলতে পারেন।") + "</p></div>";
  }

  /* ---------------------------------------------------------------- Writing-help tab (simple on-device checks) */
  var helpLengthHits = null, helpContactHits = null, helpDesignHits = null;
  function helpPane() {
    var ln = "";
    if (helpLengthHits) {
      ln = helpLengthHits.length ? helpLengthHits.map(function (h) {
        return '<div class="cvb-ai-hit">“' + esc(h.text) + '” — ' + h.words + " " + L("characters", "অক্ষর") + " · " + esc(h.where) + "</div>";
      }).join("") : '<p class="cvb-ai-ok">' + bi("Business name and tagline are short enough for a header.", "ব্যবসার নাম ও ট্যাগলাইন হেডারের জন্য যথেষ্ট ছোট।") + "</p>";
    }
    var ct = "";
    if (helpContactHits) {
      ct = helpContactHits.length ? helpContactHits.map(function (h) {
        return '<button type="button" class="cvb-ai-hit" data-act="help-goto" data-sec="contact" data-k="' + esc(h.k) + '">' + esc(h.where) + " — " + L("missing", "নেই") + "</button>";
      }).join("") : '<p class="cvb-ai-ok">' + bi("All four contact lines are filled in.", "চারটি যোগাযোগের লাইনই ভরা আছে।") + "</p>";
    }
    var dg = "";
    if (helpDesignHits) {
      dg = helpDesignHits.map(function (h) {
        return '<div class="cvb-ai-hit">' + (h.ok ? "✓ " : "✕ ") + esc(h.where) + "</div>";
      }).join("");
    }
    var nameLen = (state.business.name || "").length, tagLen = (state.business.tagline || "").length;
    var lenNote = L("Business name: " + nameLen + " / 40 characters. Tagline: " + tagLen + " / 60 characters. A header must stay short — a long name crowds the logo.",
      "ব্যবসার নাম: " + nameLen + " / ৪০ অক্ষর। ট্যাগলাইন: " + tagLen + " / ৬০ অক্ষর। হেডার ছোট রাখতে হয় — লম্বা নাম লোগোকে চাপা দেয়।");
    return '<h2>' + bi("Writing help", "লেখার সাহায্য") + '</h2><p class="cvb-tip">' + bi("Simple checks that run on your device. Nothing is sent anywhere.", "সহজ যাচাই আপনার ডিভাইসেই চলে। কিছুই কোথাও পাঠানো হয় না।") + "</p>" +
      '<div class="cvb-ai"><h3>' + bi("What belongs where", "কোথায় কী থাকে") + "</h3>" +
      '<p>' + bi("Header (top): logo, business name, and a short tagline. That is all — the header only has to identify the sender. Footer (bottom): the contact block — address, phone, email, website — in that order, at a small size. Body (middle): the letter itself. Keep the middle clear of graphics and heavy watermarks so the letter stays easy to read.", "হেডার (উপরে): লোগো, ব্যবসার নাম, আর একটি ছোট ট্যাগলাইন। এটুকুই — হেডারের কাজ শুধু প্রেরককে চেনানো। ফুটার (নিচে): যোগাযোগের ব্লক — ঠিকানা, ফোন, ইমেইল, ওয়েবসাইট — এই ক্রমে, ছোট আকারে। মূল অংশ (মাঝে): চিঠিটি নিজে। মাঝখানটা ছবি আর ভারী ওয়াটারমার্ক থেকে মুক্ত রাখুন, যাতে চিঠি পড়তে সহজ থাকে।") + "</p>" +
      '<p>' + bi("Logo placement: top-left is the classic choice and works for almost every business. Centred logos suit schools, clinics and NGOs. Keep the logo small — a compact mark is enough; a logo trying to be a poster is the most common letterhead mistake.", "লোগোর অবস্থান: উপরে-বামে রাখা সবচেয়ে প্রচলিত, প্রায় সব ব্যবসার জন্য মানায়। মাঝখানে রাখা লোগো স্কুল, ক্লিনিক আর এনজিওর জন্য ভালো। লোগো ছোট রাখুন — ছোট একটা চিহ্নই যথেষ্ট; বড় পোস্টারের মতো লোগোই লেটারহেডের সবচেয়ে সাধারণ ভুল।") + "</p>" +
      '<p>' + bi("Contact order: address, phone, email, website. Show only the lines you have filled in — one main phone and one general email are enough. Leave out extra numbers, extra emails and marketing lines; they only crowd the footer.", "যোগাযোগের ক্রম: ঠিকানা, ফোন, ইমেইল, ওয়েবসাইট। শুধু যে লাইনগুলো ভরেছেন সেগুলোই দেখান — একটি মূল ফোন আর একটি সাধারণ ইমেইলই যথেষ্ট। অতিরিক্ত নম্বর, অতিরিক্ত ইমেইল আর বিজ্ঞাপনের লাইন বাদ দিন; এগুলো শুধু ফুটার ভিড় করে।") + "</p></div>" +
      '<div class="cvb-ai"><h3>' + bi("Length check", "দৈর্ঘ্য যাচাই") + "</h3>" +
      '<p>' + esc(lenNote) + '</p><p>' + bi("Warns when the business name is over 40 characters or the tagline is over 60.", "ব্যবসার নাম ৪০ অক্ষরের বেশি বা ট্যাগলাইন ৬০ অক্ষরের বেশি হলে সতর্ক করে।") + '</p>' +
      '<button type="button" class="btn btn-ghost" data-act="help-length">' + bi("Check now", "এখনই যাচাই করুন") + "</button>" + ln + "</div>" +
      '<div class="cvb-ai"><h3>' + bi("Contact check", "যোগাযোগ যাচাই") + "</h3>" +
      '<p>' + bi("Lists the contact lines you have not filled in yet. Tap a missing line to open that field.", "যে যোগাযোগের লাইনগুলো এখনো ভরেননি, সেগুলো দেখায়। কোনো লাইনে ট্যাপ করলে সেই ঘরটি খুলবে।") + '</p>' +
      '<button type="button" class="btn btn-ghost" data-act="help-contact">' + bi("Check now", "এখনই যাচাই করুন") + "</button>" + ct + "</div>" +
      '<div class="cvb-ai"><h3>' + bi("Design checklist", "ডিজাইন তালিকা") + "</h3>" +
      '<p>' + bi("Four quick checks for a letterhead that prints well: a business name, at least two contact lines, a short tagline, and the footer switched on.", "ভালোভাবে প্রিন্ট হয় এমন লেটারহেডের চারটি দ্রুত যাচাই: ব্যবসার নাম, অন্তত দুটি যোগাযোগের লাইন, ছোট ট্যাগলাইন, আর ফুটার চালু আছে কি না।") + '</p>' +
      '<button type="button" class="btn btn-ghost" data-act="help-design">' + bi("Check now", "এখনই যাচাই করুন") + "</button>" + dg + "</div>";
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
    if (secId === "business") {
      return '<div class="lh-mono-prev w2"><span class="lh-mono" style="background:' + esc(accentOf(state)) + ";color:" + (lum(accentOf(state)) > 0.55 ? "#1F2937" : "#FFFFFF") + '">' + esc(initials(state.business.name)) + '</span><span>' + bi("No photo is uploaded. Your business name appears as an initials monogram on the letterhead — the same monogram in the preview and in the download.", "কোনো ছবি আপলোড হয় না। ব্যবসার নামের আদ্যক্ষর মনোগ্রাম হিসেবে লেটারহেডে দেখাবে — প্রিভিউ আর ডাউনলোডে একই মনোগ্রাম।") + "</span></div>" +
        fld("business.name", "Business name", "ব্যবসার নাম", "Rahim Traders", "রহিম ট্রেডার্স", { w2: true, max: 80, hint: ["Keep it under 40 characters so it fits the header.", "৪০ অক্ষরের নিচে রাখুন, যাতে হেডারে ধরে।"] }) +
        fld("business.tagline", "Tagline (optional)", "ট্যাগলাইন (ঐচ্ছিক)", "Quality goods, honest prices", "ভালো পণ্য, সৎ দাম", { w2: true, max: 120, hint: ["One short line — under 60 characters reads best.", "একটি ছোট লাইন — ৬০ অক্ষরের নিচে সবচেয়ে ভালো দেখায়।"] }) +
        helperRow("business.tagline") +
        fld("business.reg", "Registration / licence no. (optional)", "রেজিস্ট্রেশন / লাইসেন্স নম্বর (ঐচ্ছিক)", "Trade Licence No. TRAD-2021-00457", "ট্রেড লাইসেন্স নং TRAD-2021-00457", { w2: true, max: 120 });
    }
    if (secId === "contact") {
      return fld("contact.phone", "Phone", "ফোন", "01711-234567", "০১৭১১-২৩৪৫৬৭", { type: "tel", max: 40 }) +
        fld("contact.email", "Email", "ইমেইল", "hello@example.com", "hello@example.com", { type: "email" }) +
        optFld("contact.website", "Website", "ওয়েবসাইট", "www.example.com", "www.example.com", { w2: true, max: 120 }) +
        fld("contact.address", "Address", "ঠিকানা", "House 12, Road 5, Dhanmondi, Dhaka", "বাড়ি ১২, রোড ৫, ধানমন্ডি, ঢাকা", { w2: true, ta: true, rows: 2, max: 300, hint: ["Each line you leave empty is hidden from the letterhead.", "যে লাইন খালি রাখবেন, সেটি লেটারহেডে দেখাবে না।"] });
    }
    if (secId === "design") {
      return '<label class="cvb-chk w2"><input type="checkbox" data-k="design.showTagline"' + (state.design.showTagline ? " checked" : "") + "> " + bi("Show tagline in the header", "হেডারে ট্যাগলাইন দেখান") + "</label>" +
        '<label class="cvb-chk w2"><input type="checkbox" data-k="design.showReg"' + (state.design.showReg ? " checked" : "") + "> " + bi("Show registration number in the footer", "ফুটারে রেজিস্ট্রেশন নম্বর দেখান") + "</label>" +
        '<label class="cvb-chk w2"><input type="checkbox" data-k="design.showFooter"' + (state.design.showFooter ? " checked" : "") + "> " + bi("Show footer contact block", "ফুটারে যোগাযোগের ব্লক দেখান") + "</label>" +
        '<label class="cvb-chk w2"><input type="checkbox" data-k="design.watermark"' + (state.design.watermark ? " checked" : "") + "> " + bi("Faint monogram watermark behind the letter", "চিঠির পেছনে হালকা মনোগ্রাম ওয়াটারমার্ক") + "</label>" +
        fld("design.footerNote", "Footer note (optional)", "ফুটারের নোট (ঐচ্ছিক)", "Thank you for your business", "আপনার ব্যবসার জন্য ধন্যবাদ", { w2: true, max: 160, hint: ["One short line under the contact block, for example a thank-you line.", "যোগাযোগের ব্লকের নিচে একটি ছোট লাইন, যেমন ধন্যবাদের লাইন।"] });
    }
    if (secId === "letter") {
      return fld("letter.date", "Date", "তারিখ", "", "", { type: "date", w2: true, hint: ["Today's date is used if you leave this blank.", "খালি রাখলে আজকের তারিখ বসবে।"] }) +
        fld("letter.recipient", "Recipient", "প্রাপক", "Karim Ahmed, ABC Trading Ltd.", "করিম আহমেদ, এবিসি ট্রেডিং লিমিটেড", { w2: true, max: 120 }) +
        fld("letter.subject", "Subject", "বিষয়", "Quotation for 500 pcs cotton T-shirts", "৫০০টি কটন টি-শার্টের কোটেশন", { w2: true, max: 160 }) +
        selFld("letter.greeting", "Salutation", "সম্বোধন", [
          ["formal", "Dear Sir or Madam,", "প্রিয় মহোদয় / মহোদয়া,"],
          ["named", "Dear [recipient name],", "প্রিয় [প্রাপকের নাম],"],
          ["valued", "Dear Valued Customer,", "প্রিয় সম্মানিত গ্রাহক,"]]) +
        fld("letter.body1", "Sample letter paragraph 1", "নমুনা চিঠির অনুচ্ছেদ ১", "Thank you for your order …", "আপনার অর্ডারের জন্য ধন্যবাদ …",
          { w2: true, ta: true, rows: 4, max: 2000, hint: ["This sample letter only shows how the letterhead looks. Edit it to match your own letter.", "এই নমুনা চিঠি শুধু লেটারহেড কেমন দেখাবে তা দেখায়। নিজের চিঠির সাথে মিলিয়ে বদলে নিন।"] }) +
        helperRow("letter.body1") +
        fld("letter.body2", "Sample letter paragraph 2 (optional)", "নমুনা চিঠির অনুচ্ছেদ ২ (ঐচ্ছিক)", "Payment is due within 15 days …", "পেমেন্ট ১৫ দিনের মধ্যে দিতে হবে …",
          { w2: true, ta: true, rows: 4, max: 2000 }) +
        helperRow("letter.body2") +
        selFld("letter.signoff", "Sign-off", "সমাপনী", [
          ["sincerely", "Sincerely,", "আন্তরিকভাবে,"],
          ["best", "Best regards,", "শুভেচ্ছান্তে,"],
          ["kind", "Kind regards,", "শুভ কামনায়,"]]) +
        fld("letter.signName", "Signature name and title", "স্বাক্ষরের নাম ও পদবি", "Rahim Uddin, Proprietor", "রহিম উদ্দিন, স্বত্বাধিকারী", { w2: true, max: 80 }) +
        '<div class="cvb-count w2" id="cvb-sc"></div>';
    }
    if (secId === "branding") {
      return '<label class="cvb-chk w2"><input type="checkbox" data-k="branding.showLogo"' + (state.branding.showLogo ? " checked" : "") + "> " + bi("Show the initials monogram in the header", "হেডারে আদ্যক্ষরের মনোগ্রাম দেখান") + "</label>" +
        '<label class="cvb-chk w2"><input type="checkbox" data-k="branding.showCredit"' + (state.branding.showCredit ? " checked" : "") + "> " + bi("Show “Made with SHUNCHi” on the sheet", "শিটে “Made with SHUNCHi” দেখান") + "</label>" +
        '<p class="cvb-sec-note w2">' + bi("On by default. Turn them off and the sheet shows no monogram or SHUNCHi mark at all.", "ডিফল্টভাবে চালু থাকে। বন্ধ করলে শিটে কোনো মনোগ্রাম বা SHUNCHi চিহ্ন থাকবে না।") + "</p>";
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

  /* ---------------------------------------------------------------- letterhead SVG renderer
     ONE function builds the A4 sheet. The live preview injects its string
     into the preview stage; the PNG download rasterises the same string. */
  function svgFont(d) { return FONTS[d.font].css.replace(/"/g, "'"); }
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
  function secOn(d, id) { return !d.secShow || d.secShow[id] !== false; }
  function buildLetterheadSVG(d) {
    var sz = sizeOf(d.size), W = sz.w, H = sz.h, t = themeOf(d.theme), accent = accentOf(d), dark = t.dark;
    var lay = t.layout;
    var ts = { s: 0.92, m: 1, l: 1.12 }[d.fs];
    var u = (W / 794) * ts;
    var pad = Math.round(56 * (W / 794));
    var ink = "#1B2433", muted = "#5A6472", faint = "#8A94A6";
    var fs = {
      name: Math.round(34 * u), tagline: Math.round(15 * u), reg: Math.round(12 * u),
      contact: Math.round(13 * u), body: Math.round(15.5 * u), subject: Math.round(16 * u),
      small: Math.round(11.5 * u), mono: Math.round(30 * u), wm: Math.round(300 * u)
    };
    var name = (d.business.name || "").trim() || L("Your Business", "আপনার ব্যবসা");
    var showTag = secOn(d, "design") && d.design.showTagline && (d.business.tagline || "").trim();
    var showReg = secOn(d, "design") && d.design.showReg && (d.business.reg || "").trim();
    var showLogo = secOn(d, "branding") && d.branding.showLogo;
    var showCredit = secOn(d, "branding") && d.branding.showCredit;
    var showFooter = secOn(d, "design") && d.design.showFooter;
    var contacts = secOn(d, "contact") ? contactLines(d) : [];
    var monoInk = lum(accent) > 0.55 ? "#1F2937" : "#FFFFFF";
    var sideW = Math.round(110 * (W / 794));
    var cx0 = lay === "side" ? pad + sideW : pad;
    var maxW = W - cx0 - pad;
    if (lay === "framed") { cx0 += Math.round(10 * (W / 794)); maxW -= Math.round(20 * (W / 794)); }
    var hh = { band: 150, side: 120, minimal: 112, classic: 132, modern: 122, elegant: 142, bold: 192, corporate: 152, footerband: 112, watermark: 112, duotone: 164, framed: 132 }[lay] * u;
    if ((lay === "classic" || lay === "elegant") && showLogo) hh += Math.round(40 * u); /* centred themes put the monogram above the name */
    var footH = 0;
    if (showFooter) {
      footH = Math.round(64 * u);
      if (showReg) footH += Math.round(20 * u);
      if ((d.design.footerNote || "").trim()) footH += Math.round(20 * u);
      if (showCredit) footH += Math.round(18 * u);
      if (lay === "footerband" || lay === "corporate") footH += Math.round(14 * u);
    } else if (showCredit) footH = Math.round(24 * u);
    var footTop = H - Math.round(40 * (W / 794)) - footH;

    function T(x2, y2, str, size, fill, anch, weight, style, ls) {
      return '<text x="' + Math.round(x2) + '" y="' + Math.round(y2) + '" font-size="' + Math.round(size) + '" fill="' + fill + '" text-anchor="' + (anch || "start") + '"' + (weight ? ' font-weight="' + weight + '"' : "") + (style ? ' font-style="' + style + '"' : "") + (ls ? ' letter-spacing="' + ls + '"' : "") + ">" + esc(str) + "</text>";
    }
    function mono(cx, cy, r) {
      if (!showLogo) return "";
      return '<circle cx="' + Math.round(cx) + '" cy="' + Math.round(cy) + '" r="' + Math.round(r) + '" fill="' + accent + '"/>' +
        '<text x="' + Math.round(cx) + '" y="' + Math.round(cy + fs.mono * 0.36) + '" font-size="' + Math.round(fs.mono) + '" fill="' + monoInk + '" text-anchor="middle" font-weight="700">' + esc(initials(d.business.name)) + "</text>";
    }
    var out = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '" font-family="' + svgFont(d) + '" role="img" aria-label="' + esc(name) + ' letterhead">';
    out += '<rect width="' + W + '" height="' + H + '" fill="#FFFFFF"/>';
    if (lay === "framed") out += '<rect x="' + Math.round(22 * (W / 794)) + '" y="' + Math.round(22 * (W / 794)) + '" width="' + Math.round(W - 44 * (W / 794)) + '" height="' + Math.round(H - 44 * (W / 794)) + '" fill="none" stroke="' + accent + '" stroke-width="' + Math.max(2, Math.round(3 * (W / 794))) + '"/>';
    var center = lay === "classic" || lay === "elegant";
    var hx = center ? W / 2 : cx0;
    var anch = center ? "middle" : "start";
    var nameY, tagY;
    if (lay === "band" || lay === "corporate" || lay === "bold" || lay === "duotone") {
      var bandBg = lay === "corporate" ? dark : lay === "duotone" ? dark : accent;
      if (lay === "duotone") out += '<rect x="0" y="0" width="' + W + '" height="' + Math.round(46 * u) + '" fill="' + accent + '"/>';
      out += '<rect x="0" y="' + (lay === "duotone" ? Math.round(46 * u) : 0) + '" width="' + W + '" height="' + Math.round(hh - (lay === "duotone" ? 46 * u : 0)) + '" fill="' + bandBg + '"/>';
      if (lay === "corporate") out += '<rect x="0" y="' + Math.round(hh) + '" width="' + W + '" height="' + Math.round(5 * u) + '" fill="' + accent + '"/>';
      var mr = Math.round(34 * u);
      out += mono(pad + mr, (lay === "duotone" ? Math.round(46 * u) : 0) + hh / 2, mr);
      var nx = showLogo ? pad + mr * 2 + Math.round(18 * u) : pad;
      var bigName = lay === "bold";
      nameY = (lay === "duotone" ? Math.round(46 * u) : 0) + hh / 2 - (showTag ? Math.round(6 * u) : -Math.round(12 * u));
      out += T(nx, nameY, name, bigName ? Math.round(44 * u) : fs.name, "#FFFFFF", "start", "800");
      if (showTag) out += T(nx, nameY + Math.round(26 * u), d.business.tagline.trim(), fs.tagline, "#FFFFFF", "start", null, null, null);
      if (lay === "bold" && showReg) out += T(nx, nameY + Math.round(52 * u), d.business.reg.trim(), fs.reg, "#FFFFFF");
    } else if (lay === "side") {
      out += '<rect x="0" y="0" width="' + sideW + '" height="' + H + '" fill="' + accent + '"/>';
      out += mono(sideW / 2, Math.round(90 * u), Math.round(32 * u));
      nameY = Math.round(76 * u);
      out += T(cx0, nameY, name, fs.name, ink, "start", "800");
      if (showTag) out += T(cx0, nameY + Math.round(26 * u), d.business.tagline.trim(), fs.tagline, muted);
      out += '<rect x="' + cx0 + '" y="' + Math.round(hh) + '" width="' + Math.round(maxW) + '" height="' + Math.max(2, Math.round(3 * (W / 794))) + '" fill="' + accent + '"/>';
    } else if (lay === "minimal") {
      nameY = Math.round(78 * u);
      out += mono(cx0 + Math.round(30 * u), Math.round(64 * u), Math.round(30 * u));
      var nx2 = showLogo ? cx0 + Math.round(78 * u) : cx0;
      out += T(nx2, nameY, name, fs.name, ink, "start", "800");
      if (showTag) out += T(nx2, nameY + Math.round(26 * u), d.business.tagline.trim(), fs.tagline, muted);
      out += '<rect x="' + cx0 + '" y="' + Math.round(hh) + '" width="' + Math.round(maxW) + '" height="' + Math.max(2, Math.round(3 * (W / 794))) + '" fill="' + accent + '"/>';
    } else if (lay === "classic" || lay === "elegant") {
      nameY = showLogo ? Math.round(110 * u) : Math.round(70 * u);
      if (showLogo) out += mono(hx, Math.round(56 * u), Math.round(26 * u));
      out += T(hx, nameY, name, fs.name, ink, anch, "800");
      if (showTag) out += T(hx, nameY + Math.round(26 * u), d.business.tagline.trim(), fs.tagline, muted, anch, null, lay === "elegant" ? "italic" : null, lay === "elegant" ? 2 : null);
      var ry = Math.round(hh - 8 * u);
      out += '<rect x="' + cx0 + '" y="' + ry + '" width="' + Math.round(maxW) + '" height="2" fill="' + accent + '"/>';
      out += '<rect x="' + cx0 + '" y="' + Math.round(ry + 6 * u) + '" width="' + Math.round(maxW) + '" height="1" fill="' + accent + '" opacity="0.5"/>';
    } else if (lay === "modern") {
      out += '<rect x="0" y="0" width="' + W + '" height="' + Math.round(12 * u) + '" fill="' + accent + '"/>';
      nameY = Math.round(82 * u);
      var sq = Math.round(56 * u);
      if (showLogo) {
        out += '<rect x="' + cx0 + '" y="' + Math.round(nameY - 40 * u) + '" width="' + sq + '" height="' + sq + '" rx="' + Math.round(10 * u) + '" fill="' + accent + '"/>' +
          '<text x="' + Math.round(cx0 + sq / 2) + '" y="' + Math.round(nameY - 40 * u + sq / 2 + fs.mono * 0.36) + '" font-size="' + Math.round(fs.mono) + '" fill="' + monoInk + '" text-anchor="middle" font-weight="700">' + esc(initials(d.business.name)) + "</text>";
      }
      var nx3 = showLogo ? cx0 + sq + Math.round(16 * u) : cx0;
      out += T(nx3, nameY, name, fs.name, ink, "start", "800");
      if (showTag) out += T(nx3, nameY + Math.round(26 * u), d.business.tagline.trim(), fs.tagline, muted);
    } else { /* footerband, watermark, framed: quiet header */
      nameY = Math.round(76 * u);
      out += mono(cx0 + Math.round(30 * u), Math.round(62 * u), Math.round(30 * u));
      var nx4 = showLogo ? cx0 + Math.round(78 * u) : cx0;
      out += T(nx4, nameY, name, fs.name, ink, "start", "800");
      if (showTag) out += T(nx4, nameY + Math.round(26 * u), d.business.tagline.trim(), fs.tagline, muted);
      out += '<rect x="' + cx0 + '" y="' + Math.round(hh) + '" width="' + Math.round(maxW) + '" height="' + Math.max(2, Math.round(3 * (W / 794))) + '" fill="' + accent + '"/>';
    }
    /* faint watermark behind the letter */
    if (lay === "watermark" || d.design.watermark) {
      out += '<text x="' + Math.round(W / 2) + '" y="' + Math.round(H * 0.55) + '" font-size="' + Math.round(fs.wm) + '" fill="' + accent + '" opacity="0.06" text-anchor="middle" font-weight="800" transform="rotate(-30 ' + Math.round(W / 2) + " " + Math.round(H * 0.55) + ')">' + esc(initials(d.business.name)) + "</text>";
    }
    /* ---- sample letter body ---- */
    var bodyY = Math.round(hh + 34 * u);
    var lh = Math.round(fs.body * 1.55);
    var y = bodyY;
    var bodyLines = [];
    function addPara(txt, weight, style) {
      if (!txt) return;
      wrapLines(txt, maxW, fs.body).forEach(function (ln) { bodyLines.push({ text: ln, weight: weight || null, style: style || null }); });
      bodyLines.push({ text: "", weight: null, style: null });
    }
    if (secOn(d, "letter")) {
      var lt = d.letter;
      if (lt.date) bodyLines.push({ text: fmtDate(lt.date, "en"), weight: null, style: null });
      bodyLines.push({ text: "", weight: null, style: null });
      if ((lt.recipient || "").trim()) bodyLines.push({ text: lt.recipient.trim(), weight: null, style: null });
      bodyLines.push({ text: "", weight: null, style: null });
      if ((lt.subject || "").trim()) bodyLines.push({ text: "Subject: " + lt.subject.trim(), weight: "700", style: null });
      bodyLines.push({ text: "", weight: null, style: null });
      bodyLines.push({ text: greetingText(d), weight: null, style: null });
      bodyLines.push({ text: "", weight: null, style: null });
      addPara((lt.body1 || "").trim(), null, null);
      addPara((lt.body2 || "").trim(), null, null);
      bodyLines.push({ text: signoffText(d), weight: null, style: null });
      bodyLines.push({ text: "", weight: null, style: null });
      var sig = (lt.signName || "").trim() || name;
      bodyLines.push({ text: sig, weight: "700", style: null });
      if (showReg && lay !== "bold") bodyLines.push({ text: d.business.reg.trim(), weight: null, style: null });
    }
    var maxLines = Math.max(4, Math.floor((footTop - bodyY - Math.round(10 * u)) / lh));
    if (bodyLines.length > maxLines) {
      bodyLines = bodyLines.slice(0, maxLines);
      var last = bodyLines[bodyLines.length - 1];
      if (last && last.text) last.text = last.text + "…";
    }
    bodyLines.forEach(function (bl) {
      if (bl.text) out += T(cx0, y + fs.body, bl.text, fs.body, ink, "start", bl.weight, bl.style);
      y += lh;
    });
    /* ---- footer ---- */
    if (showFooter || showCredit) {
      var fy = footTop;
      if (lay === "footerband") {
        out += '<rect x="0" y="' + fy + '" width="' + W + '" height="' + Math.round(footH + 40 * (W / 794)) + '" fill="' + accent + '"/>';
        var fl = contacts.length ? contacts.join("  ·  ") : "";
        wrapLines(fl, W - pad * 2, fs.contact).slice(0, 2).forEach(function (ln, i) {
          out += T(W / 2, fy + Math.round(26 * u) + i * Math.round(fs.contact * 1.5), ln, fs.contact, "#FFFFFF", "middle");
        });
        if (showReg) out += T(W / 2, fy + Math.round(26 * u) + Math.min(2, Math.ceil(widthOf(fl, fs.contact) / (W - pad * 2))) * Math.round(fs.contact * 1.5) + Math.round(4 * u), d.business.reg.trim(), fs.reg, "#FFFFFF", "middle");
        if ((d.design.footerNote || "").trim()) out += T(W / 2, fy + Math.round(footH - 6 * u), d.design.footerNote.trim(), fs.small, "#FFFFFF", "middle", null, "italic");
      } else if (lay === "corporate") {
        out += '<rect x="0" y="' + fy + '" width="' + W + '" height="' + Math.round(footH + 40 * (W / 794)) + '" fill="' + dark + '"/>';
        var fl2 = contacts.length ? contacts.join("  ·  ") : "";
        wrapLines(fl2, W - pad * 2, fs.contact).slice(0, 2).forEach(function (ln, i) {
          out += T(W / 2, fy + Math.round(26 * u) + i * Math.round(fs.contact * 1.5), ln, fs.contact, "#FFFFFF", "middle");
        });
        if (showReg) out += T(W / 2, fy + Math.round(footH - 6 * u), d.business.reg.trim(), fs.reg, "#FFFFFF", "middle");
      } else {
        out += '<rect x="' + cx0 + '" y="' + fy + '" width="' + Math.round(maxW) + '" height="2" fill="' + accent + '"/>';
        var fy2 = fy + Math.round(22 * u);
        var fl3 = contacts.length ? contacts.join("  ·  ") : "";
        var flines = wrapLines(fl3, maxW, fs.contact).slice(0, 2);
        flines.forEach(function (ln, i) {
          out += T(center ? W / 2 : cx0, fy2 + i * Math.round(fs.contact * 1.5), ln, fs.contact, muted, center ? "middle" : "start");
        });
        var fy3 = fy2 + flines.length * Math.round(fs.contact * 1.5) + Math.round(6 * u);
        if (showReg) { out += T(center ? W / 2 : cx0, fy3, d.business.reg.trim(), fs.reg, faint, center ? "middle" : "start"); fy3 += Math.round(fs.reg * 1.6); }
        if ((d.design.footerNote || "").trim()) { out += T(center ? W / 2 : cx0, fy3, d.design.footerNote.trim(), fs.small, muted, center ? "middle" : "start", null, "italic"); fy3 += Math.round(fs.small * 1.6); }
        if (showCredit) out += T(center ? W / 2 : cx0, fy3, "Made with SHUNCHi", fs.small, faint, center ? "middle" : "start");
      }
      if (showCredit && (lay === "footerband" || lay === "corporate")) {
        out += T(W / 2, H - Math.round(14 * (W / 794)), "Made with SHUNCHi", fs.small, faint, "middle");
      }
    }
    return out + "</svg>";
  }

  var sheetWrap = $("#cvb-scale"), stage = $("#cvb-stage"), pvNote = $("#cvb-pvnote");
  var raf = 0;
  function renderSheet() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(function () {
      var sample = isEmpty();
      sheetWrap.innerHTML = '<div class="lh-sheet">' + buildLetterheadSVG(sample ? sampleState() : state) + "</div>";
      pvNote.textContent = sample ? L("Example preview. Start typing to make it yours.", "এটি উদাহরণ। লিখতে শুরু করলেই আপনার লেটারহেড দেখাবে।") : L("Live preview (A4)", "লাইভ প্রিভিউ (A4)");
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
      if (r.removed > 0) { setp(k, r.text); var ta = document.querySelector('.cvb-drawer [data-k="' + k + '"]'); if (ta) ta.value = r.text; save(); renderSheet(); scheduleAutosave(); }
      helperMsg(r.removed > 0 ? L("Removed " + r.removed + " words.", r.removed + "টি শব্দ সরানো হয়েছে।") : L("Nothing to shorten.", "ছোট করার মতো কিছু নেই।"));
    } else if (h === "stronger") {
      var r2 = applyStrongVerbs(cur);
      if (r2.count > 0) { setp(k, r2.text); var ta2 = document.querySelector('.cvb-drawer [data-k="' + k + '"]'); if (ta2) ta2.value = r2.text; save(); renderSheet(); scheduleAutosave(); }
      helperMsg(r2.count > 0 ? L("Replaced " + r2.count + " weak opener" + (r2.count > 1 ? "s" : "") + ".", r2.count + "টি দুর্বল শুরু বদলানো হয়েছে।") : L("No weak opener found.", "কোনো দুর্বল শুরু পাওয়া যায়নি।"));
    } else {
      var issues = checkText(cur);
      helperMsg(issues.length ? issues.join(" ") : L("Looks good. No issues found.", "ভালো আছে। কোনো সমস্যা পাওয়া যায়নি।"));
    }
  }
  /* Writing-help tab logic — simple on-device checks, no network. */
  function runHelpLength() {
    var hits = [];
    var nm = String(state.business.name || ""), tg = String(state.business.tagline || "");
    if (nm.length > 40) hits.push({ text: nm.slice(0, 90) + (nm.length > 90 ? "…" : ""), words: nm.length, where: L("Business name", "ব্যবসার নাম") + " — " + nm.length + " / 40" });
    if (tg.length > 60) hits.push({ text: tg.slice(0, 90) + (tg.length > 90 ? "…" : ""), words: tg.length, where: L("Tagline", "ট্যাগলাইন") + " — " + tg.length + " / 60" });
    helpLengthHits = hits; renderBody();
  }
  function runHelpContact() {
    var fields = [["contact.address", "Address", "ঠিকানা"], ["contact.phone", "Phone", "ফোন"], ["contact.email", "Email", "ইমেইল"], ["contact.website", "Website", "ওয়েবসাইট"]];
    var hits = [];
    fields.forEach(function (f) { if (!String(getp(f[0]) || "").trim()) hits.push({ k: f[0], where: L(f[1], f[2]) }); });
    helpContactHits = hits; renderBody();
  }
  function runHelpDesign() {
    helpDesignHits = [
      { ok: !!state.business.name.trim(), where: L("Business name is filled in", "ব্যবসার নাম ভরা আছে") },
      { ok: contactLines(state).length >= 2, where: L("At least two contact lines (" + contactLines(state).length + " filled in)", "অন্তত দুটি যোগাযোগের লাইন (" + contactLines(state).length + "টি ভরা আছে)") },
      { ok: (state.business.tagline || "").length <= 60, where: L("Tagline is short (under 60 characters)", "ট্যাগলাইন ছোট (৬০ অক্ষরের নিচে)") },
      { ok: state.design.showFooter, where: L("Footer contact block is switched on", "ফুটারে যোগাযোগের ব্লক চালু আছে") }
    ];
    renderBody();
  }

  /* ---------------------------------------------------------------- events */
  function msg(t, kind) { var m = $("#cvb-msg"); if (m) { m.textContent = t || ""; m.className = "cvb-msg" + (kind ? " " + kind : ""); } }
  function onInput(e) {
    var t = e.target;
    if (t.id === "cvb-color-custom") { state.color = t.value; renderSheet(); return; }
    var k = t.getAttribute && t.getAttribute("data-k");
    if (!k) return;
    var val = t.type === "checkbox" ? t.checked : t.value;
    setp(k, val);
    if (t.type === "checkbox" || t.tagName === "SELECT") { renderBody(true); if (drawerSec) renderDrawer(); }
    save(); scheduleAutosave(); renderSheet(); counter(); renderTabs();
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
    if (act === "theme") { state.theme = v; changed(true); return; }
    if (act === "color") { state.color = v; changed(true); return; }
    if (act === "colorreset") { state.color = null; changed(true); return; }
    if (act === "font") { state.font = v; changed(true); return; }
    if (act === "fs") { state.fs = v; changed(true); return; }
    if (act === "size") { state.size = v; changed(true); return; }
    if (act === "helper") { runHelper(b.getAttribute("data-h"), b.getAttribute("data-k")); return; }
    if (act === "help-length") { runHelpLength(); return; }
    if (act === "help-contact") { runHelpContact(); return; }
    if (act === "help-design") { runHelpDesign(); return; }
    if (act === "help-goto") { pendingFocusK = b.getAttribute("data-k"); openDrawer(b.getAttribute("data-sec")); return; }
    if (act === "png") downloadPng();
    else if (act === "pdf") printSheet();
    else if (act === "savefile") saveFile();
    else if (act === "loadprofile") fromProfile();
    else if (act === "loadfile") { var f = $("#cvb-file"); if (f) f.click(); }
    else if (act === "sample") { applyPreset("trading"); closeDrawer(); changed(true); }
    else if (act === "preset") { applyPreset(v); closeDrawer(); changed(true); }
    else if (act === "clear") { if (confirm(L("Delete everything you typed and start over?", "যা লিখেছেন সব মুছে নতুন করে শুরু করবেন?"))) { state = blank(); closeDrawer(); changed(true); } }
  });
  function changed(rebuild) { save(); scheduleAutosave(); if (rebuild) renderBody(); renderTabs(); renderSheet(); }

  /* ---------------------------------------------------------------- downloads: PNG / PDF / file */
  function downloadBlob(blob, filename) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  /* Draw the letterhead SVG onto a canvas at the chosen size and hand back a PNG blob. */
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
  function fileSlug() { return ((state.business.name || "letterhead").trim().replace(/[^\w\-]+/g, "-") || "letterhead"); }
  function doPng(saved) {
    var sz = sizeOf(state.size);
    msg(L("Making your PNG…", "PNG বানানো হচ্ছে…"), "");
    svgToPngBlob(buildLetterheadSVG(state), sz.w, sz.h, function (err, blob) {
      if (err || !blob) { msg(L("Could not make the PNG. Please try again.", "PNG বানানো যায়নি। আবার চেষ্টা করুন।"), "err"); return; }
      downloadBlob(blob, fileSlug() + "-letterhead.png");
      msg(L("Downloaded.", "ডাউনলোড হয়েছে।") + (saved ? " " + L("A copy is saved to your profile.", "একটি কপি আপনার প্রোফাইলে সেভ হয়েছে।") : " " + L("(Could not save to your profile this time.)", "(এইবার প্রোফাইলে সেভ করা যায়নি।)")), saved ? "ok" : "err");
    });
  }
  function doPrint(saved) {
    var old = document.title; document.title = (state.business.name || "Letterhead").trim() + " - Letterhead";
    msg(L("Choose “Save as PDF” in the print window.", "প্রিন্ট উইন্ডোতে “Save as PDF” বেছে নিন।") + (saved ? " " + L("A copy is saved to your profile.", "একটি কপি আপনার প্রোফাইলে সেভ হয়েছে।") : " " + L("(Could not save to your profile this time.)", "(এইবার প্রোফাইলে সেভ করা যায়নি।)")), saved ? "ok" : "err");
    setTimeout(function () { window.print(); setTimeout(function () { document.title = old; }, 800); }, 60);
  }
  function doSaveFile(saved) {
    var blob = new Blob([JSON.stringify(state)], { type: "application/json" });
    downloadBlob(blob, fileSlug() + "-shunchi-letterhead.json");
    msg(L("Saved. Open this file here later to continue.", "সেভ হয়েছে। পরে এই ফাইল এখানে খুলে কাজ চালিয়ে যেতে পারবেন।") + (saved ? " " + L("A copy is also in your profile.", "একটি কপি আপনার প্রোফাইলেও আছে।") : ""), "ok");
  }

  /* ---------------------------------------------------------------- login gate + profile copy + autosave
     Downloading (PNG, PDF, or file) needs a free SHUNCHi login. The
     letterhead is then kept in the person's profile
     (users/<uid>/appdata/letterhead) so it can be opened again from any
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
      ? bi("You are logged in. Your letterhead is saved to your profile when you download.", "আপনি লগইন করা আছেন। ডাউনলোড করলে লেটারহেড আপনার প্রোফাইলে সেভ থাকবে।")
      : bi("Free login needed to download. Your letterhead is then saved to your profile.", "ডাউনলোড করতে ফ্রি লগইন লাগবে। এরপর লেটারহেড আপনার প্রোফাইলে সেভ থাকবে।");
    updateStatus();
    checkSaved();
  }
  var savedChecked = false;
  function checkSaved() {
    var box = $("#cvb-saved"); if (!box) return;
    var a = A(); if (!a || !a.user || !isEmpty() || savedChecked) { box.hidden = true; return; }
    savedChecked = true;
    a.getAppData("letterhead").then(function (data) {
      if (!data || !data.business || !(data.business.name || (data.letter && data.letter.subject))) { box.hidden = true; return; }
      box.hidden = false;
      box.innerHTML = '<span>' + bi("Your saved letterhead was found in your profile", "আপনার প্রোফাইলে সেভ করা লেটারহেড পাওয়া গেছে") + (data.business.name ? ": <b>" + esc(data.business.name) + "</b>" : "") + '</span><button type="button" class="btn btn-primary btn-sm" data-act="loadprofile">' + L("Open it", "খুলুন") + "</button>";
    }, function () { box.hidden = true; });
  }
  function toProfile() {
    var a = A(); if (!a || !a.user) return Promise.reject(new Error("signed-out"));
    var data = JSON.parse(JSON.stringify(state));
    return a.saveAppData("letterhead", data);
  }
  function fromProfile() {
    var a = A(); if (!a || !a.user) return;
    a.getAppData("letterhead").then(function (data) {
      if (!data) { msg(L("No saved letterhead in your profile yet.", "প্রোফাইলে এখনো কোনো লেটারহেড সেভ নেই।"), "err"); return; }
      var keep = { theme: state.theme, color: state.color, font: state.font, fs: state.fs, size: state.size };
      state = clean(data); for (var k in keep) state[k] = keep[k];
      save(); closeDrawer(); go(1); renderSheet();
      var b = $("#cvb-saved"); if (b) b.hidden = true;
    }, function () { msg(L("Could not open it. Check your internet and try again.", "খোলা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।"), "err"); });
  }
  var waiting = false;
  function needLogin() {
    msg(L("Please log in or sign up (free) to download. Your letterhead will be saved to your profile.", "ডাউনলোড করতে লগইন বা সাইন আপ করুন (ফ্রি)। লেটারহেড আপনার প্রোফাইলে সেভ থাকবে।"), "err");
    flushSave();
    var a = A(); if (a && a.open) a.open("login");
    waiting = true;
  }
  function withLogin(kind) {
    if (kind !== "file" && !(state.business.name || "").trim()) { msg(L("Please add your business name first (Business).", "আগে আপনার ব্যবসার নাম দিন (ব্যবসা)।"), "err"); return; }
    flushSave();
    msg(L("Checking your login…", "লগইন দেখা হচ্ছে…"), "");
    authReady().then(function (a) {
      if (!a) { msg(L("Login could not be loaded. Reload the page and try again.", "লগইন লোড হয়নি। পেজ রিলোড করে আবার চেষ্টা করুন।"), "err"); return; }
      setLock();
      if (!a.user) { needLogin(); return; }
      toProfile().then(function () { return true; }, function (e) { return false; }).then(function (saved) {
        if (kind === "png") doPng(saved);
        else if (kind === "pdf") doPrint(saved);
        else doSaveFile(saved);
      });
    });
  }
  function downloadPng() { withLogin("png"); }
  function printSheet() { withLogin("pdf"); }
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
    fr.onload = function () { try { state = clean(JSON.parse(fr.result)); closeDrawer(); changed(true); msg(L("File opened.", "ফাইল খোলা হয়েছে।"), "ok"); } catch (e) { msg(L("That is not a SHUNCHi letterhead file.", "এটি SHUNCHi লেটারহেড ফাইল নয়।"), "err"); } };
    fr.readAsText(file);
  }

  /* ---- persistent header, mobile action bar, deep link ---- */
  function renderHead() {
    var panel = $("#cvb-top"); if (!panel || panel.querySelector(".cvb-head")) return;
    var h = document.createElement("div"); h.className = "cvb-head";
    h.innerHTML = '<span class="cvb-head-t">' + bi("Letterhead Maker", "লেটারহেড মেকার") + '</span><button type="button" class="btn btn-primary cvb-head-dl" data-act="pdf">' + bi("Download PDF", "PDF ডাউনলোড") + "</button>";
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
  /* ?section=business opens the tool with that section's drawer open. */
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
  renderHead(); renderMbar(); renderTabs(); renderBody(); renderSheet(); watchAuth(); deepLink();
  new MutationObserver(function () { renderBody(true); renderSheet(); if (drawerSec) renderDrawer(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  window.__letterhead = { state: function () { return state; }, go: go, render: renderSheet, clean: clean, buildLetterheadSVG: buildLetterheadSVG };
})();
