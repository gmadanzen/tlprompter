(() => {
  "use strict";

  const APP_VERSION = "v1.1.0";
  const versionElement = document.getElementById("appVersion");
  if (versionElement) versionElement.textContent = APP_VERSION;

  const $ = id => document.getElementById(id);
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  const state = {
    language: "fil-PH",
    words: [],
    current: 0,
    recognition: null,
    listening: false,
    paused: false,
    intentionalStop: false,
    restartTimer: null,
    fontSize: 40,
    demo: false,
    speechBuffer: [],
    lastInterimKey: "",
    finalResultCount: 0,
    wakeLock: null,
    sensitivity: "normal",
    searchMatches: [],
    searchIndex: 0,
    mirror: false,
    presentation: false,
    lookahead: 5,
    activeLine: 40,
    smooth: true,
    highlightActive: true
  };

  const translations = {
    "fil-PH": {
      tagline: "Sundan ang iyong script nang madali at kumpiyansa.",
      welcome: "MALIGAYANG PAGDATING SA",
      heroText: "Ang iyong simple at maaasahang voice-follow teleprompter.",
      yourScript: "IYONG SCRIPT",
      pasteScript: "Ilagay ang iyong script",
      saved: "Naka-save sa device",
      save: "I-save",
      restore: "Ibalik",
      clear: "Burahin",
      tryDemo: "Subukan ang Demo",
      demoHint: "Tingnan kung paano ito gumagana",
      start: "Simulan",
      privacy: "Ang iyong script ay naka-save lamang sa browser na ito.",
      restart: "↺ Simula",
      micOff: "Mikropono ay naka-off",
      settings: "Mga Setting",
      themeLabel: "Tema ng app",
      lightTheme: "Light",
      darkTheme: "Dark",
      recognitionLanguage: "Wika ng voice recognition",
      voiceFollow: "Voice Follow",
      tapJump: "Pindutin ang salita para lumipat",
      lineSpacing: "Agwat ng linya",
      speechNote: "Maaaring mag-iba ang suporta sa voice recognition depende sa browser at device.",
      footer: "Gumagana sa phone, tablet, at laptop gamit ang compatible na browser.",
      placeholder: "Ilagay muna ang iyong script.",
      micOn: "Nakikinig…",
      paused: "Naka-pause",
      tapHint: "Pindutin ang kahit anong salita para magpatuloy mula roon.",
      micStart: "Pindutin ang mikropono para simulan ang voice follow.",
      noSpeech: "Hindi suportado ang voice recognition sa browser na ito. Subukan ang Chrome.",
      permission: "Payagan ang paggamit ng mikropono sa browser.",
      demoText: `Maligayang pagdating sa Tagalog Prompter! Isa itong libre at madaling gamiting teleprompter na direktang gumagana sa iyong browser. Habang nagsasalita ka, awtomatikong sinusundan ng teksto ang iyong boses. Pansinin ang salitang naka-highlight. Ipinapakita nito kung nasaan ka na sa iyong script. Kung gusto mong lumipat sa ibang bahagi, pindutin lamang ang anumang salita at agad kang dadalhin doon.

Maaari mo ring gamitin ang mga setting para baguhin ang laki ng letra, agwat ng mga linya, at tema ng app. May light mode at dark mode din para mapili mo ang mas komportableng itsura. Sinusuportahan nito ang Tagalog, English, at Taglish na voice recognition. Maaari mong i-save ang iyong script sa device at balikan ito anumang oras. Salamat sa paggamit ng Tagalog Prompter!`
    },

    "en-US": {
      tagline: "Follow your script with ease and confidence.",
      welcome: "WELCOME TO",
      heroText: "Your simple and reliable voice-follow teleprompter.",
      yourScript: "YOUR SCRIPT",
      pasteScript: "Add your script",
      saved: "Saved on this device",
      save: "Save",
      restore: "Restore",
      clear: "Clear",
      tryDemo: "Try the Demo",
      demoHint: "See how it works",
      start: "Start",
      privacy: "Your script is saved only in this browser.",
      restart: "↺ Restart",
      micOff: "Microphone is off",
      settings: "Settings",
      themeLabel: "App theme",
      lightTheme: "Light",
      darkTheme: "Dark",
      recognitionLanguage: "Voice recognition language",
      voiceFollow: "Voice Follow",
      tapJump: "Tap any word to jump",
      lineSpacing: "Line spacing",
      speechNote: "Voice recognition support may vary by browser and device.",
      footer: "Works on phones, tablets, and laptops with a compatible browser.",
      placeholder: "Add your script first.",
      micOn: "Listening…",
      paused: "Paused",
      tapHint: "Tap any word to continue from that point.",
      micStart: "Tap the microphone to start voice follow.",
      noSpeech: "Voice recognition is not supported in this browser. Try Chrome.",
      permission: "Allow microphone access in your browser.",
      demoText: `Welcome to Tagalog Prompter! This is a free and easy-to-use teleprompter that works directly in your browser. As you speak, the text automatically follows your voice. Notice the highlighted word. It shows exactly where you are in your script. If you want to jump to another part, simply tap any word and the prompter will move there instantly.

You can also adjust the font size, line spacing, and app theme in the settings. Choose between light mode and dark mode to get the reading experience you prefer. The app supports Tagalog, English, and Taglish voice recognition. You can save your script on your device and restore it whenever you need it. Thank you for using Tagalog Prompter!`
    },

    "tl-PH": {
      tagline: "Sundan ang script mo nang madali at confident.",
      welcome: "WELCOME TO",
      heroText: "Your simple and reliable voice-follow teleprompter.",
      yourScript: "IYONG SCRIPT",
      pasteScript: "Ilagay ang script mo",
      saved: "Naka-save sa device",
      save: "Save",
      restore: "Restore",
      clear: "Burahin",
      tryDemo: "Try the Demo",
      demoHint: "Tingnan kung paano ito gumagana",
      start: "Start",
      privacy: "Ang script mo ay naka-save lang sa browser na ito.",
      restart: "↺ Restart",
      micOff: "Microphone ay naka-off",
      settings: "Settings",
      themeLabel: "App theme",
      lightTheme: "Light",
      darkTheme: "Dark",
      recognitionLanguage: "Voice recognition language",
      voiceFollow: "Voice Follow",
      tapJump: "Tap any word to jump",
      lineSpacing: "Line spacing",
      speechNote: "Maaaring mag-iba ang voice recognition depende sa browser at device.",
      footer: "Works sa phone, tablet, at laptop gamit ang compatible browser.",
      placeholder: "Ilagay muna ang script mo.",
      micOn: "Nakikinig…",
      paused: "Naka-pause",
      tapHint: "Tap any word para magpatuloy mula roon.",
      micStart: "Tap ang microphone para simulan ang voice follow.",
      noSpeech: "Hindi supported ang voice recognition sa browser na ito. Try Chrome.",
      permission: "Payagan ang microphone access sa browser.",
      demoText: `Welcome sa Tagalog Prompter! Isa itong free at madaling gamiting teleprompter na direktang gumagana sa browser mo. Habang nagsasalita ka, automatic na sinusundan ng text ang voice mo. Pansinin ang highlighted word. Ipinapakita nito kung nasaan ka na sa script mo. Kung gusto mong lumipat sa ibang part, tap mo lang ang kahit anong word at agad kang dadalhin doon.

Sa settings, puwede mong baguhin ang font size, line spacing, at theme ng app. May light mode at dark mode din para piliin mo kung alin ang mas komportable sa mata mo. Supported nito ang Tagalog, English, at Taglish voice recognition. Puwede mong i-save ang script mo sa device at i-restore ito kapag kailangan mo. Salamat sa paggamit ng Tagalog Prompter!`
    }
  };

  const t = key =>
    (translations[state.language] || translations["fil-PH"])[key] || key;

  function normalize(value) {
    return (value || "")
      .toLocaleLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[’‘']/g, "")
      .replace(/[^a-z0-9ñ\s]/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function parseScript(text) {
    const parts = [];
    const words = [];
    const tagPattern = /<break\b[^>]*\/?>|<\/?mark\s*>/gi;

    let important = false;
    let paragraph = 0;
    let lastPosition = 0;

    function addText(value) {
      if (!value) return;

      (value.match(/\s+|\S+/g) || []).forEach(piece => {
        if (/^\s+$/.test(piece)) {
          parts.push({ type: "space", value: piece });
          if (/\n\s*\n/.test(piece)) paragraph++;
          return;
        }

        const word = {
          raw: piece,
          norm: normalize(piece),
          paragraph,
          important
        };

        parts.push({ type: "word", word });
        words.push(word);
      });
    }

    let match;

    while ((match = tagPattern.exec(text)) !== null) {
      addText(text.slice(lastPosition, match.index));

      const tag = match[0].toLowerCase();

      if (tag.startsWith("<break")) {
        if (parts.length && parts[parts.length - 1].type !== "space") {
          parts.push({ type: "space", value: " " });
        }
        paragraph++;
      } else if (tag === "<mark>") {
        important = true;
      } else {
        important = false;
      }

      lastPosition = tagPattern.lastIndex;
    }

    addText(text.slice(lastPosition));
    return { parts, words };
  }

  function updateWordCount() {
    const count = parseScript($("scriptInput").value).words.length;
    $("wordCount").textContent =
      count + (state.language === "en-US" ? " words" : " salita");
  }

  function updateProgress() {
    const total = state.words.length;
    const done = Math.min(state.current, total);
    const percent = total ? Math.round(done / total * 100) : 0;

    $("readerProgress").textContent = percent + "%";
    $("readerPosition").textContent = done + " / " + total;
  }

  function addHighlightStyles() {
    if ($("prompterHighlightStyles")) return;

    const style = document.createElement("style");
    style.id = "prompterHighlightStyles";
    style.textContent = `
      #scriptDisplay .word.important {
        background: var(--custom-highlight-color, #ffe36e) !important;
        color: #172033 !important;
        border-radius: .22em;
        padding: 0 .08em;
        box-decoration-break: clone;
        -webkit-box-decoration-break: clone;
      }

      #scriptDisplay .word.current:not(.important) {
        background: #b9dcff !important;
        color: #10233d !important;
        border-radius: .22em;
        padding: 0 .08em;
      }

      #scriptDisplay .word.current.important {
        outline: 2px solid #69b7ff;
        outline-offset: 1px;
      }

      #scriptDisplay .word.search-match {
        outline: 2px solid #f0a500;
        outline-offset: 2px;
        border-radius: .18em;
      }

      #readerView.mirror-mode #scriptDisplay {
        transform: scaleX(-1);
      }

      #readerView.presentation-mode {
        position: fixed;
        inset: 0;
        z-index: 9999;
        width: 100%;
        height: 100%;
        background: var(--app-bg, #fffdf5);
      }

      #readerView.presentation-mode .reader-top,
      #readerView.presentation-mode .reader-tools {
        opacity: .18;
        transition: opacity .2s;
      }

      #readerView.presentation-mode .reader-top:focus-within,
      #readerView.presentation-mode .reader-tools:focus-within,
      #readerView.presentation-mode .reader-top:active,
      #readerView.presentation-mode .reader-tools:active {
        opacity: 1;
      }
    `;
    document.head.append(style);
  }

  function highlight(scroll = false) {
    const nodes = $("scriptDisplay").querySelectorAll(".word");

    nodes.forEach((node, index) => {
      node.classList.toggle("spoken", index < state.current);
      node.classList.toggle("current", state.highlightActive && index === state.current);
      node.classList.toggle("future", index > state.current);
    });

    updateProgress();

    if (scroll && nodes.length) {
      const node = nodes[Math.min(state.current, nodes.length - 1)];

      if (node) {
        const reader = $("reader");
        const readerRect = reader.getBoundingClientRect();
        const nodeRect = node.getBoundingClientRect();

        reader.scrollTo({
          top: reader.scrollTop + nodeRect.top -
            readerRect.top - readerRect.height * (state.activeLine / 100),
          behavior: state.smooth ? "smooth" : "auto"
        });
      }
    }
  }

  function render() {
    addHighlightStyles();

    const parsed = parseScript($("scriptInput").value);
    state.words = parsed.words;
    state.current = Math.min(state.current, state.words.length);

    const box = $("scriptDisplay");
    box.replaceChildren();

    if (!state.words.length) {
      const placeholder = document.createElement("p");
      placeholder.className = "placeholder";
      placeholder.textContent = t("placeholder");
      box.append(placeholder);
      updateProgress();
      updateWordCount();
      return;
    }

    let wordIndex = 0;

    parsed.parts.forEach(part => {
      if (part.type === "space") {
        box.append(document.createTextNode(part.value));
        return;
      }

      const span = document.createElement("span");
      span.className = "word future";

      if (part.word.important) span.classList.add("important");

      span.dataset.index = wordIndex;
      span.textContent = part.word.raw;

      span.addEventListener("click", () => {
        if ($("tapToggle").checked) {
          state.current = Number(span.dataset.index);
          state.speechBuffer = [];
          highlight(true);
          $("readerMessage").textContent = t("tapHint");
        }
      });

      box.append(span);
      wordIndex++;
    });

    highlight(false);
    updateWordCount();
    updateSearchMatches();
  }

  function setLanguage(lang) {
    if (!translations[lang]) return;
    if (state.listening) stopListening();

    state.language = lang;
    document.documentElement.lang = lang === "en-US" ? "en" : "fil";

    document.querySelectorAll("[data-lang]").forEach(button => {
      button.classList.toggle("active", button.dataset.lang === lang);
    });

    document.querySelectorAll("[data-i18n]").forEach(element => {
      const key = element.dataset.i18n;
      if (translations[lang][key]) {
        const version = element.querySelector("#appVersion");
        if (version) {
          const textNode = Array.from(element.childNodes)
            .find(node => node.nodeType === Node.TEXT_NODE);
          if (textNode) textNode.textContent = translations[lang][key];
        } else {
          element.textContent = translations[lang][key];
        }
      }
    });

    $("scriptInput").placeholder =
      lang === "en-US"
        ? "Type or paste your speech here…"
        : "Ilagay o i-paste dito ang iyong speech…";

    try {
      localStorage.setItem("tagalog-prompter-language", lang);
    } catch (_) {}

    updateWordCount();
  }

  function setTheme(theme) {
    const chosen = theme === "light" ? "light" : "dark";

    document.documentElement.dataset.theme = chosen;
    document.body.dataset.theme = chosen;

    $("lightThemeBtn").classList.toggle("active", chosen === "light");
    $("darkThemeBtn").classList.toggle("active", chosen === "dark");

    $("lightThemeBtn").setAttribute("aria-pressed", String(chosen === "light"));
    $("darkThemeBtn").setAttribute("aria-pressed", String(chosen === "dark"));

    try {
      localStorage.setItem("tagalog-prompter-theme", chosen);
    } catch (_) {}

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = chosen === "dark" ? "#17264b" : "#fffdf5";
  }

  function applyDisplaySettings() {
    const display = $("scriptDisplay");
    if (!display) return;
    display.style.fontSize = state.fontSize + "px";
    display.style.lineHeight = $("spacingInput").value;
    display.style.fontFamily = $("fontStyleInput").value;
    display.style.color = $("textColorInput").value;
    display.style.textAlign = $("alignmentInput").value;
    display.style.paddingLeft = $("sideMarginsInput").value + "%";
    display.style.paddingRight = $("sideMarginsInput").value + "%";
    document.documentElement.style.setProperty("--reader-background", $("backgroundColorInput").value);
    $("readerView").style.background = $("backgroundColorInput").value;
    $("reader").style.background = $("backgroundColorInput").value;
    $("lookaheadValue").textContent = state.lookahead;
    $("activeLineValue").textContent = state.activeLine + "%";
    $("fontSizeValue").textContent = state.fontSize + "px";
    $("sideMarginsValue").textContent = $("sideMarginsInput").value + "%";
  }

  function bindRange(id, outputId, callback, suffix = "") {
    const input = $(id);
    const output = $(outputId);
    if (!input) return;
    input.addEventListener("input", () => {
      if (output) output.textContent = input.value + suffix;
      callback(Number(input.value));
      applyDisplaySettings();
    });
  }

  function openReader(demo = false) {
    state.demo = demo;

    if (demo) $("scriptInput").value = t("demoText");

    state.current = 0;
    state.speechBuffer = [];
    render();

    $("homeView").hidden = true;
    document.querySelector(".topbar").hidden = true;
    document.querySelector("footer").hidden = true;
    $("readerView").hidden = false;
    $("reader").scrollTop = 0;
    $("readerMessage").textContent = t("micStart");
  }

  function closeReader() {
    stopListening();
    exitPresentation();

    $("readerView").hidden = true;
    $("homeView").hidden = false;
    document.querySelector(".topbar").hidden = false;
    document.querySelector("footer").hidden = false;

    if (state.demo) {
      $("scriptInput").value = "";
      state.demo = false;
      render();
    }
  }

  function setMic(active) {
    $("micBtn").classList.toggle("active", active);
    $("micStatusDot").classList.toggle("active", active);
    $("micStatus").textContent = active ? t("micOn") : t("micOff");

    $("micBtn").setAttribute(
      "aria-label",
      active ? "Stop voice follow" : "Start voice follow"
    );
  }

  // Mas mahigpit na voice matching para maiwasan ang maling pagtalon.
  function getSensitivitySettings() {
    const settings = {
      low: { minWords: 3, maxAhead: 3, maxPhrase: 5 },
      normal: { minWords: 2, maxAhead: 4, maxPhrase: 5 },
      high: { minWords: 2, maxAhead: 6, maxPhrase: 5 }
    };

    const selected = settings[state.sensitivity] || settings.normal;
    return { ...selected, maxAhead: Math.max(selected.maxAhead, state.lookahead) };
  }

  function similarity(a, b) {
    if (a === b) return 1;
    if (!a || !b || a.length > 24 || b.length > 24) return 0;

    let previous = Array.from(
      { length: b.length + 1 },
      (_, i) => i
    );

    for (let i = 1; i <= a.length; i++) {
      const current = [i];

      for (let j = 1; j <= b.length; j++) {
        current[j] = Math.min(
          current[j - 1] + 1,
          previous[j] + 1,
          previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
        );
      }

      previous = current;
    }

    return 1 - previous[b.length] / Math.max(a.length, b.length);
  }

  function matchSpeech(spokenWords, isInterim = false) {
    const spoken = spokenWords.slice(-8);
    const config = getSensitivitySettings();
    const minimumWords = isInterim ? Math.max(3, config.minWords) : config.minWords;

    if (spoken.length < minimumWords || !state.words.length) return false;
    const currentWord = state.words[state.current];
    if (!currentWord) return false;

    const paragraph = currentWord.paragraph;
    let best = null;
    const from = Math.max(0, state.current - 1);
    const to = Math.min(state.words.length - minimumWords, state.current + config.maxAhead);

    for (let n = Math.min(config.maxPhrase, spoken.length); n >= minimumWords; n--) {
      const phrase = spoken.slice(-n);
      for (let i = from; i <= to; i++) {
        if (state.words[i].paragraph !== paragraph || i > state.current + config.maxAhead || i + n > state.words.length) continue;
        let totalScore = 0;
        let exactMatches = 0;
        let valid = true;
        for (let j = 0; j < n; j++) {
          const target = state.words[i + j];
          if (!target || target.paragraph !== paragraph) { valid = false; break; }
          const score = similarity(phrase[j], target.norm);
          if (score < (isInterim ? 0.90 : 0.65)) { valid = false; break; }
          if (phrase[j] === target.norm) exactMatches++;
          totalScore += score;
        }
        if (!valid) continue;
        const averageScore = totalScore / n;
        if (n === 2 && exactMatches < 2) continue;
        if (isInterim && exactMatches < n - 1) continue;
        const advance = i + n - state.current;
        if (advance <= 0 || advance > config.maxAhead + 2) continue;
        if (averageScore < (isInterim ? 0.94 : n === 2 ? 0.98 : 0.84)) continue;
        const distance = Math.abs(i - state.current);
        if (!best || averageScore > best.score || (averageScore === best.score && distance < best.distance)) {
          best = { index: i, count: n, score: averageScore, distance };
        }
      }
      if (best) break;
    }
    if (!best) return false;
    state.current = best.index + best.count;
    if (!isInterim) { state.speechBuffer = []; state.lastInterimKey = ""; }
    highlight(true);
    return true;
  }

  function createRecognition() {
    state.finalResultCount = 0;
    const recognition = new SpeechRecognition();

    // Gamitin ang mismong language na pinili ng user.
    recognition.lang = state.language === "tl-PH" ? "fil-PH" : state.language;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 3;

    recognition.onstart = () => {
      setMic(true);
      $("readerMessage").textContent = t("micOn");
    };

    recognition.onresult = event => {
      const interimWords = [];
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0]?.transcript || "";
        if (!transcript.trim()) continue;
        const words = normalize(transcript).split(" ").filter(word => word.length > 1);
        if (result.isFinal) {
          if (i >= state.finalResultCount) {
            state.speechBuffer.push(...words);
            state.speechBuffer = state.speechBuffer.slice(-8);
          }
        } else {
          interimWords.push(...words);
        }
      }
      let finalCount = 0;
      while (finalCount < event.results.length && event.results[finalCount].isFinal) finalCount++;
      state.finalResultCount = Math.max(state.finalResultCount, finalCount);

      const interimKey = interimWords.join(" ");
      const combinedWords = [...state.speechBuffer, ...interimWords].slice(-8);
      if (interimWords.length) {
        if (interimKey !== state.lastInterimKey) {
          state.lastInterimKey = interimKey;
          matchSpeech(combinedWords, true);
        }
      } else {
        state.lastInterimKey = "";
        if (state.speechBuffer.length) matchSpeech(state.speechBuffer, false);
      }
    };

    recognition.onerror = event => {
      const messages = {
        "not-allowed": t("permission"),
        "service-not-allowed":
          "Hindi pinapayagan ng browser ang speech recognition service.",
        "audio-capture":
          "Hindi makita ang microphone. Suriin ang device permission.",
        "network":
          "May problema sa network. Suriin ang internet connection.",
        "no-speech":
          "Walang narinig na pananalita. Maaari kang magsalita ulit.",
        "language-not-supported":
          "Hindi suportado ang napiling wika."
      };

      $("readerMessage").textContent =
        messages[event.error] ||
        "Voice recognition error: " + event.error;

      if ([
        "not-allowed",
        "service-not-allowed",
        "audio-capture",
        "language-not-supported"
      ].includes(event.error)) {
        stopListening();
      }
    };

    recognition.onend = () => {
      if (state.listening && !state.paused && !state.intentionalStop) {
        clearTimeout(state.restartTimer);

        state.restartTimer = setTimeout(() => {
          if (
            !state.listening ||
            state.paused ||
            state.intentionalStop
          ) return;

          try {
            state.recognition = createRecognition();
            state.recognition.start();
          } catch (error) {
            stopListening();

            $("readerMessage").textContent =
              "Hindi maipagpatuloy ang voice recognition. Subukang simulan muli.";
          }
        }, 500);
      } else if (!state.listening) {
        setMic(false);
      }
    };

    return recognition;
  }

  async function startListening() {
    if (!SpeechRecognition) {
      $("readerMessage").textContent = t("noSpeech");
      return;
    }

    if (!$("voiceToggle").checked) {
      $("readerMessage").textContent =
        "Voice Follow is turned off in settings.";
      return;
    }

    if (state.listening) return;

    try {
      state.intentionalStop = false;
      state.paused = false;
      state.speechBuffer = [];
      state.listening = true;

      $("readerMessage").textContent =
        "Sinisimulan ang voice recognition...";

      setMic(true);

      state.recognition = createRecognition();
      state.recognition.start();

      try {
        if ("wakeLock" in navigator) {
          state.wakeLock = await navigator.wakeLock.request("screen");
        }
      } catch (_) {}

    } catch (error) {
      state.listening = false;
      state.intentionalStop = true;
      setMic(false);

      $("readerMessage").textContent =
        error.name === "NotAllowedError"
          ? t("permission")
          : "Hindi masimulan ang voice recognition: " + error.message;
    }
  }

  function stopListening() {
    state.intentionalStop = true;
    state.listening = false;
    state.paused = false;
    state.speechBuffer = [];

    clearTimeout(state.restartTimer);

    try {
      state.recognition?.stop();
    } catch (_) {}

    try {
      state.wakeLock?.release();
    } catch (_) {}

    state.wakeLock = null;
    setMic(false);
    $("pauseBtn").textContent = "Ⅱ";
  }

  function togglePause() {
    if (!state.listening) return;

    if (!state.paused) {
      state.paused = true;
      state.speechBuffer = [];

      try {
        state.recognition?.stop();
      } catch (_) {}

      $("pauseBtn").textContent = "▶";
      $("readerMessage").textContent = t("paused");
    } else {
      state.paused = false;

      try {
        state.recognition = createRecognition();
        state.recognition.start();
      } catch (_) {
        stopListening();
      }

      $("pauseBtn").textContent = "Ⅱ";
    }
  }

  function save() {
    try {
      localStorage.setItem("tagalog-prompter-script", $("scriptInput").value);
      $("savedStatus").textContent =
        state.language === "en-US" ? "Saved" : "Naka-save";
    } catch (_) {}
  }

  function importScript(file) {
    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
      $("scriptInput").value = String(reader.result || "");
      state.current = 0;
      render();
      save();
    };

    reader.onerror = () => {
      alert("Hindi mabasa ang file. Subukan ulit.");
    };

    reader.readAsText(file);
  }

  function exportScript() {
    const content = $("scriptInput").value;

    if (!content.trim()) {
      alert("Walang script na ie-export.");
      return;
    }

    const blob = new Blob([content], {
      type: "text/plain;charset=utf-8"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "tagalog-prompter-script.txt";
    document.body.append(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function updateSearchMatches() {
    const input = $("scriptSearchInput");
    if (!input) return;

    const query = normalize(input.value);
    state.searchMatches = [];
    state.searchIndex = 0;

    if (query) {
      state.words.forEach((word, index) => {
        if (word.norm.includes(query)) {
          state.searchMatches.push(index);
        }
      });
    }

    updateSearchDisplay();
  }

  function updateSearchDisplay() {
    const count = $("scriptSearchCount");
    if (!count) return;

    count.textContent = state.searchMatches.length
      ? `${state.searchIndex + 1} / ${state.searchMatches.length}`
      : "0 / 0";

    $("scriptDisplay").querySelectorAll(".word").forEach(node => {
      node.classList.remove("search-match");
    });

    state.searchMatches.forEach(index => {
      const node = $("scriptDisplay").querySelector(
        `.word[data-index="${index}"]`
      );
      if (node) node.classList.add("search-match");
    });
  }

  function moveSearch(direction) {
    if (!state.searchMatches.length) return;

    state.searchIndex =
      (state.searchIndex + direction + state.searchMatches.length) %
      state.searchMatches.length;

    state.current = state.searchMatches[state.searchIndex];
    state.speechBuffer = [];
    highlight(true);
    updateSearchDisplay();
  }

  function applyHighlight() {
    const input = $("scriptInput");
    const start = input.selectionStart;
    const end = input.selectionEnd;

    if (start === end) {
      alert("Piliin muna ang mga salitang gusto mong i-highlight.");
      return;
    }

    const selected = input.value.slice(start, end);
    const before = input.value.slice(0, start);
    const after = input.value.slice(end);

    input.value = before + "<mark>" + selected + "</mark>" + after;
    input.focus();
    input.setSelectionRange(start + 6, start + 6 + selected.length);

    render();
    save();
  }

  function removeHighlight() {
    const input = $("scriptInput");
    const start = input.selectionStart;
    const end = input.selectionEnd;

    if (start === end) {
      alert("Piliin muna ang bahaging aalisan ng highlight.");
      return;
    }

    const selected = input.value.slice(start, end)
      .replace(/<\/?mark\s*>/gi, "");

    input.setRangeText(selected, start, end, "select");
    render();
    save();
  }

  function toggleMirror() {
    state.mirror = !state.mirror;
    $("readerView").classList.toggle("mirror-mode", state.mirror);

    try {
      localStorage.setItem("tagalog-prompter-mirror", String(state.mirror));
    } catch (_) {}

    $("mirrorModeBtn").setAttribute("aria-pressed", String(state.mirror));
    if ($("mirrorToggle")) $("mirrorToggle").checked = state.mirror;
  }

  async function togglePresentation() {
    if (state.presentation) {
      exitPresentation();
      return;
    }

    state.presentation = true;
    $("readerView").classList.add("presentation-mode");
    $("presentationModeBtn").setAttribute("aria-pressed", "true");

    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch (_) {}
  }

  function exitPresentation() {
    state.presentation = false;
    $("readerView").classList.remove("presentation-mode");
    $("presentationModeBtn").setAttribute("aria-pressed", "false");

    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  }

  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement && state.presentation) {
      state.presentation = false;
      $("readerView").classList.remove("presentation-mode");
      $("presentationModeBtn").setAttribute("aria-pressed", "false");
    }
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && state.presentation) {
      exitPresentation();
    }
  });

  // Language controls.
  document.querySelectorAll("[data-lang]").forEach(button => {
    button.addEventListener("click", () => setLanguage(button.dataset.lang));
  });

  $("scriptInput").addEventListener("input", () => {
    render();
    save();
  });

  $("saveScriptBtn").addEventListener("click", save);

  $("loadScriptBtn").addEventListener("click", () => {
    const value = localStorage.getItem("tagalog-prompter-script");

    if (value !== null) {
      $("scriptInput").value = value;
      state.current = 0;
      state.speechBuffer = [];
      render();
    }
  });

  $("clearScriptBtn").addEventListener("click", () => {
    $("scriptInput").value = "";
    state.current = 0;
    state.speechBuffer = [];
    render();
    save();
  });

  $("demoBtn").addEventListener("click", () => openReader(true));

  $("startReaderBtn").addEventListener("click", () => {
    if (!$("scriptInput").value.trim()) {
      $("scriptInput").focus();
      return;
    }

    openReader(false);
  });

  $("closeReaderBtn").addEventListener("click", closeReader);

  $("micBtn").addEventListener("click", () => {
    if (state.listening) {
      stopListening();
    } else {
      startListening();
    }
  });

  $("stopBtn").addEventListener("click", stopListening);
  $("pauseBtn").addEventListener("click", togglePause);

  $("restartBtn").addEventListener("click", () => {
    state.current = 0;
    state.speechBuffer = [];
    highlight(true);
  });

  $("fontUpBtn").addEventListener("click", () => {
    state.fontSize = Math.min(64, state.fontSize + 3);
    $("scriptDisplay").style.fontSize = state.fontSize + "px";
  });

  $("fontDownBtn").addEventListener("click", () => {
    state.fontSize = Math.max(22, state.fontSize - 3);
    $("scriptDisplay").style.fontSize = state.fontSize + "px";
  });

  $("spacingInput").addEventListener("input", event => {
    $("scriptDisplay").style.lineHeight = event.target.value;
  });

  $("lightThemeBtn").addEventListener("click", () => setTheme("light"));
  $("darkThemeBtn").addEventListener("click", () => setTheme("dark"));

  function openSettings() {
    $("settingsPanel").hidden = false;
  }

  function closeSettings() {
    $("settingsPanel").hidden = true;
  }

  $("settingsBtn").addEventListener("click", openSettings);
  $("readerSettingsBtn").addEventListener("click", openSettings);
  $("closeSettingsBtn").addEventListener("click", closeSettings);

  $("settingsPanel").addEventListener("click", event => {
    if (event.target === $("settingsPanel")) closeSettings();
  });

  // Import and export.
  $("importScriptBtn").addEventListener("click", () => {
    $("importScriptInput").click();
  });

  $("importScriptInput").addEventListener("change", event => {
    importScript(event.target.files[0]);
    event.target.value = "";
  });

  $("exportScriptBtn").addEventListener("click", exportScript);

  // Script search.
  $("scriptSearchInput").addEventListener("input", updateSearchMatches);
  $("scriptSearchPrevBtn").addEventListener("click", () => moveSearch(-1));
  $("scriptSearchNextBtn").addEventListener("click", () => moveSearch(1));

  // Custom highlight.
  $("highlightSelectionBtn").addEventListener("click", applyHighlight);
  $("removeHighlightBtn").addEventListener("click", removeHighlight);

  $("highlightColorInput").addEventListener("input", event => {
    document.documentElement.style.setProperty(
      "--custom-highlight-color",
      event.target.value
    );

    try {
      localStorage.setItem(
        "tagalog-prompter-highlight-color",
        event.target.value
      );
    } catch (_) {}
  });

  // Voice matching sensitivity.
  $("voiceSensitivity").addEventListener("change", event => {
    state.sensitivity = event.target.value;

    try {
      localStorage.setItem(
        "tagalog-prompter-sensitivity",
        state.sensitivity
      );
    } catch (_) {}
  });

  // Extended reading and tracking controls.
  bindRange("lookaheadInput", "lookaheadValue", value => { state.lookahead = value; try { localStorage.setItem("tlprompter-lookahead", value); } catch (_) {} });
  bindRange("activeLineInput", "activeLineValue", value => { state.activeLine = value; try { localStorage.setItem("tlprompter-active-line", value); } catch (_) {} });
  bindRange("fontSizeInput", "fontSizeValue", value => { state.fontSize = value; }, "px");
  bindRange("sideMarginsInput", "sideMarginsValue", () => {} , "%");

  ["fontStyleInput", "textColorInput", "backgroundColorInput", "alignmentInput"].forEach(id => {
    $(id).addEventListener("input", applyDisplaySettings);
    $(id).addEventListener("change", applyDisplaySettings);
  });

  $("smoothToggle").addEventListener("change", event => {
    state.smooth = event.target.checked;
  });
  $("highlightToggle").addEventListener("change", event => {
    state.highlightActive = event.target.checked;
    highlight(false);
  });
  $("mirrorToggle").addEventListener("change", event => {
    state.mirror = event.target.checked;
    $("readerView").classList.toggle("mirror-mode", state.mirror);
    $("mirrorModeBtn").setAttribute("aria-pressed", String(state.mirror));
  });

  // Mirror and presentation.
  $("mirrorModeBtn").addEventListener("click", toggleMirror);
  $("presentationModeBtn").addEventListener("click", togglePresentation);

  // Restore settings.
  let savedLanguage = "fil-PH";
  let savedTheme = "dark";

  try {
    savedLanguage =
      localStorage.getItem("tagalog-prompter-language") || "fil-PH";

    savedTheme =
      localStorage.getItem("tagalog-prompter-theme") || "dark";

    state.mirror =
      localStorage.getItem("tagalog-prompter-mirror") === "true";

    state.sensitivity =
      localStorage.getItem("tagalog-prompter-sensitivity") || "normal";
    state.lookahead = Number(localStorage.getItem("tlprompter-lookahead") || 5);
    state.activeLine = Number(localStorage.getItem("tlprompter-active-line") || 40);

    const savedColor =
      localStorage.getItem("tagalog-prompter-highlight-color");

    if (savedColor) {
      $("highlightColorInput").value = savedColor;
      document.documentElement.style.setProperty(
        "--custom-highlight-color",
        savedColor
      );
    }

    const savedScript = localStorage.getItem("tagalog-prompter-script");
    if (savedScript !== null) {
      $("scriptInput").value = savedScript;
    }
  } catch (_) {}

  setLanguage(
    translations[savedLanguage] ? savedLanguage : "fil-PH"
  );

  setTheme(savedTheme);

  $("voiceSensitivity").value = state.sensitivity;
  $("lookaheadInput").value = state.lookahead;
  $("activeLineInput").value = state.activeLine;
  $("fontSizeInput").value = state.fontSize;
  $("mirrorToggle").checked = state.mirror;
  $("readerView").classList.toggle("mirror-mode", state.mirror);
  $("mirrorModeBtn").setAttribute("aria-pressed", String(state.mirror));

  render();
  applyDisplaySettings();

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./service-worker.js").catch(() => {});
    });
  }
})();
