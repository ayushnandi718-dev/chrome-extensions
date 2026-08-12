export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export function debounce<T extends (...args: never[]) => void>(fn: T, ms: number) {
  let t: ReturnType<typeof setTimeout> | undefined;
  const wrapped = (...args: Parameters<T>) => {
    if (t) clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
  wrapped.cancel = () => {
    if (t) clearTimeout(t);
    t = undefined;
  };
  return wrapped;
}

export function formatNumber(n: number): string {
  return n.toLocaleString('en-US');
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function round(n: number): number {
  return Math.round(n * 10) / 10;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function stripTags(text: string): string {
  const doc = new DOMParser().parseFromString(text, 'text/html');
  return doc.body.textContent || '';
}

export function normalizeText(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

export function countWords(text: string): number {
  const m = normalizeText(text);
  if (!m) return 0;
  return m.split(/[^\p{L}\p{N}]+/u).filter(Boolean).length;
}

export function splitSentences(text: string): string[] {
  return normalizeText(text)
    .split(/(?<=[.!?…])\s+(?=[A-Z0-9"'“])/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

export function countSyllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 1;
  if (w.length <= 3) return 1;
  const matches = w.match(/[aeiouy]{1,2}/g);
  let count = matches ? matches.length : 1;
  if (w.endsWith('e') && !w.endsWith('le')) count -= 1;
  if (w.endsWith('ed') && !w.endsWith('ted') && !w.endsWith('ded')) count -= 1;
  return Math.max(1, count);
}

export function isComplexWord(word: string): boolean {
  return countSyllables(word) >= 3;
}

const PASSIVE_RE = /\b(am|is|are|was|were|be|been|being|has been|have been|had been|will be|would be)\b[\w\s]{1,12}?\b(ed|en|t|n)\b/g;

export function estimatePassiveSentences(text: string): number {
  const sentences = splitSentences(text);
  return sentences.filter((s) => PASSIVE_RE.test(s)).length;
}

export function readingTimeMin(words: number): number {
  return Math.max(1, Math.round(words / 220));
}

export function getDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function getPath(url: string): string {
  try {
    const u = new URL(url);
    return u.pathname + u.search;
  } catch {
    return url;
  }
}

export function getUniqueSelector(el: Element): string {
  if (el.id) return `#${CSS.escape(el.id)}`;
  const parts: string[] = [];
  let node: Element | null = el;
  while (node && node.nodeType === Node.ELEMENT_NODE) {
    let part = node.tagName.toLowerCase();
    if (node.id) {
      part += `#${CSS.escape(node.id)}`;
      parts.unshift(part);
      break;
    }
    const parent: Element | null = node.parentElement;
    if (parent) {
      const siblings = Array.from(parent.children).filter(
        (c: Element) => c.tagName === node!.tagName
      );
      if (siblings.length > 1) {
        part += `:nth-of-type(${siblings.indexOf(node) + 1})`;
      }
    }
    parts.unshift(part);
    node = parent;
    if (parts.length > 5) break;
  }
  return parts.join(' > ');
}

export function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

const STOPWORDS = new Set([
  'a','an','the','and','or','but','if','of','to','in','on','at','for','with',
  'is','are','was','were','be','been','being','it','its','this','that','these',
  'those','as','by','from','your','you','we','our','their','they','them','he',
  'she','his','her','i','my','me','do','does','did','can','could','will','would',
  'should','may','might','have','has','had','not','no','yes','so','than','then',
  'there','here','all','any','each','more','most','some','such','only','own',
  'how','what','when','where','which','who','why','into','over','under','about'
]);

export function extractTerms(text: string, limit = 10): { term: string; count: number }[] {
  const words = normalizeText(text.toLowerCase()).split(/[^\p{L}\p{N}-]+/u).filter(Boolean);
  const counts = new Map<string, number>();
  for (const w of words) {
    if (STOPWORDS.has(w)) continue;
    if (w.length < 4) continue;
    counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([term, count]) => ({ term, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

export function readableJson(json: string): string {
  try {
    return JSON.stringify(JSON.parse(json), null, 2);
  } catch {
    return json;
  }
}

export function safeParseJson<T>(raw: string): T | null {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}
