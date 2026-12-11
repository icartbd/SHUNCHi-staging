/* SHUNCHi Interview Practice Cards. FlowCV-style editor, same architecture as
   the Cover Letter Builder and the Achievement Card Maker: Overview /
   Practice / Customize / Writing help. Everything runs in the browser;
   nothing is uploaded except the profile copy saved on download (see the
   login gate below). Loaded only by apps/interview-prep.html.
   Data model v1: a deck of 32 common interview questions in 5 categories,
   per-card marks (known / need practice) and the user's own notes. */
(function () {
  "use strict";
  var KEY = "shunchi-interview-v1";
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

  /* 10 card themes. bg is a solid colour or a [c1, c2] gradient pair. accent
     is the theme accent; state.color (the 24-colour picker) overrides it. */
  var THEMES = [
    { id: "navy", en: "Classic Navy", bn: "ক্লাসিক নেভি", bg: "#0B1B3F", accent: "#E3A72F", ink: "#FFFFFF", sub: "#C7D2E8" },
    { id: "gold", en: "Harvest Gold", bn: "হার্ভেস্ট গোল্ড", bg: "#E3A72F", accent: "#0B1B3F", ink: "#0B1B3F", sub: "#4A3A10" },
    { id: "teal", en: "Deep Teal", bn: "ডিপ টিল", bg: "#0E5A4E", accent: "#E3A72F", ink: "#FFFFFF", sub: "#BFE3D8" },
    { id: "midnight", en: "Midnight", bn: "মিডনাইট", bg: "#0A1222", accent: "#5B9BFF", ink: "#FFFFFF", sub: "#A9BCE0" },
    { id: "purple", en: "Royal Purple", bn: "রয়্যাল পার্পল", bg: "#4C1D95", accent: "#C4B5FD", ink: "#FFFFFF", sub: "#DCD2F7" },
    { id: "emerald", en: "Emerald", bn: "এমেরাল্ড", bg: "#065F46", accent: "#6EE7B7", ink: "#FFFFFF", sub: "#BDEED6" },
    { id: "sunset", en: "Sunset", bn: "সানসেট", bg: ["#F97316", "#EC4899"], accent: "#FFF7ED", ink: "#FFFFFF", sub: "#FFE4D6" },
    { id: "ocean", en: "Ocean", bn: "ওশান", bg: ["#0369A1", "#0E7490"], accent: "#FDE68A", ink: "#FFFFFF", sub: "#CDEAF5" },
    { id: "rose", en: "Rose", bn: "রোজ", bg: "#FFE4E6", accent: "#BE123C", ink: "#881337", sub: "#9F1239" },
    { id: "slate", en: "Slate", bn: "স্লেট", bg: "#334155", accent: "#F59E0B", ink: "#FFFFFF", sub: "#CBD5E1" }
  ];
  function themeOf(id) { for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i]; return THEMES[0]; }
  function accentOf(d) { return d.color || themeOf(d.theme).accent; }

  /* 5 categories — the single source of truth for the deck. */
  var CATS = [
    { id: "about", en: "About you", bn: "আপনার সম্পর্কে", icon: "◉" },
    { id: "experience", en: "Experience", bn: "অভিজ্ঞতা", icon: "▣" },
    { id: "behavioural", en: "Behavioural", bn: "আচরণগত", icon: "★" },
    { id: "salary", en: "Salary & offer", bn: "বেতন ও অফার", icon: "৳" },
    { id: "graduate", en: "Fresh graduate", bn: "নতুন গ্র্যাজুয়েট", icon: "✎" }
  ];
  function catDef(id) { for (var i = 0; i < CATS.length; i++) if (CATS[i].id === id) return CATS[i]; return CATS[0]; }

  /* STAR model structure, shared by the eight behavioural cards. */
  var STAR = [
    ["Situation — set the scene in one or two sentences.", "পরিস্থিতি — এক-দুই বাক্যে প্রেক্ষাপট বলুন।"],
    ["Task — what you needed to achieve, and why it mattered.", "কাজ — কী অর্জন করতে হতো, আর কেন তা গুরুত্বপূর্ণ ছিল।"],
    ["Action — what you did, in detail. Say “I”, not “we”.", "পদক্ষেপ — আপনি কী করেছিলেন, বিস্তারিত। “আমি” বলুন, “আমরা” নয়।"],
    ["Result — what changed, with a number if you have one, and what you learned.", "ফলাফল — কী বদলেছে, সংখ্যা থাকলে তা-সহ, আর কী শিখেছেন।"]
  ];

  /* The deck: 32 common interview questions. Every card has a question,
     three answer tips and a model answer structure. All content is generic
     and fictional — no real person's data. */
  var DECK = [
    { id: "tell-yourself", cat: "about",
      q: ["Tell me about yourself.", "নিজের সম্পর্কে বলুন।"],
      tips: [
        ["Keep it under two minutes.", "দুই মিনিটের মধ্যে শেষ করুন।"],
        ["Lead with your current role, not your childhood.", "শৈশব নয়, বর্তমান ভূমিকা দিয়ে শুরু করুন।"],
        ["End with why this job is the next step.", "এই চাকরিটি কেন পরের ধাপ, তা দিয়ে শেষ করুন।"] ],
      model: [
        ["Present — your current role and one strong result.", "বর্তমান — আপনার বর্তমান ভূমিকা ও একটি ভালো ফলাফল।"],
        ["Past — the experience that prepared you for this job.", "অতীত — এই চাকরির জন্য আপনাকে প্রস্তুত করা অভিজ্ঞতা।"],
        ["Future — why this role is the logical next step.", "ভবিষ্যৎ — এই পদটি কেন যৌক্তিক পরের ধাপ।"] ] },
    { id: "strengths", cat: "about",
      q: ["What are your greatest strengths?", "আপনার সবচেয়ে বড় শক্তিগুলো কী?"],
      tips: [
        ["Pick two strengths the advert asks for.", "বিজ্ঞপ্তিতে চাওয়া দুটি শক্তি বেছে নিন।"],
        ["Prove each one with a short example.", "প্রতিটি শক্তির প্রমাণ হিসেবে ছোট একটি উদাহরণ দিন।"],
        ["Do not list five strengths — two done well is enough.", "পাঁচটি শক্তি গুনবেন না — দুটি ভালোভাবে বলাই যথেষ্ট।"] ],
      model: [
        ["Name one strength the job needs.", "চাকরিতে দরকার এমন একটি শক্তির নাম বলুন।"],
        ["Give a short example with a result.", "ফলাফলসহ ছোট একটি উদাহরণ দিন।"],
        ["Name a second strength the same way.", "একইভাবে দ্বিতীয় শক্তিটির কথা বলুন।"] ] },
    { id: "weakness", cat: "about",
      q: ["What is your biggest weakness?", "আপনার সবচেয়ে বড় দুর্বলতা কী?"],
      tips: [
        ["Name a real weakness, not a strength in disguise.", "আসল দুর্বলতার নাম বলুন, শক্তিকে দুর্বলতা সাজাবেন না।"],
        ["Pick one that is not central to this job.", "এই চাকরির মূল কাজের সাথে জড়িত নয় এমনটি বেছে নিন।"],
        ["Show what you are doing about it, with evidence.", "এটি নিয়ে কী করছেন, প্রমাণসহ দেখান।"] ],
      model: [
        ["Name a real, non-critical weakness.", "আসল কিন্তু গুরুত্বপূর্ণ নয় এমন দুর্বলতার নাম বলুন।"],
        ["Say what it has cost you.", "এটি আপনাকে কী ক্ষতি করেছে বলুন।"],
        ["Explain what you do about it — and the progress so far.", "এটি নিয়ে কী করছেন আর কতটা উন্নতি হয়েছে, তা বলুন।"] ] },
    { id: "why-hire", cat: "about",
      q: ["Why should we hire you?", "আমাদের কেন আপনাকে নিয়োগ দেওয়া উচিত?"],
      tips: [
        ["Answer with the job's top two or three needs.", "চাকরির প্রধান দুই-তিনটি চাহিদা দিয়ে উত্তর দিন।"],
        ["Match each need with proof from your experience.", "প্রতিটি চাহিদার সাথে আপনার অভিজ্ঞতার প্রমাণ মেলান।"],
        ["Keep it under a minute.", "এক মিনিটের মধ্যে শেষ করুন।"] ],
      model: [
        ["Name the job's top need.", "চাকরির প্রধান চাহিদাটির নাম বলুন।"],
        ["Match it with your proof.", "আপনার প্রমাণ দিয়ে সেটি মেলান।"],
        ["Add a second match, then close with enthusiasm.", "দ্বিতীয় মিলটি যোগ করে উৎসাহ নিয়ে শেষ করুন।"] ] },
    { id: "describe-yourself", cat: "about",
      q: ["Describe yourself in three words.", "তিনটি শব্দে নিজেকে বর্ণনা করুন।"],
      tips: [
        ["Pick words the job values.", "চাকরিতে মূল্য আছে এমন শব্দ বেছে নিন।"],
        ["Have one example ready for each word.", "প্রতিটি শব্দের জন্য একটি করে উদাহরণ প্রস্তুত রাখুন।"],
        ["Stay honest — do not claim words you cannot back up.", "সৎ থাকুন — প্রমাণ দিতে পারবেন না এমন শব্দ দাবি করবেন না।"] ],
      model: [
        ["Word one — with one example.", "প্রথম শব্দ — একটি উদাহরণসহ।"],
        ["Word two — with one example.", "দ্বিতীয় শব্দ — একটি উদাহরণসহ।"],
        ["Word three — with one example.", "তৃতীয় শব্দ — একটি উদাহরণসহ।"] ] },
    { id: "supervisor", cat: "about",
      q: ["How would your last supervisor describe you?", "আপনার আগের সুপারভাইজার আপনাকে কীভাবে বর্ণনা করবেন?"],
      tips: [
        ["Use words a manager would really use.", "একজন ম্যানেজার সত্যিই যেসব শব্দ ব্যবহার করবেন, সেগুলো বলুন।"],
        ["Back each word with a small story.", "প্রতিটি শব্দের পেছনে ছোট একটি গল্প দিন।"],
        ["Avoid praise you cannot support.", "প্রমাণ দিতে পারবেন না এমন প্রশংসা এড়িয়ে চলুন।"] ],
      model: [
        ["Give two or three honest words.", "দুই-তিনটি সৎ শব্দ বলুন।"],
        ["Add one short example for the strongest word.", "সবচেয়ে জোরালো শব্দটির জন্য ছোট একটি উদাহরণ দিন।"],
        ["Mention what they trusted you with.", "তাঁরা আপনার ওপর কী দায়িত্ব দিয়েছিলেন, তা বলুন।"] ] },
    { id: "motivates", cat: "about",
      q: ["What motivates you?", "আপনাকে কী অনুপ্রাণিত করে?"],
      tips: [
        ["Link motivation to the work itself, not only pay.", "অনুপ্রেরণাকে কাজের সাথে যুক্ত করুন, শুধু বেতনের সাথে নয়।"],
        ["Give one real example.", "একটি আসল উদাহরণ দিন।"],
        ["Avoid clichés like “I love challenges” with no proof.", "প্রমাণ ছাড়া “আমি চ্যালেঞ্জ ভালোবাসি”-এর মতো গতানুগতিক কথা এড়ান।"] ],
      model: [
        ["Name what motivates you — the work, the people, or the result.", "কী আপনাকে অনুপ্রাণিত করে বলুন — কাজ, মানুষ, নাকি ফলাফল।"],
        ["Give one example of it in action.", "এর একটি উদাহরণ দিন।"],
        ["Connect it to this role.", "এই পদের সাথে সেটি যুক্ত করুন।"] ] },
    { id: "why-leaving", cat: "experience",
      q: ["Why are you leaving your current job?", "বর্তমান চাকরি কেন ছাড়ছেন?"],
      tips: [
        ["Stay positive about your current employer.", "বর্তমান নিয়োগকর্তা সম্পর্কে ইতিবাচক থাকুন।"],
        ["Frame it as moving towards something, not away.", "কিছু থেকে পালানো নয়, কিছুর দিকে এগোনো — এভাবে বলুন।"],
        ["Never badmouth a boss or a company.", "কোনো বস বা প্রতিষ্ঠানের বদনাম করবেন না।"] ],
      model: [
        ["Say what you learned there.", "সেখানে কী শিখেছেন বলুন।"],
        ["Say what you want next that this role offers.", "এরপর কী চান, যা এই পদে আছে, তা বলুন।"],
        ["Close on enthusiasm for the new role.", "নতুন পদের প্রতি উৎসাহ নিয়ে শেষ করুন।"] ] },
    { id: "proudest", cat: "experience",
      q: ["What is your proudest achievement at work?", "কর্মক্ষেত্রে আপনার সবচেয়ে গর্বের অর্জন কী?"],
      tips: [
        ["Pick one achievement with a number.", "সংখ্যাসহ একটি অর্জন বেছে নিন।"],
        ["Use STAR to tell it.", "গল্পটি STAR পদ্ধতিতে বলুন।"],
        ["Explain why it mattered to the team or the customer.", "দল বা গ্রাহকের জন্য এটি কেন গুরুত্বপূর্ণ ছিল, তা বুঝিয়ে বলুন।"] ],
      model: STAR },
    { id: "why-job", cat: "experience",
      q: ["Why do you want this job?", "এই চাকরিটি কেন চান?"],
      tips: [
        ["Two parts: what appeals in the work, and what you bring.", "দুই অংশ: কাজের কোন দিকটি ভালো লাগে, আর আপনি কী দেবেন।"],
        ["Link both parts to the advert.", "দুটি অংশই বিজ্ঞপ্তির সাথে যুক্ত করুন।"],
        ["Avoid “I need a job” — they know that already.", "“আমার চাকরি দরকার” বলবেন না — সেটা তাঁরা জানেন।"] ],
      model: [
        ["What about the work appeals to you — link it to the advert.", "কাজের কোন দিকটি ভালো লাগে — বিজ্ঞপ্তির সাথে যুক্ত করুন।"],
        ["What you would bring — one piece of evidence.", "আপনি কী দেবেন — একটি প্রমাণসহ।"],
        ["Why now is the right time.", "এখনই কেন সঠিক সময়।"] ] },
    { id: "why-company", cat: "experience",
      q: ["Why do you want to work here?", "এখানে কেন কাজ করতে চান?"],
      tips: [
        ["Name one specific thing — a product, customers, recent work, values.", "একটি নির্দিষ্ট বিষয়ের নাম বলুন — পণ্য, গ্রাহক, সাম্প্রতিক কাজ, বা মূল্যবোধ।"],
        ["Show you researched the company.", "প্রতিষ্ঠান সম্পর্কে খোঁজ নিয়েছেন, তা দেখান।"],
        ["Connect it to your experience.", "আপনার অভিজ্ঞতার সাথে সেটি যুক্ত করুন।"] ],
      model: [
        ["One specific thing about the company.", "প্রতিষ্ঠান সম্পর্কে একটি নির্দিষ্ট বিষয়।"],
        ["How it connects to your experience or values.", "আপনার অভিজ্ঞতা বা মূল্যবোধের সাথে এর সংযোগ।"],
        ["What you hope to contribute there.", "সেখানে কী অবদান রাখতে চান।"] ] },
    { id: "contribution", cat: "experience",
      q: ["What can you contribute in your first three months?", "প্রথম তিন মাসে আপনি কী অবদান রাখতে পারবেন?"],
      tips: [
        ["Be concrete — name two or three things you would learn and deliver.", "নির্দিষ্ট হোন — শিখবেন ও দেবেন এমন দুই-তিনটি বিষয়ের নাম বলুন।"],
        ["Show you understand the role's first priorities.", "পদের প্রথম অগ্রাধিকারগুলো বোঝেন, তা দেখান।"],
        ["Avoid vague promises.", "অস্পষ্ট প্রতিশ্রুতি এড়িয়ে চলুন।"] ],
      model: [
        ["Month one — learn the team, customers and systems.", "প্রথম মাস — দল, গ্রাহক ও ব্যবস্থা শিখুন।"],
        ["Months two and three — deliver one visible result.", "দ্বিতীয় ও তৃতীয় মাস — একটি দৃশ্যমান ফলাফল দিন।"],
        ["Name the result you would aim for.", "কোন ফলাফলের লক্ষ্য রাখবেন, তার নাম বলুন।"] ] },
    { id: "gaps", cat: "experience",
      q: ["Why is there a gap in your CV?", "আপনার সিভিতে ফাঁক কেন আছে?"],
      tips: [
        ["Answer briefly and honestly.", "সংক্ষেপে ও সততার সাথে উত্তর দিন।"],
        ["Say what you did in the gap — study, family, freelance, job search.", "ফাঁকের সময় কী করেছেন বলুন — পড়াশোনা, পরিবার, ফ্রিল্যান্স, বা চাকরি খোঁজা।"],
        ["End with what you bring now.", "এখন কী দিতে পারেন, তা দিয়ে শেষ করুন।"] ],
      model: [
        ["State the reason briefly and honestly.", "কারণটি সংক্ষেপে ও সততার সাথে বলুন।"],
        ["Say what you did during the gap.", "ফাঁকের সময় কী করেছেন বলুন।"],
        ["Close with what you bring now.", "এখন কী দিতে পারেন, তা দিয়ে শেষ করুন।"] ] },
    { id: "learned-last", cat: "experience",
      q: ["What did you learn in your last job?", "আগের চাকরিতে আপনি কী শিখেছেন?"],
      tips: [
        ["Pick two or three real lessons.", "দুই-তিনটি আসল শিক্ষা বেছে নিন।"],
        ["Show how each one changed the way you work.", "প্রতিটি শিক্ষা কীভাবে আপনার কাজের ধরন বদলেছে, তা দেখান।"],
        ["Link one lesson to this role.", "একটি শিক্ষা এই পদের সাথে যুক্ত করুন।"] ],
      model: [
        ["Lesson one — and how it changed your work.", "প্রথম শিক্ষা — আর এটি কীভাবে আপনার কাজ বদলেছে।"],
        ["Lesson two — with a short example.", "দ্বিতীয় শিক্ষা — ছোট একটি উদাহরণসহ।"],
        ["How you would use it in this role.", "এই পদে এটি কীভাবে কাজে লাগাবেন।"] ] },
    { id: "difficult-problem", cat: "behavioural",
      q: ["Tell me about a time you solved a difficult problem.", "কঠিন কোনো সমস্যা সমাধান করার সময়ের কথা বলুন।"],
      tips: [
        ["Spend most of the time on how you found the cause.", "কারণ কীভাবে খুঁজে পেয়েছিলেন, সেটিতেই বেশি সময় দিন।"],
        ["Say “I”, not “we”.", "“আমি” বলুন, “আমরা” নয়।"],
        ["End with a number or a lesson.", "সংখ্যা বা একটি শিক্ষা দিয়ে শেষ করুন।"] ],
      model: STAR },
    { id: "conflict", cat: "behavioural",
      q: ["Tell me about a time you disagreed with a colleague.", "সহকর্মীর সাথে মতবিরোধ হয়েছিল এমন সময়ের কথা বলুন।"],
      tips: [
        ["Show you listened first.", "আগে শুনেছেন, তা দেখান।"],
        ["Focus on the work, not the person.", "ব্যক্তি নয়, কাজের দিকে মনোযোগ দিন।"],
        ["End with the outcome and the relationship.", "ফলাফল ও সম্পর্কের কথা দিয়ে শেষ করুন।"] ],
      model: STAR }
,
    { id: "deadline", cat: "behavioural",
      q: ["Tell me about a time you missed a deadline.", "ডেডলাইন মিস হয়েছিল এমন সময়ের কথা বলুন।"],
      tips: [
        ["Own it honestly — do not blame others.", "সততার সাথে দায় নিন — অন্যকে দোষ দেবেন না।"],
        ["Explain what you did when you realised.", "বুঝতে পেরে কী করেছিলেন, তা বলুন।"],
        ["Show what you changed afterwards.", "এরপর কী বদলেছেন, তা দেখান।"] ],
      model: STAR },
    { id: "mistake", cat: "behavioural",
      q: ["Tell me about a time you made a mistake at work.", "কাজে ভুল করেছিলেন এমন সময়ের কথা বলুন।"],
      tips: [
        ["Pick a real mistake, not a tiny one.", "আসল একটি ভুল বেছে নিন, খুব ছোট কিছু নয়।"],
        ["Show you fixed it and told someone.", "ভুল ঠিক করেছেন আর কাউকে জানিয়েছেন, তা দেখান।"],
        ["End with what you learned.", "কী শিখেছেন, তা দিয়ে শেষ করুন।"] ],
      model: STAR },
    { id: "pressure", cat: "behavioural",
      q: ["Tell me about a time you worked under pressure.", "চাপের মধ্যে কাজ করেছিলেন এমন সময়ের কথা বলুন।"],
      tips: [
        ["Describe the pressure concretely — a deadline, volume, a customer.", "চাপটি নির্দিষ্টভাবে বর্ণনা করুন — ডেডলাইন, কাজের পরিমাণ, বা গ্রাহক।"],
        ["Show how you prioritised.", "কীভাবে অগ্রাধিকার ঠিক করেছিলেন, তা দেখান।"],
        ["End with the result.", "ফলাফল দিয়ে শেষ করুন।"] ],
      model: STAR },
    { id: "led-team", cat: "behavioural",
      q: ["Tell me about a time you led a team.", "দলকে নেতৃত্ব দিয়েছিলেন এমন সময়ের কথা বলুন।"],
      tips: [
        ["Leading without a title counts too.", "পদবি ছাড়া নেতৃত্বও গোনায় আসে।"],
        ["Show how you got people on board.", "মানুষকে কীভাবে সাথে নিয়েছিলেন, তা দেখান।"],
        ["Give the result.", "ফলাফল বলুন।"] ],
      model: STAR },
    { id: "difficult-customer", cat: "behavioural",
      q: ["Tell me about a time you handled a difficult customer.", "কঠিন কোনো গ্রাহককে সামলেছিলেন এমন সময়ের কথা বলুন।"],
      tips: [
        ["Show you listened before you acted.", "কাজ করার আগে শুনেছেন, তা দেখান।"],
        ["Stay calm in the story.", "গল্পে শান্ত থাকুন।"],
        ["End with what the customer did next — stayed, ordered again.", "গ্রাহক এরপর কী করলেন, তা দিয়ে শেষ করুন — থেকে গেলেন, আবার অর্ডার করলেন।"] ],
      model: STAR },
    { id: "learn-fast", cat: "behavioural",
      q: ["Tell me about a time you had to learn something quickly.", "দ্রুত কিছু শিখতে হয়েছিল এমন সময়ের কথা বলুন।"],
      tips: [
        ["Name what you had to learn and the deadline.", "কী শিখতে হয়েছিল আর ডেডলাইন কী ছিল, তা বলুন।"],
        ["Show how you learned it — who you asked, what you practised.", "কীভাবে শিখেছিলেন দেখান — কাকে জিজ্ঞেস করেছিলেন, কী অনুশীলন করেছিলেন।"],
        ["Give the result.", "ফলাফল বলুন।"] ],
      model: STAR },
    { id: "salary-expect", cat: "salary",
      q: ["What are your salary expectations?", "আপনার বেতনের প্রত্যাশা কী?"],
      tips: [
        ["Research the market range first.", "আগে বাজারের বেতনের পরিসর জেনে নিন।"],
        ["Give a range, not one fixed number.", "একটি নির্দিষ্ট সংখ্যা নয়, একটি পরিসর বলুন।"],
        ["Stay open to the full package.", "পুরো প্যাকেজের বিষয়ে খোলা থাকুন।"] ],
      model: [
        ["Anchor on your research, not your last salary.", "আপনার গবেষণার ওপর ভরসা রাখুন, আগের বেতনের ওপর নয়।"],
        ["Give a range: “I am looking at X to Y.”", "পরিসর বলুন: “আমি X থেকে Y-এর মধ্যে ভাবছি।”"],
        ["Add that you are open to the full package.", "যোগ করুন যে পুরো প্যাকেজ নিয়ে আলোচনা করতে রাজি আছেন।"] ] },
    { id: "current-salary", cat: "salary",
      q: ["What is your current salary?", "আপনার বর্তমান বেতন কত?"],
      tips: [
        ["Answer honestly — never lie about pay.", "সততার সাথে উত্তর দিন — বেতন নিয়ে কখনো মিথ্যা বলবেন না।"],
        ["Give the full package if it helps.", "সাহায্য হলে পুরো প্যাকেজের কথা বলুন।"],
        ["Then steer back to the market range for this role.", "তারপর এই পদের বাজার-পরিসরের দিকে কথা ফিরিয়ে নিন।"] ],
      model: [
        ["State it honestly, with the full package.", "পুরো প্যাকেজসহ সততার সাথে বলুন।"],
        ["Add what the market pays for this role.", "এই পদের জন্য বাজারে কী দেওয়া হয়, তা যোগ করুন।"],
        ["Say you are open to discussion.", "আলোচনা করতে রাজি আছেন বলুন।"] ] },
    { id: "notice", cat: "salary",
      q: ["When can you start?", "কবে থেকে শুরু করতে পারবেন?"],
      tips: [
        ["Know your notice period before the interview.", "সাক্ষাৎকারের আগেই আপনার নোটিস পিরিয়ড জেনে নিন।"],
        ["Give a realistic date.", "বাস্তবসম্মত তারিখ বলুন।"],
        ["Show enthusiasm without promising what you cannot deliver.", "উৎসাহ দেখান, তবে যা দিতে পারবেন না তার প্রতিশ্রুতি দেবেন না।"] ],
      model: [
        ["State your notice period honestly.", "আপনার নোটিস পিরিয়ড সততার সাথে বলুন।"],
        ["Give a realistic start date.", "বাস্তবসম্মত শুরুর তারিখ বলুন।"],
        ["Add that you can be flexible on handover.", "হস্তান্তরের বিষয়ে নমনীয় হতে পারবেন, তা যোগ করুন।"] ] },
    { id: "five-years", cat: "salary",
      q: ["Where do you see yourself in five years?", "পাঁচ বছর পর নিজেকে কোথায় দেখেন?"],
      tips: [
        ["Show ambition that fits this company.", "এই প্রতিষ্ঠানের সাথে মানানসই উচ্চাকাঙ্ক্ষা দেখান।"],
        ["Link it to skills you want to build here.", "এখানে যে দক্ষতা গড়তে চান, তার সাথে যুক্ত করুন।"],
        ["Avoid jokes like “in your chair”.", "“আপনার চেয়ারে”-এর মতো রসিকতা এড়িয়ে চলুন।"] ],
      model: [
        ["Skills you want to build in this role.", "এই পদে যে দক্ষতা গড়তে চান।"],
        ["Responsibility you hope to grow into.", "যে দায়িত্বে বড় হতে চান।"],
        ["Why this company is the right place for it.", "এই প্রতিষ্ঠানই কেন এর সঠিক জায়গা।"] ] },
    { id: "other-offers", cat: "salary",
      q: ["Do you have any other offers?", "অন্য কোনো অফার কি আছে?"],
      tips: [
        ["Be honest.", "সৎ থাকুন।"],
        ["You do not need names or numbers.", "নাম বা সংখ্যা বলার দরকার নেই।"],
        ["Show where this role stands for you, if it is your first choice.", "এই পদটি আপনার কাছে প্রথম পছন্দ হলে, তা জানান।"] ],
      model: [
        ["Answer honestly — yes or no.", "সততার সাথে উত্তর দিন — হ্যাঁ বা না।"],
        ["No names or numbers needed.", "নাম বা সংখ্যার দরকার নেই।"],
        ["Say where this role stands for you.", "এই পদটি আপনার কাছে কোথায় আছে, তা বলুন।"] ] },
    { id: "no-experience", cat: "graduate",
      q: ["Why should we hire you when you have no experience?", "অভিজ্ঞতা না থাকা সত্ত্বেও কেন আপনাকে নিয়োগ দেব?"],
      tips: [
        ["Experience is not only paid work — projects, internships and part-time work count.", "অভিজ্ঞতা শুধু বেতনের কাজ নয় — প্রকল্প, ইন্টার্নশিপ ও খণ্ডকালীন কাজও গোনায় আসে।"],
        ["Show how fast you learn.", "কত দ্রুত শিখতে পারেন, তা দেখান।"],
        ["Show enthusiasm for this field.", "এই ক্ষেত্রের প্রতি উৎসাহ দেখান।"] ],
      model: [
        ["Name what you bring instead — projects, internship, skills.", "বদলে কী দেবেন, তার নাম বলুন — প্রকল্প, ইন্টার্নশিপ, দক্ষতা।"],
        ["Show how fast you learn — one example.", "কত দ্রুত শিখতে পারেন, একটি উদাহরণ দিয়ে দেখান।"],
        ["Close with why this field, and this company.", "কেন এই ক্ষেত্র, আর কেন এই প্রতিষ্ঠান — তা দিয়ে শেষ করুন।"] ] },
    { id: "why-major", cat: "graduate",
      q: ["Why did you choose this subject?", "এই বিষয়টি কেন বেছে নিয়েছিলেন?"],
      tips: [
        ["Show real interest, not “my parents chose it”.", "আসল আগ্রহ দেখান, “বাবা-মা বেছে দিয়েছেন” নয়।"],
        ["Link the subject to skills this job needs.", "বিষয়টিকে এই চাকরিতে দরকারি দক্ষতার সাথে যুক্ত করুন।"],
        ["Mention a project or course you enjoyed.", "ভালো লেগেছিল এমন একটি প্রকল্প বা কোর্সের কথা বলুন।"] ],
      model: [
        ["What drew you to the subject.", "বিষয়টির প্রতি কী আপনাকে টেনেছিল।"],
        ["One course or project that proved it.", "একটি কোর্স বা প্রকল্প, যা তা প্রমাণ করে।"],
        ["How it connects to this job.", "এই চাকরির সাথে এর সংযোগ।"] ] },
    { id: "internship", cat: "graduate",
      q: ["What did you learn during your internship?", "ইন্টার্নশিপে আপনি কী শিখেছেন?"],
      tips: [
        ["Name two or three concrete things.", "দুই-তিনটি নির্দিষ্ট বিষয়ের নাম বলুন।"],
        ["Give one example with a result.", "ফলাফলসহ একটি উদাহরণ দিন।"],
        ["Say what you would do differently now.", "এখন কী অন্যভাবে করতেন, তা বলুন।"] ],
      model: [
        ["What the work actually was.", "কাজটি আসলে কী ছিল।"],
        ["Two things you learned — with examples.", "যা শিখেছেন তার দুটি — উদাহরণসহ।"],
        ["What you would do differently now.", "এখন কী অন্যভাবে করতেন।"] ] },
    { id: "grades", cat: "graduate",
      q: ["Do your grades reflect your abilities?", "আপনার গ্রেড কি আপনার দক্ষতার প্রতিফলন?"],
      tips: [
        ["Answer honestly either way.", "যেভাবেই হোক, সততার সাথে উত্তর দিন।"],
        ["Point to projects or work that show more.", "আপনার আসল সামর্থ্য দেখায় এমন প্রকল্প বা কাজের দিকে ইঙ্গিত করুন।"],
        ["Never blame teachers.", "কখনো শিক্ষকদের দোষ দেবেন না।"] ],
      model: [
        ["Answer honestly — yes, or partly.", "সততার সাথে উত্তর দিন — হ্যাঁ, বা আংশিক।"],
        ["Point to work that shows your real ability.", "আপনার আসল সামর্থ্য দেখায় এমন কাজের কথা বলুন।"],
        ["Say what you are doing to keep learning.", "শেখা চালিয়ে যেতে কী করছেন, তা বলুন।"] ] },
    { id: "first-job", cat: "graduate",
      q: ["What do you hope to learn in your first job?", "প্রথম চাকরিতে আপনি কী শিখতে চান?"],
      tips: [
        ["Name real skills, not “everything”.", "আসল দক্ষতার নাম বলুন, “সবকিছু” নয়।"],
        ["Show you know what the job involves.", "চাকরিতে কী কী আছে, তা জানেন দেখান।"],
        ["Link learning to contributing.", "শেখাকে অবদানের সাথে যুক্ত করুন।"] ],
      model: [
        ["Two or three skills you want to build.", "যে দুই-তিনটি দক্ষতা গড়তে চান।"],
        ["How you plan to learn them — mentors, practice, courses.", "কীভাবে শিখবেন — মেন্টর, অনুশীলন, কোর্স।"],
        ["How that learning helps the team.", "সেই শেখা দলকে কীভাবে সাহায্য করবে।"] ] }
  ];
  function cardById(id) { for (var i = 0; i < DECK.length; i++) if (DECK[i].id === id) return DECK[i]; return DECK[0]; }
  function hasCard(id) { for (var i = 0; i < DECK.length; i++) if (DECK[i].id === id) return true; return false; }
  function catCards(catId) { return DECK.filter(function (c) { return c.cat === catId; }); }
  function allIds() { return DECK.map(function (c) { return c.id; }); }

  /* Preset practice sets. A set is a fixed list of card ids; applying it
     puts those cards first in the deck order and practises only them. */
  var PRESETS = {
    quick10: { en: "Quick 10", bn: "দ্রুত ১০টি", cards: ["tell-yourself", "strengths", "weakness", "why-company", "why-hire", "why-leaving", "difficult-problem", "conflict", "salary-expect", "five-years"] },
    graduate: { en: "Fresh graduate", bn: "নতুন গ্র্যাজুয়েট", cards: ["no-experience", "why-major", "internship", "grades", "first-job", "tell-yourself", "strengths", "weakness", "why-company", "salary-expect"] },
    senior: { en: "Senior roles", bn: "সিনিয়র পদ", cards: ["why-leaving", "proudest", "led-team", "difficult-problem", "conflict", "deadline", "salary-expect", "five-years", "other-offers", "contribution"] },
    behavioural: { en: "Behavioural deep-dive", bn: "আচরণগত গভীর অনুশীলন", cards: ["difficult-problem", "conflict", "deadline", "mistake", "pressure", "led-team", "difficult-customer", "learn-fast"] }
  };
  var PRESET_ORDER = ["quick10", "graduate", "senior", "behavioural"];
  function applyPreset(kind) {
    if (kind === "full") {
      state.setId = null; state.filter = "all"; state.order = allIds(); state.idx = 0; flipped = false;
      return;
    }
    var p = PRESETS[kind] || PRESETS.quick10;
    var rest = allIds().filter(function (id) { return p.cards.indexOf(id) < 0; });
    state.setId = kind; state.filter = "all"; state.order = p.cards.concat(rest); state.idx = 0; flipped = false;
  }

  /* ---------------------------------------------------------------- state */
  function blank() {
    return { v: 1, theme: "navy", color: null, font: "sans", fs: "m",
      filter: "all", setId: null, order: allIds(), idx: 0, marks: {}, notes: {} };
  }
  function s(v, n) { return typeof v === "string" ? v.slice(0, n || 600) : ""; }
  function clean(o) {                       /* rebuilds a full, safe v1 state from anything loaded */
    var b = blank(); o = (o && typeof o === "object") ? o : {};
    b.theme = THEMES.some(function (t) { return t.id === o.theme; }) ? o.theme : "navy";
    b.color = /^#[0-9a-f]{6}$/i.test(o.color || "") ? o.color : null;
    b.font = FONTS[o.font] ? o.font : "sans";
    b.fs = ["s", "m", "l"].indexOf(o.fs) >= 0 ? o.fs : "m";
    b.filter = o.filter === "all" || CATS.some(function (c) { return c.id === o.filter; }) ? o.filter : "all";
    b.setId = PRESETS[o.setId] ? o.setId : null;
    var seen = {}, ord = [];
    if (Array.isArray(o.order)) o.order.forEach(function (id) { if (typeof id === "string" && !seen[id] && hasCard(id)) { seen[id] = true; ord.push(id); } });
    allIds().forEach(function (id) { if (!seen[id]) ord.push(id); });
    b.order = ord;
    b.idx = typeof o.idx === "number" && o.idx >= 0 ? Math.floor(o.idx) : 0;
    b.marks = {}; b.notes = {};
    if (o.marks && typeof o.marks === "object") allIds().forEach(function (id) { if (o.marks[id] === "known" || o.marks[id] === "practice") b.marks[id] = o.marks[id]; });
    if (o.notes && typeof o.notes === "object") allIds().forEach(function (id) { if (typeof o.notes[id] === "string" && o.notes[id].trim()) b.notes[id] = s(o.notes[id], 600); });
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

  /* One fictional person, Rahim Uddin, in the example practice session. */
  function exampleState() {
    var x = blank();
    x.theme = state.theme; x.color = state.color; x.font = state.font; x.fs = state.fs;
    x.marks = { "tell-yourself": "known", "strengths": "known", "weakness": "practice", "why-company": "known",
      "why-hire": "practice", "difficult-problem": "known", "conflict": "practice", "salary-expect": "known" };
    x.notes = {
      "tell-yourself": "Present: Sales Executive at ABC Trading, grew sales 28% in a year. Past: four years in retail, 60+ accounts. Future: a senior role where I can lead a small team.",
      "weakness": "I find it hard to say no to extra work. I now check my week every Sunday and tell my manager early when I am overloaded.",
      "salary-expect": "Research Bdjobs and LinkedIn for this role first. Give a range, not one number. Stay open to the full package."
    };
    return x;
  }

  var state = blank();
  var step = 0; /* editor tab index: 0 Practice, 1 Customize, 2 Writing help */
  var flipped = false; /* current card face: false = question, true = tips + notes */
  var drawerOpen = false;

  /* ---------------------------------------------------------------- progress */
  function viewIds() {
    var ids = state.order.slice();
    if (state.setId) { var set = PRESETS[state.setId].cards; ids = ids.filter(function (id) { return set.indexOf(id) >= 0; }); }
    else if (state.filter !== "all") ids = ids.filter(function (id) { return cardById(id).cat === state.filter; });
    return ids;
  }
  function currentCard() { var ids = viewIds(); if (state.idx >= ids.length) state.idx = 0; return cardById(ids[state.idx] || ids[0]); }
  function practisedCount() { return Object.keys(state.marks).length; }
  function knownCount() { var n = 0; Object.keys(state.marks).forEach(function (id) { if (state.marks[id] === "known") n++; }); return n; }
  function needCount() { return practisedCount() - knownCount(); }
  function notesCount() { return Object.keys(state.notes).length; }
  function catPractised(catId) { var n = 0; catCards(catId).forEach(function (c) { if (state.marks[c.id]) n++; }); return n; }
  function catDone(catId) { return catCards(catId).every(function (c) { return !!state.marks[c.id]; }); }
  function wordCount(t) { t = String(t || "").trim(); return t ? t.split(/\s+/).length : 0; }
  function progress() { return { total: DECK.length, practised: practisedCount(), known: knownCount(), need: needCount(), notes: notesCount() }; }

  /* ---------------------------------------------------------------- editor tabs */
  var TABS = [
    { id: "practice", en: "Practice", bn: "অনুশীলন" },
    { id: "customize", en: "Customize", bn: "সাজান" },
    { id: "help", en: "Writing help", bn: "লেখার সাহায্য" }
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
    if (t.id === "practice") html = practicePane();
    else if (t.id === "customize") html = customizePane();
    else html = helpPane();
    bodyEl.innerHTML = html;
    if (fk) { var el = bodyEl.querySelector('[data-k="' + fk + '"]'); if (el) { el.focus(); try { var n = el.value.length; el.setSelectionRange(n, n); } catch (e) {} } }
    counter(); afterBody(); renderPreview(); fitMinis();
    if (flipped) applyFlipClass();
  }
  function counter() { var c = $("#cvb-sc"); if (c) { var card = currentCard(); var w = wordCount(state.notes[card.id] || ""); c.textContent = w + " " + L("words in this note", "এই নোটে শব্দ"); } }

  /* ---------------------------------------------------------------- card markup */
  function cardStyle() {
    var t = themeOf(state.theme);
    var bg = typeof t.bg === "string" ? t.bg : "linear-gradient(135deg," + t.bg[0] + "," + t.bg[1] + ")";
    var fs = { s: "15px", m: "17px", l: "19px" }[state.fs];
    return "--th-bg:" + bg + ";--th-ac:" + accentOf(state) + ";--th-ink:" + t.ink + ";--th-sub:" + t.sub + ";--th-font:" + FONTS[state.font].css.replace(/"/g, "'") + ";--th-fs:" + fs;
  }
  function markBadge(card) {
    var m = state.marks[card.id];
    if (m === "known") return '<span class="ivp-markbadge known">✓ ' + L("I know this", "এটা জানি") + "</span>";
    if (m === "practice") return '<span class="ivp-markbadge need">! ' + L("Need practice", "অনুশীলন দরকার") + "</span>";
    return '<span class="ivp-markbadge"></span>';
  }
  /* withNotes: the Practice tab card carries the notes textarea on its back;
     the preview card shows the saved note as plain text instead. */
  function cardHTML(card, withNotes) {
    var cat = catDef(card.cat);
    var tips = card.tips.map(function (tp) { return "<li>" + esc(L(tp[0], tp[1])) + "</li>"; }).join("");
    var steps = card.model.map(function (st, i) { return "<li><b>" + (i + 1) + ".</b> " + esc(L(st[0], st[1])) + "</li>"; }).join("");
    var note = state.notes[card.id] || "";
    var backNote = withNotes
      ? '<label class="ivp-note"><span>' + bi("Your own note", "আপনার নিজের নোট") + '</span><textarea data-k="note:' + card.id + '" rows="3" maxlength="600" placeholder="' + esc(L("Write your answer in your own words…", "নিজের ভাষায় উত্তরটি লিখুন…")) + '">' + esc(note) + "</textarea></label>" +
        '<div class="cvb-count" id="cvb-sc"></div>'
      : (note ? '<p class="ivp-note-text"><b>' + bi("Your note", "আপনার নোট") + ":</b> " + esc(note) + "</p>" : "");
    return '<div class="ivp-flip" data-flip><div class="ivp-card" style="' + cardStyle() + '">' +
      '<div class="ivp-face ivp-front"><span class="ivp-cat">' + bi(cat.en, cat.bn) + "</span>" +
      '<p class="ivp-q">' + esc(L(card.q[0], card.q[1])) + "</p>" + markBadge(card) +
      '<span class="ivp-fliphint">' + bi("Tap to flip — answer tips on the back", "উল্টাতে ট্যাপ করুন — পেছনে উত্তরের টিপস") + "</span></div>" +
      '<div class="ivp-face ivp-back"><h4>' + bi("Answer tips", "উত্তরের টিপস") + '</h4><ul class="ivp-tips">' + tips + "</ul>" +
      '<h4>' + bi("Model structure", "উত্তরের কাঠামো") + '</h4><ol class="ivp-model">' + steps + "</ol>" + backNote +
      '<span class="ivp-fliphint">' + bi("Tap to flip back", "ফিরতে ট্যাপ করুন") + "</span></div>" +
      "</div></div>";
  }
  function setFlipped(f) {
    flipped = !!f;
    applyFlipClass();
  }
  function applyFlipClass() {
    $$("[data-flip]").forEach(function (el) { if (flipped) el.classList.add("flipped"); else el.classList.remove("flipped"); });
  }

  /* ---------------------------------------------------------------- overview tab */
  /* Overview content (was its own tab): progress by category, preset
     practice sets, Save / Open / Example / Start over, profile-save
     status and the login note. Lives at the bottom of the Practice tab. */
  function overviewBottom() {
    var catbars = CATS.map(function (cat) {
      var n = catPractised(cat.id), total = catCards(cat.id).length;
      return '<div class="ivp-catprog"><span class="ivp-catprog-n">' + bi(cat.en, cat.bn) + '</span><span class="ivp-catbar"><b style="width:' + Math.round(100 * n / total) + '%"></b></span><span class="ivp-catprog-c">' + n + " / " + total + "</span></div>";
    }).join("");
    var presets = PRESET_ORDER.map(function (k) {
      return '<button type="button" data-act="preset" data-v="' + k + '"' + (state.setId === k ? ' aria-pressed="true"' : "") + ">" + L(PRESETS[k].en, PRESETS[k].bn) + "</button>";
    }).join("");
    return '<div id="cvb-saved" class="cvb-saved" hidden></div>' +
      '<div class="cvb-status" role="status"></div>' +
      '<span class="cvb-lab">' + bi("Progress by category", "ক্যাটাগরি অনুযায়ী অগ্রগতি") + '</span><div class="ivp-catprogs">' + catbars + "</div>" +
      '<span class="cvb-lab">' + bi("Preset practice sets", "প্রিসেট অনুশীলন সেট") + '</span>' +
      '<div class="cvb-tools" style="margin-top:0;padding-top:0;border-top:0">' + presets + '<button type="button" data-act="preset" data-v="full">' + L("Full deck", "পুরো ডেক") + "</button></div>" +
      '<div class="cvb-data"><button type="button" data-act="savefile">' + bi("Save to a file", "ফাইলে সেভ রাখুন") + '</button>' +
      '<button type="button" data-act="loadfile">' + bi("Open a saved file", "সেভ করা ফাইল খুলুন") + '</button>' +
      '<button type="button" data-act="sample">' + bi("Fill with an example", "উদাহরণ দিয়ে ভরুন") + '</button>' +
      '<button type="button" class="cvb-quiet" data-act="clear">' + L("Start over", "নতুন করে শুরু") + "</button></div>" +
      '<input type="file" id="cvb-file" accept="application/json,.json" hidden>' +
      '<p class="cvb-lognote" id="cvb-lognote"></p>' +
      '<p class="cvb-msg" id="cvb-msg" role="status" aria-live="polite"></p>' +
      '<p class="cvb-priv">' + bi("Your practice is built on this device. When you download your notes, a copy is saved to your SHUNCHi profile, so you can open it again any time from My account.", "অনুশীলন আপনার ডিভাইসেই তৈরি হয়। নোট ডাউনলোড করলে একটি কপি আপনার SHUNCHi প্রোফাইলে সেভ থাকে, যাতে আমার অ্যাকাউন্ট থেকে যেকোনো সময় আবার খুলতে পারেন।") + "</p>";
  }


  /* ---------------------------------------------------------------- practice tab */
  function progressCard() {
    var p = progress();
    return '<div class="ivp-stats"><b>' + p.practised + " / " + p.total + " " + L("cards practised", "কার্ড অনুশীলন হয়েছে") + "</b><span>" + p.known + " " + L("known", "জানি") + " · " + p.need + " " + L("need practice", "অনুশীলন দরকার") + " · " + p.notes + " " + L("notes", "নোট") + "</span></div>";
  }

  function practicePane() {
    var ids = viewIds(), card = currentCard();
    var chips = '<button type="button" data-act="filter" data-v="all" aria-pressed="' + (state.filter === "all" && !state.setId) + '">' + L("All", "সব") + "</button>" +
      CATS.map(function (cat) {
        return '<button type="button" data-act="filter" data-v="' + cat.id + '" aria-pressed="' + (state.filter === cat.id && !state.setId) + '">' + L(cat.en, cat.bn) + "</button>";
      }).join("");
    var setNote = state.setId
      ? '<p class="ivp-setnote">' + bi("Practising the set", "এই সেটটি অনুশীলন করছেন") + ": <b>" + esc(L(PRESETS[state.setId].en, PRESETS[state.setId].bn)) + "</b> · " + ids.length + " " + L("cards", "কার্ড") + ' <button type="button" data-act="preset" data-v="full">' + L("Full deck", "পুরো ডেক") + "</button></p>"
      : "";
    var mark = state.marks[card.id];
    return '<h2 class="cvb-h">' + bi("Practice", "অনুশীলন") + '</h2><p class="cvb-tip">' + bi("Flip the card to see the answer tips, then mark it and write your own note.", "উত্তরের টিপস দেখতে কার্ড উল্টান, তারপর চিহ্ন দিন আর নিজের নোট লিখুন।") + "</p>" + progressCard() +
      '<div class="cvb-seg ivp-chips" style="flex-wrap:wrap">' + chips + "</div>" + setNote +
      '<div class="ivp-deckbar"><span id="ivp-prog">' + bi("Card", "কার্ড") + " " + (state.idx + 1) + " " + L("of", "এর মধ্যে") + " " + ids.length + '</span>' +
      '<button type="button" data-act="shuffle">' + L("Shuffle", "এলোমেলো করুন") + '</button><button type="button" data-act="browse">' + L("Browse all cards", "সব কার্ড দেখুন") + "</button></div>" +
      cardHTML(card, true) +
      '<div class="ivp-marks"><button type="button" class="ivp-mark known" data-act="mark" data-v="known" aria-pressed="' + (mark === "known") + '">✓ ' + bi("I know this", "এটা জানি") + '</button>' +
      '<button type="button" class="ivp-mark need" data-act="mark" data-v="practice" aria-pressed="' + (mark === "practice") + '">! ' + bi("Need practice", "অনুশীলন দরকার") + "</button></div>" +
      '<div class="ivp-nav"><button type="button" data-act="prev">← ' + L("Previous", "আগেরটি") + '</button><button type="button" data-act="flip">' + bi("Flip card", "কার্ড উল্টান") + '</button><button type="button" data-act="next">' + L("Next", "পরেরটি") + " →</button></div>" +
      overviewBottom();
  }

  /* ---------------------------------------------------------------- customize tab */
  function themeThumb(t) {
    var bg = t.bg, fill, gid = "tg-" + t.id;
    if (typeof bg === "string") fill = bg;
    else fill = "url(#" + gid + ")";
    var defs = typeof bg === "string" ? "" : '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + bg[0] + '"/><stop offset="1" stop-color="' + bg[1] + '"/></linearGradient></defs>';
    return '<svg viewBox="0 0 60 40" aria-hidden="true">' + defs + '<rect width="60" height="40" rx="4" fill="' + fill + '"/><circle cx="30" cy="14" r="7" fill="' + t.accent + '"/><rect x="12" y="26" width="36" height="3" rx="1.5" fill="' + t.ink + '"/><rect x="18" y="32" width="24" height="2" rx="1" fill="' + t.sub + '"/></svg>';
  }
  /* Small scaled render of the tool's own practice card (the first card)
     in this theme. The card is square-ish (480px tall), so the miniature
     uses a 1/1 box instead of the A4 ratio. Falls back to themeThumb(). */
  function miniFor(t) {
    try {
      var keep = state.theme;
      state.theme = t.id;
      var h = cardHTML(DECK[0], false).replace(/ id="[^"]*"/g, "");
      state.theme = keep;
      return '<span class="cvb-mini" style="aspect-ratio:1/1"><span class="cvb-mini-in" style="width:480px;transform:translateX(-50%) scale(.31);transform-origin:top center">' + h + "</span></span>";
    } catch (e) { return themeThumb(t); }
  }
  function themeName() {
    for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === state.theme) return bi(THEMES[i].en, THEMES[i].bn);
    return state.theme;
  }
  function colorLabel() {
    if (!state.color) return bi("Theme colour", "থিমের রং");
    var c = state.color.toUpperCase();
    var n = window.SHChrome ? SHChrome.colorName(c, false) : c;
    var nb = window.SHChrome ? SHChrome.colorName(c, true) : c;
    var name = bi(n, nb);
    return name === c ? c : name + " · " + c;
  }
  function sizeName() {
    return { s: bi("Compact", "কমপ্যাক্ট"), m: bi("Standard", "স্ট্যান্ডার্ড"), l: bi("Large", "বড়") }[state.fs] || state.fs;
  }
  function customizePane() {
    var tp = THEMES.map(function (t) {
      return '<button type="button" class="cvb-tpl-btn' + (state.theme === t.id ? " on" : "") + '" data-act="theme" data-v="' + t.id + '" aria-pressed="' + (state.theme === t.id) + '">' + miniFor(t) + '<span class="cvb-tpl-tick" aria-hidden="true">✓</span><span class="cvb-tpl-name">' + bi(t.en, t.bn) + "</span></button>";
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
    var extra = '<div class="cvb-sw-extra"><label class="cvb-sw-custom" title="' + esc(L("Pick any colour", "যেকোনো রং বেছে নিন")) + '">+<input type="color" id="cvb-color-custom" value="' + esc((state.color || themeOf(state.theme).accent || "#1F62E8").toLowerCase()) + '" aria-label="' + esc(L("Custom colour", "নিজের রং")) + '"></label>' +
      (recents.length ? '<span class="cvb-sw-recent"><span>' + L("Recent", "সাম্প্রতিক") + "</span>" + recents.map(function (c) {
        var nm = bi(SHChrome.colorName(c, false), SHChrome.colorName(c, true));
        return '<button type="button" data-act="color" data-v="' + c + '" style="background:' + c + '" aria-pressed="' + (state.color === c) + '" aria-label="' + esc(SHChrome.colorName(c, isBn())) + " · " + c + '"></button>';
      }).join("") + "</span>" : "") + "</div>";
    var fs = Object.keys(FONTS).map(function (k) {
      return '<button type="button" class="cvb-font-btn" data-act="font" data-v="' + k + '" aria-pressed="' + (state.font === k) + '" style="font-family:' + FONTS[k].css + '"><b>' + bi(FONTS[k].en, FONTS[k].bn) + "</b><small>The quick brown fox · বাংলা নমুনা</small></button>";
    }).join("");
    var sz = [["s", "Compact", "কমপ্যাক্ট", "15px"], ["m", "Standard", "স্ট্যান্ডার্ড", "17px"], ["l", "Large", "বড়", "19px"]].map(function (x) {
      return '<button type="button" class="cvb-size-btn" data-act="fs" data-v="' + x[0] + '" aria-pressed="' + (state.fs === x[0]) + '"><b>' + bi(x[1], x[2]) + "</b><span>" + esc(L("Text size", "লেখার আকার")) + "</span><i style=\"font-size:" + x[3] + "\">Aa · " + esc(L("Sample text", "নমুনা লেখা")) + "</i></button>";
    }).join("");
    return '<h2 class="cvb-h">' + bi("Card themes", "কার্ডের থিম") + '</h2><p class="cvb-tip">' + bi("Pick a card theme and size — the practice card and the preview change together.", "কার্ডের থিম ও আকার বেছে নিন — অনুশীলনের কার্ড আর প্রিভিউ একসাথে বদলে যাবে।") + "</p>" +
      '<div class="cvb-grid">' +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Card theme", "কার্ডের থিম") + '</b><span class="cvb-sec-val">' + themeName() + '</span></div><div class="cvb-tpl">' + tp + "</div></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Accent colour", "অ্যাকসেন্ট রং") + '</b><span class="cvb-sec-val">' + colorLabel() + '</span></div><div class="cvb-sw">' + swHtml + "</div>" + extra + '<div class="cvb-tools" style="margin-top:10px;padding-top:0;border-top:0"><button type="button" data-act="colorreset">' + L("Theme colour", "থিমের রং") + "</button></div>" +
      '<p class="cvb-sec-note">' + bi("Picking a colour re-tints the accent inside the chosen theme. “Theme colour” goes back to the theme default.", "রং বাছলে থিমের ভেতরে অ্যাকসেন্ট রংটি বদলে যায়। “থিমের রং” চাপলে থিমের আসল রং ফিরে আসে।") + "</p></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Font", "ফন্ট") + '</b><span class="cvb-sec-val">' + bi(FONTS[state.font].en, FONTS[state.font].bn) + '</span></div><div class="cvb-font">' + fs + "</div></div>" +
      '<div class="w2"><div class="cvb-sec-head"><b>' + bi("Text size", "লেখার আকার") + '</b><span class="cvb-sec-val">' + sizeName() + '</span></div><div class="cvb-size">' + sz + "</div></div>" +
      '<div class="w2"><div class="cvb-actions"><button type="button" class="btn btn-primary" data-act="pdf">' + bi("Download my practice notes", "আমার অনুশীলনের নোট ডাউনলোড") + "</button>" +
      '<button type="button" class="btn btn-ghost" data-act="savefile">' + bi("Save to a file", "ফাইলে সেভ রাখুন") + "</button></div>" +
      '<div class="cvb-status" role="status"></div>' +
      '<p class="cvb-lognote" id="cvb-lognote"></p>' +
      '<p class="cvb-msg" id="cvb-msg" role="status" aria-live="polite"></p>' +
      '<div class="cvb-howto">' + bi("Practise out loud: flip a card, answer in your own words for two minutes, then check the tips. Mark “I know this” only when you can answer without looking.", "জোরে জোরে অনুশীলন করুন: কার্ড উল্টান, নিজের ভাষায় দুই মিনিট উত্তর দিন, তারপর টিপস দেখুন। না দেখে উত্তর দিতে পারলেই “এটা জানি” চিহ্ন দিন।") + "</div></div>" +
      '<div class="cvb-tools w2"><button type="button" data-act="loadfile">' + L("Open a saved file", "সেভ করা ফাইল খুলুন") + '</button><button type="button" data-act="sample">' + L("Fill with an example", "উদাহরণ দিয়ে ভরুন") + '</button><input type="file" id="cvb-file" accept="application/json,.json" hidden></div>' +
      '<button type="button" class="cvb-quiet w2" data-act="clear">' + L("Start over", "নতুন করে শুরু") + "</button>" +
      '<p class="cvb-priv w2">' + bi("Your practice is built on this device. When you download your notes, a copy is saved to your SHUNCHi profile, so you can open it again any time from My account.", "অনুশীলন আপনার ডিভাইসেই তৈরি হয়। নোট ডাউনলোড করলে একটি কপি আপনার SHUNCHi প্রোফাইলে সেভ থাকে, যাতে আমার অ্যাকাউন্ট থেকে যেকোনো সময় আবার খুলতে পারেন।") + "</p></div>";
  }

  /* ---------------------------------------------------------------- Writing-help tab (simple on-device checks) */
  var helpVerbsMsg = "", helpWeakHits = null, helpLengthHits = null;
  function helpPane() {
    var verbs = STRONG_VERBS.map(function (v) { return '<span class="on">' + esc(v) + "</span>"; }).join("");
    var weak = "";
    if (helpWeakHits) {
      weak = helpWeakHits.length ? helpWeakHits.map(function (h) {
        return '<button type="button" class="cvb-ai-hit" data-act="help-goto" data-card="' + h.card + '">“' + esc(h.word) + '” — ' + esc(h.where) + "</button>";
      }).join("") : '<p class="cvb-ai-ok">' + bi("No weak words found in your notes. Good.", "আপনার নোটে কোনো দুর্বল শব্দ পাওয়া যায়নি। ভালো।") + "</p>";
    }
    var ln = "";
    if (helpLengthHits) {
      ln = helpLengthHits.length ? helpLengthHits.map(function (h) {
        return '<button type="button" class="cvb-ai-hit" data-act="help-goto" data-card="' + h.card + '">“' + esc(h.text) + '” — ' + h.words + " " + L("words", "শব্দ") + " · " + esc(h.where) + "</button>";
      }).join("") : '<p class="cvb-ai-ok">' + bi("All your notes are short enough to glance at.", "আপনার সব নোট এক নজরে দেখার মতো ছোট।") + "</p>";
    }
    var starSteps = STAR.map(function (st, i) { return "<li><b>" + (i + 1) + ".</b> " + esc(L(st[0], st[1])) + "</li>"; }).join("");
    return '<h2 class="cvb-h">' + bi("Writing help", "লেখার সাহায্য") + '</h2><p class="cvb-tip">' + bi("Answer frameworks and simple checks that run on your device. Nothing is sent anywhere.", "উত্তরের কাঠামো ও সহজ যাচাই আপনার ডিভাইসেই চলে। কিছুই কোথাও পাঠানো হয় না।") + "</p>" +
      '<div class="cvb-ai"><h3>' + bi("The STAR method", "STAR পদ্ধতি") + "</h3>" +
      '<p>' + bi("Use STAR for every “Tell me about a time…” question. Spend most of your time on the Action — that is the part interviewers remember.", "“Tell me about a time…” ধরনের প্রতিটি প্রশ্নে STAR ব্যবহার করুন। সবচেয়ে বেশি সময় দিন Action-এ — সাক্ষাৎকারকারীরা সেটাই মনে রাখেন।") + '</p><ol class="ivp-star">' + starSteps + "</ol>" +
      '<p class="ivp-ex"><b>' + bi("Example — Rahim Uddin, Sales Executive", "উদাহরণ — রহিম উদ্দিন, সেলস এক্সিকিউটিভ") + '</b><br>' +
      bi("Situation: our biggest shop stopped ordering for two months. Task: win the account back. Action: I visited the owner, listened to the complaint about late deliveries, and set a fixed weekly delivery day. Result: orders restarted within three weeks and grew 15% in the next quarter.",
        "পরিস্থিতি: আমাদের সবচেয়ে বড় দোকানটি দুই মাস অর্ডার বন্ধ রেখেছিল। কাজ: অ্যাকাউন্টটি ফিরিয়ে আনা। পদক্ষেপ: আমি মালিকের কাছে গেলাম, দেরিতে ডেলিভারির অভিযোগ শুনলাম, আর সপ্তাহে নির্দিষ্ট একদিন ডেলিভারি ঠিক করলাম। ফলাফল: তিন সপ্তাহের মধ্যে অর্ডার আবার শুরু হলো, আর পরের তিন মাসে ১৫% বাড়ল।") + "</p></div>" +
      '<div class="cvb-ai"><h3>' + bi("“Tell me about yourself”", "“নিজের সম্পর্কে বলুন”") + "</h3>" +
      '<p>' + bi("Use Present–Past–Future, in about two minutes. It is not your life story — it is why you are sitting in this chair.", "বর্তমান–অতীত–ভবিষ্যৎ কাঠামোতে বলুন, প্রায় দুই মিনিটে। এটি আপনার জীবনকাহিনি নয় — আপনি কেন এই চেয়ারে বসে আছেন, সেটাই বলুন।") + "</p>" +
      '<ol class="ivp-star"><li><b>1.</b> ' + bi("Present — your current role and one strong result.", "বর্তমান — আপনার বর্তমান ভূমিকা ও একটি ভালো ফলাফল।") + "</li>" +
      "<li><b>2.</b> " + bi("Past — the experience that prepared you for this job.", "অতীত — এই চাকরির জন্য আপনাকে প্রস্তুত করা অভিজ্ঞতা।") + "</li>" +
      "<li><b>3.</b> " + bi("Future — why this role is the logical next step.", "ভবিষ্যৎ — এই পদটি কেন যৌক্তিক পরের ধাপ।") + "</li></ol></div>" +
      '<div class="cvb-ai"><h3>' + bi("Talking about salary", "বেতন নিয়ে কথা বলা") + "</h3>" +
      '<p>' + bi("Research the market range for the role first — Bdjobs and LinkedIn postings often list a range. Give a range, not one fixed number, and stay open to the full package: bonus, festival bonus, transport, medical and leave.", "আগে এই পদের বাজার-পরিসর জেনে নিন — বিডিজবস ও লিংকডইনের বিজ্ঞপ্তিতে প্রায়ই পরিসর লেখা থাকে। একটি নির্দিষ্ট সংখ্যা নয়, একটি পরিসর বলুন, আর পুরো প্যাকেজের বিষয়ে খোলা থাকুন: বোনাস, উৎসব ভাতা, যাতায়াত, চিকিৎসা ও ছুটি।") + "</p>" +
      '<p>' + bi("Fresh graduates can say the priority is experience, and they are open to the standard entry-level range for the role. Never lie about your current pay — employers check.", "নতুন গ্র্যাজুয়েটরা বলতে পারেন অগ্রাধিকার অভিজ্ঞতা, আর এই পদের স্বাভাবিক প্রারম্ভিক পরিসরে তাঁরা রাজি। বর্তমান বেতন নিয়ে কখনো মিথ্যা বলবেন না — নিয়োগকর্তারা যাচাই করেন।") + "</p></div>" +
      '<div class="cvb-ai"><h3>' + bi("Strong verbs", "শক্তিশালী ক্রিয়া") + "</h3>" +
      '<p>' + bi("Start your notes with a strong verb. These are good ones to use:", "নোট শক্তিশালী ক্রিয়া দিয়ে শুরু করুন। এগুলো ভালো উদাহরণ:") + '</p><div class="cvb-kw">' + verbs + "</div>" +
      '<button type="button" class="btn btn-ghost" data-act="help-verbs">' + bi("Apply to my notes", "আমার নোটে প্রয়োগ করুন") + "</button>" +
      (helpVerbsMsg ? '<p class="cvb-ai-ok">' + esc(helpVerbsMsg) + "</p>" : "") +
      '<p><small>' + bi("This replaces weak openers like “responsible for”, “helped” and “worked on” at the start of your notes.", "এটি আপনার নোটের শুরুতে থাকা “responsible for”, “helped”, “worked on”-এর মতো দুর্বল শুরু বদলে দেয়।") + "</small></p></div>" +
      '<div class="cvb-ai"><h3>' + bi("Weak-word check", "দুর্বল শব্দ যাচাই") + "</h3>" +
      '<p>' + bi("Scans your own notes for vague words. Tap a hit to open that card.", "আপনার নিজের নোটে অস্পষ্ট শব্দ খোঁজে। কোনো ফলাফলে ট্যাপ করলে সেই কার্ডটি খুলবে।") + '</p>' +
      '<button type="button" class="btn btn-ghost" data-act="help-weak">' + bi("Check now", "এখনই যাচাই করুন") + "</button>" + weak + "</div>" +
      '<div class="cvb-ai"><h3>' + bi("Notes length check", "নোটের দৈর্ঘ্য যাচাই") + "</h3>" +
      '<p>' + bi("Lists notes longer than 80 words. A note should be short enough to glance at before you speak.", "৮০ শব্দের বেশি লম্বা নোটগুলো দেখায়। বলার আগে এক নজরে দেখা যায় এমন ছোট নোটই ভালো।") + '</p>' +
      '<button type="button" class="btn btn-ghost" data-act="help-length">' + bi("Check now", "এখনই যাচাই করুন") + "</button>" + ln + "</div>";
  }

  /* ---------------------------------------------------------------- browse drawer */
  function openDrawer() {
    closeDrawer();
    drawerOpen = true;
    var ids = viewIds();
    var rows = ids.map(function (id, i) {
      var c = cardById(id), m = state.marks[id];
      var badge = m === "known" ? "✓" : m === "practice" ? "!" : "○";
      return '<button type="button" class="ivp-listrow" data-act="drawer-goto" data-card="' + id + '"><span class="ivp-listrow-n">' + (i + 1) + '</span><span class="ivp-listrow-q">' + esc(L(c.q[0], c.q[1])) + '</span><span class="ivp-listrow-m' + (m ? " " + m : "") + '">' + badge + "</span></button>";
    }).join("");
    var dr = document.createElement("div"); dr.className = "cvb-drawer"; dr.setAttribute("role", "dialog"); dr.setAttribute("aria-modal", "true");
    dr.innerHTML = '<div class="cvb-drawer-handle" aria-hidden="true"></div>'
      + '<div class="cvb-drawer-head"><div class="cvb-drawer-t"><h3>' + bi("All cards in this set", "এই সেটের সব কার্ড") + "</h3><p>" + bi("Tap a card to practise it.", "অনুশীলন করতে কার্ডে ট্যাপ করুন।") + " " + esc(ids.length + " " + L("cards", "টি কার্ড")) + '</p></div><button type="button" class="cvb-drawer-x" data-act="drawer-close" aria-label="' + esc(L("Close", "বন্ধ করুন")) + '">✕</button></div>'
      + '<div class="cvb-drawer-body"><div class="ivp-list">' + rows + "</div></div>"
      + '<div class="cvb-drawer-err" role="alert"></div>'
      + '<div class="cvb-drawer-foot"><button type="button" class="cvb-btn ghost" data-act="drawer-close">' + L("Cancel", "বাতিল") + '</button><button type="button" class="cvb-btn primary" data-act="drawer-done">' + L("Done", "শেষ") + "</button></div>";
    var scrim = document.createElement("div");
    scrim.className = "cvb-scrim";
    scrim.setAttribute("data-act", "drawer-close");
    root.appendChild(scrim);
    root.appendChild(dr);
  }

  function closeDrawer() {
    drawerOpen = false;
    $$(".cvb-drawer", root).forEach(function (el) { el.remove(); });
    $$(".cvb-scrim", root).forEach(function (el) { el.remove(); });
  }

  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && drawerOpen) closeDrawer(); });

  /* ---------------------------------------------------------------- view + preview */
  var cvbEl = $("#cvb");
  var sheetWrap = $("#cvb-scale"), pvNote = $("#cvb-pvnote"), printEl = $("#ivp-print");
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

  function gotoCard(id) {
    state.setId = null; state.filter = "all";
    state.idx = Math.max(0, state.order.indexOf(id));
    flipped = false;
    closeDrawer();
    go(0);
    renderPreview();
  }
  function renderPreview() {
    if (!sheetWrap) return;
    var card = currentCard(), ids = viewIds();
    sheetWrap.innerHTML = cardHTML(card, false);
    if (pvNote) pvNote.textContent = L("Card " + (state.idx + 1) + " of " + ids.length, "কার্ড " + (state.idx + 1) + " / " + ids.length) + " · " + L(catDef(card.cat).en, catDef(card.cat).bn);
    var tp = $("#cvb-tplname"); if (tp) tp.innerHTML = themeName();
    if (flipped) applyFlipClass();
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
  function runHelpVerbs() {
    var n = 0;
    Object.keys(state.notes).forEach(function (id) { var r = applyStrongVerbs(state.notes[id]); if (r.count) { state.notes[id] = r.text; n += r.count; } });
    helpVerbsMsg = n > 0 ? L("Replaced " + n + " weak opener" + (n > 1 ? "s" : "") + " in your notes.", "আপনার নোটে " + n + "টি দুর্বল শুরু বদলানো হয়েছে।")
      : L("No weak opener found in your notes.", "আপনার নোটে কোনো দুর্বল শুরু পাওয়া যায়নি।");
    changed(false); renderBody();
  }
  function runHelpWeak() {
    var hits = [];
    Object.keys(state.notes).forEach(function (id) {
      var low = String(state.notes[id] || "").toLowerCase(), c = cardById(id);
      WEAK_WORDS.forEach(function (w) { if (low.indexOf(w) >= 0) hits.push({ word: w, where: L(c.q[0], c.q[1]), card: id }); });
    });
    helpWeakHits = hits; renderBody();
  }
  function runHelpLength() {
    var hits = [];
    Object.keys(state.notes).forEach(function (id) {
      var t = String(state.notes[id] || "").trim(), c = cardById(id);
      if (wordCount(t) > 80) hits.push({ text: t.slice(0, 90) + (t.length > 90 ? "…" : ""), words: wordCount(t), where: L(c.q[0], c.q[1]), card: id });
    });
    helpLengthHits = hits; renderBody();
  }

  /* ---------------------------------------------------------------- progress UI (in place, no card rebuild) */
  function updateProgressUI() {
    var ids = viewIds(), card = currentCard();
    var prog = $("#ivp-prog");
    if (prog) prog.textContent = L("Card " + (state.idx + 1) + " of " + ids.length, "কার্ড " + (state.idx + 1) + " / " + ids.length);
    if (barEl && barEl.firstElementChild) barEl.firstElementChild.style.width = Math.round(100 * practisedCount() / DECK.length) + "%";
    var mark = state.marks[card.id];
    $$(".ivp-mark").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-v") === mark ? "true" : "false"); });
    $$(".ivp-markbadge").forEach(function (el) {
      var m = state.marks[card.id];
      el.className = "ivp-markbadge" + (m === "known" ? " known" : m === "practice" ? " need" : "");
      el.textContent = m === "known" ? "✓ " + L("I know this", "এটা জানি") : m === "practice" ? "! " + L("Need practice", "অনুশীলন দরকার") : "";
    });
    renderTabs();
  }
  function toggleMark(v) {
    var card = currentCard();
    if (state.marks[card.id] === v) delete state.marks[card.id];
    else state.marks[card.id] = v;
    save(); scheduleAutosave(); updateProgressUI();
  }
  function shuffleDeck() {
    var before = state.order.join(",");
    var a = state.order.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    if (a.join(",") === before) { var t2 = a[0]; a[0] = a[1]; a[1] = t2; }
    state.order = a; state.idx = 0; flipped = false;
    save(); scheduleAutosave(); renderBody();
  }
  function stepCard(d) {
    var ids = viewIds();
    state.idx = (state.idx + d + ids.length) % ids.length;
    flipped = false;
    renderBody();
  }

  /* ---------------------------------------------------------------- events */
  function msg(t, kind) { var m = $("#cvb-msg"); if (m) { m.textContent = t || ""; m.className = "cvb-msg" + (kind ? " " + kind : ""); } }
  function onInput(e) {
    var t = e.target;
    if (t.id === "cvb-color-custom") { state.color = t.value; renderPreview(); return; }
    var k = t.getAttribute && t.getAttribute("data-k");
    if (!k || k.indexOf("note:") !== 0) return;
    var id = k.slice(5);
    state.notes[id] = t.value.slice(0, 600);
    if (!t.value.trim()) delete state.notes[id];
    save(); scheduleAutosave(); counter();
  }
  root.addEventListener("input", onInput);
  root.addEventListener("change", function (e) {
    var t = e.target;
    if (t.id === "cvb-file" && t.files && t.files[0]) readFile(t.files[0]);
    else if (t.id === "cvb-color-custom") { state.color = t.value; if (window.SHChrome) SHChrome.addRecentColor(t.value); changed(true); }
  });

  root.addEventListener("click", function (e) {
    var flipEl = e.target.closest("[data-flip]");
    var g = e.target.closest("[data-go]");
    if (g) { go(+g.getAttribute("data-go")); return; }
    var b = e.target.closest("[data-act]");
    if (flipEl && !b && !e.target.closest("textarea,input,select")) { setFlipped(!flipped); return; }
    if (!b) return;
    var act = b.getAttribute("data-act"), v = b.getAttribute("data-v");
    var sec = b.getAttribute("data-sec");
    if (act === "tab") { go(+b.getAttribute("data-step")); return; }
    if (act === "preview") { var pv = root.querySelector(".cvb-pv"); if (pv && pv.scrollIntoView) pv.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    if (act === "view") { closeDrawer(); setView(v); return; }
    if (act === "ov-sec") { state.setId = null; state.filter = sec; state.idx = 0; flipped = false; go(0); return; }
    if (act === "filter") { state.setId = null; state.filter = v; state.idx = 0; flipped = false; save(); scheduleAutosave(); renderBody(); return; }
    if (act === "preset") { applyPreset(v); save(); scheduleAutosave(); closeDrawer(); changed(true); if (step !== 0) go(0); else renderBody(); return; }
    if (act === "shuffle") { shuffleDeck(); return; }
    if (act === "browse") { openDrawer(); return; }
    if (act === "drawer-goto") { gotoCard(b.getAttribute("data-card")); return; }
    if (act === "drawer-close" || act === "drawer-done") { closeDrawer(); return; }
    if (act === "flip") { setFlipped(!flipped); return; }
    if (act === "mark") { toggleMark(v); return; }
    if (act === "prev") { stepCard(-1); return; }
    if (act === "next") { stepCard(1); return; }
    if (act === "theme") { state.theme = v; changed(true); return; }
    if (act === "color") { state.color = v; changed(true); return; }
    if (act === "colorreset") { state.color = null; changed(true); return; }
    if (act === "font") { state.font = v; changed(true); return; }
    if (act === "fs") { state.fs = v; changed(true); return; }
    if (act === "help-verbs") { runHelpVerbs(); return; }
    if (act === "help-weak") { runHelpWeak(); return; }
    if (act === "help-length") { runHelpLength(); return; }
    if (act === "help-goto") { var cid = b.getAttribute("data-card"); gotoCard(cid); flipped = true; renderBody(); var ta = bodyEl.querySelector('[data-k="note:' + cid + '"]'); if (ta) ta.focus(); return; }
    if (act === "pdf") printNotes();
    else if (act === "savefile") saveFile();
    else if (act === "loadprofile") fromProfile();
    else if (act === "loadfile") { var f = $("#cvb-file"); if (f) f.click(); }
    else if (act === "sample") { var keep = { theme: state.theme, color: state.color, font: state.font, fs: state.fs }; state = exampleState(); for (var k in keep) state[k] = keep[k]; closeDrawer(); changed(true); }
    else if (act === "clear") { if (confirm(L("Delete all your marks and notes and start over?", "আপনার সব চিহ্ন ও নোট মুছে নতুন করে শুরু করবেন?"))) { state = blank(); closeDrawer(); changed(true); } }
  });
  function changed(rebuild) { save(); scheduleAutosave(); if (rebuild) renderBody(); renderTabs(); renderPreview(); }

  /* ---------------------------------------------------------------- login gate + profile copy + autosave
     Downloading (PDF or file) needs a free SHUNCHi login. The practice is
     then kept in the person's profile (users/<uid>/appdata/interview-prep)
     so it can be opened again from any device. */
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
      ? bi("You are logged in. Your practice is saved to your profile when you download.", "আপনি লগইন করা আছেন। ডাউনলোড করলে অনুশীলন আপনার প্রোফাইলে সেভ থাকবে।")
      : bi("Free login needed to download. Your practice is then saved to your profile.", "ডাউনলোড করতে ফ্রি লগইন লাগবে। এরপর অনুশীলন আপনার প্রোফাইলে সেভ থাকবে।");
    updateStatus();
    checkSaved();
  }
  var savedChecked = false;
  function checkSaved() {
    var box = $("#cvb-saved"); if (!box) return;
    var a = A(); if (!a || !a.user || practisedCount() > 0 || savedChecked) return;
    savedChecked = true;
    a.getAppData("interview-prep").then(function (data) {
      if (!data || !(data.marks || data.notes) || !(Object.keys(data.marks || {}).length || Object.keys(data.notes || {}).length)) { box.hidden = true; return; }
      box.hidden = false;
      box.innerHTML = '<span>' + bi("Your saved practice was found in your profile", "আপনার প্রোফাইলে সেভ করা অনুশীলন পাওয়া গেছে") + "</span>" + '<button type="button" class="btn btn-primary btn-sm" data-act="loadprofile">' + L("Open it", "খুলুন") + "</button>";
    }, function () { box.hidden = true; });
  }
  function toProfile() {
    var a = A(); if (!a || !a.user) return Promise.reject(new Error("signed-out"));
    var data = JSON.parse(JSON.stringify(state));
    return a.saveAppData("interview-prep", data);
  }
  function fromProfile() {
    var a = A(); if (!a || !a.user) return;
    a.getAppData("interview-prep").then(function (data) {
      if (!data) { msg(L("No saved practice in your profile yet.", "প্রোফাইলে এখনো কোনো অনুশীলন সেভ নেই।"), "err"); return; }
      var keep = { theme: state.theme, color: state.color, font: state.font, fs: state.fs };
      state = clean(data); for (var k in keep) state[k] = keep[k];
      save(); closeDrawer(); go(0); renderPreview();
      var b = $("#cvb-saved"); if (b) b.hidden = true;
    }, function () { msg(L("Could not open it. Check your internet and try again.", "খোলা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।"), "err"); });
  }
  var waiting = false;
  function needLogin() {
    msg(L("Please log in or sign up (free) to download. Your practice will be saved to your profile.", "ডাউনলোড করতে লগইন বা সাইন আপ করুন (ফ্রি)। অনুশীলন আপনার প্রোফাইলে সেভ থাকবে।"), "err");
    flushSave();
    var a = A(); if (a && a.open) a.open("login");
    waiting = true;
  }
  function withLogin(kind) {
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
  function printNotes() { withLogin("pdf"); }
  function saveFile() { withLogin("file"); }

  /* ---------------------------------------------------------------- print sheet */
  function buildPrint() {
    var d = new Date();
    function p(n) { return ("0" + n).slice(-2); }
    var dateLine = d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
    var p2 = progress();
    var rows = DECK.filter(function (c) { return state.marks[c.id] || (state.notes[c.id] || "").trim(); });
    var body = "";
    if (!rows.length) {
      body = '<p class="ivp-print-empty">' + esc(L("No practice notes yet. Flip some cards, mark them, and write your own notes — then download again.", "এখনো কোনো অনুশীলনের নোট নেই। কিছু কার্ড উল্টান, চিহ্ন দিন, আর নিজের নোট লিখুন — তারপর আবার ডাউনলোড করুন।")) + "</p>";
    } else {
      body = rows.map(function (c) {
        var m = state.marks[c.id];
        var markTxt = m === "known" ? L("I know this", "এটা জানি") : m === "practice" ? L("Need practice", "অনুশীলন দরকার") : L("Not marked", "চিহ্ন দেওয়া হয়নি");
        var note = (state.notes[c.id] || "").trim();
        return '<div class="ivp-print-row"><h3>' + esc(L(c.q[0], c.q[1])) + '</h3><p class="ivp-print-meta">' + esc(L(catDef(c.cat).en, catDef(c.cat).bn)) + " · " + esc(markTxt) + "</p>" +
          (note ? '<p class="ivp-print-note">' + esc(note) + "</p>" : "") + "</div>";
      }).join("");
    }
    return '<div class="ivp-print-in"><h1>' + esc(L("My interview practice notes", "আমার ইন্টারভিউ অনুশীলনের নোট")) + "</h1>" +
      '<p class="ivp-print-meta">' + esc(dateLine) + " · " + esc(L(p2.practised + " of " + p2.total + " cards practised · " + p2.known + " known · " + p2.need + " need practice", p2.practised + " / " + p2.total + " কার্ড অনুশীলন হয়েছে · " + p2.known + "টি জানি · " + p2.need + "টি অনুশীলন দরকার")) + "</p>" + body +
      '<p class="ivp-print-foot">' + esc(L("Made with SHUNCHi Interview Practice Cards.", "SHUNCHi ইন্টারভিউ প্র্যাকটিস কার্ড দিয়ে তৈরি।")) + "</p></div>";
  }
  function doPrint(saved) {
    if (printEl) printEl.innerHTML = buildPrint();
    var old = document.title; document.title = "Interview Practice Notes - SHUNCHi";
    msg(L("Choose “Save as PDF” in the print window.", "প্রিন্ট উইন্ডোতে “Save as PDF” বেছে নিন।") + (saved ? " " + L("A copy is saved to your profile.", "একটি কপি আপনার প্রোফাইলে সেভ হয়েছে।") : " " + L("(Could not save to your profile this time.)", "(এইবার প্রোফাইলে সেভ করা যায়নি।)")), saved ? "ok" : "err");
    setTimeout(function () { window.print(); setTimeout(function () { document.title = old; }, 800); }, 60);
  }
  function doSaveFile(saved) {
    var blob = new Blob([JSON.stringify(state)], { type: "application/json" }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "shunchi-interview-practice.json";
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    msg(L("Saved. Open this file here later to continue.", "সেভ হয়েছে। পরে এই ফাইল এখানে খুলে কাজ চালিয়ে যেতে পারবেন।") + (saved ? " " + L("A copy is also in your profile.", "একটি কপি আপনার প্রোফাইলেও আছে।") : ""), "ok");
  }
  function watchAuth() {
    setLock();
    var tries = 0, t = setInterval(function () { var a = A(); if (a && a.onChange) { clearInterval(t); a.onChange(function (u) { setLock(); savedChecked = false; autoState = u ? "idle" : "guest"; afterBody();
      if (u && waiting) { waiting = false; msg(L("You are logged in. Tap Download again.", "লগইন হয়েছে। আবার “ডাউনলোড” চাপুন।"), "ok"); }
      if (u) scheduleAutosave();
    }); a.ready && a.ready().then(function () { setLock(); afterBody(); }, function () {}); } else if (++tries > 80) clearInterval(t); }, 150);
  }
  function readFile(file) {
    if (file.size > 1500000) { msg(L("That file is too large.", "ফাইলটি অনেক বড়।"), "err"); return; }
    var fr = new FileReader();
    fr.onload = function () { try { state = clean(JSON.parse(fr.result)); closeDrawer(); changed(true); msg(L("File opened.", "ফাইল খোলা হয়েছে।"), "ok"); } catch (e) { msg(L("That is not a SHUNCHi interview practice file.", "এটি SHUNCHi ইন্টারভিউ অনুশীলন ফাইল নয়।"), "err"); } };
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
    wrap.innerHTML = '<button type="button" class="cvb-float-b primary" data-act="pdf" aria-label="' + esc(L("Download my notes", "আমার নোট ডাউনলোড")) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M6.5 10 12 15.5 17.5 10"/><path d="M4 20.5h16"/></svg></button>'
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
  /* ?section=salary opens Practice filtered to that category; ?section=practice opens Practice. */
  /* ?section=salary opens Practice filtered to that category;
     ?section=practice opens Practice. */
  function deepLink() {
    try {
      var q = new URLSearchParams(window.location.search);
      var sec = q.get("section");
      if (!sec) return;
      if (sec === "practice") { go(0); return; }
      var cat = catDef(sec);
      if (!cat || cat.id !== sec) return;
      state.setId = null; state.filter = sec; state.idx = 0; flipped = false;
      go(0);
    } catch (e) {}
  }


  /* ---------------------------------------------------------------- start */
  load();
  injectFonts(); renderPvBar(); renderFloat(); renderTabs(); renderBody(); renderPreview(); fitMinis(); watchAuth(); deepLink();
  new MutationObserver(function () { renderBody(true); renderPreview(); if (drawerOpen) { closeDrawer(); openDrawer(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  window.__interview = { state: function () { return state; }, go: go, render: renderPreview, clean: clean, deck: DECK, viewIds: viewIds, progress: progress };
})();
