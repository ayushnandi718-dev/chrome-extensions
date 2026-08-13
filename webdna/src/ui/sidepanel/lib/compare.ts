import type { Blueprint } from '../../../shared/types';
import { colorDistance } from '../../../content/analyze/utils';

export interface CompareDifference {
  category: 'layout' | 'typography' | 'colors' | 'spacing' | 'structure' | 'responsive' | 'other';
  severity: 'low' | 'medium' | 'high';
  message: string;
}

export interface CompareResult {
  similarity: number;
  differences: CompareDifference[];
  sectionScore: Record<string, number>;
}

export function compareBlueprints(ref: Blueprint, mine: Blueprint): CompareResult {
  const differences: CompareDifference[] = [];
  const sectionScore: Record<string, number> = {};

  /* ---- colors ---- */
  const refColors = topColors(ref);
  const myColors = topColors(mine);
  let colorScore = 0;
  if (refColors.length && myColors.length) {
    let total = 0;
    let matched = 0;
    for (const c of refColors) {
      total++;
      const best = myColors.reduce((min, m) => Math.min(min, colorDistance(c, m)), 999);
      if (best < 60) {
        matched++;
      } else {
        const [roleR] = refColorRole(ref, c);
        const [roleM] = myColorRole(mine, c);
        const dif = best > 160 ? `very different` : `off by Δ${Math.round(best)}`;
        differences.push({ category: 'colors', severity: best > 160 ? 'high' : 'medium', message: `${roleR} color differs — reference uses ${c}, your build uses a ${roleM} that is ${dif}.` });
      }
    }
    colorScore = Math.round((matched / total) * 100);
  } else {
    colorScore = 50;
    differences.push({ category: 'colors', severity: 'low', message: 'Could not compare palettes (one side has no color data).' });
  }
  sectionScore['Colors'] = colorScore;

  /* ---- typography ---- */
  const refH1 = headingSize(ref, 1);
  const myH1 = headingSize(mine, 1);
  if (refH1 && myH1) {
    const diff = myH1 - refH1;
    const ratio = refH1 > 0 ? Math.max(0, 100 - Math.abs(diff) / refH1 * 200) : 50;
    sectionScore['Typography'] = Math.round(Math.min(100, ratio));
    if (Math.abs(diff) >= 6) {
      differences.push({ category: 'typography', severity: Math.abs(diff) >= 18 ? 'high' : 'medium', message: `H1 is ${Math.abs(diff)}px ${diff > 0 ? 'larger' : 'smaller'} than the reference (${myH1}px vs ${refH1}px).` });
    }
  } else {
    sectionScore['Typography'] = 60;
    differences.push({ category: 'typography', severity: 'low', message: 'Could not compare display heading size.' });
  }
  const refBody = bodySize(ref);
  const myBody = bodySize(mine);
  if (refBody && myBody && refBody !== myBody) {
    sectionScore['Typography'] = Math.round((sectionScore['Typography'] + Math.max(0, 100 - Math.abs(myBody - refBody) * 8)) / 2);
    differences.push({ category: 'typography', severity: 'low', message: `Body text is ${myBody}px (reference ${refBody}px).` });
  }

  /* ---- layout / container ---- */
  const refC = ref.layout.containerMaxWidth;
  const myC = mine.layout.containerMaxWidth;
  let layoutScore = 70;
  if (refC && myC) {
    const diff = Math.abs(myC - refC);
    if (diff >= 24) {
      differences.push({ category: 'layout', severity: diff >= 80 ? 'high' : 'medium', message: `Container is ${diff}px ${myC > refC ? 'wider' : 'narrower'} than the reference (~${myC}px vs ~${refC}px).` });
      layoutScore = Math.max(30, Math.round(100 - (diff / refC) * 250));
    } else {
      layoutScore = 100;
    }
  }
  sectionScore['Layout'] = Math.round(layoutScore);

  /* ---- spacing ---- */
  const refPad = sectionPadding(ref);
  const myPad = sectionPadding(mine);
  if (refPad && myPad) {
    const diff = Math.abs(myPad - refPad);
    if (diff >= 24) {
      differences.push({ category: 'spacing', severity: diff >= 64 ? 'high' : 'medium', message: `Section vertical spacing is ${diff}px different (yours ${myPad}px vs reference ${refPad}px).` });
      sectionScore['Spacing'] = Math.max(30, Math.round(100 - (diff / refPad) * 200));
    } else {
      sectionScore['Spacing'] = 100;
    }
  } else {
    sectionScore['Spacing'] = 60;
  }

  /* ---- radius ---- */
  const refR = cardRadius(ref);
  const myR = cardRadius(mine);
  if (refR && myR) {
    const diff = Math.abs(myR - refR);
    if (diff >= 8) {
      differences.push({ category: 'spacing', severity: 'medium', message: `Card radius differs by ${Math.round(diff)}px (yours ${Math.round(myR)}px vs reference ${Math.round(refR)}px).` });
      sectionScore['Spacing'] = Math.round((sectionScore['Spacing'] + Math.max(30, 100 - diff * 4)) / 2);
    }
  }

  /* ---- structure ---- */
  const refRoles = ref.layout.sections.map((s) => s.role);
  const myRoles = mine.layout.sections.map((s) => s.role);
  if (refRoles.length && myRoles.length) {
    let common = 0;
    const mySet = new Set(myRoles);
    for (const r of refRoles) if (mySet.has(r)) common++;
    const score = Math.round((common / refRoles.length) * 100);
    sectionScore['Structure'] = score;
    if (score < 70) {
      differences.push({ category: 'structure', severity: score < 50 ? 'high' : 'medium', message: `Section structure differs (${common}/${refRoles.length} reference sections found). Reference order: ${refRoles.join(', ')}.` });
    }
  } else {
    sectionScore['Structure'] = 50;
  }

  /* ---- component counts ---- */
  const refComp = new Map(ref.components.map((c) => [c.type, c.count]));
  const myComp = new Map(mine.components.map((c) => [c.type, c.count]));
  for (const [type, count] of refComp) {
    const mineCount = myComp.get(type) ?? 0;
    if (mineCount === 0) {
      differences.push({ category: 'structure', severity: 'medium', message: `No ${type} components detected — the reference has ${count}.` });
    }
  }
  if (ref.components.length && mine.components.length) {
    const overlap = [...refComp.keys()].filter((k) => myComp.has(k)).length;
    sectionScore['Components'] = Math.round((overlap / refComp.size) * 100);
  } else {
    sectionScore['Components'] = 50;
  }

  /* ---- responsive ---- */
  if (mine.responsive?.mobile?.overflow) {
    differences.push({ category: 'responsive', severity: 'high', message: 'Horizontal overflow at mobile widths in your build.' });
    sectionScore['Responsive'] = 40;
  } else if (mine.responsive?.mobile) {
    sectionScore['Responsive'] = 85;
  } else {
    sectionScore['Responsive'] = 50;
    differences.push({ category: 'responsive', severity: 'low', message: 'No mobile data captured for your build.' });
  }

  /* ---- navbar height / CTA (structural checks) ---- */
  const refNavH = navbarHeight(ref);
  const myNavH = navbarHeight(mine);
  if (refNavH && myNavH && Math.abs(myNavH - refNavH) >= 12) {
    differences.push({ category: 'layout', severity: 'medium', message: `Navbar height differs (yours ${Math.round(myNavH)}px vs reference ${Math.round(refNavH)}px).` });
  }

  /* ---- missing glow / background effects (best-effort heuristic) ---- */
  const refGrad = ref.designSystem.gradients.length;
  const myGrad = mine.designSystem.gradients.length;
  if (refGrad && myGrad === 0) {
    differences.push({ category: 'colors', severity: 'low', message: `Reference uses ${refGrad} gradient/glow background effect(s); none detected in your build.` });
  }

  const weights = Object.values(sectionScore);
  const similarity = weights.length
    ? Math.round(weights.reduce((a, b) => a + b, 0) / weights.length)
    : 60;

  /* Cap at 100, floor at 0, and make realistic */
  const sorted = differences.sort((a, b) => severityRank(b.severity) - severityRank(a.severity));
  return { similarity: Math.min(100, Math.max(5, similarity)), differences: sorted, sectionScore };
}

