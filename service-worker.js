/**
 * Manifest V3 service worker for SEO Quality & Anti-Slop Auditor.
 * Ephemeral by design: keeps no in-memory state across restarts.
 */

async function configureSidePanel() {
  try {
    await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  } catch (err) {
    console.error('Failed to configure side panel behavior:', err);
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  await configureSidePanel();
});

chrome.runtime.onStartup.addListener(async () => {
  await configureSidePanel();
});

// Ensure panel behavior is also registered when SW wakes up
configureSidePanel();

async function notifyActiveTabChanged(tabId, url, windowId) {
  try {
    const { autoAudit = false } = await chrome.storage.local.get('autoAudit');
    await chrome.runtime.sendMessage({
      type: 'TAB_CONTEXT_CHANGED',
      tabId,
      windowId,
      url: url || '',
      autoAudit
    });
  } catch {
    // Side panel is not currently open; safe to ignore.
  }
}

chrome.tabs.onActivated.addListener(async ({ tabId, windowId }) => {
  try {
    const tab = await chrome.tabs.get(tabId);
    await notifyActiveTabChanged(tabId, tab.url, tab.windowId ?? windowId);
  } catch (err) {
    console.warn('tabs.onActivated lookup failed:', err);
  }
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status !== 'complete' || !tab.active) return;
  await notifyActiveTabChanged(tabId, tab.url, tab.windowId);
});
