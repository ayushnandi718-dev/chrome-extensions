import type { Report, Settings } from '../types';
import { createProvider, AI_SYSTEM_PROMPT, requiresExternalProcessing } from './provider';

export interface AiContext {
  title: string;
  url: string;
  keyword: string;
  meta: string;
  score: number;
  intro: string;
  bodySnippet: string;
  gaps: string[];
}

export function buildContext(report: Report): AiContext {
  return {
    title: report.pageTitle,
    url: report.url,
    keyword: report.keyword.keyword,
    meta: report.meta.content,
    score: report.scores.overall,
    intro: report.pageText.intro.slice(0, 300),
    bodySnippet: report.pageText.bodySnippet.slice(0, 700),
    gaps: report.gaps.opportunities.slice(0, 4)
  };
}

export interface AiResult {
  text: string;
  sentContentExternally: boolean;
}

async function call(cfg: Settings, user: string, system?: string): Promise<AiResult> {
  const provider = createProvider(cfg);
  if (!provider) throw new Error('AI is not configured. Add an API key in Settings > AI.');
  const text = await provider.generate({ user, system: system ?? AI_SYSTEM_PROMPT });
  return { text, sentContentExternally: requiresExternalProcessing(cfg) };
}

export function rewriteMeta(cfg: Settings, ctx: AiContext): Promise<AiResult> {
  return call(
    cfg,
    `The page title is "${ctx.title}" and the URL is ${ctx.url}.${
      ctx.keyword ? ` The target keyword is "${ctx.keyword}".` : ''
    }
Current meta description: "${ctx.meta}".
Write one improved meta description of 120-155 characters that:
- preserves the page's actual meaning (do not invent claims)
- includes the keyword if it fits naturally
- ends with a light call-to-action
Return only the description text.`
  );
}

export function askAboutPage(cfg: Settings, ctx: AiContext, question: string): Promise<AiResult> {
  return call(
    cfg,
    `Context about a page being analyzed (score ${ctx.score}/100, keyword "${ctx.keyword}"):
Title: "${ctx.title}"
URL: ${ctx.url}
Meta: "${ctx.meta}"
Intro: "${ctx.intro}"
Body excerpt: "${ctx.bodySnippet}"
Topic gaps suggested: ${ctx.gaps.join(', ') || 'none'}

User question: ${question}

Answer concisely and specifically, based only on the context above. Do not invent facts about the page.`
  );
}

export function improveIntro(cfg: Settings, ctx: AiContext): Promise<AiResult> {
  return call(
    cfg,
    `Rewrite the introduction of this article to be more engaging and to signal the topic clearly${
      ctx.keyword ? ` (keyword: "${ctx.keyword}")` : ''
    }.

Current introduction:
"${ctx.intro}"

Keep the meaning, avoid invented claims, and return only the rewritten introduction.`
  );
}

export function suggestLinks(cfg: Settings, ctx: AiContext): Promise<AiResult> {
  return call(
    cfg,
    `The article title is "${ctx.title}"${ctx.keyword ? ` for the topic "${ctx.keyword}"` : ''}.
Suggest 3 specific internal-link opportunities with anchor text, phrased as topics only (no URLs). Return a short bulleted list.`
  );
}
