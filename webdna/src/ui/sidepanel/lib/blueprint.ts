import type { Blueprint } from '../../../shared/types';

/* Computes a 0..100 "blueprint completeness" score. */
export function computeQuality(bp: Blueprint): number {
  let score = 0;
  const ds = bp.designSystem;

  if (bp.meta?.hostname) score += 4;
  if (ds?.colors?.length >= 4) score += 12;
  else if (ds?.colors?.length) score += 5;
  if (ds?.typography?.length >= 3) score += 12;
  else if (ds?.typography?.length) score += 6;
  if (ds?.spacing?.length) score += 4;
  if (ds?.radius?.length) score += 3;
  if (ds?.shadows?.length) score += 3;
  if (ds?.containerMaxWidth) score += 3;
  if (ds?.fonts?.length) score += 2;

  if (bp.components?.length) score += 15;
  else if (bp.componentTree?.children?.length) score += 8;

  if (bp.layout?.sections?.length) score += 6;
  if (bp.layout?.containerMaxWidth) score += 2;
  if (bp.layout?.grids?.length) score += 2;

  if (bp.responsive?.desktop) score += 4;
  if (bp.responsive?.tablet) score += 2;
  if (bp.responsive?.mobile) score += 3;
  if (bp.responsive?.summary?.length) score += 2;

  if (bp.assets?.length) score += 8;
  if (bp.interactions?.length) score += 6;
  if (bp.animations?.length) score += 4;
  if (bp.technology?.length) score += 4;

  return Math.min(100, Math.max(0, Math.round(score)));
}

/* A short human description used inside prompts ("reference"). */
export function describeSite(bp: Blueprint): string {
  const lines: string[] = [];
  const ds = bp.designSystem;
  lines.push(
    `The reference is the website at ${bp.meta.hostname}${bp.meta.title ? ` — “${bp.meta.title}”` : ''}, analyzed at a ${bp.meta.viewportWidth}px viewport.`
  );
  lines.push(`It appears to be a ${ds.mode === 'dark' ? 'dark' : ds.mode === 'light' ? 'light' : 'mixed light/dark'} theme with ${ds.colors.length ? `${ds.colors.length} identified color tokens` : 'colors not fully captured'}.`);
  if (bp.technology.length) {
    lines.push(`Technology signals suggest ${bp.technology.slice(0, 4).map((t) => `${t.name} (${t.confidence}%)`).join(', ')} — treat as an educated guess, not confirmed source.`);
  } else {
    lines.push('No framework signals could be detected; the site may be static HTML.');
  }
  if (bp.layout.containerMaxWidth) lines.push(`Content sits inside a ~${bp.layout.containerMaxWidth}px container.`);
  return lines.join('\n');
}

export function sectionOrder(bp: Blueprint): string[] {
  return bp.layout.sections.map((s) => `${s.role}${s.columns && s.columns > 1 ? ` (${s.columns}-col)` : ''}`).slice(0, 14);
}
