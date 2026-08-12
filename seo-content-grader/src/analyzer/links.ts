import type { LinksAnalysis } from '../types';

export function analyzeLinks(doc: Document, origin: string): LinksAnalysis {
  const anchors = Array.from(doc.querySelectorAll('a[href]'));
  const internal: string[] = [];
  const external: string[] = [];
  let noFollowCount = 0;
  const samples: LinksAnalysis['samples'] = [];

  for (const a of anchors) {
    const href = (a.getAttribute('href') ?? '').trim();
    const text = (a.textContent ?? '').trim().slice(0, 60);
    if (!href || href.startsWith('#') || href.startsWith('javascript:')) continue;
    let target = '';
    try {
      target = new URL(href, origin).href;
    } catch {
      continue;
    }
    const isInternal = target.startsWith(origin);
    if (isInternal) {
      if (!internal.includes(target)) internal.push(target);
    } else {
      if (!external.includes(target)) external.push(target);
    }
    if (a.getAttribute('rel')?.split(/\s+/).includes('nofollow')) noFollowCount++;
    if (samples.length < 20) samples.push({ href: target, text, internal: isInternal });
  }

  const suggestions = suggestInternalLinks(internal, external, doc, origin);

  return {
    internal: internal.length,
    external: external.length,
    total: internal.length + external.length,
    noFollowCount,
    suggestions,
    samples
  };
}

function suggestInternalLinks(
  internal: string[],
  external: string[],
  doc: Document,
  origin: string
): { path: string; reason: string }[] {
  const suggestions: { path: string; reason: string }[] = [];

  const links = Array.from(doc.querySelectorAll('a[href]'))
    .map((a) => (a.getAttribute('href') ?? '').trim())
    .filter((h) => h && !h.startsWith('#') && !h.startsWith('javascript:') && !h.startsWith('mailto:'));

  const externalHrefs = external.map((u) => u.replace(origin, ''));

  const candidates: string[] = [];
  doc.querySelectorAll('main article, article, main').forEach((el) => {
    el.querySelectorAll('h2, h3').forEach((h) => {
      const text = (h.textContent ?? '').trim();
      const slug = text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      if (slug && slug.length > 2 && slug.length < 50) {
        const candidate = `/${slug}`;
        const alreadyLinked = links.some((l) => {
          try {
            return new URL(l, origin).pathname === candidate;
          } catch {
            return false;
          }
        });
        const isExternal = externalHrefs.some((p) => p.includes(slug));
        if (!alreadyLinked && !isExternal) candidates.push(`/${slug}`);
      }
    });
  });

  const unique = Array.from(new Set(candidates)).slice(0, 3);
  unique.forEach((path, i) => {
    suggestions.push({
      path,
      reason:
        i === 0
          ? 'Topical heading in this article matches an unlinked topic slug on your site.'
          : 'Potential related internal link target derived from existing heading topics.'
    });
  });

  if (internal.length === 0) {
    suggestions.push({
      path: origin,
      reason: 'No internal links detected on this page. Link to at least 2-3 related pages on your own site.'
    });
  }

  return suggestions.slice(0, 3);
}
