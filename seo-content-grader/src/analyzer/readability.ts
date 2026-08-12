import type { ReadabilityResult } from '../types';
import {
  countSyllables,
  countWords,
  estimatePassiveSentences,
  getUniqueSelector,
  isComplexWord,
  splitSentences
} from '../utils/helpers';

const LONG_SENTENCE_WORDS = 30;
const LONG_PARAGRAPH_WORDS = 90;

export function analyzeReadability(paragraphs: Element[]): ReadabilityResult {
  const texts = paragraphs
    .map((p) => (p.textContent ?? '').trim())
    .filter((t) => t.length > 0);

  const fullText = texts.join(' ');
  const sentences = splitSentences(fullText);
  const words = fullText.split(/[^\p{L}\p{N}]+/u).filter(Boolean);

  const sentenceLengths = sentences.map((s) => countWords(s));
  const avgSentenceWords = sentences.length
    ? sentenceLengths.reduce((a, b) => a + b, 0) / sentences.length
    : 0;

  const longSentences = sentenceLengths.filter((n) => n > LONG_SENTENCE_WORDS).length;
  const complexSentences = sentences.filter((s) => {
    const sw = s.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    const complex = sw.filter(isComplexWord).length;
    return sw.length > 0 && complex / sw.length > 0.35;
  }).length;

  const paragraphLengths = texts.map((t) => countWords(t));
  const avgParagraphWords = paragraphLengths.length
    ? paragraphLengths.reduce((a, b) => a + b, 0) / paragraphLengths.length
    : 0;
  const longParagraphs = paragraphLengths.filter((n) => n > LONG_PARAGRAPH_WORDS).length;

  const passiveEstimate = texts.length
    ? Math.round((estimatePassiveSentences(fullText) / Math.max(1, sentences.length)) * 100)
    : 0;

  const complexWords = words.filter(isComplexWord).length;

  const longSentenceParagraphs = paragraphs.filter((p) => {
    const sents = splitSentences(p.textContent ?? '');
    return sents.some((s) => countWords(s) > LONG_SENTENCE_WORDS);
  });
  const longSentenceSelectors = longSentenceParagraphs
    .slice(0, 5)
    .map((p) => getUniqueSelector(p));

  let score = 100;
  score -= Math.min(40, Math.max(0, avgSentenceWords - 18) * 3);
  score -= Math.min(20, longSentences * 2);
  score -= Math.min(15, longParagraphs * 2.5);
  score -= Math.min(15, Math.abs(passiveEstimate - 20) * 0.5);
  score -= Math.min(10, Math.max(0, complexSentences - 5) * 1.5);
  score = Math.max(0, Math.round(score));

  let level: string;
  let rating: ReadabilityResult['rating'];
  if (score >= 85) {
    level = 'Lower secondary';
    rating = 'Excellent';
  } else if (score >= 70) {
    level = 'High school';
    rating = 'Good';
  } else if (score >= 50) {
    level = 'College';
    rating = 'Fair';
  } else {
    level = 'Graduate';
    rating = 'Poor';
  }

  return {
    score,
    level,
    grade: scoreLabel(score),
    avgSentenceWords: Math.round(avgSentenceWords * 10) / 10,
    longSentences,
    complexSentences,
    avgParagraphWords: Math.round(avgParagraphWords * 10) / 10,
    longParagraphs,
    passiveEstimate,
    complexWords,
    longSentenceSelectors,
    rating
  };
}

function scoreLabel(score: number): string {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B+';
  if (score >= 70) return 'B';
  if (score >= 60) return 'C';
  return 'D';
}

export function averageSyllablesPerWord(text: string): number {
  const words = text.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (!words.length) return 0;
  const total = words.reduce((a, w) => a + countSyllables(w), 0);
  return total / words.length;
}
