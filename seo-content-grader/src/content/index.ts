import type { Message, Report } from '../types';
import { analyzePage, findContentContainer } from '../analyzer';

function isAnalyzable(): boolean {
  const url = location.href;
  if (/^(chrome|edge|about|moz-extension|chrome-extension|view-source|data|blob|file):/.test(url)) return false;
  if (location.hostname === 'chrome.google.com' && location.pathname.startsWith('/webstore')) return false;
  return true;
}

let lastKeyword = '';
let lastReport: Report | null = null;

function runAnalysis(keyword: string, weights: Report['weights']): Report {
  const container = findContentContainer(document);
  if (container === document.body && (document.body.textContent ?? '').replace(/\s/g, '').length < 150) {
    throw new Error('This page does not expose enough content for analysis.');
  }
  const report = analyzePage({
    document,
    location,
    keyword,
    weights
  });
  lastKeyword = keyword;
  lastReport = report;
  return report;
}

function highlightElement(selector: string): boolean {
  let el: Element | null = null;
  try {
    if (selector === 'title') {
      el = document.head;
    } else if (selector.startsWith('meta[')) {
      el = document.querySelector(selector);
    } else {
      el = document.querySelector(selector);
    }
  } catch {
    el = null;
  }
  if (!el) return false;

  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.classList.add('seo-highlight-flash');
  setTimeout(() => {
    el?.classList.remove('seo-highlight-flash');
  }, 3000);
  return true;
}

/* ---------------- Firefox fallback sidebar ---------------- */

let fallbackWrapper: HTMLDivElement | null = null;
let fallbackOpen = false;

function buildFallback(): HTMLDivElement {
  const wrapper = document.createElement('div');
  wrapper.style.cssText = [
    'position:fixed',
    'top:0',
    'right:0',
    'bottom:0',
    'width:420px',
    'max-width:100vw',
    'z-index:2147483000',
    'background:transparent',
    'transition:transform .25s ease',
    'box-shadow:-8px 0 30px rgba(0,0,0,.35)'
  ].join(';');

  const iframe = document.createElement('iframe');
  iframe.src = chrome.runtime.getURL('sidebar/index.html');
  iframe.style.cssText = 'width:100%;height:100%;border:0;background:#0a0b0f;';
  wrapper.appendChild(iframe);

  const closeBtn = document.createElement('button');
  closeBtn.textContent = '×';
  closeBtn.title = 'Close SEO Content Grader';
  closeBtn.setAttribute('aria-label', 'Close sidebar');
  closeBtn.style.cssText = [
    'position:absolute',
    'top:10px',
    'left:-38px',
    'width:30px',
    'height:30px',
    'border:none',
    'border-radius:8px 0 0 8px',
    'background:#151823',
    'color:#e7e9f2',
    'font-size:18px',
    'cursor:pointer',
    'line-height:1'
  ].join(';');
  closeBtn.addEventListener('click', () => toggleFallback(false));
  wrapper.appendChild(closeBtn);
  document.documentElement.appendChild(wrapper);
  return wrapper;
}

function toggleFallback(open?: boolean): void {
  const next = open ?? !fallbackOpen;
  if (next && !fallbackWrapper) fallbackWrapper = buildFallback();
  if (fallbackWrapper) {
    fallbackWrapper.style.transform = next ? 'translateX(0)' : 'translateX(102%)';
  }
  fallbackOpen = next;
}

/* ---------------- Message handling ---------------- */

chrome.runtime.onMessage.addListener((message: Message, _sender, sendResponse) => {
  switch (message.type) {
    case 'SEO_PING':
      sendResponse({ ok: true, analyzable: isAnalyzable() });
      return false;
    case 'SEO_ANALYZE':
      if (!isAnalyzable()) {
        sendResponse({ error: 'unsupported' });
        return false;
      }
      try {
        sendResponse({ report: runAnalysis(message.keyword, lastReport?.weights ?? defaultWeights()) });
      } catch (e) {
        sendResponse({ error: e instanceof Error ? e.message : 'Analysis failed' });
      }
      return false;
    case 'SEO_HIGHLIGHT':
      sendResponse({ ok: highlightElement(message.selector) });
      return false;
    case 'SEO_TOGGLE_FALLBACK':
      toggleFallback(message.open);
      sendResponse({ ok: true, open: fallbackOpen });
      return false;
    default:
      return false;
  }
});

function defaultWeights(): Report['weights'] {
  return { content: 25, onpage: 20, keywords: 15, readability: 15, technical: 15, links: 10 };
}

if (!isAnalyzable()) {
  /* leave the page untouched */
}
