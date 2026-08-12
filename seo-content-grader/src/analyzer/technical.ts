import type { SchemaResult, TechnicalResult } from '../types';
import { getDomain } from '../utils/helpers';

export function analyzeTechnical(
  doc: Document,
  location: Location,
  schema: SchemaResult
): TechnicalResult {
  const checks: TechnicalResult['checks'] = [];
  const https = location.protocol === 'https:';

  checks.push({
    id: 'https',
    label: 'HTTPS enabled',
    status: https ? 'pass' : 'fail',
    value: https ? location.protocol : 'not secure',
    note: https
      ? 'Page is served over HTTPS.'
      : 'Serve the page over HTTPS - browsers and users expect a secure connection.'
  });

  const canonical = doc.querySelector('link[rel="canonical"]');
  checks.push({
    id: 'canonical',
    label: 'Canonical URL',
    status: canonical ? 'pass' : 'warn',
    value: canonical ? (canonical.getAttribute('href') ?? 'present') : 'missing',
    note: canonical
      ? 'Canonical tag present.'
      : 'No canonical tag found. Add one to prevent duplicate-content dilution.'
  });

  const robots = doc.querySelector('meta[name="robots"]');
  const robotsContent = robots ? (robots.getAttribute('content') ?? '') : '';
  const noIndex = /noindex/i.test(robotsContent);
  checks.push({
    id: 'robots',
    label: 'Robots meta',
    status: noIndex ? 'warn' : robots ? 'pass' : 'na',
    value: robotsContent || 'none',
    note: noIndex
      ? 'This page is set to noindex - it will not appear in search results.'
      : robots
        ? 'Robots meta present.'
        : 'No robots meta (fine unless you need to control indexing).'
  });

  const viewport = doc.querySelector('meta[name="viewport"]');
  checks.push({
    id: 'viewport',
    label: 'Viewport meta',
    status: viewport ? 'pass' : 'fail',
    value: viewport ? (viewport.getAttribute('content') ?? '') : 'missing',
    note: 'Required for correct mobile rendering.'
  });

  const lang = doc.documentElement.getAttribute('lang');
  checks.push({
    id: 'lang',
    label: 'Lang attribute',
    status: lang ? 'pass' : 'warn',
    value: lang ?? 'missing',
    note: lang ? 'Declared language.' : 'Add lang attribute to <html>.'
  });

  const charset = doc.querySelector('meta[charset]');
  checks.push({
    id: 'charset',
    label: 'Charset',
    status: charset ? 'pass' : 'warn',
    value: charset ? (charset.getAttribute('charset') ?? 'utf-8') : 'unknown',
    note: 'UTF-8 is recommended.'
  });

  const og = doc.querySelector('meta[property^="og:"]');
  checks.push({
    id: 'opengraph',
    label: 'Open Graph',
    status: og ? 'pass' : 'warn',
    value: og ? 'detected' : 'missing',
    note: og ? 'Open Graph tags present.' : 'Add Open Graph tags to control social sharing.'
  });

  const twitter = doc.querySelector('meta[name^="twitter:"]');
  checks.push({
    id: 'twitter',
    label: 'Twitter/X card',
    status: twitter ? 'pass' : 'na',
    value: twitter ? 'detected' : 'none',
    note: twitter ? 'Twitter card meta present.' : 'Optional, but helps on X/Twitter.'
  });

  schema.present.forEach((s) => {
    checks.push({
      id: `schema-${s.type.toLowerCase()}`,
      label: `${s.type} schema`,
      status: s.found ? 'pass' : 'na',
      value: s.found ? 'found' : 'not detected',
      note: s.found
        ? `JSON-LD ${s.type} detected.`
        : `${s.type} structured data not detected in JSON-LD.`
    });
  });

  const sitemapLink = doc.querySelector('link[rel="sitemap"]');
  const sitemapInfo = sitemapLink
    ? (sitemapLink.getAttribute('href') ?? '')
    : /\/sitemap(?:-index)?\.xml/i.test(location.pathname)
      ? `${location.origin}${location.pathname}`
      : undefined;

  return {
    https,
    checks,
    sitemapInfo,
    robotsInfo: robotsContent || undefined,
    legacyNote:
      'These are client-side checks only. Server-side configuration (headers, server-level robots, sitemap delivery) cannot be fully validated from the browser.'
  };
}

export function fetchRobotsTxt(origin: string): Promise<{ ok: boolean; content: string }> {
  return fetch(`${origin}/robots.txt`, { method: 'GET', signal: AbortSignal.timeout(4000) })
    .then(async (res) => ({
      ok: res.ok,
      content: res.ok ? await res.text() : `HTTP ${res.status}`
    }))
    .catch((e: unknown) => ({
      ok: false,
      content: `Unavailable: ${e instanceof Error ? e.message : 'request failed'}`
    }));
}
