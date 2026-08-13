import { useCallback, useEffect, useState } from 'react';
import type { AnalysisMode, AnalysisProgress, AnalysisStatus, Blueprint } from '../../../shared/types';
import { computeQuality } from '../lib/blueprint';

export interface UseAnalysis {
  status: AnalysisStatus;
  progress: AnalysisProgress | null;
  blueprint: Blueprint | null;
  error: string | null;
  run: (mode: AnalysisMode, probe: boolean) => Promise<void>;
  openSnapshot: (bp: Blueprint) => void;
  reset: () => void;
}

export function useAnalysis(): UseAnalysis {
  const [status, setStatus] = useState<AnalysisStatus>('idle');
  const [progress, setProgress] = useState<AnalysisProgress | null>(null);
  const [blueprint, setBlueprint] = useState<Blueprint | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onMsg = (msg: { type?: string; label?: string; step?: number; total?: number }) => {
      if (msg.type !== 'WD_PROGRESS') return;
      const total = msg.total ?? 1;
      setProgress({
        step: msg.step ?? 0,
        total,
        label: msg.label ?? '',
        pct: Math.round(((msg.step ?? 0) / total) * 100)
      });
    };
    chrome.runtime.onMessage.addListener(onMsg);
    return () => chrome.runtime.onMessage.removeListener(onMsg);
  }, []);

  const run = useCallback(async (mode: AnalysisMode, probe: boolean) => {
    setStatus('running');
    setError(null);
    setBlueprint(null);
    setProgress(null);
    try {
      const res = (await chrome.runtime.sendMessage({ type: 'WD_ANALYZE', mode, probe })) as
        | { blueprint?: Blueprint; error?: string }
        | undefined;
      if (!res) {
        setStatus('error');
        setError('The background service did not respond. Reload the extension.');
        return;
      }
      if (res.error || !res.blueprint) {
        setStatus('error');
        setError(res.error ?? 'Analysis returned no blueprint.');
        return;
      }
      const bp = { ...res.blueprint, quality: computeQuality(res.blueprint) };
      setBlueprint(bp);
      setStatus('done');
    } catch (e) {
      setStatus('error');
      setError(e instanceof Error ? e.message : 'Unknown analysis error.');
    }
  }, []);

  const openSnapshot = useCallback((bp: Blueprint) => {
    setBlueprint(bp);
    setStatus('done');
    setProgress(null);
    setError(null);
  }, []);

  const reset = useCallback(() => {
    setStatus('idle');
    setProgress(null);
    setBlueprint(null);
    setError(null);
  }, []);

  return { status, progress, blueprint, error, run, openSnapshot, reset };
}
