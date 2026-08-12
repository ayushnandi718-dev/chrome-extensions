import { useState } from 'react';
import { useReport } from './hooks/useReport';
import { Dashboard } from './components/Dashboard';
import { SettingsView } from './components/SettingsView';
import { HistoryView } from './components/HistoryView';
import { ExportView } from './components/ExportView';
import { EmptyState, Skeleton, useTheme } from './components/ui';

type View = 'dashboard' | 'settings' | 'history' | 'export';

export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffb85c" />
          <stop offset="1" stopColor="#f07f0f" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="30" height="30" rx="8" fill="url(#lg)" />
      <path
        d="M9 21V11l4 5 3-6 3 6 4-5v10h-3v-5l-1 1.5-3-5.5-3 5.5-1-1.5v5H9z"
        fill="#160e04"
      />
    </svg>
  );
}

export default function App() {
  const { settings, report, state, keyword, run, setKeyword, updateSettings } = useReport();
  const [view, setView] = useState<View>('dashboard');
  const [collapsed, setCollapsed] = useState(false);

  useTheme(settings?.theme ?? 'dark');

  const analyzing = state.status === 'analyzing';

  const highlight = async (selector: string) => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return;
    await chrome.tabs.sendMessage(tab.id, { type: 'SEO_HIGHLIGHT', selector }).catch(() => {});
    setCollapsed(true);
    setTimeout(() => setCollapsed(false), 2600);
  };

  if (!settings) {
    return (
      <div className="p-4">
        <Skeleton lines={6} />
      </div>
    );
  }

  return (
    <div className="mx-auto flex h-screen max-w-[440px] flex-col">
      <header className="flex items-center gap-2 border-b border-white/8 px-3 py-2.5">
        <Logo />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h1 className="truncate text-[13px] font-bold tracking-tight text-white">SEO Content Grader</h1>
            {analyzing && <span className="size-1.5 shrink-0 animate-ping rounded-full bg-accent-500" />}
          </div>
          <div className="truncate text-[10px] text-white/40">{report ? report.domain : 'no analysis'}</div>
        </div>
        <div className="flex items-center gap-1">
          <IconBtn
            label={analyzing ? 'Analyzing…' : 'Analyze / refresh'}
            onClick={() => {
              if (!analyzing) void run(keyword);
            }}
            disabled={analyzing}
          >
            <RefreshIcon spin={analyzing} />
          </IconBtn>
          <IconBtn label="Settings" onClick={() => setView(view === 'settings' ? 'dashboard' : 'settings')}>
            <GearIcon />
          </IconBtn>
          <IconBtn label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsed(!collapsed)}>
            {collapsed ? <ExpandIcon /> : <CollapseIcon />}
          </IconBtn>
        </div>
      </header>

      {collapsed ? (
        <div className="flex flex-1 items-center justify-center px-4 text-center">
          <div className="text-[11.5px] text-white/45">
            Sidebar collapsed — the highlighted element is visible on the page. Click the expand button to reopen.
          </div>
        </div>
      ) : (
        <>
          <nav className="flex gap-1 border-b border-white/8 px-3 py-1.5">
            {(
              [
                ['dashboard', 'Dashboard'],
                ['history', 'History'],
                ['export', 'Export']
              ] as [View, string][]
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium ${view === v ? 'bg-accent-500/15 text-accent-300' : 'text-white/45 hover:text-white/75'}`}
              >
                {label}
              </button>
            ))}
          </nav>

          <main className="flex-1 overflow-y-auto px-3 scroll-smooth" style={{ scrollBehavior: 'smooth' }}>
            {view === 'settings' && <SettingsView settings={settings} onChange={updateSettings} />}
            {view === 'history' && <HistoryView currentUrl={report?.url} />}
            {view === 'export' && (report ? <ExportView report={report} /> : <EmptyState title="No analysis yet" body="Analyze a page before exporting." />)}

            {view === 'dashboard' && (
              <>
                <KeywordBar keyword={keyword} setKeyword={setKeyword} onAnalyze={() => void run(keyword)} disabled={analyzing} />

                {analyzing && <AnalyzingState progress={state.progress} stage={state.stage} />}

                {state.status === 'idle' && !report && <InitialState />}

                {state.status === 'unsupported' && (
                  <UnsupportedState message={state.message} onRetry={() => void run(keyword)} />
                )}
                {state.status === 'error' && (
                  <ErrorState message={state.message} onRetry={() => void run(keyword)} />
                )}

                {report && <Dashboard report={report} settings={settings} onHighlight={highlight} highlightAutoReturn />}
              </>
            )}
          </main>

          <footer className="border-t border-white/8 px-3 py-2 text-center text-[9.5px] text-white/25">
            Heuristic analysis · no page content leaves your device unless AI is enabled
          </footer>
        </>
      )}
    </div>
  );
}

function IconBtn({
  children,
  label,
  onClick,
  disabled
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="flex size-7 items-center justify-center rounded-lg text-white/55 hover:bg-white/8 hover:text-white disabled:opacity-40"
    >
      {children}
    </button>
  );
}

function RefreshIcon({ spin }: { spin: boolean }) {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={spin ? 'animate-spin' : ''}>
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <path d="M21 3v6h-6" />
    </svg>
  );
}

function GearIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}

function CollapseIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21V3l-6 6M15 3v18l6-6" />
    </svg>
  );
}

function ExpandIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 3v18l6-6M9 21V3L3 9" />
    </svg>
  );
}

function KeywordBar({
  keyword,
  setKeyword,
  onAnalyze,
  disabled
}: {
  keyword: string;
  setKeyword: (v: string) => void;
  onAnalyze: () => void;
  disabled: boolean;
}) {
  return (
    <form
      className="sticky top-0 z-10 flex gap-2 bg-ink-950/95 py-2 backdrop-blur"
      onSubmit={(e) => {
        e.preventDefault();
        if (!disabled) onAnalyze();
      }}
    >
      <div className="relative flex-1">
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="Target keyword"
          aria-label="Target keyword"
          className="w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-[12px] text-white placeholder:text-white/30 focus:border-accent-500/50 focus:outline-none"
        />
      </div>
      <button type="submit" disabled={disabled} className="btn-accent px-3.5 text-[12px]">
        {disabled ? 'Analyzing' : 'Analyze'}
      </button>
    </form>
  );
}

function AnalyzingState({ progress, stage }: { progress: number; stage: string }) {
  return (
    <div className="glass mt-3 p-4" role="status" aria-live="polite">
      <div className="mb-1.5 flex items-center justify-between text-[11px]">
        <span className="font-medium text-white/80">{stage}</span>
        <span className="text-white/40">{progress}%</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/8">
        <div className="h-full rounded-full bg-accent-500 transition-all duration-300" style={{ width: `${progress}%` }} />
      </div>
      <div className="mt-2 text-[10px] text-white/35">Analyzing page locally…</div>
    </div>
  );
}

function InitialState() {
  return (
    <div className="mt-3">
      <EmptyState
        icon="📊"
        title="Ready to analyze"
        body="Enter a target keyword (optional) and click Analyze. Everything runs locally on this page."
      />
    </div>
  );
}

function UnsupportedState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="mt-3">
      <EmptyState
        icon="🚫"
        title="This page can't be analyzed"
        body={message || 'The website restricts extension access or does not expose enough content for analysis.'}
      />
      <button type="button" onClick={onRetry} className="btn-ghost mx-auto mt-3 block px-4 py-1.5 text-[11.5px]">
        Try again
      </button>
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="mt-3">
      <EmptyState icon="⚠️" title="Analysis failed" body={message} />
      <button type="button" onClick={onRetry} className="btn-ghost mx-auto mt-3 block px-4 py-1.5 text-[11.5px]">
        Retry
      </button>
    </div>
  );
}
