import type {
  ContentQuality,
  HeadingAnalysis,
  ImagesAnalysis,
  IntentAnalysis,
  KeywordAnalysis,
  LinksAnalysis,
  MetaAnalysis,
  ReadabilityResult,
  ScoreCategory,
  ScoreWeights,
  SchemaResult,
  TechnicalResult,
  TitleAnalysis
} from '../types';

export interface ScoreInput {
  weights: ScoreWeights;
  contentQuality: ContentQuality;
  keyword: KeywordAnalysis;
  readability: ReadabilityResult;
  technical: TechnicalResult;
  title: TitleAnalysis;
  meta: MetaAnalysis;
  headings: HeadingAnalysis;
  images: ImagesAnalysis;
  links: LinksAnalysis;
  schema: SchemaResult;
  intent: IntentAnalysis;
}

export interface ScoreResult {
  overall: number;
  categories: ScoreCategory;
  label: 'Poor' | 'Fair' | 'Good' | 'Excellent';
}

export function calculateContentScore(input: ScoreInput): number {
  const q = input.contentQuality;
  return Math.round(
    (q.depth + q.structure + q.topical + q.usefulness) / 4
  );
}

export function calculateKeywordScore(input: ScoreInput): number {
  const k = input.keyword;
  let score = k.coverageScore;
  if (k.density === 0 || k.density > 4) score = Math.min(score, 55);
  else if (k.density <= 2.5) score += 5;
  if (k.stuffingWarning) score -= 15;
  return Math.max(0, Math.min(100, Math.round(score)));
}

export function calculateReadabilityScore(input: ScoreInput): number {
  return input.readability.score;
}

export function calculateTechnicalScore(input: ScoreInput): number {
  const checks = input.technical.checks;
  if (!checks.length) return 50;
  const pass = checks.filter((c) => c.status === 'pass').length;
  const warn = checks.filter((c) => c.status === 'warn').length;
  const fail = checks.filter((c) => c.status === 'fail').length;
  const na = checks.filter((c) => c.status === 'na').length;
  const weighted = pass * 1 + warn * 0.6 + fail * 0 + na * 0.8;
  return Math.max(0, Math.min(100, Math.round((weighted / checks.length) * 100)));
}

export function calculateOnPageScore(input: ScoreInput): number {
  let score = 0;
  let total = 0;
  const add = (cond: boolean, weight: number) => {
    total += weight;
    if (cond) score += weight;
  };
  add(input.title.raw.length > 0, 15);
  add(input.title.goodLength, 10);
  add(input.title.keywordPresent, 10);
  add(input.meta.present, 10);
  add(!input.meta.truncated && input.meta.present, 10);
  add(input.meta.keywordPresent, 10);
  add(!input.headings.missingH1, 10);
  add(!input.headings.multipleH1, 5);
  add(input.headings.brokenHierarchy === false, 5);
  add(input.schema.found, 5);
  add(input.intent.aligned, 10);
  return total ? Math.round((score / total) * 100) : 50;
}

export function calculateLinksScore(input: ScoreInput): number {
  const imgs = input.images;
  const links = input.links;
  let score = 0;
  let total = 0;
  const add = (cond: boolean, weight: number) => {
    total += weight;
    if (cond) score += weight;
  };
  add(links.internal >= 2, 20);
  add(links.external >= 1, 10);
  add(links.total > 5, 10);
  add(imgs.total === 0 || imgs.withAlt / Math.max(1, imgs.total) >= 0.9, 25);
  add(imgs.total === 0 || imgs.notLazy / Math.max(1, imgs.total) >= 0.3, 15);
  add(input.schema.found, 20);
  return total ? Math.round((score / total) * 100) : 50;
}

export function computeScores(input: ScoreInput): ScoreResult {
  const categories: ScoreCategory = {
    content: calculateContentScore(input),
    keywords: calculateKeywordScore(input),
    readability: calculateReadabilityScore(input),
    onpage: calculateOnPageScore(input),
    technical: calculateTechnicalScore(input),
    links: calculateLinksScore(input)
  };

  const w = input.weights;
  const weightTotal = w.content + w.onpage + w.keywords + w.readability + w.technical + w.links;
  const overall = Math.round(
    (categories.content * w.content +
      categories.onpage * w.onpage +
      categories.keywords * w.keywords +
      categories.readability * w.readability +
      categories.technical * w.technical +
      categories.links * w.links) /
      Math.max(1, weightTotal)
  );

  const label: ScoreResult['label'] =
    overall >= 85 ? 'Excellent' : overall >= 70 ? 'Good' : overall >= 50 ? 'Fair' : 'Poor';

  return { overall, categories, label };
}
