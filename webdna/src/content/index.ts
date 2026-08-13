import type { AnalysisProgress, Blueprint, PageMeta, ResponsivePoint } from '../shared/types';
import type { WebDnaMessage } from '../shared/messages';
import { ANALYSIS_STEPS } from '../shared/constants';
import { analyzeDom } from './analyze/dom';
import { analyzeStyles } from './analyze/styles';
import { analyzeLayout } from './analyze/layout';
import { analyzeAssets } from './analyze/assets';
import { analyzeInteractions } from './analyze/interactions';
import { analyzeAnimations } from './analyze/animations';
import { analyzeTech } from './analyze/tech';
import { probeResponsive, trackedSelectors } from './analyze/responsive';

const isAnalyzable = (url: string): boolean => /^https?:/i.test(url);

function collectMeta(mode: 'quick' | 'deep' | 'pixel'): PageMeta {
  const desc = document.querySelector('meta[name="description"]')?.getAttribute('content') ?? undefined;
  return {
    url: location.href,
    hostname: location.hostname,
    title: document.title?.trim() || location.hostname,
    description: desc,
    lang: document.documentElement.lang || undefined,
    viewportWidth: window.innerWidth,
    scrollHeight: document.documentElement.scrollHeight,
    analyzedAt: Date.now(),
    mode
  };
}

async function runAnalysis(mode: 'quick' | 'deep' | 'pixel'): Promise<Blueprint> {
  const steps = ANALYSIS_STEPS[mode];
  let step = 0;

  const report = (label: string) => {
    step++;
    const progress: AnalysisProgress = { step, total: steps.length, label, pct: Math.round((step / steps.length) * 100) };
    chrome.runtime.sendMessage({ type: 'WD_PROGRESS', label: progress.label, step: progress.step, total: progress.total }).catch(() => {});
  };
  const tick = () => new Promise<void>((r) => setTimeout(r, 110));

  const warnings: string[] = [];
  const meta = collectMeta(mode);
  report('Capturing page');
  await tick();

  let desktopPoint: ResponsivePoint | undefined;
  let tracked = trackedSelectors(document);

  if (mode === 'quick') {
    const dom = analyzeDom(document);
    report('Inspecting DOM');
    await tick();
    const layout = analyzeLayout(document);
    const styles = analyzeStyles(document, layout.layout.containerMaxWidth);
    report('Building design system');
    await tick();
    desktopPoint = probeResponsive(tracked);
    return {
      version: 1,
      meta,
      technology: [],
      designSystem: styles.designSystem,
      componentTree: dom.tree,
      components: dom.components,
      layout: layout.layout,
      assets: [],
      interactions: [],
      animations: [],
      responsive: { desktop: desktopPoint, breakpoints: [], summary: [] },
      warnings: [...dom.warnings, ...layout.warnings, ...styles.warnings],
      quality: 0
    };
  }

  const dom = analyzeDom(document);
  report('Inspecting DOM');
  await tick();
  report('Detecting components');
  await tick();

  const layout = analyzeLayout(document);
  const styles = analyzeStyles(document, layout.layout.containerMaxWidth);
  report('Extracting styles');
  await tick();
  report('Detecting typography');
  await tick();

  const assets = analyzeAssets(document);
  report('Detecting assets');
  await tick();

  report('Analyzing layout');
  await tick();

  const interactions = analyzeInteractions(document);
  report('Detecting interactions');
  await tick();

  const animations = analyzeAnimations(document);
  report('Detecting animations');
  await tick();

  const tech = analyzeTech(document, window);
  report('Detecting technologies');
  await tick();

  report('Analyzing responsive layout');
  desktopPoint = probeResponsive(tracked);
  await tick();

  if (mode === 'pixel') {
    report('Running visual analysis');
    await tick();
    tracked = trackedSelectors(document);
    desktopPoint = probeResponsive(tracked);
  }

  report('Building design system');
  await tick();

  return {
    version: 1,
    meta,
    technology: tech.technology,
    designSystem: styles.designSystem,
    componentTree: dom.tree,
    components: dom.components,
    layout: layout.layout,
    assets: assets.assets,
    interactions: interactions.interactions,
    animations: animations.animations,
    responsive: { desktop: desktopPoint, breakpoints: [], summary: [] },
    warnings: [
      ...dom.warnings,
      ...layout.warnings,
      ...styles.warnings,
      ...assets.warnings,
      ...interactions.warnings,
      ...animations.warnings,
      ...tech.warnings
    ],
    quality: 0
  };
}

chrome.runtime.onMessage.addListener((message: WebDnaMessage, _sender, sendResponse) => {
  if (message.type === 'WD_PING') {
    sendResponse({ ok: true, analyzable: isAnalyzable(location.href) });
    return false;
  }
  if (message.type === 'WD_ANALYZE') {
    if (!isAnalyzable(location.href)) {
      sendResponse({ error: 'WebDNA can only analyze http/https pages.' });
      return false;
    }
    void (async () => {
      try {
        const blueprint = await runAnalysis(message.mode);
        sendResponse({ blueprint });
      } catch (e) {
        sendResponse({ error: e instanceof Error ? e.message : 'Analysis failed unexpectedly.' });
      }
    })();
    return true;
  }
  if (message.type === 'WD_PROBE') {
    try {
      const point = probeResponsive(message.tracked);
      sendResponse({ point });
    } catch {
      sendResponse({ point: undefined });
    }
    return false;
  }
  return false;
});

/* Notify background that the content script is alive so it can run
 * a responsive probe window at other widths later. */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    chrome.runtime.sendMessage({ type: 'WD_PING' }).catch(() => {});
  });
} else {
  chrome.runtime.sendMessage({ type: 'WD_PING' }).catch(() => {});
}