export function generateFixPrompt(ref: Blueprint, mine: Blueprint, result: CompareResult): string {
  const L: string[] = [];
  L.push('# Fix Prompt — bring your build closer to the reference');
  L.push('');
  L.push('You are a senior frontend engineer. The current implementation was compared against a reference website and needs the following fixes to match it. Inspect the existing project first, make targeted changes, and do not rewrite working code.');
  L.push('');
  L.push(`Reference site: ${ref.meta.hostname} — your site is currently ${mine.meta.hostname || 'being built'}.`);
  L.push(`Overall visual similarity: ${result.similarity}%`);
  L.push('');
  L.push('## Section scores');
  L.push('');
  for (const [k, v] of Object.entries(result.sectionScore)) {
    L.push(`- **${k}**: ${v}%`);
  }
  L.push('');
  L.push('## Required fixes');
  L.push('');
  if (result.differences.length === 0) {
    L.push('- No measurable differences were found. Double-check the reference and your build visually.');
  } else {
    result.differences.forEach((d, i) => {
      L.push(`${i + 1}. [${d.severity}] ${d.message}`);
    });
  }
  L.push('');
  L.push('## Reference design tokens (apply these)');
  L.push('');
  for (const c of ref.designSystem.colors.slice(0, 8)) {
    L.push(`- ${c.role}: \`${c.color}\``);
  }
  const refH1 = headingSize(ref, 1);
  const refC = ref.layout.containerMaxWidth;
  if (refH1) L.push(`- H1: ${refH1}px`);
  if (refC) L.push(`- Container: ~${refC}px`);
  const refR = cardRadius(ref);
  if (refR) L.push(`- Card radius: ${Math.round(refR)}px`);
  const refPad = sectionPadding(ref);
  if (refPad) L.push(`- Section vertical padding: ~${Math.round(refPad)}px`);
  L.push('');
  L.push('## Acceptance criteria');
  L.push('');
  L.push('- [ ] Desktop layout matches the reference structure');
  L.push('- [ ] Mobile layout is responsive, no horizontal overflow');
  L.push('- [ ] Typography hierarchy preserved');
  L.push('- [ ] Colors and spacing consistent with the tokens above');
  L.push('- [ ] Interactions and animations implemented');
  L.push('- [ ] No console errors; production build succeeds');
  L.push('');
  L.push('Make the fixes now and run the build when done.');
  return L.join('\n');
}

