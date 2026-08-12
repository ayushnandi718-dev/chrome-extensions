import type { ContentQuality, ContentStats } from '../types';
import { countWords, readingTimeMin } from '../utils/helpers';

export function analyzeContentStats(
  paragraphs: Element[],
  headingsCount: number,
  imagesCount: number,
  linksCount: number
): ContentStats {
  const text = paragraphs
    .map((p) => p.textContent ?? '')
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  const words = countWords(text);
  const sentences = (text.match(/[.!?…]+(?:["')\]]*|$)/g) ?? []).length || (words > 0 ? 1 : 0);
  return {
    words,
    characters: text.length,
    readingTimeMin: readingTimeMin(words),
    paragraphs: paragraphs.length,
    headings: headingsCount,
    images: imagesCount,
    links: linksCount,
    sentences
  };
}

export function analyzeContentQuality(input: {
  words: number;
  headings: number;
  paragraphs: number;
  images: number;
  externalLinks: number;
  internalLinks: number;
  readabilityScore: number;
  h2Count: number;
  keywordUsed: boolean;
}): ContentQuality {
  const depth = scoreMap(input.words, 300, 1200, 2500);
  const structure = scoreMap(input.headings, 2, 8, 20);
  const readability = clampScore(input.readabilityScore);
  const topical = scoreMap(input.h2Count, 1, 5, 12);
  const repetition = input.paragraphs > 0 ? clampScore(100 - Math.min(30, input.words / input.paragraphs / 40) * 30) : 50;
  const usefulness =
    clampScore(
      (input.keywordUsed ? 25 : 0) +
        Math.min(25, input.externalLinks * 8) +
        Math.min(25, input.internalLinks * 6) +
        (input.images > 0 ? 15 : 0)
    );

  const components: [string, number][] = [
    ['Depth', depth],
    ['Structure', structure],
    ['Readability', readability],
    ['Topical coverage', topical],
    ['Repetition', repetition],
    ['Usefulness', usefulness]
  ];

  const overall = Math.round(components.reduce((a, [, v]) => a + v, 0) / components.length);

  const label = overall >= 85 ? 'Excellent' : overall >= 70 ? 'Good' : overall >= 50 ? 'Fair' : 'Weak';

  const notes: string[] = [];
  if (input.words < 600) notes.push('Content is short for a competitive topic. Consider expanding with sub-sections.');
  else if (input.words >= 2000) notes.push('Good depth - covers enough ground for a detailed query.');
  if (input.h2Count < 3) notes.push('Few H2 sections - break content into clear sub-topics.');
  if (input.images === 0) notes.push('No images detected. Visuals improve engagement and comprehension.');
  if (input.internalLinks === 0) notes.push('No internal links - misses an opportunity to pass context between pages.');
  if (input.externalLinks === 0) notes.push('No outbound links - citing sources can add credibility.');

  return { depth, structure, readability, topical, repetition, usefulness, label, notes };
}

function clampScore(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

function scoreMap(value: number, min: number, good: number, ideal: number): number {
  if (value >= ideal) return 100;
  if (value >= good) return 85;
  if (value >= min) return 55 + ((value - min) / (good - min)) * 30;
  return Math.max(10, (value / min) * 50);
}
