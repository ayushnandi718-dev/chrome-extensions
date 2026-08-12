import type { Report } from '../../../types';
import { Badge, Card, SectionTitle } from './ui';

export function IntentPanel({ report }: { report: Report }) {
  const it = report.intent;
  const max = Math.max(1, ...it.scores.map((s) => s.score));
  return (
    <Card id="section-intent">
      <SectionTitle
        title="Search Intent"
        sub="Heuristic estimate from page signals"
        right={
          <Badge tone={it.aligned ? 'good' : 'warn'}>{it.aligned ? 'Aligned' : 'Misaligned'}</Badge>
        }
      />
      <div className="space-y-2.5">
        {it.scores.map((s) => (
          <div key={s.key}>
            <div className="mb-0.5 flex justify-between text-[11px]">
              <span className="text-white/70">{s.label}</span>
              <span className="text-white/50">{s.score}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white/8">
              <div
                className={`h-full rounded-full transition-all duration-700 ${s.score === max && s.score > 0 ? 'bg-accent-500' : 'bg-white/20'}`}
                style={{ width: `${s.score}%` }}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 rounded-xl bg-white/[0.04] border border-white/8 p-3 text-[11.5px] leading-relaxed text-white/60">
        <span className="text-white/85 font-medium">Why: </span>
        {it.alignment}
      </div>
      <p className="mt-2 text-[10px] text-white/30">
        Intent detection is an estimate based on on-page language, not a guaranteed classification.
      </p>
    </Card>
  );
}
