import { useEffect, useState } from 'react';
import type { HistoryEntry } from '../../../types';
import { loadHistory } from '../../../storage/store';
import { formatDate, getPath } from '../../../utils/helpers';
import { Badge, Card, EmptyState, SectionTitle } from '../components/ui';

export function HistoryView({ currentUrl, currentScore }: { currentUrl?: string; currentScore?: number }) {
  const [history, setHistory] = useState<HistoryEntry[] | null>(null);

  useEffect(() => {
    void loadHistory().then(setHistory);
  }, []);

  if (history === null) {
    return (
      <div className="space-y-2 pt-2" aria-busy>
        <div className="skeleton h-16 w-full" />
        <div className="skeleton h-16 w-full" />
      </div>
    );
  }

  if (history.length === 0) {
    return (
      <Card className="mt-3">
        <EmptyState title="No analyses saved yet" body="Analyze a page and it will be stored here so you can track score changes over time." />
      </Card>
    );
  }

  return (
    <div className="space-y-2 pt-2 pb-6">
      {history.map((h, i) => {
        const next = history[i + 1];
        const change = next ? h.score - next.score : null;
        const isCurrent = currentUrl && h.url === currentUrl;
        return (
          <Card key={`${h.url}-${h.analyzedAt}`} className="p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate text-[12px] font-medium text-white/85">
                  {getPath(h.url)}
                  {isCurrent && <span className="ml-1.5 rounded-full bg-accent-500/15 px-1.5 py-0.5 text-[9px] font-semibold text-accent-300">current</span>}
                </div>
                <div className="mt-0.5 text-[10.5px] text-white/40">
                  {h.domain} · {h.keyword} · {formatDate(h.analyzedAt)}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {change != null && (
                  <Badge tone={change >= 0 ? 'good' : 'bad'}>{change >= 0 ? `+${change}` : change}</Badge>
                )}
                <span className={`rounded-lg px-2 py-1 text-[13px] font-bold ${h.score >= 80 ? 'text-emerald-400' : h.score >= 60 ? 'text-accent-400' : 'text-rose-400'}`}>
                  {h.score}
                </span>
              </div>
            </div>
          </Card>
        );
      })}
      <p className="px-2 text-center text-[10px] text-white/30">Score deltas show change compared with the next most recent analysis.</p>
    </div>
  );
}
