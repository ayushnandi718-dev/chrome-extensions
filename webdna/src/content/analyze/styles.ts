import type { ColorToken, DesignSystem, FontToken, TypographyToken, ValueToken } from '../../shared/types';
import {
  clusterNumbers, colorDistance, firstText, luminance, maxTransitionDuration, parseDuration,
  toHex, visibleArea
} from './utils';

interface ColorAgg {
  hex: string;
  count: number;
  area: number;
  asBg: number;
  asText: number;
  asBorder: number;
  samples: string[];
}

interface TypeAgg {
  key: string;
  family: string;
  sizePx: number;
  weight: number;
  lineHeight: number;
  letterSpacing: string;
  transform: string;
  count: number;
  tags: Map<string, number>;
  samples: string[];
}

const TYPE_ROLE: Record<string, string> = {
  H1: 'Display heading', H2: 'Section heading', H3: 'Subheading',
  H4: 'Small heading', H5: 'Small heading', H6: 'Small heading',
  P: 'Body', BUTTON: 'Button', A: 'Link', INPUT: 'Input', SELECT: 'Input',
  TEXTAREA: 'Input', SMALL: 'Caption', CODE: 'Code', BLOCKQUOTE: 'Quote'
};

export interface StyleResult {
  designSystem: DesignSystem;
  warnings: string[];
}

