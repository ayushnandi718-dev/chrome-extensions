import type { KeywordAnalysis } from '../types';
import { extractTerms, countWords } from '../utils/helpers';

const STOP = new Set([
  'a','an','the','and','or','but','of','to','in','on','at','for','with','best',
  'is','are','was','were','be','been','your','you','this','that','how','what',
  'why','when','do','does','can','for','top','guide','tips','vs'
]);

export function analyzeKeyword(input: {
  keyword: string;
  title: string;
  h1: string[];
  headings: string[];
  intro: string;
  body: string;
  meta: string;
  url: string;
  altTexts: string[];
  anchorTexts: string[];
}): KeywordAnalysis {
  const kw = input.keyword.trim();
  const kwLower = kw.toLowerCase();
  const kwWords = kwLower.split(/[^\p{L}\p{N}]+/u).filter((w) => !STOP.has(w) && w.length > 2);

  const has = (text: string) => kwLower !== '' && text.toLowerCase().includes(kwLower);

  const headingCoverage = input.headings.filter((h) => has(h)).length;
  const headingTotal = Math.min(5, input.headings.length);

  const coverage: KeywordAnalysis['coverage'] = [
    { label: 'Title', present: has(input.title), detail: input.title },
    { label: 'H1', present: has(input.h1.join(' ')), detail: input.h1[0] },
    {
      label: 'Headings',
      present: headingCoverage >= 2,
      value: `${headingCoverage}/${headingTotal}`,
      detail: `${headingCoverage} of ${headingTotal} checked headings contain the keyword`
    },
    { label: 'Introduction', present: has(input.intro), detail: input.intro.slice(0, 80) },
    { label: 'Body', present: has(input.body), detail: 'within main content' },
    { label: 'Meta description', present: has(input.meta), detail: input.meta || 'missing' },
    { label: 'URL', present: has(input.url), detail: input.url },
    { label: 'Image alt text', present: has(input.altTexts.join(' ')), detail: `${input.altTexts.length} alts checked` },
    { label: 'Anchor text', present: has(input.anchorTexts.join(' ')), detail: `${input.anchorTexts.length} anchors checked` }
  ];

  const occurrences = kwLower
    ? (input.body.toLowerCase().match(new RegExp(kwLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) ?? []).length +
      (has(input.intro) ? 1 : 0)
    : 0;

  const bodyWords = countWords(input.body);
  const density = bodyWords ? (occurrences / bodyWords) * 100 : 0;
  const densityLabel =
    density === 0 ? 'not used' : density <= 2.5 ? 'natural' : density <= 4 ? 'elevated' : 'keyword stuffing risk';
  const stuffingWarning = density > 4;

  const relatedTerms = extractTerms(`${input.headings.join(' ')} ${input.body.slice(0, 6000)}`, 10);
  const semanticTerms = relatedTerms.slice(0, 5).map((t) => t.term);

  const discussed: string[] = [];
  input.h1.concat(input.headings).forEach((h) => {
    const words = h.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3 && !STOP.has(w));
    words.forEach((w) => {
      if (!discussed.includes(w) && !kwWords.includes(w)) discussed.push(w);
    });
  });

  const topicGaps = suggestGaps(kwWords, discussed);

  return {
    keyword: kw,
    coverage,
    coverageScore: Math.round((coverage.filter((c) => c.present).length / coverage.length) * 100),
    occurrences,
    density: Math.round(density * 100) / 100,
    densityLabel,
    relatedTerms,
    semanticTerms,
    topicGaps,
    stuffingWarning
  };
}

function suggestGaps(keywordWords: string[], discussed: string[]): string[] {
  const suggestions: string[] = [];
  const has = (w: string) => keywordWords.includes(w) || discussed.includes(w);

  if (has('running') || has('shoes') || has('shoelaces')) {
    const pool = ['Foot type and pronation', 'Running surface choice', 'Injury prevention', 'Shoe rotation', 'Break-in period'];
    pool.forEach((p) => {
      const words = p.toLowerCase().split(/[^\p{L}\p{N}]+/u);
      if (!words.some((w) => has(w))) suggestions.push(p);
    });
  } else {
    const genericPool = [
      'Common mistakes to avoid',
      'Step-by-step process',
      'Cost considerations',
      'Comparison of options',
      'Frequently asked questions'
    ];
    suggestions.push(...genericPool.slice(0, 3));
  }
  return suggestions.slice(0, 4);
}
