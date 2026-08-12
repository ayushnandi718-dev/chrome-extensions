import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Logo } from '../sidebar/App';
import '../styles.css';

function Popup() {
  const [domain, setDomain] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string>('');

  useEffect(() => {
    void chrome.tabs
      .query({ active: true, currentWindow: true })
      .then(([tab]) => {
        if (tab?.url) {
          try {
            setDomain(new URL(tab.url).hostname);
          } catch {
            setDomain(tab.url);
          }
        }
      });
  }, []);

  async function openSidebar(): Promise<boolean> {
    try {
      if (typeof chrome.sidePanel !== 'undefined') {
        // Must be called directly here (user gesture) - not via the service worker.
        await chrome.sidePanel.open({ windowId: chrome.windows.WINDOW_ID_CURRENT });
        return true;
      }
    } catch {
      /* fall through to content-script sidebar (Firefox) */
    }
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id == null) return false;
    await chrome.tabs.sendMessage(tab.id, { type: 'SEO_TOGGLE_FALLBACK', open: true }).catch(() => {});
    return true;
  }

  const analyze = async () => {
    setBusy(true);
    setStatus('Opening sidebar…');
    const ok = await openSidebar();
    if (!ok) setStatus('Cannot reach this page. Try a regular http(s) page.');
    else setStatus('Sidebar opened - analysis will run there.');
    setTimeout(() => {
      setBusy(false);
      setStatus('');
      window.close();
    }, 600);
  };

  const settings = () => {
    void chrome.runtime.openOptionsPage();
  };

  return (
    <div className="w-[300px] p-4">
      <div className="mb-3 flex items-center gap-2">
        <Logo size={26} />
        <div>
          <div className="text-[13px] font-bold text-white">SEO Content Grader</div>
          <div className="truncate text-[10px] text-white/40">{domain || '—'}</div>
        </div>
      </div>

      <button type="button" onClick={analyze} disabled={busy} className="btn-accent mb-2 w-full px-3 py-2 text-[12px]">
        {busy ? 'Opening…' : 'Analyze this page'}
      </button>
      <button type="button" onClick={() => void openSidebar()} disabled={busy} className="btn-ghost mb-2 w-full px-3 py-2 text-[12px]">
        Open sidebar
      </button>
      <button type="button" onClick={settings} disabled={busy} className="btn-ghost w-full px-3 py-2 text-[12px]">
        Settings
      </button>

      {status && <p className="mt-3 text-center text-[10px] text-white/45">{status}</p>}
      <p className="mt-3 text-center text-[9.5px] text-white/30">Runs locally · heuristic estimates · AI opt-in only</p>
    </div>
  );
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <React.StrictMode>
      <Popup />
    </React.StrictMode>
  );
}
