import { useState } from 'react';
import { ShieldCheck, Trash2 } from 'lucide-react';
import type { AnalysisMode } from '../../../shared/types';
import { MODE_LABEL } from '../../../shared/constants';
import { Button, Notice, SectionTitle, Segmented } from '../components/ui';
import type { Settings } from '../lib/storage';

export function SettingsPage({
  settings,
  onChange,
  onClearHistory,
  historyCount
}: {
  settings: Settings;
  onChange: (s: Settings) => void;
  onClearHistory: () => Promise<void>;
  historyCount: number;
}) {
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl border border-line bg-bg-1 p-3">
        <SectionTitle>Default analysis mode</SectionTitle>
        <Segmented<AnalysisMode>
          options={[
            { id: 'quick', label: 'Quick' },
            { id: 'deep', label: 'Deep' },
            { id: 'pixel', label: 'Pixel' }
          ]}
          value={settings.defaultMode}
          onChange={(m) => onChange({ ...settings, defaultMode: m })}
        />
        <p className="mt-2 text-[11.5px] text-faint">
          {settings.defaultMode === 'quick' && 'Fast structural + design-system scan (no responsive probing).'}
          {settings.defaultMode === 'deep' &&
            'DOM, styles, assets, interactions, animations, tech + responsive probing at tablet and mobile widths.'}
          {settings.defaultMode === 'pixel' && 'Deep plus a second full visual pass for maximum fidelity.'}
        </p>
      </div>

      <div className="rounded-xl border border-line bg-bg-1 p-3">
        <SectionTitle>Privacy & data</SectionTitle>
        <div className="space-y-2 text-[12px] text-muted">
          <div className="flex gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-good" />
            <span>
              WebDNA only analyzes publicly visible content. It never reads passwords, cookies, tokens, form
              values or private fields.
            </span>
          </div>
          <div className="flex gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-good" />
            <span>
              All analysis runs locally. No code or screenshot leaves your browser, and no API keys are used.
            </span>
          </div>
          <div className="flex gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-good" />
            <span>
              Saved history lives only in this browser's extension storage and can be cleared anytime.
            </span>
          </div>
          <div className="font-mono text-[10.5px] text-faint">
            permissions: activeTab · scripting · storage · sidePanel
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-line bg-bg-1 p-3">
        <SectionTitle>History ({historyCount})</SectionTitle>
        {confirmClear ? (
          <div className="flex items-center gap-2">
            <span className="text-[12px] text-warn">Delete all saved analyses?</span>
            <Button
              variant="danger"
              onClick={async () => {
                await onClearHistory();
                setConfirmClear(false);
              }}
            >
              Yes, clear
            </Button>
            <Button variant="ghost" onClick={() => setConfirmClear(false)}>
              Cancel
            </Button>
          </div>
        ) : (
          <Button variant="danger" disabled={historyCount === 0} onClick={() => setConfirmClear(true)}>
            <Trash2 className="h-3.5 w-3.5" />
            Clear history
          </Button>
        )}
      </div>

      <div className="rounded-xl border border-line bg-bg-1 p-3">
        <SectionTitle>About</SectionTitle>
        <div className="text-[12px] text-muted">
          <p>
            <strong className="text-fg">WebDNA</strong> — reverse-engineer any website into an AI-ready
            development blueprint.
          </p>
          <p className="mt-1">
            Mode: {MODE_LABEL[settings.defaultMode]} · Open with{' '}
            <kbd className="rounded bg-bg-3 px-1 font-mono text-[10.5px] text-fg">Ctrl/⌘ Shift D</kbd>
          </p>
          <p className="mt-1 text-faint">v0.1.0 · Manifest V3 · Chrome / Edge / Firefox</p>
        </div>
        <div className="mt-2">
          <Notice tone="warn">
            Icon: DNA helix (Vecteezy). Confirm the license if you plan to distribute the extension publicly.
          </Notice>
        </div>
      </div>
    </div>
  );
}
