import { ScanSearch, ShieldCheck } from 'lucide-react';
import type { AnalysisMode, AnalysisProgress } from '../../../shared/types';
import { MODE_LABEL } from '../../../shared/constants';
import { Badge, Button, CheckLine, Notice, Progress, QualityRing, Segmented } from '../components/ui';

export function Dashboard({
  status,
  progress,
  quality,
  error,
  hostname,
  analyzable,
  mode,
  setMode,
  onAnalyze,
  onGeneratePrompt,
  onViewBlueprint
}: {
  status: 'idle' | 'running' | 'done' | 'error';
  progress: AnalysisProgress | null;
  quality: number;
  error: string | null;
  hostname: string;
  analyzable: boolean;
  mode: AnalysisMode;
  setMode: (m: AnalysisMode) => void;
  onAnalyze: () => void;
  onGeneratePrompt: () => void;
  onViewBlueprint: () => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      {status === 'idle' && (
        <div className="flex flex-col items-center gap-3 pt-8 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-bg-2 shadow-[0_0_30px_rgba(109,123,255,0.15)]">
            <ScanSearch className="h-6 w-6 text-accent" />
          </div>
          <div>
            <div className="text-[17px] font-semibold text-fg">Reverse-engineer any website</div>
            <div className="mx-auto mt-1 max-w-[260px] text-[12.5px] leading-relaxed text-faint">
              Turn the page you're viewing into an AI-ready development blueprint.
            </div>
          </div>
          <div className="flex flex-col items-center gap-2 pt-2">
            <Segmented
              options={[
                { id: 'quick', label: 'Quick' },
                { id: 'deep', label: 'Deep' },
                { id: 'pixel', label: 'Pixel' }
              ]}
              value={mode}
              onChange={setMode}
            />
            <Button variant="primary" disabled={!analyzable} onClick={onAnalyze} className="px-5 py-2 text-[13.5px]">
              <ScanSearch className="h-4 w-4" />
              Analyze Current Website
            </Button>
            {!analyzable && (
              <Notice tone="warn">
                No website tab found. Open or switch to a regular website (http/https) and this button will
                enable automatically.
              </Notice>
            )}
            <div className="mt-1 flex items-center gap-1.5 text-[11px] text-faint">
              <ShieldCheck className="h-3.5 w-3.5 text-good" />
              Analyzes publicly visible content only. No passwords, forms or private data.
            </div>
          </div>
        </div>
      )}

      {status === 'running' && progress && <Running progress={progress} />}

      {status === 'done' && (
        <div className="flex flex-col gap-3 pt-4">
          <div className="flex items-center justify-between rounded-xl border border-line bg-bg-1 p-3">
            <div className="min-w-0">
              <div className="truncate text-[13.5px] font-semibold text-fg">{hostname}</div>
              <div className="text-[11.5px] text-faint">
                Analysis complete · {MODE_LABEL[mode]}
              </div>
            </div>
            <QualityRing score={quality} />
          </div>
          <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-line bg-bg-1 p-3">
            <CheckLine label="Structure" done />
            <CheckLine label="Visual Design" done />
            <CheckLine label="Components" done />
            <CheckLine label="Typography" done />
            <CheckLine label="Assets" done />
            <CheckLine label="Responsive" done />
            <CheckLine label="Interactions" done />
            <CheckLine label="Animations" done />
          </div>
          <div className="flex flex-col gap-1.5">
            <Button variant="primary" onClick={onGeneratePrompt} className="justify-center py-2">
              Generate AI Prompt
            </Button>
            <Button variant="subtle" onClick={onViewBlueprint} className="justify-center">
              View Website Blueprint
            </Button>
          </div>
          <div className="flex gap-1.5">
            <Badge tone="neutral">{MODE_LABEL[mode]} mode</Badge>
            <Badge tone="neutral">quality {quality}/100</Badge>
          </div>
        </div>
      )}

      {status === 'error' && (
        <div className="flex flex-col gap-3 pt-4">
          <Notice tone="error">{error ?? 'Analysis failed.'}</Notice>
          <Button onClick={onAnalyze} className="justify-center">
            Try Again
          </Button>
        </div>
      )}
    </div>
  );
}

function Running({ progress }: { progress: AnalysisProgress }) {
  const done = progress.step;
  return (
    <div className="flex flex-col gap-3 pt-4">
      <div className="mb-1 flex justify-between text-[12px]">
        <span className="truncate pr-2 text-fg">{progress.label}</span>
        <span className="shrink-0 text-faint">
          {progress.step}/{progress.total}
        </span>
      </div>
      <Progress value={progress.pct} />
      <div className="rounded-xl border border-line bg-bg-1 p-3">
        <CheckLine label="Capturing page" done={done >= 1} />
        <div className="my-1.5" />
        <CheckLine label="Inspecting DOM" done={done >= 2} />
        <div className="my-1.5" />
        <CheckLine label="Detecting components" done={done >= 3} />
        <div className="my-1.5" />
        <CheckLine label="Extracting styles" done={done >= 4} />
        <div className="my-1.5" />
        <CheckLine label="Building design system" done={done >= 11} />
      </div>
    </div>
  );
}
