import type { AiProviderId, Settings } from '../types';

export interface AiRequest {
  system?: string;
  user: string;
}

export interface AiProvider {
  readonly id: AiProviderId;
  readonly label: string;
  readonly model: string;
  generate(request: AiRequest): Promise<string>;
}

export class OpenAICompatibleProvider implements AiProvider {
  readonly id: AiProviderId;
  readonly label: string;
  readonly model: string;
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(cfg: Settings, kind: 'openai' | 'custom') {
    this.id = kind;
    this.label = kind === 'openai' ? 'OpenAI-compatible' : 'Custom endpoint';
    this.model = kind === 'openai' ? cfg.ai.model : cfg.ai.customModel;
    this.baseUrl = kind === 'openai' ? cfg.ai.baseUrl : cfg.ai.customBaseUrl;
    this.apiKey = cfg.ai.apiKey;
  }

  async generate(request: AiRequest): Promise<string> {
    const res = await fetch(`${this.baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {})
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          ...(request.system ? [{ role: 'system', content: request.system }] : []),
          { role: 'user', content: request.user }
        ],
        temperature: 0.4,
        max_tokens: 500
      })
    });
    if (!res.ok) {
      throw new Error(`AI request failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
    }
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const out = data.choices?.[0]?.message?.content;
    if (!out) throw new Error('AI returned no content.');
    return out.trim();
  }
}

export class AnthropicProvider implements AiProvider {
  readonly id = 'anthropic' as const;
  readonly label = 'Anthropic';
  readonly model: string;
  private readonly apiKey: string;

  constructor(cfg: Settings) {
    this.model = cfg.ai.model;
    this.apiKey = cfg.ai.apiKey;
  }

  async generate(request: AiRequest): Promise<string> {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: 500,
        system: request.system ?? 'You are an SEO content expert.',
        messages: [{ role: 'user', content: request.user }]
      })
    });
    if (!res.ok) {
      throw new Error(`Anthropic request failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
    }
    const data = (await res.json()) as {
      content?: { type: string; text?: string }[];
    };
    const out = data.content?.filter((b) => b.type === 'text').map((b) => b.text ?? '').join(' ');
    if (!out) throw new Error('Anthropic returned no content.');
    return out.trim();
  }
}

export class OllamaProvider implements AiProvider {
  readonly id = 'ollama' as const;
  readonly label = 'Ollama (local)';
  readonly model: string;
  private readonly baseUrl: string;

  constructor(cfg: Settings) {
    this.model = cfg.ai.model;
    this.baseUrl = cfg.ai.baseUrl || 'http://localhost:11434';
  }

  async generate(request: AiRequest): Promise<string> {
    const res = await fetch(`${this.baseUrl.replace(/\/$/, '')}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.model,
        messages: [
          ...(request.system ? [{ role: 'system', content: request.system }] : []),
          { role: 'user', content: request.user }
        ],
        stream: false
      })
    });
    if (!res.ok) throw new Error(`Ollama request failed (${res.status}).`);
    const data = (await res.json()) as { message?: { content?: string } };
    const out = data.message?.content;
    if (!out) throw new Error('Ollama returned no content.');
    return out.trim();
  }
}

const OPENCODE_DEFAULT_BASE = 'http://127.0.0.1:4096';
const CLOUD_DEFAULT_BASES = new Set(['https://api.openai.com/v1', 'https://api.anthropic.com/v1']);

export class OpenCodeProvider implements AiProvider {
  readonly id = 'opencode' as const;
  readonly label = 'OpenCode (local)';
  readonly model: string;
  private readonly baseUrl: string;
  private readonly password: string;

  constructor(cfg: Settings) {
    this.model = cfg.ai.customModel;
    const raw = cfg.ai.baseUrl.trim().replace(/\/+$/, '');
    this.baseUrl = raw && !CLOUD_DEFAULT_BASES.has(raw) ? raw : OPENCODE_DEFAULT_BASE;
    this.password = cfg.ai.apiKey;
  }

