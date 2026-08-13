import type { InteractionInfo } from '../../shared/types';
import { firstText, isVisible, maxTransitionDuration, parseDuration, shortSelector } from './utils';

export interface InteractionsResult {
  interactions: InteractionInfo[];
  warnings: string[];
}

export function analyzeInteractions(doc: Document): InteractionsResult {
  const warnings: string[] = [];
  const interactions: InteractionInfo[] = [];
  const seen = new Set<string>();

  function push(kind: string, element: string, details: string[]) {
    const key = `${kind}|${element}`;
    if (seen.has(key)) return;
    seen.add(key);
    if (kind === 'none') return;
    interactions.push({ kind, element, details });
  }

  /* Hover transitions on interactive elements */
  const hoverGroups = new Map<string, { count: number; duration: number; props: Set<string>; sample: string }>();
  const interactive = doc.querySelectorAll(
    'a, button, [role="button"], input[type="submit"], [class*="card"], [class*="tile"], [class*="nav"] a, [class*="menu"] li'
  );
  for (let i = 0; i < interactive.length && i < 160; i++) {
    const el = interactive[i];
    if (!isVisible(el)) continue;
    const cs = getComputedStyle(el);
    const props = cs.transitionProperty;
    if (props === 'none' || props === 'all' && cs.transitionDuration === '0s') continue;
    const dur = maxTransitionDuration(cs);
    if (dur <= 0 || dur > 2000) continue;
    const isHover = /color|background|shadow|transform|opacity|border/.test(props) && getComputedStyle(el).cursor === 'pointer';
    const kind = el.tagName === 'A' ? 'link' : el.tagName === 'BUTTON' ? 'button' : /card|tile/.test(el.className?.toString?.() ?? '') ? 'card' : 'element';
    if (!isHover && dur === 0) continue;
    const key = kind;
    let g = hoverGroups.get(key);
    if (!g) {
      g = { count: 0, duration: 0, props: new Set(), sample: '' };
      hoverGroups.set(key, g);
    }
    g.count++;
    g.duration = Math.max(g.duration, dur);
    props.split(',').map((p) => p.trim()).filter(Boolean).forEach((p) => g.props.add(p));
    if (!g.sample) g.sample = shortSelector(el, doc.body);
  }
  for (const [kind, g] of hoverGroups) {
    if (g.count < 1) continue;
    push('hover', `${kind === 'card' ? 'Card' : kind === 'link' ? 'Link' : kind === 'button' ? 'Button' : 'Element'}`,
      [`${g.count}+ elements transition ${[...g.props].slice(0, 4).join(', ')} in ~${Math.round(g.duration)}ms`, `sample: ${g.sample}`]);
  }

  /* Dropdowns / menus */
  const hasPopup = doc.querySelectorAll('[aria-haspopup], [aria-expanded]');
  if (hasPopup.length) {
    push('dropdown', 'Navbar menus', [`${hasPopup.length} elements expose menu state via aria-haspopup / aria-expanded`]);
  }

  /* Accordions */
  const accordions = doc.querySelectorAll('details, [role="tabpanel"][hidden], [aria-expanded][aria-controls]');
  if (accordions.length) {
    const details = doc.querySelectorAll('details');
    if (details.length) push('accordion', 'Accordion', [`${details.length} <details> elements`]);
    else push('accordion', 'Expandable sections', [`${accordions.length} elements toggle visibility`]);
  }

  /* Modals / dialogs */
  const dialogs = doc.querySelectorAll('[role="dialog"], dialog');
  if (dialogs.length) {
    const triggers = doc.querySelectorAll('[data-modal-target], [data-open-modal], [aria-controls][data-toggle]');
    push('modal', 'Modal dialog', [`${dialogs.length} dialog(s) detected`, triggers.length ? `${triggers.length} trigger(s)` : 'trigger detection uncertain']);
  }

  /* Tabs */
  const tablists = doc.querySelectorAll('[role="tablist"]');
  if (tablists.length) {
    push('tabs', 'Tab panel', [`${tablists.length} tablist(s)`]);
  }

  /* Carousels */
  const carousels = doc.querySelectorAll('[aria-roledescription="carousel"], [class*="carousel"], [class*="slider"]');
  if (carousels.length) {
    push('carousel', 'Carousel', [`${carousels.length} carousel/slider container(s)`]);
  }

  /* Scrollable tracks (horizontal) */
  let scrollTracks = 0;
  const scrollables = doc.querySelectorAll('[class*="scroll"], [class*="track"], [data-scroll-container]');
  for (let i = 0; i < scrollables.length && i < 20; i++) {
    const el = scrollables[i];
    if (el.scrollWidth > el.clientWidth + 8 && getComputedStyle(el).overflowX === 'auto') scrollTracks++;
  }
  if (scrollTracks) push('carousel', 'Scroll track', [`${scrollTracks} horizontally scrollable container(s)`]);

  /* Tooltips */
  const tooltips = doc.querySelectorAll('[role="tooltip"], [aria-describedby]');
  if (tooltips.length) push('tooltip', 'Tooltips', [`${tooltips.length} tooltip-related element(s)`]);

  /* Scroll-reveal */
  const reveal = doc.querySelectorAll('[data-aos], [data-sal], [class*="reveal"], [class*="aos"], [class*="fade-in"], [class*="animate-on-scroll"]');
  if (reveal.length) {
    const sample = firstText(reveal[0], 40);
    push('scroll-reveal', 'Scroll reveal', [`${reveal.length} element(s) animate on scroll`, sample ? `e.g. "${sample}"` : ''].filter(Boolean));
  }

  /* Counters / stats */
  const counters = doc.querySelectorAll('[data-count], [class*="counter"], [class*="stat"], [class*="number"]');
  if (counters.length) push('counter', 'Stat counters', [`${counters.length} stat/counter element(s)`]);

  /* Forms */
  const forms = doc.querySelectorAll('form');
  if (forms.length) {
    const inputs = doc.querySelectorAll('form input, form textarea, form select');
    push('form', 'Forms', [`${forms.length} form(s), ${inputs.length} field(s)`]);
  }

  /* Smooth scroll / anchor navigation */
  const smooth = getComputedStyle(doc.documentElement).scrollBehavior === 'smooth';
  const anchors = doc.querySelectorAll('a[href^="#"]');
  if (anchors.length) push('navigation', 'Anchor navigation', [`${anchors.length} in-page anchor link(s)${smooth ? '; smooth scrolling is enabled' : ''}`]);

  /* Navbar sticky behavior */
  const header = doc.querySelector('header, [role="banner"]');
  if (header) {
    const cs = getComputedStyle(header);
    if (cs.position === 'sticky') push('sticky', 'Navbar', ['sticky after scroll', `top: ${cs.top ?? '0'}`]);
    else if (cs.position === 'fixed') push('sticky', 'Navbar', ['fixed at top', `z-index: ${cs.zIndex}`]);
  }

  /* Back-to-top */
  const backTop = doc.querySelector('[class*="back-to-top"], [id*="back-to-top"], a[href="#top"]');
  if (backTop) push('button', 'Back-to-top', ['floating action appears after scrolling']);

  return { interactions, warnings };
}

export function collectHoverDuration(doc: Document): number | undefined {
  void parseDuration;
  const els = doc.querySelectorAll('a, button, [class*="card"]');
  let max = 0;
  for (let i = 0; i < els.length && i < 80; i++) {
    max = Math.max(max, maxTransitionDuration(getComputedStyle(els[i])));
  }
  return max > 0 ? Math.round(max) : undefined;
}
