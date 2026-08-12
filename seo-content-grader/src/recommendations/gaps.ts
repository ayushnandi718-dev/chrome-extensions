import type { KeywordAnalysis } from '../types';

export interface GapInput {
  keyword: string;
  headingTexts: string[];
  keywordAnalysis: KeywordAnalysis;
}

export function generateGaps(input: GapInput): { discussed: string[]; opportunities: string[]; note: string } {
  const discussed: string[] = [];
  input.headingTexts.slice(0, 12).forEach((h) => {
    const first = h.split(/[:\-|]/)[0].trim();
    if (first.length >= 3 && first.length <= 60 && !discussed.includes(first)) {
      discussed.push(first);
    }
  });

  const opportunities = input.keywordAnalysis.topicGaps.length
    ? input.keywordAnalysis.topicGaps
    : fallbackGaps(input.keyword);

  return {
    discussed: discussed.slice(0, 8),
    opportunities: opportunities.slice(0, 4),
    note: 'These are heuristic suggestions based on the words used in this article. They are topic ideas, not guaranteed ranking factors.'
  };
}

function fallbackGaps(keyword: string): string[] {
  const words = keyword.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3);
  if (!words.length) return [];
  const base = words[0];
  return [
    `Common mistakes with ${base}`,
    `${base[0].toUpperCase() + base.slice(1)} costs and budgeting`,
    `How to choose the right ${base}`,
    `${base[0].toUpperCase() + base.slice(1)} comparison guide`
  ];
}