  async generate(request: AiRequest): Promise<string> {
    try {
      const base = this.baseUrl;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (this.password) {
        headers.Authorization = 'Basic ' + btoa(`opencode:${this.password}`);
      }
      const modelRef = await this.resolveModel(base, headers);
      const sessionRes = await fetch(`${base}/session`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ title: 'SEO Content Grader' })
      });
      if (!sessionRes.ok) {
        throw new Error(`OpenCode server error (${sessionRes.status}). Check that "opencode serve" is running on ${base}.`);
      }
      const session = (await sessionRes.json()) as { id: string };
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 180_000);
      try {
        const res = await fetch(`${base}/session/${session.id}/message`, {
          method: 'POST',
          headers,
          signal: controller.signal,
          body: JSON.stringify({
            model: modelRef,
            ...(request.system ? { system: request.system } : {}),
            parts: [{ type: 'text', text: request.user }]
          })
        });
        if (!res.ok) {
          throw new Error(`OpenCode request failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
        }
        const data = (await res.json()) as { parts?: { type: string; text?: string }[] };
        const out = data.parts
          ?.filter((p) => p.type === 'text')
          .map((p) => p.text ?? '')
          .join(' ')
          .trim();
        if (!out) throw new Error('OpenCode returned no content.');
        return out;
      } finally {
        clearTimeout(timer);
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') {
        throw new Error('Timed out waiting for the OpenCode response.');
      }
      if (e instanceof TypeError) {
        throw new Error(`Cannot reach the OpenCode server at ${this.baseUrl}. Start it with: opencode serve`);
      }
      throw e;
    }
  }

  private async resolveModel(
    base: string,
    headers: Record<string, string>
  ): Promise<{ providerID: string; modelID: string }> {
    const raw = this.model.trim();
    if (raw) {
      const i = raw.indexOf('/');
      return i >= 0
        ? { providerID: raw.slice(0, i), modelID: raw.slice(i + 1) }
        : { providerID: 'opencode', modelID: raw };
    }
    try {
      const res = await fetch(`${base}/config/providers`, { headers });
      if (res.ok) {
        const data = (await res.json()) as { default?: Record<string, string> };
        const def = data.default ?? {};
        if (def.opencode) return { providerID: 'opencode', modelID: def.opencode };
        const keys = Object.keys(def);
        if (keys.length) return { providerID: keys[0], modelID: def[keys[0]] };
      }
    } catch {
      // fall through to the opencode default below
    }
    return { providerID: 'opencode', modelID: 'big-pickle' };
  }
}

export function createProvider(cfg: Settings): AiProvider | null {
  if (!cfg.ai.enabled) return null;
  switch (cfg.ai.provider) {
    case 'openai':
      if (!cfg.ai.apiKey) return null;
      return new OpenAICompatibleProvider(cfg, 'openai');
    case 'anthropic':
      if (!cfg.ai.apiKey) return null;
      return new AnthropicProvider(cfg);
    case 'ollama':
      return new OllamaProvider(cfg);
    case 'opencode':
      return new OpenCodeProvider(cfg);
    case 'custom':
      if (!cfg.ai.customBaseUrl || !cfg.ai.customModel) return null;
      return new OpenAICompatibleProvider(cfg, 'custom');
    default:
      return null;
  }
}

export function providerLabel(cfg: Settings): string {
  const p = createProvider(cfg);
  return p ? `${p.label} · ${p.model}` : 'Not configured';
}

export function aiReady(cfg: Settings): boolean {
  return createProvider(cfg) !== null;
}

export const AI_SYSTEM_PROMPT =
  'You are an expert SEO content strategist embedded in a browser extension. ' +
  'Give concise, specific, actionable advice. Do not invent facts about the page that were not provided. ' +
  'If content is summarized by the user, work only with what they share.';

export function requiresExternalProcessing(cfg: Settings): boolean {
  return cfg.ai.enabled && cfg.ai.provider !== 'ollama' && cfg.ai.provider !== 'opencode';
}
