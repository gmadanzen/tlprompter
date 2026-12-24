(() => {
  "use strict";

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
    fontSize: 36,
    demo: false,
    finalText: "",
    interimText: "",
    speechBuffer: [],
    wakeLock: null
  };

  const translations = {
    "fil-PH": {
      tagline:"Sundan ang iyong script nang madali at kumpiyansa.",
      welcome:"MALIGAYANG PAGDATING SA",
      heroText:"Ang iyong simple at maaasahang voice-follow teleprompter.",
      yourScript:"IYONG SCRIPT",
      pasteScript:"Ilagay ang iyong script",
      saved:"Naka-save sa device",
      save:"I-save",restore:"Ibalik",clear:"Burahin",
      tryDemo:"Subukan ang Demo",
      demoHint:"Tingnan kung paano ito gumagana",
      start:"Simulan",
      privacy:"Ang iyong script ay naka-save lamang sa browser na ito.",
      restart:"↺ Simula",
      micOff:"Mikropono ay naka-off",
      settings:"Mga Setting",
      themeLabel:"Tema ng app",
      lightTheme:"Light",darkTheme:"Dark",
      recognitionLanguage:"Wika ng voice recognition",
      voiceFollow:"Voice Follow",
      tapJump:"Pindutin ang salita para lumipat",
      lineSpacing:"Agwat ng linya",
      speechNote:"Maaaring mag-iba ang suporta sa voice recognition depende sa browser at device.",
      footer:"Gumagana sa phone, tablet, at laptop gamit ang compatible na browser.",
      placeholder:"Ilagay muna ang iyong script.",
      micOn:"Nakikinig…",paused:"Naka-pause",
      tapHint:"Pindutin ang kahit anong salita para magpatuloy mula roon.",
      micStart:"Pindutin ang mikropono para simulan ang voice follow.",
      noSpeech:"Hindi suportado ang voice recognition sa browser na ito. Subukan ang Chrome.",
      permission:"Payagan ang paggamit ng mikropono sa browser.",
      demoText:"Magandang araw sa lahat! Ito ang demo ng Tagalog Prompter. Sundan lamang ang binibigkas mo at awtomatikong susundan ng teksto ang iyong pagsasalita. Pindutin ang kahit anong salita para lumipat agad sa bahaging iyon."
    },

    "en-US": {
      tagline:"Follow your script with ease and confidence.",
      welcome:"WELCOME TO",
      heroText:"Your simple and reliable voice-follow teleprompter.",
      yourScript:"YOUR SCRIPT",
      pasteScript:"Add your script",
      saved:"Saved on this device",
      save:"Save",restore:"Restore",clear:"Clear",
      tryDemo:"Try the Demo",
      demoHint:"See how it works",
      start:"Start",
      privacy:"Your script is saved only in this browser.",
      restart:"↺ Restart",
      micOff:"Microphone is off",
      settings:"Settings",
      themeLabel:"App theme",
      lightTheme:"Light",darkTheme:"Dark",
      recognitionLanguage:"Voice recognition language",
      voiceFollow:"Voice Follow",
      tapJump:"Tap any word to jump",
      lineSpacing:"Line spacing",
      speechNote:"Voice recognition support may vary by browser and device.",
      footer:"Works on phones, tablets, and laptops with a compatible browser.",
      placeholder:"Add your script first.",
      micOn:"Listening…",paused:"Paused",
      tapHint:"Tap any word to continue from that point.",
      micStart:"Tap the microphone to start voice follow.",
      noSpeech:"Voice recognition is not supported in this browser. Try Chrome.",
      permission:"Allow microphone access in your browser.",
      demoText:"Good morning, everyone! This is the Tagalog Prompter demo. Simply follow the words you speak and the text will automatically follow your speech. Tap any word to jump straight to that part."
    },

    "tl-PH": {
      tagline:"Sundan ang script mo nang madali at confident.",
      welcome:"WELCOME TO",
      heroText:"Your simple and reliable voice-follow teleprompter.",
      yourScript:"IYONG SCRIPT",
      pasteScript:"Ilagay ang iyong script",
      saved:"Naka-save sa device",
      save:"Save",restore:"Restore",clear:"Clear",
      tryDemo:"Try the Demo",
      demoHint:"Tingnan kung paano ito gumagana",
      start:"Start",
      privacy:"Ang script mo ay naka-save lang sa browser na ito.",
      restart:"↺ Restart",
      micOff:"Microphone ay naka-off",
      settings:"Settings",
      themeLabel:"App theme",
      lightTheme:"Light",darkTheme:"Dark",
      recognitionLanguage:"Voice recognition language",
      voiceFollow:"Voice Follow",
      tapJump:"Tap any word to jump",
      lineSpacing:"Line spacing",
      speechNote:"Maaaring mag-iba ang voice recognition depende sa browser at device.",
      footer:"Works sa phone, tablet, at laptop gamit ang compatible browser.",
      placeholder:"Ilagay muna ang iyong script.",
      micOn:"Nakikinig…",paused:"Naka-pause",
      tapHint:"Tap any word para magpatuloy mula roon.",
      micStart:"Tap ang microphone para simulan ang voice follow.",
      noSpeech:"Hindi supported ang voice recognition sa browser na ito. Try Chrome.",
      permission:"Payagan ang microphone access sa browser.",
      demoText:"Magandang araw sa lahat! Welcome sa Tagalog Prompter demo. Simply follow the words na sinasabi mo at automatic na susundan ng text ang speech mo. Tap any word para lumipat agad sa part na iyon."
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

  // Ibinibilang ang bawat paragraph para hindi basta lumipat sa iba.
  function tokenize(text) {
    const result = [];
    const regex = /\S+/g;
    let match;
    let paragraph = 0;
    let lastEnd = 0;

    while ((match = regex.exec(text)) !== null) {
      const gap = text.slice(lastEnd, match.index);

      if (/\n\s*\n/.test(gap)) {
        paragraph++;
      }

      result.push({
        raw: match[0],
        norm: normalize(match[0]),
        paragraph
      });

      lastEnd = regex.lastIndex;
    }

    return result;
  }

  function setLanguage(lang) {
    if (!translations[lang]) return;

    if (state.listening) stopListening();

    state.language = lang;
    document.documentElement.lang =
      lang === "en-US" ? "en" : "fil";

    document.querySelectorAll("[data-lang]").forEach(button => {
      button.classList.toggle("active", button.dataset.lang === lang);
    });

    document.querySelectorAll("[data-i18n]").forEach(element => {
      const key = element.dataset.i18n;
      if (translations[lang][key]) {
        element.textContent = translations[lang][key];
      }
    });

    $("scriptInput").placeholder =
      lang === "en-US"
        ? "Type or paste your speech here…"
        : lang === "tl-PH"
          ? "Ilagay o i-paste dito ang script mo…"
          : "Ilagay o i-paste dito ang iyong speech…";

    try {
      localStorage.setItem("tagalog-prompter-language", lang);
    } catch (_) {}

    updateWordCount();
  }

  function updateWordCount() {
    const count = tokenize($("scriptInput").value).length;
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

  function highlight(scroll = false) {
    const nodes = $("scriptDisplay").querySelectorAll(".word");

    nodes.forEach((node, index) => {
      node.classList.toggle("spoken", index < state.current);
      node.classList.toggle("current", index === state.current);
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
            readerRect.top - readerRect.height * 0.4,
          behavior: "smooth"
        });
      }
    }
  }

  function render() {
    const text = $("scriptInput").value;
    state.words = tokenize(text);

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

    const parts = text.match(/\S+|\s+/g) || [];
    let index = 0;

    parts.forEach(part => {
      if (/^\s+$/.test(part)) {
        box.append(document.createTextNode(part));
        return;
      }

      const span = document.createElement("span");
      span.className = "word future";
      span.dataset.index = index;
      span.textContent = part;

      span.addEventListener("click", () => {
        if ($("tapToggle").checked) {
          state.current = Number(span.dataset.index);
          state.speechBuffer = [];
          highlight(true);
          $("readerMessage").textContent = t("tapHint");
        }
      });

      box.append(span);
      index++;
    });

    highlight(false);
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

  // Mahigpit na matching: eksaktong magkakasunod na salita.
  function matchSpeech() {
    const spoken = state.speechBuffer.slice();

    if (spoken.length < 3 || !state.words.length) return;

    const currentWord = state.words[state.current];
    if (!currentWord) return;

    const currentParagraph = currentWord.paragraph;

    let paragraphEnd = state.current;

    while (
      paragraphEnd + 1 < state.words.length &&
      state.words[paragraphEnd + 1].paragraph === currentParagraph
    ) {
      paragraphEnd++;
    }

    const remaining = paragraphEnd - state.current;

    // Sa kasalukuyang paragraph lang muna maghahanap.
    let allowedParagraphs = [currentParagraph];

    // Papayagan lang ang kasunod na paragraph kapag malapit na sa dulo.
    if (remaining <= 6 && paragraphEnd + 1 < state.words.length) {
      allowedParagraphs.push(currentParagraph + 1);
    }

    let best = null;

    // Unahin ang pinakamahabang eksaktong phrase.
    for (let n = Math.min(7, spoken.length); n >= 3; n--) {
      const phrase = spoken.slice(-n);

      const minIndex = Math.max(0, state.current - 2);
      const maxIndex = Math.min(
        state.words.length - n,
        state.current + 35
      );

      for (let i = minIndex; i <= maxIndex; i++) {
        if (!allowedParagraphs.includes(state.words[i].paragraph)) {
          continue;
        }

        let matched = true;

        for (let j = 0; j < n; j++) {
          if (phrase[j] !== state.words[i + j].norm) {
            matched = false;
            break;
          }
        }

        if (!matched) continue;

        const next = i + n;

        if (next <= state.current) continue;

        const distance = Math.abs(i - state.current);

        if (
          !best ||
          n > best.count ||
          (n === best.count && distance < best.distance)
        ) {
          best = {
            index: i,
            count: n,
            distance
          };
        }
      }

      if (best) break;
    }

    if (!best) return;

    state.current = best.index + best.count;
    state.speechBuffer = [];
    highlight(true);
  }

  function createRecognition() {
    const recognition = new SpeechRecognition();

    recognition.lang =
      state.language === "en-US" ? "en-US" : "fil-PH";

    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 3;

    recognition.onstart = () => {
      setMic(true);
      $("readerMessage").textContent = t("micOn");
    };

    recognition.onresult = event => {
      let interim = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0]?.transcript || "";

        // Final results lang ang ginagamit sa paglipat ng text.
        if (result.isFinal) {
          const newWords = normalize(transcript)
            .split(" ")
            .filter(word => word.length > 0);

          state.speechBuffer.push(...newWords);
          state.speechBuffer = state.speechBuffer.slice(-8);

          state.finalText = transcript;
          matchSpeech();
        } else {
          interim += transcript + " ";
        }
      }

      state.interimText = interim.trim();
    };

    recognition.onerror = event => {
      const messages = {
        "not-allowed": t("permission"),
        "service-not-allowed": "Hindi pinapayagan ng browser ang speech recognition service.",
        "audio-capture": "Hindi makita ang microphone. Suriin ang device permission.",
        "network": "May problema sa network. Suriin ang internet connection.",
        "no-speech": "Walang narinig na pananalita. Maaari kang magsalita ulit.",
        "language-not-supported": "Hindi suportado ang napiling wika ng speech service."
      };

      $("readerMessage").textContent =
        messages[event.error] || "Voice recognition error: " + event.error;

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
          if (!state.listening || state.paused || state.intentionalStop) return;

          try {
            state.recognition = createRecognition();
            state.recognition.start();
          } catch (_) {
            stopListening();
            $("readerMessage").textContent =
              "Hindi maipagpatuloy ang voice recognition. Subukang simulan muli.";
          }
        }, 500);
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
      $("readerMessage").textContent = "Voice Follow is turned off in settings.";
      return;
    }

    try {
      $("readerMessage").textContent = "Inihahanda ang microphone…";

      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Microphone permission API is unavailable.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop());

      state.intentionalStop = false;
      state.paused = false;
      state.finalText = "";
      state.interimText = "";
      state.speechBuffer = [];
      state.listening = true;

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
          : "Hindi ma-access ang microphone. Suriin ang browser permission at internet connection.";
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
    state.listening ? stopListening() : startListening();
  });

  $("stopBtn").addEventListener("click", stopListening);
  $("pauseBtn").addEventListener("click", togglePause);

  $("restartBtn").addEventListener("click", () => {
    state.current = 0;
    state.finalText = "";
    state.interimText = "";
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

  let savedLanguage = "fil-PH";
  let savedTheme = "dark";

  try {
    savedLanguage =
      localStorage.getItem("tagalog-prompter-language") || "fil-PH";
    savedTheme =
      localStorage.getItem("tagalog-prompter-theme") || "dark";
  } catch (_) {}

  setLanguage(
    translations[savedLanguage] ? savedLanguage : "fil-PH"
  );

  setTheme(savedTheme);

  try {
    const savedScript = localStorage.getItem("tagalog-prompter-script");
    if (savedScript !== null) $("scriptInput").value = savedScript;
  } catch (_) {}

  render();

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./service-worker.js").catch(() => {});
    });
  }
})();
