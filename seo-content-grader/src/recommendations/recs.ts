import type {
  ContentStats,
  HeadingAnalysis,
  ImagesAnalysis,
  KeywordAnalysis,
  LinksAnalysis,
  MetaAnalysis,
  ReadabilityResult,
  Recommendation,
  SchemaResult,
  TechnicalResult,
  TitleAnalysis
} from '../types';

export interface RecInput {
  title: TitleAnalysis;
  meta: MetaAnalysis;
  headings: HeadingAnalysis;
  keyword: KeywordAnalysis;
  images: ImagesAnalysis;
  links: LinksAnalysis;
  readability: ReadabilityResult;
  technical: TechnicalResult;
  schema: SchemaResult;
  contentStats: ContentStats;
}

let counter = 0;
function rec(
  title: string,
  what: string,
  why: string,
  how: string,
  severity: Recommendation['severity'],
  selector?: string
): Recommendation {
  return { id: `rec-${++counter}`, title, what, why, how, severity, selector, action: selector ? 'highlight' : undefined };
}

export function generateRecommendations(input: RecInput): {
  critical: Recommendation[];
  improvements: Recommendation[];
  passed: Recommendation[];
} {
  const critical: Recommendation[] = [];
  const improvements: Recommendation[] = [];
  const passed: Recommendation[] = [];

  const { title, meta, headings, keyword, images, links, readability, technical, schema, contentStats } = input;
  const kw = keyword.keyword;

  // Title
  if (!title.raw) {
    critical.push(
      rec(
        'Missing title tag',
        'The page has no <title> element.',
        'The title is the single strongest on-page signal and the headline shown in search results.',
        `Add a title of 50-60 characters that includes${kw ? ` the keyword "${kw}"` : ' the primary keyword'}.`,
        'critical'
      )
    );
  } else {
    passed.push(
      rec(
        'Title tag present',
        `Found a title (${title.length} characters).`,
        'Search engines use the title as the primary result headline.',
        'Keep it under 60 characters and front-load the keyword.',
        'passed'
      )
    );
    if (!title.keywordPresent && kw) {
      improvements.push(
        rec(
          "Title doesn't include keyword",
          `The keyword "${kw}" is not in the title.`,
          'Keyword presence in the title helps searchers and search engines confirm relevance.',
          `Reword the title so "${kw}" appears naturally near the front.`,
          'improvement',
          'title'
        )
      );
    }
    if (title.length > 70) {
      critical.push(
        rec(
          'Title will be truncated',
          `Title is ${title.length} characters (display limit ~60).`,
          'Truncated titles lose the tail message and lower click-through.',
          'Shorten the title to 50-60 characters, keeping the keyword first.',
          'critical',
          'title'
        )
      );
    }
  }

  // Meta description
  if (!meta.present) {
    critical.push(
      rec(
        'Missing meta description',
        'No meta description tag found.',
        'Without a description, Google auto-picks a snippet that may not represent the page well.',
        `Write a 120-155 character description that summarizes the page and${kw ? ` uses "${kw}"` : ' uses the keyword'}.`,
        'critical',
        'meta[name="description"]'
      )
    );
  } else {
    if (meta.truncated) {
      improvements.push(
        rec(
          'Meta description too long',
          `Description is ${meta.length} characters - will be cut off in results.`,
          'Truncated descriptions look incomplete and reduce clicks.',
          'Trim it to under 160 characters, keeping the most compelling part first.',
          'improvement',
          'meta[name="description"]'
        )
      );
    }
    if (!meta.keywordPresent && kw) {
      improvements.push(
        rec(
          "Meta description misses keyword",
          `"${kw}" is not in the meta description.`,
          'Matching the query in the description makes the result bold in search and relevant to the searcher.',
          `Include "${kw}" once in a natural sentence.`,
          'improvement',
          'meta[name="description"]'
        )
      );
    }
    if (!meta.hasCta && meta.present) {
      improvements.push(
        rec(
          'No call-to-action in description',
          'The description states facts but gives no reason to click.',
          'A small prompt ("Learn how", "See the results") lifts click-through rate.',
          'Add a short CTA phrase at the end of the description.',
          'improvement',
          'meta[name="description"]'
        )
      );
    }
    if (meta.status === 'good') {
      passed.push(
        rec(
          'Meta description optimized',
          `Description is ${meta.length} characters${meta.keywordPresent ? ' and includes the keyword' : ''}.`,
          'A complete description with a keyword match gives search engines a clear page summary.',
          'Keep it under 160 characters as the page evolves.',
          'passed',
          'meta[name="description"]'
        )
      );
    }
  }

  // H1
  if (headings.missingH1) {
    critical.push(
      rec(
        'Missing H1 heading',
        'No H1 element was detected in the main content.',
        'The H1 states the page topic and is a strong relevance signal.',
        `Add one H1 that includes${kw ? ` "${kw}"` : ' the primary keyword'}.`,
        'critical'
      )
    );
  } else {
    if (headings.h1Count > 1) {
      improvements.push(
        rec(
          'Multiple H1 headings',
          `${headings.h1Count} H1 headings detected.`,
          'Multiple H1s dilute the main topic signal.',
          'Keep a single H1 and demote the rest to H2.',
          'improvement',
          headings.nodes.find((n) => n.level === 1)?.selector
        )
      );
    }
    const h1 = headings.nodes.find((n) => n.level === 1);
    if (h1 && kw && !h1.text.toLowerCase().includes(kw.toLowerCase())) {
      improvements.push(
        rec(
          "H1 doesn't contain keyword",
          `The H1 "${h1.text.slice(0, 40)}" does not include "${kw}".`,
          'An H1 that matches the query reinforces relevance.',
          'Include the keyword naturally in the H1 without keyword-stuffing.',
          'improvement',
          h1.selector
        )
      );
    }
    if (h1 && headings.h1Count === 1) {
      passed.push(
        rec(
          'Single H1 detected',
          'One H1 heading found and the hierarchy starts cleanly.',
          'A single H1 clearly identifies the page topic.',
          'Keep it as the only H1.',
          'passed',
          h1.selector
        )
      );
    }
  }

  if (headings.emptyCount > 0) {
    improvements.push(
      rec(
        'Empty headings found',
        `${headings.emptyCount} heading(s) contain no text.`,
        'Empty headings add structure noise without meaning.',
        'Fill in descriptive heading text or remove the empty elements.',
        'improvement',
        headings.nodes.find((n) => n.empty)?.selector
      )
    );
  }

  if (headings.genericCount > 0) {
    improvements.push(
      rec(
        'Generic headings',
        `${headings.genericCount} heading(s) are generic (e.g. "Intro", "More").`,
        'Generic headings give little topical context to search engines or readers.',
        'Make each heading descriptive of the section it introduces.',
        'improvement',
        headings.nodes.find((n) => n.generic)?.selector
      )
    );
  }

  if (headings.brokenHierarchy) {
    improvements.push(
      rec(
        'Broken heading hierarchy',
        'Heading levels skip steps (e.g. H2 to H4).',
        'A clean hierarchy helps engines understand document structure.',
        'Re-order headings so levels increase by at most one at a time.',
        'improvement'
      )
    );
  }

  // Keyword
  if (kw) {
    if (keyword.coverageScore >= 80) {
      passed.push(
        rec(
          'Good keyword coverage',
          `${keyword.coverage.filter((c) => c.present).length}/${keyword.coverage.length} checked locations include "${kw}".`,
          'Keyword appears across the important on-page locations without overuse.',
          'Maintain natural usage; avoid adding more repetitions.',
          'passed'
        )
      );
    } else {
      const missing = keyword.coverage.filter((c) => !c.present && c.label !== 'Body');
      if (missing.length) {
        improvements.push(
          rec(
            'Improve keyword coverage',
            `"${kw}" is missing from: ${missing.map((m) => m.label.toLowerCase()).join(', ')}.`,
            'Natural keyword usage across title, headings and body reinforces topic relevance.',
            `Add "${kw}" once in the missing locations (except where it would read unnaturally).`,
            'improvement'
          )
        );
      }
    }
    if (keyword.stuffingWarning) {
      critical.push(
        rec(
          'Keyword stuffing risk',
          `Density is ${keyword.density}% - above a natural range.`,
          'Repeated overuse reads as spammy and can hurt quality assessment.',
          'Remove repetitions and let the keyword appear only where it fits naturally.',
          'critical'
        )
      );
    } else if (keyword.occurrences > 0) {
      passed.push(
        rec(
          'Natural keyword usage',
          `${keyword.occurrences} occurrence(s), ${keyword.density}% density.`,
          'The keyword is used in a measured, natural way.',
          'Keep usage at or below current density.',
          'passed'
        )
      );
    }
  } else {
    improvements.push(
      rec(
        'Add a target keyword',
        'No target keyword set, so keyword checks were skipped.',
        'Keyword analysis is most useful when you define the term you are optimizing for.',
        'Enter a target keyword above the score to unlock keyword-specific checks.',
        'improvement'
      )
    );
  }

  // Links
  if (links.internal < 2) {
    improvements.push(
      rec(
        'Add internal links',
        `Only ${links.internal} internal link(s) found on this page.`,
        'Internal links pass context between your pages and help discovery.',
        'Link to 2-3 related pages using descriptive anchor text.',
        'improvement'
      )
    );
  } else {
    passed.push(
      rec(
        'Good internal linking',
        `${links.internal} internal link(s) detected.`,
        'Internal links help users and crawlers navigate your site.',
        'Continue linking to related, high-value pages.',
        'passed'
      )
    );
  }
  if (links.external === 0) {
    improvements.push(
      rec(
        'No external links',
        'No outbound links were detected in the main content.',
        'Citing sources can improve credibility and context.',
        'Link out to 1-2 authoritative sources where relevant.',
        'improvement'
      )
    );
  }

  // Images
  if (images.total === 0) {
    improvements.push(
      rec(
        'No images detected',
        'The main content contains no images.',
        'Images improve engagement and can rank in image search.',
        'Add relevant, optimized images with descriptive alt text.',
        'improvement'
      )
    );
  } else {
    if (images.missingAlt > 0) {
      improvements.push(
        rec(
          'Images missing alt text',
          `${images.missingAlt} of ${images.total} image(s) have no alt text.`,
          'Alt text describes images to search engines and assistive tech.',
          `Add descriptive alt text to the ${images.missingAlt} image(s) without it.`,
          'improvement',
          images.problems.find((i) => !i.hasAlt)?.selector
        )
      );
    }
    if (images.genericFilename > 0) {
      improvements.push(
        rec(
          'Generic image filenames',
          `${images.genericFilename} image(s) use generic filenames like "IMG_123".`,
          'Descriptive filenames give search engines context about the image.',
          'Rename images with keyword-friendly, descriptive filenames.',
          'improvement',
          images.problems.find((i) => i.genericFilename)?.selector
        )
      );
    }
    if (images.total && images.withAlt / images.total >= 0.9) {
      passed.push(
        rec(
          'Good alt text coverage',
          `${images.withAlt} of ${images.total} images have alt text.`,
          'Most images are described for search and accessibility.',
          'Keep alt text concise and specific.',
          'passed'
        )
      );
    }
  }

  // Readability
  if (readability.longSentences > 0) {
    improvements.push(
      rec(
        'Long sentences',
        `${readability.longSentences} sentence(s) exceed ~${readability.score < 60 ? 25 : 30} words.`,
        'Long sentences are harder to parse and reduce readability.',
        'Split the longest sentences into two shorter ones.',
        'improvement',
        readability.longSentenceSelectors[0]
      )
    );
  }
  if (readability.longParagraphs > 0) {
    improvements.push(
      rec(
        'Long paragraphs',
        `${readability.longParagraphs} paragraph(s) exceed 90 words.`,
        'Walls of text are skimmed less and feel denser to readers.',
        'Break long paragraphs into smaller chunks of 2-4 sentences.',
        'improvement',
        readability.longSentenceSelectors[0]
      )
    );
  }
  if (readability.passiveEstimate > 30) {
    improvements.push(
      rec(
        'Passive voice',
        `~${readability.passiveEstimate}% of sentences use passive constructions.`,
        'Active voice reads more directly and is easier to follow.',
        'Convert key passive sentences to active voice.',
        'improvement'
      )
    );
  }
  if (readability.rating === 'Excellent' || readability.rating === 'Good') {
    passed.push(
      rec(
        'Readable content',
        `Readability score ${readability.score}/100 (${readability.rating}).`,
        'The content is easy to read for the target audience.',
        'Keep sentence and paragraph lengths at current levels.',
        'passed'
      )
    );
  }

  // Content length
  if (contentStats.words === 0) {
    critical.push(
      rec(
        'No readable text found',
        'The analyzer could not extract readable body text from this page.',
        'There is nothing to evaluate for content quality.',
        'Add real article body text, or this may be a page the analyzer cannot parse.',
        'critical'
      )
    );
  } else if (contentStats.words < 600) {
    improvements.push(
      rec(
        'Thin content',
        `Only ${contentStats.words.toLocaleString()} words of body text.`,
        'Thin content rarely satisfies competitive queries.',
        'Expand the article with useful sub-sections to at least 1,000-1,500 words.',
        'improvement'
      )
    );
  } else if (contentStats.words >= 2000) {
    passed.push(
      rec(
        'Substantial content',
        `${contentStats.words.toLocaleString()} words detected.`,
        'The page has enough depth for a detailed query.',
        'Maintain depth while keeping sections focused.',
        'passed'
      )
    );
  }

  // Technical
  const https = technical.checks.find((c) => c.id === 'https');
  if (https?.status === 'pass') {
    passed.push(
      rec('HTTPS enabled', 'Page is served over a secure connection.', 'HTTPS is a baseline trust signal.', 'Keep HTTPS enabled.', 'passed')
    );
  } else {
    critical.push(
      rec(
        'Page not served over HTTPS',
        'This page is not on a secure HTTPS connection.',
        'Browsers and users expect HTTPS; it is a trust baseline.',
        'Enable HTTPS and redirect all HTTP traffic.',
        'critical'
      )
    );
  }
  const canonical = technical.checks.find((c) => c.id === 'canonical');
  if (canonical?.status === 'pass') {
    passed.push(
      rec(
        'Canonical URL set',
        'A canonical tag points to the preferred URL.',
        'Canonicals prevent duplicate-content signals.',
        'Keep the canonical pointing to the current URL (or its preferred version).',
        'passed'
      )
    );
  } else if (canonical?.status === 'warn') {
    improvements.push(
      rec(
        'Add a canonical URL',
        'No canonical tag detected.',
        'Without a canonical, near-duplicate URLs can split ranking signals.',
        'Add <link rel="canonical"> pointing to the preferred URL.',
        'improvement'
      )
    );
  }
  const robots = technical.checks.find((c) => c.id === 'robots');
  if (robots?.status === 'warn') {
    critical.push(
      rec(
        'Page set to noindex',
        'The robots meta blocks indexing.',
        'A noindex page will not appear in search results.',
        'Remove noindex unless this page is intentionally excluded.',
        'critical'
      )
    );
  }
  const viewport = technical.checks.find((c) => c.id === 'viewport');
  if (viewport?.status === 'pass') {
    passed.push(rec('Viewport configured', 'Mobile viewport meta is present.', 'Required for correct mobile rendering.', 'Keep it.', 'passed'));
  }
  const og = technical.checks.find((c) => c.id === 'opengraph');
  if (og?.status === 'pass') {
    passed.push(
      rec('Open Graph present', 'Social sharing metadata is set up.', 'Controls how the page renders when shared.', 'Keep OG tags updated.', 'passed')
    );
  }

  // Schema
  if (schema.found) {
    if (schema.entries.some((e) => e.raw.length < 40)) {
      improvements.push(
        rec(
          'Malformed structured data',
          'Some JSON-LD blocks look empty or invalid.',
          'Invalid schema is ignored by search engines.',
          'Validate JSON-LD blocks and fix any that fail.',
          'improvement'
        )
      );
    } else {
      passed.push(
        rec(
          'Structured data detected',
          `${schema.entries.length} JSON-LD block(s) found.`,
          'Structured data can enable rich results.',
          'Verify the schema types are valid for the page type.',
          'passed'
        )
      );
    }
  } else {
    improvements.push(
      rec(
        'Add structured data',
        'No JSON-LD structured data was detected.',
        'Schema can qualify the page for rich results (breadcrumbs, articles, FAQs).',
        'Add JSON-LD for the relevant type (Article, BreadcrumbList, FAQPage).',
        'improvement'
      )
    );
  }

  return { critical, improvements, passed };
}
