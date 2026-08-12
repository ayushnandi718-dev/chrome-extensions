import type { MetaAnalysis, TitleAnalysis } from '../types';
import { countWords } from '../utils/helpers';

export const TITLE_LONG_LIMIT = 60;
export const TITLE_HARD_LIMIT = 70;
export const META_LONG_LIMIT = 155;
export const META_HARD_LIMIT = 160;

export function analyzeTitle(doc: Document, keyword: string): TitleAnalysis {
  const raw = doc.title.trim();
  const length = [...raw].length;
  const kw = keyword.trim().toLowerCase();
  const keywordPresent = kw !== '' && raw.toLowerCase().includes(kw);

  const goodLength = length <= TITLE_HARD_LIMIT;
  let ctrPotential: TitleAnalysis['ctrPotential'];
  if (!raw) ctrPotential = 'Low';
  else if (length <= TITLE_LONG_LIMIT && keywordPresent) ctrPotential = 'Good';
  else if (length <= TITLE_HARD_LIMIT) ctrPotential = 'Average';
  else ctrPotential = 'Low';

  const notes: string[] = [];
  if (!raw) notes.push('No title tag found.');
  if (length > TITLE_HARD_LIMIT) notes.push(`Title is ${length} characters - likely truncated in results (limit ~${TITLE_HARD_LIMIT}).`);
  else if (length > TITLE_LONG_LIMIT) notes.push(`Title is ${length} characters - close to the truncation point.`);
  if (!keywordPresent && kw) notes.push('Primary keyword is not in the title.');
  if (kw && raw.toLowerCase().split(kw).length - 1 > 2) notes.push('Keyword is repeated too many times in the title.');

  return {
    raw,
    length,
    keywordPresent,
    goodLength,
    ctrPotential,
    notes,
    selector: raw ? 'title' : undefined
  };
}

export function analyzeMeta(doc: Document, keyword: string): MetaAnalysis {
  const el = doc.querySelector('meta[name="description"]');
  const content = (el?.getAttribute('content') ?? '').trim();
  const length = [...content].length;
  const kw = keyword.trim().toLowerCase();
  const keywordPresent = content !== '' && kw !== '' && content.toLowerCase().includes(kw);

  const hasCta = /\b(learn|discover|read|find out|get|download|see|explore|start|try)\b/i.test(content);
  const truncated = length > META_HARD_LIMIT;

  let status: MetaAnalysis['status'];
  if (!el) status = 'missing';
  else if (length < 50) status = 'too-short';
  else if (truncated) status = 'too-long';
  else status = 'good';

  const notes: string[] = [];
  if (!el) notes.push('Meta description is missing. Google may auto-pick a snippet from the page.');
  if (length < 50) notes.push('Description is very short - use the space to summarise the page.');
  if (truncated) notes.push(`Description is ${length} characters - will be truncated in results.`);
  if (kw && !keywordPresent) notes.push('Primary keyword is not in the description.');
  if (content && !hasCta) notes.push('No call-to-action language. Add a reason to click.');

  return {
    present: !!el,
    content,
    length,
    keywordPresent,
    hasCta,
    truncated,
    status,
    notes,
    selector: el ? 'meta[name="description"]' : undefined
  };
}

export function metaWordCount(content: string): number {
  return countWords(content);
}
