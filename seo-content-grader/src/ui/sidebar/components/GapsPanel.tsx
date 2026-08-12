import type { Report } from '../../../types';
import { Card, SectionTitle } from './ui';

export function GapsPanel({ report }: { report: Report }) {
  const g = report.gaps;
  return (
    <Card id="section-gaps">
      <SectionTitle title="Topic Opportunities" sub="Potential missing subtopics" />
      <div className="text-[11px] font-medium text-white/60 mb-1.5">Your article discusses:</div>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {g.discussed.length === 0 && <span className="text-[11px] text-white/35 italic">Not enough headings to detect topics.</span>}
        {g.discussed.map((d) => (
          <span key={d} className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10.5px] text-emerald-300">
            ✓ {d}
          </span>
        ))}
      </div>
      <div className="text-[11px] font-medium text-white/60 mb-1.5">Potential gaps:</div>
      <div className="space-y-1">
        {g.opportunities.map((o) => (
          <div key={o} className="flex items-center gap-1.5 rounded-lg bg-white/[0.03] px-2.5 py-1.5 text-[11px] text-amber-300/90">
            <span className="text-amber-400">+</span> {o}
          </div>
        ))}
      </div>
      <p className="mt-3 text-[10px] text-white/30">{g.note}</p>
    </Card>
  );
}
