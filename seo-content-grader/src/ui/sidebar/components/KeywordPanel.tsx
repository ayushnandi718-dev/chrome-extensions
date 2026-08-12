import type { Report } from '../../../types';
import { Card, SectionTitle } from './ui';

export function KeywordPanel({ report }: { report: Report }) {
  const k = report.keyword;
  return (
    <Card id="section-keywords">
      <SectionTitle
        title="Keyword Analysis"
        sub={k.keyword ? `Target: "${k.keyword}"` : 'No target keyword set'}
        right={
          <span className="rounded-lg bg-white/8 px-2 py-1 text-[11px] font-semibold text-white/85">
            {k.coverageScore}/100
          </span>
        }
      />
      <div className="mb-3 flex flex-wrap items-center gap-2 text-[11px] text-white/55">
        <span>
          <span className="text-white/85 font-medium">{k.occurrences}</span> occurrences
        </span>
        <span>·</span>
        <span>
          <span className="text-white/85 font-medium">{k.density}%</span> density ({k.densityLabel})
        </span>
        {k.stuffingWarning && <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-rose-300">stuffing risk</span>}
      </div>

      <div className="space-y-1">
        {k.coverage.map((c) => (
          <div key={c.label} className="flex items-center justify-between rounded-lg bg-white/[0.03] px-2.5 py-1.5 text-[11.5px]">
            <div className="flex items-center gap-2">
              <span className={c.present ? 'text-emerald-400' : 'text-rose-400'}>{c.present ? '✓' : '✕'}</span>
              <span className="text-white/75">{c.label}</span>
            </div>
            <span className="max-w-[45%] truncate text-[10px] text-white/35">{c.value ?? c.detail}</span>
          </div>
        ))}
      </div>

      {k.relatedTerms.length > 0 && (
        <div className="mt-3">
          <div className="mb-1.5 text-[11px] font-medium text-white/60">Frequent related terms</div>
          <div className="flex flex-wrap gap-1.5">
            {k.relatedTerms.map((t) => (
              <span key={t.term} className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10.5px] text-white/60">
                {t.term}
                <span className="ml-1 text-white/30">{t.count}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {k.topicGaps.length > 0 && (
        <div className="mt-3">
          <div className="mb-1.5 text-[11px] font-medium text-white/60">Possible topic gaps</div>
          <div className="space-y-1">
            {k.topicGaps.map((g) => (
              <div key={g} className="flex items-center gap-1.5 text-[11px] text-amber-300/90">
                <span className="text-amber-400">+</span> {g}
              </div>
            ))}
          </div>
        </div>
      )}
      <p className="mt-3 text-[10px] text-white/30">
        Coverage reflects natural usage checks, not keyword stuffing. Heuristic estimate.
      </p>
    </Card>
  );
}
