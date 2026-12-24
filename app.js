(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const state = {
    recognition:null, running:false, paused:false, intentionalStop:false,
    restarting:false, wakeLock:null, words:[], currentIndex:0, lastMatchAt:0,
    lastTranscript:"", finalTranscript:"", interimTranscript:"", restartTimer:null,
    fontSize:29, mirrored:false, manualOverrideUntil:0, lastAcceptedAt:0
  };
  const els = {
    input:$("scriptInput"), display:$("scriptDisplay"), reader:$("reader"),
    micDot:$("micDot"), micStatus:$("micStatus"), support:$("supportStatus"),
    message:$("recognitionMessage"), transcript:$("transcript"),
    position:$("positionText"), progress:$("progressText"), bar:$("progressBar"),
    error:$("errorMessage"), start:$("startBtn"), pause:$("pauseBtn"), stop:$("stopBtn")
  };

  const normalize = value => (value || "").toLocaleLowerCase("fil-PH")
    .normalize("NFD").replace(/[\u0300-\u036f]/g,"")
    .replace(/[’‘']/g,"").replace(/[^a-z0-9ñ\s]/gi," ")
    .replace(/\s+/g," ").trim();

  function tokenizeScript(text) {
    const tokens=[];
    const regex=/\S+/g;
    let match;
    while((match=regex.exec(text))!==null) {
      const clean=normalize(match[0]);
      if(clean) tokens.push({raw:match[0], norm:clean, start:match.index, end:match.index+match[0].length});
    }
    return tokens;
  }

  function renderScript() {
    const text=els.input.value;
    state.words=tokenizeScript(text);
    els.display.innerHTML="";
    if(!state.words.length) {
      els.display.innerHTML='<p class="placeholder">Ilagay muna ang iyong iskrip sa itaas.</p>';
      updateProgress(); return;
    }
    // Preserve paragraph breaks while mapping each word to a stable span.
    const frag=document.createDocumentFragment();
    let cursor=0;
    state.words.forEach((w,i)=>{
      if(w.start>cursor) {
        const gap=text.slice(cursor,w.start);
        gap.split(/(\n{2,})/).forEach(part=>{
          if(/^\n{2,}$/.test(part)) frag.appendChild(document.createElement("br"));
          else if(part) frag.appendChild(document.createTextNode(part.replace(/\n/g," ")));
        });
      }
      const span=document.createElement("span");
      span.className="word future"; span.dataset.index=String(i);
      span.textContent=w.raw;
      frag.appendChild(span);
      if(i<state.words.length-1) frag.appendChild(document.createTextNode(" "));
      cursor=w.end;
    });
    els.display.appendChild(frag);
    applyHighlight();
  }

  function applyHighlight() {
    const nodes=els.display.querySelectorAll(".word");
    nodes.forEach((node,i)=>{
      node.classList.toggle("spoken",i<state.currentIndex);
      node.classList.toggle("current",i===state.currentIndex);
      node.classList.toggle("future",i>state.currentIndex);
    });
    updateProgress();
    const current=els.display.querySelector(`[data-index="${Math.min(state.currentIndex,Math.max(0,state.words.length-1))}"]`);
    if(current && state.running && !state.paused && Date.now()>state.manualOverrideUntil) {
      const readerRect=els.reader.getBoundingClientRect();
      const rect=current.getBoundingClientRect();
      const target=els.reader.scrollTop + rect.top-readerRect.top - readerRect.height*0.43;
      els.reader.scrollTo({top:Math.max(0,target),behavior:"smooth"});
    }
  }

  function updateProgress() {
    const total=state.words.length;
    const done=Math.min(state.currentIndex,total);
    const pct=total?Math.round(done/total*100):0;
    els.position.textContent=`Posisyon: ${done} / ${total} salita`;
    els.progress.textContent=`${pct}%`;
    els.bar.style.width=pct+"%";
  }

  function setStatus(kind,title,message) {
    els.micDot.className="dot"+(kind==="active"?" active":kind==="error"?" error":"");
    els.micStatus.textContent=title;
    if(message) els.message.textContent=message;
  }

  function saveScript() {
    try {
      localStorage.setItem("salitasabay-script",els.input.value);
      $("savedStatus").textContent="Na-save";
      setTimeout(()=>$("savedStatus").textContent="Naka-save sa device",1600);
    } catch(e) { els.error.textContent="Hindi ma-save sa storage ng browser."; }
  }
  function loadScript() {
    const value=localStorage.getItem("salitasabay-script");
    if(value!==null) { els.input.value=value; renderScript(); $("savedStatus").textContent="Naibalik"; }
  }

  function similarity(a,b) {
    if(a===b) return 1;
    if(!a||!b) return 0;
    if(a.length>30||b.length>30) return 0;
    let prev=Array.from({length:b.length+1},(_,i)=>i);
    for(let i=1;i<=a.length;i++) {
      const cur=[i];
      for(let j=1;j<=b.length;j++) cur[j]=Math.min(cur[j-1]+1,prev[j]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
      prev=cur;
    }
    return 1-prev[b.length]/Math.max(a.length,b.length);
  }

  function matchTranscript(transcript) {
    const spoken=tokenizeScript(transcript).map(t=>t.norm).filter(Boolean);
    if(spoken.length<2 || !state.words.length) return;
    const modes={strict:{threshold:.76,window:90},balanced:{threshold:.62,window:150},flexible:{threshold:.52,window:220}};
    const cfg=modes[$("sensitivitySelect").value]||modes.balanced;
    const current=state.currentIndex;
    const start=Math.max(0,current-4);
    const end=Math.min(state.words.length-1,current+cfg.window);
    const minN=Math.max(2,Math.min(4,spoken.length));
    let best={score:0,index:-1,matched:0};
    // Try overlapping speech windows; score contiguous script windows and reward forward progress modestly.
    for(let n=minN;n<=Math.min(7,spoken.length);n++) {
      const speech=spoken.slice(-n);
      for(let i=start;i<=end-n+1;i++) {
        let score=0;
        for(let j=0;j<n;j++) score+=similarity(speech[j],state.words[i+j].norm);
        score/=n;
        const progress=i-current;
        const adjusted=score + (progress>=0?Math.min(progress/1000,.035):Math.max(progress/1200,-.02));
        if(adjusted>best.score) best={score:adjusted,index:i,matched:n};
      }
    }
    const required=cfg.threshold;
    if(best.index<0 || best.score<required) return;
    // Require at least two meaningful matching tokens; don't jump on one common word.
    if(best.matched<2) return;
    const next=Math.min(state.words.length,best.index+best.matched);
    if(next<current-2) return;
    if(next>current) {
      state.currentIndex=Math.max(current-1,next);
      state.lastMatchAt=Date.now();
      applyHighlight();
    }
  }

  function updateTranscript() {
    const combined=(state.finalTranscript+" "+state.interimTranscript).trim();
    if(combined) {
      els.transcript.textContent=combined;
      const tail=combined.split(/\s+/).slice(-16).join(" ");
      matchTranscript(tail);
    }
  }

  async function acquireWakeLock() {
    if(!$("wakeLockToggle").checked || !("wakeLock" in navigator)) return;
    try { state.wakeLock=await navigator.wakeLock.request("screen"); }
    catch(e) { /* Optional capability; do not block teleprompter. */ }
  }
  async function releaseWakeLock() {
    try { if(state.wakeLock) await state.wakeLock.release(); } catch(e) {}
    state.wakeLock=null;
  }

  function createRecognition() {
    const recognition=new SpeechRecognition();
    recognition.lang=$("languageSelect").value;
    recognition.continuous=true;
    recognition.interimResults=true;
    recognition.maxAlternatives=3;
    recognition.onstart=()=>{
      state.restarting=false;
      setStatus("active","Nakikinig ang mikropono","Aktibo ang pagkilala ng pananalita. Magsalita nang natural; susundan ng teksto ang pinakamalapit na tugma.");
    };
    recognition.onresult=event=>{
      let interim="";
      for(let i=event.resultIndex;i<event.results.length;i++) {
        const result=event.results[i];
        const transcript=result[0] && result[0].transcript ? result[0].transcript : "";
        if(result.isFinal) state.finalTranscript=(state.finalTranscript+" "+transcript).trim().split(/\s+/).slice(-45).join(" ");
        else interim+=transcript+" ";
      }
      state.interimTranscript=interim.trim();
      updateTranscript();
    };
    recognition.onerror=event=>{
      const messages={
        "not-allowed":"Tinanggihan ang pahintulot sa mikropono. Payagan ang mikropono sa mga setting ng site ng Chrome.",
        "service-not-allowed":"Hindi pinapayagan ng browser o device ang serbisyo ng pagkilala ng boses.",
        "audio-capture":"Walang magamit na mikropono. Suriin ang mikropono at pahintulot nito.",
        "network":"Nagkaroon ng problema sa network. Maaaring kailangan ng internet ang pagkilala ng boses.",
        "no-speech":"Walang narinig na pananalita. Maaari kang magsalita kapag handa na.",
        "language-not-supported":"Hindi suportado ng speech service ang napiling wika."
      };
      els.error.textContent=messages[event.error]||`Problema sa pagkilala: ${event.error}.`;
      if(["not-allowed","service-not-allowed","audio-capture","language-not-supported"].includes(event.error)) {
        state.intentionalStop=true; state.running=false; updateControls();
        setStatus("error","Hindi gumagana ang mikropono",messages[event.error]||"Suriin ang browser.");
        releaseWakeLock();
      }
    };
    recognition.onend=()=>{
      if(state.running && !state.paused && !state.intentionalStop) {
        state.restarting=true;
        clearTimeout(state.restartTimer);
        state.restartTimer=setTimeout(()=>{
          if(!state.running || state.paused || state.intentionalStop) return;
          try { recognition.start(); }
          catch(e) { restartWithNewInstance(); }
        },450);
      } else if(!state.running) {
        setStatus("idle","Hindi aktibo ang mikropono","Huminto ang voice follow.");
      }
    };
    return recognition;
  }

  function restartWithNewInstance() {
    if(!state.running || state.paused || state.intentionalStop) return;
    try {
      if(state.recognition) { state.recognition.onend=null; state.recognition.stop(); }
    } catch(e) {}
    try { state.recognition=createRecognition(); state.recognition.start(); }
    catch(e) {
      state.running=false; updateControls();
      setStatus("error","Hindi maipagpatuloy ang pagkilala","Hindi makapag-restart ang speech service. Subukang simulan muli.");
      els.error.textContent="Hindi makapag-restart ang speech recognition: "+e.message;
    }
  }

  function updateControls() {
    els.start.disabled=state.running;
    els.stop.disabled=!state.running;
    els.pause.disabled=!state.running;
    els.pause.textContent=state.paused?"Ipagpatuloy":"Pahinga";
  }

  async function startVoiceFollow() {
    els.error.textContent="";
    if(!els.input.value.trim()) { els.error.textContent="Maglagay muna ng iskrip bago simulan."; return; }
    if(!SpeechRecognition) {
      setStatus("error","Hindi suportado ang pagkilala ng boses","Hindi available ang Web Speech API sa browser na ito. Subukan ang pinakabagong Chrome sa Android; kung wala pa rin, gumamit ng speech-to-text service sa server.");
      els.error.textContent="Walang SpeechRecognition o webkitSpeechRecognition sa browser na ito.";
      return;
    }
    renderScript();
    if($("countdownToggle").checked) {
      els.start.disabled=true;
      for(let n=3;n>0;n--) { els.start.textContent=`Magsisimula sa ${n}…`; await new Promise(r=>setTimeout(r,700)); }
      els.start.textContent="● Simulan ang Voice Follow";
    }
    state.intentionalStop=false; state.running=true; state.paused=false;
    state.finalTranscript=""; state.interimTranscript="";
    els.transcript.textContent="Naghihintay ng pananalita…";
    try {
      // getUserMedia triggers a real permission request; Web Speech then owns recognition capture.
      if(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream=await navigator.mediaDevices.getUserMedia({audio:true});
        stream.getTracks().forEach(track=>track.stop());
      } else {
        throw new Error("Hindi available ang microphone permission API. Gumamit ng HTTPS at Chrome.");
      }
      await acquireWakeLock();
      state.recognition=createRecognition();
      state.recognition.start();
      updateControls();
      document.body.classList.add("recording-mode");
    } catch(e) {
      state.running=false; state.intentionalStop=true; updateControls(); releaseWakeLock();
      setStatus("error","Hindi ma-access ang mikropono","Payagan ang mikropono at tiyaking HTTPS ang website.");
      els.error.textContent=e.name==="NotAllowedError"?"Hindi pinayagan ang mikropono.":e.message;
    }
  }

  function stopVoiceFollow() {
    state.intentionalStop=true; state.running=false; state.paused=false;
    clearTimeout(state.restartTimer);
    try { if(state.recognition) state.recognition.stop(); } catch(e) {}
    releaseWakeLock(); updateControls();
    document.body.classList.remove("recording-mode");
    setStatus("idle","Hindi aktibo ang mikropono","Huminto ang voice follow.");
  }

  function pauseVoiceFollow() {
    if(!state.running) return;
    if(!state.paused) {
      state.paused=true;
      try { state.recognition.stop(); } catch(e) {}
      setStatus("idle","Naka-pause","Naka-pause ang pagkilala. Pindutin ang “Ipagpatuloy” para magpatuloy.");
    } else {
      state.paused=false;
      try { state.recognition.start(); }
      catch(e) { restartWithNewInstance(); }
    }
    updateControls();
  }

  $("saveScriptBtn").addEventListener("click",saveScript);
  $("loadScriptBtn").addEventListener("click",loadScript);
  $("clearScriptBtn").addEventListener("click",()=>{els.input.value="";state.currentIndex=0;renderScript();saveScript();});
  els.input.addEventListener("input",()=>{renderScript();saveScript();});
  els.start.addEventListener("click",startVoiceFollow);
  els.stop.addEventListener("click",stopVoiceFollow);
  els.pause.addEventListener("click",pauseVoiceFollow);
  $("restartBtn").addEventListener("click",()=>{state.currentIndex=0;state.finalTranscript="";state.interimTranscript="";applyHighlight();els.reader.scrollTo({top:0,behavior:"smooth"});});
  $("scrollUpBtn").addEventListener("click",()=>{state.manualOverrideUntil=Date.now()+2500;els.reader.scrollBy({top:-Number($("scrollStep").value),behavior:"smooth"});});
  $("scrollDownBtn").addEventListener("click",()=>{state.manualOverrideUntil=Date.now()+2500;els.reader.scrollBy({top:Number($("scrollStep").value),behavior:"smooth"});});
  $("largerBtn").addEventListener("click",()=>{state.fontSize=Math.min(54,state.fontSize+2);els.display.style.fontSize=state.fontSize+"px";});
  $("smallerBtn").addEventListener("click",()=>{state.fontSize=Math.max(18,state.fontSize-2);els.display.style.fontSize=state.fontSize+"px";});
  $("lineSpacing").addEventListener("input",e=>els.display.style.lineHeight=e.target.value);
  $("mirrorBtn").addEventListener("click",()=>{state.mirrored=!state.mirrored;els.display.classList.toggle("mirrored",state.mirrored);$("mirrorBtn").textContent="Salamin: "+(state.mirrored?"Oo":"Hindi");$("mirrorBtn").setAttribute("aria-pressed",String(state.mirrored));});
  $("fullscreenBtn").addEventListener("click",async()=>{
    try { if(!document.fullscreenElement) await document.documentElement.requestFullscreen(); else await document.exitFullscreen(); }
    catch(e) { els.error.textContent="Hindi available ang full-screen sa browser na ito."; }
  });
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&state.running&&!state.paused) acquireWakeLock();});
  window.addEventListener("beforeunload",()=>{try{if(state.recognition)state.recognition.stop();}catch(e){}});
  if(SpeechRecognition) {
    els.support.textContent="May Web Speech API";
    els.message.textContent="May speech recognition API ang browser. Hindi nito ginagarantiya na suportado ang fil-PH; susubukan ito kapag nagsimula ka.";
  } else {
    els.support.textContent="Walang Web Speech API";
    els.support.style.color="#ff858b";
    els.message.textContent="Hindi nakita ang speech recognition sa browser na ito. Kailangan ng compatible na browser o panlabas na speech-to-text backend.";
  }
  loadScript();
  if(!els.input.value) renderScript();
  updateControls();
  // Register the offline app shell only on a secure origin (HTTPS or localhost).
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./service-worker.js").catch(err => {
        console.warn("Hindi mairehistro ang offline app shell:", err);
      });
    });
  }
})();