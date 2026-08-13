import type { ResponsiveAnalysis, ResponsivePoint, TrackedSelector } from '../../shared/types';
import { countColumns, isVisible, measureContainerWidth } from './utils';

export const BREAKPOINT_LABELS: [number, string][] = [
  [1280, 'Desktop'], [1024, 'Desktop'], [768, 'Tablet'], [430, 'Mobile'], [390, 'Mobile'], [375, 'Mobile']
];

export function labelForWidth(width: number): string {
  for (const [w, label] of BREAKPOINT_LABELS) {
    if (width >= w - 2) return label;
  }
  return 'Narrow';
}

export function trackedSelectors(doc: Document): TrackedSelector[] {
  const out: TrackedSelector[] = [
    { selector: 'header, [role="banner"]', label: 'Navbar' },
    { selector: 'header nav a, [role="banner"] a', label: 'Nav links' },
    { selector: 'main, [role="main"]', label: 'Main content' },
    { selector: 'h1', label: 'H1 heading' },
    { selector: 'footer', label: 'Footer' }
  ];
  const sections = doc.querySelectorAll('main > section, main > div, body > section');
  for (let i = 0; i < sections.length && i < 6; i++) {
    out.push({ selector: `main > section:nth-of-type(${i + 1}), main > div:nth-of-type(${i + 1}), body > section:nth-of-type(${i + 1})`, label: `Section ${i + 1}` });
  }
  const hero = doc.querySelector('main > section, main > div') ?? doc.querySelector('[class*="hero"]');
  if (hero) out.push({ selector: heroHints(doc, hero), label: 'Hero' });
  return out;
}

function heroHints(doc: Document, hero: Element): string {
  const idx = Array.from(hero.parentElement?.children ?? []).indexOf(hero);
  if (idx >= 0 && hero.parentElement) {
    const tag = hero.parentElement.tagName.toLowerCase();
    const kids = hero.parentElement.children.length;
    return kids > 1 ? `${tag} > :nth-child(${idx + 1})` : `${tag} > *`;
  }
  return '[class*="hero"]';
}

export function probeResponsive(tracked: TrackedSelector[]): ResponsivePoint {
  const width = window.innerWidth;
  const doc = document;

  const hidden: ResponsivePoint['hidden'] = [];
  const missing: ResponsivePoint['missing'] = [];
  for (const t of tracked) {
    let els: NodeListOf<Element>;
    try {
      els = doc.querySelectorAll(t.selector);
    } catch {
      continue;
    }
    if (els.length === 0) {
      missing.push(t);
      continue;
    }
    let hiddenCount = 0;
    for (const el of els) {
      if (!isVisible(el)) hiddenCount++;
    }
    if (hiddenCount > 0) hidden.push({ ...t, count: hiddenCount });
  }

  /* Heading sizes */
  const headingSizes: ResponsivePoint['headingSizes'] = [];
  const h1 = doc.querySelector('h1');
  if (h1 && isVisible(h1)) headingSizes.push({ label: 'H1', size: Math.round(parseFloat(getComputedStyle(h1).fontSize)) });
  const h2s = doc.querySelectorAll('h2');
  for (let i = 0; i < h2s.length && i < 3; i++) {
    if (isVisible(h2s[i])) headingSizes.push({ label: `H2#${i + 1}`, size: Math.round(parseFloat(getComputedStyle(h2s[i]).fontSize)) });
  }

  /* Nav mode */
  let nav = 'unknown';
  const header = doc.querySelector('header, [role="banner"]');
  if (header) {
    const links = header.querySelectorAll('nav a');
    let visibleLinks = 0;
    for (const l of links) if (isVisible(l)) visibleLinks++;
    const burger = header.querySelector('[aria-label*="menu" i], [aria-label*="Menu" i], button[class*="menu" i], button[class*="burger" i], [class*="hamburger"], [data-bs-toggle]');
    if (visibleLinks > 0) nav = `links visible (${visibleLinks})`;
    else if (burger) nav = 'hamburger menu';
    else nav = 'navigation hidden';
  }

  /* Column layout for key containers */
  const columns: ResponsivePoint['columns'] = [];
  const heroEl = doc.querySelector('main > section, main > div') ?? doc.querySelector('[class*="hero"]');
  if (heroEl) columns.push({ selector: 'hero', label: 'Hero', count: countColumns(heroEl) });
  const grid = doc.querySelector('main > section:nth-of-type(2)');
  if (grid) columns.push({ selector: 'section-2', label: 'Grid section', count: countColumns(grid) });

  const overflow = doc.documentElement.scrollWidth > doc.documentElement.clientWidth + 2;
  const notes: string[] = [];
  if (overflow) notes.push('Horizontal overflow detected');

  return {
    width,
    label: labelForWidth(width),
    hidden,
    missing,
    headingSizes,
    containerWidth: measureContainerWidth(doc, width),
    overflow,
    nav,
    columns,
    notes
  };
}

export function buildResponsiveSummary(a: ResponsiveAnalysis): string[] {
  const out: string[] = [];
  const desk = a.desktop;
  const tab = a.tablet;
  const mob = a.mobile;

  if (desk.nav) out.push(`Desktop: ${desk.nav}.`);
  if (tab && tab.nav) {
    if (tab.nav !== desk.nav) out.push(`Tablet (~${tab.width}px): ${tab.nav} (vs ${desk.nav} on desktop).`);
  }
  if (mob && mob.nav) {
    if (mob.nav !== (tab?.nav ?? desk.nav)) out.push(`Mobile (~${mob.width}px): ${mob.nav}.`);
  }

  const dCols = new Map(desk.columns.map((c) => [c.label, c.count]));
  for (const [label, count] of dCols) {
    const tCount = tab?.columns.find((c) => c.label === label)?.count;
    const mCount = mob?.columns.find((c) => c.label === label)?.count;
    if (mCount !== undefined && mCount !== count) {
      out.push(`${label} switches from ${count} column${count > 1 ? 's' : ''} on desktop to ${mCount} column${mCount > 1 ? 's' : ''} on mobile.`);
    } else if (tCount !== undefined && tCount !== count) {
      out.push(`${label} switches from ${count} column${count > 1 ? 's' : ''} to ${tCount} on tablet.`);
    }
  }

  const dH1 = desk.headingSizes.find((h) => h.label === 'H1')?.size;
  const mH1 = mob?.headingSizes.find((h) => h.label === 'H1')?.size;
  if (dH1 && mH1 && mH1 !== dH1) {
    out.push(`H1 scales from ${dH1}px (desktop) to ${mH1}px (mobile).`);
  }

  const dC = desk.containerWidth;
  const mC = mob?.containerWidth;
  if (dC && mC && mC !== dC) out.push(`Content container narrows from ${dC}px to ${mC}px.`);

  if (mob?.overflow) out.push(`Horizontal overflow present at ${mob.width}px — must be fixed.`);
  if (mob && mob.missing.some((m) => m.label === 'Hero')) out.push('Hero content not detected in the mobile probe (may be lazy-loaded or hidden).');

  if (out.length === 0) out.push('No major layout changes detected across the probed widths.');
  return out;
}
