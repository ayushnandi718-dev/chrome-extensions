import type { Blueprint, HistoryEntry } from '../../../shared/types';
import { HISTORY_KEY, SETTINGS_KEY } from '../../../shared/constants';
import { uid } from './format';

export interface Settings {
  defaultMode: 'quick' | 'deep' | 'pixel';
}

const DEFAULT_SETTINGS: Settings = { defaultMode: 'deep' };

export async function loadHistory(): Promise<HistoryEntry[]> {
  const res = await chrome.storage.local.get(HISTORY_KEY);
  const list = (res[HISTORY_KEY] ?? []) as HistoryEntry[];
  return list.sort((a, b) => b.savedAt - a.savedAt);
}

export async function saveAnalysis(blueprint: Blueprint): Promise<HistoryEntry> {
  const list = await loadHistory();
  /* Strip the screenshot from history to respect storage quotas. */
  const { screenshot: _screenshot, ...bp } = blueprint;
  void _screenshot;
  const entry: HistoryEntry = {
    id: uid(),
    name: bp.meta.hostname,
    savedAt: Date.now(),
    blueprint: { ...bp, screenshot: undefined }
  };
  const next = [entry, ...list].slice(0, 60);
  await chrome.storage.local.set({ [HISTORY_KEY]: next });
  return entry;
}

export async function updateHistoryEntry(id: string, patch: Partial<HistoryEntry>): Promise<HistoryEntry[]> {
  const list = await loadHistory();
  const next = list.map((e) => (e.id === id ? { ...e, ...patch } : e));
  await chrome.storage.local.set({ [HISTORY_KEY]: next });
  return next;
}

export async function deleteHistoryEntry(id: string): Promise<HistoryEntry[]> {
  const list = await loadHistory();
  const next = list.filter((e) => e.id !== id);
  await chrome.storage.local.set({ [HISTORY_KEY]: next });
  return next;
}

export async function duplicateHistoryEntry(id: string): Promise<HistoryEntry[]> {
  const list = await loadHistory();
  const src = list.find((e) => e.id === id);
  if (!src) return list;
  const copy: HistoryEntry = {
    ...src,
    id: uid(),
    name: `${src.name} (copy)`,
    savedAt: Date.now(),
    prompt: undefined
  };
  const next = [copy, ...list];
  await chrome.storage.local.set({ [HISTORY_KEY]: next });
  return next;
}

export async function clearHistory(): Promise<void> {
  await chrome.storage.local.remove(HISTORY_KEY);
}

export async function loadSettings(): Promise<Settings> {
  const res = await chrome.storage.local.get(SETTINGS_KEY);
  return { ...DEFAULT_SETTINGS, ...(res[SETTINGS_KEY] ?? {}) };
}

export async function saveSettings(settings: Settings): Promise<void> {
  await chrome.storage.local.set({ [SETTINGS_KEY]: settings });
}
