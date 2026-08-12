import { useState } from 'react';
import type { AiProviderId, Settings, Theme } from '../../../types';
import { clearAllData, clearHistory } from '../../../storage/store';
import { Card, SectionTitle, Tooltip } from '../components/ui';

const WEIGHT_LABELS: { key: keyof Settings['weights']; label: string }[] = [
  { key: 'content', label: 'Content Quality' },
  { key: 'onpage', label: 'On-Page SEO' },
  { key: 'keywords', label: 'Keyword Optimization' },
  { key: 'readability', label: 'Readability' },
  { key: 'technical', label: 'Technical SEO' },
  { key: 'links', label: 'Links & Media' }
];

const PROVIDER_DEFAULT_URLS: Record<AiProviderId, string> = {
  openai: 'https://api.openai.com/v1',
  anthropic: 'https://api.anthropic.com/v1',
  ollama: 'http://localhost:11434',
  opencode: 'http://127.0.0.1:4096',
  custom: ''
};

const SETUP_GUIDE: Record<AiProviderId, { title: string; steps: { text: string; code?: string }[] }> = {
  openai: {
    title: 'OpenAI',
    steps: [
      { text: 'Sign in at platform.openai.com.' },
      { text: 'Go to API keys → Create new secret key, then copy it.' },
      { text: 'Paste the key in the "API key" field above.' },
      { text: 'Keep "Use default endpoint" selected (https://api.openai.com/v1).' },
      { text: 'Click any AI button in the sidebar to test.' }
    ]
  },
  anthropic: {
    title: 'Anthropic',
    steps: [
      { text: 'Sign in at console.anthropic.com.' },
      { text: 'Go to API Keys → Create key, then copy it.' },
      { text: 'Paste the key in the "API key" field above.' },
      { text: 'Keep "Use default endpoint" selected (https://api.anthropic.com/v1).' },
      { text: 'Test with any AI button in the sidebar.' }
    ]
  },
  ollama: {
    title: 'Ollama (local)',
    steps: [
      { text: 'Install Ollama from ollama.com (no account needed).' },
      { text: 'Pull a model in a terminal:', code: 'ollama pull llama3.2' },
      { text: 'Make sure the server is running (default http://localhost:11434):', code: 'ollama serve' },
      { text: 'Type the model name (e.g. llama3.2) in the "Model" field above.' },
      { text: 'No API key required - everything stays on your machine.' }
    ]
  },
  opencode: {
    title: 'OpenCode (local)',
    steps: [
      { text: 'Install opencode:', code: 'npm i -g opencode-ai' },
      { text: 'Start the server (default http://127.0.0.1:4096):', code: 'opencode serve' },
      { text: 'Optional - secure it and paste that password in the "API key" field:', code: 'OPENCODE_SERVER_PASSWORD=mypass opencode serve' },
      { text: 'Leave the model empty for opencode\u2019s default, or type one (e.g. big-pickle).' },
      { text: 'No cloud account needed - models run through your opencode setup.' }
    ]
  },
  custom: {
    title: 'Custom (OpenAI-compatible)',
    steps: [
      { text: 'Any endpoint exposing /chat/completions works (Groq, OpenRouter, LM Studio\u2026).' },
      { text: 'Paste the base URL (usually ends in /v1) in "Base URL" above.' },
      { text: 'Type the model name in "Custom model" above.' },
      { text: 'Add an API key only if the endpoint requires one.' },
      { text: 'Test with any AI button in the sidebar.' }
    ]
  }
};

const DEVELOPER = {
  name: 'Ayush Nandi',
  email: 'ayushnandi718@gmail.com',
  instagram: 'https://instagram.com/rva.creates/',
  linkedin: 'https://www.linkedin.com/in/ayush-nandi-apdj-india/',
  portfolio: 'https://ayushapd.dpdns.org'
};

