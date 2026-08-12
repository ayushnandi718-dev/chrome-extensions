import { useCallback, useEffect, useRef, useState } from 'react';
import type { AnalysisState, Report, Settings } from '../../../types';
import { addHistory, lastScoreFor, loadSettings, saveSettings } from '../../../storage/store';

const STAGES: { progress: number; stage: string; delay: number }[] = [
  { progress: 8, stage: 'Connecting to page', delay: 120 },
  { progress: 20, stage: 'Reading page content', delay: 260 },
  { progress: 40, stage: 'Extracting on-page elements', delay: 320 },
  { progress: 62, stage: 'Running technical checks', delay: 360 },
  { progress: 80, stage: 'Scoring content', delay: 380 },
  { progress: 95, stage: 'Building recommendations', delay: 400 }
];

export function useReport() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [state, setState] = useState<AnalysisState>({
    status: 'idle',
    progress: 0,
    stage: '',
    message: ''
  });
  const [keyword, setKeyword] = useState('');
  const [delta, setDelta] = useState<number | null>(null);
  const tokenRef = useRef(0);

  useEffect(() => {
    void loadSettings().then((s) => {
      setSettings(s);
      setKeyword(s.keyword);
      if (s.autoAnalyze) void run(s.keyword);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const run = useCallback(
    async (kw: string) => {
      const token = ++tokenRef.current;
      setState({ status: 'analyzing', progress: 0, stage: 'Starting', message: '' });
      const timers: ReturnType<typeof setTimeout>[] = [];
      STAGES.forEach((s) => {
        timers.push(
          setTimeout(() => {
            if (token === tokenRef.current) setState((prev) => ({ ...prev, progress: s.progress, stage: s.stage }));
          }, s.delay)
        );
      });

      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab?.id) throw new Error('No active tab found.');

        let ping = await chrome.tabs.sendMessage(tab.id, { type: 'SEO_PING' }).catch(() => null);
        let restricted = false;

        if (!ping || !(ping as { ok?: boolean }).ok) {
          const injectable = await injectContentScript(tab.id);
          restricted = !injectable;
          if (injectable) {
            ping = await chrome.tabs.sendMessage(tab.id, { type: 'SEO_PING' }).catch(() => null);
          }
        }

        if (restricted) {
          setState({
            status: 'unsupported',
            progress: 0,
            stage: '',
            message: 'Browser-restricted pages (settings, web store, new tab) cannot be analyzed.'
          });
          return;
        }

        if (!ping || !(ping as { ok?: boolean }).ok) {
          setState({
            status: 'unsupported',
            progress: 0,
            stage: '',
            message: 'The website restricts extension access or does not expose enough content for analysis.'
          });
          return;
        }

        const resp = (await chrome.tabs.sendMessage(tab.id, {
          type: 'SEO_ANALYZE',
          keyword: kw
        })) as { report?: Report; error?: string };
        if (token !== tokenRef.current) return;
        if (resp.error || !resp.report) {
          setState({
            status: resp.error === 'unsupported' ? 'unsupported' : 'error',
            progress: 0,
            stage: '',
            message: resp.error === 'unsupported' ? 'This page cannot be analyzed.' : resp.error ?? 'Analysis failed.'
          });
          return;
        }
        const reportData = resp.report;
        const prev = await lastScoreFor(reportData.url);
        const d = prev ? reportData.scores.overall - prev.score : null;
        setDelta(d);
        reportData.scores.delta = d;
        setReport(reportData);
        await addHistory(
          {
            url: reportData.url,
            domain: reportData.domain,
            keyword: kw || '(no keyword)',
            score: reportData.scores.overall,
            analyzedAt: reportData.analyzedAt,
            title: reportData.pageTitle
          },
          settings?.historyLimit ?? 50
        );
        setState({ status: 'done', progress: 100, stage: 'Complete', message: '' });
      } catch (e) {
        if (token === tokenRef.current) {
          setState({
            status: 'error',
            progress: 0,
            stage: '',
            message: e instanceof Error ? e.message : 'Analysis failed.'
          });
        }
      } finally {
        timers.forEach(clearTimeout);
      }
    },
    [settings?.historyLimit]
  );

  const updateSettings = useCallback(async (patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...(prev as Settings), ...patch, weights: { ...(prev?.weights as Settings['weights']), ...(patch.weights ?? {}) } } as Settings;
      void saveSettings(next);
      return next;
    });
  }, []);

  const persistKeyword = useCallback((kw: string) => {
    setKeyword(kw);
    setSettings((prev) => {
      if (!prev) return prev;
      const next = { ...prev, keyword: kw };
      void saveSettings(next);
      return next;
    });
  }, []);

  return { settings, report, state, keyword, delta, run, setKeyword: persistKeyword, updateSettings };
}

async function injectContentScript(tabId: number): Promise<boolean> {
  if (typeof chrome.scripting === 'undefined') return false;
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['content.js']
    });
    return true;
  } catch {
    return false;
  }
}
