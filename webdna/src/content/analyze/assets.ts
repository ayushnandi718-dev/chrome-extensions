import type { AssetInfo } from '../../shared/types';

export interface AssetsResult {
  assets: AssetInfo[];
  warnings: string[];
}

const FONT_RE = /url\(['"]?([^'")]+\.(?:woff2?|ttf|otf|eot)[^'")]*)\)/gi;
const IMG_RE = /url\(['"]?([^'")]+\.(?:png|jpe?g|webp|gif|avif|svg)[^'")]*)\)/gi;

export function analyzeAssets(doc: Document): AssetsResult {
  const assets: AssetInfo[] = [];
  const warnings: string[] = [];
  const seen = new Set<string>();
  const host = doc.location.host;

  function add(asset: Omit<AssetInfo, 'url'>, url: string) {
    if (!url) return;
    if (seen.has(url)) return;
    seen.add(url);
    assets.push({ ...asset, url: url.slice(0, 300) });
  }

  /* Images */
  const imgs = Array.from(doc.images);
  const header = doc.querySelector('header, [role="banner"]');
  const heroRegion = findHero(doc);
  for (let i = 0; i < imgs.length && i < 120; i++) {
    const img = imgs[i];
    const rect = img.getBoundingClientRect();
    const src = (img.currentSrc || img.src || '').trim();
    if (!src || src.startsWith('data:image/svg+xml;base64,') && src.length > 4000) {
      /* skip huge inline data URIs */
      if (src.startsWith('data:')) continue;
    }
    let kind: AssetInfo['kind'] = 'image';
    if (header && header.contains(img)) kind = 'logo';
    else if (heroRegion && heroRegion.contains(img) && rect.width >= 320) kind = 'hero';
    else if (img.closest('svg')) kind = 'icon';
    const small = rect.width <= 96 && rect.height <= 96;
    if (kind === 'image' && small) kind = 'icon';
    const dims = { width: img.naturalWidth || undefined, height: img.naturalHeight || undefined };
    add({ kind, type: 'img', width: dims.width, height: dims.height, usage: usageOf(img), reusable: kind === 'logo' || kind === 'icon' }, src);
  }

  /* Inline SVGs used as icons */
  let svgCount = 0;
  const svgs = doc.querySelectorAll('svg');
  for (let i = 0; i < svgs.length && i < 40; i++) {
    const svg = svgs[i];
    if (svg.querySelector('image')) continue;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 1 || rect.height <= 1) continue;
    const id = svg.id ? `#${svg.id}` : `inline-svg-${i + 1}`;
    svgCount++;
    if (svgCount > 8) break;
    add({ kind: rect.width > 160 ? 'image' : 'icon', type: 'svg', width: Math.round(rect.width), height: Math.round(rect.height), usage: `inline SVG ${svgCount > 1 ? 'icon set' : 'graphic'}`, reusable: true }, id);
  }

  /* Videos */
  const videos = doc.querySelectorAll('video');
  for (let i = 0; i < videos.length && i < 10; i++) {
    const v = videos[i] as HTMLVideoElement;
    const poster = v.poster;
    if (poster) add({ kind: 'image', type: 'img', usage: 'video poster', reusable: false }, poster);
    const src = v.currentSrc || v.src || v.querySelector('source')?.getAttribute('src');
    if (src) add({ kind: 'video', type: 'video', reusable: false }, src);
  }

  /* Background images on sections */
  let bgScanned = 0;
  const sections = doc.querySelectorAll('section, header, footer, main, aside, [class*="hero"], [class*="banner"]');
  for (let i = 0; i < sections.length && i < 60; i++) {
    const el = sections[i];
    const cs = getComputedStyle(el);
    const all = `${cs.backgroundImage} ${cs.background}`;
    if (!all || all === 'none' || all.includes('gradient')) continue;
    const m = all.match(IMG_RE);
    if (m) {
      const url = m[1].trim();
      if (!url.startsWith('data:')) {
        bgScanned++;
        if (bgScanned <= 10) add({ kind: 'background', type: 'img', usage: 'section background', reusable: false }, url);
      }
    }
  }

  /* Favicons / icons */
  const favs = doc.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]');
  for (const f of favs) {
    const href = f.getAttribute('href');
    if (href) add({ kind: 'icon', type: 'icon', usage: 'site icon', reusable: true }, new URL(href, doc.location.href).href);
  }

  /* Web fonts */
  try {
    const fontUrls = new Set<string>();
    for (const sheet of Array.from(doc.styleSheets)) {
      try {
        const rules = sheet.cssRules;
        if (!rules) continue;
        for (const rule of Array.from(rules)) {
          if (rule instanceof CSSFontFaceRule) {
            const css = rule.cssText;
            const m = css.match(FONT_RE);
            if (m) fontUrls.add(m[1]);
          } else if (rule instanceof CSSMediaRule) {
            for (const r of Array.from(rule.cssRules)) {
              if (r instanceof CSSFontFaceRule) {
                const m = r.cssText.match(FONT_RE);
                if (m) fontUrls.add(m[1]);
              }
            }
          }
        }
      } catch {
        /* cross-origin stylesheet — skip */
      }
    }
    for (const sheet of Array.from(doc.querySelectorAll('link[rel="stylesheet"], link[as="font"], link[rel="preload"]'))) {
      const href = sheet.getAttribute('href') ?? '';
      if (/\.(woff2?|ttf|otf|eot)/i.test(href)) fontUrls.add(href);
    }
    for (const url of fontUrls) {
      let full: string;
      try {
        full = new URL(url, doc.location.href).href;
      } catch {
        continue;
      }
      add({ kind: 'font', type: 'font', usage: 'web font', reusable: true }, full);
    }
  } catch {
    /* ignore */
  }

  const hostAssets = assets.filter((a) => a.url.includes(host) || a.url.startsWith('#') || a.url.startsWith('/'));
  const external = assets.filter((a) => !a.url.includes(host));
  if (external.length > 6) {
    warnings.push(`${external.length} external assets detected; hotlinking is not guaranteed across sites.`);
  }
  void hostAssets;

  return { assets, warnings };
}

function usageOf(img: HTMLImageElement): string | undefined {
  const rect = img.getBoundingClientRect();
  const alt = img.getAttribute('alt');
  if (alt) return `img alt="${alt.slice(0, 40)}"`;
  if (img.closest('header, [role="banner"]')) return 'header logo';
  if (img.closest('nav')) return 'navigation logo';
  if (rect.width >= 600 && rect.height >= 300) return 'large visual';
  return undefined;
}

function findHero(doc: Document): Element | null {
  const direct = doc.querySelector('main > section, main > div');
  const hero = doc.querySelector('[class*="hero"], [class*="Hero"]');
  return hero ?? direct;
}
