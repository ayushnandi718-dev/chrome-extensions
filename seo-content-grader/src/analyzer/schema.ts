import type { SchemaEntry, SchemaResult } from '../types';
import { readableJson } from '../utils/helpers';

const SCHEMA_TYPES = ['Article', 'BreadcrumbList', 'FAQPage', 'Organization', 'Product', 'Review', 'HowTo', 'VideoObject'];

function collectTypes(node: unknown, out: string[]): void {
  if (Array.isArray(node)) {
    node.forEach((n) => collectTypes(n, out));
    return;
  }
  if (node && typeof node === 'object') {
    const o = node as Record<string, unknown>;
    if (typeof o['@type'] === 'string') {
      o['@type'].split(/[\s,]+/).forEach((t) => t && out.push(t));
    } else if (Array.isArray(o['@type'])) {
      o['@type'].forEach((t) => typeof t === 'string' && out.push(t));
    }
    Object.values(o).forEach((v) => collectTypes(v, out));
  }
}

export function analyzeSchema(doc: Document): SchemaResult {
  const scripts = Array.from(doc.querySelectorAll('script[type="application/ld+json"]'));
  const entries: SchemaEntry[] = [];
  const foundTypes: string[] = [];

  for (const script of scripts) {
    const raw = (script.textContent ?? '').trim();
    if (!raw) continue;
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = null;
    }
    const types: string[] = [];
    collectTypes(parsed, types);
    types.forEach((t) => foundTypes.push(t));
    entries.push({ type: types.join(', ') || 'unknown', raw: readableJson(raw) });
  }

  const present = SCHEMA_TYPES.map((type) => ({
    type,
    found: foundTypes.includes(type)
  }));

  const warnings: string[] = [];
  if (entries.length === 0) {
    warnings.push('No JSON-LD structured data detected.');
  }
  if (entries.some((e) => e.raw.length < 20)) {
    warnings.push('Some JSON-LD blocks appear empty or malformed.');
  }

  return { found: entries.length > 0, entries, present, warnings };
}
