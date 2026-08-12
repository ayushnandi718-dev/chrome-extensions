import type { Report } from '../types';
import { analyzeContentQuality, analyzeContentStats } from './content';
import { analyzeHeadings } from './headings';
import { analyzeImages } from './images';
import { analyzeIntent } from './intent';
import { analyzeKeyword } from './keyword';
import { analyzeLinks } from './links';
import { analyzeMeta, analyzeTitle } from './meta';
import { analyzeReadability } from './readability';
import { analyzeSchema } from './schema';
import { analyzeTechnical, fetchRobotsTxt } from './technical';
import { computeScores } from '../scoring/score';
import { generateRecommendations } from '../recommendations/recs';
import { generateGaps } from '../recommendations/gaps';
import { getDomain, getPath, normalizeText } from '../utils/helpers';
import type { ScoreWeights } from '../types';

export interface AnalyzeInput {
  document: Document;
  location: Location;
  keyword: string;
  weights: ScoreWeights;
}

export function findContentContainer(doc: Document): Element {
  const candidates = doc.querySelectorAll(
    'article, main, [role="main"], #content, .content, .post-content, .entry-content'
  );
  for (const c of candidates) {
    const text = c.textContent ?? '';
    if (text.replace(/\s/g, '').length > 300) return c;
  }
  return doc.body;
}

export function analyzePage(input: AnalyzeInput): Report {
  const { document: doc, location, keyword, weights } = input;
  const container = findContentContainer(doc);

  const paragraphs = Array.from(container.querySelectorAll('p')).filter(
    (p) => (p.textContent ?? '').trim().length > 0
  );
  const headings = analyzeHeadings(container);
  const images = analyzeImages(container);
  const links = analyzeLinks(doc, location.origin);
  const schema = analyzeSchema(doc);

  const text = paragraphs.map((p) => p.textContent ?? '').join(' ');
  const bodyWords = text.split(/[^\p{L}\p{N}]+/u).filter(Boolean).join(' ');
  const intro = paragraphs[0]?.textContent ?? '';
  const h1s = headings.nodes.filter((n) => n.level === 1).map((n) => n.text);
  const headingTexts = headings.nodes.map((n) => n.text);
  const h2s = headings.nodes.filter((n) => n.level === 2).map((n) => n.text);

  const readability = analyzeReadability(paragraphs);
  const title = analyzeTitle(doc, keyword);
  const meta = analyzeMeta(doc, keyword);
  const keywordAnalysis = analyzeKeyword({
    keyword,
    title: doc.title,
    h1: h1s,
    headings: headingTexts,
    intro,
    body: bodyWords,
    meta: meta.content,
    url: location.href,
    altTexts: images
      ? Array.from(container.querySelectorAll('img')).map((i) => i.getAttribute('alt') ?? '')
      : [],
    anchorTexts: links.samples.map((l) => l.text)
  });

  const intent = analyzeIntent(doc.title, headingTexts, text, location.hostname);
  const stats = analyzeContentStats(paragraphs, headings.nodes.length, images.total, links.total);
  const quality = analyzeContentQuality({
    words: stats.words,
    headings: stats.headings,
    paragraphs: stats.paragraphs,
    images: images.total,
    externalLinks: links.external,
    internalLinks: links.internal,
    readabilityScore: readability.score,
    h2Count: h2s.length,
    keywordUsed: keywordAnalysis.coverageScore > 20
  });

  const technical = analyzeTechnical(doc, location, schema);
  const gaps = generateGaps({ keyword, headingTexts, keywordAnalysis });

  const { overall, categories, label } = computeScores({
    weights,
    contentQuality: quality,
    keyword: keywordAnalysis,
    readability,
    technical,
    title,
    meta,
    headings,
    images,
    links,
    schema,
    intent
  });

  const checklist = generateRecommendations({
    title,
    meta,
    headings,
    keyword: keywordAnalysis,
    images,
    links,
    readability,
    technical,
    schema,
    contentStats: stats
  });

  void fetchRobotsTxt(location.origin).then((r) => {
    if (r.ok && technical.robotsInfo === undefined) {
      technical.robotsInfo = 'robots.txt reachable';
    }
    technical.sitemapInfo = technical.sitemapInfo || (r.ok ? `${location.origin}/sitemap.xml` : undefined);
  });

  return {
    url: location.href,
    domain: getDomain(location.href),
    path: getPath(location.href),
    pageTitle: doc.title,
    analyzedAt: Date.now(),
    heuristic: true,
    targetKeyword: keyword,
    scores: { overall, categories, label, delta: null },
    weights,
    checklist,
    content: stats,
    contentQuality: quality,
    pageText: { intro, bodySnippet: bodyWords.slice(0, 700) },
    keyword: keywordAnalysis,
    intent,
    title,
    meta,
    headings,
    readability,
    links,
    images,
    technical,
    schema,
    gaps
  };
}
