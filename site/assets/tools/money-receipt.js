/* SHUNCHi Money Receipt Maker. FlowCV-style editor, same architecture as the
   Cover Letter Builder: Overview / Content / Customize / Writing help.
   Everything runs in the browser; nothing is uploaded except the profile copy
   saved on download (see the login gate below). Loaded only by
   apps/money-receipt.html. Data model v1: 6 single-entry sections
   (payer, amount, method, purpose, meta, sign). The signature feature is the
   amount-in-words converter: correct English and Bangla words for any amount
   from 0 to 99,99,999, lakh/crore aware, with paisa/poisha after the decimal.
   All sample data is fictional: "Rahim Traders", Dhaka, run by Rahim Uddin. */
(function () {
  "use strict";
  var KEY = "shunchi-receipt-v1";
  var PROFILE_KEY = "money-receipt";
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
  var SIZES = { s: "12px", m: "13px", l: "14px" };
  var METHODS = [
    { id: "cash", en: "Cash", bn: "নগদ" },
    { id: "bkash", en: "bKash", bn: "বিকাশ" },
    { id: "nagad", en: "Nagad", bn: "নগদ" },
    { id: "bank", en: "Bank transfer", bn: "ব্যাংক ট্রান্সফার" },
    { id: "cheque", en: "Cheque", bn: "চেক" }
  ];
  function methodDef(id) { for (var i = 0; i < METHODS.length; i++) if (METHODS[i].id === id) return METHODS[i]; return METHODS[0]; }
  function methodLabel(id) { var d = methodDef(id); return L(d.en, d.bn); }
  function refLabel(id) {
    if (id === "cheque") return L("Cheque no.", "চেক নম্বর");
    if (id === "bank") return L("Transaction / reference no.", "লেনদেন / রেফারেন্স নম্বর");
    return L("Transaction ID", "লেনদেন আইডি");
  }
  var WEAK_WORDS = ["miscellaneous", "misc", "etc", "various", "things", "stuff", "other", "general", "sundry", "unknown"];
  var PURPOSE_EXAMPLES = [
    "Payment for 100 bags of cement, Invoice INV-104",
    "House rent for December 2026, Flat 3B",
    "Advance for 500 pcs of T-shirts, Order OT-77",
    "Loan repayment, instalment 3 of 12"
  ];
  var MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var MONTHS_BN = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];

  /* ---------------------------------------------------------------- amount in words */
  function parseAmount(v) {
    var n = parseFloat(String(v == null ? "" : v).replace(/[,\s৳]/g, ""));
    if (isNaN(n) || n < 0) return 0;
    return Math.round(n * 100) / 100;
  }
  /* Indian grouping: 1,00,000 — last three digits, then groups of two. */
  function fmtMoney(n) {
    n = parseAmount(n);
    var s = n.toFixed(2), parts = s.split("."), int = parts[0];
    var last3 = int.slice(-3), rest = int.slice(0, -3), grouped = last3;
    while (rest.length > 0) { grouped = rest.slice(-2) + "," + grouped; rest = rest.slice(0, -2); }
    return "৳" + grouped + (parts[1] === "00" ? "" : "." + parts[1]);
  }
  var EN_ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
    "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
  var EN_TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
  function enUnder100(n) {
    if (n < 20) return EN_ONES[n];
    var t = EN_TENS[Math.floor(n / 10)], o = n % 10;
    return o ? t + "-" + EN_ONES[o] : t;
  }
  function enUnder1000(n) {
    var h = Math.floor(n / 100), r = n % 100;
    if (!h) return enUnder100(n);
    return EN_ONES[h] + " hundred" + (r ? " and " + enUnder100(r) : "");
  }
  function enWordsInt(n) {
    if (!n) return "zero";
    var parts = [], c = Math.floor(n / 10000000);
    n %= 10000000;
    var l = Math.floor(n / 100000);
    n %= 100000;
    var th = Math.floor(n / 1000), rest = n % 1000;
    if (c) parts.push(enUnder100(c) + " crore");
    if (l) parts.push(enUnder100(l) + " lakh");
    if (th) parts.push(enUnder100(th) + " thousand");
    if (rest) parts.push(enUnder1000(rest));
    return parts.join(" ");
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function splitTaka(v) {
    var amt = parseAmount(v), taka = Math.floor(amt), paisa = Math.round((amt - taka) * 100);
    if (paisa === 100) { taka += 1; paisa = 0; }
    return { taka: taka, paisa: paisa };
  }
  function wordsEn(v) {
    var sp = splitTaka(v);
    var base = cap(enWordsInt(sp.taka)) + " taka";
    if (sp.paisa) base += " and " + enUnder100(sp.paisa) + " paisa";
    return base + " only";
  }
  var BN_NUM = ["শূন্য", "এক", "দুই", "তিন", "চার", "পাঁচ", "ছয়", "সাত", "আট", "নয়", "দশ",
    "এগারো", "বারো", "তেরো", "চৌদ্দ", "পনেরো", "ষোলো", "সতেরো", "আঠারো", "উনিশ", "বিশ",
    "একুশ", "বাইশ", "তেইশ", "চব্বিশ", "পঁচিশ", "ছাব্বিশ", "সাতাশ", "আঠাশ", "ঊনত্রিশ", "ত্রিশ",
    "একত্রিশ", "বত্রিশ", "তেত্রিশ", "চৌত্রিশ", "পঁয়ত্রিশ", "ছত্রিশ", "সাঁইত্রিশ", "আটত্রিশ", "ঊনচল্লিশ", "চল্লিশ",
    "একচল্লিশ", "বিয়াল্লিশ", "তেতাল্লিশ", "চুয়াল্লিশ", "পঁয়তাল্লিশ", "ছেচল্লিশ", "সাতচল্লিশ", "আটচল্লিশ", "ঊনপঞ্চাশ", "পঞ্চাশ",
    "একান্ন", "বাহান্ন", "তিপ্পান্ন", "চুয়ান্ন", "পঞ্চান্ন", "ছাপ্পান্ন", "সাতান্ন", "আটান্ন", "ঊনষাট", "ষাট",
    "একষট্টি", "বাষট্টি", "তেষট্টি", "চৌষট্টি", "পঁয়ষট্টি", "ছেষট্টি", "সাতষট্টি", "আটষট্টি", "ঊনসত্তর", "সত্তর",
    "একাত্তর", "বাহাত্তর", "তিয়াত্তর", "চুয়াত্তর", "পঁচাত্তর", "ছিয়াত্তর", "সাতাত্তর", "আটাত্তর", "ঊনআশি", "আশি",
    "একাশি", "বিরাশি", "তিরাশি", "চুরাশি", "পঁচাশি", "ছিয়াশি", "সাতাশি", "আটাশি", "ঊননব্বই", "নব্বই",
    "একানব্বই", "বিরানব্বই", "তিরানব্বই", "চুরানব্বই", "পঁচানব্বই", "ছিয়ানব্বই", "সাতানব্বই", "আটানব্বই", "নিরানব্বই"];
  var BN_HUND = ["", "একশত", "দুইশত", "তিনশত", "চারশত", "পাঁচশত", "ছয়শত", "সাতশত", "আটশত", "নয়শত"];
  function bnUnder1000(n) {
    var h = Math.floor(n / 100), r = n % 100;
    if (!h) return BN_NUM[n];
    return BN_HUND[h] + (r ? " " + BN_NUM[r] : "");
  }
  function bnWordsInt(n) {
    if (!n) return "শূন্য";
    var parts = [], c = Math.floor(n / 10000000);
    n %= 10000000;
    var l = Math.floor(n / 100000);
    n %= 100000;
    var th = Math.floor(n / 1000), rest = n % 1000;
    if (c) parts.push(BN_NUM[c] + " কোটি");
    if (l) parts.push(BN_NUM[l] + " লাখ");
    if (th) parts.push(BN_NUM[th] + " হাজার");
    if (rest) parts.push(bnUnder1000(rest));
    return parts.join(" ");
  }
  function wordsBn(v) {
    var sp = splitTaka(v);
    var base = bnWordsInt(sp.taka) + " টাকা";
    if (sp.paisa) base += " এবং " + BN_NUM[sp.paisa] + " পয়সা";
    return base + " মাত্র";
  }
  function wordsFor(v, lang) { return lang === "bn" ? wordsBn(v) : wordsEn(v); }
  function wordsLines() {
    return '<div class="cvb-words-row"><span>' + bi("In words (English)", "কথায় (ইংরেজি)") + '</span><b>' + esc(wordsEn(state.amount)) + "</b></div>" +
      '<div class="cvb-words-row"><span>' + bi("In words (Bangla)", "কথায় (বাংলা)") + '</span><b>' + esc(wordsBn(state.amount)) + "</b></div>";
  }

  /* ---------------------------------------------------------------- dates */
  function todayISO() {
    var d = new Date();
    function p(n) { return ("0" + n).slice(-2); }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }
  function nextReceiptNo() { return "R-" + new Date().getFullYear() + "-001"; }
  function bnDigits(s) { return String(s).replace(/[0-9]/g, function (d) { return "০১২৩৪৫৬৭৮৯"[+d]; }); }
  function fmtDate(iso, lang) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    if (!m) return "";
    var months = lang === "bn" ? MONTHS_BN : MONTHS_EN;
    var day = parseInt(m[3], 10), mon = months[parseInt(m[2], 10) - 1] || "";
    if (lang === "bn") return bnDigits(day) + " " + mon + " " + bnDigits(m[1]);
    return day + " " + mon + " " + m[1];
  }

  /* Section registry — single source of truth. Order is receipt order. */
  var SECTIONS = [
    { id: "payer", en: "Received from", bn: "যার কাছ থেকে পাওয়া গেছে", icon: "◉" },
    { id: "amount", en: "Amount", bn: "টাকার পরিমাণ", icon: "৳" },
    { id: "method", en: "Payment method", bn: "পেমেন্টের মাধ্যম", icon: "▣" },
    { id: "purpose", en: "Purpose", bn: "উদ্দেশ্য", icon: "≡" },
    { id: "meta", en: "Receipt no. & date", bn: "রসিদ নম্বর ও তারিখ", icon: "▤" },
    { id: "sign", en: "Received by", bn: "গ্রহণকারী", icon: "✎" }
  ];
  function secDef(id) { for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i].id === id) return SECTIONS[i]; return SECTIONS[0]; }
  function rowTitle(secId) {
    if (secId === "payer") return state.payer.name || L("Received from", "যার কাছ থেকে পাওয়া গেছে");
    if (secId === "amount") return parseAmount(state.amount) > 0 ? fmtMoney(state.amount) : L("Amount", "টাকার পরিমাণ");
    if (secId === "method") return methodLabel(state.method) + (state.ref ? " · " + state.ref : "");
    if (secId === "purpose") { var t = (state.purpose || "").trim(); return t ? t.slice(0, 60) + (t.length > 60 ? "…" : "") : L("Purpose", "উদ্দেশ্য"); }
    if (secId === "meta") return (state.receiptNo || "") + " · " + fmtDate(state.date, "en");
    if (secId === "sign") return state.sign.name || state.sign.business || L("Received by", "গ্রহণকারী");
    return "";
  }

  /* ---------------------------------------------------------------- state */
  function blank() {
    return { v: 1, tpl: "classic", color: COLORS[0], font: "sans", fs: "m",
      payer: { name: "", address: "", phone: "" },
      amount: "",
      method: "cash", ref: "",
      purpose: "",
      receiptNo: nextReceiptNo(), date: todayISO(), payKind: "full",
      sign: { business: "Rahim Traders", name: "Rahim Uddin", address: "House 12, Road 5, Dhanmondi, Dhaka", phone: "01700-000000" },
      secShow: { payer: true, amount: true, method: true, purpose: true, meta: true, sign: true } };
  }
  function s(v, n) { return typeof v === "string" ? v.slice(0, n || 400) : (typeof v === "number" ? String(v) : ""); }
  function enumOf(v, list2, def) { return list2.indexOf(v) >= 0 ? v : def; }
  function clean(o) {                       /* rebuilds a full, safe v1 state from anything loaded */
    var b = blank(); o = (o && typeof o === "object") ? o : {};
    var py = o.payer || {}, sg = o.sign || {};
    b.tpl = TEMPLATES.some(function (t) { return t.id === o.tpl; }) ? o.tpl : "classic";
    b.color = /^#[0-9a-f]{6}$/i.test(o.color || "") ? o.color : COLORS[0];
    b.font = FONTS[o.font] ? o.font : "sans";
    b.fs = ["s", "m", "l"].indexOf(o.fs) >= 0 ? o.fs : "m";
    b.payer = { name: py.name == null ? "" : s(py.name, 80), address: py.address == null ? "" : s(py.address, 300), phone: py.phone == null ? "" : s(py.phone, 40) };
    b.amount = s(o.amount, 16).replace(/[^0-9.]/g, "");
    b.method = enumOf(o.method, METHODS.map(function (m) { return m.id; }), "cash");
    b.ref = s(o.ref, 80);
    b.purpose = s(o.purpose, 500);
    b.receiptNo = s(o.receiptNo, 40) || nextReceiptNo();
    b.date = /^\d{4}-\d{2}-\d{2}$/.test(o.date || "") ? o.date : todayISO();
    b.payKind = o.payKind === "partial" ? "partial" : "full";
    b.sign = { business: sg.business == null ? b.sign.business : s(sg.business, 120), name: sg.name == null ? b.sign.name : s(sg.name, 80), address: sg.address == null ? b.sign.address : s(sg.address, 300), phone: sg.phone == null ? b.sign.phone : s(sg.phone, 40) };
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

  /* Five fictional receipts. One business, Rahim Traders, Dhaka, run by Rahim
     Uddin. Each preset is one coherent receipt: payer, amount, method, purpose
     and receipt number all match. */
  function PRESETS() {
    return {
      product: {
        payer: { name: "Karim Ahmed", address: "House 7, Road 3, Mirpur, Dhaka", phone: "01711-223344" },
        amount: "50000", method: "cash", ref: "", purpose: "Payment for 100 bags of cement, Invoice INV-104",
        receiptNo: "R-2026-001", payKind: "full"
      },
      service: {
        payer: { name: "Nusrat Jahan", address: "Flat 4B, Gulshan, Dhaka", phone: "01822-334455" },
        amount: "12500", method: "bkash", ref: "TRX9F8K2L1M", purpose: "Monthly website maintenance charge for December 2026",
        receiptNo: "R-2026-002", payKind: "full"
      },
      advance: {
        payer: { name: "Tanvir Rahman", address: "Motijheel Commercial Area, Dhaka", phone: "01933-445566" },
        amount: "125000", method: "bank", ref: "FT-2026-8812", purpose: "Advance for 500 pcs of T-shirts, Order OT-77",
        receiptNo: "R-2026-003", payKind: "partial"
      },
      rent: {
        payer: { name: "Farhana Islam", address: "Flat 3B, House 9, Banani, Dhaka", phone: "01644-556677" },
        amount: "25000", method: "nagad", ref: "NGD7H3K9P2Q", purpose: "House rent for December 2026, Flat 3B",
        receiptNo: "R-2026-004", payKind: "full"
      },
      loan: {
        payer: { name: "Abdul Karim", address: "Village Rampur, Savar, Dhaka", phone: "01555-667788" },
        amount: "100000", method: "cheque", ref: "CHQ-482913", purpose: "Loan repayment, instalment 3 of 12",
        receiptNo: "R-2026-005", payKind: "partial"
      }
    };
  }
  function applyPreset(kind) {
    var keep = { tpl: state.tpl, color: state.color, font: state.font, fs: state.fs };
    var p = PRESETS()[kind] || PRESETS().product;
    state = clean(p);
    for (var k in keep) state[k] = keep[k];
    state.date = todayISO();
  }
  function sampleState() {
    var p = PRESETS().product;
    var x = clean(p);
    x.tpl = state.tpl; x.color = state.color; x.font = state.font; x.fs = state.fs;
    x.date = todayISO();
    return x;
  }

  var state = blank();
  var step = 0; /* editor tab index: 0 Overview, 1 Content, 2 Customize, 3 Writing help */
  var collapsed = {}; /* section id -> true when collapsed in the Content tab */
  var focusSec = null; /* section id to open expanded when entering the Content tab */
  var drawerSec = null, pendingFocusK = null;

  function isEmpty() {
    var py = state.payer;
    return !(py.name || py.address || py.phone || parseAmount(state.amount) > 0 || state.purpose || state.ref);
  }
  function getp(path) { if (!path) return undefined; var o = state; path.split(".").forEach(function (k) { o = o == null ? o : o[k]; }); return o; }
  function setp(path, val) {
    if (!path) return;
    var ks = path.split("."), o = state;
    for (var i = 0; i < ks.length - 1; i++) o = o[ks[i]];
    o[ks[ks.length - 1]] = val;
  }
  function secDone(id) {
    if (id === "payer") return !!(state.payer.name || "").trim();
    if (id === "amount") return parseAmount(state.amount) > 0;
    if (id === "method") return state.method === "cash" || !!(state.ref || "").trim();
    if (id === "purpose") return !!(state.purpose || "").trim();
    if (id === "meta") return !!(state.receiptNo || "").trim() && !!state.date;
    if (id === "sign") return !!(state.sign.name || "").trim();
    return false;
  }
  function doneCount() { return SECTIONS.filter(function (sd) { return secDone(sd.id); }).length; }
  function wordCount(t) { t = String(t || "").trim(); return t ? t.split(/\s+/).length : 0; }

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
  function counter() { var c = $("#cvb-sc"); if (c) { var w = wordCount(state.purpose); c.textContent = w + " " + L("words", "শব্দ"); } }

  /* ---------------------------------------------------------------- overview tab */
  function overviewPane() {
    var done = doneCount(), amt = parseAmount(state.amount);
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
      '<div class="cvb-ov-stat"><b>' + (amt > 0 ? esc(fmtMoney(amt)) : "—") + "</b><span>" + bi("Amount", "টাকার পরিমাণ") + "</span></div>" +
      '<div class="cvb-ov-stat"><b>' + esc(methodLabel(state.method)) + "</b><span>" + bi("Payment method", "পেমেন্টের মাধ্যম") + "</span></div></div>" +
      '<div class="cvb-status" role="status"></div>' +
      '<div class="cvb-ov-list">' + rows + "</div>" +
      '<span class="cvb-lab">' + bi("Start from a preset", "প্রিসেট থেকে শুরু করুন") + '</span>' +
      '<div class="cvb-tools" style="margin-top:0;padding-top:0;border-top:0"><button type="button" data-act="preset" data-v="product">' + L("Product payment", "পণ্যের পেমেন্ট") + '</button><button type="button" data-act="preset" data-v="service">' + L("Service payment", "সেবার পেমেন্ট") + '</button><button type="button" data-act="preset" data-v="advance">' + L("Advance", "অগ্রিম") + '</button><button type="button" data-act="preset" data-v="rent">' + L("Rent", "ভাড়া") + '</button><button type="button" data-act="preset" data-v="loan">' + L("Loan repayment", "ঋণ পরিশোধ") + "</button></div>" +
      '<div class="cvb-actions"><button type="button" class="btn btn-primary" data-act="pdf">' + bi("Download PDF", "PDF ডাউনলোড") + '</button>' +
      '<button type="button" class="btn btn-ghost" data-act="savefile">' + bi("Save to a file", "ফাইলে সেভ রাখুন") + "</button></div>" +
      '<div class="cvb-tools"><button type="button" data-act="loadfile">' + L("Open a saved file", "সেভ করা ফাইল খুলুন") + '</button><button type="button" data-act="sample">' + L("Fill with an example", "উদাহরণ দিয়ে ভরুন") + '</button><input type="file" id="cvb-file" accept="application/json,.json" hidden></div>' +
      '<button type="button" class="cvb-quiet" data-act="clear">' + L("Start over", "নতুন করে শুরু") + "</button>" +
      '<p class="cvb-msg" id="cvb-msg" role="status" aria-live="polite"></p>' +
      '<p class="cvb-priv">' + bi("Your receipt is built on this device. When you download it, a copy is saved to your SHUNCHi profile, so you can open it again any time from My account.", "রসিদ আপনার ডিভাইসেই তৈরি হয়। ডাউনলোড করলে একটি কপি আপনার SHUNCHi প্রোফাইলে সেভ থাকে, যাতে আমার অ্যাকাউন্ট থেকে যেকোনো সময় আবার খুলতে পারেন।") + "</p>";
  }

  /* ---------------------------------------------------------------- content tab */
  function profileCard() {
    var sg = state.sign, nm = (sg.business || "").trim();
    var contact = [sg.phone, sg.address].filter(Boolean).join(" · ");
    var initials = nm ? nm.split(/\s+/).map(function (w) { return w.charAt(0); }).join("").slice(0, 2).toUpperCase() : "";
    return '<div class="cvb-profile"><div class="cvb-profile-img">' + esc(initials || "◉") + '</div>' +
      '<div class="cvb-profile-t"><b>' + esc(nm || L("Your business", "আপনার ব্যবসা")) + "</b><span>" + esc((sg.name || "") + (contact ? " · " + contact : "") || L("Add your business details", "আপনার ব্যবসার তথ্য যোগ করুন")) + "</span></div>" +
      '<button type="button" class="cvb-profile-edit" data-act="open" data-sec="sign">' + L("Edit", "সম্পাদনা") + "</button></div>";
  }
  function contentPane() {
    var out = '<h2>' + bi("Content", "বিষয়বস্তু") + '</h2><p class="cvb-tip">' + bi("Tap a section to open it and edit it. Use the eye to hide a section from the receipt.", "সেকশন খুলতে ট্যাপ করে সম্পাদনা করুন। চোখের চিহ্ন দিয়ে কোনো সেকশন রসিদ থেকে লুকাতে পারেন।") + "</p>" + profileCard();
    SECTIONS.forEach(function (sd) {
      var open = focusSec === sd.id || !collapsed[sd.id];
      var hidden = state.secShow[sd.id] === false;
      out += '<div class="cvb-sec' + (hidden ? " off" : "") + (secDone(sd.id) ? " done" : "") + '" data-sec="' + sd.id + '">' +
        '<div class="cvb-sec-h"><button type="button" class="cvb-ic" data-act="collapse" data-sec="' + sd.id + '" aria-label="' + L("Open or close", "খুলুন বা বন্ধ করুন") + '">' + (open ? "▾" : "▸") + "</button>" +
        '<button type="button" class="cvb-sec-t" data-act="collapse" data-sec="' + sd.id + '"><span class="cvb-sec-ic">' + sd.icon + '</span><span class="cvb-sec-name">' + bi(sd.en, sd.bn) + "</span>" +
        (secDone(sd.id) ? '<span class="cvb-sec-count">✓</span>' : "") + "</button>" +
        '<button type="button" class="cvb-sec-eye' + (hidden ? " off" : "") + '" data-act="secEye" data-sec="' + sd.id + '" aria-label="' + L("Show or hide this section", "এই সেকশন দেখান বা লুকান") + '" aria-pressed="' + (!hidden) + '">' + (hidden ? "⊘" : "◉") + "</button></div>";
      if (open) {
        out += '<div class="cvb-sec-body"><button type="button" class="cvb-row" data-act="open" data-sec="' + sd.id + '"><span class="cvb-row-t">' + esc(rowTitle(sd.id)) + "</span>" +
          (sd.id === "amount" && parseAmount(state.amount) > 0 ? "<small>" + esc(wordsEn(state.amount)) + "</small>" : "") +
          '<span class="cvb-row-e">' + L("Edit", "সম্পাদনা") + " →</span></button></div>";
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
      var h = buildReceipt(x, false).replace(/ id="[^"]*"/g, "");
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
    return '<h2>' + bi("Customize", "সাজান") + '</h2><p class="cvb-tip">' + bi("Pick a template and colour, then save your receipt as a PDF.", "টেমপ্লেট ও রং বেছে নিন, তারপর রসিদ PDF হিসেবে সেভ করুন।") + "</p>" +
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
      '<div class="cvb-howto">' + bi("In the print window choose “Save as PDF” as the printer and turn OFF “Headers and footers”. The receipt prints on one page, with the amount in figures and in words.", "প্রিন্ট উইন্ডোতে প্রিন্টার হিসেবে “Save as PDF” বেছে নিন এবং “Headers and footers” বন্ধ করুন। রসিদ এক পাতায় ছাপা হয়, টাকার অঙ্ক ও কথায় লেখা সহ।") + "</div></div>" +
      '<div class="cvb-tools w2"><button type="button" data-act="loadfile">' + L("Open a saved file", "সেভ করা ফাইল খুলুন") + '</button><button type="button" data-act="sample">' + L("Fill with an example", "উদাহরণ দিয়ে ভরুন") + '</button><input type="file" id="cvb-file" accept="application/json,.json" hidden></div>' +
      '<button type="button" class="cvb-quiet w2" data-act="clear">' + L("Start over", "নতুন করে শুরু") + "</button>" +
      '<p class="cvb-priv w2">' + bi("Your receipt is built on this device. When you download it, a copy is saved to your SHUNCHi profile, so you can open it again any time from My account.", "রসিদ আপনার ডিভাইসেই তৈরি হয়। ডাউনলোড করলে একটি কপি আপনার SHUNCHi প্রোফাইলে সেভ থাকে, যাতে আমার অ্যাকাউন্ট থেকে যেকোনো সময় আবার খুলতে পারেন।") + "</p></div>";
  }

  /* ---------------------------------------------------------------- Writing-help tab (simple on-device checks) */
  var aiWeakHits = null, aiWordsShown = false;
  function receiptChecks() {
    return [
      { ok: !!(state.payer.name || "").trim(), en: "Payer's name is filled in", bn: "প্রদানকারীর নাম দেওয়া আছে" },
      { ok: parseAmount(state.amount) > 0, en: "Amount is more than zero", bn: "টাকার পরিমাণ শূন্যের বেশি" },
      { ok: !!(state.purpose || "").trim(), en: "Purpose is written — what the payment is for", bn: "উদ্দেশ্য লেখা আছে — কী বাবদ পেমেন্ট" },
      { ok: !!state.date, en: "Date is set", bn: "তারিখ দেওয়া আছে" },
      { ok: !!(state.receiptNo || "").trim(), en: "Receipt number is set", bn: "রসিদ নম্বর দেওয়া আছে" },
      { ok: state.method === "cash" || !!(state.ref || "").trim(), en: "Reference number added for bKash / Nagad / bank / cheque", bn: "বিকাশ / নগদ / ব্যাংক / চেকের রেফারেন্স নম্বর দেওয়া আছে" },
      { ok: !!(state.sign.name || "").trim(), en: "Receiver's name is set for the signature", bn: "স্বাক্ষরের জন্য গ্রহণকারীর নাম দেওয়া আছে" }
    ];
  }
  function aiPane() {
    var checks = receiptChecks().map(function (c) {
      return '<div class="rc-check' + (c.ok ? " ok" : "") + '"><span class="rc-check-ic">' + (c.ok ? "✓" : "○") + "</span><span>" + bi(c.en, c.bn) + "</span></div>";
    }).join("");
    var weak = "";
    if (aiWeakHits) {
      weak = aiWeakHits.length ? aiWeakHits.map(function (h) {
        return '<button type="button" class="cvb-ai-hit" data-act="ai-goto" data-sec="' + h.sec + '" data-k="' + esc(h.k) + '">“' + esc(h.word) + '” — ' + esc(h.where) + "</button>";
      }).join("") : '<p class="cvb-ai-ok">' + bi("No vague words found in the purpose line. Good.", "উদ্দেশ্যের লাইনে কোনো অস্পষ্ট শব্দ পাওয়া যায়নি। ভালো।") + "</p>";
    }
    var wd = "";
    if (aiWordsShown) {
      wd = '<p class="cvb-ai-ok">' + esc(L("Figures: ", "অঙ্কে: ")) + esc(fmtMoney(state.amount)) + "</p>" +
        '<p class="cvb-ai-count">' + esc(wordsEn(state.amount)) + "</p>" +
        '<p class="cvb-ai-count">' + esc(wordsBn(state.amount)) + "</p>";
    }
    var examples = PURPOSE_EXAMPLES.map(function (ex, i) {
      return '<button type="button" class="cvb-chip" data-act="purpose-ex" data-v="' + i + '">' + esc(ex) + "</button>";
    }).join("");
    return '<h2>' + bi("Writing help", "লেখার সাহায্য") + '</h2><p class="cvb-tip">' + bi("Simple checks that run on your device. Nothing is sent anywhere.", "সহজ যাচাই আপনার ডিভাইসেই চলে। কিছুই কোথাও পাঠানো হয় না।") + "</p>" +
      '<div class="cvb-ai"><h3>' + bi("Receipt checklist", "রসিদের যাচাই তালিকা") + "</h3>" +
      '<p class="cvb-ai-note">' + bi("What a valid receipt needs. The ticks update as you fill in the receipt.", "একটি বৈধ রসিদে যা যা থাকা দরকার। রসিদ ভরার সাথে সাথে টিকগুলো বদলায়।") + "</p>" + checks +
      '<p class="cvb-ai-note">' + bi("A plain receipt for money already received is not a stamped document. If the receipt also promises to pay money back later, it is a different document — get proper advice before using it that way.", "ইতিমধ্যে পাওয়া টাকার সাধারণ রসিদে স্ট্যাম্প লাগে না। রসিদে পরে টাকা ফেরত দেওয়ার প্রতিশ্রুতি থাকলে সেটি অন্য ধরনের দলিল — সেভাবে ব্যবহারের আগে সঠিক পরামর্শ নিন।") + "</p></div>" +
      '<div class="cvb-ai"><h3>' + bi("What to write in the purpose line", "উদ্দেশ্যের লাইনে কী লিখবেন") + "</h3>" +
      '<p class="cvb-ai-note">' + bi("Write what the payment is for, with a number that identifies it: an invoice number, a month, a flat number, or an instalment count. “Payment for 100 bags of cement, Invoice INV-104” can be checked months later; “payment” on its own cannot.", "কী বাবদ পেমেন্ট, সেটি এমন সংখ্যাসহ লিখুন যা দিয়ে পরে চেনা যায়: চালান নম্বর, মাস, ফ্ল্যাট নম্বর, বা কিস্তির সংখ্যা। “Payment for 100 bags of cement, Invoice INV-104” মাস পরেও যাচাই করা যায়; শুধু “payment” লিখলে যায় না।") + "</p>" +
      '<div class="cvb-chips">' + examples + "</div>" +
      '<p class="cvb-ai-note">' + bi("Tap an example to use it as your purpose line, then change the details to match your payment.", "উদ্দেশ্য হিসেবে ব্যবহার করতে কোনো উদাহরণে ট্যাপ করুন, তারপর আপনার পেমেন্ট অনুযায়ী বিবরণ বদলে নিন।") + "</p></div>" +
      '<div class="cvb-ai"><h3>' + bi("Vague-word check", "অস্পষ্ট শব্দ যাচাই") + "</h3>" +
      '<p class="cvb-ai-note">' + bi("Scans the purpose line for vague words like “miscellaneous”, “etc” and “various”. Tap a hit to open that field.", "উদ্দেশ্যের লাইনে “miscellaneous”, “etc”, “various”-এর মতো অস্পষ্ট শব্দ খোঁজে। কোনো ফলাফলে ট্যাপ করলে সেই ঘরটি খুলবে।") + "</p>" +
      '<button type="button" class="btn btn-ghost" data-act="ai-weak">' + bi("Check now", "এখনই যাচাই করুন") + "</button>" + weak + "</div>" +
      '<div class="cvb-ai"><h3>' + bi("Amount in words check", "কথায় টাকার যাচাই") + "</h3>" +
      '<p class="cvb-ai-note">' + bi("Shows the amount in figures next to the amount in words, in English and Bangla, so you can check they match before you print.", "টাকার অঙ্কের পাশে কথায় লেখা টাকা ইংরেজি ও বাংলায় দেখায়, যাতে ছাপার আগে মিলিয়ে নিতে পারেন।") + "</p>" +
      '<button type="button" class="btn btn-ghost" data-act="ai-words">' + bi("Check now", "এখনই যাচাই করুন") + "</button>" + wd + "</div>";
  }
  function runAiWeak() {
    var hits = [];
    var t = String(state.purpose || "");
    WEAK_WORDS.forEach(function (w) {
      var re = new RegExp("\\b" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i");
      if (re.test(t)) hits.push({ word: w, where: L("Purpose", "উদ্দেশ্য"), sec: "purpose", k: "purpose" });
    });
    aiWeakHits = hits; renderBody();
  }
  function runAiWords() { aiWordsShown = true; renderBody(); }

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
      '<button type="button" data-act="helper" data-h="checks" data-k="' + k + '">' + L("Basic checks", "সাধারণ যাচাই") + "</button>" +
      '<p class="cvb-helper-msg" id="cvb-helper-msg" role="status"></p></div>';
  }
  function drawerFields(secId) {
    if (secId === "payer") {
      return fld("payer.name", "Payer's full name", "প্রদানকারীর পূর্ণ নাম", "Karim Ahmed", "করিম আহমেদ", { w2: true, max: 80 }) +
        fld("payer.address", "Address (optional)", "ঠিকানা (ঐচ্ছিক)", "House 7, Road 3, Mirpur, Dhaka", "বাড়ি ৭, রোড ৩, মিরপুর, ঢাকা", { w2: true, ta: true, rows: 2, max: 300 }) +
        fld("payer.phone", "Phone (optional)", "ফোন (ঐচ্ছিক)", "01711-223344", "০১৭১১-২২৩৩৪৪", { type: "tel", max: 40 });
    }
    if (secId === "amount") {
      return fld("amount", "Amount (BDT)", "টাকার পরিমাণ (টাকা)", "50000", "৫০০০০", { w2: true, max: 16, hint: ["Type the amount in taka, for example 50000 or 1250.50.", "টাকার পরিমাণ লিখুন, যেমন 50000 বা 1250.50।"] }) +
        '<div class="cvb-words w2" id="cvb-words-live">' + wordsLines() + "</div>";
    }
    if (secId === "method") {
      var out = selFld("method", "Payment method", "পেমেন্টের মাধ্যম", METHODS.map(function (m) { return [m.id, m.en, m.bn]; }));
      if (state.method !== "cash") {
        out += fld("ref", refLabel(state.method), refLabel(state.method), "TRX9F8K2L1M", "TRX9F8K2L1M", { w2: true, max: 80, hint: ["Write the number from the payment message or the cheque leaf.", "পেমেন্টের মেসেজ বা চেকের পাতা থেকে নম্বরটি লিখুন।"] });
      } else {
        out += '<p class="cvb-sec-note w2">' + bi("Cash needs no reference number. Pick bKash, Nagad, bank transfer or cheque to add one.", "নগদ পেমেন্টে রেফারেন্স নম্বর লাগে না। নম্বর যোগ করতে বিকাশ, নগদ, ব্যাংক ট্রান্সফার বা চেক বেছে নিন।") + "</p>";
      }
      return out;
    }
    if (secId === "purpose") {
      return fld("purpose", "Purpose — what the payment is for", "উদ্দেশ্য — কী বাবদ পেমেন্ট", "Payment for 100 bags of cement, Invoice INV-104", "১০০ ব্যাগ সিমেন্টের পেমেন্ট, চালান INV-104", { w2: true, ta: true, rows: 3, max: 500, hint: ["Add a number that identifies the payment: invoice, month, flat, or instalment.", "পেমেন্ট চেনা যায় এমন সংখ্যা যোগ করুন: চালান, মাস, ফ্ল্যাট, বা কিস্তি।"] }) +
        helperRow("purpose") +
        '<div class="cvb-count w2" id="cvb-sc"></div>';
    }
    if (secId === "meta") {
      return fld("receiptNo", "Receipt no.", "রসিদ নম্বর", "R-2026-001", "R-2026-001", { w2: true, max: 40 }) +
        fld("date", "Date received", "পাওয়ার তারিখ", "", "", { type: "date", w2: true }) +
        selFld("payKind", "Full or part payment", "পুরো না আংশিক পেমেন্ট", [
          ["full", "Full payment", "পুরো পেমেন্ট"],
          ["partial", "Part payment", "আংশিক পেমেন্ট"]]);
    }
    if (secId === "sign") {
      return fld("sign.business", "Business name", "প্রতিষ্ঠানের নাম", "Rahim Traders", "রহিম ট্রেডার্স", { w2: true, max: 120 }) +
        fld("sign.name", "Receiver's name", "গ্রহণকারীর নাম", "Rahim Uddin", "রহিম উদ্দিন", { w2: true, max: 80, hint: ["This name is printed under the signature line.", "এই নামটি স্বাক্ষরের লাইনের নিচে ছাপা হবে।"] }) +
        fld("sign.address", "Business address (optional)", "প্রতিষ্ঠানের ঠিকানা (ঐচ্ছিক)", "House 12, Road 5, Dhanmondi, Dhaka", "বাড়ি ১২, রোড ৫, ধানমন্ডি, ঢাকা", { w2: true, ta: true, rows: 2, max: 300 }) +
        fld("sign.phone", "Business phone (optional)", "প্রতিষ্ঠানের ফোন (ঐচ্ছিক)", "01700-000000", "০১৭০০-০০০০০০", { type: "tel", max: 40 });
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
  function thumb(id) {      // tiny drawing of a receipt for each template
    var c = "#9AA7BD", a = "var(--accent)";
    var base = '<svg viewBox="0 0 60 80" aria-hidden="true"><rect width="60" height="80" rx="3" fill="#fff" stroke="#D5DCE8"/>';
    var l = function (y, w, col) { return '<rect x="8" y="' + y + '" width="' + w + '" height="3" rx="1.5" fill="' + (col || c) + '"/>'; };
    var amt = '<rect x="8" y="46" width="22" height="9" rx="2" fill="' + a + '" opacity=".22"/><rect x="11" y="49" width="16" height="3" rx="1.5" fill="' + a + '"/>';
    if (id === "modern") return base + '<rect width="60" height="20" rx="3" fill="' + a + '"/><rect x="8" y="7" width="24" height="4" rx="2" fill="#fff"/>' + l(28, 44) + l(35, 38) + amt + l(62, 30) + l(69, 40) + "</svg>";
    if (id === "minimal") return base + '<rect x="8" y="8" width="26" height="5" rx="2" fill="#111827"/>' + '<rect x="8" y="17" width="44" height="1" fill="#111827"/>' + l(24, 44) + l(31, 40) + amt + l(62, 36) + "</svg>";
    if (id === "executive") return base + '<rect width="60" height="22" rx="3" fill="' + a + '"/><rect x="17" y="7" width="26" height="4" rx="2" fill="#fff"/><rect x="21" y="14" width="18" height="2" rx="1" fill="#fff" opacity=".8"/>' + l(30, 44) + l(38, 38) + amt + l(62, 30) + l(69, 40) + "</svg>";
    if (id === "bold") return base + '<rect x="0" y="6" width="60" height="18" fill="#E7EEFC"/><rect x="0" y="6" width="4" height="18" fill="' + a + '"/><rect x="9" y="11" width="28" height="5" rx="2" fill="' + a + '"/>' + l(30, 44) + l(37, 38) + amt + l(62, 30) + l(69, 40) + "</svg>";
    if (id === "elegant") return base + '<rect x="17" y="8" width="26" height="4" rx="2" fill="#1F2937"/><rect x="8" y="16" width="44" height="1" fill="' + a + '"/><rect x="8" y="18.5" width="44" height="1" fill="' + a + '"/>' + l(27, 44) + l(34, 38) + amt + l(62, 44) + l(69, 36) + "</svg>";
    if (id === "creative") return base + '<rect x="0" width="5" height="80" fill="' + a + '"/><rect x="11" y="8" width="26" height="5" rx="2" fill="' + a + '"/>' + l(20, 41) + l(27, 36) + amt.replace('x="8"', 'x="11"').replace('x="11" y="49"', 'x="14" y="49"') + l(62, 34) + l(69, 41) + "</svg>";
    if (id === "compact") return base + '<rect x="8" y="8" width="24" height="5" rx="2" fill="' + a + '"/><rect x="8" y="17" width="44" height="2" fill="' + a + '"/>' + l(24, 44) + l(31, 40) + amt + l(60, 44) + l(67, 36) + "</svg>";
    if (id === "formal") return base + '<rect x="14" y="8" width="32" height="5" rx="2" fill="' + a + '"/><rect x="8" y="18" width="44" height="1" fill="' + a + '"/><rect x="8" y="20.5" width="44" height="1" fill="' + a + '"/>' + l(28, 44) + l(35, 38) + amt + l(62, 30, a) + l(69, 40) + "</svg>";
    if (id === "banner") return base + '<rect width="60" height="24" rx="3" fill="' + a + '"/><circle cx="48" cy="12" r="6" fill="#fff" opacity=".7"/><rect x="8" y="9" width="26" height="5" rx="2" fill="#fff"/>' + l(32, 44) + l(39, 38) + amt + l(62, 30) + l(69, 40) + "</svg>";
    return base + '<rect x="14" y="8" width="32" height="5" rx="2" fill="' + a + '"/><rect x="8" y="18" width="44" height="1.5" fill="' + a + '"/>' + l(26, 44) + l(33, 38) + amt + l(62, 30, a) + l(69, 40) + "</svg>";
  }

  /* ---------------------------------------------------------------- receipt rendering */
  function tint(hex, a) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; function m(x) { return Math.round(255 - (255 - x) * a); } return "rgb(" + m(r) + "," + m(g) + "," + m(b) + ")"; }
  function secOn(d, id) { return !d.secShow || d.secShow[id] !== false; }

  function buildReceipt(d, sample) {
    var amt = parseAmount(d.amount);
    var py = d.payer, sg = d.sign;
    var head = "", meta = "", lines = "", sign = "";
    if (secOn(d, "sign")) {
      head = '<header class="rc-hd"><div class="rc-biz">' + esc(sg.business || L("Your business", "আপনার প্রতিষ্ঠান")) + "</div>" +
        ((sg.address || sg.phone) ? '<div class="rc-biz-sub">' + esc([sg.address, sg.phone].filter(Boolean).join(" · ")) + "</div>" : "") +
        '<div class="rc-title">' + bi("MONEY RECEIPT", "টাকার রসিদ") + "</div></header>";
    } else {
      head = '<header class="rc-hd"><div class="rc-title">' + bi("MONEY RECEIPT", "টাকার রসিদ") + "</div></header>";
    }
    if (secOn(d, "meta")) {
      meta = '<div class="rc-meta"><span>' + esc(L("Receipt No: ", "রসিদ নং: ")) + esc(d.receiptNo || "—") + "</span><span>" + esc(L("Date: ", "তারিখ: ")) + esc(fmtDate(d.date, "en")) + "</span></div>" +
        (d.payKind === "partial" ? '<div class="rc-kind">' + bi("Part payment", "আংশিক পেমেন্ট") + "</div>" : "");
    }
    if (secOn(d, "payer")) {
      lines += '<p class="rc-line">' + bi("Received with thanks from", "সানন্দে গ্রহণ করা হলো") + " <b>" + esc(py.name || "…………………………") + "</b>" +
        ((py.address || py.phone) ? '<span class="rc-sub">' + esc([py.address, py.phone].filter(Boolean).join(" · ")) + "</span>" : "") + "</p>";
    }
    if (secOn(d, "amount")) {
      lines += '<p class="rc-line">' + bi("the sum of Taka", "মোট টাকা") + ' <b class="rc-fig">' + esc(fmtMoney(amt)) + "</b></p>" +
        '<p class="rc-words"><span>' + bi("In words (English):", "কথায় (ইংরেজি):") + "</span> " + esc(wordsEn(d.amount)) + "</p>" +
        '<p class="rc-words"><span>' + bi("In words (Bangla):", "কথায় (বাংলা):") + "</span> " + esc(wordsBn(d.amount)) + "</p>";
    }
    if (secOn(d, "purpose") && (d.purpose || "").trim()) {
      lines += '<p class="rc-line">' + bi("On account of:", "বাবদ:") + " <b>" + esc(d.purpose.trim()) + "</b></p>";
    }
    if (secOn(d, "method")) {
      lines += '<p class="rc-line">' + bi("Payment method:", "পেমেন্টের মাধ্যম:") + " <b>" + esc(methodLabel(d.method)) + "</b>" +
        (d.ref ? " · " + esc(refLabel(d.method) + ": " + d.ref) : "") + "</p>";
    }
    if (secOn(d, "sign")) {
      sign = '<footer class="rc-sign"><div class="rc-sig"><span class="rc-sig-line"></span><span>' + esc(sg.name || L("Receiver", "গ্রহণকারী")) + "</span><small>" + bi("Receiver's signature", "গ্রহণকারীর স্বাক্ষর") + (sg.business ? " · " + esc(sg.business) : "") + "</small></div>" +
        '<div class="rc-sig"><span class="rc-sig-line"></span><span>' + esc(py.name || L("Payer", "প্রদানকারী")) + "</span><small>" + bi("Payer's signature", "প্রদানকারীর স্বাক্ষর") + "</small></div></footer>";
    }
    var cls = "rc t-" + d.tpl + (sample ? " sample" : "");
    return '<div id="cvb-sheet" class="' + cls + '" style="--c:' + d.color + ";--c-soft:" + tint(d.color, 0.12) + ";--fs:" + SIZES[d.fs] + ";--rcfont:" + FONTS[d.font].css + '">' +
      '<div class="rc-in">' + head + meta + '<div class="rc-body">' + lines + "</div>" + sign +
      '<div class="rc-foot">SHUNCHi · ' + bi("Money Receipt", "টাকার রসিদ") + "</div></div></div>";
  }

  var sheetWrap = $("#cvb-scale"), stage = $("#cvb-stage"), pvNote = $("#cvb-pvnote");
  function renderReceipt() {
    if (!sheetWrap) return;
    var sample = isEmpty();
    sheetWrap.innerHTML = buildReceipt(sample ? sampleState() : state, sample);
    if (pvNote) pvNote.textContent = sample ? L("Example preview. Start typing to make it yours.", "এটি উদাহরণ। লিখতে শুরু করলেই আপনার রসিদ দেখাবে।") : L("Live preview", "লাইভ প্রিভিউ");
    fit();
  }
  function fit() {
    if (!stage || !sheetWrap) return;
    var w = stage.clientWidth - 28; if (w <= 0) return;
    var k = Math.min(1, w / 793.7);
    sheetWrap.style.transform = "scale(" + k + ")";
    var h = sheetWrap.offsetHeight * k;
    stage.style.height = (h + 28) + "px";
  }
  window.addEventListener("resize", fit);

  /* ---------------------------------------------------------------- text helpers (client-side only) */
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
    if (wordCount(t) > 60) issues.push(L("The purpose line is longer than 60 words.", "উদ্দেশ্যের লাইন ৬০ শব্দের বেশি লম্বা।"));
    return issues;
  }
  function helperMsg(t) { var m = $("#cvb-helper-msg"); if (m) m.textContent = t || ""; }
  function runHelper(h, k) {
    var cur = String(getp(k) || "");
    if (h === "shorter") {
      var r = shortenText(cur);
      if (r.removed > 0) { setp(k, r.text); var ta = document.querySelector('.cvb-drawer [data-k="' + k + '"]'); if (ta) ta.value = r.text; save(); renderReceipt(); scheduleAutosave(); }
      helperMsg(r.removed > 0 ? L("Removed " + r.removed + " words.", r.removed + "টি শব্দ সরানো হয়েছে।") : L("Nothing to shorten.", "ছোট করার মতো কিছু নেই।"));
    } else {
      var issues = checkText(cur);
      helperMsg(issues.length ? issues.join(" ") : L("Looks good. No issues found.", "ভালো আছে। কোনো সমস্যা পাওয়া যায়নি।"));
    }
  }

  /* ---------------------------------------------------------------- events */
  function msg(t, kind) { var m = $("#cvb-msg"); if (m) { m.textContent = t || ""; m.className = "cvb-msg" + (kind ? " " + kind : ""); } }
  function onInput(e) {
    var t = e.target;
    if (t.id === "cvb-color-custom") { state.color = t.value; renderReceipt(); return; }
    var k = t.getAttribute && t.getAttribute("data-k");
    if (!k) return;
    var val = t.type === "checkbox" ? t.checked : t.value;
    setp(k, val);
    if (k === "amount") { var wl = document.getElementById("cvb-words-live"); if (wl) wl.innerHTML = wordsLines(); }
    if (t.type === "checkbox" || t.tagName === "SELECT") { renderBody(true); if (drawerSec) renderDrawer(); }
    save(); scheduleAutosave(); renderReceipt(); counter(); renderTabs();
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
    if (act === "drawer-close" || act === "drawer-done") { closeDrawer(); changed(false); return; }
    if (act === "tpl") { state.tpl = v; changed(true); return; }
    if (act === "color") { state.color = v; changed(true); return; }
    if (act === "font") { state.font = v; changed(true); return; }
    if (act === "fs") { state.fs = v; changed(true); return; }
    if (act === "helper") { runHelper(b.getAttribute("data-h"), b.getAttribute("data-k")); return; }
    if (act === "ai-weak") { runAiWeak(); return; }
    if (act === "ai-words") { runAiWords(); return; }
    if (act === "ai-goto") { pendingFocusK = b.getAttribute("data-k"); openDrawer(b.getAttribute("data-sec")); return; }
    if (act === "purpose-ex") { state.purpose = PURPOSE_EXAMPLES[+v] || ""; changed(true); return; }
    if (act === "pdf") printReceipt();
    else if (act === "savefile") saveFile();
    else if (act === "loadprofile") fromProfile();
    else if (act === "loadfile") { var f = $("#cvb-file"); if (f) f.click(); }
    else if (act === "sample") { applyPreset("product"); closeDrawer(); changed(true); }
    else if (act === "preset") { applyPreset(v); closeDrawer(); changed(true); }
    else if (act === "clear") { if (confirm(L("Delete everything you typed and start over?", "যা লিখেছেন সব মুছে নতুন করে শুরু করবেন?"))) { state = blank(); closeDrawer(); changed(true); } }
  });
  function changed(rebuild) { save(); scheduleAutosave(); if (rebuild) renderBody(); renderTabs(); renderReceipt(); }

  /* ---------------------------------------------------------------- login gate + profile copy + autosave
     Downloading (PDF or file) needs a free SHUNCHi login. The receipt is then kept
     in the person's profile (users/<uid>/appdata/money-receipt) so it can be opened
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
      ? bi("You are logged in. Your receipt is saved to your profile when you download.", "আপনি লগইন করা আছেন। ডাউনলোড করলে রসিদ আপনার প্রোফাইলে সেভ থাকবে।")
      : bi("Free login needed to download. Your receipt is then saved to your profile.", "ডাউনলোড করতে ফ্রি লগইন লাগবে। এরপর রসিদ আপনার প্রোফাইলে সেভ থাকবে।");
    updateStatus();
    checkSaved();
  }
  var savedChecked = false;
  function checkSaved() {
    var box = $("#cvb-saved"); if (!box) return;
    var a = A(); if (!a || !a.user || !isEmpty() || savedChecked) { box.hidden = true; return; }
    savedChecked = true;
    a.getAppData(PROFILE_KEY).then(function (data) {
      if (!data || !data.payer || !(data.payer.name || data.purpose)) { box.hidden = true; return; }
      box.hidden = false;
      box.innerHTML = '<span>' + bi("Your saved receipt was found in your profile", "আপনার প্রোফাইলে সেভ করা রসিদ পাওয়া গেছে") + (data.payer.name ? ": <b>" + esc(data.payer.name) + "</b>" : "") + '</span><button type="button" class="btn btn-primary btn-sm" data-act="loadprofile">' + L("Open it", "খুলুন") + "</button>";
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
      if (!data) { msg(L("No saved receipt in your profile yet.", "প্রোফাইলে এখনো কোনো রসিদ সেভ নেই।"), "err"); return; }
      var keep = { tpl: state.tpl, color: state.color, font: state.font, fs: state.fs };
      state = clean(data); for (var k in keep) state[k] = keep[k];
      save(); closeDrawer(); go(1); renderReceipt();
      var b = $("#cvb-saved"); if (b) b.hidden = true;
    }, function () { msg(L("Could not open it. Check your internet and try again.", "খোলা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।"), "err"); });
  }
  var waiting = false;
  function needLogin() {
    msg(L("Please log in or sign up (free) to download. Your receipt will be saved to your profile.", "ডাউনলোড করতে লগইন বা সাইন আপ করুন (ফ্রি)। রসিদ আপনার প্রোফাইলে সেভ থাকবে।"), "err");
    flushSave();
    var a = A(); if (a && a.open) a.open("login");
    waiting = true;
  }
  function withLogin(kind) {
    if (!(state.payer.name || "").trim()) { msg(L("Please add the payer's name first (Received from).", "আগে প্রদানকারীর নাম দিন (যার কাছ থেকে পাওয়া গেছে)।"), "err"); return; }
    if (parseAmount(state.amount) <= 0) { msg(L("Please add the amount first.", "আগে টাকার পরিমাণ দিন।"), "err"); return; }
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
  function printReceipt() { withLogin("pdf"); }
  function saveFile() { withLogin("file"); }
  function doPrint(saved) {
    var old = document.title; document.title = (state.receiptNo || "money-receipt") + " - Money Receipt";
    msg(L("Choose “Save as PDF” in the print window.", "প্রিন্ট উইন্ডোতে “Save as PDF” বেছে নিন।") + (saved ? " " + L("A copy is saved to your profile.", "একটি কপি আপনার প্রোফাইলে সেভ হয়েছে।") : " " + L("(Could not save to your profile this time.)", "(এইবার প্রোফাইলে সেভ করা যায়নি।)")), saved ? "ok" : "err");
    setTimeout(function () { window.print(); setTimeout(function () { document.title = old; }, 800); }, 60);
  }
  function doSaveFile(saved) {
    var blob = new Blob([JSON.stringify(state)], { type: "application/json" }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = ((state.receiptNo || "money-receipt").trim().replace(/[^\w\-]+/g, "-") || "money-receipt") + "-shunchi-money-receipt.json";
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
    fr.onload = function () { try { state = clean(JSON.parse(fr.result)); closeDrawer(); changed(true); msg(L("File opened.", "ফাইল খোলা হয়েছে।"), "ok"); } catch (e) { msg(L("That is not a SHUNCHi money receipt file.", "এটি SHUNCHi টাকার রসিদ ফাইল নয়।"), "err"); } };
    fr.readAsText(file);
  }

  /* ---- persistent header, mobile action bar, deep link ---- */
  function renderHead() {
    var panel = $("#cvb-top"); if (!panel || panel.querySelector(".cvb-head")) return;
    var h = document.createElement("div"); h.className = "cvb-head";
    h.innerHTML = '<span class="cvb-head-t">' + bi("Money Receipt", "টাকার রসিদ") + '</span><button type="button" class="btn btn-primary cvb-head-dl" data-act="pdf">' + bi("Download PDF", "PDF ডাউনলোড") + "</button>";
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
  /* ?section=payer opens the tool with that section's drawer open. */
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
  renderHead(); renderMbar(); renderTabs(); renderBody(); renderReceipt(); watchAuth(); deepLink();
  new MutationObserver(function () { renderBody(true); renderReceipt(); if (drawerSec) renderDrawer(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  window.__receipt = { state: function () { return state; }, go: go, render: renderReceipt, clean: clean, buildReceipt: buildReceipt, wordsEn: wordsEn, wordsBn: wordsBn, wordsFor: wordsFor, fmtMoney: fmtMoney, parseAmount: parseAmount };
})();
