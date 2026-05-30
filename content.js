(function () {
  'use strict';

  // Signal to popup that we are alive
  let enabled = true;
  let targetSpeed = 4;
  let questionVisible = false;
  let notifCooldown = false;

  // ── 1. SPOOF VISIBILITY ──────────────────────────────────────────────────────
  function spoofVisibility() {
    try {
      Object.defineProperty(Document.prototype, 'visibilityState', { get: () => 'visible', configurable: true });
      Object.defineProperty(Document.prototype, 'hidden', { get: () => false, configurable: true });
    } catch (_) {}
    try {
      Object.defineProperty(document, 'visibilityState', { get: () => 'visible', configurable: true });
      Object.defineProperty(document, 'hidden', { get: () => false, configurable: true });
    } catch (_) {}
  }
  spoofVisibility();

  // Block visibility/blur events before they reach EdPuzzle (capture phase)
  document.addEventListener('visibilitychange', e => e.stopImmediatePropagation(), true);
  window.addEventListener('blur', e => e.stopImmediatePropagation(), true);
  document.addEventListener('blur', e => e.stopImmediatePropagation(), true);

  // Keep firing focus
  setInterval(() => {
    try { window.dispatchEvent(new FocusEvent('focus')); } catch (_) {}
    try { document.dispatchEvent(new FocusEvent('focus', { bubbles: true })); } catch (_) {}
  }, 1500);

  // ── 2. SIMULATE ACTIVITY ─────────────────────────────────────────────────────
  setInterval(() => {
    document.dispatchEvent(new MouseEvent('mousemove', {
      clientX: 200 + Math.floor(Math.random() * 400),
      clientY: 200 + Math.floor(Math.random() * 200),
      bubbles: true
    }));
  }, 2500);

  // ── 3. BLOCK POSTMESSAGE PAUSE COMMANDS TO YT IFRAMES ───────────────────────
  window.addEventListener('message', (e) => {
    try {
      const data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
      if (!data) return;
      if (data.func === 'pauseVideo' || data.method === 'pause') {
        e.stopImmediatePropagation();
      }
    } catch (_) {}
  }, true);

  // ── 4. VIDEO PATCHING ────────────────────────────────────────────────────────
  function applySpeed(video) {
    try { video.playbackRate = targetSpeed; } catch (_) {}
  }

  function boostVideo(video) {
    if (video._patched) return;
    video._patched = true;

    applySpeed(video);
    video.addEventListener('ratechange', () => { if (enabled) applySpeed(video); });
    video.addEventListener('play', () => { if (enabled) applySpeed(video); });
    video.addEventListener('pause', () => {
      if (!questionVisible && enabled) {
        setTimeout(() => { if (video.paused) video.play().catch(() => {}); }, 300);
      }
    });

    // Swallow programmatic pause() calls unless a question is showing
    const origPause = video.pause.bind(video);
    video.pause = function () { if (questionVisible) origPause(); };
  }

  function scanVideos() {
    document.querySelectorAll('video').forEach(v => {
      boostVideo(v);
      if (enabled && !questionVisible) applySpeed(v);
    });
  }

  // ── 5. QUESTION DETECTION ────────────────────────────────────────────────────
  const Q_SELECTORS = [
    '[class*="question-modal"]', '[class*="question_modal"]',
    '[class*="quiz-modal"]',     '[class*="quiz_modal"]',
    '[class*="question-overlay"]','[class*="question-container"]',
    '[class*="question_container"]','[class*="choice-button"]',
    '[class*="choice_button"]',  '[class*="answer-choice"]',
    '[class*="choices"]',        '[class*="open-ended"]',
    '[class*="open_ended"]',
  ].join(',');

  function isQuestionVisible() {
    const el = document.querySelector(Q_SELECTORS);
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function checkQuestion() {
    const now = isQuestionVisible();
    if (now && !questionVisible) {
      questionVisible = true;
      if (enabled && !notifCooldown) {
        notifCooldown = true;
        chrome.runtime.sendMessage({ type: 'QUESTION_APPEARED' });
        setTimeout(() => { notifCooldown = false; }, 8000);
      }
    } else if (!now && questionVisible) {
      questionVisible = false;
      chrome.runtime.sendMessage({ type: 'QUESTION_GONE' });
    }
  }

  // ── 6. MUTATION OBSERVER ─────────────────────────────────────────────────────
  new MutationObserver(() => {
    scanVideos();
    checkQuestion();
  }).observe(document.body || document.documentElement, {
    childList: true, subtree: true,
    attributes: true, attributeFilter: ['class', 'style'],
  });

  // ── 7. MAIN LOOP ─────────────────────────────────────────────────────────────
  setInterval(() => {
    if (!enabled) return;
    scanVideos();
    checkQuestion();
  }, 1500);

  // ── 8. MESSAGE HANDLER ───────────────────────────────────────────────────────
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.type === 'STATUS') {
      const video = document.querySelector('video');
      sendResponse({
        alive: true,
        enabled,
        targetSpeed,
        speed: video ? video.playbackRate : null,
        paused: video ? video.paused : null,
        currentTime: video ? Math.round(video.currentTime) : null,
        duration: video ? Math.round(video.duration) : null,
        questionVisible,
      });
      return true;
    }
    if (msg.type === 'TOGGLE') {
      enabled = !enabled;
      sendResponse({ enabled });
      return true;
    }
    if (msg.type === 'SET_SPEED') {
      targetSpeed = msg.speed;
      document.querySelectorAll('video').forEach(v => {
        v._patched = false;
        boostVideo(v);
        applySpeed(v);
      });
      sendResponse({ ok: true });
      return true;
    }
    if (msg.type === 'POKE') {
      try { window.dispatchEvent(new FocusEvent('focus')); } catch (_) {}
      scanVideos();
      sendResponse({ ok: true });
      return true;
    }
  });

  // Initial scan
  scanVideos();

  console.log('[EdPuzzle Automator] v1.4 loaded ✓');
})();
