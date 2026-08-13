/* Small shared helpers for the DOM/style analyzers. */

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/* ---------- color parsing ---------- */

export interface Rgb {
  r: number;
  g: number;
  b: number;
  a: number;
}

export function toRgb(color: string): Rgb | null {
  const c = (color ?? '').trim();
  if (!c || c === 'transparent' || c === 'none') return null;
  if (c.startsWith('#')) {
    const hex = c.slice(1);
    if (hex.length === 3) return { r: parseInt(hex[0] + hex[0], 16), g: parseInt(hex[1] + hex[1], 16), b: parseInt(hex[2] + hex[2], 16), a: 1 };
    if (hex.length === 6) return { r: parseInt(hex.slice(0, 2), 16), g: parseInt(hex.slice(2, 4), 16), b: parseInt(hex.slice(4, 6), 16), a: 1 };
    if (hex.length === 8) return { r: parseInt(hex.slice(0, 2), 16), g: parseInt(hex.slice(2, 4), 16), b: parseInt(hex.slice(4, 6), 16), a: parseInt(hex.slice(6, 8), 16) / 255 };
    return null;
  }
  const rgb = c.match(/rgba?\(([^)]+)\)/);
  if (rgb) {
    const parts = rgb[1].split(',').map((p) => parseFloat(p.trim()));
    if (parts.length >= 3 && !parts.some(Number.isNaN)) {
      return { r: parts[0], g: parts[1], b: parts[2], a: parts.length === 4 ? parts[3] : 1 };
    }
  }
  const hsl = c.match(/hsla?\(([^)]+)\)/);
  if (hsl) {
    const parts = hsl[1].split(',').map((p) => parseFloat(p.trim()));
    if (parts.length >= 3 && !parts.some(Number.isNaN)) {
      const [h, s, l] = [parts[0], parts[1] / 100, parts[2] / 100];
      const a = parts.length === 4 ? parts[3] : 1;
      const hue = ((h % 360) + 360) % 360 / 360;
      const fn = (p: number, q: number, t: number) => {
        let tt = t;
        if (tt < 0) tt += 1;
        if (tt > 1) tt -= 1;
        if (tt < 1 / 6) return p + (q - p) * 6 * tt;
        if (tt < 1 / 2) return q;
        if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
        return p;
      };
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      return {
        r: Math.round(fn(p, q, hue + 1 / 3) * 255),
        g: Math.round(fn(p, q, hue) * 255),
        b: Math.round(fn(p, q, hue - 1 / 3) * 255),
        a
      };
    }
  }
  return null;
}

export function toHex(color: string): string | null {
  const rgb = toRgb(color);
  if (!rgb) return null;
  if (rgb.a < 0.05) return null;
  const h = (n: number) => n.toString(16).padStart(2, '0');
  return `#${h(rgb.r)}${h(rgb.g)}${h(rgb.b)}`;
}

export function hexToRgb(hex: string): Rgb | null {
  return toRgb(hex);
}

export function colorDistance(a: string, b: string): number {
  const ra = toRgb(a);
  const rb = toRgb(b);
  if (!ra || !rb) return 999;
  return Math.sqrt((ra.r - rb.r) ** 2 + (ra.g - rb.g) ** 2 + (ra.b - rb.b) ** 2);
}

export function luminance(hex: string): number {
  const rgb = toRgb(hex);
  if (!rgb) return 0.5;
  return (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
}

/* ---------- element inspection ---------- */

export function isVisible(el: Element): boolean {
  const cs = getComputedStyle(el);
  if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return false;
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return false;
  return true;
}

export function shortSelector(el: Element, root?: Element): string {
  const tag = el.tagName.toLowerCase();
  if (el.id) return `#${CSS.escape(el.id)}`;
  const cls = Array.from(el.classList).slice(0, 2).map((c) => `.${CSS.escape(c)}`).join('');
  if (cls) return `${tag}${cls}`;
  if (el.parentElement && el.parentElement !== root) {
    const siblings = Array.from(el.parentElement.children).filter((c) => c.tagName === el.tagName);
    if (siblings.length > 1) {
      return `${tag}:nth-of-type(${siblings.indexOf(el) + 1})`;
    }
  }
  return tag;
}

export function firstText(el: Element, max = 90): string {
  if (!el.textContent) return '';
  let t = el.textContent.replace(/\s+/g, ' ').trim();
  if (t.length > max) t = t.slice(0, max).trimEnd() + '…';
  return t;
}

export function visibleArea(el: Element): number {
  const rect = el.getBoundingClientRect();
  return Math.max(0, rect.width) * Math.max(0, rect.height);
}

/* ---------- clustering ---------- */

export interface Cluster<T> {
  value: T;
  count: number;
  members: T[];
}

export function clusterNumbers(values: number[], tol: number): Cluster<number>[] {
  const sorted = [...values].sort((a, b) => a - b);
  const groups: number[][] = [];
  for (const v of sorted) {
    const g = groups.find((grp) => Math.abs(grp[0] - v) <= tol);
    if (g) g.push(v);
    else groups.push([v]);
  }
  return groups.map((g) => ({
    value: Math.round(g.reduce((a, b) => a + b, 0) / g.length),
    count: g.length,
    members: g
  }));
}

/* ---------- container width ---------- */

export function measureContainerWidth(doc: Document, viewportWidth: number): number | undefined {
  const candidates: number[] = [];
  let scanned = 0;
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_ELEMENT);
  let node: Node | null = walker.nextNode();
  while (node && scanned < 900) {
    scanned++;
    const el = node as HTMLElement;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.position === 'absolute' || cs.position === 'fixed') {
      node = walker.nextNode();
      continue;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width >= 500 && rect.width <= 1720 && rect.width < viewportWidth - 48) {
      candidates.push(Math.round(rect.width));
    }
    node = walker.nextNode();
  }
  if (candidates.length === 0) return undefined;
  const clusters = clusterNumbers(candidates, 12).sort((a, b) => b.count - a.count);
  const top = clusters[0];
  if (!top || top.count < 2) return undefined;
  return top.value;
}

/* ---------- column counting for a container ---------- */

export function countColumns(el: Element): number {
  const rect = el.getBoundingClientRect();
  if (!rect.width) return 0;
  const children = Array.from(el.children).filter((c) => {
    const cs = getComputedStyle(c);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    const r = c.getBoundingClientRect();
    return r.width > 4 && r.height > 4;
  });
  if (children.length < 2) return 1;
  const xs = children.map((c) => Math.round(c.getBoundingClientRect().left));
  return new Set(xs).size;
}

export function parseDuration(s: string): number {
  const m = s.match(/([\d.]+)ms|([\d.]+)s/);
  if (!m) return 0;
  if (m[1]) return parseFloat(m[1]);
  return parseFloat(m[2]) * 1000;
}

export function maxTransitionDuration(cs: CSSStyleDeclaration): number {
  const durs = cs.transitionDuration.split(',');
  return Math.max(...durs.map((d) => parseDuration(d)), 0);
}

export function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
