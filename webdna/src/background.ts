import type { WebDnaMessage } from './shared/messages';
import type { AnalysisMode, Blueprint, ResponsivePoint, TrackedSelector } from './shared/types';
import { PROBE_WIDTHS } from './shared/constants';
import { buildResponsiveSummary } from './content/analyze/responsive';

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function hasSidePanel(): boolean {
  return typeof chrome.sidePanel !== 'undefined';
}

function isWebUrl(url?: string): boolean {
  return !!url && /^https?:/i.test(url);
}

async function activeWebTab(): Promise<chrome.tabs.Tab | undefined> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab && isWebUrl(tab.url) && tab.id != null) return tab;
  if (lastWebTabId != null) {
    try {
      const t = await chrome.tabs.get(lastWebTabId);
      if (isWebUrl(t.url) && t.id != null) return t;
    } catch {
      /* tab closed */
    }
  }
  const tabs = await chrome.tabs.query({ currentWindow: true });
  return tabs.find((t) => isWebUrl(t.url) && t.id != null);
}

/* Remember the most recently used web tab so the panel can analyze it even
 * when the active tab is an internal page (new tab, settings) or the panel
 * itself is open as its own tab (Firefox fallback). */
let lastWebTabId: number | undefined;
if (chrome.tabs.onActivated) {
  chrome.tabs.onActivated.addListener(({ tabId }) => {
    void chrome.tabs.get(tabId).then((t) => {
      if (isWebUrl(t.url)) lastWebTabId = tabId;
    }).catch(() => {});
  });
  chrome.tabs.onUpdated.addListener((tabId, info) => {
    if (info.url && isWebUrl(info.url)) lastWebTabId = tabId;
  });
}

async function openPanel(): Promise<void> {
  if (hasSidePanel()) {
    try {
      const tab = await activeWebTab();
      await chrome.sidePanel.open({ windowId: (tab?.windowId ?? chrome.windows.WINDOW_ID_CURRENT) });
      return;
    } catch {
      /* fall through to tab fallback */
    }
  }
  const url = chrome.runtime.getURL('sidepanel/index.html');
  const existing = await findPanelTab();
  if (existing != null) {
    await chrome.tabs.update(existing, { active: true });
  } else {
    await chrome.tabs.create({ url });
  }
}

async function findPanelTab(): Promise<number | undefined> {
  const prefix = chrome.runtime.getURL('sidepanel/index.html');
  const tabs = await chrome.tabs.query({});
  return tabs.find((t) => t.url?.startsWith(prefix))?.id;
}

async function sendToPanel(msg: WebDnaMessage): Promise<void> {
  const tabId = await findPanelTab();
  if (tabId == null) return;
  try {
    await chrome.tabs.sendMessage(tabId, msg);
  } catch {
    /* panel closed */
  }
}

async function ensureContentScript(tabId: number): Promise<boolean> {
  try {
    await chrome.tabs.sendMessage(tabId, { type: 'WD_PING' } satisfies WebDnaMessage);
    return true;
  } catch {
    try {
      await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] });
      return true;
    } catch {
      return false;
    }
  }
}

async function captureVisibleTab(tabId: number): Promise<string | undefined> {
  const tab = await chrome.tabs.get(tabId);
  try {
    const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
    return dataUrl;
  } catch {
    return undefined;
  }
}

async function probeWindow(url: string, width: number, tracked: TrackedSelector[]): Promise<ResponsivePoint | null> {
  let win: chrome.windows.Window | undefined;
  try {
    win = await chrome.windows.create({ url, type: 'popup', width, height: 900, focused: false });
  } catch {
    return null;
  }
  const tabId = win?.tabs?.[0]?.id;
  if (tabId == null) {
    try { await chrome.windows.remove(win?.id ?? 0); } catch { /* ignore */ }
    return null;
  }
  try {
    let ready = false;
    for (let i = 0; i < 40; i++) {
      try {
        const resp = await chrome.tabs.sendMessage(tabId, { type: 'WD_PING' } satisfies WebDnaMessage);
        if (resp?.ok) { ready = true; break; }
      } catch {
        /* not injected yet */
      }
      await sleep(250);
    }
    if (!ready) return null;
    await sleep(600); /* let the layout settle */
    const resp = await chrome.tabs.sendMessage(tabId, { type: 'WD_PROBE', tracked } satisfies WebDnaMessage);
    return resp?.point ?? null;
  } catch {
    return null;
  } finally {
    try { await chrome.windows.remove(win?.id ?? 0); } catch { /* ignore */ }
  }
}

