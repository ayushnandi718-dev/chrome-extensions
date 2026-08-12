import type { IntentAnalysis } from '../types';
import { normalizeText } from '../utils/helpers';

const PATTERNS: { key: IntentAnalysis['scores'][number]['key']; label: string; re: RegExp }[] = [
  {
    key: 'informational',
    label: 'Informational',
    re: /\b(how|what|why|when|which|guide|tutorial|learn|explain|understand|tips|definition|meaning|example|step-by-step)\b/i
  },
  {
    key: 'commercial',
    label: 'Commercial',
    re: /\b(best|top|review|compare|vs|versus|alternative|alternatives|rating|ratings|price|pricing|worth|cheap|affordable)\b/i
  },
  {
    key: 'transactional',
    label: 'Transactional',
    re: /\b(buy|order|purchase|price|discount|coupon|deal|subscribe|download|sign up|checkout|free trial)\b/i
  },
  {
    key: 'navigational',
    label: 'Navigational',
    re: /\b(login|sign in|register|homepage|home|site|website|official|download app)\b/i
  }
];

export function analyzeIntent(title: string, headings: string[], bodyText: string, domain: string): IntentAnalysis {
  const haystack = normalizeText([title, headings.join(' '), bodyText.slice(0, 3000)].join(' '));

  const scores = PATTERNS.map((p) => {
    const matches = haystack.match(new RegExp(p.re.source, 'gi'));
    const weight =
      p.key === 'informational' ? 1 : p.key === 'commercial' ? 0.9 : p.key === 'transactional' ? 0.8 : 0.7;
    const count = matches ? matches.length : 0;
    return { key: p.key, label: p.label, score: Math.min(100, Math.round(count * weight * 12)), signals: matches?.slice(0, 6) ?? [] };
  });

  const total = scores.reduce((a, s) => a + s.score, 0) || 1;
  const normalized = scores.map((s) => ({ ...s, score: Math.round((s.score / total) * 100) }));

  const detected = [...normalized].sort((a, b) => b.score - a.score)[0];

  const bodyLower = bodyText.slice(0, 1500).toLowerCase();
  let alignment = '';
  let aligned = true;
  if (detected.key === 'informational') {
    aligned = /\b(how|what|why|because|because of|means|means that)\b/i.test(bodyLower) || headings.length >= 3;
    alignment = aligned
      ? 'Informational intent detected. The content explains concepts with headings and explanations, which matches a "learn" searcher.'
      : 'The page is flagged informational, but the body reads like a product page. Clarify the goal or make the explanation explicit.';
  } else if (detected.key === 'commercial') {
    aligned = /\b(best|compare|review|pros|cons|vs)\b/i.test(bodyLower);
    alignment = aligned
      ? 'Commercial intent matches - comparison and evaluation language is present.'
      : 'Page shows commercial signals but lacks comparison/review language. Add pros/cons or comparisons.';
  } else if (detected.key === 'transactional') {
    aligned = /\b(buy|order|cart|checkout|price)\b/i.test(bodyLower);
    alignment = aligned
      ? 'Transactional intent - purchase language is present and the page supports taking action.'
      : 'Transactional intent, but no obvious call-to-action on the page. Add a clear purchase action.';
  } else {
    aligned = bodyLower.includes(domain.split('.')[0]);
    alignment = 'Navigational intent - mostly relevant when users search for this brand or site directly.';
  }

  return { scores: normalized, detected: detected.key, alignment, aligned };
}
