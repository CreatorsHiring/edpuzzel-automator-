const dot = document.getElementById('dot');
const subtitle = document.getElementById('subtitle');
const content = document.getElementById('main-content');

let currentSpeed = 4;
let isEnabled = true;
let injectingTab = null;

function fmt(sec) {
  if (!sec || isNaN(sec)) return '--:--';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function pct(cur, dur) {
  if (!cur || !dur || isNaN(cur) || isNaN(dur)) return 0;
  return Math.min(100, Math.round((cur / dur) * 100));
}

function renderUI(status) {
  isEnabled = status.enabled;
  currentSpeed = status.targetSpeed || 4;
  const progress = pct(status.currentTime, status.duration);
  const questionActive = status.questionVisible;
  const playState = questionActive ? 'Question!' : status.paused === false ? 'Playing' : 'Paused';
  const playClass = questionActive ? 'amber' : status.paused === false ? 'green' : 'amber';
  const speeds = [1, 2, 4];

  dot.className = 'dot ' + (isEnabled ? (questionActive ? 'question' : 'active') : '');
  subtitle.textContent = questionActive ? 'Answer the question!' : isEnabled ? 'Active — video running' : 'Paused';

  content.innerHTML = `
    ${questionActive ? `<div class="question-banner">❓ Question detected — go answer it!</div>` : ''}
    <div class="status-grid">
      <div class="stat">
        <div class="stat-label">Status</div>
        <div class="stat-value ${playClass}">${playState}</div>
      </div>
      <div class="stat">
        <div class="stat-label">Speed</div>
        <div class="stat-value green">${status.speed ? Math.round(status.speed) + '×' : '--'}</div>
      </div>
    </div>
    <div class="progress-wrap">
      <div class="progress-label">
        <span>Progress</span>
        <span>${fmt(status.currentTime)} / ${fmt(status.duration)}</span>
      </div>
      <div class="progress-bar">
        <div class="progress-fill" style="width:${progress}%"></div>
      </div>
    </div>
    <div class="controls">
      <div class="section-label">Playback speed</div>
      <div class="speed-row">
        ${speeds.map(s => `<button class="speed-btn ${currentSpeed === s ? 'active-speed' : ''}" data-speed="${s}">${s}×</button>`).join('')}
      </div>
      <div class="section-label" style="margin-top:6px">Controls</div>
      <button id="toggle-btn" class="${isEnabled ? 'danger' : 'primary'}">
        ${isEnabled ? '⏸ Pause automator' : '▶ Resume automator'}
      </button>
    </div>
  `;

  document.getElementById('toggle-btn').addEventListener('click', toggle);
  document.querySelectorAll('.speed-btn').forEach(btn => {
    btn.addEventListener('click', () => setSpeed(Number(btn.dataset.speed)));
  });
}

function showError(icon, line1, line2, actionLabel, actionFn) {
  dot.className = 'dot';
  subtitle.textContent = line1;
  content.innerHTML = `
    <div class="not-edpuzzle">
      <span>${icon}</span>
      ${line1}<br><small style="color:#444">${line2}</small>
      ${actionLabel ? `<br><br><button id="action-btn" class="primary" style="width:auto;padding:8px 16px;margin:0 auto">${actionLabel}</button>` : ''}
    </div>`;
  if (actionLabel && actionFn) {
    document.getElementById('action-btn').addEventListener('click', actionFn);
  }
}

// Inject content script manually into the tab (handles already-loaded pages)
function injectIntoTab(tabId) {
  chrome.scripting.executeScript({
    target: { tabId },
    files: ['content.js'],
  }, () => {
    if (chrome.runtime.lastError) {
      showError('❌', 'Injection failed', chrome.runtime.lastError.message, null, null);
    } else {
      setTimeout(refresh, 500);
    }
  });
}

function toggle() {
  chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
    chrome.tabs.sendMessage(tabs[0].id, { type: 'TOGGLE' }, res => {
      if (res) { isEnabled = res.enabled; refresh(); }
    });
  });
}

function setSpeed(speed) {
  currentSpeed = speed;
  chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
    chrome.tabs.sendMessage(tabs[0].id, { type: 'SET_SPEED', speed }, () => refresh());
  });
}

function refresh() {
  chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
    const tab = tabs[0];
    if (!tab || !tab.url || !tab.url.includes('edpuzzle.com')) {
      showError('📺', 'Not on EdPuzzle', 'Navigate to edpuzzle.com first', null, null);
      return;
    }

    chrome.tabs.sendMessage(tab.id, { type: 'STATUS' }, res => {
      if (chrome.runtime.lastError || !res || !res.alive) {
        // Script not running — inject it now
        showError('💉', 'Injecting script...', 'One moment', null, null);
        injectIntoTab(tab.id);
        return;
      }
      renderUI(res);
    });
  });
}

refresh();
setInterval(refresh, 1500);
