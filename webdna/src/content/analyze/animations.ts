import type { AnimationInfo } from '../../shared/types';
import { maxTransitionDuration, shortSelector } from './utils';

export interface AnimationsResult {
  animations: AnimationInfo[];
  warnings: string[];
}

export function analyzeAnimations(doc: Document): AnimationsResult {
  const warnings: string[] = [];
  const animations: AnimationInfo[] = [];
  const keyframes = new Set<string>();
  const seen = new Set<string>();

  function push(a: AnimationInfo) {
    const key = `${a.element}|${a.property}`;
    if (seen.has(key)) return;
    seen.add(key);
    animations.push(a);
  }

  /* @keyframes from stylesheets */
  try {
    for (const sheet of Array.from(doc.styleSheets)) {
      try {
        const rules = sheet.cssRules;
        if (!rules) continue;
        for (const rule of Array.from(rules)) {
          if (rule instanceof CSSKeyframesRule) keyframes.add(rule.name);
          else if (rule instanceof CSSMediaRule) {
            for (const r of Array.from(rule.cssRules)) {
              if (r instanceof CSSKeyframesRule) keyframes.add(r.name);
            }
          }
        }
      } catch {
        /* cross-origin stylesheet */
      }
    }
  } catch {
    /* ignore */
  }

  if (keyframes.size) {
    push({
      element: 'page',
      kind: 'keyframes',
      property: `@keyframes ${[...keyframes].slice(0, 10).join(', ')}`
    });
  }

  /* Elements with running animations */
  let animated = 0;
  const animatedEls = doc.querySelectorAll('*');
  for (let i = 0; i < animatedEls.length && animated < 8; i++) {
    const el = animatedEls[i];
    const cs = getComputedStyle(el);
    const name = cs.animationName;
    if (!name || name === 'none') continue;
    const dur = parseFloat(cs.animationDuration) * 1000 || 0;
    const easing = cs.animationTimingFunction;
    push({
      element: shortSelector(el, doc.body),
      kind: 'keyframes',
      property: name.slice(0, 40),
      duration: dur || undefined,
      easing
    });
    animated++;
  }

  /* Transition durations on interactive/hover targets (already scanned lightly) */
  const hoverDurations = new Map<string, number>();
  const hoverEls = doc.querySelectorAll('a, button, [role="button"], [class*="card"], [class*="tile"], nav li');
  for (let i = 0; i < hoverEls.length && i < 140; i++) {
    const el = hoverEls[i];
    const cs = getComputedStyle(el);
    const props = cs.transitionProperty;
    if (props === 'none') continue;
    const dur = maxTransitionDuration(cs);
    if (dur <= 0 || dur > 2500) continue;
    const base = /card|tile/.test(el.className?.toString?.() ?? '') ? 'cards' : el.tagName === 'A' ? 'links' : el.tagName === 'BUTTON' ? 'buttons' : 'nav';
    hoverDurations.set(base, Math.max(hoverDurations.get(base) ?? 0, dur));
  }
  for (const [group, dur] of hoverDurations) {
    push({ element: group, kind: 'transition', property: 'color/background/shadow/transform', duration: Math.round(dur), easing: 'ease' });
  }

  /* Scroll behavior */
  const smooth = getComputedStyle(doc.documentElement).scrollBehavior === 'smooth';
  if (smooth) {
    push({ element: 'page', kind: 'scroll-triggered', property: 'scroll-behavior', duration: 0, easing: 'smooth' });
  }

  /* Scroll-reveal / intersection hints */
  const reveal = doc.querySelectorAll('[data-aos], [data-sal], [class*="reveal"], [class*="aos"]');
  if (reveal.length) {
    push({ element: 'sections', kind: 'scroll-triggered', property: 'opacity/translateY', from: 'opacity 0, y 24px', to: 'opacity 1, y 0' });
    if (reveal.length > 4) warnings.push('Multiple scroll-triggered reveals detected; likely uses a library (AOS, GSAP ScrollTrigger, IntersectionObserver, Framer Motion).');
  }

  return { animations, warnings };
}
