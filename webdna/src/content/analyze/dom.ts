import type { ComponentInfo, DomNode } from '../../shared/types';
import { isVisible } from './utils';

const SKIP_TAGS = new Set([
  'SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'LINK', 'META', 'TITLE', 'HEAD',
  'SOURCE', 'BR', 'USE', 'DEFS', 'PATH', 'POLYLINE', 'POLYGON', 'CIRCLE',
  'RECT', 'LINE', 'G', 'CLIPPATH', 'FILTER', 'MARKER', 'MASK', 'SYMBOL'
]);

const SEMANTIC_MAP: Record<string, string> = {
  HEADER: 'Header', NAV: 'Navigation', FOOTER: 'Footer', MAIN: 'Main',
  ASIDE: 'Aside', SECTION: 'Section', ARTICLE: 'Article', FORM: 'Form',
  TABLE: 'Table', BLOCKQUOTE: 'Quote', DETAILS: 'Accordion', DIALOG: 'Modal',
  VIDEO: 'Video', IMG: 'Image', SVG: 'Icon', A: 'Link', BUTTON: 'Button',
  UL: 'List', OL: 'List', LI: 'Item', H1: 'Heading', H2: 'Heading', H3: 'Heading',
  H4: 'Heading', H5: 'Heading', H6: 'Heading', P: 'Paragraph', PRE: 'Code',
  CODE: 'Code', HR: 'Divider', TEXTAREA: 'Field', SELECT: 'Field'
};

const ROLE_MAP: Record<string, string> = {
  dialog: 'Modal', tablist: 'Tabs', tab: 'Tab', menu: 'Menu', menubar: 'Menu',
  navigation: 'Navigation', banner: 'Header', main: 'Main', contentinfo: 'Footer',
  button: 'Button', form: 'Form', list: 'List', listitem: 'Item', img: 'Image',
  search: 'Search', complementary: 'Aside'
};

const CARD_RE = /(card|tile|box|panel|module|feature|testimonial|pricing|plan|step|benefit|item)/i;
const HERO_HINT_RE = /(hero|landing|intro|headline|masthead)/i;

export interface DomResult {
  tree: DomNode;
  components: ComponentInfo[];
  warnings: string[];
}

interface Registry {
  count: number;
  tags: Set<string>;
  roles: Set<string>;
  note?: string;
}

interface Budget {
  depth: number;
  nodes: number;
}

let counter = 1;

export function analyzeDom(doc: Document): DomResult {
  counter = 1;
  const registry = new Map<string, Registry>();
  const warnings: string[] = [];
  const budget: Budget = { depth: 0, nodes: 0 };

  const rootEl = doc.body ?? doc.documentElement;
  const tree =
    buildNode(rootEl, 0, budget, registry, warnings) ?? { id: 0, tag: 'body', type: 'Main' as string };

  const components: ComponentInfo[] = [];
  for (const [type, info] of registry) {
    components.push({
      type,
      label: type,
      count: info.count,
      tags: [...info.tags].slice(0, 4),
      roles: [...info.roles].slice(0, 4),
      note: info.note
    });
  }
  components.sort((a, b) => b.count - a.count);

  if (budget.nodes >= 480) warnings.push('The page has a very large DOM; only a representative structure was captured.');
  return { tree, components: components.slice(0, 28), warnings };
}

function bump(registry: Map<string, Registry>, type: string, el: Element) {
  let info = registry.get(type);
  if (!info) {
    info = { count: 0, tags: new Set(), roles: new Set() };
    registry.set(type, info);
  }
  info.count++;
  info.tags.add(el.tagName.toLowerCase());
  const role = el.getAttribute('role');
  if (role) info.roles.add(role);
}