async function handleAnalyze(mode: AnalysisMode, probe: boolean): Promise<{ blueprint?: Blueprint; error?: string }> {
  const tab = await activeWebTab();
  if (!tab || tab.id == null) {
    return { error: 'Open a website first, then run the analysis.' };
  }
  const ok = await ensureContentScript(tab.id);
  if (!ok) {
    return { error: 'Could not inject the analyzer into this page. Reload the page and try again.' };
  }

  let resp: { blueprint?: Blueprint; error?: string };
  try {
    resp = (await chrome.tabs.sendMessage(tab.id, { type: 'WD_ANALYZE', mode, probe } satisfies WebDnaMessage)) ?? {};
  } catch {
    return { error: 'The analyzer crashed on this page. The site may block script injection (CSP).' };
  }
  if (resp.error || !resp.blueprint) {
    return { error: resp.error ?? 'The page returned an empty analysis.' };
  }
  const blueprint = resp.blueprint;

  const screenshot = await captureVisibleTab(tab.id);
  if (screenshot) blueprint.screenshot = screenshot;

  if (probe && mode !== 'quick') {
    const widths: number[] = [];
    for (const { width, label } of PROBE_WIDTHS) {
      const point = await probeWindow(tab.url ?? '', width, blueprint.responsive.desktop
        ? trackedSelectorsOf(blueprint)
        : []);
      if (!point) continue;
      if (label === 'Tablet') blueprint.responsive.tablet = point;
      else blueprint.responsive.mobile = point;
      widths.push(point.width);
    }
    blueprint.responsive.breakpoints = widths;
    blueprint.responsive.summary = buildResponsiveSummary(blueprint.responsive);
  }

  return { blueprint };
}

function trackedSelectorsOf(blueprint: Blueprint): TrackedSelector[] {
  /* Reuse the selectors probed on the desktop point when present; otherwise
   * fall back to the responsive section that carries hidden/missing info. */
  const desk = blueprint.responsive?.desktop;
  if (!desk) return [];
  const out: TrackedSelector[] = [];
  for (const h of desk.hidden) out.push({ selector: h.selector, label: h.label });
  for (const m of desk.missing) out.push({ selector: m.selector, label: m.label });
  return out.length ? out : [{ selector: 'header, [role="banner"]', label: 'Navbar' }];
}

/* ---------------- lifecycle ---------------- */

chrome.runtime.onInstalled.addListener(() => {
  if (hasSidePanel()) {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false }).catch(() => {});
  }
  if (chrome.contextMenus) {
    chrome.contextMenus.create({
      id: 'webdna-analyze',
      title: 'Reverse-engineer this page with WebDNA',
      contexts: ['page', 'link']
    });
  }
});

chrome.action.onClicked.addListener(() => {
  void openPanel();
});

if (chrome.commands) {
  chrome.commands.onCommand.addListener((command) => {
    if (command === 'open-webdna') {
      void openPanel();
      void sendToPanel({ type: 'WD_START_ANALYZE', mode: 'deep' });
    }
  });
}

if (chrome.contextMenus) {
  chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === 'webdna-analyze') {
      void (async () => {
        await openPanel();
        await sleep(400);
        await sendToPanel({ type: 'WD_START_ANALYZE', mode: 'deep' });
      })();
    }
    void tab;
  });
}

chrome.runtime.onMessage.addListener((message: WebDnaMessage, _sender, sendResponse) => {
  switch (message.type) {
    case 'WD_ANALYZE':
      void handleAnalyze(message.mode, message.probe).then((res) => {
        sendResponse(res);
      });
      return true;
    case 'WD_GET_ACTIVE_TAB':
      void activeWebTab().then((tab) => {
        sendResponse({
          url: tab?.url ?? '',
          hostname: tab?.url ? new URL(tab.url).hostname : '',
          title: tab?.title ?? '',
          analyzable: !!tab
        });
      });
      return true;
    default:
      return false;
  }
});
