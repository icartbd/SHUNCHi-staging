/* SHUNCHi Delivery Challan Builder. FlowCV-style editor, same architecture as the
   Cover Letter Builder: Overview / Content / Customize / Writing help.
   Everything runs in the browser; nothing is uploaded except the profile copy
   saved on download (see the login gate below). Loaded only by
   apps/delivery-challan.html. Data model v1: 5 sections (from, to, items,
   transport, meta). A challan is about goods, not money — there are no price
   columns anywhere. Line items are edited as entry rows + drawer (the CV
   pattern); the full items table renders only in the wide A4 preview. */
(function () {
  "use strict";
  var KEY = "shunchi-challan-v1";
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
  var UNITS = [
    ["pcs", "pcs", "পিস"], ["kg", "kg", "কেজি"], ["carton", "carton", "কার্টন"],
    ["bag", "bag", "ব্যাগ"], ["box", "box", "বাক্স"], ["dozen", "dozen", "ডজন"],
    ["litre", "litre", "লিটার"], ["packet", "packet", "প্যাকেট"]
  ];
  var VIA = [
    ["truck", "Truck", "ট্রাক"], ["van", "Van", "ভ্যান"], ["pickup", "Pickup", "পিকআপ"],
    ["courier", "Courier", "কুরিয়ার"], ["other", "Other", "অন্যান্য"]
  ];
  var MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var MONTHS_EN_S = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var MONTHS_BN = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];

  /* Section registry — single source of truth. Order is challan order. */
  var SECTIONS = [
    { id: "from", en: "From (sender)", bn: "প্রেরক", icon: "◉" },
    { id: "to", en: "To (receiver)", bn: "প্রাপক", icon: "✉" },
    { id: "items", en: "Line items", bn: "পণ্যের তালিকা", icon: "▤" },
    { id: "transport", en: "Transport", bn: "পরিবহন", icon: "▣" },
    { id: "meta", en: "Challan no. & date", bn: "চালান নম্বর ও তারিখ", icon: "≡" }
  ];
  function secDef(id) { for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i].id === id) return SECTIONS[i]; return SECTIONS[0]; }
  function unitLabel(u) { for (var i = 0; i < UNITS.length; i++) if (UNITS[i][0] === u) return L(UNITS[i][1], UNITS[i][2]); return u || ""; }
  function viaLabel(v) { for (var i = 0; i < VIA.length; i++) if (VIA[i][0] === v) return L(VIA[i][1], VIA[i][2]); return v || ""; }
  function itemTitle(it, i) {
    var name = (it.name || "").trim();
    var qty = qtyOf(it);
    var bits = [];
    if (qty > 0) bits.push(fmtQty(qty) + " " + unitLabel(it.unit));
    if ((it.note || "").trim()) bits.push((it.note || "").trim());
    return (name || L("Item " + (i + 1), "পণ্য " + (i + 1))) + (bits.length ? " — " + bits.join(" · ") : "");
  }
  function rowTitle(secId) {
    if (secId === "from") return state.from.name || L("From (sender)", "প্রেরক");
    if (secId === "to") return state.to.name || L("To (receiver)", "প্রাপক");
    if (secId === "items") {
      if (!state.items.length) return L("Line items", "পণ্যের তালিকা");
      return state.items.length + " " + L(state.items.length === 1 ? "item" : "items", "টি পণ্য") + " · " + totalLine();
    }
    if (secId === "transport") {
      var t = state.transport;
      if (t.vehicle || t.driver) return [viaLabel(t.via), t.vehicle, t.driver].filter(Boolean).join(" · ");
      return L("Transport", "পরিবহন");
    }
    if (secId === "meta") return (state.challanNo || "") + (state.date ? " · " + fmtShort(state.date) : "");
    return "";
  }

  /* ---------------------------------------------------------------- state */
  function todayISO() {
    var d = new Date();
    function p(n) { return ("0" + n).slice(-2); }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }
  function blank() {
    return { v: 1, tpl: "classic", color: COLORS[0], font: "sans", fs: "m", challanLang: "en",
      from: { name: "", address: "", phone: "" },
      to: { name: "", address: "", phone: "" },
      items: [],
      transport: { vehicle: "", driver: "", driverPhone: "", via: "truck", ref: "" },
      challanNo: "CH-2026-001", date: todayISO(),
      secShow: { from: true, to: true, items: true, transport: true, meta: true } };
  }
  function s(v, n) { return typeof v === "string" ? v.slice(0, n || 400) : (typeof v === "number" ? String(v) : ""); }
  function enumOf(v, list2, def) { return list2.indexOf(v) >= 0 ? v : def; }
  function qtyOf(it) { var q = parseFloat(it && it.qty); return isNaN(q) || q < 0 ? 0 : q; }
  function fmtQty(q) { return (Math.round(q * 100) / 100).toString(); }
  function showOf(x) { return !x || x.show !== false; }
  function cleanItem(x) {
    x = x || {};
    return { name: s(x.name, 120), qty: qtyOf(x), unit: enumOf(x.unit, UNITS.map(function (u) { return u[0]; }), "pcs"), note: s(x.note, 200), show: showOf(x) };
  }
  function clean(o) {                       /* rebuilds a full, safe v1 state from anything loaded */
    var b = blank(); o = (o && typeof o === "object") ? o : {};
    var fm = o.from || {}, to = o.to || {}, tr = o.transport || {};
    b.tpl = TEMPLATES.some(function (t) { return t.id === o.tpl; }) ? o.tpl : "classic";
    b.color = /^#[0-9a-f]{6}$/i.test(o.color || "") ? o.color : COLORS[0];
    b.font = FONTS[o.font] ? o.font : "sans";
    b.fs = ["s", "m", "l"].indexOf(o.fs) >= 0 ? o.fs : "m";
    b.challanLang = o.challanLang === "bn" ? "bn" : "en";
    b.from = { name: s(fm.name, 120), address: s(fm.address, 300), phone: s(fm.phone, 40) };
    b.to = { name: s(to.name, 120), address: s(to.address, 300), phone: s(to.phone, 40) };
    b.items = Array.isArray(o.items) ? o.items.slice(0, 40).map(cleanItem) : [];
    b.transport = { vehicle: s(tr.vehicle, 80), driver: s(tr.driver, 80), driverPhone: s(tr.driverPhone, 40),
      via: enumOf(tr.via, VIA.map(function (v) { return v[0]; }), "truck"), ref: s(tr.ref, 80) };
    b.challanNo = s(o.challanNo, 40) || "CH-2026-001";
    b.date = /^\d{4}-\d{2}-\d{2}$/.test(o.date || "") ? o.date : todayISO();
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
     is one coherent challan: receiver, items, transport and reference all match. */
  var RAHIM = { name: "Rahim Traders", address: "House 12, Road 5, Dhanmondi, Dhaka", phone: "01700-000000" };
  function PRESETS() {
    return {
      wholesale: {
        from: RAHIM,
        to: { name: "Karim Store", address: "Shop 8, Station Road, Chittagong", phone: "01800-111111" },
        items: [
          { name: "Sugar", qty: 50, unit: "kg", note: "", show: true },
          { name: "Rice (Miniket)", qty: 10, unit: "bag", note: "", show: true },
          { name: "Cooking Oil", qty: 20, unit: "litre", note: "5-litre jars", show: true }
        ],
        transport: { vehicle: "Chattogram Metro-Ta 11-2233", driver: "Karim Ahmed", driverPhone: "01900-222222", via: "truck", ref: "PO-2026-118" },
        challanNo: "CH-2026-001"
      },
      retail: {
        from: RAHIM,
        to: { name: "Nusrat's Shop", address: "House 4, Road 2, Mirpur, Dhaka", phone: "01600-333333" },
        items: [
          { name: "Biscuits", qty: 10, unit: "carton", note: "", show: true },
          { name: "Soap", qty: 25, unit: "pcs", note: "", show: true },
          { name: "Tea", qty: 5, unit: "kg", note: "Loose leaf", show: true }
        ],
        transport: { vehicle: "Dhaka Metro-Cha 45-6789", driver: "Abdul Hamid", driverPhone: "01500-444444", via: "van", ref: "" },
        challanNo: "CH-2026-002"
      },
      branch: {
        from: RAHIM,
        to: { name: "Rahim Traders — Gulshan Branch", address: "House 9, Road 11, Gulshan, Dhaka", phone: "01700-444444" },
        items: [
          { name: "Rice (Miniket)", qty: 20, unit: "bag", note: "Stock transfer — no sale", show: true },
          { name: "Cooking Oil", qty: 10, unit: "litre", note: "Stock transfer — no sale", show: true },
          { name: "Sugar", qty: 15, unit: "kg", note: "Stock transfer — no sale", show: true }
        ],
        transport: { vehicle: "Dhaka Metro-Tha 22-3344", driver: "Selim Reza", driverPhone: "01600-555555", via: "pickup", ref: "TRF-2026-07" },
        challanNo: "CH-2026-003"
      },
      returns: {
        from: RAHIM,
        to: { name: "Delta Distribution Ltd.", address: "Motijheel Commercial Area, Dhaka", phone: "01500-555555" },
        items: [
          { name: "Biscuits", qty: 2, unit: "carton", note: "Returned — damaged packs", show: true },
          { name: "Soap", qty: 5, unit: "pcs", note: "Returned — wrong shade", show: true }
        ],
        transport: { vehicle: "", driver: "Courier rider", driverPhone: "01700-666666", via: "courier", ref: "RET-2026-02" },
        challanNo: "CH-2026-004"
      }
    };
  }
  function applyPreset(kind) {
    var keep = { tpl: state.tpl, color: state.color, font: state.font, fs: state.fs, challanLang: state.challanLang };
    var p = PRESETS()[kind] || PRESETS().wholesale;
    state = clean(p);
    for (var k in keep) state[k] = keep[k];
    state.date = todayISO();
  }
  function sampleState() {
    var p = PRESETS().wholesale;
    var x = clean(p);
    x.tpl = state.tpl; x.color = state.color; x.font = state.font; x.fs = state.fs; x.challanLang = state.challanLang;
    x.date = todayISO();
    return x;
  }

  var state = blank();
  var step = 0; /* editor tab index: 0 Overview, 1 Content, 2 Customize, 3 Writing help */
  var collapsed = {}; /* section id -> true when collapsed in the Content tab */
  var focusSec = null; /* section id to open expanded when entering the Content tab */
  var drawerSec = null, drawerIdx = -1, pendingFocusK = null;

  function isEmpty() {
    var fm = state.from, to = state.to, tr = state.transport;
    return !(fm.name || fm.address || fm.phone || to.name || to.address || to.phone ||
      state.items.length || tr.vehicle || tr.driver || tr.driverPhone || tr.ref);
  }
  function getp(path) { if (!path) return undefined; var o = state; path.split(".").forEach(function (k) { o = o == null ? o : o[k]; }); return o; }
  function setp(path, val) {
    if (!path) return;
    var ks = path.split("."), o = state;
    for (var i = 0; i < ks.length - 1; i++) o = o[ks[i]];
    o[ks[ks.length - 1]] = val;
  }
  function secDone(id) {
    if (id === "from") return !!(state.from.name && state.from.phone);
    if (id === "to") return !!state.to.name.trim();
    if (id === "items") return state.items.length > 0 && state.items.every(function (it) { return (it.name || "").trim() && qtyOf(it) > 0; });
    if (id === "transport") return !!(state.transport.vehicle || state.transport.driver);
    if (id === "meta") return !!(state.challanNo || "").trim();
    return false;
  }
  function doneCount() { return SECTIONS.filter(function (sd) { return secDone(sd.id); }).length; }
  function visibleItems(d) { d = d || state; return (d.items || []).filter(function (it) { return showOf(it); }); }
  function totalQty(d) { d = d || state; var n = 0; visibleItems(d).forEach(function (it) { n += qtyOf(it); }); return n; }
  function totalsByUnit(d) {
    d = d || state;
    var t = {};
    visibleItems(d).forEach(function (it) {
      var q = qtyOf(it);
      if (q > 0) { var u = it.unit || "pcs"; t[u] = (t[u] || 0) + q; }
    });
    return t;
  }
  function totalLine(d) {
    d = d || state;
    var t = totalsByUnit(d), keys = Object.keys(t);
    if (!keys.length) return L("No quantity yet", "এখনো পরিমাণ নেই");
    return keys.map(function (u) { return fmtQty(t[u]) + " " + unitLabel(u); }).join(" · ");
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
  function counter() { var c = $("#cvb-sc"); if (c) { c.textContent = state.items.length + " " + L(state.items.length === 1 ? "item" : "items", "টি পণ্য") + " · " + totalLine(); } }

  /* ---------------------------------------------------------------- overview tab */
  function overviewPane() {
    var done = doneCount();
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
      '<div class="cvb-ov-stat"><b>' + state.items.length + "</b><span>" + bi("Line items", "পণ্যের লাইন") + "</span></div>" +
      '<div class="cvb-ov-stat"><b>' + fmtQty(totalQty(state)) + "</b><span>" + bi("Total quantity", "মোট পরিমাণ") + "</span></div></div>" +
      '<div class="cvb-status" role="status"></div>' +
      '<div class="cvb-ov-list">' + rows + "</div>" +
      '<span class="cvb-lab">' + bi("Start from a preset", "প্রিসেট থেকে শুরু করুন") + '</span>' +
      '<div class="cvb-tools" style="margin-top:0;padding-top:0;border-top:0"><button type="button" data-act="preset" data-v="wholesale">' + L("Wholesale delivery", "পাইকারি ডেলিভারি") + '</button><button type="button" data-act="preset" data-v="retail">' + L("Retail delivery", "খুচরা ডেলিভারি") + '</button><button type="button" data-act="preset" data-v="branch">' + L("Inter-branch transfer", "শাখায় স্থানান্তর") + '</button><button type="button" data-act="preset" data-v="returns">' + L("Return goods", "ফেরত পণ্য") + "</button></div>" +
      '<div class="cvb-actions"><button type="button" class="btn btn-primary" data-act="pdf">' + bi("Download PDF", "PDF ডাউনলোড") + '</button>' +
      '<button type="button" class="btn btn-ghost" data-act="savefile">' + bi("Save to a file", "ফাইলে সেভ রাখুন") + "</button></div>" +
      '<div class="cvb-tools"><button type="button" data-act="loadfile">' + L("Open a saved file", "সেভ করা ফাইল খুলুন") + '</button><button type="button" data-act="sample">' + L("Fill with an example", "উদাহরণ দিয়ে ভরুন") + '</button><input type="file" id="cvb-file" accept="application/json,.json" hidden></div>' +
      '<button type="button" class="cvb-quiet" data-act="clear">' + L("Start over", "নতুন করে শুরু") + "</button>" +
      '<p class="cvb-msg" id="cvb-msg" role="status" aria-live="polite"></p>' +
      '<p class="cvb-priv">' + bi("Your challan is built on this device. When you download it, a copy is saved to your SHUNCHi profile, so you can open it again any time from My account.", "চালান আপনার ডিভাইসেই তৈরি হয়। ডাউনলোড করলে একটি কপি আপনার SHUNCHi প্রোফাইলে সেভ থাকে, যাতে আমার অ্যাকাউন্ট থেকে যেকোনো সময় আবার খুলতে পারেন।") + "</p>";
  }

  /* ---------------------------------------------------------------- content tab */
  function itemRow(it, i) {
    var off = !showOf(it);
    return '<div class="cvb-row' + (off ? " off" : "") + '" data-i="' + i + '">' +
      '<span class="cvb-grip" title="' + L("Item", "পণ্য") + " " + (i + 1) + '">⋮⋮</span>' +
      '<button type="button" class="cvb-row-t" data-act="open-item" data-i="' + i + '" style="border:0;background:transparent;text-align:left;cursor:pointer;padding:0;font:inherit;color:inherit"><span>' + esc((it.name || "").trim() || L("Item " + (i + 1), "পণ্য " + (i + 1))) + "</span>" +
      '<small>' + esc((qtyOf(it) > 0 ? fmtQty(qtyOf(it)) + " " + unitLabel(it.unit) : L("No quantity yet", "এখনো পরিমাণ নেই")) + ((it.note || "").trim() ? " · " + (it.note || "").trim() : "")) + "</small></button>" +
      '<span class="cvb-row-actions">' +
      '<button type="button" class="cvb-eye' + (off ? " off" : "") + '" data-act="itemEye" data-i="' + i + '" aria-label="' + L("Show or hide this item", "এই পণ্যটি দেখান বা লুকান") + '" aria-pressed="' + (!off) + '">' + (off ? "⊘" : "◉") + "</button>" +
      "</span></div>";
  }
  function profileCard() {
    var fm = state.from, nm = (fm.name || "").trim();
    var contact = [fm.phone, fm.address].filter(Boolean).join(" · ");
    var initials = nm ? nm.split(/\s+/).map(function (w) { return w.charAt(0); }).join("").slice(0, 2).toUpperCase() : "";
    return '<div class="cvb-profile"><div class="cvb-profile-img">' + esc(initials || "◉") + '</div>' +
      '<div class="cvb-profile-t"><b>' + esc(nm || L("Your business", "আপনার ব্যবসা")) + "</b><span>" + esc(contact || L("Add your business details", "আপনার ব্যবসার তথ্য যোগ করুন")) + "</span></div>" +
      '<button type="button" class="cvb-profile-edit" data-act="open" data-sec="from">' + L("Edit", "সম্পাদনা") + "</button></div>";
  }
  function contentPane() {
    var out = '<h2>' + bi("Content", "বিষয়বস্তু") + '</h2><p class="cvb-tip">' + bi("Tap a section to open it and edit it. Tap an item to edit it. Use the eye to hide a section or an item from the challan.", "সেকশন খুলতে ট্যাপ করে সম্পাদনা করুন। পণ্যে ট্যাপ করলে সেটি সম্পাদনা করা যায়। চোখের চিহ্ন দিয়ে কোনো সেকশন বা পণ্য চালান থেকে লুকাতে পারেন।") + "</p>" + profileCard();
    SECTIONS.forEach(function (sd) {
      var open = focusSec === sd.id || !collapsed[sd.id];
      var hidden = state.secShow[sd.id] === false;
      out += '<div class="cvb-sec' + (hidden ? " off" : "") + (secDone(sd.id) ? " done" : "") + '" data-sec="' + sd.id + '">' +
        '<div class="cvb-sec-h"><button type="button" class="cvb-ic" data-act="collapse" data-sec="' + sd.id + '" aria-label="' + L("Open or close", "খুলুন বা বন্ধ করুন") + '">' + (open ? "▾" : "▸") + "</button>" +
        '<button type="button" class="cvb-sec-t" data-act="collapse" data-sec="' + sd.id + '"><span class="cvb-sec-ic">' + sd.icon + '</span><span class="cvb-sec-name">' + bi(sd.en, sd.bn) + "</span>" +
        (secDone(sd.id) ? '<span class="cvb-sec-count">✓</span>' : "") + "</button>" +
        '<button type="button" class="cvb-sec-eye' + (hidden ? " off" : "") + '" data-act="secEye" data-sec="' + sd.id + '" aria-label="' + L("Show or hide this section", "এই সেকশন দেখান বা লুকান") + '" aria-pressed="' + (!hidden) + '">' + (hidden ? "⊘" : "◉") + "</button></div>";
      if (open) {
        out += '<div class="cvb-sec-body">';
        if (sd.id === "items") {
          if (state.items.length) {
            out += state.items.map(function (it, i) { return itemRow(it, i); }).join("");
            out += '<p class="cvb-row-hint">' + bi("Open an item to move it up or down. The order here is the order on the challan.", "পণ্য সাজাতে পণ্যটি খুলে উপরে বা নিচে নিন। এখানে যে ক্রম, চালানেও সেই ক্রম থাকবে।") + "</p>";
          } else {
            out += '<p class="cvb-sec-empty">' + bi("No items yet. Add the first item below.", "এখনো কোনো পণ্য নেই। নিচে প্রথম পণ্যটি যোগ করুন।") + "</p>";
          }
          out += '<button type="button" class="cvb-add" data-act="add-item">+ ' + L("Add item", "পণ্য যোগ করুন") + "</button>";
        } else {
          out += '<button type="button" class="cvb-row" data-act="open" data-sec="' + sd.id + '"><span class="cvb-row-t">' + esc(rowTitle(sd.id)) + '</span><span class="cvb-row-e">' + L("Edit", "সম্পাদনা") + " →</span></button>";
        }
        out += "</div>";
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
      var h = buildChallan(x, false).replace(/ id="[^"]*"/g, "");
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
    return state.challanLang === "bn" ? bi("Bangla", "বাংলা") : bi("English", "ইংরেজি");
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
    var lg = [["en", "English"], ["bn", "বাংলা"]].map(function (x) { return '<button type="button" data-act="challanlang" data-v="' + x[0] + '" aria-pressed="' + (state.challanLang === x[0]) + '">' + x[1] + "</button>"; }).join("");
    return '<h2>' + bi("Customize", "সাজান") + '</h2><p class="cvb-tip">' + bi("Pick a template and colour, then save your challan as a PDF.", "টেমপ্লেট ও রং বেছে নিন, তারপর চালান PDF হিসেবে সেভ করুন।") + "</p>" +
      '<div class="cvb-grid">' +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Template", "টেমপ্লেট") + '</b><span class="cvb-sec-val">' + tplName() + '</span></div><div class="cvb-tpl">' + tp + "</div></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Colour", "রং") + '</b><span class="cvb-sec-val">' + colorLabel() + '</span></div><div class="cvb-sw">' + swHtml + "</div>" + extra + "</div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Font", "ফন্ট") + '</b><span class="cvb-sec-val">' + bi(FONTS[state.font].en, FONTS[state.font].bn) + '</span></div><div class="cvb-font">' + fs + "</div></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Text size", "লেখার আকার") + '</b><span class="cvb-sec-val">' + sizeName() + '</span></div><div class="cvb-size">' + sz + "</div></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Challan headings and date in", "চালানের শিরোনাম ও তারিখ") + '</b><span class="cvb-sec-val">' + langName() + '</span></div><div class="cvb-seg">' + lg + "</div></div>" +
      '<div class="w2"><div class="cvb-actions"><button type="button" class="btn btn-primary" data-act="pdf">' + bi("Download PDF", "PDF ডাউনলোড") + "</button>" +
      '<button type="button" class="btn btn-ghost" data-act="savefile">' + bi("Save to a file", "ফাইলে সেভ রাখুন") + "</button></div>" +
      '<div class="cvb-status" role="status"></div>' +
      '<p class="cvb-lognote" id="cvb-lognote"></p>' +
      '<p class="cvb-msg" id="cvb-msg" role="status" aria-live="polite"></p>' +
      '<div class="cvb-howto">' + bi("In the print window choose “Save as PDF” as the printer and turn OFF “Headers and footers”. Print two copies: one stays with the receiver, and the signed copy comes back to you.", "প্রিন্ট উইন্ডোতে প্রিন্টার হিসেবে “Save as PDF” বেছে নিন এবং “Headers and footers” বন্ধ করুন। দুই কপি ছাপান: এক কপি প্রাপকের কাছে থাকবে, আর স্বাক্ষর করা কপিটি আপনার কাছে ফিরে আসবে।") + "</div></div>" +
      '<div class="cvb-tools w2"><button type="button" data-act="loadfile">' + L("Open a saved file", "সেভ করা ফাইল খুলুন") + '</button><button type="button" data-act="sample">' + L("Fill with an example", "উদাহরণ দিয়ে ভরুন") + '</button><input type="file" id="cvb-file" accept="application/json,.json" hidden></div>' +
      '<button type="button" class="cvb-quiet w2" data-act="clear">' + L("Start over", "নতুন করে শুরু") + "</button>" +
      '<p class="cvb-priv w2">' + bi("Your challan is built on this device. When you download it, a copy is saved to your SHUNCHi profile, so you can open it again any time from My account.", "চালান আপনার ডিভাইসেই তৈরি হয়। ডাউনলোড করলে একটি কপি আপনার SHUNCHi প্রোফাইলে সেভ থাকে, যাতে আমার অ্যাকাউন্ট থেকে যেকোনো সময় আবার খুলতে পারেন।") + "</p></div>";
  }

  /* ---------------------------------------------------------------- Writing-help tab (simple on-device checks) */
  var helpChecklist = null, helpTransport = null, helpQty = null;
  function checkListHTML(results) {
    if (!results) return "";
    var ok = results.filter(function (r) { return r.ok; }).length;
    return '<p class="cvb-ai-count">' + L(ok + " of " + results.length + " checks pass.", results.length + "টি যাচাইয়ের মধ্যে " + ok + "টি ঠিক আছে।") + "</p>" +
      '<ul class="cvb-ai-list">' + results.map(function (r) {
        return '<li class="cvb-ai-hit"><b>' + (r.ok ? "✓" : "✕") + '</b><span>' + esc(r.text) + (r.ok ? "" : '<small>' + esc(r.fix) + "</small>") + "</span></li>";
      }).join("") + "</ul>";
  }
  function helpPane() {
    return '<h2>' + bi("Writing help", "লেখার সাহায্য") + '</h2><p class="cvb-tip">' + bi("Simple checks that run on your device. Nothing is sent anywhere.", "সহজ যাচাই আপনার ডিভাইসেই চলে। কিছুই কোথাও পাঠানো হয় না।") + "</p>" +
      '<div class="cvb-ai"><h3>' + bi("Challan checklist", "চালানের চেকলিস্ট") + "</h3>" +
      '<p class="cvb-ai-note">' + bi("What a challan must show in Bangladesh trade: challan number and date, sender and receiver, every item with quantity and unit, transport details, and signatures.", "বাংলাদেশের বাণিজ্যে চালানে যা থাকতেই হয়: চালান নম্বর ও তারিখ, প্রেরক ও প্রাপক, প্রতিটি পণ্যের পরিমাণ ও একক, পরিবহনের বিবরণ, আর স্বাক্ষর।") + '</p>' +
      '<button type="button" class="btn btn-ghost" data-act="help-checklist">' + bi("Check now", "এখনই যাচাই করুন") + "</button>" + checkListHTML(helpChecklist) + "</div>" +
      '<div class="cvb-ai"><h3>' + bi("Transport details", "পরিবহনের বিবরণ") + "</h3>" +
      '<p class="cvb-ai-note">' + bi("Write the vehicle number exactly as it is on the number plate, and the driver’s name and phone so the receiver can call if the goods are late. For a courier, write the courier’s name as the vehicle and the rider’s phone. If the goods go to your own branch, write the branch name as the receiver and add “Stock transfer — no sale” in the item remarks.", "গাড়ির নম্বর নম্বর প্লেটে যেমন আছে ঠিক তেমন লিখুন, আর চালকের নাম ও ফোন দিন যাতে পণ্য দেরি হলে প্রাপক ফোন করতে পারেন। কুরিয়ার হলে গাড়ির জায়গায় কুরিয়ারের নাম আর রাইডারের ফোন লিখুন। নিজের শাখায় পাঠালে প্রাপকের জায়গায় শাখার নাম লিখুন আর পণ্যের মন্তব্যে “Stock transfer — no sale” যোগ করুন।") + '</p>' +
      '<button type="button" class="btn btn-ghost" data-act="help-transport">' + bi("Check now", "এখনই যাচাই করুন") + "</button>" + checkListHTML(helpTransport) + "</div>" +
      '<div class="cvb-ai"><h3>' + bi("Quantities", "পরিমাণ") + "</h3>" +
      '<p class="cvb-ai-note">' + bi("Quantities are grouped by unit on the challan, because pcs, kg and cartons cannot be added together. Check that every item has a quantity and the right unit, and that no item name is repeated.", "চালানে পরিমাণ একক অনুযায়ী গুচ্ছ করা হয়, কারণ পিস, কেজি আর কার্টন একসাথে যোগ করা যায় না। প্রতিটি পণ্যের পরিমাণ ও সঠিক একক আছে কি না, আর কোনো পণ্যের নাম দুবার আসেনি কি না, তা যাচাই করুন।") + '</p>' +
      '<button type="button" class="btn btn-ghost" data-act="help-qty">' + bi("Check now", "এখনই যাচাই করুন") + "</button>" + checkListHTML(helpQty) + "</div>";
  }
  function runHelpChecklist() {
    var fm = state.from, to = state.to, tr = state.transport;
    helpChecklist = [
      { text: L("Challan number is filled in", "চালান নম্বর দেওয়া আছে"), ok: !!(state.challanNo || "").trim(), fix: L("Add the challan number in Challan no. & date.", "চালান নম্বর ও তারিখ সেকশনে নম্বর দিন।") },
      { text: L("Date is filled in", "তারিখ দেওয়া আছে"), ok: !!state.date, fix: L("Add the date in Challan no. & date.", "চালান নম্বর ও তারিখ সেকশনে তারিখ দিন।") },
      { text: L("Sender name and phone are filled in", "প্রেরকের নাম ও ফোন দেওয়া আছে"), ok: !!(fm.name && fm.phone), fix: L("Add your business name and phone in From.", "প্রেরক সেকশনে আপনার ব্যবসার নাম ও ফোন দিন।") },
      { text: L("Receiver name is filled in", "প্রাপকের নাম দেওয়া আছে"), ok: !!to.name.trim(), fix: L("Add the receiver's name in To.", "প্রাপক সেকশনে নাম দিন।") },
      { text: L("Receiver address is filled in", "প্রাপকের ঠিকানা দেওয়া আছে"), ok: !!to.address.trim(), fix: L("Add the delivery address in To.", "প্রাপক সেকশনে ডেলিভারির ঠিকানা দিন।") },
      { text: L("At least one item is listed", "অন্তত একটি পণ্য আছে"), ok: state.items.length > 0, fix: L("Add an item in Line items.", "পণ্যের তালিকায় একটি পণ্য যোগ করুন।") },
      { text: L("Every item has a name and a quantity", "প্রতিটি পণ্যের নাম ও পরিমাণ আছে"), ok: state.items.length > 0 && state.items.every(function (it) { return (it.name || "").trim() && qtyOf(it) > 0; }), fix: L("Open each item and fill in its name and quantity.", "প্রতিটি পণ্য খুলে নাম ও পরিমাণ দিন।") },
      { text: L("Vehicle number or driver is filled in", "গাড়ির নম্বর বা চালকের নাম দেওয়া আছে"), ok: !!(tr.vehicle || tr.driver), fix: L("Add the vehicle number and driver in Transport.", "পরিবহন সেকশনে গাড়ির নম্বর ও চালকের নাম দিন।") },
      { text: L("Signature blocks will print", "স্বাক্ষরের ঘর ছাপা হবে"), ok: true, fix: "" }
    ];
    renderBody();
  }
  function runHelpTransport() {
    var tr = state.transport;
    helpTransport = [
      { text: L("Vehicle number is filled in", "গাড়ির নম্বর দেওয়া আছে"), ok: !!tr.vehicle.trim(), fix: L("Add the vehicle number. For a courier, write the courier's name here.", "গাড়ির নম্বর দিন। কুরিয়ার হলে এখানে কুরিয়ারের নাম লিখুন।") },
      { text: L("Driver name is filled in", "চালকের নাম দেওয়া আছে"), ok: !!tr.driver.trim(), fix: L("Add the driver's name so the receiver knows who is coming.", "চালকের নাম দিন, যাতে প্রাপক জানেন কে আসছেন।") },
      { text: L("Driver phone is filled in", "চালকের ফোন দেওয়া আছে"), ok: !!tr.driverPhone.trim(), fix: L("Add the driver's phone so the receiver can call if the goods are late.", "চালকের ফোন দিন, যাতে পণ্য দেরি হলে প্রাপক ফোন করতে পারেন।") },
      { text: L("Transport type is chosen", "পরিবহনের ধরন বাছা আছে"), ok: !!tr.via, fix: L("Choose truck, van, pickup or courier.", "ট্রাক, ভ্যান, পিকআপ বা কুরিয়ার বাছুন।") },
      { text: L("Invoice or PO reference is filled in (if there is one)", "ইনভয়েস বা পিও রেফারেন্স দেওয়া আছে (যদি থাকে)"), ok: !!tr.ref.trim(), fix: L("If this delivery relates to an invoice or PO, write its number.", "এই ডেলিভারি কোনো ইনভয়েস বা পিওর সাথে জড়িত হলে তার নম্বর লিখুন।") }
    ];
    renderBody();
  }
  function runHelpQty() {
    var seen = {}, dupes = [];
    state.items.forEach(function (it) {
      var n = (it.name || "").trim().toLowerCase();
      if (n) { if (seen[n]) dupes.push(it.name); seen[n] = true; }
    });
    var t = totalsByUnit(state);
    var totalText = Object.keys(t).length ? Object.keys(t).map(function (u) { return fmtQty(t[u]) + " " + unitLabel(u); }).join(" · ") : L("No quantity yet", "এখনো পরিমাণ নেই");
    helpQty = [
      { text: L("Total quantity: ", "মোট পরিমাণ: ") + totalText + " (" + state.items.length + " " + L(state.items.length === 1 ? "item" : "items", "টি পণ্য") + ")", ok: Object.keys(t).length > 0, fix: L("Add quantities to your items.", "পণ্যগুলোতে পরিমাণ দিন।") },
      { text: L("Every item has a quantity above zero", "প্রতিটি পণ্যের পরিমাণ শূন্যের বেশি"), ok: state.items.length > 0 && state.items.every(function (it) { return qtyOf(it) > 0; }), fix: L("Open the item and set a quantity.", "পণ্যটি খুলে পরিমাণ দিন।") },
      { text: L("Every item has a unit", "প্রতিটি পণ্যের একক আছে"), ok: state.items.every(function (it) { return !!it.unit; }), fix: L("Choose pcs, kg, carton or another unit for each item.", "প্রতিটি পণ্যের জন্য পিস, কেজি, কার্টন বা অন্য একক বাছুন।") },
      { text: L("No item name is repeated", "কোনো পণ্যের নাম দুবার আসেনি"), ok: dupes.length === 0, fix: L("Repeated name: ", "দুবার এসেছে: ") + dupes.join(", ") + ". " + L("Combine them into one line.", "দুটিকে এক লাইনে মিলিয়ে দিন।") }
    ];
    renderBody();
  }

  /* ---------------------------------------------------------------- form fields + drawer */
  function fld(path, en, bn, phEn, phBn, o) {
    o = o || {};
    var v = getp(path), tag, attrs = ' data-k="' + path + '"';
    if (o.ta) tag = '<textarea rows="' + (o.rows || 4) + '"' + attrs + ' placeholder="' + esc(L(phEn || "", phBn || "")) + '" maxlength="' + (o.max || 1500) + '">' + esc(v) + "</textarea>";
    else tag = '<input type="' + (o.type || "text") + '"' + attrs + ' value="' + esc(v == null ? "" : v) + '" placeholder="' + esc(L(phEn || "", phBn || "")) + '" maxlength="' + (o.max || 160) + '" autocomplete="off"' + (o.type === "number" ? ' min="0" step="any"' : "") + ">";
    return '<label class="cvb-f' + (o.w2 ? " w2" : "") + '"><span>' + bi(en, bn) + "</span>" + tag + (o.hint ? "<small>" + bi(o.hint[0], o.hint[1]) + "</small>" : "") + "</label>";
  }
  function selFld(path, en, bn, opts) {
    var v = getp(path);
    var o = opts.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (v === x[0] ? " selected" : "") + ">" + esc(L(x[1], x[2])) + "</option>"; }).join("");
    return '<label class="cvb-f"><span>' + bi(en, bn) + '</span><select data-k="' + path + '">' + o + "</select></label>";
  }
  function drawerFields(secId, idx) {
    if (secId === "from") {
      return fld("from.name", "Business name", "ব্যবসার নাম", "Rahim Traders", "রহিম ট্রেডার্স", { w2: true, max: 120 }) +
        fld("from.address", "Address", "ঠিকানা", "House 12, Road 5, Dhanmondi, Dhaka", "বাড়ি ১২, রোড ৫, ধানমন্ডি, ঢাকা", { w2: true, ta: true, rows: 3, max: 300 }) +
        fld("from.phone", "Phone", "ফোন", "01700-000000", "০১৭০০-০০০০০০", { type: "tel", max: 40 });
    }
    if (secId === "to") {
      return fld("to.name", "Receiver name", "প্রাপকের নাম", "Karim Store", "করিম স্টোর", { w2: true, max: 120 }) +
        fld("to.address", "Delivery address", "ডেলিভারির ঠিকানা", "Shop 8, Station Road, Chittagong", "দোকান ৮, স্টেশন রোড, চট্টগ্রাম", { w2: true, ta: true, rows: 3, max: 300 }) +
        fld("to.phone", "Phone", "ফোন", "01800-111111", "০১৮০০-১১১১১১", { type: "tel", max: 40 });
    }
    if (secId === "items") {
      var p = "items." + idx + ".";
      return fld(p + "name", "Item name", "পণ্যের নাম", "Sugar", "চিনি", { w2: true, max: 120 }) +
        fld(p + "qty", "Quantity", "পরিমাণ", "10", "১০", { type: "number", max: 12 }) +
        selFld(p + "unit", "Unit", "একক", UNITS) +
        fld(p + "note", "Remarks (optional)", "মন্তব্য (ঐচ্ছিক)", "5-litre jars", "৫ লিটারের জার", { w2: true, max: 200, hint: ["Model, colour, batch or serial number — anything the receiver should check.", "মডেল, রং, ব্যাচ বা সিরিয়াল নম্বর — প্রাপকের যা যাচাই করা দরকার।"] }) +
        '<div class="cvb-count w2" id="cvb-sc"></div>';
    }
    if (secId === "transport") {
      return selFld("transport.via", "Transport type", "পরিবহনের ধরন", VIA) +
        fld("transport.vehicle", "Vehicle no.", "গাড়ির নম্বর", "Dhaka Metro-Ta 11-2233", "ঢাকা মেট্রো-ট ১১-২২৩৩", { w2: true, max: 80 }) +
        fld("transport.driver", "Driver name", "চালকের নাম", "Karim Ahmed", "করিম আহমেদ", { w2: true, max: 80 }) +
        fld("transport.driverPhone", "Driver phone", "চালকের ফোন", "01900-222222", "০১৯০০-২২২২২২", { type: "tel", max: 40 }) +
        fld("transport.ref", "Invoice / PO ref. (optional)", "ইনভয়েস / পিও রেফ. (ঐচ্ছিক)", "PO-2026-118", "পিও-২০২৬-১১৮", { w2: true, max: 80, hint: ["The invoice or purchase order this delivery relates to.", "এই ডেলিভারি যে ইনভয়েস বা পারচেজ অর্ডারের সাথে জড়িত।"] });
    }
    if (secId === "meta") {
      return fld("challanNo", "Challan no.", "চালান নম্বর", "CH-2026-001", "CH-2026-001", { w2: true, max: 40 }) +
        '<div class="cvb-helper w2"><button type="button" data-act="nextno">' + L("Use the next number", "পরের নম্বরটি ব্যবহার করুন") + "</button></div>" +
        fld("date", "Date", "তারিখ", "", "", { type: "date", w2: true, hint: ["The date the goods leave your shop.", "যে তারিখে পণ্য আপনার দোকান ছাড়বে।"] });
    }
    return "";
  }
  function openDrawer(secId, idx) {
    closeDrawer();
    drawerSec = secId; drawerIdx = (typeof idx === "number" ? idx : -1);
    var sd = secDef(secId);
    var title = secId === "items" && drawerIdx >= 0 ? itemTitle(state.items[drawerIdx], drawerIdx) : rowTitle(secId);
    var dr = document.createElement("div"); dr.className = "cvb-drawer"; dr.setAttribute("role", "dialog"); dr.setAttribute("aria-modal", "true");
    var move = "";
    if (secId === "items" && drawerIdx >= 0 && drawerIdx < state.items.length) {
      var n = state.items.length;
      move = '<div class="cvb-drawer-move"><button type="button" data-act="up" data-key="items" data-i="' + drawerIdx + '"' + (drawerIdx === 0 ? " disabled" : "") + ">↑ " + L("Move up", "উপরে নিন") + "</button>" +
        '<button type="button" data-act="down" data-key="items" data-i="' + drawerIdx + '"' + (drawerIdx === n - 1 ? " disabled" : "") + ">↓ " + L("Move down", "নিচে নিন") + "</button></div>";
    }
    dr.innerHTML = '<div class="cvb-drawer-h"><button type="button" class="cvb-drawer-back" data-act="drawer-close">‹ ' + bi("Content", "বিষয়বস্তু") + '</button><div><span class="cvb-drawer-sec">' + bi(sd.en, sd.bn) + '</span><h3>' + esc(title) + '</h3></div>' +
      '<button type="button" class="cvb-drawer-x" data-act="drawer-close" aria-label="' + L("Close", "বন্ধ করুন") + '">✕</button></div>' +
      '<div class="cvb-drawer-body"><div class="cvb-grid">' + drawerFields(secId, drawerIdx) + "</div>" + move +
      (secId === "items" && drawerIdx >= 0 ? '<button type="button" class="cvb-del" data-act="del" data-i="' + drawerIdx + '">' + L("Delete this item", "এই পণ্যটি মুছুন") + "</button>" : "") + "</div>" +
      '<div class="cvb-drawer-bar"><button type="button" class="btn btn-ghost cvb-drawer-preview" data-act="view" data-v="preview">' + bi("Preview", "প্রিভিউ") + '</button><button type="button" class="btn btn-primary" data-act="drawer-done">' + L("Done", "শেষ") + "</button></div>";
    root.appendChild(dr);
    counter();
    if (pendingFocusK) { var f = dr.querySelector('[data-k="' + pendingFocusK + '"]'); pendingFocusK = null; if (f) f.focus(); }
  }
  function renderDrawer() { if (drawerSec) { var keep = drawerSec, idx = drawerIdx; closeDrawer(); openDrawer(keep, idx); } }
  function closeDrawer() {
    drawerSec = null; drawerIdx = -1;
    $$(".cvb-drawer", root).forEach(function (el) { el.remove(); });
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && drawerSec) closeDrawer(); });
  function nextChallanNo() {
    var m = /^(.*?)(\d+)$/.exec(state.challanNo || "");
    if (m) { var n = parseInt(m[2], 10) + 1; state.challanNo = m[1] + ("0000000000" + n).slice(-Math.max(3, m[2].length)); }
    else state.challanNo = (state.challanNo || "CH-") + "-001";
  }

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

  /* ---------------------------------------------------------------- challan rendering */
  function tint(hex, a) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; function m(x) { return Math.round(255 - (255 - x) * a); } return "rgb(" + m(r) + "," + m(g) + "," + m(b) + ")"; }
  function secOn(d, id) { return !d.secShow || d.secShow[id] !== false; }
  function partyHTML(label, p) {
    var lines = [];
    if (p.name) lines.push('<div class="ch-party-name">' + esc(p.name) + "</div>");
    if (p.address) lines.push("<div>" + esc(p.address).replace(/\n/g, "<br>") + "</div>");
    if (p.phone) lines.push('<div class="ch-party-phone">' + esc(L("Phone: ", "ফোন: ")) + esc(p.phone) + "</div>");
    if (!lines.length) lines.push('<div class="ch-party-name">' + esc(label) + "</div>");
    return '<div class="ch-party"><div class="ch-party-lab">' + esc(label) + "</div>" + lines.join("") + "</div>";
  }
  function buildChallan(d, sample) {
    var lang = d.challanLang;
    var title = lang === "bn" ? "ডেলিভারি চালান" : "DELIVERY CHALLAN";
    var head = "", meta = "", parties = "", table = "", total = "", trans = "", signs = "";
    if (secOn(d, "from")) {
      var fm = d.from;
      var contact = [fm.address, fm.phone ? L("Phone: ", "ফোন: ") + fm.phone : ""].filter(Boolean).map(function (x) { return "<span>" + esc(x) + "</span>"; }).join("");
      head = '<header class="ch-hd"><h1>' + esc(fm.name || L("Your Business Name", "আপনার ব্যবসার নাম")) + "</h1>" +
        (contact ? '<div class="ch-ct">' + contact + "</div>" : "") +
        '<div class="ch-title">' + esc(title) + "</div></header>";
    } else {
      head = '<header class="ch-hd"><div class="ch-title">' + esc(title) + "</div></header>";
    }
    if (secOn(d, "meta")) {
      meta = '<div class="ch-meta"><span><b>' + esc(L("Challan no.", "চালান নম্বর")) + ":</b> " + esc(d.challanNo || "—") + "</span>" +
        '<span><b>' + esc(L("Date", "তারিখ")) + ":</b> " + esc(d.date ? fmtDate(d.date, lang) : "—") + "</span></div>";
    }
    if (secOn(d, "from") || secOn(d, "to")) {
      var left = secOn(d, "from") ? partyHTML(L("From", "প্রেরক"), d.from) : "";
      var right = secOn(d, "to") ? partyHTML(L("To", "প্রাপক"), d.to) : "";
      parties = '<div class="ch-parties">' + left + right + "</div>";
    }
    if (secOn(d, "items")) {
      var items = visibleItems(d);
      var rows = items.map(function (it, i) {
        return "<tr><td>" + (i + 1) + "</td><td>" + esc((it.name || "").trim() || L("Item", "পণ্য")) + "</td><td>" + esc(fmtQty(qtyOf(it))) + "</td><td>" + esc(unitLabel(it.unit)) + "</td><td>" + esc(it.note || "") + "</td></tr>";
      }).join("");
      if (!rows) rows = '<tr><td colspan="5" class="ch-empty">' + esc(L("No items yet.", "এখনো কোনো পণ্য নেই।")) + "</td></tr>";
      table = '<table class="ch-table"><thead><tr><th>#</th><th>' + esc(L("Item", "পণ্য")) + "</th><th>" + esc(L("Qty", "পরিমাণ")) + "</th><th>" + esc(L("Unit", "একক")) + "</th><th>" + esc(L("Remarks", "মন্তব্য")) + "</th></tr></thead><tbody>" + rows + "</tbody></table>";
      total = '<div class="ch-total"><span>' + esc(L("Total quantity", "মোট পরিমাণ")) + ": " + esc(totalLine(d)) + "</span><span>" + esc(items.length + " " + L(items.length === 1 ? "item" : "items", "টি পণ্য")) + "</span></div>";
    }
    if (secOn(d, "transport")) {
      var tr = d.transport;
      var bits = [];
      if (tr.via) bits.push(viaLabel(tr.via));
      if (tr.vehicle) bits.push(esc(L("Vehicle: ", "গাড়ি: ")) + esc(tr.vehicle));
      if (tr.driver) bits.push(esc(L("Driver: ", "চালক: ")) + esc(tr.driver) + (tr.driverPhone ? " (" + esc(tr.driverPhone) + ")" : ""));
      if (tr.ref) bits.push(esc(L("Ref: ", "রেফ: ")) + esc(tr.ref));
      if (bits.length) trans = '<div class="ch-trans">' + bits.join(" · ") + "</div>";
    }
    signs = '<div class="ch-signs">' +
      '<div class="ch-sign"><span class="ch-sign-line"></span><span>' + esc(L("Prepared by", "প্রস্তুতকারী")) + "</span></div>" +
      '<div class="ch-sign"><span class="ch-sign-line"></span><span>' + esc(L("Delivered by", "ডেলিভারি দিয়েছেন")) + "</span></div>" +
      '<div class="ch-sign"><span class="ch-sign-line"></span><span>' + esc(L("Received by", "গ্রহণকারী")) + "</span><small>" + esc(L("Received the above goods in good condition.", "উপরের পণ্যগুলো ভালো অবস্থায় পেয়েছি।")) + "</small></div>" +
      "</div>";
    var cls = "ch t-" + d.tpl + (sample ? " sample" : "");
    return '<div id="cvb-sheet" class="' + cls + '" style="--c:' + d.color + ";--c-soft:" + tint(d.color, 0.12) + ";--fs:" + SIZES[d.fs] + ";--ltfont:" + FONTS[d.font].css + '">' +
      '<div class="ch-in">' + head + meta + parties + table + total + trans + signs + "</div></div>";
  }

  var sheetWrap = $("#cvb-scale"), stage = $("#cvb-stage"), pvNote = $("#cvb-pvnote");
  var raf = 0;
  function renderCV() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(function () {
      var sample = isEmpty();
      sheetWrap.innerHTML = buildChallan(sample ? sampleState() : state, sample);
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

  /* ---------------------------------------------------------------- events */
  function msg(t, kind) { var m = $("#cvb-msg"); if (m) { m.textContent = t || ""; m.className = "cvb-msg" + (kind ? " " + kind : ""); } }
  function onInput(e) {
    var t = e.target;
    if (t.id === "cvb-color-custom") { state.color = t.value; renderCV(); return; }
    var k = t.getAttribute && t.getAttribute("data-k");
    if (!k) return;
    var val = t.type === "checkbox" ? t.checked : t.value;
    if (t.type === "number") val = t.value === "" ? 0 : (parseFloat(t.value) || 0);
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
    var idx = b.getAttribute("data-i");
    idx = idx === null ? -1 : parseInt(idx, 10);
    if (act === "view") { closeDrawer(); setView(v); return; }
    if (act === "addcontent") { toggleAddSheet(); return; }
    if (act === "ov-sec") { closeAddSheet(); focusSec = sec; collapsed[sec] = false; go(1); return; }
    if (act === "collapse") { if (focusSec === sec) focusSec = null; collapsed[sec] = !collapsed[sec]; renderBody(); return; }
    if (act === "secEye") { state.secShow[sec] = state.secShow[sec] === false; changed(true); return; }
    if (act === "open") { openDrawer(sec); return; }
    if (act === "open-item") { openDrawer("items", idx); return; }
    if (act === "add-item") { state.items.push(cleanItem({ name: "", qty: 0, unit: "pcs", note: "", show: true })); changed(true); openDrawer("items", state.items.length - 1); return; }
    if (act === "del") { if (idx >= 0 && idx < state.items.length) { state.items.splice(idx, 1); closeDrawer(); changed(true); } return; }
    if (act === "up") { if (idx > 0) { var a = state.items[idx - 1]; state.items[idx - 1] = state.items[idx]; state.items[idx] = a; changed(true); if (drawerSec === "items") { drawerIdx = idx - 1; renderDrawer(); } } return; }
    if (act === "down") { if (idx >= 0 && idx < state.items.length - 1) { var c2 = state.items[idx + 1]; state.items[idx + 1] = state.items[idx]; state.items[idx] = c2; changed(true); if (drawerSec === "items") { drawerIdx = idx + 1; renderDrawer(); } } return; }
    if (act === "itemEye") { if (idx >= 0 && idx < state.items.length) { state.items[idx].show = !showOf(state.items[idx]); changed(true); } return; }
    if (act === "nextno") { nextChallanNo(); renderDrawer(); save(); scheduleAutosave(); renderCV(); renderTabs(); return; }
    if (act === "drawer-close" || act === "drawer-done") { closeDrawer(); changed(false); return; }
    if (act === "tpl") { state.tpl = v; changed(true); return; }
    if (act === "color") { state.color = v; changed(true); return; }
    if (act === "font") { state.font = v; changed(true); return; }
    if (act === "fs") { state.fs = v; changed(true); return; }
    if (act === "challanlang") { state.challanLang = v; changed(true); return; }
    if (act === "help-checklist") { runHelpChecklist(); return; }
    if (act === "help-transport") { runHelpTransport(); return; }
    if (act === "help-qty") { runHelpQty(); return; }
    if (act === "pdf") printCV();
    else if (act === "savefile") saveFile();
    else if (act === "loadprofile") fromProfile();
    else if (act === "loadfile") { var f = $("#cvb-file"); if (f) f.click(); }
    else if (act === "sample") { applyPreset("wholesale"); closeDrawer(); changed(true); }
    else if (act === "preset") { applyPreset(v); closeDrawer(); changed(true); }
    else if (act === "clear") { if (confirm(L("Delete everything you typed and start over?", "যা লিখেছেন সব মুছে নতুন করে শুরু করবেন?"))) { state = blank(); closeDrawer(); changed(true); } }
  });
  function changed(rebuild) { save(); scheduleAutosave(); if (rebuild) renderBody(); renderTabs(); renderCV(); }

  /* ---------------------------------------------------------------- login gate + profile copy + autosave
     Downloading (PDF or file) needs a free SHUNCHi login. The challan is then kept
     in the person's profile (users/<uid>/appdata/delivery-challan) so it can be opened
     again from any device. */
  var A = function () { return window.SHAuth || null; };
  var lockEl = document.documentElement;
  function setLock() { var a = A(); lockEl.setAttribute("data-ch-lock", a && a.user ? "0" : "1"); }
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
      ? bi("You are logged in. Your challan is saved to your profile when you download.", "আপনি লগইন করা আছেন। ডাউনলোড করলে চালান আপনার প্রোফাইলে সেভ থাকবে।")
      : bi("Free login needed to download. Your challan is then saved to your profile.", "ডাউনলোড করতে ফ্রি লগইন লাগবে। এরপর চালান আপনার প্রোফাইলে সেভ থাকবে।");
    updateStatus();
    checkSaved();
  }
  var savedChecked = false;
  function checkSaved() {
    var box = $("#cvb-saved"); if (!box) return;
    var a = A(); if (!a || !a.user || !isEmpty() || savedChecked) { box.hidden = true; return; }
    savedChecked = true;
    a.getAppData("delivery-challan").then(function (data) {
      if (!data || !data.from || !(data.from.name || (data.items && data.items.length))) { box.hidden = true; return; }
      box.hidden = false;
      box.innerHTML = '<span>' + bi("Your saved challan was found in your profile", "আপনার প্রোফাইলে সেভ করা চালান পাওয়া গেছে") + (data.from.name ? ": <b>" + esc(data.from.name) + "</b>" : "") + '</span><button type="button" class="btn btn-primary btn-sm" data-act="loadprofile">' + L("Open it", "খুলুন") + "</button>";
    }, function () { box.hidden = true; });
  }
  function toProfile() {
    var a = A(); if (!a || !a.user) return Promise.reject(new Error("signed-out"));
    var data = JSON.parse(JSON.stringify(state));
    return a.saveAppData("delivery-challan", data);
  }
  function fromProfile() {
    var a = A(); if (!a || !a.user) return;
    a.getAppData("delivery-challan").then(function (data) {
      if (!data) { msg(L("No saved challan in your profile yet.", "প্রোফাইলে এখনো কোনো চালান সেভ নেই।"), "err"); return; }
      var keep = { tpl: state.tpl, color: state.color, font: state.font, fs: state.fs, challanLang: state.challanLang };
      state = clean(data); for (var k in keep) state[k] = keep[k];
      save(); closeDrawer(); go(1); renderCV();
      var b = $("#cvb-saved"); if (b) b.hidden = true;
    }, function () { msg(L("Could not open it. Check your internet and try again.", "খোলা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।"), "err"); });
  }
  var waiting = false;
  function needLogin() {
    msg(L("Please log in or sign up (free) to download. Your challan will be saved to your profile.", "ডাউনলোড করতে লগইন বা সাইন আপ করুন (ফ্রি)। চালান আপনার প্রোফাইলে সেভ থাকবে।"), "err");
    flushSave();
    var a = A(); if (a && a.open) a.open("login");
    waiting = true;
  }
  function withLogin(kind) {
    if (!state.from.name.trim()) { msg(L("Please add your business name first (From).", "আগে আপনার ব্যবসার নাম দিন (প্রেরক)।"), "err"); return; }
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
    var old = document.title; document.title = (state.from.name.trim() || "Delivery Challan") + " - Delivery Challan " + state.challanNo;
    msg(L("Choose “Save as PDF” in the print window.", "প্রিন্ট উইন্ডোতে “Save as PDF” বেছে নিন।") + (saved ? " " + L("A copy is saved to your profile.", "একটি কপি আপনার প্রোফাইলে সেভ হয়েছে।") : " " + L("(Could not save to your profile this time.)", "(এইবার প্রোফাইলে সেভ করা যায়নি।)")), saved ? "ok" : "err");
    setTimeout(function () { window.print(); setTimeout(function () { document.title = old; }, 800); }, 60);
  }
  function doSaveFile(saved) {
    var blob = new Blob([JSON.stringify(state)], { type: "application/json" }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = ((state.from.name || "delivery-challan").trim().replace(/[^\w\-]+/g, "-") || "delivery-challan") + "-shunchi-delivery-challan.json";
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
    fr.onload = function () { try { state = clean(JSON.parse(fr.result)); closeDrawer(); changed(true); msg(L("File opened.", "ফাইল খোলা হয়েছে।"), "ok"); } catch (e) { msg(L("That is not a SHUNCHi delivery challan file.", "এটি SHUNCHi ডেলিভারি চালান ফাইল নয়।"), "err"); } };
    fr.readAsText(file);
  }

  /* ---- persistent header, mobile action bar, deep link ---- */
  function renderHead() {
    var panel = $("#cvb-top"); if (!panel || panel.querySelector(".cvb-head")) return;
    var h = document.createElement("div"); h.className = "cvb-head";
    h.innerHTML = '<span class="cvb-head-t">' + bi("Delivery Challan", "ডেলিভারি চালান") + '</span><button type="button" class="btn btn-primary cvb-head-dl" data-act="pdf">' + bi("Download PDF", "PDF ডাউনলোড") + "</button>";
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
  renderHead(); renderMbar(); renderTabs(); renderBody(); renderCV(); watchAuth(); deepLink();
  new MutationObserver(function () { renderBody(true); renderCV(); if (drawerSec) renderDrawer(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  window.__challan = { state: function () { return state; }, go: go, render: renderCV, clean: clean, buildChallan: buildChallan, totalsByUnit: totalsByUnit, totalQty: totalQty, totalLine: totalLine };
})();
