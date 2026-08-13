import { useEffect, useState } from 'react';
import { Check, Download, FileText, Save, Wand2 } from 'lucide-react';
import type { AgentTarget, Blueprint, PromptMode } from '../../../shared/types';
import { AGENTS, PROMPT_MODES } from '../../../shared/constants';
import { generatePrompt } from '../lib/prompt';
import { downloadFile } from '../lib/format';
import { Badge, Button, CopyButton, Empty, Notice } from '../components/ui';
import { Markdown } from '../components/Markdown';

export function PromptPage({
  blueprint,
  onSavePrompt,
  savedPrompt
}: {
  blueprint: Blueprint | null;
  onSavePrompt: (prompt: string, target: AgentTarget, mode: PromptMode) => Promise<void>;
  savedPrompt?: boolean;
}) {
  const [target, setTarget] = useState<AgentTarget>('cursor');
  const [mode, setMode] = useState<PromptMode>('exact');
  const [prompt, setPrompt] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [preview, setPreview] = useState(true);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSaved(Boolean(savedPrompt));
  }, [savedPrompt]);

  useEffect(() => {
    if (editing && draft !== prompt && prompt) setDraft(prompt);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prompt]);

  if (!blueprint) {
    return (
      <Empty
        icon={<FileText className="h-5 w-5" />}
        title="No prompt yet"
        body="Analyze a website, then generate an implementation prompt for your favorite AI coding agent."
      />
    );
  }

  const generate = () => {
    const p = generatePrompt(blueprint, { target, mode });
    setPrompt(p);
    setDraft(p);
    setEditing(false);
    setPreview(true);
  };

  const finalText = editing ? draft : prompt ?? '';

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-xl border border-line bg-bg-1 p-3">
        <div className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-faint">
          Generate for
        </div>
        <div className="flex flex-wrap gap-1.5">
          {AGENTS.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => setTarget(a.id)}
              title={a.hint}
              className={`rounded-md border px-2 py-1 text-[11.5px] font-medium transition-colors ${
                target === a.id
                  ? 'border-accent/40 bg-accent-dim text-accent-hi'
                  : 'border-line bg-bg-2 text-muted hover:text-fg'
              }`}
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-line bg-bg-1 p-3">
        <div className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-faint">Prompt mode</div>
        <div className="grid grid-cols-1 gap-1">
          {PROMPT_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`flex items-start gap-2 rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                mode === m.id ? 'border-accent/40 bg-accent-dim/50' : 'border-line bg-bg-2 hover:border-line'
              }`}
            >
              <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${mode === m.id ? 'bg-accent' : 'bg-faint'}`} />
              <span>
                <span className="block text-[12px] font-medium text-fg">{m.label}</span>
                <span className="block text-[11px] text-faint">{m.blurb}</span>
              </span>
            </button>
          ))}
        </div>
      </div>

      <Button variant="primary" className="justify-center py-2" onClick={generate}>
        <Wand2 className="h-4 w-4" />
        {prompt ? 'Regenerate Prompt' : 'Generate Prompt'}
      </Button>

      {prompt && (
        <div className="overflow-hidden rounded-xl border border-line bg-bg-1">
          <div className="flex items-center justify-between border-b border-line px-3 py-2">
            <div className="flex items-center gap-2">
              <Badge tone="accent">Prompt quality: {blueprint.quality}/100</Badge>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setPreview(true)}
                  className={`rounded px-1.5 py-0.5 text-[11px] ${preview ? 'bg-bg-3 text-fg' : 'text-faint'}`}
                >
                  Preview
                </button>
                <button
                  type="button"
                  onClick={() => setPreview(false)}
                  className={`rounded px-1.5 py-0.5 text-[11px] ${!preview ? 'bg-bg-3 text-fg' : 'text-faint'}`}
                >
                  Markdown
                </button>
              </div>
              <button
                type="button"
                onClick={() => setEditing((e) => !e)}
                className="rounded px-1.5 py-0.5 text-[11px] text-faint hover:text-fg"
              >
                {editing ? 'Done editing' : 'Edit'}
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <CopyButton text={finalText} />
              <Button
                variant="ghost"
                title="Download .md"
                onClick={() => downloadFile(`webdna-${blueprint.meta.hostname}.md`, finalText)}
              >
                <Download className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                title="Save to history"
                onClick={async () => {
                  await onSavePrompt(finalText, target, mode);
                  setSaved(true);
                }}
              >
                {saved ? <Check className="h-3.5 w-3.5 text-good" /> : <Save className="h-3.5 w-3.5" />}
              </Button>
            </div>
          </div>
          <div className="max-h-[420px] overflow-y-auto p-3">
            {editing ? (
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                spellCheck={false}
                className="h-[360px] w-full resize-none rounded-lg border border-line bg-bg-0 p-2 font-mono text-[11.5px] leading-relaxed text-fg focus:border-accent/50 focus:outline-none"
              />
            ) : preview ? (
              <Markdown text={prompt} />
            ) : (
              <pre className="whitespace-pre-wrap break-words font-mono text-[11.5px] leading-relaxed text-fg">
                {prompt}
              </pre>
            )}
          </div>
        </div>
      )}

      {!prompt && (
        <Notice tone="info">
          The prompt captures the design system, components, responsive behavior, interactions, animations and
          asset strategy so an AI coding agent can rebuild the site.
        </Notice>
      )}
    </div>
  );
}
