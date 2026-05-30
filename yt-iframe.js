(function () {
  'use strict';

  // ── 1. SPOOF VISIBILITY ──────────────────────────────────────────────────────
  try {
    Object.defineProperty(Document.prototype, 'visibilityState', { get: () => 'visible', configurable: true });
    Object.defineProperty(Document.prototype, 'hidden', { get: () => false, configurable: true });
  } catch (_) {}
  try {
    Object.defineProperty(document, 'visibilityState', { get: () => 'visible', configurable: true });
    Object.defineProperty(document, 'hidden', { get: () => false, configurable: true });
  } catch (_) {}

  document.addEventListener('visibilitychange', e => e.stopImmediatePropagation(), true);
  window.addEventListener('blur', e => e.stopImmediatePropagation(), true);

  setInterval(() => {
    try { window.dispatchEvent(new FocusEvent('focus')); } catch (_) {}
  }, 1500);

  // Block postMessage pause commands from EdPuzzle
  window.addEventListener('message', (e) => {
    try {
      const data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
      if (!data) return;
      if (data.func === 'pauseVideo' || data.method === 'pause') {
        e.stopImmediatePropagation();
      }
    } catch (_) {}
  }, true);

  // ── 2. SPEED CONTROL ─────────────────────────────────────────────────────────
  let targetSpeed = 4;

  function applySpeed(video) {
    try { video.playbackRate = targetSpeed; } catch (_) {}
  }

  function patchVideo(video) {
    if (video._ytPatched) return;
    video._ytPatched = true;
    applySpeed(video);
    video.addEventListener('ratechange', () => applySpeed(video));
    video.addEventListener('play', () => applySpeed(video));
    video.addEventListener('pause', () => {
      setTimeout(() => { if (video.paused) video.play().catch(() => {}); }, 300);
    });
    const origPause = video.pause.bind(video);
    video.pause = function () { /* swallow */ };
  }

  // ── 3. AD BLOCKING ───────────────────────────────────────────────────────────
  // Strategy: detect ad playing → mute + jump to end → click skip button
  // YouTube ads are flagged by .ad-showing on <html>, or ad-related class names

  let adCheckInterval = null;

  function isAdPlaying() {
    return (
      document.querySelector('.ad-showing') !== null ||
      document.querySelector('.ytp-ad-player-overlay') !== null ||
      document.querySelector('[class*="ad-interrupting"]') !== null
    );
  }

  function skipAd() {
    const video = document.querySelector('video');

    // 1. Mute ad immediately so you don't hear it
    if (video) {
      video.muted = true;
      video.volume = 0;
    }

    // 2. Jump video to end so it finishes instantly
    if (video && video.duration && isFinite(video.duration)) {
      try { video.currentTime = video.duration; } catch (_) {}
    }

    // 3. Click "Skip Ad" button if available
    const skipSelectors = [
      '.ytp-skip-ad-button',
      '.ytp-ad-skip-button',
      '[class*="skip-ad"]',
      '[class*="skip_ad"]',
      'button.ytp-ad-skip-button-modern',
      '.ytp-ad-skip-button-slot button',
    ];
    for (const sel of skipSelectors) {
      const btn = document.querySelector(sel);
      if (btn) {
        btn.click();
        break;
      }
    }

    // 4. Dismiss overlay ads (banner/popup style)
    const overlayClose = document.querySelector(
      '.ytp-ad-overlay-close-button, .ytp-ad-text-overlay .close-button, [class*="ad-overlay"] button'
    );
    if (overlayClose) overlayClose.click();

    // 5. Unmute after ad is gone (checked in the loop)
  }

  function restoreAudio() {
    const video = document.querySelector('video');
    if (video && video.muted && !isAdPlaying()) {
      video.muted = false;
      video.volume = 1;
    }
  }

  // Watch for ads appearing
  const adObserver = new MutationObserver(() => {
    if (isAdPlaying()) skipAd();
    else restoreAudio();
  });

  function startAdObserver() {
    adObserver.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class'],
    });
  }

  // Fallback polling (some ad types don't trigger mutations reliably)
  setInterval(() => {
    if (isAdPlaying()) skipAd();
    else restoreAudio();
  }, 500);

  // ── 4. SCAN & OBSERVE ────────────────────────────────────────────────────────
  function scan() {
    document.querySelectorAll('video').forEach(patchVideo);
  }

  new MutationObserver(scan).observe(document.documentElement, {
    childList: true, subtree: true,
  });

  startAdObserver();
  scan();

  // ── 5. SPEED MESSAGE RELAY ───────────────────────────────────────────────────
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === 'SET_SPEED') {
      targetSpeed = msg.speed;
      document.querySelectorAll('video').forEach(v => {
        try { v.playbackRate = targetSpeed; } catch (_) {}
      });
    }
  });

  console.log('[EdPuzzle Automator] YT iframe + Ad blocker loaded ✓');
})();
