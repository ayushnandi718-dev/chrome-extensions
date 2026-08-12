import type { Report } from '../../../types';
import { Card, SectionTitle, Stat } from './ui';

export function LinksPanel({ report }: { report: Report }) {
  const l = report.links;
  return (
    <Card id="section-links">
      <SectionTitle title="Internal & External Links" sub="From the analyzed content block" />
      <div className="grid grid-cols-2 gap-2">
        <Stat label="Internal links" value={l.internal} />
        <Stat label="External links" value={l.external} />
        <Stat label="Total links" value={l.total} />
        <Stat label="nofollow links" value={l.noFollowCount} />
      </div>
      {l.suggestions.length > 0 && (
        <div className="mt-3">
          <div className="mb-1.5 text-[11px] font-medium text-white/60">Potential opportunities</div>
          <div className="space-y-1.5">
            {l.suggestions.map((s, i) => (
              <div key={i} className="rounded-lg bg-white/[0.03] border border-white/8 px-2.5 py-1.5">
                <div className="font-mono text-[11px] text-accent-300">+ {s.path}</div>
                <div className="mt-0.5 text-[10.5px] text-white/45">{s.reason}</div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[10px] text-white/30">
            Suggestions only reference topic slugs that plausibly exist on this site — verify the URL before adding it.
          </p>
        </div>
      )}
    </Card>
  );
}
