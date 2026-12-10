/* SHUNCHi Invoice Maker. FlowCV-style editor, same architecture as the
   Cover Letter Builder: Overview / Content / Customize / Writing help.
   Everything runs in the browser; nothing is uploaded except the profile copy
   saved on download (see the login gate below). Loaded only by
   tools/invoice-maker.html. Data model v1: seller, buyer, line items,
   totals (discount + VAT), payment, notes. All sample data is fictional:
   "Rahim Traders", Dhaka, run by Rahim Uddin. Amounts are in BDT unless the
   user picks another currency. VAT follows Bangladesh VAT law: the standard
   rate is 15% (Value Added Tax and Supplementary Duty Act, 2012). */
(function () {
  "use strict";
  var KEY = "shunchi-invoice-v1";
  var PROFILE_KEY = "invoice-maker";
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
  var CURRENCIES = {
    BDT: { sym: "৳", en: "Taka (BDT)", bn: "টাকা (BDT)", word: "taka", sub: "paisa" },
    USD: { sym: "$", en: "US Dollar (USD)", bn: "মার্কিন ডলার (USD)", word: "dollars", sub: "cents" },
    EUR: { sym: "€", en: "Euro (EUR)", bn: "ইউরো (EUR)", word: "euros", sub: "cents" },
    INR: { sym: "₹", en: "Indian Rupee (INR)", bn: "ভারতীয় রুপি (INR)", word: "rupees", sub: "paise" }
  };
  var VAT_OPTS = [
    ["0", "0% (no VAT)", "০% (ভ্যাট নেই)"], ["5", "5%", "৫%"], ["7.5", "7.5%", "৭.৫%"],
    ["10", "10%", "১০%"], ["15", "15% (standard)", "১৫% (সাধারণ হার)"], ["custom", "Custom rate", "নিজের হার"]
  ];
  var TERM_OPTS = [
    ["receipt", "Due on receipt", "পাওয়ার সাথে সাথে"], ["net7", "Net 7", "নেট ৭"],
    ["net14", "Net 14", "নেট ১৪"], ["net30", "Net 30", "নেট ৩০"],
    ["net60", "Net 60", "নেট ৬০"], ["custom", "Custom date", "নিজের তারিখ"]
  ];
  var TERM_DAYS = { receipt: 0, net7: 7, net14: 14, net30: 30, net60: 60 };
  var STATUS_OPTS = [
    ["unpaid", "Unpaid", "অপরিশোধিত"], ["partial", "Partially paid", "আংশিক পরিশোধিত"],
    ["paid", "Paid", "পরিশোধিত"]
  ];
  var WEAK_WORDS = ["misc", "miscellaneous", "various", "etc", "stuff", "things", "a lot", "good", "nice", "other", "general", "some", "many"];
  var MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var MONTHS_EN_S = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var MONTHS_BN = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];

  /* Section registry — single source of truth. Order is invoice order. */
  var SECTIONS = [
    { id: "seller", en: "Seller (your business)", bn: "বিক্রেতা (আপনার ব্যবসা)", icon: "◉" },
    { id: "buyer", en: "Buyer (customer)", bn: "ক্রেতা", icon: "✉" },
    { id: "items", en: "Line items", bn: "আইটেম", icon: "☰" },
    { id: "totals", en: "Totals, discount & VAT", bn: "মোট, ছাড় ও ভ্যাট", icon: "▣" },
    { id: "payment", en: "Invoice no., dates & payment", bn: "চালান নম্বর, তারিখ ও পেমেন্ট", icon: "▤" },
    { id: "notes", en: "Notes & signature", bn: "নোট ও স্বাক্ষর", icon: "✎" }
  ];
  function secDef(id) { for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i].id === id) return SECTIONS[i]; return SECTIONS[0]; }

  /* ---------------------------------------------------------------- dates */
  function todayISO() {
    var d = new Date();
    function p(n) { return ("0" + n).slice(-2); }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }
  function parseISO(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || "");
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    if (d.getFullYear() !== +m[1] || d.getMonth() !== +m[2] - 1 || d.getDate() !== +m[3]) return null;
    return d;
  }
  function isoOf(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function addDaysISO(iso, n) {
    var d = parseISO(iso);
    if (!d) return "";
    d.setDate(d.getDate() + n);
    return isoOf(d);
  }
  function daysBetween(a, b) {
    var da = parseISO(a), db = parseISO(b);
    if (!da || !db) return null;
    return Math.round((db - da) / 86400000);
  }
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

  /* ---------------------------------------------------------------- money */
  function round2(n) { return Math.round((+n || 0) * 100) / 100; }
  function num(v) { var n = parseFloat(v); return isNaN(n) ? 0 : n; }
  function fmtMoney(n, cur) {
    var c = CURRENCIES[cur] || CURRENCIES.BDT;
    var neg = n < 0, abs = Math.abs(round2(n));
    var parts = abs.toFixed(2).split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return (neg ? "-" : "") + c.sym + parts[0] + "." + parts[1];
  }
  function vatRateOf(d) {
    if (d.vatMode === "custom") return Math.max(0, Math.min(100, num(d.vatCustom)));
    return num(d.vatMode);
  }
  function itemAmount(it) { return round2(num(it.qty) * num(it.rate)); }
  function totals(d) {
    var sub = 0;
    (d.items || []).forEach(function (it) { if (it.show !== false) sub += itemAmount(it); });
    sub = round2(sub);
    var disc = 0;
    if (d.discKind === "flat") disc = Math.min(sub, Math.max(0, num(d.discVal)));
    else if (d.discKind === "pct") disc = round2(sub * Math.min(100, Math.max(0, num(d.discVal))) / 100);
    disc = round2(disc);
    var net = round2(Math.max(0, sub - disc));
    var vat = round2(net * vatRateOf(d) / 100);
    var grand = round2(net + vat);
    var paid = round2(Math.max(0, num(d.paid)));
    var due = round2(Math.max(0, grand - paid));
    return { sub: sub, disc: disc, net: net, vat: vat, grand: grand, paid: paid, due: due, rate: vatRateOf(d) };
  }

  /* ---------------------------------------------------------------- amount in words (Indian grouping: lakh / crore) */
  var ONES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
    "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
  var TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
  function under100(n) {
    if (n < 20) return ONES[n];
    var t = TENS[Math.floor(n / 10)], o = ONES[n % 10];
    return o ? t + "-" + o : t;
  }
  function under1000(n) {
    var h = Math.floor(n / 100), r = n % 100, out = "";
    if (h) out = ONES[h] + " hundred";
    if (r) out += (out ? " " : "") + under100(r);
    return out;
  }
  function wordsInt(n) {          /* all lowercase, e.g. "one lakh thirty-six thousand" */
    n = Math.floor(Math.abs(num(n)));
    if (n === 0) return "zero";
    if (n > 99999999) return String(n);
    var crore = Math.floor(n / 10000000), lakh = Math.floor(n / 100000) % 100,
      thousand = Math.floor(n / 1000) % 100, rest = n % 1000, parts = [];
    if (crore) parts.push(under100(crore) + " crore");
    if (lakh) parts.push(under100(lakh) + " lakh");
    if (thousand) parts.push(under1000(thousand) + " thousand");
    if (rest) parts.push(under1000(rest));
    return parts.join(" ");
  }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function numWords(n) { return cap(wordsInt(n)); }
  function amountInWords(d) {
    var t = totals(d), c = CURRENCIES[d.currency] || CURRENCIES.BDT;
    var whole = Math.floor(t.grand), frac = Math.round((t.grand - whole) * 100);
    var out = cap(wordsInt(whole)) + " " + c.word;
    if (frac > 0) out += " and " + wordsInt(frac) + " " + c.sub;
    return out + " only";
  }

  /* ---------------------------------------------------------------- state */
  function blankItem() { return { desc: "", qty: 1, unit: "pcs", rate: 0, show: true }; }
  function blank() {
    return { v: 1, tpl: "classic", color: COLORS[0], font: "sans", fs: "m", currency: "BDT",
      seller: { name: "", address: "", phone: "", email: "", bin: "" },
      buyer: { name: "", address: "", phone: "" },
      items: [],
      discKind: "none", discVal: 0, vatMode: "15", vatCustom: 0,
      invNo: "INV-2026-001", date: todayISO(), due: addDaysISO(todayISO(), 14), terms: "net14", status: "unpaid", paid: 0,
      notes: "", payDetails: "", signName: "",
      secShow: { seller: true, buyer: true, items: true, totals: true, payment: true, notes: true } };
  }
  function s(v, n) { return typeof v === "string" ? v.slice(0, n || 400) : (typeof v === "number" ? String(v) : ""); }
  function enumOf(v, list2, def) { return list2.indexOf(v) >= 0 ? v : def; }
  function showOf(x) { return !x || x.show !== false; }
  function cleanItem(x) {
    x = (x && typeof x === "object") ? x : {};
    return { desc: s(x.desc, 200), qty: Math.max(0, num(x.qty)), unit: s(x.unit, 20) || "pcs",
      rate: Math.max(0, num(x.rate)), show: showOf(x) };
  }
  function clean(o) {                       /* rebuilds a full, safe v1 state from anything loaded */
    var b = blank(); o = (o && typeof o === "object") ? o : {};
    var sl = o.seller || {}, by = o.buyer || {};
    b.tpl = TEMPLATES.some(function (t) { return t.id === o.tpl; }) ? o.tpl : "classic";
    b.color = /^#[0-9a-f]{6}$/i.test(o.color || "") ? o.color : COLORS[0];
    b.font = FONTS[o.font] ? o.font : "sans";
    b.fs = ["s", "m", "l"].indexOf(o.fs) >= 0 ? o.fs : "m";
    b.currency = CURRENCIES[o.currency] ? o.currency : "BDT";
    b.seller = { name: s(sl.name, 120), address: s(sl.address, 300), phone: s(sl.phone, 40), email: s(sl.email, 120), bin: s(sl.bin, 40) };
    b.buyer = { name: s(by.name, 120), address: s(by.address, 300), phone: s(by.phone, 40) };
    if (Array.isArray(o.items)) b.items = o.items.slice(0, 50).map(cleanItem);
    b.discKind = enumOf(o.discKind, ["none", "flat", "pct"], "none");
    b.discVal = Math.max(0, num(o.discVal));
    b.vatMode = enumOf(o.vatMode, ["0", "5", "7.5", "10", "15", "custom"], "15");
    b.vatCustom = Math.max(0, Math.min(100, num(o.vatCustom)));
    b.invNo = s(o.invNo, 40) || "INV-2026-001";
    b.date = parseISO(o.date) ? o.date : todayISO();
    b.terms = enumOf(o.terms, ["receipt", "net7", "net14", "net30", "net60", "custom"], "net14");
    b.due = parseISO(o.due) ? o.due : addDaysISO(b.date, TERM_DAYS[b.terms] == null ? 14 : TERM_DAYS[b.terms]);
    b.status = enumOf(o.status, ["unpaid", "partial", "paid"], "unpaid");
    b.paid = Math.max(0, num(o.paid));
    b.notes = s(o.notes, 1000);
    b.payDetails = s(o.payDetails, 600);
    b.signName = s(o.signName, 80);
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
     is one coherent invoice: buyer, items, discount, VAT and status all match. */
  var RAHIM_TRADERS = { name: "Rahim Traders", address: "Shop 12, Karwan Bazar, Dhaka 1215", phone: "01700-000000", email: "rahim@rahimtraders.example", bin: "001234567-0101" };
  function presetData(kind) {
    var t = todayISO(), b = blank();
    b.seller = { name: RAHIM_TRADERS.name, address: RAHIM_TRADERS.address, phone: RAHIM_TRADERS.phone, email: RAHIM_TRADERS.email, bin: RAHIM_TRADERS.bin };
    b.date = t; b.terms = "net14"; b.due = addDaysISO(t, 14);
    b.signName = "Rahim Uddin";
    b.payDetails = "bKash / Nagad: 01700-000000 (Rahim Uddin). Bank: Dutch-Bangla Bank, Karwan Bazar branch, A/C 1234567890. Please quote the invoice number with your payment.";
    if (kind === "service") {
      b.buyer = { name: "Fresh Mart", address: "House 9, Road 7, Gulshan-1, Dhaka", phone: "01800-111222" };
      b.items = [
        { desc: "Delivery service — Dhaka city (per trip)", qty: 12, unit: "trips", rate: 1500, show: true },
        { desc: "Loading and unloading labour", qty: 8, unit: "hours", rate: 800, show: true },
        { desc: "Packing materials — cartons and tape", qty: 20, unit: "pcs", rate: 120, show: true }
      ];
      b.discKind = "none"; b.discVal = 0; b.vatMode = "15"; b.vatCustom = 0;
      b.status = "unpaid"; b.paid = 0;
      b.notes = "Service delivered between 1 and 9 December 2026. Please pay within 14 days of the invoice date.";
    } else if (kind === "wholesale") {
      b.buyer = { name: "Delta Distribution Ltd.", address: "Motijheel Commercial Area, Dhaka 1000", phone: "01900-333444" };
      b.items = [
        { desc: "Miniket rice — 50 kg bag", qty: 100, unit: "bags", rate: 3200, show: true },
        { desc: "Soybean oil — 5 litre bottle", qty: 120, unit: "bottles", rate: 850, show: true },
        { desc: "Sugar — 50 kg bag", qty: 40, unit: "bags", rate: 4200, show: true }
      ];
      b.discKind = "pct"; b.discVal = 10; b.vatMode = "15"; b.vatCustom = 0;
      b.status = "partial"; b.paid = 200000;
      b.notes = "Wholesale order — 10% trade discount applied. Goods delivered in full on 8 December 2026. Balance due within 14 days.";
    } else if (kind === "retail") {
      b.buyer = { name: "Nasrin Akter", address: "House 4, Road 11, Mirpur-1, Dhaka", phone: "01600-555666" };
      b.items = [
        { desc: "Atta (flour) — 10 kg pack", qty: 5, unit: "packs", rate: 520, show: true },
        { desc: "Sugar — 5 kg pack", qty: 10, unit: "packs", rate: 430, show: true },
        { desc: "Mustard oil — 1 litre bottle", qty: 6, unit: "bottles", rate: 380, show: true }
      ];
      b.discKind = "flat"; b.discVal = 200; b.vatMode = "0"; b.vatCustom = 0;
      b.status = "paid"; b.paid = 8980;
      b.notes = "Retail cash sale. Paid in full at the counter. Thank you for shopping with Rahim Traders.";
    } else { /* "product" — also the example */
      b.buyer = { name: "Karim Store", address: "House 12, Road 5, Dhanmondi, Dhaka 1205", phone: "01500-777888" };
      b.items = [
        { desc: "Miniket rice — 50 kg bag", qty: 20, unit: "bags", rate: 3200, show: true },
        { desc: "Soybean oil — 5 litre bottle", qty: 30, unit: "bottles", rate: 850, show: true },
        { desc: "Lentils (masoor dal) — 25 kg bag", qty: 10, unit: "bags", rate: 2900, show: true }
      ];
      b.discKind = "none"; b.discVal = 0; b.vatMode = "15"; b.vatCustom = 0;
      b.status = "unpaid"; b.paid = 0;
      b.notes = "Goods delivered in full on the invoice date. Please pay within 14 days and quote the invoice number with your payment.";
    }
    return b;
  }
  function applyPreset(kind) {
    var keep = { tpl: state.tpl, color: state.color, font: state.font, fs: state.fs, currency: state.currency };
    var p = presetData(kind);
    state = clean(p);
    for (var k in keep) state[k] = keep[k];
    state.date = todayISO();
    state.due = addDaysISO(state.date, TERM_DAYS[state.terms] || 14);
  }
  function sampleState() {
    var p = presetData("product");
    var x = clean(p);
    x.tpl = state.tpl; x.color = state.color; x.font = state.font; x.fs = state.fs; x.currency = state.currency;
    x.date = todayISO();
    x.due = addDaysISO(x.date, 14);
    return x;
  }

  var state = blank();
  var step = 0; /* editor tab index: 0 Overview, 1 Content, 2 Customize, 3 Writing help */
  var collapsed = {}; /* section id -> true when collapsed in the Content tab */
  var focusSec = null; /* section id to open expanded when entering the Content tab */
  var drawerSec = null, drawerIdx = -1, pendingFocusK = null;

  function isEmpty() {
    var sl = state.seller, by = state.buyer;
    return !(sl.name || sl.address || sl.phone || sl.email || sl.bin ||
      by.name || by.address || by.phone || state.items.length ||
      state.notes || state.payDetails || state.signName);
  }
  function getp(path) { if (!path) return undefined; var o = state; path.split(".").forEach(function (k) { o = o == null ? o : o[k]; }); return o; }
  function setp(path, val) {
    if (!path) return;
    var ks = path.split("."), o = state;
    for (var i = 0; i < ks.length - 1; i++) o = o[ks[i]];
    o[ks[ks.length - 1]] = val;
  }
  function secDone(id) {
    var sl = state.seller;
    if (id === "seller") return !!(sl.name && (sl.phone || sl.email));
    if (id === "buyer") return !!state.buyer.name.trim();
    if (id === "items") return state.items.length > 0;
    if (id === "totals") return totals(state).sub > 0;
    if (id === "payment") return !!(state.invNo.trim() && state.date);
    if (id === "notes") return !!(state.notes.trim() || state.payDetails.trim() || state.signName.trim());
    return false;
  }
  function doneCount() { return SECTIONS.filter(function (sd) { return secDone(sd.id); }).length; }
  function rowTitle(secId, it) {
    if (secId === "seller") return state.seller.name || L("Seller (your business)", "বিক্রেতা (আপনার ব্যবসা)");
    if (secId === "buyer") return state.buyer.name || L("Buyer (customer)", "ক্রেতা");
    if (secId === "items") {
      if (it) return (it.desc || L("Item", "আইটেম")) + " · " + fmtMoney(itemAmount(it), state.currency);
      var t = totals(state);
      return state.items.length ? state.items.length + " " + L(state.items.length === 1 ? "item" : "items", "টি আইটেম") + " · " + fmtMoney(t.sub, state.currency) : L("Line items", "আইটেম");
    }
    if (secId === "totals") {
      var tt = totals(state);
      return tt.sub > 0 ? L("Subtotal ", "সাবটোটাল ") + fmtMoney(tt.sub, state.currency) + " · " + L("Total ", "মোট ") + fmtMoney(tt.grand, state.currency) : L("Totals, discount & VAT", "মোট, ছাড় ও ভ্যাট");
    }
    if (secId === "payment") return (state.invNo || L("Invoice", "চালান")) + " · " + statusLabel(state.status);
    if (secId === "notes") {
      if (state.signName.trim()) return state.signName.trim();
      var n = (state.notes || "").trim();
      return n ? n.slice(0, 60) + (n.length > 60 ? "…" : "") : L("Notes & signature", "নোট ও স্বাক্ষর");
    }
    return "";
  }
  function statusLabel(id) {
    for (var i = 0; i < STATUS_OPTS.length; i++) if (STATUS_OPTS[i][0] === id) return L(STATUS_OPTS[i][1], STATUS_OPTS[i][2]);
    return L("Unpaid", "অপরিশোধিত");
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
    afterBody();
  }

  /* ---------------------------------------------------------------- overview tab */
  function overviewPane() {
    var done = doneCount(), t = totals(state);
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
      '<div class="cvb-ov-stat"><b>' + esc(fmtMoney(t.grand, state.currency)) + "</b><span>" + bi("Grand total", "সর্বমোট") + "</span></div>" +
      '<div class="cvb-ov-stat"><b>' + state.items.length + "</b><span>" + bi("Line items", "আইটেম") + "</span></div>" +
      '<div class="cvb-ov-stat"><b>' + esc(fmtMoney(t.due, state.currency)) + "</b><span>" + bi("Balance due", "বাকি") + "</span></div></div>" +
      '<div class="cvb-status" role="status"></div>' +
      '<div class="cvb-ov-list">' + rows + "</div>" +
      '<span class="cvb-lab">' + bi("Start from a preset", "প্রিসেট থেকে শুরু করুন") + '</span>' +
      '<div class="cvb-tools" style="margin-top:0;padding-top:0;border-top:0"><button type="button" data-act="preset" data-v="product">' + L("Product sale", "পণ্য বিক্রি") + '</button><button type="button" data-act="preset" data-v="service">' + L("Service", "সেবা") + '</button><button type="button" data-act="preset" data-v="wholesale">' + L("Wholesale", "পাইকারি") + '</button><button type="button" data-act="preset" data-v="retail">' + L("Retail", "খুচরা") + "</button></div>" +
      '<div class="cvb-actions"><button type="button" class="btn btn-primary" data-act="pdf">' + bi("Download PDF", "PDF ডাউনলোড") + '</button>' +
      '<button type="button" class="btn btn-ghost" data-act="savefile">' + bi("Save to a file", "ফাইলে সেভ রাখুন") + "</button></div>" +
      '<div class="cvb-tools"><button type="button" data-act="loadfile">' + L("Open a saved file", "সেভ করা ফাইল খুলুন") + '</button><button type="button" data-act="sample">' + L("Fill with an example", "উদাহরণ দিয়ে ভরুন") + '</button><input type="file" id="cvb-file" accept="application/json,.json" hidden></div>' +
      '<button type="button" class="cvb-quiet" data-act="clear">' + L("Start over", "নতুন করে শুরু") + "</button>" +
      '<p class="cvb-msg" id="cvb-msg" role="status" aria-live="polite"></p>' +
      '<p class="cvb-priv">' + bi("Your invoice is built on this device. When you download it, a copy is saved to your SHUNCHi profile, so you can open it again any time from My account.", "চালান আপনার ডিভাইসেই তৈরি হয়। ডাউনলোড করলে একটি কপি আপনার SHUNCHi প্রোফাইলে সেভ থাকে, যাতে আমার অ্যাকাউন্ট থেকে যেকোনো সময় আবার খুলতে পারেন।") + "</p>";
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
    var out = '<h2>' + bi("Content", "বিষয়বস্তু") + '</h2><p class="cvb-tip">' + bi("Tap a section to open it, then tap an entry to edit it. Line items are edited one at a time — the full table shows in the preview.", "সেকশন খুলতে ট্যাপ করুন, তারপর এন্ট্রিতে ট্যাপ করে সম্পাদনা করুন। আইটেম একটা করে সম্পাদনা করা হয় — পুরো টেবিল প্রিভিউতে দেখাবে।") + "</p>" + profileCard();
    SECTIONS.forEach(function (sd) {
      var open = focusSec === sd.id || !collapsed[sd.id];
      var hidden = state.secShow[sd.id] === false;
      out += '<div class="cvb-sec' + (hidden ? " off" : "") + (secDone(sd.id) ? " done" : "") + '" data-sec="' + sd.id + '">' +
        '<div class="cvb-sec-h"><button type="button" class="cvb-ic" data-act="collapse" data-sec="' + sd.id + '" aria-label="' + L("Open or close", "খুলুন বা বন্ধ করুন") + '">' + (open ? "▾" : "▸") + "</button>" +
        '<button type="button" class="cvb-sec-t" data-act="collapse" data-sec="' + sd.id + '"><span class="cvb-sec-ic">' + sd.icon + '</span><span class="cvb-sec-name">' + bi(sd.en, sd.bn) + "</span>" +
        (sd.id === "items" && state.items.length ? '<span class="cvb-sec-count">' + state.items.length + "</span>" : "") + "</button>" +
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
    if (id === "items") {
      var out = "";
      state.items.forEach(function (it, i) {
        out += '<div class="cvb-row' + (it.show === false ? " off" : "") + '" data-sec="items" data-i="' + i + '">' +
          '<span class="cvb-grip" title="' + L("Open the item to move it up or down", "উপরে বা নিচে নিতে আইটেমটি খুলুন") + '">⋮⋮</span>' +
          '<button type="button" class="cvb-row-t" data-act="open" data-sec="items" data-i="' + i + '" style="background:none;border:0;padding:0;text-align:left;cursor:pointer;font:inherit;color:inherit">' + esc(rowTitle("items", it)) +
          '<small>' + esc(String(it.qty) + " " + (it.unit || "pcs") + " × " + fmtMoney(num(it.rate), state.currency)) + "</small></button>" +
          '<button type="button" class="cvb-eye' + (it.show === false ? " off" : "") + '" data-act="eye" data-i="' + i + '" aria-label="' + L("Show or hide", "দেখান বা লুকান") + '">' + (it.show === false ? "⊘" : "◉") + "</button></div>";
      });
      if (!state.items.length) out += '<p class="cvb-sec-empty">' + bi("No items yet. Add the first one below.", "এখনো কোনো আইটেম নেই। নিচে প্রথমটি যোগ করুন।") + "</p>";
      out += '<button type="button" class="cvb-add" data-act="add" data-sec="items">+ ' + L("Add a line item", "আইটেম যোগ করুন") + "</button>";
      var t = totals(state);
      if (state.items.length) out += '<p class="cvb-row-hint">' + bi("Subtotal ", "সাবটোটাল ") + esc(fmtMoney(t.sub, state.currency)) + " · " + bi("Grand total ", "সর্বমোট ") + esc(fmtMoney(t.grand, state.currency)) + "</p>";
      return out;
    }
    return '<button type="button" class="cvb-row" data-act="open" data-sec="' + id + '"><span class="cvb-row-t">' + esc(rowTitle(id)) + '</span><span class="cvb-row-e">' + L("Edit", "সম্পাদনা") + " →</span></button>";
  }

  /* ---------------------------------------------------------------- customize tab */
  /* Real A4-ratio template miniature: the tool's own sheet renderer at
     small scale, sample content in the user's current colour/font.
     Falls back to the abstract thumb() if the render fails. */
  function miniFor(t) {
    try {
      var x = sampleState(); x.tpl = t.id;
      var h = buildInvoice(x, false).replace(/ id="[^"]*"/g, "");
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
    var cur = Object.keys(CURRENCIES).map(function (k) { return '<button type="button" data-act="currency" data-v="' + k + '" aria-pressed="' + (state.currency === k) + '">' + CURRENCIES[k].sym + " " + esc(L(CURRENCIES[k].en, CURRENCIES[k].bn)) + "</button>"; }).join("");
    return '<h2>' + bi("Customize", "সাজান") + '</h2><p class="cvb-tip">' + bi("Pick a template, colour and currency, then save your invoice as a PDF.", "টেমপ্লেট, রং ও মুদ্রা বেছে নিন, তারপর চালান PDF হিসেবে সেভ করুন।") + "</p>" +
      '<div class="cvb-grid">' +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Template", "টেমপ্লেট") + '</b><span class="cvb-sec-val">' + tplName() + '</span></div><div class="cvb-tpl">' + tp + "</div></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Colour", "রং") + '</b><span class="cvb-sec-val">' + colorLabel() + '</span></div><div class="cvb-sw">' + swHtml + "</div>" + extra + "</div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Font", "ফন্ট") + '</b><span class="cvb-sec-val">' + bi(FONTS[state.font].en, FONTS[state.font].bn) + '</span></div><div class="cvb-font">' + fs + "</div></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Text size", "লেখার আকার") + '</b><span class="cvb-sec-val">' + sizeName() + '</span></div><div class="cvb-size">' + sz + "</div></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Currency", "মুদ্রা") + '</b><span class="cvb-sec-val">' + bi(CURRENCIES[state.currency].en, CURRENCIES[state.currency].bn) + '</span></div><div class="cvb-seg" style="flex-wrap:wrap">' + cur + "</div></div>" +
      '<div class="w2"><div class="cvb-actions"><button type="button" class="btn btn-primary" data-act="pdf">' + bi("Download PDF", "PDF ডাউনলোড") + "</button>" +
      '<button type="button" class="btn btn-ghost" data-act="savefile">' + bi("Save to a file", "ফাইলে সেভ রাখুন") + "</button></div>" +
      '<div class="cvb-status" role="status"></div>' +
      '<p class="cvb-lognote" id="cvb-lognote"></p>' +
      '<p class="cvb-msg" id="cvb-msg" role="status" aria-live="polite"></p>' +
      '<div class="cvb-howto">' + bi("In the print window choose “Save as PDF” as the printer and turn OFF “Headers and footers”. Your invoice is plain text inside, so it stays easy to read and search.", "প্রিন্ট উইন্ডোতে প্রিন্টার হিসেবে “Save as PDF” বেছে নিন এবং “Headers and footers” বন্ধ করুন। চালানের লেখা সাধারণ টেক্সট হিসেবে থাকে, তাই পড়তে ও খুঁজতে সহজ।") + "</div></div>" +
      '<div class="cvb-tools w2"><button type="button" data-act="loadfile">' + L("Open a saved file", "সেভ করা ফাইল খুলুন") + '</button><button type="button" data-act="sample">' + L("Fill with an example", "উদাহরণ দিয়ে ভরুন") + '</button><input type="file" id="cvb-file" accept="application/json,.json" hidden></div>' +
      '<button type="button" class="cvb-quiet w2" data-act="clear">' + L("Start over", "নতুন করে শুরু") + "</button>" +
      '<p class="cvb-priv w2">' + bi("Your invoice is built on this device. When you download it, a copy is saved to your SHUNCHi profile, so you can open it again any time from My account.", "চালান আপনার ডিভাইসেই তৈরি হয়। ডাউনলোড করলে একটি কপি আপনার SHUNCHi প্রোফাইলে সেভ থাকে, যাতে আমার অ্যাকাউন্ট থেকে যেকোনো সময় আবার খুলতে পারেন।") + "</p></div>";
  }

  /* ---------------------------------------------------------------- Writing-help tab (simple on-device checks) */
  var aiWeakHits = null;
  function checklist() {
    var t = totals(state);
    var rows = [
      [!!state.seller.name.trim(), L("Seller name", "বিক্রেতার নাম"), L("Add your business name so the buyer knows who to pay.", "ব্যবসার নাম দিন, যাতে ক্রেতা জানে কাকে টাকা দেবে।")],
      [!!state.buyer.name.trim(), L("Buyer name", "ক্রেতার নাম"), L("Add the customer name — required when the supply is over Tk 25,000.", "ক্রেতার নাম দিন — সরবরাহ ২৫,০০০ টাকার বেশি হলে এটি জরুরি।")],
      [state.items.length > 0, L("At least one line item", "অন্তত একটি আইটেম"), L("List what was sold, with quantity and rate.", "কী বিক্রি হয়েছে, পরিমাণ ও দরসহ লিখুন।")],
      [state.items.every(function (it) { return (it.desc || "").trim(); }), L("Every item has a description", "প্রতিটি আইটেমের বিবরণ আছে"), L("A blank description cannot be checked by the buyer.", "খালি বিবরণ ক্রেতা যাচাই করতে পারে না।")],
      [!!state.invNo.trim(), L("Invoice number", "চালান নম্বর"), L("Use the next number in one unbroken sequence. Never reuse a number.", "একটানা ধারার পরের নম্বরটি ব্যবহার করুন। একই নম্বর দুবার নয়।")],
      [!!state.date, L("Invoice date", "চালানের তারিখ"), L("The date starts the payment clock.", "তারিখ থেকেই পেমেন্টের সময় গোনা শুরু।")],
      [!!state.due, L("Due date", "পরিশোধের তারিখ"), L("Write the actual date, not just “Net 14” — a date gets put in a calendar.", "শুধু “Net 14” নয়, আসল তারিখ লিখুন — তারিখ ক্যালেন্ডারে ওঠে।")],
      [true, L("VAT rate shown (" + t.rate + "%)", "ভ্যাটের হার দেখানো আছে (" + t.rate + "%)"), L("Bangladesh standard VAT is 15%. Show the rate and amount separately.", "বাংলাদেশে সাধারণ ভ্যাট ১৫%। হার ও টাকার অঙ্ক আলাদা করে দেখান।")],
      [t.grand > 0, L("Grand total over zero", "সর্বমোট শূন্যের বেশি"), L("Add items and rates so the total is more than zero.", "আইটেম ও দর যোগ করুন, যাতে মোট শূন্যের বেশি হয়।")],
      [!!state.signName.trim(), L("Signature name", "স্বাক্ষরের নাম"), L("Sign the invoice so the buyer knows who issued it.", "চালানে স্বাক্ষর করুন, যাতে ক্রেতা জানে কে দিয়েছে।")]
    ];
    return rows;
  }
  function aiPane() {
    var rows = checklist().map(function (r) {
      return '<li class="cvb-ai-hit' + (r[0] ? " ok" : "") + '"><b>' + (r[0] ? "✓" : "○") + "</b><span>" + esc(r[1]) + "<small>" + esc(r[2]) + "</small></span></li>";
    }).join("");
    var done = checklist().filter(function (r) { return r[0]; }).length;
    var weak = "";
    if (aiWeakHits) {
      weak = aiWeakHits.length ? aiWeakHits.map(function (h) {
        return '<button type="button" class="cvb-ai-hit" data-act="ai-goto" data-sec="items" data-i="' + h.i + '" data-k="items.' + h.i + '.desc">“' + esc(h.word) + '” — ' + esc(h.where) + "</button>";
      }).join("") : '<p class="cvb-ai-ok">' + bi("No vague words found in your item descriptions. Good.", "আইটেমের বিবরণে কোনো অস্পষ্ট শব্দ পাওয়া যায়নি। ভালো।") + "</p>";
    }
    var dd = daysBetween(state.date, state.due);
    var dueNote = (dd === null) ? L("Add an invoice date and a due date to see how many days the buyer has.", "ক্রেতার কত দিন সময় আছে দেখতে চালানের তারিখ ও পরিশোধের তারিখ দিন।")
      : L("Your buyer has " + dd + " day" + (dd === 1 ? "" : "s") + " to pay (from " + fmtShort(state.date) + " to " + fmtShort(state.due) + ").", "আপনার ক্রেতার পেমেন্টের জন্য " + dd + " দিন সময় আছে (" + fmtShort(state.date) + " থেকে " + fmtShort(state.due) + " পর্যন্ত)।");
    return '<h2>' + bi("Writing help", "লেখার সাহায্য") + '</h2><p class="cvb-tip">' + bi("Simple checks that run on your device. Nothing is sent anywhere.", "সহজ যাচাই আপনার ডিভাইসেই চলে। কিছুই কোথাও পাঠানো হয় না।") + "</p>" +
      '<div class="cvb-ai"><h3>' + bi("Invoice checklist", "চালানের চেকলিস্ট") + "</h3>" +
      '<p class="cvb-ai-note">' + bi(done + " of " + checklist().length + " checks pass. A valid invoice needs every one of these.", "মোট " + checklist().length + "টির মধ্যে " + done + "টি ঠিক আছে। একটি বৈধ চালানে এই সবগুলো থাকা দরকার।") + '</p><ul class="cvb-ai-list">' + rows + "</ul></div>" +
      '<div class="cvb-ai"><h3>' + bi("Payment-terms guidance", "পেমেন্টের শর্ত নিয়ে পরামর্শ") + "</h3>" +
      '<p class="cvb-ai-note">' + esc(dueNote) + "</p>" +
      '<p class="cvb-ai-note">' + bi("Agree the terms before the work starts, then repeat the same words on the invoice. Short terms get paid faster: Net 7 or Net 14 usually beats Net 30, and “Due on receipt” often works slowest because it gives the buyer no date to aim for. Always write the due date as a real date, and ask the buyer to quote the invoice number with the payment so you can match it.", "শর্ত কাজ শুরুর আগেই ঠিক করুন, তারপর চালানে একই কথা লিখুন। ছোট মেয়াদে টাকা দ্রুত আসে: Net 7 বা Net 14 সাধারণত Net 30-এর চেয়ে ভালো, আর “Due on receipt” প্রায়ই সবচেয়ে ধীর — কারণ এতে ক্রেতার সামনে কোনো তারিখ থাকে না। পরিশোধের তারিখ সবসময় আসল তারিখ হিসেবে লিখুন, আর ক্রেতাকে বলুন পেমেন্টের সাথে চালান নম্বরটি উল্লেখ করতে, যাতে আপনি মেলাতে পারেন।") + "</p>" +
      '<p class="cvb-ai-note">' + bi("If the buyer pays in part, the invoice shows the amount paid and the balance due. For a big order, ask for a deposit first and show it as the amount paid.", "ক্রেতা আংশিক টাকা দিলে চালানে পরিশোধিত টাকা ও বাকি টাকা দেখাবে। বড় অর্ডারে আগে অগ্রিম নিন, আর সেটি পরিশোধিত টাকা হিসেবে দেখান।") + "</p></div>" +
      '<div class="cvb-ai"><h3>' + bi("Weak-word check", "অস্পষ্ট শব্দ যাচাই") + "</h3>" +
      '<p class="cvb-ai-note">' + bi("Scans your item descriptions for vague words like “misc”, “various” or “etc”. A buyer approves what they can understand — “Miniket rice — 50 kg bag” beats “goods”. Tap a hit to open that item.", "আইটেমের বিবরণে “misc”, “various” বা “etc”-এর মতো অস্পষ্ট শব্দ খোঁজে। ক্রেতা সেটাই অনুমোদন করে যা সে বুঝতে পারে — “Miniket rice — 50 kg bag” কথাটা “goods” কথার চেয়ে ভালো। কোনো ফলাফলে ট্যাপ করলে সেই আইটেমটি খুলবে।") + "</p>" +
      '<button type="button" class="btn btn-ghost" data-act="ai-weak">' + bi("Check now", "এখনই যাচাই করুন") + "</button>" + weak + "</div>" +
      '<div class="cvb-ai"><h3>' + bi("VAT note", "ভ্যাট নিয়ে নোট") + "</h3>" +
      '<p class="cvb-ai-note">' + bi("Bangladesh standard VAT is 15% under the Value Added Tax and Supplementary Duty Act, 2012. VAT-registered sellers issue a tax invoice in Form VAT-6.3 (Mushak 6.3) for each taxable supply, showing the seller BIN, the VAT rate and the VAT amount separately. Buyer name, address and BIN are required when the supply is over Tk 25,000. This tool is a general invoice maker, not a Mushak form — if you are VAT-registered, issue the official VAT-6.3 form as well.", "বাংলাদেশে সাধারণ ভ্যাট ১৫% (মূল্য সংযোজন কর ও সম্পূরক শুল্ক আইন, ২০১২)। ভ্যাট নিবন্ধিত বিক্রেতা প্রতিটি করযোগ্য সরবরাহের জন্য ফরম ভ্যাট-৬.৩ (মূসক ৬.৩) চালান দেন, যেখানে বিক্রেতার BIN, ভ্যাটের হার ও ভ্যাটের টাকা আলাদা করে দেখানো হয়। সরবরাহ ২৫,০০০ টাকার বেশি হলে ক্রেতার নাম, ঠিকানা ও BIN লাগে। এই টুলটি সাধারণ চালান তৈরির জন্য, মূসক ফরম নয় — আপনি ভ্যাট নিবন্ধিত হলে অফিসিয়াল ভ্যাট-৬.৩ ফরমও দিন।") + "</p></div>";
  }

  /* ---------------------------------------------------------------- form fields + drawer */
  function fld(path, en, bn, phEn, phBn, o) {
    o = o || {};
    var v = getp(path), tag, attrs = ' data-k="' + path + '"';
    if (o.ta) tag = '<textarea rows="' + (o.rows || 4) + '"' + attrs + ' placeholder="' + esc(L(phEn || "", phBn || "")) + '" maxlength="' + (o.max || 1500) + '">' + esc(v) + "</textarea>";
    else if (o.type === "number") tag = '<input type="number"' + attrs + ' value="' + esc(v) + '" placeholder="' + esc(L(phEn || "", phBn || "")) + '" min="' + (o.min == null ? 0 : o.min) + '" step="' + (o.step || "any") + '" autocomplete="off">';
    else tag = '<input type="' + (o.type || "text") + '"' + attrs + ' value="' + esc(v) + '" placeholder="' + esc(L(phEn || "", phBn || "")) + '" maxlength="' + (o.max || 160) + '" autocomplete="off">';
    return '<label class="cvb-f' + (o.w2 ? " w2" : "") + '"><span>' + bi(en, bn) + "</span>" + tag + (o.hint ? "<small>" + bi(o.hint[0], o.hint[1]) + "</small>" : "") + "</label>";
  }
  function selFld(path, en, bn, opts) {
    var v = getp(path);
    var o = opts.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (String(v) === String(x[0]) ? " selected" : "") + ">" + esc(L(x[1], x[2])) + "</option>"; }).join("");
    return '<label class="cvb-f"><span>' + bi(en, bn) + '</span><select data-k="' + path + '">' + o + "</select></label>";
  }
  function lineAmtHtml(it) {
    return bi("Line amount: ", "লাইনের মোট: ") + "<b>" + esc(fmtMoney(itemAmount(it), state.currency)) + "</b> (" + esc(String(it.qty) + " × " + fmtMoney(num(it.rate), state.currency)) + ")";
  }
  function totalsNoteHtml() {
    var t = totals(state);
    return bi("Subtotal ", "সাবটোটাল ") + "<b>" + esc(fmtMoney(t.sub, state.currency)) + "</b> · " +
      bi("Discount ", "ছাড় ") + "<b>" + esc(fmtMoney(t.disc, state.currency)) + "</b> · " +
      bi("VAT (" + t.rate + "%) ", "ভ্যাট (" + t.rate + "%) ") + "<b>" + esc(fmtMoney(t.vat, state.currency)) + "</b> · " +
      bi("Grand total ", "সর্বমোট ") + "<b>" + esc(fmtMoney(t.grand, state.currency)) + "</b>";
  }
  function refreshDrawerNotes() {
    var la = document.getElementById("cvb-line-amt");
    if (la && drawerSec === "items" && drawerIdx >= 0 && state.items[drawerIdx]) la.innerHTML = lineAmtHtml(state.items[drawerIdx]);
    var tn = document.getElementById("cvb-totals-note");
    if (tn && drawerSec === "totals") tn.innerHTML = totalsNoteHtml();
  }
  function drawerFields(secId, idx) {
    if (secId === "seller") {
      return fld("seller.name", "Business name", "ব্যবসার নাম", "Rahim Traders", "রহিম ট্রেডার্স", { w2: true, max: 120 }) +
        fld("seller.address", "Business address", "ব্যবসার ঠিকানা", "Shop 12, Karwan Bazar, Dhaka 1215", "দোকান ১২, কারওয়ান বাজার, ঢাকা ১২১৫", { w2: true, ta: true, rows: 2, max: 300 }) +
        fld("seller.phone", "Phone", "ফোন", "01700-000000", "০১৭০০-০০০০০০", { type: "tel", max: 40 }) +
        fld("seller.email", "Email", "ইমেইল", "name@example.com", "name@example.com", { type: "email" }) +
        fld("seller.bin", "BIN / VAT no. (optional)", "BIN / ভ্যাট নম্বর (ঐচ্ছিক)", "001234567-0101", "০০১২৩৪৫৬৭-০১০১", { w2: true, max: 40, hint: ["Your Business Identification Number, if you are VAT-registered.", "আপনি ভ্যাট নিবন্ধিত হলে আপনার BIN নম্বর।"] });
    }
    if (secId === "buyer") {
      return fld("buyer.name", "Buyer name", "ক্রেতার নাম", "Karim Store", "করিম স্টোর", { w2: true, max: 120 }) +
        fld("buyer.address", "Buyer address", "ক্রেতার ঠিকানা", "House 12, Road 5, Dhanmondi, Dhaka", "বাড়ি ১২, রোড ৫, ধানমন্ডি, ঢাকা", { w2: true, ta: true, rows: 2, max: 300 }) +
        fld("buyer.phone", "Buyer phone (optional)", "ক্রেতার ফোন (ঐচ্ছিক)", "01500-777888", "০১৫০০-৭৭৭৮৮৮", { type: "tel", max: 40, hint: ["Required on a VAT invoice when the supply is over Tk 25,000.", "সরবরাহ ২৫,০০০ টাকার বেশি হলে ভ্যাট চালানে ক্রেতার বিবরণ জরুরি।"] });
    }
    if (secId === "items") {
      var it = state.items[idx], k = "items." + idx + ".";
      return fld(k + "desc", "Description", "বিবরণ", "Miniket rice — 50 kg bag", "মিনিকেট চাল — ৫০ কেজির বস্তা", { w2: true, max: 200, hint: ["Be specific: what it is, the size or pack, so the buyer can check it.", "নির্দিষ্ট করে লিখুন: কী জিনিস, কী আকার বা প্যাক, যাতে ক্রেতা যাচাই করতে পারে।"] }) +
        fld(k + "qty", "Quantity", "পরিমাণ", "10", "১০", { type: "number", min: 0, step: "any" }) +
        fld(k + "unit", "Unit", "একক", "bags", "বস্তা", { max: 20, hint: ["For example: pcs, bags, kg, hours, trips.", "যেমন: pcs, bags, kg, hours, trips।"] }) +
        fld(k + "rate", "Rate (per unit)", "দর (প্রতি একক)", "3200", "৩২০০", { type: "number", min: 0, step: "any" }) +
        '<p class="cvb-sec-note w2" id="cvb-line-amt">' + lineAmtHtml(it) + "</p>";
    }
    if (secId === "totals") {
      var out = selFld("currency", "Currency", "মুদ্রা", Object.keys(CURRENCIES).map(function (k) { return [k, CURRENCIES[k].en, CURRENCIES[k].bn]; })) +
        selFld("discKind", "Discount", "ছাড়", [["none", "No discount", "ছাড় নেই"], ["flat", "Flat amount", "নির্দিষ্ট টাকা"], ["pct", "Percentage", "শতাংশ"]]);
      if (state.discKind === "flat") out += fld("discVal", "Discount amount", "ছাড়ের টাকা", "500", "৫০০", { type: "number", min: 0, step: "any" });
      if (state.discKind === "pct") out += fld("discVal", "Discount %", "ছাড়ের শতাংশ", "10", "১০", { type: "number", min: 0, step: "any", hint: ["For example: 10 means 10% off the subtotal.", "যেমন: ১০ মানে সাবটোটালের ১০% ছাড়।"] });
      out += selFld("vatMode", "VAT rate", "ভ্যাটের হার", VAT_OPTS);
      if (state.vatMode === "custom") out += fld("vatCustom", "Custom VAT %", "নিজের ভ্যাটের হার", "7.5", "৭.৫", { type: "number", min: 0, step: "any" });
      out += '<p class="cvb-sec-note w2" id="cvb-totals-note">' + totalsNoteHtml() + "</p>" +
        '<p class="cvb-sec-note w2">' + bi("VAT is charged on the net amount (subtotal minus discount), at the standard Bangladesh rate of 15% unless another rate applies.", "ভ্যাট ধরা হয় নিট টাকার উপর (সাবটোটাল থেকে ছাড় বাদ দিয়ে), বাংলাদেশের সাধারণ হার ১৫% — অন্য হার প্রযোজ্য না হলে।") + "</p>";
      return out;
    }
    if (secId === "payment") {
      var dd = daysBetween(state.date, state.due);
      return fld("invNo", "Invoice number", "চালান নম্বর", "INV-2026-001", "INV-2026-001", { w2: true, max: 40, hint: ["Use the next number in one unbroken sequence. Never reuse a number.", "একটানা ধারার পরের নম্বরটি ব্যবহার করুন। একই নম্বর দুবার নয়।"] }) +
        fld("date", "Invoice date", "চালানের তারিখ", "", "", { type: "date", hint: ["The day you issue the invoice.", "যেদিন চালান দিচ্ছেন।"] }) +
        selFld("terms", "Payment terms", "পেমেন্টের শর্ত", TERM_OPTS) +
        fld("due", "Due date", "পরিশোধের তারিখ", "", "", { type: "date", hint: ["Write the actual date, not just the term.", "শুধু শর্ত নয়, আসল তারিখ লিখুন।"] }) +
        '<p class="cvb-sec-note w2">' + bi("Days to pay: ", "পেমেন্টের সময়: ") + "<b>" + esc(dd === null ? "—" : String(dd) + " " + L(dd === 1 ? "day" : "days", "দিন")) + "</b></p>" +
        selFld("status", "Payment status", "পেমেন্টের অবস্থা", STATUS_OPTS) +
        fld("paid", "Amount already paid", "ইতিমধ্যে পরিশোধিত টাকা", "0", "০", { type: "number", min: 0, step: "any", hint: ["Deposit or part payment received so far. The balance due is the grand total minus this.", "এখন পর্যন্ত পাওয়া অগ্রিম বা আংশিক টাকা। বাকি টাকা = সর্বমোট − এই টাকা।"] });
    }
    if (secId === "notes") {
      return fld("notes", "Notes", "নোট", "Goods delivered in full on the invoice date.", "চালানের তারিখেই পণ্য পুরোপুরি ডেলিভারি হয়েছে।", { w2: true, ta: true, rows: 3, max: 1000, hint: ["Anything the buyer should know: delivery, warranty, or a thank-you.", "ক্রেতার জানা দরকার এমন কিছু: ডেলিভারি, ওয়ারেন্টি, বা ধন্যবাদ।"] }) +
        fld("payDetails", "How to pay", "কীভাবে টাকা দেবে", "bKash / Nagad: 01700-000000. Bank: Dutch-Bangla Bank, A/C 1234567890.", "বিকাশ / নগদ: ০১৭০০-০০০০০০। ব্যাংক: ডাচ-বাংলা ব্যাংক, হিসাব ১২৩৪৫৬৭৮৯০।", { w2: true, ta: true, rows: 3, max: 600, hint: ["Bank account, bKash/Nagad number, and the name it is registered under.", "ব্যাংক হিসাব, বিকাশ/নগদ নম্বর, আর যার নামে নিবন্ধিত।"] }) +
        fld("signName", "Signature name", "স্বাক্ষরের নাম", "Rahim Uddin", "রহিম উদ্দিন", { w2: true, max: 80, hint: ["The person signing for the business.", "ব্যবসার পক্ষে যিনি স্বাক্ষর করবেন।"] });
    }
    return "";
  }
  function openDrawer(secId, idx) {
    closeDrawer();
    drawerSec = secId;
    drawerIdx = (idx == null ? -1 : idx);
    var sd = secDef(secId);
    var title = secId === "items" && idx != null && state.items[idx]
      ? (state.items[idx].desc || L("Line item", "আইটেম"))
      : rowTitle(secId);
    var dr = document.createElement("div"); dr.className = "cvb-drawer"; dr.setAttribute("role", "dialog"); dr.setAttribute("aria-modal", "true");
    var move = "";
    if (secId === "items" && idx != null && state.items[idx]) {
      var n = state.items.length;
      move = '<div class="cvb-drawer-move"><button type="button" data-act="up" data-key="items" data-i="' + idx + '"' + (idx === 0 ? " disabled" : "") + ">↑ " + L("Move up", "উপরে নিন") + "</button>" +
        '<button type="button" data-act="down" data-key="items" data-i="' + idx + '"' + (idx === n - 1 ? " disabled" : "") + ">↓ " + L("Move down", "নিচে নিন") + "</button></div>";
    }
    dr.innerHTML = '<div class="cvb-drawer-h"><button type="button" class="cvb-drawer-back" data-act="drawer-close">‹ ' + bi("Content", "বিষয়বস্তু") + '</button><div><span class="cvb-drawer-sec">' + bi(sd.en, sd.bn) + '</span><h3>' + esc(title) + '</h3></div>' +
      '<button type="button" class="cvb-drawer-x" data-act="drawer-close" aria-label="' + L("Close", "বন্ধ করুন") + '">✕</button></div>' +
      '<div class="cvb-drawer-body"><div class="cvb-grid">' + drawerFields(secId, idx) + "</div>" + move +
      (secId === "items" && idx != null ? '<button type="button" class="cvb-drawer-del" data-act="del-item" data-i="' + idx + '">' + L("Delete this item", "এই আইটেমটি মুছুন") + "</button>" : "") + "</div>" +
      '<div class="cvb-drawer-bar"><button type="button" class="btn btn-ghost cvb-drawer-preview" data-act="view" data-v="preview">' + bi("Preview", "প্রিভিউ") + '</button><button type="button" class="btn btn-primary" data-act="drawer-done">' + L("Done", "শেষ") + "</button></div>";
    root.appendChild(dr);
    if (pendingFocusK) { var f = dr.querySelector('[data-k="' + pendingFocusK + '"]'); pendingFocusK = null; if (f) f.focus(); }
  }
  function renderDrawer() { if (drawerSec) { var keep = drawerSec, ki = drawerIdx; closeDrawer(); openDrawer(keep, ki < 0 ? null : ki); } }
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
  function thumb(id) {      // tiny drawing of each template: header + invoice table
    var c = "#9AA7BD", a = "var(--accent)";
    var base = '<svg viewBox="0 0 60 80" aria-hidden="true"><rect width="60" height="80" rx="3" fill="#fff" stroke="#D5DCE8"/>';
    var row = function (y, col) { return '<rect x="8" y="' + y + '" width="44" height="2.5" rx="1.25" fill="' + (col || c) + '"/>'; };
    var tbl = function (y) { return '<rect x="8" y="' + y + '" width="44" height="7" rx="1" fill="#EDF1F7"/><rect x="8" y="' + (y + 10) + '" width="44" height="2.5" rx="1.25" fill="' + c + '"/><rect x="8" y="' + (y + 16) + '" width="44" height="2.5" rx="1.25" fill="' + c + '"/>'; };
    if (id === "modern") return base + '<rect width="60" height="20" rx="3" fill="' + a + '"/><rect x="8" y="7" width="24" height="4" rx="2" fill="#fff"/>' + tbl(28) + row(58, a) + row(64) + "</svg>";
    if (id === "minimal") return base + '<rect x="8" y="8" width="26" height="5" rx="2" fill="#111827"/>' + tbl(20) + row(52, "#111827") + row(58) + "</svg>";
    if (id === "executive") return base + '<rect width="60" height="22" rx="3" fill="' + a + '"/><rect x="17" y="7" width="26" height="4" rx="2" fill="#fff"/><rect x="21" y="14" width="18" height="2" rx="1" fill="#fff" opacity=".8"/>' + tbl(30) + row(60, a) + "</svg>";
    if (id === "bold") return base + '<rect x="0" y="6" width="60" height="18" fill="#E7EEFC"/><rect x="0" y="6" width="4" height="18" fill="' + a + '"/><rect x="9" y="11" width="28" height="5" rx="2" fill="' + a + '"/>' + tbl(30) + row(60, a) + row(66) + "</svg>";
    if (id === "elegant") return base + '<rect x="17" y="8" width="26" height="4" rx="2" fill="#1F2937"/><rect x="8" y="16" width="44" height="1" fill="' + a + '"/><rect x="8" y="18.5" width="44" height="1" fill="' + a + '"/>' + tbl(26) + row(56, a) + row(62) + "</svg>";
    if (id === "creative") return base + '<rect width="5" height="80" fill="' + a + '"/><rect x="11" y="8" width="26" height="5" rx="2" fill="' + a + '"/>' + tbl(20) + row(52) + row(58, a) + "</svg>";
    if (id === "compact") return base + '<rect x="8" y="8" width="24" height="5" rx="2" fill="' + a + '"/><rect x="8" y="17" width="44" height="2" fill="' + a + '"/>' + tbl(24) + row(56) + row(62, a) + "</svg>";
    if (id === "formal") return base + '<rect x="14" y="8" width="32" height="5" rx="2" fill="' + a + '"/><rect x="8" y="18" width="44" height="1" fill="' + a + '"/><rect x="8" y="20.5" width="44" height="1" fill="' + a + '"/>' + tbl(28) + row(58) + row(64, a) + "</svg>";
    if (id === "banner") return base + '<rect width="60" height="24" rx="3" fill="' + a + '"/><circle cx="48" cy="12" r="6" fill="#fff" opacity=".7"/><rect x="8" y="9" width="26" height="5" rx="2" fill="#fff"/>' + tbl(32) + row(62) + "</svg>";
    return base + '<rect x="14" y="8" width="32" height="5" rx="2" fill="' + a + '"/><rect x="8" y="18" width="44" height="1.5" fill="' + a + '"/>' + tbl(26) + row(56, a) + row(62) + "</svg>";
  }

  /* ---------------------------------------------------------------- invoice rendering (preview side only) */
  function tint(hex, a) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; function m(x) { return Math.round(255 - (255 - x) * a); } return "rgb(" + m(r) + "," + m(g) + "," + m(b) + ")"; }
  function secOn(d, id) { return !d.secShow || d.secShow[id] !== false; }
  function para(text) { var t = String(text || "").trim(); return t ? "<p>" + esc(t).replace(/\n/g, "<br>") + "</p>" : ""; }

  function buildInvoice(d, sample) {
    var sl = d.seller, by = d.buyer, t = totals(d), cur = d.currency;
    var head = "", bill = "", table = "", tots = "", words = "", notes = "", sign = "";
    if (secOn(d, "seller")) {
      var contact = [sl.phone, sl.email].filter(Boolean).map(function (x) { return "<span>" + esc(x) + "</span>"; }).join("");
      head = '<div class="inv-seller"><h1>' + esc(sl.name || L("Your Business", "আপনার ব্যবসা")) + "</h1>" +
        (sl.address ? '<div class="inv-addr">' + esc(sl.address).replace(/\n/g, "<br>") + "</div>" : "") +
        (contact ? '<div class="inv-ct">' + contact + "</div>" : "") +
        (sl.bin ? '<div class="inv-bin">' + esc(L("BIN: ", "BIN: ")) + esc(sl.bin) + "</div>" : "") + "</div>";
    }
    var stampCls = d.status === "paid" ? "paid" : (d.status === "partial" ? "partial" : "unpaid");
    var meta = '<div class="inv-title"><div class="inv-word">' + esc(L("INVOICE", "চালান")) + "</div>" +
      '<div class="inv-stamp ' + stampCls + '">' + esc(statusLabel(d.status)) + "</div>" +
      '<div class="inv-meta">' +
      "<div><span>" + esc(L("Invoice no.", "চালান নম্বর")) + "</span><b>" + esc(d.invNo || "—") + "</b></div>" +
      "<div><span>" + esc(L("Date", "তারিখ")) + "</span><b>" + esc(fmtDate(d.date, "en")) + "</b></div>" +
      "<div><span>" + esc(L("Due date", "পরিশোধের তারিখ")) + "</span><b>" + esc(fmtDate(d.due, "en") || "—") + "</b></div>" +
      "</div></div>";
    if (secOn(d, "buyer")) {
      bill = '<div class="inv-bill"><div class="inv-bill-h">' + esc(L("Bill to", "যার কাছে বিল")) + "</div>" +
        "<div><b>" + esc(by.name || L("Customer", "ক্রেতা")) + "</b></div>" +
        (by.address ? "<div>" + esc(by.address).replace(/\n/g, "<br>") + "</div>" : "") +
        (by.phone ? "<div>" + esc(by.phone) + "</div>" : "") + "</div>";
    }
    if (secOn(d, "items")) {
      var rows = "";
      var shown = (d.items || []).filter(function (it) { return it.show !== false; });
      if (!shown.length) rows = '<tr><td colspan="6" class="inv-empty">' + esc(L("No items yet — add line items from the Content tab.", "এখনো কোনো আইটেম নেই — বিষয়বস্তু ট্যাব থেকে আইটেম যোগ করুন।")) + "</td></tr>";
      else rows = shown.map(function (it, i) {
        return "<tr><td>" + (i + 1) + "</td><td>" + esc(it.desc || L("Item", "আইটেম")) + "</td><td>" + esc(String(it.qty)) + "</td><td>" + esc(it.unit || "pcs") + "</td><td>" + esc(fmtMoney(num(it.rate), cur)) + "</td><td>" + esc(fmtMoney(itemAmount(it), cur)) + "</td></tr>";
      }).join("");
      table = '<table class="inv-table"><thead><tr><th>#</th><th>' + esc(L("Description", "বিবরণ")) + "</th><th>" + esc(L("Qty", "পরিমাণ")) + "</th><th>" + esc(L("Unit", "একক")) + "</th><th>" + esc(L("Rate", "দর")) + "</th><th>" + esc(L("Amount", "টাকা")) + "</th></tr></thead><tbody>" + rows + "</tbody></table>";
    }
    if (secOn(d, "totals")) {
      var discLabel = d.discKind === "pct" ? L("Discount (" + num(d.discVal) + "%)", "ছাড় (" + num(d.discVal) + "%)")
        : d.discKind === "flat" ? L("Discount", "ছাড়") : "";
      tots = '<div class="inv-tots">' +
        "<div><span>" + esc(L("Subtotal", "সাবটোটাল")) + "</span><b>" + esc(fmtMoney(t.sub, cur)) + "</b></div>" +
        (t.disc > 0 ? "<div><span>" + esc(discLabel) + "</span><b>− " + esc(fmtMoney(t.disc, cur)) + "</b></div>" : "") +
        "<div><span>" + esc(L("Net amount", "নিট টাকা")) + "</span><b>" + esc(fmtMoney(t.net, cur)) + "</b></div>" +
        "<div><span>" + esc(L("VAT (" + t.rate + "%)", "ভ্যাট (" + t.rate + "%)")) + "</span><b>" + esc(fmtMoney(t.vat, cur)) + "</b></div>" +
        '<div class="inv-grand"><span>' + esc(L("Grand total", "সর্বমোট")) + "</span><b>" + esc(fmtMoney(t.grand, cur)) + "</b></div>" +
        (t.paid > 0 ? "<div><span>" + esc(L("Paid", "পরিশোধিত")) + "</span><b>− " + esc(fmtMoney(t.paid, cur)) + "</b></div>" : "") +
        '<div class="inv-due"><span>' + esc(L("Balance due", "বাকি")) + "</span><b>" + esc(fmtMoney(t.due, cur)) + "</b></div>" +
        "</div>";
      words = '<div class="inv-words">' + esc(L("Amount in words: ", "কথায় টাকার অঙ্ক: ")) + "<b>" + esc(amountInWords(d)) + "</b></div>" +
        '<div class="inv-vatnote">' + esc(t.rate > 0
          ? L("VAT " + t.rate + "% charged under the Value Added Tax and Supplementary Duty Act, 2012 (Bangladesh). Standard rate 15%.", "ভ্যাট " + t.rate + "% ধরা হয়েছে মূল্য সংযোজন কর ও সম্পূরক শুল্ক আইন, ২০১২ (বাংলাদেশ) অনুযায়ী। সাধারণ হার ১৫%।")
          : L("No VAT charged on this invoice (0% rate).", "এই চালানে কোনো ভ্যাট ধরা হয়নি (০% হার)।")) + "</div>";
    }
    if (secOn(d, "notes")) {
      notes = (d.notes.trim() || d.payDetails.trim())
        ? '<div class="inv-notes">' + para(d.notes) +
          (d.payDetails.trim() ? '<div class="inv-pay"><b>' + esc(L("How to pay", "কীভাবে টাকা দেবে")) + "</b><p>" + esc(d.payDetails).replace(/\n/g, "<br>") + "</p></div>" : "") + "</div>"
        : "";
    }
    if (secOn(d, "notes")) {
      var sig = (d.signName || "").trim() || sl.name;
      sign = '<div class="inv-sign"><div class="inv-sign-b"><div class="inv-sign-line"></div><div><b>' + esc(sig || L("Authorised signature", "অনুমোদিত স্বাক্ষর")) + '</b></div><div>' + esc(L("For ", "পক্ষে ")) + esc(sl.name || "") + "</div></div>" +
        '<div class="inv-sign-b"><div class="inv-sign-line"></div><div><b>' + esc(L("Received by", "গ্রহণকারী")) + '</b></div><div>' + esc(by.name || "") + "</div></div></div>";
    }
    var cls = "inv t-" + d.tpl + (sample ? " sample" : "");
    var fs = { s: "12px", m: "13px", l: "14px" }[d.fs];
    return '<div id="cvb-sheet" class="' + cls + '" style="--c:' + d.color + ";--c-soft:" + tint(d.color, 0.12) + ";--fs:" + fs + ";--invfont:" + FONTS[d.font].css + '">' +
      '<div class="inv-in"><div class="inv-top">' + head + meta + "</div>" + bill + table + tots + words + notes + sign +
      '<div class="inv-foot">' + esc(L("Thank you for your business.", "আমাদের সাথে ব্যবসা করার জন্য ধন্যবাদ।")) + " · SHUNCHi</div></div></div>";
  }

  var sheetWrap = $("#cvb-scale"), stage = $("#cvb-stage"), pvNote = $("#cvb-pvnote");
  var raf = 0;
  function renderPreview() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(function () {
      var sample = isEmpty();
      sheetWrap.innerHTML = buildInvoice(sample ? sampleState() : state, sample);
      pvNote.textContent = sample ? L("Example preview. Start typing to make it yours.", "এটি উদাহরণ। লিখতে শুরু করলেই আপনার চালান দেখাবে।") : L("Live preview (A4)", "লাইভ প্রিভিউ (A4)");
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

  /* ---------------------------------------------------------------- Writing-help tab logic — simple on-device checks */
  function runAiWeak() {
    var hits = [];
    state.items.forEach(function (it, i) {
      var low = String(it.desc || "").toLowerCase();
      WEAK_WORDS.forEach(function (w) {
        if (new RegExp("\\b" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b").test(low)) {
          hits.push({ word: w, where: (it.desc || L("Item", "আইটেম")).slice(0, 60), i: i });
        }
      });
    });
    aiWeakHits = hits; renderBody();
  }

  /* ---------------------------------------------------------------- events */
  function msg(t, kind) { var m = $("#cvb-msg"); if (m) { m.textContent = t || ""; m.className = "cvb-msg" + (kind ? " " + kind : ""); } }
  function onInput(e) {
    var t = e.target;
    if (t.id === "cvb-color-custom") { state.color = t.value; renderPreview(); return; }
    var k = t.getAttribute && t.getAttribute("data-k");
    if (!k) return;
    var val;
    if (t.type === "checkbox") val = t.checked;
    else if (t.type === "number") val = t.value === "" ? 0 : (isNaN(parseFloat(t.value)) ? 0 : parseFloat(t.value));
    else val = t.value;
    setp(k, val);
    if (k === "terms" && val !== "custom") setp("due", addDaysISO(state.date, TERM_DAYS[val] || 0));
    else if (k === "date" && state.terms !== "custom") setp("due", addDaysISO(val, TERM_DAYS[state.terms] || 0));
    else if (k === "due") setp("terms", "custom");
    else if (k === "status") {
      if (val === "paid") setp("paid", totals(state).grand);
      else if (val === "unpaid") setp("paid", 0);
    }
    if (t.type === "checkbox" || t.tagName === "SELECT") { renderBody(true); if (drawerSec) renderDrawer(); }
    refreshDrawerNotes();
    save(); scheduleAutosave(); renderPreview(); renderTabs();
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
    var idx = b.getAttribute("data-i");
    idx = idx === null ? null : parseInt(idx, 10);
    if (act === "view") { closeDrawer(); setView(v); return; }
    if (act === "addcontent") { toggleAddSheet(); return; }
    if (act === "ov-sec") { closeAddSheet(); focusSec = sec; collapsed[sec] = false; go(1); return; }
    if (act === "collapse") { if (focusSec === sec) focusSec = null; collapsed[sec] = !collapsed[sec]; renderBody(); return; }
    if (act === "secEye") { state.secShow[sec] = state.secShow[sec] === false; changed(true); return; }
    if (act === "open") { openDrawer(sec, idx); return; }
    if (act === "add") {
      state.items.push(blankItem());
      save(); scheduleAutosave(); renderBody(); renderTabs(); renderPreview();
      openDrawer("items", state.items.length - 1);
      return;
    }
    if (act === "up" || act === "down") {
      var j = idx + (act === "up" ? -1 : 1);
      if (idx >= 0 && j >= 0 && j < state.items.length) {
        var tmp = state.items[idx]; state.items[idx] = state.items[j]; state.items[j] = tmp;
        changed(true);
        if (drawerSec === "items") { drawerIdx = j; renderDrawer(); }
      }
      return;
    }
    if (act === "eye") { if (idx != null && state.items[idx]) { state.items[idx].show = state.items[idx].show === false; changed(true); } return; }
    if (act === "del-item") {
      if (idx != null && state.items[idx]) {
        state.items.splice(idx, 1);
        closeDrawer(); changed(true);
      }
      return;
    }
    if (act === "drawer-close" || act === "drawer-done") { closeDrawer(); changed(false); return; }
    if (act === "tpl") { state.tpl = v; changed(true); return; }
    if (act === "color") { state.color = v; changed(true); return; }
    if (act === "font") { state.font = v; changed(true); return; }
    if (act === "fs") { state.fs = v; changed(true); return; }
    if (act === "currency") { state.currency = v; changed(true); return; }
    if (act === "ai-weak") { runAiWeak(); return; }
    if (act === "ai-goto") { pendingFocusK = b.getAttribute("data-k"); openDrawer(b.getAttribute("data-sec"), idx); return; }
    if (act === "pdf") printCV();
    else if (act === "savefile") saveFile();
    else if (act === "loadprofile") fromProfile();
    else if (act === "loadfile") { var f = $("#cvb-file"); if (f) f.click(); }
    else if (act === "sample") { applyPreset("product"); closeDrawer(); changed(true); }
    else if (act === "preset") { applyPreset(v); closeDrawer(); changed(true); }
    else if (act === "clear") { if (confirm(L("Delete everything you typed and start over?", "যা লিখেছেন সব মুছে নতুন করে শুরু করবেন?"))) { state = blank(); closeDrawer(); changed(true); } }
  });
  function changed(rebuild) { save(); scheduleAutosave(); if (rebuild) renderBody(); renderTabs(); renderPreview(); }

  /* ---------------------------------------------------------------- login gate + profile copy + autosave
     Downloading (PDF or file) needs a free SHUNCHi login. The invoice is then kept
     in the person's profile (users/<uid>/appdata/invoice-maker) so it can be opened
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
      ? bi("You are logged in. Your invoice is saved to your profile when you download.", "আপনি লগইন করা আছেন। ডাউনলোড করলে চালান আপনার প্রোফাইলে সেভ থাকবে।")
      : bi("Free login needed to download. Your invoice is then saved to your profile.", "ডাউনলোড করতে ফ্রি লগইন লাগবে। এরপর চালান আপনার প্রোফাইলে সেভ থাকবে।");
    updateStatus();
    checkSaved();
  }
  var savedChecked = false, savedBanner = false;
  function checkSaved() {
    var box = $("#cvb-saved"); if (!box) return;
    if (savedBanner) return; /* banner already showing — later renders must not hide it again */
    var a = A(); if (!a || !a.user || !isEmpty() || savedChecked) { box.hidden = true; return; }
    savedChecked = true;
    a.getAppData(PROFILE_KEY).then(function (data) {
      if (!data || !data.seller || !(data.seller.name || (data.items && data.items.length))) { box.hidden = true; return; }
      box.hidden = false; savedBanner = true;
      box.innerHTML = '<span>' + bi("Your saved invoice was found in your profile", "আপনার প্রোফাইলে সেভ করা চালান পাওয়া গেছে") + (data.seller.name ? ": <b>" + esc(data.seller.name) + "</b>" : "") + '</span><button type="button" class="btn btn-primary btn-sm" data-act="loadprofile">' + L("Open it", "খুলুন") + "</button>";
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
      if (!data) { msg(L("No saved invoice in your profile yet.", "প্রোফাইলে এখনো কোনো চালান সেভ নেই।"), "err"); return; }
      var keep = { tpl: state.tpl, color: state.color, font: state.font, fs: state.fs, currency: state.currency };
      state = clean(data); for (var k in keep) state[k] = keep[k];
      save(); closeDrawer(); go(1); renderPreview();
      var b = $("#cvb-saved"); if (b) { b.hidden = true; savedBanner = false; }
    }, function () { msg(L("Could not open it. Check your internet and try again.", "খোলা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।"), "err"); });
  }
  var waiting = false;
  function needLogin() {
    msg(L("Please log in or sign up (free) to download. Your invoice will be saved to your profile.", "ডাউনলোড করতে লগইন বা সাইন আপ করুন (ফ্রি)। চালান আপনার প্রোফাইলে সেভ থাকবে।"), "err");
    flushSave();
    var a = A(); if (a && a.open) a.open("login");
    waiting = true;
  }
  function withLogin(kind) {
    if (!state.seller.name.trim()) { msg(L("Please add your business name first (Seller).", "আগে আপনার ব্যবসার নাম দিন (বিক্রেতা)।"), "err"); return; }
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
    var old = document.title; document.title = (state.seller.name.trim() || "Invoice") + " - " + (state.invNo || "Invoice");
    msg(L("Choose “Save as PDF” in the print window.", "প্রিন্ট উইন্ডোতে “Save as PDF” বেছে নিন।") + (saved ? " " + L("A copy is saved to your profile.", "একটি কপি আপনার প্রোফাইলে সেভ হয়েছে।") : " " + L("(Could not save to your profile this time.)", "(এইবার প্রোফাইলে সেভ করা যায়নি।)")), saved ? "ok" : "err");
    setTimeout(function () { window.print(); setTimeout(function () { document.title = old; }, 800); }, 60);
  }
  function doSaveFile(saved) {
    var blob = new Blob([JSON.stringify(state)], { type: "application/json" }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = ((state.invNo || "invoice").trim().replace(/[^\w\-]+/g, "-") || "invoice") + "-shunchi-invoice.json";
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    msg(L("Saved. Open this file here later to continue.", "সেভ হয়েছে। পরে এই ফাইল এখানে খুলে কাজ চালিয়ে যেতে পারবেন।") + (saved ? " " + L("A copy is also in your profile.", "একটি কপি আপনার প্রোফাইলেও আছে।") : ""), "ok");
  }
  function watchAuth() {
    setLock();
    var tries = 0, t = setInterval(function () { var a = A(); if (a && a.onChange) { clearInterval(t); a.onChange(function (u) { setLock(); savedChecked = false; savedBanner = false; autoState = u ? "idle" : "guest"; afterBody();
      if (u && waiting) { waiting = false; msg(L("You are logged in. Tap Download PDF again.", "লগইন হয়েছে। আবার “PDF ডাউনলোড” চাপুন।"), "ok"); }
      if (u) scheduleAutosave();
    }); a.ready && a.ready().then(function () { setLock(); afterBody(); }, function () {}); } else if (++tries > 80) clearInterval(t); }, 150);
  }
  function readFile(file) {
    if (file.size > 1500000) { msg(L("That file is too large.", "ফাইলটি অনেক বড়।"), "err"); return; }
    var fr = new FileReader();
    fr.onload = function () { try { state = clean(JSON.parse(fr.result)); closeDrawer(); changed(true); msg(L("File opened.", "ফাইল খোলা হয়েছে।"), "ok"); } catch (e) { msg(L("That is not a SHUNCHi invoice file.", "এটি SHUNCHi চালান ফাইল নয়।"), "err"); } };
    fr.readAsText(file);
  }

  /* ---- persistent header, mobile action bar, deep link ---- */
  function renderHead() {
    var panel = $("#cvb-top"); if (!panel || panel.querySelector(".cvb-head")) return;
    var h = document.createElement("div"); h.className = "cvb-head";
    h.innerHTML = '<span class="cvb-head-t">' + bi("Invoice Maker", "চালান মেকার") + '</span><button type="button" class="btn btn-primary cvb-head-dl" data-act="pdf">' + bi("Download PDF", "PDF ডাউনলোড") + "</button>";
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
      if (sec === "items") {
        if (state.items.length) openDrawer(sec, 0);
        else { focusSec = sec; collapsed[sec] = false; renderBody(); }
        return;
      }
      openDrawer(sec);
    } catch (e) {}
  }

  /* ---------------------------------------------------------------- start */
  load();
  renderHead(); renderMbar(); renderTabs(); renderBody(); renderPreview(); watchAuth(); deepLink();
  new MutationObserver(function () { renderBody(true); renderPreview(); if (drawerSec) renderDrawer(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  window.__invoice = { state: function () { return state; }, go: go, render: renderPreview, clean: clean, buildInvoice: buildInvoice, totals: totals, numWords: numWords, amountInWords: amountInWords, fmtMoney: fmtMoney };
})();
