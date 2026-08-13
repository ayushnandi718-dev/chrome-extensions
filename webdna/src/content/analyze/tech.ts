import type { TechSignal } from '../../shared/types';

interface Signal {
  name: string;
  category: TechSignal['category'];
  test: (doc: Document, win: Window) => boolean;
  weight: number;
  note?: string;
}

const TAILWIND_RE = /^(flex|grid|block|hidden|inline|items-[a-z]+|justify-[a-z]+|content-[a-z]+|gap-[0-9.]+|p[xytb]?-[0-9]+|m[xytb]?-[0-9]+|w-[0-9]+|h-[0-9]+|max-w-[a-z0-9]+|min-h-[a-z0-9]+|text-[a-z0-9]+|font-[a-z0-9]+|bg-[a-z0-9]+|rounded-[a-z0-9]+|border-[a-z0-9]+|shadow-[a-z0-9]+|leading-[0-9]+|tracking-[a-z0-9]+|uppercase|lowercase|capitalize|overflow-[a-z]+|relative|absolute|fixed|sticky|z-[0-9]+|opacity-[0-9]+|transition[a-z-]*|duration-[0-9]+|ease-[a-z]+|cursor-[a-z]+|object-[a-z]+|space-[xy]-[0-9]+)$/;
const BOOTSTRAP_RE = /^(container|container-[a-z]+|row|col|col-[a-z0-9-]+|btn|btn-[a-z]+|navbar|nav-item|nav-link|card|badge|alert|modal|dropdown|form-control|d-flex|text-[a-z]+|bg-[a-z]+|mt-[0-9]+|mb-[0-9]+)$/;

const SIGNALS: Signal[] = [
  { name: 'Next.js', category: 'framework', weight: 35, test: (d, w) => '__NEXT_DATA__' in w || !!d.getElementById('__next') },
  { name: 'Next.js', category: 'framework', weight: 25, test: (d) => !!d.querySelector('script[src*="/_next/static/"], link[href*="/_next/static/"]') },
  { name: 'React', category: 'framework', weight: 30, test: (d) => !!d.querySelector('[data-reactroot], [id="root"], [id="app"], [data-reactid]') },
  { name: 'React', category: 'framework', weight: 20, test: (d, w) => 'React' in w || '__REACT_DEVTOOLS_GLOBAL_HOOK__' in w },
  { name: 'Vue', category: 'framework', weight: 30, test: (d) => !!d.querySelector('[data-v-], #__nuxt, [data-v-app]') },
  { name: 'Vue', category: 'framework', weight: 25, test: (d, w) => '__VUE__' in w || '__VUE_DEVTOOLS_GLOBAL_HOOK__' in w },
  { name: 'Nuxt', category: 'framework', weight: 40, test: (d, w) => '__NUXT__' in w },
  { name: 'Angular', category: 'framework', weight: 35, test: (d) => !!d.querySelector('[ng-version], [_ngcontent-], [ng-reflect-]') },
  { name: 'Angular', category: 'framework', weight: 25, test: (d, w) => 'ng' in w && !!(w as Record<string, unknown>).ng },
  { name: 'Svelte', category: 'framework', weight: 35, test: (d) => !!d.querySelector('[data-svelte-]') },
  { name: 'Svelte', category: 'framework', weight: 20, test: (d, w) => '__svelte__' in w },
  { name: 'Astro', category: 'framework', weight: 40, test: (d) => !!d.querySelector('[data-astro-*]') },
  { name: 'Astro', category: 'framework', weight: 25, test: (d) => /astro/i.test(generatorOf(d)) },
  { name: 'Remix', category: 'framework', weight: 40, test: (d, w) => '__remixContext' in w },
  { name: 'Gatsby', category: 'framework', weight: 40, test: (d, w) => '___gatsby' in w || !!d.getElementById('___gatsby') },
  { name: 'WordPress', category: 'builder', weight: 35, test: (d) => /wp-content|wp-includes/i.test(d.location.href) || !!d.querySelector('script[src*="wp-content"], link[href*="wp-content"]') },
  { name: 'WordPress', category: 'builder', weight: 25, test: (d) => /wordpress/i.test(generatorOf(d)) },
  { name: 'Shopify', category: 'builder', weight: 40, test: (d) => /cdn\.shopify\.com/i.test(d.location.href) || !!d.querySelector('script[src*="cdn.shopify.com"]') },
  { name: 'Shopify', category: 'builder', weight: 20, test: (d, w) => 'Shopify' in w },
  { name: 'Wix', category: 'builder', weight: 35, test: (d, w) => 'wix' in w || !!d.querySelector('script[src*="wixstatic.com"]') },
  { name: 'Webflow', category: 'builder', weight: 35, test: (d) => !!d.querySelector('[class^="w-"], [class*=" w-"]') },
  { name: 'Webflow', category: 'builder', weight: 25, test: (d) => /webflow/i.test(generatorOf(d)) || (window as unknown as Record<string, unknown>).Webflow !== undefined },
  { name: 'Framer', category: 'builder', weight: 40, test: (d, w) => 'Framer' in w || !!d.getElementById('framer-app') || /framer\.com/i.test(d.location.hostname) },
  { name: 'Tailwind CSS', category: 'styling', weight: 35, test: tailwindTest },
  { name: 'Tailwind CSS', category: 'styling', weight: 20, test: (d) => !!d.querySelector('link[href*="tailwind"], script[src*="tailwindcss"]') },
  { name: 'Bootstrap', category: 'styling', weight: 35, test: bootstrapTest },
  { name: 'Bootstrap', category: 'styling', weight: 20, test: (d) => !!d.querySelector('link[href*="bootstrap"]') },
  { name: 'CSS-in-JS', category: 'styling', weight: 20, test: (d) => !!d.querySelector('style[data-emotion], style[data-styled-components], style[data-css]') },
  { name: 'GSAP', category: 'animation', weight: 35, test: (d, w) => 'gsap' in w },
  { name: 'GSAP', category: 'animation', weight: 15, test: (d) => !!d.querySelector('script[src*="gsap"]') },
  { name: 'Framer Motion', category: 'animation', weight: 30, test: (d, w) => 'FramerMotionConfig' in w },
  { name: 'AOS', category: 'animation', weight: 20, test: (d) => !!d.querySelector('[data-aos]') },
  { name: 'jQuery', category: 'other', weight: 25, test: (d, w) => 'jQuery' in w || !!('$' in w && (w as Record<string, unknown>).$) },
  { name: 'Three.js', category: 'other', weight: 20, test: (d, w) => 'THREE' in w },
  { name: 'Lenis', category: 'animation', weight: 15, test: (d) => !!d.querySelector('[data-lenis]') || /lenis/i.test(document.body?.className ?? '') }
];

