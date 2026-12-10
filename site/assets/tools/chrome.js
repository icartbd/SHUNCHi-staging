/* ================================================================
   SHUNCHi shared editor-chrome data — loaded before every tool JS.
   Only NEW shared data/helpers live here: colour names + groups and
   the custom-colour recents list. Tools keep their own COLORS/FONTS
   arrays and rendering (they close over per-tool state); they read
   this file defensively — (window.SHChrome && SHChrome.COLOR_NAMES)
   — so a tool still works if chrome.js is absent.
   The 24 hex values are unchanged from the tools' own palettes, so
   existing saved data keeps working.
   ================================================================ */
(function () {
  "use strict";
  /* EN + BN names for the shared 24-colour palette. */
  var COLOR_NAMES = {
    "#1F62E8": ["Royal blue", "রয়েল ব্লু"], "#0B3C8C": ["Deep blue", "গাঢ় নীল"],
    "#0369A1": ["Sky blue", "আকাশি নীল"], "#4338CA": ["Indigo", "ইন্ডিগো"],
    "#0E7490": ["Cyan", "সায়ান"], "#0F766E": ["Teal", "টিল"],
    "#047857": ["Emerald", "পান্না"], "#115E59": ["Dark teal", "গাঢ় টিল"],
    "#15803D": ["Green", "সবুজ"], "#4D7C0F": ["Olive", "অলিভ"],
    "#A16207": ["Mustard", "সরিষা"], "#78350F": ["Brown", "বাদামি"],
    "#C2410C": ["Burnt orange", "পোড়া কমলা"], "#9A3412": ["Rust", "মরচে"],
    "#B45309": ["Amber", "অ্যাম্বার"], "#B91C1C": ["Red", "লাল"],
    "#BE123C": ["Rose", "গোলাপ"], "#9F1239": ["Wine", "ওয়াইন"],
    "#A21CAF": ["Magenta", "ম্যাজেন্টা"], "#7E22CE": ["Purple", "বেগুনি"],
    "#6D28D9": ["Violet", "ভায়োলেট"], "#1E293B": ["Slate", "স্লেট"],
    "#374151": ["Grey", "ধূসর"], "#334155": ["Slate grey", "স্লেট ধূসর"]
  };
  /* The same 24 colours, arranged as 6 named groups of 4 for the
     picker. Display order only — the set is unchanged. */
  var COLOR_GROUPS = [
    { en: "Blues", bn: "নীল", colors: ["#1F62E8", "#0B3C8C", "#0369A1", "#4338CA"] },
    { en: "Teals", bn: "টিল", colors: ["#0E7490", "#0F766E", "#047857", "#115E59"] },
    { en: "Greens", bn: "সবুজ", colors: ["#15803D", "#4D7C0F", "#A16207", "#78350F"] },
    { en: "Warm", bn: "উষ্ণ", colors: ["#C2410C", "#9A3412", "#B45309", "#B91C1C"] },
    { en: "Pinks & purples", bn: "গোলাপি ও বেগুনি", colors: ["#BE123C", "#9F1239", "#A21CAF", "#7E22CE"] },
    { en: "Deep", bn: "গাঢ়", colors: ["#6D28D9", "#1E293B", "#374151", "#334155"] }
  ];
  function colorName(hex, bn) {
    var n = COLOR_NAMES[(hex || "").toUpperCase()];
    if (n) return bn ? n[1] : n[0];
    return hex || "";
  }
  /* Custom-colour recents: last 4 colours picked, this browser only. */
  var RECENT_KEY = "shunchi-color-recent";
  function recentColors() {
    try {
      var v = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
      if (!Array.isArray(v)) return [];
      return v.filter(function (c) { return typeof c === "string" && /^#[0-9A-Fa-f]{6}$/.test(c); }).slice(0, 4);
    } catch (e) { return []; }
  }
  function addRecentColor(hex) {
    try {
      hex = (hex || "").toUpperCase();
      if (!/^#[0-9A-F]{6}$/.test(hex)) return;
      var list = recentColors().filter(function (c) { return c.toUpperCase() !== hex; });
      list.unshift(hex);
      localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 4)));
    } catch (e) {}
  }
  window.SHChrome = {
    COLOR_NAMES: COLOR_NAMES, COLOR_GROUPS: COLOR_GROUPS,
    colorName: colorName, recentColors: recentColors, addRecentColor: addRecentColor
  };
})();
