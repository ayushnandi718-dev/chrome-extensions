import type { ImageEntry, ImagesAnalysis } from '../types';
import { getUniqueSelector } from '../utils/helpers';

const GENERIC_FILE = /^(image|img|photo|pic|screenshot|untitled|download|dsc\d+|img_\d+|image_\d+)$/i;

export function analyzeImages(container: Element): ImagesAnalysis {
  const imgs: ImageEntry[] = [];
  container.querySelectorAll('img').forEach((el) => {
    const src = el.getAttribute('src') ?? '';
    const alt = (el.getAttribute('alt') ?? '').trim();
    const filename = (src.split('/').pop() ?? '').split(/[?#]/)[0];
    const genericFilename = GENERIC_FILE.test(filename) || filename === '';
    const lazy = !!(
      el.getAttribute('loading') === 'lazy' ||
      el.getAttribute('data-src') ||
      (el.className && /lazy/i.test(String(el.className)))
    );
    const missing = el.complete && el.naturalWidth === 0 && src !== '';
    imgs.push({
      src,
      alt,
      filename,
      genericFilename,
      hasAlt: alt.length > 0,
      lazy,
      missing,
      selector: getUniqueSelector(el),
      width: el.naturalWidth || el.getAttribute('width') ? parseInt(el.getAttribute('width') ?? '0', 10) || 0 : 0,
      height: el.naturalHeight || el.getAttribute('height') ? parseInt(el.getAttribute('height') ?? '0', 10) || 0 : 0
    });
  });

  const total = imgs.length;
  const withAlt = imgs.filter((i) => i.hasAlt).length;
  const missingAlt = imgs.filter((i) => !i.hasAlt).length;
  const genericFilename = imgs.filter((i) => i.genericFilename).length;
  const descriptiveFilename = total - genericFilename;
  const lazy = imgs.filter((i) => i.lazy).length;
  const notLazy = total - lazy;

  const problems = imgs.filter((i) => !i.hasAlt || i.genericFilename || i.missing);

  return { total, withAlt, missingAlt, genericFilename, descriptiveFilename, lazy, notLazy, problems };
}