export function analyzeStyles(doc: Document, containerMaxWidth?: number): StyleResult {
  const warnings: string[] = [];
  const colors = new Map<string, ColorAgg>();
  const types = new Map<string, TypeAgg>();
  const fonts = new Map<string, number>();
  const spacingVals: number[] = [];
  const radiusVals: number[] = [];
  const shadows = new Map<string, number>();
  const gradients = new Map<string, number>();
  const bodyBgRaw = getComputedStyle(doc.body).backgroundColor;
  const bodyTextRaw = getComputedStyle(doc.body).color;

  function noteColor(raw: string | undefined, ctx: 'bg' | 'text' | 'border', el: Element, weight = 1) {
    if (!raw) return;
    const hex = toHex(raw);
    if (!hex) return;
    let agg = colors.get(hex);
    if (!agg) {
      agg = { hex, count: 0, area: 0, asBg: 0, asText: 0, asBorder: 0, samples: [] };
      colors.set(hex, agg);
    }
    agg.count += weight;
    if (ctx === 'bg') agg.asBg += weight;
    if (ctx === 'text') agg.asText += weight;
    if (ctx === 'border') agg.asBorder += weight;
    agg.area += visibleArea(el) * weight;
    if (agg.samples.length < 3) agg.samples.push(firstText(el, 40) || el.tagName.toLowerCase());
  }

  function sample(el: Element, depth = 0) {
    const cs = getComputedStyle(el);
    noteColor(cs.color, 'text', el);
    noteColor(cs.backgroundColor, 'bg', el, el.getBoundingClientRect().height > 0 ? 1 : 0.2);
    if (cs.backgroundImage && cs.backgroundImage !== 'none' && cs.backgroundImage.includes('gradient')) {
      const key = cs.backgroundImage.slice(0, 220);
      gradients.set(key, (gradients.get(key) ?? 0) + 1);
    }
    if (cs.borderTopStyle === 'solid' || cs.borderBottomStyle === 'solid') {
      noteColor(cs.borderTopColor, 'border', el);
    }

    const family = cs.fontFamily.split(',')[0]?.trim() ?? '';
    if (family) fonts.set(family, (fonts.get(family) ?? 0) + 1);

    const tag = el.tagName;
    const size = parseFloat(cs.fontSize) || 0;
    if (size > 4) {
      const key = `${family}|${Math.round(size)}|${Math.round(parseFloat(cs.fontWeight) || 400)}|${Math.round(parseFloat(cs.lineHeight) || 1)}`;
      let agg = types.get(key);
      if (!agg) {
        agg = {
          key, family,
          sizePx: Math.round(size),
          weight: Math.round(parseFloat(cs.fontWeight) || 400),
          lineHeight: Math.round(parseFloat(cs.lineHeight) || 1.4),
          letterSpacing: cs.letterSpacing && cs.letterSpacing !== 'normal' ? cs.letterSpacing : '',
          transform: cs.textTransform && cs.textTransform !== 'none' ? cs.textTransform : '',
          count: 0, tags: new Map(), samples: []
        };
        types.set(key, agg);
      }
      agg.count++;
      agg.tags.set(tag, (agg.tags.get(tag) ?? 0) + 1);
      if (agg.samples.length < 3) {
        const t = firstText(el, 60);
        if (t) agg.samples.push(t);
      }
    }

    const radius = parseFloat(cs.borderTopLeftRadius) || 0;
    if (radius > 2 && radius < 400) radiusVals.push(radius);

    if (cs.boxShadow && cs.boxShadow !== 'none') {
      const key = cs.boxShadow.slice(0, 160);
      shadows.set(key, (shadows.get(key) ?? 0) + 1);
    }

    const trans = cs.transitionProperty;
    if (trans && trans !== 'all' && trans !== 'none' && /color|background|shadow|transform|opacity/.test(trans)) {
      /* hover-interaction signal; handled in interactions analyzer */
    }
    const dur = maxTransitionDuration(cs);
    if (dur > 0 && dur < 3000) {
      /* transition durations clustered in interactions analyzer */
    }
    void parseDuration;

    const padTop = parseFloat(cs.paddingTop) || 0;
    const padBottom = parseFloat(cs.paddingBottom) || 0;
    if ((tag === 'SECTION' || tag === 'HEADER' || tag === 'FOOTER' || tag === 'MAIN' || tag === 'ASIDE') && (padTop > 12 || padBottom > 12)) {
      if (padTop > 12) spacingVals.push(padTop);
      if (padBottom > 12) spacingVals.push(padBottom);
    }
    if (depth > 3) return;
  }

  /* Sample interesting, visible elements with caps for performance. */
  const headingEls = doc.querySelectorAll('h1, h2, h3, h4, h5, h6');
  for (let i = 0; i < headingEls.length && i < 80; i++) sample(headingEls[i]);

  const pEls = doc.querySelectorAll('p');
  for (let i = 0; i < pEls.length && i < 40; i++) sample(pEls[i]);

  const btnEls = doc.querySelectorAll('button, [role="button"], a.btn, input[type="submit"], input[type="button"]');
  for (let i = 0; i < btnEls.length && i < 40; i++) sample(btnEls[i]);

  const linkEls = doc.querySelectorAll('a');
  for (let i = 0; i < linkEls.length && i < 40; i++) sample(linkEls[i]);

  const fieldEls = doc.querySelectorAll('input, select, textarea');
  for (let i = 0; i < fieldEls.length && i < 20; i++) sample(fieldEls[i]);

  const sectionEls = doc.querySelectorAll('section, header, footer, main, aside, nav, article');
  for (let i = 0; i < sectionEls.length && i < 60; i++) sample(sectionEls[i]);

  const cardEls = doc.querySelectorAll('[class*="card"], [class*="tile"], [class*="box"], [class*="panel"], [class*="feature"]');
  for (let i = 0; i < cardEls.length && i < 30; i++) sample(cardEls[i]);

  const hrEls = doc.querySelectorAll('hr');
  for (let i = 0; i < hrEls.length && i < 5; i++) sample(hrEls[i]);

  /* ---- colors ---- */
  const tokens: ColorToken[] = [];
  const bodyBg = toHex(bodyBgRaw);
  const bodyText = toHex(bodyTextRaw);
  const byCount = [...colors.values()].sort((a, b) => b.count - a.count);
  const used = new Set<string>();

  function pickHex(pred: (c: ColorAgg) => boolean): string | undefined {
    const c = byCount.find((x) => pred(x) && !used.has(x.hex));
    if (!c) return undefined;
    used.add(c.hex);
    return c.hex;
  }

  const bgHex = bodyBg && !used.has(bodyBg) ? bodyBg : pickHex((c) => c.asBg >= c.asText && c.area > 0);
  const bgClustered = clusterColors(byCount.map((c) => c.hex).filter((h) => h !== bgHex && !used.has(h)), 8);
  if (bgHex) { tokens.push({ role: 'background', color: bgHex, usage: 100, sample: 'body', important: true }); }

  /* surfaces: background colors on containers/cards (large area) */
  const surfaces = byCount.filter((c) => c.asBg > 0 && !used.has(c.hex)).sort((a, b) => b.area - a.area).slice(0, 4);
  for (const s of surfaces) {
    if (s.count < 2) continue;
    used.add(s.hex);
    tokens.push({ role: 'surface', color: s.hex, usage: Math.round((s.area / (byCount[0]?.area || 1)) * 100) || s.count, sample: s.samples[0] });
  }

  const primaryHex = pickHex((c) => c.asBg > 0 && c.count >= 3) ?? pickHex(() => true);
  if (primaryHex && primaryHex !== bgHex) tokens.push({ role: 'primary', color: primaryHex, usage: 100, important: true });

  if (bodyText) {
    used.add(bodyText);
    tokens.push({ role: 'text', color: bodyText, usage: 100, important: true });
  }
  /* muted: most frequent text color that isn't the primary text */
  const textColors = byCount.filter((c) => c.asText > 0 && !used.has(c.hex) && c.hex !== primaryHex);
  const muted = textColors.sort((a, b) => b.asText - a.asText)[0];
  if (muted) {
    used.add(muted.hex);
    tokens.push({ role: 'muted', color: muted.hex, usage: Math.round((muted.asText / Math.max(byCount[0]?.asText || 1, 1)) * 100), sample: muted.samples[0] });
  }

  const borderHex = pickHex((c) => c.asBorder > 0 && c.asBg === 0 && c.asText === 0);
  if (borderHex) tokens.push({ role: 'border', color: borderHex, usage: 60 });

  const accentCandidates = byCount.filter((c) => !used.has(c.hex)).slice(0, 6);
  for (const c of accentCandidates) {
    if (tokens.length >= 12) break;
    used.add(c.hex);
    tokens.push({ role: 'accent', color: c.hex, usage: Math.round((c.count / Math.max(byCount[0]?.count || 1, 1)) * 100), sample: c.samples[0] });
  }

  /* dedupe near-identical hexes */
  const deduped: ColorToken[] = [];
  for (const t of tokens) {
    const clash = deduped.find((d) => colorDistance(d.color, t.color) < 10);
    if (!clash) deduped.push(t);
  }
  if (tokens.length > deduped.length) warnings.push('Some similar colors were merged.');

  /* ---- typography ---- */
  const typography: TypographyToken[] = [];
  const allTypes = [...types.values()].sort((a, b) => b.sizePx - a.sizePx);
  for (const t of allTypes) {
    if (t.count < 1) continue;
    const tag = [...t.tags.entries()].sort((a, b) => b[1] - a[1])[0][0];
    let role = TYPE_ROLE[tag] ?? 'Text';
    if (tag === 'H1' && t.sizePx >= 56) role = 'Display heading';
    if (tag === 'H1') role = 'Display heading';
    if (tag === 'H2') role = 'Section heading';
    typography.push({
      role, family: t.family, sizePx: t.sizePx, weight: t.weight,
      lineHeight: t.lineHeight, letterSpacing: t.letterSpacing, transform: t.transform,
      usage: t.count, samples: t.samples.slice(0, 3)
    });
    if (typography.length >= 12) break;
  }
  if (typography.length === 0) warnings.push('No readable typography detected.');

  /* ---- fonts ---- */
  const fontTokens: FontToken[] = [...fonts.entries()]
    .map(([family, usage]) => ({ family, usage }))
    .sort((a, b) => b.usage - a.usage)
    .slice(0, 6);

  /* ---- spacing ---- */
  const spacing: ValueToken[] = [];
  if (spacingVals.length) {
    for (const c of clusterNumbers(spacingVals, 12).sort((a, b) => b.count - a.count).slice(0, 5)) {
      if (c.count < 2) continue;
      spacing.push({ name: `section-space-${c.value}`, value: `${c.value}px`, usage: c.count });
    }
  }

  /* ---- radius ---- */
  const radius: ValueToken[] = [];
  if (radiusVals.length) {
    for (const c of clusterNumbers(radiusVals, 4).sort((a, b) => b.count - a.count).slice(0, 5)) {
      radius.push({ name: c.value <= 16 ? 'control' : c.value >= 40 ? 'pill' : 'card', value: `${c.value}px`, usage: c.count });
    }
  }

  /* ---- shadows ---- */
  const shadowTokens: ValueToken[] = [...shadows.entries()]
    .map(([value, usage]) => ({ value, usage }))
    .sort((a, b) => b.usage - a.usage)
    .slice(0, 5)
    .map((s, i) => ({ name: i === 0 ? 'card' : i === 1 ? 'elevated' : 'soft', ...s }));

  const mode: DesignSystem['mode'] = bodyBg && luminance(bodyBg) < 0.35 ? 'dark' : bodyBg && luminance(bodyBg) > 0.7 ? 'light' : 'mixed';

  return {
    designSystem: {
      mode,
      colors: deduped.slice(0, 14),
      typography,
      fonts: fontTokens,
      spacing,
      radius,
      shadows: shadowTokens,
      gradients: [...gradients.keys()].slice(0, 6),
      containerMaxWidth
    },
    warnings
  };
}

function clusterColors(hexes: string[], tol: number): string[] {
  const out: string[] = [];
  for (const hex of hexes) {
    if (out.some((h) => colorDistance(h, hex) < tol)) continue;
    out.push(hex);
  }
  return out;
}
