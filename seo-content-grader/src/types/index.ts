export type Severity = 'critical' | 'improvement' | 'passed';

export interface Recommendation {
  id: string;
  title: string;
  what: string;
  why: string;
  how: string;
  severity: Severity;
  selector?: string;
  action?: 'highlight';
}

export interface ScoreCategory {
  content: number;
  keywords: number;
  readability: number;
  onpage: number;
  technical: number;
  links: number;
}

export interface ScoreWeights {
  content: number;
  onpage: number;
  keywords: number;
  readability: number;
  technical: number;
  links: number;
}

export interface ContentStats {
  words: number;
  characters: number;
  readingTimeMin: number;
  paragraphs: number;
  headings: number;
  images: number;
  links: number;
  sentences: number;
}

export interface ContentQuality {
  depth: number;
  structure: number;
  readability: number;
  topical: number;
  repetition: number;
  usefulness: number;
  label: string;
  notes: string[];
}

export interface KeywordCoverageItem {
  label: string;
  present: boolean;
  value?: string;
  detail?: string;
}

export interface KeywordAnalysis {
  keyword: string;
  coverage: KeywordCoverageItem[];
  coverageScore: number;
  occurrences: number;
  density: number;
  densityLabel: string;
  relatedTerms: { term: string; count: number }[];
  semanticTerms: string[];
  topicGaps: string[];
  stuffingWarning: boolean;
}

export interface IntentScore {
  key: 'informational' | 'commercial' | 'transactional' | 'navigational';
  label: string;
  score: number;
  signals: string[];
}

export interface IntentAnalysis {
  scores: IntentScore[];
  detected: string;
  alignment: string;
  aligned: boolean;
}

export interface TitleAnalysis {
  raw: string;
  length: number;
  keywordPresent: boolean;
  goodLength: boolean;
  ctrPotential: 'Good' | 'Average' | 'Low';
  notes: string[];
  selector?: string;
}

export interface MetaAnalysis {
  present: boolean;
  content: string;
  length: number;
  keywordPresent: boolean;
  hasCta: boolean;
  truncated: boolean;
  status: 'missing' | 'too-short' | 'good' | 'too-long';
  notes: string[];
  selector?: string;
}

export interface HeadingNode {
  tag: string;
  level: number;
  text: string;
  selector: string;
  empty: boolean;
  generic: boolean;
}

export interface HeadingAnalysis {
  nodes: HeadingNode[];
  hasH1: boolean;
  h1Count: number;
  missingH1: boolean;
  multipleH1: boolean;
  emptyCount: number;
  genericCount: number;
  brokenHierarchy: boolean;
  issues: string[];
  opportunities: string[];
}

export interface ReadabilityResult {
  score: number;
  level: string;
  grade: string;
  avgSentenceWords: number;
  longSentences: number;
  complexSentences: number;
  avgParagraphWords: number;
  longParagraphs: number;
  passiveEstimate: number;
  complexWords: number;
  longSentenceSelectors: string[];
  rating: 'Excellent' | 'Good' | 'Fair' | 'Poor';
}

export interface LinkEntry {
  href: string;
  text: string;
  internal: boolean;
}

export interface LinksAnalysis {
  internal: number;
  external: number;
  total: number;
  noFollowCount: number;
  suggestions: { path: string; reason: string }[];
  samples: LinkEntry[];
}

export interface ImageEntry {
  src: string;
  alt: string;
  filename: string;
  genericFilename: boolean;
  hasAlt: boolean;
  lazy: boolean;
  missing: boolean;
  selector: string;
  width: number;
  height: number;
}

export interface ImagesAnalysis {
  total: number;
  withAlt: number;
  missingAlt: number;
  genericFilename: number;
  descriptiveFilename: number;
  lazy: number;
  notLazy: number;
  problems: ImageEntry[];
}

export type TechCheckStatus = 'pass' | 'warn' | 'fail' | 'na';

export interface TechCheck {
  id: string;
  label: string;
  status: TechCheckStatus;
  value: string;
  note?: string;
}

export interface TechnicalResult {
  https: boolean;
  checks: TechCheck[];
  robotsInfo?: string;
  sitemapInfo?: string;
  legacyNote: string;
}

export interface SchemaEntry {
  type: string;
  raw: string;
}

export interface SchemaResult {
  found: boolean;
  entries: SchemaEntry[];
  present: { type: string; found: boolean }[];
  warnings: string[];
}

export interface GapResult {
  discussed: string[];
  opportunities: string[];
  note: string;
}

export interface Report {
  url: string;
  domain: string;
  path: string;
  pageTitle: string;
  analyzedAt: number;
  heuristic: true;
  targetKeyword: string;
  scores: {
    overall: number;
    categories: ScoreCategory;
    label: 'Poor' | 'Fair' | 'Good' | 'Excellent';
    delta: number | null;
  };
  weights: ScoreWeights;
  checklist: {
    critical: Recommendation[];
    improvements: Recommendation[];
    passed: Recommendation[];
  };
  content: ContentStats;
  contentQuality: ContentQuality;
  pageText: { intro: string; bodySnippet: string };
  keyword: KeywordAnalysis;
  intent: IntentAnalysis;
  title: TitleAnalysis;
  meta: MetaAnalysis;
  headings: HeadingAnalysis;
  readability: ReadabilityResult;
  links: LinksAnalysis;
  images: ImagesAnalysis;
  technical: TechnicalResult;
  schema: SchemaResult;
  gaps: GapResult;
}

export interface HistoryEntry {
  url: string;
  domain: string;
  keyword: string;
  score: number;
  analyzedAt: number;
  title: string;
}

export type Theme = 'dark' | 'light' | 'system';

export type AiProviderId = 'openai' | 'anthropic' | 'ollama' | 'opencode' | 'custom';

export interface AiConfig {
  enabled: boolean;
  provider: AiProviderId;
  model: string;
  baseUrl: string;
  apiKey: string;
  customModel: string;
  customBaseUrl: string;
  sendContent: boolean;
}

export interface Settings {
  theme: Theme;
  autoAnalyze: boolean;
  keyword: string;
  weights: ScoreWeights;
  readabilityPreference: 'simple' | 'standard';
  ai: AiConfig;
  localOnly: boolean;
  historyLimit: number;
}

export interface AnalysisState {
  status: 'idle' | 'analyzing' | 'done' | 'error' | 'unsupported' | 'unavailable';
  progress: number;
  stage: string;
  message: string;
}

export type Message =
  | { type: 'SEO_ANALYZE'; keyword: string }
  | { type: 'SEO_PING' }
  | { type: 'SEO_HIGHLIGHT'; selector: string; token: number }
  | { type: 'SEO_TOGGLE_FALLBACK'; open?: boolean }
  | { type: 'SEO_ANALYZE_RESULT'; report: Report; token: number }
  | { type: 'SEO_ANALYZE_ERROR'; message: string; token: number }
  | { type: 'SEO_TOGGLE_SIDEPANEL' }
  | { type: 'SEO_OPEN_SIDEPANEL' }
  | { type: 'SEO_OPEN_OPTIONS' }
  | { type: 'SEO_GET_STATE' }
  | { type: 'SEO_STATE'; ready: boolean };
