/* smart-assist-extras.js — MavunoBridge Smart Assist
   1) Enter = Ask, Shift+Enter = new line
   2) 🔊 Read Answer with Pause / Resume / Stop (browser text-to-speech, no API call) */
(function () {
  'use strict';

  /* ⚙️ Match these to your Smart Assist IDs/classes (comma = "any of these") */
  const SEL = {
    input:  '#assistInput, #smartAssistInput, #smart-assist-input, #aiQuestion, .assist-input',
    send:   '#assistSend, #smartAssistSend, #smart-assist-send, #askBtn, #aiAskBtn, .assist-send',
    answer: '.ai-message, .assist-answer, .assist-msg.ai, .msg.ai, .message.bot, .bot-message'
  };

  /* ================= 1. ENTER = ASK ================= */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing || e.keyCode === 229) return;
    const t = e.target;
    if (!(t.tagName === 'TEXTAREA' || t.tagName === 'INPUT') || !t.closest(SEL.input)) return;

    e.preventDefault();
    e.stopPropagation();               // stops any older Enter handler → no double send
    if (!t.value.trim()) return;

    const scope = t.closest('form, .smart-assist, #smartAssist, .assist-panel') || document;
    const btn = scope.querySelector(SEL.send) || document.querySelector(SEL.send);
    if (btn) { if (!btn.disabled) btn.click(); }
    else if (t.form) t.form.requestSubmit();

    setTimeout(() => { if (t.tagName === 'TEXTAREA') t.style.height = 'auto'; }, 0);
  }, true);

  // Textarea grows as you type (Shift+Enter lines), up to 160px
  document.addEventListener('input', function (e) {
    const t = e.target;
    if (t.tagName === 'TEXTAREA' && t.closest(SEL.input)) {
      t.style.height = 'auto';
      t.style.height = Math.min(t.scrollHeight, 160) + 'px';
    }
  });

  /* ================= 2. READ ANSWER ALOUD ================= */
  const synth = window.speechSynthesis;
  const canSpeak = !!synth && typeof SpeechSynthesisUtterance !== 'undefined';
  if (!canSpeak) return;                // old browser: just skip the buttons

  synth.cancel();                       // stop leftovers from a previous page load
  let voices = [];
  const loadVoices = () => { voices = synth.getVoices(); };
  loadVoices();
  if (synth.addEventListener) synth.addEventListener('voiceschanged', loadVoices);
  else synth.onvoiceschanged = loadVoices;

  const SW_WORDS = /\b(na|ya|wa|kwa|ni|za|katika|hii|hiyo|kama|lakini|sana|mimea|mbolea|shamba|mahindi|kuku|maji|mvua|kupanda|bei|mifugo)\b/gi;
  function looksSwahili(text) {
    const words = text.split(/\s+/).length || 1;
    return (text.match(SW_WORDS) || []).length / words > 0.12;
  }

  function pickVoice(text) {
    if (!voices.length) loadVoices();
    const wanted = looksSwahili(text) ? ['sw-ke', 'sw-tz', 'sw'] : ['en-ke', 'en-gb', 'en-us', 'en'];
    for (const tag of wanted) {
      const v = voices.find(v => (v.lang || '').toLowerCase().replace('_', '-').startsWith(tag));
      if (v) return v;
    }
    return null;
  }

  function getText(el, bar) {
    bar.style.display = 'none';         // keep button labels out of the spoken text
    let t = el.innerText || '';
    bar.style.display = '';
    t = t.replace(/https?:\/\/\S+/g, 'link')
         .replace(/[*_#`>~|]+/g, ' ')
         .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu, '')
         .replace(/\bKSh\.?\s?/gi, 'Kenya shillings ');
    return t.split(/\n+/)
            .map(s => s.replace(/\s{2,}/g, ' ').trim())
            .filter(Boolean)
            .map(s => /[.!?:;]$/.test(s) ? s : s + '.')   // pause after list items
            .join(' ');
  }

  // Short chunks: Chrome silently stops long utterances after ~15 seconds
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

  let active = null;                     // the answer currently being read
  const setState = (bar, s) => { bar.dataset.state = s; };

  function stopAll() {
    if (active) { setState(active.bar, 'idle'); active = null; }
    synth.cancel();
  }

  function speak(el, bar) {
    stopAll();
    synth.resume();                      // un-stick Chrome if it was left paused
    const text = getText(el, bar);
    if (!text) return;

    const voice = pickVoice(text);
    const lang = voice ? voice.lang : (looksSwahili(text) ? 'sw-KE' : 'en-GB');
    const parts = chunk(text);
    const job = { bar };
    active = job;
    setState(bar, 'speaking');

    setTimeout(() => {                   // tiny delay: Chrome can drop speech right after cancel()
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

  function attach(el) {
    if (!el || el.querySelector(':scope > .mb-tts')) return;
    const bar = document.createElement('div');
    bar.className = 'mb-tts';
    bar.dataset.state = 'idle';
    bar.innerHTML =
      '<button type="button" class="mb-tts-read">🔊 Read Answer</button>' +
      '<button type="button" class="mb-tts-pause">⏸ Pause</button>' +
      '<button type="button" class="mb-tts-resume">▶ Resume</button>' +
      '<button type="button" class="mb-tts-stop">⏹ Stop</button>';

    bar.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      const mine = active && active.bar === bar;
      if (b.classList.contains('mb-tts-read'))        speak(el, bar);
      else if (b.classList.contains('mb-tts-pause')  && mine) { synth.pause();  setState(bar, 'paused'); }
      else if (b.classList.contains('mb-tts-resume') && mine) { synth.resume(); setState(bar, 'speaking'); }
      else if (b.classList.contains('mb-tts-stop'))   stopAll();
    });
    el.appendChild(bar);
  }

  // Auto-add the button to every finished AI answer (also catches new ones)
  const isReady = el => {
    const t = (el.textContent || '').trim();
    return t.length > 20 && !el.classList.contains('loading') && !/^(thinking|typing|loading)/i.test(t);
  };
  let queued = false;
  const scan = () => {
    queued = false;
    document.querySelectorAll(SEL.answer).forEach(el => { if (isReady(el)) attach(el); });
  };
  function init() {
    scan();
    new MutationObserver(() => {
      if (!queued) { queued = true; requestAnimationFrame(scan); }
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.addEventListener('pagehide', () => synth.cancel());
  window.MavunoTTS = { attach, stop: stopAll };   // manual hook if ever needed

  /* Styles (green theme; uses your --primary colour if style.css defines one) */
  const css = document.createElement('style');
  css.textContent = `
    .mb-tts{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
    .mb-tts button{font:inherit;font-size:.8rem;line-height:1.2;padding:6px 12px;border-radius:999px;
      border:1px solid var(--primary,#2e7d32);background:transparent;color:var(--primary,#2e7d32);cursor:pointer}
    .mb-tts button:hover,.mb-tts button:focus-visible{background:var(--primary,#2e7d32);color:#fff;outline:none}
    .mb-tts .mb-tts-pause,.mb-tts .mb-tts-resume,.mb-tts .mb-tts-stop{display:none}
    .mb-tts[data-state=speaking] .mb-tts-read,.mb-tts[data-state=paused] .mb-tts-read{display:none}
    .mb-tts[data-state=speaking] .mb-tts-pause,.mb-tts[data-state=speaking] .mb-tts-stop,
    .mb-tts[data-state=paused] .mb-tts-resume,.mb-tts[data-state=paused] .mb-tts-stop{display:inline-block}`;
  document.head.appendChild(css);
})();
/* ===== 3. AUTO-SCROLL like a normal chat ===== */
(function () {
  'use strict';
  const BOX  = '#assistMessages, #smartAssistMessages, #assistChat, #smart-assist-messages, .assist-messages, .chat-messages';
  const SEND = '#assistSend, #smartAssistSend, #smart-assist-send, #askBtn, #aiAskBtn, .assist-send';
  const INPUT = '#assistInput, #smartAssistInput, #smart-assist-input, #aiQuestion, .assist-input';

  let follow = true;        // true = keep following new messages
  let ignoreUntil = 0;      // ignore scroll events caused by our own scrolling

  function getScroller() {
    let n = document.querySelector(BOX);
    while (n && n !== document.body) {
      const s = getComputedStyle(n).overflowY;
      if ((s === 'auto' || s === 'scroll') && n.scrollHeight > n.clientHeight) return n;
      n = n.parentElement;
    }
    return null;            // no scroll box → page itself scrolls
  }

  function atBottom(sc) {
    return sc
      ? sc.scrollHeight - sc.scrollTop - sc.clientHeight < 120
      : innerHeight + scrollY >= document.documentElement.scrollHeight - 120;
  }

  function toBottom() {
    if (!document.querySelector(BOX)) return;
    const sc = getScroller();
    ignoreUntil = Date.now() + 500;
    if (sc) sc.scrollTo({ top: sc.scrollHeight, behavior: 'smooth' });
    else window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
  }

  // If the person scrolls up to re-read, stop dragging them down.
  // When they scroll back to the bottom, follow again.
  document.addEventListener('scroll', e => {
    if (Date.now() < ignoreUntil) return;
    const sc = getScroller();
    if ((sc && e.target === sc) || (!sc && e.target === document)) follow = atBottom(sc);
  }, true);

  // Sending a question always jumps to the bottom
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && e.target.closest && e.target.closest(INPUT)) follow = true;
  }, true);
  document.addEventListener('click', e => {
    if (e.target.closest && e.target.closest(SEND)) follow = true;
  }, true);

  // New message or answer appears → scroll down
  let queued = false;
  new MutationObserver(() => {
    if (!follow || queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; toBottom(); });
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
})();
