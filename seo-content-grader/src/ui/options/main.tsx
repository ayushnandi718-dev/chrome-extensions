import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { Settings } from '../../types';
import { loadSettings, saveSettings } from '../../storage/store';
import { Logo } from '../sidebar/App';
import { SettingsView } from '../sidebar/components/SettingsView';
import '../styles.css';

function Options() {
  const [settings, setSettings] = useState<Settings | null>(null);

  useEffect(() => {
    void loadSettings().then(setSettings);
  }, []);

  const update = (patch: Partial<Settings>) => {
    setSettings((prev) => {
      if (!prev) return prev;
      const next: Settings = {
        ...prev,
        ...patch,
        weights: { ...prev.weights, ...(patch.weights ?? {}) },
        ai: { ...prev.ai, ...(patch.ai ?? {}) }
      };
      void saveSettings(next);
      return next;
    });
  };

  if (!settings) {
    return (
      <div className="flex justify-center py-16">
        <div className="skeleton h-40 w-full max-w-xl" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl p-6">
      <div className="mb-6 flex items-center gap-3">
        <Logo size={34} />
        <div>
          <h1 className="text-[16px] font-bold text-white">SEO Content Grader</h1>
          <p className="text-[11px] text-white/45">Settings</p>
        </div>
      </div>
      <SettingsView settings={settings} onChange={update} />
    </div>
  );
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <React.StrictMode>
      <Options />
    </React.StrictMode>
  );
}