function buildNode(
  el: Element,
  depth: number,
  budget: Budget,
  registry: Map<string, Registry>,
  warnings: string[],
  parentType?: string
): DomNode | null {
  budget.nodes++;
  if (budget.depth < depth) budget.depth = depth;
  if (depth > 7 || budget.nodes > 480) {
    if (budget.nodes > 480 && !warnings.includes('node-limit')) warnings.push('node-limit');
    return null;
  }

  const tag = el.tagName;
  if (SKIP_TAGS.has(tag)) return null;
  if (!el.children.length && !(el.textContent ?? '').trim()) return null;

  const cls = classify(el, depth, parentType);
  if (cls.type) bump(registry, cls.type, el);

  const node: DomNode = {
    id: counter++,
    tag: tag.toLowerCase(),
    type: cls.type || clsTag(tag)
  };
  if (cls.note) node.role = cls.note;
  const h = /^H[1-6]$/.test(tag);
  if (h) node.headingLevel = parseInt(tag[1], 10);

  const label = labelOf(el, depth);
  if (label) node.label = label;

  /* Repeated siblings collapse into a single representative node. */
  const children = Array.from(el.children).filter((c) => !SKIP_TAGS.has(c.tagName) && hasContent(c));
  if (children.length > 1) {
    const groups = new Map<string, { sig: string; els: Element[] }>();
    for (const c of children) {
      const clsNames = Array.from(c.classList).slice(0, 3).sort().join('.');
      const sig = `${c.tagName.toLowerCase()}|${clsNames}`;
      let g = groups.get(sig);
      if (!g) {
        g = { sig, els: [] };
        groups.set(sig, g);
      }
      g.els.push(c);
    }
    const repeated = [...groups.values()].filter((g) => g.els.length >= 3);
    if (repeated.length === 1 && repeated[0].els.length >= 3 && repeated[0].els.length / children.length > 0.6) {
      const g = repeated[0];
      node.count = g.els.length;
      if (!cls.type || cls.type === 'Section' || cls.type === 'Div') {
        node.type = 'CardGrid';
        node.role = `${g.els.length} repeated units`;
      }
      const first = buildNode(g.els[0], depth + 1, budget, registry, warnings, node.type);
      if (first) {
        first.count = g.els.length;
        first.role = first.role ? `${first.role} ×${g.els.length}` : `repeated ×${g.els.length}`;
        node.children = [first];
      }
      return node;
    }
  }

  const childNodes: DomNode[] = [];
  let scanned = 0;
  for (const c of children) {
    if (scanned++ >= 24) break;
    const child = buildNode(c, depth + 1, budget, registry, warnings, node.type);
    if (child) childNodes.push(child);
  }
  if (childNodes.length) node.children = childNodes;

  return node;
}

function hasContent(el: Element): boolean {
  if (el.children.length) return true;
  const t = (el.textContent ?? '').replace(/\s+/g, '');
  return t.length > 0 || el.tagName === 'IMG' || el.tagName === 'SVG' || el.tagName === 'HR' || el.tagName === 'VIDEO';
}

function clsTag(tag: string): string {
  if (/^H[1-6]$/.test(tag)) return 'Heading';
  return SEMANTIC_MAP[tag] ?? (tag === 'DIV' ? 'Div' : 'Div');
}

interface ClassifyResult {
  type?: string;
  note?: string;
}

function classify(el: Element, depth: number, parentType?: string): ClassifyResult {
  const tag = el.tagName;

  const role = el.getAttribute('role');
  if (role && ROLE_MAP[role]) return { type: ROLE_MAP[role] };
  if (el.getAttribute('aria-roledescription') === 'carousel') return { type: 'Carousel' };
  if (el.getAttribute('aria-haspopup')) return { type: 'Menu' };
  if (el.hasAttribute('aria-expanded')) return { type: 'Dropdown' };

  if (tag === 'HEADER') {
    return el.querySelector('nav') || el.querySelector('[role="navigation"]') ? { type: 'Navbar' } : { type: 'Header' };
  }
  if (SEMANTIC_MAP[tag]) return { type: SEMANTIC_MAP[tag] };

  if (tag === 'DIV' || tag === 'SECTION') {
    const clsStr = el.className?.toString?.() ?? '';
    if (depth <= 1 && clsStr.toLowerCase().match(HERO_HINT_RE)) {
      const hasHeading = !!el.querySelector('h1, h2');
      if (hasHeading) return { type: 'Hero', note: 'hero region' };
    }
    if (clsStr.match(CARD_RE) && el.querySelector('h2, h3, h4')) return { type: 'Card' };
    return { type: tag === 'SECTION' ? 'Section' : 'Div' };
  }

  return { type: 'Div' };
}

function labelOf(el: Element, depth: number): string | undefined {
  const aria = el.getAttribute('aria-label');
  if (aria && aria.trim()) return aria.trim().slice(0, 60);
  const alt = el.getAttribute('alt');
  if (alt && alt.trim()) return `img: ${alt.trim().slice(0, 50)}`;
  const title = el.getAttribute('title');
  if (title && title.trim()) return title.trim().slice(0, 60);
  const placeholder = el.getAttribute('placeholder');
  if (placeholder && placeholder.trim()) return `input: ${placeholder.trim().slice(0, 50)}`;
  if (el.tagName === 'IMG') {
    const src = el.getAttribute('src') ?? '';
    return src ? `img: ${src.split('/').pop()?.slice(0, 40) ?? src.slice(0, 40)}` : undefined;
  }
  if (el.tagName === 'A' && el.children.length === 0) return undefined;
  const text = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
  if (text && text.length > 0) return text.slice(0, 70);
  return undefined;
}
