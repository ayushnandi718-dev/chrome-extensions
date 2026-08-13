import { useCallback, useEffect, useRef, useState } from 'react';
import { Dna, FileText, GitCompareArrows, History, LayoutDashboard, Settings as SettingsIcon } from 'lucide-react';
import type { AgentTarget, HistoryEntry, PromptMode, ViewKey } from '../../shared/types';
import { useAnalysis } from './hooks/useAnalysis';
import { clearHistory, loadHistory, loadSettings, saveAnalysis, saveSettings, updateHistoryEntry, type Settings } from './lib/storage';
import { hostFromUrl } from './lib/format';
import { Dashboard } from './pages/Dashboard';
import { BlueprintPage } from './pages/BlueprintPage';
import { PromptPage } from './pages/PromptPage';
import { HistoryPage } from './pages/HistoryPage';
import { ComparePage } from './pages/ComparePage';
import { SettingsPage } from './pages/SettingsPage';

const NAV: { id: ViewKey; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'blueprint', label: 'Blueprint', icon: Dna },
  { id: 'prompt', label: 'Prompt', icon: FileText },
  { id: 'history', label: 'History', icon: History },
  { id: 'compare', label: 'Compare', icon: GitCompareArrows },
  { id: 'settings', label: 'Settings', icon: SettingsIcon }
];