function generatorOf(d: Document): string {
  return (d.querySelector('meta[name="generator"]')?.getAttribute('content') ?? '').toLowerCase();
}

function tokenScore(d: Document, re: RegExp): number {
  let hits = 0;
  let total = 0;
  const els = d.querySelectorAll('[class]');
  for (let i = 0; i < els.length && i < 500; i++) {
    const cls = els[i].getAttribute('class') ?? '';
    for (const tok of cls.split(/\s+/)) {
      if (!tok || tok.length < 2 || /^[a-z]+$/.test(tok)) continue;
      total++;
      if (re.test(tok)) hits++;
    }
  }
  if (total < 30) return 0;
  return hits / total;
}

function tailwindTest(d: Document): boolean {
  return tokenScore(d, TAILWIND_RE) >= 0.35;
}

function bootstrapTest(d: Document): boolean {
  return tokenScore(d, BOOTSTRAP_RE) >= 0.25;
}

export interface TechResult {
  technology: TechSignal[];
  warnings: string[];
}

export function analyzeTech(doc: Document, win: Window): TechResult {
  const scores = new Map<string, TechSignal>();
  for (const sig of SIGNALS) {
    let matched = false;
    try {
      matched = sig.test(doc, win);
    } catch {
      matched = false;
    }
    if (!matched) continue;
    const existing = scores.get(sig.name);
    if (existing) {
      existing.confidence = Math.min(97, existing.confidence + sig.weight);
    } else {
      scores.set(sig.name, { name: sig.name, category: sig.category, confidence: 25 + sig.weight });
    }
  }
  const technology = [...scores.values()].sort((a, b) => b.confidence - a.confidence).slice(0, 8);

  const warnings: string[] = [];
  const frameworks = technology.filter((t) => t.category === 'framework');
  if (frameworks.length === 0) warnings.push('No framework signals detected — the site may be static HTML or heavily obfuscated.');

  return { technology, warnings };
}
