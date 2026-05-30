// Keep service worker alive
chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create('keepAlive', { periodInMinutes: 0.4 });
});
chrome.alarms.onAlarm.addListener(() => {});

// When user switches tabs, poke EdPuzzle AND YouTube iframe tabs
chrome.tabs.onActivated.addListener(({ tabId }) => {
  // Poke edpuzzle tabs that lost focus
  chrome.tabs.query({ url: 'https://edpuzzle.com/*' }, tabs => {
    for (const tab of tabs) {
      if (tab.id !== tabId) {
        chrome.tabs.sendMessage(tab.id, { type: 'POKE' }).catch(() => {});
      }
    }
  });
});

// Relay speed changes to YouTube iframe frames in the same tab
chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg.type === 'RELAY_SPEED') {
    // Send to all frames in the sender's tab (catches the YT iframe)
    chrome.tabs.sendMessage(sender.tab.id, { type: 'SET_SPEED', speed: msg.speed }, { frameId: undefined })
      .catch(() => {});
  }

  if (msg.type === 'QUESTION_APPEARED') {
    chrome.notifications.create('edpuzzle-question', {
      type: 'basic',
      iconUrl: 'icon.png',
      title: 'EdPuzzle — Answer Required',
      message: 'A question appeared. Click here to go answer it.',
      priority: 2,
      requireInteraction: true,
    });
  }

  if (msg.type === 'QUESTION_GONE') {
    chrome.notifications.clear('edpuzzle-question');
  }
});

chrome.notifications.onClicked.addListener((id) => {
  if (id === 'edpuzzle-question') {
    chrome.tabs.query({ url: 'https://edpuzzle.com/*' }, tabs => {
      if (tabs[0]) {
        chrome.tabs.update(tabs[0].id, { active: true });
        chrome.windows.update(tabs[0].windowId, { focused: true });
      }
    });
    chrome.notifications.clear(id);
  }
});
