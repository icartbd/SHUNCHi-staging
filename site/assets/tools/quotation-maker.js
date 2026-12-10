/* SHUNCHi Quotation Maker. FlowCV-style editor, same architecture as the
   Cover Letter Builder: Overview / Content / Customize / Writing help.
   Everything runs in the browser; nothing is uploaded except the profile copy
   saved on download (see the login gate below). Loaded only by
   apps/quotation-maker.html. Data model v1: seller, buyer, line items,
   totals (subtotal, discount, VAT, grand total), validity, terms, signature.
   The editor column is only 520px wide, so line items are edited as entry
   rows + drawer (the CV pattern) — the full items table renders ONLY in the
   wide A4 preview, never in the editor pane. */
(function () {
  "use strict";
  var KEY = "shunchi-quotation-v1";
  var PROFILE_KEY = "quotation-maker";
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
  var FS = { s: "12px", m: "13px", l: "14px" };
  var WEAK_WORDS = ["good", "hardworking", "responsible for", "helped", "various", "etc", "very", "really", "worked on", "did", "nice", "great", "a lot", "many", "things", "stuff", "just"];
  var VAT_OPTIONS = [["0", "0% — No VAT", "০% — ভ্যাট নেই"], ["5", "5%", "৫%"], ["7.5", "7.5%", "৭.৫%"], ["10", "10%", "১০%"], ["15", "15%", "১৫%"], ["custom", "Custom rate…", "নিজের হার…"]];
  var CURRENCIES = [["BDT", "BDT ৳ — Taka", "বিডিটি ৳ — টাকা"], ["USD", "USD $ — Dollar", "ইউএসডি $ — ডলার"]];
  var MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var MONTHS_EN_S = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var MONTHS_BN = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];

  /* Section registry — single source of truth. Order is quotation order. */
  var SECTIONS = [
    { id: "seller", en: "Seller", bn: "বিক্রেতা", icon: "◉" },
    { id: "buyer", en: "Buyer", bn: "ক্রেতা", icon: "✉" },
    { id: "items", en: "Line items", bn: "আইটেম", icon: "▣" },
    { id: "totals", en: "Totals", bn: "মোট হিসাব", icon: "∑" },
    { id: "validity", en: "Validity", bn: "মেয়াদ", icon: "▤" },
    { id: "terms", en: "Terms & conditions", bn: "শর্তাবলি", icon: "≡" },
    { id: "signature", en: "Signature", bn: "স্বাক্ষর", icon: "✎" }
  ];
  function secDef(id) { for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i].id === id) return SECTIONS[i]; return SECTIONS[0]; }

  /* ---------------------------------------------------------------- dates + money */
  var testToday = null; /* set by window.__quotation.setToday in tests only */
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
  function daysBetween(a, b) {
    var ma = /^(\d{4})-(\d{2})-(\d{2})$/.exec(a || ""), mb = /^(\d{4})-(\d{2})-(\d{2})$/.exec(b || "");
    if (!ma || !mb) return null;
    var da = new Date(+ma[1], +ma[2] - 1, +ma[3]), db = new Date(+mb[1], +mb[2] - 1, +mb[3]);
    return Math.round((db - da) / 86400000);
  }
  function isISO(v) { return /^\d{4}-\d{2}-\d{2}$/.test(v || ""); }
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
  function num(v) { var n = parseFloat(v); return isNaN(n) ? 0 : n; }
  function round2(n) { return Math.round(n * 100) / 100; }
  function curSymbol() { return state.currency === "USD" ? "$" : "৳"; }
  function money(n, cur) {
    var sym = cur === "USD" ? "$" : (cur === "BDT" ? "৳" : curSymbol());
    var fixed = round2(n).toFixed(2);
    var parts = fixed.split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return sym + parts.join(".");
  }
  function moneyPlain(n) { return money(n, state.currency); }

  /* ---------------------------------------------------------------- state */
  function defaultTerms() {
    return [
      "This quotation is valid until the date shown above. After that, prices may change.",
      "50% advance payment on acceptance; the balance on delivery.",
      "Delivery within 7 working days of a confirmed order and advance payment.",
      "Prices include delivery inside Dhaka city. Delivery outside Dhaka is charged separately.",
      "Goods once sold are not returnable unless damaged on delivery."
    ];
  }
  function blank() {
    var t = todayISO();
    return { v: 1, tpl: "classic", color: COLORS[0], font: "sans", fs: "m", docLang: "en",
      currency: "BDT",
      seller: { name: "", address: "", phone: "", email: "" },
      buyer: { name: "", company: "", address: "", phone: "", email: "" },
      quoteNo: "QT-2026-001", date: t, validDays: 30, validUntil: addDays(t, 30),
      items: [],
      discountType: "pct", discount: 0, vatMode: "0", vatCustom: 0,
      terms: defaultTerms(),
      sign: { name: "", title: "", show: true },
      secShow: { seller: true, buyer: true, items: true, totals: true, validity: true, terms: true, signature: true } };
  }
  function s(v, n) { return typeof v === "string" ? v.slice(0, n || 400) : (typeof v === "number" ? String(v) : ""); }
  function enumOf(v, list2, def) { return list2.indexOf(v) >= 0 ? v : def; }
  function cleanItem(x) {
    x = (x && typeof x === "object") ? x : {};
    return { desc: s(x.desc, 200), qty: Math.max(0, num(x.qty)), unit: s(x.unit, 30) || "pcs",
      rate: Math.max(0, num(x.rate)), show: x.show !== false };
  }
  function clean(o) {                       /* rebuilds a full, safe v1 state from anything loaded */
    var b = blank(); o = (o && typeof o === "object") ? o : {};
    var sl = o.seller || {}, by = o.buyer || {}, sg = o.sign || {};
    b.tpl = TEMPLATES.some(function (t) { return t.id === o.tpl; }) ? o.tpl : "classic";
    b.color = /^#[0-9a-f]{6}$/i.test(o.color || "") ? o.color : COLORS[0];
    b.font = FONTS[o.font] ? o.font : "sans";
    b.fs = ["s", "m", "l"].indexOf(o.fs) >= 0 ? o.fs : "m";
    b.docLang = o.docLang === "bn" ? "bn" : "en";
    b.currency = o.currency === "USD" ? "USD" : "BDT";
    b.seller = { name: s(sl.name, 120), address: s(sl.address, 300), phone: s(sl.phone, 40), email: s(sl.email, 120) };
    b.buyer = { name: s(by.name, 120), company: s(by.company, 120), address: s(by.address, 300), phone: s(by.phone, 40), email: s(by.email, 120) };
    b.quoteNo = s(o.quoteNo, 40) || "QT-2026-001";
    b.date = isISO(o.date) ? o.date : todayISO();
    b.validDays = Math.max(1, Math.min(365, parseInt(o.validDays, 10) || 30));
    b.validUntil = isISO(o.validUntil) ? o.validUntil : addDays(b.date, b.validDays);
    if (Array.isArray(o.items)) b.items = o.items.slice(0, 50).map(cleanItem);
    b.discountType = o.discountType === "amount" ? "amount" : "pct";
    b.discount = Math.max(0, num(o.discount));
    b.vatMode = VAT_OPTIONS.some(function (x) { return x[0] === o.vatMode; }) ? o.vatMode : "0";
    b.vatCustom = Math.max(0, Math.min(100, num(o.vatCustom)));
    if (Array.isArray(o.terms)) b.terms = o.terms.slice(0, 20).map(function (t) { return s(t, 500); }).filter(function (t) { return t.trim(); });
    b.sign = { name: s(sg.name, 80), title: s(sg.title, 120), show: sg.show !== false };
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

  /* One fictional business, Rahim Traders, across all four presets. Each preset
     is one coherent quotation: buyer, items, discount and VAT all match. */
  var SELLER = { name: "Rahim Traders", address: "Shop 12, New Market, Dhaka 1205", phone: "01700-000000", email: "rahim@rahimtraders.example" };
  function PRESETS() {
    var t = todayISO();
    return {
      product: {
        seller: SELLER,
        buyer: { name: "Karim Ahmed", company: "Karim Store", address: "House 12, Road 5, Dhanmondi, Dhaka", phone: "01800-000001", email: "karim@example.com" },
        quoteNo: "QT-2026-0142", date: t, validDays: 30, validUntil: addDays(t, 30),
        items: [
          { desc: "Miniket Rice (50 kg bag)", qty: 20, unit: "bag", rate: 2850, show: true },
          { desc: "Soybean Oil (5 L bottle)", qty: 24, unit: "bottle", rate: 720, show: true },
          { desc: "Sugar (50 kg bag)", qty: 10, unit: "bag", rate: 4200, show: true }
        ],
        discountType: "pct", discount: 5, vatMode: "5", vatCustom: 0,
        terms: defaultTerms(),
        sign: { name: "Rahim Uddin", title: "Owner, Rahim Traders", show: true }
      },
      service: {
        seller: SELLER,
        buyer: { name: "Nusrat Jahan", company: "Fresh Mart", address: "House 8, Road 11, Gulshan, Dhaka", phone: "01800-000002", email: "nusrat@example.com" },
        quoteNo: "QT-2026-0143", date: t, validDays: 30, validUntil: addDays(t, 30),
        items: [
          { desc: "Shop interior painting (per sq ft)", qty: 800, unit: "sq ft", rate: 45, show: true },
          { desc: "Signboard printing and fitting", qty: 1, unit: "job", rate: 12000, show: true },
          { desc: "Delivery and installation", qty: 1, unit: "job", rate: 3500, show: true }
        ],
        discountType: "pct", discount: 0, vatMode: "10", vatCustom: 0,
        terms: [
          "This quotation is valid until the date shown above. After that, prices may change.",
          "50% advance payment on acceptance; the balance on completion of the work.",
          "Work starts within 3 working days of advance payment and takes about 5 working days.",
          "Paint and materials are included. Any extra work requested later is charged separately.",
          "One free touch-up visit within 30 days of completion."
        ],
        sign: { name: "Rahim Uddin", title: "Owner, Rahim Traders", show: true }
      },
      wholesale: {
        seller: SELLER,
        buyer: { name: "Tanvir Rahman", company: "Delta Distribution Ltd.", address: "Motijheel Commercial Area, Dhaka", phone: "01800-000003", email: "tanvir@example.com" },
        quoteNo: "QT-2026-0144", date: t, validDays: 14, validUntil: addDays(t, 14),
        items: [
          { desc: "Atta (30 kg sack)", qty: 100, unit: "sack", rate: 1450, show: true },
          { desc: "Mustard Oil (16 L tin)", qty: 50, unit: "tin", rate: 5200, show: true },
          { desc: "Salt (25 kg bag)", qty: 200, unit: "bag", rate: 950, show: true }
        ],
        discountType: "pct", discount: 10, vatMode: "0", vatCustom: 0,
        terms: [
          "This quotation is valid for 14 days only. After that, wholesale prices may change.",
          "Full advance payment by bank transfer before dispatch.",
          "Delivery within 5 working days of payment, inside Dhaka city. Outside Dhaka, delivery is charged separately.",
          "Wholesale prices apply only to the quantities quoted. Smaller orders are charged at retail rates.",
          "Damaged goods reported within 48 hours of delivery are replaced free of charge."
        ],
        sign: { name: "Rahim Uddin", title: "Owner, Rahim Traders", show: true }
      },
      project: {
        seller: SELLER,
        buyer: { name: "Farhana Islam", company: "Green Leaf Retail", address: "House 4, Road 7, Banani, Dhaka", phone: "01800-000004", email: "farhana@example.com" },
        quoteNo: "QT-2026-0145", date: t, validDays: 30, validUntil: addDays(t, 30),
        items: [
          { desc: "Shop setup — shelving and racks", qty: 1, unit: "lot", rate: 85000, show: true },
          { desc: "POS system with printer", qty: 2, unit: "set", rate: 18500, show: true },
          { desc: "Staff training (2 days)", qty: 1, unit: "lot", rate: 8000, show: true }
        ],
        discountType: "pct", discount: 5, vatMode: "7.5", vatCustom: 0,
        terms: [
          "This quotation is valid until the date shown above. After that, prices may change.",
          "50% advance on acceptance, 40% on delivery of goods, 10% after training is complete.",
          "Delivery and fitting within 14 working days of advance payment.",
          "One year warranty on the POS hardware. Consumables are not covered.",
          "Any change in scope after acceptance is quoted separately."
        ],
        sign: { name: "Rahim Uddin", title: "Owner, Rahim Traders", show: true }
      }
    };
  }
  function applyPreset(kind) {
    var keep = { tpl: state.tpl, color: state.color, font: state.font, fs: state.fs, docLang: state.docLang, currency: state.currency };
    var p = PRESETS()[kind] || PRESETS().product;
    state = clean(p);
    for (var k in keep) state[k] = keep[k];
    state.date = todayISO();
    state.validUntil = addDays(state.date, state.validDays);
  }
  function sampleState() {
    var p = PRESETS().product;
    var x = clean(p);
    x.tpl = state.tpl; x.color = state.color; x.font = state.font; x.fs = state.fs; x.docLang = state.docLang; x.currency = state.currency;
    x.date = todayISO();
    x.validUntil = addDays(x.date, x.validDays);
    return x;
  }

  var state = blank();
  var step = 0; /* editor tab index: 0 Overview, 1 Content, 2 Customize, 3 Writing help */
  var collapsed = {}; /* section id -> true when collapsed in the Content tab */
  var focusSec = null; /* section id to open expanded when entering the Content tab */
  var drawerSec = null, drawerIdx = -1, pendingFocusK = null;

  /* ---------------------------------------------------------------- totals */
  function vatRate() {
    if (state.vatMode === "custom") return num(state.vatCustom);
    return num(state.vatMode);
  }
  function itemAmount(it) { return round2(num(it.qty) * num(it.rate)); }
  function totals(d) {
    d = d || state;
    var sub = 0;
    (d.items || []).forEach(function (it) { if (it.show !== false) sub += itemAmount(it); });
    sub = round2(sub);
    var disc = d.discountType === "amount" ? Math.min(sub, num(d.discount)) : round2(sub * num(d.discount) / 100);
    var taxable = round2(sub - disc);
    var rate = d.vatMode === "custom" ? num(d.vatCustom) : num(d.vatMode);
    var vat = round2(taxable * rate / 100);
    return { sub: sub, disc: disc, taxable: taxable, vatRate: rate, vat: vat, grand: round2(taxable + vat) };
  }
  function isEmpty() {
    var sl = state.seller, by = state.buyer;
    return !(sl.name || sl.address || sl.phone || sl.email ||
      by.name || by.company || by.address || by.phone || by.email ||
      state.items.length);
  }
  function getp(path) { if (!path) return undefined; var o = state; path.split(".").forEach(function (k) { o = o == null ? o : o[k]; }); return o; }
  function setp(path, val) {
    if (!path) return;
    var ks = path.split("."), o = state;
    for (var i = 0; i < ks.length - 1; i++) o = o[ks[i]];
    o[ks[ks.length - 1]] = val;
  }
  function rowTitle(secId, idx) {
    if (secId === "seller") return state.seller.name || L("Seller", "বিক্রেতা");
    if (secId === "buyer") return state.buyer.company || state.buyer.name || L("Buyer", "ক্রেতা");
    if (secId === "items") { var it = state.items[idx]; return it ? (it.desc || L("Item", "আইটেম")) : L("Line items", "আইটেম"); }
    if (secId === "totals") return L("Grand total", "সর্বমোট") + ": " + moneyPlain(totals().grand);
    if (secId === "validity") return state.validUntil ? fmtShort(state.validUntil) : L("Validity", "মেয়াদ");
    if (secId === "terms") { var t = state.terms[idx]; return t ? (t.slice(0, 60) + (t.length > 60 ? "…" : "")) : L("Terms & conditions", "শর্তাবলি"); }
    if (secId === "signature") return state.sign.name || L("Signature", "স্বাক্ষর");
    return "";
  }
  function secDone(id) {
    if (id === "seller") return !!(state.seller.name && (state.seller.phone || state.seller.email));
    if (id === "buyer") return !!(state.buyer.name || state.buyer.company);
    if (id === "items") return state.items.length > 0 && state.items.some(function (it) { return (it.desc || "").trim() && num(it.qty) > 0 && num(it.rate) > 0; });
    if (id === "totals") return totals().grand > 0;
    if (id === "validity") return !!(state.quoteNo.trim() && state.date && state.validUntil && state.validUntil > state.date);
    if (id === "terms") return state.terms.length > 0;
    if (id === "signature") return !!(state.sign.name || "").trim();
    return false;
  }
  function doneCount() { return SECTIONS.filter(function (sd) { return secDone(sd.id); }).length; }
  function wordCount(t) { t = String(t || "").trim(); return t ? t.split(/\s+/).length : 0; }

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
  function counter() { var c = $("#cvb-sc"); if (c) { c.textContent = state.items.length + " " + L(state.items.length === 1 ? "item" : "items", "টি আইটেম"); } }

  /* ---------------------------------------------------------------- overview tab */
  function overviewPane() {
    var done = doneCount(), tot = totals();
    var rows = SECTIONS.map(function (sd) {
      var ok = secDone(sd.id);
      var count;
      if (sd.id === "items") count = state.items.length ? state.items.length + " " + L(state.items.length === 1 ? "item" : "items", "টি আইটেম") : L("Empty", "খালি");
      else if (sd.id === "terms") count = state.terms.length ? state.terms.length + " " + L(state.terms.length === 1 ? "term" : "terms", "টি শর্ত") : L("Empty", "খালি");
      else if (sd.id === "totals") count = moneyPlain(tot.grand);
      else if (sd.id === "validity") count = state.validUntil ? L("Valid until ", "মেয়াদ ") + fmtShort(state.validUntil) : L("Empty", "খালি");
      else count = ok ? esc(rowTitle(sd.id)) : L("Empty", "খালি");
      return '<button type="button" class="cvb-ov-row' + (ok ? " done" : "") + '" data-act="ov-sec" data-sec="' + sd.id + '"><span class="cvb-ov-ic">' + (ok ? "✓" : sd.icon) + '</span><span class="cvb-ov-name">' + bi(sd.en, sd.bn) + '</span><span class="cvb-ov-count">' +
        count + '</span><span class="cvb-ov-state">' + (ok ? L("Done", "শেষ") : L("To do", "বাকি")) + '</span><span class="cvb-ov-chev">›</span></button>';
    }).join("");
    return '<img class="cvb-brand" src="../assets/shunchi-logo.png" alt="SHUNCHi" onerror="this.style.display=\'none\'">' +
      '<h2>' + bi("Overview", "সার্বিক") + '</h2><p class="cvb-tip">' + bi("See what is done and what is still missing, then jump straight to it.", "কী শেষ হয়েছে আর কী বাকি আছে দেখুন, তারপর সরাসরি সেখানে যান।") + "</p>" +
      '<div id="cvb-saved" class="cvb-saved" hidden></div>' +
      '<div class="cvb-ov-prog"><i style="width:' + Math.round(100 * done / SECTIONS.length) + '%"></i></div>' +
      '<div class="cvb-ov-stats"><div class="cvb-ov-stat"><b>' + done + " / " + SECTIONS.length + "</b><span>" + bi("Sections done", "সেকশন শেষ") + "</span></div>" +
      '<div class="cvb-ov-stat"><b>' + state.items.length + "</b><span>" + bi("Line items", "আইটেম") + "</span></div>" +
      '<div class="cvb-ov-stat"><b>' + esc(moneyPlain(tot.grand)) + "</b><span>" + bi("Grand total", "সর্বমোট") + "</span></div></div>" +
      '<div class="cvb-status" role="status"></div>' +
      '<div class="cvb-ov-list">' + rows + "</div>" +
      '<span class="cvb-lab">' + bi("Start from a preset", "প্রিসেট থেকে শুরু করুন") + '</span>' +
      '<div class="cvb-tools" style="margin-top:0;padding-top:0;border-top:0"><button type="button" data-act="preset" data-v="product">' + L("Product quote", "পণ্যের কোটেশন") + '</button><button type="button" data-act="preset" data-v="service">' + L("Service quote", "সেবার কোটেশন") + '</button><button type="button" data-act="preset" data-v="wholesale">' + L("Wholesale quote", "পাইকারি কোটেশন") + '</button><button type="button" data-act="preset" data-v="project">' + L("Project quote", "প্রজেক্ট কোটেশন") + "</button></div>" +
      '<div class="cvb-actions"><button type="button" class="btn btn-primary" data-act="pdf">' + bi("Download PDF", "PDF ডাউনলোড") + '</button>' +
      '<button type="button" class="btn btn-ghost" data-act="savefile">' + bi("Save to a file", "ফাইলে সেভ রাখুন") + "</button></div>" +
      '<div class="cvb-tools"><button type="button" data-act="loadfile">' + L("Open a saved file", "সেভ করা ফাইল খুলুন") + '</button><button type="button" data-act="sample">' + L("Fill with an example", "উদাহরণ দিয়ে ভরুন") + '</button><input type="file" id="cvb-file" accept="application/json,.json" hidden></div>' +
      '<button type="button" class="cvb-quiet" data-act="clear">' + L("Start over", "নতুন করে শুরু") + "</button>" +
      '<p class="cvb-msg" id="cvb-msg" role="status" aria-live="polite"></p>' +
      '<p class="cvb-priv">' + bi("Your quotation is built on this device. When you download it, a copy is saved to your SHUNCHi profile, so you can open it again any time from My account.", "কোটেশন আপনার ডিভাইসেই তৈরি হয়। ডাউনলোড করলে একটি কপি আপনার SHUNCHi প্রোফাইলে সেভ থাকে, যাতে আমার অ্যাকাউন্ট থেকে যেকোনো সময় আবার খুলতে পারেন।") + "</p>";
  }

  /* ---------------------------------------------------------------- content tab */
  function profileCard() {
    var sl = state.seller, nm = (sl.name || "").trim();
    var contact = [sl.phone, sl.email].filter(Boolean).join(" · ");
    var initials = nm ? nm.split(/\s+/).map(function (w) { return w.charAt(0); }).join("").slice(0, 2).toUpperCase() : "";
    return '<div class="cvb-profile"><div class="cvb-profile-img">' + esc(initials || "◉") + '</div>' +
      '<div class="cvb-profile-t"><b>' + esc(nm || L("Your business", "আপনার ব্যবসা")) + "</b><span>" + esc(contact || L("Add your business details", "আপনার ব্যবসার তথ্য যোগ করুন")) + "</span>" +
      (sl.address ? "<span>" + esc(sl.address) + "</span>" : "") + '</div>' +
      '<button type="button" class="cvb-profile-edit" data-act="open" data-sec="seller">' + L("Edit", "সম্পাদনা") + "</button></div>";
  }
  function contentPane() {
    var out = '<h2>' + bi("Content", "বিষয়বস্তু") + '</h2><p class="cvb-tip">' + bi("Tap a section to open it, then tap an entry to edit it. Line items are edited one by one — the full table shows only in the preview.", "সেকশন খুলতে ট্যাপ করুন, তারপর এন্ট্রিতে ট্যাপ করে সম্পাদনা করুন। আইটেম একটা একটা করে সম্পাদনা করা হয় — পুরো টেবিল শুধু প্রিভিউতে দেখায়।") + "</p>" + profileCard();
    SECTIONS.forEach(function (sd) {
      var open = focusSec === sd.id || !collapsed[sd.id];
      var hidden = state.secShow[sd.id] === false;
      var n = sd.id === "items" ? state.items.length : (sd.id === "terms" ? state.terms.length : (secDone(sd.id) ? 1 : 0));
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
    if (id === "seller" || id === "buyer" || id === "totals" || id === "validity" || id === "signature") {
      return '<button type="button" class="cvb-row" data-act="open" data-sec="' + id + '"><span class="cvb-row-t">' + esc(rowTitle(id)) + '</span><span class="cvb-row-e">' + L("Edit", "সম্পাদনা") + " →</span></button>";
    }
    if (id === "items") {
      var out = "";
      state.items.forEach(function (it, i) {
        out += '<div class="cvb-row' + (it.show === false ? " off" : "") + '" data-act="open-item" data-sec="items" data-i="' + i + '">' +
          '<span class="cvb-grip">⋮⋮</span>' +
          '<span class="cvb-row-t">' + esc(it.desc || L("Item", "আইটেম")) + "<small>" + esc(String(it.qty) + " " + it.unit + " × " + moneyPlain(num(it.rate)) + " = " + moneyPlain(itemAmount(it))) + "</small></span>" +
          '<span class="cvb-row-actions"><button type="button" class="cvb-eye' + (it.show === false ? " off" : "") + '" data-act="eye" data-i="' + i + '" aria-label="' + L("Show or hide", "দেখান বা লুকান") + '">' + (it.show === false ? "⊘" : "◉") + "</button></span></div>";
      });
      if (!state.items.length) out += '<p class="cvb-sec-empty">' + bi("No items yet. Add the first one below.", "এখনো কোনো আইটেম নেই। নিচে থেকে প্রথমটি যোগ করুন।") + "</p>";
      return out + '<button type="button" class="cvb-add" data-act="add-item">+ ' + L("Add an item", "আইটেম যোগ করুন") + "</button>";
    }
    if (id === "terms") {
      var tout = "";
      state.terms.forEach(function (t, i) {
        tout += '<div class="cvb-row" data-act="open-term" data-sec="terms" data-i="' + i + '">' +
          '<span class="cvb-row-t">' + esc(t) + "</span></div>";
      });
      if (!state.terms.length) tout += '<p class="cvb-sec-empty">' + bi("No terms yet. Add one below.", "এখনো কোনো শর্ত নেই। নিচে থেকে একটি যোগ করুন।") + "</p>";
      return tout + '<button type="button" class="cvb-add" data-act="add-term">+ ' + L("Add a term", "শর্ত যোগ করুন") + "</button>";
    }
    return "";
  }

  /* ---------------------------------------------------------------- customize tab */
  /* Real A4-ratio template miniature: the tool's own sheet renderer at
     small scale, sample content in the user's current colour/font.
     Falls back to the abstract thumb() if the render fails. */
  function miniFor(t) {
    try {
      var x = sampleState(); x.tpl = t.id;
      var h = buildQuote(x, false).replace(/ id="[^"]*"/g, "");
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
  function langName() {
    return state.docLang === "bn" ? bi("Bangla", "বাংলা") : bi("English", "ইংরেজি");
  }
  function curLabel() {
    for (var i = 0; i < CURRENCIES.length; i++) if (CURRENCIES[i][0] === state.currency) return bi(CURRENCIES[i][1], CURRENCIES[i][2]);
    return state.currency;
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
    var lg = [["en", "English"], ["bn", "বাংলা"]].map(function (x) { return '<button type="button" data-act="doclang" data-v="' + x[0] + '" aria-pressed="' + (state.docLang === x[0]) + '">' + x[1] + "</button>"; }).join("");
    var cur = CURRENCIES.map(function (x) { return '<button type="button" data-act="currency" data-v="' + x[0] + '" aria-pressed="' + (state.currency === x[0]) + '">' + bi(x[1], x[2]) + "</button>"; }).join("");
    return '<h2>' + bi("Customize", "সাজান") + '</h2><p class="cvb-tip">' + bi("Pick a template and colour, then save your quotation as a PDF.", "টেমপ্লেট ও রং বেছে নিন, তারপর কোটেশন PDF হিসেবে সেভ করুন।") + "</p>" +
      '<div class="cvb-grid">' +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Template", "টেমপ্লেট") + '</b><span class="cvb-sec-val">' + tplName() + '</span></div><div class="cvb-tpl">' + tp + "</div></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Colour", "রং") + '</b><span class="cvb-sec-val">' + colorLabel() + '</span></div><div class="cvb-sw">' + swHtml + "</div>" + extra + "</div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Font", "ফন্ট") + '</b><span class="cvb-sec-val">' + bi(FONTS[state.font].en, FONTS[state.font].bn) + '</span></div><div class="cvb-font">' + fs + "</div></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Text size", "লেখার আকার") + '</b><span class="cvb-sec-val">' + sizeName() + '</span></div><div class="cvb-size">' + sz + "</div></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Dates and labels in", "তারিখ ও লেবেলের ভাষা") + '</b><span class="cvb-sec-val">' + langName() + '</span></div><div class="cvb-seg">' + lg + "</div></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Currency", "মুদ্রা") + '</b><span class="cvb-sec-val">' + curLabel() + '</span></div><div class="cvb-seg">' + cur + "</div></div>" +
      '<div class="w2"><div class="cvb-actions"><button type="button" class="btn btn-primary" data-act="pdf">' + bi("Download PDF", "PDF ডাউনলোড") + "</button>" +
      '<button type="button" class="btn btn-ghost" data-act="savefile">' + bi("Save to a file", "ফাইলে সেভ রাখুন") + "</button></div>" +
      '<div class="cvb-status" role="status"></div>' +
      '<p class="cvb-lognote" id="cvb-lognote"></p>' +
      '<p class="cvb-msg" id="cvb-msg" role="status" aria-live="polite"></p>' +
      '<div class="cvb-howto">' + bi("In the print window choose “Save as PDF” as the printer and turn OFF “Headers and footers”. Your quotation is plain text inside, so it can be read and searched.", "প্রিন্ট উইন্ডোতে প্রিন্টার হিসেবে “Save as PDF” বেছে নিন এবং “Headers and footers” বন্ধ করুন। কোটেশনের লেখা সাধারণ টেক্সট হিসেবে থাকে, তাই সহজে পড়া ও খোঁজা যায়।") + "</div></div>" +
      '<div class="cvb-tools w2"><button type="button" data-act="loadfile">' + L("Open a saved file", "সেভ করা ফাইল খুলুন") + '</button><button type="button" data-act="sample">' + L("Fill with an example", "উদাহরণ দিয়ে ভরুন") + '</button><input type="file" id="cvb-file" accept="application/json,.json" hidden></div>' +
      '<button type="button" class="cvb-quiet w2" data-act="clear">' + L("Start over", "নতুন করে শুরু") + "</button>" +
      '<p class="cvb-priv w2">' + bi("Your quotation is built on this device. When you download it, a copy is saved to your SHUNCHi profile, so you can open it again any time from My account.", "কোটেশন আপনার ডিভাইসেই তৈরি হয়। ডাউনলোড করলে একটি কপি আপনার SHUNCHi প্রোফাইলে সেভ থাকে, যাতে আমার অ্যাকাউন্ট থেকে যেকোনো সময় আবার খুলতে পারেন।") + "</p></div>";
  }

  /* ---------------------------------------------------------------- Writing-help tab (simple on-device checks) */
  var helpWeakHits = null, helpLongHits = null;
  function checklist() {
    var tot = totals();
    var daysLeft = daysBetween(todayISO(), state.validUntil);
    return [
      { ok: !!(state.seller.name && (state.seller.phone || state.seller.email)), en: "Seller name and phone or email", bn: "বিক্রেতার নাম ও ফোন বা ইমেইল" },
      { ok: !!(state.buyer.name || state.buyer.company), en: "Buyer name or company", bn: "ক্রেতার নাম বা প্রতিষ্ঠান" },
      { ok: !!state.quoteNo.trim(), en: "Quotation number", bn: "কোটেশন নম্বর" },
      { ok: !!state.date, en: "Quotation date", bn: "কোটেশনের তারিখ" },
      { ok: !!(state.validUntil && state.validUntil > state.date), en: "Valid-until date is after the quotation date", bn: "মেয়াদের তারিখ কোটেশনের তারিখের পরে" },
      { ok: state.items.length > 0, en: "At least one line item", bn: "অন্তত একটি আইটেম" },
      { ok: state.items.length > 0 && state.items.every(function (it) { return (it.desc || "").trim() && num(it.qty) > 0 && num(it.rate) > 0; }), en: "Every item has a description, quantity and rate", bn: "প্রতিটি আইটেমে বিবরণ, পরিমাণ ও দর আছে" },
      { ok: tot.grand > 0, en: "Grand total is more than zero", bn: "সর্বমোট শূন্যের বেশি" },
      { ok: state.terms.length > 0, en: "At least one term or condition", bn: "অন্তত একটি শর্ত" },
      { ok: !!(state.sign.name || "").trim(), en: "Signature name", bn: "স্বাক্ষরকারীর নাম" },
      { ok: daysLeft !== null && daysLeft >= 0, en: "Quotation is still within its validity period", bn: "কোটেশন এখনো মেয়াদের মধ্যে আছে" }
    ];
  }
  function helpPane() {
    var list = checklist();
    var doneN = list.filter(function (c) { return c.ok; }).length;
    var checks = list.map(function (c) {
      return '<li class="cvb-ai-hit' + (c.ok ? " ok" : "") + '"><b>' + (c.ok ? "✓" : "✗") + "</b><span>" + bi(c.en, c.bn) + "</span></li>";
    }).join("");
    var weak = "";
    if (helpWeakHits) {
      weak = helpWeakHits.length ? helpWeakHits.map(function (h) {
        return '<button type="button" class="cvb-ai-hit" data-act="help-goto" data-i="' + h.i + '" data-k="items.' + h.i + '.desc">“' + esc(h.word) + '” — ' + esc(h.where) + "</button>";
      }).join("") : '<p class="cvb-ai-ok">' + bi("No weak words found in your item descriptions. Good.", "আইটেমের বিবরণে কোনো দুর্বল শব্দ পাওয়া যায়নি। ভালো।") + "</p>";
    }
    var lng = "";
    if (helpLongHits) {
      lng = helpLongHits.length ? helpLongHits.map(function (h) {
        return '<div class="cvb-ai-hit">“' + esc(h.text) + '” — ' + h.words + " " + L("words", "শব্দ") + " · " + esc(h.where) + "</div>";
      }).join("") : '<p class="cvb-ai-ok">' + bi("No item description is longer than 15 words.", "কোনো আইটেমের বিবরণ ১৫ শব্দের বেশি লম্বা নয়।") + "</p>";
    }
    var daysLeft = daysBetween(todayISO(), state.validUntil);
    var validNote = state.validUntil
      ? (daysLeft === null ? "" : daysLeft < 0 ? L("This quotation expired " + (-daysLeft) + " days ago. Send a new one with fresh prices.", "এই কোটেশনের মেয়াদ " + (-daysLeft) + " দিন আগে শেষ হয়েছে। নতুন দামে নতুন কোটেশন পাঠান।")
        : daysLeft === 0 ? L("This quotation expires today.", "এই কোটেশনের মেয়াদ আজ শেষ হচ্ছে।")
        : L("This quotation is valid for " + daysLeft + " more days.", "এই কোটেশন আরও " + daysLeft + " দিন বৈধ থাকবে।"))
      : L("Add a valid-until date first.", "আগে মেয়াদের তারিখ দিন।");
    return '<h2>' + bi("Writing help", "লেখার সাহায্য") + '</h2><p class="cvb-tip">' + bi("Simple checks that run on your device. Nothing is sent anywhere.", "সহজ যাচাই আপনার ডিভাইসেই চলে। কিছুই কোথাও পাঠানো হয় না।") + "</p>" +
      '<div class="cvb-ai"><h3>' + bi("Quotation checklist", "কোটেশনের চেকলিস্ট") + "</h3>" +
      '<p>' + bi("What a valid quotation needs. " + doneN + " of " + list.length + " are done.", "একটি বৈধ কোটেশনে যা যা থাকা দরকার। " + list.length + "টির মধ্যে " + doneN + "টি হয়েছে।") + '</p><ul class="cvb-ai-list">' + checks + "</ul></div>" +
      '<div class="cvb-ai"><h3>' + bi("Validity and terms", "মেয়াদ ও শর্ত") + "</h3>" +
      '<p>' + esc(validNote) + '</p><p>' + bi("30 days is the usual validity for a quotation; use 7–14 days when your costs move fast. Always state the payment terms (for example, 50% advance, balance on delivery), the delivery time, and what is not included in the price — the exclusions line prevents more disputes than any other.", "কোটেশনের সাধারণ মেয়াদ ৩০ দিন; দাম দ্রুত বদলালে ৭–১৪ দিন রাখুন। সবসময় পেমেন্টের শর্ত (যেমন ৫০% অগ্রিম, বাকি ডেলিভারিতে), ডেলিভারির সময়, আর দামে কী নেই তা লিখুন — কী নেই সেই লাইনটাই সবচেয়ে বেশি বিরোধ ঠেকায়।") + "</p></div>" +
      '<div class="cvb-ai"><h3>' + bi("Weak-word check", "দুর্বল শব্দ যাচাই") + "</h3>" +
      '<p>' + bi("Scans your item descriptions for vague words. Tap a hit to open that item.", "আইটেমের বিবরণে অস্পষ্ট শব্দ খোঁজে। কোনো ফলাফলে ট্যাপ করলে সেই আইটেমটি খুলবে।") + '</p>' +
      '<button type="button" class="btn btn-ghost" data-act="help-weak">' + bi("Check now", "এখনই যাচাই করুন") + "</button>" + weak + "</div>" +
      '<div class="cvb-ai"><h3>' + bi("Description length", "বিবরণের দৈর্ঘ্য") + "</h3>" +
      '<p>' + bi("Lists item descriptions longer than 15 words. A short, specific description is easier to compare — name the product, size and brand, then stop.", "১৫ শব্দের বেশি লম্বা আইটেমের বিবরণ দেখায়। ছোট ও নির্দিষ্ট বিবরণ তুলনা করতে সহজ — পণ্যের নাম, সাইজ আর ব্র্যান্ড লিখুন, তারপর থামুন।") + '</p>' +
      '<button type="button" class="btn btn-ghost" data-act="help-long">' + bi("Check now", "এখনই যাচাই করুন") + "</button>" + lng + "</div>";
  }
  function runHelpWeak() {
    var hits = [];
    state.items.forEach(function (it, i) {
      var low = String(it.desc || "").toLowerCase();
      WEAK_WORDS.forEach(function (w) { if (low.indexOf(w) >= 0) hits.push({ word: w, where: L("Item " + (i + 1) + ": " + (it.desc || ""), "আইটেম " + (i + 1) + ": " + (it.desc || "")), i: i }); });
    });
    helpWeakHits = hits; renderBody();
  }
  function runHelpLong() {
    var hits = [];
    state.items.forEach(function (it, i) {
      var t = String(it.desc || "").trim();
      if (wordCount(t) > 15) hits.push({ text: t.slice(0, 90) + (t.length > 90 ? "…" : ""), words: wordCount(t), where: L("Item " + (i + 1), "আইটেম " + (i + 1)) });
    });
    helpLongHits = hits; renderBody();
  }

  /* ---------------------------------------------------------------- form fields + drawer */
  function fld(path, en, bn, phEn, phBn, o) {
    o = o || {};
    var v = getp(path), tag, attrs = ' data-k="' + path + '"';
    if (o.ta) tag = '<textarea rows="' + (o.rows || 4) + '"' + attrs + ' placeholder="' + esc(L(phEn || "", phBn || "")) + '" maxlength="' + (o.max || 1500) + '">' + esc(v) + "</textarea>";
    else tag = '<input type="' + (o.type || "text") + '"' + attrs + ' value="' + esc(v) + '" placeholder="' + esc(L(phEn || "", phBn || "")) + '" maxlength="' + (o.max || 160) + '" autocomplete="off"' + (o.step ? ' step="' + o.step + '"' : "") + (o.min !== undefined ? ' min="' + o.min + '"' : "") + ">";
    return '<label class="cvb-f' + (o.w2 ? " w2" : "") + '"><span>' + bi(en, bn) + "</span>" + tag + (o.hint ? "<small>" + bi(o.hint[0], o.hint[1]) + "</small>" : "") + "</label>";
  }
  function selFld(path, en, bn, opts) {
    var v = getp(path);
    var o = opts.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (String(v) === String(x[0]) ? " selected" : "") + ">" + esc(L(x[1], x[2])) + "</option>"; }).join("");
    return '<label class="cvb-f"><span>' + bi(en, bn) + '</span><select data-k="' + path + '">' + o + "</select></label>";
  }
  function drawerFields(secId, idx) {
    if (secId === "seller") {
      return fld("seller.name", "Business name", "প্রতিষ্ঠানের নাম", "Rahim Traders", "রহিম ট্রেডার্স", { w2: true, max: 120 }) +
        fld("seller.address", "Address", "ঠিকানা", "Shop 12, New Market, Dhaka 1205", "দোকান ১২, নিউ মার্কেট, ঢাকা ১২০৫", { w2: true, ta: true, rows: 2, max: 300 }) +
        fld("seller.phone", "Phone", "ফোন", "01700-000000", "০১৭০০-০০০০০০", { type: "tel", max: 40 }) +
        fld("seller.email", "Email", "ইমেইল", "name@example.com", "name@example.com", { type: "email" });
    }
    if (secId === "buyer") {
      return fld("buyer.name", "Contact person", "যোগাযোগের ব্যক্তি", "Karim Ahmed", "করিম আহমেদ", { w2: true, max: 120 }) +
        fld("buyer.company", "Company / shop", "প্রতিষ্ঠান / দোকান", "Karim Store", "করিম স্টোর", { w2: true, max: 120 }) +
        fld("buyer.address", "Address", "ঠিকানা", "House 12, Road 5, Dhanmondi, Dhaka", "বাড়ি ১২, রোড ৫, ধানমন্ডি, ঢাকা", { w2: true, ta: true, rows: 2, max: 300 }) +
        fld("buyer.phone", "Phone", "ফোন", "01800-000000", "০১৮০০-০০০০০০", { type: "tel", max: 40 }) +
        fld("buyer.email", "Email", "ইমেইল", "name@example.com", "name@example.com", { type: "email" });
    }
    if (secId === "items") {
      var k = "items." + idx + ".";
      var it = state.items[idx] || { desc: "", qty: 1, unit: "pcs", rate: 0 };
      return fld(k + "desc", "Description", "বিবরণ", "Miniket Rice (50 kg bag)", "মিনিকেট চাল (৫০ কেজি বস্তা)", { w2: true, max: 200, hint: ["Name the product, size and brand — short and specific.", "পণ্যের নাম, সাইজ আর ব্র্যান্ড লিখুন — ছোট ও নির্দিষ্ট করে।"] }) +
        fld(k + "qty", "Quantity", "পরিমাণ", "20", "২০", { type: "number", step: "any", min: 0 }) +
        fld(k + "unit", "Unit", "একক", "bag", "বস্তা", { max: 30, hint: ["For example: pcs, bag, kg, sq ft, job, set, lot.", "যেমন: পিস, বস্তা, কেজি, বর্গফুট, জব, সেট, লট।"] }) +
        fld(k + "rate", "Rate (" + curSymbol() + ")", "দর (" + curSymbol() + ")", "2850", "২৮৫০", { type: "number", step: "any", min: 0 }) +
        '<div class="cvb-count w2" id="cvb-amt">' + L("Amount: ", "মোট: ") + esc(moneyPlain(itemAmount(it))) + "</div>";
    }
    if (secId === "totals") {
      var tot = totals();
      return selFld("discountType", "Discount type", "ছাড়ের ধরন", [["pct", "Percentage (%)", "শতকরা (%)"], ["amount", "Fixed amount", "নির্দিষ্ট টাকা"]]) +
        fld("discount", "Discount", "ছাড়", "5", "৫", { type: "number", step: "any", min: 0, hint: ["Shown as its own line, never hidden inside the price.", "আলাদা লাইন হিসেবে দেখায়, দামের ভেতরে লুকানো হয় না।"] }) +
        selFld("vatMode", "VAT", "ভ্যাট", VAT_OPTIONS) +
        (state.vatMode === "custom" ? fld("vatCustom", "Custom VAT rate (%)", "নিজের ভ্যাটের হার (%)", "7.5", "৭.৫", { type: "number", step: "any", min: 0 }) : "") +
        selFld("currency", "Currency", "মুদ্রা", CURRENCIES) +
        '<div class="cvb-count w2" id="cvb-totline">' + L("Subtotal ", "উপমোট ") + esc(moneyPlain(tot.sub)) + " · " + L("Grand total ", "সর্বমোট ") + esc(moneyPlain(tot.grand)) + "</div>";
    }
    if (secId === "validity") {
      return fld("quoteNo", "Quotation number", "কোটেশন নম্বর", "QT-2026-001", "QT-2026-001", { w2: true, max: 40 }) +
        fld("date", "Quotation date", "কোটেশনের তারিখ", "", "", { type: "date", w2: true, hint: ["Changing this moves the valid-until date by the same number of days.", "এটি বদলালে মেয়াদের তারিখও একই দিনসংখ্যায় এগিয়ে যাবে।"] }) +
        fld("validUntil", "Valid until", "মেয়াদ শেষ", "", "", { type: "date", w2: true, hint: ["The last day the prices on this quotation hold.", "এই কোটেশনের দাম এই তারিখ পর্যন্ত বহাল থাকবে।"] }) +
        fld("validDays", "Valid for (days)", "মেয়াদ (দিন)", "30", "৩০", { type: "number", step: "1", min: 1, hint: ["30 days is the usual validity. Changing this moves the valid-until date.", "৩০ দিন সাধারণ মেয়াদ। এটি বদলালে মেয়াদের তারিখ বদলে যাবে।"] });
    }
    if (secId === "terms") {
      return fld("terms." + idx, "Term", "শর্ত", "50% advance payment on acceptance; the balance on delivery.", "গৃহীত হলে ৫০% অগ্রিম; বাকি ডেলিভারিতে।", { w2: true, ta: true, rows: 4, max: 500, hint: ["One term per entry. Keep each term to one sentence.", "একটি এন্ট্রিতে একটি শর্ত। প্রতিটি শর্ত এক বাক্যে রাখুন।"] });
    }
    if (secId === "signature") {
      return fld("sign.name", "Signature name", "স্বাক্ষরকারীর নাম", "Rahim Uddin", "রহিম উদ্দিন", { w2: true, max: 80 }) +
        fld("sign.title", "Title", "পদবি", "Owner, Rahim Traders", "মালিক, রহিম ট্রেডার্স", { w2: true, max: 120 }) +
        '<label class="cvb-chk w2"><input type="checkbox" data-k="sign.show"' + (state.sign.show ? " checked" : "") + "> " + bi("Show the signature block on the quotation", "কোটেশনে স্বাক্ষরের অংশটি দেখান") + "</label>";
    }
    return "";
  }
  function openDrawer(secId, idx) {
    closeDrawer();
    drawerSec = secId;
    drawerIdx = (idx === undefined || idx === null) ? -1 : idx;
    var sd = secDef(secId);
    var title = secId === "items" ? rowTitle("items", idx) : (secId === "terms" ? rowTitle("terms", idx) : rowTitle(secId));
    var dr = document.createElement("div"); dr.className = "cvb-drawer"; dr.setAttribute("role", "dialog"); dr.setAttribute("aria-modal", "true");
    var delBtn = "";
    if (secId === "items" && idx >= 0) delBtn = '<button type="button" class="cvb-drawer-del" data-act="del-item" data-i="' + idx + '">' + L("Delete this item", "এই আইটেমটি মুছুন") + "</button>";
    if (secId === "terms" && idx >= 0) delBtn = '<button type="button" class="cvb-drawer-del" data-act="del-term" data-i="' + idx + '">' + L("Delete this term", "এই শর্তটি মুছুন") + "</button>";
    var move = "";
    if (secId === "items" && idx >= 0 && idx < state.items.length) {
      var n = state.items.length;
      move = '<div class="cvb-drawer-move"><button type="button" data-act="up" data-key="items" data-i="' + idx + '"' + (idx === 0 ? " disabled" : "") + ">↑ " + L("Move up", "উপরে নিন") + "</button>" +
        '<button type="button" data-act="down" data-key="items" data-i="' + idx + '"' + (idx === n - 1 ? " disabled" : "") + ">↓ " + L("Move down", "নিচে নিন") + "</button></div>";
    }
    if (secId === "terms" && idx >= 0 && idx < state.terms.length) {
      var n2 = state.terms.length;
      move = '<div class="cvb-drawer-move"><button type="button" data-act="up-term" data-key="terms" data-i="' + idx + '"' + (idx === 0 ? " disabled" : "") + ">↑ " + L("Move up", "উপরে নিন") + "</button>" +
        '<button type="button" data-act="down-term" data-key="terms" data-i="' + idx + '"' + (idx === n2 - 1 ? " disabled" : "") + ">↓ " + L("Move down", "নিচে নিন") + "</button></div>";
    }
    dr.innerHTML = '<div class="cvb-drawer-h"><button type="button" class="cvb-drawer-back" data-act="drawer-close">‹ ' + bi("Content", "বিষয়বস্তু") + '</button><div><span class="cvb-drawer-sec">' + bi(sd.en, sd.bn) + '</span><h3>' + esc(title) + '</h3></div>' +
      '<button type="button" class="cvb-drawer-x" data-act="drawer-close" aria-label="' + L("Close", "বন্ধ করুন") + '">✕</button></div>' +
      '<div class="cvb-drawer-body"><div class="cvb-grid">' + drawerFields(secId, idx) + "</div>" + move + delBtn + "</div>" +
      '<div class="cvb-drawer-bar"><button type="button" class="btn btn-ghost cvb-drawer-preview" data-act="view" data-v="preview">' + bi("Preview", "প্রিভিউ") + '</button><button type="button" class="btn btn-primary" data-act="drawer-done">' + L("Done", "শেষ") + "</button></div>";
    root.appendChild(dr);
    counter();
    if (pendingFocusK) { var f = dr.querySelector('[data-k="' + pendingFocusK + '"]'); pendingFocusK = null; if (f) f.focus(); }
  }
  function renderDrawer() { if (drawerSec) { var keep = drawerSec, ki = drawerIdx; closeDrawer(); openDrawer(keep, ki); } }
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
    var rows = '<rect x="8" y="34" width="44" height="1" fill="' + c + '"/><rect x="8" y="41" width="44" height="1" fill="' + c + '"/><rect x="8" y="48" width="44" height="1" fill="' + c + '"/><rect x="8" y="55" width="44" height="1" fill="' + c + '"/>';
    if (id === "modern") return base + '<rect width="60" height="20" rx="3" fill="' + a + '"/><rect x="8" y="7" width="24" height="4" rx="2" fill="#fff"/>' + l(28, 44) + rows + "</svg>";
    if (id === "minimal") return base + '<rect x="8" y="8" width="26" height="5" rx="2" fill="#111827"/>' + l(20, 44, "#111827").replace('height="3"', 'height="1"') + l(26, 40) + rows + "</svg>";
    if (id === "executive") return base + '<rect width="60" height="22" rx="3" fill="' + a + '"/><rect x="17" y="7" width="26" height="4" rx="2" fill="#fff"/><rect x="21" y="14" width="18" height="2" rx="1" fill="#fff" opacity=".8"/>' + l(30, 44) + rows + "</svg>";
    if (id === "bold") return base + '<rect x="0" y="6" width="60" height="18" fill="#E7EEFC"/><rect x="0" y="6" width="4" height="18" fill="' + a + '"/><rect x="9" y="11" width="28" height="5" rx="2" fill="' + a + '"/><rect x="9" y="19" width="22" height="2" rx="1" fill="' + c + '"/>' + l(30, 44) + rows + "</svg>";
    if (id === "elegant") return base + '<rect x="17" y="8" width="26" height="4" rx="2" fill="#1F2937"/><rect x="8" y="16" width="44" height="1" fill="' + a + '"/><rect x="8" y="18.5" width="44" height="1" fill="' + a + '"/>' + l(27, 44) + rows + "</svg>";
    if (id === "creative") return base + '<rect x="0" width="5" height="80" fill="' + a + '"/><rect x="11" y="8" width="26" height="5" rx="2" fill="' + a + '"/>' + l(20, 41) + rows + "</svg>";
    if (id === "compact") return base + '<rect x="8" y="8" width="24" height="5" rx="2" fill="' + a + '"/><rect x="8" y="17" width="44" height="2" fill="' + a + '"/>' + l(24, 44) + l(31, 40) + l(38, 44) + l(45, 36) + l(52, 44) + l(59, 40) + l(66, 36) + "</svg>";
    if (id === "formal") return base + '<rect x="14" y="8" width="32" height="5" rx="2" fill="' + a + '"/><rect x="8" y="18" width="44" height="1" fill="' + a + '"/><rect x="8" y="20.5" width="44" height="1" fill="' + a + '"/>' + l(28, 44) + rows + "</svg>";
    if (id === "banner") return base + '<rect width="60" height="24" rx="3" fill="' + a + '"/><circle cx="48" cy="12" r="6" fill="#fff" opacity=".7"/><rect x="8" y="9" width="26" height="5" rx="2" fill="#fff"/>' + '<rect x="8" y="32" width="26" height="3" rx="1.5" fill="' + c + '"/><rect x="8" y="39" width="22" height="3" rx="1.5" fill="' + c + '"/><rect x="8" y="46" width="26" height="3" rx="1.5" fill="' + c + '"/><rect x="40" y="32" width="12" height="3" rx="1.5" fill="' + a + '"/><rect x="40" y="39" width="12" height="3" rx="1.5" fill="' + c + '"/><rect x="40" y="46" width="12" height="3" rx="1.5" fill="' + c + '"/></svg>';
    return base + '<rect x="14" y="8" width="32" height="5" rx="2" fill="' + a + '"/><rect x="8" y="18" width="44" height="1.5" fill="' + a + '"/>' + l(26, 44) + rows + "</svg>";
  }

  /* ---------------------------------------------------------------- quotation rendering */
  function tint(hex, a) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; function m(x) { return Math.round(255 - (255 - x) * a); } return "rgb(" + m(r) + "," + m(g) + "," + m(b) + ")"; }
  function secOn(d, id) { return !d.secShow || d.secShow[id] !== false; }
  function fmtMoneyD(d, n) { var sym = d.currency === "USD" ? "$" : "৳"; var fixed = round2(n).toFixed(2); var parts = fixed.split("."); parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ","); return sym + parts.join("."); }

  function buildQuote(d, sample) {
    var lang = d.docLang, tot = totals(d);
    var head = "", meta = "", table = "", totBlock = "", validLine = "", termsHtml = "", signHtml = "";
    if (secOn(d, "seller")) {
      var sl = d.seller;
      var contact = [sl.address, sl.phone, sl.email].filter(Boolean).map(function (x) { return "<span>" + esc(x) + "</span>"; }).join("");
      head = '<header class="qt-hd"><div class="qt-seller"><h1>' + esc(sl.name || L("Your Business", "আপনার প্রতিষ্ঠান")) + "</h1>" +
        (contact ? '<div class="qt-ct">' + contact + "</div>" : "") + '</div>' +
        '<div class="qt-title"><span>' + esc(lang === "bn" ? "কোটেশন" : "QUOTATION") + "</span>" +
        '<div class="qt-no">' + esc(d.quoteNo || "") + "</div></div></header>";
    }
    var by = d.buyer;
    if (secOn(d, "buyer") && (by.name || by.company || by.address || by.phone || by.email)) {
      meta += '<div class="qt-party"><div class="qt-party-t">' + esc(lang === "bn" ? "প্রতি" : "To") + "</div>" +
        (by.company ? "<div><b>" + esc(by.company) + "</b></div>" : "") +
        (by.name ? "<div>" + esc(by.name) + "</div>" : "") +
        (by.address ? "<div>" + esc(by.address).replace(/\n/g, "<br>") + "</div>" : "") +
        (by.phone ? "<div>" + esc(by.phone) + "</div>" : "") +
        (by.email ? "<div>" + esc(by.email) + "</div>" : "") + "</div>";
    }
    if (secOn(d, "validity")) {
      meta += '<div class="qt-dates">' +
        '<div><span>' + esc(lang === "bn" ? "তারিখ" : "Date") + ": </span><b>" + esc(fmtDate(d.date, lang)) + "</b></div>" +
        '<div><span>' + esc(lang === "bn" ? "মেয়াদ শেষ" : "Valid until") + ": </span><b>" + esc(fmtDate(d.validUntil, lang)) + "</b></div></div>";
    }
    if (meta) meta = '<div class="qt-meta">' + meta + "</div>";
    if (secOn(d, "items")) {
      var rows = "";
      var vis = (d.items || []).filter(function (it) { return it.show !== false; });
      vis.forEach(function (it, i) {
        rows += "<tr><td>" + (i + 1) + "</td><td>" + esc(it.desc || "") + "</td><td>" + esc(String(it.qty)) + "</td><td>" + esc(it.unit || "") + "</td><td>" + esc(fmtMoneyD(d, num(it.rate))) + "</td><td>" + esc(fmtMoneyD(d, itemAmount(it))) + "</td></tr>";
      });
      if (!rows) rows = '<tr><td colspan="6" class="qt-empty">' + esc(L("No items yet — add items from the Content tab.", "এখনো কোনো আইটেম নেই — কন্টেন্ট ট্যাব থেকে আইটেম যোগ করুন।")) + "</td></tr>";
      table = '<table class="qt-table"><thead><tr><th>#</th><th>' + esc(lang === "bn" ? "বিবরণ" : "Description") + "</th><th>" + esc(lang === "bn" ? "পরিমাণ" : "Qty") + "</th><th>" + esc(lang === "bn" ? "একক" : "Unit") + "</th><th>" + esc(lang === "bn" ? "দর" : "Rate") + "</th><th>" + esc(lang === "bn" ? "মোট" : "Amount") + "</th></tr></thead><tbody>" + rows + "</tbody></table>";
    }
    if (secOn(d, "totals")) {
      var discLabel = d.discountType === "amount"
        ? esc(lang === "bn" ? "ছাড়" : "Discount")
        : esc((lang === "bn" ? "ছাড় (" : "Discount (") + num(d.discount) + "%)");
      totBlock = '<div class="qt-totals">' +
        '<div><span>' + esc(lang === "bn" ? "উপমোট" : "Subtotal") + "</span><b>" + esc(fmtMoneyD(d, tot.sub)) + "</b></div>" +
        (tot.disc > 0 ? '<div><span>' + discLabel + "</span><b>− " + esc(fmtMoneyD(d, tot.disc)) + "</b></div>" : "") +
        (tot.vat > 0 ? '<div><span>' + esc((lang === "bn" ? "ভ্যাট (" : "VAT (") + tot.vatRate + "%)") + "</span><b>" + esc(fmtMoneyD(d, tot.vat)) + "</b></div>" : "") +
        '<div class="qt-grand"><span>' + esc(lang === "bn" ? "সর্বমোট" : "Grand total") + "</span><b>" + esc(fmtMoneyD(d, tot.grand)) + "</b></div></div>";
    }
    if (secOn(d, "validity") && d.validUntil) {
      var days = daysBetween(d.date, d.validUntil);
      validLine = '<p class="qt-valid">' + esc((lang === "bn" ? "এই কোটেশন " : "This quotation is valid until ") + fmtDate(d.validUntil, lang) + (lang === "bn" ? " পর্যন্ত বৈধ।" : ".")) +
        (days !== null && days > 0 ? " " + esc(lang === "bn" ? "(" + days + " দিনের জন্য বৈধ।)" : "(Valid for " + days + " days from the quotation date.)") : "") + "</p>";
    }
    if (secOn(d, "terms") && (d.terms || []).length) {
      termsHtml = '<div class="qt-terms"><h3>' + esc(lang === "bn" ? "শর্তাবলি" : "Terms & conditions") + "</h3><ol>" +
        d.terms.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ol></div>";
    }
    if (secOn(d, "signature") && d.sign.show) {
      signHtml = '<div class="qt-sign"><div>' + esc(lang === "bn" ? "পক্ষে" : "For") + " " + esc(d.seller.name || "") + '</div><div class="qt-sign-line"></div>' +
        '<div class="qt-sign-name">' + esc(d.sign.name || "") + "</div>" +
        (d.sign.title ? '<div class="qt-sign-title">' + esc(d.sign.title) + "</div>" : "") + "</div>";
    }
    var cls = "qt t-" + d.tpl + (sample ? " sample" : "");
    return '<div id="cvb-sheet" class="' + cls + '" style="--c:' + d.color + ";--c-soft:" + tint(d.color, 0.12) + ";--fs:" + FS[d.fs] + ";--qtfont:" + FONTS[d.font].css + '">' +
      '<div class="qt-in">' + head + meta + table + totBlock + validLine + termsHtml + signHtml +
      '<p class="qt-foot">SHUNCHi · ' + esc(lang === "bn" ? "কোটেশন মেকার" : "Quotation Maker") + "</p></div></div>";
  }

  var sheetWrap = $("#cvb-scale"), stage = $("#cvb-stage"), pvNote = $("#cvb-pvnote");
  var raf = 0;
  function renderQuote() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(function () {
      var sample = isEmpty();
      sheetWrap.innerHTML = buildQuote(sample ? sampleState() : state, sample);
      pvNote.textContent = sample ? L("Example preview. Start typing to make it yours.", "এটি উদাহরণ। লিখতে শুরু করলেই আপনার কোটেশন দেখাবে।") : L("Live preview (A4)", "লাইভ প্রিভিউ (A4)");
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

  /* ---------------------------------------------------------------- events */
  function msg(t, kind) { var m = $("#cvb-msg"); if (m) { m.textContent = t || ""; m.className = "cvb-msg" + (kind ? " " + kind : ""); } }
  function syncValidity(k) {
    /* Keep date / valid-until / valid-for-days consistent, and update the
       other drawer fields in place so focus is never lost. */
    if (k === "date") { state.validUntil = addDays(state.date, num(state.validDays) || 30); }
    else if (k === "validDays") { state.validUntil = addDays(state.date, num(state.validDays) || 30); }
    else if (k === "validUntil") { var n = daysBetween(state.date, state.validUntil); if (n !== null && n >= 1) state.validDays = n; }
    var dr = document.querySelector(".cvb-drawer");
    if (dr) {
      [["date", state.date], ["validUntil", state.validUntil], ["validDays", String(state.validDays)]].forEach(function (pair) {
        var el = dr.querySelector('[data-k="' + pair[0] + '"]');
        if (el && el.value !== pair[1]) el.value = pair[1];
      });
    }
  }
  function onInput(e) {
    var t = e.target;
    if (t.id === "cvb-color-custom") { state.color = t.value; renderQuote(); return; }
    var k = t.getAttribute && t.getAttribute("data-k");
    if (!k) return;
    var val = t.type === "checkbox" ? t.checked : t.value;
    setp(k, val);
    if (k === "date" || k === "validDays" || k === "validUntil") syncValidity(k);
    if (drawerSec === "items" && (k.indexOf("qty") >= 0 || k.indexOf("rate") >= 0)) {
      var amt = $("#cvb-amt");
      if (amt && drawerIdx >= 0 && state.items[drawerIdx]) amt.textContent = L("Amount: ", "মোট: ") + moneyPlain(itemAmount(state.items[drawerIdx]));
    }
    if (drawerSec === "totals") {
      var tl = $("#cvb-totline"), tt = totals();
      if (tl) tl.textContent = L("Subtotal ", "উপমোট ") + moneyPlain(tt.sub) + " · " + L("Grand total ", "সর্বমোট ") + moneyPlain(tt.grand);
    }
    if (t.type === "checkbox" || t.tagName === "SELECT") { renderBody(true); if (drawerSec) renderDrawer(); }
    save(); scheduleAutosave(); renderQuote(); counter(); renderTabs();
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
    var idx = b.getAttribute("data-i") === null ? -1 : parseInt(b.getAttribute("data-i"), 10);
    if (act === "view") { closeDrawer(); setView(v); return; }
    if (act === "addcontent") { toggleAddSheet(); return; }
    if (act === "ov-sec") { closeAddSheet(); focusSec = sec; collapsed[sec] = false; go(1); return; }
    if (act === "collapse") { if (focusSec === sec) focusSec = null; collapsed[sec] = !collapsed[sec]; renderBody(); return; }
    if (act === "secEye") { state.secShow[sec] = state.secShow[sec] === false; changed(true); return; }
    if (act === "open") { openDrawer(sec, -1); return; }
    if (act === "open-item") { openDrawer("items", idx); return; }
    if (act === "open-term") { openDrawer("terms", idx); return; }
    if (act === "add-item") {
      state.items.push({ desc: "", qty: 1, unit: "pcs", rate: 0, show: true });
      changed(true); openDrawer("items", state.items.length - 1); return;
    }
    if (act === "add-term") {
      state.terms.push("");
      changed(true); openDrawer("terms", state.terms.length - 1); return;
    }
    if (act === "del-item") {
      if (idx >= 0 && idx < state.items.length) { state.items.splice(idx, 1); closeDrawer(); changed(true); }
      return;
    }
    if (act === "del-term") {
      if (idx >= 0 && idx < state.terms.length) { state.terms.splice(idx, 1); closeDrawer(); changed(true); }
      return;
    }
    if (act === "eye") { state.items[idx].show = state.items[idx].show === false; changed(true); return; }
    if (act === "up" || act === "down") {
      var j = act === "up" ? idx - 1 : idx + 1;
      if (j >= 0 && j < state.items.length) { var tmp = state.items[idx]; state.items[idx] = state.items[j]; state.items[j] = tmp; changed(true); if (drawerSec === "items") { drawerIdx = j; renderDrawer(); } }
      return;
    }
    if (act === "up-term" || act === "down-term") {
      var j2 = act === "up-term" ? idx - 1 : idx + 1;
      if (j2 >= 0 && j2 < state.terms.length) { var tmp2 = state.terms[idx]; state.terms[idx] = state.terms[j2]; state.terms[j2] = tmp2; changed(true); if (drawerSec === "terms") { drawerIdx = j2; renderDrawer(); } }
      return;
    }
    if (act === "drawer-close" || act === "drawer-done") { closeDrawer(); changed(false); return; }
    if (act === "tpl") { state.tpl = v; changed(true); return; }
    if (act === "color") { state.color = v; changed(true); return; }
    if (act === "font") { state.font = v; changed(true); return; }
    if (act === "fs") { state.fs = v; changed(true); return; }
    if (act === "doclang") { state.docLang = v; changed(true); return; }
    if (act === "currency") { state.currency = v; changed(true); return; }
    if (act === "help-weak") { runHelpWeak(); return; }
    if (act === "help-long") { runHelpLong(); return; }
    if (act === "help-goto") { pendingFocusK = b.getAttribute("data-k"); openDrawer("items", idx); return; }
    if (act === "pdf") printQuote();
    else if (act === "savefile") saveFile();
    else if (act === "loadprofile") fromProfile();
    else if (act === "loadfile") { var f = $("#cvb-file"); if (f) f.click(); }
    else if (act === "sample") { applyPreset("product"); closeDrawer(); changed(true); }
    else if (act === "preset") { applyPreset(v); closeDrawer(); changed(true); }
    else if (act === "clear") { if (confirm(L("Delete everything you typed and start over?", "যা লিখেছেন সব মুছে নতুন করে শুরু করবেন?"))) { state = blank(); closeDrawer(); changed(true); } }
  });
  function changed(rebuild) { save(); scheduleAutosave(); if (rebuild) renderBody(); renderTabs(); renderQuote(); }

  /* ---------------------------------------------------------------- login gate + profile copy + autosave
     Downloading (PDF or file) needs a free SHUNCHi login. The quotation is then kept
     in the person's profile (users/<uid>/appdata/quotation-maker) so it can be opened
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
      ? bi("You are logged in. Your quotation is saved to your profile when you download.", "আপনি লগইন করা আছেন। ডাউনলোড করলে কোটেশন আপনার প্রোফাইলে সেভ থাকবে।")
      : bi("Free login needed to download. Your quotation is then saved to your profile.", "ডাউনলোড করতে ফ্রি লগইন লাগবে। এরপর কোটেশন আপনার প্রোফাইলে সেভ থাকবে।");
    updateStatus();
    checkSaved();
  }
  var savedChecked = false;
  function checkSaved() {
    var box = $("#cvb-saved"); if (!box) return;
    var a = A(); if (!a || !a.user || !isEmpty() || savedChecked) { box.hidden = true; return; }
    savedChecked = true;
    a.getAppData(PROFILE_KEY).then(function (data) {
      if (!data || !data.seller || !(data.seller.name || (data.items && data.items.length))) { box.hidden = true; return; }
      box.hidden = false;
      box.innerHTML = '<span>' + bi("Your saved quotation was found in your profile", "আপনার প্রোফাইলে সেভ করা কোটেশন পাওয়া গেছে") + (data.seller.name ? ": <b>" + esc(data.seller.name) + "</b>" : "") + '</span><button type="button" class="btn btn-primary btn-sm" data-act="loadprofile">' + L("Open it", "খুলুন") + "</button>";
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
      if (!data) { msg(L("No saved quotation in your profile yet.", "প্রোফাইলে এখনো কোনো কোটেশন সেভ নেই।"), "err"); return; }
      var keep = { tpl: state.tpl, color: state.color, font: state.font, fs: state.fs, docLang: state.docLang, currency: state.currency };
      state = clean(data); for (var k in keep) state[k] = keep[k];
      save(); closeDrawer(); go(1); renderQuote();
      var b = $("#cvb-saved"); if (b) b.hidden = true;
    }, function () { msg(L("Could not open it. Check your internet and try again.", "খোলা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।"), "err"); });
  }
  var waiting = false;
  function needLogin() {
    msg(L("Please log in or sign up (free) to download. Your quotation will be saved to your profile.", "ডাউনলোড করতে লগইন বা সাইন আপ করুন (ফ্রি)। কোটেশন আপনার প্রোফাইলে সেভ থাকবে।"), "err");
    flushSave();
    var a = A(); if (a && a.open) a.open("login");
    waiting = true;
  }
  function withLogin(kind) {
    if (!state.seller.name.trim()) { msg(L("Please add your business name first (Seller).", "আগে আপনার প্রতিষ্ঠানের নাম দিন (বিক্রেতা)।"), "err"); return; }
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
  function printQuote() { withLogin("pdf"); }
  function saveFile() { withLogin("file"); }
  function doPrint(saved) {
    var old = document.title; document.title = state.seller.name.trim() + " - Quotation";
    msg(L("Choose “Save as PDF” in the print window.", "প্রিন্ট উইন্ডোতে “Save as PDF” বেছে নিন।") + (saved ? " " + L("A copy is saved to your profile.", "একটি কপি আপনার প্রোফাইলে সেভ হয়েছে।") : " " + L("(Could not save to your profile this time.)", "(এইবার প্রোফাইলে সেভ করা যায়নি।)")), saved ? "ok" : "err");
    setTimeout(function () { window.print(); setTimeout(function () { document.title = old; }, 800); }, 60);
  }
  function doSaveFile(saved) {
    var blob = new Blob([JSON.stringify(state)], { type: "application/json" }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = ((state.seller.name || "quotation").trim().replace(/[^\w\-]+/g, "-") || "quotation") + "-shunchi-quotation.json";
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
    fr.onload = function () { try { state = clean(JSON.parse(fr.result)); closeDrawer(); changed(true); msg(L("File opened.", "ফাইল খোলা হয়েছে।"), "ok"); } catch (e) { msg(L("That is not a SHUNCHi quotation file.", "এটি SHUNCHi কোটেশন ফাইল নয়।"), "err"); } };
    fr.readAsText(file);
  }

  /* ---- persistent header, mobile action bar, deep link ---- */
  function renderHead() {
    var panel = $("#cvb-top"); if (!panel || panel.querySelector(".cvb-head")) return;
    var h = document.createElement("div"); h.className = "cvb-head";
    h.innerHTML = '<span class="cvb-head-t">' + bi("Quotation Maker", "কোটেশন মেকার") + '</span><button type="button" class="btn btn-primary cvb-head-dl" data-act="pdf">' + bi("Download PDF", "PDF ডাউনলোড") + "</button>";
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
  /* ?section=items opens the tool with that section's drawer open. */
  function deepLink() {
    try {
      var q = new URLSearchParams(window.location.search);
      var sec = q.get("section");
      if (!sec) return;
      var sd = secDef(sec);
      if (!sd || sd.id !== sec) return;
      go(1);
      if (sec === "items" || sec === "terms") {
        var list = sec === "items" ? state.items : state.terms;
        if (list.length) openDrawer(sec, 0);
        else { focusSec = sec; collapsed[sec] = false; renderBody(); }
        return;
      }
      openDrawer(sec);
    } catch (e) {}
  }

  /* ---------------------------------------------------------------- start */
  load();
  renderHead(); renderMbar(); renderTabs(); renderBody(); renderQuote(); watchAuth(); deepLink();
  new MutationObserver(function () { renderBody(true); renderQuote(); if (drawerSec) renderDrawer(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  window.__quotation = { state: function () { return state; }, go: go, render: renderQuote, clean: clean, totals: totals, buildQuote: buildQuote, addDays: addDays, setToday: function (v) { testToday = v; } };
})();
