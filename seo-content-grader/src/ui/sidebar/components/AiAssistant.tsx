import { useState } from 'react';
import type { Report, Settings } from '../../../types';
import { askAboutPage, buildContext, improveIntro, suggestLinks } from '../../../ai/actions';
import { aiReady, requiresExternalProcessing } from '../../../ai/provider';
import { Card, SectionTitle } from './ui';

const QUICK = [
  'Why is my content score low?',
  'Improve my introduction',
  'Find content gaps',
  'Rewrite my meta description',
  'Suggest internal links'
];

export function AiAssistant({ report, settings }: { report: Report; settings: Settings }) {
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [output, setOutput] = useState<{ text: string; sentExternal: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const ready = aiReady(settings);

  const run = async (question: string) => {
    if (!ready) {
      setError('AI is not configured. Add an API key in Settings > AI.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const ctx = buildContext(report);
      let res;
      if (question === 'Improve my introduction') res = await improveIntro(settings, ctx);
      else if (question === 'Suggest internal links') res = await suggestLinks(settings, ctx);
      else if (question === 'Rewrite my meta description') {
        res = await askAboutPage(settings, ctx, 'Write a new meta description (120-155 chars) preserving the page meaning. Return only the text.');
      } else {
        res = await askAboutPage(settings, ctx, question);
      }
      setOutput({ text: res.text, sentExternal: res.sentContentExternally });
      if (question !== 'Improve my introduction' && question !== 'Suggest internal links') setInput('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'AI request failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card id="section-ai">
      <SectionTitle
        title="AI Assistant"
        sub={ready ? 'Uses your configured provider' : 'Disabled - configure in Settings'}
        right={
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${ready ? 'bg-emerald-500/15 text-emerald-300' : 'bg-white/8 text-white/40'}`}>
            {ready ? 'AI ready' : 'off'}
          </span>
        }
      />
      <div className="mb-2 flex flex-wrap gap-1.5">
        {QUICK.map((q) => (
          <button
            key={q}
            type="button"
            disabled={busy}
            onClick={() => run(q)}
            className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10.5px] text-white/65 hover:border-accent-500/40 hover:text-accent-300 disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (input.trim()) void run(input.trim());
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about this page..."
          className="w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-[12px] text-white placeholder:text-white/30 focus:border-accent-500/50 focus:outline-none"
          aria-label="Ask about this page"
        />
        <button type="submit" disabled={busy || !input.trim()} className="btn-accent shrink-0 px-3 text-[12px]">
          {busy ? '…' : 'Ask'}
        </button>
      </form>
      {requiresExternalProcessing(settings) && (
        <p className="mt-1.5 text-[10px] text-amber-300/70">
          AI is enabled — asking sends page text to your configured AI provider.
        </p>
      )}
      {error && <p className="mt-2 rounded-lg bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-300">{error}</p>}
      {output && (
        <div className="mt-2 rounded-xl border border-white/10 bg-white/[0.03] p-3">
          <div className="mb-1 text-[10px] text-white/35">
            AI response {output.sentExternal && '· content was sent to your AI provider'}
          </div>
          <div className="whitespace-pre-wrap text-[12px] leading-relaxed text-white/80">{output.text}</div>
        </div>
      )}
    </Card>
  );
}
