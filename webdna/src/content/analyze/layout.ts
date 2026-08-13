import type { LayoutInfo, LayoutSection } from '../../shared/types';
import { countColumns, measureContainerWidth, shortSelector } from './utils';

const BLOCK_ROLE: Record<string, string> = {
  HEADER: 'Header', NAV: 'Navigation', FOOTER: 'Footer', MAIN: 'Main',
  ASIDE: 'Aside', SECTION: 'Section', ARTICLE: 'Article', FORM: 'Form'
};

export interface LayoutResult {
  layout: LayoutInfo;
  warnings: string[];
}

export function analyzeLayout(doc: Document): LayoutResult {
  const warnings: string[] = [];
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const containerMaxWidth = measureContainerWidth(doc, vw);

  /* Top-level sections */
  const sections: LayoutSection[] = [];
  const rootEls = Array.from(doc.body.children).filter((c) => c instanceof HTMLElement);
  const topEls: Element[] = rootEls;
  for (let i = 0; i < topEls.length && i < 30; i++) {
    const el = topEls[i];
    const cs = getComputedStyle(el);
    if (cs.display === 'none') continue;
    const rect = el.getBoundingClientRect();
    if (rect.height < 60 && !(el.tagName === 'HEADER' || el.tagName === 'FOOTER')) continue;
    const tag = el.tagName;
    const role = BLOCK_ROLE[tag] ?? (rect.height > 400 ? 'Section' : 'Block');
    const padTop = Math.round(parseFloat(cs.paddingTop) || 0);
    const padBottom = Math.round(parseFloat(cs.paddingBottom) || 0);
    const display = cs.display;
    const cols = countColumns(el);
    sections.push({
      role,
      tag: tag.toLowerCase(),
      padTop: padTop > 12 ? padTop : undefined,
      padBottom: padBottom > 12 ? padBottom : undefined,
      display,
      columns: cols > 1 ? cols : undefined,
      note: cols > 1 ? `${cols}-column layout` : display === 'grid' ? 'single-column grid' : undefined
    });
  }

  /* Sticky / fixed elements */
  const sticky: LayoutInfo['sticky'] = [];
  const fixed: LayoutInfo['fixed'] = [];
  const probeEls = doc.querySelectorAll(
    'header, nav, [class*="sticky"], [class*="fixed"], [class*="navbar"], [class*="floating"], [data-sticky]'
  );
  for (let i = 0; i < probeEls.length && i < 40; i++) {
    const el = probeEls[i];
    const cs = getComputedStyle(el);
    if (cs.position === 'sticky') {
      sticky.push({ selector: shortSelector(el), label: stickyLabel(el), top: cs.top || '0', z: parseInt(cs.zIndex) || undefined });
    } else if (cs.position === 'fixed') {
      fixed.push({ selector: shortSelector(el), label: stickyLabel(el), z: parseInt(cs.zIndex) || undefined });
    }
  }

  /* Grids with multiple columns */
  const grids: LayoutInfo['grids'] = [];
  let scanned = 0;
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_ELEMENT);
  let node: Node | null = walker.nextNode();
  while (node && scanned < 1400 && grids.length < 12) {
    scanned++;
    const el = node as HTMLElement;
    const cs = getComputedStyle(el);
    if (cs.display === 'grid') {
      const cols = countColumns(el);
      if (cols > 1) {
        grids.push({ columns: cols, gap: Math.round(parseFloat(cs.columnGap) || 0), sample: shortSelector(el) });
      }
    }
    node = walker.nextNode();
  }

  /* Routes from same-origin nav links */
  const routes: LayoutInfo['routes'] = [];
  const seen = new Set<string>();
  const hrefs = doc.querySelectorAll('a[href]');
  for (let i = 0; i < hrefs.length && routes.length < 12; i++) {
    const a = hrefs[i] as HTMLAnchorElement;
    const href = a.getAttribute('href');
    if (!href || /^(#|javascript:|mailto:|tel:|data:|blob:)/i.test(href)) continue;
    let url: URL;
    try {
      url = new URL(href, doc.location.href);
    } catch {
      continue;
    }
    if (url.origin !== doc.location.origin) continue;
    const path = url.pathname + url.search;
    if (path === '/') continue;
    if (seen.has(path)) continue;
    seen.add(path);
    routes.push({ label: (a.textContent ?? path).replace(/\s+/g, ' ').trim().slice(0, 40) || path, href: path });
  }

  return {
    layout: { viewport: { width: vw, height: vh }, scrollHeight: doc.documentElement.scrollHeight, containerMaxWidth, sections, sticky, fixed, grids, routes },
    warnings
  };
}

function stickyLabel(el: Element): string {
  const text = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
  if (!text) return el.tagName.toLowerCase();
  return text.slice(0, 30);
}