/* ---------------- metrics ---------------- */

function topColors(bp: Blueprint): string[] {
  return bp.designSystem.colors.map((c) => c.color).slice(0, 6);
}

function refColorRole(bp: Blueprint, hex: string): [string, string] {
  const ref = bp.designSystem.colors.find((c) => c.color === hex);
  return [ref?.role ?? 'a', 'a'];
}

function myColorRole(bp: Blueprint, refHex: string): [string, string] {
  let best: { role: string; d: number } | null = null;
  for (const c of bp.designSystem.colors) {
    const d = colorDistance(c.color, refHex);
    if (!best || d < best.d) best = { role: c.role, d };
  }
  return [best?.role ?? 'unknown', 'unknown'];
}

function headingSize(bp: Blueprint, level: 1 | 2): number | undefined {
  const t = bp.designSystem.typography.find((x) => x.role === 'Display heading' || (level === 1 && x.sizePx >= 48));
  return t?.sizePx ?? bp.designSystem.typography.find((x) => x.role === 'Section heading')?.sizePx;
}

function bodySize(bp: Blueprint): number | undefined {
  return bp.designSystem.typography.find((x) => x.role === 'Body')?.sizePx ?? 16;
}

function sectionPadding(bp: Blueprint): number | undefined {
  const s = bp.layout.sections.find((x) => x.padTop && x.padTop > 24) ?? bp.layout.sections[0];
  return s?.padTop ?? s?.padBottom;
}

function cardRadius(bp: Blueprint): number | undefined {
  const r = bp.designSystem.radius.find((x) => x.name === 'card');
  return r ? parseInt(r.value) : undefined;
}

function navbarHeight(bp: Blueprint): number | undefined {
  const s = bp.layout.sections.find((x) => x.role === 'Header' || x.role === 'Navbar');
  if (!s) return undefined;
  return s.padTop && s.padBottom ? s.padTop + s.padBottom + 40 : undefined;
}

function severityRank(s: CompareDifference['severity']): number {
  return s === 'high' ? 3 : s === 'medium' ? 2 : 1;
}
