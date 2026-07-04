/* ============================================================
   THE NEGOTIATOR — Ackerman bargaining engine + guided flow
   Method: the Ackerman model from Chris Voss's
   "Never Split the Difference". All logic runs client-side.
   ============================================================ */

(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };

  /* ---------------- State ---------------- */

  var DEFAULT_ANCHOR = { buyer: 65, seller: 135 };
  var SLIDER_RANGE = { buyer: [50, 80], seller: [110, 160] };

  var state = {
    role: "buyer",          // 'buyer' | 'seller'
    target: 10000,
    currency: "$",
    customSymbol: "",
    anchorPct: 65,
    finalNumber: null,      // the weird nonround final
    finalEdited: false,
    scenario: "freeform",
    throwIn: "",
    voice: "coach",         // 'coach' | 'plain'
    step: 0                 // walkthrough index (0..6, 6 = summary)
  };

  var rawTargetText = "10,000"; // what's in the input box

  /* ---------------- Presets ---------------- */

  var PRESETS = {
    rent: {
      label: "Cut my rent",
      role: "buyer", target: 1800, currency: "$",
      blurb: "Resisting a rent increase — you're the payer. Anchor low.",
      throwIns: [
        "I'll sign a longer lease term",
        "Flexible on the renewal / move-out date",
        "I'll handle minor repairs and upkeep myself",
        "A glowing tenant reference or property review"
      ]
    },
    salary: {
      label: "Negotiate my salary",
      role: "seller", target: 120000, currency: "$",
      blurb: "The flagship asker case — you want to receive more. Anchor high.",
      throwIns: [
        "Flexible start date",
        "An early 6-month performance review instead of 12",
        "I'll help with recruiting referrals",
        "Flexible on the title if the number works"
      ]
    },
    car: {
      label: "Buy a used car",
      role: "buyer", target: 15000, currency: "$",
      blurb: "You're the payer. Anchor low, climb in shrinking steps.",
      throwIns: [
        "Throw in the all-weather floor mats",
        "A full tank and a fresh detail at handover",
        "Include the first scheduled service",
        "New wiper blades and a tire rotation"
      ]
    },
    freelance: {
      label: "Set my freelance rate",
      role: "seller", target: 95, currency: "$",
      blurb: "Hourly or day rate — you're the asker. Anchor high.",
      throwIns: [
        "A written testimonial and case-study rights",
        "An intro to one other team that needs this work",
        "Net-15 payment terms",
        "One extra revision round included at this rate"
      ]
    },
    freeform: {
      label: "Free-form",
      role: "buyer", target: 10000, currency: "$",
      blurb: "",
      throwIns: [
        "A public review or testimonial",
        "A referral or introduction",
        "Flexible dates (start, delivery, move-out)",
        "A longer term or repeat commitment",
        "Take the old furniture / equipment off their hands"
      ]
    }
  };

  /* ---------------- Script library ---------------- */

  var SCRIPTS = [
    {
      id: "fmdj",
      title: "Late-Night FM DJ Voice",
      desc: "Not a script — a setting. At every tense moment: slow down, drop your tone at the end of sentences, stay calm. Everything decelerates. Calm is contagious.",
      items: [
        { t: "Slow down. Drop your voice. Downward inflection. You have all the time in the world.", note: "Self-reminder — read before you speak." },
        { t: "Pause after your number. Say nothing. Silence is doing the work.", note: "The hardest and most profitable second of the negotiation." }
      ]
    },
    {
      id: "audit",
      title: "Accusation Audit",
      desc: "Name the worst things they could think about you before they do. It defuses them on contact.",
      items: [
        { t: "You're going to think I'm being unreasonable, but…" },
        { t: "This is probably going to sound tough…" },
        { t: "You're probably going to feel like I haven't understood your side of this…" },
        { t: "It's going to seem like I'm lowballing you…" }
      ]
    },
    {
      id: "labels",
      title: "Labels",
      desc: "Name the emotion to defuse it. Start with 'It seems / sounds / looks like…' — then go quiet and let it land.",
      items: [
        { t: "It seems like this number is important to you." },
        { t: "It sounds like you're under some pressure on timing." },
        { t: "It looks like you're worried about leaving money on the table." },
        { t: "It seems like there's more here than just the price." }
      ]
    },
    {
      id: "mirrors",
      title: "Mirrors",
      desc: "Repeat their last one to three words as a question. They'll keep talking and reveal more. Then be quiet.",
      items: [
        { t: "“…that's your best price?”", note: "They said: 'That's my best price.'" },
        { t: "“…can't go any lower?”", note: "They said: 'I can't go any lower.'" },
        { t: "“…out of budget?”", note: "They said: 'That's out of budget.'" }
      ]
    },
    {
      id: "calibrated",
      title: "Calibrated How / What Questions",
      desc: "Open-ended questions that make them solve your problem. No 'why' — it sounds like an accusation.",
      items: [
        { t: "How am I supposed to do that?" },
        { t: "What's the biggest challenge you're facing here?" },
        { t: "What about this works for you?" },
        { t: "How can we solve this problem together?" },
        { t: "What would it take to make this work on your side?" }
      ]
    },
    {
      id: "sayno",
      title: "Ways to Say “No” Without Saying No",
      desc: "Decline without confrontation. Each one keeps them working the problem instead of hanging up.",
      items: [
        { t: "How am I supposed to do that?" },
        { t: "That just doesn't work for me." },
        { t: "I'm sorry, that's just not something I can do." },
        { t: "I'm afraid that's out of reach for me — what else could we do?" }
      ]
    },
    {
      id: "thatsright",
      title: "Going for “That's Right”",
      desc: "Summarize their position back — their facts AND their feelings — until you hear 'that's right.' 'You're right' means they want you to go away; 'that's right' means real buy-in.",
      items: [
        { t: "So if I'm hearing you: you've held firm because [their reason], and what matters most to you is [their priority]. Have I got that right?" },
        { t: "Let me make sure I understand where you're coming from before we talk numbers…" }
      ]
    },
    {
      id: "reciprocity",
      title: "Reciprocity Cue",
      desc: "Never give a concession for free. Every step up your ladder is paid for by a move from them first.",
      items: [
        { t: "Before I move: what can you do on your side?", note: "Self-reminder — extract a counter before each raise." },
        { t: "If I stretch to meet you, what would you be able to do on [terms / timing / extras]?" }
      ]
    }
  ];

  /* ---------------- Formatting ---------------- */

  function symbol() {
    return state.currency === "custom" ? (state.customSymbol || "¤") : state.currency;
  }

  function decimalsFor(n) {
    if (state.currency === "¥") return 0;
    return Math.abs(n) < 100 ? 2 : 0;
  }

  function fmt(n, forceDecimals) {
    var d = (forceDecimals !== undefined) ? forceDecimals : decimalsFor(state.target || n);
    var s = Number(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
    return symbol() + s;
  }

  function parseNumber(text) {
    if (typeof text !== "string") return NaN;
    var cleaned = text.replace(/[,\s]/g, "").replace(/[$€£¥]/g, "");
    if (cleaned === "") return NaN;
    return Number(cleaned);
  }

  /* ---------------- The Ackerman engine ---------------- */

  // Increments split the gap between anchor and target in a 4:2:1 ratio,
  // so each step is half the previous one (the book's 65→85→95→100).
  function computeLadder() {
    var T = state.target;
    var a = state.anchorPct; // e.g. 65 (buyer) or 135 (seller)
    var gap = state.role === "buyer" ? (100 - a) : (a - 100);
    var dir = state.role === "buyer" ? 1 : -1;

    var pcts = [
      a,
      a + dir * gap * (4 / 7),
      a + dir * gap * (6 / 7),
      100
    ];

    var d = decimalsFor(T);
    var roundStep = d > 0 ? 0.05 : (T >= 50000 ? 100 : T >= 5000 ? 50 : T >= 500 ? 5 : 1);

    var offers = pcts.map(function (p) {
      var v = T * p / 100;
      return Math.round(v / roundStep) * roundStep;
    });

    // The final is the weird number, not the rounded 100%.
    var finalN = (state.finalNumber != null) ? state.finalNumber : makeWeird(T, state.role);
    offers[3] = finalN;

    return offers.map(function (v, i) {
      return {
        value: v,
        pct: (state.target > 0) ? (v / T * 100) : 0,
        incr: i === 0 ? null : v - offers[i - 1]
      };
    });
  }

  // Generate a precise, non-round final near 100% of target.
  // Buyer lands just under T; seller lands just over. Never trailing zeros.
  function makeWeird(T, role) {
    if (!(T > 0)) return 0;
    var dir = role === "buyer" ? -1 : 1;
    var pct = 0.4 + Math.random() * 1.4; // 0.4%–1.8% off target
    var v = T * (1 + dir * pct / 100);

    if (decimalsFor(T) > 0) {
      // small numbers: weirdness lives in the cents
      v = Math.round(v * 100) / 100;
      var cents = Math.round(v * 100) % 100;
      if (cents % 10 === 0) {
        v += dir * (1 + Math.floor(Math.random() * 7)) / 100;
        v = Math.round(v * 100) / 100;
      }
      if (v <= 0) v = Math.round(T * 0.97 * 100) / 100 + 0.03;
      return v;
    }

    v = Math.round(v);
    var last = v % 10;
    if (last === 0 || last === 5) {
      // nudge off the round mark, staying on the correct side of T
      v += dir * (1 + Math.floor(Math.random() * 4));
    }
    // avoid double-zero tails on big numbers reading round-ish (e.g. …400)
    if (v >= 10000 && v % 100 === 0) v += dir * (11 + Math.floor(Math.random() * 30));
    if (v % 10 === 0) v += dir;
    if (v <= 0) v = 1;
    return v;
  }

  function isRoundish(n) {
    if (decimalsFor(state.target) > 0) {
      var cents = Math.round(n * 100) % 100;
      return cents % 10 === 0;
    }
    return n % 10 === 0;
  }

  /* ---------------- Copy (voice-dependent) ---------------- */

  var COPY = {
    tagline: {
      coach: "Calm is contagious.",
      plain: "Ackerman bargaining planner"
    },
    intro: {
      coach: "Take a breath. Give me a number and a side, and I'll build you the whole plan — the anchor, the ladder, the words. We don't get emotional. We get everything.",
      plain: "Enter your target and pick your side. The tool generates your opening anchor, your concession ladder, a precise final figure, and the scripts to use at each step."
    },
    roleNote: {
      buyer: {
        coach: "You're paying. Your target is the most you're truly willing to pay. We open well below it and climb slowly — this is the book's original model.",
        plain: "Buyer mode (the book's original model): target = your maximum acceptable price. The ladder anchors below it and rises: 65% → 85% → 95% → ~100%."
      },
      seller: {
        coach: "You're asking. Your target is what you actually want to get. We open well above it and drift down — same math, mirrored. Anchor HIGH here, never low.",
        plain: "Seller/Asker mode (an adaptation of the buyer-side method): target = what you want to receive. The ladder anchors above it and descends: 135% → 115% → 105% → ~100%. Note the inversion — anchor HIGH."
      }
    },
    anchorNote: {
      buyer: {
        coach: "65% is the book's setting — extreme enough to sting, defensible enough to say out loud. Slide it and watch the ladder rebuild.",
        plain: "Default 65% per the book. Lower = more aggressive opening. The ladder recomputes live, keeping the halving increments."
      },
      seller: {
        coach: "135% is the mirrored setting. Higher is bolder. The increments keep halving no matter where you set it.",
        plain: "Default 135% (mirror of the buyer's 65%). Higher = more aggressive opening. Increments always halve."
      }
    },
    weirdExplainer: {
      coach: "The final number isn't round because round numbers sound like guesses — like there's more to take. A precise figure says: I did the math, and this is the floor of the vault.",
      plain: "Precision signals a calculated limit. Round numbers invite further haggling; specific ones read as a real bottom line."
    },
    throwinBlurb: {
      coach: "The last move: pair your final number with something small and non-monetary — often something they don't even want. It tells them the well is dry, and it lets them feel like they won something.",
      plain: "Pair the final figure with a non-monetary item. It signals you're at your true limit and gives the counterpart a face-saving win."
    },
    scriptsIntro: {
      coach: "The toolkit. One tap to copy, straight into your ear. Every line here is drawn from the method in Never Split the Difference — use them slow, use them quiet.",
      plain: "A categorized script bank based on the techniques in Never Split the Difference. Tap Copy to use any line."
    },
    casesIntro: {
      coach: "Your open files. Saved on this device only — nobody else ever sees a case.",
      plain: "Saved plans (stored locally in your browser via localStorage)."
    },
    validation: {
      empty: {
        coach: "Even a hostage negotiator needs a number to work with. Give me your target above.",
        plain: "Enter a target number to generate the ladder."
      },
      nan: {
        coach: "That's not a number I can negotiate with. Digits only — commas are fine.",
        plain: "Target must be numeric. Commas and spaces are allowed; letters are not."
      },
      nonpositive: {
        coach: "Zero or less? Then there's nothing on the table and we can both go home. Give me a number above zero.",
        plain: "Target must be greater than zero."
      }
    }
  };

  /* ---------------- Walkthrough steps ---------------- */

  function walkthroughSteps() {
    var L = computeLadder();
    var buyer = state.role === "buyer";
    var pct = function (i) { return Math.round(L[i].pct) + "%"; };

    return [
      {
        kicker: "Step 1 · Before the call",
        title: "Set your target — your real goal",
        numbers: [{ label: "Target", value: L ? fmt(state.target) : "", hot: false }],
        note: {
          coach: "Everything hangs on this number, so be honest with yourself now — not in the room. What outcome would genuinely satisfy you, and where do you walk? Write the walkaway down. We never say it out loud, and we never cross it.",
          plain: "Define your true target: the best realistic outcome. Also decide your walkaway point in advance. The target drives every number in the plan; the walkaway is private and non-negotiable."
        },
        scripts: []
      },
      {
        kicker: "Step 2 · Open",
        title: "Set the table with empathy — then drop the anchor",
        numbers: [{ label: "Opening anchor · " + pct(0), value: fmt(L[0].value), hot: true }],
        note: {
          coach: "Two beats. First, lower the temperature: run an accusation audit and drop a label so there's nothing left for them to throw at you. Then — slow, almost apologetic — the anchor. " + (buyer ? "Low" : "High") + " enough to sting. That jolt is the point: it resets what they think 'reasonable' looks like. Say it, then stop talking.",
          plain: "Precede the number with an accusation audit and a label to defuse tension. Then state the extreme anchor (" + pct(0) + " of target) confidently. The anchor is deliberately extreme to shift the counterpart's reference point. After delivering it, stay silent."
        },
        fmdj: true,
        scripts: [scriptCat("audit"), scriptCat("labels")]
      },
      {
        kicker: "Step 3 · The patience gate",
        title: "Hold. Make them counter first",
        numbers: [{ label: "Your number stays at", value: fmt(L[0].value), hot: true }],
        note: {
          coach: "This is where negotiations are won: in the silence after the anchor. You do not bid against yourself — not one unit — until they put a number down. If they push, mirror. If they demand, ask how. If they insist, say no without saying no. Late-night FM DJ voice. All the time in the world.",
          plain: "Do not raise your offer until the counterpart makes a counteroffer. Use mirrors, calibrated questions, and indirect refusals to draw out their number. Never negotiate against yourself."
        },
        fmdj: true,
        scripts: [scriptCat("mirrors"), scriptCat("calibrated"), scriptCat("sayno")]
      },
      {
        kicker: "Step 4 · The ladder",
        title: "Concede in shrinking steps",
        numbers: [
          { label: (buyer ? "Raise 1 · " : "Concession 1 · ") + pct(1), value: fmt(L[1].value), hot: true },
          { label: (buyer ? "Raise 2 · " : "Concession 2 · ") + pct(2), value: fmt(L[2].value), hot: true }
        ],
        note: {
          coach: "They countered — good, now they're invested. Give ground the way ice melts: slower every inch. Each move is half the last (" + incrText(L) + "), and each one is paid for — they counter, you ask a calibrated question, and only then do you move. Reciprocity does the rest: you gave, so they feel they owe. The shrinking steps whisper the real message — he's almost dry.",
          plain: "Concede only after each counteroffer, and precede each concession with a calibrated question. Increments halve each time (" + incrText(L) + "), which signals you are being squeezed to your limit, and reciprocity pressure makes the counterpart feel obliged to move toward you."
        },
        scripts: [scriptCat("reciprocity"), scriptCat("thatsright"), scriptCat("calibrated")]
      },
      {
        kicker: "Step 5 · The close",
        title: "Land the weird number",
        numbers: [{ label: "Final · precise, non-round", value: fmt(L[3].value, decimalsFor(state.target)), hot: true }],
        note: {
          coach: "Here's your last number — and notice it isn't round. It sounds calculated, because it is. Deliver it like a fact you're slightly sorry about: this is genuinely everything. A round number says 'guess'; this one says 'floor of the vault.'",
          plain: "Deliver the precise final figure (" + fmt(L[3].value, decimalsFor(state.target)) + "). Non-round numbers read as a calculated bottom line and are harder to challenge than round ones."
        },
        fmdj: true,
        scripts: []
      },
      {
        kicker: "Step 6 · The throw-in",
        title: "Add the non-cash sweetener",
        numbers: state.throwIn ? [{ label: "Your throw-in", value: state.throwIn, hot: false, text: true }] : [],
        note: {
          coach: "One last touch as you give the final number: something small, non-monetary" + (buyer ? " — or a small ask of them" : "") + " — often a thing they don't even want. It says the cash is truly gone, and it hands them a win to carry out of the room. Nobody becomes your enemy today.",
          plain: "Attach a non-monetary item to the final offer. It reinforces that you are at your monetary limit and lets the counterpart close with a perceived gain."
        },
        scripts: []
      }
    ];
  }

  function incrText(L) {
    var d = decimalsFor(state.target);
    var s = function (x) { return fmt(Math.abs(x), d > 0 ? 2 : 0); };
    var sign = state.role === "buyer" ? "+" : "−";
    return sign + s(L[1].incr) + " → " + sign + s(L[2].incr) + " → " + sign + s(L[3].incr);
  }

  function scriptCat(id) {
    for (var i = 0; i < SCRIPTS.length; i++) if (SCRIPTS[i].id === id) return SCRIPTS[i];
    return null;
  }

  /* ---------------- Rendering ---------------- */

  function voicePick(obj) { return obj[state.voice] || obj.coach; }

  function validate() {
    var msg = $("validation-msg");
    var n = parseNumber(rawTargetText);
    var err = null;
    if (rawTargetText.trim() === "") err = voicePick(COPY.validation.empty);
    else if (isNaN(n) || !isFinite(n)) err = voicePick(COPY.validation.nan);
    else if (n <= 0) err = voicePick(COPY.validation.nonpositive);

    if (err) {
      msg.textContent = err;
      msg.classList.remove("hidden");
      $("ladder-card").style.opacity = "0.35";
      return false;
    }
    msg.classList.add("hidden");
    $("ladder-card").style.opacity = "1";
    state.target = n;
    return true;
  }

  var STEP_LABELS = {
    buyer: ["Opening anchor", "Raise 1", "Raise 2", "Final"],
    seller: ["Opening anchor", "Concession 1", "Concession 2", "Final"]
  };

  function renderLadder() {
    var ok = validate();
    var wrap = $("ladder-steps");
    $("ladder-role-tag").textContent = state.role === "buyer" ? "BUYER · ANCHOR LOW" : "SELLER · ANCHOR HIGH";

    if (!ok) { wrap.innerHTML = ""; syncFinalInput(); return; }

    if (state.finalNumber == null) state.finalNumber = makeWeird(state.target, state.role);
    var L = computeLadder();
    var labels = STEP_LABELS[state.role];
    var maxIncr = Math.max.apply(null, L.slice(1).map(function (s) { return Math.abs(s.incr); })) || 1;
    var d = decimalsFor(state.target);
    var html = "";

    L.forEach(function (s, i) {
      var isFinal = i === 3;
      var incrHtml = "";
      if (i > 0) {
        var w = Math.max(6, Math.abs(s.incr) / maxIncr * 100);
        var sign = s.incr >= 0 ? "+" : "−";
        incrHtml =
          '<div class="incr-bar-wrap">' +
            '<div class="incr-bar" style="width:' + w.toFixed(1) + '%"></div>' +
            '<span class="incr-label">' + sign + fmt(Math.abs(s.incr), d) + "</span>" +
          "</div>";
      }
      html +=
        '<div class="ladder-step' + (isFinal ? " final" : "") + '">' +
          '<div class="step-dot">' + (i + 1) + "</div>" +
          '<div class="step-mid">' +
            '<div class="step-label">' + labels[i] + "</div>" + incrHtml +
          "</div>" +
          '<div class="step-right">' +
            '<span class="step-value" data-val="' + s.value + '">' + fmt(s.value, isFinal ? d : undefined) + "</span>" +
            '<span class="step-pct">' + s.pct.toFixed(isFinal ? 1 : 0) + "% of target</span>" +
          "</div>" +
        "</div>";
    });
    wrap.innerHTML = html;
    animateValues(wrap);
    syncFinalInput();
  }

  var lastValues = {};
  function animateValues(wrap) {
    var els = wrap.querySelectorAll(".step-value");
    els.forEach(function (el, i) {
      var to = Number(el.getAttribute("data-val"));
      var from = lastValues[i];
      lastValues[i] = to;
      if (from === undefined || from === to || !isFinite(from)) return;
      var d = i === 3 ? decimalsFor(state.target) : undefined;
      var start = null, dur = 750;
      function frame(ts) {
        if (!start) start = ts;
        var p = Math.min(1, (ts - start) / dur);
        var eased = 1 - Math.pow(1 - p, 3); // decelerating
        el.textContent = fmt(from + (to - from) * eased, d);
        if (p < 1) requestAnimationFrame(frame);
        else el.textContent = fmt(to, d);
      }
      requestAnimationFrame(frame);
    });
  }

  function syncFinalInput() {
    var input = $("final-input");
    if (document.activeElement === input) return;
    var d = decimalsFor(state.target);
    input.value = state.finalNumber != null
      ? Number(state.finalNumber).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })
      : "";
  }

  function renderThrowIns() {
    var preset = PRESETS[state.scenario] || PRESETS.freeform;
    var wrap = $("throwin-chips");
    wrap.innerHTML = "";
    preset.throwIns.forEach(function (t) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chip" + (state.throwIn === t ? " active" : "");
      b.textContent = t;
      b.addEventListener("click", function () {
        state.throwIn = (state.throwIn === t) ? "" : t;
        $("throwin-input").value = "";
        renderThrowIns();
      });
      wrap.appendChild(b);
    });
  }

  function renderPresets() {
    var wrap = $("preset-chips");
    wrap.innerHTML = "";
    Object.keys(PRESETS).forEach(function (key) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chip" + (state.scenario === key ? " active" : "");
      b.textContent = PRESETS[key].label;
      b.addEventListener("click", function () { applyPreset(key); });
      wrap.appendChild(b);
    });
  }

  function applyPreset(key) {
    var p = PRESETS[key];
    state.scenario = key;
    state.role = p.role;
    state.target = p.target;
    state.currency = p.currency;
    state.anchorPct = DEFAULT_ANCHOR[p.role];
    state.finalNumber = null;
    state.finalEdited = false;
    state.throwIn = "";
    state.step = 0;
    rawTargetText = p.target.toLocaleString("en-US");
    $("target-input").value = rawTargetText;
    $("currency-select").value = p.currency;
    $("currency-custom").classList.add("hidden");
    $("throwin-input").value = "";
    renderAll();
  }

  function renderRole() {
    var buyer = state.role === "buyer";
    $("role-buyer").classList.toggle("active", buyer);
    $("role-buyer").setAttribute("aria-pressed", buyer);
    $("role-seller").classList.toggle("active", !buyer);
    $("role-seller").setAttribute("aria-pressed", !buyer);
    $("role-note").textContent = voicePick(COPY.roleNote[state.role]);

    var slider = $("anchor-slider");
    var range = SLIDER_RANGE[state.role];
    slider.min = range[0];
    slider.max = range[1];
    slider.value = state.anchorPct;
    updateSliderFill();
    $("anchor-readout").textContent = state.anchorPct + "%";
    $("anchor-note").textContent = voicePick(COPY.anchorNote[state.role]);
  }

  function updateSliderFill() {
    var s = $("anchor-slider");
    var p = (s.value - s.min) / (s.max - s.min) * 100;
    s.style.setProperty("--fill", p + "%");
  }

  function renderVoiceText() {
    $("tagline").textContent = voicePick(COPY.tagline);
    $("coach-intro").textContent = voicePick(COPY.intro);
    $("weird-explainer").textContent = voicePick(COPY.weirdExplainer);
    $("throwin-blurb").textContent = voicePick(COPY.throwinBlurb);
    $("scripts-intro").textContent = voicePick(COPY.scriptsIntro);
    $("cases-intro").textContent = voicePick(COPY.casesIntro);
    $("voice-coach").classList.toggle("active", state.voice === "coach");
    $("voice-coach").setAttribute("aria-pressed", state.voice === "coach");
    $("voice-plain").classList.toggle("active", state.voice === "plain");
    $("voice-plain").setAttribute("aria-pressed", state.voice === "plain");
  }

  function renderCurrency() {
    $("currency-prefix").textContent = symbol();
    $("final-prefix").textContent = symbol();
  }

  /* ---------------- Walkthrough render ---------------- */

  var TOTAL_STEPS = 7; // 6 steps + summary

  function renderWalkthrough() {
    var body = $("walkthrough-body");
    var prog = $("progress-bar");
    prog.innerHTML = "";
    for (var i = 0; i < TOTAL_STEPS; i++) {
      var seg = document.createElement("div");
      seg.className = "p-seg" + (i < state.step ? " done" : i === state.step ? " now" : "");
      prog.appendChild(seg);
    }

    if (!validate()) {
      body.innerHTML = '<div class="card step-card"><p class="step-note">' +
        voicePick(COPY.validation.empty) + "</p></div>";
      return;
    }

    if (state.step >= 6) { renderSummary(body); }
    else {
      var s = walkthroughSteps()[state.step];
      var html = '<div class="card step-card">';
      html += '<div class="step-kicker">' + s.kicker + "</div>";
      html += '<div class="step-title">' + s.title + "</div>";
      if (s.fmdj) {
        html += '<div class="fmdj"><span class="wave">((( · )))</span><span>Late-night FM DJ voice. Slow. Down-tone. Breathe.</span></div>';
      }
      if (s.numbers.length) {
        html += '<div class="chip-row">';
        s.numbers.forEach(function (n) {
          html += '<div class="number-chip' + (n.hot ? "" : " quiet") + '">' +
            '<span class="nc-label">' + n.label + "</span>" +
            '<span class="nc-value"' + (n.text ? ' style="font-size:16px"' : "") + ">" + escapeHtml(n.value) + "</span></div>";
        });
        html += "</div>";
      }
      html += '<p class="step-note">' + voicePick(s.note) + "</p>";
      s.scripts.forEach(function (cat) {
        if (!cat) return;
        html += '<div class="script-block"><h4>' + cat.title + "</h4>";
        cat.items.forEach(function (item) { html += scriptItemHtml(item); });
        html += "</div>";
      });
      html += "</div>";
      body.innerHTML = html;
      wireCopyButtons(body);
    }

    $("walk-back").disabled = state.step === 0;
    $("walk-back").style.opacity = state.step === 0 ? "0.4" : "1";
    $("walk-next").textContent = state.step >= 6 ? "Copy full plan" : (state.step === 5 ? "See my full plan →" : "Next →");
  }

  function renderSummary(body) {
    var L = computeLadder();
    var labels = STEP_LABELS[state.role];
    var d = decimalsFor(state.target);
    var html = '<div class="card step-card">';
    html += '<div class="step-kicker">Your full plan</div>';
    html += '<div class="step-title">' + (state.voice === "coach" ? "Everything you need. Now breathe, and go get it." : "Plan summary") + "</div>";
    html += '<div class="summary-ladder">';
    html += summaryRow("Side", state.role === "buyer" ? "Buyer / Payer — anchor low" : "Seller / Asker — anchor high", false);
    html += summaryRow("Target", fmt(state.target), false);
    L.forEach(function (s, i) {
      var v = fmt(s.value, i === 3 ? d : undefined) +
        (i > 0 ? "  (" + (s.incr >= 0 ? "+" : "−") + fmt(Math.abs(s.incr), d) + ")" : "");
      html += summaryRow(labels[i], v, i === 3);
    });
    if (state.throwIn) html += summaryRow("Throw-in", escapeHtml(state.throwIn), false);
    html += "</div>";
    html += '<p class="step-note" style="margin-top:14px">' + (state.voice === "coach"
      ? "Remember the order: empathy first, anchor second, silence third. Every concession is paid for. The last number is exact. The throw-in closes the door gently."
      : "Sequence: accusation audit + label → anchor → hold for their counter → halving concessions (each after a counter + calibrated question) → precise final → non-monetary throw-in.") + "</p>";
    html += "</div>";
    body.innerHTML = html;
  }

  function summaryRow(k, v, hot) {
    return '<div class="summary-row' + (hot ? " hot" : "") + '"><span>' + k + '</span><span class="sv">' + v + "</span></div>";
  }

  /* ---------------- Scripts view ---------------- */

  function renderScripts() {
    var body = $("scripts-body");
    var html = "";
    SCRIPTS.forEach(function (cat, idx) {
      html += '<details class="script-cat"' + (idx === 0 ? " open" : "") + ">";
      html += "<summary><span>" + cat.title + '</span><span class="cat-arrow">▶</span></summary>';
      html += '<div class="cat-body"><p class="cat-desc">' + cat.desc + "</p>";
      cat.items.forEach(function (item) { html += scriptItemHtml(item); });
      html += "</div></details>";
    });
    body.innerHTML = html;
    wireCopyButtons(body);
  }

  function scriptItemHtml(item) {
    return '<div class="script-item">' +
      '<div class="script-text">' + escapeHtml(item.t) + (item.note ? "<em>" + escapeHtml(item.note) + "</em>" : "") + "</div>" +
      '<button type="button" class="copy-btn" data-copy="' + escapeAttr(item.t) + '">Copy</button>' +
      "</div>";
  }

  function wireCopyButtons(root) {
    root.querySelectorAll(".copy-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        copyText(btn.getAttribute("data-copy"), btn);
      });
    });
  }

  function copyText(text, btn) {
    function done() {
      if (btn) {
        btn.textContent = "Copied";
        btn.classList.add("copied");
        setTimeout(function () { btn.textContent = "Copy"; btn.classList.remove("copied"); }, 1600);
      }
      toast(state.voice === "coach" ? "In your pocket." : "Copied to clipboard");
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
    } else { fallbackCopy(text); done(); }
  }

  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) { /* best effort */ }
    document.body.removeChild(ta);
  }

  /* ---------------- Cases (localStorage) ---------------- */

  var LS_KEY = "negotiator.cases.v1";

  function loadCases() {
    try { return JSON.parse(localStorage.getItem(LS_KEY)) || []; }
    catch (e) { return []; }
  }
  function storeCases(cases) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(cases)); } catch (e) { /* storage unavailable */ }
  }

  function snapshot() {
    return {
      role: state.role, target: state.target, currency: state.currency,
      customSymbol: state.customSymbol, anchorPct: state.anchorPct,
      finalNumber: state.finalNumber, scenario: state.scenario, throwIn: state.throwIn
    };
  }

  function restore(snap) {
    state.role = snap.role === "seller" ? "seller" : "buyer";
    state.target = Number(snap.target) > 0 ? Number(snap.target) : 10000;
    state.currency = snap.currency || "$";
    state.customSymbol = snap.customSymbol || "";
    var range = SLIDER_RANGE[state.role];
    var a = Number(snap.anchorPct);
    state.anchorPct = (a >= range[0] && a <= range[1]) ? a : DEFAULT_ANCHOR[state.role];
    state.finalNumber = Number(snap.finalNumber) > 0 ? Number(snap.finalNumber) : null;
    state.scenario = PRESETS[snap.scenario] ? snap.scenario : "freeform";
    state.throwIn = typeof snap.throwIn === "string" ? snap.throwIn : "";
    state.step = 0;
    rawTargetText = state.target.toLocaleString("en-US");
    $("target-input").value = rawTargetText;
    $("currency-select").value = state.currency;
    $("currency-custom").classList.toggle("hidden", state.currency !== "custom");
    $("currency-custom").value = state.customSymbol;
    $("throwin-input").value = "";
    renderAll();
  }

  function renderCases() {
    var body = $("cases-body");
    var cases = loadCases();
    if (!cases.length) {
      body.innerHTML = '<p class="empty-note">' + (state.voice === "coach"
        ? "No open cases. Build a plan and hit “Save case” — it stays on this device."
        : "No saved plans yet. Use “Save case” on the Plan tab.") + "</p>";
      return;
    }
    body.innerHTML = "";
    cases.forEach(function (c, idx) {
      var div = document.createElement("div");
      div.className = "case-item";
      var info = document.createElement("div");
      info.className = "case-info";
      var sym = c.snap.currency === "custom" ? (c.snap.customSymbol || "¤") : c.snap.currency;
      info.innerHTML = '<div class="case-name">' + escapeHtml(c.name) + '</div>' +
        '<div class="case-meta">' + (c.snap.role === "buyer" ? "BUYER" : "SELLER") + " · " +
        sym + Number(c.snap.target).toLocaleString("en-US") + " · " + c.savedAt + "</div>";
      var actions = document.createElement("div");
      actions.className = "case-actions";
      var openBtn = document.createElement("button");
      openBtn.type = "button"; openBtn.className = "btn ghost"; openBtn.textContent = "Open";
      openBtn.addEventListener("click", function () {
        restore(c.snap);
        switchView("plan");
        toast(state.voice === "coach" ? "Case reopened." : "Plan loaded");
      });
      var delBtn = document.createElement("button");
      delBtn.type = "button"; delBtn.className = "btn danger-ghost"; delBtn.textContent = "Delete";
      delBtn.addEventListener("click", function () {
        var all = loadCases();
        all.splice(idx, 1);
        storeCases(all);
        renderCases();
      });
      actions.appendChild(openBtn);
      actions.appendChild(delBtn);
      div.appendChild(info);
      div.appendChild(actions);
      body.appendChild(div);
    });
  }

  /* ---------------- Export & share ---------------- */

  function planAsText() {
    var L = computeLadder();
    var labels = STEP_LABELS[state.role];
    var d = decimalsFor(state.target);
    var lines = [];
    lines.push("NEGOTIATION PLAN — Ackerman model (Never Split the Difference, Chris Voss)");
    lines.push("Side: " + (state.role === "buyer" ? "Buyer / Payer (anchor low)" : "Seller / Asker (anchor high — adapted mirror)"));
    lines.push("Target: " + fmt(state.target));
    lines.push("");
    L.forEach(function (s, i) {
      var line = (i + 1) + ". " + labels[i] + ": " + fmt(s.value, i === 3 ? d : undefined) +
        "  (" + s.pct.toFixed(i === 3 ? 1 : 0) + "% of target" +
        (i > 0 ? ", step " + (s.incr >= 0 ? "+" : "−") + fmt(Math.abs(s.incr), d) : "") + ")";
      lines.push(line);
    });
    lines.push("");
    lines.push("Sequence:");
    lines.push("1) Set the table: accusation audit + label, THEN drop the anchor. Go silent.");
    lines.push("2) Hold — no move until they counter. Use mirrors and calibrated questions.");
    lines.push("3) Concede in halving steps, each one only after a counter + a calibrated question.");
    lines.push("4) Close on the precise final number: " + fmt(L[3].value, d) + ".");
    lines.push("5) Throw in the non-monetary item" + (state.throwIn ? ": " + state.throwIn : ".") );
    return lines.join("\n");
  }

  function shareLink() {
    var payload = btoa(encodeURIComponent(JSON.stringify(snapshot())));
    return location.origin === "null" || location.protocol === "file:"
      ? location.href.split("#")[0] + "#p=" + payload
      : location.origin + location.pathname + "#p=" + payload;
  }

  function tryLoadFromHash() {
    if (location.hash.indexOf("#p=") !== 0) return false;
    try {
      var snap = JSON.parse(decodeURIComponent(atob(location.hash.slice(3))));
      restore(snap);
      return true;
    } catch (e) { return false; }
  }

  /* ---------------- Views / tabs ---------------- */

  function switchView(name) {
    document.querySelectorAll(".tab").forEach(function (t) {
      var active = t.getAttribute("data-view") === name;
      t.classList.toggle("active", active);
      t.setAttribute("aria-selected", active);
    });
    document.querySelectorAll(".view").forEach(function (v) {
      v.classList.toggle("active", v.id === "view-" + name);
    });
    if (name === "walkthrough") renderWalkthrough();
    if (name === "scripts") renderScripts();
    if (name === "cases") renderCases();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------------- Utilities ---------------- */

  function escapeHtml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function escapeAttr(s) {
    return escapeHtml(s).replace(/"/g, "&quot;");
  }

  var toastTimer = null;
  function toast(msg) {
    var t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2200);
  }

  /* ---------------- Master render ---------------- */

  function renderAll() {
    renderVoiceText();
    renderRole();
    renderCurrency();
    renderPresets();
    renderThrowIns();
    renderLadder();
    if ($("view-walkthrough").classList.contains("active")) renderWalkthrough();
    if ($("view-cases").classList.contains("active")) renderCases();
  }

  /* ---------------- Event wiring ---------------- */

  function setRole(role) {
    if (state.role === role) return;
    state.role = role;
    state.anchorPct = DEFAULT_ANCHOR[role];
    state.finalNumber = null;
    state.finalEdited = false;
    renderAll();
  }

  $("role-buyer").addEventListener("click", function () { setRole("buyer"); });
  $("role-seller").addEventListener("click", function () { setRole("seller"); });

  $("target-input").addEventListener("input", function (e) {
    rawTargetText = e.target.value;
    if (!state.finalEdited) state.finalNumber = null; // regenerate near new target
    renderLadder();
    $("final-warning").classList.add("hidden");
  });
  $("target-input").addEventListener("blur", function (e) {
    var n = parseNumber(rawTargetText);
    if (!isNaN(n) && n > 0) {
      var d = decimalsFor(n);
      rawTargetText = n.toLocaleString("en-US", { maximumFractionDigits: d });
      e.target.value = rawTargetText;
    }
  });

  $("anchor-slider").addEventListener("input", function (e) {
    state.anchorPct = Number(e.target.value);
    $("anchor-readout").textContent = state.anchorPct + "%";
    updateSliderFill();
    renderLadder();
  });

  $("currency-select").addEventListener("change", function (e) {
    state.currency = e.target.value;
    $("currency-custom").classList.toggle("hidden", state.currency !== "custom");
    renderCurrency();
    renderLadder();
  });
  $("currency-custom").addEventListener("input", function (e) {
    state.customSymbol = e.target.value;
    renderCurrency();
    renderLadder();
  });

  $("weirder-btn").addEventListener("click", function () {
    if (!validate()) return;
    var current = state.finalNumber;
    var next = current;
    for (var i = 0; i < 8 && next === current; i++) next = makeWeird(state.target, state.role);
    state.finalNumber = next;
    state.finalEdited = false;
    renderLadder();
    $("final-warning").classList.add("hidden");
  });

  $("final-input").addEventListener("input", function (e) {
    var n = parseNumber(e.target.value);
    var warning = $("final-warning");
    if (isNaN(n) || n <= 0) return; // wait for a usable number
    state.finalNumber = n;
    state.finalEdited = true;
    if (isRoundish(n)) {
      warning.textContent = state.voice === "coach"
        ? "That's a round number. Rounds sound like guesses — like there's more in the vault."
        : "Warning: round numbers read as estimates, not limits. Consider a non-round figure.";
      warning.classList.remove("hidden");
    } else {
      warning.classList.add("hidden");
    }
    renderLadder();
  });
  $("final-input").addEventListener("blur", function () { syncFinalInput(); });

  $("throwin-input").addEventListener("input", function (e) {
    state.throwIn = e.target.value.trim();
    if (state.throwIn) {
      $("throwin-chips").querySelectorAll(".chip").forEach(function (c) { c.classList.remove("active"); });
    }
  });

  $("voice-coach").addEventListener("click", function () { state.voice = "coach"; renderAll(); });
  $("voice-plain").addEventListener("click", function () { state.voice = "plain"; renderAll(); });

  document.querySelectorAll(".tab").forEach(function (t) {
    t.addEventListener("click", function () { switchView(t.getAttribute("data-view")); });
  });

  $("start-walkthrough").addEventListener("click", function () {
    state.step = 0;
    switchView("walkthrough");
  });

  $("walk-back").addEventListener("click", function () {
    if (state.step > 0) { state.step--; renderWalkthrough(); window.scrollTo({ top: 0, behavior: "smooth" }); }
  });
  $("walk-next").addEventListener("click", function () {
    if (state.step >= 6) { copyText(planAsText(), null); return; }
    state.step++;
    renderWalkthrough();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  $("save-case").addEventListener("click", function () {
    if (!validate()) { toast(state.voice === "coach" ? "Give me a valid number first." : "Enter a valid target first"); return; }
    var preset = PRESETS[state.scenario];
    var defaultName = (preset && state.scenario !== "freeform" ? preset.label : "My negotiation") + " — " + fmt(state.target);
    var name = prompt(state.voice === "coach" ? "Name this case:" : "Plan name:", defaultName);
    if (name === null) return;
    var cases = loadCases();
    cases.unshift({
      name: name.trim() || defaultName,
      snap: snapshot(),
      savedAt: new Date().toISOString().slice(0, 10)
    });
    storeCases(cases);
    toast(state.voice === "coach" ? "Filed. It'll be here when you need it." : "Plan saved");
  });

  $("export-plan").addEventListener("click", function () {
    if (!validate()) { toast(state.voice === "coach" ? "Give me a valid number first." : "Enter a valid target first"); return; }
    copyText(planAsText(), null);
  });

  $("share-link").addEventListener("click", function () {
    if (!validate()) { toast(state.voice === "coach" ? "Give me a valid number first." : "Enter a valid target first"); return; }
    copyText(shareLink(), null);
  });

  /* ---------------- Boot ---------------- */

  if (!tryLoadFromHash()) {
    $("target-input").value = rawTargetText;
    renderAll();
  }
})();