export function SettingsView({
  settings,
  onChange
}: {
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
}) {
  const [aiVisible, setAiVisible] = useState(false);
  const [guideProvider, setGuideProvider] = useState<AiProviderId>('opencode');
  const [confirmClear, setConfirmClear] = useState<'history' | 'all' | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const setWeights = (key: keyof Settings['weights'], value: number) => {
    onChange({ weights: { ...settings.weights, [key]: value } });
  };

  const setAi = (patch: Partial<Settings['ai']>) => {
    onChange({ ai: { ...settings.ai, ...patch } });
  };

  const doClear = async (what: 'history' | 'all') => {
    if (what === 'history') await clearHistory();
    else await clearAllData();
    setConfirmClear(null);
    setMsg(what === 'history' ? 'Analysis history cleared.' : 'All stored data cleared.');
    setTimeout(() => setMsg(null), 2500);
  };

  const requestClear = (what: 'history' | 'all') => {
    setConfirmClear(confirmClear === what ? null : what);
  };

  return (
    <div className="space-y-3 pb-6">
      <Card>
        <SectionTitle title="Analysis" sub="Defaults applied when a page is analyzed" />
        <label className="block">
          <span className="text-[11px] font-medium text-white/60">Target keyword</span>
          <input
            value={settings.keyword}
            onChange={(e) => onChange({ keyword: e.target.value })}
            placeholder="e.g. best running shoes"
            className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-[12px] text-white placeholder:text-white/30 focus:border-accent-500/50 focus:outline-none"
          />
        </label>
        <label className="mt-3 flex items-center gap-2 text-[12px] text-white/75">
          <input
            type="checkbox"
            checked={settings.autoAnalyze}
            onChange={(e) => onChange({ autoAnalyze: e.target.checked })}
            className="accent-accent-500"
          />
          Analyze automatically when the sidebar opens
        </label>
        <div className="mt-4">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-white/60">
            Score weights
            <Tooltip label="Weighted average used for the overall score">
              <span className="cursor-help text-white/30">ⓘ</span>
            </Tooltip>
          </div>
          <div className="space-y-2">
            {WEIGHT_LABELS.map((w) => (
              <div key={w.key}>
                <div className="flex justify-between text-[10.5px] text-white/55">
                  <span>{w.label}</span>
                  <span>{settings.weights[w.key]}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={40}
                  step={1}
                  value={settings.weights[w.key]}
                  onChange={(e) => setWeights(w.key, parseInt(e.target.value, 10))}
                  className="w-full"
                />
              </div>
            ))}
          </div>
        </div>
      </Card>

      <Card>
        <SectionTitle title="AI" sub="Bring your own provider & key - nothing is hard-coded" />
        <label className="flex items-center gap-2 text-[12px] text-white/75">
          <input
            type="checkbox"
            checked={settings.ai.enabled}
            onChange={(e) => setAi({ enabled: e.target.checked })}
            className="accent-accent-500"
          />
          Enable AI analysis
        </label>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <label className="block">
            <span className="text-[11px] text-white/60">Provider</span>
            <select
              value={settings.ai.provider}
              onChange={(e) => {
                const p = e.target.value as AiProviderId;
                setAi({ provider: p, baseUrl: PROVIDER_DEFAULT_URLS[p] });
              }}
              className="mt-1 w-full rounded-lg border border-white/10 bg-ink-850 px-2 py-1.5 text-[12px] text-white"
            >
              <option value="openai">OpenAI</option>
              <option value="anthropic">Anthropic</option>
              <option value="ollama">Ollama (local)</option>
              <option value="opencode">OpenCode (local)</option>
              <option value="custom">Custom (OpenAI-compatible)</option>
            </select>
          </label>
          <label className="block">
            <span className="text-[11px] text-white/60">Model</span>
            <input
              value={settings.ai.provider === 'opencode' ? settings.ai.customModel : settings.ai.model}
              onChange={(e) => setAi(settings.ai.provider === 'opencode' ? { customModel: e.target.value } : { model: e.target.value })}
              placeholder={settings.ai.provider === 'opencode' ? 'empty = server default' : 'gpt-4o-mini'}
              className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1.5 text-[12px] text-white"
            />
          </label>
        </div>
        {settings.ai.provider === 'custom' && (
          <div className="mt-2 grid grid-cols-2 gap-2">
            <label className="block">
              <span className="text-[11px] text-white/60">Base URL</span>
              <input
                value={settings.ai.customBaseUrl}
                onChange={(e) => setAi({ customBaseUrl: e.target.value })}
                placeholder="https://your-endpoint.com/v1"
                className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1.5 text-[12px] text-white"
              />
            </label>
            <label className="block">
              <span className="text-[11px] text-white/60">Custom model</span>
              <input
                value={settings.ai.customModel}
                onChange={(e) => setAi({ customModel: e.target.value })}
                placeholder="model-name"
                className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1.5 text-[12px] text-white"
              />
            </label>
          </div>
        )}
        {settings.ai.provider === 'opencode' && (
          <div className="mt-2">
            <label className="block">
              <span className="text-[11px] text-white/60">Server URL (opencode serve)</span>
              <input
                value={settings.ai.baseUrl}
                onChange={(e) => setAi({ baseUrl: e.target.value })}
                placeholder="http://127.0.0.1:4096"
                className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-[12px] text-white placeholder:text-white/25 focus:border-accent-500/50 focus:outline-none"
              />
            </label>
            <p className="mt-1 text-[10px] text-white/35">
              Start the server first: <code className="text-accent-300">opencode serve</code> (default port 4096)
            </p>
          </div>
        )}
        {settings.ai.provider !== 'ollama' && (
          <label className="mt-2 block">
            <span className="text-[11px] text-white/60">
              {settings.ai.provider === 'opencode'
                ? 'API key (server password) - only if OPENCODE_SERVER_PASSWORD is set'
                : 'API key (stored locally, never bundled)'}
            </span>
            <input
              type={aiVisible ? 'text' : 'password'}
              value={settings.ai.apiKey}
              onChange={(e) => setAi({ apiKey: e.target.value })}
              placeholder={settings.ai.provider === 'opencode' ? 'leave empty if unset' : 'sk-...'}
              className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-[12px] text-white placeholder:text-white/25 focus:border-accent-500/50 focus:outline-none"
            />
          </label>
        )}
        {settings.ai.provider !== 'ollama' && (
          <button
            type="button"
            onClick={() =>
              settings.ai.provider === 'opencode'
                ? setAi({ baseUrl: 'http://127.0.0.1:4096' })
                : settings.ai.provider === 'anthropic'
                  ? setAi({ baseUrl: 'https://api.anthropic.com/v1', model: 'claude-sonnet-4-20250514' })
                  : setAi({ baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' })
            }
            className="btn-ghost mt-1 px-2 py-1 text-[10.5px]"
          >
            Use default endpoint
          </button>
        )}
        <label className="mt-2 flex items-center gap-2 text-[11.5px] text-white/60">
          <input
            type="checkbox"
            checked={settings.ai.sendContent}
            onChange={(e) => setAi({ sendContent: e.target.checked })}
            className="accent-accent-500"
          />
          Allow sending page content to the AI provider when asked
        </label>
        <p className="mt-2 text-[10px] text-white/30">
          API keys are stored in chrome.storage.local only and are never bundled into the extension.
        </p>
      </Card>

      <Card>
        <SectionTitle title="Setup Guide" sub="Pick a provider below for step-by-step setup" />
        <div className="mb-2.5 flex flex-wrap gap-1">
          {(Object.keys(SETUP_GUIDE) as AiProviderId[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setGuideProvider(p)}
              className={`rounded-full border px-2 py-0.5 text-[10px] font-medium capitalize ${guideProvider === p ? 'border-accent-500/60 bg-accent-500/15 text-accent-300' : 'border-white/10 bg-white/[0.04] text-white/50 hover:text-white/80'}`}
            >
              {SETUP_GUIDE[p].title}
            </button>
          ))}
        </div>
        <ol className="space-y-2">
          {SETUP_GUIDE[guideProvider].steps.map((step, i) => (
            <li key={i} className="flex gap-2 text-[11.5px] leading-snug text-white/70">
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-accent-500/15 text-[9.5px] font-semibold text-accent-300">
                {i + 1}
              </span>
              <div className="min-w-0">
                <span>{step.text}</span>
                {step.code && (
                  <code className="mt-1 block overflow-x-auto rounded-lg border border-white/10 bg-ink-900 px-2 py-1.5 font-mono text-[10.5px] text-accent-300">
                    {step.code}
                  </code>
                )}
              </div>
            </li>
          ))}
        </ol>
      </Card>

      <Card>
        <SectionTitle title="Appearance" />
        <div className="grid grid-cols-3 gap-1.5">
          {(['dark', 'light', 'system'] as Theme[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => onChange({ theme: t })}
              className={`rounded-lg border px-2 py-1.5 text-[11.5px] capitalize ${settings.theme === t ? 'border-accent-500/60 bg-accent-500/10 text-accent-300' : 'border-white/10 bg-white/[0.04] text-white/55'}`}
            >
              {t}
            </button>
          ))}
        </div>
      </Card>

      <Card>
        <SectionTitle title="Privacy" sub="Local-first by default" />
        <div className="space-y-2 text-[12px] text-white/75">
          <div className="flex items-center justify-between">
            <span>Local-only analysis (page never leaves the device)</span>
            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">Always on</span>
          </div>
          <div className="flex items-center justify-between">
            <span>AI processing (sends text to your provider)</span>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${settings.ai.enabled ? 'bg-amber-500/15 text-amber-300' : 'bg-white/8 text-white/40'}`}>
              {settings.ai.enabled ? 'enabled' : 'disabled'}
            </span>
          </div>
          <p className="text-[10.5px] text-white/40">
            The extension never collects browsing history, injects tracking scripts, or sends content anywhere unless you enable AI and trigger it.
          </p>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => requestClear('history')}
            className="btn-ghost px-3 py-1.5 text-[11px]"
          >
            Clear analysis history
          </button>
          <button
            type="button"
            onClick={() => requestClear('all')}
            className="btn-ghost px-3 py-1.5 text-[11px] text-rose-300"
          >
            Clear stored data
          </button>
        </div>
        {confirmClear && (
          <div className="mt-2 rounded-lg border border-rose-500/25 bg-rose-500/10 p-2.5 text-[11.5px] text-rose-200">
            {confirmClear === 'history' ? 'Delete all saved analyses?' : 'Delete ALL stored data (settings, AI key, history)?'}
            <div className="mt-1.5 flex gap-2">
              <button type="button" onClick={() => doClear(confirmClear)} className="btn-accent px-2.5 py-1 text-[11px]">
                Confirm
              </button>
              <button type="button" onClick={() => setConfirmClear(null)} className="btn-ghost px-2.5 py-1 text-[11px]">
                Cancel
              </button>
            </div>
          </div>
        )}
        {msg && <p className="mt-2 text-[11px] text-emerald-300">{msg}</p>}
      </Card>

      <Card>
        <SectionTitle title="Developer" sub="Built with care" />
        <div className="space-y-1.5 text-[12px]">
          <div className="flex items-center justify-between">
            <span className="text-white/60">Developer</span>
            <span className="text-white/85">{DEVELOPER.name}</span>
          </div>
          {DEVELOPER.email && (
            <div className="flex items-center justify-between">
              <span className="text-white/60">Email</span>
              <a href={`mailto:${DEVELOPER.email}`} className="text-accent-300 hover:underline">
                {DEVELOPER.email}
              </a>
            </div>
          )}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {DEVELOPER.instagram && (
              <a
                href={DEVELOPER.instagram}
                target="_blank"
                rel="noreferrer"
                className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 text-[10.5px] text-white/70 hover:border-accent-500/40 hover:text-accent-300"
              >
                Instagram
              </a>
            )}
            {DEVELOPER.linkedin && (
              <a
                href={DEVELOPER.linkedin}
                target="_blank"
                rel="noreferrer"
                className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 text-[10.5px] text-white/70 hover:border-accent-500/40 hover:text-accent-300"
              >
                LinkedIn
              </a>
            )}
            {DEVELOPER.portfolio && (
              <a
                href={DEVELOPER.portfolio}
                target="_blank"
                rel="noreferrer"
                className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 text-[10.5px] text-white/70 hover:border-accent-500/40 hover:text-accent-300"
              >
                Portfolio
              </a>
            )}
          </div>
          <p className="pt-1 text-[10px] text-white/30">
            SEO Content Grader v0.1.0 - a local-first SEO analyzer.
          </p>
        </div>
      </Card>
    </div>
  );
}
