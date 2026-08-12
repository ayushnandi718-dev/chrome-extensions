import type { HistoryEntry, Settings } from '../types';

const SETTINGS_KEY = 'seo_settings';
const HISTORY_KEY = 'seo_history';

export const DEFAULT_SETTINGS: Settings = {
  theme: 'dark',
  autoAnalyze: true,
  keyword: '',
  weights: {
    content: 25,
    onpage: 20,
    keywords: 15,
    readability: 15,
    technical: 15,
    links: 10
  },
  readabilityPreference: 'standard',
  ai: {
    enabled: false,
    provider: 'openai',
    model: 'gpt-4o-mini',
    baseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    customModel: '',
    customBaseUrl: '',
    sendContent: false
  },
  localOnly: true,
  historyLimit: 50
};

function storageArea(): chrome.storage.StorageArea {
  return chrome.storage.local;
}

export async function loadSettings(): Promise<Settings> {
  const data = await storageArea().get(SETTINGS_KEY);
  const stored = data[SETTINGS_KEY] as Partial<Settings> | undefined;
  return mergeSettings(DEFAULT_SETTINGS, stored ?? {});
}

export async function saveSettings(settings: Settings): Promise<void> {
  await storageArea().set({ [SETTINGS_KEY]: settings });
}

export function mergeSettings(base: Settings, patch: Partial<Settings>): Settings {
  return {
    ...base,
    ...patch,
    weights: { ...base.weights, ...(patch.weights ?? {}) },
    ai: { ...base.ai, ...(patch.ai ?? {}) }
  };
}

export async function loadHistory(): Promise<HistoryEntry[]> {
  const data = await storageArea().get(HISTORY_KEY);
  const list = (data[HISTORY_KEY] as HistoryEntry[] | undefined) ?? [];
  return list.sort((a, b) => b.analyzedAt - a.analyzedAt);
}

export async function addHistory(entry: HistoryEntry, limit: number): Promise<void> {
  const list = await loadHistory();
  const withoutUrl = list.filter((h) => !(h.url === entry.url && h.keyword === entry.keyword));
  withoutUrl.unshift(entry);
  const trimmed = withoutUrl.slice(0, Math.max(5, limit));
  await storageArea().set({ [HISTORY_KEY]: trimmed });
}

export async function lastScoreFor(url: string): Promise<HistoryEntry | undefined> {
  const list = await loadHistory();
  return list.find((h) => h.url === url);
}

export async function clearHistory(): Promise<void> {
  await storageArea().remove(HISTORY_KEY);
}

export async function clearAllData(): Promise<void> {
  await storageArea().clear();
}

export async function getMemory(): Promise<{ [key: string]: unknown }> {
  return storageArea().get(null);
}
