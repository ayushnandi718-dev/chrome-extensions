import { useMemo, useState } from 'react';
import { GitCompareArrows, RefreshCw } from 'lucide-react';
import type { AnalysisMode, Blueprint, HistoryEntry } from '../../../shared/types';
import { compareBlueprints, generateFixPrompt } from '../lib/compare';
import { Badge, Button, CopyButton, Notice, Progress, SectionTitle, Segmented } from '../components/ui';
import { Markdown } from '../components/Markdown';

export function ComparePage({
  history,
  currentBlueprint,
  status,
  run,
  onOpen
}: {
  history: HistoryEntry[];
  currentBlueprint: Blueprint | null;
  status: 'idle' | 'running' | 'done' | 'error';
  run: (mode: AnalysisMode, probe: boolean) => Promise<void>;
  onOpen: (id: string) => void;
}) {
  const [refId, setRefId] = useState<string>('');
  const [fixPrompt, setFixPrompt] = useState<string | null>(null);
  const [mode, setMode] = useState<AnalysisMode>('deep');

  const refEntry = history.find((h) => h.id === refId);
  const result = useMemo(() => {
    if (!refEntry || !currentBlueprint) return null;
    return compareBlueprints(refEntry.blueprint, currentBlueprint);
  }, [refEntry, currentBlueprint]);

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-xl border border-line bg-bg-1 p-3">
        <div className="mb-2 text-[10.5px] font-semibold uppercase tracking-wider text-faint">
          Compare My Website
        </div>
        <div className="mb-2 text-[12px] text-muted">
          Pick a reference analysis, then analyze your current page.
        </div>
        {history.length === 0 ? (
          <Notice tone="info">
            No saved analyses yet. Analyze a reference site first, then compare your build.
          </Notice>
        ) : (
          <select
            value={refId}
            onChange={(e) => setRefId(e.target.value)}
            className="w-full rounded-lg border border-line bg-bg-0 px-2.5 py-2 text-[12.5px] text-fg focus:border-accent/50 focus:outline-none"
          >
            <option value="">Select reference analysis…</option>
            {history.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name} — {h.blueprint.meta.mode} · {h.blueprint.quality}%
              </option>
            ))}
          </select>
        )}
        <div className="mt-2 flex items-center gap-2">
          <Segmented
            options={[
              { id: 'quick', label: 'Quick' },
              { id: 'deep', label: 'Deep' },
              { id: 'pixel', label: 'Pixel' }
            ]}
            value={mode}
            onChange={(m) => {
              setMode(m);
              setFixPrompt(null);
            }}
          />
          <Button
            variant="primary"
            disabled={!refId || status === 'running'}
            onClick={() => {
              setFixPrompt(null);
              void run(mode, true);
            }}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {status === 'running' ? 'Analyzing…' : 'Analyze Current Page'}
          </Button>
        </div>
      </div>

      {status === 'running' && <Notice tone="info">Analyzing the current page…</Notice>}

      {currentBlueprint && refEntry && result && (
        <div className="flex flex-col gap-3">
          <div className="rounded-xl border border-line bg-bg-1 p-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[12px] text-faint">Visual similarity</div>
                <div className="text-[26px] font-semibold text-fg">{result.similarity}%</div>
              </div>
              <div className="text-right text-[11px] text-faint">
                <div className="text-accent-hi">Reference: {refEntry.name}</div>
                <div>Yours: {currentBlueprint.meta.hostname || 'current page'}</div>
              </div>
            </div>
            <div className="mt-2">
              <Progress value={result.similarity} />
            </div>
          </div>

          <div>
            <SectionTitle>Section scores</SectionTitle>
            <div className="grid grid-cols-2 gap-1.5">
              {Object.entries(result.sectionScore).map(([k, v]) => (
                <div
                  key={k}
                  className="flex items-center justify-between rounded-lg border border-line bg-bg-2 px-2.5 py-1.5 text-[12px]"
                >
                  <span className="text-muted">{k}</span>
                  <span className={v >= 80 ? 'text-good' : v >= 55 ? 'text-warn' : 'text-bad'}>{v}%</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <SectionTitle>Differences ({result.differences.length})</SectionTitle>
            <div className="space-y-1.5">
              {result.differences.map((d, i) => (
                <div
                  key={i}
                  className={`rounded-lg border px-2.5 py-2 text-[12px] leading-relaxed ${
                    d.severity === 'high'
                      ? 'border-bad/25 bg-bad/5 text-fg'
                      : d.severity === 'medium'
                        ? 'border-warn/25 bg-warn/5 text-fg'
                        : 'border-line bg-bg-2 text-muted'
                  }`}
                >
                  <Badge tone={d.severity === 'high' ? 'bad' : d.severity === 'medium' ? 'warn' : 'neutral'}>
                    {d.severity}
                  </Badge>{' '}
                  {d.message}
                </div>
              ))}
              {result.differences.length === 0 && <Notice tone="good">No measurable differences found. Nice!</Notice>}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="primary"
              className="flex-1 justify-center"
              onClick={() => setFixPrompt(generateFixPrompt(refEntry.blueprint, currentBlueprint, result))}
            >
              <GitCompareArrows className="h-4 w-4" />
              Generate Fix Prompt
            </Button>
            <Button variant="subtle" onClick={() => onOpen(refEntry.id)}>
              Open Reference
            </Button>
          </div>

          {fixPrompt && (
            <div className="overflow-hidden rounded-xl border border-line bg-bg-1">
              <div className="flex items-center justify-between border-b border-line px-3 py-2">
                <div className="text-[12px] font-semibold text-fg">Fix Prompt</div>
                <CopyButton text={fixPrompt} />
              </div>
              <div className="max-h-[360px] overflow-y-auto p-3">
                <Markdown text={fixPrompt} />
              </div>
            </div>
          )}
        </div>
      )}

      {!currentBlueprint && !result && (
        <Notice tone="info">
          Pick a reference from your saved analyses and analyze the current page to see a visual + structural
          comparison.
        </Notice>
      )}
    </div>
  );
}
