/* smart-assist-extras.js — MavunoBridge Smart Assist chat upgrades
   1) Enter = Ask, Shift+Enter = new line
   2) Chat feel: "typing…" bubble + smooth auto-scroll to the newest message
   3) 🔊 Read Answer with Pause / Resume / Stop (browser voice, no extra Gemini call)
   Load AFTER smart-assist.js in smart-assist.html */
(function () {
  'use strict';

  const FORM_ID = 'saQuestionForm';
  const INPUT_ID = 'saQuestionInput';
  const BOX_ID = 'saChatMessages';
  const BUTTON_ID = 'askQuestionButton';

  const $id = id => document.getElementById(id);

  /* ======================================================
     1. ENTER = ASK, SHIFT+ENTER = NEW LINE
  ====================================================== */
  let waiting = false;      // true while Smart Assist is answering
  let waitTimer = null;

  document.addEventListener('keydown', function (e) {
    if (e.target.id !== INPUT_ID || e.key !== 'Enter') return;
    if (e.shiftKey || e.isComposing || e.keyCode === 229) return; // Shift+Enter = new line

    e.preventDefault();
    const input = e.target;
    if (!input.value.trim() || waiting) return;

    const form = $id(FORM_ID);
    if (form && form.requestSubmit) form.requestSubmit();
    else if ($id(BUTTON_ID)) $id(BUTTON_ID).click();
  });

  // Question box grows as you type more lines (max ~6 lines)
  function resizeInput() {
    const input = $id(INPUT_ID);
    if (!input) return;
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 150) + 'px';
  }
  document.addEventListener('input', e => { if (e.target.id === INPUT_ID) resizeInput(); });

  /* ======================================================
     2. CHAT FEEL: TYPING BUBBLE + AUTO-SCROLL
  ====================================================== */
  function scrollChatToBottom(smooth) {
    const box = $id(BOX_ID);
    if (!box) return;
    box.scrollTo({ top: box.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
  }

  // On phones, make sure the chat box itself is on screen after sending
  function bringChatIntoView() {
    const box = $id(BOX_ID);
    if (!box) return;
    const r = box.getBoundingClientRect();
    if (r.bottom > window.innerHeight || r.top < 0) {
      box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function showTyping() {
    const box = $id(BOX_ID);
    if (!box || box.querySelector('.mb-typing')) return;
    const t = document.createElement('div');
    t.className = 'sa-chat-message sa-chat-bot mb-typing';
    t.setAttribute('aria-label', 'Smart Assist is typing');
    t.innerHTML = '<span></span><span></span><span></span>';
    box.appendChild(t);
    setWaiting(true);
  }

  function hideTyping() {
    const box = $id(BOX_ID);
    if (box) box.querySelectorAll('.mb-typing').forEach(n => n.remove());
    setWaiting(false);
  }

  function setWaiting(on) {
    waiting = on;
    const btn = $id(BUTTON_ID);
    if (btn) btn.disabled = on;
    clearTimeout(waitTimer);
    if (on) waitTimer = setTimeout(hideTyping, 45000); // safety: never stuck forever
  }

  function watchChat() {
    const box = $id(BOX_ID);
    if (!box) return;

    // Add read-aloud to answers already on the page
    box.querySelectorAll('.sa-chat-bot').forEach(addReadButton);

    new MutationObserver(mutations => {
      let changed = false;

      mutations.forEach(m => m.addedNodes.forEach(node => {
        if (node.nodeType !== 1 || !node.classList.contains('sa-chat-message')) return;
        if (node.classList.contains('mb-typing')) return;

        if (node.classList.contains('sa-chat-user')) {
          // Farmer asked something → show "typing…" and reset the box size
          showTyping();
          setTimeout(resizeInput, 0);
          bringChatIntoView();
          changed = true;
        } else if (node.classList.contains('sa-chat-bot')) {
          // Answer arrived → remove "typing…", add 🔊 button
          hideTyping();
          addReadButton(node);
          changed = true;
        }
      }));

      if (changed) requestAnimationFrame(() => scrollChatToBottom(true));
    }).observe(box, { childList: true });
  }

  /* ======================================================
     3. READ ANSWER ALOUD (browser text-to-speech)
  ====================================================== */
  const synth = window.speechSynthesis;
  const canSpeak = !!synth && typeof SpeechSynthesisUtterance !== 'undefined';
  let voices = [];
  let active = null; // the answer currently being read

  if (canSpeak) {
    synth.cancel();
    const loadVoices = () => { voices = synth.getVoices(); };
    loadVoices();
    if (synth.addEventListener) synth.addEventListener('voiceschanged', loadVoices);
    else synth.onvoiceschanged = loadVoices;
    window.addEventListener('pagehide', () => synth.cancel());
  }

  const SW_WORDS = /\b(na|ya|wa|kwa|ni|za|katika|hii|hiyo|kama|lakini|sana|mimea|mbolea|shamba|mahindi|kuku|maji|mvua|kupanda|bei|mifugo|wako|yako|kwamba)\b/gi;
  function looksSwahili(text) {
    const words = text.split(/\s+/).length || 1;
    return (text.match(SW_WORDS) || []).length / words > 0.12;
  }

  function pickVoice(text) {
    if (!voices.length) voices = synth.getVoices();
    const wanted = looksSwahili(text) ? ['sw-ke', 'sw-tz', 'sw'] : ['en-ke', 'en-gb', 'en-us', 'en'];
    for (const tag of wanted) {
      const v = voices.find(v => (v.lang || '').toLowerCase().replace('_', '-').startsWith(tag));
      if (v) return v;
    }
    return null;
  }

  // Text of the answer only (not the button labels), cleaned for speaking
  function answerText(bubble) {
    let t = '';
    bubble.childNodes.forEach(n => {
      if (!(n.nodeType === 1 && n.classList.contains('mb-tts'))) t += n.textContent;
    });
    t = t.replace(/https?:\/\/\S+/g, 'link')
         .replace(/[*_#`>~|]+/g, ' ')
         .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}️]/gu, '')
         .replace(/\bKSh\.?\s?/gi, 'Kenya shillings ');
    return t.split(/\n+/)
            .map(s => s.replace(/\s{2,}/g, ' ').trim())
            .filter(Boolean)
            .map(s => /[.!?:;]$/.test(s) ? s : s + '.')
            .join(' ');
  }

  // Short pieces: Chrome stops long speech after ~15 seconds otherwise
  function chunk(text, max = 180) {
    const out = [];
    let cur = '';
    for (let s of text.split(/(?<=[.!?])\s+/)) {
      if (cur && (cur + ' ' + s).length > max) { out.push(cur); cur = ''; }
      while (s.length > max) {
        let cut = s.lastIndexOf(',', max);
        if (cut < 60) cut = s.lastIndexOf(' ', max);
        if (cut < 1) cut = max;
        out.push(s.slice(0, cut + 1).trim());
        s = s.slice(cut + 1).trim();
      }
      cur = cur ? cur + ' ' + s : s;
    }
    if (cur) out.push(cur);
    return out;
  }

  const setState = (bar, s) => { bar.dataset.state = s; };

  function stopAll() {
    if (active) { setState(active.bar, 'idle'); active = null; }
    if (canSpeak) synth.cancel();
  }

  function speak(bubble, bar) {
    stopAll();
    synth.resume();
    const text = answerText(bubble);
    if (!text) return;

    const voice = pickVoice(text);
    const lang = voice ? voice.lang : (looksSwahili(text) ? 'sw-KE' : 'en-GB');
    const parts = chunk(text);
    const job = { bar };
    active = job;
    setState(bar, 'speaking');

    setTimeout(() => {
      if (active !== job) return;
      parts.forEach((p, i) => {
        const u = new SpeechSynthesisUtterance(p);
        if (voice) u.voice = voice;
        u.lang = lang;
        u.rate = 0.95;
        if (i === parts.length - 1) {
          u.onend = () => { if (active === job) { active = null; setState(bar, 'idle'); } };
        }
        u.onerror = ev => {
          if (ev.error !== 'interrupted' && ev.error !== 'canceled' && active === job) {
            active = null; setState(bar, 'idle');
          }
        };
        synth.speak(u);
      });
    }, 60);
  }

  function addReadButton(bubble) {
    if (!canSpeak || !bubble || bubble.id === 'saChatWelcome') return;
    if (bubble.classList.contains('mb-typing') || bubble.querySelector('.mb-tts')) return;
    if (bubble.textContent.trim().length < 15) return;

    const bar = document.createElement('div');
    bar.className = 'mb-tts';
    bar.dataset.state = 'idle';
    bar.innerHTML =
      '<button type="button" class="mb-tts-read"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px"><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg> Read Answer</button>' +
      '<button type="button" class="mb-tts-pause">⏸ Pause</button>' +
      '<button type="button" class="mb-tts-resume">▶ Resume</button>' +
      '<button type="button" class="mb-tts-stop">⏹ Stop</button>';

    bar.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      const mine = active && active.bar === bar;
      if (b.classList.contains('mb-tts-read')) speak(bubble, bar);
      else if (b.classList.contains('mb-tts-pause') && mine) { synth.pause(); setState(bar, 'paused'); }
      else if (b.classList.contains('mb-tts-resume') && mine) { synth.resume(); setState(bar, 'speaking'); }
      else if (b.classList.contains('mb-tts-stop')) stopAll();
    });

    bubble.appendChild(bar);
  }

  /* ======================================================
     STYLES
  ====================================================== */
  const css = document.createElement('style');
  css.textContent = `
    #${INPUT_ID}{resize:none;overflow-y:auto;min-height:44px}
    #${BOX_ID}{scroll-behavior:smooth}
    #${BOX_ID} .sa-chat-message{animation:mbPop .22s ease-out}
    @keyframes mbPop{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}

    .mb-typing{display:inline-flex;gap:5px;align-items:center;padding:12px 14px!important}
    .mb-typing span{width:7px;height:7px;border-radius:50%;background:var(--sa-700,#187654);
      opacity:.35;animation:mbDot 1.1s infinite ease-in-out}
    .mb-typing span:nth-child(2){animation-delay:.18s}
    .mb-typing span:nth-child(3){animation-delay:.36s}
    @keyframes mbDot{0%,80%,100%{opacity:.35;transform:translateY(0)}40%{opacity:1;transform:translateY(-4px)}}

    .mb-tts{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
    .mb-tts button{font:inherit;font-size:11px;line-height:1.2;padding:5px 11px;border-radius:999px;
      border:1px solid var(--sa-700,#187654);background:transparent;color:var(--sa-700,#187654);cursor:pointer}
    .mb-tts button:hover,.mb-tts button:focus-visible{background:var(--sa-700,#187654);color:#fff;outline:none}
    .mb-tts .mb-tts-pause,.mb-tts .mb-tts-resume,.mb-tts .mb-tts-stop{display:none}
    .mb-tts[data-state=speaking] .mb-tts-read,.mb-tts[data-state=paused] .mb-tts-read{display:none}
    .mb-tts[data-state=speaking] .mb-tts-pause,.mb-tts[data-state=speaking] .mb-tts-stop,
    .mb-tts[data-state=paused] .mb-tts-resume,.mb-tts[data-state=paused] .mb-tts-stop{display:inline-block}
    #${BUTTON_ID}:disabled{opacity:.6;cursor:wait}
    @media (prefers-reduced-motion: reduce){
      #${BOX_ID}{scroll-behavior:auto}
      #${BOX_ID} .sa-chat-message,.mb-typing span{animation:none}
    }`;
  document.head.appendChild(css);

  /* ======================================================
     START
  ====================================================== */
  function init() {
    watchChat();
    resizeInput();
    scrollChatToBottom(false);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
