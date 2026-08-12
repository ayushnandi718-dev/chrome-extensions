import type { HeadingAnalysis, HeadingNode } from '../types';
import { getUniqueSelector, normalizeText } from '../utils/helpers';

const GENERIC_PATTERNS = [
  /^(intro|introduction|overview|summary|conclusion|more|read more|related|see also|section|untitled|undefined|null)$/i
];

export function analyzeHeadings(container: Element): HeadingAnalysis {
  const nodes: HeadingNode[] = [];
  container.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach((el) => {
    const text = normalizeText(el.textContent ?? '');
    const level = parseInt(el.tagName[1], 10);
    nodes.push({
      tag: el.tagName.toLowerCase(),
      level,
      text,
      selector: getUniqueSelector(el),
      empty: text.length === 0,
      generic: GENERIC_PATTERNS.some((r) => r.test(text))
    });
  });

  const h1s = nodes.filter((n) => n.level === 1);
  const missingH1 = h1s.length === 0;
  const multipleH1 = h1s.length > 1;
  const emptyCount = nodes.filter((n) => n.empty).length;
  const genericCount = nodes.filter((n) => n.generic).length;

  let brokenHierarchy = false;
  let prevLevel = 0;
  for (const n of nodes) {
    if (prevLevel && n.level > prevLevel + 1) {
      brokenHierarchy = true;
      break;
    }
    prevLevel = n.level;
  }

  const issues: string[] = [];
  if (missingH1) issues.push('No H1 found. Search engines rely on the H1 as the main topic signal.');
  if (multipleH1) issues.push(`Multiple H1s detected (${h1s.length}). Use a single H1 per page.`);
  if (emptyCount) issues.push(`${emptyCount} heading(s) are empty.`);
  if (brokenHierarchy) issues.push('Heading hierarchy skips levels (e.g. H1 to H3).');
  if (genericCount) issues.push(`${genericCount} heading(s) are generic and add little context.`);

  const opportunities: string[] = [];
  if (!missingH1 && h1s[0] && h1s[0].text.length < 4) {
    opportunities.push('Your H1 is very short. Consider making it descriptive.');
  }
  if (nodes.filter((n) => n.level === 2).length === 0) {
    opportunities.push('No H2 sections detected. Break content into logical H2 sections.');
  }

  return {
    nodes,
    hasH1: !missingH1,
    h1Count: h1s.length,
    missingH1,
    multipleH1,
    emptyCount,
    genericCount,
    brokenHierarchy,
    issues,
    opportunities
  };
}

export function headingsTreeText(nodes: HeadingNode[]): string {
  const lines: string[] = [];
  for (const n of nodes) {
    const indent = '   '.repeat(n.level - 1);
    lines.push(`${indent}${n.tag.toUpperCase()}: ${n.text.slice(0, 60) || '(empty)'}`);
  }
  return lines.join('\n');
}