export default function App() {
  const analysis = useAnalysis();
  const [view, setView] = useState<ViewKey>('dashboard');
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [settings, setSettings] = useState<Settings>({ defaultMode: 'deep' });
  const [mode, setMode] = useState<'quick' | 'deep' | 'pixel'>('deep');
  const [tabInfo, setTabInfo] = useState({ hostname: '', analyzable: false });
  const [notification, setNotification] = useState<string | null>(null);
  const notifyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* Auto-save bookkeeping: only persist analyses the user asked for from the
   * dashboard or the command/context-menu, not compare re-runs or snapshots. */
  const persistRef = useRef(false);

  const refreshHistory = useCallback(async () => {
    setHistory(await loadHistory());
  }, []);

  const refreshTab = useCallback(async () => {
    try {
      const res = (await chrome.runtime.sendMessage({ type: 'WD_GET_ACTIVE_TAB' })) as {
        hostname?: string;
        analyzable?: boolean;
      };
      setTabInfo({ hostname: res.hostname ?? '', analyzable: !!res.analyzable });
    } catch {
      setTabInfo({ hostname: '', analyzable: false });
    }
  }, []);

  useEffect(() => {
    void refreshHistory();
    void refreshTab();
    void loadSettings().then((s) => {
      setSettings(s);
      setMode(s.defaultMode);
    });

    const onActivated = () => void refreshTab();
    const onUpdated = () => void refreshTab();
    chrome.tabs.onActivated.addListener(onActivated);
    chrome.tabs.onUpdated.addListener(onUpdated);

    /* Poll too: covers the panel running as its own tab (Firefox fallback) and
     * internal pages where tab events carry no URL. */
    const poll = setInterval(() => void refreshTab(), 2500);

    const onMsg = (msg: { type?: string; mode?: 'quick' | 'deep' | 'pixel' }) => {
      if (msg.type === 'WD_START_ANALYZE') {
        const m = msg.mode ?? 'deep';
        setMode(m);
        setView('dashboard');
        persistRef.current = true;
        void analysis.run(m, m !== 'quick');
      }
    };
    chrome.runtime.onMessage.addListener(onMsg);

    const onStorage = () => void refreshHistory();
    chrome.storage.onChanged.addListener(onStorage);

    return () => {
      clearInterval(poll);
      chrome.tabs.onActivated.removeListener(onActivated);
      chrome.tabs.onUpdated.removeListener(onUpdated);
      chrome.runtime.onMessage.removeListener(onMsg);
      chrome.storage.onChanged.removeListener(onStorage);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Persist a completed analysis into history once. */
  const savedUrlRef = useRef<string | null>(null);
  useEffect(() => {
    if (analysis.status !== 'done' || !analysis.blueprint) return;
    if (!persistRef.current) return;
    persistRef.current = false;
    const url = analysis.blueprint.meta.url;
    if (savedUrlRef.current === url) return;
    savedUrlRef.current = url;
    void saveAnalysis(analysis.blueprint).then(() => void refreshHistory());
  }, [analysis.status, analysis.blueprint, refreshHistory]);

  const notify = (msg: string) => {
    setNotification(msg);
    if (notifyTimer.current) clearTimeout(notifyTimer.current);
    notifyTimer.current = setTimeout(() => setNotification(null), 2200);
  };

  const runAnalysis = useCallback(
    async (m: 'quick' | 'deep' | 'pixel', probe: boolean, persist: boolean) => {
      persistRef.current = persist;
      await analysis.run(m, probe);
    },
    [analysis]
  );

  const handlePromptSave = async (prompt: string, target: AgentTarget, promptMode: PromptMode) => {
    const current = analysis.blueprint;
    if (!current) return;
    const list = await loadHistory();
    const entry = list.find((e) => e.blueprint.meta.analyzedAt === current.meta.analyzedAt);
    if (entry) {
      await updateHistoryEntry(entry.id, { prompt, promptTarget: target, promptMode });
      await refreshHistory();
      notify('Prompt saved to history');
    }
  };

  const bp = analysis.blueprint;
  const host = bp ? hostFromUrl(bp.meta.url) : tabInfo.hostname;

  return (
    <div className="flex h-screen w-full overflow-hidden bg-bg-0">
      {/* Nav rail */}
      <nav className="flex w-12 shrink-0 flex-col items-center border-r border-line bg-bg-1 py-2">
        <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg border border-accent/25 bg-accent-dim">
          <Dna className="h-4 w-4 text-accent-hi" />
        </div>
        {NAV.map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              title={item.label}
              onClick={() => setView(item.id)}
              className={`mb-1 flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                active ? 'bg-bg-3 text-accent-hi' : 'text-faint hover:bg-bg-2 hover:text-fg'
              }`}
            >
              <Icon className="h-[17px] w-[17px]" />
            </button>
          );
        })}
        <div className="mt-auto flex flex-col items-center gap-1.5">
          <span className="text-[9px] font-medium tracking-wider text-faint">⌘⇧D</span>
          <span className="h-1.5 w-1.5 rounded-full bg-accent/60" />
        </div>
      </nav>

      {/* Main content */}
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-line bg-bg-1/60 px-3 py-2 backdrop-blur">
          <div className="flex min-w-0 items-center gap-2">
            <span className="text-[12.5px] font-semibold text-fg">WebDNA</span>
            <span className="truncate text-[11px] text-faint">{host || 'no website'}</span>
          </div>
          <div className="flex items-center gap-2">
            {analysis.status === 'running' && (
              <span className="animate-pulse-soft text-[11px] text-accent-hi">Analyzing…</span>
            )}
            {analysis.status === 'done' && bp && <span className="text-[11px] text-good">✓ {bp.quality}/100</span>}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-3 py-3">
          {view === 'dashboard' && (
            <Dashboard
              status={analysis.status}
              progress={analysis.progress}
              quality={bp?.quality ?? 0}
              error={analysis.error}
              hostname={host}
              analyzable={tabInfo.analyzable || !!bp}
              mode={mode}
              setMode={setMode}
              onAnalyze={() => void runAnalysis(mode, mode !== 'quick', true)}
              onGeneratePrompt={() => setView('prompt')}
              onViewBlueprint={() => setView('blueprint')}
            />
          )}
          {view === 'blueprint' && <BlueprintPage blueprint={bp} />}
          {view === 'prompt' && (
            <PromptPage
              blueprint={bp}
              onSavePrompt={handlePromptSave}
              savedPrompt={!!history.find((h) => h.blueprint.meta.analyzedAt === bp?.meta.analyzedAt)?.prompt}
            />
          )}
          {view === 'history' && (
            <HistoryPage
              entries={history}
              onRefresh={() => void refreshHistory()}
              onOpen={(id) => {
                const entry = history.find((e) => e.id === id);
                if (entry) {
                  analysis.openSnapshot(entry.blueprint);
                  setView('blueprint');
                }
              }}
              onPrompt={(id) => {
                const entry = history.find((e) => e.id === id);
                if (entry) {
                  analysis.openSnapshot(entry.blueprint);
                  setView('prompt');
                }
              }}
            />
          )}
          {view === 'compare' && (
            <ComparePage
              history={history}
              currentBlueprint={bp}
              status={analysis.status}
              run={(m, probe) => runAnalysis(m, probe, false)}
              onOpen={(id) => {
                const entry = history.find((e) => e.id === id);
                if (entry) {
                  analysis.openSnapshot(entry.blueprint);
                  setView('blueprint');
                }
              }}
            />
          )}
          {view === 'settings' && (
            <SettingsPage
              settings={settings}
              onChange={(s) => {
                setSettings(s);
                void saveSettings(s);
              }}
              onClearHistory={async () => {
                await clearHistory();
                await refreshHistory();
                savedUrlRef.current = null;
              }}
              historyCount={history.length}
            />
          )}
        </div>
      </main>

      {notification && (
        <div className="fixed bottom-3 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-good/25 bg-bg-2 px-3 py-1.5 text-[12px] text-good shadow-lg">
          {notification}
        </div>
      )}
    </div>
  );
}
