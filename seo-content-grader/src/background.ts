import type { Message } from './types';

let panelOpen = false;

function hasSidePanel(): boolean {
  return typeof chrome.sidePanel !== 'undefined';
}

async function openPanel(tabId?: number): Promise<void> {
  if (hasSidePanel()) {
    try {
      if (tabId != null) {
        await chrome.sidePanel.open({ tabId });
      } else {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab?.id != null) await chrome.sidePanel.open({ tabId: tab.id });
      }
      panelOpen = true;
    } catch {
      panelOpen = false;
    }
  } else {
    await toggleFallback();
  }
}

async function activeTabId(): Promise<number | undefined> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab?.id;
}

async function toggleFallback(): Promise<void> {
  const tabId = await activeTabId();
  if (tabId == null) return;
  try {
    await chrome.tabs.sendMessage(tabId, { type: 'SEO_TOGGLE_FALLBACK' } as Message);
  } catch {
    /* no content script on this tab */
  }
}

async function analyzeActiveTab(): Promise<void> {
  await openPanel();
}

async function requestAnalyze(tabId: number): Promise<void> {
  await openPanel(tabId);
}

chrome.runtime.onInstalled.addListener(() => {
  if (hasSidePanel()) {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false }).catch(() => {});
  }
  if (chrome.contextMenus) {
    chrome.contextMenus.create({
      id: 'seo-grader-analyze',
      title: 'Analyze this page with SEO Content Grader',
      contexts: ['page']
    });
  }
});

if (chrome.commands) {
  chrome.commands.onCommand.addListener((command) => {
    if (command === 'toggle-sidebar') {
      void openPanel();
    }
  });
}

if (chrome.contextMenus) {
  chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === 'seo-grader-analyze' && tab?.id != null) {
      void requestAnalyze(tab.id);
    }
  });
}

if (hasSidePanel()) {
  const onOpened = (chrome.sidePanel as unknown as {
    onOpened?: { addListener: (cb: () => void) => void };
  }).onOpened;
  if (onOpened) {
    onOpened.addListener(() => {
      panelOpen = true;
    });
  }
}

chrome.action.onClicked.addListener(() => {
  void openPanel();
});

chrome.runtime.onMessage.addListener((message: Message, _sender, sendResponse) => {
  switch (message.type) {
    case 'SEO_TOGGLE_SIDEPANEL':
      if (hasSidePanel() && panelOpen) {
        void toggleFallback();
      }
      void openPanel();
      sendResponse({ ok: true });
      break;
    case 'SEO_OPEN_SIDEPANEL':
      void openPanel();
      sendResponse({ ok: true });
      break;
    case 'SEO_ANALYZE':
      void activeTabId().then((id) => {
        if (id != null) void requestAnalyze(id);
      });
      sendResponse({ ok: true });
      break;
    case 'SEO_GET_STATE':
      sendResponse({ ready: true, sidePanel: hasSidePanel() });
      break;
    case 'SEO_OPEN_OPTIONS':
      void chrome.runtime.openOptionsPage();
      sendResponse({ ok: true });
      break;
    default:
      sendResponse({ ok: false });
  }
  return true;
});
