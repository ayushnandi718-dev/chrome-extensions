import { useState } from 'react';
import type { Report, Settings } from '../../../types';
import { buildContext, rewriteMeta } from '../../../ai/actions';
import { aiReady, requiresExternalProcessing } from '../../../ai/provider';
import { Badge, Card, SectionTitle } from './ui';

export function TitleMeta({
  report,
  settings,
  onHighlight
}: {
  report: Report;
  settings: Settings;
  onHighlight: (selector: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sentExternally, setSentExternally] = useState(false);

  const t = report.title;
  const m = report.meta;

  const runRewrite = async () => {
    if (!aiReady(settings)) {
      setError('AI is not configured. Add an API key in Settings > AI.');
      return;
    }
    setBusy(true);
    setError(null);
    setSuggestion(null);
    try {
      const res = await rewriteMeta(settings, buildContext(report));
      setSuggestion(res.text);
      setSentExternally(res.sentContentExternally);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Rewrite failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card id="section-title">
      <SectionTitle title="Title & Meta" sub="Snippets shown in search results" />
      <div className="space-y-3">
        <div className="rounded-xl bg-white/[0.04] border border-white/8 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-medium text-white/60">Title</span>
            <Badge tone={t.goodLength ? 'good' : 'warn'}>{t.length} chars</Badge>
          </div>
          <div className="text-[12.5px] leading-snug text-white/85 line-clamp-2">{t.raw || <span className="italic text-white/35">(missing)</span>}</div>
          <div className="mt-2 flex flex-wrap gap-1.5 text-[10.5px]">
            <span className="rounded-md bg-white/6 px-1.5 py-0.5 text-white/55">
              Keyword {t.keywordPresent ? '✓ present' : '✕ missing'}
            </span>
            <span className="rounded-md bg-white/6 px-1.5 py-0.5 text-white/55">CTR potential: {t.ctrPotential}</span>
            {t.selector && (
              <button
                type="button"
                onClick={() => onHighlight(t.selector!)}
                className="rounded-md border border-accent-500/30 bg-accent-500/10 px-1.5 py-0.5 text-accent-300 hover:bg-accent-500/20"
              >
                View on page
              </button>
            )}
          </div>
        </div>

        <div className="rounded-xl bg-white/[0.04] border border-white/8 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-medium text-white/60">Meta description</span>
            <Badge tone={m.status === 'good' ? 'good' : m.status === 'missing' ? 'bad' : 'warn'}>
              {m.status === 'missing' ? 'missing' : `${m.length} chars`}
            </Badge>
          </div>
          <div className="text-[12.5px] leading-snug text-white/85">
            {m.content || <span className="italic text-white/35">(missing)</span>}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5 text-[10.5px]">
            <span className="rounded-md bg-white/6 px-1.5 py-0.5 text-white/55">Keyword {m.keywordPresent ? '✓' : '✕'}</span>
            <span className="rounded-md bg-white/6 px-1.5 py-0.5 text-white/55">CTA {m.hasCta ? '✓' : '✕'}</span>
            {m.truncated && <span className="rounded-md bg-rose-500/15 px-1.5 py-0.5 text-rose-300">will truncate</span>}
            {m.selector && (
              <button
                type="button"
                onClick={() => onHighlight(m.selector!)}
                className="rounded-md border border-accent-500/30 bg-accent-500/10 px-1.5 py-0.5 text-accent-300 hover:bg-accent-500/20"
              >
                View on page
              </button>
            )}
          </div>
        </div>

        <div>
          <button type="button" onClick={runRewrite} disabled={busy} className="btn-accent w-full px-3 py-2 text-[12px]">
            {busy ? 'Improving meta description…' : 'Improve Meta Description'}
          </button>
          {requiresExternalProcessing(settings) && (
            <p className="mt-1 text-[10px] text-amber-300/70">
              AI may send the title and description to your configured provider. Enable AI in Settings to continue.
            </p>
          )}
          {error && <p className="mt-2 rounded-lg bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-300">{error}</p>}
          {suggestion && (
            <div className="mt-2 rounded-xl border border-accent-500/25 bg-accent-500/5 p-3">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-[10.5px] font-medium text-accent-300">AI suggestion {sentExternally && '(content sent to AI provider)'}</span>
                <button
                  type="button"
                  onClick={() => navigator.clipboard?.writeText(suggestion)}
                  className="rounded-md bg-white/8 px-1.5 py-0.5 text-[10px] text-white/70 hover:bg-white/12"
                >
                  Copy
                </button>
              </div>
              <div className="text-[12px] leading-relaxed text-white/85">{suggestion}</div>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
